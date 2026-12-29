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


def _scrub_dashes(node):
    if isinstance(node, str):
        cleaned = re.sub(r"\s*[—–]\s*", ", ", node)
        return cleaned.replace("—", ", ")
    if isinstance(node, list):
        return [_scrub_dashes(x) for x in node]
    if isinstance(node, dict):
        return {k: _scrub_dashes(v) for k, v in node.items()}
    return node


def load_topic_memory() -> dict:
    if TOPIC_MEMORY_FILE.exists():
        try:
            data = json.loads(TOPIC_MEMORY_FILE.read_text(encoding="utf-8"))
            if isinstance(data, dict) and isinstance(data.get("entries"), list):
                return data
        except Exception:
            pass
    return {"version": "14.0", "entries": []}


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
        "content_pillar": spec.get("content_pillar", get_craft_pillar_for_seq(seq_index)),
        "generation_mode": generation_mode,
        "art_engine": spec.get("art_engine", "olven-14.0-whatastory-motion-studio"),
        "craft_format": video_fmt,
        "video_format": video_fmt,
        "viral_format": video_fmt,
        "diagram_type": diag_type,
        "visual_archetype": spec.get("visual_archetype", ""),
        "poster_layout": spec.get("poster_style") or spec.get("poster_layout") or "obsidian_cinema_showcase",
        "visual_metaphor": spec.get("visual_metaphor", ""),
        "has_bespoke_svg": True,
        "svg_fingerprint": spec.get("svg_fingerprint", ""),
        "reel_mode": spec.get("reel_mode", f"olven_14_0_{video_fmt}"),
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
    memory["version"] = "14.1"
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
    if video_format == "agency_sizzle_fast":
        return (
            "VIDEO FORMAT: agency_sizzle_fast (20-25s Motion-The-Agency Fast Mixed-Media Showreel).\n"
            "Punchy, visually thrilling tour of real engineering craft (Skuvo, Edict, real-time GPU web, cloud systems). "
            "Beat 1 MUST still open with a sharp relatable tech observation — NEVER a boring corporate intro!"
        )
    world_notes = {
        "was_white_ai_agents": "Opens on Bright Architectural White (App-Tile Hub Snap + Sculptural White Gears + Live Typing Bar + 3D Dash).",
        "was_isometric_cloud": "Opens on Deep Emerald 3D Isometric Stacked DB Cylinders (+ Alert Clouds + White Hub + 3D Product Sweep).",
        "was_3d_telemetry_apm": "Opens on 3D Perspective-Tilted Glossy Dark Telemetry Tablet (+ Dark Precision Gears + Orbital Glow + Cinema).",
        "was_orbital_architecture": "Opens on Luminous Indigo 3D Isometric Rising Glass Prism Towers (+ Glowing Orbital Ring + White Gears + 3D Dash).",
    }
    return (
        f"VIDEO FORMAT: {video_format} (19-25s High-Retention Motion-Graphics Tech Explainer | Pillar: {pillar}).\n"
        f"Visual Style: {world_notes.get(video_format, '')}\n"
        "PROVEN WINNING RETENTION FORMULA ON THIS CHANNEL (200-1,000+ SHORTS VIEWS):\n"
        "- Beat 1 (0-4.5s): Name the SPECIFIC tool, model, benchmark, or verified number in the FIRST 5 WORDS! (e.g. 'Inferrax runs 95B AI models in 23 gigabytes of RAM.' or 'TypeScript 7.1 now imports SQL directly into typed code.'). ZERO vague corporate questions, ZERO mention of Olven in Beat 1!\n"
        "- Beat 2 (4.5-9.5s): Reveal the sharp technical bottleneck or surprising mechanism behind it.\n"
        "- Beat 3 (9.5-15s): Show the clean engineering breakthrough or architectural takeaway.\n"
        "- Beat 4 (15-20s): Ultra-crisp 8-12 word payoff connecting naturally to Olven Technologies (or Skuvo / Edict)."
    )


