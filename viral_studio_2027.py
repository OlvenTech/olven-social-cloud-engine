#!/usr/bin/env python3
"""
Olven Tech 11.0 — 2027 Hyper-Viral AI Content & Cinema Visual Studio

Powers the 2027 social traction upgrade across TikTok, YouTube Shorts, Facebook, X, Threads,
Instagram, and LinkedIn:
  1. Broad 2027 Viral Signal Harvester (Google News AI/Tech RSS, TechCrunch AI, The Verge AI,
     Reddit r/artificial & r/singularity & r/LocalLLaMA, Hacker News Front Page, Dev.to Top AI).
  2. 3-Format Viral Roulette (strictly non-repeating):
       - cinema_ai_minidoc      : Bespoke Gemini AI cinema keyframes + Ken Burns + glass HUD + kinetic captions
       - live_screen_drama      : Animated 2027 macOS/iOS glass UI drama (notifications, terminal, split-screen)
       - editorial_visual_essay : Wired x A24 x Apple kinetic typography slam + AI sculptural hero + stat reveal
  3. Gemini Native AI Image Generator (Nano Banana 2.1 / Gemini 3.1 Flash Image / Imagen cascade)
     with strict zero-text art direction and Pillow EXIF/C2PA stripping.
  4. High-CTR 2027 Fireship x Cleo Abram curated fallback bank (zero dry enterprise jargon).
"""
import base64
import copy
import datetime
import hashlib
import html as html_lib
import io
import json
import os
import random
import re
import time
import urllib.error
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET
from pathlib import Path
from zoneinfo import ZoneInfo

PKT = ZoneInfo("Asia/Karachi")

VIRAL_FORMATS_2027 = [
    "cinema_ai_minidoc",
    "live_screen_drama",
    "editorial_visual_essay",
]

POSTER_LAYOUTS_2027 = [
    "cinema_bleed_cover",
    "editorial_split_magazine",
    "floating_glass_hud",
    "high_impact_stat_cover",
]

# Alternating dark/light visual worlds guarantee high RGB spatial distance (>80) on every consecutive post
WORLDS_2027_ROTATION = [
    "cinema_obsidian_cobalt",   # Dark obsidian + electric cobalt
    "editorial_ivory_crimson",  # Warm magazine ivory + crimson
    "cinema_carbon_emerald",    # Deep carbon + signal emerald
    "editorial_paper_amber",    # Crisp studio stone + solar amber
]

LIGHT_WORLDS_2027 = {"editorial_ivory_crimson", "editorial_paper_amber", "mono_pure_white", "mono_arch_gray"}
DARK_WORLDS_2027 = {"cinema_obsidian_cobalt", "cinema_carbon_emerald", "mono_pure_black", "mono_obsidian_grid"}

WORLD_LABELS_2027 = {
    "cinema_obsidian_cobalt":  "2027 Obsidian Cinema · Electric Cobalt",
    "editorial_ivory_crimson": "2027 Editorial Ivory · Signal Crimson",
    "cinema_carbon_emerald":   "2027 Carbon Studio · Signal Emerald",
    "editorial_paper_amber":   "2027 Studio Stone · Solar Amber",
}

ACCENT_BY_WORLD = {
    "cinema_obsidian_cobalt":  {"name": "blue",  "hex": "#0070FF", "glow": "rgba(0,112,255,0.42)"},
    "editorial_ivory_crimson": {"name": "red",   "hex": "#FF2D2D", "glow": "rgba(255,45,45,0.36)"},
    "cinema_carbon_emerald":   {"name": "green", "hex": "#00E676", "glow": "rgba(0,230,118,0.38)"},
    "editorial_paper_amber":   {"name": "amber", "hex": "#FF9500", "glow": "rgba(255,149,0,0.38)"},
}

# Native Gemini image generation models first (generateContent), then Imagen REST (:predict)
GEMINI_NATIVE_IMAGE_MODELS = [
    "gemini-nano-banana-2.1",
    "gemini-3.1-flash-image-preview",
    "gemini-2.5-flash-image",
    "gemini-2.0-flash-exp-image-generation",
]
IMAGEN_PREDICT_MODELS = [
    "imagen-4.0-fast-generate-001",
    "imagen-3.0-generate-002",
]
_DEAD_IMAGE_MODELS: set[str] = set()

VIRAL_BOOST_TERMS = {
    "ai", "agent", "agents", "openai", "anthropic", "claude", "gemini", "gpt", "nvidia",
    "apple", "google", "meta", "tesla", "robot", "robotics", "humanoid", "laptop", "iphone",
    "macbook", "chip", "chips", "silicon", "billion", "million", "free", "open", "local",
    "offline", "replaced", "jobs", "coding", "code", "vibe", "startup", "founder", "founders",
    "billion-dollar", "breakthrough", "leaked", "banned", "warning", "hacked", "security",
    "2027", "future", "voice", "video", "model", "models", "reasoning", "autonomous", "brain",
    "battery", "quantum", "browser", "app", "apps", "saas", "automation", "speed", "instant",
}

BORING_PENALTY_TERMS = {
    "rfc", "posix", "syscall", "netbsd", "freebsd", "makefile", "glibc", "linker", "cobol",
    "fortran", "netsuite", "erp", "csv", "edi", "sftp", "xml", "soap", "compliance", "audit",
    "obituary", "book review", "retrospective", "1970", "1980", "1990", "gameboy", "baldur",
}


def _http_get_text(url: str, timeout: int = 7, max_bytes: int = 240_000) -> str:
    req = urllib.request.Request(
        url,
        headers={
            "User-Agent": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36",
            "Accept": "application/rss+xml, application/xml, application/json, text/xml, text/html;q=0.9, */*;q=0.8",
        },
    )
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return resp.read(max_bytes).decode("utf-8", errors="ignore")


