#!/usr/bin/env python3
"""
Olven Tech 10.3 — Hybrid Studio (#2) Founder Drop-In Video Processor.

Takes any raw founder talking-head clip or live product screen recording (*.mp4 / *.mov),
frames it cleanly to 1080x1920 @ 30fps (letterboxed cleanly on Pure Black #000 for screen recordings
or center-cropped for vertical video), normalizes audio to -14 LUFS 48kHz stereo, and seamlessly
appends the MANDATORY LOCKED 4.85s OV Olventech White Swash Outro (agent.md Section 3).

Usage:
  python3 process_founder_dropin.py <input_clip.mp4> <output_reel.mp4> [--mode crop|fit]
"""
import argparse
import subprocess
import tempfile
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent


def run(cmd):
    subprocess.run(cmd, check=True)


def process_founder_clip(input_path: Path, output_path: Path, mode: str = "fit"):
    output_path.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(prefix="olven_dropin_") as td:
        td_path = Path(td)
        norm_clip = td_path / "founder_norm.mp4"
        outro_clip = td_path / "locked_outro.mp4"
        concat_list = td_path / "concat.txt"

        # 1. Normalize founder clip to 1080x1920 30fps Meta-Reels-compliant H.264 Rec.709 + 48kHz -14 LUFS AAC
        if mode == "crop":
            vf = "scale=1080:1920:force_original_aspect_ratio=increase:out_range=tv:out_color_matrix=bt709,crop=1080:1920,fps=30,format=yuv420p,setsar=1"
        else:
            vf = "scale=1080:1920:force_original_aspect_ratio=decrease:out_range=tv:out_color_matrix=bt709,pad=1080:1920:(ow-iw)/2:(oh-ih)/2:black,fps=30,format=yuv420p,setsar=1"

        run([
            "ffmpeg", "-y", "-loglevel", "error",
            "-i", str(input_path),
            "-vf", vf,
            "-af", "highpass=f=70,loudnorm=I=-14:TP=-1.0:LRA=9,asetpts=(N+1024)/SR/TB",
            "-ar", "48000", "-ac", "2",
            "-c:v", "libx264", "-profile:v", "high", "-level", "4.1",
            "-pix_fmt", "yuv420p",
            "-color_range", "tv", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709",
            "-bf", "0", "-g", "60", "-keyint_min", "60", "-sc_threshold", "0",
            "-flags", "+cgop", "-x264-params", "open-gop=0:scenecut=0:keyint=60:min-keyint=60:bframes=0",
            "-fps_mode", "cfr", "-r", "30", "-video_track_timescale", "15360",
            "-crf", "21", "-maxrate", "4500k", "-bufsize", "9000k", "-preset", "medium",
            "-c:a", "aac", "-profile:a", "aac_low", "-b:a", "192k",
            "-map_metadata", "-1", "-use_editlist", "0",
            str(norm_clip),
        ])

        # 2. Render exact LOCKED 4.85s OV Olventech White Swash Outro (agent.md Section 3)
        run(["node", str(BASE_DIR / "render_video.js"), "--outro-only", str(outro_clip)])

        # 3. Seamless concat with identical codec parameters and zero MP4 edit lists
        concat_list.write_text(
            f"file '{norm_clip.as_posix()}'\nfile '{outro_clip.as_posix()}'\n",
            encoding="utf-8",
        )
        run([
            "ffmpeg", "-y", "-loglevel", "error",
            "-f", "concat", "-safe", "0", "-i", str(concat_list),
            "-c", "copy", "-map_metadata", "-1", "-use_editlist", "0", "-movflags", "+faststart",
            str(output_path),
        ])
        print(f"[Hybrid Studio #2 Founder Drop-In OK] {output_path} (includes LOCKED 4.85s OV Olventech Outro)")


def main():
    ap = argparse.ArgumentParser(description="Hybrid Studio #2 Founder Drop-In Clip Processor")
    ap.add_argument("input_clip", type=Path)
    ap.add_argument("output_reel", type=Path)
    ap.add_argument("--mode", choices=("fit", "crop"), default="fit", help="'fit' for screen recordings, 'crop' for vertical camera clips")
    args = ap.parse_args()
    process_founder_clip(args.input_clip, args.output_reel, mode=args.mode)


if __name__ == "__main__":
    main()
