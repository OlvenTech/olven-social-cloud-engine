#!/usr/bin/env python3
"""
Olven Tech 7.0 — Autonomous World B Editorial Comic / Zine Engine
(50/35/15 Reach-First Mix + Smart/Witty/Cheeky Voice + Backoff-Resilient Gemini Pipeline)

Zero-Hallucination, Never-Repeating, Culturally Timely Pipeline:
  STAGE 1A (Live Tech, AI, SaaS & Product Signal Harvester):
    - Pulls live high-signal tech, AI, SaaS, product & engineering stories from HN Front Page,
      HN Recent High-Signal, Dev.to (AI + Architecture), and Lobsters, fetching full excerpts.
  STAGE 1B (Grounded Fact Researcher):
    - Uses Gemini with native Google Search Grounding (with jittered exponential backoff on 429/503)
      to verify real facts, numbers, and timely industry angles aligned to the wave's 50/35/15 pillar.
  STAGE 2 (PostHog/Ramp/Oatly Witty Editorial Copywriter + Forever-Memory & Quality Gate):
    - Crafts smart, witty, slightly cheeky copy + Editorial Comic / Zine poster & Reel metadata.
    - Enforces Pillar-Aware CTAs (P1 Reach = open question, zero email spam; P2 Build = light Olven authority;
      P3 Offer = direct contact@olventech.com) and validates via `lint_human_quality.py` + `topic_memory.json`.
  STAGE 3 (Hybrid Editorial Comic Art — Gemini Comic Illustration + Hand-Inked Procedural Fallback):
    - Generates a text-free, warm risograph black-ink editorial comic spot illustration matched to
      the active Zine paper palette (with 429/503 backoff), falling back cleanly to 6 bespoke
      hand-inked procedural Editorial Comic scenes when image API quota is unavailable.
"""
import base64
import copy
import datetime
import hashlib
import html as html_lib
import json
import os
import random
import re
import tempfile
import time
import urllib.error
import urllib.request
import xml.etree.ElementTree as ET
from pathlib import Path
from zoneinfo import ZoneInfo

from olven10_mono_library import (
    MONO_ARCHETYPE_ROTATION,
    MONO_DARK_WORLDS,
    MONO_ICON_SCENES,
    MONO_LIGHT_WORLDS,
    MONO_WORLD_LABELS,
    OLVEN10_MONO_LIBRARY,
    POSTER_LAYOUTS,
    REEL_ACT2_ENGINES,
    REEL_ACT3_ENGINES,
    REEL_TRANSITIONS,
    get_pillar_for_seq,
)
from olven7_zine_library import PILLAR_LABELS
from viral_studio_2027 import (
    ACCENT_BY_WORLD,
    DARK_WORLDS_2027,
    LIGHT_WORLDS_2027,
    POSTER_LAYOUTS_2027,
    VIRAL_FORMATS_2027,
    WORLD_LABELS_2027,
    WORLDS_2027_ROTATION,
    build_2027_fallback_spec,
    choose_next_2027_rig,
    gather_viral_2027_signals,
    generate_2027_viral_assets,
)

BASE_DIR = Path(__file__).resolve().parent
PKT = ZoneInfo("Asia/Karachi")
TOPIC_MEMORY_FILE = BASE_DIR / "state" / "topic_memory.json"

# Resilient live Dec 2026 free-tier cascades (env override GEMINI_MODEL always tried first)
# Drops paid-only gemini-4-neon (HTTP 429 on free tier) and retired gemini-3-flash / gemini-2.5-flash (HTTP 404).
DEFAULT_GEMINI_CASCADE = [
    "gemini-4-hydrogen",      # Free tier — newest Gemini 4 flagship
    "gemini-3.8-flash",       # Free tier — Google's primary fast workhorse
    "gemini-3.6-flash",       # Free tier — strong code, JSON & spatial craft
    "gemini-3.5-flash-lite",  # Free tier — official 2.5-flash replacement, high quota
    "gemini-3.1-flash-lite",  # Free tier — high-availability backup
    "gemini-3-flash-preview", # Preview fallback
]
STAGE3_GEMINI_CASCADE = [
    "gemini-3.6-flash",
    "gemini-3.8-flash",
    "gemini-4-hydrogen",
    "gemini-3.5-flash-lite",
    "gemini-3.1-flash-lite",
    "gemini-3-flash-preview",
]
_DEAD_GEMINI_MODELS: set[str] = set()
_COOLING_GEMINI_MODELS: dict[str, float] = {}
DEFAULT_IMAGE_CASCADE = [
    "gemini-nano-banana-2.1",
    "gemini-3.1-flash-image-preview",
    "gemini-2.5-flash-image",
    "imagen-4.0-fast-generate-001",
]

LEGACY_LIGHT_ARCHETYPES = {
    "parisian_ivory_monograph",
    "wall_street_wire_slip",
    "nordic_stockholm_slate",
    "swiss_zurich_flow",
    "zine_cream_tangerine",
    "zine_mint_notebook",
    "zine_sky_blueprint",
    "zine_butter_sunday",
    "zine_coral_zine",
}


def gather_fresh_industry_signals() -> dict:
    """Pulls broad 2027 viral AI, robotics, startup & tech breakthroughs from 6 live feeds."""
    return gather_viral_2027_signals()


def _normalize_text(s: str) -> str:
    return " ".join(re.findall(r"[a-z0-9]+", (s or "").lower()))


def _word_four_grams(text: str) -> list[str]:
    words = re.findall(r"[a-z0-9]+", (text or "").lower())
    if len(words) < 4:
        return []
    return [" ".join(words[i : i + 4]) for i in range(len(words) - 3)]


def _extract_opener(text: str) -> str:
    return " ".join(re.findall(r"[a-z0-9]+", (text or "").lower())[:3])


def load_topic_memory() -> dict:
    if TOPIC_MEMORY_FILE.exists():
        try:
            data = json.loads(TOPIC_MEMORY_FILE.read_text(encoding="utf-8"))
            if isinstance(data, dict) and isinstance(data.get("entries"), list):
                return data
        except Exception:
            pass
    return {"version": "7.0", "entries": []}


def save_topic_memory(memory: dict) -> None:
    TOPIC_MEMORY_FILE.parent.mkdir(parents=True, exist_ok=True)
    TOPIC_MEMORY_FILE.write_text(json.dumps(memory, indent=2) + "\n", encoding="utf-8")


