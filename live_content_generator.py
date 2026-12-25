#!/usr/bin/env python3
"""
Olven Tech 12.0 — Authentic Human Craft & Visual Storytelling Engine (live_content_generator.py)

Replaces faceless AI tech-news hype with genuine software craft, real client empathy,
and saveable human value (Stripe Press x Linear x 37signals x Vox Visual Essays).

Pipeline:
  STAGE 1A (Anti-Tabloid Human Craft Curator):
    - Priority 0: Real founder stories from config/founder_stories.json (status='ready').
    - Priority 1: Thoughtful real-world builder, UX, architecture & client-software essays
      from Dev.to & Hacker News (strictly banning tabloid gossip, AI-wedding noise & panic bait).
  STAGE 2 (Human Craft Director & Storyteller + Authenticity Quality Gate):
    - Writes calm, warm, thoughtful founder-perspective essays and stories.
    - Generates story-bound visual artifacts for all 3 tactile formats:
        * craft_ui_teardown   (real Before -> After product interface anatomy)
        * visual_mental_model (story-bound conceptual diagram across 6 editorial archetypes)
        * founder_field_note  (saveable archival studio notebook & 3-rule playbook)
    - Validates strictly via lint_human_quality.py and forever-memory state/topic_memory.json.
"""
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
from zoneinfo import ZoneInfo

from human_craft_studio import (
    CRAFT_FORMATS_12,
    DIAGRAM_ARCHETYPES_12,
    LIGHT_WORLDS_12,
    WORLD_PALETTES_12,
    WORLDS_12_ROTATION,
    build_craft_fallback_spec,
    choose_next_craft_rig,
    gather_human_craft_signals,
    get_craft_pillar_for_seq,
    mark_founder_story_used,
)

BASE_DIR = Path(__file__).resolve().parent
PKT = ZoneInfo("Asia/Karachi")
TOPIC_MEMORY_FILE = BASE_DIR / "state" / "topic_memory.json"

DEFAULT_GEMINI_CASCADE = [
    "gemini-4-hydrogen",
    "gemini-3.8-flash",
    "gemini-3.6-flash",
    "gemini-3.5-flash-lite",
    "gemini-3.1-flash-lite",
    "gemini-3-flash-preview",
]
_DEAD_GEMINI_MODELS: set[str] = set()
_COOLING_GEMINI_MODELS: dict[str, float] = {}


