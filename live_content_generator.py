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

from olven7_zine_library import (
    COMIC_SCENES,
    OLVEN7_ZINE_LIBRARY,
    PILLAR_LABELS,
    WORLD_LABELS,
    ZINE_ARCHETYPE_ROTATION,
    ZINE_ART_DIRECTION,
    ZINE_COLOR_FAMILY,
    ZINE_LIGHT_WORLDS,
    ZINE_POP_WORLDS,
    ZINE_REEL_WORLDS,
    get_pillar_for_seq,
    pick_world_scene_file,
    pick_world_story_trilogy,
)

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
        "art_engine": spec.get("art_engine", "olven-8.0-anime-4worlds"),
        "visual_archetype": spec.get("visual_archetype", ""),
        "scene_file": spec.get("scene_file", ""),
        "comic_scene": spec.get("comic_scene", ""),
        "reel_mode": spec.get("reel_mode", ""),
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
    memory["version"] = "8.0"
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
    return arch in ZINE_LIGHT_WORLDS or arch in LEGACY_LIGHT_ARCHETYPES


def choose_next_visual_worlds(memory: dict, seq_index: int, media_type: str = "image") -> tuple[str, str]:
    """
    Deterministically rotates across all 4 Lofi Anime Tech Worlds:
      World U (Cafe - Light) -> World V (Home Setup - Dark) ->
      World W (Hackathon Club - Light) -> World X (Maker Space - Dark)
    Guaranteed Light <-> Dark alternation clears RGB spatial distance >= 22.0 on every wave!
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
    if last_poster in ZINE_ARCHETYPE_ROTATION:
        idx = (ZINE_ARCHETYPE_ROTATION.index(last_poster) + 1) % len(ZINE_ARCHETYPE_ROTATION)
        chosen_poster = ZINE_ARCHETYPE_ROTATION[idx]
    else:
        # Transitioning cleanly from legacy zine/atelier waves: enforce opposite Light/Dark contrast!
        want_dark = _is_light_palette(last_poster) if last_poster else False
        pool = ZINE_POP_WORLDS if want_dark else ZINE_LIGHT_WORLDS
        chosen_poster = pool[int(seq_index) % len(pool)]

    # Matching Reel world carries the exact same cohesive 4-world DNA (with companion cut in Act 3)
    chosen_reel = chosen_poster
    return chosen_poster, chosen_reel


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
            "PILLAR: P1_MARKET_STORY (50% Reach & Discussion). "
            "Pick ONE genuinely fun, timely, widely relatable AI, SaaS, software product, startup, or Big Tech shift "
            "from today's live stories that founders, developers, and operators will smile at and argue about in comments. "
            "NOT obscure low-level kernel/disk plumbing! Think: SaaS bloat, AI agents vs real software, vibe-coding reality checks, "
            "per-seat pricing shifts, AI UX quirks, dev productivity paradoxes, or real major AI/tech news."
        )
    if pillar == "P2_AI_BUILD":
        return (
            "PILLAR: P2_AI_BUILD (35% Real AI & Software Build). "
            "Pick ONE relatable, real-world software engineering or AI automation angle inspired by today's live signals "
            "(building custom AI workflows with real guardrails, replacing messy spreadsheets/zaps with a clean custom web/mobile app, "
            "making AI prototypes survive real users, or shipping boringly reliable backends). Show clearly what Olven Tech builds!"
        )
    return (
        "PILLAR: P3_DIRECT_OFFER (15% Direct Olven Tech Studio Offer). "
        "Frame a refreshingly honest, slightly cheeky studio offer showing how Olven Tech builds custom AI automation, "
        "web & mobile apps, and reliable full-stack systems in fast 3-5 week sprints without 60-slide agency theater."
    )


def build_grounded_research_brief(
    provider: str,
    api_key: str,
    signals: dict,
    past_summary: str,
    chosen_poster: str,
    pillar: str,
) -> tuple[dict | None, str]:
    """STAGE 1B — ZERO-HALLUCINATION GROUNDED RESEARCHER (World B Editorial Comic / Zine)."""
    sys_prompt = (
        "You are the Editorial Researcher & Creative Producer for Olven Tech (an AI software, automation, web & mobile engineering studio). "
        "Your job is factual, timely research with ZERO hallucination and high cultural charm (PostHog x Ramp x The New Yorker energy). "
        "NEVER invent fake client stories or made-up statistics. Use real verified facts, real benchmarks, or clearly framed industry observations. "
        "Output ONLY a valid JSON object."
    )
    palette_desc = ZINE_ART_DIRECTION.get(chosen_poster, ZINE_ART_DIRECTION["world_u_urban_cafe"])
    pillar_guide = _pillar_research_instructions(pillar)

    user_prompt = f"""TODAY'S DATE (UTC): {signals.get('date_utc')}
{pillar_guide}