def record_topic_memory(
    day_label: str,
    seq_index: int,
    media_type: str,
    spec: dict,
    linkedin_text: str,
    generation_mode: str = "LIVE_LLM",
) -> dict:
    memory = load_topic_memory()
    entries = [e for e in memory.get("entries", []) if e.get("day_label") != day_label]
    now_date = datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%d")
    slug = spec.get("topic_slug") or re.sub(r"[^a-z0-9]+", "-", spec.get("headline", "").lower()).strip("-")[:64]
    rs = spec.get("reel_script") or {}
    entry = {
        "day_label": day_label,
        "seq_index": seq_index,
        "date_utc": now_date,
        "media_type": media_type,
        "content_pillar": spec.get("content_pillar", get_pillar_for_seq(seq_index)),
        "generation_mode": generation_mode,
        "art_engine": spec.get("art_engine", "olven-11.0-viral-2027-studio"),
        "viral_format": spec.get("viral_format", "cinema_ai_minidoc"),
        "ai_images_generated": int(spec.get("ai_images_generated", 0) or 0),
        "visual_archetype": spec.get("visual_archetype", ""),
        "poster_layout": spec.get("poster_layout", ""),
        "visual_metaphor": spec.get("visual_metaphor", ""),
        "has_bespoke_svg": bool(spec.get("poster_svg") or spec.get("hero_art_path")),
        "svg_fingerprint": spec.get("svg_fingerprint", ""),
        "act2_engine": rs.get("act2_engine", ""),
        "act3_engine": rs.get("act3_engine", ""),
        "trans_1_2": rs.get("trans_1_2", ""),
        "trans_2_3": rs.get("trans_2_3", ""),
        "scene_file": spec.get("icon_scene", ""),
        "comic_scene": spec.get("icon_scene", ""),
        "reel_mode": spec.get("reel_mode", "olven_11_0_cinema_ai_minidoc"),
        "topic_slug": slug,
        "headline": spec.get("headline", ""),
        "poster_headline": spec.get("poster_headline", ""),
        "linkedin_opener": _extract_opener(linkedin_text),
        "linkedin_4grams": sorted(set(_word_four_grams(linkedin_text))),
        "keywords": [k.lower() for k in spec.get("keywords", [])[:10]],
        "source_signal": spec.get("source_signal", ""),
        "source_url": spec.get("source_url", ""),
    }
    entries.append(entry)
    memory["version"] = "11.0"
    memory["entries"] = entries
    save_topic_memory(memory)
    return entry


def check_memory_uniqueness(spec: dict, linkedin_text: str, memory: dict | None = None) -> list[str]:
    """Blocks any repeated topic, poster headline, 3-word opener, or >18% 4-gram overlap across ALL time."""
    if memory is None:
        memory = load_topic_memory()
    entries = memory.get("entries", [])
    errors = []

    my_poster = _normalize_text(spec.get("poster_headline", ""))
    my_headline = _normalize_text(spec.get("headline", ""))
    my_slug = (spec.get("topic_slug") or "").strip().lower()
    my_opener = _extract_opener(linkedin_text)
    my_grams = set(_word_four_grams(linkedin_text))
    my_headline_tokens = {w for w in re.findall(r"[a-z0-9]+", my_headline) if len(w) >= 4}

    for entry in entries:
        ref = entry.get("day_label") or entry.get("topic_slug") or "past post"
        old_poster = _normalize_text(entry.get("poster_headline", ""))
        old_headline = _normalize_text(entry.get("headline", ""))
        old_slug = (entry.get("topic_slug") or "").strip().lower()
        old_opener = (entry.get("linkedin_opener") or "").strip().lower()
        old_grams = set(entry.get("linkedin_4grams") or [])

        if my_slug and old_slug and my_slug == old_slug:
            errors.append(f"[FOREVER MEMORY BLOCK] Topic slug '{my_slug}' already posted on {ref}.")
        if my_poster and old_poster and my_poster == old_poster:
            errors.append(f"[FOREVER MEMORY BLOCK] Poster headline matches {ref}.")
        if my_opener and old_opener and my_opener == old_opener:
            errors.append(f"[FOREVER MEMORY BLOCK] LinkedIn 3-word opener '{my_opener}' matches {ref}.")
        if my_grams and old_grams:
            overlap = len(my_grams & old_grams) / min(len(my_grams), len(old_grams))
            if overlap > 0.18:
                errors.append(
                    f"[FOREVER MEMORY BLOCK] LinkedIn shares {overlap*100:.1f}% 4-gram overlap with {ref} (max 18%)."
                )
        old_tokens = {w for w in re.findall(r"[a-z0-9]+", old_headline) if len(w) >= 4}
        if my_headline_tokens and old_tokens:
            jaccard = len(my_headline_tokens & old_tokens) / len(my_headline_tokens | old_tokens)
            if jaccard >= 0.55:
                errors.append(
                    f"[FOREVER MEMORY BLOCK] Headline too similar ({jaccard*100:.0f}% overlap) to {ref}: '{entry.get('headline')}'."
                )
    return errors


def _is_light_palette(arch: str) -> bool:
    return arch in LIGHT_WORLDS_2027 or arch in MONO_LIGHT_WORLDS or arch in LEGACY_LIGHT_ARCHETYPES


def choose_next_visual_worlds(memory: dict, seq_index: int, media_type: str = "image") -> tuple[str, str]:
    """Olven 11.0 alternating 2027 dark cinema <-> editorial ivory/paper world selector."""
    rig = choose_next_2027_rig(memory, seq_index)
    return rig["visual_archetype"], rig["reel_mode"]


def choose_next_creative_rig(memory: dict, seq_index: int, media_type: str = "image") -> dict:
    """Olven 11.0 3-format viral roulette + 4-cover poster + non-repeating transition rig."""
    rig27 = choose_next_2027_rig(memory, seq_index)
    entries = memory.get("entries", [])
    vid_entries = [e for e in entries if e.get("act2_engine") or e.get("media_type") == "video"]
    last_t12 = vid_entries[-1].get("trans_1_2") if vid_entries else ""
    t12_pool = [t for t in REEL_TRANSITIONS if t != last_t12] or list(REEL_TRANSITIONS)
    trans_1_2 = t12_pool[int(seq_index) % len(t12_pool)]
    t23_pool = [t for t in REEL_TRANSITIONS if t != trans_1_2]
    trans_2_3 = t23_pool[(int(seq_index) + 2) % len(t23_pool)]
    recent_icons = [
        e.get("scene_file") or e.get("comic_scene")
        for e in entries[-6:]
        if (e.get("scene_file") or e.get("comic_scene")) in MONO_ICON_SCENES
    ]
    avail_icons = [ic for ic in MONO_ICON_SCENES if ic not in recent_icons] or list(MONO_ICON_SCENES)
    return {
        "viral_format": rig27["viral_format"],
        "poster_layout": rig27["poster_layout"],
        "visual_archetype": rig27["visual_archetype"],
        "accent_name": rig27["accent_name"],
        "accent_hex": rig27["accent_hex"],
        "accent_glow": rig27["accent_glow"],
        "reel_mode": rig27["reel_mode"],
        "act2_engine": REEL_ACT2_ENGINES[int(seq_index) % len(REEL_ACT2_ENGINES)],
        "act3_engine": REEL_ACT3_ENGINES[(int(seq_index) + 1) % len(REEL_ACT3_ENGINES)],
        "trans_1_2": trans_1_2,
        "trans_2_3": trans_2_3,
        "act1_bg": "#06070A",
        "act2_bg": "#F5F4F0" if rig27["viral_format"] == "editorial_visual_essay" else "#0A0C12",
        "act3_bg": "#06070A",
        "fallback_icon": avail_icons[int(seq_index) % len(avail_icons)],
        "recent_icons": recent_icons,
    }


