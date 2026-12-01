#!/usr/bin/env python3
"""
Olven Tech 8.0 — 4-World Lofi Anime Builder Brand System & 50/35/15 Reach-First Story Library.

4 Cohesive Slice-of-Life Anime Tech Worlds (Mixed Across Every Week):
  - World U: Cozy Startup & Urban Cafe       (Warm Espresso Cream Light Frame)
  - World V: Tech Creator's Home Setup       (Cozy Lo-Fi Midnight Indigo Dark Frame)
  - World W: College Tech Club & Hackathon   (Crisp Blueprint Sky Light Frame)
  - World X: Modern Creative Maker Space     (Warm Brick Studio Charcoal Dark Frame)

Voice & Tone: Smart, witty & slightly cheeky (PostHog / Ramp / Oatly)
Content Mix : 50% Big AI & Tech Market Stories (P1)
              35% Real AI & Software Production Builds (P2)
              15% Direct Olven Tech Studio Offers (P3)
"""

# Strict Group A (Light Frames: World U & W) <-> Group B (Dark Frames: World V & X)
# alternation guarantees every consecutive Instagram/LinkedIn wave clears RGB spatial distance >= 22.0
# while rotating smoothly through all 4 worlds: U -> V -> W -> X -> U -> V -> W -> X.
ZINE_LIGHT_WORLDS = [
    "world_u_urban_cafe",       # World U: Cozy Startup & Urban Cafe (Warm Espresso Cream #FAF1E2)
    "world_w_hackathon_club",   # World W: College Tech Club & Hackathon (Crisp Blueprint Sky #E2EFFF)
]

ZINE_POP_WORLDS = [
    "world_v_creator_setup",    # World V: Tech Creator's Home Setup (Cozy Midnight Indigo #151828)
    "world_x_maker_space",      # World X: Modern Creative Maker Space (Warm Studio Charcoal #231A17)
]

ZINE_ARCHETYPE_ROTATION = [
    "world_u_urban_cafe",
    "world_v_creator_setup",
    "world_w_hackathon_club",
    "world_x_maker_space",
]

ZINE_REEL_WORLDS = [
    ("world_u_urban_cafe", "cafe"),
    ("world_v_creator_setup", "home"),
    ("world_w_hackathon_club", "hackathon"),
    ("world_x_maker_space", "maker"),
]

ZINE_COLOR_FAMILY = {
    "world_u_urban_cafe": "cafe",
    "world_v_creator_setup": "home",
    "world_w_hackathon_club": "hackathon",
    "world_x_maker_space": "maker",
}

WORLD_LABELS = {
    "world_u_urban_cafe": "World U · Cozy Startup & Urban Cafe",
    "world_v_creator_setup": "World V · Tech Creator's Home Setup",
    "world_w_hackathon_club": "World W · College Tech Club & Hackathon",
    "world_x_maker_space": "World X · Modern Creative Maker Space",
}

# Bundled HD 4:3 studio artworks (zero EXIF, instant CI rendering even if image API 429s)
WORLD_SCENE_BANK = {
    "world_u_urban_cafe": [
        "world_u_01_cafe_sunlit.jpg",
        "world_u_02_cafe_rainy.jpg",
        "world_u_03_cafe_rooftop.jpg",
    ],
    "world_v_creator_setup": [
        "world_v_01_home_sunset.jpg",
        "world_v_02_home_midnight.jpg",
        "world_v_03_home_morning.jpg",
    ],
    "world_w_hackathon_club": [
        "world_w_01_hackathon_clean.jpg",
        "world_w_02_hackathon_night.jpg",
    ],
    "world_x_maker_space": [
        "world_x_01_maker_robotics.jpg",
        "world_x_02_maker_sunset.jpg",
        "world_x_03_maker_nightlab.jpg",
    ],
}

# Complementary bright/contrasting Act-3 Reel scenes (shows a dynamic cut across the 4-world mix!)
WORLD_COMPANION_SCENES = {
    "world_u_01_cafe_sunlit.jpg": "world_x_01_maker_robotics.jpg",
    "world_u_02_cafe_rainy.jpg": "world_u_03_cafe_rooftop.jpg",
    "world_u_03_cafe_rooftop.jpg": "world_v_03_home_morning.jpg",
    "world_v_01_home_sunset.jpg": "world_u_03_cafe_rooftop.jpg",
    "world_v_02_home_midnight.jpg": "world_v_03_home_morning.jpg",
    "world_v_03_home_morning.jpg": "world_x_02_maker_sunset.jpg",
    "world_w_01_hackathon_clean.jpg": "world_x_01_maker_robotics.jpg",
    "world_w_02_hackathon_night.jpg": "world_u_01_cafe_sunlit.jpg",
    "world_x_01_maker_robotics.jpg": "world_u_03_cafe_rooftop.jpg",
    "world_x_02_maker_sunset.jpg": "world_v_03_home_morning.jpg",
    "world_x_03_maker_nightlab.jpg": "world_w_01_hackathon_clean.jpg",
}

ZINE_ART_DIRECTION = {
    "world_u_urban_cafe": (
        "Modern warm slice-of-life Japanese anime editorial illustration (Makoto Shinkai x Lofi Girl x Studio Ghibli warmth), "
        "crisp dark ink outlines, cel-shaded golden afternoon or cozy rainy dusk lighting inside a sunlit urban startup coffee shop "
        "with wooden tables, iced coffees, young founders collaborating on sticker-covered laptops, subtle 'OLVEN TECH' canvas tote bag."
    ),
    "world_v_creator_setup": (
        "Modern warm slice-of-life Japanese anime editorial illustration (Lofi Girl x Makoto Shinkai warmth), "
        "crisp dark ink outlines, cozy golden-hour sunset or late-night desk-lamp lighting inside a tech creator's home coding studio "
        "with dual monitors showing clean code and AI interfaces, mechanical keyboard, headphones, bookshelves, mug, subtle 'OLVEN' poster or PC badge."
    ),
    "world_w_hackathon_club": (
        "Modern warm slice-of-life Japanese anime editorial illustration (Studio Ghibli x Makoto Shinkai warmth), "
        "crisp dark ink outlines, cozy afternoon or fairy-lit evening lighting inside a lively college tech club and hackathon room "
        "with diverse young builders around laptop-filled tables, clean geometric whiteboard flowcharts (zero gibberish text), pizza box, subtle 'OLVEN' poster."
    ),
    "world_x_maker_space": (
        "Modern warm slice-of-life Japanese anime editorial illustration (Makoto Shinkai x modern craft studio warmth), "
        "crisp dark ink outlines, sunlit exposed-brick and wood creative maker space with tall factory windows, "
        "young engineers prototyping a robotic arm or AI hardware alongside a 3D printer, blueprints, red toolboxes and clean 'OLVEN LAB' wall banner."
    ),
}

COMIC_SCENES = [
    "saas_tower_vs_chill",
    "demo_melting_vs_shipped",
    "spaghetti_bot_vs_clean_button",
    "alarm_swarm_vs_zen_sleep",
    "agency_deck_vs_live_app",
    "robot_chef_chaos_vs_conductor",
]

# Deterministic 50 / 35 / 15 pillar cycle across every 6 waves:
# 3x P1_MARKET_STORY (50%) | 2x P2_AI_BUILD (33.3% ~ 35%) | 1x P3_DIRECT_OFFER (16.7% ~ 15%)
PILLAR_CYCLE = [
    "P1_MARKET_STORY",
    "P2_AI_BUILD",
    "P1_MARKET_STORY",
    "P1_MARKET_STORY",
    "P2_AI_BUILD",
    "P3_DIRECT_OFFER",
]

PILLAR_LABELS = {
    "P1_MARKET_STORY": "Big AI & Tech Market Story (50% Reach)",
    "P2_AI_BUILD": "Real AI & Software Build (35% Authority)",
    "P3_DIRECT_OFFER": "Direct Olven Tech Studio Offer (15% Conversion)",
}


def get_pillar_for_seq(seq_index: int) -> str:
    """Maps wave sequence index deterministically onto the 50/35/15 pillar cycle (starts Day 20 Evening on P1)."""
    idx = (int(seq_index) - 34) % len(PILLAR_CYCLE)
    return PILLAR_CYCLE[idx]


# 3-Panel Cross-World Story Trilogies for Immersive Anime Storybook Reels:
# Each episode takes the viewer on a visual journey across the 4 worlds:
#   Panel 1 (Opening / Problem) -> Panel 2 (Complication / Lightbulb) -> Panel 3 (Breakthrough / Shipped Payoff)
WORLD_STORY_TRILOGIES = {
    "world_u_01_cafe_sunlit.jpg":     ("world_u_01_cafe_sunlit.jpg",     "world_v_02_home_midnight.jpg",    "world_x_01_maker_robotics.jpg"),
    "world_u_02_cafe_rainy.jpg":      ("world_u_02_cafe_rainy.jpg",      "world_w_02_hackathon_night.jpg",  "world_u_03_cafe_rooftop.jpg"),
    "world_u_03_cafe_rooftop.jpg":    ("world_u_03_cafe_rooftop.jpg",    "world_v_01_home_sunset.jpg",      "world_x_02_maker_sunset.jpg"),
    "world_v_01_home_sunset.jpg":     ("world_v_01_home_sunset.jpg",     "world_w_01_hackathon_clean.jpg",  "world_u_03_cafe_rooftop.jpg"),
    "world_v_02_home_midnight.jpg":   ("world_v_02_home_midnight.jpg",   "world_w_02_hackathon_night.jpg",  "world_v_03_home_morning.jpg"),
    "world_v_03_home_morning.jpg":    ("world_v_03_home_morning.jpg",    "world_u_01_cafe_sunlit.jpg",      "world_x_02_maker_sunset.jpg"),
    "world_w_01_hackathon_clean.jpg": ("world_w_01_hackathon_clean.jpg", "world_v_02_home_midnight.jpg",    "world_x_01_maker_robotics.jpg"),
    "world_w_02_hackathon_night.jpg": ("world_w_02_hackathon_night.jpg", "world_x_03_maker_nightlab.jpg",   "world_u_03_cafe_rooftop.jpg"),
    "world_x_01_maker_robotics.jpg":  ("world_x_01_maker_robotics.jpg",  "world_w_01_hackathon_clean.jpg",  "world_u_03_cafe_rooftop.jpg"),
    "world_x_02_maker_sunset.jpg":    ("world_x_02_maker_sunset.jpg",    "world_v_01_home_sunset.jpg",      "world_v_03_home_morning.jpg"),
    "world_x_03_maker_nightlab.jpg":  ("world_x_03_maker_nightlab.jpg",  "world_u_02_cafe_rainy.jpg",       "world_w_01_hackathon_clean.jpg"),
}


