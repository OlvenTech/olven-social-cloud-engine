#!/usr/bin/env python3
"""
Olven Tech 14.0 — High-Retention 24-30s What-a-Story Motion Studio & Curiosity Tech Engine (human_craft_studio.py)

Built from real YouTube Shorts retention analytics + frame-by-frame study of What a Story's IT Explainer playlist:
  - 75% What-a-Story True Motion-Graphics Explainers (24-30s, 10-11 rapid ~2.2s visual scenes, ZERO static text-card slides!)
    rotating 4 RADICALLY DISTINCT opening visual worlds so every YouTube Shorts thumbnail looks completely unique:
      * was_white_ai_agents     — Opens on Bright Architectural White (app-tile hub snap + white sculptural gears + live typing bar + 3D topology)
      * was_isometric_cloud     — Opens on Deep Emerald 3D Isometric Stacked DB Cylinders (+ glowing alert clouds + white hub snap + 3D dashboard)
      * was_3d_telemetry_apm    — Opens on CSS 3D Perspective-Tilted Glossy Dark Telemetry Dashboard (+ dark precision gears + fiber topology + Skuvo/Edict 3D sweep)
      * was_orbital_architecture— Opens on Luminous 3D Indigo Isometric Rising Glass Prism Towers (+ glowing orbital ecosystem + cinema coding + white hub snap)
  - 25% Motion-The-Agency Fast Mixed-Media Sizzle (`agency_sizzle_fast`, 24-28s — rapid cinema + Skuvo/Edict/Aphelion/Caustic/Solstice/Claremont + 3D sweep)
  - Curiosity-First Real Tech, AI & Software Engineering Hooks (ZERO dry brochure intros, ZERO silly wedding/tabloid clickbait!)
  - Strictly grounded in verified https://olventech.com/ facts (zero invented stats/clients, zero em-dashes).
"""
import datetime
import html as html_lib
import json
import re
import urllib.request
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent
FOUNDER_STORIES_FILE = BASE_DIR / "config" / "founder_stories.json"
PKT = datetime.timezone(datetime.timedelta(hours=5), name="PKT")

# Weighted 8-wave cycle: 75% 4-World What-a-Story Motion Explainers + 25% Fast Mixed-Media Agency Sizzle
# Every consecutive wave opens in a DIFFERENT visual polarity/world so Shorts shelf thumbnails NEVER look alike!
VIDEO_FORMAT_CYCLE_13 = [
    "was_white_ai_agents",       # Wave 0: Bright Architectural White opener (Hub Snap + Gears + Typing UI + 3D)
    "was_isometric_cloud",       # Wave 1: Deep Emerald 3D Isometric DB Cylinders opener (+ Alert Clouds + White Hub + 3D Dash)
    "was_3d_telemetry_apm",      # Wave 2: CSS 3D Perspective Glossy Telemetry Tablet opener (+ Dark Gears + Topology + 3D Sweep)
    "agency_sizzle_fast",        # Wave 3: Motion-The-Agency Fast 26s Mixed-Media Sizzle (Cinema + Real Builds + 3D Sweep)
    "was_orbital_architecture",  # Wave 4: Luminous Indigo 3D Isometric Rising Glass Towers opener (+ Orbital Ring + White Gears)
    "was_white_ai_agents",       # Wave 5: Bright White opener
    "was_isometric_cloud",       # Wave 6: Emerald 3D Isometric DB opener
    "agency_sizzle_fast",        # Wave 7: Motion-The-Agency Fast 26s Mixed-Media Sizzle
]
VIDEO_FORMAT_CYCLE_14 = VIDEO_FORMAT_CYCLE_13

CRAFT_FORMATS_12 = [
    "was_white_ai_agents",
    "was_isometric_cloud",
    "was_3d_telemetry_apm",
    "was_orbital_architecture",
    "agency_sizzle_fast",
]

DIAGRAM_ARCHETYPES_12 = [
    "white_hub_snap",
    "iso_db_cylinders",
    "tilted_3d_dashboard",
    "iso_prism_towers",
    "portfolio_3d_sweep",
]

# Alternating Obsidian Dark <-> Warm Alabaster Light poster polarity matching olventech.com
WORLDS_12_ROTATION = [
    "obsidian_brass",
    "alabaster_emerald",
    "obsidian_emerald",
    "alabaster_brass",
]

LIGHT_WORLDS_12 = {
    "alabaster_emerald",
    "alabaster_brass",
    "archival_linen",
    "sage_monograph",
    "editorial_ivory_crimson",
    "editorial_paper_amber",
    "mono_pure_white",
    "mono_arch_gray",
}
DARK_WORLDS_12 = {
    "obsidian_brass",
    "obsidian_emerald",
    "studio_charcoal",
    "midnight_espresso",
    "cinema_obsidian_cobalt",
    "cinema_carbon_emerald",
    "mono_pure_black",
    "mono_obsidian_grid",
}

WORLD_PALETTES_12 = {
    "obsidian_brass": {
        "label": "Obsidian Architecture · Brushed Brass",
        "is_light": False,
        "bg": "#070709",
        "surface": "#121318",
        "ink": "#F7F3EC",
        "muted": "#ABA59B",
        "accent": "#E5B869",
        "accent_name": "brass",
        "secondary": "#14C8A8",
    },
    "alabaster_emerald": {
        "label": "Warm Alabaster · Botanical Emerald",
        "is_light": True,
        "bg": "#F4EFE6",
        "surface": "#FCFBF7",
        "ink": "#0B0B0E",
        "muted": "#55524C",
        "accent": "#096A66",
        "accent_name": "emerald",
        "secondary": "#C59445",
    },
    "obsidian_emerald": {
        "label": "Obsidian Cloud · Signal Emerald",
        "is_light": False,
        "bg": "#090C0E",
        "surface": "#13191D",
        "ink": "#F4F7F6",
        "muted": "#9AA8A5",
        "accent": "#18C2A2",
        "accent_name": "emerald",
        "secondary": "#E5B869",
    },
    "alabaster_brass": {
        "label": "Editorial Stone · Warm Bronze",
        "is_light": True,
        "bg": "#F6F1E8",
        "surface": "#FDFCF9",
        "ink": "#101013",
        "muted": "#5C564D",
        "accent": "#B86B22",
        "accent_name": "bronze",
        "secondary": "#096A66",
    },
}