def _detect_llm_provider() -> tuple[str | None, str | None]:
    pref = os.environ.get("LLM_PROVIDER", "").strip().lower()
    providers = [
        ("gemini", os.environ.get("GEMINI_API_KEY", "").strip()),
        ("openai", os.environ.get("OPENAI_API_KEY", "").strip()),
        ("anthropic", os.environ.get("ANTHROPIC_API_KEY", "").strip()),
    ]
    if pref:
        for name, key in providers:
            if name == pref and key:
                return name, key
    for name, key in providers:
        if key:
            return name, key
    return None, None


def _get_gemini_model_cascade(preferred_models: list[str] | None = None) -> list[str]:
    override = os.environ.get("GEMINI_MODEL", "").strip()
    base_list = preferred_models if preferred_models else DEFAULT_GEMINI_CASCADE
    cascade = []
    if override and not preferred_models:
        cascade.append(override)
    for m in base_list:
        if m not in cascade:
            cascade.append(m)
    return cascade


def _gemini_endpoints(model: str) -> list[str]:
    base = os.environ.get("GEMINI_BASE_URL", "").strip().rstrip("/")
    if base:
        if "/models" in base:
            return [f"{base}/{model}:generateContent"]
        return [f"{base}/v1beta/models/{model}:generateContent"]
    return [
        f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent",
        f"https://aiplatform.googleapis.com/v1/publishers/google/models/{model}:generateContent",
    ]


def _urlopen_with_backoff(req: urllib.request.Request, model_label: str, timeout: int = 90, max_tries: int = 3):
    """Performs HTTP request with jittered exponential backoff on transient 429/5xx/timeouts."""
    for attempt in range(1, max_tries + 1):
        try:
            with urllib.request.urlopen(req, timeout=timeout) as resp:
                return json.loads(resp.read().decode("utf-8"))
        except urllib.error.HTTPError as he:
            if he.code in (429, 500, 502, 503, 504) and attempt < max_tries:
                retry_hdr = he.headers.get("Retry-After") if he.headers else None
                try:
                    wait_s = min(10.0, float(retry_hdr)) if retry_hdr else (2.4 * (2 ** (attempt - 1)) + random.uniform(0.3, 1.0))
                except Exception:
                    wait_s = 2.8 * attempt
                print(f"  [Backoff] {model_label} HTTP {he.code} (attempt {attempt}/{max_tries}) -> retrying in {wait_s:.1f}s...")
                time.sleep(wait_s)
                continue
            raise
        except Exception as exc:
            if attempt < max_tries and ("timed out" in str(exc).lower() or "reset" in str(exc).lower()):
                wait_s = 2.5 * attempt + random.uniform(0.3, 0.9)
                print(f"  [Backoff] {model_label} transient error ({exc}) -> retrying in {wait_s:.1f}s...")
                time.sleep(wait_s)
                continue
            raise


def _call_gemini_text(
    api_key: str,
    system_prompt: str,
    user_prompt: str,
    json_mode: bool = True,
    use_google_search: bool = False,
    preferred_models: list[str] | None = None,
    max_tries: int = 2,
) -> tuple[str, str]:
    last_err = None
    now_ts = time.time()
    raw_cascade = _get_gemini_model_cascade(preferred_models)
    live_models = [m for m in raw_cascade if m not in _DEAD_GEMINI_MODELS]
    # Try healthy (non-cooling) models first; append any still-cooling models at the end as last resort
    ready = [m for m in live_models if _COOLING_GEMINI_MODELS.get(m, 0.0) <= now_ts]
    cooling = [m for m in live_models if _COOLING_GEMINI_MODELS.get(m, 0.0) > now_ts]
    ordered = ready + cooling

    for model in ordered:
        payload: dict = {
            "system_instruction": {"parts": [{"text": system_prompt}]},
            "contents": [{"role": "user", "parts": [{"text": user_prompt}]}],
        }
        if use_google_search:
            payload["tools"] = [{"google_search": {}}]
        elif json_mode:
            payload["generationConfig"] = {"responseMimeType": "application/json"}

        body_bytes = json.dumps(payload).encode("utf-8")
        for url in _gemini_endpoints(model):
            req = urllib.request.Request(
                url,
                data=body_bytes,
                headers={"Content-Type": "application/json", "x-goog-api-key": api_key},
                method="POST",
            )
            try:
                data = _urlopen_with_backoff(req, model, timeout=75, max_tries=max_tries)
                parts = data["candidates"][0]["content"]["parts"]
                text = "".join(p.get("text", "") for p in parts if "text" in p).strip()
                if text:
                    _COOLING_GEMINI_MODELS.pop(model, None)
                    return text, model
            except urllib.error.HTTPError as he:
                err_txt = he.read().decode("utf-8", errors="ignore")[:220]
                last_err = f"{model} HTTP {he.code}: {err_txt}"
                if he.code == 403 and "aiplatform.googleapis.com" not in url:
                    continue
                if he.code in (404, 403):
                    _DEAD_GEMINI_MODELS.add(model)
                elif he.code in (429, 503):
                    _COOLING_GEMINI_MODELS[model] = time.time() + (50.0 if he.code == 429 else 25.0)
                print(f"  [Gemini cascade] {model} unavailable (HTTP {he.code}), trying next model...")
                break
            except Exception as exc:
                last_err = f"{model}: {exc}"
                _COOLING_GEMINI_MODELS[model] = time.time() + 20.0
                print(f"  [Gemini cascade] {model} failed ({exc}), trying next model...")
                break

    raise RuntimeError(f"All Gemini cascade models failed: {last_err}")


def _call_openai(api_key: str, system_prompt: str, user_prompt: str, json_mode: bool = True) -> tuple[str, str]:
    model = os.environ.get("OPENAI_MODEL", "gpt-4o").strip() or "gpt-4o"
    url = "https://api.openai.com/v1/chat/completions"
    payload: dict = {
        "model": model,
        "messages": [
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": user_prompt},
        ],
    }
    if json_mode:
        payload["response_format"] = {"type": "json_object"}
    req = urllib.request.Request(
        url,
        data=json.dumps(payload).encode("utf-8"),
        headers={"Content-Type": "application/json", "Authorization": f"Bearer {api_key}"},
        method="POST",
    )
    data = _urlopen_with_backoff(req, model, timeout=90, max_tries=2)
    return data["choices"][0]["message"]["content"], model


def _call_anthropic(api_key: str, system_prompt: str, user_prompt: str) -> tuple[str, str]:
    model = os.environ.get("ANTHROPIC_MODEL", "claude-sonnet-4-20250514").strip() or "claude-sonnet-4-20250514"
    url = "https://api.anthropic.com/v1/messages"
    payload = {
        "model": model,
        "max_tokens": 2400,
        "system": system_prompt,
        "messages": [{"role": "user", "content": user_prompt}],
    }
    req = urllib.request.Request(
        url,
        data=json.dumps(payload).encode("utf-8"),
        headers={
            "Content-Type": "application/json",
            "x-api-key": api_key,
            "anthropic-version": "2023-06-01",
        },
        method="POST",
    )
    data = _urlopen_with_backoff(req, model, timeout=90, max_tries=2)
    return data["content"][0]["text"], model


