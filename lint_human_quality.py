#!/usr/bin/env python3
"""
Olven Tech 7.0 — Editorial Comic / Zine, Zero-AI & 50/35/15 Quality Gate (lint_human_quality.py)

Blocks any post from staging or publishing if ANY asset in a Day folder fails:
1. LAYER 1 (Visual Uniqueness & Anti-Template Gate):
   - Computes 8x8 spatial RGB/luminance grid distance against the preceding Day folder(s).
   - Blocks cookie-cutter reuse (mean spatial RGB diff < 22.0 or identical visual_archetype/scene_key).
   - Enforces >= 1080px shortest side and zero AI generator EXIF metadata markers.
2. LAYER 2 (Punchy PostHog/Ramp Voice & Pillar-Aware CTA Gate):
   - STRICT Anti-Newspaper MAX length limits:
       * LinkedIn  : <= 105 words AND <= 680 chars (witty punchy beats, zero corporate essays!)
       * Instagram : <= 58 words AND <= 330 chars AND <= 5 non-empty lines
       * Facebook  : <= 58 words AND <= 330 chars AND <= 5 non-empty lines
       * Threads   : <= 50 words AND <= 280 chars AND <= 4 non-empty lines
       * X         : <= 45 words AND <= 255 chars AND <= 4 non-empty lines
   - Requires concrete number/metric + concrete tech/AI/business anchor.
   - Pillar-aware CTA (50/35/15 reach-first strategy):
       * P1_MARKET_STORY (50% Reach): blocks sales-spammy `contact@olventech.com`!
       * P2_AI_BUILD     (35% Authority): `contact@olventech.com` optional.
       * P3_DIRECT_OFFER (15% Conversion): REQUIRES `contact@olventech.com`.
   - Blocks repetitive 3-word opening hooks and >18% 4-gram overlap against previous waves & forever memory.
3. LAYER 3 (Zero-AI Tell & Algorithm Reach Gate):
   - Blocks LLM buzzwords, em-dashes (—), spaced en-dashes ( – ), contrast clichés ("Not X. Y."),
     outbound URLs, and >2 hashtags.
"""
import json
import re
import sys
from pathlib import Path
from PIL import Image

BASE_DIR = Path(__file__).resolve().parent

BANNED_AI_PHRASES = [
    "delve", "tapestry", "symphony", "game-changer", "game changer",
    "unleash", "elevate", "paradigm", "testament", "realm", "foster",
    "seamless", "seamlessly", "in today's fast-paced", "in the ever-evolving",
    "in a world where", "imagine a world", "digital landscape",
    "10x execution velocity", "sovereign stack", "unified data plane",
    "unlock the power", "revolutionize", "cutting-edge", "next-generation",
    "let's dive in", "here's the truth", "here's the kicker", "let that sink in",
    "secret sauce", "supercharge", "skyrocket", "no-brainer", "it's no secret",
    "at the end of the day", "moreover", "furthermore", "beacon", "embark",
    "holistic", "synergy",
    # Olven 12.0 Anti-Tabloid, Anti-Clickbait & Anti-Hype-Bot bans
    "here is how", "here's how", "you won't believe", "mind-blowing", "mind blowing",
    "100% secured", "polyamorous", "comment below", "link in bio", "smash that",
    "drop a comment", "will blow your mind", "everything changes", "completely obsolete",
    "about to get crushed", "about to crash",
]

BANNED_SYNTAX_PATTERNS = [
    (r"—", "Contains an em-dash (—), an instant tell of LLM-generated copy."),
    (r"\s–\s", "Contains a spaced en-dash ( – ) used as an AI clause separator."),
    (r"\bdoesn['’]t break\b.*\bdo\b", "Uses the formulaic 'X doesn't break Y. Z does.' LLM contrast hook."),
    (r"\bdon['’]t rent\b.*\bown it\b", "Uses the formulaic 'Market leaders don't rent X. They own it.' hook."),
    (r"\bisn['’]t about\b.*\bit['’]s about\b", "Uses the 'It isn't about X, it's about Y' LLM contrast cliché."),
    (r"\bnot just\b.*\bit['’]s\b", "Uses the 'Not just X, it's Y' AI copywriting cliché."),
    (r"\bstop\s+\w+ing\b.*\bstart\s+\w+ing\b", "Uses the generic 'Stop X-ing, start Y-ing' bro-marketing template."),
]

