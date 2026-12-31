# Olven Tech social cloud engine

## Scheduled Shorts

The four daily waves run through `run_cloud_wave.py`. The first wave selects Order 208 once. Its original keyframes, audio, word timings and shot list live in `cinema/order208`. Subsequent waves use the software story generator. The scheduler commits the used topics, portrait IDs, shot IDs and motion strip hashes in `state/cinema_history.json`.

- `cinema_pipeline.py` assembles six beats into a 45–90 second film with word highlights. `cinema/render.cjs` interpolates within each shot, then draws captions and the 60-frame logo outro at 20 fps.
- The 1080×1920 master stays on the runner. Direct uploads verify its hash. URL delivery and publish-only reruns use a compact 30 fps transcode below 4.72 MiB.
- For a bespoke episode, place an original set of PNGs in `cinema/<story slug>/`. The renderer expects 1086×1448 sheets in a 4 by 3 grid. Supply `blink`, `compare`, `turn` and `offer` as twelve-frame performances, and `macro` and `story` as four inserts per beat for the first and last three beats respectively. Include a `face.png` reference. The first episode has a custom shot list.
- Without bespoke sheets, `cinema_art.py` uses the existing footage service, a still portrait from the 100-person cast, and photographic inserts. The 1,000 shot configurations vary subject, crop and exposure. Underlying photos and footage may recur. The cast retires after 100 selections. The library does not synthesize facial performances or call a paid image API.
- Scheduled narration prefers ElevenLabs Brittney and can fall back to Ava. Silent drafts cannot be staged. A working script provider is needed once the original reserve stories run out.

Run `python -m unittest discover` for local checks. To rebuild the approved master and delivery copy without changing the queue, run `python -m studio.preview /tmp/olven-preview` with a new directory.

## Earlier production tools

1. **Zero-AI-Slop Bespoke Per-Post Monochrome Swiss Posters (`live_content_generator.py` + `render_case_study.js`):**
   - Strictly alternates Dark ↔ Light Pure Monochrome worlds (`#000000`, `#FFFFFF`, `#111111`, `#F2F2F2`) with surgical bright Red (`#FF2424`), Blue (`#0057FF`), and Green (`#00C853`) highlights.
   - Stage 3 Bespoke SVG Art Director crafts unique topic-specific monochrome vector art for every post across 6 non-repeating Swiss poster layouts (`editorial_bottom_hero`, `editorial_top_headline`, `swiss_split_column`, `framed_specimen`, `metric_monolith`, `band_contrast`), rendering `instagram.png` (`1080×1350`), `linkedin.png` (`1200×1200`), `facebook.png` (`1620×1080`), and `x.png` (`1920×1080`).
2. **Hybrid Studio #2 — Founder Drop-In Lane (`process_founder_dropin.py`):**
   - Normalizes any raw founder camera clip or live product screen recording to `1080×1920 @ 30fps` (`-14 LUFS`) and seamlessly appends the exact **LOCKED 4.85s `OV Olventech` Swash Outro**:
     ```bash
     python3 process_founder_dropin.py raw_clip.mp4 final_reel.mp4 --mode fit   # screen recordings
     python3 process_founder_dropin.py raw_clip.mp4 final_reel.mp4 --mode crop  # vertical talking-head
     ```

---

## GitHub Repository Secrets

| Secret Name | Purpose |
|---|---|
| `ELEVENLABS_API_KEY` | Scheduled narration with Brittney (`kPzsL2i3teMYv0FxEYQ6`) |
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