def _validate_candidate_spec(spec: dict, memory: dict, signals: dict | None = None, video_format: str = "") -> list[str]:
    from lint_human_quality import lint_caption

    errors = []
    for req_key in ("topic_slug", "headline", "poster_line1", "poster_line2", "explainer", "motion_scenes", "reel_script", "captions"):
        if not spec.get(req_key):
            errors.append(f"Missing required field: '{req_key}'")

    # Require real verbatim live signal URL whenever live signals are available (blocks silent source_url='olventech.com' loops!)
    has_live_signals = bool((signals or {}).get("craft_essays")) and not (signals or {}).get("founder_story")
    if has_live_signals and video_format != "agency_sizzle_fast":
        s_url = str(spec.get("source_url") or "").strip().lower()
        if not s_url or "olventech.com" in s_url or not s_url.startswith("http"):
            errors.append("source_url MUST be copied verbatim from one of the LIVE SIGNALS URLs above (never 'https://olventech.com' on tech news waves!).")

    l1 = (spec.get("poster_line1") or "").strip()
    l2 = (spec.get("poster_line2") or "").strip()
    spec["poster_headline"] = f"{l1}\n{l2}".strip()
    wc = len(spec["poster_headline"].split())
    if wc < 2 or wc > 8:
        errors.append(f"poster_line1 + poster_line2 must be punchy 2-8 billboard words, got {wc}.")

    # Anti-brochure & anti-repetitive title check
    yt_title = (spec.get("youtube_title") or "").strip()
    clean_yt = re.sub(r"\s*#shorts\b", "", yt_title, flags=re.IGNORECASE).strip()
    if not clean_yt or len(clean_yt) > 58:
        errors.append(f"youtube_title (without #Shorts) must be punchy and <= 58 chars so mobile doesn't truncate (got {len(clean_yt)} chars: '{clean_yt}').")
    if re.match(r"^(architecting|building resilient|replacing operational|leveraging|streamlining|eliminating operational)\b", clean_yt.lower()):
        errors.append("youtube_title sounds like a dry corporate brochure. Name the real tech/tool/number upfront!")
    # Block repeating "Why AI Agents..." when AI agent theme is cooling down
    cd_terms = set((signals or {}).get("cooldown_terms") or [])
    if "agents" in cd_terms and re.search(r"\b(ai agents?|prompt rules?|prompt boundaries)\b", clean_yt.lower()):
        errors.append("youtube_title repeats the cooled-down AI-agents angle from the last 3 waves. Pick a completely different signal (Rust, TypeScript, DB, Cloud, Local AI, Security, DevOps)!")

    rs = spec.get("reel_script") or {}
    total_vo_words = 0
    for idx, bk in enumerate(("vo_beat1", "vo_beat2", "vo_beat3", "vo_beat4"), 1):
        txt_b = str(rs.get(bk) or "").strip()
        wcnt = len(txt_b.split())
        total_vo_words += wcnt
        if wcnt < 7 or wcnt > 16:
            errors.append(f"reel_script.{bk} must be 7-16 crisp spoken words for 19-25s high-retention Shorts pacing (got {wcnt}).")
        if "!" in txt_b:
            errors.append(f"reel_script.{bk} contains an exclamation mark. Keep tone sharp and confident.")
        if idx == 1 and "olven" in txt_b.lower():
            errors.append("reel_script.vo_beat1 mentions Olven in the opening hook. Lead with the concrete tech/tool/number first, mention Olven only in vo_beat4!")
    if total_vo_words > 58:
        errors.append(f"Total voiceover ({total_vo_words} words) is too long for 19-25s high-retention Shorts (keep total 36-54 words).")

    ms = spec.get("motion_scenes") or {}
    for mk in ("hook_l1", "hook_l2", "problem_caption", "silo_caption", "hub_caption", "gears_caption", "typed_prompt", "dashboard_title", "payoff_caption"):
        if not ms.get(mk):
            errors.append(f"motion_scenes missing '{mk}'")
    if not ms.get("mid_hook"):
        ms["mid_hook"] = (ms.get("dashboard_title") or ms.get("hub_caption") or spec.get("poster_line1") or "Engineered for scale.")[:30]
    if len(str(ms.get("typed_prompt") or "")) > 36:
        errors.append("motion_scenes.typed_prompt must be <= 36 chars so it fits inside the live typing bar cleanly.")
    if not isinstance(ms.get("hub_tiles"), list) or len(ms["hub_tiles"]) < 8:
        errors.append("motion_scenes.hub_tiles must contain 8 short 1-word tech labels.")
    if not isinstance(ms.get("prompt_chips"), list) or len(ms["prompt_chips"]) < 3:
        errors.append("motion_scenes.prompt_chips must contain 3 crisp 2-word chip labels.")
    if not isinstance(ms.get("topology_nodes"), list) or len(ms["topology_nodes"]) < 6:
        errors.append("motion_scenes.topology_nodes must contain 6 short 1-2 word node labels.")
    if not isinstance(ms.get("orbital_labels"), list) or len(ms["orbital_labels"]) < 6:
        errors.append("motion_scenes.orbital_labels must contain 6 short 1-word labels.")

    ex = spec.get("explainer") or {}
    if not isinstance(ex.get("pipeline_steps"), list) or len(ex["pipeline_steps"]) != 3:
        errors.append("explainer.pipeline_steps must contain 3 crisp stage labels (for posters).")
    if not isinstance(ex.get("outcomes"), list) or len(ex["outcomes"]) != 3:
        errors.append("explainer.outcomes must contain 3 crisp outcome objects (for posters).")

    pillar = spec.get("content_pillar", "AI_ENGINEERING")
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
    STAGE 2 (Olven Tech 14.1 — High-Retention 19-25s Motion Explainer Writer):
    Writes concrete, tool/number-anchored tech/AI/cloud scripts (38-52 words -> 19-25s Shorts!)
    with strict source_url deduplication and unique midpoint visual captions.
    """
    provider, api_key = _detect_llm_provider()
    if not provider or not api_key:
        return None, "NO_LLM_KEY"

    memory = load_topic_memory()
    pillar = get_craft_pillar_for_seq(seq_index)
    rig = choose_next_craft_rig(memory, seq_index)
    chosen_world = rig["visual_archetype"]
    video_format = rig["video_format"]
    diagram_type = rig["diagram_type"]
    poster_style = rig["poster_style"]

    founder = signals.get("founder_story")
    if founder and founder.get("preferred_format") in CRAFT_FORMATS_12:
        video_format = founder["preferred_format"]
        rig["video_format"] = video_format
        rig["craft_format"] = video_format
        rig["reel_mode"] = f"olven_14_0_{video_format}"

    past_entries = memory.get("entries", [])
    past_summary = "\n".join(
        f"- {e.get('day_label')}: {e.get('headline')} (url: {e.get('source_url', '')[:55]})"
        for e in past_entries[-45:]
    ) or "- None yet."

    fmt_guide = _format_guidance(video_format, pillar)
    world_label = WORLD_PALETTES_12[chosen_world]["label"]

    system_prompt = f"""You are the Lead Creative Director & Tech Storyteller for Olven Technologies (olventech.com), producing viral, high-retention 19-25 second YouTube Shorts, TikToks & Reels.

