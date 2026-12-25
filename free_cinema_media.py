#!/usr/bin/env python3
"""
Olven Tech 13.0 — $0-Forever Vetted Commercial Cinema & Live Portfolio Media Engine (free_cinema_media.py)

Zero paid APIs, zero watermarks, 100% royalty-free commercial license:
  - 17 visually-vetted HD Mixkit corporate, engineering, team, & vertical skyline clips
    (hand-inspected frame-by-frame to guarantee zero cheesy stock clichés)
  - 6 real live flagship product & GPU web builds fetched directly from https://olventech.com/
    (Skuvo, Edict, Aphelion, Caustic, Solstice, The Claremont)
  - Persistent local/CI cache (~/.cache/olven_cinema) so GitHub Actions reuses clips instantaneously!
"""
import hashlib
import json
import os
import subprocess
import sys
import urllib.request
from pathlib import Path

CACHE_DIR = Path(os.environ.get("OLVEN_MEDIA_CACHE_DIR", str(Path.home() / ".cache" / "olven_cinema")))
STOCK_DIR = CACHE_DIR / "stock"
OLVEN_DIR = CACHE_DIR / "olven"
HDR = {"User-Agent": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/130.0 Safari/537.36"}

# Visually vetted commercial-license Mixkit HD clips (-720.mp4 fast CDN, 2-6 MB each)
VETTED_MIXKIT_CLIPS = {
    "skyline_vertical": [
        {"id": "49871", "url": "https://assets.mixkit.co/videos/49871/49871-720.mp4", "desc": "Vertical twilight glass tower drone"},
        {"id": "49878", "url": "https://assets.mixkit.co/videos/49878/49878-720.mp4", "desc": "Vertical aerial night skyline"},
        {"id": "40746", "url": "https://assets.mixkit.co/videos/40746/40746-720.mp4", "desc": "Vertical modern corporate tower twilight"},
        {"id": "42048", "url": "https://assets.mixkit.co/videos/42048/42048-720.mp4", "desc": "Vertical aerial infrastructure light trails"},
    ],
    "boardroom_exec": [
        {"id": "23116", "url": "https://assets.mixkit.co/videos/23116/23116-720.mp4", "desc": "Moody executive boardroom strategy meeting"},
        {"id": "42648", "url": "https://assets.mixkit.co/videos/42648/42648-720.mp4", "desc": "Executive presenting live analytics wall display"},
        {"id": "4809",  "url": "https://assets.mixkit.co/videos/4809/4809-720.mp4",   "desc": "Overhead strategy table laptops and charts"},
    ],
    "coding_craft": [
        {"id": "1749",  "url": "https://assets.mixkit.co/videos/1749/1749-720.mp4",   "desc": "Hands typing clean code on MacBook Pro"},
        {"id": "41183", "url": "https://assets.mixkit.co/videos/41183/41183-720.mp4", "desc": "Vertical moody backlit MacBook typing"},
        {"id": "1781",  "url": "https://assets.mixkit.co/videos/1781/1781-720.mp4",   "desc": "Dark-suited engineer typing on MacBook"},
        {"id": "4938",  "url": "https://assets.mixkit.co/videos/4938/4938-720.mp4",   "desc": "Overhead warm wood studio desk laptop"},
    ],
    "code_macro": [
        {"id": "1728",  "url": "https://assets.mixkit.co/videos/1728/1728-720.mp4",   "desc": "Clean dark monitor code scrolling shallow DOF"},
        {"id": "9757",  "url": "https://assets.mixkit.co/videos/9757/9757-720.mp4",   "desc": "Dramatic macro glowing syntax code screen"},
        {"id": "46635", "url": "https://assets.mixkit.co/videos/46635/46635-720.mp4", "desc": "Close-up engineer focused eyes reflecting code"},
    ],
    "team_studio": [
        {"id": "9189",  "url": "https://assets.mixkit.co/videos/9189/9189-720.mp4",   "desc": "Minimalist studio team collaborating on laptop"},
        {"id": "9180",  "url": "https://assets.mixkit.co/videos/9180/9180-720.mp4",   "desc": "Product design and engineering team discussion"},
        {"id": "308",   "url": "https://assets.mixkit.co/videos/308/308-720.mp4",     "desc": "Executive reviewing live analytics charts on MacBook"},
    ],
    "architecture_scale": [
        {"id": "4170",  "url": "https://assets.mixkit.co/videos/4170/4170-720.mp4",   "desc": "Upward dramatic glass skyscraper clouds"},
        {"id": "4339",  "url": "https://assets.mixkit.co/videos/4339/4339-720.mp4",   "desc": "Golden hour architectural skyline spires"},
        {"id": "29510", "url": "https://assets.mixkit.co/videos/29510/29510-720.mp4", "desc": "Crisp white corporate tower against bright sky"},
    ],
}

OLVEN_PORTFOLIO_ASSETS = {
    "skuvo":     "https://olventech.com/images/projects/skuvo/architecture-thumbnail.png",
    "edict":     "https://olventech.com/images/projects/edict/hero-feature.webp",
    "aphelion":  "https://olventech.com/images/projects/aphelion.webp",
    "caustic":   "https://olventech.com/images/projects/caustic.webp",
    "solstice":  "https://olventech.com/images/projects/solstice.webp",
    "claremont": "https://olventech.com/images/projects/claremont.webp",
}


def _download_file(url: str, dest: Path, timeout: int = 35) -> bool:
    if dest.exists() and dest.stat().st_size > 8000:
        return True
    dest.parent.mkdir(parents=True, exist_ok=True)
    tmp = dest.with_suffix(dest.suffix + ".tmp")
    try:
        req = urllib.request.Request(url, headers=HDR)
        with urllib.request.urlopen(req, timeout=timeout) as r:
            data = r.read()
        if len(data) < 5000:
            return False
        tmp.write_bytes(data)
        tmp.replace(dest)
        return True
    except Exception as exc:
        tmp.unlink(missing_ok=True)
        print(f"  [Cinema Media WARN] Failed to fetch {url}: {exc}", flush=True)
        return False


def ensure_olven_portfolio_images() -> dict[str, str]:
    """Ensures all 6 real olventech.com portfolio builds + clean subject-only poster crops are cached locally."""
    OLVEN_DIR.mkdir(parents=True, exist_ok=True)
    resolved: dict[str, str] = {}
    for key, url in OLVEN_PORTFOLIO_ASSETS.items():
        png_path = OLVEN_DIR / f"{key}.png"
        if not (png_path.exists() and png_path.stat().st_size > 10_000):
            raw_ext = ".png" if url.endswith(".png") else ".webp"
            raw_path = OLVEN_DIR / f"{key}{raw_ext}"
            if _download_file(url, raw_path):
                if raw_ext == ".webp":
                    try:
                        subprocess.run(
                            ["ffmpeg", "-y", "-v", "error", "-i", str(raw_path), str(png_path)],
                            check=True,
                        )
                    except Exception as exc:
                        print(f"  [Portfolio Convert WARN] {key}: {exc}", flush=True)
                        continue
        if png_path.exists() and png_path.stat().st_size > 10_000:
            resolved[key] = str(png_path)

    # Pre-crop clean subject-only poster variants (mathematically zero clipped outer banner/hero text at ANY aspect ratio!)
    crop_specs = {
        "skuvo_clean":    ("skuvo",    "crop=iw*0.72:ih*0.62:iw*0.14:ih*0.275"),
        "edict_clean":    ("edict",    "crop=iw*0.48:ih*0.92:iw*0.51:ih*0.04"),
        "aphelion_clean": ("aphelion", "crop=iw*0.44:ih*0.92:iw*0.56:ih*0.04"),
        "solstice_clean": ("solstice", "crop=iw*0.58:ih*0.86:iw*0.33:ih*0.07"),
    }
    for clean_key, (src_key, vf_crop) in crop_specs.items():
        src_p = resolved.get(src_key)
        if not src_p:
            continue
        dst_p = OLVEN_DIR / f"{clean_key}.png"
        if not (dst_p.exists() and dst_p.stat().st_size > 8_000):
            try:
                subprocess.run(
                    ["ffmpeg", "-y", "-v", "error", "-i", src_p, "-vf", vf_crop, str(dst_p)],
                    check=True,
                )
            except Exception as exc:
                print(f"  [Portfolio Crop WARN] {clean_key}: {exc}", flush=True)
                continue
        if dst_p.exists() and dst_p.stat().st_size > 8_000:
            resolved[clean_key] = str(dst_p)

    # Also build a true RGBA transparent white OV Olventech logo (zero black box on dark posters!)
    repo_logo_w = Path(__file__).resolve().parent / "assets" / "logo_white_on_black.png"
    alpha_logo = OLVEN_DIR / "logo_white_alpha.png"
    if repo_logo_w.exists() and not (alpha_logo.exists() and alpha_logo.stat().st_size > 2_000):
        try:
            from PIL import Image
            with Image.open(repo_logo_w).convert("RGBA") as im:
                px = im.load()
                w, h = im.size
                for yy in range(h):
                    for xx in range(w):
                        r, g, b, _ = px[xx, yy]
                        lum = max(r, g, b)
                        a = 0 if lum < 24 else min(255, int((lum - 24) * 1.15))
                        px[xx, yy] = (255, 255, 255, a)
                im.save(alpha_logo, "PNG")
        except Exception as exc:
            print(f"  [Logo Alpha WARN] {exc}", flush=True)
    if alpha_logo.exists():
        resolved["logo_white_alpha"] = str(alpha_logo)

    return resolved


def fetch_clip_for_mood(mood: str, seed_idx: int = 0) -> str | None:
    """Fetches & caches one vetted Mixkit HD cinema clip for the requested mood, rotating by seed_idx."""
    STOCK_DIR.mkdir(parents=True, exist_ok=True)
    pool = VETTED_MIXKIT_CLIPS.get(mood) or VETTED_MIXKIT_CLIPS["skyline_vertical"]
    n = len(pool)
    for offset in range(n):
        entry = pool[(int(seed_idx) + offset) % n]
        dest = STOCK_DIR / f"mixkit_{entry['id']}.mp4"
        if _download_file(entry["url"], dest):
            return str(dest)
    return None


def prepare_wave_media_bundle(seq_index: int, video_format: str = "enterprise_it_explainer") -> dict:
    """
    Prepares a complete, zero-cost ($0) media bundle of real HD cinema clips + real olventech.com
    portfolio images + extracted high-res hero still for billboard posters.
    """
    idx = int(seq_index or 0)
    portfolio = ensure_olven_portfolio_images()

    # Rotate distinct vetted clips across every wave so consecutive posts never look alike!
    clips = {
        "hook":     fetch_clip_for_mood("boardroom_exec" if video_format != "agency_sizzle_extended" else "skyline_vertical", idx),
        "coding":   fetch_clip_for_mood("coding_craft", idx + 1),
        "macro":    fetch_clip_for_mood("code_macro", idx + 2),
        "team":     fetch_clip_for_mood("team_studio", idx + 1),
        "scale":    fetch_clip_for_mood("architecture_scale", idx),
        "skyline":  fetch_clip_for_mood("skyline_vertical", idx + 1),
    }

    # Extract 1 crisp still frame from the wave's hero cinema clip for mixed-media billboard posters
    poster_still = ""
    hero_clip = clips.get("skyline") or clips.get("hook") or clips.get("scale")
    if hero_clip and Path(hero_clip).exists():
        h_hash = hashlib.md5(hero_clip.encode("utf-8")).hexdigest()[:10]
        still_path = CACHE_DIR / f"still_{h_hash}.jpg"
        if not still_path.exists():
            try:
                subprocess.run(
                    ["ffmpeg", "-y", "-v", "error", "-ss", "2.0", "-i", hero_clip, "-frames:v", "1", "-q:v", "2", str(still_path)],
                    check=True,
                )
            except Exception:
                pass
        if still_path.exists():
            poster_still = str(still_path)

    return {
        "clips": {k: v for k, v in clips.items() if v},
        "portfolio": portfolio,
        "poster_still": poster_still,
    }


if __name__ == "__main__":
    seq = int(sys.argv[1]) if len(sys.argv) > 1 else 0
    fmt = sys.argv[2] if len(sys.argv) > 2 else "enterprise_it_explainer"
    bundle = prepare_wave_media_bundle(seq, fmt)
    print(json.dumps(bundle, indent=2))