def _parse_rss_feed(xml_text: str, source_name: str, limit: int = 10) -> list[dict]:
    items: list[dict] = []
    if not xml_text or "<" not in xml_text:
        return items
    try:
        root = ET.fromstring(xml_text)
    except Exception:
        return items

    # RSS <item>
    for item in root.findall(".//item")[:limit]:
        title = html_lib.unescape((item.findtext("title") or "").strip())
        link = (item.findtext("link") or "").strip()
        desc = re.sub(r"<[^>]+>", " ", html_lib.unescape((item.findtext("description") or "").strip()))
        desc = re.sub(r"\s+", " ", desc).strip()[:280]
        if title:
            items.append({"title": title, "url": link, "source": source_name, "summary": desc})

    # Atom <entry>
    if not items:
        ns = {"a": "http://www.w3.org/2005/Atom"}
        for entry in root.findall(".//a:entry", ns)[:limit]:
            title = html_lib.unescape((entry.findtext("a:title", default="", namespaces=ns) or "").strip())
            link_el = entry.find("a:link", ns)
            link = (link_el.get("href") if link_el is not None else "") or ""
            summary = re.sub(r"<[^>]+>", " ", html_lib.unescape((entry.findtext("a:summary", default="", namespaces=ns) or "").strip()))
            summary = re.sub(r"\s+", " ", summary).strip()[:280]
            if title:
                items.append({"title": title, "url": link, "source": source_name, "summary": summary})
    return items


def score_viral_2027_story(title: str, points: int = 0, source: str = "") -> float:
    low = (title or "").lower()
    words = set(re.findall(r"[a-z0-9-]+", low))
    score = float(len(words & VIRAL_BOOST_TERMS) * 14)
    score -= float(len(words & BORING_PENALTY_TERMS) * 28)
    # Shock/concrete digits massively boost 2027 curiosity CTR
    if re.search(r"(\$\d|\d+%|\d+[x×]|\d+\s*(?:b|m|k|billion|million|seconds|mins|hours|gb|gib|tb))", low):
        score += 24.0
    elif re.search(r"\d", low):
        score += 9.0
    # Broad consumer/mainstream AI sources get slight reach bonus over niche code forums
    if source in ("TechCrunch AI", "The Verge AI", "Google News AI", "Reddit AI"):
        score += 12.0
    score += min(float(points), 500.0) / 20.0
    return score


def _fetch_article_excerpt(url: str, max_chars: int = 2400, timeout: int = 5) -> str:
    if not url or not url.startswith(("http://", "https://")):
        return ""
    low = url.lower()
    if any(skip in low for skip in (".pdf", ".zip", ".mp4", "youtube.com", "youtu.be", "x.com/", "twitter.com/", "news.google.com/rss/articles")):
        return ""
    try:
        raw = _http_get_text(url, timeout=timeout, max_bytes=180_000)
        cleaned = re.sub(r"<(script|style|noscript|svg|nav|footer|header)[^>]*>[\s\S]*?</\1>", " ", raw, flags=re.I)
        cleaned = re.sub(r"<[^>]+>", " ", cleaned)
        cleaned = html_lib.unescape(cleaned)
        cleaned = re.sub(r"\s+", " ", cleaned).strip()
        return cleaned[:max_chars] if len(cleaned) >= 260 else ""
    except Exception:
        return ""


