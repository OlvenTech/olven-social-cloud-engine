#!/usr/bin/env python3
"""
Olven Tech 14.0 — High-Retention 24-30s What-a-Story Motion Scriptwriter (live_content_generator.py)

Combines:
  - Curiosity-driven real tech, AI, cloud & software engineering stories (proven 200-1,200+ Shorts views —
    NO cold corporate brochure intros and NO silly tabloid clickbait!)
  - Compact <= 58-char YouTube Shorts titles (never truncated on mobile Shorts shelf!)
  - Tight 4-beat 24-30s voiceover scripts (~11-15 words per beat) driving 10-11 rapid ~2.2s What-a-Story
    isometric/vector/3D motion scenes (`motion_scenes` JSON object).
  - Strictly grounded in verified https://olventech.com/ facts (zero invented stats/clients, zero em-dashes).
"""
import copy
import csv
import datetime
import hashlib
import json
import os
import random
import re
import tempfile
import time
import urllib.error
import urllib.request
from pathlib import Path

from free_cinema_media import prepare_wave_media_bundle
from human_craft_studio import (
    CRAFT_FORMATS_12,
    CURATED_CRAFT_ESSAYS_12,
    OLVENTECH_VERIFIED_FACTS,
    WORLD_PALETTES_12,
    choose_next_craft_rig,
    gather_human_craft_signals,
    get_craft_pillar_for_seq,
    mark_founder_story_used,
)
from viral_cinema_episodes import (
    CURATED_VIRAL_EPISODES,
    get_palette_mood_for_seq,
    get_viral_pillar_for_seq,
)
from top_100_viral_topics import (
    ENGINE_ARCHETYPES_5,
    get_next_top100_topic,
    synthesize_spec_from_top100_topic,
)

BASE_DIR = Path(__file__).resolve().parent
TOPIC_MEMORY_FILE = BASE_DIR / "state" / "topic_memory.json"
gather_fresh_industry_signals = gather_human_craft_signals

DEFAULT_GEMINI_CASCADE = [
    "gemini-4-hydrogen",
    "gemini-3.8-flash",
    "gemini-3.6-flash",
    "gemini-3.5-flash-lite",
    "gemini-2.5-flash",
    "gemini-2.5-pro",
]
_DEAD_GEMINI_MODELS: set[str] = set()
_COOLING_GEMINI_MODELS: dict[str, float] = {}


def _normalize_text(text: str) -> str:
    return re.sub(r"\s+", " ", re.sub(r"[^a-z0-9\s]", " ", (text or "").lower())).strip()


def _word_four_grams(text: str) -> list[str]:
    words = re.findall(r"[a-z0-9]+", (text or "").lower())
    if len(words) < 4:
        return []
    return [" ".join(words[i : i + 4]) for i in range(len(words) - 3)]


def _extract_opener(text: str) -> str:
    return " ".join(re.findall(r"[a-z0-9]+", (text or "").lower())[:3])


_CODE_KEYS = {"source_url", "terminal_lines", "code_bad", "code_good", "code_file", "terminal_title", "typed_prompt"}


def _scrub_dashes(node, key_name: str = ""):
    if isinstance(node, str):
        cleaned = re.sub(r"\s*[—–]\s*", ", ", node).replace("—", ", ")
        if key_name not in _CODE_KEYS:
            cleaned = re.sub(r"\*\*([^*]+)\*\*", r"\1", cleaned)
            cleaned = re.sub(r"(?<!\w)_([^_]+)_(?!\w)", r"\1", cleaned)
            cleaned = re.sub(r"(?<!\w)\*([^*]+)\*(?!\w)", r"\1", cleaned)
            cleaned = cleaned.replace("`", "")
        return cleaned.strip()
    if isinstance(node, list):
        return [_scrub_dashes(x, key_name) for x in node]
    if isinstance(node, dict):
        return {k: _scrub_dashes(v, k) for k, v in node.items()}
    return node


def load_topic_memory() -> dict:
    if TOPIC_MEMORY_FILE.exists():
        try:
            data = json.loads(TOPIC_MEMORY_FILE.read_text(encoding="utf-8"))
            if isinstance(data, dict) and isinstance(data.get("entries"), list):
                return data
        except Exception:
            pass
    return {"version": "18.0", "entries": []}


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
    video_fmt = spec.get("video_format") or spec.get("craft_format") or "was_white_ai_agents"
    diag_type = spec.get("diagram_type") or "white_hub_snap"
    entry = {
        "day_label": day_label,
        "seq_index": seq_index,
        "date_utc": now_date,
        "media_type": media_type,
        "top100_id": spec.get("top100_id"),
        "engine_archetype": spec.get("engine_archetype", "three_3d_globe_fiber"),
        "content_pillar": spec.get("content_pillar", get_craft_pillar_for_seq(seq_index)),
        "generation_mode": generation_mode,
        "art_engine": spec.get("art_engine", "olven-18.0-3d-webgl-multiverse"),
        "craft_format": video_fmt,
        "video_format": video_fmt,
        "viral_format": video_fmt,
        "diagram_type": diag_type,
        "visual_archetype": spec.get("visual_archetype", ""),
        "poster_layout": spec.get("poster_style") or spec.get("poster_layout") or "obsidian_cinema_showcase",
        "visual_metaphor": spec.get("visual_metaphor", ""),
        "has_bespoke_svg": True,
        "svg_fingerprint": spec.get("svg_fingerprint", ""),
        "reel_mode": spec.get("reel_mode", f"olven_18_0_{spec.get('engine_archetype', 'three_3d_globe_fiber')}"),
        "topic_slug": slug,
        "headline": spec.get("headline", ""),
        "youtube_title": spec.get("youtube_title", ""),
        "poster_headline": spec.get("poster_headline", ""),
        "linkedin_opener": _extract_opener(linkedin_text),
        "linkedin_4grams": sorted(set(_word_four_grams(linkedin_text))),
        "keywords": [k.lower() for k in spec.get("keywords", [])[:10]],
        "source_signal": spec.get("source_signal", ""),
        "source_url": spec.get("source_url", ""),
    }
    entries.append(entry)
    memory["version"] = "18.0"
    memory["entries"] = entries
    save_topic_memory(memory)

    if spec.get("_founder_story_id"):
        mark_founder_story_used(spec["_founder_story_id"])
    return entry


