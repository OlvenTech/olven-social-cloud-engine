#!/usr/bin/env python3
"""
Olven Tech 13.0 — Enterprise IT Explainer & Mixed-Media Agency Content Engine (live_content_generator.py)

Powers $0-for-life executive video & billboard poster generation:
  - ~75% What-a-Story style 35-40s Enterprise IT, Cloud, AI & Corporate Profile Explainers
    (6-beat executive voiceover + vetted HD Mixkit cinema footage + animated architecture pipelines & live SaaS dashboards)
  - ~25% Motion-The-Agency style 32-35s Extended Mixed-Media Sizzle Reels
    (fast-cut cinema + real olventech.com portfolio builds: Skuvo, Edict, Aphelion, Caustic, Solstice, The Claremont)
  - Strictly grounded in verified https://olventech.com/ facts (zero invented stats/clients, zero em-dashes, zero clickbait)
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
    return {"version": "13.0", "entries": []}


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
    video_fmt = spec.get("video_format") or spec.get("craft_format") or "enterprise_it_explainer"
    diag_type = spec.get("diagram_type") or "pipeline_convergence"
    entry = {
        "day_label": day_label,
        "seq_index": seq_index,
        "date_utc": now_date,
        "media_type": media_type,
        "content_pillar": spec.get("content_pillar", get_craft_pillar_for_seq(seq_index)),
        "generation_mode": generation_mode,
        "art_engine": spec.get("art_engine", "olven-13.0-enterprise-motion-studio"),
        "craft_format": video_fmt,
        "video_format": video_fmt,
        "viral_format": video_fmt,
        "diagram_type": diag_type,
        "visual_archetype": spec.get("visual_archetype", ""),
        "poster_layout": spec.get("poster_style") or spec.get("poster_layout") or "obsidian_cinema_showcase",
        "visual_metaphor": spec.get("visual_metaphor", ""),
        "has_bespoke_svg": True,
        "svg_fingerprint": spec.get("svg_fingerprint", ""),
        "reel_mode": spec.get("reel_mode", f"olven_13_0_{video_fmt}"),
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
    memory["version"] = "13.0"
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
        lines.append("### LIVE SOFTWARE, CLOUD & IT SIGNALS (INSPIRATION FOR CLIENT VALUE):")
        for idx, item in enumerate(essays[:10], 1):
            lines.append(f"{idx}. [{item.get('source', 'Tech')}] {item.get('title', '')}")
    return "\n".join(lines) or "- Create an authoritative Olven Technologies B2B explainer grounded strictly in verified services."


def _format_guidance(video_format: str, pillar: str) -> str:
    if video_format == "agency_sizzle_extended":
        return (
            "VIDEO FORMAT: agency_sizzle_extended (32-35s Motion-The-Agency style Extended Mixed-Media Agency Showreel).\n"
            "Fast, punchy, confident agency sizzle showcasing Olven Technologies' verified capabilities and real portfolio work "
            "(Skuvo, Edict, Aphelion, Caustic, Solstice, The Claremont). Every voiceover beat is crisp, rhythmic, and executive."
        )
    if video_format == "saas_dashboard_explainer":
        return (
            f"VIDEO FORMAT: saas_dashboard_explainer (35-38s What-a-Story AIOps / Cloud / Dashboard Explainer | Pillar: {pillar}).\n"
            "Explain how Olven Technologies replaces operational blind spots and fragile software with clean, observable, full-stack "
            "web/cloud systems & interactive executive dashboards. Focus on business clarity, uptime, and calm scale."
        )
    if video_format == "corporate_profile_explainer":
        return (
            "VIDEO FORMAT: corporate_profile_explainer (36-39s What-a-Story Executive Company Profile Film).\n"
            "Position Olven Technologies as a serious international software development, cloud, and IT services partner. "
            "Highlight how we work (/01 Start with the signal, /02 Make the complex usable, /03 Build for the next decision) "
            "and real verified work (Skuvo, Edict)."
        )
    return (
        f"VIDEO FORMAT: enterprise_it_explainer (36-40s What-a-Story Enterprise IT & Consulting Explainer | Pillar: {pillar}).\n"
        "Follow the exact executive B2B explainer narrative arc:\n"
        "- Beat 1-2: Name one specific business pain decision-makers actually feel (disconnected spreadsheets, legacy bottlenecks, manual rework, cloud friction).\n"
        "- Beat 3: Reveal the unified architecture / custom software solution Olven Technologies engineers.\n"
        "- Beat 4: Show concrete visual proof (animated workflow/dashboard or verified OlvenTech build like Skuvo/Edict).\n"
        "- Beat 5-6: Deliver 3 crisp client outcomes + authoritative closing statement."
    )


def _validate_candidate_spec(spec: dict, memory: dict) -> list[str]:
    from lint_human_quality import lint_caption

    errors = []
    for req_key in ("topic_slug", "headline", "poster_line1", "poster_line2", "explainer", "reel_script", "captions"):
        if not spec.get(req_key):
            errors.append(f"Missing required field: '{req_key}'")

    l1 = (spec.get("poster_line1") or "").strip()
    l2 = (spec.get("poster_line2") or "").strip()
    spec["poster_headline"] = f"{l1}\n{l2}".strip()
    wc = len(spec["poster_headline"].split())
    if wc < 2 or wc > 8:
        errors.append(f"poster_line1 + poster_line2 must be punchy 2-8 giant billboard words, got {wc}.")

    rs = spec.get("reel_script") or {}
    for k in ("shot1_l1", "shot1_l2", "shot2_l1", "shot2_l2", "shot3_l1", "shot3_l2", "shot4_l1", "shot4_l2", "shot5_l1", "shot5_l2"):
        if not rs.get(k):
            errors.append(f"reel_script missing required headline key '{k}'")
    for bk in ("vo_beat1", "vo_beat2", "vo_beat3", "vo_beat4", "vo_beat5", "vo_beat6"):
        txt_b = str(rs.get(bk) or "").strip()
        if not txt_b or len(txt_b.split()) < 7:
            errors.append(f"reel_script.{bk} must be a complete natural executive narration beat (9-20 words).")
        if "!" in txt_b:
            errors.append(f"reel_script.{bk} contains an exclamation mark. Keep tone confident and executive.")

    ex = spec.get("explainer") or {}
    if not isinstance(ex.get("chaos_nodes"), list) or len(ex["chaos_nodes"]) < 4:
        errors.append("explainer.chaos_nodes must contain 4 concise 1-2 word pain labels.")
    if not isinstance(ex.get("pipeline_steps"), list) or len(ex["pipeline_steps"]) != 3:
        errors.append("explainer.pipeline_steps must contain exactly 3 crisp architecture stage labels.")
    if not isinstance(ex.get("dashboard_kpis"), list) or len(ex["dashboard_kpis"]) != 3:
        errors.append("explainer.dashboard_kpis must contain exactly 3 clean qualitative/verified telemetry KPI objects.")
    if not isinstance(ex.get("outcomes"), list) or len(ex["outcomes"]) != 3:
        errors.append("explainer.outcomes must contain exactly 3 executive outcome rows.")
    if not isinstance(ex.get("climax_words"), list) or len(ex["climax_words"]) != 3:
        errors.append("explainer.climax_words must contain exactly 3 single-word kinetic climax verbs (e.g. ['Build.', 'Connect.', 'Scale.']).")

    yt_title = (spec.get("youtube_title") or "").strip()
    if not yt_title or len(yt_title) > 88:
        errors.append("youtube_title must be a clean B2B title <= 88 chars.")

    pillar = spec.get("content_pillar", "CUSTOM_SOFTWARE")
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
    STAGE 2 (Olven Tech 13.0 — What-a-Story Enterprise IT Explainer & Agency Sizzle Writer):
    Generates 34-40s 6-beat executive scripts + giant minimal billboard headlines + animated
    architecture & KPI dashboard metadata, strictly verified against olventech.com.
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
        rig["reel_mode"] = f"olven_13_0_{video_format}"

    past_entries = memory.get("entries", [])
    past_summary = "\n".join(
        f"- {e.get('day_label')}: {e.get('headline')} (opener: '{e.get('linkedin_opener')}')"
        for e in past_entries[-100:]
    ) or "- None yet."

    fmt_guide = _format_guidance(video_format, pillar)
    world_label = WORLD_PALETTES_12[chosen_world]["label"]

    system_prompt = f"""You are the Executive Creative Director & Scriptwriter for Olven Technologies (olventech.com), producing premium international B2B IT, Cloud & Software commercials in the style of What a Story's Enterprise IT Explainers and Motion The Agency's SaaS Sizzle Reels.

