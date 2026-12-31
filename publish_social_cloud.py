#!/usr/bin/env python3
"""
Olven Tech — Ultra-Lean 7-Platform Cloud Social Publisher
(GitHub Actions -> Buffer API [X, Threads, TikTok, YouTube Shorts] + Direct YouTube API + LinkedIn + Make.com Webhook)

Cuts Make.com monthly operations to ~360 ops/mo (36% of Make's 1,000-op Free tier) while scaling to 7 platforms:
  1. Auto-discovers connected Buffer channels (X, Threads, TikTok, YouTube Shorts) via BUFFER_API_TOKEN
     (plus optional 2nd free Buffer account via BUFFER_YOUTUBE_API_TOKEN) and reuses ONE uploaded MP4 asset across all of them!
  2. Optional direct YouTube Data API v3 Shorts upload (0 Make ops, 100% public) if YOUTUBE_REFRESH_TOKEN is configured.
  3. Publishes LinkedIn (Olven Tech) directly via LINKEDIN_WEBHOOK_URL with local base64 PNG encoding.
  4. Resolves live verified permalinks inside GitHub Actions (0 Make Sleep/poll ops).
  5. Dispatches ONE flat JSON payload to MAKE_PUBLISH_WEBHOOK_URL (6 ops total: Facebook + Instagram + Slack #socials).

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
import urllib.parse
import urllib.request
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent
LIVE_OUT_DIR = BASE_DIR / "live_out"
MANIFEST_PATH = LIVE_OUT_DIR / "manifest.json"
PUBLISHED_LOG_PATH = BASE_DIR / "state" / "published_waves.json"
PLATFORM_TOGGLES_PATH = BASE_DIR / "config" / "platform_toggles.json"

DEFAULT_PLATFORM_TOGGLES = {
    "linkedin": True,
    "instagram": True,
    "facebook": True,
    "x": True,
    "threads": True,
    "tiktok": True,
    "youtube": True,
}

PLATFORM_DISPLAY_NAMES = {
    "linkedin": "LinkedIn",
    "instagram": "Instagram",
    "facebook": "Facebook",
    "x": "X",
    "threads": "Threads",
    "tiktok": "TikTok",
    "youtube": "YouTube Shorts",
}

DEFAULT_BUFFER_ORG_ID = "6afb401fd5296d2cac7d8ab4"
DEFAULT_BUFFER_X_CHANNEL_ID = "6afb40a8ece6dfde5fe7bd09"
DEFAULT_BUFFER_THREADS_CHANNEL_ID = "6afb4045ece6dfde5fe7b994"

FALLBACK_URLS = {
    "linkedin": "https://www.linkedin.com/company/olven-tech/posts/",
    "x": "https://x.com/olventech",
    "threads": "https://www.threads.com/@olven_tech",
    "tiktok": "https://www.tiktok.com/@olven.tech",
}


def load_platform_toggles() -> dict[str, bool]:
    """Loads per-platform publish switches from config/platform_toggles.json with optional OLVEN_ENABLE_<PLATFORM> overrides."""
    toggles = dict(DEFAULT_PLATFORM_TOGGLES)
    if PLATFORM_TOGGLES_PATH.exists():
        try:
            raw = json.loads(PLATFORM_TOGGLES_PATH.read_text(encoding="utf-8"))
            if isinstance(raw, dict):
                for key in DEFAULT_PLATFORM_TOGGLES:
                    if key in raw and isinstance(raw[key], bool):
                        toggles[key] = raw[key]
        except Exception as exc:
            print(f"  [WARN] Could not parse {PLATFORM_TOGGLES_PATH}: {exc} (defaulting all enabled)", flush=True)
    for key in DEFAULT_PLATFORM_TOGGLES:
        env_val = os.environ.get(f"OLVEN_ENABLE_{key.upper()}", "").strip().lower()
        if env_val in ("true", "1", "yes", "on"):
            toggles[key] = True
        elif env_val in ("false", "0", "no", "off"):
            toggles[key] = False
    return toggles


def build_slack_footer(toggles: dict[str, bool]) -> str:
    enabled = [k for k, v in toggles.items() if v]
    paused = [PLATFORM_DISPLAY_NAMES[k] for k, v in toggles.items() if not v]
    if not paused:
        return "Like, repost. (Published across all 7 platforms)"
    return f"Like, repost. (Published across {len(enabled)} active platforms | Paused for manual posting: {', '.join(paused)})"


def _bearer(tok: str) -> str:
    t = (tok or "").strip()
    if not t:
        return ""
    return t if t.lower().startswith("bearer ") else f"Bearer {t}"


def _clean_title(manifest: dict) -> str:
    raw = (manifest.get("x_caption") or manifest.get("headline") or "Olven Tech Dispatch").strip()
    first_line = raw.splitlines()[0].strip() if raw.splitlines() else "Olven Tech Dispatch"
    return first_line.replace("\r", "").replace('"', "'")[:95]


def _build_youtube_short_meta(manifest: dict) -> tuple[str, str]:
    custom_yt = (manifest.get("youtube_title") or "").strip().replace("\r", "").replace('"', "'")
    raw_title = custom_yt if custom_yt else _clean_title(manifest)
    cleaned = re.sub(r"\s*#shorts\b", "", raw_title, flags=re.IGNORECASE).strip()
    if len(cleaned) > 68:
        cut = cleaned[:68].rsplit(" ", 1)[0].rstrip(".,;:- ")
        cleaned = cut if len(cut) >= 30 else cleaned[:68].rstrip()
    # Empirical R&D (@zackdfilms 256M, @kurzgesagt 20M, @Uncoveringwhy 65M): clean curiosity title, NO #Shorts spam in title!
    yt_title = cleaned or "How Modern Systems Actually Work"

    body = (manifest.get("instagram_caption") or manifest.get("facebook_caption") or manifest.get("x_caption") or "").strip()
    tag_line = "#Shorts #Tech #AI #Science #Engineering #OlvenTech"
    if "#shorts" not in body.lower():
        yt_desc = f"{body}\n\nBuilt by Olven Technologies (olventech.com)\n{tag_line}".strip()
    else:
        yt_desc = body
    return yt_title[:100], yt_desc[:4900]


def _build_tiktok_caption(manifest: dict) -> str:
    custom_tk = (manifest.get("tiktok_caption") or "").strip()
    if custom_tk:
        return custom_tk[:2150]
    body = (manifest.get("instagram_caption") or manifest.get("x_caption") or "").strip()
    if "#" not in body:
        body = f"{body}\n\n#AI #Tech #SoftwareEngineering #Programming #OlvenTech".strip()
    return body[:2150]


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


def buffer_discover_channels(token: str, org_id: str | None = None) -> tuple[str, dict[str, str]]:
    """Auto-discovers Buffer organizationId and connected channel IDs keyed by service (twitter, threads, tiktok, youtube)."""
    resolved_org = (org_id or "").strip()
    if not resolved_org:
        orgs_res = buffer_gql(token, "query { account { organizations { id name } } }", timeout=25)
        orgs = (orgs_res.get("data", {}).get("account") or {}).get("organizations") or []
        if not orgs:
            raise RuntimeError("No organizations found for Buffer token")
        resolved_org = str(orgs[0]["id"])

    ch_res = buffer_gql(
        token,
        "query GetChannels($orgId: OrganizationId!) { channels(input: { organizationId: $orgId }) { id name service } }",
        {"orgId": resolved_org},
        timeout=25,
    )
    channels = (ch_res.get("data") or {}).get("channels") or []
    by_service: dict[str, str] = {}
    for ch in channels:
        svc = str(ch.get("service") or "").strip().lower()
        cid = str(ch.get("id") or "").strip()
        if svc and cid and svc not in by_service:
            by_service[svc] = cid
    return resolved_org, by_service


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


def buffer_create_post(
    token: str,
    channel_id: str,
    text: str,
    asset_id: str,
    is_video: bool,
    metadata: dict | None = None,
) -> dict:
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
    inp: dict = {
        "channelId": channel_id,
        "text": text,
        "schedulingType": "automatic",
        "mode": "shareNow",
        "needsApproval": False,
        "assets": [asset_entry],
    }
    if metadata:
        inp["metadata"] = metadata

    res = buffer_gql(token, mutation, {"input": inp}, timeout=60)
    cp = (res.get("data") or {}).get("createPost") or {}
    if cp.get("post"):
        return cp["post"]
    raise RuntimeError(f"Buffer createPost error on channel {channel_id}: {cp.get('message') or json.dumps(cp)[:220]}")


def buffer_fetch_post_status(
    token: str, org_id: str, channel_id: str, post_id: str | None = None
) -> tuple[str, str, str]:
    """Returns (externalLink, status, error_message) for the exact post_id (never leaks a previous wave's URL)."""
    query = """
    query LatestChannelPost($orgId: OrganizationId!, $chIds: [ChannelId!]) {
      posts(first: 5, input: {
        organizationId: $orgId,
        filter: { channelIds: $chIds },
        sort: [{ field: createdAt, direction: desc }]
      }) {
        edges {
          node { id status externalLink error { message } }
        }
      }
    }
    """
    res = buffer_gql(token, query, {"orgId": org_id, "chIds": [channel_id]}, timeout=30)
    edges = (res.get("data", {}).get("posts") or {}).get("edges") or []
    for edge in edges:
        node = edge.get("node") or {}
        if post_id and node.get("id") != post_id:
            continue
        link = str(node.get("externalLink") or "").strip()
        st = str(node.get("status") or "").strip().lower()
        err = str((node.get("error") or {}).get("message") or "").strip()
        return link, st, err
    return "", "", ""


def buffer_fetch_post_link(token: str, org_id: str, channel_id: str, post_id: str | None = None) -> str:
    link, _, _ = buffer_fetch_post_status(token, org_id, channel_id, post_id)
    return link


def _urlopen_read(req: urllib.request.Request, timeout: int) -> tuple[bytes, dict]:
    try:
        with urllib.request.urlopen(req, timeout=timeout) as r:
            return r.read(), dict(r.headers.items())
    except urllib.error.HTTPError as he:
        err_body = he.read().decode("utf-8", errors="ignore")[:400]
        raise RuntimeError(f"HTTP {he.code}: {err_body}") from he


def upload_youtube_short_direct(
    client_id: str,
    client_secret: str,
    refresh_token: str,
    video_path: Path,
    title: str,
    description: str,
    video_url: str = "",
) -> str:
    """Uploads a 9:16 vertical MP4 directly to YouTube Shorts via YouTube Data API v3 (0 Make ops)."""
    if video_path.exists():
        mp4_bytes = video_path.read_bytes()
    elif video_url:
        req_dl = urllib.request.Request(video_url, headers={"User-Agent": "OlvenCloudEngine/10.6"})
        mp4_bytes, _ = _urlopen_read(req_dl, timeout=90)
    else:
        raise RuntimeError(f"Missing local video file and video_url for YouTube upload: {video_path}")
    if len(mp4_bytes) < 50_000:
        raise RuntimeError(f"Video payload too small ({len(mp4_bytes)} bytes) for YouTube Shorts upload")

    token_body = urllib.parse.urlencode({
        "client_id": client_id,
        "client_secret": client_secret,
        "refresh_token": refresh_token,
        "grant_type": "refresh_token",
    }).encode("utf-8")
    tok_req = urllib.request.Request(
        "https://oauth2.googleapis.com/token",
        data=token_body,
        headers={"Content-Type": "application/x-www-form-urlencoded"},
        method="POST",
    )
    tok_raw, _ = _urlopen_read(tok_req, timeout=25)
    access_token = json.loads(tok_raw.decode("utf-8"))["access_token"]

    meta = {
        "snippet": {
            "title": title[:100],
            "description": description[:4900],
            "tags": ["Shorts", "AI", "Tech", "SoftwareEngineering", "Cloud", "Programming", "OlvenTech"],
            "categoryId": "28",  # Science & Technology
        },
        "status": {
            "privacyStatus": "public",
            "selfDeclaredMadeForKids": False,
        },
    }
    init_req = urllib.request.Request(
        "https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status",
        data=json.dumps(meta).encode("utf-8"),
        headers={
            "Authorization": f"Bearer {access_token}",
            "Content-Type": "application/json; charset=UTF-8",
            "X-Upload-Content-Length": str(len(mp4_bytes)),
            "X-Upload-Content-Type": "video/mp4",
        },
        method="POST",
    )
    _, init_hdrs = _urlopen_read(init_req, timeout=30)
    upload_url = init_hdrs.get("Location") or init_hdrs.get("location")
    if not upload_url:
        raise RuntimeError("YouTube resumable init did not return Location header")

    put_req = urllib.request.Request(
        upload_url,
        data=mp4_bytes,
        headers={
            "Authorization": f"Bearer {access_token}",
            "Content-Type": "video/mp4",
            "Content-Length": str(len(mp4_bytes)),
        },
        method="PUT",
    )
    put_raw, _ = _urlopen_read(put_req, timeout=180)
    resp_data = json.loads(put_raw.decode("utf-8"))
    vid_id = resp_data.get("id")
    if not vid_id:
        raise RuntimeError(f"YouTube upload returned no video id: {str(resp_data)[:200]}")
    actual_privacy = ((resp_data.get("status") or {}).get("privacyStatus") or "unknown").lower()
    url = f"https://www.youtube.com/shorts/{vid_id}"
    print(f"  [YouTube Shorts Direct OK] privacy={actual_privacy} -> {url}", flush=True)
    if actual_privacy != "public":
        print(
            "  [YouTube Shorts Direct WARN] Google locked this Short to non-public "
            "(unverified Google Cloud YouTube API project). Use BUFFER_YOUTUBE_API_TOKEN for guaranteed public Shorts.",
            flush=True,
        )
    return url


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
    parser = argparse.ArgumentParser(description="Olven Tech Ultra-Lean 7-Platform Cloud Social Publisher")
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
    buffer_yt_token = os.environ.get("BUFFER_YOUTUBE_API_TOKEN", "").strip()
    linkedin_webhook_url = os.environ.get("LINKEDIN_WEBHOOK_URL", "").strip()
    buffer_org_id = os.environ.get("BUFFER_ORG_ID", DEFAULT_BUFFER_ORG_ID).strip() or DEFAULT_BUFFER_ORG_ID
    x_channel_id = os.environ.get("BUFFER_X_CHANNEL_ID", DEFAULT_BUFFER_X_CHANNEL_ID).strip() or DEFAULT_BUFFER_X_CHANNEL_ID
    threads_channel_id = os.environ.get("BUFFER_THREADS_CHANNEL_ID", DEFAULT_BUFFER_THREADS_CHANNEL_ID).strip() or DEFAULT_BUFFER_THREADS_CHANNEL_ID
    tiktok_channel_id = os.environ.get("BUFFER_TIKTOK_CHANNEL_ID", "").strip()
    youtube_channel_id = os.environ.get("BUFFER_YOUTUBE_CHANNEL_ID", "").strip()

    yt_client_id = os.environ.get("YOUTUBE_CLIENT_ID", "").strip()
    yt_client_secret = os.environ.get("YOUTUBE_CLIENT_SECRET", "").strip()
    yt_refresh_token = os.environ.get("YOUTUBE_REFRESH_TOKEN", "").strip()

    if not args.dry_run and not make_webhook_url:
        print(
            "[HOLD] MAKE_PUBLISH_WEBHOOK_URL GitHub Secret is not set yet. "
            "Skipping direct cloud publish so wave stays cleanly staged in live_out/manifest.json.",
            flush=True,
        )
        sys.exit(0)

    toggles = load_platform_toggles()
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

    x_text = (manifest.get("x_caption") or "").strip()[:278]
    threads_text = (manifest.get("threads_caption") or "").strip()
    tiktok_text = _build_tiktok_caption(manifest)
    yt_title, yt_desc = _build_youtube_short_meta(manifest)
    video_url = (manifest.get("video_url") or (manifest.get("instagram_media_url") if is_video else "") or "").strip()
    local_reel_path = LIVE_OUT_DIR / "walkthrough-video.mp4"
    import hashlib
    master = Path(os.environ.get("RUNNER_TEMP", BASE_DIR)) / f".short-{int(manifest.get('seq_index') or 0)}.mp4"
    if master.is_file() and hashlib.sha256(master.read_bytes()).hexdigest() == manifest.get("master_sha256"):
        local_reel_path = master

    def upload_reel(token, org):
        if local_reel_path == master:
            try:
                return buffer_upload_asset(token,org,"","olven_reel.mp4",local_file=master)
            except (OSError, ValueError, RuntimeError) as exc:
                print(f"Master ingest failed ({type(exc).__name__}), trying compact copy.")
        return buffer_upload_asset(token,org,video_url,"olven_reel.mp4",
                                   local_file=LIVE_OUT_DIR / "walkthrough-video.mp4")

    has_reel = bool(video_url or local_reel_path.exists())
    x_img_url = (manifest.get("x_img_url") or "").strip()
    threads_img_url = (manifest.get("threads_img_url") or manifest.get("instagram_img_url") or "").strip()
    fb_img_url = (manifest.get("facebook_img_url") or "").strip()
    ig_img_url = (manifest.get("instagram_img_url") or "").strip()

    if args.dry_run:
        print(f"[DRY-RUN] Wave={wave_key} | media_type={media_type} | has_reel={has_reel}", flush=True)
        print(f"  - Active platforms ({len(active_list)}): {', '.join(active_list) or 'none'}", flush=True)
        print(f"  - Paused platforms ({len(paused_list)}): {', '.join(paused_list) or 'none'}", flush=True)
        print(f"  - X ({'ACTIVE' if en_x else 'PAUSED'}): {len(x_text)} chars | media={video_url if is_video else x_img_url}", flush=True)
        print(f"  - Threads ({'ACTIVE' if en_threads else 'PAUSED'}): {len(threads_text)} chars | media={video_url if is_video else threads_img_url}", flush=True)
        print(f"  - TikTok ({'ACTIVE' if en_tiktok else 'PAUSED'}): {len(tiktok_text)} chars | ready={has_reel}", flush=True)
        print(f"  - YouTube Shorts ({'ACTIVE' if en_yt else 'PAUSED'}): '{yt_title}' ({len(yt_title)} chars) | ready={has_reel}", flush=True)
        print(f"  - LinkedIn ({'ACTIVE' if en_li else 'PAUSED'}): webhook_configured={bool(linkedin_webhook_url)}", flush=True)
        print(f"  - Facebook ({'ACTIVE' if en_fb else 'PAUSED'}) | Instagram ({'ACTIVE' if en_ig else 'PAUSED'}): make_webhook={bool(make_webhook_url)}", flush=True)
        print(f"  - Slack footer: {slack_footer}", flush=True)
        sys.exit(0)

    print(
        f"[PUBLISH] Starting Ultra-Lean Cloud Dispatch for {day_label} "
        f"(feed={media_type}, reel_ready={has_reel}, active={active_list}, paused={paused_list})...",
        flush=True,
    )

    x_url = FALLBACK_URLS["x"] if en_x else "X: Paused (manual posting)"
    threads_url = FALLBACK_URLS["threads"] if en_threads else "Threads: Paused (manual posting)"
    linkedin_url = FALLBACK_URLS["linkedin"] if en_li else "LinkedIn: Paused (manual posting)"
    tiktok_url = ""
    youtube_url = ""

    x_post_id = None
    threads_post_id = None
    tiktok_post_id = None
    tk_buf_token_used = ""
    tk_buf_org_used = ""
    tk_buf_channel_used = ""
    tiktok_failed = False
    yt_buf_post_id = None
    yt_buf_token_used = ""
    yt_buf_org_used = ""
    yt_buf_channel_used = ""
    youtube_failed = False

    # 1. Primary Buffer Account (X + Threads + Auto-Discovered TikTok / YouTube Shorts — 0 Make ops!)
    if buffer_token and (en_x or en_threads or en_tiktok or en_yt):
        try:
            resolved_org, discovered = buffer_discover_channels(buffer_token, buffer_org_id)
            buffer_org_id = resolved_org
            if not os.environ.get("BUFFER_X_CHANNEL_ID", "").strip():
                x_channel_id = discovered.get("twitter", "")
            if not os.environ.get("BUFFER_THREADS_CHANNEL_ID", "").strip():
                threads_channel_id = discovered.get("threads", "")
            if not tiktok_channel_id and discovered.get("tiktok"):
                tiktok_channel_id = discovered["tiktok"]
            if not youtube_channel_id and discovered.get("youtube"):
                youtube_channel_id = discovered["youtube"]
            print(
                f"  [Buffer Channels] org={buffer_org_id} | discovered={sorted(discovered.keys())} | "
                f"tiktok={bool(tiktok_channel_id)} | youtube={bool(youtube_channel_id)}",
                flush=True,
            )
        except Exception as exc:
            print(f"  [Buffer Channel Discovery WARN] {exc} (continuing with configured IDs)", flush=True)

        try:
            shared_vid_id = None
            need_buffer_video = has_reel and (
                (is_video and (en_x or en_threads))
                or (en_tiktok and bool(tiktok_channel_id))
                or (en_yt and bool(youtube_channel_id))
            )
            if need_buffer_video:
                shared_vid_id = upload_reel(buffer_token, buffer_org_id)

            if is_video and shared_vid_id:
                if en_x and x_channel_id:
                    try:
                        xp = buffer_create_post(buffer_token, x_channel_id, x_text, shared_vid_id, is_video=True)
                        x_post_id = xp.get("id")
                        if xp.get("externalLink"):
                            x_url = _normalize_x_url(xp["externalLink"])
                        print(f"  [X Video OK] id={x_post_id} status={xp.get('status')}", flush=True)
                    except Exception as exc:
                        print(f"  [X Video WARN] {exc}", flush=True)
                elif not en_x:
                    print("  [X PAUSED] Skipped via config/platform_toggles.json.", flush=True)

                if en_threads and threads_channel_id:
                    try:
                        tp = buffer_create_post(buffer_token, threads_channel_id, threads_text, shared_vid_id, is_video=True)
                        threads_post_id = tp.get("id")
                        if tp.get("externalLink"):
                            threads_url = str(tp["externalLink"]).strip()
                        print(f"  [Threads Video OK] id={threads_post_id} status={tp.get('status')}", flush=True)
                    except Exception as exc:
                        print(f"  [Threads Video WARN] {exc}", flush=True)
                elif not en_threads:
                    print("  [Threads PAUSED] Skipped via config/platform_toggles.json.", flush=True)
            else:
                if en_x and x_channel_id:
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
                elif not en_x:
                    print("  [X PAUSED] Skipped via config/platform_toggles.json.", flush=True)

                if en_threads and threads_channel_id:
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
                elif not en_threads:
                    print("  [Threads PAUSED] Skipped via config/platform_toggles.json.", flush=True)

            # TikTok & Buffer-YouTube publish on EVERY wave when enabled
            if en_tiktok and shared_vid_id and tiktok_channel_id:
                try:
                    tkp = buffer_create_post(
                        buffer_token,
                        tiktok_channel_id,
                        tiktok_text,
                        shared_vid_id,
                        is_video=True,
                        metadata={"tiktok": {"title": _clean_title(manifest)[:90]}},
                    )
                    tiktok_post_id = tkp.get("id")
                    tk_buf_token_used = buffer_token
                    tk_buf_org_used = buffer_org_id
                    tk_buf_channel_used = tiktok_channel_id
                    if tkp.get("externalLink"):
                        tiktok_url = str(tkp["externalLink"]).strip()
                    print(f"  [TikTok Video OK] id={tiktok_post_id} status={tkp.get('status')}", flush=True)
                except Exception as exc:
                    print(f"  [TikTok Video WARN] {exc}", flush=True)
            elif not en_tiktok:
                print("  [TikTok PAUSED] Skipped via config/platform_toggles.json.", flush=True)

            if en_yt and shared_vid_id and youtube_channel_id:
                try:
                    ytp = buffer_create_post(
                        buffer_token,
                        youtube_channel_id,
                        yt_desc,
                        shared_vid_id,
                        is_video=True,
                        metadata={
                            "youtube": {
                                "title": yt_title,
                                "type": "short",
                                "privacy": "public",
                                "categoryId": "28",
                                "madeForKids": False,
                                "notifySubscribers": True,
                                "embeddable": True,
                                "license": "youtube",
                            }
                        },
                    )
                    yt_buf_post_id = ytp.get("id")
                    yt_buf_token_used = buffer_token
                    yt_buf_org_used = buffer_org_id
                    yt_buf_channel_used = youtube_channel_id
                    if ytp.get("externalLink"):
                        youtube_url = str(ytp["externalLink"]).strip()
                    print(f"  [YouTube Shorts Buffer OK] id={yt_buf_post_id} status={ytp.get('status')}", flush=True)
                except Exception as exc:
                    print(f"  [YouTube Shorts Buffer WARN] {exc}", flush=True)
        except Exception as exc:
            print(f"  [Buffer Dispatch WARN] {exc}", flush=True)
    elif not buffer_token:
        print("  [WARN] BUFFER_API_TOKEN not set — skipping direct Buffer publish.", flush=True)
    else:
        print("  [Buffer PAUSED] All Buffer platforms paused via config/platform_toggles.json.", flush=True)

    # 1B. Optional 2nd Free Buffer Account dedicated to YouTube Shorts / TikTok (0 Make ops!)
    if has_reel and buffer_yt_token and (
        (en_yt and not youtube_url and not yt_buf_post_id) or (en_tiktok and not tiktok_url and not tiktok_post_id)
    ):
        try:
            org2, ch2 = buffer_discover_channels(buffer_yt_token)
            yt2_ch = ch2.get("youtube") if (en_yt and not youtube_url and not yt_buf_post_id) else None
            tk2_ch = ch2.get("tiktok") if (en_tiktok and not tiktok_post_id and not tiktok_url) else None
            if yt2_ch or tk2_ch:
                vid2_id = upload_reel(buffer_yt_token, org2)
                if yt2_ch:
                    ytp2 = buffer_create_post(
                        buffer_yt_token,
                        yt2_ch,
                        yt_desc,
                        vid2_id,
                        is_video=True,
                        metadata={
                            "youtube": {
                                "title": yt_title,
                                "type": "short",
                                "privacy": "public",
                                "categoryId": "28",
                                "madeForKids": False,
                                "notifySubscribers": True,
                                "embeddable": True,
                                "license": "youtube",
                            }
                        },
                    )
                    yt_buf_post_id = ytp2.get("id")
                    yt_buf_token_used = buffer_yt_token
                    yt_buf_org_used = org2
                    yt_buf_channel_used = yt2_ch
                    if ytp2.get("externalLink"):
                        youtube_url = str(ytp2["externalLink"]).strip()
                    print(f"  [YouTube Shorts Buffer-2 OK] id={yt_buf_post_id} status={ytp2.get('status')}", flush=True)
                if tk2_ch:
                    tkp2 = buffer_create_post(
                        buffer_yt_token,
                        tk2_ch,
                        tiktok_text,
                        vid2_id,
                        is_video=True,
                        metadata={"tiktok": {"title": _clean_title(manifest)[:90]}},
                    )
                    tiktok_post_id = tkp2.get("id")
                    tk_buf_token_used = buffer_yt_token
                    tk_buf_org_used = org2
                    tk_buf_channel_used = tk2_ch
                    if tkp2.get("externalLink"):
                        tiktok_url = str(tkp2["externalLink"]).strip()
                    print(f"  [TikTok Video Buffer-2 OK] id={tiktok_post_id} status={tkp2.get('status')}", flush=True)
        except Exception as exc:
            print(f"  [Buffer-2 Dispatch WARN] {exc}", flush=True)

    # 1C. Direct YouTube Data API v3 Shorts Upload (0 Make ops, 2x/day on Morning & Evening!)
    if en_yt and has_reel and not youtube_url and not yt_buf_post_id and yt_client_id and yt_client_secret and yt_refresh_token:
        try:
            youtube_url = upload_youtube_short_direct(
                yt_client_id,
                yt_client_secret,
                yt_refresh_token,
                local_reel_path,
                yt_title,
                yt_desc,
                video_url=video_url,
            )
        except Exception as exc:
            print(f"  [YouTube Shorts Direct WARN] {exc}", flush=True)

    # 2. LinkedIn via existing LinkedIn Cloud Webhook
    if not en_li:
        print("  [LinkedIn PAUSED] Skipped via config/platform_toggles.json (manual posting mode).", flush=True)
    elif linkedin_webhook_url:
        try:
            linkedin_url = publish_linkedin_webhook(linkedin_webhook_url, manifest, is_video=is_video)
        except Exception as exc:
            print(f"  [LinkedIn WARN] {exc}", flush=True)
    else:
        print("  [WARN] LINKEDIN_WEBHOOK_URL not set — skipping direct LinkedIn publish.", flush=True)

    # 3. Resolve live permalinks inside GitHub Actions (0 Make Sleep/poll ops!)
    # TikTok & YouTube Shorts video transcoding typically takes 2-4 minutes via Buffer,
    # so we poll up to ~5 minutes and exit immediately once every pending permalink resolves.
    need_x = bool(en_x and buffer_token and x_post_id and x_url == FALLBACK_URLS["x"])
    need_t = bool(en_threads and buffer_token and threads_post_id and threads_url == FALLBACK_URLS["threads"])
    need_tk = bool(en_tiktok and tk_buf_token_used and tiktok_post_id and not tiktok_url)
    need_yt = bool(en_yt and yt_buf_token_used and yt_buf_post_id and not youtube_url)
    if need_x or need_t or need_tk or need_yt:
        wait_sec = 25 if (is_video or need_tk or need_yt) else 14
        max_attempts = 16 if (need_tk or need_yt) else 3
        poll_interval = 18 if (need_tk or need_yt) else 10
        print(
            f"  [Buffer Link Poll] Waiting {wait_sec}s (then up to {max_attempts} checks every {poll_interval}s) for live permalinks...",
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
                        print(f"  [X Publish ERROR] {err_x or 'Buffer reported error'}", flush=True)
                        need_x = False
                except Exception as exc:
                    print(f"  [X Link Poll WARN] {exc}", flush=True)
            if need_t:
                try:
                    found_t, st_t, err_t = buffer_fetch_post_status(buffer_token, buffer_org_id, threads_channel_id, threads_post_id)
                    if found_t:
                        threads_url = found_t
                        need_t = False
                    elif st_t == "error":
                        print(f"  [Threads Publish ERROR] {err_t or 'Buffer reported error'}", flush=True)
                        need_t = False
                except Exception as exc:
                    print(f"  [Threads Link Poll WARN] {exc}", flush=True)
            if need_tk:
                try:
                    found_tk, st_tk, err_tk = buffer_fetch_post_status(tk_buf_token_used, tk_buf_org_used, tk_buf_channel_used, tiktok_post_id)
                    if found_tk:
                        tiktok_url = found_tk
                        need_tk = False
                        print(f"  [TikTok Permalink Resolved] {tiktok_url} (attempt {attempt + 1}/{max_attempts})", flush=True)
                    elif st_tk == "error":
                        print(f"  [TikTok Publish ERROR] {err_tk or 'Buffer reported error'}", flush=True)
                        tiktok_failed = True
                        need_tk = False
                except Exception as exc:
                    print(f"  [TikTok Link Poll WARN] {exc}", flush=True)
            if need_yt:
                try:
                    found_yt, st_yt, err_yt = buffer_fetch_post_status(yt_buf_token_used, yt_buf_org_used, yt_buf_channel_used, yt_buf_post_id)
                    if found_yt:
                        youtube_url = found_yt
                        need_yt = False
                        print(f"  [YouTube Permalink Resolved] {youtube_url} (attempt {attempt + 1}/{max_attempts})", flush=True)
                    elif st_yt == "error":
                        print(f"  [YouTube Publish ERROR] {err_yt or 'Buffer reported error'}", flush=True)
                        youtube_failed = True
                        need_yt = False
                except Exception as exc:
                    print(f"  [YouTube Link Poll WARN] {exc}", flush=True)
            if not (need_x or need_t or need_tk or need_yt):
                break
            if attempt < max_attempts - 1:
                time.sleep(poll_interval)

    if tiktok_post_id and not tiktok_url and not tiktok_failed:
        tiktok_url = FALLBACK_URLS["tiktok"]
        print(f"  [TikTok Permalink Fallback] Still transcoding after poll -> using profile link {tiktok_url}", flush=True)

    print(
        f"  [Resolved Links] LinkedIn={linkedin_url} | X={x_url} | Threads={threads_url} | "
        f"TikTok={tiktok_url or ('PAUSED' if not en_tiktok else '(not connected)')} | "
        f"Instagram={'ACTIVE' if en_ig else 'PAUSED'} | YouTube={'ACTIVE' if en_yt else 'PAUSED'}",
        flush=True,
    )

    extra_link_lines = [u for u in (tiktok_url, youtube_url) if u]
    extra_links = ("\n" + "\n".join(extra_link_lines)) if extra_link_lines else ""

    # 4. Dispatch ONE ultra-lean webhook to Make.com (YouTube Shorts + FB + optional IG + Slack #socials!)
    if not en_ig:
        print("  [Instagram PAUSED] Sending publish_instagram=false to Make.com (manual posting mode).", flush=True)

    if en_fb or en_ig or en_yt:
        make_payload = {
            "day_label": day_label,
            "media_type": media_type,
            "title": _clean_title(manifest),
            "video_url": video_url,
            "facebook_img_url": fb_img_url if en_fb else "",
            "facebook_caption": (manifest.get("facebook_caption") or "").strip() if en_fb else "",
            "instagram_img_url": ig_img_url if en_ig else "",
            "instagram_caption": (manifest.get("instagram_caption") or "").strip() if en_ig else "",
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
        code, body = _http_json(make_webhook_url, make_payload, {}, timeout=90)
        if code >= 400:
            raise RuntimeError(f"Make.com Ultra-Lean Webhook failed (HTTP {code}): {str(body)[:260]}")
        print(f"  [Make.com Ultra-Lean Webhook OK] HTTP {code} -> {str(body)[:120]}", flush=True)
    else:
        print("  [Make.com PAUSED] Facebook, Instagram, and YouTube are all paused — skipping Make.com webhook.", flush=True)

    # 5. Record idempotent publish lock in state/published_waves.json
    pub_log.setdefault("waves", []).append(
        {
            "wave_key": wave_key,
            "day_label": day_label,
            "media_type": media_type,
            "published_at_utc": datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
            "paused_platforms": paused_list,
            "linkedin_url": linkedin_url if en_li else "PAUSED",
            "x_url": x_url if en_x else "PAUSED",
            "threads_url": threads_url if en_threads else "PAUSED",
            "tiktok_url": tiktok_url if en_tiktok else "PAUSED",
            "youtube_url": youtube_url if en_yt else "PAUSED",
        }
    )
    save_published_log(pub_log)
    print(f"[PUBLISH COMPLETE] {day_label} dispatched across {len(active_list)} active platform(s) (paused: {paused_list or 'none'}).", flush=True)


if __name__ == "__main__":
    main()