POSTER_STYLES_13 = [
    "obsidian_cinema_showcase",
    "alabaster_portfolio_triptych",
    "obsidian_architecture_billboard",
    "alabaster_cinema_split",
]

CRAFT_PILLARS_12 = [
    "AI_ENGINEERING",
    "CLOUD_SYSTEMS",
    "SOFTWARE_ARCHITECTURE",
    "BRAND_SHOWCASE",
    "DEVOPS_SCALE",
]

OLVENTECH_VERIFIED_FACTS = """
- Brand: Olven Technologies / OlvenTech (olventech.com, contact@olventech.com)
- Official Tagline: "Engineered for What's Next."
- Verified 6 Core Services:
  1. Custom solutions: Focused products, platforms, and internal tools shaped around the real business problem.
  2. Web & mobile: Responsive web platforms and mobile apps that make key workflows clear, fast, and natural.
  3. Full-stack systems: Polished interfaces connected cleanly to APIs, data, and cloud infrastructure.
  4. DevOps: Practical cloud, automation, and delivery foundations for calmer releases and reliable uptime.
  5. Game development: Interactive experiences with responsive systems and memorable mechanics.
  6. IT services: Hands-on technical support and guidance bringing order to complex operations.
- Verified Real Flagship Work (NEVER invent fake clients or unverified percentages!):
  * Skuvo: Multi-tenant inventory, BOM manufacturing, and B2B order operations in one unified ledger.
  * Edict: Voice-first Android app with floating liquid-obsidian voice orb, structured tasks, webhooks, and AES-256 Drive sync (under 2s).
  * Spatial Web Builds: Aphelion, Caustic, Solstice, The Claremont (real-time GPU & editorial digital platforms).
"""

# Boost high-curiosity real tech, AI, cloud, systems & performance topics that Shorts viewers ACTUALLY stop for!
CRAFT_BOOST_TERMS = {
    "ai", "agent", "agents", "llm", "model", "local", "gpu", "ram", "latency", "api",
    "cloud", "aws", "kubernetes", "docker", "postgres", "redis", "database", "sql",
    "devops", "deploy", "outage", "scale", "architecture", "software", "code", "coding",
    "rust", "python", "typescript", "mobile", "iphone", "android", "voice", "webhook",
    "automation", "workflow", "erp", "inventory", "dashboard", "monitoring", "security",
    "performance", "cost", "bill", "memory", "caching", "queue", "microservices", "sync",
}

TABLOID_BAN_TERMS = {
    "wedding", "married", "polyamorous", "opera", "celebrity", "gossip", "feud", "drama",
    "elon", "musk", "trump", "biden", "politics", "election", "lawsuit", "sued", "court",
    "crypto", "memecoin", "nft", "bitcoin", "doomsday", "extinction", "apocalypse",
    "shocking", "insane", "mind-blowing", "leaked", "banned", "scandal", "gameboy",
    "baldur", "nintendo", "playstation", "obituary", "book review", "pendant",
    "hackintosh", "netbsd", "freebsd", "cobol", "fortran",
}


def _http_get_text(url: str, timeout: int = 7, max_bytes: int = 200_000) -> str:
    req = urllib.request.Request(
        url,
        headers={
            "User-Agent": "Mozilla/5.0 (X11; Linux x86_64) OlvenStudio/14.0 (+https://olventech.com)",
            "Accept": "application/json, text/html;q=0.9, */*;q=0.8",
        },
    )
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return resp.read(max_bytes).decode("utf-8", errors="ignore")


def _fetch_article_excerpt(url: str, max_chars: int = 1600, timeout: int = 5) -> str:
    if not url or not url.startswith(("http://", "https://")):
        return ""
    low = url.lower()
    if any(skip in low for skip in (".pdf", ".zip", ".mp4", "youtube.com", "youtu.be", "x.com/", "twitter.com/")):
        return ""
    try:
        raw = _http_get_text(url, timeout=timeout, max_bytes=150_000)
        cleaned = re.sub(r"<(script|style|noscript|svg|nav|footer|header)[^>]*>[\s\S]*?</\1>", " ", raw, flags=re.I)
        cleaned = re.sub(r"<[^>]+>", " ", cleaned)
        cleaned = html_lib.unescape(cleaned)
        cleaned = re.sub(r"\s+", " ", cleaned).strip()
        return cleaned[:max_chars] if len(cleaned) >= 220 else ""
    except Exception:
        return ""


def score_human_craft_story(title: str, points: int = 0, source: str = "") -> float:
    low = (title or "").lower()
    for bad in TABLOID_BAN_TERMS:
        if bad in low:
            return -100.0
    words = set(re.findall(r"[a-z0-9-]+", low))
    score = float(len(words & CRAFT_BOOST_TERMS) * 16)
    if re.search(r"\b(ai|agent|llm|cloud|postgres|latency|api|local|gpu|bill|outage|scale|mobile|devops|database)\b", low):
        score += 22.0
    if re.search(r"\b\d+(?:\.\d+)?\s*(?:gb|mb|ms|x|%|b|k|m|sec|min)\b", low):
        score += 18.0  # Real concrete technical numbers hook Shorts viewers!
    if source == "Hacker News":
        score += 10.0
    score += min(float(points), 500.0) / 20.0
    return score


