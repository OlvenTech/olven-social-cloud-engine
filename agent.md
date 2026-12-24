# Olven Tech (`olventech.com`) — 2027 Hyper-Viral AI Content & Motion Constitution (`agent.md`)

> **Status:** ACTIVE MANDATORY SPECIFICATION FOR ALL AGENTS & RENDERERS (Olven 11.0)
> **Brand Mode:** Mixed 2027 Viral Formats (AI Cinema Mini-Doc · Live UI Drama · Editorial Visual Essay) + Snappy 2.30s Signature Swash Outro
> **Primary Objective:** Maximum 2027 organic views, watch-time, shares, comments, and inbound client authority across TikTok, YouTube Shorts, Facebook, X, Threads, Instagram, and LinkedIn.

---

## 1. Olven 11.0 — 2027 Viral Content & Visual Architecture

1. **3-Format Viral Roulette (`viral_studio_2027.py`, strictly non-repeating):**
   - **`cinema_ai_minidoc`** (*A24 × Cleo Abram × Apple Keynote*): 3 bespoke zero-text Gemini AI studio/macro keyframes (`Nano Banana 2.1` / `Gemini 3.1 Flash Image` / `Imagen` cascade, EXIF-stripped via Pillow) with smooth Ken Burns dolly/pan, frosted glass HUD contrast cards, and glowing word-by-word kinetic subtitles.
   - **`live_screen_drama`** (*2027 Founder POV Interactive Glass UI*): Animated macOS/iOS glass notification storm, live character-by-character terminal & glowing sparkline monitor, interactive Before → After split-screen flip, and debate comment pill.
   - **`editorial_visual_essay`** (*Wired × Fireship × Vox Kinetic Magazine*): High-contrast Dark Obsidian ↔ Warm Editorial Ivory polarity flips, `Instrument Serif Italic` + `Plus Jakarta Sans ExtraBold` mixed typography slams, animated accent highlight swipes, and giant hero stat monoliths.
2. **Fireship × Cleo Abram Viral Storytelling (Zero Dry Jargon):**
   - Harvests live breaking AI, robotics, startup & consumer-tech signals across **Google News AI, TechCrunch AI, The Verge AI, Reddit AI, Hacker News, and Dev.to** scored for plain-English human scale and curiosity shock.
   - Opens every Reel & poster with an instant `<1.2s` pattern-interrupt curiosity hook (never boring press-release titles), runs a crisp **4-Beat zero-dead-air voiceover arc (`~13–15s`)**, generates dedicated high-CTR `youtube_title` (`<= 85 chars + #Shorts`) and `tiktok_caption`, and closes with a debate-triggering comment prompt.
3. **Millisecond Word-Synced Kinetic Subtitles + Format-Matched Audio (`mix_reel_sfx.py`):**
   - Uses ElevenLabs `/v1/text-to-speech/{voice_id}/with-timestamps` to lock glowing 3-word kinetic caption chunks to the exact spoken millisecond.
   - Pairs format-matched background tracks (`nyc_felt_piano_mvt1`, `zine_midnight_groove_neon`, `bed_deep_urban`) deeply sidechain-ducked (`-64%`) under voice + Mixkit studio foley on every cut and UI ping.
4. **Snappy 2.30s Signature `OV Olventech` White Swash Outro (`OUTRO_DUR = 2.30s`):**
   - Preserves the exact curved Pure White Liquid Swash wipe → 128-vertex Circle-to-Infinity Morph → 660px breathing `OV Olventech` logo → `Built clean.` + green status dot `olventech.com` + voice-matched `"Olven Tech. Built clean."`, sped up cleanly to `2.30s` for peak TikTok & YouTube Shorts completion rates.
5. **4-Layout 2027 Magazine-Cover Poster Engine (`render_case_study.js`):**
   - Rotates `cinema_bleed_cover`, `editorial_split_magazine`, `floating_glass_hud`, and `high_impact_stat_cover` across 4 alternating dark/light worlds (`cinema_obsidian_cobalt`, `editorial_ivory_crimson`, `cinema_carbon_emerald`, `editorial_paper_amber`), compositing bespoke AI cinema photography with zero AI EXIF metadata.
6. **Hard Broadcast & Make.com Size Gate (`validateMetaReelsMp4`):**
   - Strictly `< 4.72 MiB` (Make.com Free Tier 5 MB ceiling), `1080×1920`, `30/1` CFR, `yuv420p` TV Rec.709, `has_b_frames=0`, `2.0s` closed GOP, `48 kHz` stereo AAC (`-14 LUFS`), zero `elst` edit lists, `+faststart`.

---

## 2. Zero-AI-Slop Quality Gate (`lint_human_quality.py`)

