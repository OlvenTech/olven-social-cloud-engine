#!/usr/bin/env python3
"""
Olven Tech 13.0 — Enterprise IT Explainer & Mixed-Media Agency Studio (human_craft_studio.py)

$0-for-life creative architecture combining:
  - ~75% What-a-Story style Enterprise IT, Cloud & AI Explainer Films (35-40s):
      * enterprise_it_explainer     (40%): Real corporate cinema + animated architecture pipelines + executive VO
      * saas_dashboard_explainer    (25%): Real team/laptop footage + animated interactive SaaS KPI/chart UI + VO
      * corporate_profile_explainer (10%): Executive agency profile blending cinema + real olventech.com proofs + VO
  - ~25% Motion-The-Agency style Extended Mixed-Media Sizzle Reels (32-35s):
      * agency_sizzle_extended      (25%): Fast-cut HD cinema + whip-wipes + real Skuvo/Edict/Aphelion/Caustic/Solstice/Claremont

Verified Olven Technologies brand DNA (from https://olventech.com/):
  - Dual Obsidian (#070709) & Warm Alabaster (#F4EFE6) worlds + Brushed Brass (#E5B869) + Deep Emerald (#096A66)
  - Official tagline: "Engineered for What's Next."
  - 6 verified services: Custom solutions, Web & mobile, Full-stack systems, DevOps, Game development, IT services
  - Real verified portfolio work: Skuvo, Edict, Aphelion, Caustic, Solstice, The Claremont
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

# Weighted 8-wave cycle: 75% Enterprise IT/Cloud/Profile Explainers + 25% Extended Mixed-Media Agency Sizzle
VIDEO_FORMAT_CYCLE_13 = [
    "enterprise_it_explainer",      # Wave 0: What a Story IT/Software Pipeline Explainer (36-40s)
    "saas_dashboard_explainer",     # Wave 1: What a Story Cloud/AIOps Interactive Dashboard Explainer (35-38s)
    "enterprise_it_explainer",      # Wave 2: What a Story Enterprise AI / Automation Explainer (36-40s)
    "agency_sizzle_extended",       # Wave 3: Motion The Agency Extended Mixed-Media Sizzle (32-35s)
    "enterprise_it_explainer",      # Wave 4: What a Story Legacy Modernization / Systems Explainer (36-40s)
    "saas_dashboard_explainer",     # Wave 5: What a Story Operational Visibility / Ledger Explainer (35-38s)
    "corporate_profile_explainer",  # Wave 6: What a Story Executive Company Profile Film (36-38s)
    "agency_sizzle_extended",       # Wave 7: Motion The Agency Extended Mixed-Media Sizzle (32-35s)
]

# Keep legacy export names so all glue files stay 100% compatible
CRAFT_FORMATS_12 = [
    "enterprise_it_explainer",
    "saas_dashboard_explainer",
    "corporate_profile_explainer",
    "agency_sizzle_extended",
]

DIAGRAM_ARCHETYPES_12 = [
    "pipeline_convergence",
    "live_kpi_dashboard",
    "cloud_layers",
    "portfolio_showcase",
]

# Alternating Obsidian Dark <-> Warm Alabaster Light poster & world cadence matching olventech.com
WORLDS_12_ROTATION = [
    "obsidian_brass",      # Dark (#070709) + Brushed Brass (#E5B869) + Emerald (#096A66)
    "alabaster_emerald",   # Light (#F4EFE6) + Deep Emerald (#096A66) + Obsidian Ink (#0B0B0E)
    "obsidian_emerald",    # Dark (#090B0E) + Bright Emerald (#14B89A) + Brass (#E5B869)
    "alabaster_brass",     # Light (#F6F1E8) + Warm Bronze (#B4651E) + Obsidian Ink (#0B0B0E)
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
        "secondary": "#14B89A",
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
    "CUSTOM_SOFTWARE",
    "CLOUD_DEVOPS",
    "AI_AUTOMATION",
    "FULLSTACK_IT",
    "BRAND_SHOWCASE",
]

# Verified olventech.com facts whitelist (passed into every LLM prompt so ZERO claims are ever invented!)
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
- Verified Real Flagship Work (NEVER invent fake clients or fake percentage stats!):
  * Skuvo: Multi-tenant inventory, BOM manufacturing, and B2B order operations in one unified ledger.
  * Edict: Voice-first Android app with floating liquid-obsidian voice orb, structured tasks, webhooks, and AES-256 Drive sync.
  * Spatial Web Builds: Aphelion, Caustic, Solstice, The Claremont (real-time GPU & editorial digital platforms).
- Verified Working Principles:
  /01 Start with the signal  |  /02 Make the complex usable  |  /03 Build for the next decision
"""

