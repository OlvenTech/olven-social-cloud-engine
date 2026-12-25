#!/usr/bin/env python3
"""
Olven Tech 12.0 — Human Craft & Visual Storytelling Studio (human_craft_studio.py)

Built for genuine human connection, deep client trust, and unmistakable software craft
(Stripe Press x Linear x 37signals x Vox Visual Essays).

Core principles:
  1. ZERO tabloid AI clickbait ("AI wedding", "3,000% panic", "Here Is How").
  2. ZERO decorative neon orbs, random cyber-chips, blinking live pills, or "COMMENT:" bait.
  3. Priority 0: Real founder stories dropped into config/founder_stories.json (optional).
  4. Priority 1: Live thoughtful builder, product-craft, UX, team-workflow & software-judgment
     signals from Dev.to, Hacker News, and thoughtful engineering essays.
  5. 3 rotated human-craft visual storytelling formats:
       - craft_ui_teardown   : Tactile Before -> After real software UI anatomy & UX craft
       - visual_mental_model : Story-bound animated conceptual diagram (6 bespoke archetypes)
       - founder_field_note  : Saveable archival studio monograph & 3-rule builder playbook
  6. 4 warm, grown-up editorial palettes alternating Light <-> Dark for effortless visual rhythm.
"""
import copy
import datetime
import html as html_lib
import json
import re
import urllib.request
from pathlib import Path
from zoneinfo import ZoneInfo

PKT = ZoneInfo("Asia/Karachi")
BASE_DIR = Path(__file__).resolve().parent
FOUNDER_STORIES_FILE = BASE_DIR / "config" / "founder_stories.json"

CRAFT_FORMATS_12 = [
    "craft_ui_teardown",
    "visual_mental_model",
    "founder_field_note",
]

DIAGRAM_ARCHETYPES_12 = [
    "comparison_split",
    "funnel_clarity",
    "loop_vs_line",
    "iceberg_depth",
    "matrix_2x2",
    "timeline_evolution",
]

# Alternating Light <-> Deep Warm Editorial palettes (zero cyberpunk neon, always > 80 RGB spatial contrast)
WORLDS_12_ROTATION = [
    "archival_linen",     # Light warm paper (#F6F2EA) + Editorial Terracotta (#C2412D)
    "studio_charcoal",    # Deep matte charcoal (#141518) + Warm Ochre (#D99138)
    "sage_monograph",     # Soft warm stone (#EFECE4) + Deep Botanical Forest (#1F5E4B)
    "midnight_espresso",  # Deep warm espresso ink (#171412) + Editorial Cobalt (#4C84E0)
]

LIGHT_WORLDS_12 = {
    "archival_linen",
    "sage_monograph",
    "editorial_ivory_crimson",
    "editorial_paper_amber",
    "mono_pure_white",
    "mono_arch_gray",
}
DARK_WORLDS_12 = {
    "studio_charcoal",
    "midnight_espresso",
    "cinema_obsidian_cobalt",
    "cinema_carbon_emerald",
    "mono_pure_black",
    "mono_obsidian_grid",
}

WORLD_PALETTES_12 = {
    "archival_linen": {
        "label": "Archival Linen · Terracotta Ink",
        "is_light": True,
        "bg": "#F6F2EA",
        "surface": "#FCFBF8",
        "ink": "#18181B",
        "muted": "#5E5A54",
        "accent": "#C2412D",
        "accent_name": "terracotta",
        "secondary": "#1F5E4B",
    },
    "studio_charcoal": {
        "label": "Warm Studio Charcoal · Ochre Gold",
        "is_light": False,
        "bg": "#141518",
        "surface": "#1D1F24",
        "ink": "#F4F1EA",
        "muted": "#9E9A90",
        "accent": "#D99138",
        "accent_name": "ochre",
        "secondary": "#4AA889",
    },
    "sage_monograph": {
        "label": "Editorial Stone · Botanical Forest",
        "is_light": True,
        "bg": "#EFECE4",
        "surface": "#FAF8F3",
        "ink": "#141816",
        "muted": "#565E59",
        "accent": "#1F5E4B",
        "accent_name": "forest",
        "secondary": "#C2412D",
    },
    "midnight_espresso": {
        "label": "Warm Espresso Ink · Studio Cobalt",
        "is_light": False,
        "bg": "#171412",
        "surface": "#221E1B",
        "ink": "#F5F0E6",
        "muted": "#A39B91",
        "accent": "#4C84E0",
        "accent_name": "cobalt",
        "secondary": "#D99138",
    },
}

# Content pillars centered on real client connection & earned builder authority
CRAFT_PILLARS_12 = [
    "CLIENT_REALITY",     # 35% — Shared founder/product pain, empathy, honest reality
    "VISUAL_BLUEPRINT",   # 30% — Saveable UX/product/architecture mental model
    "HUMAN_LENS",         # 25% — Calm human judgment on a real live engineering/AI shift
    "STUDIO_PHILOSOPHY",  # 10% — Quiet craft principles & what good software feels like
]