- Strictly blocks em-dashes (`—`), LLM clichés (`delve`, `tapestry`, `elevate`, `seamless`, `game-changer`, `unlock`, etc.), outbound URLs, hashtag stuffing, repetitive hooks, >18% 4-gram overlap, and AI generator EXIF metadata.
- Enforces 50/35/15 pillar mix (`P1_MARKET_STORY`, `P2_AI_BUILD`, `P3_DIRECT_OFFER`) and honors `config/platform_toggles.json` for 1-click pause/resume per platform.

---

## 3. LOCKED SIGNATURE COMPANY LOGO OUTRO (MANDATORY ON ALL VIDEOS FOREVER)

> **User & Founder Approved — DO NOT ALTER, SKIP, OR REDESIGN.**  
> Every Olven Tech video (both automated kinetic Reels AND Hybrid Studio #2 Founder Drop-In clips via `process_founder_dropin.py`) MUST end with this exact 4.85-second (`t = [T - 4.85s .. T]`) signature outro sequence.

### 3.1 Official Brand Logo Assets (Bundled in Repo)
- **Dark-Background Mark:** `assets/logo_white_on_black.png` (Official White-on-Black `OV Olventech` PNG).
- **Light-Background Mark (Outro Hero):** `assets/logo_black_on_white.png` (Official Black-on-White `OV Olventech` PNG).

### 3.2 Exact Visual Choreography (`outroStart = T - 4.85s`, `lt = t - (outroStart + 0.05s)`)
1. **Fluid Curved Liquid-Swash Inversion (`outroStart` to `outroStart + 0.60s`):**
   - Easing: `p = easeInOutQuart(clamp((t - outroStart) / 0.60))`
   - Background freezes the final frame of Act 3 while a **Pure White (`#FFFFFF`)** organic curved ribbon sweeps upward from bottom-left to top-right:
     - `frontY = lerp(H + 340, -340, p)`
     - Clip path: `moveTo(0, H + 40)` → `lineTo(0, frontY + 140)` → `bezierCurveTo(W * 0.32, frontY - 190, W * 0.68, frontY + 230, W, frontY - 120)` → `lineTo(W, H + 40)` → `closePath()`
   - Razor-crisp crest highlight stroked along the exact Bézier curve: `strokeStyle = '#D4D4D4'`, `lineWidth = 6` + subtle velocity motion-blur crest trail.
2. **Subtle Monochrome Breathing Studio Halo (`lt >= 0.35s`):**
   - Center: `(cx = W / 2, cy = H * 0.44)`
   - 3 concentric expanding circles (`k = 1..3`) with radial phase delay:
     - `rp = easeOutCubic(clamp((lt - 0.35 - k * 0.12) / 0.85))`
     - `r = (210 + k * 78) * rp * (1 + 0.03 * Math.sin(t * 2.6 - k * 0.6))`
     - Stroke: `rgba(0, 0, 0, 0.09 - k * 0.022)`, `lineWidth = 1.5`.
3. **Circle → Continuous Infinity-Loop Ribbon Morph (`lt = 0.00s – 1.35s`):**
   - 128-vertex morph from `sampleCircle(152)` → `sampleInfinityRibbon(240, 150)` (`denom = 1 + sin²(a)`, `x = rx * cos(a) / denom`, `y = ry * sin(a) * cos(a) / denom * 1.9`).
   - Drawn centered at `(W / 2, H * 0.44)` with `scale = 1.05 * (1 + 0.024 * sin(t * 2.6))`, `stroke = '#000000'`, `lineWidth = 18`.
   - Smoothly fades out (`loopFade = 1 - clamp((lt - 0.90) / 0.45)`) directly as the official logo resolves in its place.
4. **Official Black-on-White `OV Olventech` Breathing Logo Reveal (`lt >= 0.85s`):**
   - `logoIn = easeOutCubic(clamp((lt - 0.85) / 0.55))`
   - `targetW = 660` (on `1080px` width; `61.1%` of canvas width), aspect ratio strictly preserved.
   - Smooth settle + organic breathing: `scale = lerp(0.92, 1.0, logoIn) * (1 + 0.024 * Math.sin(t * 2.6))`, centered at `(W / 2, H * 0.44)`.
5. **Swiss 2-Word Brand Tagline (`lt >= 1.25s`):**
   - Baseline-masked upward reveal (`drawMaskedWord`):
     - Default locked close: **`Built clean.`**
     - Position: `(W / 2, 1340)` on `1080×1920`, font: `800 84px "Plus Jakarta Sans", sans-serif`, color: `#000000`.
6. **Living Signal Green Status Dot + Domain (`lt >= 1.65s`):**
   - `ctaIn = easeOutCubic(clamp((lt - 1.65) / 0.50))`, baseline `dy = 1465`.
   - Breathing Signal Green `#00C853` dot at `x = W / 2 - 126`: outer halo radius `14 * (1 + 0.35 * |sin(t * 3.8)|)` (`rgba(0, 200, 83, 0.20)`), solid core radius `7` (`#00C853`).
   - Domain `olventech.com` at `x = W / 2 - 100`, font: `600 28px "IBM Plex Mono", monospace`, color `#333333`.

### 3.3 Audio & Voiceover Standard (ElevenLabs VO + 100% Authentic Studio Foley SFX)
- **Zero Synthetic Numpy Beeps:** Never use synthesized sine/noise beeps. All sound effects MUST be authentic studio-recorded royalty-free foley assets bundled in `assets/sfx/` (`msg_pop`, `clock_tick`, `deep_heartbeat`, `ui_select`, `ui_click`, `whoosh_morph`, `whoosh_swash`, `air_swash`, `booked_chime`, `crystal_chime`, `logo_reveal`, `bed_deep_urban`).
- **Voiceover Engine:** ElevenLabs TTS API (`eleven_multilingual_v2`, default studio brand voice: **Kristen — Upbeat social media influencer**, `voice_id = XZUXLIpE3dqJ9aCZUj2R`, `stability: 0.45`, `similarity_boost: 0.80`, `style: 0.28`).
  - **Security:** Always read API key from `ELEVENLABS_API_KEY` environment variable / GitHub Actions Secret. **NEVER commit or hardcode raw API keys in git.**
  - Generate per-Act stitched clips using `previous_text` / `next_text` for natural commercial cadence, synthesize & cache voice-matched `assets/sfx/vo_outro_<voice_id>.mp3` for Act 4 so all 4 acts share Kristen's voice seamlessly, measure trimmed speech windows via `ffprobe`, and dynamically lock visual Act timings directly to the spoken beats.
  - Mix with **voice-aware sidechain ducking** (`42%` SFX duck, **`62%` BG music bed duck** with lowered bed `gain = 0.072`, bed cut cleanly to silence before `outroStart`) and broadcast mastering (`highpass=f=65, loudnorm=I=-14:TP=-1.0:LRA=9`, **`48 kHz` stereo AAC**).
- **Locked Signature Outro Audio (`outroStart = T - 4.85s`):**
  - `outroStart - 0.03s`: Authentic `whoosh_swash.mp3` synced to the curved white swash wipe.
  - `outroStart + 0.27s`: Warm `deep_heartbeat.mp3` landing pulse as white fills the frame.
  - `outroStart + 0.60s`: Crystalline `logo_reveal.mp3` + soft `crystal_chime.mp3` as the infinity loop resolves into the official 660px `OV Olventech` mark.
  - `outroStart + 1.30s`: Voice-matched ElevenLabs VO brand sign-off (**Kristen**, `assets/sfx/vo_outro_XZUXLIpE3dqJ9aCZUj2R.mp3`): **"Olven Tech. Built clean."** synced exactly with the `Built clean.` reveal.
  - `outroStart + 1.90s`: Subtle `ui_click.mp3` as the living Signal Green dot & `olventech.com` lock in.

### 3.4 Mandatory Meta / Instagram Reels MP4 Encoding Contract (Zero Loop/Glitch Gate)
To guarantee Instagram Reels, Facebook Reels, LinkedIn, and X transcoders NEVER glitch, stutter, or loop the opening 2 seconds:
- **Exact Pixel & Color Format:** `pix_fmt=yuv420p` (`color_range=tv`, `bt709/bt709/bt709`, `setsar=1`, `-map_metadata -1`) via `-vf "scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p,setsar=1"`. **NEVER** emit `yuvj420p` (`pc` range) or embedded Chromium `ICC Profile` side data.
- **Strict 2.000s Closed GOP & Exact 30/1 CFR:** `-bf 0 -g 60 -keyint_min 60 -sc_threshold 0 -flags +cgop -x264-params "open-gop=0:scenecut=0:keyint=60:min-keyint=60:bframes=0" -fps_mode cfr -r 30 -video_track_timescale 15360` (`r_frame_rate == avg_frame_rate == 30/1`).
- **Zero MP4 Edit Lists (`elst`) & Exact Matching A/V Duration:** Encode audio from lossless 48 kHz WAV directly in the final mux with `-c:a aac -profile:a aac_low -b:a 192k -ar 48000 -ac 2 -af "apad,atrim=0:<exactDur>,asetpts=(N+1024)/SR/TB" -t <exactDur> -use_editlist 0 -movflags +faststart`.
- **Hard Automated Build Gate:** `validateMetaReelsMp4()` inside `render_video.js` automatically runs `ffprobe` + binary MP4 atom inspection on every render and blocks the build if any single invariant fails.

---

## 4. High-Retention, Client-Generating Topic Bank (Ban Boring Enterprise Slop!)

### BANNED BORING TOPICS (Never Generate)
- Dry back-office/enterprise jargon that kills scroll retention: *"11 SaaS tools"*, *"Stripe-to-NetSuite CSV reconciliation"*, *"ERP deadlocks"*, *"Q4 compliance workflows"*, *"API rate-limit telemetry"*, *"enterprise middleware orchestration"*.

### APPROVED HIGH-RETENTION VIRAL TOPIC PILLARS (Proven on IG Reels & LinkedIn)
Focus on **visceral customer-facing pains, instant speed contrasts, lost money/leads, and relatable AI realities** that make business owners, startup founders, agencies, clinics, and e-com operators stop, save, share to their team, and DM Olven Tech:

1. **Speed-to-Lead / Instant AI Reply (10× Conversion Multiplier)**
   - Hook: `Wait 15 mins? Lose the lead.` / `Reply in 60s. Close 10× more.`
   - Visual: Incoming Lead Chat Bubble + Red Spinning Stopwatch → Decay Bar (`<1m: 10×` vs `24h: -90%`) → Morph into Blue AI Core → Green Booked Checkmark in `12s`.
2. **The 3-Second Slow App / Website Conversion Killer**
   - Hook: `Slow apps kill half your sales.` / `3 seconds = 53% gone.`
   - Visual: Stalling Signal Red Loading Ring (`3.0s · -53%`) vs Instant Electric Blue/Green Bolt (`0.4s`).
3. **The 2 AM AI Sales Rep (24/7 Booking While You Sleep)**
   - Hook: `You sleep at 2 AM. Your AI shouldn't.`
   - Visual: Minimalist Crescent Moon (`2:14 AM`) + dark sleeping bar vs Breathing Blue AI Core + 3 Signal Green booked checkmarks.
4. **The Missed Call / Ghosted DM Revenue Leak**
   - Hook: `1 missed call = $1,200 gone.` / `85% never call back.`
   - Visual: Ringing phone silhouette dropping into Signal Red Missed Call → Morphs into instant AI Text-Back booking the client in `8s`.
5. **Vibe-Coded AI Demos vs. Real Production Engineering (High-Debate LinkedIn/IG Magnet)**
   - Hook: `10 mins to demo. Crashes at user #1.`
   - Visual: Slick green demo badge instantly cracking in Signal Red under 50 concurrent user dots → Morphs into engineered Blue/Green multi-lane core handling `10,000+`.
6. **Checkout & Onboarding Friction (Stripe / Linear Aesthetic)**
   - Hook: `5 steps = 70% quit. 1 tap = paid.`
   - Visual: 5 monochrome step boxes shedding user dots at each step (Signal Red) → Collapses via morph into 1 crisp Signal Green tap circle.
7. **The Follow-Up Rule (80% of Sales Happen After Touch #5)**
   - Hook: `Humans stop at 2. Sales happen at 5.`
   - Visual: 5 step nodes — gray dots fading out after node 2 (`Red X`), then Blue AI pulse completing all 5 nodes cleanly to Signal Green Deal Won.
8. **6-Month Agency Bloated Timeline vs. 3-Week Shipped AI Product**
   - Hook: `6 months of meetings. Or 3 weeks to live.`
   - Visual: Endless gray calendar loop stalling in Red vs crisp 3-block monochrome sprint hitting Green Live dot.

---

## 5. Hybrid Studio (#2) Production Workflow

To combine ultra-clean brand consistency with human founder trust (highest inbound client conversion):

- **Lane A — Automated Pure Monochrome Kinetic Studio (4× / week):**
  - Renders 14.0s Kinetic Symbol-Morphing Reels (`1080×1920`, ending with the Locked Signature Outro) + Monochrome Swiss Static Posters (`1080×1350` IG/LinkedIn + `1920×1080` X) from the High-Retention Topic Bank.
  - Strictly alternates Pure Black (`#000000`) → Pure White (`#FFFFFF`) → Architectural Light Gray (`#F2F2F2`) across the Instagram grid for gallery-grade visual rhythm.
- **Lane B — Google Drive Founder Drop-In Lane (1–2× / week):**
  - Founders drop raw 15–35s talking-head clips, live product screen recordings, or real client wins into a dedicated Drive folder (`Posts By Day/Founder_DropIn/`).
  - The pipeline automatically normalizes audio, trims dead silence, burns high-contrast Swiss monochrome captions (`Plus Jakarta Sans`), and **appends the exact 4.85s Locked Signature `OV Olventech` Swash Outro** before staging to Make.com / Drive queues.
