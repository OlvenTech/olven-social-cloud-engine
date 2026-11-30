#!/usr/bin/env python3
"""
Olven 7.0 — Zine Reel Audio: bundled studio lo-fi / jazzy indie tracks (assets/music/zine_*.mp3)
+ ultra-subtle warm comic foley synced to visual cues. No synth beeps.
Usage: python3 mix_reel_sfx.py <duration> <out_m4a> [mode]
"""
import subprocess
import sys
from pathlib import Path
import numpy as np

SR = 48000
MUSIC = Path(__file__).resolve().parent / "assets" / "music"
ALIASES = {
    "physics_bottleneck": "zine_lofi_rhodes_coffee",
    "laser_cash_shredder": "zine_vulf_indie_funk",
    "domino_chain_reaction": "zine_tokyo_jazzhop_mint",
    "retry_storm_wave": "zine_bossa_studio_wink",
    "alarm_storm_signal": "zine_midnight_groove_neon",
}


def load_track(name, dur):
    p = MUSIC / f"{ALIASES.get(name, name)}.mp3"
    if not p.exists():
        p = MUSIC / "zine_lofi_rhodes_coffee.mp3"
    n = int(dur * SR)
    if not p.exists():
        return np.zeros((n, 2))
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(p), "-f", "f32le", "-ac", "2", "-ar", str(SR), "-"],
                         capture_output=True, check=True).stdout
    a = np.frombuffer(raw, dtype=np.float32).reshape(-1, 2).astype(np.float64)
    out = np.zeros((n, 2))
    out[: min(n, len(a))] = a[:n]
    return out


def env(n, attack=0.004, decay=30.0):
    t = np.arange(n) / SR
    return np.minimum(t / attack, 1.0) * np.exp(-t * decay)


def pop(f0, f1, dur, amp):
    n = int(dur * SR); t = np.arange(n) / SR
    f = f0 * (f1 / f0) ** (t / dur)
    ph = 2 * np.pi * np.cumsum(f) / SR
    return amp * np.sin(ph) * env(n, 0.002, 6.0 / dur)


def swish(dur, amp):
    n = int(dur * SR)
    noise = np.random.default_rng(7).standard_normal(n)
    k = np.ones(24) / 24
    soft = np.convolve(noise, k, "same") - np.convolve(noise, np.ones(240) / 240, "same")
    shape = np.sin(np.pi * np.arange(n) / n) ** 2
    return amp * soft / (np.abs(soft).max() + 1e-9) * shape


def bell(f, dur, amp):
    n = int(dur * SR); t = np.arange(n) / SR
    s = np.sin(2 * np.pi * f * t) + 0.35 * np.sin(2 * np.pi * f * 2.76 * t) * np.exp(-t * 6)
    return amp * s * env(n, 0.003, 3.5) / 1.35


def add(buf, at, sig, pan=0.0):
    i0 = int(at * SR); i1 = min(len(buf), i0 + len(sig))
    if i1 <= i0:
        return
    buf[i0:i1, 0] += sig[: i1 - i0] * (1 - max(pan, 0))
    buf[i0:i1, 1] += sig[: i1 - i0] * (1 + min(pan, 0))


def main():
    dur = float(sys.argv[1]); out = sys.argv[2]
    mode = sys.argv[3] if len(sys.argv) > 3 else "zine_lofi_rhodes_coffee"
    mix = load_track(mode, dur)
    fx = np.zeros_like(mix)
    add(fx, 3.20, pop(180, 440, 0.055, 0.22))
    add(fx, 6.10, pop(220, 75, 0.09, 0.22))
    add(fx, 7.45, swish(0.22, 0.14), pan=0.3)
    add(fx, 7.95, pop(600, 520, 0.035, 0.11), pan=-0.2)
    add(fx, 8.30, pop(680, 590, 0.035, 0.11), pan=0.2)
    add(fx, 12.55, bell(1318.5, 0.9, 0.10))
    add(fx, 12.58, bell(1975.5, 0.7, 0.06), pan=0.3)
    mix += fx
    n = len(mix); fade = int(0.6 * SR)
    mix[n - fade:] *= np.linspace(1, 0, fade)[:, None]
    mix = np.tanh(mix * 1.05) * 0.95
    pcm = (np.clip(mix, -1, 1) * 32767).astype("<i2").tobytes()
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "s16le", "-ar", str(SR), "-ac", "2", "-i", "-",
                    "-t", str(dur), "-c:a", "aac", "-b:a", "192k", out], input=pcm, check=True)


if __name__ == "__main__":
    main()