def check_memory_uniqueness(spec: dict, linkedin_text: str, memory: dict | None = None) -> list[str]:
    if memory is None:
        memory = load_topic_memory()
    entries = memory.get("entries", [])
    errors = []

    my_poster = _normalize_text(spec.get("poster_headline", ""))
    my_headline = _normalize_text(spec.get("headline", ""))
    my_yt = _normalize_text(re.sub(r"#shorts\b", "", spec.get("youtube_title", ""), flags=re.IGNORECASE))
    my_slug = (spec.get("topic_slug") or "").strip().lower()
    my_url = (spec.get("source_url") or "").strip().rstrip("/").lower()
    my_sig = _normalize_text(spec.get("source_signal", ""))
    my_opener = _extract_opener(linkedin_text)
    my_grams = set(_word_four_grams(linkedin_text))
    stop = {"with", "from", "that", "this", "into", "your", "their", "about", "what", "when", "where", "which", "while", "how", "why", "will", "build", "built", "software", "systems", "system", "code", "real", "data", "tech", "work", "teams", "olven"}
    my_headline_tokens = {w for w in re.findall(r"[a-z0-9]+", f"{my_headline} {my_yt}") if len(w) >= 4 and w not in stop}

    for idx, entry in enumerate(entries):
        ref = entry.get("day_label") or entry.get("topic_slug") or "past post"
        is_recent = idx >= max(0, len(entries) - 4)
        old_poster = _normalize_text(entry.get("poster_headline", ""))
        old_headline = _normalize_text(entry.get("headline", ""))
        old_yt = _normalize_text(re.sub(r"#shorts\b", "", entry.get("youtube_title", ""), flags=re.IGNORECASE))
        old_slug = (entry.get("topic_slug") or "").strip().lower()
        old_url = (entry.get("source_url") or "").strip().rstrip("/").lower()
        old_sig = _normalize_text(entry.get("source_signal", ""))
        old_opener = (entry.get("linkedin_opener") or "").strip().lower()
        old_grams = set(entry.get("linkedin_4grams") or [])

        if my_url and old_url and "olventech.com" not in my_url and my_url == old_url:
            errors.append(f"[FOREVER MEMORY BLOCK] source_url '{my_url}' already posted on {ref}. Pick a brand-new live signal!")
        if my_sig and old_sig and len(my_sig) >= 16 and my_sig == old_sig:
            errors.append(f"[FOREVER MEMORY BLOCK] source_signal matches {ref}. Pick a completely different story!")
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
        old_tokens = {w for w in re.findall(r"[a-z0-9]+", f"{old_headline} {old_yt}") if len(w) >= 4 and w not in stop}
        if my_headline_tokens and old_tokens:
            jaccard = len(my_headline_tokens & old_tokens) / len(my_headline_tokens | old_tokens)
            max_jacc = 0.34 if is_recent else 0.52
            if jaccard >= max_jacc:
                errors.append(
                    f"[FOREVER MEMORY BLOCK] Topic too similar ({jaccard*100:.0f}% overlap) to {ref}: '{entry.get('headline')}'. Rotate to a completely fresh tech domain!"
                )
    return errors


def choose_next_visual_worlds(memory: dict, seq_index: int, media_type: str = "image") -> tuple[str, str]:
    rig = choose_next_craft_rig(memory, seq_index)
    return rig["visual_archetype"], rig["reel_mode"]


def choose_next_creative_rig(memory: dict, seq_index: int, media_type: str = "image") -> dict:
    return choose_next_craft_rig(memory, seq_index)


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


def _urlopen_with_backoff(req: urllib.request.Request, model_label: str, timeout: int = 38, max_tries: int = 2):
    for attempt in range(1, max_tries + 1):
        try:
            with urllib.request.urlopen(req, timeout=timeout) as resp:
                return json.loads(resp.read().decode("utf-8"))
        except urllib.error.HTTPError as he:
            if he.code in (429, 500, 502, 503, 504) and attempt < max_tries:
                retry_hdr = he.headers.get("Retry-After") if he.headers else None
                try:
                    wait_s = min(8.0, float(retry_hdr)) if retry_hdr else (2.0 * attempt + random.uniform(0.3, 0.8))
                except Exception:
                    wait_s = 2.5 * attempt
                print(f"  [Backoff] {model_label} HTTP {he.code} (attempt {attempt}/{max_tries}) -> retrying in {wait_s:.1f}s...")
                time.sleep(wait_s)
                continue
            raise
        except Exception as exc:
            if attempt < max_tries and ("timed out" in str(exc).lower() or "reset" in str(exc).lower()):
                wait_s = 2.0 * attempt + random.uniform(0.3, 0.7)
                print(f"  [Backoff] {model_label} transient error ({exc}) -> retrying in {wait_s:.1f}s...")
                time.sleep(wait_s)
                continue
            raise


def _call_gemini_text(
    api_key: str,
    system_prompt: str,
    user_prompt: str,
    json_mode: bool = True,
    preferred_models: list[str] | None = None,
    max_tries: int = 2,
) -> tuple[str, str]:
    last_err = None
    now_ts = time.time()
    raw_cascade = _get_gemini_model_cascade(preferred_models)
    live_models = [m for m in raw_cascade if m not in _DEAD_GEMINI_MODELS]
    ready = [m for m in live_models if _COOLING_GEMINI_MODELS.get(m, 0.0) <= now_ts]
    cooling = [m for m in live_models if _COOLING_GEMINI_MODELS.get(m, 0.0) > now_ts]
    ordered = ready + cooling

    for model in ordered:
        payload: dict = {
            "system_instruction": {"parts": [{"text": system_prompt}]},
            "contents": [{"role": "user", "parts": [{"text": user_prompt}]}],
        }
        if json_mode:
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
                data = _urlopen_with_backoff(req, model, timeout=38, max_tries=max_tries)
                parts = data["candidates"][0]["content"]["parts"]
                text = "".join(p.get("text", "") for p in parts if "text" in p).strip()
                if text:
                    return text, model
            except urllib.error.HTTPError as he:
                body = he.read().decode("utf-8", errors="ignore")[:220]
                last_err = f"{model} HTTP {he.code}: {body}"
                if he.code == 404:
                    _DEAD_GEMINI_MODELS.add(model)
                    print(f"  [Gemini cascade] {model} HTTP 404 (not found), trying next...")
                    break
                if he.code in (400, 403, 429, 500, 502, 503, 504):
                    if he.code == 429:
                        _COOLING_GEMINI_MODELS[model] = time.time() + 180.0
                    print(f"  [Gemini cascade] {model} unavailable (HTTP {he.code}), trying next...")
                    break
                raise
            except Exception as exc:
                last_err = f"{model} error: {exc}"
                print(f"  [Gemini cascade] {model} failed ({exc}), trying next...")
                break
    raise RuntimeError(f"All Gemini cascade models failed: {last_err}")