def load_pending_founder_story() -> dict | None:
    if not FOUNDER_STORIES_FILE.exists():
        return None
    try:
        data = json.loads(FOUNDER_STORIES_FILE.read_text(encoding="utf-8"))
        for item in data.get("stories", []):
            if str(item.get("status", "")).lower() == "ready" and (item.get("note") or item.get("topic")):
                return item
    except Exception:
        pass
    return None


def mark_founder_story_used(story_id: str) -> None:
    if not story_id or not FOUNDER_STORIES_FILE.exists():
        return
    try:
        data = json.loads(FOUNDER_STORIES_FILE.read_text(encoding="utf-8"))
        changed = False
        for item in data.get("stories", []):
            if item.get("id") == story_id:
                item["status"] = "used"
                item["used_at_utc"] = datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
                changed = True
        if changed:
            FOUNDER_STORIES_FILE.write_text(json.dumps(data, indent=2) + "\n", encoding="utf-8")
    except Exception:
        pass


def _load_recent_memory_filters() -> tuple[set[str], set[str], list[set[str]], set[str]]:
    """Loads already-posted URLs, normalized signals, and recent 3-wave themes from state/topic_memory.json."""
    mem_file = BASE_DIR / "state" / "topic_memory.json"
    used_urls: set[str] = set()
    used_signals: set[str] = set()
    recent_token_sets: list[set[str]] = []
    cooldown_terms: set[str] = set()
    if not mem_file.exists():
        return used_urls, used_signals, recent_token_sets, cooldown_terms
    try:
        data = json.loads(mem_file.read_text(encoding="utf-8"))
        entries = data.get("entries") or []
        stop = {
            "with", "from", "that", "this", "into", "your", "their", "about", "what", "when",
            "where", "which", "while", "under", "over", "more", "than", "without", "using",
            "just", "now", "how", "why", "will", "build", "built", "software", "systems",
            "system", "code", "real", "data", "tech", "work", "teams", "team", "enterprise",
            "operations", "production", "workflow", "workflows", "olven", "technologies",
        }
        for e in entries[-60:]:
            u = str(e.get("source_url") or "").strip().rstrip("/").lower()
            if u and "olventech.com" not in u:
                used_urls.add(u)
            sig = re.sub(r"\s+", " ", re.sub(r"[^a-z0-9\s]", " ", str(e.get("source_signal") or "").lower())).strip()
            if len(sig) >= 16:
                used_signals.add(sig)
            hl = f"{e.get('headline', '')} {e.get('youtube_title', '')} {e.get('source_signal', '')}".lower()
            toks = {w for w in re.findall(r"[a-z0-9]+", hl) if len(w) >= 4 and w not in stop}
            if toks:
                recent_token_sets.append(toks)
        # Apply a hard 3-wave theme cooldown on over-represented narrow subjects (e.g. AWS / AI agent loops)
        theme_buckets = {
            "ai_agent_safety": {"agent", "agents", "prompt", "prompted", "rogue", "sandbox", "guardrail", "guardrails", "injection", "hijacked"},
            "aws_cloud_outage": {"aws", "amazon", "cloudformation", "terraform", "iam", "s3", "ec2"},
            "cloud_cost": {"bill", "billing", "cost", "costs", "spend", "pricing", "overpaying"},
            "local_llm_ram": {"gib", "ram", "gguf", "quantized", "laptop", "mlx", "apple", "silicon"},
            "postgres_db": {"postgres", "postgresql", "sqlite", "mysql", "database", "ledger"},
        }
        last3_tokens: set[str] = set()
        for e in entries[-3:]:
            txt = f"{e.get('headline', '')} {e.get('youtube_title', '')} {e.get('source_signal', '')}".lower()
            last3_tokens |= set(re.findall(r"[a-z0-9]+", txt))
        for _bname, bwords in theme_buckets.items():
            if len(last3_tokens & bwords) >= 2:
                cooldown_terms |= bwords
    except Exception:
        pass
    return used_urls, used_signals, recent_token_sets[-25:], cooldown_terms


def _is_duplicate_signal(title: str, url: str, used_urls: set[str], used_signals: set[str], recent_token_sets: list[set[str]]) -> bool:
    norm_u = (url or "").strip().rstrip("/").lower()
    if norm_u and norm_u in used_urls:
        return True
    norm_t = re.sub(r"\s+", " ", re.sub(r"[^a-z0-9\s]", " ", (title or "").lower())).strip()
    if norm_t and norm_t in used_signals:
        return True
    stop = {
        "with", "from", "that", "this", "into", "your", "their", "about", "what", "when",
        "where", "which", "while", "under", "over", "more", "than", "without", "using",
        "just", "now", "how", "why", "will", "build", "built", "software", "systems",
        "system", "code", "real", "data", "tech", "work", "teams", "team", "enterprise",
        "operations", "production", "workflow", "workflows",
    }
    toks = {w for w in re.findall(r"[a-z0-9]+", norm_t) if len(w) >= 4 and w not in stop}
    if len(toks) >= 3:
        for old_toks in recent_token_sets:
            if not old_toks:
                continue
            overlap = len(toks & old_toks) / max(1, min(len(toks), len(old_toks)))
            if overlap >= 0.45:
                return True
    return False


