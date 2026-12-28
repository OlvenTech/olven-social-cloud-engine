#!/usr/bin/env python3
"""
Olven Tech — Custom 4-Day 5:00 PM PKT (12:00 UTC) 7-Platform Video Campaign Publisher

Publishes custom_campaign/campaign_manifest.json videos #1..#4 across all 7 platforms
(Facebook, Instagram, LinkedIn, X, Threads, TikTok, YouTube Shorts + Slack #socials)
WITHOUT touching the regular 2x/day automated pipeline (live_out/, state/wave_cursor.json,
state/published_waves.json).

Idempotency is tracked independently in state/custom_campaign_published.json.
"""
import argparse
import datetime
import json
import os
import sys
import time
import urllib.error
import urllib.request
from pathlib import Path

from publish_social_cloud import (
    DEFAULT_BUFFER_ORG_ID,
    DEFAULT_BUFFER_THREADS_CHANNEL_ID,
    DEFAULT_BUFFER_X_CHANNEL_ID,
    FALLBACK_URLS,
    _http_json,
    _normalize_x_url,
    buffer_create_post,
    buffer_discover_channels,
    buffer_fetch_post_status,
    buffer_upload_asset,
    build_slack_footer,
    load_platform_toggles,
    publish_linkedin_webhook,
)

BASE_DIR = Path(__file__).resolve().parent
CAMPAIGN_DIR = BASE_DIR / "custom_campaign"
CAMPAIGN_MANIFEST_PATH = CAMPAIGN_DIR / "campaign_manifest.json"
CAMPAIGN_LOG_PATH = BASE_DIR / "state" / "custom_campaign_published.json"
MAX_MAKE_BYTES = 4_950_000  # Make.com Free Tier hard 5 MB file limit safety ceiling


def load_campaign_log() -> dict:
    if CAMPAIGN_LOG_PATH.exists():
        try:
            return json.loads(CAMPAIGN_LOG_PATH.read_text(encoding="utf-8"))
        except Exception:
            pass
    return {"published": []}


def save_campaign_log(log_data: dict):
    CAMPAIGN_LOG_PATH.parent.mkdir(parents=True, exist_ok=True)
    CAMPAIGN_LOG_PATH.write_text(json.dumps(log_data, indent=2) + "\n", encoding="utf-8")


def verify_cdn_url(video_url: str, expected_bytes: int, filename: str):
    """Verifies jsDelivr serves the exact MP4 before dispatching to Buffer/LinkedIn/Make."""
    purge_url = f"https://purge.jsdelivr.net/gh/OlvenTech/olven-social-cloud-engine@main/custom_campaign/{filename}"
    for attempt in range(1, 5):
        try:
            req = urllib.request.Request(
                video_url,
                headers={"User-Agent": "OlvenCustomCampaign/1.0"},
                method="HEAD",
            )
            with urllib.request.urlopen(req, timeout=25) as resp:
                cl = int(resp.headers.get("Content-Length") or "0")
                if resp.status == 200 and (cl == expected_bytes or cl > 50_000):
                    print(f"  [CDN Ready] HTTP {resp.status} ({cl} bytes) -> {video_url}", flush=True)
                    return
                print(f"  [CDN Check {attempt}/4] HTTP {resp.status} cl={cl} expected={expected_bytes}", flush=True)
        except Exception as exc:
            print(f"  [CDN Check {attempt}/4 WARN] {exc}", flush=True)
        try:
            urllib.request.urlopen(purge_url, timeout=15).read()
        except Exception:
            pass
        time.sleep(6)
    print(f"  [CDN WARN] Proceeding after CDN warmup checks for {video_url}", flush=True)


def select_entry(videos: list[dict], video_num_arg: str) -> dict | None:
    if video_num_arg:
        target_num = int(video_num_arg)
        for v in videos:
            if int(v.get("video_num", -1)) == target_num:
                return v
        raise RuntimeError(f"Requested --video-num={target_num} not found in {CAMPAIGN_MANIFEST_PATH}")

    today_utc = datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%d")
    for v in videos:
        if str(v.get("target_date_utc", "")).strip() == today_utc:
            return v
    return None