def gather_viral_2027_signals() -> dict:
    """
    Pulls broad, mainstream 2027 viral AI, robotics, startup & consumer-tech breakthroughs
    from 6 live sources (Google News AI, TechCrunch AI, The Verge AI, Reddit AI, HN, Dev.to)
    and ranks them by 2027 social-scroll curiosity potential.
    """
    now_utc = datetime.datetime.now(datetime.timezone.utc)
    signals = {
        "timestamp_pkt": datetime.datetime.now(PKT).strftime("%Y-%m-%d %H:%M:%S %Z"),
        "date_utc": now_utc.strftime("%Y-%m-%d"),
        "viral_ai_news": [],
        "reddit_viral": [],
        "hn_frontpage": [],
        "hn_infra_ops": [],
        "devto_architecture": [],
        "lobsters_active": [],
        "article_excerpts": [],
    }

    # 1. Mainstream Viral AI & Tech RSS (Google News, TechCrunch AI, The Verge AI)
    rss_sources = [
        (
            "Google News AI",
            "https://news.google.com/rss/search?q=(AI+OR+OpenAI+OR+Anthropic+OR+Nvidia+OR+robotics+OR+humanoid)+when:3d&hl=en-US&gl=US&ceid=US:en",
            10,
        ),
        ("TechCrunch AI", "https://techcrunch.com/category/artificial-intelligence/feed/", 8),
        ("The Verge AI", "https://www.theverge.com/rss/ai-artificial-intelligence/index.xml", 8),
    ]
    seen_news = set()
    for src_name, url, lim in rss_sources:
        try:
            xml_txt = _http_get_text(url, timeout=7)
            for it in _parse_rss_feed(xml_txt, src_name, limit=lim):
                key = it["title"].lower()[:70]
                if key not in seen_news:
                    seen_news.add(key)
                    signals["viral_ai_news"].append(it)
        except Exception:
            pass

    # 2. Reddit Hot Viral Tech/AI Communities (graceful skip if blocked)
    for sub in ("artificial", "singularity", "LocalLLaMA"):
        try:
            raw = _http_get_text(f"https://www.reddit.com/r/{sub}/hot.json?limit=8", timeout=5)
            data = json.loads(raw)
            for child in (data.get("data") or {}).get("children") or []:
                post = child.get("data") or {}
                t = (post.get("title") or "").strip()
                if t and not post.get("stickied") and int(post.get("score") or 0) >= 60:
                    signals["reddit_viral"].append({
                        "title": t,
                        "points": int(post.get("score") or 0),
                        "comments": int(post.get("num_comments") or 0),
                        "url": post.get("url") or f"https://www.reddit.com{post.get('permalink', '')}",
                        "source": f"r/{sub}",
                    })
        except Exception:
            pass

    # 3. Hacker News Front Page (filtered/scored for viral impact)
    try:
        hn_fp = json.loads(_http_get_text("https://hn.algolia.com/api/v1/search?tags=front_page&hitsPerPage=16", timeout=7))
        for h in hn_fp.get("hits", []):
            if h.get("title"):
                signals["hn_frontpage"].append({
                    "title": h["title"],
                    "points": h.get("points", 0),
                    "comments": h.get("num_comments", 0),
                    "url": h.get("url") or f"https://news.ycombinator.com/item?id={h.get('objectID')}",
                    "source": "Hacker News",
                })
    except Exception:
        pass

    # 4. Dev.to Top AI & Product Stories (7 days)
    seen_dev = set()
    for tag in ("ai", "productivity"):
        try:
            devto = json.loads(_http_get_text(f"https://dev.to/api/articles?tag={tag}&top=7&per_page=6", timeout=6))
            for a in devto:
                u = a.get("url", "")
                if a.get("title") and u not in seen_dev:
                    seen_dev.add(u)
                    signals["devto_architecture"].append({
                        "title": a["title"],
                        "reactions": a.get("public_reactions_count", 0),
                        "url": u,
                        "source": "Dev.to",
                    })
        except Exception:
            pass

    # Rank all candidates by 2027 viral curiosity potential and fetch deep excerpts for top 4
    candidates: list[tuple[float, str, str, str]] = []
    seen_u = set()
    for bucket in (signals["viral_ai_news"], signals["reddit_viral"], signals["hn_frontpage"], signals["devto_architecture"]):
        for item in bucket:
            t = (item.get("title") or "").strip()
            u = (item.get("url") or "").strip()
            src = item.get("source", "")
            pts = int(item.get("points", item.get("reactions", 0)) or 0)
            if not t:
                continue
            sc = score_viral_2027_story(t, pts, src)
            item["viral_score"] = round(sc, 1)
            if u and u not in seen_u:
                seen_u.add(u)
                candidates.append((sc, t, u, item.get("summary", "")))

    # Sort each bucket by viral_score descending so the prompt leads with the juiciest viral stories
    for k in ("viral_ai_news", "reddit_viral", "hn_frontpage", "devto_architecture"):
        signals[k].sort(key=lambda x: x.get("viral_score", 0.0), reverse=True)

    candidates.sort(key=lambda x: x[0], reverse=True)
    for _, title, u, summary in candidates[:12]:
        if len(signals["article_excerpts"]) >= 4:
            break
        excerpt = _fetch_article_excerpt(u, max_chars=2200, timeout=5)
        if excerpt:
            signals["article_excerpts"].append({"title": title, "url": u, "excerpt": excerpt})
        elif summary and len(summary) >= 80:
            signals["article_excerpts"].append({"title": title, "url": u, "excerpt": summary})

    return signals


def choose_next_2027_rig(memory: dict, seq_index: int) -> dict:
    """
    Rotates viral_format (cinema_ai_minidoc -> live_screen_drama -> editorial_visual_essay),
    poster_layout (4 distinct 2027 covers), and Dark <-> Light visual worlds so NO two consecutive
    waves ever look or feel the same!
    """
    entries = memory.get("entries", [])
    recent_formats = [e.get("viral_format") for e in entries[-2:] if e.get("viral_format") in VIRAL_FORMATS_2027]
    avail_formats = [f for f in VIRAL_FORMATS_2027 if f not in recent_formats] or list(VIRAL_FORMATS_2027)
    viral_format = avail_formats[int(seq_index) % len(avail_formats)]

    recent_layouts = [e.get("poster_layout") for e in entries[-2:] if e.get("poster_layout") in POSTER_LAYOUTS_2027]
    avail_layouts = [l for l in POSTER_LAYOUTS_2027 if l not in recent_layouts] or list(POSTER_LAYOUTS_2027)
    poster_layout = avail_layouts[int(seq_index) % len(avail_layouts)]

    last_world = ""
    for e in reversed(entries):
        if e.get("visual_archetype"):
            last_world = e["visual_archetype"]
            break

    if last_world in WORLDS_2027_ROTATION:
        world = WORLDS_2027_ROTATION[(WORLDS_2027_ROTATION.index(last_world) + 1) % len(WORLDS_2027_ROTATION)]
    else:
        want_dark = (last_world in LIGHT_WORLDS_2027) if last_world else True
        pool = ["cinema_obsidian_cobalt", "cinema_carbon_emerald"] if want_dark else ["editorial_ivory_crimson", "editorial_paper_amber"]
        world = pool[int(seq_index) % len(pool)]

    accent = ACCENT_BY_WORLD[world]
    return {
        "viral_format": viral_format,
        "poster_layout": poster_layout,
        "visual_archetype": world,
        "accent_name": accent["name"],
        "accent_hex": accent["hex"],
        "accent_glow": accent["glow"],
        "reel_mode": f"olven_11_0_{viral_format}",
    }


def _save_clean_image_strip_exif(img_bytes: bytes, out_path: Path, target_size: tuple[int, int] | None = None) -> Path:
    """Re-encodes image via Pillow with ZERO EXIF / PNG tEXt / C2PA AI generator metadata."""
    from PIL import Image, ImageOps

    with Image.open(io.BytesIO(img_bytes)) as im:
        rgb = im.convert("RGB")
        if target_size:
            rgb = ImageOps.fit(rgb, target_size, method=Image.Resampling.LANCZOS)
        out_path.parent.mkdir(parents=True, exist_ok=True)
        if out_path.suffix.lower() in (".jpg", ".jpeg"):
            rgb.save(out_path, format="JPEG", quality=92, optimize=True)
        else:
            rgb.save(out_path, format="PNG", optimize=True)
    return out_path