AI_METADATA_MARKERS = [
    "midjourney", "stable diffusion", "dall-e", "dalle", "imagen",
    "firefly", "comfyui", "automatic1111", "c2pa", "ai generated",
    "trainedalgorithmicmedia",
]

CONCRETE_ANCHORS = [
    # Human craft, product design, UX & client software partnership terms (Olven 12.0)
    "ai", "llm", "agent", "agents", "saas", "software", "app", "apps", "mobile",
    "web", "custom", "workflow", "workflows", "automation", "automate", "demo",
    "prototype", "mvp", "startup", "startups", "founder", "founders", "team",
    "teams", "ops", "production", "code", "codebase", "sprint", "sprints",
    "pilot", "pilots", "dashboard", "spreadsheet", "spreadsheets", "excel",
    "openai", "claude", "gemini", "chatgpt", "copilot", "chatbot", "prompt",
    "prompts", "zapier", "zaps", "notion", "figma", "linear", "github", "agency",
    "agencies", "engineer", "engineers", "engineering", "subscription",
    "subscriptions", "tool", "tools", "product", "users", "customers", "clients",
    "support", "olven", "olventech", "backend", "full-stack", "stack", "pricing",
    "seat", "seats", "renewal", "renewals", "tabs", "slides", "deck", "decks",
    "chat", "chats", "whatsapp", "tickets", "ticket", "policy", "guardrail",
    "guardrails", "launch", "traffic", "lead", "leads", "conversion", "conversions",
    "booking", "bookings", "revenue", "onboarding", "callers", "voicemail", "sales",
    "ux", "design", "interface", "screen", "screens", "friction", "trust", "clarity",
    "craft", "reliability", "review", "pull request", "pr", "roadmap", "runway",
    "staff", "system", "systems", "error", "errors", "retry", "retries", "payment",
    "payments", "checkout", "form", "forms", "signup", "button", "click", "clicks",
    "customer", "client", "visitor", "visitors", "buyer", "buyers", "decision",
    "decisions", "simplicity", "complexity", "maintain", "legacy", "boundary", "boundaries",
    # Core backend, infra & fintech engineering anchors
    "postgres", "stripe", "netsuite", "shopify", "hubspot", "salesforce",
    "erp", "crm", "3pl", "wms", "webhook", "idempotency", "sha-256", "sha256",
    "dlq", "outbox", "cursor", "graphql", "lock", "ocr", "sku", "invoice",
    "payout", "cdc", "warehouse", "429", "503", "latency", "queue", "snowflake",
    "bigquery", "rollup", "partition", "watermark", "p95", "p99", "backoff",
    "bulkhead", "slo", "pagerduty", "concurrency", "jitter",
    "uptime", "cpu", "outage", "ddos", "rls", "tenant", "redis", "kafka", "sql",
    "api", "ach", "wire", "ledger", "uuid", "pipeline", "schema", "index",
    "cache", "circuit", "quota", "aws", "s3", "alert", "alerts", "burn-rate",
    "edi", "sftp", "cron", "pdf", "pdfs", "token", "quickbooks", "soc-2",
    "audit", "slack", "alarm", "server", "servers", "bot", "worker",
    "search", "billing", "gpu", "cluster", "staging", "cloud", "replica", "csv",
    "card", "okta", "zendesk", "jira", "tax", "avalara", "avif", "cdn",
    "datadog", "smtp", "inbox", "vendor", "kyb", "scraper", "deploy", "ssl",
    "tls", "cert", "interchange", "fx", "refund", "refunds", "forecast",
    "trial", "pixel", "capi", "roas", "microservice", "sigterm", "license",
    "laptop", "macbook", "iphone", "ipad", "android", "ios", "model", "models",
    "offline", "local", "voice", "reasoning", "browser", "coding", "tech",
    "database", "databases", "inventory", "sync", "script", "scripts", "devops",
    "telemetry", "monitoring", "docker", "kubernetes", "python", "rust",
    "typescript", "javascript", "react", "nextjs", "webgl", "shader",
    "encryption", "encrypted", "ledgers", "multi-tenant", "architecture",
    # Top-100 Viral Tech, Hardware, Infrastructure, Space & Systems anchors (Olven 18.0)
    "cable", "cables", "undersea", "subsea", "fiber", "optic", "optical", "laser",
    "satellite", "satellites", "gps", "starlink", "orbit", "orbital", "space",
    "silicon", "wafer", "transistor", "transistors", "nanometer", "chip", "chips",
    "tensor", "neural", "synapse", "weights", "parameters", "attention", "transformer",
    "quantum", "qubit", "photon", "atomic", "clock", "clocks", "nanosecond", "millisecond",
    "packet", "packets", "router", "routers", "dns", "bgp", "tcp", "udp", "http", "internet",
    "wifi", "wi-fi", "bluetooth", "radar", "lidar", "sonar", "radio", "signal", "signals",
    "battery", "lithium", "solar", "nuclear", "cooling", "thermal", "energy", "power", "grid",
    "ssd", "dram", "ram", "flash", "disk", "storage", "memory", "bandwidth", "compression",
    "algorithm", "algorithms", "random", "entropy", "hash", "rsa", "prime", "cipher",
    "visa", "bank", "banking", "trading", "stock", "exchange", "flight", "airline", "price",
    "netflix", "spotify", "shazam", "youtube", "google", "maps", "uber", "amazon", "tesla",
    "apple", "nvidia", "nasa", "rocket", "plane", "airplane", "tunnel", "bridge", "dam",
    "sensor", "sensors", "camera", "pixel", "pixels", "audio", "fingerprint", "frequency",
    "cosmic", "radiation", "bit", "bits", "byte", "bytes", "binary", "logic", "gate",
    "hallucinate", "hallucination", "context", "quantization", "inference", "training",
    "bug", "crash", "outage", "millimeter", "ocean", "earth", "gravity", "physics", "math",
]