VERIFIED OLVEN TECHNOLOGIES FACTS (NEVER INVENT UNVERIFIED CLIENTS, AWARDS, OR FAKE PERCENTAGE METRICS!):
{OLVENTECH_VERIFIED_FACTS}

MANDATORY COMMERCIAL STANDARDS:
1. ONE AUDIENCE, ONE BUSINESS PROBLEM, ONE CLEAR SOLUTION:
   - Write for business owners, operations leaders, CTOs, and founders who buy software/cloud/IT services.
   - ZERO tabloid AI gossip, ZERO exclamation marks, ZERO hype clichés ("game-changer", "delve", "unlock", "seamless", "100% guaranteed").
   - NEVER fabricate statistics (e.g., do NOT invent "cuts cost by 47%" or fake client names). Use honest qualitative engineering labels ("Real-Time", "Automated", "Verified", "Under 2s" ONLY when referring to Edict!).
2. GIANT PHONE-LEGIBLE ON-SCREEN TEXT ONLY (2-4 WORDS PER LINE):
   - Every on-screen headline (`poster_line1/2` and `shot1_l1/l2..shot5_l1/l2`) MUST be ultra-short (2-4 punchy words per line) so it renders huge (`96px-132px`) and reads effortlessly on a phone screen even on mute.
3. RICH 6-BEAT EXECUTIVE VOICEOVER (TARGET ~35-40 SECONDS TOTAL VIDEO!):
   - Write 6 smooth, authoritative, natural commercial narration beats (`vo_beat1` .. `vo_beat6`, 12-18 words each, total ~82-102 spoken words).
   - Beat 1: Recognizable business tension / hook.
   - Beat 2: Concrete operational cost of fragmented tools or brittle systems.
   - Beat 3: How Olven Technologies architects the unified solution.
   - Beat 4: Visual walkthrough of live architecture / telemetry / verified OlvenTech build (`skuvo` or `edict`).
   - Beat 5: End-to-end delivery partnership & calm scalability.
   - Beat 6: Crisp 3-part closing rhythmic line mirroring `climax_words`.