def _gemini_native_image_request(api_key: str, model: str, prompt: str, aspect_ratio: str) -> bytes | None:
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"
    payload = {
        "contents": [{"role": "user", "parts": [{"text": prompt}]}],
        "generationConfig": {
            "responseModalities": ["IMAGE", "TEXT"],
            "imageConfig": {"aspectRatio": aspect_ratio},
        },
    }
    req = urllib.request.Request(
        url,
        data=json.dumps(payload).encode("utf-8"),
        headers={"Content-Type": "application/json", "x-goog-api-key": api_key},
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=75) as resp:
            data = json.loads(resp.read().decode("utf-8"))
        for cand in data.get("candidates") or []:
            for part in (cand.get("content") or {}).get("parts") or []:
                inline = part.get("inlineData") or part.get("inline_data")
                if inline and inline.get("data"):
                    return base64.b64decode(inline["data"])
    except urllib.error.HTTPError as he:
        err = he.read().decode("utf-8", errors="ignore")[:180]
        if he.code in (400, 403, 404, 429):
            # If imageConfig isn't accepted by an older model, retry once without imageConfig
            if he.code == 400 and "imageConfig" in err:
                payload["generationConfig"].pop("imageConfig", None)
                req2 = urllib.request.Request(
                    url,
                    data=json.dumps(payload).encode("utf-8"),
                    headers={"Content-Type": "application/json", "x-goog-api-key": api_key},
                    method="POST",
                )
                try:
                    with urllib.request.urlopen(req2, timeout=75) as resp2:
                        d2 = json.loads(resp2.read().decode("utf-8"))
                    for cand in d2.get("candidates") or []:
                        for part in (cand.get("content") or {}).get("parts") or []:
                            inline = part.get("inlineData") or part.get("inline_data")
                            if inline and inline.get("data"):
                                return base64.b64decode(inline["data"])
                except Exception:
                    pass
            if he.code in (403, 404) or (he.code == 429 and ("quota" in err.lower() or "billing" in err.lower())):
                _DEAD_IMAGE_MODELS.add(model)
        print(f"  [AI Cinema Image] {model} HTTP {he.code}: {err}", flush=True)
    except Exception as exc:
        print(f"  [AI Cinema Image] {model} error: {exc}", flush=True)
    return None


def _imagen_predict_request(api_key: str, model: str, prompt: str, aspect_ratio: str) -> bytes | None:
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:predict"
    payload = {
        "instances": [{"prompt": prompt}],
        "parameters": {
            "sampleCount": 1,
            "aspectRatio": aspect_ratio,
            "personGeneration": "allow_adult",
        },
    }
    req = urllib.request.Request(
        url,
        data=json.dumps(payload).encode("utf-8"),
        headers={"Content-Type": "application/json", "x-goog-api-key": api_key},
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=75) as resp:
            data = json.loads(resp.read().decode("utf-8"))
        preds = data.get("predictions") or []
        if preds and preds[0].get("bytesBase64Encoded"):
            return base64.b64decode(preds[0]["bytesBase64Encoded"])
    except urllib.error.HTTPError as he:
        err = he.read().decode("utf-8", errors="ignore")[:180]
        if he.code in (403, 404) or (he.code == 429 and ("quota" in err.lower() or "billing" in err.lower())):
            _DEAD_IMAGE_MODELS.add(model)
        print(f"  [Imagen] {model} HTTP {he.code}: {err}", flush=True)
    except Exception as exc:
        print(f"  [Imagen] {model} error: {exc}", flush=True)
    return None


def generate_gemini_studio_image(
    api_key: str,
    prompt: str,
    out_path: Path,
    aspect_ratio: str = "9:16",
    target_size: tuple[int, int] | None = None,
) -> Path | None:
    """
    Generates a cinema-grade 2027 editorial photograph / 3D studio render via Gemini Image API
    (zero-text art direction + full EXIF/C2PA stripping via Pillow).
    """
    if not api_key or not prompt.strip():
        return None

    full_prompt = (
        f"{prompt.strip()}. "
        "Shot on ARRI Alexa 35 & Leica 50mm f/1.4 macro lens, 2027 Apple Keynote meets A24 cinema lighting, "
        "tactile brushed titanium, optical glass, obsidian stone, volumetric rim light, shallow depth of field, "
        "ultra-clean composition with generous negative space for editorial typography. "
        "STRICT RULES: ZERO text, ZERO words, ZERO letters, ZERO numbers, ZERO watermarks, ZERO logos, "
        "NO cheesy purple/pink neon gradients, NO cartoon clip art."
    )

    override = os.environ.get("GEMINI_IMAGE_MODEL", "").strip()
    native_list = ([override] if override else []) + [m for m in GEMINI_NATIVE_IMAGE_MODELS if m != override]

    for model in native_list:
        if model in _DEAD_IMAGE_MODELS:
            continue
        raw = _gemini_native_image_request(api_key, model, full_prompt, aspect_ratio)
        if raw and len(raw) > 12_000:
            saved = _save_clean_image_strip_exif(raw, out_path, target_size=target_size)
            print(f"  [AI Cinema Image PASS via {model}] -> {saved.name} ({saved.stat().st_size // 1024} KB)", flush=True)
            return saved

    for model in IMAGEN_PREDICT_MODELS:
        if model in _DEAD_IMAGE_MODELS:
            continue
        raw = _imagen_predict_request(api_key, model, full_prompt, aspect_ratio)
        if raw and len(raw) > 12_000:
            saved = _save_clean_image_strip_exif(raw, out_path, target_size=target_size)
            print(f"  [AI Cinema Image PASS via {model}] -> {saved.name} ({saved.stat().st_size // 1024} KB)", flush=True)
            return saved

    return None


