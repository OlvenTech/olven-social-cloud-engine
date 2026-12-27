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
        "poster_headline": spec.get("poster_headline", ""),
        "linkedin_opener": _extract_opener(linkedin_text),
        "linkedin_4grams": sorted(set(_word_four_grams(linkedin_text))),
        "keywords": [k.lower() for k in spec.get("keywords", [])[:10]],
        "source_signal": spec.get("source_signal", ""),
        "source_url": spec.get("source_url", ""),
    }
    entries.append(entry)
    memory["version"] = "14.0"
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
    essays = signals.get("craft_essays") or []
    if essays:
        lines.append("### TOP LIVE TECH, AI, CLOUD & ENGINEERING SIGNALS (PICK ONE CONCRETE STORY SHORTS VIEWERS CARE ABOUT):")
        for idx, item in enumerate(essays[:10], 1):
            lines.append(f"{idx}. [{item.get('source', 'Tech')} · {item.get('points', 0)} pts] {item.get('title', '')}")
    excerpts = signals.get("article_excerpts") or []
    if excerpts:
        lines.append("\n### CONTEXT EXCERPTS (USE ONLY REAL FACTS FROM HERE — ZERO INVENTED NUMBERS!):")
        for ex in excerpts[:2]:
            lines.append(f"- {ex['title']}: {ex['excerpt'][:420]}")
    return "\n".join(lines) or "- Pick a real, high-curiosity AI, cloud, or software engineering architecture insight."


def _format_guidance(video_format: str, pillar: str) -> str:
    if video_format == "agency_sizzle_fast":
        return (
            "VIDEO FORMAT: agency_sizzle_fast (25-28s Motion-The-Agency Fast Mixed-Media Showreel).\n"
            "Punchy, visually thrilling tour of real engineering craft (Skuvo, Edict, real-time GPU web, cloud systems). "
            "Beat 1 MUST still open with a sharp relatable tech observation — NEVER a boring corporate intro!"
        )
    world_notes = {
        "was_white_ai_agents": "Opens on Bright Architectural White (App-Tile Hub Snap + Sculptural White Gears + Live Typing Bar + 3D Topology).",
        "was_isometric_cloud": "Opens on Deep Emerald 3D Isometric Stacked DB Cylinders (+ Alert Clouds + White Hub Snap + 3D Tilted Dashboard).",
        "was_3d_telemetry_apm": "Opens on 3D Perspective-Tilted Glossy Dark Telemetry Tablet (+ Dark Precision Gears + Radial Topology + 3D Product Sweep).",
        "was_orbital_architecture": "Opens on Luminous Indigo 3D Isometric Rising Glass Prism Towers (+ Glowing Orbital Ring + White Gears + 3D Dashboard).",
    }
    return (
        f"VIDEO FORMAT: {video_format} (24-30s What-a-Story True Motion-Graphics Tech Explainer | Pillar: {pillar}).\n"
        f"Visual Style: {world_notes.get(video_format, '')}\n"
        "CRITICAL RETENTION RULE FOR YOUTUBE SHORTS & TIKTOK:\n"
        "- Beat 1 (0-5.5s): Start with an irresistible, specific real-world AI/cloud/coding curiosity hook viewers immediately stop for. NEVER say 'At Olven Technologies' in Beat 1!\n"
        "- Beat 2 (5.5-11.5s): Reveal the hidden technical mechanism or failure mode visually.\n"
        "- Beat 3 (11.5-18s): Reveal the clean architectural breakthrough / solution.\n"
        "- Beat 4 (18-24s): Crisp payoff connecting naturally to Olven Technologies' verified craft or real builds (Skuvo / Edict)."
    )