# Reward thoughtful human/product/engineering judgment signals
CRAFT_BOOST_TERMS = {
    "users", "user", "ux", "design", "onboarding", "trust", "team", "teams", "product",
    "products", "customer", "customers", "client", "clients", "simple", "simplicity",
    "complexity", "maintain", "maintainable", "readable", "clarity", "craft", "quality",
    "friction", "decision", "decisions", "architecture", "workflow", "guardrails",
    "reliability", "mistake", "mistakes", "lessons", "learned", "shipping", "mvp",
    "startup", "founders", "founder", "engineering", "software", "debugging", "review",
    "slower", "faster", "human", "humans", "oversight", "explain", "prove", "audit",
    "boundaries", "legacy", "rewrite", "migration", "checkout", "latency", "performance",
    "accessibility", "interface", "prototype", "feedback", "communication",
}

# Strictly reject sensational tabloid, clickbait, gossip, doom, or low-trust noise
TABLOID_BAN_TERMS = {
    "wedding", "married", "polyamorous", "opera", "celebrity", "gossip", "feud", "drama",
    "elon", "musk", "trump", "biden", "politics", "election", "lawsuit", "sued", "court",
    "crypto", "memecoin", "nft", "bitcoin", "doomsday", "extinction", "apocalypse",
    "shocking", "insane", "mind-blowing", "leaked", "banned", "scandal", "hacked",
    "cyberattack", "ransomware", "gameboy", "baldur", "nintendo", "playstation",
    "obituary", "book review", "pendant", "smart glasses", "backdoor", "cve",
    "0-click", "zero-day", "hackintosh", "netbsd", "freebsd", "cobol", "fortran",
}


def _http_get_text(url: str, timeout: int = 7, max_bytes: int = 220_000) -> str:
    req = urllib.request.Request(
        url,
        headers={
            "User-Agent": "Mozilla/5.0 (X11; Linux x86_64) OlvenCraftStudio/12.0 (+https://olventech.com)",
            "Accept": "application/json, text/html;q=0.9, */*;q=0.8",
        },
    )
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return resp.read(max_bytes).decode("utf-8", errors="ignore")


def _fetch_article_excerpt(url: str, max_chars: int = 2000, timeout: int = 5) -> str:
    if not url or not url.startswith(("http://", "https://")):
        return ""
    low = url.lower()
    if any(skip in low for skip in (".pdf", ".zip", ".mp4", "youtube.com", "youtu.be", "x.com/", "twitter.com/")):
        return ""
    try:
        raw = _http_get_text(url, timeout=timeout, max_bytes=160_000)
        cleaned = re.sub(r"<(script|style|noscript|svg|nav|footer|header)[^>]*>[\s\S]*?</\1>", " ", raw, flags=re.I)
        cleaned = re.sub(r"<[^>]+>", " ", cleaned)
        cleaned = html_lib.unescape(cleaned)
        cleaned = re.sub(r"\s+", " ", cleaned).strip()
        return cleaned[:max_chars] if len(cleaned) >= 240 else ""
    except Exception:
        return ""


def score_human_craft_story(title: str, points: int = 0, source: str = "") -> float:
    low = (title or "").lower()
    # Hard reject tabloid/gossip/security-panic stories
    for bad in TABLOID_BAN_TERMS:
        if bad in low:
            return -100.0
    words = set(re.findall(r"[a-z0-9-]+", low))
    score = float(len(words & CRAFT_BOOST_TERMS) * 16)
    # Prefer reflective human/builder essays ("why ...", "how we ...", "what went wrong ...")
    if re.search(r"\b(why|how|what|when|lessons|mistakes|built|shipping|users|team|design|simple)\b", low):
        score += 18.0
    if source in ("Dev.to Builder", "Dev.to Product"):
        score += 10.0
    score += min(float(points), 400.0) / 25.0
    return score