def gather_human_craft_signals() -> dict:
    """Gathers fresh, deduplicated high-curiosity AI, cloud, database & software stories from HN + Dev.to."""
    now_utc = datetime.datetime.now(datetime.timezone.utc)
    founder_story = load_pending_founder_story()
    used_urls, used_signals, recent_token_sets, cooldown_terms = _load_recent_memory_filters()
    signals = {
        "timestamp_pkt": datetime.datetime.now(PKT).strftime("%Y-%m-%d %H:%M:%S %Z"),
        "date_utc": now_utc.strftime("%Y-%m-%d"),
        "founder_story": founder_story,
        "cooldown_terms": sorted(cooldown_terms),
        "craft_essays": [],
        "hn_frontpage": [],
        "devto_architecture": [],
        "article_excerpts": [],
    }
    seen_urls = set()

    def _adjust_score(title: str, base_sc: float) -> float:
        toks = set(re.findall(r"[a-z0-9]+", (title or "").lower()))
        # Penalize narrow themes already covered in the last 3 waves so feed stays diverse & scroll-stopping
        overlap_cd = len(toks & cooldown_terms)
        if overlap_cd >= 2:
            return base_sc - 55.0
        if overlap_cd == 1:
            return base_sc - 20.0
        # Reward concrete named tools/versions/numbers (proven 160-1,000 Shorts views DNA)
        if re.search(r"\b\d+(?:\.\d+)?\s*(?:gb|gib|mb|tb|ms|s|x|%|b|k|m|lines|tests|repos|models|million|billion)\b", (title or "").lower()):
            base_sc += 16.0
        if re.search(r"\b(rust|typescript|python|postgres|sqlite|redis|linux|docker|kubernetes|webgl|gpu|metal|swift|go|compiler|browser|open[- ]source)\b", (title or "").lower()):
            base_sc += 10.0
        return base_sc

    try:
        hn_ids = json.loads(_http_get_text("https://hacker-news.firebaseio.com/v0/topstories.json", timeout=6))[:50]
        for sid in hn_ids:
            try:
                item = json.loads(_http_get_text(f"https://hacker-news.firebaseio.com/v0/item/{sid}.json", timeout=4))
                if not isinstance(item, dict) or item.get("type") != "story":
                    continue
                title = (item.get("title") or "").strip()
                url = (item.get("url") or f"https://news.ycombinator.com/item?id={sid}").strip()
                pts = int(item.get("score") or 0)
                if not title or url in seen_urls:
                    continue
                if _is_duplicate_signal(title, url, used_urls, used_signals, recent_token_sets):
                    continue
                sc = _adjust_score(title, score_human_craft_story(title, pts, "Hacker News"))
                if sc < 14.0:
                    continue
                seen_urls.add(url)
                entry = {"title": title, "url": url, "source": "Hacker News", "points": pts, "craft_score": round(sc, 1)}
                signals["craft_essays"].append(entry)
                signals["hn_frontpage"].append(entry)
            except Exception:
                continue
    except Exception:
        pass

    for tag, src_label in (
        ("ai", "Dev.to AI"),
        ("architecture", "Dev.to Builder"),
        ("devops", "Dev.to Cloud"),
        ("typescript", "Dev.to Web"),
        ("rust", "Dev.to Systems"),
        ("database", "Dev.to Data"),
    ):
        try:
            items = json.loads(_http_get_text(f"https://dev.to/api/articles?tag={tag}&top=7&per_page=8", timeout=6))
            for a in items:
                title = (a.get("title") or "").strip()
                url = (a.get("url") or "").strip()
                pts = int(a.get("positive_reactions_count") or 0)
                if not title or url in seen_urls:
                    continue
                if _is_duplicate_signal(title, url, used_urls, used_signals, recent_token_sets):
                    continue
                sc = _adjust_score(title, score_human_craft_story(title, pts, src_label))
                if sc < 12.0:
                    continue
                seen_urls.add(url)
                entry = {"title": title, "url": url, "source": src_label, "points": pts, "craft_score": round(sc, 1)}
                signals["craft_essays"].append(entry)
                signals["devto_architecture"].append(entry)
        except Exception:
            pass

    signals["craft_essays"].sort(key=lambda x: x["craft_score"], reverse=True)
    signals["craft_essays"] = signals["craft_essays"][:14]

    for item in signals["craft_essays"][:6]:
        if len(signals["article_excerpts"]) >= 3:
            break
        ex = _fetch_article_excerpt(item.get("url", ""), max_chars=1500, timeout=5)
        if ex:
            signals["article_excerpts"].append({
                "title": item["title"],
                "url": item["url"],
                "source": item.get("source", ""),
                "excerpt": ex,
            })
    return signals


def get_craft_pillar_for_seq(seq_index: int) -> str:
    pattern = [
        "AI_ENGINEERING",
        "CLOUD_SYSTEMS",
        "SOFTWARE_ARCHITECTURE",
        "BRAND_SHOWCASE",
        "DEVOPS_SCALE",
        "AI_ENGINEERING",
        "CLOUD_SYSTEMS",
        "BRAND_SHOWCASE",
    ]
    return pattern[int(seq_index) % len(pattern)]