def generate_2027_viral_assets(spec: dict, out_dir: Path, api_key: str) -> dict:
    """
    Generates format-tailored AI cinema visuals into out_dir and attaches paths onto spec:
      - cinema_ai_minidoc      : 3 bespoke 9:16 cinema scenes (scene_1..3.jpg) + hero_art.png
      - editorial_visual_essay : 2 bespoke cinema visuals (scene_1.jpg, scene_2.jpg) + hero_art.png
      - live_screen_drama      : 1 atmospheric studio backdrop (scene_1.jpg) + hero_art.png
    """
    out_dir.mkdir(parents=True, exist_ok=True)
    vfmt = spec.get("viral_format") or "cinema_ai_minidoc"
    prompts = spec.get("scene_prompts") or []
    headline = spec.get("headline", "Futuristic AI computing hardware in dark architectural studio")
    if not isinstance(prompts, list) or not prompts:
        prompts = [
            f"Dramatic macro studio photograph symbolizing: {headline}, dark obsidian architectural desk, single glowing cobalt light beam, hyper-detailed glass and brushed titanium",
            f"Cinematic close-up of futuristic silicon processor refracting light through crystal prism, moody volumetric fog, editorial photography",
            f"Minimalist sleek laptop emitting crisp emerald optical aura on dark concrete slab, ultra-sharp architectural composition",
        ]
    while len(prompts) < 3:
        prompts.append(prompts[-1])

    max_scenes = 3 if vfmt == "cinema_ai_minidoc" else (2 if vfmt == "editorial_visual_essay" else 1)
    generated_scenes: list[str] = []

    if api_key:
        for idx in range(max_scenes):
            dst = out_dir / f"scene_{idx + 1}.jpg"
            saved = generate_gemini_studio_image(
                api_key=api_key,
                prompt=str(prompts[idx]),
                out_path=dst,
                aspect_ratio="9:16",
                target_size=(1080, 1920),
            )
            if saved and saved.exists():
                generated_scenes.append(str(saved))
            else:
                generated_scenes.append("")
            if idx < max_scenes - 1 and saved:
                time.sleep(1.2)
    else:
        print("  [Stage 3 2027 Cinema] No GEMINI_API_KEY in env — using procedural 2027 Cinema 3D studio backdrops.", flush=True)

    # Derive poster hero_art.png cleanly from scene_1 (zero extra API call, consistent story branding!)
    hero_path = out_dir / "hero_art.png"
    first_ok = next((Path(p) for p in generated_scenes if p and Path(p).exists()), None)
    if first_ok:
        _save_clean_image_strip_exif(first_ok.read_bytes(), hero_path, target_size=(1200, 1500))
        spec["hero_art_path"] = str(hero_path)
    else:
        spec["hero_art_path"] = ""

    spec["scene_images"] = generated_scenes
    spec["ai_images_generated"] = sum(1 for p in generated_scenes if p)
    return {
        "hero_art_path": spec["hero_art_path"],
        "scene_images": generated_scenes,
        "count": spec["ai_images_generated"],
    }