def load_pending_founder_story() -> dict | None:
    """
    Checks config/founder_stories.json for any unused real story or insight written by
    the Olven Tech founders/co-founders (status == 'ready'). Always prioritized FIRST!
    """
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
    """
    Gathers thoughtful, real-world software craft, product design, UX, and engineering
    judgment essays — strictly filtering OUT tabloid AI gossip & panic clickbait.
    """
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

    # 1. Dev.to Top Human/Product/Architecture/UX Builder Stories (past 7 days)
    seen_urls = set()
    for tag, src_label in (
        ("architecture", "Dev.to Builder"),
        ("ux", "Dev.to Product"),
        ("productivity", "Dev.to Product"),
        ("ai", "Dev.to Builder"),
    ):
        try:
            items = json.loads(_http_get_text(f"https://dev.to/api/articles?tag={tag}&top=7&per_page=8", timeout=6))
            for a in items:
                title = (a.get("title") or "").strip()
                url = (a.get("url") or "").strip()
                if not title or not url or url in seen_urls:
                    continue
                sc = score_human_craft_story(title, int(a.get("public_reactions_count") or 0), src_label)
                if sc > 0:
                    seen_urls.add(url)
                    rec = {
                        "title": title,
                        "reactions": int(a.get("public_reactions_count") or 0),
                        "url": url,
                        "source": src_label,
                        "craft_score": round(sc, 1),
                    }
                    signals["devto_architecture"].append(rec)
                    signals["craft_essays"].append(rec)
        except Exception:
            pass

    # 2. Hacker News Front Page (strictly filtered for thoughtful builder/product/craft posts)
    try:
        hn_fp = json.loads(_http_get_text("https://hn.algolia.com/api/v1/search?tags=front_page&hitsPerPage=24", timeout=7))
        for h in hn_fp.get("hits", []):
            title = (h.get("title") or "").strip()
            url = (h.get("url") or f"https://news.ycombinator.com/item?id={h.get('objectID')}").strip()
            if not title or url in seen_urls:
                continue
            pts = int(h.get("points") or 0)
            sc = score_human_craft_story(title, pts, "Hacker News")
            if sc > 5.0:
                seen_urls.add(url)
                rec = {
                    "title": title,
                    "points": pts,
                    "comments": int(h.get("num_comments") or 0),
                    "url": url,
                    "source": "Hacker News",
                    "craft_score": round(sc, 1),
                }
                signals["hn_frontpage"].append(rec)
                signals["craft_essays"].append(rec)
    except Exception:
        pass

    signals["craft_essays"].sort(key=lambda x: x.get("craft_score", 0.0), reverse=True)
    signals["devto_architecture"].sort(key=lambda x: x.get("craft_score", 0.0), reverse=True)
    signals["hn_frontpage"].sort(key=lambda x: x.get("craft_score", 0.0), reverse=True)

    # Fetch rich excerpts for top 3 genuinely human-craft essays
    for item in signals["craft_essays"][:8]:
        if len(signals["article_excerpts"]) >= 3:
            break
        ex = _fetch_article_excerpt(item.get("url", ""), max_chars=1800, timeout=5)
        if ex:
            signals["article_excerpts"].append({
                "title": item["title"],
                "url": item["url"],
                "source": item.get("source", ""),
                "excerpt": ex,
            })

    return signals


def get_craft_pillar_for_seq(seq_index: int) -> str:
    # Balanced rotation weighted toward real client reality & saveable blueprints
    pattern = [
        "CLIENT_REALITY",
        "VISUAL_BLUEPRINT",
        "HUMAN_LENS",
        "CLIENT_REALITY",
        "VISUAL_BLUEPRINT",
        "STUDIO_PHILOSOPHY",
        "HUMAN_LENS",
        "CLIENT_REALITY",
        "VISUAL_BLUEPRINT",
        "HUMAN_LENS",
    ]
    return pattern[int(seq_index) % len(pattern)]


def choose_next_craft_rig(memory: dict, seq_index: int) -> dict:
    """
    Rotates craft_format (craft_ui_teardown -> visual_mental_model -> founder_field_note),
    diagram_type (6 conceptual editorial diagrams), and Light <-> Dark warm archival worlds
    so every wave feels genuinely authored and never repeats.
    """
    entries = memory.get("entries", [])

    recent_fmts = [e.get("craft_format") or e.get("viral_format") for e in entries[-2:] if (e.get("craft_format") or e.get("viral_format")) in CRAFT_FORMATS_12]
    avail_fmts = [f for f in CRAFT_FORMATS_12 if f not in recent_fmts] or list(CRAFT_FORMATS_12)
    craft_format = avail_fmts[int(seq_index) % len(avail_fmts)]

    recent_diags = [e.get("diagram_type") for e in entries[-3:] if e.get("diagram_type") in DIAGRAM_ARCHETYPES_12]
    avail_diags = [d for d in DIAGRAM_ARCHETYPES_12 if d not in recent_diags] or list(DIAGRAM_ARCHETYPES_12)
    diagram_type = avail_diags[int(seq_index) % len(avail_diags)]

    last_world = ""
    for e in reversed(entries):
        if e.get("visual_archetype"):
            last_world = e["visual_archetype"]
            break

    if last_world in WORLDS_12_ROTATION:
        world = WORLDS_12_ROTATION[(WORLDS_12_ROTATION.index(last_world) + 1) % len(WORLDS_12_ROTATION)]
    else:
        want_light = (last_world in DARK_WORLDS_12) if last_world else True
        pool = ["archival_linen", "sage_monograph"] if want_light else ["studio_charcoal", "midnight_espresso"]
        world = pool[int(seq_index) % len(pool)]

    pal = WORLD_PALETTES_12[world]
    return {
        "craft_format": craft_format,
        "viral_format": craft_format,
        "poster_layout": craft_format,
        "diagram_type": diagram_type,
        "visual_archetype": world,
        "accent_name": pal["accent_name"],
        "accent_hex": pal["accent"],
        "palette": pal,
        "reel_mode": f"olven_12_0_{craft_format}",
    }


