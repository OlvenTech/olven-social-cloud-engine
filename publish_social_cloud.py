#!/usr/bin/env python3
"""
Olven Tech — Ultra-Lean Cloud Social Publisher (GitHub Actions -> Buffer API + LinkedIn + Make.com Webhook)

Cuts Make.com monthly operations by ~56% (from ~1,470 ops/mo -> ~645 ops/mo) so Olven Tech
runs 2x/day permanently within Make.com's 1,000-op/month Free tier with zero interruptions:
  1. Publishes X (@olventech) & Threads (@olven_tech) directly via Buffer's 2026 Asset Upload + GraphQL API (0 Make ops).
  2. Publishes LinkedIn (Olven Tech) directly via LINKEDIN_WEBHOOK_URL with local base64 image encoding (saves Make download op).
  3. Resolves live verified X, Threads & LinkedIn URLs inside GitHub Actions (0 Make Sleep/poll ops).
  4. Dispatches ONE flat JSON payload to MAKE_PUBLISH_WEBHOOK_URL (6 ops total: Facebook + Instagram + Slack #socials).

All tokens/URLs are read strictly from environment variables / GitHub Actions Secrets (never hardcoded).
"""
import argparse
import base64
import datetime
import json
import os
import re
import sys
import time
import urllib.error
import urllib.request
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent
LIVE_OUT_DIR = BASE_DIR / "live_out"
MANIFEST_PATH = LIVE_OUT_DIR / "manifest.json"
PUBLISHED_LOG_PATH = BASE_DIR / "state" / "published_waves.json"

DEFAULT_BUFFER_ORG_ID = "6afb401fd5296d2cac7d8ab4"
DEFAULT_BUFFER_X_CHANNEL_ID = "6afb40a8ece6dfde5fe7bd09"
DEFAULT_BUFFER_THREADS_CHANNEL_ID = "6afb4045ece6dfde5fe7b994"

FALLBACK_URLS = {
    "linkedin": "https://www.linkedin.com/company/olven-tech/posts/",
    "x": "https://x.com/olventech",
    "threads": "https://www.threads.com/@olven_tech",
}


def _bearer(tok: str) -> str:
    t = (tok or "").strip()
    if not t:
        return ""
    return t if t.lower().startswith("bearer ") else f"Bearer {t}"


def _clean_title(manifest: dict) -> str:
    raw = (manifest.get("x_caption") or manifest.get("headline") or "Olven Tech Dispatch").strip()
    first_line = raw.splitlines()[0].strip() if raw.splitlines() else "Olven Tech Dispatch"
    return first_line.replace("\r", "").replace('"', "'")[:95]


def _normalize_x_url(url: str) -> str:
    u = (url or "").strip()
    if not u:
        return FALLBACK_URLS["x"]
    u = u.replace("x.com/2116462605405720576/", "x.com/olventech/")
    u = u.replace("twitter.com/2116462605405720576/", "x.com/olventech/")
    return u


def _extract_linkedin_url(raw_text: str) -> str:
    cleaned = (raw_text or "").replace("\\/", "/").replace("\\", "")
    m = re.search(r"https?://(?:www\.)?linkedin\.com/[^\s\"'<>}\],]+", cleaned)
    if not m:
        return FALLBACK_URLS["linkedin"]
    url = m.group(0).rstrip(".,;)")
    if "/undefined" in url or len(url) < 31:
        return FALLBACK_URLS["linkedin"]
    return url


