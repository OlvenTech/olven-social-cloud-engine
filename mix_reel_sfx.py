#!/usr/bin/env python3
"""
Olven Tech 10.4 — Production Studio Audio Master (ElevenLabs VO + Bundled Authentic Mixkit Foley SFX)

Enforces agent.md Section 3.3 & Section 2.1:
  - ElevenLabs Studio Voiceover ("Kristen - Upbeat social media influencer", voice_id=XZUXLIpE3dqJ9aCZUj2R,
    eleven_multilingual_v2) generated per Act using ELEVENLABS_API_KEY from environment/GitHub Secrets (never hardcoded!).
  - Auto-adds Kristen from ElevenLabs Voice Library if needed, and falls back gracefully to premade upbeat
    American female voice ("Jessica", cgSgspJ2msm6clMCkdW9) if API key is on ElevenLabs Free tier (HTTP 402).
  - Synthesizes & caches voice-matched "Olven Tech. Built clean." outro clip per voice_id so Acts 1-4
    always share the exact same voice!
  - 100% authentic royalty-free studio-recorded Mixkit foley assets bundled in assets/sfx/ (zero synthetic beeps!).
  - Restrained low-passed minimalist pulse bed (assets/sfx/bed_deep_urban.mp3) tucked gently under voice
    (gain=0.072 + 62% sidechain voice ducking) and cut cleanly to silence right before the White Swash Outro!
  - Outputs 48kHz stereo WAV (-14 LUFS, -1.0 dBTP) + exact vo_timings.json for millisecond video sync.
"""
import json
import os
import subprocess
import sys
import tempfile
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path
import numpy as np

SR = 48000
BASE_DIR = Path(__file__).resolve().parent
SFX_DIR = BASE_DIR / "assets" / "sfx"
KRISTEN_VOICE_ID = "XZUXLIpE3dqJ9aCZUj2R"
PREMADE_FEMALE_FALLBACK_ID = "cgSgspJ2msm6clMCkdW9"  # Jessica — upbeat American female (works on all tiers)
FREE_TIER_FLASH_MODEL_ID = "eleven_flash_v2_5"       # 0.5 credits/char = 20,000 free chars/mo (covers 60 Reels/mo!)
DEFAULT_VOICE_ID = os.environ.get("ELEVENLABS_VOICE_ID", KRISTEN_VOICE_ID).strip() or KRISTEN_VOICE_ID
DEFAULT_MODEL_ID = os.environ.get("ELEVENLABS_MODEL_ID", "eleven_multilingual_v2").strip() or "eleven_multilingual_v2"
_EXPLICIT_MODEL_ENV = bool(os.environ.get("ELEVENLABS_MODEL_ID", "").strip())
_ACTIVE_VOICE_ID = DEFAULT_VOICE_ID
_ACTIVE_MODEL_ID = DEFAULT_MODEL_ID
_TRIED_LIBRARY_ADD = False


