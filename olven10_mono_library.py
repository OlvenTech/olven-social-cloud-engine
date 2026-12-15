#!/usr/bin/env python3
"""
Olven Tech 10.3 — Pure Monochrome Director's Cut Topic Bank & Palette Architecture.
Strictly follows agent.md:
  - Pure Monochrome Alternating Grid (Dark <-> Light guaranteed RGB distance > 180):
      1. mono_pure_black    (#000000) — Pure Black
      2. mono_pure_white    (#FFFFFF) — Pure White
      3. mono_obsidian_grid (#111111) — Deep Charcoal Architectural Grid
      4. mono_arch_gray     (#F2F2F2) — Architectural Light Gray
  - Surgical Bright Signal Red (#FF2424), Electric Blue (#0057FF), Signal Green (#00C853) ONLY.
  - Zero boring enterprise ERP/CSV jargon — 100% high-retention client-generating topics!
"""

MONO_ARCHETYPE_ROTATION = [
    "mono_pure_black",
    "mono_pure_white",
    "mono_obsidian_grid",
    "mono_arch_gray",
]

MONO_LIGHT_WORLDS = ["mono_pure_white", "mono_arch_gray"]
MONO_DARK_WORLDS  = ["mono_pure_black", "mono_obsidian_grid"]

MONO_WORLD_LABELS = {
    "mono_pure_black":    "Pure Black Monochrome",
    "mono_pure_white":    "Pure White Swiss Monochrome",
    "mono_obsidian_grid": "Obsidian Grid Monochrome",
    "mono_arch_gray":     "Architectural Gray Monochrome",
}

MONO_ICON_SCENES = [
    "chat_stopwatch",
    "spinner_bolt",
    "moon_bookings",
    "missed_call",
    "demo_crack",
    "five_steps",
    "cache_decay",
    "shield_lattice",
    "pipeline_router",
    "orbital_nodes",
    "waveform_pulse",
    "prism_funnel",
]

# 6 Distinct Swiss Editorial Poster Compositions (rotated so consecutive posts NEVER share a layout)
POSTER_LAYOUTS = [
    "editorial_bottom_hero",
    "editorial_top_headline",
    "swiss_split_column",
    "framed_specimen",
    "metric_monolith",
    "band_contrast",
]

# 6 Distinct Reel Act 2 Proof Engines (used alongside bespoke per-topic SVG art — NEVER repeating 3 bars!)
REEL_ACT2_ENGINES = [
    "radial_arc_gauge",
    "decay_curve_graph",
    "split_metric_duel",
    "vertical_columns",
    "ratio_matrix",
    "horizontal_bars",
]

# 6 Distinct Reel Act 3 Solution Engines (used alongside bespoke per-topic SVG art — NEVER repeating star->check!)
REEL_ACT3_ENGINES = [
    "pipeline_nodes",
    "shield_lock",
    "split_before_after",
    "concentric_radar",
    "layered_stack",
    "liquid_morph_rail",
]

# 4 Physical Match-Cut Transitions for Act 1->2 and Act 2->3 (Act 3->4 stays 100% LOCKED White Swash Outro!)
REEL_TRANSITIONS = [
    "diagonal_shutter",
    "vertical_curtain",
    "horizontal_slide",
    "radial_iris",
]

# 50/35/15 Reach-First Pillar Cadence (P1 Reach -> P2 Authority -> P3 Direct Client Offer)
PILLAR_CYCLE = [
    "P1_MARKET_STORY",
    "P2_AI_BUILD",
    "P1_MARKET_STORY",
    "P2_AI_BUILD",
    "P1_MARKET_STORY",
    "P3_DIRECT_OFFER",
    "P1_MARKET_STORY",
    "P2_AI_BUILD",
]


def get_pillar_for_seq(seq_index: int) -> str:
    return PILLAR_CYCLE[int(seq_index) % len(PILLAR_CYCLE)]