def choose_next_craft_rig(memory: dict, seq_index: int) -> dict:
    """
    Rotates Olven Tech 14.0 formats:
      - 75% 4-World What-a-Story True Motion-Graphics Explainers (24-30s, unique thumbnail polarity every wave!)
      - 25% Motion-The-Agency Fast Mixed-Media Sizzle (25-28s)
    plus strict Obsidian Dark <-> Warm Alabaster Light poster polarity alternation!
    """
    entries = memory.get("entries", [])
    idx = int(seq_index or 0)

    video_format = VIDEO_FORMAT_CYCLE_14[idx % len(VIDEO_FORMAT_CYCLE_14)]
    diag_map = {
        "was_white_ai_agents": "white_hub_snap",
        "was_isometric_cloud": "iso_db_cylinders",
        "was_3d_telemetry_apm": "tilted_3d_dashboard",
        "was_orbital_architecture": "iso_prism_towers",
        "agency_sizzle_fast": "portfolio_3d_sweep",
    }
    diagram_type = diag_map[video_format]

    last_world = ""
    for e in reversed(entries):
        if e.get("visual_archetype"):
            last_world = e["visual_archetype"]
            break

    if last_world in WORLDS_12_ROTATION:
        world = WORLDS_12_ROTATION[(WORLDS_12_ROTATION.index(last_world) + 1) % len(WORLDS_12_ROTATION)]
    else:
        want_light = (last_world in DARK_WORLDS_12) if last_world else False
        pool = ["alabaster_emerald", "alabaster_brass"] if want_light else ["obsidian_brass", "obsidian_emerald"]
        world = pool[idx % len(pool)]

    pal = WORLD_PALETTES_12[world]
    if pal["is_light"]:
        poster_style = "alabaster_portfolio_triptych" if (idx % 2 == 0) else "alabaster_cinema_split"
    else:
        poster_style = "obsidian_cinema_showcase" if (idx % 2 == 0) else "obsidian_architecture_billboard"

    return {
        "craft_format": video_format,
        "video_format": video_format,
        "viral_format": video_format,
        "poster_layout": poster_style,
        "poster_style": poster_style,
        "diagram_type": diagram_type,
        "visual_archetype": world,
        "accent_name": pal["accent_name"],
        "accent_hex": pal["accent"],
        "palette": pal,
        "reel_mode": f"olven_14_0_{video_format}",
    }