def gather_fresh_industry_signals() -> dict:
    """Pulls thoughtful human-craft builder signals + any pending founder stories."""
    return gather_human_craft_signals()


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
    return {"version": "12.0", "entries": []}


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
    craft_fmt = spec.get("craft_format") or spec.get("viral_format") or "craft_ui_teardown"
    diag_type = (spec.get("diagram") or {}).get("type") or spec.get("diagram_type") or "comparison_split"
    entry = {
        "day_label": day_label,
        "seq_index": seq_index,
        "date_utc": now_date,
        "media_type": media_type,
        "content_pillar": spec.get("content_pillar", get_craft_pillar_for_seq(seq_index)),
        "generation_mode": generation_mode,
        "art_engine": spec.get("art_engine", "olven-12.0-human-craft-studio"),
        "craft_format": craft_fmt,
        "viral_format": craft_fmt,
        "diagram_type": diag_type,
        "visual_archetype": spec.get("visual_archetype", ""),
        "poster_layout": spec.get("poster_layout", craft_fmt),
        "visual_metaphor": spec.get("visual_metaphor", ""),
        "has_bespoke_svg": True,
        "svg_fingerprint": spec.get("svg_fingerprint", ""),
        "reel_mode": spec.get("reel_mode", f"olven_12_0_{craft_fmt}"),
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
    memory["version"] = "12.0"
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
        "max_tokens": 2800,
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


def _format_craft_signals_brief(signals: dict) -> str:
    founder = signals.get("founder_story")
    if founder:
        return (
            "### PRIORITY 0 — REAL FOUNDER STORY FROM OLVEN TECH (MUST USE THIS EXACT STORY!):\n"
            f"- Author: {founder.get('author', 'Olven Tech Founder')}\n"
            f"- Topic: {founder.get('topic', '')}\n"
            f"- Raw Founder Note: {founder.get('note', '')}\n"
            "Honor the founder's real voice, real lesson, and honesty. Do not invent fake metrics."
        )

    lines = []
    seen = set()
    essays = signals.get("craft_essays", [])[:12]
    if essays:
        lines.append("### THOUGHTFUL LIVE BUILDER, UX & PRODUCT CRAFT DISCUSSIONS TODAY:")
        for it in essays:
            t = (it.get("title") or "").strip()
            if t and t.lower() not in seen:
                seen.add(t.lower())
                lines.append(f"- [{it.get('source', 'Builder')}] {t} ({it.get('url', '')})")

    excerpts = signals.get("article_excerpts", [])
    if excerpts:
        lines.append("\n### EXCERPTS (FOR REAL HUMAN CONTEXT — NEVER SUMMARIZE LIKE A NEWS BOT!):")
        for idx, ex in enumerate(excerpts, 1):
            lines.append(f"\n[Essay {idx}] {ex['title']} | URL: {ex['url']}\n{ex['excerpt'][:1400]}")
    return "\n".join(lines) or "- Real-world software craft, UX friction, custom software decisions, and honest engineering leadership."


def _pillar_craft_guidance(pillar: str) -> str:
    if pillar == "CLIENT_REALITY":
        return (
            "PILLAR: CLIENT_REALITY (Empathy & Real Client Pain).\n"
            "Write about a deeply relatable problem startup founders, business owners, or product leaders actually face "
            "when building or adopting software (e.g., why staff quietly go back to Excel after a new tool launches, "
            "why onboarding loses curious buyers, why rebuilding back-office tools drains runway, why unclear scopes derail projects). "
            "Make the reader feel genuinely understood — NEVER pitch or brag."
        )
    if pillar == "VISUAL_BLUEPRINT":
        return (
            "PILLAR: VISUAL_BLUEPRINT (Generous, Saveable Mental Model).\n"
            "Teach ONE genuinely useful product design, software architecture, or decision-making framework so clearly "
            "that a founder or engineering manager screenshots it for their team (e.g., Build vs Buy filter, "
            "designing failure states first, small-diff code review discipline, trust-before-commitment onboarding). "
            "Give away real earned wisdom generously."
        )
    if pillar == "HUMAN_LENS":
        return (
            "PILLAR: HUMAN_LENS (Calm Adult Judgment on Real Engineering Shifts).\n"
            "Pick ONE thoughtful builder discussion from today's signals (e.g., proving why AI declined a customer, "
            "why AI speeds up solo devs while slowing teams, guardrails on automated workflows, backend instincts shaping UX). "
            "DO NOT summarize it like a tech-news headline! Draw out the timeless human & client-trust lesson underneath it."
        )
    return (
        "PILLAR: STUDIO_PHILOSOPHY (Quiet Craft & Principles).\n"
        "Share a calm, grounded, slightly contrarian belief about building software that lasts and treating clients like long-term partners "
        "(e.g., why calm software hides 90% of its work, why an honest studio tells you when not to build, "
        "why boring reliability beats flashy demos)."
    )


def _diagram_schema_hint(diagram_type: str) -> str:
    if diagram_type == "funnel_clarity":
        return """  "diagram": {
    "type": "funnel_clarity",
    "title": "Short calm diagram title (4-7 words)",
    "stages": [
      {"label": "Stage 1 human moment", "pct": 1.00, "note": "100%"},
      {"label": "Stage 2 friction hit", "pct": 0.48, "note": "48%"},
      {"label": "Stage 3 quiet drop-off", "pct": 0.21, "note": "21%"},
      {"label": "Crafted clearer path", "pct": 0.74, "note": "74% stay"}
    ]
  }"""
    if diagram_type == "loop_vs_line":
        return """  "diagram": {
    "type": "loop_vs_line",
    "title": "Short calm diagram title (4-7 words)",
    "top_label": "CLEAR PATH LABEL (uppercase, <= 28 chars)",
    "top_nodes": ["Step 1", "Step 2", "Step 3"],
    "bottom_label": "TANGLED FRICTION LABEL (uppercase, <= 28 chars)",
    "bottom_nodes": ["Friction 1", "Bottleneck 2", "Context Lost", "Rework"]
  }"""
    if diagram_type == "iceberg_depth":
        return """  "diagram": {
    "type": "iceberg_depth",
    "title": "Short calm diagram title (4-7 words)",
    "above_label": "WHAT PEOPLE SEE (uppercase)",
    "above_items": ["Short item 1", "Short item 2", "Short item 3"],
    "below_label": "THE HIDDEN CRAFT UNDERNEATH (uppercase)",
    "below_items": ["Real engineering care 1", "Real engineering care 2", "Real engineering care 3", "Real engineering care 4"]
  }"""
    if diagram_type == "matrix_2x2":
        return """  "diagram": {
    "type": "matrix_2x2",
    "title": "Short calm diagram title (4-7 words)",
    "x_axis": "HORIZONTAL AXIS LABEL (uppercase)",
    "y_axis": "VERTICAL AXIS LABEL (uppercase)",
    "quadrants": [
      {"pos": "tl", "label": "ACTION 1", "desc": "3-5 word example"},
      {"pos": "tr", "label": "FOCUS HERE", "desc": "3-5 word core focus"},
      {"pos": "bl", "label": "SKIP / BUY", "desc": "3-5 word commodity"},
      {"pos": "br", "label": "SIMPLIFY", "desc": "3-5 word workflow"}
    ]
  }"""
    if diagram_type == "timeline_evolution":
        return """  "diagram": {
    "type": "timeline_evolution",
    "title": "Short calm diagram title (4-7 words)",
    "milestones": [
      {"step": "01", "label": "Early stage", "desc": "4-7 word human reality", "tone": "muted"},
      {"step": "02", "label": "Hidden snag", "desc": "4-7 word turning point", "tone": "warn"},
      {"step": "03", "label": "Crafted shift", "desc": "4-7 word calm fix", "tone": "good"},
      {"step": "04", "label": "Long-term payoff", "desc": "4-7 word lasting trust", "tone": "good"}
    ]
  }"""
    # comparison_split default
    return """  "diagram": {
    "type": "comparison_split",
    "title": "Short calm diagram title (4-7 words)",
    "left_title": "THE COMMON TRAP (uppercase)",
    "left_points": ["Specific human pain 1", "Specific human pain 2", "Specific human pain 3"],
    "right_title": "THE THOUGHTFUL WAY (uppercase)",
    "right_points": ["Specific crafted shift 1", "Specific crafted shift 2", "Specific crafted shift 3"]
  }"""


def _validate_candidate_spec(spec: dict, memory: dict) -> list[str]:
    from lint_human_quality import lint_caption

    errors = []
    for req_key in ("topic_slug", "headline", "poster_line1", "poster_line2", "reel_script", "captions", "ui_teardown", "diagram", "field_note"):
        if not spec.get(req_key):
            errors.append(f"Missing required field: '{req_key}'")

    l1 = (spec.get("poster_line1") or "").strip()
    l2 = (spec.get("poster_line2") or "").strip()
    spec["poster_headline"] = f"{l1}\n{l2}".strip()
    wc = len(spec["poster_headline"].split())
    if wc < 4 or wc > 13:
        errors.append(f"poster_line1 + poster_line2 must be 4-12 natural words, got {wc}.")

    rs = spec.get("reel_script") or {}
    for k in ("chapter_1_title", "chapter_1_accent", "chapter_2_title", "chapter_3_title", "chapter_4_title", "vo_beat1", "vo_beat2", "vo_beat3", "vo_beat4"):
        if not rs.get(k):
            errors.append(f"reel_script missing required key '{k}'")
    for bk in ("vo_beat1", "vo_beat2", "vo_beat3", "vo_beat4"):
        txt_b = str(rs.get(bk) or "")
        if "!" in txt_b:
            errors.append(f"reel_script.{bk} contains an exclamation mark — keep spoken narration calm, warm, and human (zero hype!).")
        if "—" in txt_b:
            errors.append(f"reel_script.{bk} contains an em-dash (—). Use commas or short sentences.")

    yt_title = (spec.get("youtube_title") or "").strip()
    if not yt_title or len(yt_title) > 85:
        errors.append("youtube_title must be a natural, calm essay title <= 85 chars.")
    if any(bad in yt_title.lower() for bad in ("here is how", "you won't believe", "mind-blowing", "insane", "wedding")):
        errors.append(f"youtube_title sounds like clickbait: '{yt_title}'")

    fn = spec.get("field_note") or {}
    rules = fn.get("rules") or []
    if not isinstance(rules, list) or len(rules) != 3:
        errors.append("field_note.rules must contain exactly 3 genuinely practical, saveable rules.")

    ui = spec.get("ui_teardown") or {}
    if not isinstance(ui.get("before_items"), list) or len(ui.get("before_items")) < 3:
        errors.append("ui_teardown.before_items must contain 3-4 concrete real UI friction rows.")

    pillar = spec.get("content_pillar", "CLIENT_REALITY")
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
    STAGE 2 (Olven 12.0 — Authentic Human Craft & Client Connection Writer):
    Generates deeply relatable, generous, human-centered software craft content that
    founders and co-founders are proud to publish under Olven Tech's name.
    """
    provider, api_key = _detect_llm_provider()
    if not provider or not api_key:
        return None, "NO_LLM_KEY"

    memory = load_topic_memory()
    pillar = get_craft_pillar_for_seq(seq_index)
    rig = choose_next_craft_rig(memory, seq_index)
    chosen_world = rig["visual_archetype"]
    craft_format = rig["craft_format"]
    diagram_type = rig["diagram_type"]

    founder = signals.get("founder_story")
    if founder and founder.get("preferred_format") in CRAFT_FORMATS_12:
        craft_format = founder["preferred_format"]
        rig["craft_format"] = craft_format
        rig["poster_layout"] = craft_format
        rig["reel_mode"] = f"olven_12_0_{craft_format}"

    past_entries = memory.get("entries", [])
    past_summary = "\n".join(
        f"- {e.get('day_label')}: {e.get('headline')} (opener: '{e.get('linkedin_opener')}')"
        for e in past_entries[-100:]
    ) or "- None yet."

    pillar_guide = _pillar_craft_guidance(pillar)
    diag_hint = _diagram_schema_hint(diagram_type)
    world_label = WORLD_PALETTES_12[chosen_world]["label"]

    system_prompt = f"""You are a thoughtful co-founder and senior product engineer at Olven Tech (olventech.com) — a boutique software engineering and product design studio.

YOUR MISSION: Build DEEP, GENUINE HUMAN TRUST with startup founders, business owners, and product leaders who care about great software.
Imagine the co-founders of Olven Tech reading this post before it goes out. They will reject ANYTHING that feels like an AI news bot, hype bro, sales pitch, or clickbait. They will be proud ONLY when it reads like an honest, generous, insightful human craftsperson sharing real earned wisdom.

STRICT VOICE & HUMANITY STANDARDS:
1. CALM, WARM, HONEST HUMAN VOICE (Think Stripe Press × Linear × 37signals × Paul Graham × Vox):
   - Write like a respected engineer talking to a smart founder friend over coffee.
   - ZERO exclamation marks in narration. ZERO hype ("mind-blowing", "game-changer", "crushed", "obsolete", "Here Is How", "100% secured").
   - ZERO tabloid AI gossip (never write about AI weddings, celebrity drama, or sensational doom).
   - If inspired by a live builder essay, DO NOT write a news recap! Extract the real human/client software lesson underneath it.
   - Mention "Olven Tech" gently at most once on LinkedIn (only when natural, e.g. "When we design onboarding at Olven Tech..."). Never spam `contact@olventech.com`.
2. REAL TANGIBLE VALUE PEOPLE SAVE:
   - Every post MUST leave the viewer with a concrete mental shift, UX insight, or practical rule they can use in their own product or team today.
3. SPOKEN NARRATION (`vo_beat1..4` for warm ElevenLabs storytelling):
   - Natural, unhurried conversational English (14-22 words per beat). Use contractions ("don't", "it's", "that's").
   - Beat 1: A quiet, immediately recognizable human truth or moment.
   - Beat 2: Why this happens in real products or teams (show deep empathy).
   - Beat 3: The concrete craft shift / mental model that fixes it.
   - Beat 4: A calm, memorable closing line + one genuine, unforced reflection question.
   - ZERO em-dashes (—), ZERO exclamation marks!
4. CLEAN FEED COPY (NO BOT TELLS):
   - NEVER use em-dashes (—), spaced en-dashes ( – ), outbound URLs, or hashtag clutter (`0` hashtags on LinkedIn, Facebook, Instagram, Threads, X; 3-4 subtle hashtags ONLY in `tiktok_caption`).
   - STRICT LENGTH CAPS:
     * linkedin: 40 to 105 words (<= 700 chars, warm short paragraphs).
     * instagram/facebook: 22 to 54 words (<= 345 chars, <= 5 lines).
     * threads: 16 to 45 words (<= 275 chars, <= 4 lines).
     * x: 16 to 42 words (<= 255 chars, <= 4 lines).
   - `youtube_title`: Natural, calm, curiosity-earning essay title <= 78 chars (NO `#Shorts` spam, NO `"Here Is How"` clickbait!).
5. Output ONLY raw valid JSON."""

    base_user_prompt = f"""TODAY (UTC): {signals.get('date_utc')} | FIELD NOTE: Day {day_num} ({slot})
ASSIGNED FORMAT: {craft_format} | DIAGRAM TYPE: {diagram_type} | WORLD: {chosen_world} ({world_label})

{pillar_guide}

REAL HUMAN SIGNALS & CONTEXT:
{_format_craft_signals_brief(signals)}

PAST POSTS (DO NOT REPEAT ANY TOPIC OR 3-WORD OPENER):
{past_summary}

Return ONE valid JSON object with EXACTLY these keys:
{{
  "content_pillar": "{pillar}",
  "topic_slug": "unique-kebab-case-slug",
  "source_signal": "Exact source essay title or 'Original Olven Tech craft reflection'",
  "source_url": "Exact source URL or https://olventech.com",
  "keywords": ["5", "concrete", "product", "craft", "keywords"],
  "series_tag": "QUIET UPPERCASE EDITORIAL TAG (e.g. PRODUCT CRAFT · ONBOARDING, max 34 chars)",
  "headline": "Calm, thoughtful 6-11 word essay headline in sentence case",
  "poster_line1": "3-5 natural sentence-case words (e.g. 'Users don't leave bad code.')",
  "poster_line2": "3-5 natural sentence-case words (e.g. 'They leave early friction.')",
  "poster_accent_word": "Exact 1-3 words from poster_line1 or poster_line2 to italicize in accent ink",
  "takeaway_one_liner": "One calm, memorable 8-14 word sentence summarizing the core truth",
  "youtube_title": "Calm, genuinely interesting essay title <= 78 chars (no clickbait)",
  "tiktok_caption": "2 thoughtful sentences + genuine question + 3-4 clean tags (#ProductDesign #SoftwareCraft ... #OlvenTech)",
  "ui_teardown": {{
    "screen_title": "Realistic app screen header (e.g. 'New Account Setup' or 'Checkout Confirmation')",
    "before_badge": "BEFORE · SHORT FRICTION TAG",
    "before_items": [
      {{"label": "Concrete UI field or state 1", "value": "Realistic frustrating detail", "state": "warn"}},
      {{"label": "Concrete UI field or state 2", "value": "Realistic frustrating detail", "state": "warn"}},
      {{"label": "Concrete UI field or state 3", "value": "Realistic breaking point", "state": "bad"}}
    ],
    "callout_note": "Calm designer margin note pointing out the exact human snag (8-14 words)",
    "after_badge": "AFTER · THOUGHTFUL CRAFT",
    "after_heading": "Calm 3-6 word redesigned screen headline",
    "after_sub": "Clear 7-13 word reassuring human microcopy",
    "after_cta": "Clean 2-4 word button label",
    "after_metric": "Quiet human outcome phrase (e.g. 'Trust earned before commitment')"
  }},
{diag_hint},
  "field_note": {{
    "quote": "One deeply human, quotable 12-20 word insight from a seasoned builder",
    "rules": [
      {{"num": "01", "title": "Practical rule 1 (4-8 words)", "detail": "Concrete 10-16 word explanation someone can apply today."}},
      {{"num": "02", "title": "Practical rule 2 (4-8 words)", "detail": "Concrete 10-16 word explanation someone can apply today."}},
      {{"num": "03", "title": "Practical rule 3 (4-8 words)", "detail": "Concrete 10-16 word explanation someone can apply today."}}
    ],
    "reflection": "One calm, genuine human question (6-12 words)"
  }},
  "reel_script": {{
    "chapter_1_title": "Matches poster_line1 (3-5 words)",
    "chapter_1_accent": "Matches poster_line2 (3-5 words)",
    "chapter_2_title": "Calm 4-7 word diagnosis headline",
    "chapter_2_sub": "10-16 word human explanation of the tension",
    "chapter_3_title": "Calm 3-6 word shift headline",
    "chapter_3_sub": "10-16 word practical craft principle",
    "chapter_4_title": "Memorable 4-7 word closing principle",
    "chapter_4_reflection": "Quiet 6-12 word closing reflection question",
    "vo_beat1": "14-20 calm spoken words: relatable human opening observation. No exclamation marks.",
    "vo_beat2": "15-22 calm spoken words: why this quietly hurts real users or teams.",
    "vo_beat3": "15-22 calm spoken words: the thoughtful engineering or design shift that solves it.",
    "vo_beat4": "13-20 calm spoken words: quiet takeaway plus one genuine human question."
  }},
  "captions": {{
    "linkedin": "Warm, honest 3-paragraph founder note (0 hashtags, no em-dashes, no sales spam)",
    "instagram": "Thoughtful concise 2-3 short lines (0 hashtags)",
    "facebook": "Warm, relatable 2-3 short lines (0 hashtags)",
    "threads": "Sharp, genuine 2-line human observation (0 hashtags)",
    "x": "Clear, authentic 2-3 line builder takeaway (0 hashtags)"
  }}
}}"""

    feedback = ""
    for attempt in range(1, max_retries + 1):
        prompt = base_user_prompt + (
            f"\n\nPREVIOUS ATTEMPT FAILED AUTHENTICITY CHECK — FIX EVERY ISSUE:\n{feedback}"
            if feedback
            else ""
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

        def _scrub_dashes(node):
            if isinstance(node, str):
                cleaned = re.sub(r"\s*[—–]\s*", ", ", node)
                return cleaned.replace("—", ", ")
            if isinstance(node, list):
                return [_scrub_dashes(x) for x in node]
            if isinstance(node, dict):
                return {k: _scrub_dashes(v) for k, v in node.items()}
            return node

        spec = _scrub_dashes(spec)
        spec["content_pillar"] = pillar
        spec["craft_format"] = craft_format
        spec["viral_format"] = craft_format
        spec["poster_layout"] = craft_format
        spec["diagram_type"] = diagram_type
        spec["visual_archetype"] = chosen_world
        spec["editorial_mode"] = chosen_world
        spec["accent_hex"] = rig["accent_hex"]
        spec["reel_mode"] = rig["reel_mode"]
        spec["art_engine"] = "olven-12.0-human-craft-studio"
        spec["doc_id"] = f"FIELD NOTE #{day_num:02d} ({slot.upper()})"
        spec["generation_mode"] = f"LIVE_LLM:{model_used}"
        spec["visual_metaphor"] = f"{spec.get('topic_slug', 'craft')}_{craft_format}_{diagram_type}_{chosen_world}"
        spec["svg_fingerprint"] = hashlib.sha256(
            f"{spec.get('topic_slug', '')}|{craft_format}|{diagram_type}|{day_num}".encode("utf-8")
        ).hexdigest()[:16]
        if isinstance(spec.get("diagram"), dict):
            spec["diagram"]["type"] = diagram_type
        if founder and founder.get("id"):
            spec["_founder_story_id"] = founder["id"]

        if isinstance(spec.get("reel_script"), dict):
            rs = spec["reel_script"]
            rs["craft_format"] = craft_format
            rs["viral_format"] = craft_format
            rs["diagram_type"] = diagram_type
            rs["world"] = chosen_world
            rs["accent_hex"] = rig["accent_hex"]
            rs["vo_act1"] = rs.get("vo_beat1", "")
            rs["vo_act2"] = rs.get("vo_beat2", "")
            rs["vo_act3"] = rs.get("vo_beat3", "")
            rs["vo_act4"] = "Olven Tech. Built clean."

        errs = _validate_candidate_spec(spec, memory)
        if not errs:
            print(
                f"  [Olven 12.0 {model_used} PASS on attempt {attempt}/{max_retries}] "
                f"format={craft_format} | diagram={diagram_type} | world={chosen_world} | "
                f"pillar={pillar} | title='{spec.get('headline', '')[:60]}'"
            )
            return spec, f"LIVE_LLM:{model_used}"

        print(f"  [Olven 12.0 {model_used} attempt {attempt}/{max_retries}] Rejected ({len(errs)} issues):")
        for e in errs[:6]:
            print(f"    - {e}")
        feedback = "\n".join(f"- {e}" for e in errs)

    return None, f"LLM_FAILED:{provider}"


def generate_bespoke_editorial_art(spec: dict, out_dir: Path) -> Path | None:
    """
    STAGE 3 (Olven 12.0 — Pure Story-Bound Editorial Visual Architecture):
    Ensures craft_format, diagram_type, warm archival world palette, and visual metadata
    are attached cleanly for render_case_study.js and render_video.js (zero generic AI orbs
    and zero wasted HTTP 429 image quota retries).
    """
    memory = load_topic_memory()
    seq_index = int(spec.get("seq_index", 0) or 0)
    rig = choose_next_craft_rig(memory, seq_index)

    spec.setdefault("craft_format", rig["craft_format"])
    spec["viral_format"] = spec["craft_format"]
    spec.setdefault("poster_layout", spec["craft_format"])
    spec.setdefault("diagram_type", (spec.get("diagram") or {}).get("type") or rig["diagram_type"])
    spec.setdefault("visual_archetype", rig["visual_archetype"])
    spec.setdefault("accent_hex", rig["accent_hex"])
    spec["art_engine"] = "olven-12.0-human-craft-studio"
    spec["reel_mode"] = f"olven_12_0_{spec['craft_format']}"
    if not spec.get("visual_metaphor"):
        spec["visual_metaphor"] = f"{spec.get('topic_slug', 'craft')}_{spec['craft_format']}_{spec['diagram_type']}"
    if not spec.get("svg_fingerprint"):
        spec["svg_fingerprint"] = hashlib.sha256(spec["visual_metaphor"].encode("utf-8")).hexdigest()[:16]

    print(
        f"  [Stage 3 Olven 12.0 Craft Studio] format={spec.get('craft_format')} | "
        f"diagram={spec.get('diagram_type')} | world={spec.get('visual_archetype')}",
        flush=True,
    )
    return None


def pick_unposted_curated_fallback(case_notes: dict, seq_index: int, media_type: str = "image") -> dict:
    """Olven 12.0 Curated Human Craft Library fallback (zero hype, genuine builder value)."""
    memory = load_topic_memory()
    day_num = max(1, (int(seq_index) - 7) // 2 + 7)
    slot = "Morning" if int(seq_index) % 2 == 1 else "Evening"
    return build_craft_fallback_spec(seq_index, day_num, slot, media_type, memory)