# 8 Battle-Tested High-Retention Client-Generating Viral Topics (Zero AI Slop, Zero Enterprise Boredom)
OLVEN10_MONO_LIBRARY = [
    {
        "topic_slug": "speed-to-lead-15min-rule",
        "content_pillar": "P1_MARKET_STORY",
        "icon_scene": "chat_stopwatch",
        "headline": "Why Waiting 15 Minutes to Reply Costs 78% of Your Leads",
        "poster_line1": "Reply in 60s.",
        "poster_line2": "Close 10× more.",
        "poster_accent_word": "60s.",
        "poster_accent_color": "green",
        "poster_headline": "Reply in 60s.\nClose 10× more.",
        "poster_data": {
            "top_tag": "01 · REPLY UNDER 60 SEC",
            "top_time": "00:12",
            "top_stat": "10×",
            "bot_tag": "02 · REPLY AFTER 24 HRS",
            "bot_time": "24:00:00",
            "bot_stat": "-90%",
        },
        "keywords": ["leads", "ai", "automation", "speed", "clients", "sales"],
        "reel_script": {
            "icon_scene": "chat_stopwatch",
            "eyebrow_start": "NEW LEAD · NO REPLY",
            "eyebrow_alert": "UNREAD LEAD · 15:00 ELAPSED",
            "hook_line1": "Wait 15 mins?",
            "hook_line2": "Lose the lead.",
            "hook_sub": "78% buy from who replies first.",
            "proof_header": "REPLY SPEED   →   CLOSE RATE",
            "proof_rows": [
                {"label": "< 1 MIN", "pct": 0.96, "val": "10×", "count_to": 10, "count_suffix": "×", "tone": "green"},
                {"label": "1 HOUR",  "pct": 0.38, "val": "2×",  "tone": "gray"},
                {"label": "24 HRS",  "pct": 0.11, "val": "-90%", "tone": "red"},
            ],
            "proof_line1": "First to reply",
            "proof_line2": "gets paid.",
            "morph_header_active": "24/7 AI RESPONSE ENGINE",
            "morph_header_done": "24/7 INSTANT RESPONSE · VERIFIED",
            "morph_left_tag": "24/7 AI",
            "morph_right_before": "NEW LEAD",
            "morph_right_after": "BOOKED · 00:12",
            "timer_target_sec": 12,
            "morph_line1": "AI replies in 12s.",
            "morph_line2": "Client booked.",
            "vo_act1": "Wait fifteen minutes to reply, and you lose the lead.",
            "vo_act2": "Reply under a minute, and you close ten times more deals.",
            "vo_act3": "Our custom AI answers in twelve seconds, and books the client.",
            "vo_act4": "Olven Tech. Built clean.",
        },
        "captions": {
            "linkedin": """78% of inbound buyers pick whichever business replies first.

Waiting 15 minutes feels normal to a busy team, yet conversion drops 10x between a 60-second response and a next-day email.

Most founders don't have a lead generation problem. They have a response speed leak.

How fast does your team reply to a fresh lead right now?""",
            "instagram": """Wait 15 minutes to reply and 78% of buyers have already moved on.
Replying under 60 seconds closes 10x more deals than waiting 24 hours.
Comment SPEED if you want the 12-second AI workflow.""",
            "facebook": """78% of buyers go with the first business that replies.
Responding under 60 seconds closes 10x more clients than replying the next morning.
How fast is your current lead response time?""",
            "threads": """78% of buyers pick who replies first.
Reply under 60s = 10x more booked clients. Wait 24h = -90% drop.
Fix your speed before spending more on ads.""",
            "x": """78% of leads buy from whoever replies first.
Under 60s = 10x close rate. 24 hrs later = -90% drop.
Fast AI response beats bigger ad budgets.""",
        },
    },
    {
        "topic_slug": "slow-app-3-second-bounce-tax",
        "content_pillar": "P2_AI_BUILD",
        "icon_scene": "spinner_bolt",
        "headline": "Why a 3-Second Mobile Load Time Kills 53% of Your Sales",
        "poster_line1": "Slow apps kill",
        "poster_line2": "half your sales.",
        "poster_accent_word": "kill",
        "poster_accent_color": "red",
        "poster_headline": "Slow apps kill\nhalf your sales.",
        "poster_data": {
            "left_top": "LOAD TIME: 3.0s",
            "left_big": "-53%",
            "left_sub": "USERS LEAVE",
            "left_pill": "STALLED",
            "right_top": "LOAD TIME: 0.4s",
            "right_pill": "INSTANT",
        },
        "keywords": ["app", "web", "latency", "sales", "users", "software"],
        "reel_script": {
            "icon_scene": "spinner_bolt",
            "eyebrow_start": "MOBILE PAGE LOAD · STALLED",
            "eyebrow_alert": "3.0 SEC ELAPSED · 53% GONE",
            "hook_line1": "Wait 3 seconds?",
            "hook_line2": "Half walk out.",
            "hook_sub": "53% of mobile users bounce at 3.0s.",
            "proof_header": "LOAD SPEED   →   BUYER RETENTION",
            "proof_rows": [
                {"label": "0.4 SEC", "pct": 0.96, "val": "94%", "count_to": 94, "count_suffix": "%", "tone": "green"},
                {"label": "2.0 SEC", "pct": 0.56, "val": "68%", "tone": "gray"},
                {"label": "3.0+ SEC", "pct": 0.24, "val": "-53%", "tone": "red"},
            ],
            "proof_line1": "Every slow second",
            "proof_line2": "burns ad spend.",
            "morph_header_active": "ENGINEERED WEB & APP STACK",
            "morph_header_done": "0.4s INSTANT LOAD · VERIFIED",
            "morph_left_tag": "CLEAN CODE",
            "morph_right_before": "SLOW SITE",
            "morph_right_after": "LIVE · 0.4s",
            "timer_target_sec": 4,
            "morph_line1": "Sub-second speed.",
            "morph_line2": "Revenue stays.",
            "vo_act1": "Make a buyer wait three seconds, and half of them leave.",
            "vo_act2": "Sub-second apps keep ninety four percent of mobile visitors engaged.",
            "vo_act3": "We engineer lean web and mobile products that load in zero point four seconds.",
            "vo_act4": "Olven Tech. Built clean.",
        },
        "captions": {
            "linkedin": """53% of mobile visitors close your site or app before it even finishes loading at 3.0 seconds.

You can spend thousands on paid traffic and still lose half your pipeline to bloated templates, uncached APIs, and heavy scripts.

At Olven Tech we engineer lean web and mobile apps targeting 0.4s load times so traffic actually converts.

When was the last time you tested your checkout speed on 4G?""",
            "instagram": """53% of mobile buyers leave if your app takes over 3 seconds to load.
Cutting load time to 0.4s turns the exact same traffic into higher revenue.
Test your site on mobile data today.""",
            "facebook": """Bloated websites and slow apps quietly cost 53% of mobile buyers at the 3-second mark.
Engineering sub-second 0.4s load speed fixes conversion without spending another dollar on ads.""",
            "threads": """53% of mobile users bounce after 3.0 seconds.
Before rewriting your landing page copy, make your app load in 0.4 seconds.""",
            "x": """53% of mobile users quit after 3.0s of loading.
0.4s engineered speed beats another $5K in ad spend.""",
        },
    },
    {
        "topic_slug": "ai-sales-agent-2am-bookings",
        "content_pillar": "P1_MARKET_STORY",
        "icon_scene": "moon_bookings",
        "headline": "Your Buyers Message at 2 AM While Your Inbox Sleeps",
        "poster_line1": "You sleep at 2 AM.",
        "poster_line2": "Your AI shouldn't.",
        "poster_accent_word": "shouldn't.",
        "poster_accent_color": "blue",
        "poster_headline": "You sleep at 2 AM.\nYour AI shouldn't.",
        "poster_data": {
            "clock_pill": "02:14 AM",
            "core_tag": "24/7 AI",
            "slots": ["02:14 AM", "03:42 AM", "05:08 AM"],
        },
        "keywords": ["ai", "agent", "clients", "whatsapp", "automation", "leads"],
        "reel_script": {
            "icon_scene": "moon_bookings",
            "eyebrow_start": "02:14 AM · NEW INBOUND DM",
            "eyebrow_alert": "TEAM OFFLINE · 7 HRS UNANSWERED",
            "hook_line1": "It's 2:14 AM.",
            "hook_line2": "Leads still DM.",
            "hook_sub": "42% of inquiries arrive after business hours.",
            "proof_header": "AFTER-HOURS LEADS   →   BOOKINGS",
            "proof_rows": [
                {"label": "24/7 AI",   "pct": 0.94, "val": "3.4×", "count_to": 3, "count_suffix": "×+", "tone": "green"},
                {"label": "VOICEMAIL", "pct": 0.28, "val": "14%",  "tone": "gray"},
                {"label": "NO REPLY",  "pct": 0.10, "val": "0%",   "tone": "red"},
            ],
            "proof_line1": "Wake up to",
            "proof_line2": "booked calls.",
            "morph_header_active": "AUTONOMOUS 24/7 AI AGENT",
            "morph_header_done": "3 NIGHT CALLS BOOKED · VERIFIED",
            "morph_left_tag": "24/7 AI",
            "morph_right_before": "2 AM DM",
            "morph_right_after": "BOOKED · 02:14",
            "timer_target_sec": 11,
            "morph_line1": "Qualifies at 2 AM.",
            "morph_line2": "Books by 2:01.",
            "vo_act1": "Forty two percent of buyer messages arrive after your team clocks out.",
            "vo_act2": "An always on AI agent books over three times more after hours clients.",
            "vo_act3": "It qualifies the lead at two A M and drops a confirmed meeting on your calendar.",
            "vo_act4": "Olven Tech. Built clean.",
        },
        "captions": {
            "linkedin": """42% of high-intent customer messages arrive at night or on weekends when your team is asleep.

By 9 AM Monday, that buyer already booked with a competitor who answered at 2:14 AM.

A custom AI booking agent qualifies questions in 11 seconds and locks calendar slots overnight across WhatsApp, web chat, and DMs.

How many overnight inquiries went cold in your inbox this week?""",
            "instagram": """42% of buyer inquiries land after hours while your team sleeps.
A custom 24/7 AI agent answers at 2:14 AM and fills your morning calendar with qualified calls.
Would you trust AI with your night inbox?""",
            "facebook": """42% of leads message after business hours.
Instead of waking up to cold DMs, a 24/7 AI agent qualifies buyers and books 3x more overnight meetings automatically.""",
            "threads": """42% of inbound leads message after hours.
You sleep at 2 AM. Your AI booking agent shouldn't.""",
            "x": """42% of inbound buyer messages arrive after hours.
You sleep at 2:14 AM. Your AI agent should still be booking calls.""",
        },
    },
    {
        "topic_slug": "vibe-coded-demo-vs-production",
        "content_pillar": "P2_AI_BUILD",
        "icon_scene": "demo_crack",
        "headline": "Why 80% of Vibe-Coded AI Demos Crash on Real User Number One",
        "poster_line1": "AI builds demos.",
        "poster_line2": "Engineers ship.",
        "poster_accent_word": "ship.",
        "poster_accent_color": "blue",
        "poster_headline": "AI builds demos.\nEngineers ship.",
        "poster_data": {
            "top_tag": "01 · ENGINEERED PRODUCT",
            "top_stat": "99.9%",
            "bot_tag": "02 · 10-MIN VIBE DEMO",
            "bot_stat": "CRASH",
        },
        "keywords": ["ai", "demo", "mvp", "production", "engineers", "startup"],
        "reel_script": {
            "icon_scene": "demo_crack",
            "eyebrow_start": "AI PROTOTYPE · LAUNCH DAY",
            "eyebrow_alert": "50 USERS ONLINE · APP CRASHED",
            "hook_line1": "10 mins to demo.",
            "hook_line2": "Breaks at launch.",
            "hook_sub": "80% of vibe-coded apps fail under real traffic.",
            "proof_header": "UPTIME AT 1,000 REAL USERS",
            "proof_rows": [
                {"label": "ENGINEERED", "pct": 0.96, "val": "99.9%", "count_to": 99, "count_suffix": "%", "tone": "green"},
                {"label": "NO-CODE",    "pct": 0.44, "val": "62%",   "tone": "gray"},
                {"label": "RAW PROMPT", "pct": 0.14, "val": "CRASH", "tone": "red"},
            ],
            "proof_line1": "Demos win likes.",
            "proof_line2": "Systems win revenue.",
            "morph_header_active": "PRODUCTION ENGINEERING CORE",
            "morph_header_done": "10,000 USERS · 99.9% UPTIME",
            "morph_left_tag": "OLVEN STACK",
            "morph_right_before": "FRAGILE MVP",
            "morph_right_after": "LIVE · 99.9%",
            "timer_target_sec": 10,
            "morph_line1": "Built for real users.",
            "morph_line2": "Ready to scale.",
            "vo_act1": "Anyone can prompt a slick demo in ten minutes. Then real users show up and it breaks.",
            "vo_act2": "Engineered software holds ninety nine point nine percent uptime under real traffic.",
            "vo_act3": "We turn fragile AI prototypes into production apps ready for paying customers.",
            "vo_act4": "Olven Tech. Built clean.",
        },
        "captions": {
            "linkedin": """Prompting a flashy AI demo takes 10 minutes. Handling 1,000 real paying users with auth, billing, and data safety takes real engineering.

Over 80% of raw vibe-coded MVPs stall the moment real customers hit edge cases.

Use AI to prototype fast, then harden the architecture before launch day.

Have you tried taking a vibe-coded app straight to production?""",
            "instagram": """10 minutes to generate an AI demo. 10 seconds for real traffic to break it.
80% of vibe-coded apps stall without real backend engineering.
Prototype fast, then engineer for 99.9% uptime.""",
            "facebook": """AI tools build impressive demos in 10 minutes, yet 80% fail when real paying users hit auth, payments, and concurrency.
Real engineering turns fragile demos into 99.9% production products.""",
            "threads": """10 mins to prompt a cool AI demo.
1 paying customer to expose missing auth, broken billing, and zero backups.
Prototype with AI. Ship with engineers.""",
            "x": """10 minutes to vibe-code a demo.
10 seconds for 50 real users to break auth and billing.
Prototype fast. Engineer for 99.9%.""",
        },
    },
    {
        "topic_slug": "missed-call-revenue-leak",
        "content_pillar": "P1_MARKET_STORY",
        "icon_scene": "missed_call",
        "headline": "Why 85% of Missed Callers Never Dial Your Business Twice",
        "poster_line1": "85% of callers",
        "poster_line2": "never call back.",
        "poster_accent_word": "85%",
        "poster_accent_color": "red",
        "poster_headline": "85% of callers\nnever call back.",
        "poster_data": {
            "top_tag": "01 · MISSED CALL + AI TEXT-BACK",
            "top_time": "00:08",
            "top_stat": "SAVED",
            "bot_tag": "02 · VOICEMAIL ONLY",
            "bot_time": "NO REPLY",
            "bot_stat": "-85%",
        },
        "keywords": ["clients", "ai", "automation", "sales", "leads", "software"],
        "reel_script": {
            "icon_scene": "missed_call",
            "eyebrow_start": "INCOMING CLIENT CALL",
            "eyebrow_alert": "MISSED CALL · BUYER DIALS NEXT",
            "hook_line1": "Miss 1 call?",
            "hook_line2": "Lose $1,200.",
            "hook_sub": "85% of callers never leave voicemail.",
            "proof_header": "MISSED CALL RECOVERY RATE",
            "proof_rows": [
                {"label": "8s AI TEXT", "pct": 0.92, "val": "74%", "count_to": 74, "count_suffix": "%", "tone": "green"},
                {"label": "CALLBACK",   "pct": 0.34, "val": "21%", "tone": "gray"},
                {"label": "VOICEMAIL",  "pct": 0.14, "val": "15%", "tone": "red"},
            ],
            "proof_line1": "Voicemail is where",
            "proof_line2": "revenue dies.",
            "morph_header_active": "INSTANT AI MISSED-CALL TEXT",
            "morph_header_done": "TEXTED IN 8s · CALL BOOKED",
            "morph_left_tag": "AI TEXT-BACK",
            "morph_right_before": "MISSED CALL",
            "morph_right_after": "BOOKED · 00:08",
            "timer_target_sec": 8,
            "morph_line1": "Texts back in 8s.",
            "morph_line2": "Deal saved.",
            "vo_act1": "Miss one inbound call, and eighty five percent of buyers never call back.",
            "vo_act2": "Instant eight second AI text back recovers up to seventy four percent of missed leads.",
            "vo_act3": "The moment a call drops, your AI texts them and locks the booking.",
            "vo_act4": "Olven Tech. Built clean.",
        },
        "captions": {
            "linkedin": """85% of people whose call goes unanswered will not leave a voicemail. They simply dial the next company on Google.

For service firms, clinics, and agencies, 3 missed calls a week quietly wipe out $15,000 a month.

An 8-second AI missed-call text-back turns dropped rings into booked appointments automatically.

How many inbound calls hit voicemail at your business last week?""",
            "instagram": """85% of missed callers never leave a voicemail or call twice.
An 8-second AI text-back saves up to 74% of those leads before they call your competitor.
Stop sending buyers to voicemail.""",
            "facebook": """85% of callers hang up on voicemail and dial your competitor next.
Automated 8-second AI text-back saves up to 74% of missed calls and books them straight onto your calendar.""",
            "threads": """85% of callers won't leave a voicemail.
1 missed call = instant lead handed to your competitor unless AI texts back in 8 seconds.""",
            "x": """85% of missed callers never call back or leave voicemail.
8-second AI text-back recovers up to 74% of dropped calls.""",
        },
    },
    {
        "topic_slug": "three-week-ship-vs-six-month-agency",
        "content_pillar": "P3_DIRECT_OFFER",
        "icon_scene": "five_steps",
        "headline": "Ship Custom AI & Software in 3 Weeks Instead of 6 Months",
        "poster_line1": "5 steps lose 70%.",
        "poster_line2": "1 tap gets paid.",
        "poster_accent_word": "1 tap",
        "poster_accent_color": "green",
        "poster_headline": "5 steps lose 70%.\n1 tap gets paid.",
        "poster_data": {
            "top_tag": "01 · 1-TAP ENGINEERED FLOW",
            "top_stat": "3.2×",
            "bot_tag": "02 · BLOATED 5-STEP FLOW",
            "bot_stat": "-70%",
        },
        "keywords": ["checkout", "app", "software", "ai", "clients", "olventech"],
        "reel_script": {
            "icon_scene": "five_steps",
            "eyebrow_start": "5-STEP SIGNUP & CHECKOUT",
            "eyebrow_alert": "FRICTION TAX · 70% ABANDONED",
            "hook_line1": "5 checkout steps?",
            "hook_line2": "70% walk away.",
            "hook_sub": "Every extra form field kills conversion.",
            "proof_header": "STEPS TO PAY   →   COMPLETION",
            "proof_rows": [
                {"label": "1 TAP",   "pct": 0.94, "val": "3.2×", "count_to": 3, "count_suffix": "×+", "tone": "green"},
                {"label": "3 STEPS", "pct": 0.48, "val": "1.5×", "tone": "gray"},
                {"label": "5 STEPS", "pct": 0.22, "val": "-70%", "tone": "red"},
            ],
            "proof_line1": "Friction kills",
            "proof_line2": "good products.",
            "morph_header_active": "CUSTOM PRODUCT ENGINEERING",
            "morph_header_done": "1-TAP FLOW SHIPPED · 3 WEEKS",
            "morph_left_tag": "OLVEN TECH",
            "morph_right_before": "5 STEPS",
            "morph_right_after": "PAID · 1 TAP",
            "timer_target_sec": 3,
            "morph_line1": "Ship clean in 3 wks.",
            "morph_line2": "Convert 3x more.",
            "vo_act1": "Force buyers through five steps, and seventy percent quit before paying.",
            "vo_act2": "Cutting onboarding to one clean tap lifts completion more than three times.",
            "vo_act3": "Olven Tech ships custom AI apps and clean product flows in just three weeks.",
            "vo_act4": "Olven Tech. Built clean.",
        },
        "captions": {
            "linkedin": """70% of mobile buyers abandon clunky 5-step signups and slow checkout flows before ever paying.

At Olven Tech we build fast custom web apps, mobile products, and 24/7 AI automation systems engineered to convert in 3 weeks, not 6 months of agency meetings.

Zero bloated templates. Direct engineering. Measurable revenue lift.

Start a build: contact@olventech.com""",
            "instagram": """70% of buyers quit clunky 5-step flows.
We build clean custom AI tools, web apps, and 1-tap workflows in 3 weeks.
Build with us: contact@olventech.com""",
            "facebook": """70% of customers drop off in clunky 5-step forms and slow apps.
Olven Tech engineers fast custom software and AI automation in 3-week sprints.
Reach out: contact@olventech.com""",
            "threads": """70% of buyers abandon bloated 5-step flows.
We build custom AI systems and fast 1-tap web/mobile apps in 3 weeks.
contact@olventech.com""",
            "x": """70% of buyers quit bloated 5-step flows.
Custom AI & clean apps shipped in 3 weeks.
contact@olventech.com""",
        },
    },
]