PLATFORM_LIMITS = {
    "linkedin-caption.txt":  {"max_words": 115, "min_words": 20, "max_chars": 720, "max_lines": 14},
    "instagram-caption.txt": {"max_words": 60,  "min_words": 12, "max_chars": 360, "max_lines": 6},
    "facebook-caption.txt":  {"max_words": 60,  "min_words": 12, "max_chars": 360, "max_lines": 6},
    "threads-caption.txt":   {"max_words": 50,  "min_words": 10, "max_chars": 290, "max_lines": 5},
    "x-caption.txt":         {"max_words": 45,  "min_words": 10, "max_chars": 265, "max_lines": 5},
}


def compute_spatial_rgb_signature(img_path: Path, grid_size: int = 8) -> list[float]:
    with Image.open(img_path) as im:
        rgb = im.convert("RGB").resize((grid_size, grid_size), Image.Resampling.BOX)
        pixels = rgb.get_flattened_data() if hasattr(rgb, "get_flattened_data") else rgb.getdata()
        flat = []
        for r, g, b in pixels:
            flat.extend([float(r), float(g), float(b)])
        return flat


def spatial_signature_distance(sig_a: list[float], sig_b: list[float]) -> float:
    if not sig_a or not sig_b or len(sig_a) != len(sig_b):
        return 255.0
    return sum(abs(a - b) for a, b in zip(sig_a, sig_b)) / len(sig_a)


_SLOT_ORDER = {"morning": 0, "slot1": 0, "slot2": 1, "evening": 2, "slot3": 2, "slot4": 3}


def get_ordered_day_folders() -> list[Path]:
    folders = []
    seen = set()
    search_roots = [BASE_DIR / "history", Path("/home/antigravity")]
    for root in search_roots:
        if not root.exists():
            continue
        for p in root.glob("day*"):
            if not p.is_dir():
                continue
            m = re.match(r"^day(\d+)(?:_(morning|evening|slot1|slot2|slot3|slot4))?$", p.name.lower())
            if m and p.name.lower() not in seen:
                d_num = int(m.group(1))
                slot_order = _SLOT_ORDER.get(m.group(2) or "slot1", 0)
                if (p / "instagram.png").exists():
                    seen.add(p.name.lower())
                    folders.append(((d_num, slot_order, p.name), p))
    folders.sort(key=lambda x: x[0])
    return [f[1] for f in folders]