def _extract_json_object(raw_text: str) -> dict:
    cleaned = raw_text.strip()
    if cleaned.startswith("```"):
        cleaned = re.sub(r"^```(?:json)?\s*", "", cleaned)
        cleaned = re.sub(r"\s*```$", "", cleaned)
    start = cleaned.find("{")
    end = cleaned.rfind("}")
    if start != -1 and end != -1:
        cleaned = cleaned[start : end + 1]
    return json.loads(cleaned)


def _format_live_signals_brief(signals: dict) -> str:
    lines = []
    seen = set()
    buckets = [
        ("BREAKING 2027 VIRAL AI & TECH NEWS (Google News / TechCrunch / The Verge)", signals.get("viral_ai_news", [])[:12]),
        ("VIRAL REDDIT AI & TECH COMMUNITIES", signals.get("reddit_viral", [])[:8]),
        ("HACKER NEWS HIGH-SIGNAL VIRAL STORIES", signals.get("hn_frontpage", [])[:10]),
        ("DEV.TO TOP AI & BUILDER STORIES (7d)", signals.get("devto_architecture", [])[:6]),
    ]
    for label, items in buckets:
        if not items:
            continue
        lines.append(f"### {label}")
        for it in items:
            t = (it.get("title") or "").strip()
            src = it.get("source", "")
            if t and t.lower() not in seen:
                seen.add(t.lower())
                prefix = f"[{src}] " if src else ""
                lines.append(f"- {prefix}{t} ({it.get('url', '')})")

    excerpts = signals.get("article_excerpts", [])
    if excerpts:
        lines.append("\n### FULL FETCHED ARTICLE EXCERPTS (USE FOR VERIFIED FACTS & REAL NUMBERS):")
        for idx, ex in enumerate(excerpts, 1):
            lines.append(f"\n[Article {idx}] {ex['title']} | URL: {ex['url']}\n{ex['excerpt'][:1600]}")
    return "\n".join(lines) or "- Live 2027 AI breakthroughs, autonomous coding agents, robotics, consumer tech, startup engineering."


def _pillar_research_instructions(pillar: str) -> str:
    if pillar == "P1_MARKET_STORY":
        return (
            "PILLAR: P1_MARKET_STORY (50% Viral Reach & Discovery — Fireship x Cleo Abram 2027 style). "
            "Pick THE SINGLE MOST MIND-BLOWING, MASS-APPEAL AI / tech / robotics / product story from today's breaking feeds "
            "that makes ANY founder, creator, or tech viewer stop scrolling in under 1.2 seconds and share it to their group chat! "
            "Translate dry technical specs into jaw-dropping plain-English human scale (e.g., 'An AI coding agent just launched on iPhone', "
            "'A 26B reasoning AI now fits inside 4.8 GB — smaller than one video game', 'Inside Anthropic, AI agents are outrunning human engineers'). "
            "STRICTLY BAN dry programmer-only jargon, obscure compiler flags, or boring enterprise ERP/CSV plumbing!"
        )
    if pillar == "P2_AI_BUILD":
        return (
            "PILLAR: P2_AI_BUILD (35% Viral Proof & Authority). "
            "Connect today's hottest AI / agent / app trend to a visceral, jaw-dropping engineering or business shift "
            "that shows how modern builders ship faster, automate 24/7, or turn fragile AI demos into rock-solid products. "
            "Naturally show what Olven Tech engineers without sounding like a boring corporate ad."
        )
    return (
        "PILLAR: P3_DIRECT_OFFER (15% High-Contrast Studio Showcase / Offer). "
        "Hook viewers first with a bold 2027 contrast (e.g., 6 months of bloated agency decks vs 3-week shipped custom AI product / web & mobile app), "
        "grounded in real speed & conversion numbers, then close cleanly with Olven Tech's build offer."
    )


def build_grounded_research_brief(
    provider: str,
    api_key: str,
    signals: dict,
    past_summary: str,
    chosen_poster: str,
    pillar: str,
) -> tuple[dict | None, str]:
    """STAGE 1B — ZERO-HALLUCINATION 2027 VIRAL STORY RESEARCHER (Fireship x Cleo Abram)."""
    sys_prompt = (
        "You are the Head of Viral Storytelling & Research for Olven Tech (olventech.com) in 2027. "
        "Your mission is MAXIMUM organic views, watch-time, shares, and comments on TikTok, YouTube Shorts, X, Threads, and Facebook. "
        "Pick mind-blowing, universally understandable AI/tech stories with real verified facts and human stakes. "
        "NEVER invent fake numbers and NEVER pick dry obscure enterprise/compiler jargon. Output ONLY valid JSON."
    )
    pillar_guide = _pillar_research_instructions(pillar)

    user_prompt = f"""TODAY'S DATE (UTC): {signals.get('date_utc')}
{pillar_guide}

BREAKING 2027 VIRAL AI & TECH SIGNALS TODAY:
{_format_live_signals_brief(signals)}

DO-NOT-REPEAT ARCHIVE (DO NOT PICK ANY TOPIC SIMILAR TO THESE):
{past_summary}

TASK:
1. Pick ONE viral, jaw-dropping story from today's signals that non-engineers AND engineers both immediately understand and want to share.
2. Frame a killer <1.2s plain-English curiosity hook (NEVER a boring press-release headline!).
3. Extract 3 concrete verified facts or vivid real numbers from the signals/excerpts.

Return ONLY valid JSON:
{{
  "chosen_angle": "Plain-English viral hook and story arc (Fireship x Cleo Abram energy)",
  "source_title": "Exact title of the real source article",
  "source_url": "Exact source URL (or https://olventech.com for P3 Studio Offer)",
  "verified_facts": [
    "Fact 1 with concrete number or verifiable detail",
    "Fact 2 with sharp real-world contrast",
    "Fact 3 with 2027 implication or takeaway"
  ],
  "icon_scene": "one of {MONO_ICON_SCENES}"
}}"""

    try:
        if provider == "gemini":
            raw, model_used = _call_gemini_text(
                api_key,
                sys_prompt,
                user_prompt,
                json_mode=False,
                use_google_search=True,
                preferred_models=["gemini-3.8-flash", "gemini-3.6-flash"],
                max_tries=1,
            )
        elif provider == "openai":
            raw, model_used = _call_openai(api_key, sys_prompt, user_prompt, json_mode=True)
        else:
            raw, model_used = _call_anthropic(api_key, sys_prompt, user_prompt)
        brief = _extract_json_object(raw)
        if brief.get("chosen_angle") and brief.get("verified_facts"):
            print(
                f"  [Stage 1B 2027 Viral Research PASS via {model_used}] "
                f"pillar={pillar} | angle='{brief['chosen_angle'][:78]}'"
            )
            return brief, model_used
    except Exception as exc:
        print(f"  [Stage 1B Research warning] Falling back to single-pass research: {exc}")
    return None, ""