CURATED_2027_VIRAL_FALLBACKS = [
    {
        "content_pillar": "P1_MARKET_STORY",
        "topic_slug": "laptop-runs-100k-ai-offline-2027",
        "source_signal": "Sparse MoE engines compress 95B AI models into 23 GiB laptop memory",
        "source_url": "https://olventech.com",
        "viral_format": "cinema_ai_minidoc",
        "headline": "A Regular Laptop Just Ran a $100K Server-Room AI Offline",
        "poster_line1": "A $2,000 Laptop.",
        "poster_line2": "Ran a 95B AI Offline.",
        "poster_accent_word": "95B AI",
        "poster_accent_color": "blue",
        "hero_stat": "23 GiB",
        "figure_label": "2027 AI SHIFT · LOCAL SILICON",
        "youtube_title": "A $2,000 Laptop Just Ran a 95B AI Model Offline #Shorts",
        "tiktok_caption": "You don't need a $100,000 server rack anymore. Sparse Rust engines just squeezed 95B parameter AI into 23 GiB of laptop RAM. Would you cancel your cloud AI subscriptions? #AI #TechNews #LocalAI #OlvenTech",
        "verified_facts": [
            "95B parameter Mixture-of-Experts models now run inside 23 GiB unified memory",
            "Only active experts load per token, cutting memory pressure by over 75%",
            "Zero cloud token fees and zero latency spikes on local Apple Silicon",
        ],
        "scene_prompts": [
            "A sleek dark matte aluminum laptop glowing softly on a black basalt stone slab inside an empty dark server room, massive unlit server racks towering in shadows behind it, dramatic cobalt rim light, A24 cinematography",
            "Extreme macro photograph of a dark glass microprocessor chip where two glowing cobalt crystal pathways light up out of sixteen dormant obsidian chambers, volumetric studio haze",
            "Minimalist futuristic workstation at dusk overlooking a rainy skyline, single luminous emerald optical ring hovering above sleek dark hardware, Apple Keynote photography",
        ],
        "screen_drama": {
            "app_name": "CLOUD BILLING · LIVE",
            "notifications": [
                {"app": "AWS Billing", "title": "GPU Cluster Alert", "body": "Monthly inference hit $14,800", "tone": "red"},
                {"app": "Local Engine", "title": "95B Model Loaded", "body": "23.1 GiB RAM · 0ms network lag", "tone": "green"},
                {"app": "CTO · Slack", "title": "Wait seriously?!", "body": "That's running offline on a MacBook?", "tone": "blue"},
            ],
            "terminal_lines": [
                "$ inferrax run moe-95b --local",
                "active_experts=2/16  mem=23.1 GiB",
                "status=READY  cost=$0.00/token",
            ],
            "before_label": "CLOUD GPU RACK",
            "before_val": "$14,800/mo",
            "after_label": "LOCAL LAPTOP",
            "after_val": "$0 / token",
            "comment_prompt": "Cloud AI or Local AI in 2027?",
        },
        "reel_script": {
            "eyebrow_start": "2027 AI BREAKTHROUGH",
            "eyebrow_alert": "$100K RACK → 1 LAPTOP",
            "hook_line1": "A regular laptop.",
            "hook_line2": "Ran a 95B AI.",
            "hook_sub": "Zero internet. Zero cloud bill.",
            "proof_header": "MEMORY FOOTPRINT",
            "proof_rows": [
                {"label": "LOCAL RUST", "pct": 0.94, "val": "23 GiB", "count_to": 23, "count_suffix": " GiB", "tone": "green"},
                {"label": "QUANTIZED", "pct": 0.56, "val": "64 GiB", "tone": "gray"},
                {"label": "FULL CLOUD", "pct": 0.18, "val": "190 GiB", "tone": "red"},
            ],
            "proof_line1": "75% smaller.",
            "proof_line2": "Zero API bill.",
            "morph_header_active": "SPARSE EXPERT ROUTING",
            "morph_header_done": "95B AI · ON YOUR DESK",
            "morph_left_tag": "2/16 ACTIVE",
            "morph_right_before": "CLOUD GPU",
            "morph_right_after": "$0 / TOKEN",
            "timer_target_sec": 23,
            "morph_line1": "Your desk just beat",
            "morph_line2": "the data center.",
            "vo_beat1": "A regular laptop just ran a ninety-five billion parameter AI completely offline.",
            "vo_beat2": "Six months ago, that exact power required a hundred-thousand-dollar server rack in the cloud.",
            "vo_beat3": "New sparse Rust engines wake only two tiny experts per word, shrinking the model into twenty-three gigabytes.",
            "vo_beat4": "Monthly AI bills are about to crash. Would you cancel cloud subscriptions for local AI?",
            "vo_act1": "A regular laptop just ran a ninety-five billion parameter AI completely offline.",
            "vo_act2": "Six months ago, that exact power required a hundred-thousand-dollar server rack.",
            "vo_act3": "Sparse Rust engines fit ninety-five billion weights into twenty-three gigabytes. Would you switch?",
            "vo_act4": "Olven Tech. Built clean.",
        },
        "captions": {
            "linkedin": "A $2,000 laptop just ran a 95B parameter AI completely offline.\n\nSix months ago, running a model that big meant renting cloud GPU clusters for thousands every month. New sparse Rust engines wake only the active experts per token, squeezing 95B weights into 23 GiB of unified memory.\n\nCloud AI pricing is about to get squeezed hard in 2027.\n\nWould you move your AI stack local, or stay on hosted APIs?",
            "facebook": "A regular laptop just ran a 95B parameter AI completely offline in 23 GiB of RAM.\nNo cloud GPUs. No $200 monthly subscriptions.\nWould you switch to local AI in 2027?",
            "instagram": "A $2,000 laptop just ran a 95B AI offline in 23 GiB of RAM.\nZero cloud servers. Zero token bills.\nWould you cancel cloud AI subscriptions in 2027?",
            "x": "A $2,000 laptop just ran a 95B parameter AI completely offline inside 23 GiB of RAM.\nCloud GPU bills are about to get crushed in 2027.\nCloud APIs or local AI?",
            "threads": "A regular laptop just ran a 95B AI offline inside 23 GiB of RAM.\nNo $100K server rack. No monthly token bill.\nAre cloud AI subscriptions peaking right now?",
        },
    },
    {
        "content_pillar": "P2_AI_BUILD",
        "topic_slug": "12-second-ai-beats-15-min-human-2027",
        "source_signal": "78% of buyers pick the first company that replies under 60 seconds",
        "source_url": "https://olventech.com",
        "viral_format": "live_screen_drama",
        "headline": "Why Slow Replies Quietly Delete 78% of Your Inbound Revenue",
        "poster_line1": "Reply in 12s.",
        "poster_line2": "Or Lose 78%.",
        "poster_accent_word": "78%.",
        "poster_accent_color": "red",
        "hero_stat": "10×",
        "figure_label": "2027 GROWTH · SPEED TO LEAD",
        "youtube_title": "Wait 15 Minutes to Reply? You Just Lost 78% of Sales #Shorts",
        "tiktok_caption": "78% of buyers pay whoever replies first. Wait 15 minutes and your lead already booked someone else. Watch a 12-second AI agent close at 2 AM. #AIAutomation #Business #Startup #OlvenTech",
        "verified_facts": [
            "78% of customers buy from the first business to respond",
            "Replying under 1 minute lifts conversion odds up to 10x",
            "Custom AI qualification replies and books meetings in 12 seconds 24/7",
        ],
        "scene_prompts": [
            "Minimalist dark architectural desk at 2 AM with a sleek glass smartphone illuminating an obsidian surface with a single dramatic crimson notification glow, shallow depth of field",
            "Futuristic glowing emerald hourglass sand flowing upward through crystal glass in a dark studio, sharp rim lighting, A24 commercial aesthetic",
            "Crisp translucent optical glass prism splitting a single beam of cobalt light into emerald laser lines on matte black titanium",
        ],
        "screen_drama": {
            "app_name": "INBOUND LEADS · 02:14 AM",
            "notifications": [
                {"app": "New Lead", "title": "Enterprise Inquiry ($18K)", "body": "Can we launch an AI app in 3 weeks?", "tone": "blue"},
                {"app": "Sales Inbox", "title": "15 mins unread", "body": "Lead just booked your competitor.", "tone": "red"},
                {"app": "Olven AI Agent", "title": "Replied in 12s", "body": "Qualified + booked 10:00 AM call.", "tone": "green"},
            ],
            "terminal_lines": [
                "lead.received(02:14:01) -> $18,000 deal",
                "ai.qualify() -> scope + budget verified",
                "calendar.booked() -> 12.0s elapsed",
            ],
            "before_label": "15 MIN HUMAN REPLY",
            "before_val": "-90% close",
            "after_label": "12 SEC AI AGENT",
            "after_val": "10× booked",
            "comment_prompt": "How fast does your team reply?",
        },
        "reel_script": {
            "eyebrow_start": "2:14 AM · NEW LEAD",
            "eyebrow_alert": "15 MINS UNREAD = GONE",
            "hook_line1": "Wait 15 minutes?",
            "hook_line2": "You lost the sale.",
            "hook_sub": "78% buy from whoever replies first.",
            "proof_header": "REPLY SPEED → CLOSE RATE",
            "proof_rows": [
                {"label": "12 SEC AI", "pct": 0.96, "val": "10×", "count_to": 10, "count_suffix": "×", "tone": "green"},
                {"label": "1 HOUR", "pct": 0.36, "val": "2×", "tone": "gray"},
                {"label": "NEXT DAY", "pct": 0.12, "val": "-90%", "tone": "red"},
            ],
            "proof_line1": "Speed beats",
            "proof_line2": "every pitch deck.",
            "morph_header_active": "24/7 AI CLOSER",
            "morph_header_done": "BOOKED IN 12 SECONDS",
            "morph_left_tag": "OLVEN AI",
            "morph_right_before": "MISSED LEAD",
            "morph_right_after": "BOOKED · 12s",
            "timer_target_sec": 12,
            "morph_line1": "You sleep at 2 AM.",
            "morph_line2": "Your AI books calls.",
            "vo_beat1": "Wait fifteen minutes to answer a new lead, and seventy-eight percent of buyers are already gone.",
            "vo_beat2": "In twenty twenty-seven, nobody fills out a form and waits until Monday morning anymore.",
            "vo_beat3": "We build custom AI agents at Olven Tech that answer in twelve seconds, qualify scope, and book the call.",
            "vo_beat4": "Speed beats every fancy pitch deck. How fast does your team reply right now?",
            "vo_act1": "Wait fifteen minutes to reply, and seventy-eight percent of buyers are gone.",
            "vo_act2": "Nobody waits until Monday anymore. First reply closes ten times more deals.",
            "vo_act3": "Olven Tech AI agents qualify and book calls in twelve seconds. How fast do you reply?",
            "vo_act4": "Olven Tech. Built clean.",
        },
        "captions": {
            "linkedin": "Waiting 15 minutes to reply quietly deletes 78% of your inbound revenue.\n\nBy the time a slow sales inbox sends a manual response, the buyer already booked whoever answered first. Replying under 60 seconds multiplies close rates by up to 10x.\n\nAt Olven Tech we build custom AI lead agents that answer in 12 seconds, qualify scope, and lock calendar slots at 2 AM.\n\nHow many minutes does your team average on a new lead?",
            "facebook": "78% of buyers pay whoever replies first. Wait 15 minutes and they already booked someone else.\nOlven Tech builds AI agents that reply and book calls in 12 seconds.\nHow fast does your team respond?",
            "instagram": "Wait 15 minutes to reply and 78% of buyers already booked someone else.\nOlven Tech ships 12-second AI agents that close while you sleep.\nHow fast is your reply time?",
            "x": "78% of buyers pay whoever replies first.\nWait 15 mins = dead lead. Reply in 12s with custom AI = 10x close rate.\nHow fast does your team reply?",
            "threads": "Hot take: your marketing isn't broken, your 4-hour reply time is.\n78% of buyers go with whoever answers first. A 12-second AI closer changes everything.",
        },
    },
    {
        "content_pillar": "P1_MARKET_STORY",
        "topic_slug": "vibe-coded-demos-break-at-scale-2027",
        "source_signal": "AI generated MVPs launch in 10 minutes then crash under real paying traffic",
        "source_url": "https://olventech.com",
        "viral_format": "editorial_visual_essay",
        "headline": "AI Built the App in 10 Minutes. Then User #50 Broke Everything.",
        "poster_line1": "10 Mins to Demo.",
        "poster_line2": "Crashed at User 50.",
        "poster_accent_word": "Crashed",
        "poster_accent_color": "red",
        "hero_stat": "99.9%",
        "figure_label": "2027 REALITY · VIBE CODE VS PRODUCTION",
        "youtube_title": "AI Built This App in 10 Mins... Then 50 Users Crashed It #Shorts",
        "tiktok_caption": "Prompting a slick prototype takes 10 minutes in 2027. Keeping auth, payments, and databases alive when 50 real users hit checkout is where 90% of AI apps crash. Agree or disagree? #VibeCoding #AI #SoftwareEngineering #OlvenTech",
        "verified_facts": [
            "AI coding tools generate impressive UI demos in under 10 minutes",
            "Missing database locks and rate limits cause silent crashes at 50+ concurrent users",
            "Production hardening delivers 99.9% uptime and safe billing on real launches",
        ],
        "scene_prompts": [
            "A pristine translucent glass cube shattering dramatically on one corner into razor-sharp crystal shards under stark directional crimson spotlight against matte black stone, hyper-real studio macro",
            "Precision machined black titanium clockwork gears locking seamlessly into place with electric cobalt optical threads, extreme macro photography, Leica studio light",
            "Architectural monolith of brushed aluminum glowing with a steady emerald precision laser line in minimal white gallery space",
        ],
        "screen_drama": {
            "app_name": "LAUNCH DAY MONITOR",
            "notifications": [
                {"app": "Product Hunt", "title": "#1 Product of the Day!", "body": "320 live visitors hitting signup", "tone": "blue"},
                {"app": "Stripe Alert", "title": "DOUBLE CHARGE ERROR", "body": "14 duplicate checkouts · DB locked", "tone": "red"},
                {"app": "Production Core", "title": "Hardened & Live", "body": "10,000 req/s · 99.98% uptime", "tone": "green"},
            ],
            "terminal_lines": [
                "POST /checkout -> 500 Connection Pool Full",
                "applying idempotency + queue + indexes...",
                "status=200 OK  p99=38ms  errors=0.00%",
            ],
            "before_label": "10-MIN VIBE DEMO",
            "before_val": "CRASH @ 50",
            "after_label": "ENGINEERED CORE",
            "after_val": "99.9% LIVE",
            "comment_prompt": "Have you shipped a vibe-coded app?",
        },
        "reel_script": {
            "eyebrow_start": "VIBE CODING IN 2027",
            "eyebrow_alert": "50 USERS → TOTAL CRASH",
            "hook_line1": "10 mins to demo.",
            "hook_line2": "Crashed at user 50.",
            "hook_sub": "Why 90% of AI prototypes break on launch day.",
            "proof_header": "DEMO VS REAL LAUNCH",
            "proof_rows": [
                {"label": "ENGINEERED", "pct": 0.96, "val": "99.9%", "count_to": 99, "count_suffix": "%", "tone": "green"},
                {"label": "HYBRID FIX", "pct": 0.52, "val": "94%", "tone": "gray"},
                {"label": "RAW PROMPT", "pct": 0.14, "val": "CRASH", "tone": "red"},
            ],
            "proof_line1": "Prompts build screens.",
            "proof_line2": "Engineering builds trust.",
            "morph_header_active": "PRODUCTION HARDENING",
            "morph_header_done": "10,000+ USERS · ZERO CRASH",
            "morph_left_tag": "REAL STACK",
            "morph_right_before": "500 ERROR",
            "morph_right_after": "99.9% LIVE",
            "timer_target_sec": 38,
            "morph_line1": "Ship fast with AI.",
            "morph_line2": "Harden before launch.",
            "vo_beat1": "Anyone can prompt a gorgeous AI app in ten minutes. Then fifty real users crash it.",
            "vo_beat2": "Vibe-coded demos look viral on X until launch day hits duplicate charges, leaked keys, and frozen databases.",
            "vo_beat3": "The winning 2027 playbook is simple: prototype with AI, then harden auth, billing, and data for 99.9 percent uptime.",
            "vo_beat4": "Demos win likes. Architecture keeps customers. Would you trust a pure vibe-coded app with your credit card?",
            "vo_act1": "Anyone can prompt a gorgeous AI app in ten minutes. Then fifty real users crash it.",
            "vo_act2": "Launch day exposes missing database locks, leaked keys, and broken billing instantly.",
            "vo_act3": "Prototype with AI, then engineer it for ninety-nine point nine percent uptime. Would you trust one?",
            "vo_act4": "Olven Tech. Built clean.",
        },
        "captions": {
            "linkedin": "Anyone can prompt a slick AI app in 10 minutes. Keeping it alive when 50 paying users hit checkout is a different game.\n\nVibe-coded prototypes look great in a screen recording, then melt on launch day with duplicate Stripe charges, exposed keys, and deadlocked databases.\n\nThe real 2027 edge: prototype fast with AI, then harden the core for 99.9% uptime before real money flows.\n\nWould you enter your credit card on a 100% vibe-coded app?",
            "facebook": "AI can build a gorgeous app demo in 10 minutes. Then 50 real users hit checkout and crash the database.\nPrototype with AI. Harden with real engineering.\nWould you put your credit card into a vibe-coded app?",
            "instagram": "10 minutes to prompt a viral app demo. 50 real users to crash it.\nPrototype fast with AI, harden for 99.9% uptime before launch.\nWould you trust a pure vibe-coded app with your card?",
            "x": "AI builds the app demo in 10 minutes.\nUser #50 exposes leaked keys, double charges, and a locked DB.\nWould you enter your credit card into a 100% vibe-coded app?",
            "threads": "Unpopular 2027 truth: vibe-coding gets you 80% to a demo and 0% to surviving 50 concurrent paying users.\nWould you trust a pure AI-coded app with your credit card?",
        },
    },
]