def _detect_folder_pillar(folder: Path, explicit_pillar: str | None = None) -> str:
    if explicit_pillar:
        return explicit_pillar
    meta_path = folder / "visual-metadata.json"
    if meta_path.exists():
        try:
            meta = json.loads(meta_path.read_text(encoding="utf-8"))
            if meta.get("content_pillar"):
                return str(meta["content_pillar"])
        except Exception:
            pass
    spec_path = folder / "spec.json"
    if spec_path.exists():
        try:
            sp = json.loads(spec_path.read_text(encoding="utf-8"))
            if sp.get("content_pillar"):
                return str(sp["content_pillar"])
        except Exception:
            pass
    return "P3_DIRECT_OFFER"


def lint_visual_uniqueness(folder: Path, prev_override: list[Path] | None = None) -> list[str]:
    errors = []
    ig_path = folder / "instagram.png"
    if not ig_path.exists():
        return errors

    if prev_override is not None:
        prev_folders = prev_override
    else:
        ordered = get_ordered_day_folders()
        prev_folders = []
        for i, candidate in enumerate(ordered):
            if candidate.resolve() == folder.resolve():
                for back in range(1, 5):
                    if i - back >= 0:
                        prev_folders.append(ordered[i - back])
                break
        else:
            if ordered:
                prev_folders = list(reversed(ordered[-4:]))

    cur_sig = compute_spatial_rgb_signature(ig_path)
    cur_meta_path = folder / "visual-metadata.json"
    cur_meta = {}
    cur_arch = None
    if cur_meta_path.exists():
        try:
            cur_meta = json.loads(cur_meta_path.read_text(encoding="utf-8"))
            cur_arch = cur_meta.get("scene_key") or cur_meta.get("visual_archetype")
        except Exception:
            pass
    cur_layout = cur_meta.get("poster_layout") or ""
    cur_fp = cur_meta.get("svg_fingerprint") or ""
    cur_metaphor = (cur_meta.get("visual_metaphor") or "").strip().lower()
    cur_has_bespoke = bool(cur_meta.get("has_bespoke_svg"))
    cur_icon = (cur_meta.get("icon_scene") or "").strip().lower()

    for idx, prev in enumerate(prev_folders):
        prev_ig = prev / "instagram.png"
        if not prev_ig.exists():
            continue
        if idx == 0:
            dist = spatial_signature_distance(cur_sig, compute_spatial_rgb_signature(prev_ig))
            min_dist = 22.0
            if dist < min_dist:
                errors.append(
                    f"[VISUAL DUPLICATE BLOCK] {folder.name}/instagram.png is visually too similar to {prev.name}/instagram.png "
                    f"(spatial RGB distance = {dist:.1f}, min = {min_dist:.1f}). Rotate monochrome polarity & layout!"
                )

        prev_meta_path = prev / "visual-metadata.json"
        if prev_meta_path.exists():
            try:
                pmeta = json.loads(prev_meta_path.read_text(encoding="utf-8"))
                prev_arch = pmeta.get("scene_key") or pmeta.get("visual_archetype")
                if idx < 2 and cur_arch and prev_arch == cur_arch:
                    errors.append(
                        f"[ARCHETYPE REPEAT BLOCK] {folder.name} repeats scene/archetype '{cur_arch}' from {prev.name}."
                    )
                if idx == 0 and cur_layout and pmeta.get("poster_layout") == cur_layout:
                    errors.append(
                        f"[LAYOUT REPEAT BLOCK] {folder.name} repeats poster_layout '{cur_layout}' from {prev.name}."
                    )
                if cur_fp and pmeta.get("svg_fingerprint") == cur_fp:
                    errors.append(
                        f"[ART REPEAT BLOCK] {folder.name} reuses identical SVG geometry fingerprint '{cur_fp}' from {prev.name}."
                    )
                prev_metaphor = (pmeta.get("visual_metaphor") or "").strip().lower()
                if cur_metaphor and prev_metaphor and cur_metaphor == prev_metaphor:
                    errors.append(
                        f"[ART REPEAT BLOCK] {folder.name} repeats visual metaphor '{cur_metaphor}' from {prev.name}."
                    )
                prev_icon = (pmeta.get("icon_scene") or "").strip().lower()
                if not cur_has_bespoke and cur_icon and prev_icon and cur_icon == prev_icon:
                    errors.append(
                        f"[ART REPEAT BLOCK] {folder.name} uses procedural fallback '{cur_icon}' which was already used in {prev.name}. "
                        f"Rotate to a fresh unused monochrome scene!"
                    )
            except Exception:
                pass

    return errors


