#!/usr/bin/env python3
"""
Olven Tech 2.1 — GitHub Actions 1-Hour-Before-Peak (T-1h) Cloud Runner.
Executes live B2B Engineering R&D, renders 8-Flavour 2x Retina editorial posters via Playwright,
optionally renders a 9:16 (1080x1920) 30fps Continuous-Flow Physics-Cinema Reel across 5 animated worlds,
enforces the Anti-Newspaper, Zero-AI & Visual Uniqueness Quality Blocker with self-healing remediation,
and writes the verified package to ./live_out/ for Make.com Scenario 8619522 to stage into
'Olven_12AM_Make_Queue'.
"""
import datetime
import json
import os
import shutil
import subprocess
import sys
from pathlib import Path

from generate_and_stage_day import (
    BASE_DIR,
    auto_remediate_captions,
    build_spec_for_day,
    run_cmd,
)
from rd_research_engine import write_research_dossier

STATE_FILE = BASE_DIR / "state" / "wave_cursor.json"
HISTORY_DIR = BASE_DIR / "history"
LIVE_OUT_DIR = BASE_DIR / "live_out"
REPO_RAW_BASE = "https://raw.githubusercontent.com/OlvenTech/olven-social-cloud-engine/main/live_out"
REPO_CDN_BASE = "https://cdn.jsdelivr.net/gh/OlvenTech/olven-social-cloud-engine@main/live_out"


SLOTS_4 = ["Slot1", "Slot2", "Slot3", "Slot4"]


def load_cursor():
    if STATE_FILE.exists():
        data = json.loads(STATE_FILE.read_text(encoding="utf-8"))
        data.setdefault("media_type", "video")
        data.setdefault("seq_index", 87)
        return data
    return {"day_num": 47, "slot": "Slot1", "seq_index": 87, "media_type": "video"}


def save_next_cursor(day_num: int, slot: str, seq_index: int, current_media_type: str):
    STATE_FILE.parent.mkdir(parents=True, exist_ok=True)
    # 4x/day viral video studio: publish full 3D video on every wave across all active platforms
    next_media_type = "video"
    s_low = slot.lower()
    if s_low in ("slot1", "morning"):
        next_day, next_slot = day_num, "Slot2"
    elif s_low == "slot2":
        next_day, next_slot = day_num, "Slot3"
    elif s_low in ("slot3", "evening"):
        next_day, next_slot = day_num, "Slot4"
    else:
        next_day, next_slot = day_num + 1, "Slot1"
    next_cursor = {
        "day_num": next_day,
        "slot": next_slot,
        "seq_index": int(seq_index) + 1,
        "media_type": next_media_type,
    }
    STATE_FILE.write_text(json.dumps(next_cursor, indent=2) + "\n", encoding="utf-8")