def _validate_candidate_spec(spec: dict, memory: dict) -> list[str]:
    from lint_human_quality import lint_caption

    errors = []
    req_keys = (
        "topic_slug", "headline", "poster_line1", "poster_line2",
        "reel_script", "captions",
    )
    for req_key in req_keys:
        if not spec.get(req_key):
            errors.append(f"Missing required field: '{req_key}'")

    l1 = (spec.get("poster_line1") or "").strip()
    l2 = (spec.get("poster_line2") or "").strip()
    spec["poster_headline"] = f"{l1}\n{l2}".strip()
    wc = len(spec["poster_headline"].split())
    if wc < 3 or wc > 11:
        errors.append(f"poster_line1 + poster_line2 must be 3-10 punchy words (zero text walls!), got {wc} words.")

    if spec.get("icon_scene") not in MONO_ICON_SCENES:
        spec["icon_scene"] = "orbital_nodes"

    rs = spec.get("reel_script") or {}
    # Sync vo_beat1..4 <-> vo_act1..3 so both legacy and 2027 4-beat renderers stay 100% populated
    if rs.get("vo_beat1") and not rs.get("vo_act1"):
        rs["vo_act1"] = rs["vo_beat1"]
    if rs.get("vo_beat2") and not rs.get("vo_act2"):
        rs["vo_act2"] = rs["vo_beat2"]
    if rs.get("vo_beat3") and not rs.get("vo_act3"):
        rs["vo_act3"] = rs["vo_beat3"]
    for k in ("hook_line1", "hook_line2", "proof_rows", "morph_line1", "morph_line2", "vo_beat1", "vo_beat2", "vo_beat3", "vo_beat4"):
        if not rs.get(k):
            errors.append(f"reel_script missing required key '{k}'")
    if not isinstance(rs.get("proof_rows"), list) or len(rs.get("proof_rows")) != 3:
        errors.append("reel_script.proof_rows must contain exactly 3 contrast rows.")

    yt_title = (spec.get("youtube_title") or "").strip()
    if not yt_title or len(yt_title) > 98 or "#shorts" not in yt_title.lower():
        errors.append("youtube_title must be a complete viral title <= 95 chars ending with '#Shorts'.")

    pillar = spec.get("content_pillar", "P1_MARKET_STORY")
    caps = spec.get("captions") or {}
    with tempfile.TemporaryDirectory() as td:
        td_path = Path(td)
        for plat in ("linkedin", "instagram", "facebook", "threads", "x"):
            txt = (caps.get(plat) or "").strip()
            if not txt:
                errors.append(f"Missing caption for '{plat}'")
                continue
            fp = td_path / f"{plat}-caption.txt"
            fp.write_text(txt + "\n", encoding="utf-8")
            errors.extend(lint_caption(fp, td_path, content_pillar=pillar))

    li_text = (caps.get("linkedin") or "").strip()
    if li_text:
        errors.extend(check_memory_uniqueness(spec, li_text, memory))

    return errors


