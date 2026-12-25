# Olven Tech (`olventech.com`) — Human Craft & Visual Storytelling Constitution (`agent.md`)

> **Status:** ACTIVE MANDATORY SPECIFICATION FOR ALL AGENTS & RENDERERS (Olven Tech 12.0)
> **Design Standard:** Stripe Press × Linear × 37signals × Vox Visual Essays
> **Primary Objective:** Earn genuine human trust, saves, thoughtful replies, and inbound software-client conversations across Facebook, X, Threads, TikTok, YouTube Shorts, Instagram, and LinkedIn (honoring `config/platform_toggles.json`).

---

## 1. Olven 12.0 — Human Craft Architecture (`human_craft_studio.py`)

### 1.1 Anti-Tabloid Signal Curator + Founder Story Priority Queue
- **Real Founder Stories First (`config/founder_stories.json`):** Any wave checks `config/founder_stories.json` for entries with `"status": "ready"`. When a founder or co-founder drops a real studio observation, client lesson, or product story, Olven 12.0 prioritizes it over external feeds and automatically marks it `"used"` after rendering.
- **Anti-Tabloid Signal Gate:** External feeds (Hacker News, Lobsters, Dev.to, Martin Fowler, Stripe, Linear, Pragmatic Engineer) are scored strictly for **human software craft, UX empathy, product clarity, and architectural durability**. Tabloid AI gossip (`wedding`, `opera`, `polyamorous`, `cyberattack`, `shocking`, `obsolete`, `replaced`, clickbait) is hard-blocked before reaching the writer.
- **4 Human Trust Pillars:** `CLIENT_REALITY` (real software & operations empathy), `VISUAL_BLUEPRINT` (clear system & UI thinking), `HUMAN_LENS` (calm perspective on AI & builders), `STUDIO_PHILOSOPHY` (honest engineering craft & long-term software standards).

### 1.2 Three Tactile, Story-Bound Editorial Formats (Zero Abstract Neon Shapes / Zero AI-Slop Cartoons)
1. **`craft_ui_teardown` (Real Software UI Anatomy):**
   - Renders realistic, authentic **Before → After** product screens (tables, workflows, alerts, approval queues) with terracotta designer margin callouts explaining the exact human friction and how thoughtful product engineering calms it.
2. **`visual_mental_model` (Stripe Press × Vox Story-Bound Diagrams):**
   - Rotates 6 conceptual diagrams directly mapped to the essay's mechanism: `comparison_split`, `funnel_clarity`, `loop_vs_line`, `iceberg_depth`, `matrix_2x2`, and `timeline_evolution` — progressively drawn beat-by-beat in Reels and framed like editorial plates on posters.
3. **`founder_field_note` (Collectible Studio Notebook Spread):**
   - Archival linen/charcoal editorial field card featuring a hand-drawn ink underline, a candid first-person founder pull-quote, and 3 concrete, saveable practical builder rules (`01`, `02`, `03`).

### 1.3 Four Warm Archival Alternating Light ↔ Dark Worlds
- `archival_linen` (Light `#F6F2EA` · Terracotta `#C2412D`)
- `studio_charcoal` (Dark `#141518` · Warm Ochre `#D99138`)
- `sage_monograph` (Light `#EFECE4` · Botanical Forest `#1F5E4B`)
- `midnight_espresso` (Dark `#171412` · Editorial Cobalt `#5A8EE6`)

### 1.4 Zero "AI Bot" Chrome & A24/Vox Editorial Subtitles
- **Strictly Banned UI Tropes:** Stories progress segments, blinking recording dots, fake animated audio waveforms, ALL-CAPS glowing neon subtitle boxes, pulsing `"COMMENT:"` engagement-bait pills, and generic geometric orbs/polygons.
- **Editorial Subtitles:** Calm sentence-case captions on a soft warm floating card, gently emphasizing the spoken word in the world's accent ink with a refined 3px underline, synced to exact ElevenLabs character/word timestamps.

### 1.5 Warm Acoustic Audio & Snappy 2.30s Signature White Swash Outro
- **Voiceover (`mix_reel_sfx.py`):** ElevenLabs warm conversational studio voice (`stability: 0.62`, `similarity_boost: 0.80`, `style: 0.10`) with natural `0.24–0.30s` breathing pauses between beats.
- **Music Beds:** Exclusively warm acoustic felt piano and Rhodes coffee jazz (`nyc_felt_piano_mvt1..3`, `zine_lofi_rhodes_coffee`, `zine_bossa_studio_wink`), gently sidechain-ducked under voice and faded cleanly before the outro.
- **Signature 2.30s `OV Olventech` White Swash Outro (`OUTRO_DUR = 2.30s`):** Preserves the exact Pure White curved liquid swash wipe → Circle-to-Infinity ribbon morph → breathing 660px `OV Olventech` logo (`assets/logo_black_on_white.png`) → `Built clean.` → Signal Green dot + `olventech.com` + voice-matched `"Olven Tech. Built clean."`.

---

## 2. Hard Human Authenticity Gate (`lint_human_quality.py`)

- Blocks em-dashes (`—`), LLM clichés (`delve`, `tapestry`, `seamless`, `game-changer`, `elevate`, `unlock`, etc.), tabloid clickbait (`here is how`, `100% secured`, `comment below`, `wedding`, `obsolete`), unverifiable hype claims, outbound URLs, feed hashtag spam (`<= 1`, banning `#Shorts`/`#TechNews`/`#Viral`), `contact@olventech.com` sales spam on trust pillars, repetitive hooks, and >18% 4-gram overlap.
- Validates every rendered MP4 against the Make.com & Meta Reels broadcast contract (`< 4.5 MiB` target / `< 4.72 MiB` hard ceiling, `1080×1920`, `30/1` CFR, `yuv420p` TV Rec.709, `has_b_frames=0`, `2.0s` closed GOP, `48 kHz` stereo AAC `-14 LUFS`, zero `elst`, `+faststart`).

---

## 3. Operational Controls

- **Per-Platform Toggle:** `config/platform_toggles.json` allows instant 1-line pause/resume of any platform without touching workflows or credentials.
- **Founder Story Override:** Add real studio stories to `config/founder_stories.json` with `"status": "ready"` to have the very next automated wave feature authentic first-hand company craft.