VERIFIED OLVEN TECHNOLOGIES FACTS (NEVER INVENT UNVERIFIED CLIENTS OR FAKE PERCENTAGE METRICS!):
{OLVENTECH_VERIFIED_FACTS}

NON-NEGOTIABLE HIGH-RETENTION RULES (PROVEN FROM THIS CHANNEL'S 200-1,000 VIEW WINNERS):
1. CONCRETE TOOL, MODEL, BENCHMARK, OR VERIFIED NUMBER IN THE FIRST 5 WORDS:
   - Our top videos ("1,000 views": "AI agents trust poisoned logs. In 12 of 40 tests...", "211 views": "Inferrax runs 95B MoE models in 23 GiB RAM", "166 views": "TypeScript 7.1 adds native Content Mappers") ALL anchor on ONE real, concrete engineering release, benchmark, or bug!
   - Cold Shorts viewers swipe in 1.2s if a video opens with vague corporate buzzwords ("Architecting Auditable Ledgers", "Replacing Blind Spots") OR repeats the same generic "Why AI Agents..." question!
   - Pick ONE brand-new story from LIVE TECH & ENGINEERING SIGNALS below, copy its EXACT `URL:` verbatim into `source_url`, and NEVER repeat any URL or theme in the cooldown list!
   - NEVER mention "Olven" in `vo_beat1`! Earn attention first, then connect crisply to Olven Technologies (or verified builds Skuvo/Edict) ONLY in `vo_beat4`.
2. ULTRA-TIGHT 19-25 SECOND 4-BEAT VOICEOVER (38-52 WORDS TOTAL!):
   - Write EXACTLY 4 crisp spoken beats (`vo_beat1`..`vo_beat4`, 9-14 words each, ZERO exclamation marks).
   - Zero fluff, zero filler transitions — every single sentence delivers a concrete insight so viewers watch 85-100% of the Short!
3. SHORT, CONCRETE YOUTUBE TITLE (<= 54 CHARS BEFORE #Shorts!):
   - Name the concrete tool, number, or discovery right away! Examples: "Inferrax Runs 95B AI in 23GB RAM #Shorts", "TypeScript 7.1 Imports Raw SQL Natively #Shorts", "How 1 Missing Index Doubled AWS Bills #Shorts".
4. ZERO FABRICATION & CLEAN COPY:
   - Only cite numbers that appear verbatim in the live signal excerpts OR verified `olventech.com` facts (e.g., Edict under 2s, AES-256). Never invent fake client percentages!
   - ZERO em-dashes, ZERO en-dashes, ZERO outbound URLs inside captions, ZERO exclamation marks, `0` hashtags on LinkedIn/FB/IG/Threads/X (4-5 clean discovery tags ONLY in `tiktok_caption`).
   - Length caps: linkedin 35-90 words (<= 640 chars); instagram/facebook 20-48 words (<= 320 chars); threads 15-38 words (<= 255 chars); x 15-36 words (<= 240 chars).
5. Output ONLY raw valid JSON."""

    base_user_prompt = f"""TODAY (UTC): {signals.get('date_utc')} | EPISODE: Day {day_num} ({slot})
ASSIGNED FORMAT: {video_format} | POSTER WORLD: {chosen_world} ({world_label}) | POSTER STYLE: {poster_style}

{fmt_guide}

LIVE TECH & ENGINEERING SIGNALS:
{_format_signals_brief(signals)}

PAST POSTS (DO NOT REPEAT ANY URL, STORY, THEME, OR 3-WORD OPENER):
{past_summary}

Return ONE valid JSON object with EXACTLY these keys:
{{
  "content_pillar": "{pillar}",
  "topic_slug": "unique-kebab-case-slug",
  "source_signal": "EXACT title of the chosen LIVE SIGNAL above",
  "source_url": "EXACT URL copied verbatim from the chosen LIVE SIGNAL above (NEVER https://olventech.com unless Founder Story or agency_sizzle_fast!)",
  "keywords": ["5", "concrete", "tech", "keywords", "here"],
  "series_tag": "SHORT UPPERCASE TAG (e.g. RUST & AI, max 24 chars)",
  "headline": "Sharp 6-10 word concrete tech headline",
  "poster_line1": "2-3 giant billboard words (include concrete tool or number!)",
  "poster_line2": "2-3 giant italic billboard words",
  "poster_accent_word": "Exact poster_line2 phrase",
  "poster_badge": "SHORT UPPERCASE BADGE (max 28 chars)",
  "takeaway_one_liner": "One crisp 8-14 word engineering takeaway",
  "youtube_title": "Concrete tool/number title <= 54 chars + ' #Shorts'",
  "tiktok_caption": "2 punchy curiosity sentences + 4-5 discovery tags (#AI #Tech #SoftwareEngineering #Coding #OlvenTech)",
  "explainer": {{
    "pipeline_steps": ["Short Step 1", "Short Step 2", "Short Step 3"],
    "outcomes": [
      {{"num": "01", "label": "3-5 word outcome 1"}},
      {{"num": "02", "label": "3-5 word outcome 2"}},
      {{"num": "03", "label": "3-5 word outcome 3"}}
    ],
    "portfolio_feature": "skuvo or edict"
  }},
  "motion_scenes": {{
    "hook_l1": "2-3 bold words with concrete tool or number (shown on Frame 0!)",
    "hook_l2": "2-3 italic punch words",
    "mid_hook": "2-4 bold topic-specific words for the 50% thumbnail frame (NEVER generic!)",
    "problem_caption": "2-3 word specific failure caption",
    "silo_caption": "2-3 word specific bottleneck caption",
    "hub_caption": "2-3 word specific breakthrough caption",
    "hub_tiles": ["API", "DB", "CLOUD", "AI", "LOGS", "AUTH", "QUEUE", "SYNC"],
    "gears_caption": "2-3 word specific mechanism caption",
    "typed_prompt": "Short command <= 32 chars typed live in UI bar",
    "prompt_chips": ["2-word chip 1", "2-word chip 2", "2-word chip 3"],
    "dashboard_title": "Short 3-4 word topic-specific dashboard header",
    "topology_nodes": ["NODE 1", "NODE 2", "NODE 3", "NODE 4", "NODE 5", "NODE 6"],
    "orbital_labels": ["WORD1", "WORD2", "WORD3", "WORD4", "WORD5", "WORD6"],
    "payoff_caption": "2-3 word closing caption",
    "portfolio_feature": "skuvo or edict"
  }},
  "reel_script": {{
    "vo_beat1": "9-14 word concrete tech/tool/number hook (ZERO mention of Olven!)",
    "vo_beat2": "9-14 word hidden technical failure mode or benchmark mechanism",
    "vo_beat3": "10-14 word clean engineering breakthrough or architecture shift",
    "vo_beat4": "8-12 word crisp payoff connecting naturally to Olven Technologies (or Skuvo/Edict)"
  }},
  "captions": {{
    "linkedin": "Sharp 2-3 short paragraphs (35-90 words, 0 hashtags, no URLs)",
    "instagram": "Crisp 2-3 lines (20-48 words, 0 hashtags)",
    "facebook": "Clear 2-3 lines (20-48 words, 0 hashtags)",
    "threads": "Sharp 2-line tech observation (15-38 words, 0 hashtags)",
    "x": "Punchy 2-3 line tech takeaway (15-36 words, 0 hashtags)"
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
        spec["reel_mode"] = rig["reel_mode"]
        spec["art_engine"] = "olven-14.0-whatastory-motion-studio"
        spec["doc_id"] = f"OLVEN STUDIO #{day_num:02d} ({slot.upper()})"
        spec["seq_index"] = seq_index
        spec["generation_mode"] = f"LIVE_LLM:{model_used}"
        spec["visual_metaphor"] = f"{spec.get('topic_slug', 'tech')}_{video_format}_{chosen_world}"
        spec["svg_fingerprint"] = hashlib.sha256(
            f"{spec.get('topic_slug', '')}|{video_format}|{day_num}".encode("utf-8")
        ).hexdigest()[:16]
        if founder and founder.get("id"):
            spec["_founder_story_id"] = founder["id"]

        if isinstance(spec.get("reel_script"), dict):
            rs = spec["reel_script"]
            rs["video_format"] = video_format
            rs["craft_format"] = video_format
            rs["world"] = chosen_world
            rs["accent_hex"] = rig["accent_hex"]

        errs = _validate_candidate_spec(spec, memory, signals=signals, video_format=video_format)
        if not errs:
            print(
                f"  [Olven 14.1 {model_used} PASS on attempt {attempt}/{max_retries}] "
                f"format={video_format} | poster={poster_style} | world={chosen_world} | "
                f"url='{spec.get('source_url', '')[:48]}' | yt='{spec.get('youtube_title', '')}'"
            )
            return spec, f"LIVE_LLM:{model_used}"

        print(f"  [Olven 14.0 {model_used} attempt {attempt}/{max_retries}] Rejected ({len(errs)} issues):")
        for e in errs[:6]:
            print(f"    - {e}")
        feedback = "\n".join(f"- {e}" for e in errs)

    return None, f"LLM_FAILED:{provider}"


def generate_bespoke_editorial_art(spec: dict, out_dir: Path) -> Path | None:
    """STAGE 3 (Olven Tech 14.0): Ensures $0 Mixkit HD cinema clips + clean olventech.com portfolio PNGs are bundled."""
    memory = load_topic_memory()
    seq_index = int(spec.get("seq_index", 0) or 0)
    rig = choose_next_craft_rig(memory, seq_index)

    video_format = spec.get("video_format") or spec.get("craft_format") or rig["video_format"]
    spec["video_format"] = video_format
    spec["craft_format"] = video_format
    spec["viral_format"] = video_format
    spec.setdefault("poster_style", rig["poster_style"])
    spec.setdefault("poster_layout", spec["poster_style"])
    spec.setdefault("diagram_type", rig["diagram_type"])
    spec.setdefault("visual_archetype", rig["visual_archetype"])
    spec.setdefault("accent_hex", rig["accent_hex"])
    spec["art_engine"] = "olven-14.0-whatastory-motion-studio"
    spec["reel_mode"] = f"olven_14_0_{video_format}"

    bundle = prepare_wave_media_bundle(seq_index, video_format)
    spec["media_bundle"] = bundle

    print(
        f"  [Stage 3 Olven 14.0 $0 Media Bundle] format={video_format} | poster={spec.get('poster_style')} | "
        f"world={spec.get('visual_archetype')} | cinema_clips={len(bundle.get('clips', {}))} | "
        f"portfolio_imgs={len(bundle.get('portfolio', {}))}",
        flush=True,
    )
    return None


def build_craft_fallback_spec(seq_index: int, day_num: int, slot: str, media_type: str, memory: dict) -> dict:
    """Selects an unposted episode from CURATED_CRAFT_ESSAYS_12 and attaches the wave's $0 media bundle."""
    rig = choose_next_craft_rig(memory, seq_index)
    used_slugs = {e.get("topic_slug") for e in memory.get("entries", [])}

    desired_fmt = rig["video_format"]
    candidates = [e for e in CURATED_CRAFT_ESSAYS_12 if e["topic_slug"] not in used_slugs]
    if not candidates:
        candidates = list(CURATED_CRAFT_ESSAYS_12)
    matched = [e for e in candidates if e.get("video_format") == desired_fmt]
    chosen = copy.deepcopy(matched[0] if matched else candidates[int(seq_index) % len(candidates)])
    chosen = _scrub_dashes(chosen)

    video_format = desired_fmt
    chosen["video_format"] = video_format
    chosen["craft_format"] = video_format
    chosen["viral_format"] = video_format
    chosen["visual_archetype"] = rig["visual_archetype"]
    chosen["editorial_mode"] = rig["visual_archetype"]
    chosen["poster_style"] = rig["poster_style"]
    chosen["poster_layout"] = rig["poster_style"]
    chosen["accent_hex"] = rig["accent_hex"]
    chosen["reel_mode"] = f"olven_14_0_{video_format}"
    chosen["art_engine"] = "olven-14.0-whatastory-motion-studio"
    chosen["doc_id"] = f"OLVEN STUDIO #{day_num:02d} ({slot.upper()})"
    chosen["seq_index"] = seq_index
    chosen["generation_mode"] = "CURATED_MOTION_14"
    chosen["poster_headline"] = f"{chosen.get('poster_line1', '')}\n{chosen.get('poster_line2', '')}".strip()
    chosen["visual_metaphor"] = f"{chosen.get('topic_slug', 'tech')}_{video_format}_{rig['visual_archetype']}"
    chosen["svg_fingerprint"] = hashlib.sha256(
        f"{chosen.get('topic_slug', '')}|{video_format}|{day_num}".encode("utf-8")
    ).hexdigest()[:16]
    chosen["media_bundle"] = prepare_wave_media_bundle(seq_index, video_format)
    return chosen


def pick_unposted_curated_fallback(case_notes: dict, seq_index: int, media_type: str = "image") -> dict:
    memory = load_topic_memory()
    day_num = max(1, (int(seq_index) - 7) // 2 + 7)
    slot = "Morning" if int(seq_index) % 2 == 1 else "Evening"
    return build_craft_fallback_spec(seq_index, day_num, slot, media_type, memory)