def generate_live_spec_with_llm(
    day_num: int,
    slot: str,
    seq_index: int,
    signals: dict,
    media_type: str = "image",
    max_retries: int = 4,
) -> tuple[dict | None, str]:
    """
    STAGE 1B + STAGE 2 (Olven 11.0 — 2027 Hyper-Viral AI Storytelling Engine):
    Fireship x Cleo Abram pacing, 3 rotated 2027 viral formats, 4-beat ElevenLabs VO script,
    bespoke Gemini cinema scene prompts, interactive live UI drama data, and viral CTR titles.
    """
    provider, api_key = _detect_llm_provider()
    if not provider or not api_key:
        return None, "NO_LLM_KEY"

    memory = load_topic_memory()
    pillar = get_pillar_for_seq(seq_index)
    rig = choose_next_creative_rig(memory, seq_index, media_type)
    chosen_poster = rig["visual_archetype"]
    viral_format = rig["viral_format"]

    past_entries = memory.get("entries", [])
    past_summary = "\n".join(
        f"- {e.get('day_label')}: {e.get('headline')} (poster: {e.get('poster_headline', '').replace(chr(10), ' / ')}; opener: '{e.get('linkedin_opener')}')"
        for e in past_entries[-120:]
    ) or "- None yet."

    brief, research_model = build_grounded_research_brief(
        provider, api_key, signals, past_summary, chosen_poster, pillar
    )

    if pillar == "P1_MARKET_STORY":
        cta_rule = (
            "CTA RULE FOR P1_MARKET_STORY: DO NOT include 'contact@olventech.com'! "
            "End EVERY caption with a spicy, comment-magnet debate question people genuinely want to argue about."
        )
    elif pillar == "P2_AI_BUILD":
        cta_rule = (
            "CTA RULE FOR P2_AI_BUILD: Naturally mention 'Olven Tech' once on LinkedIn/IG to anchor builder authority, "
            "and end with a sharp discussion question. Zero sales spam."
        )
    else:
        cta_rule = (
            "CTA RULE FOR P3_DIRECT_OFFER: Open with a wild 2027 contrast hook, then state Olven Tech's build offer "
            "(custom AI automation, web & mobile apps shipped in 3-week sprints). EVERY SINGLE CAPTION MUST end with `contact@olventech.com`."
        )

    system_prompt = f"""You are the 2027 Viral Creative Director & Head Writer for Olven Tech (olventech.com) — blending Fireship's sharp wit, Cleo Abram's awe-inspiring plain-English tech storytelling, and A24 x Apple Keynote visual taste.

YOUR GOAL: MAXIMUM 2027 VIEWS, RETENTION, SHARES, AND COMMENTS on TikTok, YouTube Shorts, X, Threads, and Facebook.

2027 VIRAL WRITING LAWS (STRICT):
1. INSTANT <1.2s CURIOSITY HOOK: NEVER open with a boring product name or press-release sentence like "Inferrax is a new open source tool...". Open with SHOCK, HUMAN SCALE, or DISBELIEF:
   - BAD: "Neutrino-2 runs a 26B reasoning model in 4.8 GB."
   - GOOD: "A 26-billion parameter reasoning AI now fits inside 4.8 GB. Smaller than one video game."
2. 4-BEAT HIGH-DOPAMINE SPOKEN SCRIPT (ElevenLabs voiceover synced to word-by-word animated subtitles!):
   - vo_beat1 (8-12 spoken words): Pattern-interrupt shock hook that opens a curiosity loop.
   - vo_beat2 (10-14 spoken words): Escalate the stakes or twist in plain English.
   - vo_beat3 (10-15 spoken words): Concrete proof or "how it actually works" aha-moment.
   - vo_beat4 (8-12 spoken words): Sharp 2027 takeaway + direct question that triggers comments!
   - vo_outro: ALWAYS literally "Olven Tech. Built clean."
   - Write spoken numbers naturally if short (e.g., "4.8 gigabytes", "26 billion") and ZERO robotic transitions!
3. VIRAL YOUTUBE SHORTS TITLE (`youtube_title`): Complete, punchy 45-84 char curiosity title ending with `#Shorts` (NEVER cut off mid-sentence!).
4. CINEMA ART DIRECTION (`scene_prompts` — 3 distinct prompts for Gemini AI Image Generation):
   - Describe dramatic, hyper-real 2027 physical studio/macro scenes symbolizing Beats 1, 2, and 3 (tactile glass, titanium, stone, volumetric light beams, dramatic shallow depth-of-field).
   - NEVER request text, letters, numbers, dashboards, or logos inside `scene_prompts`!
5. LIVE UI DRAMA (`screen_drama`): Concrete, realistic notifications, terminal lines, and Before->After numbers for THIS exact story so our animated 2027 phone/macOS UI engine feels alive!

ASSIGNED CONTENT PILLAR: {pillar} ({PILLAR_LABELS.get(pillar, pillar)})
ASSIGNED 2027 VISUAL FORMAT: {viral_format}
{cta_rule}

HARD ZERO-AI-SLOP QUALITY GATE:
1. NEVER use em-dashes (—) or spaced en-dashes ( – ).
2. NEVER use banned AI clichés (delve, tapestry, game-changer, unleash, elevate, paradigm, seamless, unlock, revolutionize, cutting-edge, let's dive in, here's the truth, let that sink in, synergy, holistic, not just X it's Y).
3. NEVER include outbound URLs (no https://...). Use 0-1 hashtags in linkedin/facebook/instagram/threads/x (tiktok_caption gets 3-4 sharp hashtags!).
4. EVERY caption MUST include a concrete number/digit and a concrete tech/AI/business anchor.
5. STRICT LENGTH CAPS:
   - linkedin: 35 to 88 words AND <= 620 chars.
   - instagram/facebook: 18 to 50 words AND <= 310 chars, <= 4 lines.
   - threads: 14 to 44 words AND <= 265 chars, <= 3 lines.
   - x: 14 to 40 words AND <= 245 chars, <= 3 lines.
6. Output ONLY raw valid JSON."""

    if brief:
        facts_block = "\n".join(f"  - {f}" for f in brief.get("verified_facts", []))
        research_context = f"""VERIFIED 2027 VIRAL STORY BRIEF (VIA {research_model.upper()}):
- Angle: {brief.get('chosen_angle')}
- Source: {brief.get('source_title')} ({brief.get('source_url')})
- Facts:
{facts_block}"""
    else:
        research_context = f"BREAKING 2027 VIRAL AI & TECH SIGNALS:\n{_format_live_signals_brief(signals)}"

    base_user_prompt = f"""TODAY (UTC): {signals.get('date_utc')} | WAVE: Day {day_num} ({slot}) | FORMAT: {viral_format} | WORLD: {chosen_poster} ({WORLD_LABELS_2027.get(chosen_poster, chosen_poster)}) | PILLAR: {pillar}

{research_context}

DO-NOT-REPEAT ARCHIVE:
{past_summary}

Return ONE valid JSON object with EXACTLY these keys:
{{
  "content_pillar": "{pillar}",
  "topic_slug": "unique-kebab-case-slug",
  "source_signal": "Exact source title",
  "source_url": "Exact source URL",
  "verified_facts": ["Fact 1", "Fact 2", "Fact 3"],
  "icon_scene": "one of {MONO_ICON_SCENES}",
  "keywords": ["6", "concrete", "viral", "keywords"],
  "doc_id": "DAY {day_num:02d} ({slot.upper()}) · OLVEN 2027 STUDIO",
  "headline": "Sharp 7-12 word plain-English viral title",
  "poster_line1": "2-4 punchy hook words (e.g. '26B Reasoning AI.')",
  "poster_line2": "2-4 punchy twist words (e.g. 'Smaller Than a Game.')",
  "poster_accent_word": "Exact 1-2 word highlight from poster_line1 or poster_line2",
  "poster_accent_color": "{rig['accent_name']}",
  "hero_stat": "Crisp 2-7 char jaw-drop stat (e.g. 4.8 GB, 10×, $0, 12s)",
  "figure_label": "2027 BRIEF · 2-3 WORD UPPERCASE TOPIC TAG",
  "youtube_title": "Complete high-CTR 45-84 char curiosity title ending with #Shorts",
  "tiktok_caption": "2-sentence curiosity hook + debate question + 4 sharp hashtags (#AI #TechNews ... #OlvenTech)",
  "scene_prompts": [
    "Beat 1 dramatic ZERO-TEXT physical macro/studio photograph representing the shock hook",
    "Beat 2 dramatic ZERO-TEXT cinematic 3D/studio scene showing the tension or twist",
    "Beat 3 dramatic ZERO-TEXT sleek futuristic breakthrough visual showing the payoff"
  ],
  "screen_drama": {{
    "app_name": "SHORT UPPERCASE LIVE BAR LABEL (e.g. LIVE AGENT FEED)",
    "notifications": [
      {{"app": "App 1", "title": "Short alert title", "body": "Crisp 4-8 word message", "tone": "blue"}},
      {{"app": "App 2", "title": "Shocking tension alert", "body": "Crisp 4-8 word problem/twist", "tone": "red"}},
      {{"app": "App 3", "title": "Breakthrough solved", "body": "Crisp 4-8 word payoff", "tone": "green"}}
    ],
    "terminal_lines": [
      "$ short command or metric log line 1",
      "metric_change=vivid concrete number",
      "status=LIVE  outcome=short win"
    ],
    "before_label": "SHORT OLD WAY LABEL",
    "before_val": "OLD STAT (e.g. $100K)",
    "after_label": "SHORT 2027 WAY LABEL",
    "after_val": "NEW STAT (e.g. 4.8 GB)",
    "comment_prompt": "Short 4-7 word debate question for viewers"
  }},
  "reel_script": {{
    "eyebrow_start": "SHORT UPPERCASE TAG (max 24 chars)",
    "eyebrow_alert": "SHORT UPPERCASE SHOCK STAT (max 26 chars)",
    "hook_line1": "2-4 huge hook words (max 19 chars)",
    "hook_line2": "2-4 punchy accent words (max 19 chars)",
    "hook_sub": "One razor-sharp plain-English stat (max 44 chars)",
    "proof_header": "CONTRAST A → OUTCOME B",
    "proof_rows": [
      {{"label": "SHORT WIN", "pct": 0.95, "val": "4.8 GB", "count_to": 5, "count_suffix": " GB", "tone": "green"}},
      {{"label": "SHORT MID", "pct": 0.50, "val": "32 GB", "tone": "gray"}},
      {{"label": "SHORT OLD", "pct": 0.16, "val": "160 GB", "tone": "red"}}
    ],
    "proof_line1": "2-4 crisp twist words",
    "proof_line2": "2-4 punchy payoff words",
    "morph_header_active": "2027 BREAKTHROUGH",
    "morph_header_done": "VERIFIED · LIVE",
    "morph_left_tag": "2027 AI",
    "morph_right_before": "OLD WAY",
    "morph_right_after": "NEW WIN",
    "timer_target_sec": 12,
    "morph_line1": "2-4 crisp takeaway words",
    "morph_line2": "2-4 memorable closing words",
    "vo_beat1": "8-12 spoken words: mind-blowing curiosity hook for ElevenLabs.",
    "vo_beat2": "10-14 spoken words: plain-English stakes and twist for ElevenLabs.",
    "vo_beat3": "10-15 spoken words: how it works and concrete proof for ElevenLabs.",
    "vo_beat4": "8-12 spoken words: 2027 takeaway + debate question for comments.",
    "vo_act4": "Olven Tech. Built clean."
  }},
  "captions": {{
    "linkedin": "...",
    "instagram": "...",
    "facebook": "...",
    "threads": "...",
    "x": "..."
  }}
}}"""

    feedback = ""
    for attempt in range(1, max_retries + 1):
        prompt = base_user_prompt + (
            f"\n\nPREVIOUS ATTEMPT FAILED VALIDATION — FIX EVERY ISSUE:\n{feedback}"
            if feedback
            else ""
        )
        try:
            if provider == "gemini":
                raw, model_used = _call_gemini_text(api_key, system_prompt, prompt, json_mode=True, use_google_search=False)
            elif provider == "openai":
                raw, model_used = _call_openai(api_key, system_prompt, prompt, json_mode=True)
            else:
                raw, model_used = _call_anthropic(api_key, system_prompt, prompt)
            spec = _extract_json_object(raw)
        except Exception as exc:
            print(f"  [Live LLM {provider} attempt {attempt}/{max_retries}] Request/JSON error: {exc}")
            feedback = f"Return strictly valid raw JSON. Error: {exc}"
            continue

        spec["content_pillar"] = pillar
        spec["viral_format"] = viral_format
        spec["visual_archetype"] = chosen_poster
        spec["editorial_mode"] = chosen_poster
        spec["poster_layout"] = rig["poster_layout"]
        spec["reel_mode"] = rig["reel_mode"]
        spec["accent_hex"] = rig["accent_hex"]
        spec["art_engine"] = "olven-11.0-viral-2027-studio"
        spec["icon_scene"] = spec.get("icon_scene") if spec.get("icon_scene") in MONO_ICON_SCENES else rig["fallback_icon"]

        if isinstance(spec.get("reel_script"), dict):
            rs = spec["reel_script"]
            rs["viral_format"] = viral_format
            rs["accent_hex"] = rig["accent_hex"]
            rs["world"] = chosen_poster
            rs["icon_scene"] = spec["icon_scene"]
            rs["vo_act1"] = rs.get("vo_beat1") or rs.get("vo_act1") or ""
            rs["vo_act2"] = rs.get("vo_beat2") or rs.get("vo_act2") or ""
            rs["vo_act3"] = rs.get("vo_beat3") or rs.get("vo_act3") or ""
            rs["vo_act4"] = "Olven Tech. Built clean."
            rs["act2_engine"] = rig["act2_engine"]
            rs["act3_engine"] = rig["act3_engine"]
            rs["trans_1_2"] = rig["trans_1_2"]
            rs["trans_2_3"] = rig["trans_2_3"]
            rs["act1_bg"] = rig["act1_bg"]
            rs["act2_bg"] = rig["act2_bg"]
            rs["act3_bg"] = rig["act3_bg"]
            rs["screen_drama"] = spec.get("screen_drama") or {}
        if brief:
            spec.setdefault("source_signal", brief.get("source_title", ""))
            spec.setdefault("source_url", brief.get("source_url", ""))
            spec.setdefault("verified_facts", brief.get("verified_facts", []))
        spec["generation_mode"] = f"LIVE_LLM:{model_used}"

        errs = _validate_candidate_spec(spec, memory)
        if not errs:
            print(
                f"  [Live LLM {model_used} 2027 PASS on attempt {attempt}/{max_retries}] "
                f"format={viral_format} | pillar={pillar} | world={chosen_poster} | "
                f"layout={rig['poster_layout']} | yt='{spec.get('youtube_title', '')[:58]}'"
            )
            return spec, f"LIVE_LLM:{model_used}"

        print(f"  [Live LLM {model_used} attempt {attempt}/{max_retries}] Rejected ({len(errs)} issues):")
        for e in errs[:6]:
            print(f"    - {e}")
        feedback = "\n".join(f"- {e}" for e in errs)

    return None, f"LLM_FAILED:{provider}"


