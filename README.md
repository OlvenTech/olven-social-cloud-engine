# Olven Tech 10.3 — Pure Monochrome Director's Cut & Hybrid Studio Cloud Engine

Autonomous social media studio powering Olven Tech (`olventech.com`) across **Instagram, LinkedIn, Facebook, X, and Threads** via GitHub Actions (`.github/workflows/olven-1hr-pre-peak.yml`) + Make.com (`Scenario 8619522`).

See [`agent.md`](agent.md) for the locked Creative Constitution, Monochrome Color Grammar, High-Retention Topic Bank, ElevenLabs VO standard, and mandatory 4.85s Signature Company Logo Outro.

---

## Core Architecture (Olven 10.3)

1. **Zero-AI-Slop Pure Monochrome Swiss Posters (`render_case_study.js`):**
   - Strictly alternates Dark ↔ Light Pure Monochrome worlds (`#000000`, `#FFFFFF`, `#111111`, `#F2F2F2`) with surgical bright Red (`#FF2424`), Blue (`#0057FF`), and Green (`#00C853`) highlights.
   - 6 universally recognizable iconic visual templates (`chat_stopwatch`, `spinner_bolt`, `moon_bookings`, `missed_call`, `demo_crack`, `five_steps`) passing `<1s` comprehension across `instagram.png` (`1080×1350`), `linkedin.png` (`1200×1200`), `facebook.png` (`1620×1080`), and `x.png` (`1920×1080`).
2. **Director's Cut Kinetic Reels (`render_video.js` + `mix_reel_sfx.py`):**
   - **Zero opacity crossfades:** Diagonal Polarity Shutter Whip (`#000` → `#F2F2F2`) + Physical Radial Iris Match-Cut straight into 128-vertex liquid AI Spark morphing.
   - **Living camera physics:** Subtle tension push-in, damped-spring 3-frame micro-recoil, directional motion-blur trails, voice-locked live counters, and fine 35mm monochrome micro-grain.
   - **Studio Commercial Audio (`48 kHz` AAC, `-14 LUFS`):** ElevenLabs TTS (`Eric`, `eleven_multilingual_v2`) dynamically timed per Act + bundled authentic royalty-free Mixkit studio foley (`assets/sfx/`) + restrained low-passed minimalist pulse bed (`-6 dB` lowered + `62%` voice sidechain ducking) cutting cleanly to pure air right before the **LOCKED 4.85s Signature `OV Olventech` White Swash Outro**.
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
| `ELEVENLABS_API_KEY` | Generates natural per-Act studio voiceovers (`Eric · eleven_multilingual_v2`) |
| `GEMINI_API_KEY` | Live R&D & never-repeating high-retention topic copywriting (falls back cleanly to `olven10_mono_library.py`) |
| `MAKE_API_TOKEN` | Make.com integration |