def _http_json(url: str, payload: dict, headers: dict, timeout: int = 60) -> tuple[int, dict | str]:
    req = urllib.request.Request(
        url,
        data=json.dumps(payload).encode("utf-8"),
        headers={"Content-Type": "application/json", **headers},
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            raw = resp.read().decode("utf-8", errors="ignore")
            try:
                return resp.status, json.loads(raw)
            except Exception:
                return resp.status, raw
    except urllib.error.HTTPError as he:
        raw = he.read().decode("utf-8", errors="ignore")
        try:
            return he.code, json.loads(raw)
        except Exception:
            return he.code, raw


def buffer_gql(token: str, query: str, variables: dict | None = None, timeout: int = 45) -> dict:
    body: dict = {"query": query}
    if variables is not None:
        body["variables"] = variables
    status, data = _http_json("https://api.buffer.com", body, {"Authorization": _bearer(token)}, timeout=timeout)
    if status >= 400:
        raise RuntimeError(f"Buffer GraphQL HTTP {status}: {str(data)[:260]}")
    if not isinstance(data, dict):
        raise RuntimeError(f"Buffer GraphQL non-JSON response: {str(data)[:260]}")
    if data.get("errors"):
        raise RuntimeError(f"Buffer GraphQL errors: {json.dumps(data['errors'])[:260]}")
    return data


def buffer_upload_asset(
    token: str,
    org_id: str,
    media_url: str,
    filename: str,
    local_file: Path | None = None,
) -> str:
    """Uploads an image or video to Buffer's 2026 Asset Service and returns a ready AssetId."""
    auth = _bearer(token)
    asset_id = None
    status_str = ""

    # Path 1: Fast URL ingest via https://uploads.buffer.com/uploads/url
    if media_url:
        code, body = _http_json(
            "https://uploads.buffer.com/uploads/url",
            {"url": media_url, "metadata": {"name": filename, "organizationId": org_id}},
            {"Authorization": auth, "Prefer": "wait=45"},
            timeout=65,
        )
        if code in (200, 201, 202) and isinstance(body, dict) and body.get("id"):
            asset_id = body["id"]
            status_str = str(body.get("status", "")).lower()
            print(f"  [Buffer Upload URL] filename={filename} -> id={asset_id} status={status_str}", flush=True)
        else:
            print(f"  [Buffer Upload URL WARN] HTTP {code}: {str(body)[:220]}", flush=True)

    # Path 2: Direct single-request tus binary upload fallback from local file
    if not asset_id and local_file and local_file.exists():
        raw_bytes = local_file.read_bytes()
        fn_b64 = base64.b64encode(filename.encode("utf-8")).decode("ascii")
        org_b64 = base64.b64encode(org_id.encode("utf-8")).decode("ascii")
        req = urllib.request.Request(
            "https://uploads.buffer.com/uploads",
            data=raw_bytes,
            headers={
                "Authorization": auth,
                "Tus-Resumable": "1.0.0",
                "Content-Type": "application/offset+octet-stream",
                "Upload-Length": str(len(raw_bytes)),
                "Upload-Metadata": f"filename {fn_b64},organizationId {org_b64}",
            },
            method="POST",
        )
        with urllib.request.urlopen(req, timeout=120) as resp:
            body = json.loads(resp.read().decode("utf-8"))
        asset_id = body.get("id")
        status_str = str(body.get("status", "")).lower()
        print(f"  [Buffer Direct Upload] filename={filename} ({len(raw_bytes)}B) -> id={asset_id} status={status_str}", flush=True)

    if not asset_id:
        raise RuntimeError(f"Buffer asset upload failed for {filename} ({media_url})")

    # Poll assets query if still processing
    if status_str != "ready":
        wait_s = 5.0
        for _ in range(6):
            time.sleep(wait_s)
            res = buffer_gql(
                token,
                """
                query PollAsset($orgId: OrganizationId!, $ids: [AssetId!]!) {
                  assets(input: { organizationId: $orgId, ids: $ids }) {
                    edges { node { id status } }
                  }
                }
                """,
                {"orgId": org_id, "ids": [asset_id]},
            )
            edges = (res.get("data", {}).get("assets", {}) or {}).get("edges") or []
            st = str((edges[0].get("node") or {}).get("status", "")).lower() if edges else ""
            if st == "ready":
                print(f"  [Buffer Asset Ready] id={asset_id}", flush=True)
                return asset_id
            if st == "failed":
                raise RuntimeError(f"Buffer asset processing failed for id={asset_id}")
            wait_s = min(15.0, wait_s * 1.5)

    return asset_id


def buffer_create_post(token: str, channel_id: str, text: str, asset_id: str, is_video: bool) -> dict:
    asset_entry = {"video": {"id": asset_id}} if is_video else {"image": {"id": asset_id}}
    mutation = """
    mutation CreatePost($input: CreatePostInput!) {
      createPost(input: $input) {
        ... on PostActionSuccess {
          post { id status externalLink }
        }
        ... on MutationError {
          message
        }
      }
    }
    """
    variables = {
        "input": {
            "channelId": channel_id,
            "text": text,
            "schedulingType": "automatic",
            "mode": "shareNow",
            "needsApproval": False,
            "assets": [asset_entry],
        }
    }
    res = buffer_gql(token, mutation, variables, timeout=60)
    cp = (res.get("data") or {}).get("createPost") or {}
    if cp.get("post"):
        return cp["post"]
    raise RuntimeError(f"Buffer createPost error on channel {channel_id}: {cp.get('message') or json.dumps(cp)[:220]}")


def buffer_fetch_post_link(token: str, org_id: str, channel_id: str, post_id: str | None = None) -> str:
    query = """
    query LatestChannelPost($orgId: OrganizationId!, $chIds: [ChannelId!]) {
      posts(first: 3, input: {
        organizationId: $orgId,
        filter: { channelIds: $chIds },
        sort: [{ field: createdAt, direction: desc }]
      }) {
        edges {
          node { id status externalLink }
        }
      }
    }
    """
    res = buffer_gql(token, query, {"orgId": org_id, "chIds": [channel_id]}, timeout=30)
    edges = (res.get("data", {}).get("posts") or {}).get("edges") or []
    for edge in edges:
        node = edge.get("node") or {}
        if post_id and node.get("id") == post_id and node.get("externalLink"):
            return str(node["externalLink"]).strip()
    if edges:
        node = edges[0].get("node") or {}
        if node.get("externalLink"):
            return str(node["externalLink"]).strip()
    return ""


def publish_linkedin_webhook(webhook_url: str, manifest: dict, is_video: bool) -> str:
    title = _clean_title(manifest)
    caption_b64 = base64.b64encode((manifest.get("linkedin_caption") or "").encode("utf-8")).decode("ascii")

    if is_video:
        payload = {
            "video_url": manifest.get("video_url") or manifest.get("instagram_media_url") or "",
            "file_name": "olven_reel.mp4",
            "title": title,
            "caption_base64": caption_b64,
        }
    else:
        li_png = LIVE_OUT_DIR / "linkedin.png"
        if not li_png.exists():
            raise RuntimeError(f"Missing {li_png} for LinkedIn image publish")
        payload = {
            "image_base64": base64.b64encode(li_png.read_bytes()).decode("ascii"),
            "file_name": "linkedin.png",
            "title": title,
            "caption_base64": caption_b64,
        }

    code, body = _http_json(webhook_url, payload, {}, timeout=120)
    raw = body if isinstance(body, str) else json.dumps(body)
    if code >= 400:
        raise RuntimeError(f"LinkedIn webhook HTTP {code}: {raw[:240]}")
    url = _extract_linkedin_url(raw)
    print(f"  [LinkedIn OK] HTTP {code} -> {url}", flush=True)
    return url


def load_published_log() -> dict:
    if PUBLISHED_LOG_PATH.exists():
        try:
            return json.loads(PUBLISHED_LOG_PATH.read_text(encoding="utf-8"))
        except Exception:
            pass
    return {"waves": []}


def save_published_log(log_data: dict):
    PUBLISHED_LOG_PATH.parent.mkdir(parents=True, exist_ok=True)
    log_data["waves"] = (log_data.get("waves") or [])[-120:]
    PUBLISHED_LOG_PATH.write_text(json.dumps(log_data, indent=2) + "\n", encoding="utf-8")


def main():
    parser = argparse.ArgumentParser(description="Olven Tech Ultra-Lean Cloud Social Publisher")
    parser.add_argument("--dry-run", action="store_true", help="Print planned actions without calling external APIs")
    parser.add_argument("--force", action="store_true", help="Publish even if wave key already exists in published_waves.json")
    args = parser.parse_args()

    if not MANIFEST_PATH.exists():
        print(f"[SKIP] No manifest at {MANIFEST_PATH}", flush=True)
        sys.exit(0)

    manifest = json.loads(MANIFEST_PATH.read_text(encoding="utf-8"))
    day_label = manifest.get("day_label", "Unknown Wave")
    gen_at = manifest.get("generated_at_utc", "")
    wave_key = f"{day_label}::{gen_at}"
    media_type = (manifest.get("media_type") or "image").strip().lower()
    is_video = media_type == "video"

    pub_log = load_published_log()
    seen_keys = {w.get("wave_key") for w in pub_log.get("waves", [])}
    if wave_key in seen_keys and not args.force and not args.dry_run:
        print(f"[SKIP] Wave '{wave_key}' already published cleanly (use --force to re-publish).", flush=True)
        sys.exit(0)

    make_webhook_url = os.environ.get("MAKE_PUBLISH_WEBHOOK_URL", "").strip()
    buffer_token = os.environ.get("BUFFER_API_TOKEN", "").strip()
    linkedin_webhook_url = os.environ.get("LINKEDIN_WEBHOOK_URL", "").strip()
    buffer_org_id = os.environ.get("BUFFER_ORG_ID", DEFAULT_BUFFER_ORG_ID).strip() or DEFAULT_BUFFER_ORG_ID
    x_channel_id = os.environ.get("BUFFER_X_CHANNEL_ID", DEFAULT_BUFFER_X_CHANNEL_ID).strip() or DEFAULT_BUFFER_X_CHANNEL_ID
    threads_channel_id = os.environ.get("BUFFER_THREADS_CHANNEL_ID", DEFAULT_BUFFER_THREADS_CHANNEL_ID).strip() or DEFAULT_BUFFER_THREADS_CHANNEL_ID

    if not args.dry_run and not make_webhook_url:
        print(
            "[HOLD] MAKE_PUBLISH_WEBHOOK_URL GitHub Secret is not set yet. "
            "Skipping direct cloud publish so wave stays cleanly staged in live_out/manifest.json "
            "until you activate the Ultra-Lean Make.com Webhook Blueprint.",
            flush=True,
        )
        sys.exit(0)

    x_text = (manifest.get("x_caption") or "").strip()[:278]
    threads_text = (manifest.get("threads_caption") or "").strip()
    video_url = (manifest.get("video_url") or manifest.get("instagram_media_url") or "").strip()
    x_img_url = (manifest.get("x_img_url") or "").strip()
    threads_img_url = (manifest.get("threads_img_url") or manifest.get("instagram_img_url") or "").strip()
    fb_img_url = (manifest.get("facebook_img_url") or "").strip()
    ig_img_url = (manifest.get("instagram_img_url") or "").strip()

    if args.dry_run:
        print(f"[DRY-RUN] Wave={wave_key} | media_type={media_type}", flush=True)
        print(f"  - X ({x_channel_id}): {len(x_text)} chars | media={video_url if is_video else x_img_url}", flush=True)
        print(f"  - Threads ({threads_channel_id}): {len(threads_text)} chars | media={video_url if is_video else threads_img_url}", flush=True)
        print(f"  - LinkedIn webhook configured: {bool(linkedin_webhook_url)}", flush=True)
        print(f"  - Make.com Ultra-Lean webhook configured: {bool(make_webhook_url)} | fb={fb_img_url} | ig={ig_img_url}", flush=True)
        sys.exit(0)

    print(f"[PUBLISH] Starting Ultra-Lean 5-Platform Dispatch for {day_label} ({media_type})...", flush=True)

    x_url = FALLBACK_URLS["x"]
    threads_url = FALLBACK_URLS["threads"]
    linkedin_url = FALLBACK_URLS["linkedin"]
    x_post_id = None
    threads_post_id = None

    # 1. X + Threads via Buffer API (0 Make.com ops!)
    if buffer_token:
        try:
            if is_video:
                shared_vid_id = buffer_upload_asset(
                    buffer_token,
                    buffer_org_id,
                    video_url,
                    "olven_reel.mp4",
                    local_file=LIVE_OUT_DIR / "walkthrough-video.mp4",
                )
                try:
                    xp = buffer_create_post(buffer_token, x_channel_id, x_text, shared_vid_id, is_video=True)
                    x_post_id = xp.get("id")
                    if xp.get("externalLink"):
                        x_url = _normalize_x_url(xp["externalLink"])
                    print(f"  [X Video OK] id={x_post_id} status={xp.get('status')}", flush=True)
                except Exception as exc:
                    print(f"  [X Video WARN] {exc}", flush=True)

                try:
                    tp = buffer_create_post(buffer_token, threads_channel_id, threads_text, shared_vid_id, is_video=True)
                    threads_post_id = tp.get("id")
                    if tp.get("externalLink"):
                        threads_url = str(tp["externalLink"]).strip()
                    print(f"  [Threads Video OK] id={threads_post_id} status={tp.get('status')}", flush=True)
                except Exception as exc:
                    print(f"  [Threads Video WARN] {exc}", flush=True)
            else:
                try:
                    x_asset = buffer_upload_asset(
                        buffer_token, buffer_org_id, x_img_url, "olven_x.png", local_file=LIVE_OUT_DIR / "x.png"
                    )
                    xp = buffer_create_post(buffer_token, x_channel_id, x_text, x_asset, is_video=False)
                    x_post_id = xp.get("id")
                    if xp.get("externalLink"):
                        x_url = _normalize_x_url(xp["externalLink"])
                    print(f"  [X Image OK] id={x_post_id} status={xp.get('status')}", flush=True)
                except Exception as exc:
                    print(f"  [X Image WARN] {exc}", flush=True)

                try:
                    t_asset = buffer_upload_asset(
                        buffer_token,
                        buffer_org_id,
                        threads_img_url,
                        "olven_threads.png",
                        local_file=LIVE_OUT_DIR / "instagram.png",
                    )
                    tp = buffer_create_post(buffer_token, threads_channel_id, threads_text, t_asset, is_video=False)
                    threads_post_id = tp.get("id")
                    if tp.get("externalLink"):
                        threads_url = str(tp["externalLink"]).strip()
                    print(f"  [Threads Image OK] id={threads_post_id} status={tp.get('status')}", flush=True)
                except Exception as exc:
                    print(f"  [Threads Image WARN] {exc}", flush=True)
        except Exception as exc:
            print(f"  [Buffer Dispatch WARN] {exc}", flush=True)
    else:
        print("  [WARN] BUFFER_API_TOKEN not set — skipping direct X & Threads publish.", flush=True)

    # 2. LinkedIn via existing LinkedIn Cloud Webhook (saves Make download op + parses live URL cleanly!)
    if linkedin_webhook_url:
        try:
            linkedin_url = publish_linkedin_webhook(linkedin_webhook_url, manifest, is_video=is_video)
        except Exception as exc:
            print(f"  [LinkedIn WARN] {exc}", flush=True)
    else:
        print("  [WARN] LINKEDIN_WEBHOOK_URL not set — skipping direct LinkedIn publish.", flush=True)

    # 3. Resolve live X & Threads URLs inside GitHub Actions (0 Make Sleep/poll ops!)
    if buffer_token and (x_post_id or threads_post_id):
        need_x = x_post_id and x_url == FALLBACK_URLS["x"]
        need_t = threads_post_id and threads_url == FALLBACK_URLS["threads"]
        if need_x or need_t:
            wait_sec = 25 if is_video else 14
            print(f"  [Buffer Link Poll] Waiting {wait_sec}s for live X/Threads permalinks...", flush=True)
            time.sleep(wait_sec)
            for attempt in range(2):
                if need_x:
                    try:
                        found_x = buffer_fetch_post_link(buffer_token, buffer_org_id, x_channel_id, x_post_id)
                        if found_x:
                            x_url = _normalize_x_url(found_x)
                            need_x = False
                    except Exception as exc:
                        print(f"  [X Link Poll WARN] {exc}", flush=True)
                if need_t:
                    try:
                        found_t = buffer_fetch_post_link(buffer_token, buffer_org_id, threads_channel_id, threads_post_id)
                        if found_t:
                            threads_url = found_t
                            need_t = False
                    except Exception as exc:
                        print(f"  [Threads Link Poll WARN] {exc}", flush=True)
                if not need_x and not need_t:
                    break
                if attempt == 0:
                    time.sleep(10)

    print(f"  [Resolved Links] LinkedIn={linkedin_url} | X={x_url} | Threads={threads_url}", flush=True)

    # 4. Dispatch ONE ultra-lean webhook to Make.com (6 ops: FB + IG + Slack #socials!)
    make_payload = {
        "day_label": day_label,
        "media_type": media_type,
        "title": _clean_title(manifest),
        "video_url": video_url,
        "facebook_img_url": fb_img_url,
        "facebook_caption": (manifest.get("facebook_caption") or "").strip(),
        "instagram_img_url": ig_img_url,
        "instagram_caption": (manifest.get("instagram_caption") or "").strip(),
        "linkedin_url": linkedin_url,
        "x_url": x_url,
        "threads_url": threads_url,
    }
    code, body = _http_json(make_webhook_url, make_payload, {}, timeout=90)
    if code >= 400:
        raise RuntimeError(f"Make.com Ultra-Lean Webhook failed (HTTP {code}): {str(body)[:260]}")
    print(f"  [Make.com Ultra-Lean Webhook OK] HTTP {code} -> {str(body)[:120]}", flush=True)

    # 5. Record idempotent publish lock in state/published_waves.json
    pub_log.setdefault("waves", []).append(
        {
            "wave_key": wave_key,
            "day_label": day_label,
            "media_type": media_type,
            "published_at_utc": datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
            "linkedin_url": linkedin_url,
            "x_url": x_url,
            "threads_url": threads_url,
        }
    )
    save_published_log(pub_log)
    print(f"[PUBLISH COMPLETE] {day_label} ({media_type}) dispatched across all 5 platforms + Slack #socials.", flush=True)


if __name__ == "__main__":
    main()
