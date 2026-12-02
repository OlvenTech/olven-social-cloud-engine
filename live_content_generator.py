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
import html as html_lib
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

from olven10_mono_library import (
    MONO_ARCHETYPE_ROTATION,
    MONO_DARK_WORLDS,
    MONO_ICON_SCENES,
    MONO_LIGHT_WORLDS,
    MONO_WORLD_LABELS,
    OLVEN10_MONO_LIBRARY,
    get_pillar_for_seq,
)
from olven7_zine_library import PILLAR_LABELS

BASE_DIR = Path(__file__).resolve().parent
PKT = ZoneInfo("Asia/Karachi")
TOPIC_MEMORY_FILE = BASE_DIR / "state" / "topic_memory.json"

# Resilient cascades (env overrides GEMINI_MODEL / GEMINI_IMAGE_MODEL always tried first)
DEFAULT_GEMINI_CASCADE = [
    "gemini-4-neon",
    "gemini-4-hydrogen",
    "gemini-3.8-flash",
    "gemini-3-flash",
    "gemini-2.5-flash",
]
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
    entry = {
        "day_label": day_label,
        "seq_index": seq_index,
        "date_utc": now_date,
        "media_type": media_type,
        "content_pillar": spec.get("content_pillar", get_pillar_for_seq(seq_index)),
        "generation_mode": generation_mode,
        "art_engine": spec.get("art_engine", "olven-10.3-monochrome-directors-cut"),
        "visual_archetype": spec.get("visual_archetype", ""),
        "scene_file": spec.get("icon_scene", ""),
        "comic_scene": spec.get("icon_scene", ""),
        "reel_mode": spec.get("reel_mode", "olven_10_3_directors_cut"),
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
    memory["version"] = "10.3"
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
    Olven 10.3 Strict Dark <-> Light Pure Monochrome Rotation:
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

    return chosen_poster, "olven_10_3_directors_cut"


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


def _get_gemini_model_cascade() -> list[str]:
    override = os.environ.get("GEMINI_MODEL", "").strip()
    cascade = []
    if override:
        cascade.append(override)
    for m in DEFAULT_GEMINI_CASCADE:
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
                    wait_s = min(15.0, float(retry_hdr)) if retry_hdr else (3.2 * (2 ** (attempt - 1)) + random.uniform(0.4, 1.4))
                except Exception:
                    wait_s = 3.5 * attempt
                print(f"  [Backoff] {model_label} HTTP {he.code} (attempt {attempt}/{max_tries}) -> retrying in {wait_s:.1f}s...")
                time.sleep(wait_s)
                continue
            raise
        except Exception as exc:
            if attempt < max_tries and ("timed out" in str(exc).lower() or "reset" in str(exc).lower()):
                wait_s = 3.0 * attempt + random.uniform(0.3, 1.0)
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
) -> tuple[str, str]:
    last_err = None
    for model in _get_gemini_model_cascade():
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
                data = _urlopen_with_backoff(req, model, timeout=90, max_tries=3)
                parts = data["candidates"][0]["content"]["parts"]
                text = "".join(p.get("text", "") for p in parts if "text" in p).strip()
                if text:
                    return text, model
            except urllib.error.HTTPError as he:
                err_txt = he.read().decode("utf-8", errors="ignore")[:220]
                last_err = f"{model} HTTP {he.code}: {err_txt}"
                if he.code == 403 and "aiplatform.googleapis.com" not in url:
                    continue
                print(f"  [Gemini cascade] {model} unavailable (HTTP {he.code}), trying next model...")
                break
            except Exception as exc:
                last_err = f"{model}: {exc}"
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
                api_key, sys_prompt, user_prompt, json_mode=False, use_google_search=True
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

        spec["content_pillar"] = pillar
        spec["visual_archetype"] = chosen_poster
        spec["editorial_mode"] = chosen_poster
        spec["reel_mode"] = chosen_reel
        spec["art_engine"] = "olven-10.3-monochrome-directors-cut"
        if spec.get("icon_scene") not in allowed_icons:
            brief_ic = (brief or {}).get("icon_scene")
            spec["icon_scene"] = brief_ic if brief_ic in allowed_icons else allowed_icons[int(seq_index) % len(allowed_icons)]
        if isinstance(spec.get("reel_script"), dict):
            spec["reel_script"]["icon_scene"] = spec["icon_scene"]
            spec["reel_script"]["vo_act4"] = "Olven Tech. Built clean."
        if brief:
            spec.setdefault("source_signal", brief.get("source_title", ""))
            spec.setdefault("source_url", brief.get("source_url", ""))
            spec.setdefault("verified_facts", brief.get("verified_facts", []))
        spec["generation_mode"] = f"LIVE_LLM:{model_used}"

        errs = _validate_candidate_spec(spec, memory)
        if not errs:
            print(
                f"  [Live LLM {model_used} PASS on attempt {attempt}/{max_retries}] "
                f"pillar={pillar}, slug='{spec['topic_slug']}', world='{chosen_poster}', icon='{spec['icon_scene']}'"
            )
            return spec, f"LIVE_LLM:{model_used}"

        print(f"  [Live LLM {model_used} attempt {attempt}/{max_retries}] Rejected ({len(errs)} issues):")
        for e in errs[:6]:
            print(f"    - {e}")
        feedback = "\n".join(f"- {e}" for e in errs)

    return None, f"LLM_FAILED:{provider}"


def generate_bespoke_editorial_art(spec: dict, out_dir: Path) -> Path | None:
    """
    STAGE 3 — OLVEN 10.3 ZERO-AI-SLOP PURE MONOCHROME ENGINE:
    Per agent.md Constitution, ZERO AI-generated illustrations or anime images are used.
    All posters and kinetic Reels render crisp deterministic vector geometry + official logos.
    """
    spec["art_engine"] = "olven-10.3-monochrome-directors-cut"
    spec["reel_mode"] = "olven_10_3_directors_cut"
    print(
        f"  [Stage 3 Pure Monochrome Engine] world={spec.get('visual_archetype')} | "
        f"icon={spec.get('icon_scene', 'chat_stopwatch')} (ZERO AI art)"
    )
    return None


def pick_unposted_curated_fallback(case_notes: dict, seq_index: int, media_type: str = "image") -> dict:
    """
    Olven 10.3 High-Retention Monochrome Curated Fallback:
    Selects the next unposted viral client-generating topic from OLVEN10_MONO_LIBRARY.
    """
    memory = load_topic_memory()
    pillar = get_pillar_for_seq(seq_index)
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
    for cand in pillar_pool:
        if _is_unused(cand):
            chosen_spec = copy.deepcopy(cand)
            break

    if chosen_spec is None:
        for cand in OLVEN10_MONO_LIBRARY:
            if _is_unused(cand):
                chosen_spec = copy.deepcopy(cand)
                break

    if chosen_spec is None:
        chosen_spec = copy.deepcopy(OLVEN10_MONO_LIBRARY[int(seq_index) % len(OLVEN10_MONO_LIBRARY)])

    chosen_spec.setdefault("doc_id", f"OLVEN #{seq_index:02d} · MONOCHROME STUDIO")
    chosen_spec["generation_mode"] = "CURATED_MONO_LIBRARY"
    chosen_spec["art_engine"] = "olven-10.3-monochrome-directors-cut"
    return chosen_spec
