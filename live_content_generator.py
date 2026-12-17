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

BASE_DIR = Path(__file__).resolve().parent
PKT = ZoneInfo("Asia/Karachi")
TOPIC_MEMORY_FILE = BASE_DIR / "state" / "topic_memory.json"

# Resilient live Dec 2026 free-tier cascades (env override GEMINI_MODEL always tried first)
# Drops paid-only gemini-4-neon (HTTP 429 on free tier) and retired gemini-3-flash / gemini-2.5-flash (HTTP 404).
DEFAULT_GEMINI_CASCADE = [
    "gemini-4-hydrogen",      # Free tier — newest Gemini 4 flagship
    "gemini-3.8-flash",       # Free tier — Google's primary fast workhorse
    "gemini-3.6-flash",       # Free tier — strong code, JSON & spatial SVG craft
    "gemini-3.5-flash-lite",  # Free tier — official 2.5-flash replacement, high quota
    "gemini-3.1-flash-lite",  # Free tier — high-availability backup
    "gemini-3-flash-preview", # Preview fallback
]
STAGE3_GEMINI_CASCADE = [
    "gemini-3.6-flash",       # Independent RPM bucket from Stage 2 + crisp SVG precision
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
    "gemini-3-pro-image",
    "gemini-2.5-flash-image",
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

TECH_CULTURE_RELEVANCE = {
    "ai", "llm", "agent", "agents", "openai", "claude", "anthropic", "gemini", "chatgpt",
    "saas", "startup", "startups", "founder", "founders", "software", "app", "apps",
    "mobile", "web", "vibe", "coding", "copilot", "pricing", "subscription", "product",
    "automation", "workflow", "developer", "engineering", "code", "prototype", "mvp",
    "postgres", "stripe", "billing", "aws", "cloud", "api", "security", "auth", "ux",
    "design", "slack", "notion", "figma", "zapier", "nocode", "outage", "scaling", "ops",
    "spreadsheet", "excel", "chatbot", "prompt", "benchmark", "latency", "deploy",
}


def _fetch_json(url: str, timeout: int = 8):
    req = urllib.request.Request(
        url,
        headers={"User-Agent": "OlvenTech-LiveEngine/7.0 (+https://olventech.com)"},
    )
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return json.loads(resp.read().decode("utf-8", errors="ignore"))


def _fetch_clean_article_text(url: str, max_chars: int = 3000, timeout: int = 6) -> str:
    """Fetches a live web article and strips HTML cleanly so the Research Layer reads real facts."""
    if not url or not url.startswith(("http://", "https://")):
        return ""
    lower_u = url.lower()
    if any(ext in lower_u for ext in (".pdf", ".zip", ".mp4", "youtube.com", "youtu.be", "x.com/", "twitter.com/")):
        return ""
    try:
        req = urllib.request.Request(
            url,
            headers={
                "User-Agent": "Mozilla/5.0 (compatible; OlvenTech-ResearchBot/7.0; +https://olventech.com)",
                "Accept": "text/html,application/xhtml+xml,text/plain;q=0.9",
            },
        )
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            ctype = (resp.headers.get("Content-Type") or "").lower()
            if "html" not in ctype and "text" not in ctype:
                return ""
            raw = resp.read(180000).decode("utf-8", errors="ignore")
        cleaned = re.sub(r"<(script|style|noscript|svg|nav|footer|header)[^>]*>[\s\S]*?</\1>", " ", raw, flags=re.I)
        cleaned = re.sub(r"<[^>]+>", " ", cleaned)
        cleaned = html_lib.unescape(cleaned)
        cleaned = re.sub(r"\s+", " ", cleaned).strip()
        if len(cleaned) < 280:
            return ""
        return cleaned[:max_chars]
    except Exception:
        return ""


def gather_fresh_industry_signals() -> dict:
    """Pulls live, culturally relevant AI, SaaS, software, startup & engineering stories at T-45m."""
    now_utc = datetime.datetime.now(datetime.timezone.utc)
    since_ts = int((now_utc - datetime.timedelta(days=10)).timestamp())

    signals = {
        "timestamp_pkt": datetime.datetime.now(PKT).strftime("%Y-%m-%d %H:%M:%S %Z"),
        "date_utc": now_utc.strftime("%Y-%m-%d"),
        "hn_frontpage": [],
        "hn_infra_ops": [],
        "devto_architecture": [],
        "lobsters_active": [],
        "article_excerpts": [],
    }

    # 1. Hacker News Front Page (live right now)
    try:
        hn_fp = _fetch_json("https://hn.algolia.com/api/v1/search?tags=front_page&hitsPerPage=16")
        for h in hn_fp.get("hits", []):
            if h.get("title"):
                signals["hn_frontpage"].append({
                    "title": h["title"],
                    "points": h.get("points", 0),
                    "comments": h.get("num_comments", 0),
                    "url": h.get("url") or f"https://news.ycombinator.com/item?id={h.get('objectID')}",
                })
    except Exception:
        pass

    # 2. Hacker News Recent High-Signal AI / SaaS / Software Stories (>35 pts)
    try:
        url = (
            "https://hn.algolia.com/api/v1/search_by_date"
            f"?tags=story&numericFilters=points>35,created_at_i>{since_ts}&hitsPerPage=14"
        )
        hn_ops = _fetch_json(url)
        for h in hn_ops.get("hits", []):
            if h.get("title"):
                signals["hn_infra_ops"].append({
                    "title": h["title"],
                    "points": h.get("points", 0),
                    "url": h.get("url") or f"https://news.ycombinator.com/item?id={h.get('objectID')}",
                })
    except Exception:
        pass

    # 3. Dev.to Top AI + Architecture / Software Articles (past 7 days)
    seen_dev_urls = set()
    for tag in ("ai", "architecture"):
        try:
            devto = _fetch_json(f"https://dev.to/api/articles?tag={tag}&top=7&per_page=6")
            for a in devto:
                u = a.get("url", "")
                if a.get("title") and u not in seen_dev_urls:
                    seen_dev_urls.add(u)
                    signals["devto_architecture"].append({
                        "title": a["title"],
                        "reactions": a.get("public_reactions_count", 0),
                        "url": u,
                    })
        except Exception:
            pass

    # 4. Lobsters Active High-Signal Tech Discussions
    try:
        lob = _fetch_json("https://lobste.rs/active.json")
        if isinstance(lob, list):
            for item in lob[:10]:
                if item.get("title"):
                    signals["lobsters_active"].append({
                        "title": item["title"],
                        "score": item.get("score", 0),
                        "tags": item.get("tags", []),
                        "url": item.get("url") or item.get("comments_url", ""),
                    })
    except Exception:
        pass

    # 5. Deep Research Layer: fetch full-article excerpts for top 4 relevant AI/SaaS/software links
    candidates = []
    seen_urls = set()
    for bucket in (signals["hn_frontpage"], signals["hn_infra_ops"], signals["devto_architecture"], signals["lobsters_active"]):
        for item in bucket:
            u = item.get("url", "")
            t = (item.get("title") or "").strip()
            if not u or u in seen_urls or "news.ycombinator.com/item" in u:
                continue
            words = set(re.findall(r"[a-z0-9]+", t.lower()))
            score = len(words & TECH_CULTURE_RELEVANCE) * 10 + min(item.get("points", item.get("score", 0)), 250) / 18.0
            seen_urls.add(u)
            candidates.append((score, t, u))

    candidates.sort(key=lambda x: x[0], reverse=True)
    for _, title, u in candidates[:10]:
        if len(signals["article_excerpts"]) >= 4:
            break
        excerpt = _fetch_clean_article_text(u, max_chars=2400, timeout=5)
        if excerpt:
            signals["article_excerpts"].append({
                "title": title,
                "url": u,
                "excerpt": excerpt,
            })

    return signals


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
        "art_engine": spec.get("art_engine", "olven-10.4-bespoke-monochrome"),
        "visual_archetype": spec.get("visual_archetype", ""),
        "poster_layout": spec.get("poster_layout", ""),
        "visual_metaphor": spec.get("visual_metaphor", ""),
        "has_bespoke_svg": bool(spec.get("poster_svg")),
        "svg_fingerprint": spec.get("svg_fingerprint", ""),
        "act2_engine": rs.get("act2_engine", ""),
        "act3_engine": rs.get("act3_engine", ""),
        "trans_1_2": rs.get("trans_1_2", ""),
        "trans_2_3": rs.get("trans_2_3", ""),
        "scene_file": spec.get("icon_scene", ""),
        "comic_scene": spec.get("icon_scene", ""),
        "reel_mode": spec.get("reel_mode", "olven_10_4_bespoke_directors_cut"),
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
    memory["version"] = "10.4"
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
    return arch in MONO_LIGHT_WORLDS or arch in LEGACY_LIGHT_ARCHETYPES


def choose_next_visual_worlds(memory: dict, seq_index: int, media_type: str = "image") -> tuple[str, str]:
    """
    Olven 10.4 Strict Dark <-> Light Pure Monochrome Rotation:
      mono_pure_black (#000000) -> mono_pure_white (#FFFFFF) ->
      mono_obsidian_grid (#111111) -> mono_arch_gray (#F2F2F2)
    Guaranteed spatial RGB distance >> 150 between every consecutive wave!
    """
    entries = memory.get("entries", [])
    recent_posters = [e.get("visual_archetype") for e in entries[-4:] if e.get("visual_archetype")]

    hist_dir = BASE_DIR / "history"
    if not recent_posters and hist_dir.exists():
        def _hk(p: Path):
            m = re.match(r"^day(\d+)(?:_(morning|evening))?$", p.name.lower())
            return (int(m.group(1)), 0 if m.group(2) == "morning" else 1) if m else (0, 0)
        for hf in sorted([p for p in hist_dir.glob("day*") if (p / "visual-metadata.json").exists()], key=_hk)[-4:]:
            try:
                a = json.loads((hf / "visual-metadata.json").read_text(encoding="utf-8")).get("visual_archetype")
                if a:
                    recent_posters.append(a)
            except Exception:
                pass

    last_poster = recent_posters[-1] if recent_posters else ""
    if last_poster in MONO_ARCHETYPE_ROTATION:
        idx = (MONO_ARCHETYPE_ROTATION.index(last_poster) + 1) % len(MONO_ARCHETYPE_ROTATION)
        chosen_poster = MONO_ARCHETYPE_ROTATION[idx]
    else:
        want_dark = _is_light_palette(last_poster) if last_poster else True
        pool = MONO_DARK_WORLDS if want_dark else MONO_LIGHT_WORLDS
        chosen_poster = pool[int(seq_index) % len(pool)]

    return chosen_poster, "olven_10_4_bespoke_directors_cut"


def choose_next_creative_rig(memory: dict, seq_index: int, media_type: str = "image") -> dict:
    """
    Olven 10.4 Zero-Repeat Creative Rig Selector:
    Ensures consecutive posts NEVER share the same Swiss poster layout, Act 2 proof engine,
    Act 3 solution engine, or inter-act physical transitions (while Act 4 Outro stays 100% locked!).
    """
    entries = memory.get("entries", [])
    recent_layouts = [e.get("poster_layout") for e in entries[-3:] if e.get("poster_layout") in POSTER_LAYOUTS]
    avail_layouts = [x for x in POSTER_LAYOUTS if x not in recent_layouts] or list(POSTER_LAYOUTS)
    poster_layout = avail_layouts[int(seq_index) % len(avail_layouts)]

    vid_entries = [e for e in entries if e.get("act2_engine") or e.get("media_type") == "video"]
    recent_a2 = [e.get("act2_engine") for e in vid_entries[-3:] if e.get("act2_engine") in REEL_ACT2_ENGINES]
    avail_a2 = [x for x in REEL_ACT2_ENGINES if x not in recent_a2] or list(REEL_ACT2_ENGINES)
    act2_engine = avail_a2[int(seq_index) % len(avail_a2)]

    recent_a3 = [e.get("act3_engine") for e in vid_entries[-3:] if e.get("act3_engine") in REEL_ACT3_ENGINES]
    avail_a3 = [x for x in REEL_ACT3_ENGINES if x not in recent_a3] or list(REEL_ACT3_ENGINES)
    act3_engine = avail_a3[(int(seq_index) + 1) % len(avail_a3)]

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
    fallback_icon = avail_icons[int(seq_index) % len(avail_icons)]

    return {
        "poster_layout": poster_layout,
        "act2_engine": act2_engine,
        "act3_engine": act3_engine,
        "trans_1_2": trans_1_2,
        "trans_2_3": trans_2_3,
        "act1_bg": "#000000" if (int(seq_index) % 2 == 0) else "#111111",
        "act2_bg": "#F2F2F2" if (int(seq_index) % 2 == 0) else "#FFFFFF",
        "act3_bg": "#000000",
        "fallback_icon": fallback_icon,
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
        ("HN Front Page (Live Today)", signals.get("hn_frontpage", [])[:12]),
        ("HN Recent High-Signal AI & Tech", signals.get("hn_infra_ops", [])[:10]),
        ("Dev.to Top AI & Software (7d)", signals.get("devto_architecture", [])[:8]),
        ("Lobsters Active Discussions", signals.get("lobsters_active", [])[:6]),
    ]
    for label, items in buckets:
        if not items:
            continue
        lines.append(f"### {label}")
        for it in items:
            t = (it.get("title") or "").strip()
            if t and t.lower() not in seen:
                seen.add(t.lower())
                lines.append(f"- {t} ({it.get('url', '')})")

    excerpts = signals.get("article_excerpts", [])
    if excerpts:
        lines.append("\n### FULL FETCHED ARTICLE EXCERPTS (USE FOR VERIFIED FACTS & NUMBERS):")
        for idx, ex in enumerate(excerpts, 1):
            lines.append(f"\n[Article {idx}] {ex['title']} | URL: {ex['url']}\n{ex['excerpt'][:1600]}")
    return "\n".join(lines) or "- Live AI tools, SaaS sprawl, software startups, custom AI workflows, web/mobile engineering."


def _pillar_research_instructions(pillar: str) -> str:
    if pillar == "P1_MARKET_STORY":
        return (
            "PILLAR: P1_MARKET_STORY (50% Reach & Retention). "
            "Pick ONE gripping, universally relatable, high-retention business/founder/product/AI reality "
            "that stops business owners and builders scrolling in <1.5 seconds (e.g., speed-to-lead, slow app conversion loss, "
            "after-hours missed leads, vibe-coded demos breaking at launch, missed calls, checkout friction, AI follow-up). "
            "STRICTLY BAN boring back-office enterprise jargon (NO ERP deadlocks, NO CSV reconciliation, NO NetSuite/middleware plumbing!)."
        )
    if pillar == "P2_AI_BUILD":
        return (
            "PILLAR: P2_AI_BUILD (35% Authority & Proof). "
            "Pick ONE concrete, fast, revenue-impacting custom AI or software engineering upgrade inspired by real benchmarks "
            "(24/7 AI lead response in 12s, sub-second 0.4s web/mobile speed, hardening AI demos into 99.9% production products, "
            "1-tap onboarding/checkout, instant missed-call text-back). Show clearly what Olven Tech ships."
        )
    return (
        "PILLAR: P3_DIRECT_OFFER (15% Direct Olven Tech Client Offer). "
        "Frame a crisp, confident, zero-fluff Olven Tech build offer: custom AI automation, fast web & mobile apps, "
        "and clean production systems shipped in 3-week sprints (not 6 months of agency slides)."
    )


def build_grounded_research_brief(
    provider: str,
    api_key: str,
    signals: dict,
    past_summary: str,
    chosen_poster: str,
    pillar: str,
) -> tuple[dict | None, str]:
    """STAGE 1B — ZERO-HALLUCINATION GROUNDED RESEARCHER (Olven 10.3 High-Retention Client Topics)."""
    sys_prompt = (
        "You are the Creative Director & Researcher for Olven Tech (olventech.com) — a software and custom AI engineering studio. "
        "Pick gripping, high-retention, client-generating topics (speed, lost revenue, conversion lift, AI agents, app quality). "
        "NEVER pick boring enterprise ERP/CSV/middleware jargon and NEVER invent fake statistics. Output ONLY valid JSON."
    )
    pillar_guide = _pillar_research_instructions(pillar)

    user_prompt = f"""TODAY'S DATE (UTC): {signals.get('date_utc')}
{pillar_guide}

LIVE TECH, AI & SOFTWARE SIGNALS TODAY:
{_format_live_signals_brief(signals)}

DO-NOT-REPEAT ARCHIVE (DO NOT PICK ANY TOPIC SIMILAR TO THESE):
{past_summary}

TASK:
1. Pick ONE fresh, gripping, non-boring high-retention angle matching the pillar above (instant <1.5s scroll-stop!).
2. Extract 3 concrete verified facts or sharp real numbers.
3. Choose the single most recognizable icon_scene from: {json.dumps(MONO_ICON_SCENES)}.

Return ONLY valid JSON:
{{
  "chosen_angle": "Concise summary of the high-retention client-generating angle",
  "source_title": "Exact title of the real source article or benchmark",
  "source_url": "Exact source URL (or https://olventech.com for P3 Studio Offer)",
  "verified_facts": [
    "Fact 1 with concrete number",
    "Fact 2 with concrete number",
    "Fact 3 with sharp outcome"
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
                f"  [Stage 1B Grounded Research PASS via {model_used}] "
                f"pillar={pillar} | angle='{brief['chosen_angle'][:70]}'"
            )
            return brief, model_used
    except Exception as exc:
        print(f"  [Stage 1B Grounded Research warning] Falling back to single-pass research: {exc}")
    return None, ""


def _validate_candidate_spec(spec: dict, memory: dict) -> list[str]:
    from lint_human_quality import lint_caption

    errors = []
    req_keys = (
        "topic_slug", "headline", "poster_line1", "poster_line2",
        "icon_scene", "reel_script", "captions",
    )
    for req_key in req_keys:
        if not spec.get(req_key):
            errors.append(f"Missing required field: '{req_key}'")

    l1 = (spec.get("poster_line1") or "").strip()
    l2 = (spec.get("poster_line2") or "").strip()
    spec["poster_headline"] = f"{l1}\n{l2}".strip()
    wc = len(spec["poster_headline"].split())
    if wc < 3 or wc > 10:
        errors.append(f"poster_line1 + poster_line2 must be 4-9 crisp words (zero text walls!), got {wc} words.")

    if spec.get("icon_scene") not in MONO_ICON_SCENES:
        spec["icon_scene"] = "chat_stopwatch"

    rs = spec.get("reel_script") or {}
    for k in ("hook_line1", "hook_line2", "proof_rows", "morph_line1", "morph_line2", "vo_act1", "vo_act2", "vo_act3"):
        if not rs.get(k):
            errors.append(f"reel_script missing required key '{k}'")
    if not isinstance(rs.get("proof_rows"), list) or len(rs.get("proof_rows")) != 3:
        errors.append("reel_script.proof_rows must contain exactly 3 contrast bars.")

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
    STAGE 1B + STAGE 2 (Olven 10.3 — Pure Monochrome Director's Cut + ElevenLabs VO Script):
    Generates a fresh, high-retention, instant-hook social wave conforming strictly to agent.md.
    """
    provider, api_key = _detect_llm_provider()
    if not provider or not api_key:
        return None, "NO_LLM_KEY"

    memory = load_topic_memory()
    pillar = get_pillar_for_seq(seq_index)
    chosen_poster, chosen_reel = choose_next_visual_worlds(memory, seq_index, media_type)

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
            "End captions with a sharp engagement question or comment trigger."
        )
    elif pillar == "P2_AI_BUILD":
        cta_rule = (
            "CTA RULE FOR P2_AI_BUILD: Naturally mention 'Olven Tech' once on LinkedIn/IG "
            "to show what we engineer. Confident, zero sales spam."
        )
    else:
        cta_rule = (
            "CTA RULE FOR P3_DIRECT_OFFER: Crisp Olven Tech build offer (custom AI automation, web & mobile apps in 3-week sprints). "
            "EVERY SINGLE CAPTION MUST end with `contact@olventech.com`."
        )

    system_prompt = f"""You are the Creative Director for Olven Tech (olventech.com) — Pure Monochrome Director's Cut visual brand (Apple x Nothing Tech x Swiss Modernism).

CREATIVE CONSTITUTION (STRICT):
- Instant <1.5s comprehension: Frame 0 hooks and poster headlines MUST be short, concrete, and visceral (MAX 4-8 words total — NEVER walls of text!).
- High-retention, client-generating topics ONLY (speed, conversion, lost revenue, 24/7 AI, app quality, launch reliability). ZERO boring enterprise ERP/CSV/middleware jargon.
- ElevenLabs voiceover scripts (vo_act1, vo_act2, vo_act3) MUST be natural, conversational spoken English (10-14 words per sentence, crisp 2.5-3.5s duration each), NEVER robotic. vo_act4 MUST ALWAYS be exactly "Olven Tech. Built clean.".

ASSIGNED CONTENT PILLAR: {pillar} ({PILLAR_LABELS.get(pillar, pillar)})
{cta_rule}

HARD QUALITY GATE RULES:
1. NEVER use em-dashes (—) or spaced en-dashes ( – ).
2. NEVER use banned AI buzzwords (delve, tapestry, game-changer, unleash, elevate, paradigm, seamless, unlock, revolutionize, cutting-edge, let's dive in, here's the truth, let that sink in, synergy, holistic, etc.).
3. NEVER include outbound URLs (no https://...) and use 0 hashtags (max 1).
4. EVERY caption MUST include a concrete number/digit and a concrete tech/AI/software term.
5. STRICT LENGTH CAPS:
   - linkedin: 35 to 85 words AND <= 620 chars.
   - instagram/facebook: 18 to 48 words AND <= 300 chars, <= 4 lines.
   - threads: 14 to 42 words AND <= 255 chars, <= 3 lines.
   - x: 14 to 38 words AND <= 235 chars, <= 3 lines.
6. Output ONLY raw valid JSON."""

    if brief:
        facts_block = "\n".join(f"  - {f}" for f in brief.get("verified_facts", []))
        research_context = f"""VERIFIED FACT BRIEF (VIA {research_model.upper()}):
- Angle: {brief.get('chosen_angle')}
- Source: {brief.get('source_title')} ({brief.get('source_url')})
- Facts:
{facts_block}"""
    else:
        research_context = f"LIVE TECH & AI SIGNALS:\n{_format_live_signals_brief(signals)}"

    recent_icons = [e.get("scene_file") or e.get("comic_scene") for e in past_entries[-2:] if (e.get("scene_file") or e.get("comic_scene")) in MONO_ICON_SCENES]
    allowed_icons = [ic for ic in MONO_ICON_SCENES if ic not in recent_icons] or list(MONO_ICON_SCENES)

    base_user_prompt = f"""TODAY (UTC): {signals.get('date_utc')} | WAVE: Day {day_num} ({slot}) | FORMAT: {media_type.upper()} | PILLAR: {pillar}

{research_context}

ASSIGNED MONOCHROME WORLD: "{chosen_poster}" ({MONO_WORLD_LABELS.get(chosen_poster, chosen_poster)})
ALLOWED icon_scene VALUES FOR THIS WAVE (DO NOT repeat recent icons {json.dumps(recent_icons)}): {json.dumps(allowed_icons)}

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
  "keywords": ["6", "concrete", "keywords"],
  "doc_id": "DAY {day_num:02d} ({slot.upper()}) · OLVEN MONOCHROME",
  "headline": "Sharp 7-11 word descriptive title",
  "poster_line1": "2-4 crisp words (e.g. 'Reply in 60s.')",
  "poster_line2": "2-4 crisp words (e.g. 'Close 10× more.')",
  "poster_accent_word": "Exact 1-word highlight from poster_line1 or poster_line2",
  "poster_accent_color": "green | red | blue",
  "poster_data": {{
    "top_tag": "01 · SHORT UPPERCASE WIN LABEL",
    "top_time": "00:12",
    "top_stat": "10× (MAX 5 CHARS e.g. 3 WKS, 10×, 99.9%, $0.04)",
    "bot_tag": "02 · SHORT UPPERCASE LOSS LABEL",
    "bot_time": "24:00:00",
    "bot_stat": "-90% (MAX 5 CHARS e.g. 6 MOS, -70%, CRASH, $1.05)",
    "left_top": "LOAD TIME: 3.0s",
    "left_big": "-53%",
    "left_sub": "USERS LEAVE",
    "left_pill": "STALLED",
    "right_top": "LOAD TIME: 0.4s",
    "right_pill": "INSTANT",
    "clock_pill": "02:14 AM",
    "core_tag": "24/7 AI",
    "slots": ["02:14 AM", "03:42 AM", "05:08 AM"]
  }},
  "reel_script": {{
    "icon_scene": "same as icon_scene",
    "eyebrow_start": "SHORT UPPERCASE STATUS (max 26 chars)",
    "eyebrow_alert": "SHORT UPPERCASE RED ALERT (max 28 chars)",
    "hook_line1": "2-4 crisp words (max 18 chars)",
    "hook_line2": "2-4 crisp red words (max 18 chars)",
    "hook_sub": "One short stat line (max 42 chars)",
    "proof_header": "METRIC A   →   OUTCOME B",
    "proof_rows": [
      {{"label": "SHORT WIN", "pct": 0.95, "val": "10×", "count_to": 10, "count_suffix": "×", "tone": "green"}},
      {{"label": "SHORT MID", "pct": 0.42, "val": "2×", "tone": "gray"}},
      {{"label": "SHORT LOSS", "pct": 0.14, "val": "-90%", "tone": "red"}}
    ],
    "proof_line1": "2-3 crisp words",
    "proof_line2": "2-3 punchy words",
    "morph_header_active": "24/7 AI RESPONSE ENGINE",
    "morph_header_done": "VERIFIED OUTCOME · LIVE",
    "morph_left_tag": "24/7 AI",
    "morph_right_before": "OLD STATE",
    "morph_right_after": "DONE · 00:12",
    "timer_target_sec": 12,
    "morph_line1": "2-4 crisp words",
    "morph_line2": "2-3 green words",
    "vo_act1": "Spoken 10-14 word hook sentence for ElevenLabs.",
    "vo_act2": "Spoken 10-14 word stat proof sentence for ElevenLabs.",
    "vo_act3": "Spoken 10-14 word AI solution payoff sentence for ElevenLabs.",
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

        rig = choose_next_creative_rig(memory, seq_index, media_type)
        spec["content_pillar"] = pillar
        spec["visual_archetype"] = chosen_poster
        spec["editorial_mode"] = chosen_poster
        spec["poster_layout"] = rig["poster_layout"]
        spec["reel_mode"] = chosen_reel
        spec["art_engine"] = "olven-10.4-bespoke-monochrome"
        recent_ic_set = set(rig.get("recent_icons") or [])
        if spec.get("icon_scene") not in allowed_icons or spec.get("icon_scene") in recent_ic_set:
            brief_ic = (brief or {}).get("icon_scene")
            if brief_ic in allowed_icons and brief_ic not in recent_ic_set:
                spec["icon_scene"] = brief_ic
            else:
                spec["icon_scene"] = rig["fallback_icon"]
        if isinstance(spec.get("reel_script"), dict):
            spec["reel_script"]["icon_scene"] = spec["icon_scene"]
            spec["reel_script"]["vo_act4"] = "Olven Tech. Built clean."
            spec["reel_script"]["act2_engine"] = rig["act2_engine"]
            spec["reel_script"]["act3_engine"] = rig["act3_engine"]
            spec["reel_script"]["trans_1_2"] = rig["trans_1_2"]
            spec["reel_script"]["trans_2_3"] = rig["trans_2_3"]
            spec["reel_script"]["act1_bg"] = rig["act1_bg"]
            spec["reel_script"]["act2_bg"] = rig["act2_bg"]
            spec["reel_script"]["act3_bg"] = rig["act3_bg"]
        if brief:
            spec.setdefault("source_signal", brief.get("source_title", ""))
            spec.setdefault("source_url", brief.get("source_url", ""))
            spec.setdefault("verified_facts", brief.get("verified_facts", []))
        spec["generation_mode"] = f"LIVE_LLM:{model_used}"

        errs = _validate_candidate_spec(spec, memory)
        if not errs:
            print(
                f"  [Live LLM {model_used} PASS on attempt {attempt}/{max_retries}] "
                f"pillar={pillar}, slug='{spec['topic_slug']}', world='{chosen_poster}', "
                f"layout='{rig['poster_layout']}', icon='{spec['icon_scene']}'"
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
    STAGE 3 — OLVEN 10.4 BESPOKE PER-POST MONOCHROME ART DIRECTOR:
    Keeps the exact Olven Pure Monochrome Swiss-Kinetic theme while crafting 100% unique,
    topic-specific vector artwork for EVERY post (poster_svg + animated Reel act1_svg/act2_svg/act3_svg).
    ONLY the final 4.85s OV Olventech White Swash Outro remains identical across Reels.
    """
    memory = load_topic_memory()
    media_type = "video" if spec.get("media_type") == "video" else (
        "video" if os.environ.get("OLVEN_MEDIA_TYPE") == "video" else "image"
    )
    seq_index = int(spec.get("seq_index", 0) or 0)
    rig = choose_next_creative_rig(memory, seq_index, media_type)

    spec.setdefault("poster_layout", rig["poster_layout"])
    spec["art_engine"] = "olven-10.4-bespoke-monochrome"
    spec["reel_mode"] = "olven_10_4_bespoke_directors_cut"
    if isinstance(spec.get("reel_script"), dict):
        rs = spec["reel_script"]
        rs.setdefault("act2_engine", rig["act2_engine"])
        rs.setdefault("act3_engine", rig["act3_engine"])
        rs.setdefault("trans_1_2", rig["trans_1_2"])
        rs.setdefault("trans_2_3", rig["trans_2_3"])
        rs.setdefault("act1_bg", rig["act1_bg"])
        rs.setdefault("act2_bg", rig["act2_bg"])
        rs.setdefault("act3_bg", rig["act3_bg"])

    provider, api_key = _detect_llm_provider()
    if not provider or not api_key:
        print(
            f"  [Stage 3 Bespoke Art] No LLM key in env — using rotated rig "
            f"(world={spec.get('visual_archetype')}, layout={spec.get('poster_layout')}, "
            f"act2={rig['act2_engine']}, act3={rig['act3_engine']})"
        )
        return None

    entries = memory.get("entries", [])
    recent_metaphors = [
        f"- {e.get('day_label')}: {e.get('visual_metaphor') or e.get('scene_file') or e.get('headline')}"
        for e in entries[-12:]
    ] or ["- None yet."]
    used_fps = {e.get("svg_fingerprint") for e in entries if e.get("svg_fingerprint")}

    want_reel_svgs = (media_type == "video") or bool(spec.get("_generate_reel_art"))
    rs = spec.get("reel_script") or {}
    facts = "\n".join(f"- {f}" for f in (spec.get("verified_facts") or [])) or f"- {spec.get('headline', '')}"

    sys_prompt = """You are the Lead Swiss Motion & Vector Art Director for Olven Tech (olventech.com) — Apple x Nothing Tech x Teenage Engineering Pure Monochrome precision craft.

NON-NEGOTIABLE DESIGN LAWS:
1. THEME CONSISTENCY: Strictly Pure Monochrome + surgical primary accents ONLY:
   - For poster_svg (viewBox="0 0 920 680"): use CSS variables var(--fg), var(--bg), var(--dim), var(--surf), var(--border), var(--ring) so the art adapts seamlessly to pure black, pure white, obsidian grid, or arch gray worlds! Plus ONLY surgical #FF2424 (pain/alert), #0057FF (AI intelligence/signal), #00C853 (verified win/speed).
   - For Reel SVGs (viewBox="0 0 880 560"):
     * act1_svg sits on PURE DARK (#000000/#111111): use #FFFFFF, #999999, #444444, #181818, #0D0D0D + surgical #FF2424 alert.
     * act2_svg sits on PURE LIGHT (#F2F2F2/#FFFFFF): use #000000, #555555, #BBBBBB, #E2E2E2, #FFFFFF + surgical #00C853 / #FF2424 / #0057FF.
     * act3_svg sits on PURE DARK (#000000): use #FFFFFF, #888888, #333333, #141414 + surgical #0057FF activation + #00C853 verified win.
   - BANNED COLORS: NO purple, NO orange, NO yellow, NO cyan, NO teal, NO pink, NO navy (#0F172A), NO gradients with random colors!
2. ZERO ASSET REUSE / BESPOKE EVERY POST:
   - NEVER recycle generic 2-row "01 · ... / 02 · ..." comparison boxes!
   - NEVER recycle 3 horizontal progress bars for Act 2!
   - NEVER recycle a blue 4-point star circle next to a green checkmark circle for Act 3!
   - INVENT a vivid, iconic, architectural geometric object/diagram LITERALLY depicting TODAY'S SPECIFIC TOPIC (e.g., orbital satellite array, quantum key lattice cube, leaking cache TTL tank, AST code diff tree, thermal server blade rack, database shard ring, oscilloscope latency spike, vault padlock shackle, neural routing switchboard, checkout conveyor, cryptographic wave, etc.).
3. GALLERY-GRADE SVG CRAFT & ZERO OVERLAP:
   - Keep ALL coordinates comfortably inside margins: [50..870, 45..635] for 920x680 posters; [50..830, 45..515] for 880x560 Reel acts.
   - Use 14 to 42 crisp geometric primitives (path, rect, circle, line, polygon, polyline, ellipse) with deliberate stroke hierarchy (1.5px hairlines, 3-5px hero contours, subtle concentric rings or technical ticks).
   - Keep text sparse & surgical: MAX 6 <text> labels per SVG, MAX 22 chars each, font-family="IBM Plex Mono", font-weight="700", spaced generously (>= 48px vertical separation) so ZERO text labels EVER touch or overlap shapes/each other!
   - Escape '&' as '&amp;'. Output ONLY valid raw JSON."""

    reel_art_instructions = ""
    if want_reel_svgs:
        reel_art_instructions = f"""
ALSO CRAFT 3 BESPOKE ANIMATED REEL SCENE SVGS (viewBox="0 0 880 560" each) MATCHING THESE EXACT ELEVENLABS VOICEOVER BEATS:
- Act 1 VO (Dark bg — Problem/Hook): "{rs.get('vo_act1', '')}" (On-screen hook: "{rs.get('hook_line1', '')} {rs.get('hook_line2', '')}")
- Act 2 VO (Light bg — Proof/Stakes): "{rs.get('vo_act2', '')}" (On-screen proof: "{rs.get('proof_line1', '')} {rs.get('proof_line2', '')}")
- Act 3 VO (Dark bg — Engineered Solution): "{rs.get('vo_act3', '')}" (On-screen payoff: "{rs.get('morph_line1', '')} {rs.get('morph_line2', '')}")

MOTION TAGGING FOR REEL SVGS (render_video.js drives these smoothly at 30fps synced to VO):
Put data-anim attributes on <g> or shape elements inside act1_svg, act2_svg, act3_svg:
- data-anim="draw" data-delay="0.15" -> live stroke drawing animation on paths/lines/circles/rects
- data-anim="pop" data-delay="0.25" -> crisp spring scale-in reveal
- data-anim="pulse" -> subtle living breathing scale/glow
- data-anim="spin" or data-anim="orbit" -> smooth continuous rotation
- data-anim="shake" -> mechanical tension vibration right before impact
- data-anim="alert" -> snaps into Signal Red #FF2424 tension highlight right on Act 1 VO impact
- data-anim="win" -> pops into Signal Green #00C853 lock right on Act 3 VO payoff
- data-anim="slide-x" or data-anim="slide-y" -> directional kinetic motion
- data-anim="count" data-from="0" data-to="99" data-suffix="%" -> live animated counter on a <text> element"""

    schema_reel_fields = """,
  "act1_svg": "<svg viewBox=\\"0 0 880 560\\" xmlns=\\"http://www.w3.org/2000/svg\\">...</svg>",
  "act2_svg": "<svg viewBox=\\"0 0 880 560\\" xmlns=\\"http://www.w3.org/2000/svg\\">...</svg>",
  "act3_svg": "<svg viewBox=\\"0 0 880 560\\" xmlns=\\"http://www.w3.org/2000/svg\\">...</svg>" """ if want_reel_svgs else ""

    base_prompt = f"""TODAY'S TOPIC TO ILLUSTRATE:
- Headline: {spec.get('headline', '')}
- Poster Lines: {spec.get('poster_line1', '')} / {spec.get('poster_line2', '')}
- Assigned Monochrome World: {spec.get('visual_archetype')} ({MONO_WORLD_LABELS.get(spec.get('visual_archetype', ''), '')})
- Assigned Swiss Poster Layout: {spec.get('poster_layout')}
- Verified Facts:
{facts}

RECENT VISUAL METAPHORS ALREADY USED (FORBIDDEN TO REPEAT — INVENT SOMETHING COMPLETELY DIFFERENT!):
{chr(10).join(recent_metaphors)}
{reel_art_instructions}

Return ONE raw JSON object with EXACTLY these keys:
{{
  "visual_metaphor": "6-12 word description of the bespoke geometric art object/diagram invented for THIS topic",
  "hero_stat": "Crisp 2-6 char focal number/metric (e.g. 26x, 0.4s, 99.9%, $1.05, 45GW)",
  "figure_label": "FIG {seq_index:02d} · SHORT 2-3 WORD UPPERCASE SPECIMEN LABEL",
  "poster_svg": "<svg viewBox=\\"0 0 920 680\\" xmlns=\\"http://www.w3.org/2000/svg\\">...</svg>"{schema_reel_fields}
}}"""

    feedback = ""
    best_partial: dict = {}
    for attempt in range(1, 4):
        prompt = base_prompt + (
            f"\n\nPREVIOUS SVG ATTEMPT FAILED QA — FIX EVERY ISSUE:\n{feedback}" if feedback else ""
        )
        try:
            if provider == "gemini":
                raw, model_used = _call_gemini_text(
                    api_key,
                    sys_prompt,
                    prompt,
                    json_mode=True,
                    use_google_search=False,
                    preferred_models=STAGE3_GEMINI_CASCADE,
                    max_tries=2,
                )
            elif provider == "openai":
                raw, model_used = _call_openai(api_key, sys_prompt, prompt, json_mode=True)
            else:
                raw, model_used = _call_anthropic(api_key, sys_prompt, prompt)
            art = _extract_json_object(raw)
        except Exception as exc:
            print(f"  [Stage 3 Art Director attempt {attempt}/3] Request/JSON error: {exc}")
            feedback = f"Return strictly valid raw JSON with properly escaped SVG quotes. Error: {exc}"
            continue

        all_errs: list[str] = []
        poster_svg, poster_fp, p_errs = validate_and_sanitize_svg(
            art.get("poster_svg", ""), 920, 680, "poster_svg", used_fingerprints=used_fps, min_prims=8
        )
        all_errs.extend(p_errs)

        act_svgs: dict[str, str] = {}
        if want_reel_svgs:
            for ak in ("act1_svg", "act2_svg", "act3_svg"):
                clean_a, _, a_errs = validate_and_sanitize_svg(art.get(ak, ""), 880, 560, ak, min_prims=6)
                all_errs.extend(a_errs)
                if clean_a:
                    act_svgs[ak] = clean_a

        # Preserve any valid bespoke poster_svg / act SVGs so a passing poster is NEVER discarded if one Reel act fails!
        if poster_svg and not best_partial.get("poster_svg"):
            best_partial = {
                "poster_svg": poster_svg,
                "poster_fp": poster_fp,
                "art": art,
                "model_used": model_used,
                "act_svgs": dict(act_svgs),
            }
        elif poster_svg and len(act_svgs) > len(best_partial.get("act_svgs") or {}):
            best_partial = {
                "poster_svg": poster_svg,
                "poster_fp": poster_fp,
                "art": art,
                "model_used": model_used,
                "act_svgs": dict(act_svgs),
            }
        elif act_svgs and best_partial.get("poster_svg"):
            for ak, clean_a in act_svgs.items():
                best_partial.setdefault("act_svgs", {}).setdefault(ak, clean_a)

        if not all_errs and poster_svg:
            spec["poster_svg"] = poster_svg
            spec["svg_fingerprint"] = poster_fp
            spec["visual_metaphor"] = (art.get("visual_metaphor") or spec.get("headline", ""))[:120]
            if art.get("hero_stat"):
                spec["hero_stat"] = str(art["hero_stat"]).strip()[:10]
            if art.get("figure_label"):
                spec["figure_label"] = str(art["figure_label"]).strip()[:36]
            if want_reel_svgs and isinstance(spec.get("reel_script"), dict):
                for ak, clean_a in act_svgs.items():
                    spec["reel_script"][ak] = clean_a
            print(
                f"  [Stage 3 Bespoke Art PASS via {model_used} attempt {attempt}/3] "
                f"layout={spec.get('poster_layout')} | metaphor='{spec['visual_metaphor']}' | "
                f"reel_svgs={len(act_svgs)} | fp={poster_fp}"
            )
            return None

        print(f"  [Stage 3 Art Director attempt {attempt}/3] Rejected ({len(all_errs)} issues):")
        for e in all_errs[:6]:
            print(f"    - {e}")
        feedback = "\n".join(f"- {e}" for e in all_errs)

    if best_partial.get("poster_svg"):
        art = best_partial["art"]
        spec["poster_svg"] = best_partial["poster_svg"]
        spec["svg_fingerprint"] = best_partial["poster_fp"]
        spec["visual_metaphor"] = (art.get("visual_metaphor") or spec.get("headline", ""))[:120]
        if art.get("hero_stat"):
            spec["hero_stat"] = str(art["hero_stat"]).strip()[:10]
        if art.get("figure_label"):
            spec["figure_label"] = str(art["figure_label"]).strip()[:36]
        if want_reel_svgs and isinstance(spec.get("reel_script"), dict):
            for ak, clean_a in (best_partial.get("act_svgs") or {}).items():
                spec["reel_script"][ak] = clean_a
        print(
            f"  [Stage 3 Bespoke Art PARTIAL-PASS via {best_partial['model_used']}] "
            f"kept verified poster_svg + {len(best_partial.get('act_svgs') or {})}/3 reel_svgs | "
            f"fp={best_partial['poster_fp']}"
        )
        return None

    print(
        f"  [Stage 3 Bespoke Art] Falling back cleanly to rotated procedural rig "
        f"(layout={spec.get('poster_layout')}, icon={spec.get('icon_scene')}, act2={rig['act2_engine']}, act3={rig['act3_engine']})"
    )
    return None


