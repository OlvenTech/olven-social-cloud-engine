#!/usr/bin/env python3
"""
Olven 8.1 — Anime Storybook Reel Audio Engine:
Bundled studio lo-fi / jazzy indie tracks (assets/music/zine_*.mp3) + ultra-subtle
tactile comic speech-bubble pops & silky manga page-turn swishes synced to story beats.
Zero harsh synth beeps.
Usage: python3 mix_reel_sfx.py <duration> <out_m4a> [mode]
"""
import subprocess
import sys
from pathlib import Path
import numpy as np

SR = 48000
MUSIC = Path(__file__).resolve().parent / "assets" / "music"
ALIASES = {
    "world_u_urban_cafe": "zine_lofi_rhodes_coffee",
    "world_v_creator_setup": "zine_tokyo_jazzhop_mint",
    "world_w_hackathon_club": "zine_vulf_indie_funk",
    "world_x_maker_space": "zine_bossa_studio_wink",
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
    raw = subprocess.run(
        ["ffmpeg", "-v", "error", "-i", str(p), "-f", "f32le", "-ac", "2", "-ar", str(SR), "-"],
        capture_output=True, check=True,
    ).stdout
    a = np.frombuffer(raw, dtype=np.float32).reshape(-1, 2).astype(np.float64)
    out = np.zeros((n, 2))
    out[: min(n, len(a))] = a[:n]
    return out


def env(n, attack=0.003, decay=32.0):
    t = np.arange(n) / SR
    return np.minimum(t / attack, 1.0) * np.exp(-t * decay)


def bubble_pop(f0, f1, dur, amp):
    """Warm, tactile hollow cork/speech-bubble pop (zero metallic harshness)."""
    n = int(dur * SR)
    t = np.arange(n) / SR
    f = f0 * (f1 / f0) ** (t / dur)
    ph = 2 * np.pi * np.cumsum(f) / SR
    return amp * np.sin(ph) * env(n, 0.002, 5.8 / dur)


def page_swish(dur, amp, seed=7):
    """Silky comic-book page-turn paper swish."""
    n = int(dur * SR)
    noise = np.random.default_rng(seed).standard_normal(n)
    soft = np.convolve(noise, np.ones(26) / 26, "same") - np.convolve(noise, np.ones(260) / 260, "same")
    shape = np.sin(np.pi * np.arange(n) / n) ** 2
    return amp * soft / (np.abs(soft).max() + 1e-9) * shape


def soft_chime(f, dur, amp):
    """Gentle warm bell sparkle for lightbulb moment & epilogue."""
    n = int(dur * SR)
    t = np.arange(n) / SR
    s = np.sin(2 * np.pi * f * t) + 0.30 * np.sin(2 * np.pi * f * 2.0 * t) * np.exp(-t * 8)
    return amp * s * env(n, 0.003, 4.2) / 1.30


def add(buf, at, sig, pan=0.0):
    i0 = int(at * SR)
    i1 = min(len(buf), i0 + len(sig))
    if i1 <= i0:
        return
    buf[i0:i1, 0] += sig[: i1 - i0] * (1 - max(pan, 0))
    buf[i0:i1, 1] += sig[: i1 - i0] * (1 + min(pan, 0))


def main():
    dur = float(sys.argv[1])
    out = sys.argv[2]
    mode = sys.argv[3] if len(sys.argv) > 3 else "zine_lofi_rhodes_coffee"
    mix = load_track(mode, dur)
    fx = np.zeros_like(mix)

    # Panel 1 (0.00s - 4.20s): Opening bubble + reply bubble
    add(fx, 0.45, bubble_pop(220, 460, 0.048, 0.17), pan=-0.25)
    add(fx, 2.25, bubble_pop(260, 520, 0.048, 0.17), pan=0.25)

    # Panel 2 (4.20s - 7.45s): Page turn -> Complication bubble -> 6.10s Lightbulb twist
    add(fx, 4.18, page_swish(0.20, 0.13, seed=11), pan=0.15)
    add(fx, 4.60, bubble_pop(240, 480, 0.048, 0.16), pan=-0.15)
    add(fx, 6.10, bubble_pop(210, 82, 0.085, 0.20), pan=0.0)
    add(fx, 6.16, soft_chime(1046.5, 0.55, 0.09), pan=0.15)

    # Panel 3 (7.45s - 12.60s): Joyful page wipe -> Breakthrough bubble + celebration reply
    add(fx, 7.44, page_swish(0.22, 0.14, seed=19), pan=0.25)
    add(fx, 8.05, bubble_pop(280, 560, 0.048, 0.17), pan=-0.2)
    add(fx, 10.15, bubble_pop(310, 620, 0.050, 0.17), pan=0.2)
    add(fx, 10.22, soft_chime(1318.5, 0.45, 0.07), pan=0.25)

    # Panel 4 (12.60s - 16.00s): Cozy epilogue chime
    add(fx, 12.60, soft_chime(1318.5, 0.90, 0.10), pan=-0.1)
    add(fx, 12.66, soft_chime(1975.5, 0.75, 0.06), pan=0.25)

    mix += fx
    n = len(mix)
    fade = int(0.65 * SR)
    mix[n - fade:] *= np.linspace(1, 0, fade)[:, None]
    mix = np.tanh(mix * 1.04) * 0.95
    pcm = (np.clip(mix, -1, 1) * 32767).astype("<i2").tobytes()
    subprocess.run(
        ["ffmpeg", "-y", "-v", "error", "-f", "s16le", "-ar", str(SR), "-ac", "2", "-i", "-",
         "-t", str(dur), "-c:a", "aac", "-b:a", "192k", out],
        input=pcm, check=True,
    )


if __name__ == "__main__":
    main()