def load_stereo(fp: Path, trim_silence=True, thresh=0.025, max_dur=None, fade_in=0.005, fade_out=0.03, af=None):
    cmd = ["ffmpeg", "-v", "error", "-i", str(fp)]
    if max_dur is not None and not trim_silence:
        cmd += ["-t", str(max_dur)]
    if af:
        cmd += ["-af", af]
    cmd += ["-ac", "2", "-ar", str(SR), "-f", "f32le", "-"]
    pcm = subprocess.check_output(cmd)
    x = np.frombuffer(pcm, dtype=np.float32).reshape(-1, 2).copy()
    if len(x) == 0:
        return np.zeros((1, 2), dtype=np.float32)

    if trim_silence:
        mono = np.max(np.abs(x), axis=1)
        pk = float(np.max(mono) + 1e-9)
        idx = np.where(mono > pk * thresh)[0]
        if len(idx):
            i0 = max(0, idx[0] - int(0.015 * SR))
            i1 = min(len(x), idx[-1] + int(0.060 * SR))
            x = x[i0:i1]

    if max_dur is not None:
        max_n = int(max_dur * SR)
        if len(x) > max_n:
            x = x[:max_n]

    pk = float(np.max(np.abs(x)) + 1e-9)
    x = (x / pk) * 0.92

    fi = min(int(fade_in * SR), len(x) // 2)
    fo = min(int(fade_out * SR), len(x) // 2)
    if fi > 1:
        x[:fi] *= np.linspace(0.0, 1.0, fi, dtype=np.float32)[:, None]
    if fo > 1:
        x[-fo:] *= np.linspace(1.0, 0.0, fo, dtype=np.float32)[:, None]
    return x


def place(buf: np.ndarray, at_sec: float, clip: np.ndarray, gain: float = 1.0, pan: float = 0.0):
    i0 = int(round(at_sec * SR))
    if i0 >= len(buf) or len(clip) == 0:
        return
    if i0 < 0:
        clip = clip[-i0:]
        i0 = 0
    i1 = min(len(buf), i0 + len(clip))
    seg = clip[: i1 - i0] * gain
    left_g = 1.0 - max(0.0, pan) * 0.45
    right_g = 1.0 + min(0.0, pan) * 0.45
    buf[i0:i1, 0] += seg[:, 0] * left_g
    buf[i0:i1, 1] += seg[:, 1] * right_g


def _try_add_library_voice(api_key: str, voice_id: str) -> bool:
    """Looks up public_owner_id in ElevenLabs Voice Library and adds the shared voice to My Voices."""
    global _TRIED_LIBRARY_ADD
    if _TRIED_LIBRARY_ADD:
        return False
    _TRIED_LIBRARY_ADD = True
    try:
        q = urllib.parse.urlencode({"search": "Kristen", "page_size": 30})
        req = urllib.request.Request(
            f"https://api.elevenlabs.io/v1/shared-voices?{q}",
            headers={"xi-api-key": api_key, "Accept": "application/json"},
            method="GET",
        )
        with urllib.request.urlopen(req, timeout=20) as resp:
            data = json.loads(resp.read().decode("utf-8"))
        owner_id = None
        for v in data.get("voices", []):
            if v.get("voice_id") == voice_id and v.get("public_owner_id"):
                owner_id = v["public_owner_id"]
                break
        if not owner_id:
            return False
        add_req = urllib.request.Request(
            f"https://api.elevenlabs.io/v1/voices/add/{owner_id}/{voice_id}",
            data=json.dumps({"new_name": "Kristen - Upbeat social media influencer"}).encode("utf-8"),
            headers={"xi-api-key": api_key, "Content-Type": "application/json"},
            method="POST",
        )
        with urllib.request.urlopen(add_req, timeout=20) as r:
            r.read()
        print(f"  [ElevenLabs VO] Auto-added Voice Library voice '{voice_id}' to My Voices.", flush=True)
        return True
    except Exception as exc:
        print(f"  [ElevenLabs VO WARN] Could not auto-add library voice '{voice_id}': {exc}", flush=True)
        return False


def _post_elevenlabs_tts(api_key: str, voice_id: str, payload: dict, dst: Path) -> bool:
    req = urllib.request.Request(
        f"https://api.elevenlabs.io/v1/text-to-speech/{voice_id}?output_format=mp3_44100_128",
        data=json.dumps(payload).encode("utf-8"),
        headers={
            "xi-api-key": api_key,
            "Content-Type": "application/json",
            "Accept": "audio/mpeg",
        },
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=30) as r:
        dst.write_bytes(r.read())
    return dst.exists() and dst.stat().st_size > 1500


def synth_elevenlabs_clip(api_key: str, text: str, dst: Path, prev_text: str | None = None, next_text: str | None = None) -> bool:
    global _ACTIVE_VOICE_ID, _ACTIVE_MODEL_ID
    if not api_key or not text.strip():
        return False
    payload = {
        "text": text.strip(),
        "model_id": _ACTIVE_MODEL_ID,
        "voice_settings": {
            "stability": 0.45,
            "similarity_boost": 0.80,
            "style": 0.28,
            "use_speaker_boost": True,
        },
    }
    if prev_text:
        payload["previous_text"] = prev_text.strip()
    if next_text:
        payload["next_text"] = next_text.strip()

    try:
        return _post_elevenlabs_tts(api_key, _ACTIVE_VOICE_ID, payload, dst)
    except urllib.error.HTTPError as he:
        err_body = ""
        try:
            err_body = he.read().decode("utf-8", errors="ignore")[:240]
        except Exception:
            pass
        if he.code == 404 and _try_add_library_voice(api_key, _ACTIVE_VOICE_ID):
            try:
                return _post_elevenlabs_tts(api_key, _ACTIVE_VOICE_ID, payload, dst)
            except Exception as retry_exc:
                print(f"  [ElevenLabs VO WARN] Retry after library add failed ({retry_exc}).", flush=True)
        if he.code in (402, 403, 404) and _ACTIVE_VOICE_ID != PREMADE_FEMALE_FALLBACK_ID:
            if not _EXPLICIT_MODEL_ENV:
                _ACTIVE_MODEL_ID = FREE_TIER_FLASH_MODEL_ID
                payload["model_id"] = _ACTIVE_MODEL_ID
            print(
                f"  [ElevenLabs VO WARN] Voice '{_ACTIVE_VOICE_ID}' returned HTTP {he.code} ({err_body}). "
                f"Switching cleanly to premade American female voice '{PREMADE_FEMALE_FALLBACK_ID}' (Jessica) "
                f"on '{_ACTIVE_MODEL_ID}' (0.5 credits/char = 20K free chars/mo for 2x/day Reels).",
                flush=True,
            )
            _ACTIVE_VOICE_ID = PREMADE_FEMALE_FALLBACK_ID
            try:
                return _post_elevenlabs_tts(api_key, _ACTIVE_VOICE_ID, payload, dst)
            except Exception as fb_exc:
                print(f"  [ElevenLabs VO WARN] Fallback voice failed ({fb_exc}).", flush=True)
                return False
        print(f"  [ElevenLabs VO WARN] HTTP {he.code} synthesizing clip ({err_body}); continuing cleanly.", flush=True)
        return False
    except Exception as exc:
        print(f"  [ElevenLabs VO WARN] Could not synthesize clip ({exc}); continuing cleanly.", flush=True)
        return False


def build_audio_and_timings(spec: dict, out_m4a: Path, out_timings: Path):
    rs = spec.get("reel_script") or {}
    t1 = rs.get("vo_act1") or "Wait fifteen minutes to reply, and you lose the lead."
    t2 = rs.get("vo_act2") or "Reply under a minute, and you close ten times more deals."
    t3 = rs.get("vo_act3") or "Our custom AI answers in twelve seconds, and books the client."
    t4 = rs.get("vo_act4") or "Olven Tech. Built clean."

    api_key = os.environ.get("ELEVENLABS_API_KEY", "").strip()
    vo_clips = [None, None, None, None]

    with tempfile.TemporaryDirectory(prefix="olven_vo_") as tmp:
        tmp_dir = Path(tmp)
        if api_key:
            specs = [
                (0, t1, None, t2),
                (1, t2, t1, t3),
                (2, t3, t2, t4),
            ]
            for idx, txt, prv, nxt in specs:
                p = tmp_dir / f"vo_{idx}.mp3"
                if synth_elevenlabs_clip(api_key, txt, p, prv, nxt):
                    vo_clips[idx] = load_stereo(p, trim_silence=True, thresh=0.02, fade_in=0.008, fade_out=0.04)

        # Voice-matched Act 4 outro VO ("Olven Tech. Built clean.") — NEVER mix Kristen Acts 1-3 with legacy Eric outro!
        voice_outro_cache = SFX_DIR / f"vo_outro_{_ACTIVE_VOICE_ID}.mp3"
        legacy_outro = SFX_DIR / "vo_outro_olventech.mp3"
        if t4.strip().lower() == "olven tech. built clean." and voice_outro_cache.exists():
            vo_clips[3] = load_stereo(voice_outro_cache, trim_silence=True, thresh=0.02, fade_in=0.008, fade_out=0.04)
        elif api_key:
            p4 = tmp_dir / "vo_3.mp3"
            if synth_elevenlabs_clip(api_key, t4, p4, t3, None):
                vo_clips[3] = load_stereo(p4, trim_silence=True, thresh=0.02, fade_in=0.008, fade_out=0.04)
                if t4.strip().lower() == "olven tech. built clean.":
                    try:
                        (SFX_DIR / f"vo_outro_{_ACTIVE_VOICE_ID}.mp3").write_bytes(p4.read_bytes())
                    except Exception:
                        pass
        elif legacy_outro.exists():
            vo_clips[3] = load_stereo(legacy_outro, trim_silence=True, thresh=0.02, fade_in=0.008, fade_out=0.04)

    has_vo = any(c is not None for c in vo_clips[:3])
    print(f"  [ElevenLabs VO] active_voice={_ACTIVE_VOICE_ID} | active_model={_ACTIVE_MODEL_ID} | has_vo={has_vo}", flush=True)
    d1 = (len(vo_clips[0]) / SR) if vo_clips[0] is not None else 2.86
    d2 = (len(vo_clips[1]) / SR) if vo_clips[1] is not None else 3.35
    d3 = (len(vo_clips[2]) / SR) if vo_clips[2] is not None else 3.27

    # Dynamic millisecond-accurate timeline synced to actual ElevenLabs voice durations!
    act1_vo_at    = 0.12
    shutter_start = max(3.00, round(act1_vo_at + d1 + 0.08, 2))
    act1_impact   = round(shutter_start * 0.57, 2)

    act2_vo_at    = round(shutter_start + 0.45, 2)
    iris_start    = max(round(shutter_start + 3.85, 2), round(act2_vo_at + d2 + 0.12, 2))
    lock_10x_at   = round(act2_vo_at + min(1.75, d2 * 0.54), 2)

    act3_vo_at    = round(iris_start + 0.44, 2)
    outro_start   = max(round(iris_start + 4.25, 2), round(act3_vo_at + d3 + 0.58, 2))
    book_at       = round(outro_start - 1.55, 2)
    beam_at       = round(book_at - 0.72, 2)

    total_frames  = int(round((outro_start + 4.85) * 30))
    total_dur     = round(total_frames / 30.0, 6)  # Exact 30fps frame-aligned duration (includes 4.85s LOCKED Outro)
    outro_vo_at   = round(outro_start + 1.30, 2)

    timings = {
        "duration": total_dur,
        "total_frames": total_frames,
        "has_vo": has_vo,
        "act1_vo_at": act1_vo_at,
        "act1_impact": act1_impact,
        "shutter_start": shutter_start,
        "act2_vo_at": act2_vo_at,
        "lock_10x_at": lock_10x_at,
        "iris_start": iris_start,
        "act3_vo_at": act3_vo_at,
        "beam_at": beam_at,
        "book_at": book_at,
        "outro_start": outro_start,
        "outro_vo_at": outro_vo_at,
    }

    n = int(round(total_dur * SR))
    vo_bus  = np.zeros((n, 2), dtype=np.float32)
    sfx_bus = np.zeros((n, 2), dtype=np.float32)
    bed_bus = np.zeros((n, 2), dtype=np.float32)

    # 1. Place ElevenLabs Voiceover clips
    for at_s, clip in [
        (act1_vo_at,  vo_clips[0]),
        (act2_vo_at,  vo_clips[1]),
        (act3_vo_at,  vo_clips[2]),
        (outro_vo_at, vo_clips[3]),
    ]:
        if clip is not None:
            place(vo_bus, at_s, clip, gain=1.00, pan=0.0)

    # 2. Restrained Low-Passed Minimalist Studio Pulse Bed — LOWERED gently under voice!
    #    Cuts cleanly to pure silence right before outro_start White Swash!
    bed_fp = SFX_DIR / "bed_deep_urban.mp3"
    if bed_fp.exists():
        bed = load_stereo(
            bed_fp,
            trim_silence=False,
            max_dur=max(2.0, outro_start - 0.03),
            fade_in=0.35,
            fade_out=0.55,
            af="highpass=f=42,lowpass=f=1700",
        )
        # User-approved lower bg level: 0.072 (approx -6 dB softer than draft) + 62% speech sidechain ducking
        place(bed_bus, 0.0, bed, gain=0.072 if has_vo else 0.14, pan=0.0)

    # 3. Authentic Bundled Mixkit Studio Foley SFX Bus
    def sfx(name, **kw):
        p = SFX_DIR / name
        if not p.exists():
            return np.zeros((1, 2), dtype=np.float32)
        return load_stereo(p, **kw)

    # Act 1: Message Pop + Real Mechanical Stopwatch Ticking + Heartbeat Drop
    place(sfx_bus, 0.02, sfx("msg_pop.mp3", max_dur=0.40), gain=0.46, pan=-0.20)
    place(sfx_bus, 0.14, sfx("clock_tick.mp3", max_dur=max(0.8, act1_impact - 0.12), fade_in=0.05, fade_out=0.12), gain=0.20, pan=0.25)
    place(sfx_bus, act1_impact, sfx("deep_heartbeat.mp3", max_dur=1.10, fade_in=0.01, fade_out=0.22), gain=0.50, pan=0.0)

    # Transition 1 -> Act 2: Polarity Shutter Whip + 3 Tactile Bar Clicks + Elastic Counter Lock
    place(sfx_bus, shutter_start, sfx("whoosh_swash.mp3", max_dur=0.52, fade_in=0.01, fade_out=0.12), gain=0.44, pan=-0.10)
    place(sfx_bus, act2_vo_at, sfx("ui_select.mp3", max_dur=0.28), gain=0.34, pan=-0.18)
    place(sfx_bus, act2_vo_at + 0.53, sfx("ui_click.mp3", max_dur=0.22), gain=0.26, pan=0.0)
    place(sfx_bus, act2_vo_at + 1.05, sfx("ui_select.mp3", max_dur=0.28), gain=0.30, pan=0.18)
    place(sfx_bus, lock_10x_at, sfx("ui_click.mp3", max_dur=0.20), gain=0.24, pan=0.25)

    # Transition 2 -> Act 3: Radial Iris Match-Cut + Liquid Morph + Air Swash + Booking Chime
    place(sfx_bus, iris_start, sfx("whoosh_morph.mp3", max_dur=1.05, fade_in=0.02, fade_out=0.18), gain=0.42, pan=0.0)
    place(sfx_bus, beam_at, sfx("air_swash.mp3", max_dur=0.65, fade_in=0.02, fade_out=0.14), gain=0.25, pan=0.10)
    place(sfx_bus, book_at, sfx("booked_chime.mp3", max_dur=0.65, fade_in=0.005, fade_out=0.12), gain=0.46, pan=0.22)
    place(sfx_bus, book_at + 0.04, sfx("crystal_chime.mp3", max_dur=1.15, fade_in=0.01, fade_out=0.25), gain=0.25, pan=0.15)

    # Act 4: LOCKED SIGNATURE OUTRO AUDIO (agent.md Section 3.3)
    place(sfx_bus, outro_start - 0.03, sfx("whoosh_swash.mp3", max_dur=0.75, fade_in=0.01, fade_out=0.16), gain=0.56, pan=0.0)
    place(sfx_bus, outro_start + 0.27, sfx("deep_heartbeat.mp3", max_dur=1.05, fade_in=0.01, fade_out=0.25), gain=0.38, pan=0.0)
    place(sfx_bus, outro_start + 0.60, sfx("logo_reveal.mp3", max_dur=1.40, fade_in=0.01, fade_out=0.35), gain=0.44, pan=0.0)
    place(sfx_bus, outro_start + 0.75, sfx("crystal_chime.mp3", max_dur=1.45, fade_in=0.02, fade_out=0.40), gain=0.24, pan=0.0)
    place(sfx_bus, outro_start + 1.90, sfx("ui_click.mp3", max_dur=0.20), gain=0.22, pan=0.20)

    # 4. Voice-Aware Sidechain Ducking (Voice dominant & crystal-clear, bg bed deeply tucked!)
    vo_env = np.max(np.abs(vo_bus), axis=1)
    win = int(0.14 * SR)
    smooth_env = np.convolve(vo_env, np.ones(win, dtype=np.float32) / win, mode="same")
    speech_amt = np.clip(smooth_env / 0.09, 0.0, 1.0)

    sfx_duck = 1.0 - 0.42 * speech_amt
    bed_duck = 1.0 - 0.62 * speech_amt  # Deeper ducking keeps voice 100% clear!

    mix = vo_bus * 1.00 + sfx_bus * sfx_duck[:, None] + bed_bus * bed_duck[:, None]

    tail = int(0.65 * SR)
    mix[n - tail:] *= np.linspace(1.0, 0.0, tail, dtype=np.float32)[:, None]
    mix = np.tanh(mix * 1.04) * 0.92
    pcm = (np.clip(mix, -1.0, 1.0) * 32767.0).astype("<i2").tobytes()

    is_wav = out_m4a.suffix.lower() == ".wav"
    codec_args = ["-c:a", "pcm_s16le"] if is_wav else ["-c:a", "aac", "-b:a", "192k"]
    subprocess.run(
        [
            "ffmpeg", "-y", "-v", "error",
            "-f", "s16le", "-ar", str(SR), "-ac", "2", "-i", "-",
            "-af", f"highpass=f=65,loudnorm=I=-14:TP=-1.0:LRA=9,apad,atrim=0:{total_dur:.6f}",
            "-ar", "48000", "-ac", "2",
            *codec_args, str(out_m4a),
        ],
        input=pcm, check=True,
    )
    out_timings.write_text(json.dumps(timings, indent=2), encoding="utf-8")
    fmt_lbl = "48kHz WAV" if is_wav else "48kHz AAC"
    print(f"[Olven 10.3 Audio Master OK] vo={has_vo} | dur={total_dur:.3f}s ({total_frames}f) | {fmt_lbl} -> {out_m4a}", flush=True)


def main():
    spec_path = Path(sys.argv[1])
    out_m4a = Path(sys.argv[2])
    out_timings = Path(sys.argv[3])
    spec = json.loads(spec_path.read_text(encoding="utf-8"))
    build_audio_and_timings(spec, out_m4a, out_timings)


if __name__ == "__main__":
    main()