# ==============================================================================
# CURATED HUMAN-CRAFT EVERGREEN LIBRARY (6 Original High-Trust Software Essays)
# Used ONLY if live LLM is temporarily unavailable — zero hype, 100% genuine value
# ==============================================================================
CURATED_CRAFT_ESSAYS_12 = [
    {
        "content_pillar": "CLIENT_REALITY",
        "topic_slug": "first-screen-trust-before-commitment",
        "source_signal": "Real product craft observation: why users close good software in 4 seconds",
        "source_url": "https://olventech.com",
        "craft_format": "craft_ui_teardown",
        "diagram_type": "funnel_clarity",
        "series_tag": "PRODUCT CRAFT · FIRST IMPRESSIONS",
        "headline": "Why users close a good app in four seconds",
        "poster_line1": "Users don't leave bad code.",
        "poster_line2": "They leave early friction.",
        "poster_accent_word": "early friction.",
        "takeaway_one_liner": "Let someone feel usefulness before asking for a commitment.",
        "youtube_title": "Why users close a good app in 4 seconds",
        "tiktok_caption": "Most products don't lose users because the code is broken. They lose them by asking for six profile fields before showing ten seconds of value. #ProductDesign #SoftwareCraft #UX #OlvenTech",
        "ui_teardown": {
            "screen_title": "New Account Setup",
            "before_badge": "BEFORE · FRICTION FIRST",
            "before_items": [
                {"label": "Work Email", "value": "Required before preview", "state": "warn"},
                {"label": "Phone Verification", "value": "6-digit SMS code", "state": "warn"},
                {"label": "Company Size & Role", "value": "4 dropdown menus", "state": "warn"},
                {"label": "Billing Card", "value": "Required to start trial", "state": "bad"},
            ],
            "callout_note": "4 of 5 visitors leave right here, before seeing the product once.",
            "after_badge": "AFTER · VALUE FIRST",
            "after_heading": "Try it on your own data",
            "after_sub": "No account needed until you decide to save your work.",
            "after_cta": "Open Interactive Workspace",
            "after_metric": "Trust earned before the form appears",
        },
        "diagram": {
            "type": "funnel_clarity",
            "title": "Where patience quietly runs out",
            "stages": [
                {"label": "Curious visitor opens app", "pct": 1.00, "note": "100%"},
                {"label": "Hits 6-field signup wall", "pct": 0.44, "note": "44%"},
                {"label": "Asked for phone + card", "pct": 0.19, "note": "19%"},
                {"label": "Value-first open preview", "pct": 0.72, "note": "72% stay"},
            ],
        },
        "field_note": {
            "quote": "Nobody wakes up hoping to fill out another onboarding form. They just want to know if your tool helps.",
            "rules": [
                {"num": "01", "title": "Show the core moment in 10 seconds", "detail": "Let visitors click, preview, or test something real before creating an account."},
                {"num": "02", "title": "Ask for one detail at a time", "detail": "Only request email or billing right when they want to save or share their result."},
                {"num": "03", "title": "Write like a calm human", "detail": "Replace form jargon with clear reassurance about what happens on the next click."},
            ],
            "reflection": "What is the quickest thing that makes you close a new app?",
        },
        "reel_script": {
            "chapter_1_title": "Users don't leave bad code.",
            "chapter_1_accent": "They leave early friction.",
            "chapter_2_title": "Asking for trust before giving value.",
            "chapter_2_sub": "Six fields, a phone code, and a card, before a single useful screen.",
            "chapter_3_title": "Flip the order.",
            "chapter_3_sub": "Let them experience one calm win first. Then ask to save it.",
            "chapter_4_title": "Good software feels generous.",
            "chapter_4_reflection": "What makes you close a new app within seconds?",
            "vo_beat1": "Most good software doesn't lose users because the code is broken. It loses them in the first four seconds.",
            "vo_beat2": "A curious visitor opens your product, and before they see a single useful screen, you hand them six form fields and a credit card prompt.",
            "vo_beat3": "When you flip the order and let someone experience one genuine win first, creating an account stops feeling like a wall.",
            "vo_beat4": "Trust always comes before commitment. What is the fastest thing that makes you close a new app?",
        },
        "captions": {
            "linkedin": "Most software products don't lose people because the engineering is weak. They lose them in the first four seconds.\n\nA curious buyer opens the app hoping to see if it solves their problem. Instead, they hit six profile fields, an SMS check, and a card prompt before touching a single real feature.\n\nWhen we design onboarding at Olven Tech, we flip the sequence: give someone one genuine, useful moment first, and only ask for an account when they want to save their work.\n\nWhat is the fastest thing that makes you close a brand-new app?",
            "facebook": "Most good apps don't lose visitors because something broke. They lose them by asking for six signup fields and a card before showing ten seconds of usefulness.\n\nFlip the order: let people feel the value first, then invite them to save their work.\n\nWhat makes you close a new app immediately?",
            "instagram": "Users rarely leave because your code is bad. They leave because you asked for commitment before giving ten seconds of clarity.\n\nLet someone experience one quiet win first. Then ask them to sign up.\n\nWhat makes you close a new app right away?",
            "threads": "A hard truth about software onboarding: asking for a phone number and credit card before showing the product is like handing someone a bill before they sit down.\n\nLet them feel one useful moment first.",
            "x": "Most apps don't lose visitors to bugs. They lose them to a 6-field signup wall before 10 seconds of usefulness.\n\nLet people try one real thing first, then ask them to save it.\n\nWhat makes you close a new app fastest?",
        },
    },
    {
        "content_pillar": "VISUAL_BLUEPRINT",
        "topic_slug": "why-ai-speeds-up-solo-slows-teams",
        "source_signal": "Real engineering observation: why AI coding speeds up solo builders while slowing teams down",
        "source_url": "https://olventech.com",
        "craft_format": "visual_mental_model",
        "diagram_type": "loop_vs_line",
        "series_tag": "ENGINEERING JUDGMENT · TEAM FLOW",
        "headline": "Why AI speeds up solo builders and slows teams down",
        "poster_line1": "Faster code generation.",
        "poster_line2": "Slower team shipping.",
        "poster_accent_word": "Slower team shipping.",
        "takeaway_one_liner": "Writing code got cheap. Shared understanding did not.",
        "youtube_title": "Why AI speeds up solo devs and slows down teams",
        "tiktok_caption": "AI makes a solo developer feel twice as fast, yet many engineering teams are shipping slower. Writing lines got cheap, but shared understanding and code review did not. #SoftwareEngineering #TechLeadership #AI #OlvenTech",
        "ui_teardown": {
            "screen_title": "Pull Request Queue · Team Review",
            "before_badge": "UNBOUNDED AI OUTPUT",
            "before_items": [
                {"label": "PR #418 · 1,940 lines", "value": "Generated in 12 mins · 0 context", "state": "bad"},
                {"label": "PR #419 · 1,120 lines", "value": "Touches 19 shared files", "state": "warn"},
                {"label": "Review Bottleneck", "value": "3 days waiting · subtle regressions", "state": "bad"},
            ],
            "callout_note": "Reviewing 2,000 unfamiliar lines takes longer than writing 200 clear ones.",
            "after_badge": "DISCIPLINED HUMAN SCOPE",
            "after_heading": "PR #420 · 140 focused lines",
            "after_sub": "Clear intent note, single module boundary, reviewed in 8 minutes.",
            "after_cta": "Approved with confidence",
            "after_metric": "Shared clarity beats raw line count",
        },
        "diagram": {
            "type": "loop_vs_line",
            "title": "Solo clarity vs. team review bottleneck",
            "top_label": "SOLO BUILDER · ONE CONTEXT",
            "top_nodes": ["Idea", "Prompt", "Ship"],
            "bottom_label": "TEAM · UNFILTERED CODE VOLUME",
            "bottom_nodes": ["Huge PRs", "Review Backlog", "Lost Context", "Rework"],
        },
        "field_note": {
            "quote": "Typing was never the real bottleneck in team software. Knowing why a decision exists is.",
            "rules": [
                {"num": "01", "title": "Cap pull requests by comprehension, not effort", "detail": "If a teammate cannot understand the diff in ten minutes, split it before merging."},
                {"num": "02", "title": "Write the human 'why' at the top", "detail": "Three sentences of intent save two hours of guessing what the generated code meant."},
                {"num": "03", "title": "Protect system boundaries first", "detail": "Use AI inside clean, isolated modules, never to tangle core data rules."},
            ],
            "reflection": "Has AI actually sped up your team's releases, or just filled your review queue?",
        },
        "reel_script": {
            "chapter_1_title": "Faster code generation.",
            "chapter_1_accent": "Slower team shipping.",
            "chapter_2_title": "Typing was never the bottleneck.",
            "chapter_2_sub": "When everyone ships 1,500-line pull requests, nobody truly owns the codebase.",
            "chapter_3_title": "Optimize for shared understanding.",
            "chapter_3_sub": "Small, clear changes with real human intent move teams twice as fast.",
            "chapter_4_title": "Clarity scales. Volume doesn't.",
            "chapter_4_reflection": "Has AI sped up your team, or just crowded code review?",
            "vo_beat1": "A strange pattern is showing up on software teams right now. AI makes solo builders much faster, yet whole teams often ship slower.",
            "vo_beat2": "When generating fifteen hundred lines takes ten minutes, review queues clog up and teammates stop understanding how the system actually works.",
            "vo_beat3": "The teams shipping calmly keep pull requests small, protect clean boundaries, and write the human reason behind every change.",
            "vo_beat4": "Writing code got cheap. Shared clarity did not. Has AI sped up your team, or just filled your review queue?",
        },
        "captions": {
            "linkedin": "A quiet pattern is showing up across software teams: AI makes a solo developer feel twice as fast, yet whole teams often end up shipping slower.\n\nWhen generating 1,500 lines takes ten minutes, pull request queues explode. Teammates spend hours decoding unfamiliar code instead of moving the product forward.\n\nTyping was never the real bottleneck in team engineering. Shared understanding is. Small, clear changes with plain-English intent beat raw code volume every time.\n\nHas AI genuinely sped up your team's releases, or mostly crowded your review queue?",
            "facebook": "AI makes a solo developer much faster, yet many engineering teams are shipping slower than before.\n\nWriting code got cheap, but reading and trusting 1,500-line pull requests did not. Keep changes small and intent clear.\n\nHas AI sped up your team or slowed down reviews?",
            "instagram": "AI speeds up solo builders and often slows teams down.\n\nGenerating 1,500 lines takes minutes, but shared understanding still takes human clarity. Keep pull requests small and readable.\n\nHow has your team felt the shift?",
            "threads": "Writing code got cheap. Shared understanding did not.\n\nThat is why AI makes solo builders faster while drowning teams in 1,500-line pull requests nobody truly trusts.",
            "x": "AI makes solo devs faster and often slows teams down.\n\nGenerating 1,500 lines takes 10 minutes. Building shared understanding still takes small, clear pull requests.\n\nFaster shipping or heavier reviews on your team?",
        },
    },
    {
        "content_pillar": "STUDIO_PHILOSOPHY",
        "topic_slug": "invisible-craft-iceberg-software",
        "source_signal": "Studio philosophy: what clients see on screen vs the 90% hidden craft underneath",
        "source_url": "https://olventech.com",
        "craft_format": "founder_field_note",
        "diagram_type": "iceberg_depth",
        "series_tag": "OLVEN FIELD NOTES · SOFTWARE CRAFT",
        "headline": "Why calm software is the hardest kind to build",
        "poster_line1": "Calm software looks simple.",
        "poster_line2": "Because the hard work hides.",
        "poster_accent_word": "hard work hides.",
        "takeaway_one_liner": "Every quiet, effortless screen rests on dozens of thoughtful edge-case decisions.",
        "youtube_title": "Why the calmest software is the hardest to build",
        "tiktok_caption": "You only notice software engineering when something breaks. Calm, effortless apps look simple because someone cared about the 90% of edge cases sitting beneath the screen. #SoftwareCraft #Design #Engineering #OlvenTech",
        "ui_teardown": {
            "screen_title": "Payment & Checkout Recovery",
            "before_badge": "HAPPY-PATH ONLY",
            "before_items": [
                {"label": "Wi-Fi drops mid-click", "value": "Blank white screen", "state": "bad"},
                {"label": "User clicks Pay twice", "value": "Charged twice silently", "state": "bad"},
                {"label": "Card declined", "value": "Error 500: NullReference", "state": "warn"},
            ],
            "callout_note": "Anyone can build the sunny-day demo. Trust is won on rainy days.",
            "after_badge": "CALM PRODUCTION CRAFT",
            "after_heading": "Your order is safe",
            "after_sub": "Connection paused. We saved your cart and prevented any duplicate charge.",
            "after_cta": "Retry cleanly in one tap",
            "after_metric": "Reliability feels like peace of mind",
        },
        "diagram": {
            "type": "iceberg_depth",
            "title": "What makes software feel effortless",
            "above_label": "VISIBLE ON SCREEN",
            "above_items": ["Clean layout", "Fast interactions", "Clear buttons"],
            "below_label": "HIDDEN CRAFT UNDERNEATH",
            "below_items": ["Safe retries when Wi-Fi drops", "Calm human error copy", "Zero duplicate payments", "Clean data recovery"],
        },
        "field_note": {
            "quote": "Good software feels like a quiet room. You never admire the wiring; you just finish your work in peace.",
            "rules": [
                {"num": "01", "title": "Design the failure state first", "detail": "Ask what the user sees when Wi-Fi drops, a card declines, or a form times out."},
                {"num": "02", "title": "Protect people from accidental double clicks", "detail": "Never blame a human for clicking twice when a button looked slow."},
                {"num": "03", "title": "Leave no dead ends", "detail": "Every error message should gently tell the person what happened and what to do next."},
            ],
            "reflection": "Which app do you genuinely enjoy opening every day, and why?",
        },
        "reel_script": {
            "chapter_1_title": "Calm software looks simple.",
            "chapter_1_accent": "Because the hard work hides.",
            "chapter_2_title": "Anyone can build the sunny-day demo.",
            "chapter_2_sub": "Real trust is earned when Wi-Fi drops, a click happens twice, or a payment stalls.",
            "chapter_3_title": "Three quiet habits of great builders.",
            "chapter_3_sub": "Design failure states first. Guard every double click. Write calm human guidance.",
            "chapter_4_title": "Craft is invisible until it's missing.",
            "chapter_4_reflection": "Which app do you genuinely love using every day?",
            "vo_beat1": "The calmest software always looks effortless on the surface. That is only because the hardest decisions stay invisible.",
            "vo_beat2": "Anyone can build a smooth demo on fast office Wi-Fi. Real client trust is decided the moment a connection drops or someone clicks pay twice.",
            "vo_beat3": "Great engineering teams design the failure states first, guard against accidental double writes, and replace raw error codes with calm guidance.",
            "vo_beat4": "You rarely praise good software when it works. You just breathe easier. Which app do you genuinely enjoy opening every day?",
        },
        "captions": {
            "linkedin": "The calmest software always looks deceptively simple. That is only because the hardest work stays out of sight.\n\nAnyone can build a sunny-day prototype on fast office Wi-Fi. Real trust is decided on rainy days: when someone loses signal mid-checkout, clicks submit twice, or hits an unexpected error.\n\nGood software feels like a quiet room. You don't stop to admire the wiring inside the walls. You just finish your work without stress.\n\nWhich product do you genuinely enjoy opening every single day?",
            "facebook": "Good software looks effortless only because someone cared about the invisible 90%: what happens when Wi-Fi drops, a user clicks twice, or an error hits.\n\nCraft stays quiet until it is missing.\n\nWhich app do you genuinely enjoy using every day?",
            "instagram": "Calm software feels like a quiet room. You never notice the wiring inside the walls; you just finish your work in peace.\n\nReal craft lives in the rainy-day edge cases.\n\nWhich app do you love opening every day?",
            "threads": "Anyone can build a sunny-day demo. Real software craft is what happens when Wi-Fi drops mid-checkout and the app quietly keeps your work safe.\n\nWhich product actually respects your patience?",
            "x": "Calm software looks simple only because the hard craft hides underneath: safe retries when Wi-Fi drops, zero double charges, human error messages.\n\nWhich app do you genuinely love using every day?",
        },
    },
    {
        "content_pillar": "CLIENT_REALITY",
        "topic_slug": "when-not-to-build-custom-software",
        "source_signal": "Honest agency guidance: how to decide between off-the-shelf SaaS and custom software",
        "source_url": "https://olventech.com",
        "craft_format": "visual_mental_model",
        "diagram_type": "matrix_2x2",
        "series_tag": "FOUNDER DECISIONS · BUILD VS BUY",
        "headline": "When you should not build custom software",
        "poster_line1": "Don't build custom code",
        "poster_line2": "where boring SaaS wins.",
        "poster_accent_word": "boring SaaS wins.",
        "takeaway_one_liner": "Save custom engineering for the exact workflow that makes clients choose you.",
        "youtube_title": "When you should NOT build custom software",
        "tiktok_caption": "An honest software partner should sometimes tell you NOT to build. Rent boring tools for standard back-office work, and invest custom engineering only where your edge lives. #StartupFounders #Software #Business #OlvenTech",
        "ui_teardown": {
            "screen_title": "Roadmap Budget Check",
            "before_badge": "BUILDING EVERYTHING",
            "before_items": [
                {"label": "Custom Billing Portal", "value": "6 weeks spent rebuilding Stripe", "state": "bad"},
                {"label": "Custom Internal CRM", "value": "5 weeks spent rebuilding HubSpot", "state": "warn"},
                {"label": "Core Customer Experience", "value": "Delayed 3 months", "state": "bad"},
            ],
            "callout_note": "Rebuilding solved back-office tools steals months from your actual edge.",
            "after_badge": "FOCUSED INVESTMENT",
            "after_heading": "Custom only where clients feel it",
            "after_sub": "Standard SaaS underneath, bespoke craft on your signature workflow.",
            "after_cta": "Ship core advantage in weeks",
            "after_metric": "Every dollar works on differentiation",
        },
        "diagram": {
            "type": "matrix_2x2",
            "title": "Where custom engineering actually pays off",
            "x_axis": "HOW UNIQUE TO YOUR BUSINESS",
            "y_axis": "HOW MUCH CLIENTS FEEL IT",
            "quadrants": [
                {"pos": "tl", "label": "CONFIGURE", "desc": "Checkout & auth"},
                {"pos": "tr", "label": "BUILD CUSTOM", "desc": "Your core product edge"},
                {"pos": "bl", "label": "BUY SAAS", "desc": "Payroll, email, accounting"},
                {"pos": "br", "label": "CONNECT CLEANLY", "desc": "Internal ops & automation"},
            ],
        },
        "field_note": {
            "quote": "A trustworthy software partner protects your runway, even when that means telling you to use a $30 tool instead of hiring them.",
            "rules": [
                {"num": "01", "title": "Buy anything customers never differentiate you on", "detail": "Payroll, invoicing, and standard email belong on proven platforms."},
                {"num": "02", "title": "Connect tools lightly before rebuilding them", "detail": "Clean integrations solve 80% of operational pain at a fraction of the maintenance cost."},
                {"num": "03", "title": "Pour custom craft into your signature moment", "detail": "Build bespoke software where speed, experience, or IP wins you the customer."},
            ],
            "reflection": "Have you ever built something custom that a simple tool could have handled?",
        },
        "reel_script": {
            "chapter_1_title": "Don't build custom code",
            "chapter_1_accent": "where boring SaaS wins.",
            "chapter_2_title": "Where founders quietly burn months.",
            "chapter_2_sub": "Rebuilding billing, permissions, and internal admin tools nobody buys you for.",
            "chapter_3_title": "A simple four-box filter.",
            "chapter_3_sub": "Rent standard back-office tools. Invest bespoke engineering strictly where your edge lives.",
            "chapter_4_title": "Good partners protect your runway.",
            "chapter_4_reflection": "Have you ever built custom when a simple tool was enough?",
            "vo_beat1": "As a software studio, one of the most honest things we tell founders is when not to build custom software.",
            "vo_beat2": "Too many growing teams burn three months rebuilding billing portals or internal CRMs, which is work that customers never even notice.",
            "vo_beat3": "Use a simple filter: rent boring, proven tools for standard back-office jobs, and pour custom engineering strictly into the experience that makes clients choose you.",
            "vo_beat4": "A real partner protects your runway, not their invoice. Have you ever built something custom that a simple tool could have solved?",
        },
        "captions": {
            "linkedin": "As a software studio, one of the most important things we can tell a founder is when not to build custom software.\n\nWe still see sharp teams burn three months building bespoke internal admin panels or custom billing logic, stealing time directly from the product experience customers actually pay for.\n\nA simple filter we share at Olven Tech: buy boring, proven tools for standard back-office work, connect them cleanly, and reserve custom engineering for the exact workflow that sets your business apart.\n\nHave you ever built something from scratch that an off-the-shelf tool could have handled?",
            "facebook": "An honest software partner should tell you when NOT to build.\n\nBuy boring, proven SaaS for standard back-office work, and save custom engineering for the exact experience that makes customers choose you.\n\nEver built something custom that a simple tool could have handled?",
            "instagram": "Don't spend three months writing custom code for solved back-office problems.\n\nRent boring SaaS underneath. Invest bespoke craft strictly where your customers feel your difference.\n\nEver overbuilt something a simple tool could have done?",
            "threads": "Hot take from a software studio: half the time a business asks for custom software, connecting two boring existing tools is the smarter move.\n\nSave custom code for your real edge.",
            "x": "An honest software studio tells you when NOT to build custom.\n\nBuy boring SaaS for back-office work. Invest bespoke engineering strictly where customers feel your edge.\n\nEver built something a simple tool could have handled?",
        },
    },
]