# ==============================================================================
# CURATED HIGH-RETENTION 24-30s WHAT-A-STORY MOTION SCRIPTS (5 Flagship Episodes)
# Curiosity-first real tech/AI hooks (NOT cold brochures!) + verified olventech.com proofs
# ==============================================================================
CURATED_CRAFT_ESSAYS_12 = [
    {
        "content_pillar": "AI_ENGINEERING",
        "topic_slug": "why-most-ai-agents-stall-without-clean-apis",
        "source_signal": "Why AI agents demo cleanly on laptops but break when wired into real business software",
        "source_url": "https://olventech.com",
        "craft_format": "was_white_ai_agents",
        "video_format": "was_white_ai_agents",
        "diagram_type": "white_hub_snap",
        "series_tag": "AI & AUTOMATION",
        "headline": "Why most AI agents break the moment they touch real workflows",
        "poster_line1": "AI demos fail",
        "poster_line2": "without clean APIs.",
        "poster_accent_word": "without clean APIs.",
        "poster_badge": "AI WORKFLOWS · SYSTEMS",
        "takeaway_one_liner": "Smart AI workflows depend on clean webhooks, strict schemas, and fast mobile UX.",
        "youtube_title": "Why Most AI Agents Break in Production #Shorts",
        "tiktok_caption": "AI agents look magical in a demo until they hit messy spreadsheets and flaky APIs. Here is how clean webhook pipelines make voice and AI automation actually work. #AI #Tech #SoftwareEngineering #OlvenTech",
        "explainer": {
            "pipeline_steps": ["Capture Signal", "Validate Schema", "Trigger Webhook"],
            "outcomes": [
                {"num": "01", "label": "Structured Under 2 Seconds"},
                {"num": "02", "label": "Deterministic Webhook Sync"},
                {"num": "03", "label": "AES-256 Encrypted Storage"},
            ],
            "portfolio_feature": "edict",
        },
        "motion_scenes": {
            "hook_l1": "Why AI agents",
            "hook_l2": "break in prod.",
            "problem_caption": "Messy tool sprawl.",
            "silo_caption": "Unverified outputs.",
            "hub_caption": "One clean AI hub.",
            "hub_tiles": ["VOICE", "API", "DB", "MAIL", "CRM", "DOCS", "HOOK", "SYNC"],
            "gears_caption": "Deterministic sync.",
            "typed_prompt": "Turn messy voice into structured tasks",
            "prompt_chips": ["Voice Capture", "Live Webhooks", "AES-256 Sync"],
            "dashboard_title": "AI Action Pipeline Telemetry",
            "topology_nodes": ["VOICE INPUT", "PARSER", "CORE API", "WEBHOOKS", "DRIVE SYNC", "MOBILE UI"],
            "orbital_labels": ["VOICE", "AI", "API", "CLOUD", "MOBILE", "SYNC"],
            "payoff_caption": "Built like Edict.",
            "portfolio_feature": "edict",
        },
        "reel_script": {
            "vo_beat1": "Ever notice how AI agents look brilliant in a demo, then break the second they touch real business tools?",
            "vo_beat2": "Without clean APIs and strict validation, prompts drift, webhooks fire twice, and teams go right back to manual cleanup.",
            "vo_beat3": "The fix is not a bigger model. It is wiring messy inputs into one deterministic hub with clean schemas and real telemetry.",
            "vo_beat4": "That is how we engineered Edict to turn messy speech into structured tasks and live webhooks in under two seconds.",
        },
        "captions": {
            "linkedin": "Most AI agent demos look impressive on a laptop and fall apart the moment they hit real business software.\n\nThe failure is rarely the AI model itself. It is missing schema validation, flaky webhook retries, and disconnected tools underneath.\n\nWhen we built Edict at Olven Technologies, we focused on deterministic plumbing first so messy voice turns into clean actions and encrypted sync in under two seconds.",
            "facebook": "Why do so many AI agents break in real production workflows?\n\nUsually it is not the model. It is missing API validation and clean webhook architecture underneath.",
            "instagram": "AI agents rarely fail because of the model.\n\nThey fail when messy inputs hit fragile APIs without deterministic software architecture underneath.",
            "threads": "Most AI agent demos collapse in production because nobody built clean schema checks or webhook plumbing underneath.",
            "x": "AI agents rarely fail because of the model.\n\nThey break when messy inputs hit disconnected APIs without deterministic validation underneath.",
        },
    },
    {
        "content_pillar": "CLOUD_SYSTEMS",
        "topic_slug": "why-polling-crons-silently-corrupt-inventory",
        "source_signal": "Why batch polling crons silently create ghost inventory and slow down multi-tenant databases",
        "source_url": "https://olventech.com",
        "craft_format": "was_isometric_cloud",
        "video_format": "was_isometric_cloud",
        "diagram_type": "iso_db_cylinders",
        "series_tag": "DATABASES & CLOUD",
        "headline": "Why 15-minute sync crons silently break live inventory",
        "poster_line1": "Polling crons",
        "poster_line2": "break live data.",
        "poster_accent_word": "break live data.",
        "poster_badge": "DATABASES · CLOUD · LEDGERS",
        "takeaway_one_liner": "Replace blind batch syncs with one event-driven ledger for real-time truth.",
        "youtube_title": "Why 15-Minute Sync Crons Break Live Apps #Shorts",
        "tiktok_caption": "Still syncing databases with 15-minute batch crons? Watch how silent drift happens under load, and how one unified event ledger keeps every order accurate in real time. #Tech #Coding #Cloud #SoftwareEngineering #OlvenTech",
        "explainer": {
            "pipeline_steps": ["Delta Events", "Unified Ledger", "Real-Time Sync"],
            "outcomes": [
                {"num": "01", "label": "Single Source of Truth"},
                {"num": "02", "label": "Event-Driven Updates"},
                {"num": "03", "label": "Multi-Tenant Reliability"},
            ],
            "portfolio_feature": "skuvo",
        },
        "motion_scenes": {
            "hook_l1": "15-min crons",
            "hook_l2": "break live data.",
            "problem_caption": "Silent sync spikes.",
            "silo_caption": "Stale database rows.",
            "hub_caption": "One live ledger.",
            "hub_tiles": ["SKU", "BOM", "ORDERS", "CLOUD", "API", "LOGS", "AUTH", "ERP"],
            "gears_caption": "Event-driven flow.",
            "typed_prompt": "Sync inventory & orders in real time",
            "prompt_chips": ["Event Ledger", "Zero Drift", "Cloud Scale"],
            "dashboard_title": "Live Database & Sync Health",
            "topology_nodes": ["STOREFRONT", "INVENTORY", "BOM CORE", "LEDGER DB", "FULFILLMENT", "ANALYTICS"],
            "orbital_labels": ["LEDGER", "API", "CLOUD", "DATA", "MOBILE", "OPS"],
            "payoff_caption": "Built like Skuvo.",
            "portfolio_feature": "skuvo",
        },
        "reel_script": {
            "vo_beat1": "Here is why 15-minute sync crons quietly break apps the moment real order volume hits.",
            "vo_beat2": "While one batch script is still uploading old rows, two customers buy the same last unit across disconnected databases.",
            "vo_beat3": "Switching to an event-driven unified ledger updates only what changed and keeps every connected screen in real-time sync.",
            "vo_beat4": "That exact architecture powers Skuvo, our multi-tenant manufacturing and inventory platform engineered to stay calm at scale.",
        },
        "captions": {
            "linkedin": "Batch sync crons look harmless when traffic is low, then silently create duplicate orders and stale stock the moment real volume arrives.\n\nInstead of re-uploading entire catalogs every fifteen minutes, event-driven delta pipelines write directly to one unified ledger.\n\nThat is the foundation behind Skuvo at Olven Technologies: multi-tenant inventory, manufacturing BOM, and B2B operations kept accurate in real time.",
            "facebook": "15-minute sync crons look simple until real traffic hits and two systems disagree on what is in stock.\n\nEvent-driven ledgers fix the drift at the root.",
            "instagram": "Polling crons quietly create stale data under load.\n\nOne unified event-driven ledger keeps inventory, orders, and cloud apps synchronized in real time.",
            "threads": "Nothing creates phantom inventory faster than five databases trying to stay in sync over 15-minute batch scripts.",
            "x": "Why 15-minute sync crons silently break live apps:\nBatch uploads lag behind real orders. Event-driven unified ledgers keep every screen accurate.",
        },
    },
    {
        "content_pillar": "DEVOPS_SCALE",
        "topic_slug": "why-cloud-bills-spike-before-anyone-notices",
        "source_signal": "Why runaway retries and unindexed queries silently double cloud infrastructure bills",
        "source_url": "https://olventech.com",
        "craft_format": "was_3d_telemetry_apm",
        "video_format": "was_3d_telemetry_apm",
        "diagram_type": "tilted_3d_dashboard",
        "series_tag": "CLOUD & DEVOPS",
        "headline": "Why cloud bills double overnight before anyone notices",
        "poster_line1": "Spot cloud leaks",
        "poster_line2": "in real time.",
        "poster_accent_word": "in real time.",
        "poster_badge": "CLOUD · DEVOPS · TELEMETRY",
        "takeaway_one_liner": "Live telemetry and disciplined DevOps catch runaway retries before invoices land.",
        "youtube_title": "Why Cloud Bills Double Overnight (And the Fix) #Shorts",
        "tiktok_caption": "Ever opened a monthly cloud invoice and wondered what happened? Runaway retry loops and blind deployments drain budgets silently until live telemetry catches them. #Cloud #DevOps #Tech #Programming #OlvenTech",
        "explainer": {
            "pipeline_steps": ["Trace Requests", "Catch Retries", "Automate Releases"],
            "outcomes": [
                {"num": "01", "label": "Full Stack Visibility"},
                {"num": "02", "label": "Automated Safe Deploys"},
                {"num": "03", "label": "Predictable Cloud Costs"},
            ],
            "portfolio_feature": "skuvo",
        },
        "motion_scenes": {
            "hook_l1": "Cloud bills",
            "hook_l2": "spike silently.",
            "problem_caption": "Runaway retry storms.",
            "silo_caption": "Blind server nodes.",
            "hub_caption": "Unified telemetry.",
            "hub_tiles": ["LOGS", "APM", "CPU", "DB", "CLOUD", "CI/CD", "ALERT", "API"],
            "gears_caption": "Automated guardrails.",
            "typed_prompt": "Alert on retry storms & slow queries",
            "prompt_chips": ["Live Traces", "Safe Deploys", "Clean Uptime"],
            "dashboard_title": "Cloud Cost & Latency Monitor",
            "topology_nodes": ["EDGE CDN", "API GATEWAY", "WORKERS", "SQL POOL", "CACHE", "ALERTS"],
            "orbital_labels": ["CLOUD", "DEVOPS", "LOGS", "API", "DB", "SCALE"],
            "payoff_caption": "Calm cloud delivery.",
            "portfolio_feature": "skuvo",
        },
        "reel_script": {
            "vo_beat1": "Most shocking cloud bills do not come from viral traffic. They come from one silent retry loop running all weekend.",
            "vo_beat2": "A single slow database query triggers cascading API timeouts, spinning up extra cloud workers while nobody sees a single alert.",
            "vo_beat3": "Wiring clean telemetry across your APIs, queries, and deployment pipelines surfaces bottlenecks in seconds instead of on the invoice.",
            "vo_beat4": "At Olven Technologies, we build calm DevOps and full-stack cloud systems engineered for predictable uptime.",
        },
        "captions": {
            "linkedin": "Most surprise cloud bills do not come from sudden user growth. They come from one silent retry storm or unindexed query looping all weekend.\n\nWhen teams connect clean telemetry across APIs, databases, and automated delivery pipelines, bottlenecks show up immediately instead of thirty days later on an invoice.\n\nCalm cloud engineering is a core pillar at Olven Technologies.",
            "facebook": "Surprise cloud bills rarely come from viral traffic. They usually come from one silent retry loop nobody had visibility into.\n\nLive telemetry fixes that.",
            "instagram": "One silent retry loop can spin up cloud compute all weekend.\n\nDisciplined DevOps and live telemetry catch bottlenecks in seconds.",
            "threads": "Surprise cloud bills are almost never viral traffic. It is usually one unindexed query triggering a silent retry storm.",
            "x": "Surprise cloud bills rarely come from viral traffic.\n\nOne slow query + blind retries spins up compute all weekend. Live telemetry catches it in seconds.",
        },
    },
    {
        "content_pillar": "BRAND_SHOWCASE",
        "topic_slug": "inside-olven-technologies-what-we-engineer",
        "source_signal": "Fast 26s Mixed-Media Agency Sizzle showcasing verified Olven Technologies builds & craft",
        "source_url": "https://olventech.com",
        "craft_format": "agency_sizzle_fast",
        "video_format": "agency_sizzle_fast",
        "diagram_type": "portfolio_3d_sweep",
        "series_tag": "OLVEN TECHNOLOGIES",
        "headline": "What happens when product design meets full-stack engineering",
        "poster_line1": "Software",
        "poster_line2": "built to last.",
        "poster_accent_word": "built to last.",
        "poster_badge": "CUSTOM SOFTWARE · CLOUD · AI",
        "takeaway_one_liner": "From voice-first mobile apps to multi-tenant platforms and spatial GPU web.",
        "youtube_title": "How We Engineer Custom Apps, AI & GPU Web #Shorts",
        "tiktok_caption": "From multi-tenant manufacturing ledgers to sub-2s voice AI apps and real-time GPU web engines, here is a fast look inside what we engineer at Olven Technologies. #SoftwareEngineering #WebDesign #AI #Tech #OlvenTech",
        "explainer": {
            "pipeline_steps": ["Start With Signal", "Make Complex Usable", "Build For Scale"],
            "outcomes": [
                {"num": "01", "label": "Custom Software & Platforms"},
                {"num": "02", "label": "Web, Mobile & AI Workflows"},
                {"num": "03", "label": "Full-Stack Cloud & DevOps"},
            ],
            "portfolio_feature": "skuvo",
        },
        "motion_scenes": {
            "hook_l1": "Most software",
            "hook_l2": "slows you down.",
            "problem_caption": "We build different.",
            "silo_caption": "Every layer unified.",
            "hub_caption": "One engineering studio.",
            "hub_tiles": ["WEB", "MOBILE", "AI", "CLOUD", "DEVOPS", "ERP", "GPU", "IT"],
            "gears_caption": "Design meets code.",
            "typed_prompt": "Design, engineer & ship what's next",
            "prompt_chips": ["Custom Apps", "Cloud & DevOps", "Spatial Web"],
            "dashboard_title": "Olven Technologies · Live Stack",
            "topology_nodes": ["SKUVO ERP", "EDICT AI", "APHELION", "SOLSTICE", "CLOUD OPS", "CUSTOM API"],
            "orbital_labels": ["WEB", "MOBILE", "CLOUD", "AI", "DEVOPS", "GAMES"],
            "payoff_caption": "Engineered to last.",
            "portfolio_feature": "skuvo",
        },
        "reel_script": {
            "vo_beat1": "Most business software slows teams down with clunky screens and fragile backends. We build the exact opposite.",
            "vo_beat2": "From Skuvo, our multi-tenant manufacturing ledger, to Edict, a voice-first Android app that turns speech into action in under two seconds.",
            "vo_beat3": "We also craft real-time GPU web experiences and dependable cloud foundations so every layer feels effortless.",
            "vo_beat4": "Custom software, mobile apps, AI workflows, and DevOps engineered for what comes next.",
        },
        "captions": {
            "linkedin": "Most business software slows teams down with clunky screens and fragile infrastructure.\n\nAt Olven Technologies, we pair sharp product thinking with full-stack engineering across custom platforms like Skuvo, sub-two-second voice AI apps like Edict, real-time GPU web experiences, and resilient cloud DevOps.\n\nEngineered for what's next.",
            "facebook": "Custom web platforms, sub-2s voice AI mobile apps, real-time GPU web experiences, and resilient cloud systems built by Olven Technologies.",
            "instagram": "From multi-tenant operations ledgers to voice-first mobile AI and real-time GPU web.\n\nOlven Technologies. Engineered for what's next.",
            "threads": "Clunky software slows ambitious teams down. Clean product thinking paired with full-stack engineering turns complex work effortless.",
            "x": "Custom platforms, sub-2s voice AI mobile apps, real-time GPU web, and resilient cloud DevOps.\n\nEngineered for what's next at olventech.com.",
        },
    },
    {
        "content_pillar": "SOFTWARE_ARCHITECTURE",
        "topic_slug": "why-one-clean-platform-beats-seven-saas-tools",
        "source_signal": "Why stitching seven SaaS tools with brittle glue code costs more than one focused custom platform",
        "source_url": "https://olventech.com",
        "craft_format": "was_orbital_architecture",
        "video_format": "was_orbital_architecture",
        "diagram_type": "iso_prism_towers",
        "series_tag": "SYSTEMS ARCHITECTURE",
        "headline": "Why stitching seven SaaS apps together quietly breaks scaling",
        "poster_line1": "Stop gluing",
        "poster_line2": "seven fragile apps.",
        "poster_accent_word": "seven fragile apps.",
        "poster_badge": "FULL-STACK · CUSTOM SYSTEMS",
        "takeaway_one_liner": "One focused custom system eliminates brittle glue code and unlocks clean scale.",
        "youtube_title": "Why Gluing 7 SaaS Tools Together Breaks Scale #Shorts",
        "tiktok_caption": "Stitching 7 SaaS subscriptions together with brittle glue scripts feels fast in month one, then breaks every week by month six. Watch how one unified architecture cleans it up. #SoftwareEngineering #Tech #SaaS #Cloud #OlvenTech",
        "explainer": {
            "pipeline_steps": ["Audit Bottlenecks", "Unify Core Data", "Scale Cleanly"],
            "outcomes": [
                {"num": "01", "label": "Zero Brittle Glue Scripts"},
                {"num": "02", "label": "Unified Data & Permissions"},
                {"num": "03", "label": "Owned Long-Term Platform"},
            ],
            "portfolio_feature": "skuvo",
        },
        "motion_scenes": {
            "hook_l1": "7 glued apps",
            "hook_l2": "stall real scale.",
            "problem_caption": "Fragile webhook glue.",
            "silo_caption": "Scattered permissions.",
            "hub_caption": "One focused core.",
            "hub_tiles": ["CRM", "ERP", "BILLING", "DOCS", "SLACK", "EMAIL", "AUTH", "DATA"],
            "gears_caption": "Clean unified stack.",
            "typed_prompt": "Consolidate 7 tools into one core",
            "prompt_chips": ["Unified DB", "Clean UI", "Own Your Stack"],
            "dashboard_title": "Unified Platform Architecture",
            "topology_nodes": ["WEB PORTAL", "MOBILE APP", "CORE API", "UNIFIED DB", "AUTOMATION", "CLOUD OPS"],
            "orbital_labels": ["CUSTOM", "WEB", "MOBILE", "CLOUD", "API", "DATA"],
            "payoff_caption": "Built to scale.",
            "portfolio_feature": "skuvo",
        },
        "reel_script": {
            "vo_beat1": "Stitching seven SaaS apps together with automation scripts feels fast on day one, until one silent API change breaks everything.",
            "vo_beat2": "Data splits across five logins, permissions drift out of sync, and teams spend hours reconciling numbers by hand.",
            "vo_beat3": "Consolidating your core workflow into one clean full-stack platform gives every department one fast interface and one reliable database.",
            "vo_beat4": "At Olven Technologies, we build focused software around how your team actually works, ready to scale cleanly.",
        },
        "captions": {
            "linkedin": "Gluing seven SaaS subscriptions together with fragile automation scripts feels clever in month one.\n\nBy month six, data is split across five logins, one quiet webhook change breaks reporting, and staff spend hours copying rows by hand.\n\nReplacing brittle glue with one focused custom platform restores speed, clarity, and real ownership.",
            "facebook": "Gluing seven SaaS apps together feels fast on day one, until one quiet API update breaks your whole workflow.\n\nOne focused custom platform changes everything.",
            "instagram": "Brittle glue scripts connecting seven SaaS apps always break under real growth.\n\nBuild one clean platform shaped around your actual workflow.",
            "threads": "Every growing team eventually learns that gluing seven SaaS tools together with fragile scripts costs way more than one clean custom system.",
            "x": "Gluing 7 SaaS apps together with brittle scripts feels fast in month 1, then breaks every week by month 6.\n\nOne focused custom platform fixes it permanently.",
        },
    },
]