def _call_openai(api_key: str, system_prompt: str, user_prompt: str, json_mode: bool = True) -> tuple[str, str]:
    model = os.environ.get("OPENAI_MODEL", "gpt-4o").strip() or "gpt-4o"
    url = "https://api.openai.com/v1/chat/completions"
    payload: dict = {
        "model": model,
        "temperature": 0.72,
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
    data = _urlopen_with_backoff(req, model, timeout=60, max_tries=2)
    return data["choices"][0]["message"]["content"], model


def _call_anthropic(api_key: str, system_prompt: str, user_prompt: str) -> tuple[str, str]:
    model = os.environ.get("ANTHROPIC_MODEL", "claude-sonnet-4-20250514").strip() or "claude-sonnet-4-20250514"
    url = "https://api.anthropic.com/v1/messages"
    payload = {
        "model": model,
        "max_tokens": 3000,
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
    data = _urlopen_with_backoff(req, model, timeout=60, max_tries=2)
    return "".join(b.get("text", "") for b in data.get("content", []) if b.get("type") == "text"), model


def _extract_json_object(raw_text: str) -> dict:
    s = (raw_text or "").strip()
    if s.startswith("```"):
        s = re.sub(r"^```(?:json)?\s*", "", s)
        s = re.sub(r"\s*```$", "", s)
    start = s.find("{")
    end = s.rfind("}")
    if start == -1 or end == -1 or end <= start:
        raise ValueError("LLM response did not contain a valid JSON object")
    return json.loads(s[start : end + 1])


def _format_signals_brief(signals: dict) -> str:
    lines = []
    founder = signals.get("founder_story")
    if founder:
        lines.append(
            "### PRIORITY 0 — REAL FOUNDER STORY FROM OLVEN TECH (MUST USE THIS STORY!):\n"
            f"- Author: {founder.get('author', 'Olven Tech Founder')}\n"
            f"- Topic: {founder.get('topic', '')}\n"
            f"- Story / Note: {founder.get('note', '')}\n"
        )
    cd = signals.get("cooldown_terms") or []
    if cd:
        lines.append(
            "### THEME COOLDOWN (ALREADY COVERED IN LAST 3 WAVES — AVOID THESE ANGLES TODAY!):\n"
            f"- Do NOT write another story about: {', '.join(cd[:14])}\n"
        )
    essays = signals.get("craft_essays") or []
    if essays:
        lines.append("### TOP FRESH LIVE TECH, AI, CLOUD & ENGINEERING SIGNALS (PICK ONE & COPY ITS EXACT URL INTO source_url!):")
        for idx, item in enumerate(essays[:12], 1):
            lines.append(
                f"{idx}. [{item.get('source', 'Tech')} · {item.get('points', 0)} pts] {item.get('title', '')}\n"
                f"   URL: {item.get('url', '')}"
            )
    excerpts = signals.get("article_excerpts") or []
    if excerpts:
        lines.append("\n### CONTEXT EXCERPTS (USE ONLY REAL VERIFIED FACTS & NUMBERS FROM HERE!):")
        for ex in excerpts[:3]:
            lines.append(f"- {ex['title']} ({ex.get('url', '')}): {ex['excerpt'][:460]}")
    return "\n".join(lines) or "- Pick a real, high-curiosity AI, cloud, or software engineering architecture insight."


def _format_guidance(video_format: str, pillar: str) -> str:
    pillar_notes = {
        "VIRAL_MECHANISM": (
            "CONTENT PILLAR: VIRAL 'HOW IT ACTUALLY WORKS' & SCALE BREAKDOWN (@Cloud-Codes / @ByteByteGo 500K-2.5M style).\n"
            "Pick a fascinating, universally curious engineering mechanism, scale puzzle, or real live signal "
            "(e.g., how Redis hits 100x speed, how compression shrinks 1 GB to 400 MB, how 1 line of SQL locks 300M rows, "
            "or a fresh concrete systems breakthrough from LIVE SIGNALS). Use real numbers, one crisp physical analogy, "
            "and an honest 'Here's the catch' twist!"
        ),
        "TRICKY_SYSTEM_DESIGN": (
            "CONTENT PILLAR: TRICKY PRODUCTION & SYSTEM DESIGN SCENARIO (@KodeKloud 666K-785K style).\n"
            "Frame a high-stakes, concrete failure puzzle that shocks engineers and CTOs "
            "(e.g., 50,000 failed logins freezing checkout, slow webhooks double-charging cards, unindexed foreign keys freezing Black Friday, "
            "retry storms melting connection pools, or a live outage/architecture story from LIVE SIGNALS). "
            "Walk through exact math -> why 2 naive fixes backfire -> the 3-move production fix!"
        ),
        "AI_MATH_AND_CATCH": (
            "CONTENT PILLAR: FRESH AI & HARDWARE REALITY CHECK + 'THE CATCH' (@Cloud-Codes 128K-539K style).\n"
            "Pick the most exciting concrete AI, local-model, GPU/VRAM, compiler, or dev-infra launch from LIVE SIGNALS "
            "(NEVER narrow patch notes!). Open with an impossible-sounding concrete constraint/number, walk through real math, "
            "expose the honest engineering catch ('Here's the catch...'), and show the real architecture takeaway."
        ),
        "OLVEN_CLIENT_CRAFT": (
            "CONTENT PILLAR: TACTILE CLIENT WORKFLOW TRANSFORMATION (Skuvo / Stripe / Olven Tech Inbound Lead Engine).\n"
            "Show a recognizable real-world business bottleneck Olven Technologies genuinely solves (disconnected spreadsheets breaking inventory, "
            "manual order/invoice drift, fragile SaaS glue, cloud bill sprawl, custom AI/workflow software like Skuvo or Edict). "
            "Keep Act 1-3 purely about the painful real-world mechanism, Act 4 about why naive tool-gluing fails, "
            "and Act 5 showing the clean custom-engineered architecture by Olven Tech!"
        ),
    }
    return (
        f"ENGINE: Olven Tech 17.0 — 6-Act 3D Isometric Kinetic Cinema (50-65s High-Retention Deep Breakdown | {video_format})\n"
        f"{pillar_notes.get(pillar, pillar_notes['VIRAL_MECHANISM'])}\n"
        "6-ACT VIRAL STRUCTURE (PROVEN ACROSS @Cloud-Codes 539K & @KodeKloud 785K):\n"
        "- Act 1 (`vo_beat1`, 18-28 words): Impossible constraint or scale-shock paradox hook in FIRST 5 WORDS! Zero greetings, ZERO mention of Olven.\n"
        "- Act 2 (`vo_beat2`, 18-28 words): The hidden mechanism + concrete engineering math (real ms, GB, cores, throughput, or cost numbers).\n"
        "- Act 3 (`vo_beat3`, 16-26 words): The real bottleneck / queue cascade burying real users or revenue.\n"
        "- Act 4 (`vo_beat4`, 18-28 words): 'Here's the catch.' Expose why 2 obvious naive fixes backfire (e.g., auto-scaling explodes bills, blocking 1 IP fails).\n"
        "- Act 5 (`vo_beat5`, 22-34 words): The 3-move production architecture fix with concrete before->after result.\n"
        "- Act 6 (`vo_beat6`, 10-18 words): Razor-sharp 1-sentence verdict + provocative open-loop engineering question that sparks comments!"
    )


def _validate_candidate_spec(spec: dict, memory: dict, signals: dict | None = None, video_format: str = "") -> list[str]:
    from lint_human_quality import lint_caption

    errors = []
    for req_key in ("topic_slug", "headline", "poster_line1", "poster_line2", "explainer", "cinema_3d", "reel_script", "captions"):
        if not spec.get(req_key):
            errors.append(f"Missing required field: '{req_key}'")

    pillar = spec.get("content_pillar", "VIRAL_MECHANISM")
    has_live_signals = bool((signals or {}).get("craft_essays")) and not (signals or {}).get("founder_story")
    if has_live_signals and pillar == "AI_MATH_AND_CATCH" and not spec.get("top100_id"):
        s_url = str(spec.get("source_url") or "").strip().lower()
        if not s_url or "olventech.com" in s_url or not s_url.startswith("http"):
            errors.append("source_url MUST be copied verbatim from one of the LIVE SIGNALS URLs above for AI_MATH_AND_CATCH waves!")

    l1 = (spec.get("poster_line1") or "").strip()
    l2 = (spec.get("poster_line2") or "").strip()
    spec["poster_headline"] = f"{l1}\n{l2}".strip()
    wc = len(spec["poster_headline"].split())
    if wc < 2 or wc > 8:
        errors.append(f"poster_line1 + poster_line2 must be punchy 2-8 billboard words, got {wc}.")

    yt_title = (spec.get("youtube_title") or "").strip()
    clean_yt = re.sub(r"\s*#shorts\b", "", yt_title, flags=re.IGNORECASE).strip()
    if not clean_yt or len(clean_yt) > 64:
        errors.append(f"youtube_title must be punchy and <= 64 chars (got {len(clean_yt)}: '{clean_yt}').")
    if re.match(r"^(architecting|building resilient|replacing operational|leveraging|streamlining|eliminating operational)\b", clean_yt.lower()):
        errors.append("youtube_title sounds like a dry corporate brochure. Name the real number, failure, or mechanism upfront!")
    spec["youtube_title"] = clean_yt

    cd_terms = set((signals or {}).get("cooldown_terms") or [])
    if "agents" in cd_terms and re.search(r"\b(ai agents?|prompt rules?|prompt boundaries)\b", clean_yt.lower()):
        errors.append("youtube_title repeats the cooled-down AI-agents angle from the last 3 waves. Pick a fresh systems/DB/backend/hardware/cloud angle!")

    rs = spec.get("reel_script") or {}
    total_vo_words = 0
    for idx in range(1, 7):
        bk = f"vo_beat{idx}"
        txt_b = str(rs.get(bk) or "").strip()
        wcnt = len(txt_b.split())
        total_vo_words += wcnt
        min_w = 8 if idx == 6 else 13
        max_w = 24 if idx == 6 else 38
        if wcnt < min_w or wcnt > max_w:
            errors.append(f"reel_script.{bk} must be {min_w}-{max_w} crisp spoken words (got {wcnt}).")
        if "!" in txt_b:
            errors.append(f"reel_script.{bk} contains an exclamation mark. Keep tone calm, sharp, and confident.")
        if idx == 1 and "olven" in txt_b.lower():
            errors.append("reel_script.vo_beat1 mentions Olven in the opening hook. Earn full attention first!")
    if total_vo_words < 85 or total_vo_words > 175:
        errors.append(f"Total 6-act voiceover ({total_vo_words} words) must be 85-175 words for the 45-64s @Cloud-Codes/@KodeKloud retention window.")

    c3 = spec.get("cinema_3d") or {}
    if not isinstance(c3, dict):
        errors.append("cinema_3d must be a valid JSON object containing act1..act6.")
    else:
        for ak in ("act1", "act2", "act3", "act4", "act5", "act6"):
            if not isinstance(c3.get(ak), dict) or not c3.get(ak):
                errors.append(f"cinema_3d missing '{ak}' object")
        a1 = c3.get("act1") or {}
        if not a1.get("title_l1") or not a1.get("title_l2"):
            errors.append("cinema_3d.act1 must include punchy title_l1 and title_l2.")
        a3 = c3.get("act3") or {}
        cl = a3.get("core_labels")
        if not isinstance(cl, list) or len(cl) != 4:
            errors.append("cinema_3d.act3.core_labels must contain exactly 4 short labels (<= 10 chars each).")
        a5 = c3.get("act5") or {}
        st = a5.get("steps")
        if not isinstance(st, list) or len(st) != 4:
            errors.append("cinema_3d.act5.steps must contain exactly 4 {lbl, val} objects.")

    a1 = (c3.get("act1") or {}) if isinstance(c3, dict) else {}
    a5 = (c3.get("act5") or {}) if isinstance(c3, dict) else {}
    a6 = (c3.get("act6") or {}) if isinstance(c3, dict) else {}
    ms = spec.setdefault("motion_scenes", {})
    ms.setdefault("hook_l1", a1.get("title_l1") or spec.get("poster_line1") or "Real systems")
    ms.setdefault("hook_l2", a1.get("title_l2") or spec.get("poster_line2") or "in production.")
    ms.setdefault("mid_hook", a5.get("title_l1") or "Production fix.")
    ms.setdefault("problem_caption", a1.get("victim_fail") or "Hidden bottleneck.")
    ms.setdefault("hub_caption", a5.get("title_l2") or "Engineered clean.")
    ms.setdefault("payoff_caption", a6.get("question_pill") or "Built clean.")
    ms.setdefault("portfolio_feature", "skuvo")

    ex = spec.get("explainer") or {}
    if not isinstance(ex.get("pipeline_steps"), list) or len(ex["pipeline_steps"]) != 3:
        errors.append("explainer.pipeline_steps must contain 3 crisp stage labels (for posters).")
    if not isinstance(ex.get("outcomes"), list) or len(ex["outcomes"]) != 3:
        errors.append("explainer.outcomes must contain 3 crisp outcome objects (for posters).")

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


def next_research_episode(memory: dict) -> dict | None:
    """Run one finite series after the contextual language pilot, using existing wave memory."""
    taken = {e.get("topic_slug") for e in memory.get("entries", [])}
    if "ai-bank-context-test" not in taken:
        return None
    with (BASE_DIR / "research" / "episodes.csv").open(encoding="utf-8", newline="") as f:
        for row in csv.DictReader(f):
            rank = int(row["rank"])
            slug = f"olven-experiment-{rank:03d}"
            if rank == 81 or slug in taken:  # The pilot covers attention.
                continue
            return {
                "id": 1000 + rank, "topic_slug": slug, "title": row["title"],
                "demonstration": row["demonstration"], "series_tag": "FIELD TEST",
            }
    return None


def generate_live_spec_with_llm(
    day_num: int,
    slot: str,
    seq_index: int,
    signals: dict,
    media_type: str = "video",
    max_retries: int = 4,
) -> tuple[dict | None, str]:
    """
    STAGE 2 (Olven Tech 18.0 — Top-100 Million-View Faceless Viral + 3D WebGL Multiverse Scriptwriter):
    Pulls the next unposted topic from TOP_100_VIRAL_TOPICS (interleaved across 5 distinct visual engines)
    and directs the live LLM to craft a 10M-100M-grade 6-act script inspired by @zackdfilms, @BranchEducation,
    @kurzgesagt, @Veritasium, @Uncoveringwhy, @Cloud-Codes, and @KodeKloud.
    """
    # Keep the spoken examples synchronized with the hand-animated sequence.
    if not signals.get("founder_story"):
        memory = load_topic_memory()
        if get_next_top100_topic(seq_index, memory)["topic_slug"] == "ai-bank-context-test":
            spec = build_craft_fallback_spec(seq_index, day_num, slot, media_type, memory)
            return spec, spec["generation_mode"]

    provider, api_key = _detect_llm_provider()
    if not provider or not api_key:
        return None, "NO_LLM_KEY"

    memory = load_topic_memory()
    research = next_research_episode(memory) if media_type == "video" and not signals.get("founder_story") else None
    if research:
        from top_100_viral_topics import TOP_100_VIRAL_TOPICS
        # Keep the existing five visual worlds rotating independently of the reference rank.
        engine_archetype = TOP_100_VIRAL_TOPICS[seq_index % 5]["engine_archetype"]
        pillar = "VIRAL_MECHANISM"
        top100 = research
    else:
        top100 = get_next_top100_topic(seq_index, memory)
        engine_archetype = top100["engine_archetype"]
        pillar = top100["content_pillar"]
    palette_mood = get_palette_mood_for_seq(seq_index)
    rig = choose_next_craft_rig(memory, seq_index)
    chosen_world = rig["visual_archetype"]
    video_format = rig["video_format"]
    diagram_type = rig["diagram_type"]
    poster_style = rig["poster_style"]

    founder = signals.get("founder_story")
    if founder:
        pillar = "OLVEN_CLIENT_CRAFT"
        engine_archetype = "isometric_systems_cinema"
        top100 = None
        if founder.get("preferred_format") in CRAFT_FORMATS_12:
            video_format = founder["preferred_format"]
            rig["video_format"] = video_format
            rig["craft_format"] = video_format

    past_entries = memory.get("entries", [])
    past_summary = "\n".join(
        f"- {e.get('day_label')}: {e.get('headline')} (slug: {e.get('topic_slug', '')})"
        for e in past_entries[-45:]
    ) or "- None yet."

    fmt_guide = _format_guidance(video_format, pillar)
    world_label = WORLD_PALETTES_12[chosen_world]["label"]
    assigned_brief = ""
    if research:
        assigned_brief = (
            f"Original Olven field test: {research['title']}. "
            f"Storyboard: {research['demonstration']}. "
            "Use an illustrative simulation. Start with a visible puzzle, let viewers predict, "
            "change one variable, explain the mechanism, then give a transfer test. "
            "Keep labels under five words. Use counts from the example itself. "
            "Never invent performance figures, named incidents, evidence or quotations. "
            "No claims about real-world outcomes or instructions for hazardous experiments."
        )
    elif top100:
        assigned_brief = (
            f"ASSIGNED TOP-100 MILLION-VIEW TOPIC (#{top100['id']:03d}/100 — MUST USE THIS EXACT TOPIC & SLUG!):\n"
            f"- topic_slug: {top100['topic_slug']}\n"
            f"- title: {top100['title']}\n"
            f"- 3D visual engine: {engine_archetype}\n"
            f"- headline visual hooks: {top100['hook_l1']} / {top100['hook_l2']}\n"
            f"- anchor metrics: {top100['metric_a']} | {top100['metric_b']}\n"
            f"- narrative spine to elevate (make it even sharper, more visual & vivid!):\n"
            f"  * Act 1 Hook: {top100['hook_vo']}\n"
            f"  * Act 2 Mechanism: {top100['mech_vo']}\n"
            f"  * Act 3 Breaking Point: {top100['stress_vo']}\n"
            f"  * Act 4 The Catch: {top100['catch_vo']}\n"
            f"  * Act 5 Real Engineering: {top100['fix_vo']}\n"
            f"  * Act 6 Closer: {top100['close_vo']}\n"
        )

    system_prompt = f"""You are the Lead 3D Motion Director & Viral Explainer Scriptwriter for Olven Technologies (olventech.com), producing 10M-100M-grade 45-58 second faceless 3D science, AI, hardware & systems Shorts modeled on @zackdfilms (256M views), @BranchEducation (12M), @kurzgesagt (20M), @Uncoveringwhy (65M), @Cloud-Codes (539K), and @KodeKloud (785K).

VERIFIED OLVEN TECHNOLOGIES FACTS (NEVER INVENT UNVERIFIED CLIENTS OR FAKE TESTIMONIALS!):
{OLVENTECH_VERIFIED_FACTS}

NON-NEGOTIABLE 100M-VIEW RETENTION RULES:
1. DROP STRAIGHT INTO VISUAL PHYSICAL REALITY IN THE FIRST 4 WORDS (ZERO greetings, ZERO "Have you ever wondered", ZERO corporate buzzwords!):
   - Concrete physical analogies & exact numbers in EVERY act (just like Zack D. Films' 18.4M ChatGPT breakdown & Branch Education's 12M CPU breakdown).
   - Keep sentence rhythm brisk, crystal-clear, and visualizable on a 3D stage.
   - ALWAYS deliver an unforgettable Act 4 twist ("Here is the catch...") showing why the obvious guess fails!
   - NEVER use Markdown underscores `_text_` or asterisks `**text**`, NEVER use em-dashes or exclamation marks!
2. 6-ACT SPOKEN SCRIPT (95-165 WORDS TOTAL, ZERO EXCLAMATION MARKS!):
   - Write `vo_beat1` through `vo_beat6` matching the 6 cinematic 3D acts.
   - End `vo_beat6` with a razor-sharp 1-sentence punchline + curiosity question to ignite comments!
3. EXACT `cinema_3d` CHOREOGRAPHY PAYLOAD (powers all 5 Olven 18.0 visual engines!):
   - Every visual label MUST stay ultra-compact (`title_l1` / `title_l2` <= 22 chars; `core_labels` = 4 items <= 8 chars; `steps` = 4 items `{{"lbl", "val"}}` <= 8 chars each; `stamp_a` / `stamp_b` <= 24 chars).
   - Numeric fields MUST be plain numbers (int or float).
4. CLEAN YOUTUBE TITLE (<= 58 CHARS, NO `#Shorts` SUFFIX IN TITLE!):
   - Pure curiosity-gap title like Zack D. Films / Kurzgesagt / Veritasium.
5. CLEAN SOCIAL COPY:
   - ZERO em-dashes, ZERO en-dashes, ZERO outbound URLs, ZERO exclamation marks, `0` hashtags on LinkedIn/FB/IG/Threads/X (4-5 discovery tags ONLY in `tiktok_caption`).
   - Length caps: linkedin 35-90 words (<= 640 chars); instagram/facebook 20-48 words (<= 320 chars); threads 15-38 words (<= 255 chars); x 15-36 words (<= 240 chars).
6. Output ONLY raw valid JSON."""

    if research:
        system_prompt += (
            "\nFor original field tests use only illustrative counts where a number is requested. "
            "Use a 58-character maximum title and clearly identify simulations."
        )
    default_source_signal = (
        f"Top-100 Viral #{top100['id']:03d}: {top100['title']}"
        if top100
        else "Exact title of the chosen story"
    )
    if research:
        default_source_signal = "Olven field test: " + research["title"]
    base_user_prompt = f"""TODAY (UTC): {signals.get('date_utc')} | EPISODE: Day {day_num} ({slot})
VISUAL ENGINE: {engine_archetype} | PILLAR: {pillar} | PALETTE MOOD: {palette_mood} | POSTER WORLD: {chosen_world} ({world_label}) | POSTER STYLE: {poster_style}

{assigned_brief}

{fmt_guide}

LIVE TECH & ENGINEERING SIGNALS (optional extra factual color):
{_format_signals_brief(signals)}

PAST POSTS (DO NOT REPEAT ANY SLUG, HEADLINE, OR 3-WORD OPENER):
{past_summary}

Return ONE valid JSON object with EXACTLY these keys:
{{
  "content_pillar": "{pillar}",
  "topic_slug": "{top100['topic_slug'] if top100 else 'unique-kebab-case-slug'}",
  "source_signal": "{default_source_signal}",
  "source_url": "https://olventech.com",
  "keywords": ["5", "concrete", "tech", "keywords", "here"],
  "series_tag": "{top100['series_tag'] if top100 else 'HOW IT WORKS'}",
  "headline": "Sharp 6-10 word curiosity headline (plain text, NO markdown)",
  "poster_line1": "2-3 giant billboard words (include concrete number)",
  "poster_line2": "2-3 giant italic billboard words (plain text, NO underscores)",
  "poster_accent_word": "Exact poster_line2 phrase",
  "poster_badge": "SHORT UPPERCASE BADGE (max 26 chars)",
  "takeaway_one_liner": "One crisp 8-14 word takeaway",
  "youtube_title": "Clean curiosity title <= 58 chars (NO #Shorts suffix)",
  "tiktok_caption": "2 punchy curiosity sentences + 4-5 discovery tags (#Tech #AI #Science #Engineering #OlvenTech)",
  "explainer": {{
    "pipeline_steps": ["Short Step 1", "Short Step 2", "Short Step 3"],
    "outcomes": [
      {{"num": "01", "label": "3-5 word outcome 1"}},
      {{"num": "02", "label": "3-5 word outcome 2"}},
      {{"num": "03", "label": "3-5 word outcome 3"}}
    ],
    "portfolio_feature": "skuvo or edict"
  }},
  "cinema_3d": {{
    "engine_archetype": "{engine_archetype}",
    "palette_mood": "{palette_mood}",
    "act1": {{
      "tag": "2-3 WORD PILL",
      "title_l1": "2-4 UPPERCASE WORDS (<= 22 chars)",
      "title_l2": "2-3 UPPERCASE PUNCH WORDS (<= 20 chars)",
      "endpoint": "SHORT METRIC/NODE (<= 14 chars)",
      "counter_prefix": "3-5 CHARS",
      "counter_start": 1200,
      "counter_end": 50000,
      "tower_label": "SHORT METRIC (<= 12 chars)",
      "tower_start": 65,
      "tower_end": 100,
      "victim_badge": "2 WORDS (<= 12 chars)",
      "victim_fail": "SHORT FAIL (<= 18 chars)",
      "wait_start": 6.2,
      "wait_end": 15.8
    }},
    "act2": {{
      "tag": "HOW IT WORKS",
      "title_l1": "2-4 UPPERCASE WORDS (<= 20 chars)",
      "title_l2": "CONCRETE MATH LINE (<= 20 chars)",
      "left_label": "BASELINE LABEL (<= 18 chars)",
      "left_val": "e.g. 0.001 ms",
      "right_label": "SCALE LABEL (<= 18 chars)",
      "right_val": "e.g. 1,000x FASTER",
      "dial_start": 15,
      "dial_end": 250,
      "dial_unit": "ms",
      "dial_rounds_label": "STAGE",
      "math_top": "CONCRETE EQUATION TOP (<= 34 chars)",
      "math_bottom": "= CONCRETE LIMIT (<= 28 chars)"
    }},
    "act3": {{
      "tag": "BREAKING POINT",
      "title_l1": "SHORT LINE 1 (<= 18 chars)",
      "title_l2": "SHORT LINE 2 (<= 18 chars)",
      "core_labels": ["NODE 1", "NODE 2", "NODE 3", "NODE 4"],
      "core_sub": "SHORT LOAD (<= 14 chars)",
      "queue_label": "PRESSURE QUEUE",
      "queue_start": 4000,
      "queue_end": 49812,
      "queue_unit": "ACTIVE",
      "buried_callout": "Short 4-5 word bottleneck callout",
      "bottom_punch": "One crisp 5-8 word punchline."
    }},
    "act4": {{
      "tag": "HERE'S THE CATCH",
      "title_l1": "WHY NAIVE FIXES",
      "title_l2": "BACKFIRE FAST",
      "toggle_label": "SHORT TOGGLE (<= 16 chars)",
      "invoice_header": "SHORT HEADER (<= 26 chars)",
      "fleet_start": 4,
      "fleet_end": 64,
      "fleet_unit": "x nodes",
      "row1_k": "Base scale",
      "row1_v": "4x",
      "row2_k": "Spike load",
      "row3_k": "Margin left",
      "row3_v": "0%",
      "row4_k": "Load",
      "row4_v": "100%",
      "bill_label": "FAILURE IMPACT",
      "bill_start": 100,
      "bill_end": 18400,
      "bill_unit": "x",
      "stamp_a": "UPPERCASE STAMP A (<= 24 chars)",
      "naive_quote": "\"Short naive fix quote?\"",
      "hub_label": "CORE HUB",
      "map_metric_prefix": "IMPACT SCALE:",
      "map_start": 1,
      "map_end": 10000,
      "map_suffix": "(GLOBAL)",
      "stamp_b": "UPPERCASE STAMP B (<= 24 chars)"
    }},
    "act5": {{
      "tag": "THE REAL FIX",
      "title_l1": "2-4 UPPERCASE WORDS (<= 20 chars)",
      "title_l2": "2-4 UPPERCASE WORDS (<= 20 chars)",
      "z1_title": "01  STAGE 1 TITLE (<= 26 chars)",
      "z1_badge": "SPEED BADGE (<= 22 chars)",
      "vessel_label": "SHORT CAP (<= 14 chars)",
      "shield_headline": "SHORT RESULT (<= 14 chars)",
      "shield_start": 12000,
      "shield_end": 49994,
      "shield_sub": "short counter label (<= 20 chars)",
      "z2_title": "02  STAGE 2 TITLE (<= 34 chars)",
      "steps": [
        {{"lbl": "STEP 1", "val": "VAL1"}},
        {{"lbl": "STEP 2", "val": "VAL2"}},
        {{"lbl": "STEP 3", "val": "VAL3"}},
        {{"lbl": "STEP 4", "val": "VAL4"}}
      ],
      "z3_title": "03  STAGE 3 TITLE (<= 32 chars)",
      "lane_a": "ISOLATED LANE A (<= 20 chars)",
      "lane_b": "FAST LANE B (<= 24 chars)",
      "result_big": "e.g. 12 ms",
      "result_sub": "SHORT VERIFIED RESULT (<= 28 chars)"
    }},
    "act6": {{
      "line1": "2-3 UPPERCASE WORDS (<= 18 chars)",
      "line2": "2-3 ACCENT WORDS (<= 18 chars)",
      "line3": "2-3 UPPERCASE WORDS (<= 18 chars)",
      "question_pill": "Sharp 4-7 word comment question?"
    }}
  }},
  "reel_script": {{
    "vo_beat1": "18-28 word cold-open physical paradox hook with concrete numbers (ZERO Olven, ZERO exclamation marks)",
    "vo_beat2": "18-28 word vivid 3D visual mechanism + concrete math",
    "vo_beat3": "16-26 word breaking point or scale failure",
    "vo_beat4": "18-28 word 'Here is the catch.' exposing why the obvious assumption fails",
    "vo_beat5": "22-34 word real-world engineering breakthrough with verified numbers",
    "vo_beat6": "10-18 word unforgettable verdict + curiosity question"
  }},
  "captions": {{
    "linkedin": "Sharp 2-3 short paragraphs (35-90 words, 0 hashtags, no URLs)",
    "instagram": "Crisp 2-3 lines (20-48 words, 0 hashtags)",
    "facebook": "Clear 2-3 lines (20-48 words, 0 hashtags)",
    "threads": "Sharp 2-line curiosity takeaway (15-38 words, 0 hashtags)",
    "x": "Punchy 2-3 line breakdown (15-36 words, 0 hashtags)"
  }}
}}"""

    feedback = ""
    for attempt in range(1, max_retries + 1):
        prompt = base_user_prompt + (
            f"\n\nPREVIOUS ATTEMPT FAILED QA CHECK — FIX EVERY ISSUE:\n{feedback}" if feedback else ""
        )
        try:
            if provider == "gemini":
                raw, model_used = _call_gemini_text(api_key, system_prompt, prompt, json_mode=True)
            elif provider == "openai":
                raw, model_used = _call_openai(api_key, system_prompt, prompt, json_mode=True)
            else:
                raw, model_used = _call_anthropic(api_key, system_prompt, prompt)
            spec = _extract_json_object(raw)
        except Exception as exc:
            print(f"  [Live LLM {provider} attempt {attempt}/{max_retries}] Request/JSON error: {exc}")
            feedback = f"Return strictly valid raw JSON. Error: {exc}"
            continue

        spec = _scrub_dashes(spec)
        if top100:
            spec["top100_id"] = top100["id"]
            spec["topic_slug"] = top100["topic_slug"]
        spec["engine_archetype"] = engine_archetype
        spec["content_pillar"] = pillar
        spec["craft_format"] = video_format
        spec["video_format"] = video_format
        spec["viral_format"] = video_format
        spec["poster_layout"] = poster_style
        spec["poster_style"] = poster_style
        spec["diagram_type"] = diagram_type
        spec["visual_archetype"] = chosen_world
        spec["editorial_mode"] = chosen_world
        spec["accent_hex"] = rig["accent_hex"]
        spec["reel_mode"] = f"olven_18_0_{engine_archetype}_{palette_mood}"
        spec["art_engine"] = f"olven-18.0-{engine_archetype}"
        spec["doc_id"] = f"OLVEN STUDIO #{day_num:02d} ({slot.upper()})"
        spec["seq_index"] = seq_index
        spec["generation_mode"] = f"LIVE_LLM:{model_used}:TOP100#{top100['id']:03d}" if top100 else f"LIVE_LLM:{model_used}"
        if research:
            spec["source_signal"] = default_source_signal
            spec["generation_mode"] = f"LIVE_LLM:{model_used}:FIELD_TEST#{research['id'] - 1000:03d}"
        spec["visual_metaphor"] = f"{spec.get('topic_slug', 'tech')}_{engine_archetype}_{palette_mood}_{chosen_world}"
        spec["svg_fingerprint"] = hashlib.sha256(
            f"{spec.get('topic_slug', '')}|{engine_archetype}|{palette_mood}|{day_num}".encode("utf-8")
        ).hexdigest()[:16]
        if founder and founder.get("id"):
            spec["_founder_story_id"] = founder["id"]

        if isinstance(spec.get("cinema_3d"), dict):
            spec["cinema_3d"]["engine_archetype"] = engine_archetype
            spec["cinema_3d"]["palette_mood"] = spec["cinema_3d"].get("palette_mood") or palette_mood
            if top100:
                spec["cinema_3d"]["topic_id"] = top100["id"]
                spec["cinema_3d"]["topic_slug"] = top100["topic_slug"]
        if isinstance(spec.get("reel_script"), dict):
            rs = spec["reel_script"]
            rs["video_format"] = video_format
            rs["craft_format"] = video_format
            rs["world"] = chosen_world
            rs["accent_hex"] = rig["accent_hex"]

        errs = _validate_candidate_spec(spec, memory, signals=signals, video_format=video_format)
        if not errs:
            print(
                f"  [Olven 18.0 {model_used} PASS on attempt {attempt}/{max_retries}] "
                f"top100=#{spec.get('top100_id')} | engine={engine_archetype} | mood={palette_mood} | "
                f"yt='{spec.get('youtube_title', '')}'"
            )
            return spec, spec["generation_mode"]

        print(f"  [Olven 18.0 {model_used} attempt {attempt}/{max_retries}] Rejected ({len(errs)} issues):")
        for e in errs[:6]:
            print(f"    - {e}")
        feedback = "\n".join(f"- {e}" for e in errs)

    return None, f"LLM_FAILED:{provider}"


def generate_bespoke_editorial_art(spec: dict, out_dir: Path) -> Path | None:
    """STAGE 3 (Olven Tech 18.0): Prepares poster/studio assets while True Three.js 3D & Multiverse scenes render natively."""
    memory = load_topic_memory()
    seq_index = int(spec.get("seq_index", 0) or 0)
    rig = choose_next_craft_rig(memory, seq_index)

    video_format = spec.get("video_format") or spec.get("craft_format") or rig["video_format"]
    engine_archetype = (
        spec.get("engine_archetype")
        or (spec.get("cinema_3d") or {}).get("engine_archetype")
        or ENGINE_ARCHETYPES_5[abs(seq_index) % len(ENGINE_ARCHETYPES_5)]
    )
    palette_mood = (spec.get("cinema_3d") or {}).get("palette_mood") or get_palette_mood_for_seq(seq_index)
    spec["engine_archetype"] = engine_archetype
    spec["video_format"] = video_format
    spec["craft_format"] = video_format
    spec["viral_format"] = video_format
    spec.setdefault("poster_style", rig["poster_style"])
    spec.setdefault("poster_layout", spec["poster_style"])
    spec.setdefault("diagram_type", rig["diagram_type"])
    spec.setdefault("visual_archetype", rig["visual_archetype"])
    spec.setdefault("accent_hex", rig["accent_hex"])
    spec["art_engine"] = f"olven-18.0-{engine_archetype}"
    spec["reel_mode"] = f"olven_18_0_{engine_archetype}_{palette_mood}"
    if isinstance(spec.get("cinema_3d"), dict):
        spec["cinema_3d"]["engine_archetype"] = engine_archetype

    bundle = prepare_wave_media_bundle(seq_index, video_format)
    spec["media_bundle"] = bundle

    print(
        f"  [Stage 3 Olven 18.0 Multiverse Bundle] engine={engine_archetype} | top100=#{spec.get('top100_id')} | "
        f"mood={palette_mood} | poster={spec.get('poster_style')} | world={spec.get('visual_archetype')}",
        flush=True,
    )
    return None


def build_craft_fallback_spec(seq_index: int, day_num: int, slot: str, media_type: str, memory: dict) -> dict:
    """Selects the next unposted viral topic from TOP_100_VIRAL_TOPICS (interleaved across all 5 visual engines)."""
    rig = choose_next_craft_rig(memory, seq_index)
    palette_mood = get_palette_mood_for_seq(seq_index)
    top100 = get_next_top100_topic(seq_index, memory)

    # If a bespoke full-craft episode exists in CURATED_VIRAL_EPISODES for this slug, prefer its hand-tuned cinema_3d
    bespoke_match = next((e for e in CURATED_VIRAL_EPISODES if e.get("topic_slug") == top100["topic_slug"]), None)
    if bespoke_match:
        chosen = copy.deepcopy(bespoke_match)
        chosen = _scrub_dashes(chosen)
        chosen["top100_id"] = top100["id"]
        chosen["engine_archetype"] = top100["engine_archetype"]
        chosen["youtube_title"] = re.sub(r"\s*#shorts\b", "", chosen.get("youtube_title", top100["title"]), flags=re.IGNORECASE).strip()
        chosen["video_format"] = rig["video_format"]
        chosen["craft_format"] = rig["video_format"]
        chosen["viral_format"] = rig["video_format"]
        chosen["visual_archetype"] = rig["visual_archetype"]
        chosen["editorial_mode"] = rig["visual_archetype"]
        chosen["poster_style"] = rig["poster_style"]
        chosen["poster_layout"] = rig["poster_style"]
        chosen["accent_hex"] = rig["accent_hex"]
        chosen["reel_mode"] = f"olven_18_0_{top100['engine_archetype']}_{palette_mood}"
        chosen["art_engine"] = f"olven-18.0-{top100['engine_archetype']}"
        chosen["doc_id"] = f"OLVEN STUDIO #{day_num:02d} ({slot.upper()})"
        chosen["seq_index"] = seq_index
        chosen["generation_mode"] = f"TOP100_BESPOKE_18:#{top100['id']:03d}"
        chosen["poster_headline"] = f"{chosen.get('poster_line1', '')}\n{chosen.get('poster_line2', '')}".strip()
        if isinstance(chosen.get("cinema_3d"), dict):
            chosen["cinema_3d"]["engine_archetype"] = top100["engine_archetype"]
            chosen["cinema_3d"]["palette_mood"] = chosen["cinema_3d"].get("palette_mood") or palette_mood
            chosen["cinema_3d"]["topic_id"] = top100["id"]
            chosen["cinema_3d"]["topic_slug"] = top100["topic_slug"]
    else:
        chosen = synthesize_spec_from_top100_topic(top100, seq_index, day_num, slot, rig)
        chosen = _scrub_dashes(chosen)

    chosen["visual_metaphor"] = f"{chosen.get('topic_slug', 'tech')}_{chosen['engine_archetype']}_{palette_mood}_{rig['visual_archetype']}"
    chosen["svg_fingerprint"] = hashlib.sha256(
        f"{chosen.get('topic_slug', '')}|{chosen['engine_archetype']}|{palette_mood}|{day_num}".encode("utf-8")
    ).hexdigest()[:16]
    chosen["media_bundle"] = prepare_wave_media_bundle(seq_index, chosen["video_format"])
    return chosen


def pick_unposted_curated_fallback(case_notes: dict, seq_index: int, media_type: str = "video") -> dict:
    memory = load_topic_memory()
    day_num = max(1, 47 + max(0, int(seq_index) - 87) // 4)
    slot = f"Slot{(abs(int(seq_index)) % 4) + 1}"
    return build_craft_fallback_spec(seq_index, day_num, slot, media_type, memory)