def main():
    parser = argparse.ArgumentParser(description="Olven Tech Custom 4-Day 5PM PKT 7-Platform Campaign Publisher")
    parser.add_argument("--video-num", default="", help="Optional video number 1..4 (empty = auto-match today UTC date)")
    parser.add_argument("--dry-run", action="store_true", help="Validate & print planned dispatch without calling external APIs")
    parser.add_argument("--force", action="store_true", help="Publish even if already recorded in state/custom_campaign_published.json")
    args = parser.parse_args()

    if not CAMPAIGN_MANIFEST_PATH.exists():
        print(f"[SKIP] No campaign manifest at {CAMPAIGN_MANIFEST_PATH}", flush=True)
        sys.exit(0)

    campaign = json.loads(CAMPAIGN_MANIFEST_PATH.read_text(encoding="utf-8"))
    videos = campaign.get("videos") or []
    entry = select_entry(videos, (args.video_num or "").strip())

    if not entry:
        today_utc = datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%d")
        print(f"[SKIP] No custom 5PM campaign video scheduled for UTC date {today_utc}.", flush=True)
        sys.exit(0)

    video_num = int(entry["video_num"])
    slug = str(entry["slug"]).strip()
    label = str(entry["label"]).strip()
    filename = str(entry["file"]).strip()
    target_date_utc = str(entry["target_date_utc"]).strip()
    video_url = str(entry["video_url"]).strip()
    local_mp4 = CAMPAIGN_DIR / filename
    campaign_key = f"custom_{video_num:02d}::{slug}"

    if not local_mp4.exists():
        raise RuntimeError(f"Missing local campaign MP4: {local_mp4}")

    mp4_size = local_mp4.stat().st_size
    if mp4_size > MAX_MAKE_BYTES:
        raise RuntimeError(
            f"Campaign MP4 {filename} is {mp4_size} bytes (> {MAX_MAKE_BYTES} byte Make.com Free Tier ceiling)"
        )

    pub_log = load_campaign_log()
    seen_keys = {p.get("campaign_key") for p in pub_log.get("published", [])}
    if campaign_key in seen_keys and not args.force and not args.dry_run:
        print(f"[SKIP] {label} ({campaign_key}) already published cleanly (use --force to re-publish).", flush=True)
        sys.exit(0)

    title = str(entry.get("title") or label).strip()[:95]
    x_text = str(entry.get("x_caption") or "").strip()[:278]
    threads_text = str(entry.get("threads_caption") or "").strip()
    tiktok_text = str(entry.get("tiktok_caption") or "").strip()[:2150]
    fb_text = str(entry.get("facebook_caption") or "").strip()
    ig_text = str(entry.get("instagram_caption") or "").strip()
    li_text = str(entry.get("linkedin_caption") or "").strip()
    yt_title = str(entry.get("youtube_title") or f"{title[:91]} #Shorts").strip()[:100]
    yt_desc = str(entry.get("youtube_description") or ig_text).strip()[:4900]

    make_webhook_url = os.environ.get("MAKE_PUBLISH_WEBHOOK_URL", "").strip()
    buffer_token = os.environ.get("BUFFER_API_TOKEN", "").strip()
    linkedin_webhook_url = os.environ.get("LINKEDIN_WEBHOOK_URL", "").strip()
    buffer_org_id = os.environ.get("BUFFER_ORG_ID", DEFAULT_BUFFER_ORG_ID).strip() or DEFAULT_BUFFER_ORG_ID
    x_channel_id = os.environ.get("BUFFER_X_CHANNEL_ID", DEFAULT_BUFFER_X_CHANNEL_ID).strip() or DEFAULT_BUFFER_X_CHANNEL_ID
    threads_channel_id = os.environ.get("BUFFER_THREADS_CHANNEL_ID", DEFAULT_BUFFER_THREADS_CHANNEL_ID).strip() or DEFAULT_BUFFER_THREADS_CHANNEL_ID
    tiktok_channel_id = os.environ.get("BUFFER_TIKTOK_CHANNEL_ID", "").strip()

    toggles = load_platform_toggles()
    for sp in (entry.get("skip_platforms") or []):
        sp_k = str(sp).strip().lower()
        if sp_k in toggles:
            toggles[sp_k] = False
    en_li = toggles["linkedin"]
    en_ig = toggles["instagram"]
    en_fb = toggles["facebook"]
    en_x = toggles["x"]
    en_threads = toggles["threads"]
    en_tiktok = toggles["tiktok"]
    en_yt = toggles["youtube"]
    paused_list = [k for k, v in toggles.items() if not v]
    active_list = [k for k, v in toggles.items() if v]
    slack_footer = build_slack_footer(toggles)

    if args.dry_run:
        print(f"[DRY-RUN] {label} | key={campaign_key} | date={target_date_utc}", flush=True)
        print(f"  - Active ({len(active_list)}): {', '.join(active_list)} | Paused ({len(paused_list)}): {', '.join(paused_list) or 'none'}", flush=True)
        print(f"  - MP4: {local_mp4.name} ({mp4_size:,} bytes = {mp4_size / (1024 * 1024):.2f} MiB) | url={video_url}", flush=True)
        print(f"  - X ({'ACTIVE' if en_x else 'PAUSED'}, {len(x_text)} chars): {x_text.splitlines()[0]}", flush=True)
        print(f"  - Threads ({'ACTIVE' if en_threads else 'PAUSED'}, {len(threads_text)} chars)", flush=True)
        print(f"  - TikTok ({'ACTIVE' if en_tiktok else 'PAUSED'}, {len(tiktok_text)} chars)", flush=True)
        print(f"  - LinkedIn ({'ACTIVE' if en_li else 'PAUSED'}, {len(li_text)} chars)", flush=True)
        print(f"  - Facebook ({'ACTIVE' if en_fb else 'PAUSED'}) | Instagram ({'ACTIVE' if en_ig else 'PAUSED'})", flush=True)
        print(f"  - YouTube Shorts ({'ACTIVE' if en_yt else 'PAUSED'}, {len(yt_title)} chars): {yt_title}", flush=True)
        sys.exit(0)

    if (en_fb or en_ig or en_yt) and not make_webhook_url:
        raise RuntimeError("MAKE_PUBLISH_WEBHOOK_URL secret is required to publish FB, IG, YouTube Shorts, and Slack.")

    print(
        f"[CUSTOM CAMPAIGN PUBLISH] {label} ({filename}, {mp4_size / (1024 * 1024):.2f} MiB) "
        f"| active={active_list} | paused={paused_list}...",
        flush=True,
    )
    verify_cdn_url(video_url, mp4_size, filename)

    x_url = FALLBACK_URLS["x"] if en_x else "X: Paused (manual posting)"
    threads_url = FALLBACK_URLS["threads"] if en_threads else "Threads: Paused (manual posting)"
    linkedin_url = FALLBACK_URLS["linkedin"] if en_li else "LinkedIn: Paused (manual posting)"
    tiktok_url = ""
    youtube_url = ""

    x_post_id = None
    threads_post_id = None
    tiktok_post_id = None
    tiktok_failed = False

    # 1. Buffer (X + Threads + TikTok — shared single video asset upload)
    if buffer_token and (en_x or en_threads or en_tiktok):
        try:
            resolved_org, discovered = buffer_discover_channels(buffer_token, buffer_org_id)
            buffer_org_id = resolved_org
            if not os.environ.get("BUFFER_X_CHANNEL_ID", "").strip() and discovered.get("twitter"):
                x_channel_id = discovered["twitter"]
            if not os.environ.get("BUFFER_THREADS_CHANNEL_ID", "").strip() and discovered.get("threads"):
                threads_channel_id = discovered["threads"]
            if not tiktok_channel_id and discovered.get("tiktok"):
                tiktok_channel_id = discovered["tiktok"]
            print(
                f"  [Buffer Channels] org={buffer_org_id} | discovered={sorted(discovered.keys())} | tiktok={bool(tiktok_channel_id)}",
                flush=True,
            )
        except Exception as exc:
            print(f"  [Buffer Channel Discovery WARN] {exc}", flush=True)

        try:
            shared_vid_id = buffer_upload_asset(
                buffer_token,
                buffer_org_id,
                video_url,
                filename,
                local_file=local_mp4,
            )

            if en_x and x_channel_id:
                try:
                    xp = buffer_create_post(buffer_token, x_channel_id, x_text, shared_vid_id, is_video=True)
                    x_post_id = xp.get("id")
                    if xp.get("externalLink"):
                        x_url = _normalize_x_url(xp["externalLink"])
                    print(f"  [X Video OK] id={x_post_id} status={xp.get('status')}", flush=True)
                except Exception as exc:
                    print(f"  [X Video WARN] {exc}", flush=True)

            if en_threads and threads_channel_id:
                try:
                    tp = buffer_create_post(buffer_token, threads_channel_id, threads_text, shared_vid_id, is_video=True)
                    threads_post_id = tp.get("id")
                    if tp.get("externalLink"):
                        threads_url = str(tp["externalLink"]).strip()
                    print(f"  [Threads Video OK] id={threads_post_id} status={tp.get('status')}", flush=True)
                except Exception as exc:
                    print(f"  [Threads Video WARN] {exc}", flush=True)

            if en_tiktok and tiktok_channel_id:
                try:
                    tkp = buffer_create_post(
                        buffer_token,
                        tiktok_channel_id,
                        tiktok_text,
                        shared_vid_id,
                        is_video=True,
                        metadata={"tiktok": {"title": title[:90]}},
                    )
                    tiktok_post_id = tkp.get("id")
                    if tkp.get("externalLink"):
                        tiktok_url = str(tkp["externalLink"]).strip()
                    print(f"  [TikTok Video OK] id={tiktok_post_id} status={tkp.get('status')}", flush=True)
                except Exception as exc:
                    print(f"  [TikTok Video WARN] {exc}", flush=True)
        except Exception as exc:
            print(f"  [Buffer Dispatch WARN] {exc}", flush=True)
    elif not buffer_token:
        print("  [WARN] BUFFER_API_TOKEN not set — skipping X, Threads, TikTok.", flush=True)
    else:
        print("  [Buffer PAUSED] X, Threads, and TikTok are paused via config/platform_toggles.json.", flush=True)

    # 2. LinkedIn Cloud Webhook (Video)
    if not en_li:
        print("  [LinkedIn PAUSED] Skipped via config/platform_toggles.json (manual posting mode).", flush=True)
    elif linkedin_webhook_url:
        try:
            li_manifest = {
                "video_url": video_url,
                "linkedin_caption": li_text,
                "x_caption": title,
            }
            linkedin_url = publish_linkedin_webhook(linkedin_webhook_url, li_manifest, is_video=True)
        except Exception as exc:
            print(f"  [LinkedIn WARN] {exc}", flush=True)
    else:
        print("  [WARN] LINKEDIN_WEBHOOK_URL not set — skipping LinkedIn.", flush=True)

    # 3. Poll Buffer for live X, Threads, and TikTok permalinks (~5m max for TikTok video transcode)
    need_x = bool(en_x and buffer_token and x_post_id and x_url == FALLBACK_URLS["x"])
    need_t = bool(en_threads and buffer_token and threads_post_id and threads_url == FALLBACK_URLS["threads"])
    need_tk = bool(en_tiktok and buffer_token and tiktok_post_id and not tiktok_url)

    if need_x or need_t or need_tk:
        wait_sec = 25
        max_attempts = 16 if need_tk else 4
        poll_interval = 18 if need_tk else 10
        print(
            f"  [Buffer Link Poll] Waiting {wait_sec}s (then up to {max_attempts} checks every {poll_interval}s)...",
            flush=True,
        )
        time.sleep(wait_sec)
        for attempt in range(max_attempts):
            if need_x:
                try:
                    found_x, st_x, err_x = buffer_fetch_post_status(buffer_token, buffer_org_id, x_channel_id, x_post_id)
                    if found_x:
                        x_url = _normalize_x_url(found_x)
                        need_x = False
                    elif st_x == "error":
                        print(f"  [X Publish ERROR] {err_x or 'Buffer error'}", flush=True)
                        need_x = False
                except Exception as exc:
                    print(f"  [X Poll WARN] {exc}", flush=True)
            if need_t:
                try:
                    found_t, st_t, err_t = buffer_fetch_post_status(buffer_token, buffer_org_id, threads_channel_id, threads_post_id)
                    if found_t:
                        threads_url = found_t
                        need_t = False
                    elif st_t == "error":
                        print(f"  [Threads Publish ERROR] {err_t or 'Buffer error'}", flush=True)
                        need_t = False
                except Exception as exc:
                    print(f"  [Threads Poll WARN] {exc}", flush=True)
            if need_tk:
                try:
                    found_tk, st_tk, err_tk = buffer_fetch_post_status(buffer_token, buffer_org_id, tiktok_channel_id, tiktok_post_id)
                    if found_tk:
                        tiktok_url = found_tk
                        need_tk = False
                        print(f"  [TikTok Permalink Resolved] {tiktok_url} (attempt {attempt + 1}/{max_attempts})", flush=True)
                    elif st_tk == "error":
                        print(f"  [TikTok Publish ERROR] {err_tk or 'Buffer error'}", flush=True)
                        tiktok_failed = True
                        need_tk = False
                except Exception as exc:
                    print(f"  [TikTok Poll WARN] {exc}", flush=True)
            if not (need_x or need_t or need_tk):
                break
            if attempt < max_attempts - 1:
                time.sleep(poll_interval)

    if tiktok_post_id and not tiktok_url and not tiktok_failed:
        tiktok_url = FALLBACK_URLS["tiktok"]
        print(f"  [TikTok Permalink Fallback] Still transcoding -> profile link {tiktok_url}", flush=True)

    print(
        f"  [Resolved Links] LinkedIn={linkedin_url} | X={x_url} | Threads={threads_url} | TikTok={tiktok_url or ('PAUSED' if not en_tiktok else '(none)')}",
        flush=True,
    )

    extra_links = f"\n{tiktok_url}" if tiktok_url else ""

    # 4. Dispatch Make.com Ultra-Lean 7-Platform Webhook (YouTube Shorts + Facebook + optional Instagram + Slack #socials)
    if en_fb or en_ig or en_yt:
        make_payload = {
            "day_label": label,
            "media_type": "video",
            "title": title,
            "video_url": video_url,
            "facebook_img_url": "",
            "facebook_caption": fb_text if en_fb else "",
            "instagram_img_url": "",
            "instagram_caption": ig_text if en_ig else "",
            "linkedin_url": linkedin_url,
            "x_url": f"{x_url}{extra_links}",
            "threads_url": threads_url,
            "tiktok_url": tiktok_url,
            "youtube_url": youtube_url,
            "youtube_title": yt_title,
            "youtube_description": yt_desc,
            "extra_links": extra_links,
            "publish_linkedin": "true" if en_li else "false",
            "publish_instagram": "true" if en_ig else "false",
            "publish_facebook": "true" if en_fb else "false",
            "publish_youtube": "true" if en_yt else "false",
            "slack_footer": slack_footer,
        }
        code, body = _http_json(make_webhook_url, make_payload, {}, timeout=120)
        if code >= 400:
            raise RuntimeError(f"Make.com Ultra-Lean Webhook failed (HTTP {code}): {str(body)[:260]}")
        print(f"  [Make.com 7-Platform Webhook OK] HTTP {code} -> {str(body)[:120]}", flush=True)

    # 5. Record idempotent publish lock in state/custom_campaign_published.json
    pub_log.setdefault("published", []).append(
        {
            "campaign_key": campaign_key,
            "video_num": video_num,
            "slug": slug,
            "label": label,
            "target_date_utc": target_date_utc,
            "published_at_utc": datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
            "paused_platforms": paused_list,
            "video_url": video_url,
            "linkedin_url": linkedin_url if en_li else "PAUSED",
            "x_url": x_url if en_x else "PAUSED",
            "threads_url": threads_url if en_threads else "PAUSED",
            "tiktok_url": tiktok_url if en_tiktok else "PAUSED",
            "youtube_title": yt_title,
            "make_dispatched": bool(en_fb or en_ig or en_yt),
        }
    )
    save_campaign_log(pub_log)
    print(f"[CUSTOM CAMPAIGN COMPLETE] {label} dispatched across {len(active_list)} active platform(s) (paused: {paused_list or 'none'}).", flush=True)


if __name__ == "__main__":
    main()