CRAFT_BOOST_TERMS = {
    "software", "architecture", "cloud", "devops", "deployment", "database", "workflow",
    "automation", "erp", "inventory", "dashboard", "monitoring", "api", "integration",
    "legacy", "modernization", "engineering", "product", "mobile", "platform", "reliability",
    "infrastructure", "operations", "enterprise", "ai", "agent", "agents", "systems",
    "performance", "scalability", "security", "postgres", "microservices", "data",
}

TABLOID_BAN_TERMS = {
    "wedding", "married", "polyamorous", "opera", "celebrity", "gossip", "feud", "drama",
    "elon", "musk", "trump", "biden", "politics", "election", "lawsuit", "sued", "court",
    "crypto", "memecoin", "nft", "bitcoin", "doomsday", "extinction", "apocalypse",
    "shocking", "insane", "mind-blowing", "leaked", "banned", "scandal", "hacked",
    "cyberattack", "ransomware", "gameboy", "baldur", "nintendo", "playstation",
    "obituary", "book review", "pendant", "smart glasses", "backdoor", "cve",
    "0-click", "zero-day", "hackintosh", "netbsd", "freebsd", "cobol", "fortran",
}


def _http_get_text(url: str, timeout: int = 7, max_bytes: int = 200_000) -> str:
    req = urllib.request.Request(
        url,
        headers={
            "User-Agent": "Mozilla/5.0 (X11; Linux x86_64) OlvenStudio/13.0 (+https://olventech.com)",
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
    if re.search(r"\b(enterprise|cloud|devops|workflow|erp|automation|legacy|platform|scale|architecture|dashboard)\b", low):
        score += 20.0
    if source in ("Dev.to Builder", "Dev.to Product"):
        score += 10.0
    score += min(float(points), 400.0) / 25.0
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


def gather_human_craft_signals() -> dict:
    """Gathers real enterprise IT, cloud, architecture, and software delivery signals (filtering tabloid noise)."""
    now_utc = datetime.datetime.now(datetime.timezone.utc)
    founder_story = load_pending_founder_story()
    signals = {
        "timestamp_pkt": datetime.datetime.now(PKT).strftime("%Y-%m-%d %H:%M:%S %Z"),
        "date_utc": now_utc.strftime("%Y-%m-%d"),
        "founder_story": founder_story,
        "craft_essays": [],
        "hn_frontpage": [],
        "devto_architecture": [],
        "article_excerpts": [],
    }
    seen_urls = set()
    for tag, src_label in (
        ("architecture", "Dev.to Builder"),
        ("devops", "Dev.to Builder"),
        ("cloud", "Dev.to Builder"),
        ("productivity", "Dev.to Product"),
    ):
        try:
            items = json.loads(_http_get_text(f"https://dev.to/api/articles?tag={tag}&top=7&per_page=8", timeout=6))
            for a in items:
                title = (a.get("title") or "").strip()
                url = (a.get("url") or "").strip()
                pts = int(a.get("positive_reactions_count") or 0)
                if not title or url in seen_urls:
                    continue
                sc = score_human_craft_story(title, pts, src_label)
                if sc < 14.0:
                    continue
                seen_urls.add(url)
                entry = {"title": title, "url": url, "source": src_label, "points": pts, "craft_score": round(sc, 1)}
                signals["craft_essays"].append(entry)
                signals["devto_architecture"].append(entry)
        except Exception:
            pass

    try:
        hn_ids = json.loads(_http_get_text("https://hacker-news.firebaseio.com/v0/topstories.json", timeout=6))[:30]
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
                sc = score_human_craft_story(title, pts, "Hacker News")
                if sc < 16.0:
                    continue
                seen_urls.add(url)
                entry = {"title": title, "url": url, "source": "Hacker News", "points": pts, "craft_score": round(sc, 1)}
                signals["craft_essays"].append(entry)
                signals["hn_frontpage"].append(entry)
            except Exception:
                continue
    except Exception:
        pass

    signals["craft_essays"].sort(key=lambda x: x["craft_score"], reverse=True)
    signals["craft_essays"] = signals["craft_essays"][:14]

    for item in signals["craft_essays"][:6]:
        if len(signals["article_excerpts"]) >= 2:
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
        "CUSTOM_SOFTWARE",
        "CLOUD_DEVOPS",
        "AI_AUTOMATION",
        "BRAND_SHOWCASE",
        "FULLSTACK_IT",
        "CUSTOM_SOFTWARE",
        "BRAND_SHOWCASE",
        "AI_AUTOMATION",
    ]
    return pattern[int(seq_index) % len(pattern)]


def choose_next_craft_rig(memory: dict, seq_index: int) -> dict:
    """
    Rotates Olven Tech 13.0 formats:
      ~75% What-a-Story style 35-40s Enterprise IT/Cloud/Profile Explainers
      ~25% Motion-The-Agency style 32-35s Extended Mixed-Media Sizzle Reels
    plus strict Obsidian Dark <-> Warm Alabaster Light poster polarity alternation!
    """
    entries = memory.get("entries", [])
    idx = int(seq_index or 0)

    video_format = VIDEO_FORMAT_CYCLE_13[idx % len(VIDEO_FORMAT_CYCLE_13)]
    diag_map = {
        "enterprise_it_explainer": "pipeline_convergence",
        "saas_dashboard_explainer": "live_kpi_dashboard",
        "corporate_profile_explainer": "cloud_layers",
        "agency_sizzle_extended": "portfolio_showcase",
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
        "reel_mode": f"olven_13_0_{video_format}",
    }


# ==============================================================================
# CURATED ENTERPRISE IT EXPLAINER & EXTENDED SIZZLE LIBRARY (5 Flagship 34-40s Scripts)
# Strictly verified against olventech.com — ZERO fabricated stats, ZERO em-dashes!
# ==============================================================================
CURATED_CRAFT_ESSAYS_12 = [
    {
        "content_pillar": "CUSTOM_SOFTWARE",
        "topic_slug": "unify-disconnected-operations-custom-platform",
        "source_signal": "Enterprise IT Explainer: Turning fragmented spreadsheets and legacy tools into one unified software platform",
        "source_url": "https://olventech.com",
        "craft_format": "enterprise_it_explainer",
        "video_format": "enterprise_it_explainer",
        "diagram_type": "pipeline_convergence",
        "series_tag": "CUSTOM SOFTWARE · OPERATIONS",
        "headline": "Turning disconnected tools into one unified business platform",
        "poster_line1": "Stop running on",
        "poster_line2": "disconnected tools.",
        "poster_accent_word": "disconnected tools.",
        "poster_badge": "CUSTOM SOFTWARE · SYSTEMS",
        "takeaway_one_liner": "One unified software platform built around how your team actually operates.",
        "youtube_title": "How Growing Companies Replace Disconnected Tools With One Platform",
        "tiktok_caption": "Growing businesses rarely break from lack of effort. They stall when inventory, orders, and billing live across disconnected spreadsheets. At Olven Tech, we engineer unified platforms shaped around your workflow. #SoftwareEngineering #CustomSoftware #Cloud #OlvenTech",
        "explainer": {
            "chaos_nodes": ["Spreadsheets", "Manual Sync", "Siloed ERP", "Delayed Ops"],
            "pipeline_title": "UNIFIED OPERATIONS ARCHITECTURE",
            "pipeline_steps": ["Ingest", "Core Ledger", "Live Control"],
            "dashboard_title": "OPERATIONS COMMAND · LIVE",
            "chart_label": "UNIFIED WORKFLOW THROUGHPUT",
            "dashboard_kpis": [
                {"label": "INVENTORY", "value": "Synced"},
                {"label": "APPROVALS", "value": "Automated"},
                {"label": "VISIBILITY", "value": "Real-Time"},
            ],
            "portfolio_feature": "skuvo",
            "portfolio_title": "Skuvo",
            "portfolio_sub": "Manufacturing & B2B Ledger.",
            "outcomes": [
                {"num": "01", "label": "One Source of Truth"},
                {"num": "02", "label": "Zero Manual Re-Entry"},
                {"num": "03", "label": "Built Around Your Team"},
            ],
            "climax_words": ["Unify.", "Automate.", "Scale."],
        },
        "reel_script": {
            "shot1_l1": "Growing fast.",
            "shot1_l2": "Stuck in silos.",
            "shot2_l1": "Disconnected tools",
            "shot2_l2": "cost real momentum.",
            "shot3_l1": "One unified",
            "shot3_l2": "software core.",
            "shot4_l1": "Built around",
            "shot4_l2": "your workflow.",
            "shot5_l1": "Clarity across",
            "shot5_l2": "every department.",
            "vo_beat1": "Every growing business hits the same quiet ceiling. Your team grows, but orders, inventory, and finance still live inside disconnected tools.",
            "vo_beat2": "Staff copy numbers between spreadsheets, approvals stall in email threads, and leadership waits days for answers that should take seconds.",
            "vo_beat3": "At Olven Technologies, we replace patchwork workarounds with one cohesive custom platform, connecting your data, APIs, and daily workflows into a single system.",
            "vo_beat4": "Just like Skuvo, our multi-tenant manufacturing and inventory ledger, every screen is engineered so your team sees live operational truth at a glance.",
            "vo_beat5": "From initial discovery to cloud deployment, we build software around how your business actually works, eliminating manual friction so you can scale calmly.",
            "vo_beat6": "Unify your systems. Automate the repetitive work. Scale with confidence.",
        },
        "captions": {
            "linkedin": "Most growing businesses do not slow down because their people stop working hard. They slow down because critical operations live across disconnected spreadsheets, email chains, and patchwork tools.\n\nAt Olven Technologies, we engineer custom web platforms and full-stack systems shaped around how your organization actually works, unifying data, approvals, and reporting into one calm source of truth.\n\nBuilt to last. Engineered for what's next.",
            "facebook": "When inventory, approvals, and client operations live inside five disconnected tools, growth turns into daily friction.\n\nOlven Technologies designs and engineers unified custom software platforms built around your exact business workflow.",
            "instagram": "Growth stalls when your team runs on disconnected tools and manual spreadsheets.\n\nAt Olven Technologies, we build unified full-stack platforms shaped around how your business actually operates.",
            "threads": "A growing company should not spend half its week copying numbers between disconnected tools. Build one unified system shaped around your workflow.",
            "x": "Disconnected spreadsheets quietly stall growing teams.\n\nOlven Technologies engineers unified custom software and cloud systems built around your exact operations.",
        },
    },
    {
        "content_pillar": "CLOUD_DEVOPS",
        "topic_slug": "cloud-devops-modernization-calm-releases",
        "source_signal": "Enterprise Cloud & DevOps Explainer: Modernizing fragile deployments into automated, observable cloud infrastructure",
        "source_url": "https://olventech.com",
        "craft_format": "saas_dashboard_explainer",
        "video_format": "saas_dashboard_explainer",
        "diagram_type": "live_kpi_dashboard",
        "series_tag": "CLOUD & DEVOPS · RELIABILITY",
        "headline": "Modern cloud architecture built for calm, predictable releases",
        "poster_line1": "Cloud systems",
        "poster_line2": "built for uptime.",
        "poster_accent_word": "built for uptime.",
        "poster_badge": "CLOUD · DEVOPS · FULL-STACK",
        "takeaway_one_liner": "Practical cloud, automation, and delivery foundations that make releases calm.",
        "youtube_title": "How Enterprise Teams Turn Fragile Deployments Into Calm Cloud Systems",
        "tiktok_caption": "If every software release feels like a Friday night gamble, your infrastructure is slowing down your roadmap. Here is how modern cloud and DevOps foundations turn releases calm and predictable. #CloudComputing #DevOps #SoftwareEngineering #OlvenTech",
        "explainer": {
            "chaos_nodes": ["Manual Deploys", "Hidden Outages", "Slow Builds", "Config Drift"],
            "pipeline_title": "MODERN CLOUD DELIVERY PIPELINE",
            "pipeline_steps": ["Build & Verify", "Cloud Provision", "Observable Live"],
            "dashboard_title": "CLOUD HEALTH & DELIVERY · LIVE",
            "chart_label": "SYSTEM STABILITY & RESPONSE",
            "dashboard_kpis": [
                {"label": "RELEASES", "value": "Automated"},
                {"label": "PIPELINES", "value": "Verified"},
                {"label": "TELEMETRY", "value": "24/7 Live"},
            ],
            "portfolio_feature": "skuvo",
            "portfolio_title": "Full-Stack Cloud",
            "portfolio_sub": "Interfaces wired to resilient infrastructure.",
            "outcomes": [
                {"num": "01", "label": "Automated Delivery Pipelines"},
                {"num": "02", "label": "Clear System Observability"},
                {"num": "03", "label": "Resilient Cloud Architecture"},
            ],
            "climax_words": ["Architect.", "Automate.", "Deliver."],
        },
        "reel_script": {
            "shot1_l1": "Releases shouldn't",
            "shot1_l2": "feel like risk.",
            "shot2_l1": "Fragile infrastructure",
            "shot2_l2": "stalls every team.",
            "shot3_l1": "Automated cloud",
            "shot3_l2": "from commit to live.",
            "shot4_l1": "Full visibility",
            "shot4_l2": "across every service.",
            "shot5_l1": "Calmer engineering.",
            "shot5_l2": "Dependable uptime.",
            "vo_beat1": "Every software release should move your business forward, never trigger late-night emergencies or stalled customer operations.",
            "vo_beat2": "When deployments rely on manual server steps and scattered configs, engineering teams spend more time fighting fires than building new capabilities.",
            "vo_beat3": "Olven Technologies builds practical cloud and DevOps foundations that automate verification, standardize environments, and keep every layer predictable.",
            "vo_beat4": "Real-time system telemetry gives your technical leaders clear visibility across APIs, databases, and active workloads before small issues impact clients.",
            "vo_beat5": "Whether modernizing legacy infrastructure or launching a new platform, we connect clean software architecture with dependable cloud delivery.",
            "vo_beat6": "Architect cleanly. Automate releases. Deliver without stress.",
        },
        "captions": {
            "linkedin": "When every deployment feels like a gamble, engineering velocity slows to a crawl.\n\nAt Olven Technologies, our DevOps and full-stack engineering practice builds practical cloud, automation, and delivery foundations so releases stay calm and systems stay predictable as demand scales.\n\nEngineered for what's next.",
            "facebook": "Software releases should feel predictable, not risky.\n\nOlven Technologies builds clean cloud, DevOps, and full-stack foundations that keep your systems calm, observable, and ready to scale.",
            "instagram": "Calm releases start with disciplined cloud and DevOps foundations.\n\nWe connect polished product interfaces to reliable infrastructure built to scale.",
            "threads": "If shipping a small update requires holding your breath, the bottleneck is infrastructure, not your team. Build calm, automated cloud delivery.",
            "x": "Software releases should never feel like a gamble.\n\nOlven Technologies builds practical cloud, DevOps, and full-stack foundations engineered for calm uptime.",
        },
    },
    {
        "content_pillar": "AI_AUTOMATION",
        "topic_slug": "practical-ai-workflows-built-for-real-teams",
        "source_signal": "Enterprise AI Workflow Explainer: Integrating voice, structured automation, and clean webhooks into real business apps",
        "source_url": "https://olventech.com",
        "craft_format": "enterprise_it_explainer",
        "video_format": "enterprise_it_explainer",
        "diagram_type": "pipeline_convergence",
        "series_tag": "AI WORKFLOWS · MOBILE & WEB",
        "headline": "Practical AI workflows engineered into real everyday products",
        "poster_line1": "Practical AI.",
        "poster_line2": "Built for action.",
        "poster_accent_word": "Built for action.",
        "poster_badge": "AI WORKFLOWS · MOBILE · WEB",
        "takeaway_one_liner": "Turn messy inputs into structured actions inside fast, dependable software.",
        "youtube_title": "Turning Messy Daily Inputs Into Instant Structured Software Actions",
        "tiktok_caption": "Most AI demos look impressive once and never touch real daily work. Real software engineering turns messy voice notes and raw inputs into structured, reliable actions in seconds. #AI #SoftwareEngineering #MobileApps #OlvenTech",
        "explainer": {
            "chaos_nodes": ["Messy Notes", "Missed Tasks", "Manual Entry", "Slow Follow-Up"],
            "pipeline_title": "INTELLIGENT ACTION PIPELINE",
            "pipeline_steps": ["Capture Input", "Structure Cleanly", "Trigger Action"],
            "dashboard_title": "WORKFLOW AUTOMATION · ACTIVE",
            "chart_label": "AUTOMATED TASK EXECUTION",
            "dashboard_kpis": [
                {"label": "VOICE INPUT", "value": "Under 2s"},
                {"label": "WEBHOOKS", "value": "Connected"},
                {"label": "SECURITY", "value": "AES-256"},
            ],
            "portfolio_feature": "edict",
            "portfolio_title": "Edict",
            "portfolio_sub": "Speak messy. Act in under 2s.",
            "outcomes": [
                {"num": "01", "label": "Instant Structured Capture"},
                {"num": "02", "label": "Clean Webhook Automation"},
                {"num": "03", "label": "Encrypted By Design"},
            ],
            "climax_words": ["Capture.", "Structure.", "Act."],
        },
        "reel_script": {
            "shot1_l1": "Great AI feels",
            "shot1_l2": "effortlessly fast.",
            "shot2_l1": "Demos don't solve",
            "shot2_l2": "daily friction.",
            "shot3_l1": "Messy input to",
            "shot3_l2": "structured action.",
            "shot4_l1": "Meet Edict.",
            "shot4_l2": "Act in under 2s.",
            "shot5_l1": "Intelligence wired",
            "shot5_l2": "into real tools.",
            "vo_beat1": "Most AI demos look exciting on day one, then sit unused because they never fit into how busy teams actually work.",
            "vo_beat2": "Important notes stay buried in voice memos, follow-ups slip through chat threads, and manual cleanup eats hours every week.",
            "vo_beat3": "Real product engineering bridges that gap, transforming unstructured voice and raw business data into clean, reliable actions automatically.",
            "vo_beat4": "Our flagship Android app Edict turns messy speech into structured tasks, encrypted cloud sync, and live webhooks in under two seconds.",
            "vo_beat5": "At Olven Technologies, we embed practical AI directly into web, mobile, and enterprise workflows with strict security and crisp user design.",
            "vo_beat6": "Capture faster. Structure cleanly. Act immediately.",
        },
        "captions": {
            "linkedin": "Impressive AI demos are easy to build. Reliable AI workflows that busy teams actually rely on every morning require serious software engineering.\n\nFrom our voice-first Android product Edict to custom web and webhook integrations, Olven Technologies turns messy real-world inputs into clean, encrypted, structured action.\n\nEngineered for what's next.",
            "facebook": "The best AI never feels like another complicated tool to manage. It quietly turns messy daily inputs into clean, structured action.\n\nSee how Olven Technologies builds practical AI into real web, mobile, and business platforms.",
            "instagram": "Real AI craft is not a flashy prompt box. It is turning messy daily work into clean, structured action in seconds.\n\nBuilt by Olven Technologies.",
            "threads": "Nobody wants another AI chatbot tab to babysit. People want software that turns messy voice and notes into clean action automatically.",
            "x": "Skip flashy AI demos.\n\nOlven Technologies embeds practical AI, webhooks, and clean mobile/web craft directly into real daily workflows.",
        },
    },
    {
        "content_pillar": "BRAND_SHOWCASE",
        "topic_slug": "olven-technologies-agency-showreel-engineered",
        "source_signal": "Extended Mixed-Media Agency Showreel showcasing verified OlvenTech services and flagship portfolio builds",
        "source_url": "https://olventech.com",
        "craft_format": "agency_sizzle_extended",
        "video_format": "agency_sizzle_extended",
        "diagram_type": "portfolio_showcase",
        "series_tag": "OLVEN TECHNOLOGIES · SHOWREEL",
        "headline": "Olven Technologies: Custom software, cloud, and digital systems built to last",
        "poster_line1": "Software",
        "poster_line2": "built to last.",
        "poster_accent_word": "built to last.",
        "poster_badge": "CUSTOM SOFTWARE · CLOUD · AI",
        "takeaway_one_liner": "From first brief to production system, Olven Technologies builds dependable technology.",
        "youtube_title": "Olven Technologies | Custom Software, Cloud & Digital Systems",
        "tiktok_caption": "From multi-tenant manufacturing ledgers to voice-first mobile apps and real-time GPU web experiences, Olven Technologies engineers digital products and cloud systems built to last. #SoftwareStudio #WebDevelopment #Cloud #OlvenTech",
        "explainer": {
            "chaos_nodes": ["Custom Apps", "Web & Mobile", "Cloud DevOps", "IT Systems"],
            "pipeline_title": "HOW OLVEN TECHNOLOGIES BUILDS",
            "pipeline_steps": ["Start With Signal", "Make Complex Usable", "Build For Scale"],
            "dashboard_title": "SELECTED WORK · OLVENTECH.COM",
            "chart_label": "END-TO-END PRODUCT DELIVERY",
            "dashboard_kpis": [
                {"label": "SKUVO", "value": "B2B Ledger"},
                {"label": "EDICT", "value": "Voice AI"},
                {"label": "WEB GPU", "value": "Spatial"},
            ],
            "portfolio_feature": "skuvo",
            "portfolio_title": "Skuvo",
            "portfolio_sub": "Manufacturing & B2B Ledger.",
            "outcomes": [
                {"num": "01", "label": "Custom Software & Platforms"},
                {"num": "02", "label": "Web, Mobile & Cloud Systems"},
                {"num": "03", "label": "Full-Stack & IT Services"},
            ],
            "climax_words": ["Design.", "Engineer.", "Ship."],
        },
        "reel_script": {
            "shot1_l1": "Most software",
            "shot1_l2": "slows you down.",
            "shot2_l1": "We engineer",
            "shot2_l2": "what's next.",
            "shot3_l1": "From first brief",
            "shot3_l2": "to live production.",
            "shot4_l1": "One studio.",
            "shot4_l2": "Every layer.",
            "shot5_l1": "Built for",
            "shot5_l2": "real scale.",
            "vo_beat1": "Most business software slows teams down with clunky screens and fragmented infrastructure. We believe technology should move your work forward.",
            "vo_beat2": "At Olven Technologies, we bring sharp product thinking and disciplined full-stack engineering together to build systems that actually last.",
            "vo_beat3": "From Skuvo, our multi-tenant operations ledger, to Edict, our sub-two-second voice-first Android platform, we turn ambitious briefs into working products.",
            "vo_beat4": "We also craft living interactive web instruments, pairing spatial graphics and editorial precision with fast, dependable cloud foundations.",
            "vo_beat5": "Whether you need custom software, mobile platforms, DevOps, or hands-on IT services, our team owns every layer cleanly.",
            "vo_beat6": "Design with clarity. Engineer with discipline. Ship what comes next.",
        },
        "captions": {
            "linkedin": "We turn ambitious briefs into considered digital products, intelligent infrastructure, and software systems built to last.\n\nFrom custom operational platforms like Skuvo to voice-first mobile apps like Edict and real-time GPU web experiences, Olven Technologies partners with growing teams across custom software, cloud, DevOps, and IT services.\n\nBring the unfinished brief. Let's build what comes next.",
            "facebook": "From first brief to production system, Olven Technologies builds custom software, web and mobile apps, cloud infrastructure, and dependable IT systems built to last.\n\nExplore our selected work at olventech.com.",
            "instagram": "Product thinking meets disciplined full-stack engineering.\n\nCustom software, web & mobile platforms, cloud DevOps, and living interactive builds by Olven Technologies.",
            "threads": "Good engineering starts with the real question on the table. Custom software, mobile apps, and cloud systems engineered for what's next.",
            "x": "Custom software, web & mobile apps, full-stack cloud, and IT systems engineered to last.\n\nExplore what Olven Technologies builds at olventech.com.",
        },
    },
    {
        "content_pillar": "FULLSTACK_IT",
        "topic_slug": "executive-company-profile-how-olven-works",
        "source_signal": "Corporate Profile Explainer (What a Story dN7ZpFh14vs style): OlvenTech 3-step engineering discipline",
        "source_url": "https://olventech.com",
        "craft_format": "corporate_profile_explainer",
        "video_format": "corporate_profile_explainer",
        "diagram_type": "cloud_layers",
        "series_tag": "OLVEN TECHNOLOGIES · PROFILE",
        "headline": "A thoughtful technology partner for ambitious software work",
        "poster_line1": "From brief to",
        "poster_line2": "live product.",
        "poster_accent_word": "live product.",
        "poster_badge": "SELECTED WORK · 2026",
        "takeaway_one_liner": "Start with the signal. Make the complex usable. Build for the next decision.",
        "youtube_title": "Inside Olven Technologies: How We Build Dependable Business Software",
        "tiktok_caption": "Good software work starts before a single line of code is written. Here is how Olven Technologies partners with teams to turn complex operational problems into clean, lasting digital systems. #TechPartner #SoftwareDevelopment #ITServices #OlvenTech",
        "explainer": {
            "chaos_nodes": ["Unclear Scope", "Legacy Debt", "Fragmented IT", "Slow Delivery"],
            "pipeline_title": "THE OLVEN DELIVERY METHOD",
            "pipeline_steps": ["01 Signal", "02 Usability", "03 Longevity"],
            "dashboard_title": "FULL-STACK DELIVERY · VERIFIED",
            "chart_label": "LONG-TERM SYSTEM CLARITY",
            "dashboard_kpis": [
                {"label": "DISCOVERY", "value": "Focused"},
                {"label": "INTERFACE", "value": "Intuitive"},
                {"label": "FOUNDATION", "value": "Scalable"},
            ],
            "portfolio_feature": "skuvo",
            "portfolio_title": "Full-Stack Craft",
            "portfolio_sub": "Interfaces & infrastructure built as one.",
            "outcomes": [
                {"num": "01", "label": "Start With the Signal"},
                {"num": "02", "label": "Make the Complex Usable"},
                {"num": "03", "label": "Build for the Next Decision"},
            ],
            "climax_words": ["Clarity.", "Craft.", "Reliability."],
        },
        "reel_script": {
            "shot1_l1": "Good work starts",
            "shot1_l2": "before the code.",
            "shot2_l1": "Complex tech made",
            "shot2_l2": "clear and usable.",
            "shot3_l1": "Three principles.",
            "shot3_l2": "Zero guesswork.",
            "shot4_l1": "Polished interfaces.",
            "shot4_l2": "Solid foundations.",
            "shot5_l1": "One capable team",
            "shot5_l2": "beside your work.",
            "vo_beat1": "Good software work starts long before anyone writes code. It starts by getting close to the real people, constraints, and outcomes that matter.",
            "vo_beat2": "Too many technology projects add complexity without clarity, leaving teams with brittle systems nobody enjoys running.",
            "vo_beat3": "At Olven Technologies, every engagement follows three quiet principles: start with the signal, make the complex usable, and build for the next decision.",
            "vo_beat4": "We design clean web and mobile interfaces wired directly into resilient APIs, databases, and practical cloud infrastructure.",
            "vo_beat5": "From custom operational platforms to hands-on IT services, we bring calm technical order to ambitious growing organizations.",
            "vo_beat6": "Clarity in strategy. Craft in code. Reliability in production.",
        },
        "captions": {
            "linkedin": "Good software work starts before a single line of code is written.\n\nAt Olven Technologies, we follow three simple principles on every project:\n01. Start with the signal: understand the real people and constraints first.\n02. Make the complex usable: every screen and API should make the next right action effortless.\n03. Build for the next decision: leave behind clean foundations that grow with your team.\n\nPut the real question on the table at olventech.com.",
            "facebook": "At Olven Technologies, we bring product thinking and practical engineering together: start with the signal, make the complex usable, and build systems designed to last.",
            "instagram": "01 Start with the signal.\n02 Make the complex usable.\n03 Build for the next decision.\n\nOlven Technologies. Engineered for what's next.",
            "threads": "Good software work starts before the code. Understand the real operational tension first, then build the cleanest system that resolves it.",
            "x": "How Olven Technologies builds software that lasts:\n01 Start with the signal\n02 Make the complex usable\n03 Build for the next decision",
        },
    },
]