LIVE TECH, AI & SOFTWARE SIGNALS TODAY:
{_format_live_signals_brief(signals)}

DO-NOT-REPEAT ARCHIVE (DO NOT PICK ANY TOPIC SIMILAR TO THESE):
{past_summary}

TASK:
1. Pick ONE fresh, genuinely interesting, non-boring angle matching the assigned pillar above.
2. Extract 3 to 5 grounded, concrete facts or sharp verified numbers (never invent fake client losses!).
3. Design a warm, relatable, modern slice-of-life anime scene prompt matching this exact assigned Olven Tech visual world:
   {palette_desc}

Return ONLY valid JSON:
{{
  "chosen_angle": "Concise summary of the fresh, witty angle",
  "source_title": "Exact title of the real source article or trend",
  "source_url": "Exact source URL (or https://olventech.com for P3 Studio Offer)",
  "verified_facts": [
    "Fact 1 with concrete number or real detail",
    "Fact 2 with concrete number or real detail",
    "Fact 3 with sharp takeaway"
  ],
  "comic_scene": "Best matching fallback scene from {COMIC_SCENES}",
  "art_prompt": "Warm slice-of-life Japanese anime editorial illustration (Makoto Shinkai x Lofi Girl warmth) with crisp dark ink outlines and rich lighting inside the assigned Olven Tech world. Subtle clean 'OLVEN' or 'OLVEN LAB' environmental prop allowed, ZERO gibberish text, ZERO speech bubbles."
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
        "topic_slug", "headline", "zine_tag", "poster_headline", "poster_accent_word",
        "poster_subline", "comic_pill_left", "comic_pill_right", "bottom_punch",
        "comic_scene", "metrics", "physics_reel", "captions",
    )
    for req_key in req_keys:
        if not spec.get(req_key):
            errors.append(f"Missing required field: '{req_key}'")

    ph = (spec.get("poster_headline") or "").strip()
    if "\n" not in ph:
        errors.append("poster_headline must have exactly 2 punchy lines separated by \\n.")
    else:
        ph_lines = [ln.strip() for ln in ph.splitlines() if ln.strip()]
        if len(ph_lines) != 2:
            errors.append(f"poster_headline must have 2 non-empty lines, got {len(ph_lines)}.")
        wc = len(ph.split())
        if wc < 3 or wc > 11:
            errors.append(f"poster_headline should be 4-10 crisp words, got {wc} words ('{ph}').")
        if spec.get("poster_accent_word") and spec["poster_accent_word"].lower() not in ph.lower():
            errors.append("poster_accent_word must be an exact substring of poster_headline.")

    if spec.get("comic_scene") not in COMIC_SCENES:
        spec["comic_scene"] = "saas_tower_vs_chill"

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
    STAGE 1B + STAGE 2 (Olven 8.0 — 4-World Lofi Anime Studio Mix):
    Generates a fresh, witty, slightly cheeky 50/35/15 social wave grounded in live signals
    and validates strictly against `lint_human_quality.py` + `state/topic_memory.json`.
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
            "CTA RULE FOR P1_MARKET_STORY (CRITICAL): DO NOT include 'contact@olventech.com' or pitch services! "
            "End EVERY caption with a sharp, fun, debate-sparking question that makes founders and devs reply."
        )
        reel_cta = "olventech.com"
    elif pillar == "P2_AI_BUILD":
        cta_rule = (
            "CTA RULE FOR P2_AI_BUILD: Naturally mention 'Olven Tech' once in LinkedIn/IG (optional on X/Threads) "
            "to show what we build (custom AI automation, web & mobile apps, reliable backends). Keep it confident, non-pushy, "
            "and end with a clever punchline or engaging question (NO spammy email sign-off required)."
        )
        reel_cta = "olventech.com"
    else:
        cta_rule = (
            "CTA RULE FOR P3_DIRECT_OFFER: Refreshingly honest, witty Olven Tech studio offer (custom AI automation, "
            "web & mobile apps, full-stack systems — fast 3-5 week sprints, zero 60-slide agency theater). "
            "EVERY SINGLE CAPTION MUST end with `contact@olventech.com`."
        )
        reel_cta = "contact@olventech.com"

    system_prompt = f"""You are the Creative Director & Principal Engineer behind Olven Tech's social brand (olventech.com) — a modern software studio building custom AI automation, web & mobile apps, and reliable full-stack systems.

BRAND VOICE & VIBE (CRITICAL — ZERO CORPORATE STIFFNESS!):
- Write like PostHog x Ramp x Oatly: smart, witty, observant, slightly cheeky, self-aware, genuinely fun to read.
- NEVER sound serious, gloomy, preachy, or like a boring enterprise consultancy.
- Zero hallucination: ground every claim/number in the Verified Fact Brief below (never invent fake customer losses).

ASSIGNED CONTENT PILLAR: {pillar} ({PILLAR_LABELS.get(pillar, pillar)})
{cta_rule}

STRICT HARD RULES (ANY VIOLATION REJECTS THE DRAFT):
1. NEVER use em-dashes (—) or spaced en-dashes ( – ). Use periods, commas, colons, or arrows (->).
2. NEVER use banned AI words/clichés: delve, tapestry, symphony, game-changer, unleash, elevate, paradigm, testament, realm, foster, seamless, seamlessly, unlock, revolutionize, cutting-edge, next-generation, let's dive in, here's the truth, here's the kicker, let that sink in, secret sauce, supercharge, skyrocket, no-brainer, moreover, furthermore, beacon, embark, holistic, synergy, "Not just X, it's Y", "It isn't about X, it's about Y", "X doesn't break Y. Z does.", "Stop X-ing, start Y-ing".
3. NEVER include outbound URLs (no https://...) and use 0 hashtags (max 1).
4. EVERY SINGLE CAPTION MUST include at least one concrete number/digit (e.g. 11, 2026, 3 weeks, 80%, 1 app) and a concrete tech/AI/software term.
5. STRICT LENGTH CAPS:
   - linkedin: 38 to 88 words AND <= 620 characters. 3-4 crisp, witty short beats.
   - instagram: 18 to 48 words, <= 300 characters, 2-4 crisp lines.
   - facebook: 18 to 48 words, <= 300 characters, 2-4 crisp lines.
   - threads: 14 to 42 words, <= 255 characters, 2-3 crisp lines.
   - x: 14 to 38 words, <= 235 characters, 2-3 crisp lines.
6. poster_headline: EXACTLY 2 ultra-punchy witty lines separated by `\\n` (4-9 words total, e.g. "You don't need 11 SaaS\\napps in a trench coat.").
7. Output ONLY valid raw JSON matching the exact schema requested."""

    palette_desc = ZINE_ART_DIRECTION.get(chosen_poster, "")
    if brief:
        facts_block = "\n".join(f"  - {f}" for f in brief.get("verified_facts", []))
        research_context = f"""VERIFIED FACT BRIEF (VIA {research_model.upper()} + LIVE SIGNALS):
- Angle: {brief.get('chosen_angle')}
- Primary Source: {brief.get('source_title')} ({brief.get('source_url')})
- Verified Facts:
{facts_block}
- Suggested Scene Direction: {brief.get('art_prompt', '')}"""
    else:
        research_context = f"LIVE TECH & AI SIGNALS:\n{_format_live_signals_brief(signals)}"

    base_user_prompt = f"""TODAY'S DATE (UTC): {signals.get('date_utc')} | WAVE: Day {day_num} ({slot}) | FORMAT: {media_type.upper()} | PILLAR: {pillar}

{research_context}

MANDATORY ASSIGNED VISUAL WORLD (DO NOT CHANGE):
- visual_archetype / editorial_mode: "{chosen_poster}" ({WORLD_LABELS.get(chosen_poster, chosen_poster)})
  Art Direction: {palette_desc}
- reel_mode: "{chosen_reel}"
- Allowed comic_scene values (pick the best visual fit for this topic): {json.dumps(COMIC_SCENES)}

COMPLETE DO-NOT-REPEAT ARCHIVE (NEVER REPEAT ANY TOPIC, HEADLINE, OR 3-WORD OPENER):
{past_summary}

Return ONE valid JSON object with EXACTLY these keys:
{{
  "content_pillar": "{pillar}",
  "topic_slug": "unique-kebab-case-slug",
  "source_signal": "Exact source title or trend",
  "source_url": "Exact source URL",
  "verified_facts": ["Fact 1", "Fact 2", "Fact 3"],
  "comic_scene": "one of {COMIC_SCENES}",
  "art_prompt": "Warm slice-of-life Japanese anime editorial illustration (Makoto Shinkai x Lofi Girl warmth) with crisp dark ink outlines inside {chosen_poster}. ZERO gibberish text, ZERO speech bubbles, ZERO split panels.",
  "keywords": ["6", "concrete", "tech", "keywords"],
  "doc_id": "DAY {day_num:02d} ({slot.upper()}) · SHORT UPPERCASE TITLE",
  "zine_tag": "WITTY 2-4 WORD UPPERCASE CORNER TAG (max 24 chars)",
  "headline": "Sharp 7-11 word descriptive title",
  "poster_headline": "Witty Line One (3-5 words)\\nPunchy Line Two (2-4 words)",
  "poster_accent_word": "Exact 1-4 word punchline phrase from poster_headline (rendered in italic pop color)",
  "poster_subline": "One crisp witty supporting sentence (max 92 chars)",
  "comic_pill_left": "SHORT UPPERCASE CHAOS/OLD PILL (max 24 chars)",
  "comic_pill_right": "SHORT UPPERCASE CALM/NEW PILL (max 22 chars)",
  "bottom_punch": "Short cheeky footer tagline with 1 comma split (max 46 chars, e.g. 'Custom AI & software, minus the circus.')",
  "before_title": "Short old/chaos label",
  "before_badge": "SHORT UPPERCASE PAIN STAT",
  "after_nodes": ["Step 1", "Step 2", "Step 3", "Result"],
  "metrics": [
    {{"label": "SHORT LABEL", "value": "STAT 1", "sub": "Short proof"}},
    {{"label": "SHORT LABEL", "value": "STAT 2", "sub": "Short proof"}},
    {{"label": "SHORT LABEL", "value": "STAT 3", "sub": "Short proof"}}
  ],
  "comic_story": {{
    "poster_bubble": "Punchy 4-8 word comic speech bubble for static poster (e.g. 'Wait... 11 logins for 1 task?!')",
    "panel1_narration": "Short storybook time/setting opener (max 42 chars, e.g. 'Tuesday, 2:14 PM · SaaS renewal day.')",
    "panel1_bubble_a": "Character 1 opening line exposing the relatable problem (max 58 chars, conversational & funny)",
    "panel1_bubble_b": "Character 2 witty reply escalating the absurdity (max 58 chars)",
    "panel2_narration": "Short panel-2 transition caption (max 44 chars, e.g. 'Late that night, 14 tabs deep...')",
    "panel2_bubble_a": "Developer's relatable frustration line with concrete number/detail (max 58 chars)",
    "panel2_twist_bubble": "Sudden lightbulb idea / turning-point question (max 56 chars)",
    "panel3_narration": "Short payoff caption (max 44 chars, e.g. '3 weeks later · One clean app shipped.')",
    "panel3_bubble_a": "Engineer showing off the clean working solution (max 58 chars)",
    "panel3_bubble_b": "Teammate's delighted punchline reaction (max 54 chars)"
  }},
  "physics_reel": {{
    "mode": "{chosen_reel}",
    "comicScene": "same as comic_scene",
    "zineTag": "same as zine_tag",
    "setupLine1": "Line 1 of poster_headline (max 24 chars)",
    "setupLine2": "Line 2 of poster_headline (max 24 chars)",
    "accentWord": "same as poster_accent_word",
    "pillLeft": "same as comic_pill_left",
    "pillRight": "same as comic_pill_right",
    "stuckStat": "SHORT UPPERCASE PAIN STICKER (max 22 chars)",
    "twistPunch": "SHORT UPPERCASE COMIC TWIST (max 22 chars)",
    "fixLine1": "SHORT UPPERCASE FIX LINE 1 (max 22 chars)",
    "fixLine2": "SHORT UPPERCASE FIX LINE 2 (max 22 chars)",
    "payoffBig": "SHORT BIG PAYOFF (max 16 chars)",
    "payoffSub": "SHORT CHEEKY SUB (max 22 chars)",
    "bottomPunch": "same as bottom_punch",
    "cta": "{reel_cta}"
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
            f"\n\nPREVIOUS ATTEMPT FAILED VALIDATION — FIX EVERY SINGLE ISSUE BELOW:\n{feedback}"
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
            feedback = f"Return strictly valid raw JSON with zero markdown wrappers. Error: {exc}"
            continue

        spec["content_pillar"] = pillar
        spec["visual_archetype"] = chosen_poster
        spec["editorial_mode"] = chosen_poster
        spec["reel_mode"] = chosen_reel
        if spec.get("comic_scene") not in COMIC_SCENES:
            spec["comic_scene"] = (brief or {}).get("comic_scene") if (brief or {}).get("comic_scene") in COMIC_SCENES else "saas_tower_vs_chill"
        if isinstance(spec.get("physics_reel"), dict):
            spec["physics_reel"]["mode"] = chosen_reel
            spec["physics_reel"]["comicScene"] = spec["comic_scene"]
            spec["physics_reel"]["cta"] = reel_cta
        if brief:
            spec.setdefault("source_signal", brief.get("source_title", ""))
            spec.setdefault("source_url", brief.get("source_url", ""))
            spec.setdefault("verified_facts", brief.get("verified_facts", []))
            if not spec.get("art_prompt") and brief.get("art_prompt"):
                spec["art_prompt"] = brief["art_prompt"]
        spec["generation_mode"] = f"LIVE_LLM:{model_used}"

        errs = _validate_candidate_spec(spec, memory)
        if not errs:
            print(
                f"  [Live LLM {model_used} PASS on attempt {attempt}/{max_retries}] "
                f"pillar={pillar}, slug='{spec['topic_slug']}', world='{chosen_poster}'"
            )
            return spec, f"LIVE_LLM:{model_used}"

        print(f"  [Live LLM {model_used} attempt {attempt}/{max_retries}] Rejected by Quality Gate ({len(errs)} issues):")
        for e in errs[:6]:
            print(f"    - {e}")
        feedback = "\n".join(f"- {e}" for e in errs)

    return None, f"LLM_FAILED:{provider}"


def generate_bespoke_editorial_art(spec: dict, out_dir: Path) -> Path | None:
    """
    STAGE 3 — OLVEN 8.1 4-WORLD ANIME STORYBOOK ART ENGINE:
    1. Always assigns a deterministic 3-panel cross-world visual trilogy (Panel 1 -> Panel 2 -> Panel 3)
       from our bundled 11-artwork 4-World Studio Bank (`assets/worlds/`).
    2. When `GEMINI_API_KEY` has live image quota, generates a bespoke 4:3 anime Panel-1 illustration.
    3. When image API returns 429 or is disabled, seamlessly uses the bundled HD studio artwork.
    """
    mode = spec.get("visual_archetype", "world_u_urban_cafe")
    if mode not in ZINE_ART_DIRECTION:
        mode = "world_u_urban_cafe"
        spec["visual_archetype"] = mode
        spec["editorial_mode"] = mode

    memory = load_topic_memory()
    recent_scenes = [e.get("scene_file") for e in memory.get("entries", [])[-20:] if e.get("scene_file")]
    seq_idx = int(spec.get("seq_index") or len(memory.get("entries", [])))
    p1_file, p2_file, p3_file = pick_world_story_trilogy(mode, seq_idx, recent_scenes)

    worlds_dir = BASE_DIR / "assets" / "worlds"
    bundled_p1 = worlds_dir / p1_file
    bundled_p2 = worlds_dir / p2_file
    bundled_p3 = worlds_dir / p3_file

    if bundled_p2.exists():
        spec["hero_art_mid_path"] = str(bundled_p2)
    if bundled_p3.exists():
        spec["hero_art_secondary_path"] = str(bundled_p3)
    spec["scene_file"] = p1_file

    enable_live = os.environ.get("ENABLE_AI_ART", "true").strip().lower() not in ("0", "false", "no", "off")
    api_key = os.environ.get("GEMINI_API_KEY", "").strip()

    if enable_live and api_key:
        palette_desc = ZINE_ART_DIRECTION.get(mode, ZINE_ART_DIRECTION["world_u_urban_cafe"])
        base_concept = spec.get("art_prompt") or (
            f"Warm slice-of-life tech builder moment reflecting: {spec.get('headline', 'shipping clean custom AI software')}."
        )
        full_prompt = (
            f"Single standalone full-bleed 4:3 anime-editorial illustration matching a cohesive Studio Ghibli x Makoto Shinkai x Lofi Girl style. "
            f"World & Environment (STRICT): {palette_desc} "
            f"Story Moment: {base_concept} "
            f"Composition: Crisp dark ink linework, warm atmospheric cel shading, relatable young software engineers & founders building real products, "
            f"subtle clean environmental 'OLVEN' or 'OLVEN LAB' branding on a tote bag, laptop sticker, or wall poster. "
            f"HARD NEGATIVE RULES: ZERO gibberish/misspelled text, ZERO comic speech bubbles, ZERO captions, ZERO split panels, ZERO borders, ZERO photorealistic stock photos."
        )
        override = os.environ.get("GEMINI_IMAGE_MODEL", "").strip()
        cascade = ([override] if override else []) + [m for m in DEFAULT_IMAGE_CASCADE if m != override]

        for model in cascade:
            payload = {
                "contents": [{"role": "user", "parts": [{"text": full_prompt}]}],
                "generationConfig": {"responseModalities": ["IMAGE"]},
            }
            body_bytes = json.dumps(payload).encode("utf-8")
            for url in _gemini_endpoints(model):
                req = urllib.request.Request(
                    url,
                    data=body_bytes,
                    headers={"Content-Type": "application/json", "x-goog-api-key": api_key},
                    method="POST",
                )
                try:
                    data = _urlopen_with_backoff(req, f"img:{model}", timeout=90, max_tries=2)
                    for cand in data.get("candidates", []):
                        for part in cand.get("content", {}).get("parts", []):
                            inline = part.get("inlineData") or part.get("inline_data")
                            if inline and inline.get("data"):
                                img_bytes = base64.b64decode(inline["data"])
                                out_path = out_dir / "hero_art.png"
                                out_path.write_bytes(img_bytes)
                                spec["hero_art_path"] = str(out_path)
                                spec["art_engine"] = model
                                print(f"  [Stage 3 4-World Anime Art OK via {model}] Saved {out_path} ({len(img_bytes)//1024} KB)")
                                return out_path
                except urllib.error.HTTPError as he:
                    if he.code == 403 and "aiplatform.googleapis.com" not in url:
                        continue
                    print(f"  [Stage 3 Art] {model} unavailable (HTTP {he.code}), trying next...")
                    break
                except Exception as exc:
                    print(f"  [Stage 3 Art] {model} skipped ({exc}), trying next...")
                    break

    if bundled_p1.exists():
        spec["hero_art_path"] = str(bundled_p1)
        spec["art_engine"] = "olven-8.1-anime-storybook"
        print(
            f"  [Stage 3 4-World Story Trilogy OK] world={mode} | P1={p1_file} -> P2={p2_file} -> P3={p3_file}"
        )
        return bundled_p1

    spec["art_engine"] = "procedural-zine-comic"
    return None


def pick_unposted_curated_fallback(case_notes: dict, seq_index: int, media_type: str = "image") -> dict:
    """
    Bulletproof Olven 7.0 fallback:
    1. First selects an unposted World B Editorial Comic / Zine story matching the wave's scheduled 50/35/15 pillar!
    2. If all stories in that pillar are posted, picks any remaining unposted World B Zine story.
    3. Only falls back to legacy case_notes (adapted to World B) if all 18 Zine stories were exhausted.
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
    # Priority 1: Unused Olven 7.0 World B story in exact scheduled pillar
    pillar_pool = [item for item in OLVEN7_ZINE_LIBRARY if item.get("content_pillar") == pillar]
    for cand in pillar_pool:
        if _is_unused(cand):
            chosen_spec = copy.deepcopy(cand)
            break

    # Priority 2: Any unused Olven 7.0 World B story
    if chosen_spec is None:
        for cand in OLVEN7_ZINE_LIBRARY:
            if _is_unused(cand):
                chosen_spec = copy.deepcopy(cand)
                break

    # Priority 3: Rotate cleanly through pillar_pool if all 18 were eventually used
    if chosen_spec is None and pillar_pool:
        chosen_spec = copy.deepcopy(pillar_pool[seq_index % len(pillar_pool)])

    chosen_spec.setdefault("doc_id", f"ZINE #{seq_index:02d} · {chosen_spec.get('zine_tag', 'OLVEN ZINE')}")
    chosen_spec["generation_mode"] = "CURATED_ZINE_FALLBACK"
    return chosen_spec