def pick_unposted_curated_fallback(case_notes: dict, seq_index: int, media_type: str = "image") -> dict:
    """
    Olven 10.4 High-Retention Monochrome Curated Fallback:
    Selects the next unposted viral client-generating topic from OLVEN10_MONO_LIBRARY
    and binds a non-repeating creative rig (layout + unused icon_scene + Reel engines + transitions).
    """
    memory = load_topic_memory()
    pillar = get_pillar_for_seq(seq_index)
    rig = choose_next_creative_rig(memory, seq_index, media_type)
    recent_ic_set = set(rig.get("recent_icons") or [])
    used_slugs = {(e.get("topic_slug") or "").strip().lower() for e in memory.get("entries", [])}
    used_posters = {_normalize_text(e.get("poster_headline", "")) for e in memory.get("entries", [])}
    used_openers = {(e.get("linkedin_opener") or "").strip().lower() for e in memory.get("entries", [])}

    def _is_unused(cand: dict) -> bool:
        slug = (cand.get("topic_slug") or "").strip().lower()
        p_norm = _normalize_text(cand.get("poster_headline", ""))
        op = _extract_opener((cand.get("captions") or {}).get("linkedin", ""))
        return (slug not in used_slugs) and (p_norm not in used_posters) and (op not in used_openers)

    chosen_spec = None
    pillar_pool = [item for item in OLVEN10_MONO_LIBRARY if item.get("content_pillar") == pillar]
    # Prefer unused items whose icon_scene also wasn't used in the last 6 posts
    for cand in pillar_pool:
        if _is_unused(cand) and cand.get("icon_scene") not in recent_ic_set:
            chosen_spec = copy.deepcopy(cand)
            break
    if chosen_spec is None:
        for cand in pillar_pool:
            if _is_unused(cand):
                chosen_spec = copy.deepcopy(cand)
                break
    if chosen_spec is None:
        for cand in OLVEN10_MONO_LIBRARY:
            if _is_unused(cand) and cand.get("icon_scene") not in recent_ic_set:
                chosen_spec = copy.deepcopy(cand)
                break
    if chosen_spec is None:
        for cand in OLVEN10_MONO_LIBRARY:
            if _is_unused(cand):
                chosen_spec = copy.deepcopy(cand)
                break
    if chosen_spec is None:
        chosen_spec = copy.deepcopy(OLVEN10_MONO_LIBRARY[int(seq_index) % len(OLVEN10_MONO_LIBRARY)])

    # NEVER repeat an icon_scene from the last 6 waves (even if Stage 3 LLM is offline!)
    if chosen_spec.get("icon_scene") in recent_ic_set or chosen_spec.get("icon_scene") not in MONO_ICON_SCENES:
        chosen_spec["icon_scene"] = rig["fallback_icon"]

    chosen_spec.setdefault("doc_id", f"OLVEN #{seq_index:02d} · MONOCHROME STUDIO")
    chosen_spec["poster_layout"] = rig["poster_layout"]
    chosen_spec["media_type"] = media_type
    chosen_spec["generation_mode"] = "CURATED_MONO_LIBRARY"
    chosen_spec["art_engine"] = "olven-10.4-bespoke-monochrome"
    if isinstance(chosen_spec.get("reel_script"), dict):
        rs = chosen_spec["reel_script"]
        rs["icon_scene"] = chosen_spec["icon_scene"]
        rs["act2_engine"] = rig["act2_engine"]
        rs["act3_engine"] = rig["act3_engine"]
        rs["trans_1_2"] = rig["trans_1_2"]
        rs["trans_2_3"] = rig["trans_2_3"]
        rs["act1_bg"] = rig["act1_bg"]
        rs["act2_bg"] = rig["act2_bg"]
        rs["act3_bg"] = rig["act3_bg"]
    return chosen_spec