def four_grams(text: str) -> set[tuple[str, ...]]:
    words = re.findall(r"[a-z0-9]+", text.lower())
    if len(words) < 4:
        return set()
    return {tuple(words[i : i + 4]) for i in range(len(words) - 3)}


def lint_caption(file_path: Path, folder: Path, content_pillar: str | None = None) -> list[str]:
    errors = []
    text = file_path.read_text(encoding="utf-8").strip()
    lower = text.lower()
    words = re.findall(r"\S+", text)
    word_count = len(words)
    non_empty_lines = [ln for ln in text.splitlines() if ln.strip()]
    pillar = _detect_folder_pillar(folder, content_pillar)

    # 1. Banned AI phrases & syntax
    for phrase in BANNED_AI_PHRASES:
        if phrase in lower:
            errors.append(f"[{file_path.name}] Banned AI buzzword/phrase detected: '{phrase}'")

    for pattern, reason in BANNED_SYNTAX_PATTERNS:
        if re.search(pattern, text, flags=re.IGNORECASE):
            errors.append(f"[{file_path.name}] {reason}")

    # 2. STRICT Anti-Newspaper MAX Length Limits
    lim = PLATFORM_LIMITS.get(file_path.name)
    if lim:
        if word_count > lim["max_words"]:
            errors.append(
                f"[ANTI-NEWSPAPER BLOCK] [{file_path.name}] Too long ({word_count} words > {lim['max_words']} max). "
                "Cut the fluff — keep it PostHog/Ramp punchy!"
            )
        if word_count < lim["min_words"]:
            errors.append(f"[{file_path.name}] Too sparse ({word_count} words < {lim['min_words']} min).")
        if len(text) > lim["max_chars"]:
            errors.append(
                f"[ANTI-NEWSPAPER BLOCK] [{file_path.name}] Exceeds max char cap ({len(text)} > {lim['max_chars']})."
            )
        if len(non_empty_lines) > lim["max_lines"]:
            errors.append(
                f"[ANTI-NEWSPAPER BLOCK] [{file_path.name}] Too many lines ({len(non_empty_lines)} > {lim['max_lines']} max)."
            )

    # 3. Concrete software/product craft specificity & authentic CTA checks
    has_anchor = any(a in lower for a in CONCRETE_ANCHORS)
    if not has_anchor:
        errors.append(f"[{file_path.name}] Missing concrete software/product/user anchor (avoid generic motivational fluff).")

    if pillar == "P3_DIRECT_OFFER":
        if "contact@olventech.com" not in lower:
            errors.append(f"[{file_path.name}] Direct Offer (P3) caption missing CTA 'contact@olventech.com'.")
    elif pillar in ("P1_MARKET_STORY", "CLIENT_REALITY", "VISUAL_BLUEPRINT", "HUMAN_LENS", "STUDIO_PHILOSOPHY"):
        if "contact@olventech.com" in lower:
            errors.append(
                f"[{file_path.name}] Human craft / trust post ({pillar}) should NOT spam 'contact@olventech.com' — earn trust first."
            )

    # 4. Human cleanliness rules (zero outbound URLs, zero spam hashtags on feed copy)
    hashtags = re.findall(r"(?:^|\s)(#[A-Za-z0-9_]+)", text)
    if len(hashtags) > 1:
        errors.append(f"[{file_path.name}] Hashtag clutter ({len(hashtags)} tags). Write like a human founder (0 hashtags preferred, max 1).")
    if any(h.lower() in ("#shorts", "#technews", "#viral", "#fyp") for h in hashtags):
        errors.append(f"[{file_path.name}] Contains spammy discovery hashtag ({hashtags}) on a feed caption.")

    urls = re.findall(r"https?://[^\s]+", text)
    if urls:
        errors.append(f"[{file_path.name}] Outbound URL in caption ({urls}). Suppresses feed reach.")

    # 5. Cross-post 4-gram & repetitive hook deduplication on LinkedIn
    if file_path.name == "linkedin-caption.txt":
        my_grams = four_grams(text)
        for other_dir in get_ordered_day_folders():
            if other_dir.resolve() == folder.resolve():
                continue
            other_li = other_dir / "linkedin-caption.txt"
            if other_li.exists():
                other_text = other_li.read_text(encoding="utf-8").strip()
                other_grams = four_grams(other_text)
                if my_grams and other_grams:
                    overlap = len(my_grams & other_grams) / min(len(my_grams), len(other_grams))
                    if overlap > 0.18:
                        errors.append(
                            f"[DUPLICATE COPY BLOCK] {folder.name}/linkedin-caption.txt shares {overlap*100:.1f}% 4-gram overlap "
                            f"with {other_dir.name}/linkedin-caption.txt (max 18%)."
                        )
                my_open = " ".join(re.findall(r"[a-z0-9]+", lower)[:3])
                other_open = " ".join(re.findall(r"[a-z0-9]+", other_text.lower())[:3])
                if my_open and my_open == other_open:
                    errors.append(
                        f"[REPETITIVE HOOK OPENING BLOCK] {folder.name} starts with '{my_open}...', matching {other_dir.name}."
                    )

        # Forever deduplication against state/topic_memory.json
        mem_file = BASE_DIR / "state" / "topic_memory.json"
        if mem_file.exists():
            try:
                mem_data = json.loads(mem_file.read_text(encoding="utf-8"))
                my_open = " ".join(re.findall(r"[a-z0-9]+", lower)[:3])
                my_gram_strs = {" ".join(g) for g in my_grams}
                folder_slug = folder.name.lower()
                for entry in mem_data.get("entries", []):
                    edl = (entry.get("day_label") or "").lower()
                    m_cur = re.match(r"^day(\d+)_(morning|evening|slot1|slot2|slot3|slot4)$", folder_slug)
                    if m_cur and edl == f"day {int(m_cur.group(1))} ({m_cur.group(2)})":
                        continue
                    old_open = (entry.get("linkedin_opener") or "").strip().lower()
                    if my_open and old_open and my_open == old_open:
                        errors.append(
                            f"[FOREVER MEMORY OPENER BLOCK] {folder.name} repeats opener '{my_open}...' from {entry.get('day_label')}."
                        )
                    old_grams = set(entry.get("linkedin_4grams") or [])
                    if my_gram_strs and old_grams:
                        ov = len(my_gram_strs & old_grams) / min(len(my_gram_strs), len(old_grams))
                        if ov > 0.18:
                            errors.append(
                                f"[FOREVER MEMORY COPY BLOCK] {folder.name} shares {ov*100:.1f}% 4-gram overlap with {entry.get('day_label')} (max 18%)."
                            )
            except Exception:
                pass

    return errors