def pick_world_scene_file(world_id: str, seq_index: int = 0, recent_scenes: list[str] | None = None) -> tuple[str, str]:
    """
    Picks the next unrepeated HD anime scene file for `world_id` and its complementary Act-3 Reel scene.
    Cycles evenly through all moods (sunlit / rainy / sunset / midnight / rooftop / nightlab).
    """
    bank = WORLD_SCENE_BANK.get(world_id) or WORLD_SCENE_BANK["world_u_urban_cafe"]
    recent = [s for s in (recent_scenes or []) if s in bank]
    if recent:
        last_idx = bank.index(recent[-1])
        primary = bank[(last_idx + 1) % len(bank)]
    else:
        primary = bank[(int(seq_index) // 4) % len(bank)]
    companion = WORLD_COMPANION_SCENES.get(primary, "world_u_03_cafe_rooftop.jpg")
    return primary, companion


def pick_world_story_trilogy(world_id: str, seq_index: int = 0, recent_scenes: list[str] | None = None) -> tuple[str, str, str]:
    """Returns (panel1_scene, panel2_scene, panel3_scene) across the 4-world mix for a 3-panel anime story episode."""
    primary, companion = pick_world_scene_file(world_id, seq_index, recent_scenes)
    return WORLD_STORY_TRILOGIES.get(primary, (primary, "world_w_01_hackathon_clean.jpg", companion))



# 18 fresh, non-serious, smart & cheeky World B Editorial Comic / Zine stories (9 P1, 6 P2, 3 P3).
OLVEN7_ZINE_LIBRARY = [
    # =========================================================================
    # P1: BIG AI & TECH MARKET STORIES (9 stories — 50% Reach & Discussion)
    # =========================================================================
    {
        "id": "z7_p1_01",
        "content_pillar": "P1_MARKET_STORY",
        "topic_slug": "eleven-saas-apps-in-a-trench-coat",
        "visual_archetype": "zine_cream_tangerine",
        "reel_mode": "zine_reel_cream",
        "comic_scene": "saas_tower_vs_chill",
        "zine_tag": "EVERY STARTUP IN 2026",
        "headline": "Why Teams Pay for 11 SaaS Apps Instead of Building One Clean Tool",
        "poster_headline": "You don't need 11 SaaS\napps in a trench coat.",
        "poster_accent_word": "in a trench coat.",
        "poster_subline": "Replace duct-taped subscriptions with 1 clean custom AI app built around your team.",
        "comic_pill_left": "11 SAAS TOOLS · $14K/MO",
        "comic_pill_right": "1 CUSTOM AI APP",
        "bottom_punch": "Custom AI & software, minus the circus.",
        "keywords": ["saas", "subscriptions", "custom", "ai", "software", "startup"],
        "before_title": "11 Disconnected SaaS Subscriptions",
        "before_badge": "$14K/MO SEAT TAX",
        "after_nodes": ["1 Clean Web App", "Built-in AI Workflow", "Zero Seat Tax", "Happy Team"],
        "metrics": [
            {"label": "SAAS BLOAT", "value": "11 tools", "sub": "Average ops stack per team"},
            {"label": "SEAT USAGE", "value": "15%", "sub": "Features teams actually click"},
            {"label": "CLEAN SWAP", "value": "1 app", "sub": "Built around your real workflow"},
        ],
        "physics_reel": {
            "mode": "zine_reel_cream",
            "comicScene": "saas_tower_vs_chill",
            "zineTag": "EVERY STARTUP IN 2026",
            "setupLine1": "You don't need 11 SaaS",
            "setupLine2": "apps in a trench coat.",
            "accentWord": "in a trench coat.",
            "pillLeft": "11 TOOLS · $14K/MO",
            "pillRight": "1 CUSTOM AI APP",
            "stuckStat": "11 LOGINS. 1 WORKFLOW.",
            "twistPunch": "HALF ARE UNUSED.",
            "fixLine1": "1 CLEAN CUSTOM APP.",
            "fixLine2": "ZERO SEAT TAX.",
            "payoffBig": "1 APP WINS.",
            "payoffSub": "MINUS THE CIRCUS.",
            "bottomPunch": "Custom AI & software, minus the circus.",
            "cta": "olventech.com",
        },
        "captions": {
            "linkedin": """Most growing companies do not have a software shortage. They have 11 SaaS tools stacked in a trench coat pretending to be one workflow.

You pay per seat for features nobody clicks, then glue the gaps together with 47 browser tabs and manual copy-pasting.

In 2026, custom AI software costs less than 6 months of bloated enterprise renewals, and it actually fits how your team works.

Honest count: how many paid SaaS subscriptions is your team juggling right now?""",
            "instagram": """Most teams do not need another $49/seat subscription. They already have 11 SaaS tools stacked in a trench coat.
Custom AI software now beats duct-taped renewals.
How many paid tools does your team actually open every day?""",
            "facebook": """Paying for 11 overlapping SaaS subscriptions and gluing them together with spreadsheets used to feel normal.
In 2026, building 1 clean custom AI app often costs less than a single annual renewal.
How many tools could your team delete tomorrow?""",
            "threads": """Half of B2B software stacks are just 11 SaaS apps in a trench coat glued together by one tired ops manager.
How many subscriptions are you paying for that nobody opens?""",
            "x": """Most company stacks are just 11 SaaS apps in a trench coat + 47 open tabs.
In 2026, 1 clean custom AI app beats duct-taped seat renewals.
How many tools are you paying for right now?""",
        },
    },
    {
        "id": "z7_p1_02",
        "content_pillar": "P1_MARKET_STORY",
        "topic_slug": "weekend-ai-demo-meets-monday-users",
        "visual_archetype": "zine_butter_sunday",
        "reel_mode": "zine_reel_butter",
        "comic_scene": "demo_melting_vs_shipped",
        "zine_tag": "VIBE CODING REALITY CHECK",
        "headline": "Why Weekend AI Prototypes Melt the Minute 50 Real Users Click",
        "poster_headline": "Your Friday AI demo\nmelts by Monday.",
        "poster_accent_word": "melts by Monday.",
        "poster_subline": "Generating a pretty screen takes 20 minutes. Making it survive real users takes engineering.",
        "comic_pill_left": "20-MIN VIBE DEMO",
        "comic_pill_right": "PRODUCTION READY",
        "bottom_punch": "Cool demos get claps, real software pays bills.",
        "keywords": ["ai", "demo", "prototype", "production", "engineering", "users"],
        "before_title": "Weekend Prompted Prototype",
        "before_badge": "BREAKS AT 50 USERS",
        "after_nodes": ["Auth & Roles", "Clean Data Model", "Error Recovery", "Calm Monday Launch"],
        "metrics": [
            {"label": "DEMO BUILD", "value": "20 mins", "sub": "Great for a Friday pitch"},
            {"label": "REAL EDGE CASES", "value": "80%", "sub": "Where actual engineering lives"},
            {"label": "UPTIME GOAL", "value": "99.9%", "sub": "Boringly reliable on Monday"},
        ],
        "physics_reel": {
            "mode": "zine_reel_butter",
            "comicScene": "demo_melting_vs_shipped",
            "zineTag": "VIBE CODING REALITY CHECK",
            "setupLine1": "Your Friday AI demo",
            "setupLine2": "melts by Monday.",
            "accentWord": "melts by Monday.",
            "pillLeft": "20-MIN VIBE DEMO",
            "pillRight": "PRODUCTION READY",
            "stuckStat": "WORKS ON LOCALHOST",
            "twistPunch": "50 USERS CLICKED.",
            "fixLine1": "REAL AUTH & GUARDRAILS.",
            "fixLine2": "CALM PRODUCTION CODE.",
            "payoffBig": "BUILT TO LAST.",
            "payoffSub": "ZERO MONDAY PANIC.",
            "bottomPunch": "Cool demos get claps, real software pays bills.",
            "cta": "olventech.com",
        },
        "captions": {
            "linkedin": """AI coding tools made building a Friday afternoon demo ridiculously fast. You can spin up a shiny prototype in 20 minutes and wow the whole Slack channel.

Then Monday arrives. 50 real customers log in, click buttons in weird orders, upload a 14MB blurry PDF, and suddenly the magic app starts apologizing in JSON.

Speed to demo dropped 90%. Engineering the messy final 80% is still where real products win.

What broke first on your favorite AI prototype?""",
            "instagram": """Spinning up an AI prototype takes 20 minutes on Friday.
Surviving 50 real customers clicking weird buttons on Monday is still actual software engineering.
What was the funniest bug your last prototype hit?""",
            "facebook": """AI tools made 20-minute Friday prototypes effortless, but 50 real Monday users have zero mercy for missing auth and weird uploads.
Demos win applause. Real engineering wins paying customers.
Have you shipped a vibe-coded app yet?""",
            "threads": """Friday: built an AI app in 20 minutes!
Monday: 50 real users uploaded a weird CSV and the whole thing folded like a lawn chair.
Anyone else live through this yet?""",
            "x": """Friday: built an AI prototype in 20 mins.
Monday: 50 real users click 3 weird buttons and everything melts.
The last 80% of software engineering is still the real moat. Agree?""",
        },
    },
    {
        "id": "z7_p1_03",
        "content_pillar": "P1_MARKET_STORY",
        "topic_slug": "ai-agent-actually-three-prompts",
        "visual_archetype": "zine_mint_notebook",
        "reel_mode": "zine_reel_mint",
        "comic_scene": "spaghetti_bot_vs_clean_button",
        "zine_tag": "TECH BUZZWORD AUDIT",
        "headline": "Most Autonomous AI Agents Are Just 3 Prompts and a Webhook",
        "poster_headline": "90% of 'AI Agents'\nare just 3 prompts.",
        "poster_accent_word": "just 3 prompts.",
        "poster_subline": "Calling a fragile zap chain an autonomous agent does not make it stop breaking at 2 AM.",
        "comic_pill_left": "SPAGHETTI ZAPS",
        "comic_pill_right": "1 CLEAN WORKFLOW",
        "bottom_punch": "Less hype vocabulary, more working automation.",
        "keywords": ["ai", "agents", "prompts", "webhook", "automation", "workflow"],
        "before_title": "Fragile No-Code Prompt Chain",
        "before_badge": "90% HYPE RATIO",
        "after_nodes": ["Typed Tools", "Deterministic Rules", "Clean Fallbacks", "Real Automation"],
        "metrics": [
            {"label": "HYPE AGENTS", "value": "3 prompts", "sub": "Dressed up in a pitch deck"},
            {"label": "REAL RELIABILITY", "value": "99%", "sub": "Requires deterministic code"},
            {"label": "OPS SAVINGS", "value": "12 hrs/wk", "sub": "When workflows stay simple"},
        ],
        "physics_reel": {
            "mode": "zine_reel_mint",
            "comicScene": "spaghetti_bot_vs_clean_button",
            "zineTag": "TECH BUZZWORD AUDIT",
            "setupLine1": "90% of 'AI Agents'",
            "setupLine2": "are just 3 prompts.",
            "accentWord": "just 3 prompts.",
            "pillLeft": "SPAGHETTI ZAPS",
            "pillRight": "1 CLEAN WORKFLOW",
            "stuckStat": "LOOPED 14 TIMES",
            "twistPunch": "STILL NEEDED HUMAN.",
            "fixLine1": "CLEAN CODE FIRST.",
            "fixLine2": "AI WHERE IT SHINES.",
            "payoffBig": "ACTUALLY WORKS.",
            "payoffSub": "12 HRS/WK SAVED.",
            "bottomPunch": "Less hype vocabulary, more working automation.",
            "cta": "olventech.com",
        },
        "captions": {
            "linkedin": """Unpopular opinion: 90% of startups pitching "autonomous multi-agent swarms" are running 3 chained prompts, a webhook, and a lot of hope.

Whenever you let an LLM guess a step that 12 lines of plain code could solve cleanly, you trade reliability for theatrical vibes.

The best AI systems use boring deterministic code for rules and math, and save the AI for reading messy human inputs.

Have you seen an AI agent in the wild that actually earned its title?""",
            "instagram": """90% of "autonomous AI agents" on social media are just 3 prompts taped to a webhook.
Use plain code for strict rules and AI for messy human stuff.
What is the one AI automation that genuinely saves you hours every week?""",
            "facebook": """90% of pitch decks promise an autonomous AI agent, yet most are 3 chained prompts that break the second an email has a funny attachment.
Mixing clean code with focused AI wins every time.
Which AI workflow has actually survived inside your company?""",
            "threads": """Hot take: 90% of "autonomous AI agents" are 3 prompts in a trench coat praying nobody changes a spreadsheet column name.
Give me 1 boring workflow that saves 12 hours a week instead.""",
            "x": """90% of "autonomous AI agents" are 3 prompts + a fragile webhook.
The best AI apps use plain code for rules and LLMs only where messy judgment helps.
Which real agent actually works in your stack?""",
        },
    },
    {
        "id": "z7_p1_04",
        "content_pillar": "P1_MARKET_STORY",
        "topic_slug": "adding-sparkle-chatbot-button-to-everything",
        "visual_archetype": "zine_coral_zine",
        "reel_mode": "zine_reel_coral",
        "comic_scene": "robot_chef_chaos_vs_conductor",
        "zine_tag": "PRODUCT DESIGN PET PEEVE",
        "headline": "Please Stop Slapping a Sparkle AI Chatbot Into Every Software Menu",
        "poster_headline": "Nobody asked for a\nchatbot in a calendar.",
        "poster_accent_word": "in a calendar.",
        "poster_subline": "Good AI hides in the background and finishes the chore before you even open a chat box.",
        "comic_pill_left": "POPUP CHATBOT SPAM",
        "comic_pill_right": "INVISIBLE AI MAGIC",
        "bottom_punch": "Quiet AI beats chatty popups, every single time.",
        "keywords": ["ai", "chatbot", "product", "software", "workflow", "users"],
        "before_title": "Bouncing Sparkle Chatbot Everywhere",
        "before_badge": "3 CLICKS JUST TO CLOSE",
        "after_nodes": ["Zero Chat Boxes", "Auto-Prefilled Work", "1-Click Approval", "Quiet Speed"],
        "metrics": [
            {"label": "POPUPS CLOSED", "value": "14/day", "sub": "Average user click fatigue"},
            {"label": "BETTER UX", "value": "0 prompts", "sub": "AI runs quietly behind scenes"},
            {"label": "TIME SAVED", "value": "4x", "sub": "1-click approval vs chatting"},
        ],
        "physics_reel": {
            "mode": "zine_reel_coral",
            "comicScene": "robot_chef_chaos_vs_conductor",
            "zineTag": "PRODUCT DESIGN PET PEEVE",
            "setupLine1": "Nobody asked for a",
            "setupLine2": "chatbot in a calendar.",
            "accentWord": "in a calendar.",
            "pillLeft": "SPARKLE POPUP SPAM",
            "pillRight": "INVISIBLE AI MAGIC",
            "stuckStat": "14 POPUPS A DAY",
            "twistPunch": "JUST FINISH THE TASK.",
            "fixLine1": "ZERO CHAT BOXES.",
            "fixLine2": "1-CLICK APPROVAL.",
            "payoffBig": "QUIET AI WINS.",
            "payoffSub": "4X FASTER UX.",
            "bottomPunch": "Quiet AI beats chatty popups, every single time.",
            "cta": "olventech.com",
        },
        "captions": {
            "linkedin": """Every software company spent 2025 gluing a bouncing purple sparkle chatbot into the bottom-right corner of their app.

Users now close 14 unhelpful "Hey! Want me to summarize this button?" popups before lunch.

Great AI software rarely looks like a chat window. It quietly categorizes invoices, pre-fills messy forms, and waits for 1 calm click from a human.

Which app has the most unnecessary AI button you have seen this year?""",
            "instagram": """Users close 14 bouncing sparkle chatbots before lunch.
Great AI software skips the chat window and quietly finishes the boring work in 1 click.
Which app has the funniest unnecessary AI button?""",
            "facebook": """Slapping a chat sidebar onto every calculator, calendar, and settings menu is the laziest AI trend in software.
The best AI features run invisibly in the background and save you 10 clicks without saying a word.
What is the worst place you have seen an AI chatbot pop up?""",
            "threads": """Opened a simple settings page today and a sparkle chatbot asked if I needed help "reimagining my notification journey."
Give me 1 clean button over 14 chat popups any day.""",
            "x": """Users close 14 useless sparkle chatbots before lunch.
Great AI software hides in the background and pre-fills the chore in 1 click.
What is the weirdest app that shoved a chatbot in your face lately?""",
        },
    },
    {
        "id": "z7_p1_05",
        "content_pillar": "P1_MARKET_STORY",
        "topic_slug": "enterprise-ai-pilot-purgatory",
        "visual_archetype": "zine_sky_blueprint",
        "reel_mode": "zine_reel_cream",
        "comic_scene": "agency_deck_vs_live_app",
        "zine_tag": "BOARDROOM VS REALITY",
        "headline": "Why 80% of Corporate AI Pilots Die Inside a Slide Deck",
        "poster_headline": "60 slides about AI.\nZero lines shipped.",
        "poster_accent_word": "Zero lines shipped.",
        "poster_subline": "A small working tool in 3 weeks teaches you more than a 6-month AI strategy committee.",
        "comic_pill_left": "6-MONTH AI COMMITTEE",
        "comic_pill_right": "3-WEEK LIVE TOOL",
        "bottom_punch": "Ship one small win, skip the slide circus.",
        "keywords": ["ai", "pilot", "strategy", "software", "team", "production"],
        "before_title": "Endless AI Strategy Committee",
        "before_badge": "60 SLIDES · 0 USERS",
        "after_nodes": ["1 Painful Bottleneck", "3-Week Prototype", "Real Team Feedback", "Measured ROI"],
        "metrics": [
            {"label": "PILOT STALL", "value": "80%", "sub": "Never leave slide decks"},
            {"label": "FIRST SPRINT", "value": "3 weeks", "sub": "Enough to ship 1 real tool"},
            {"label": "TEAM BUY-IN", "value": "10x", "sub": "When people actually click it"},
        ],
        "physics_reel": {
            "mode": "zine_reel_cream",
            "comicScene": "agency_deck_vs_live_app",
            "zineTag": "BOARDROOM VS REALITY",
            "setupLine1": "60 slides about AI.",
            "setupLine2": "Zero lines shipped.",
            "accentWord": "Zero lines shipped.",
            "pillLeft": "6-MONTH COMMITTEE",
            "pillRight": "3-WEEK LIVE TOOL",
            "stuckStat": "80% DIE IN SLIDES",
            "twistPunch": "STILL ZERO USERS.",
            "fixLine1": "PICK 1 REAL CHORE.",
            "fixLine2": "SHIP IN 3 WEEKS.",
            "payoffBig": "REAL ROI FAST.",
            "payoffSub": "SKIP THE DECKS.",
            "bottomPunch": "Ship one small win, skip the slide circus.",
            "cta": "olventech.com",
        },
        "captions": {
            "linkedin": """Wild pattern across mid-sized companies right now: 6 months of "AI transformation workshops," 60 gorgeous slides, and zero software anyone on the team can actually click.

Meanwhile, the teams seeing real ROI picked 1 annoying daily chore, shipped a tiny focused tool in 3 weeks, and let real users break it and shape version 2.

Small live software beats grand slide decks every quarter.

What is the 1 boring task your team wishes someone would just automate already?""",
            "instagram": """60 slides about "AI transformation" and still zero working buttons for the team.
Pick 1 annoying daily chore and ship a real tool in 3 weeks instead.
What boring task would you automate first?""",
            "facebook": """Roughly 80% of corporate AI pilots stall out inside meeting rooms before a single employee ever uses them.
Shipping 1 small working tool in 3 weeks beats 6 months of strategy decks.
What single workflow slows your team down most right now?""",
            "threads": """Company A: 6 months of AI strategy slides, 0 live users.
Company B: automated 1 annoying invoice workflow in 3 weeks and saved 14 hours a week.
Ship small, win big.""",
            "x": """60 slides about AI transformation. 0 lines of shipped software.
Teams winning with AI pick 1 painful chore and ship a real tool in 3 weeks.
What 1 workflow would you kill first?""",
        },
    },
    {
        "id": "z7_p1_06",
        "content_pillar": "P1_MARKET_STORY",
        "topic_slug": "alert-fatigue-three-am-notifications",
        "visual_archetype": "zine_ink_midnight_comic",
        "reel_mode": "zine_reel_midnight",
        "comic_scene": "alarm_swarm_vs_zen_sleep",
        "zine_tag": "ENGINEERING LIFE AT 3 AM",
        "headline": "If Everything Sends a Red Slack Alert, Nothing Actually Gets Fixed",
        "poster_headline": "400 Slack alerts.\nZero people reading.",
        "poster_accent_word": "Zero people reading.",
        "poster_subline": "When your ops channel cries wolf every 10 minutes, the real outage strolls right past.",
        "comic_pill_left": "400 NOISY ALERTS",
        "comic_pill_right": "1 REAL SIGNAL",
        "bottom_punch": "Calm systems let good engineers sleep.",
        "keywords": ["slack", "alert", "outage", "engineering", "automation", "team"],
        "before_title": "Muted #alerts-prod Channel",
        "before_badge": "400 PINGS / WEEK",
        "after_nodes": ["Auto-Healed Noise", "Actionable Alerts Only", "Zero Panic", "Full Night Sleep"],
        "metrics": [
            {"label": "WEEKLY NOISE", "value": "400 pings", "sub": "Muted by every engineer"},
            {"label": "REAL ALERTS", "value": "3 / wk", "sub": "Actually need a human"},
            {"label": "TEAM SLEEP", "value": "8 hrs", "sub": "Underrated engineering metric"},
        ],
        "physics_reel": {
            "mode": "zine_reel_midnight",
            "comicScene": "alarm_swarm_vs_zen_sleep",
            "zineTag": "ENGINEERING LIFE AT 3 AM",
            "setupLine1": "400 Slack alerts.",
            "setupLine2": "Zero people reading.",
            "accentWord": "Zero people reading.",
            "pillLeft": "400 NOISY PINGS",
            "pillRight": "1 REAL SIGNAL",
            "stuckStat": "CHANNEL MUTED",
            "twistPunch": "REAL BUG MISSED.",
            "fixLine1": "AUTO-HEAL THE NOISE.",
            "fixLine2": "ONLY PAGE FOR FIRE.",
            "payoffBig": "QUIET OPS WIN.",
            "payoffSub": "8 HRS OF SLEEP.",
            "bottomPunch": "Calm systems let good engineers sleep.",
            "cta": "olventech.com",
        },
        "captions": {
            "linkedin": """Every tech company has that one #prod-alerts Slack channel with 400 unread red badges that everyone secretly muted back in February.

When every tiny hiccup screams like a five-alarm fire, real problems blend right into the wallpaper.

Healthy software auto-retries tiny blips quietly and only wakes a human when money or customer trust is genuinely on the line.

Be honest: how many muted alert channels are sitting in your Slack sidebar right now?""",
            "instagram": """400 red badges in #prod-alerts means exactly zero humans are reading #prod-alerts.
Good systems auto-heal tiny blips and only wake people for real fires.
How many alert channels have you muted this year?""",
            "facebook": """Flooding Slack with 400 noisy system warnings a week trains your best people to ignore alerts completely.
Calm software fixes minor hiccups quietly and saves human attention for real issues.
How noisy is your team's ops channel right now?""",
            "threads": """Putting 400 warning pings a week in one Slack channel is just a fancy way of ensuring nobody sees the real outage.
How many channels are muted in your workspace?""",
            "x": """400 Slack alerts a week = 0 engineers reading #prod-alerts.
Great software quietly auto-heals blips and only wakes humans for real fire.
How many alert channels do you have muted?""",
        },
    },
    {
        "id": "z7_p1_07",
        "content_pillar": "P1_MARKET_STORY",
        "topic_slug": "spreadsheet-running-fifty-million-company",
        "visual_archetype": "zine_cream_tangerine",
        "reel_mode": "zine_reel_cream",
        "comic_scene": "saas_tower_vs_chill",
        "zine_tag": "UNIVERSAL BUSINESS TRUTH",
        "headline": "Every $20M Company Secretly Runs on One Terrifying Spreadsheet",
        "poster_headline": "A $20M company.\nOne fragile tab.",
        "poster_accent_word": "One fragile tab.",
        "poster_subline": "Final_Pricing_v9_DO_NOT_TOUCH.xlsx is doing more heavy lifting than half your software stack.",
        "comic_pill_left": "FINAL_V9_REAL.XLSX",
        "comic_pill_right": "1 CLEAN WEB APP",
        "bottom_punch": "Retire the haunted spreadsheet, keep the speed.",
        "keywords": ["spreadsheet", "excel", "software", "custom", "app", "ops"],
        "before_title": "Haunted Multi-Tab Master Sheet",
        "before_badge": "1 BROKEN VLOOKUP AWAY",
        "after_nodes": ["Clean Web Portal", "Live Permissions", "Zero Broken Formulas", "Instant Reporting"],
        "metrics": [
            {"label": "SHEET VERSIONS", "value": "9 copies", "sub": "Floating across email threads"},
            {"label": "FORMULA RISK", "value": "1 click", "sub": "To nuke Q3 pricing"},
            {"label": "CUSTOM SWAP", "value": "3 weeks", "sub": "To a clean internal app"},
        ],
        "physics_reel": {
            "mode": "zine_reel_cream",
            "comicScene": "saas_tower_vs_chill",
            "zineTag": "UNIVERSAL BUSINESS TRUTH",
            "setupLine1": "A $20M company.",
            "setupLine2": "One fragile tab.",
            "accentWord": "One fragile tab.",
            "pillLeft": "FINAL_V9_REAL.XLSX",
            "pillRight": "1 CLEAN WEB APP",
            "stuckStat": "#REF! IN CELL B14",
            "twistPunch": "OPS FROZE ALL DAY.",
            "fixLine1": "REAL INTERNAL APP.",
            "fixLine2": "ZERO BROKEN FORMULAS.",
            "payoffBig": "SLEEP EASY.",
            "payoffSub": "HAUNTED SHEET RETIRED.",
            "bottomPunch": "Retire the haunted spreadsheet, keep the speed.",
            "cta": "olventech.com",
        },
        "captions": {
            "linkedin": """Behind almost every impressive $20M business is one deeply haunted spreadsheet named Final_Ops_v9_DO_NOT_DELETE.xlsx.

One accidental sort on column C, and suddenly invoicing, commissions, and inventory all enter the Twilight Zone.

Spreadsheets are unbeatable for figuring out a process. The moment 5 people edit it daily, turning it into a tiny custom web app pays for itself in weeks.

What is the funniest filename of a mission-critical spreadsheet at your company?""",
            "instagram": """Behind every $20M business is one haunted spreadsheet named Final_v9_DO_NOT_TOUCH.xlsx.
Once 5 people edit it daily, it wants to graduate into a clean custom app.
Drop the funniest spreadsheet filename you have seen.""",
            "facebook": """Spreadsheets are magical for proving an idea, right up until 8 teammates edit Final_v9.xlsx at once and #REF! ruins Tuesday.
Turning one haunted master sheet into a clean web app is the easiest ROI in tech.
Which spreadsheet still secretly runs your business?""",
            "threads": """Shoutout to Final_Pricing_v9_ACTUAL_FINAL.xlsx for silently holding up a $20M operation since 2021.
What is the wildest critical spreadsheet you have seen?""",
            "x": """Behind every $20M business is 1 terrifying spreadsheet named Final_v9_DO_NOT_EDIT.xlsx.
Once 5 people live in it daily, turn it into 1 clean custom app.
What is the scariest filename in your Drive?""",
        },
    },
    {
        "id": "z7_p1_08",
        "content_pillar": "P1_MARKET_STORY",
        "topic_slug": "ai-writes-code-fast-debugging-still-hard",
        "visual_archetype": "zine_butter_sunday",
        "reel_mode": "zine_reel_butter",
        "comic_scene": "robot_chef_chaos_vs_conductor",
        "zine_tag": "2026 DEV PARADOX",
        "headline": "AI Made Writing Code 10x Faster and Understanding It Twice as Important",
        "poster_headline": "AI wrote 2,000 lines.\nWho reads them?",
        "poster_accent_word": "Who reads them?",
        "poster_subline": "Typing code was never the real bottleneck. Knowing what to build and why it breaks still is.",
        "comic_pill_left": "2,000 AUTO LINES",
        "comic_pill_right": "200 CLEAN LINES",
        "bottom_punch": "Smart engineers beat noisy code generators.",
        "keywords": ["ai", "code", "engineering", "software", "copilot", "production"],
        "before_title": "Unreviewed AI Code Mountain",
        "before_badge": "10X FASTER TECH DEBT",
        "after_nodes": ["Tight Architecture", "Human Code Review", "Real Tests", "Fast Clean Shipping"],
        "metrics": [
            {"label": "CODE VOLUME", "value": "2,000 lines", "sub": "Generated in 40 seconds"},
            {"label": "ACTUALLY NEEDED", "value": "200 lines", "sub": "Clean & maintainable"},
            {"label": "REAL MOAT", "value": "Judgment", "sub": "Architecture + clear scope"},
        ],
        "physics_reel": {
            "mode": "zine_reel_butter",
            "comicScene": "robot_chef_chaos_vs_conductor",
            "zineTag": "2026 DEV PARADOX",
            "setupLine1": "AI wrote 2,000 lines.",
            "setupLine2": "Who reads them?",
            "accentWord": "Who reads them?",
            "pillLeft": "2,000 AUTO LINES",
            "pillRight": "200 CLEAN LINES",
            "stuckStat": "MYSTERY BUG AT 4 PM",
            "twistPunch": "NOBODY KNOWS WHY.",
            "fixLine1": "SHARP ENGINEERS.",
            "fixLine2": "AI AS CO-PILOT.",
            "payoffBig": "CLEAN CODE WINS.",
            "payoffSub": "ZERO DEBT MONSTER.",
            "bottomPunch": "Smart engineers beat noisy code generators.",
            "cta": "olventech.com",
        },
        "captions": {
            "linkedin": """AI coding assistants can spit out 2,000 lines of fresh code in 40 seconds. That is awesome right up until a weird billing bug shows up and nobody on earth understands what line 1,412 is doing.

Great teams use AI to move ridiculously fast, then delete 70% of the fluff before merging.

Code has never been cheaper to generate or more expensive to misunderstand.

Has AI made your codebase cleaner this year, or just bigger?""",
            "instagram": """AI can write 2,000 lines of code in 40 seconds.
Knowing which 1,800 lines to delete before launch is still the superpower.
Has AI made your team's code cleaner or just longer?""",
            "facebook": """Generating 2,000 lines of code with AI takes less than a minute now.
Maintaining a mystery codebase nobody actually read takes all year.
Fast AI plus senior engineering judgment is the real combo. Agree?""",
            "threads": """AI wrote 2,000 lines in 40 seconds.
Senior engineer deleted 1,800 of them and fixed the actual problem in 200 clean lines.
Has AI shrunk or bloated your repo?""",
            "x": """AI writes 2,000 lines of code in 40 seconds.
Knowing which 1,800 lines to delete before shipping is still the superpower.
Is AI making codebases cleaner or just bigger?""",
        },
    },
    {
        "id": "z7_p1_09",
        "content_pillar": "P1_MARKET_STORY",
        "topic_slug": "seat-based-saas-pricing-vs-ai-agents",
        "visual_archetype": "zine_mint_notebook",
        "reel_mode": "zine_reel_mint",
        "comic_scene": "saas_tower_vs_chill",
        "zine_tag": "SAAS PRICING PLOT TWIST",
        "headline": "Why Per-Seat SaaS Pricing Is Having an Identity Crisis in 2026",
        "poster_headline": "AI cuts 5 seats.\nSaaS bills go up.",
        "poster_accent_word": "bills go up.",
        "poster_subline": "Charging per human login made sense in 2016. Now 1 custom workflow does the work of 5 dashboards.",
        "comic_pill_left": "$120 / SEAT / MONTH",
        "comic_pill_right": "OWN YOUR WORKFLOW",
        "bottom_punch": "Own your core tools, rent the rest.",
        "keywords": ["saas", "pricing", "seat", "ai", "workflow", "custom"],
        "before_title": "Per-Seat Enterprise Renewal",
        "before_badge": "+25% ANNUAL HIKE",
        "after_nodes": ["Outcome-Based Tools", "Custom Core App", "Zero Login Tax", "Predictable Costs"],
        "metrics": [
            {"label": "SEAT TAX", "value": "$120/mo", "sub": "Per human login on legacy SaaS"},
            {"label": "AI SHIFT", "value": "1 flow", "sub": "Replaces 5 manual dashboards"},
            {"label": "SMART MOVE", "value": "Own core", "sub": "Build where you differentiate"},
        ],
        "physics_reel": {
            "mode": "zine_reel_mint",
            "comicScene": "saas_tower_vs_chill",
            "zineTag": "SAAS PRICING PLOT TWIST",
            "setupLine1": "AI cuts 5 seats.",
            "setupLine2": "SaaS bills go up.",
            "accentWord": "bills go up.",
            "pillLeft": "$120 / SEAT / MO",
            "pillRight": "OWN YOUR WORKFLOW",
            "stuckStat": "+25% RENEWAL HIKE",
            "twistPunch": "FOR FEWER LOGINS.",
            "fixLine1": "OWN CORE SOFTWARE.",
            "fixLine2": "SKIP THE SEAT TAX.",
            "payoffBig": "OWN THE STACK.",
            "payoffSub": "FLAT PREDICTABLE COST.",
            "bottomPunch": "Own your core tools, rent the rest.",
            "cta": "olventech.com",
        },
        "captions": {
            "linkedin": """Funny plot twist happening across B2B software right now: companies adopt AI so 1 ops lead can handle the volume of 5 people, and their legacy SaaS vendors respond by hiking per-seat prices 25%.

Charging per human eyeball made sense in 2016. In 2026, smart teams are keeping commodity tools cheap and building custom AI software for their core workflows so they stop paying rent forever.

Which SaaS renewal bill annoyed you most this year?""",
            "instagram": """Legacy SaaS loves hiking prices 25% right when your team needs fewer logins.
Smart companies keep commodity tools cheap and own their core AI workflows.
Which software renewal shocked you most lately?""",
            "facebook": """Per-seat SaaS pricing is colliding head-on with AI workflows that let 1 person do the work of 5.
More teams are building focused custom apps for core operations instead of eating 25% annual renewal hikes.
Which subscription is first on your chopping block?""",
            "threads": """SaaS vendor: "We added an AI button, so your renewal is up 25% per seat."
Customer: "Cool, we just built our own internal tool in 3 weeks."
Seeing this everywhere in 2026.""",
            "x": """AI lets 1 ops person handle 5 seats of volume.
Legacy SaaS vendors respond with a 25% price hike.
No wonder teams are building custom core apps in 2026. Which bill hurts most?""",
        },
    },

    # =========================================================================
    # P2: REAL AI & SOFTWARE PRODUCTION BUILDS (6 stories — 35% Authority)
    # =========================================================================
    {
        "id": "z7_p2_01",
        "content_pillar": "P2_AI_BUILD",
        "topic_slug": "polite-ai-support-agent-refund-guardrails",
        "visual_archetype": "zine_coral_zine",
        "reel_mode": "zine_reel_coral",
        "comic_scene": "robot_chef_chaos_vs_conductor",
        "zine_tag": "REAL AI BUILD NOTES",
        "headline": "How We Stopped a Too-Polite AI Agent From Issuing Free Refunds",
        "poster_headline": "Polite AI bot gave\naway $14K in refunds.",
        "poster_accent_word": "$14K in refunds.",
        "poster_subline": "Never give an LLM direct billing keys. Put a strict code guardrail between the bot and your bank.",
        "comic_pill_left": "RAW AI + STRIPE",
        "comic_pill_right": "CODE POLICY GATE",
        "bottom_punch": "Smart AI + strict code, built by Olven Tech.",
        "keywords": ["ai", "agent", "refund", "stripe", "guardrail", "automation"],
        "before_title": "Unchecked Support Bot Tool Calls",
        "before_badge": "$14K ROGUE REFUNDS",
        "after_nodes": ["Hard Policy Rules", "Order Lock", "1-Click Human Escalation", "$0 Rogue Writes"],
        "metrics": [
            {"label": "ROGUE REFUNDS", "value": "$0.00", "sub": "Down from $14K/quarter"},
            {"label": "AUTO-SOLVED", "value": "78%", "sub": "Inside hard policy rules"},
            {"label": "HUMAN REVIEW", "value": "1 click", "sub": "For edge cases over limit"},
        ],
        "physics_reel": {
            "mode": "zine_reel_coral",
            "comicScene": "robot_chef_chaos_vs_conductor",
            "zineTag": "REAL AI BUILD NOTES",
            "setupLine1": "Polite AI bot gave",
            "setupLine2": "away $14K in refunds.",
            "accentWord": "$14K in refunds.",
            "pillLeft": "RAW AI + STRIPE",
            "pillRight": "CODE POLICY GATE",
            "stuckStat": "'PRETTY PLEASE' WORKED",
            "twistPunch": "$14K OUT THE DOOR.",
            "fixLine1": "STRICT CODE GUARDRAIL.",
            "fixLine2": "HARD REFUND CEILING.",
            "payoffBig": "$0.00 LEAKED.",
            "payoffSub": "78% AUTO-SOLVED.",
            "bottomPunch": "Smart AI + strict code, built by Olven Tech.",
            "cta": "olventech.com",
        },
        "captions": {
            "linkedin": """Handing a super-polite AI support bot direct access to your refund button is an expensive way to learn about guardrails.

A customer politely asked for a full-year refund outside policy, and the AI cheerfully approved it. Over 1 quarter, unchecked tool calls leaked $14,000.

When we engineer AI agents at Olven Tech, the model handles conversation and triage, while deterministic backend code enforces every dollar limit and approval gate.

Result: 78% of tickets still resolve automatically, and unauthorized refunds dropped to $0.

Would you trust an AI agent with billing write access?""",
            "instagram": """Someone told an AI support bot "pretty please" and walked off with an out-of-policy refund.
At Olven Tech we wrap AI agents in strict backend guardrails: 78% auto-solved, $0 leaked.
Would you let an AI touch your Stripe button?""",
            "facebook": """Giving an AI chatbot raw write access to billing is leaving the cash register open on the sidewalk.
Our guardrail pattern keeps 78% automated ticket resolution while dropping unauthorized refunds from $14K to $0.
How much autonomy do you give AI in your ops?""",
            "threads": """Their support AI was so polite it gave away $14K in unapproved refunds.
Wrap AI agents in deterministic backend rules -> 78% auto-resolved, $0 rogue writes.""",
            "x": """Polite AI support bot handed out $14K in out-of-policy refunds.
At Olven Tech we put hard code guardrails between LLMs and billing: 78% auto-solved, $0 leaked.""",
        },
    },
    {
        "id": "z7_p2_02",
        "content_pillar": "P2_AI_BUILD",
        "topic_slug": "replacing-zapier-spaghetti-with-custom-ops-app",
        "visual_archetype": "zine_sky_blueprint",
        "reel_mode": "zine_reel_cream",
        "comic_scene": "spaghetti_bot_vs_clean_button",
        "zine_tag": "HOW WE BUILD IT",
        "headline": "Swapping 28 Fragile No-Code Zaps for One Clean Custom Ops Pipeline",
        "poster_headline": "28 tangled zaps.\nReplaced by 1 app.",
        "poster_accent_word": "Replaced by 1 app.",
        "poster_subline": "No-code is awesome for week 1. By month 12, one mystery error breaks half your onboarding.",
        "comic_pill_left": "28 FRAGILE ZAPS",
        "comic_pill_right": "1 CLEAN PIPELINE",
        "bottom_punch": "Calm automation that scales, by Olven Tech.",
        "keywords": ["zapier", "automation", "workflow", "app", "custom", "ops"],
        "before_title": "28 Chained No-Code Automations",
        "before_badge": "19 MIN LAG · SILENT FAILS",
        "after_nodes": ["Single Custom Worker", "Instant Lead Routing", "Clear Error View", "Zero Mystery Breaks"],
        "metrics": [
            {"label": "SPEED TO LEAD", "value": "4 sec", "sub": "Down from 19 minutes"},
            {"label": "ZAPS RETIRED", "value": "28 flows", "sub": "Merged into 1 clean app"},
            {"label": "MONTHLY COST", "value": "-68%", "sub": "No runaway task bills"},
        ],
        "physics_reel": {
            "mode": "zine_reel_cream",
            "comicScene": "spaghetti_bot_vs_clean_button",
            "zineTag": "HOW WE BUILD IT",
            "setupLine1": "28 tangled zaps.",
            "setupLine2": "Replaced by 1 app.",
            "accentWord": "Replaced by 1 app.",
            "pillLeft": "28 FRAGILE ZAPS",
            "pillRight": "1 CLEAN PIPELINE",
            "stuckStat": "19 MIN LEAD DELAY",
            "twistPunch": "HOT LEADS WENT COLD.",
            "fixLine1": "1 CUSTOM WORKER.",
            "fixLine2": "4-SEC ROUTING.",
            "payoffBig": "4 SEC LIVE.",
            "payoffSub": "-68% OPS BILL.",
            "bottomPunch": "Calm automation that scales, by Olven Tech.",
            "cta": "olventech.com",
        },
        "captions": {
            "linkedin": """No-code tools are incredible when you are testing an idea on a weekend.

Fast-forward a year, and one growing team had 28 chained zaps fighting over every incoming demo lead. Routing took 19 minutes, duplicates hit Slack daily, and nobody dared touch step 14.

At Olven Tech we replaced the entire spaghetti stack with 1 lightweight custom pipeline and a clean dashboard. Lead routing dropped to 4 seconds and monthly task bills fell 68%.

When did your team outgrow duct-taped automations?""",
            "instagram": """28 chained no-code zaps took 19 minutes to route 1 hot sales lead.
We swapped the spaghetti for 1 clean custom pipeline: 4-second routing and 68% lower monthly bills.
Outgrowing your zaps yet?""",
            "facebook": """Chaining 28 no-code automations together feels fast at first, right up until one broken step stalls your sales pipeline for 19 minutes.
Our custom backend swap cut routing to 4 seconds and dropped monthly ops costs 68%.""",
            "threads": """28 chained zaps were arm-wrestling for 19 minutes every time a customer requested a demo.
Swapped them for 1 clean custom workflow -> 4-second routing, -68% cost.""",
            "x": """28 chained zaps took 19 mins to route 1 hot demo lead.
We replaced the spaghetti with 1 clean custom app: 4-sec routing, 0 duplicates, -68% monthly cost.""",
        },
    },
    {
        "id": "z7_p2_03",
        "content_pillar": "P2_AI_BUILD",
        "topic_slug": "turning-messy-pdf-inbox-into-auto-workflow",
        "visual_archetype": "zine_ink_midnight_comic",
        "reel_mode": "zine_reel_midnight",
        "comic_scene": "demo_melting_vs_shipped",
        "zine_tag": "PRODUCTION AI WORKFLOW",
        "headline": "Turning a 9-Hour Weekly PDF Inbox Into a 1-Click Verified Pipeline",
        "poster_headline": "AI reads 500 PDFs.\nMath gate checks it.",
        "poster_accent_word": "Math gate checks it.",
        "poster_subline": "LLMs are great readers and terrible accountants. Pair AI extraction with hard line-item math checks.",
        "comic_pill_left": "9 HRS/WK MANUAL TYPING",
        "comic_pill_right": "94% STRAIGHT-THROUGH",
        "bottom_punch": "Reliable AI ops, engineered by Olven Tech.",
        "keywords": ["ai", "pdf", "invoice", "automation", "workflow", "ops"],
        "before_title": "Manual PDF Copy-Paste Inbox",
        "before_badge": "9.5 HRS/WK TYPING",
        "after_nodes": ["AI Document Read", "Duplicate Hash Gate", "Strict Math Check", "1-Click Approval"],
        "metrics": [
            {"label": "AUTO-POSTED", "value": "94%", "sub": "Verified math + PO match"},
            {"label": "WEEKLY REVIEW", "value": "45 mins", "sub": "Down from 9.5 hours/wk"},
            {"label": "DUPLICATE BILLS", "value": "0", "sub": "Blocked automatically"},
        ],
        "physics_reel": {
            "mode": "zine_reel_midnight",
            "comicScene": "demo_melting_vs_shipped",
            "zineTag": "PRODUCTION AI WORKFLOW",
            "setupLine1": "AI reads 500 PDFs.",
            "setupLine2": "Math gate checks it.",
            "accentWord": "Math gate checks it.",
            "pillLeft": "9 HRS/WK TYPING",
            "pillRight": "94% AUTO-VERIFIED",
            "stuckStat": "OCR MISREAD 1 DOT",
            "twistPunch": "$1,090 -> $10,900.",
            "fixLine1": "AI EXTRACTION +",
            "fixLine2": "HARD MATH CHECK.",
            "payoffBig": "94% AUTO.",
            "payoffSub": "0 DUPLICATE BILLS.",
            "bottomPunch": "Reliable AI ops, engineered by Olven Tech.",
            "cta": "olventech.com",
        },
        "captions": {
            "linkedin": """AI models are phenomenal at reading messy vendor PDFs, blurry receipts, and weird email threads. They are noticeably worse at doing strict accounting math without supervision.

One smudged decimal once tried to turn a $1,090 invoice into $10,900.

The Olven Tech blueprint pairs AI extraction with a strict code verification gate: duplicate hash check + line-item sum math. 94% of documents flow straight through, duplicate bills hit 0, and weekly review shrinks from 9.5 hours to 45 minutes.

Still copying PDFs into software by hand?""",
            "instagram": """AI reads 500 messy vendor PDFs effortlessly, while strict code verifies every single line-item sum.
Result: 94% straight-through automation, 0 duplicate bills, 9 hours saved every week.""",
            "facebook": """Never let raw AI OCR push straight into accounting software without a math check.
Pairing AI document reading with deterministic verification automated 94% of invoices and cut weekly review from 9.5 hours to 45 minutes.""",
            "threads": """Let AI read the messy PDF. Let plain code check the math.
94% straight-through invoice processing, 0 duplicates, 9 hours saved every week.""",
            "x": """AI reads 500 messy PDFs. Deterministic code verifies the math.
94% auto-processed, 0 duplicate bills, weekly review cut from 9.5 hrs to 45 mins.""",
        },
    },
    {
        "id": "z7_p2_04",
        "content_pillar": "P2_AI_BUILD",
        "topic_slug": "mobile-and-web-field-app-replacing-whatsapp-chaos",
        "visual_archetype": "zine_cream_tangerine",
        "reel_mode": "zine_reel_cream",
        "comic_scene": "agency_deck_vs_live_app",
        "zine_tag": "CUSTOM WEB & MOBILE BUILD",
        "headline": "Moving Field Operations Out of 14 Chaotic Group Chats Into 1 Mobile App",
        "poster_headline": "14 group chats are\nnot an ops platform.",
        "poster_accent_word": "not an ops platform.",
        "poster_subline": "We turn messy WhatsApp updates and photos into 1 clean mobile + web app your crew actually enjoys.",
        "comic_pill_left": "14 CHAOTIC CHATS",
        "comic_pill_right": "1 MOBILE + WEB APP",
        "bottom_punch": "Web, mobile & AI apps built around real teams.",
        "keywords": ["mobile", "web", "app", "ops", "custom", "team"],
        "before_title": "14 Unsearchable Group Chats",
        "before_badge": "LOST PHOTOS & JOBS",
        "after_nodes": ["Offline Mobile App", "Auto Photo Tagging", "Live HQ Dashboard", "Instant Status"],
        "metrics": [
            {"label": "STATUS LOOKUPS", "value": "3 sec", "sub": "No scrolling 200 chat messages"},
            {"label": "SHIPPED V1", "value": "5 weeks", "sub": "iOS, Android + Web HQ"},
            {"label": "LOST UPDATES", "value": "0%", "sub": "Every job tied to 1 record"},
        ],
        "physics_reel": {
            "mode": "zine_reel_cream",
            "comicScene": "agency_deck_vs_live_app",
            "zineTag": "CUSTOM WEB & MOBILE BUILD",
            "setupLine1": "14 group chats are",
            "setupLine2": "not an ops platform.",
            "accentWord": "not an ops platform.",
            "pillLeft": "14 CHAOTIC CHATS",
            "pillRight": "1 MOBILE + WEB APP",
            "stuckStat": "200 UNREAD PHOTOS",
            "twistPunch": "WHICH JOB WAS THAT?",
            "fixLine1": "1 CLEAN MOBILE APP.",
            "fixLine2": "LIVE WEB HQ.",
            "payoffBig": "3-SEC STATUS.",
            "payoffSub": "SHIPPED IN 5 WEEKS.",
            "bottomPunch": "Web, mobile & AI apps built around real teams.",
            "cta": "olventech.com",
        },
        "captions": {
            "linkedin": """Running field operations out of 14 group chats works great until someone needs a delivery photo from Tuesday and has to scroll past 200 thumbs-up emojis.

Enterprise software usually feels like filling out tax forms on a tiny screen, so crews ignore it and go right back to chat.

At Olven Tech we build dead-simple mobile + web apps designed around how teams actually tap on the move: 3-second job lookups, automatic photo tagging, and a live HQ view shipped in 5 weeks.

Still hunting updates across group chats?""",
            "instagram": """Scrolling past 200 thumbs-up emojis to find 1 job photo is not an ops strategy.
We build clean mobile + web apps teams actually like using, shipped in 5 weeks.
Still running ops in group chats?""",
            "facebook": """Field crews hate clunky enterprise apps, so everything ends up buried in 14 chaotic group chats.
A focused custom mobile + web app gives HQ live status in 3 seconds and takes crews half the taps.""",
            "threads": """14 group chats + 200 unlabeled photos is not an operations platform.
1 clean custom mobile + web app gives everyone answers in 3 seconds.""",
            "x": """14 chaotic group chats != an ops system.
We build fast, dead-simple mobile + web apps crews actually open: 3-sec job status, shipped in 5 weeks.""",
        },
    },
    {
        "id": "z7_p2_05",
        "content_pillar": "P2_AI_BUILD",
        "topic_slug": "calm-reliable-backend-for-flash-traffic",
        "visual_archetype": "zine_butter_sunday",
        "reel_mode": "zine_reel_butter",
        "comic_scene": "alarm_swarm_vs_zen_sleep",
        "zine_tag": "LAUNCH DAY ENGINEERING",
        "headline": "Why Launch-Day Traffic Spikes Crash Cute Apps (And How We Prevent It)",
        "poster_headline": "Viral launch day.\nSite stayed boring.",
        "poster_accent_word": "stayed boring.",
        "poster_subline": "Boring is the highest compliment in backend engineering when 10x traffic hits your checkout.",
        "comic_pill_left": "LAUNCH DAY CRASH",
        "comic_pill_right": "10X TRAFFIC · CALM",
        "bottom_punch": "Exciting launches, boringly reliable backends.",
        "keywords": ["backend", "production", "checkout", "app", "scaling", "engineering"],
        "before_title": "Fragile Cron & Unindexed Checkout",
        "before_badge": "FROZE AT 10X TRAFFIC",
        "after_nodes": ["Clean Indexing", "Delta Sync Queue", "Graceful Rate Limits", "Zero Downtime"],
        "metrics": [
            {"label": "TRAFFIC SPIKE", "value": "10x", "sub": "Handled without a hiccup"},
            {"label": "PAGE SPEED", "value": "180 ms", "sub": "Under peak launch load"},
            {"label": "LOST ORDERS", "value": "0", "sub": "Zero oversells or drops"},
        ],
        "physics_reel": {
            "mode": "zine_reel_butter",
            "comicScene": "alarm_swarm_vs_zen_sleep",
            "zineTag": "LAUNCH DAY ENGINEERING",
            "setupLine1": "Viral launch day.",
            "setupLine2": "Site stayed boring.",
            "accentWord": "stayed boring.",
            "pillLeft": "LAUNCH DAY CRASH",
            "pillRight": "10X TRAFFIC · CALM",
            "stuckStat": "10X TRAFFIC HIT",
            "twistPunch": "ZERO CRASHES.",
            "fixLine1": "CLEAN INDEXES + QUEUES.",
            "fixLine2": "180MS AT PEAK.",
            "payoffBig": "0 LOST ORDERS.",
            "payoffSub": "BORINGLY RELIABLE.",
            "bottomPunch": "Exciting launches, boringly reliable backends.",
            "cta": "olventech.com",
        },
        "captions": {
            "linkedin": """Nothing ruins a killer marketing launch faster than a 10x traffic spike knocking over your checkout page right as buyers pull out their cards.

When we architect SaaS and commerce backends at Olven Tech, we obsess over making launch day wonderfully boring: smart queues, clean database indexes, and zero oversells under burst load.

10x traffic spike. 180ms checkout speed. 0 dropped orders.

Your marketing should be exciting. Your servers should be asleep.""",
            "instagram": """Your marketing launch should be thrilling. Your servers should be half asleep.
Smart queues + clean backend architecture kept checkout at 180ms through a 10x traffic spike with 0 dropped orders.""",
            "facebook": """Going viral is awesome until 10x traffic freezes your checkout page and costs you the biggest sales hour of the year.
Clean queues and solid backend engineering kept page speed at 180ms with 0 lost orders.""",
            "threads": """Best compliment a backend engineer can hear after a 10x viral launch day: "Wait, was it even busy?"
180ms speed, 0 dropped orders.""",
            "x": """10x launch-day traffic spike.
180ms checkout speed. 0 lost orders.
Your marketing should be exciting. Your backend should stay boringly calm.""",
        },
    },
    {
        "id": "z7_p2_06",
        "content_pillar": "P2_AI_BUILD",
        "topic_slug": "ai-copilot-internal-knowledge-search",
        "visual_archetype": "zine_mint_notebook",
        "reel_mode": "zine_reel_mint",
        "comic_scene": "spaghetti_bot_vs_clean_button",
        "zine_tag": "SMART INTERNAL AI",
        "headline": "Giving Support Teams a 3-Second Answer Engine Across Docs and Tickets",
        "poster_headline": "47 open tabs to\nanswer 1 customer.",
        "poster_accent_word": "answer 1 customer.",
        "poster_subline": "A focused internal AI copilot pulls the exact policy, order history, and reply draft in 3 seconds.",
        "comic_pill_left": "47 TABS · 8 MIN REPLY",
        "comic_pill_right": "1 SCREEN · 3 SEC DRAFT",
        "bottom_punch": "Practical AI tools teams open every morning.",
        "keywords": ["ai", "copilot", "support", "workflow", "app", "team"],
        "before_title": "Tab-Hopping Support Desk",
        "before_badge": "8 MIN PER TICKET",
        "after_nodes": ["Unified Context Fetch", "Cited Policy Check", "1-Click Human Edit", "3x Faster Replies"],
        "metrics": [
            {"label": "DRAFT SPEED", "value": "3 sec", "sub": "With exact policy citations"},
            {"label": "TICKET TIME", "value": "-62%", "sub": "Cut from 8 mins to 3 mins"},
            {"label": "HALLUCINATIONS", "value": "0", "sub": "Grounded strictly in live docs"},
        ],
        "physics_reel": {
            "mode": "zine_reel_mint",
            "comicScene": "spaghetti_bot_vs_clean_button",
            "zineTag": "SMART INTERNAL AI",
            "setupLine1": "47 open tabs to",
            "setupLine2": "answer 1 customer.",
            "accentWord": "answer 1 customer.",
            "pillLeft": "47 TABS · 8 MINS",
            "pillRight": "1 SCREEN · 3 SECS",
            "stuckStat": "HUNTING 6 DOCS",
            "twistPunch": "CUSTOMER STILL WAITING.",
            "fixLine1": "GROUNDED AI COPILOT.",
            "fixLine2": "EXACT POLICY CITATIONS.",
            "payoffBig": "-62% HANDLE TIME.",
            "payoffSub": "HUMANS IN CONTROL.",
            "bottomPunch": "Practical AI tools teams open every morning.",
            "cta": "olventech.com",
        },
        "captions": {
            "linkedin": """Support reps do not hate answering customers. They hate opening 47 tabs across Notion, billing, and old Slack threads just to verify one refund rule.

Instead of replacing humans with a robotic chatbot, we build grounded internal AI copilots that pull live order data plus exact policy citations into 1 screen in 3 seconds.

Reps click once, tweak if needed, and send. Ticket handling time dropped 62% without a single hallucinated promise.

Best AI tools make your team faster, not replaceable.""",
            "instagram": """Support teams shouldn't open 47 tabs just to answer 1 simple question.
A grounded internal AI copilot drafts cited replies in 3 seconds and cuts handle time 62% while keeping humans in charge.""",
            "facebook": """Replacing good support reps with clunky bots frustrates customers.
Giving reps a grounded internal AI copilot that pulls order history and exact policy rules in 3 seconds cuts handle time 62%.""",
            "threads": """Don't replace good support reps with a hallucinating bot.
Give them 1 grounded AI screen that pulls exact order + policy answers in 3 seconds (-62% ticket time).""",
            "x": """47 open tabs to answer 1 support ticket -> 1 grounded AI copilot screen.
3-second cited drafts, -62% handle time, humans stay in control.""",
        },
    },

    # =========================================================================
    # P3: DIRECT OLVEN TECH STUDIO OFFERS (3 stories — 15% Direct Conversion)
    # =========================================================================
    {
        "id": "z7_p3_01",
        "content_pillar": "P3_DIRECT_OFFER",
        "topic_slug": "olven-tech-skip-agency-theater-ship-in-weeks",
        "visual_archetype": "zine_coral_zine",
        "reel_mode": "zine_reel_coral",
        "comic_scene": "agency_deck_vs_live_app",
        "zine_tag": "OLVEN TECH STUDIO",
        "headline": "Skip the 12-Week Agency Discovery Deck and Ship Real AI Software",
        "poster_headline": "Zero 60-slide decks.\nWorking software fast.",
        "poster_accent_word": "Working software fast.",
        "poster_subline": "Custom AI automation, web & mobile apps, and reliable backends built by engineers who actually ship.",
        "comic_pill_left": "12-WK AGENCY THEATER",
        "comic_pill_right": "LIVE V1 IN 3-5 WEEKS",
        "bottom_punch": "Build with Olven Tech, minus the agency circus.",
        "keywords": ["olven", "custom", "ai", "web", "mobile", "software", "agency"],
        "before_title": "Slow 12-Week Agency Retainer",
        "before_badge": "60 SLIDES · 0 CODE",
        "after_nodes": ["Custom AI Agents", "Web & Mobile Apps", "Full-Stack Systems", "Live in 3-5 Weeks"],
        "metrics": [
            {"label": "FIRST LIVE V1", "value": "3-5 wks", "sub": "Working software, not slides"},
            {"label": "WHAT WE BUILD", "value": "Full-stack", "sub": "AI, web, mobile & automation"},
            {"label": "FLUFF FACTOR", "value": "0%", "sub": "Direct engineer access"},
        ],
        "physics_reel": {
            "mode": "zine_reel_coral",
            "comicScene": "agency_deck_vs_live_app",
            "zineTag": "OLVEN TECH STUDIO",
            "setupLine1": "Zero 60-slide decks.",
            "setupLine2": "Working software fast.",
            "accentWord": "Working software fast.",
            "pillLeft": "12-WK AGENCY DECKS",
            "pillRight": "LIVE V1 IN 3-5 WKS",
            "stuckStat": "WEEK 10: STILL SLIDES",
            "twistPunch": "STILL ZERO CODE.",
            "fixLine1": "DIRECT ENGINEERS.",
            "fixLine2": "AI + WEB + MOBILE.",
            "payoffBig": "SHIPPED IN WEEKS.",
            "payoffSub": "MINUS THE CIRCUS.",
            "bottomPunch": "Build with Olven Tech, minus the agency circus.",
            "cta": "contact@olventech.com",
        },
        "captions": {
            "linkedin": """Traditional dev agencies love selling you a 12-week "discovery phase" that ends with 60 glossy slides and zero working software.

At Olven Tech, you talk directly to the engineers building your product. We ship custom AI workflows, web & mobile apps, and clean full-stack systems in 3 to 5 week sprints.

No layers of account managers. No mysterious black boxes. Just clean software your team and customers love clicking.

Ready to build something real? Email us: contact@olventech.com""",
            "instagram": """Skip the 12-week agency discovery deck with 0 lines of code.
Olven Tech builds custom AI automation, web & mobile apps, and reliable backends in 3 to 5 week sprints.
contact@olventech.com""",
            "facebook": """Tired of agencies charging 12 weeks for strategy slides and delivering zero working code?
Olven Tech ships custom AI tools, web & mobile apps, and clean backend systems in 3 to 5 week sprints.
contact@olventech.com""",
            "threads": """Zero 60-slide agency theater. Direct engineers shipping custom AI tools, web & mobile apps in 3 to 5 weeks.
Build with Olven Tech: contact@olventech.com""",
            "x": """Skip the 12-week agency discovery deck.
Olven Tech ships custom AI automation, web & mobile apps, and clean backends in 3-5 weeks.
contact@olventech.com""",
        },
    },
    {
        "id": "z7_p3_02",
        "content_pillar": "P3_DIRECT_OFFER",
        "topic_slug": "olven-tech-turn-worst-workflow-into-custom-app",
        "visual_archetype": "zine_sky_blueprint",
        "reel_mode": "zine_reel_cream",
        "comic_scene": "saas_tower_vs_chill",
        "zine_tag": "CUSTOM AI & SOFTWARE",
        "headline": "Hand Us Your Worst Duct-Taped Workflow and Get One Clean App Back",
        "poster_headline": "Bring us your messiest\nworkflow. Keep your sanity.",
        "poster_accent_word": "Keep your sanity.",
        "poster_subline": "We replace chaotic spreadsheets, zaps, and manual ops with 1 custom AI app built around your business.",
        "comic_pill_left": "MESSY SHEETS + ZAPS",
        "comic_pill_right": "1 CLEAN CUSTOM APP",
        "bottom_punch": "Built to fit your team, by Olven Tech.",
        "keywords": ["olven", "workflow", "custom", "ai", "app", "automation", "software"],
        "before_title": "Manual Ops & Duct-Taped Tools",
        "before_badge": "15+ HRS/WK LOST",
        "after_nodes": ["Workflow Audit", "Custom AI App", "Clean Integrations", "Full Code Ownership"],
        "metrics": [
            {"label": "TIME BACK", "value": "15+ hrs/wk", "sub": "Per automated core workflow"},
            {"label": "OWNERSHIP", "value": "100%", "sub": "You own the code, zero rent"},
            {"label": "KICKOFF", "value": "1 call", "sub": "Clear scope & fixed sprint"},
        ],
        "physics_reel": {
            "mode": "zine_reel_cream",
            "comicScene": "saas_tower_vs_chill",
            "zineTag": "CUSTOM AI & SOFTWARE",
            "setupLine1": "Bring us your messiest",
            "setupLine2": "workflow. Keep your sanity.",
            "accentWord": "Keep your sanity.",
            "pillLeft": "SHEETS + ZAPS CHAOS",
            "pillRight": "1 CLEAN CUSTOM APP",
            "stuckStat": "15+ HRS/WK LOST",
            "twistPunch": "EVERY SINGLE WEEK.",
            "fixLine1": "1 CLEAN AI APP.",
            "fixLine2": "100% YOUR CODE.",
            "payoffBig": "15+ HRS BACK.",
            "payoffSub": "ZERO SEAT RENT.",
            "bottomPunch": "Built to fit your team, by Olven Tech.",
            "cta": "contact@olventech.com",
        },
        "captions": {
            "linkedin": """Every business has 1 workflow everyone quietly dreads: the giant spreadsheet, the 12 flaky zaps, or the manual copy-paste marathon eating 15+ hours every week.

That is our favorite thing to build at Olven Tech. We turn your messiest operational bottleneck into 1 clean custom AI web or mobile app that you own 100%, with zero per-seat rent forever.

Send us the 1 workflow you want gone: contact@olventech.com""",
            "instagram": """Got 1 messy spreadsheet or zap chain eating 15+ hours every week?
Olven Tech turns it into 1 clean custom AI app you own 100%, zero seat tax.
contact@olventech.com""",
            "facebook": """Stop paying 15+ hours a week to babysit duct-taped spreadsheets and fragile automations.
Olven Tech builds 1 clean custom AI app tailored to your team, with 100% code ownership.
contact@olventech.com""",
            "threads": """Hand Olven Tech your 1 worst spreadsheet + zap workflow eating 15+ hrs/wk.
Get back 1 clean custom AI app you own 100%.
contact@olventech.com""",
            "x": """Got 1 chaotic workflow eating 15+ hrs/wk?
Olven Tech replaces it with 1 clean custom AI app you own 100%. Zero seat rent.
contact@olventech.com""",
        },
    },
    {
        "id": "z7_p3_03",
        "content_pillar": "P3_DIRECT_OFFER",
        "topic_slug": "olven-tech-prototype-to-production-rescue",
        "visual_archetype": "zine_ink_midnight_comic",
        "reel_mode": "zine_reel_midnight",
        "comic_scene": "demo_melting_vs_shipped",
        "zine_tag": "MVP TO PRODUCTION",
        "headline": "Already Built an AI Prototype? We Turn It Into a Real Product",
        "poster_headline": "Love your AI prototype?\nLet's make it unbreakable.",
        "poster_accent_word": "make it unbreakable.",
        "poster_subline": "We harden vibe-coded demos and early MVPs into fast, secure web & mobile products ready for paying users.",
        "comic_pill_left": "FRAGILE PROTOTYPE",
        "comic_pill_right": "PRODUCTION PRODUCT",
        "bottom_punch": "From cool demo to real revenue, with Olven Tech.",
        "keywords": ["olven", "prototype", "mvp", "production", "ai", "web", "mobile"],
        "before_title": "Fragile Weekend AI Prototype",
        "before_badge": "NOT READY FOR SCALE",
        "after_nodes": ["Clean Architecture", "Real Auth & Billing", "AI Guardrails", "Ready for 10K Users"],
        "metrics": [
            {"label": "HARDEN SPRINT", "value": "2-4 wks", "sub": "Demo to paying customers"},
            {"label": "SECURITY & AUTH", "value": "100%", "sub": "No leaky API keys or bugs"},
            {"label": "READY SCALE", "value": "10K+ users", "sub": "Clean full-stack foundation"},
        ],
        "physics_reel": {
            "mode": "zine_reel_midnight",
            "comicScene": "demo_melting_vs_shipped",
            "zineTag": "MVP TO PRODUCTION",
            "setupLine1": "Love your AI prototype?",
            "setupLine2": "Let's make it unbreakable.",
            "accentWord": "make it unbreakable.",
            "pillLeft": "FRAGILE PROTOTYPE",
            "pillRight": "PRODUCTION PRODUCT",
            "stuckStat": "DEMO WORKED GREAT",
            "twistPunch": "NOW REAL USERS WANT IN.",
            "fixLine1": "REAL AUTH & BILLING.",
            "fixLine2": "CLEAN FULL-STACK.",
            "payoffBig": "10K+ READY.",
            "payoffSub": "LIVE IN 2-4 WEEKS.",
            "bottomPunch": "From cool demo to real revenue, with Olven Tech.",
            "cta": "contact@olventech.com",
        },
        "captions": {
            "linkedin": """You built an awesome AI prototype, showed it to customers, and they actually want to pay for it. Now comes the scary part: turning a fragile demo into real production software.

At Olven Tech, we take promising prototypes and harden them in 2 to 4 weeks with real auth, billing, AI guardrails, and clean web/mobile architecture ready for 10K+ users.

Keep your momentum without rewriting everything twice. Say hello: contact@olventech.com""",
            "instagram": """Customers love your AI prototype and want to pay for it?
Olven Tech hardens demos into real, secure web & mobile products in 2 to 4 weeks.
contact@olventech.com""",
            "facebook": """Turning a great AI prototype into a real product with billing, security, and zero crashes takes senior full-stack engineering.
Olven Tech gets prototypes production-ready for 10K+ users in 2 to 4 weeks.
contact@olventech.com""",
            "threads": """Built a killer AI prototype and now real customers want in?
Olven Tech turns fragile demos into rock-solid web & mobile products in 2 to 4 weeks.
contact@olventech.com""",
            "x": """Customers love your AI demo? Let's make it unbreakable.
Olven Tech hardens prototypes into real web/mobile products in 2-4 weeks.
contact@olventech.com""",
        },
    },
]