def build_craft_fallback_spec(seq_index: int, day_num: int, slot: str, media_type: str, memory: dict) -> dict:
    """Returns the next unposted high-trust Olven 12.0 human craft essay."""
    posted_slugs = {str(e.get("topic_slug", "")).lower() for e in memory.get("entries", [])}
    chosen = None
    for idx in range(len(CURATED_CRAFT_ESSAYS_12)):
        cand = CURATED_CRAFT_ESSAYS_12[(int(seq_index) + idx) % len(CURATED_CRAFT_ESSAYS_12)]
        if cand["topic_slug"].lower() not in posted_slugs:
            chosen = copy.deepcopy(cand)
            break
    if chosen is None:
        chosen = copy.deepcopy(CURATED_CRAFT_ESSAYS_12[int(seq_index) % len(CURATED_CRAFT_ESSAYS_12)])

    rig = choose_next_craft_rig(memory, seq_index)
    chosen["doc_id"] = f"FIELD NOTE #{day_num:02d} ({slot.upper()})"
    chosen["generation_mode"] = "CURATED_CRAFT_LIBRARY_12"
    chosen["art_engine"] = "olven-12.0-human-craft-studio"
    chosen["visual_archetype"] = rig["visual_archetype"]
    chosen["editorial_mode"] = rig["visual_archetype"]
    chosen["craft_format"] = rig["craft_format"]
    chosen["viral_format"] = rig["craft_format"]
    chosen["poster_layout"] = rig["craft_format"]
    chosen["diagram_type"] = chosen.get("diagram", {}).get("type") or rig["diagram_type"]
    chosen["accent_hex"] = rig["accent_hex"]
    chosen["reel_mode"] = rig["reel_mode"]
    chosen["poster_headline"] = f"{chosen['poster_line1']}\n{chosen['poster_line2']}"
    chosen["visual_metaphor"] = f"{chosen['topic_slug']}_{rig['craft_format']}_{rig['visual_archetype']}"
    chosen["svg_fingerprint"] = f"craft12_{day_num}_{slot.lower()}_{chosen['topic_slug'][:16]}"
    chosen["media_type"] = media_type
    chosen["seq_index"] = seq_index
    return chosen
