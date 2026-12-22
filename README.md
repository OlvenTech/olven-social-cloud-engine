# Olven Tech 10.4 — Bespoke Per-Post Pure Monochrome Director's Cut & Hybrid Studio Cloud Engine

Autonomous social media studio powering Olven Tech (`olventech.com`) across **Instagram, LinkedIn, Facebook, X, and Threads** via GitHub Actions (`.github/workflows/olven-1hr-pre-peak.yml`) + Make.com (`Scenario 8619522`).

See [`agent.md`](agent.md) for the locked Creative Constitution, Monochrome Color Grammar, Stage 3 Bespoke Monochrome SVG Art Director, ElevenLabs Kristen VO standard, and mandatory 4.85s Signature Company Logo Outro.

---

## Core Architecture (Olven 10.4)

1. **Zero-AI-Slop Bespoke Per-Post Monochrome Swiss Posters (`live_content_generator.py` + `render_case_study.js`):**
   - Strictly alternates Dark ↔ Light Pure Monochrome worlds (`#000000`, `#FFFFFF`, `#111111`, `#F2F2F2`) with surgical bright Red (`#FF2424`), Blue (`#0057FF`), and Green (`#00C853`) highlights.
   - Stage 3 Bespoke SVG Art Director crafts unique topic-specific monochrome vector art for every post across 6 non-repeating Swiss poster layouts (`editorial_bottom_hero`, `editorial_top_headline`, `swiss_split_column`, `framed_specimen`, `metric_monolith`, `band_contrast`), rendering `instagram.png` (`1080×1350`), `linkedin.png` (`1200×1200`), `facebook.png` (`1620×1080`), and `x.png` (`1920×1080`).
2. **Director's Cut Kinetic Reels (`render_video.js` + `mix_reel_sfx.py`):**
   - **Bespoke Animated Acts 1–3 + Multi-Engine Variety:** Topic-specific animated SVGs (`data-anim` motion hooks) + rotating Act 1 scenes, 6 Act 2 Proof paradigms, 6 Act 3 Solution paradigms, and 4 physical match-cuts (`diagonal_shutter`, `vertical_curtain`, `horizontal_slide`, `radial_iris`).
   - **Living camera physics:** Subtle tension push-in, damped-spring 3-frame micro-recoil, directional motion-blur trails, voice-locked live counters, and fine 35mm monochrome micro-grain.
   - **Studio Commercial Audio (`48 kHz` AAC, `-14 LUFS`):** ElevenLabs TTS (`Kristen - Upbeat social media influencer`, Voice ID `XZUXLIpE3dqJ9aCZUj2R`, `eleven_multilingual_v2`) dynamically timed across all 4 Acts (including voice-matched Act 4 outro) + bundled authentic royalty-free Mixkit studio foley (`assets/sfx/`) + restrained low-passed minimalist pulse bed (`-6 dB` lowered + `62%` voice sidechain ducking) cutting cleanly to pure air right before the **LOCKED 4.85s Signature `OV Olventech` White Swash Outro**.
3. **Hybrid Studio #2 — Founder Drop-In Lane (`process_founder_dropin.py`):**
   - Normalizes any raw founder camera clip or live product screen recording to `1080×1920 @ 30fps` (`-14 LUFS`) and seamlessly appends the exact **LOCKED 4.85s `OV Olventech` Swash Outro**:
     ```bash
     python3 process_founder_dropin.py raw_clip.mp4 final_reel.mp4 --mode fit   # screen recordings
     python3 process_founder_dropin.py raw_clip.mp4 final_reel.mp4 --mode crop  # vertical talking-head
     ```

---

## GitHub Repository Secrets

| Secret Name | Purpose |
|---|---|
| `ELEVENLABS_API_KEY` | Generates natural per-Act studio voiceovers (`Kristen · XZUXLIpE3dqJ9aCZUj2R · eleven_multilingual_v2`) |
| `GEMINI_API_KEY` | Live R&D, copywriting & bespoke per-post monochrome SVG art (`gemini-4-hydrogen` / `gemini-3.8-flash` / `gemini-3.6-flash` / `gemini-3.5-flash-lite`) |
| `BUFFER_API_TOKEN` | Publishes X (`@olventech`), Threads (`@olven_tech`), and auto-discovered TikTok / YouTube Shorts directly from GitHub Actions (`0` Make.com ops!) |
| `BUFFER_YOUTUBE_API_TOKEN` | *(Optional)* 2nd free Buffer account API key for dedicated YouTube Shorts (keeps both Buffer accounts 100% Free with `0` Make ops) |
| `LINKEDIN_WEBHOOK_URL` | Publishes LinkedIn native video/image directly from GitHub Actions with local base64 encoding |
| `MAKE_PUBLISH_WEBHOOK_URL` | Ultra-Lean Make.com Custom Webhook (`6` ops/wave for Facebook + Instagram + Slack `#socials` — stays permanently under Make's 1,000 op/mo Free plan) |
| `MAKE_API_TOKEN` | Legacy Make.com token (no longer needed once Ultra-Lean Webhook mode is active) |

---

## Pause / Resume Individual Platforms (1-Click Toggle)

Auto-posting for each platform is controlled by [`config/platform_toggles.json`](config/platform_toggles.json). Assets continue to render normally so re-enabling any paused platform takes effect immediately on the very next scheduled wave.

- **1-Click GitHub Actions Toggle:** Open **Actions → Olven Tech — Pause / Resume Platforms (1-Click Toggle) → Run workflow**:
  - Pick **`enable_all_7`** to re-enable all 7 platforms immediately.
  - Pick **`pause_linkedin_and_instagram`** to pause LinkedIn & Instagram for manual posting while keeping Facebook, X, Threads, TikTok, and YouTube Shorts running automatically.
  - Or leave **`custom`** and flip any individual platform (`keep` / `enable` / `pause`).
- **Direct File Edit:** Edit [`config/platform_toggles.json`](config/platform_toggles.json) on GitHub and change any `false` back to `true`.