4. CLEAN PLATFORM COPY:
   - ZERO em-dashes, ZERO en-dashes, ZERO outbound URLs, ZERO exclamation marks, `0` hashtags on LinkedIn/FB/IG/Threads/X (3-4 clean tags ONLY in `tiktok_caption`).
   - Length caps: linkedin 35-95 words (<= 660 chars); instagram/facebook 20-50 words (<= 330 chars); threads 15-40 words (<= 265 chars); x 15-38 words (<= 245 chars).
5. Output ONLY raw valid JSON."""

    base_user_prompt = f"""TODAY (UTC): {signals.get('date_utc')} | EPISODE: Day {day_num} ({slot})
ASSIGNED FORMAT: {video_format} | POSTER WORLD: {chosen_world} ({world_label}) | POSTER STYLE: {poster_style}

{fmt_guide}

LIVE CONTEXT SIGNALS:
{_format_signals_brief(signals)}

PAST POSTS (DO NOT REPEAT ANY TOPIC OR 3-WORD OPENER):
{past_summary}

Return ONE valid JSON object with EXACTLY these keys:
{{
  "content_pillar": "{pillar}",
  "topic_slug": "unique-kebab-case-slug",
  "source_signal": "Short topic brief or verified signal title",
  "source_url": "https://olventech.com",
  "keywords": ["5", "enterprise", "software", "cloud", "keywords"],
  "series_tag": "SHORT UPPERCASE TAG (e.g. CUSTOM SOFTWARE · CLOUD, max 30 chars)",
  "headline": "Clear executive 6-10 word episode title",
  "poster_line1": "2-3 giant billboard words (e.g. 'Cloud systems')",
  "poster_line2": "2-3 giant billboard words (e.g. 'built for uptime.')",
  "poster_accent_word": "Exact poster_line2 phrase to italicize",
  "poster_badge": "SHORT UPPERCASE BADGE (e.g. CUSTOM SOFTWARE · CLOUD · AI, max 30 chars)",
  "takeaway_one_liner": "One calm 8-14 word summary sentence",
  "youtube_title": "Clean executive B2B video title <= 82 chars (no #Shorts spam)",
  "tiktok_caption": "2 crisp sentences about the business outcome + 3-4 clean tags (#SoftwareEngineering #Cloud #OlvenTech)",
  "explainer": {{
    "chaos_nodes": ["2-word pain 1", "2-word pain 2", "2-word pain 3", "2-word pain 4"],
    "pipeline_title": "UPPERCASE ARCHITECTURE HEADER (3-5 words)",
    "pipeline_steps": ["Stage 1", "Stage 2", "Stage 3"],
    "dashboard_title": "UPPERCASE LIVE DASHBOARD HEADER (3-5 words)",
    "chart_label": "UPPERCASE CHART LABEL (3-4 words)",
    "dashboard_kpis": [
      {{"label": "1-2 WORD LABEL (<=12 chars)", "value": "1-2 Word Status (e.g. Synced, Real-Time)"}},
      {{"label": "1-2 WORD LABEL (<=12 chars)", "value": "1-2 Word Status (e.g. Automated, Verified)"}},
      {{"label": "1-2 WORD LABEL (<=12 chars)", "value": "1-2 Word Status (e.g. Live, AES-256)"}}
    ],
    "portfolio_feature": "skuvo or edict",
    "portfolio_title": "Skuvo or Edict (or Verified Service Title)",
    "portfolio_sub": "Short 4-6 word subtitle",
    "outcomes": [
      {{"num": "01", "label": "3-5 word bold client outcome 1"}},
      {{"num": "02", "label": "3-5 word bold client outcome 2"}},
      {{"num": "03", "label": "3-5 word bold client outcome 3"}}
    ],
    "climax_words": ["Verb1.", "Verb2.", "Verb3."]
  }},
  "reel_script": {{
    "shot1_l1": "2-3 giant words",
    "shot1_l2": "2-3 giant italic words",
    "shot2_l1": "2-3 giant words",
    "shot2_l2": "2-3 giant italic words",
    "shot3_l1": "2-3 giant words",
    "shot3_l2": "2-3 giant italic words",
    "shot4_l1": "2-3 giant words",
    "shot4_l2": "2-3 giant italic words",
    "shot5_l1": "2-3 giant words",
    "shot5_l2": "2-3 giant italic words",
    "vo_beat1": "13-18 word authoritative opening narration (real business tension)",
    "vo_beat2": "13-18 word concrete cost of fragmented systems or legacy friction",
    "vo_beat3": "14-18 word Olven Technologies unified architecture solution",
    "vo_beat4": "14-18 word concrete system/dashboard or Skuvo/Edict capability spotlight",
    "vo_beat5": "13-18 word end-to-end delivery & scalable partnership",
    "vo_beat6": "8-14 word crisp rhythmic close matching climax_words"
  }},
  "captions": {{
    "linkedin": "Executive 2-3 short paragraphs (35-95 words, 0 hashtags, no URLs)",
    "instagram": "Crisp 2-3 lines (20-50 words, 0 hashtags)",
    "facebook": "Clear 2-3 lines (20-50 words, 0 hashtags)",
    "threads": "Sharp 2-line executive observation (15-40 words, 0 hashtags)",
    "x": "Punchy 2-3 line B2B takeaway (15-38 words, 0 hashtags)"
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
        spec["art_engine"] = "olven-13.0-enterprise-motion-studio"
        spec["doc_id"] = f"OLVEN STUDIO #{day_num:02d} ({slot.upper()})"
        spec["seq_index"] = seq_index
        spec["generation_mode"] = f"LIVE_LLM:{model_used}"
        spec["visual_metaphor"] = f"{spec.get('topic_slug', 'enterprise')}_{video_format}_{chosen_world}"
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
                f"  [Olven 13.0 {model_used} PASS on attempt {attempt}/{max_retries}] "
                f"format={video_format} | poster={poster_style} | world={chosen_world} | "
                f"title='{spec.get('headline', '')[:60]}'"
            )
            return spec, f"LIVE_LLM:{model_used}"

        print(f"  [Olven 13.0 {model_used} attempt {attempt}/{max_retries}] Rejected ({len(errs)} issues):")
        for e in errs[:6]:
            print(f"    - {e}")
        feedback = "\n".join(f"- {e}" for e in errs)

    return None, f"LLM_FAILED:{provider}"


def generate_bespoke_editorial_art(spec: dict, out_dir: Path) -> Path | None:
    """
    STAGE 3 (Olven Tech 13.0 — $0-Forever Mixed-Media Cinema & Live Portfolio Asset Bundler):
    Downloads/caches vetted Mixkit HD cinema clips + all 6 real olventech.com portfolio PNGs +
    hero cinema still and attaches paths directly onto spec['media_bundle'] for both
    render_case_study.js and render_video.js!
    """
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
    spec["art_engine"] = "olven-13.0-enterprise-motion-studio"
    spec["reel_mode"] = f"olven_13_0_{video_format}"

    bundle = prepare_wave_media_bundle(seq_index, video_format)
    spec["media_bundle"] = bundle

    print(
        f"  [Stage 3 Olven 13.0 $0 Media Bundle] format={video_format} | poster={spec.get('poster_style')} | "
        f"world={spec.get('visual_archetype')} | cinema_clips={len(bundle.get('clips', {}))} | "
        f"portfolio_imgs={len(bundle.get('portfolio', {}))}",
        flush=True,
    )
    return None


def build_craft_fallback_spec(seq_index: int, day_num: int, slot: str, media_type: str, memory: dict) -> dict:
    """Selects an unposted episode from CURATED_CRAFT_ESSAYS_12 and attaches the wave's $0 media bundle."""
    rig = choose_next_craft_rig(memory, seq_index)
    used_slugs = {e.get("topic_slug") for e in memory.get("entries", [])}

    # Prefer an episode matching the scheduled video_format if available
    desired_fmt = rig["video_format"]
    candidates = [e for e in CURATED_CRAFT_ESSAYS_12 if e["topic_slug"] not in used_slugs]
    if not candidates:
        candidates = list(CURATED_CRAFT_ESSAYS_12)
    matched = [e for e in candidates if e.get("video_format") == desired_fmt]
    chosen = copy.deepcopy(matched[0] if matched else candidates[int(seq_index) % len(candidates)])
    chosen = _scrub_dashes(chosen)

    video_format = chosen.get("video_format") or desired_fmt
    chosen["video_format"] = video_format
    chosen["craft_format"] = video_format
    chosen["viral_format"] = video_format
    chosen["visual_archetype"] = rig["visual_archetype"]
    chosen["editorial_mode"] = rig["visual_archetype"]
    chosen["poster_style"] = rig["poster_style"]
    chosen["poster_layout"] = rig["poster_style"]
    chosen["accent_hex"] = rig["accent_hex"]
    chosen["reel_mode"] = f"olven_13_0_{video_format}"
    chosen["art_engine"] = "olven-13.0-enterprise-motion-studio"
    chosen["doc_id"] = f"OLVEN STUDIO #{day_num:02d} ({slot.upper()})"
    chosen["seq_index"] = seq_index
    chosen["generation_mode"] = "CURATED_ENTERPRISE_13"
    chosen["poster_headline"] = f"{chosen.get('poster_line1', '')}\n{chosen.get('poster_line2', '')}".strip()
    chosen["visual_metaphor"] = f"{chosen.get('topic_slug', 'enterprise')}_{video_format}_{rig['visual_archetype']}"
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