def build_2027_fallback_spec(seq_index: int, day_num: int, slot: str, media_type: str, memory: dict) -> dict:
    rig = choose_next_2027_rig(memory, seq_index)
    used_slugs = {(e.get("topic_slug") or "").lower() for e in memory.get("entries", [])}
    chosen = None
    for cand in CURATED_2027_VIRAL_FALLBACKS:
        if cand["topic_slug"].lower() not in used_slugs:
            chosen = copy.deepcopy(cand)
            break
    if chosen is None:
        chosen = copy.deepcopy(CURATED_2027_VIRAL_FALLBACKS[int(seq_index) % len(CURATED_2027_VIRAL_FALLBACKS)])

    chosen["doc_id"] = f"DAY {day_num:02d} ({slot.upper()}) · OLVEN 2027 STUDIO"
    chosen["poster_headline"] = f"{chosen['poster_line1']}\n{chosen['poster_line2']}".strip()
    chosen["viral_format"] = rig["viral_format"]
    chosen["poster_layout"] = rig["poster_layout"]
    chosen["visual_archetype"] = rig["visual_archetype"]
    chosen["editorial_mode"] = rig["visual_archetype"]
    chosen["reel_mode"] = rig["reel_mode"]
    chosen["accent_hex"] = rig["accent_hex"]
    chosen["art_engine"] = "olven-11.0-viral-2027-studio"
    chosen["media_type"] = media_type
    chosen["seq_index"] = seq_index
    chosen["icon_scene"] = "orbital_nodes"
    chosen["generation_mode"] = "CURATED_2027_VIRAL_LIBRARY"
    if isinstance(chosen.get("reel_script"), dict):
        chosen["reel_script"]["viral_format"] = rig["viral_format"]
        chosen["reel_script"]["accent_hex"] = rig["accent_hex"]
        chosen["reel_script"]["world"] = rig["visual_archetype"]
        chosen["reel_script"]["screen_drama"] = chosen.get("screen_drama") or {}
    return chosen