def _classify_and_normalize_color(r: int, g: int, b: int) -> tuple[bool, str]:
    """Enforces pure Olven Monochrome + surgical #FF2424 / #0057FF / #00C853 accents ONLY."""
    spread = max(r, g, b) - min(r, g, b)
    if spread <= 16:
        return True, f"#{r:02X}{g:02X}{b:02X}"
    if r >= 175 and g <= 95 and b <= 95:
        return True, "#FF2424"
    if b >= 170 and r <= 85 and g <= 135:
        return True, "#0057FF"
    if g >= 145 and r <= 85 and b <= 115:
        return True, "#00C853"
    return False, f"#{r:02X}{g:02X}{b:02X}"


def validate_and_sanitize_svg(
    raw_svg: str,
    expected_w: int,
    expected_h: int,
    label: str = "poster_svg",
    used_fingerprints: set[str] | None = None,
    min_prims: int = 8,
) -> tuple[str | None, str, list[str]]:
    """
    Hard programmatic gate for LLM-crafted bespoke monochrome SVGs:
      - Strict XML parse, zero scripts/event-handlers/foreignObject/external URLs
      - Exact viewBox, >= 8 geometric vector primitives, <= 9 short text labels
      - Pure Monochrome + surgical #FF2424 / #0057FF / #00C853 color enforcement
      - Geometry fingerprint deduplication against forever memory
    """
    errors: list[str] = []
    if not isinstance(raw_svg, str) or "<svg" not in raw_svg.lower():
        return None, "", [f"{label}: missing <svg> root element."]

    s = raw_svg.strip()
    m = re.search(r"<svg\b[\s\S]*?</svg>", s, flags=re.IGNORECASE)
    if not m:
        return None, "", [f"{label}: incomplete <svg>...</svg> block."]
    svg = m.group(0)

    # Security & cleanliness checks
    lower = svg.lower()
    for bad in ("<script", "<foreignobject", "<iframe", "<embed", "<object", "javascript:", "data:text/html"):
        if bad in lower:
            errors.append(f"{label}: forbidden construct '{bad}'.")
    if re.search(r"\son[a-z]+\s*=", lower):
        errors.append(f"{label}: forbidden inline event handler attribute.")
    for u in re.findall(r"https?://[^\s\"'<>]+", svg, flags=re.IGNORECASE):
        if "www.w3.org/2000/svg" not in u.lower() and "www.w3.org/1999/xlink" not in u.lower():
            errors.append(f"{label}: forbidden external URL '{u}'.")

    # Normalize & audit hex colors
    off_brand: set[str] = set()

    def _hex_repl(match: re.Match) -> str:
        hx = match.group(1)
        if len(hx) == 3:
            r, g, b = int(hx[0] * 2, 16), int(hx[1] * 2, 16), int(hx[2] * 2, 16)
        elif len(hx) == 6:
            r, g, b = int(hx[0:2], 16), int(hx[2:4], 16), int(hx[4:6], 16)
        else:
            return match.group(0)
        ok, norm = _classify_and_normalize_color(r, g, b)
        if not ok:
            off_brand.add(f"#{hx}")
            return match.group(0)
        return norm

    svg = re.sub(r"#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})\b", _hex_repl, svg)

    def _rgba_repl(match: re.Match) -> str:
        fn = match.group(1).lower()
        r, g, b = int(match.group(2)), int(match.group(3)), int(match.group(4))
        a = match.group(5)
        ok, norm = _classify_and_normalize_color(r, g, b)
        if not ok:
            off_brand.add(match.group(0))
            return match.group(0)
        nr, ng, nb = int(norm[1:3], 16), int(norm[3:5], 16), int(norm[5:7], 16)
        return f"rgba({nr},{ng},{nb},{a.strip()})" if (fn == "rgba" and a is not None) else f"rgb({nr},{ng},{nb})"

    svg = re.sub(
        r"\b(rgba?)\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})(?:\s*,\s*([0-9.]+))?\s*\)",
        _rgba_repl,
        svg,
        flags=re.IGNORECASE,
    )
    if off_brand:
        errors.append(
            f"{label}: off-brand non-monochrome colors detected {sorted(off_brand)[:5]}. "
            f"Use ONLY var(--fg)/var(--bg)/var(--dim)/var(--surf)/var(--border)/var(--ring), pure grayscale, #FF2424, #0057FF, #00C853."
        )

    # Strict XML parse
    try:
        root = ET.fromstring(svg)
    except Exception as exc:
        return None, "", [f"{label}: invalid XML syntax ({exc}). Escape '&' as '&amp;' and close all tags."]

    # Strip namespace prefixes for inspection
    def _tag(el: ET.Element) -> str:
        return el.tag.split("}")[-1].lower()

    if _tag(root) != "svg":
        return None, "", [f"{label}: root element must be <svg>."]

    # Normalize root dimensions & viewBox
    root.set("viewBox", f"0 0 {expected_w} {expected_h}")
    root.set("width", "100%")
    root.set("height", "100%")
    root.set("preserveAspectRatio", "xMidYMid meet")

    prim_tags = {"path", "rect", "circle", "line", "polygon", "polyline", "ellipse"}
    prim_count = 0
    text_nodes = 0
    geom_sig_parts: list[str] = []

    for el in root.iter():
        t = _tag(el)
        if t in prim_tags:
            prim_count += 1
            geom_sig_parts.append(
                f"{t}:{el.get('d', '')[:32]}:{el.get('r', '')}:{el.get('width', '')}:{el.get('height', '')}"
            )
        elif t == "text":
            txt = "".join(el.itertext()).strip()
            if txt:
                text_nodes += 1
                if len(txt) > 30:
                    errors.append(f"{label}: SVG <text> label too long ({len(txt)} chars): '{txt[:32]}' (max 30 chars).")
            if not el.get("font-family"):
                el.set("font-family", "IBM Plex Mono, monospace")

    if prim_count < min_prims:
        errors.append(f"{label}: too sparse ({prim_count} vector shapes; need >= {min_prims} bespoke geometric primitives).")
    if text_nodes > 9:
        errors.append(f"{label}: too many SVG text labels ({text_nodes}; max 9 to stay clean & zero-clutter).")

    fp = hashlib.sha256("|".join(geom_sig_parts).encode("utf-8")).hexdigest()[:16]
    if used_fingerprints and fp in used_fingerprints:
        errors.append(f"{label}: geometric SVG fingerprint duplicates a previous post! Draw a brand-new composition.")

    if errors:
        return None, "", errors

    ET.register_namespace("", "http://www.w3.org/2000/svg")
    clean_svg = ET.tostring(root, encoding="unicode")
    # Clean any ns0 prefixes if ElementTree generated them
    clean_svg = clean_svg.replace("ns0:", "").replace(":ns0", "")
    return clean_svg, fp, []