def _validate_candidate_spec(spec: dict, memory: dict) -> list[str]:
    from lint_human_quality import lint_caption

    errors = []
    for req_key in ("topic_slug", "headline", "poster_line1", "poster_line2", "explainer", "motion_scenes", "reel_script", "captions"):
        if not spec.get(req_key):
            errors.append(f"Missing required field: '{req_key}'")

    l1 = (spec.get("poster_line1") or "").strip()
    l2 = (spec.get("poster_line2") or "").strip()
    spec["poster_headline"] = f"{l1}\n{l2}".strip()
    wc = len(spec["poster_headline"].split())
    if wc < 2 or wc > 8:
        errors.append(f"poster_line1 + poster_line2 must be punchy 2-8 billboard words, got {wc}.")

    # Anti-brochure title & hook check (prevents 6-view corporate brochure titles!)
    yt_title = (spec.get("youtube_title") or "").strip()
    clean_yt = re.sub(r"\s*#shorts\b", "", yt_title, flags=re.IGNORECASE).strip()
    if not clean_yt or len(clean_yt) > 58:
        errors.append(f"youtube_title (without #Shorts) must be punchy and <= 58 chars so mobile doesn't truncate (got {len(clean_yt)} chars: '{clean_yt}').")
    if re.match(r"^(architecting|building resilient|replacing operational|leveraging|streamlining)\b", clean_yt.lower()):
        errors.append("youtube_title sounds like a dry corporate brochure. Write a sharp curiosity-driven tech/AI/engineering hook!")

    rs = spec.get("reel_script") or {}
    total_vo_words = 0
    for idx, bk in enumerate(("vo_beat1", "vo_beat2", "vo_beat3", "vo_beat4"), 1):
        txt_b = str(rs.get(bk) or "").strip()
        wcnt = len(txt_b.split())
        total_vo_words += wcnt
        if wcnt < 9 or wcnt > 20:
            errors.append(f"reel_script.{bk} must be 9-20 spoken words for crisp 24-30s Shorts pacing (got {wcnt}).")
        if "!" in txt_b:
            errors.append(f"reel_script.{bk} contains an exclamation mark. Keep tone sharp and confident.")
        if idx == 1 and "olven" in txt_b.lower():
            errors.append("reel_script.vo_beat1 mentions Olven in the opening hook. Hook with the tech/AI curiosity first (earn watch time!), mention Olven only in vo_beat4!")
    if total_vo_words > 68:
        errors.append(f"Total voiceover ({total_vo_words} words) is too long for 24-30s high-retention Shorts (keep total 44-62 words).")

    ms = spec.get("motion_scenes") or {}
    for mk in ("hook_l1", "hook_l2", "problem_caption", "silo_caption", "hub_caption", "gears_caption", "typed_prompt", "dashboard_title", "payoff_caption"):
        if not ms.get(mk):
            errors.append(f"motion_scenes missing '{mk}'")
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
    STAGE 2 (Olven Tech 14.0 — High-Retention 24-30s What-a-Story Motion Explainer Writer):
    Writes curiosity-first real tech/AI/cloud scripts (~50-60 words total -> 24-30s Shorts!)
    with dynamic labels for all 10-11 animated What-a-Story motion scenes.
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
        f"- {e.get('day_label')}: {e.get('headline')} (opener: '{e.get('linkedin_opener')}')"
        for e in past_entries[-100:]
    ) or "- None yet."

    fmt_guide = _format_guidance(video_format, pillar)
    world_label = WORLD_PALETTES_12[chosen_world]["label"]

    system_prompt = f"""You are the Lead Creative Director & Tech Storyteller for Olven Technologies (olventech.com), producing viral, high-retention 24-30 second YouTube Shorts, TikToks & Reels in the visual style of What a Story's Enterprise IT motion graphics.

VERIFIED OLVEN TECHNOLOGIES FACTS (NEVER INVENT UNVERIFIED CLIENTS OR FAKE PERCENTAGE METRICS!):
{OLVENTECH_VERIFIED_FACTS}

NON-NEGOTIABLE HIGH-RETENTION RULES:
1. CURIOSITY FIRST, ZERO CORPORATE BROCHURE JARGON:
   - Cold Shorts viewers swipe in 1.2s if a video sounds like a generic B2B ad ("Architecting Auditable Enterprise Ledgers", "Building Resilient Enterprise Systems").
   - Pick ONE fascinating, real engineering, AI, cloud, database, or software insight from the live signals below (real tech substance — ZERO silly tabloid gossip like weddings/opera, AND ZERO boring corporate buzzwords!).
   - NEVER mention "Olven" in `vo_beat1`! Earn attention first with a sharp tech insight, then naturally connect to Olven Technologies' craft (or verified builds Skuvo/Edict) in `vo_beat4`.
2. TIGHT 24-30 SECOND 4-BEAT VOICEOVER (46-60 WORDS TOTAL!):
   - Write EXACTLY 4 crisp spoken beats (`vo_beat1`..`vo_beat4`, 11-16 words each, ZERO exclamation marks).
   - Tight pacing drives 75-95% completion rate on YouTube Shorts & TikTok!
3. SHORT, UNTRUNCATED YOUTUBE TITLE (<= 55 CHARS BEFORE #Shorts!):
   - Examples: "Why Cloud Bills Double Overnight #Shorts", "How Local AI Cut Latency Under 2s #Shorts", "Why 15-Min Sync Crons Break Live Apps #Shorts".
4. ZERO FABRICATION & CLEAN COPY:
   - Only cite numbers that appear verbatim in the live signal excerpts OR verified `olventech.com` facts (e.g., Edict under 2s, AES-256). Never invent fake client percentages!
   - ZERO em-dashes, ZERO en-dashes, ZERO outbound URLs, ZERO exclamation marks, `0` hashtags on LinkedIn/FB/IG/Threads/X (4-5 clean discovery tags ONLY in `tiktok_caption`).
   - Length caps: linkedin 35-90 words (<= 640 chars); instagram/facebook 20-48 words (<= 320 chars); threads 15-38 words (<= 255 chars); x 15-36 words (<= 240 chars).
5. Output ONLY raw valid JSON."""

    base_user_prompt = f"""TODAY (UTC): {signals.get('date_utc')} | EPISODE: Day {day_num} ({slot})
ASSIGNED FORMAT: {video_format} | POSTER WORLD: {chosen_world} ({world_label}) | POSTER STYLE: {poster_style}

{fmt_guide}

LIVE TECH & ENGINEERING SIGNALS:
{_format_signals_brief(signals)}

PAST POSTS (DO NOT REPEAT ANY TOPIC OR 3-WORD OPENER):
{past_summary}

Return ONE valid JSON object with EXACTLY these keys:
{{
  "content_pillar": "{pillar}",
  "topic_slug": "unique-kebab-case-slug",
  "source_signal": "Real signal title or concrete tech insight",
  "source_url": "https://olventech.com",
  "keywords": ["5", "tech", "ai", "cloud", "keywords"],
  "series_tag": "SHORT UPPERCASE TAG (e.g. AI & CLOUD, max 24 chars)",
  "headline": "Sharp 6-10 word curiosity headline",
  "poster_line1": "2-3 giant billboard words",
  "poster_line2": "2-3 giant italic billboard words",
  "poster_accent_word": "Exact poster_line2 phrase",
  "poster_badge": "SHORT UPPERCASE BADGE (max 28 chars)",
  "takeaway_one_liner": "One crisp 8-14 word engineering takeaway",
  "youtube_title": "Punchy curiosity title <= 54 chars + ' #Shorts' (MUST NOT start with Architecting/Building Resilient)",
  "tiktok_caption": "2 punchy curiosity sentences + 4-5 discovery tags (#AI #Tech #SoftwareEngineering #Cloud #OlvenTech)",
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
    "hook_l1": "2-3 bold words",
    "hook_l2": "2-3 italic words",
    "problem_caption": "2-3 word caption (e.g. 'Hidden retry storms.')",
    "silo_caption": "2-3 word caption (e.g. 'Stale database silos.')",
    "hub_caption": "2-3 word caption (e.g. 'One unified hub.')",
    "hub_tiles": ["API", "DB", "CLOUD", "AI", "LOGS", "AUTH", "QUEUE", "SYNC"],
    "gears_caption": "2-3 word caption (e.g. 'Engineered in sync.')",
    "typed_prompt": "Short command <= 32 chars typed live in UI bar",
    "prompt_chips": ["2-word chip 1", "2-word chip 2", "2-word chip 3"],
    "dashboard_title": "Short 3-4 word live dashboard header",
    "topology_nodes": ["NODE 1", "NODE 2", "NODE 3", "NODE 4", "NODE 5", "NODE 6"],
    "orbital_labels": ["WORD1", "WORD2", "WORD3", "WORD4", "WORD5", "WORD6"],
    "payoff_caption": "2-3 word closing caption (e.g. 'Built to scale.')",
    "portfolio_feature": "skuvo or edict"
  }},
  "reel_script": {{
    "vo_beat1": "11-15 word scroll-stopping tech/AI curiosity hook (ZERO mention of Olven!)",
    "vo_beat2": "11-15 word hidden technical failure mode or mechanism",
    "vo_beat3": "12-16 word clean engineering/architecture breakthrough",
    "vo_beat4": "11-15 word crisp payoff connecting naturally to Olven Technologies (or Skuvo/Edict)"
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

        errs = _validate_candidate_spec(spec, memory)
        if not errs:
            print(
                f"  [Olven 14.0 {model_used} PASS on attempt {attempt}/{max_retries}] "
                f"format={video_format} | poster={poster_style} | world={chosen_world} | "
                f"yt='{spec.get('youtube_title', '')}'"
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