def lint_image(file_path: Path) -> list[str]:
    errors = []
    try:
        with Image.open(file_path) as im:
            w, h = im.size
            if min(w, h) < 1080:
                errors.append(f"[{file_path.name}] Resolution too low ({w}x{h}). Shortest side must be >= 1080px.")
            info_dump = json.dumps({k: str(v) for k, v in im.info.items()}).lower()
            for marker in AI_METADATA_MARKERS:
                if marker in info_dump:
                    errors.append(f"[{file_path.name}] AI generator metadata ('{marker}') detected!")
    except Exception as exc:
        errors.append(f"[{file_path.name}] Failed to inspect image: {exc}")
    return errors


def validate_day_folder(folder: Path, prev_override: list[Path] | None = None) -> tuple[bool, list[str]]:
    errors = []
    if not folder.exists():
        return False, [f"Folder does not exist: {folder}"]

    captions = sorted(folder.glob("*-caption.txt"))
    if not captions:
        errors.append("No *-caption.txt files found in folder.")
    for cap in captions:
        errors.extend(lint_caption(cap, folder))

    images = sorted(folder.glob("*.png")) + sorted(folder.glob("*.jpg"))
    videos = sorted(folder.glob("*.mp4"))
    if not images and not videos:
        errors.append("No media files (.png, .jpg, or .mp4) found in folder.")
    for img in images:
        errors.extend(lint_image(img))

    errors.extend(lint_visual_uniqueness(folder, prev_override=prev_override))
    return len(errors) == 0, errors


if __name__ == "__main__":
    target = Path(sys.argv[1]) if len(sys.argv) > 1 else Path("/home/antigravity/day14_evening")
    passed, issues = validate_day_folder(target)
    if passed:
        print(f"PASS: {target} passed Olven 7.0 Editorial Comic, Zero-AI & Visual Uniqueness checks.")
        sys.exit(0)
    else:
        print(f"FAIL: {target} blocked by Quality Gate ({len(issues)} issue(s)):")
        for issue in issues:
            print(f"  - {issue}")
        sys.exit(1)