def generate_bespoke_editorial_art(spec: dict, out_dir: Path) -> Path | None:
    """
    STAGE 3 — OLVEN 11.0 2027 AI CINEMA VISUAL STUDIO:
    Generates bespoke photorealistic/3D studio keyframes (scene_1..3.jpg + hero_art.png)
    via Gemini Native Image Generation (Nano Banana 2.1 / Gemini 3.1 Flash Image / Imagen),
    strips 100% of EXIF/C2PA metadata via Pillow, and wires format/world/accent metadata
    for render_case_study.js and render_video.js.
    """
    memory = load_topic_memory()
    media_type = "video" if spec.get("media_type") == "video" else (
        "video" if os.environ.get("OLVEN_MEDIA_TYPE") == "video" else "image"
    )
    seq_index = int(spec.get("seq_index", 0) or 0)
    rig = choose_next_creative_rig(memory, seq_index, media_type)

    spec.setdefault("viral_format", rig["viral_format"])
    spec.setdefault("poster_layout", rig["poster_layout"])
    spec.setdefault("visual_archetype", rig["visual_archetype"])
    spec.setdefault("accent_hex", rig["accent_hex"])
    spec["art_engine"] = "olven-11.0-viral-2027-studio"
    spec["reel_mode"] = rig["reel_mode"]
    if isinstance(spec.get("reel_script"), dict):
        rs = spec["reel_script"]
        rs.setdefault("viral_format", spec["viral_format"])
        rs.setdefault("accent_hex", spec["accent_hex"])
        rs.setdefault("world", spec["visual_archetype"])
        rs.setdefault("act2_engine", rig["act2_engine"])
        rs.setdefault("act3_engine", rig["act3_engine"])
        rs.setdefault("trans_1_2", rig["trans_1_2"])
        rs.setdefault("trans_2_3", rig["trans_2_3"])
        rs.setdefault("act1_bg", rig["act1_bg"])
        rs.setdefault("act2_bg", rig["act2_bg"])
        rs.setdefault("act3_bg", rig["act3_bg"])
        rs.setdefault("screen_drama", spec.get("screen_drama") or {})

    gemini_key = os.environ.get("GEMINI_API_KEY", "").strip()
    assets_res = generate_2027_viral_assets(spec, out_dir, gemini_key)
    prompts = spec.get("scene_prompts") or []
    metaphor = str(prompts[0])[:110] if prompts else str(spec.get("headline", ""))[:110]
    spec["visual_metaphor"] = metaphor
    spec["svg_fingerprint"] = hashlib.sha256(f"{spec.get('topic_slug', '')}|{metaphor}".encode("utf-8")).hexdigest()[:16]

    if isinstance(spec.get("reel_script"), dict):
        spec["reel_script"]["scene_images"] = assets_res.get("scene_images") or []
        spec["reel_script"]["hero_art_path"] = assets_res.get("hero_art_path") or ""

    print(
        f"  [Stage 3 Olven 11.0 Visual Studio] format={spec.get('viral_format')} | "
        f"world={spec.get('visual_archetype')} | layout={spec.get('poster_layout')} | "
        f"ai_images={assets_res.get('count', 0)}",
        flush=True,
    )
    hero_p = assets_res.get("hero_art_path")
    return Path(hero_p) if hero_p and Path(hero_p).exists() else None


def pick_unposted_curated_fallback(case_notes: dict, seq_index: int, media_type: str = "image") -> dict:
    """Olven 11.0 2027 High-CTR Viral Curated Fallback (Fireship x Cleo Abram)."""
    memory = load_topic_memory()
    day_num = max(1, (int(seq_index) - 7) // 2 + 7)
    slot = "Morning" if int(seq_index) % 2 == 1 else "Evening"
    return build_2027_fallback_spec(seq_index, day_num, slot, media_type, memory)