def main():
    # Duplicate-Trigger Guard (Olven Tech 18.0 — 4x/Day Even Cadence):
    # Protects against accidental duplicate cron retries within the same 6-hour slot (240 min guard),
    # while cleanly allowing all 4 daily waves (00:00, 06:00, 12:00, 18:00 PKT). Manual workflow_dispatch is unconstrained.
    event_name = os.environ.get("GITHUB_EVENT_NAME", "")
    manifest_file = LIVE_OUT_DIR / "manifest.json"
    custom_pub_file = BASE_DIR / "state" / "custom_campaign_published.json"
    if event_name == "schedule":
        now_utc_dt = datetime.datetime.now(datetime.timezone.utc)
        latest_pub_dt = None
        latest_pub_label = ""

        if manifest_file.exists():
            try:
                prev = json.loads(manifest_file.read_text(encoding="utf-8"))
                gen_at = datetime.datetime.strptime(prev["generated_at_utc"], "%Y-%m-%dT%H:%M:%SZ").replace(
                    tzinfo=datetime.timezone.utc
                )
                latest_pub_dt = gen_at
                latest_pub_label = f"wave '{prev.get('day_label')}' ({prev.get('generated_at_utc')})"
            except Exception as exc:
                print(f"[WARN] Could not parse previous manifest timestamp: {exc}")

        if custom_pub_file.exists():
            try:
                cp = json.loads(custom_pub_file.read_text(encoding="utf-8"))
                for entry in cp.get("published") or []:
                    ts = str(entry.get("published_at_utc") or "").strip()
                    if not ts:
                        continue
                    dt = datetime.datetime.fromisoformat(ts.replace("Z", "+00:00"))
                    if dt.tzinfo is None:
                        dt = dt.replace(tzinfo=datetime.timezone.utc)
                    if latest_pub_dt is None or dt > latest_pub_dt:
                        latest_pub_dt = dt
                        latest_pub_label = f"custom launch '{entry.get('label') or entry.get('slug')}' ({ts})"
            except Exception as exc:
                print(f"[WARN] Could not parse custom_campaign_published.json: {exc}")

        if latest_pub_dt is not None:
            age_mins = (now_utc_dt - latest_pub_dt).total_seconds() / 60.0
            if age_mins < 240:  # 4-hour duplicate-cron guard for 6-hour 4x/day cadence
                print(
                    f"[SKIP] Duplicate-slot protection active: {latest_pub_label} ran {age_mins / 60.0:.1f}h ago "
                    f"(< 4.0h guard for 4x/day cadence)."
                )
                sys.exit(0)

    cursor = load_cursor()
    day_num = int(sys.argv[1]) if len(sys.argv) > 1 and sys.argv[1].strip() else int(cursor["day_num"])
    slot = sys.argv[2].strip().capitalize() if len(sys.argv) > 2 and sys.argv[2].strip() else str(cursor["slot"])
    media_type = (
        sys.argv[3].strip().lower()
        if len(sys.argv) > 3 and sys.argv[3].strip()
        else str(cursor.get("media_type", "video")).lower()
    )
    if media_type not in ("video", "image"):
        media_type = "video"

    # Monotonic sequence index (never collides across 4 daily slots!)
    seq_index = int(cursor.get("seq_index", 87))

    day_label = f"Day {day_num} ({slot})"
    wave_dir = HISTORY_DIR / f"day{day_num}_{slot.lower()}"
    wave_dir.mkdir(parents=True, exist_ok=True)
    LIVE_OUT_DIR.mkdir(parents=True, exist_ok=True)

    print(
        f"[1/6] Running 24-hour AI and tech research for {day_label} "
        f"(seq_index={seq_index}, media_type={media_type})..."
    )
    from cinema_pipeline import select_episode, render
    spec, signals = select_episode(day_num,slot,seq_index)
    spec["seq_index"] = seq_index
    spec["media_type"] = media_type
    spec["_generate_reel_art"] = True
    os.environ["OLVEN_MEDIA_TYPE"] = media_type

    from live_content_generator import generate_bespoke_editorial_art
    from cinema_catalog import plan, record
    spec["render_style"] = "story"
    spec["direction"] = plan(spec)
    generate_bespoke_editorial_art(spec, wave_dir)

    write_research_dossier(f"{day_num} ({slot})", spec, signals, wave_dir)

    spec_path = wave_dir / "spec.json"
    spec_path.write_text(json.dumps(spec, indent=2), encoding="utf-8")

    print(
        f"[2/6] Rendering Olven 14.0 Mixed-Media Agency Billboard Posters "
        f"[format={spec.get('video_format')}, style={spec.get('poster_style')}, "
        f"pillar={spec.get('content_pillar')}, world={spec.get('visual_archetype')}] via Playwright..."
    )
    run_cmd(["node", str(BASE_DIR / "render_case_study.js"), str(spec_path), str(wave_dir)])

    print(f"[3/6] Writing executive B2B captions for {day_label}...")
    for plat, txt in spec["captions"].items():
        (wave_dir / f"{plat}-caption.txt").write_text(txt.strip() + "\n", encoding="utf-8")

    print(f"[4/6] Running Olven 14.0 Quality & Visual Uniqueness Gate on {wave_dir}...")
    max_attempts = 6
    for attempt in range(1, max_attempts + 1):
        res = subprocess.run(
            ["python3", str(BASE_DIR / "lint_human_quality.py"), str(wave_dir)],
            stdout=subprocess.PIPE,
            stderr=subprocess.STDOUT,
            text=True,
        )
        if res.returncode == 0:
            print(f"  [PASS on attempt {attempt}/{max_attempts}] {res.stdout.strip()}")
            break
        print(f"  [Attempt {attempt}/{max_attempts} BLOCKED — auto-remediating & re-rendering]:\n{res.stdout.strip()}")
        auto_remediate_captions(wave_dir, spec_path, spec, res.stdout, attempt)
    else:
        raise RuntimeError(f"3-Layer Quality Gate blocked {day_label} after {max_attempts} self-healing attempts.")

    reel_scope = "all active platforms" if media_type == "video" else "TikTok + YouTube Shorts (while active feed platforms get Mixed-Media Billboard Poster)"
    print(f"[5/6] Rendering 45-90s 9:16 (1080x1920) 20 fps product film [{spec.get('engine_archetype', 'three_3d_globe_fiber')} | {spec.get('content_pillar')}] for {reel_scope}...", flush=True)
    os.environ["OLVEN_SEQ_INDEX"] = str(seq_index)
    if os.getenv("OLVEN_PREVIEW") == "1":
        raise RuntimeError("Silent drafts cannot enter social delivery")
    master = Path(os.environ.get("RUNNER_TEMP", BASE_DIR)) / f".short-{seq_index}.mp4"
    render(spec, master, wave_dir / "walkthrough-video.mp4")

    write_research_dossier(f"{day_num} ({slot})", spec, signals, wave_dir)
    spec_path.unlink(missing_ok=True)
    (wave_dir / "hero_art.png").unlink(missing_ok=True)
    for sc_img in wave_dir.glob("scene_*.jpg"):
        sc_img.unlink(missing_ok=True)

    print(f"[6/6] Staging verified {day_label} ({media_type} + Olven 18.0 [{spec.get('engine_archetype', 'three_3d_globe_fiber')}]) package into ./live_out/...")
    stage_files = [
        "linkedin.png", "facebook.png", "instagram.png", "x.png",
        "linkedin-caption.txt", "facebook-caption.txt", "instagram-caption.txt",
        "x-caption.txt", "threads-caption.txt", "research-dossier.md", "visual-metadata.json",
        "walkthrough-video.mp4",
    ]

    for fname in stage_files:
        src = wave_dir / fname
        if src.exists():
            shutil.copy2(src, LIVE_OUT_DIR / fname)

    now_dt = datetime.datetime.now(datetime.timezone.utc)
    now_utc = now_dt.strftime("%Y-%m-%dT%H:%M:%SZ")
    v_tag = f"d{day_num}_{slot.lower()}_{int(now_dt.timestamp())}"
    wave_slug = f"day{day_num}_{slot.lower()}"
    wave_cdn_base = f"https://cdn.jsdelivr.net/gh/OlvenTech/olven-social-cloud-engine@main/history/{wave_slug}"
    wave_raw_base = f"https://raw.githubusercontent.com/OlvenTech/olven-social-cloud-engine/main/history/{wave_slug}"
    hn_top = (signals.get("craft_essays") or signals.get("hn_frontpage") or [{"title": "Olven Technologies Studio"}])[0].get("title", "")
    video_url = ""
    src_mp4 = wave_dir / "walkthrough-video.mp4"
    if src_mp4.exists():
        for old_reel in wave_dir.glob("reel_*.mp4"):
            old_reel.unlink(missing_ok=True)
        unique_mp4_name = f"reel_{v_tag}.mp4"
        src_mp4.replace(wave_dir / unique_mp4_name)
        video_url = f"{wave_cdn_base}/{unique_mp4_name}"
    instagram_img_url = f"{wave_raw_base}/instagram.png?v={v_tag}"
    instagram_media_url = video_url if media_type == "video" else instagram_img_url
    linkedin_final = (wave_dir / "linkedin-caption.txt").read_text(encoding="utf-8").strip()

    from live_content_generator import record_topic_memory
    record_topic_memory(
        day_label=day_label,
        seq_index=seq_index,
        media_type=media_type,
        spec=spec,
        linkedin_text=linkedin_final,
        generation_mode=spec.get("generation_mode", "TOP100_VIRAL_18"),
    )

    record(spec)
    import hashlib
    manifest = {
        "trend": spec.get("trend"),
        "direction": spec["direction"],
        "film_cuts": spec.get("film_cuts", []),
        "master_fps": 20,
        "master_sha256": hashlib.sha256(master.read_bytes()).hexdigest(),
        "day_label": day_label,
        "day_num": day_num,
        "slot": slot,
        "seq_index": seq_index,
        "media_type": media_type,
        "video_format": spec.get("video_format", "was_white_ai_agents"),
        "craft_format": spec.get("craft_format", "was_white_ai_agents"),
        "viral_format": spec.get("video_format", "was_white_ai_agents"),
        "engine_archetype": spec.get("engine_archetype", "three_3d_globe_fiber"),
        "top100_id": spec.get("top100_id"),
        "diagram_type": spec.get("diagram_type", "white_hub_snap"),
        "content_pillar": spec.get("content_pillar", "VIRAL_MECHANISM"),
        "generation_mode": spec.get("generation_mode", "TOP100_VIRAL_18"),
        "art_engine": spec.get("art_engine", "olven-18.0-3d-webgl-multiverse"),
        "source_signal": spec.get("source_signal", hn_top),
        "source_url": spec.get("source_url", "https://olventech.com"),
        "generated_at_utc": now_utc,
        "visual_archetype": spec.get("visual_archetype"),
        "poster_layout": spec.get("poster_layout"),
        "reel_mode": spec.get("reel_mode"),
        "hn_top_signal": hn_top,
        "headline": spec.get("headline", ""),
        "youtube_title": spec.get("youtube_title", ""),
        "tiktok_caption": spec.get("tiktok_caption", ""),
        "linkedin_img_url": f"{wave_raw_base}/linkedin.png?v={v_tag}",
        "facebook_img_url": f"{wave_raw_base}/facebook.png?v={v_tag}",
        "instagram_img_url": instagram_img_url,
        "instagram_media_url": instagram_media_url,
        "video_url": video_url,
        "x_img_url": f"{wave_raw_base}/x.png?v={v_tag}",
        "threads_img_url": instagram_img_url,
        "linkedin_caption": linkedin_final,
        "facebook_caption": (wave_dir / "facebook-caption.txt").read_text(encoding="utf-8").strip(),
        "instagram_caption": (wave_dir / "instagram-caption.txt").read_text(encoding="utf-8").strip(),
        "x_caption": (wave_dir / "x-caption.txt").read_text(encoding="utf-8").strip(),
        "threads_caption": (wave_dir / "threads-caption.txt").read_text(encoding="utf-8").strip(),
        "research_dossier": (wave_dir / "research-dossier.md").read_text(encoding="utf-8").strip(),
    }
    (LIVE_OUT_DIR / "manifest.json").write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")

    # Keep the 8 most recent history folders (~48 hours at 4x/day) sorted deterministically by (day_num, slot)
    import re as _re
    _slot_ord = {"morning": 0, "slot1": 0, "slot2": 1, "evening": 2, "slot3": 2, "slot4": 3}
    def _wave_sort_key(p: Path):
        m = _re.match(r"^day(\d+)(?:_(morning|evening|slot1|slot2|slot3|slot4))?$", p.name.lower())
        if not m:
            return (0, 0, p.name)
        return (int(m.group(1)), _slot_ord.get(m.group(2) or "slot1", 0), p.name)
    all_hist = sorted([p for p in HISTORY_DIR.glob("day*") if p.is_dir()], key=_wave_sort_key)
    if len(all_hist) > 8:
        for old_dir in all_hist[:-8]:
            shutil.rmtree(old_dir, ignore_errors=True)

    save_next_cursor(day_num, slot, seq_index, media_type)
    print(
        f"SUCCESS: {day_label} [engine={spec.get('engine_archetype')}, pillar={spec.get('content_pillar')}, "
        f"mode={spec.get('generation_mode')}, media_type={media_type}, palette={spec.get('visual_archetype')}] "
        f"rendered, verified, and staged to ./live_out/manifest.json"
    )


if __name__ == "__main__":
    main()
