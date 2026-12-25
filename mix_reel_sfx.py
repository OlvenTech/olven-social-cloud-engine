#!/usr/bin/env python3
"""
Olven Tech 13.0 — Enterprise IT Explainer & Agency Commercial Audio Master (mix_reel_sfx.py)

Powers 32–40s broadcast audio tracks for all 4 Olven 13.0 video formats:
  - 6-Beat Authoritative Commercial Voiceover (ElevenLabs /with-timestamps + millisecond word alignment,
    auto-falling back cleanly to premade Jessica cgSgspJ2msm6clMCkdW9 on eleven_flash_v2_5 on free tier).
  - Seamless crossfade-looped modern corporate/agency music beds (zero awkward cutoffs on 35–40s films!),
    sidechain-ducked (-62%) under voiceover and faded to pure air right before the White Swash Outro.
  - Beat-locked commercial Mixkit foley (sub-bass pulse, whip-wipes, UI telemetry ticks, climax hits)
    + locked 2.50s OV Olventech Pure White Liquid Swash Outro audio + cached voice-matched sign-off.
  - Broadcast loudness master: 48 kHz stereo PCM/AAC at -14 LUFS, -1.0 dBTP.
"""
import base64
import json
import os
import re
import subprocess
import sys
import tempfile
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path
import numpy as np

SR = 48000
OUTRO_DUR = 2.50  # Locked 2.50s OV Olventech Pure White Liquid Swash Outro
BASE_DIR = Path(__file__).resolve().parent
SFX_DIR = BASE_DIR / "assets" / "sfx"
MUSIC_DIR = BASE_DIR / "assets" / "music"
KRISTEN_VOICE_ID = "XZUXLIpE3dqJ9aCZUj2R"
PREMADE_FEMALE_FALLBACK_ID = "cgSgspJ2msm6clMCkdW9"  # Jessica — confident, clear American commercial voice
FREE_TIER_FLASH_MODEL_ID = "eleven_flash_v2_5"       # 0.5 credits/char
DEFAULT_VOICE_ID = os.environ.get("ELEVENLABS_VOICE_ID", KRISTEN_VOICE_ID).strip() or KRISTEN_VOICE_ID
DEFAULT_MODEL_ID = os.environ.get("ELEVENLABS_MODEL_ID", "eleven_multilingual_v2").strip() or "eleven_multilingual_v2"
_EXPLICIT_MODEL_ENV = bool(os.environ.get("ELEVENLABS_MODEL_ID", "").strip())
_ACTIVE_VOICE_ID = DEFAULT_VOICE_ID
_ACTIVE_MODEL_ID = DEFAULT_MODEL_ID
_TRIED_LIBRARY_ADD = False


def load_stereo_with_trim_offset(fp: Path, trim_silence=True, thresh=0.025, max_dur=None, fade_in=0.005, fade_out=0.03, af=None):
    cmd = ["ffmpeg", "-v", "error", "-i", str(fp)]
    if max_dur is not None and not trim_silence:
        cmd += ["-t", str(max_dur)]
    if af:
        cmd += ["-af", af]
    cmd += ["-ac", "2", "-ar", str(SR), "-f", "f32le", "-"]
    pcm = subprocess.check_output(cmd)
    x = np.frombuffer(pcm, dtype=np.float32).reshape(-1, 2).copy()
    if len(x) == 0:
        return np.zeros((1, 2), dtype=np.float32), 0.0

    trim_lead_sec = 0.0
    if trim_silence:
        mono = np.max(np.abs(x), axis=1)
        pk = float(np.max(mono) + 1e-9)
        idx = np.where(mono > pk * thresh)[0]
        if len(idx):
            i0 = max(0, idx[0] - int(0.012 * SR))
            i1 = min(len(x), idx[-1] + int(0.045 * SR))
            trim_lead_sec = i0 / float(SR)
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
    return x, trim_lead_sec


def load_stereo(fp: Path, trim_silence=True, thresh=0.025, max_dur=None, fade_in=0.005, fade_out=0.03, af=None):
    x, _ = load_stereo_with_trim_offset(
        fp, trim_silence=trim_silence, thresh=thresh, max_dur=max_dur, fade_in=fade_in, fade_out=fade_out, af=af
    )
    return x


def load_looped_bed(fp: Path, target_dur: float, fade_in: float = 0.45, fade_out: float = 0.65, af: str | None = None) -> np.ndarray:
    """Loads a music bed and seamlessly crossfade-loops it to span the entire 32-40s commercial."""
    raw = load_stereo(fp, trim_silence=False, max_dur=None, fade_in=0.01, fade_out=0.01, af=af)
    target_n = max(1, int(round(target_dur * SR)))
    if len(raw) < SR:
        return np.zeros((target_n, 2), dtype=np.float32)

    out = np.zeros((target_n, 2), dtype=np.float32)
    xf = min(int(0.85 * SR), len(raw) // 4)
    step = max(1, len(raw) - xf)
    pos = 0
    first = True
    while pos < target_n:
        chunk = raw.copy()
        if not first and xf > 1:
            chunk[:xf] *= np.linspace(0.0, 1.0, xf, dtype=np.float32)[:, None]
        end = min(target_n, pos + len(chunk))
        seg_len = end - pos
        if end < target_n and xf > 1 and seg_len > xf:
            chunk[seg_len - xf : seg_len] *= np.linspace(1.0, 0.0, xf, dtype=np.float32)[:, None]
        out[pos:end] += chunk[:seg_len]
        pos += step
        first = False

    pk = float(np.max(np.abs(out)) + 1e-9)
    out = (out / pk) * 0.90
    fi = min(int(fade_in * SR), target_n // 3)
    fo = min(int(fade_out * SR), target_n // 3)
    if fi > 1:
        out[:fi] *= np.linspace(0.0, 1.0, fi, dtype=np.float32)[:, None]
    if fo > 1:
        out[-fo:] *= np.linspace(1.0, 0.0, fo, dtype=np.float32)[:, None]
    return out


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
            data=json.dumps({"new_name": "Kristen - Commercial Narrator"}).encode("utf-8"),
            headers={"xi-api-key": api_key, "Content-Type": "application/json"},
            method="POST",
        )
        with urllib.request.urlopen(add_req, timeout=20) as r:
            r.read()
        print(f"  [ElevenLabs VO] Auto-added Voice Library voice '{voice_id}'.", flush=True)
        return True
    except Exception as exc:
        print(f"  [ElevenLabs VO WARN] Could not auto-add library voice '{voice_id}': {exc}", flush=True)
        return False


def _alignment_to_words(alignment: dict) -> list[dict]:
    chars = alignment.get("characters") or []
    starts = alignment.get("character_start_times_seconds") or []
    ends = alignment.get("character_end_times_seconds") or []
    n = min(len(chars), len(starts), len(ends))
    if n == 0:
        return []
    words: list[dict] = []
    buf = []
    w_start = None
    w_end = None
    for i in range(n):
        ch = chars[i]
        if ch.isspace():
            if buf:
                words.append({"word": "".join(buf), "start": float(w_start), "end": float(w_end)})
                buf = []
                w_start = None
                w_end = None
        else:
            if w_start is None:
                w_start = starts[i]
            w_end = ends[i]
            buf.append(ch)
    if buf:
        words.append({"word": "".join(buf), "start": float(w_start), "end": float(w_end)})
    return words


def _fallback_word_timings(text: str, dur: float) -> list[dict]:
    tokens = [t.strip() for t in re.split(r"\s+", (text or "").strip()) if t.strip()]
    if not tokens:
        return []
    weights = [
        max(1.0, len(re.sub(r"[^a-zA-Z0-9]", "", t)) * 0.45 + (0.6 if t.endswith((".", "?", "!", ",")) else 0.0))
        for t in tokens
    ]
    total_w = sum(weights) or 1.0
    t_cur = 0.0
    out = []
    for tok, w in zip(tokens, weights):
        span = dur * (w / total_w)
        out.append({"word": tok, "start": round(t_cur, 3), "end": round(t_cur + span, 3)})
        t_cur += span
    return out


def _post_elevenlabs_with_timestamps(api_key: str, voice_id: str, payload: dict, dst: Path) -> tuple[bool, list[dict]]:
    req = urllib.request.Request(
        f"https://api.elevenlabs.io/v1/text-to-speech/{voice_id}/with-timestamps?output_format=mp3_44100_128",
        data=json.dumps(payload).encode("utf-8"),
        headers={"xi-api-key": api_key, "Content-Type": "application/json", "Accept": "application/json"},
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=35) as r:
        data = json.loads(r.read().decode("utf-8"))
    b64_audio = data.get("audio_base64")
    if not b64_audio:
        return False, []
    dst.write_bytes(base64.b64decode(b64_audio))
    align = data.get("normalized_alignment") or data.get("alignment") or {}
    return (dst.exists() and dst.stat().st_size > 1500), _alignment_to_words(align)


def _post_elevenlabs_tts(api_key: str, voice_id: str, payload: dict, dst: Path) -> bool:
    req = urllib.request.Request(
        f"https://api.elevenlabs.io/v1/text-to-speech/{voice_id}?output_format=mp3_44100_128",
        data=json.dumps(payload).encode("utf-8"),
        headers={"xi-api-key": api_key, "Content-Type": "application/json", "Accept": "audio/mpeg"},
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=30) as r:
        dst.write_bytes(r.read())
    return dst.exists() and dst.stat().st_size > 1500


def synth_elevenlabs_clip_with_words(
    api_key: str,
    text: str,
    dst: Path,
    prev_text: str | None = None,
    next_text: str | None = None,
    want_timestamps: bool = True,
) -> tuple[bool, list[dict]]:
    global _ACTIVE_VOICE_ID, _ACTIVE_MODEL_ID
    if not api_key or not text.strip():
        return False, []

    payload = {
        "text": text.strip(),
        "model_id": _ACTIVE_MODEL_ID,
        "voice_settings": {
            "stability": 0.58,
            "similarity_boost": 0.80,
            "style": 0.14,
            "use_speaker_boost": True,
        },
    }
    if prev_text:
        payload["previous_text"] = prev_text.strip()
    if next_text:
        payload["next_text"] = next_text.strip()

    def _try_call(vid: str) -> tuple[bool, list[dict]]:
        if want_timestamps:
            try:
                return _post_elevenlabs_with_timestamps(api_key, vid, payload, dst)
            except urllib.error.HTTPError as he_ts:
                if he_ts.code in (402, 403, 404):
                    raise
        ok = _post_elevenlabs_tts(api_key, vid, payload, dst)
        return ok, []

    try:
        return _try_call(_ACTIVE_VOICE_ID)
    except urllib.error.HTTPError as he:
        err_body = ""
        try:
            err_body = he.read().decode("utf-8", errors="ignore")[:220]
        except Exception:
            pass
        if he.code == 404 and _try_add_library_voice(api_key, _ACTIVE_VOICE_ID):
            try:
                return _try_call(_ACTIVE_VOICE_ID)
            except Exception as retry_exc:
                print(f"  [ElevenLabs VO WARN] Retry failed ({retry_exc}).", flush=True)
        if he.code in (402, 403, 404) and _ACTIVE_VOICE_ID != PREMADE_FEMALE_FALLBACK_ID:
            if not _EXPLICIT_MODEL_ENV:
                _ACTIVE_MODEL_ID = FREE_TIER_FLASH_MODEL_ID
                payload["model_id"] = _ACTIVE_MODEL_ID
            print(
                f"  [ElevenLabs VO] Switching to premade voice '{PREMADE_FEMALE_FALLBACK_ID}' (Jessica) "
                f"on '{_ACTIVE_MODEL_ID}' (HTTP {he.code}: {err_body[:90]}).",
                flush=True,
            )
            _ACTIVE_VOICE_ID = PREMADE_FEMALE_FALLBACK_ID
            try:
                return _try_call(_ACTIVE_VOICE_ID)
            except Exception as fb_exc:
                print(f"  [ElevenLabs VO WARN] Fallback voice failed ({fb_exc}).", flush=True)
                return False, []
        print(f"  [ElevenLabs VO WARN] HTTP {he.code} synthesizing clip ({err_body}); continuing cleanly.", flush=True)
        return False, []
    except Exception as exc:
        print(f"  [ElevenLabs VO WARN] Could not synthesize clip ({exc}); continuing cleanly.", flush=True)
        return False, []


def synth_elevenlabs_clip(api_key: str, text: str, dst: Path, prev_text: str | None = None, next_text: str | None = None) -> bool:
    ok, _ = synth_elevenlabs_clip_with_words(api_key, text, dst, prev_text, next_text, want_timestamps=False)
    return ok


def _group_words_to_cues(words: list[dict], max_words: int = 4, max_chars: int = 26) -> list[dict]:
    cues: list[dict] = []
    i = 0
    while i < len(words):
        chunk = []
        char_len = 0
        while i < len(words) and len(chunk) < max_words:
            w = words[i]
            wlen = len(w["word"])
            if chunk and (char_len + 1 + wlen) > max_chars:
                break
            chunk.append(w)
            char_len += wlen + (1 if len(chunk) > 1 else 0)
            i += 1
            if len(chunk) >= 2 and w["word"].endswith((".", "?", "!")):
                break
        if chunk:
            cues.append({
                "start": round(chunk[0]["start"], 3),
                "end": round(chunk[-1]["end"] + 0.08, 3),
                "words": [
                    {"word": x["word"], "start": round(x["start"], 3), "end": round(x["end"], 3)}
                    for x in chunk
                ],
            })
    return cues


def _choose_music_bed(video_format: str, seq_index: int = 0) -> Path:
    candidates_by_fmt = {
        "enterprise_it_explainer": [
            MUSIC_DIR / "zine_midnight_groove_neon.mp3",
            SFX_DIR / "bed_deep_urban.mp3",
            MUSIC_DIR / "zine_tokyo_jazzhop_mint.mp3",
        ],
        "saas_dashboard_explainer": [
            SFX_DIR / "bed_deep_urban.mp3",
            MUSIC_DIR / "zine_midnight_groove_neon.mp3",
            MUSIC_DIR / "zine_tokyo_jazzhop_mint.mp3",
        ],
        "corporate_profile_explainer": [
            MUSIC_DIR / "zine_tokyo_jazzhop_mint.mp3",
            MUSIC_DIR / "nyc_felt_piano_mvt2.mp3",
            MUSIC_DIR / "zine_midnight_groove_neon.mp3",
        ],
        "agency_sizzle_extended": [
            MUSIC_DIR / "zine_midnight_groove_neon.mp3",
            MUSIC_DIR / "zine_vulf_indie_funk.mp3",
            SFX_DIR / "bed_deep_urban.mp3",
        ],
    }
    pool = [p for p in candidates_by_fmt.get(video_format, [MUSIC_DIR / "zine_midnight_groove_neon.mp3"]) if p.exists()]
    if pool:
        return pool[int(seq_index) % len(pool)]
    for fallback in (MUSIC_DIR / "zine_midnight_groove_neon.mp3", SFX_DIR / "bed_deep_urban.mp3"):
        if fallback.exists():
            return fallback
    return SFX_DIR / "bed_deep_urban.mp3"


def build_audio_and_timings(spec: dict, out_m4a: Path, out_timings: Path):
    rs = spec.get("reel_script") or {}
    video_format = (
        spec.get("video_format")
        or spec.get("craft_format")
        or rs.get("video_format")
        or "enterprise_it_explainer"
    )
    seq_index = int(spec.get("seq_index", 0) or 0)

    # 6 executive voiceover beats targeting 32-40s total duration!
    default_beats = [
        "Every growing business hits the same ceiling when core workflows live inside disconnected tools.",
        "Teams copy numbers across spreadsheets, approvals stall, and leadership waits days for live operational clarity.",
        "At Olven Technologies, we replace patchwork workarounds with one unified software platform built around your team.",
        "Every interface connects cleanly to resilient APIs, databases, and observable cloud foundations.",
        "From custom software and mobile apps to DevOps and IT services, we engineer systems built to last.",
        "Unify your operations. Automate the friction. Scale with confidence.",
    ]
    beat_texts = [
        (rs.get(f"vo_beat{i+1}") or default_beats[i]).strip()
        for i in range(6)
    ]
    t_outro = (rs.get("vo_outro") or "Olven Tech. Built clean.").strip()

    api_key = os.environ.get("ELEVENLABS_API_KEY", "").strip()
    vo_clips: list[np.ndarray | None] = [None] * 6
    vo_words_local: list[list[dict]] = [[] for _ in range(6)]
    outro_clip: np.ndarray | None = None

    with tempfile.TemporaryDirectory(prefix="olven13_vo_") as tmp:
        tmp_dir = Path(tmp)
        if api_key:
            for idx in range(6):
                prv = beat_texts[idx - 1] if idx > 0 else None
                nxt = beat_texts[idx + 1] if idx < 5 else t_outro
                p = tmp_dir / f"vo_{idx}.mp3"
                ok, words = synth_elevenlabs_clip_with_words(api_key, beat_texts[idx], p, prv, nxt, want_timestamps=True)
                if ok:
                    clip, trim_lead = load_stereo_with_trim_offset(
                        p, trim_silence=True, thresh=0.02, fade_in=0.012, fade_out=0.045
                    )
                    vo_clips[idx] = clip
                    clip_dur = len(clip) / float(SR)
                    if words:
                        shifted = []
                        for w in words:
                            ws = max(0.0, w["start"] - trim_lead)
                            we = min(clip_dur, max(ws + 0.06, w["end"] - trim_lead))
                            shifted.append({"word": w["word"], "start": ws, "end": we})
                        vo_words_local[idx] = shifted
                    else:
                        vo_words_local[idx] = _fallback_word_timings(beat_texts[idx], clip_dur)

        # Voice-matched cached outro VO
        voice_outro_cache = SFX_DIR / f"vo_outro_{_ACTIVE_VOICE_ID}.mp3"
        jessica_cache = SFX_DIR / f"vo_outro_{PREMADE_FEMALE_FALLBACK_ID}.mp3"
        legacy_outro = SFX_DIR / "vo_outro_olventech.mp3"
        if t_outro.lower() == "olven tech. built clean." and voice_outro_cache.exists():
            outro_clip = load_stereo(voice_outro_cache, trim_silence=True, thresh=0.02, max_dur=1.65, fade_in=0.010, fade_out=0.040)
        elif api_key:
            p_out = tmp_dir / "vo_outro.mp3"
            if synth_elevenlabs_clip(api_key, t_outro, p_out, beat_texts[-1], None):
                outro_clip = load_stereo(p_out, trim_silence=True, thresh=0.02, max_dur=1.65, fade_in=0.010, fade_out=0.040)
                if t_outro.lower() == "olven tech. built clean.":
                    try:
                        (SFX_DIR / f"vo_outro_{_ACTIVE_VOICE_ID}.mp3").write_bytes(p_out.read_bytes())
                    except Exception:
                        pass
        elif jessica_cache.exists():
            outro_clip = load_stereo(jessica_cache, trim_silence=True, thresh=0.02, max_dur=1.65, fade_in=0.010, fade_out=0.040)
        elif legacy_outro.exists():
            outro_clip = load_stereo(legacy_outro, trim_silence=True, thresh=0.02, max_dur=1.65, fade_in=0.010, fade_out=0.040)

    has_vo = any(c is not None for c in vo_clips)
    has_exact_ts = any(bool(w) for w in vo_words_local)

    # Target durations: 32-35s for extended sizzle; 35-40s for What-a-Story enterprise IT explainers!
    if video_format == "agency_sizzle_extended":
        default_durs = [4.70, 4.90, 5.50, 5.50, 5.10, 3.60]
        min_durs = [4.20, 4.40, 4.80, 4.80, 4.40, 3.30]
    else:
        default_durs = [5.30, 5.50, 6.00, 6.20, 5.70, 3.90]
        min_durs = [4.60, 4.80, 5.20, 5.20, 4.80, 3.45]

    beats: list[dict] = []
    t_cursor = 0.0
    for idx in range(6):
        lead_pad = 0.24 if idx == 0 else 0.22
        tail_pad = 0.34 if idx < 5 else 0.36
        if vo_clips[idx] is not None:
            vo_dur = len(vo_clips[idx]) / float(SR)
            slot_dur = max(min_durs[idx], round(lead_pad + vo_dur + tail_pad, 2))
        else:
            vo_dur = default_durs[idx] - lead_pad - tail_pad
            slot_dur = default_durs[idx]
            vo_words_local[idx] = _fallback_word_timings(beat_texts[idx], vo_dur)
        b_start = round(t_cursor, 2)
        b_vo_at = round(b_start + lead_pad, 2)
        b_end = round(b_start + slot_dur, 2)
        beats.append({
            "index": idx,
            "start": b_start,
            "vo_at": b_vo_at,
            "end": b_end,
            "dur": round(b_end - b_start, 2),
        })
        t_cursor = b_end

    outro_start = round(t_cursor, 2)
    outro_vo_at = round(outro_start + 0.56, 2)
    total_frames = int(round((outro_start + OUTRO_DUR) * 30))
    total_dur = round(total_frames / 30.0, 6)

    # Phrase-sized executive bottom subtitles (shown cleanly whenever voiceover is active)
    all_cues: list[dict] = []
    for idx in range(6):
        off = beats[idx]["vo_at"]
        beat_words = [
            {
                "word": w["word"],
                "start": round(off + w["start"], 3),
                "end": round(off + w["end"], 3),
            }
            for w in vo_words_local[idx]
        ]
        all_cues.extend(_group_words_to_cues(beat_words, max_words=4, max_chars=26))

    timings = {
        "version": "13.0",
        "video_format": video_format,
        "craft_format": video_format,
        "duration": total_dur,
        "total_frames": total_frames,
        "outro_start": outro_start,
        "outro_dur": OUTRO_DUR,
        "outro_vo_at": outro_vo_at,
        "has_vo": has_vo,
        "exact_word_ts": has_exact_ts,
        "beats": beats,
        "word_cues": all_cues,
    }

    n = int(round(total_dur * SR))
    vo_bus = np.zeros((n, 2), dtype=np.float32)
    sfx_bus = np.zeros((n, 2), dtype=np.float32)
    bed_bus = np.zeros((n, 2), dtype=np.float32)

    # 1. Authoritative Executive Voiceover (Beats 1..6 + Outro Sign-off)
    for idx in range(6):
        if vo_clips[idx] is not None:
            place(vo_bus, beats[idx]["vo_at"], vo_clips[idx], gain=1.00, pan=0.0)
    if outro_clip is not None:
        place(vo_bus, outro_vo_at, outro_clip, gain=0.95, pan=0.0)

    # 2. Seamless Crossfade-Looped Modern Corporate/Agency Music Bed
    bed_fp = _choose_music_bed(video_format, seq_index)
    if bed_fp.exists():
        bed = load_looped_bed(
            bed_fp,
            target_dur=max(2.0, outro_start - 0.04),
            fade_in=0.45,
            fade_out=0.65,
            af="highpass=f=42,lowpass=f=9500",
        )
        place(bed_bus, 0.0, bed, gain=0.17 if has_vo else 0.34, pan=0.0)

    # 3. Beat-Locked Commercial Mixkit Foley (transitions, diagram clicks, outcome pops, climax & outro)
    def sfx(name, **kw):
        p = SFX_DIR / name
        if not p.exists():
            return np.zeros((1, 2), dtype=np.float32)
        return load_stereo(p, **kw)

    # Opening impact
    place(sfx_bus, 0.00, sfx("deep_heartbeat.mp3", max_dur=0.45, fade_out=0.14), gain=0.30, pan=0.0)

    # Beat transitions (Beats 2..6)
    place(sfx_bus, beats[1]["start"] - 0.03, sfx("air_swash.mp3", max_dur=0.36, fade_out=0.12), gain=0.28, pan=-0.10)
    place(sfx_bus, beats[2]["start"] - 0.04, sfx("whoosh_morph.mp3", max_dur=0.40, fade_out=0.12), gain=0.42, pan=0.0)
    place(sfx_bus, beats[3]["start"] - 0.03, sfx("air_swash.mp3", max_dur=0.36, fade_out=0.12), gain=0.32, pan=0.10)
    place(sfx_bus, beats[4]["start"] - 0.04, sfx("whoosh_morph.mp3", max_dur=0.38, fade_out=0.12), gain=0.38, pan=-0.08)
    place(sfx_bus, beats[5]["start"] - 0.03, sfx("deep_heartbeat.mp3", max_dur=0.38, fade_out=0.12), gain=0.36, pan=0.0)

    # Mid-beat tactile UI ticks (architecture stage reveals & dashboard interaction)
    b2s, b2d = beats[2]["start"], beats[2]["dur"]
    place(sfx_bus, b2s + b2d * 0.24, sfx("ui_select.mp3", max_dur=0.18), gain=0.22, pan=-0.12)
    place(sfx_bus, b2s + b2d * 0.48, sfx("ui_select.mp3", max_dur=0.18), gain=0.24, pan=0.0)
    place(sfx_bus, b2s + b2d * 0.72, sfx("msg_pop.mp3", max_dur=0.18), gain=0.22, pan=0.12)

    b3s, b3d = beats[3]["start"], beats[3]["dur"]
    place(sfx_bus, b3s + b3d * 0.30, sfx("ui_click.mp3", max_dur=0.16), gain=0.22, pan=0.08)
    place(sfx_bus, b3s + b3d * 0.62, sfx("ui_select.mp3", max_dur=0.18), gain=0.20, pan=-0.08)

    # Beat 5: 3 outcome / service cards popping in
    b4s, b4d = beats[4]["start"], beats[4]["dur"]
    place(sfx_bus, b4s + b4d * 0.14, sfx("ui_select.mp3", max_dur=0.16), gain=0.26, pan=-0.10)
    place(sfx_bus, b4s + b4d * 0.38, sfx("ui_select.mp3", max_dur=0.16), gain=0.26, pan=0.0)
    place(sfx_bus, b4s + b4d * 0.62, sfx("msg_pop.mp3", max_dur=0.18), gain=0.28, pan=0.10)

    # Beat 6: 3-word rhythmic climax hits
    b5s, b5d = beats[5]["start"], beats[5]["dur"]
    place(sfx_bus, b5s + b5d * 0.33, sfx("ui_click.mp3", max_dur=0.18), gain=0.34, pan=0.0)
    place(sfx_bus, b5s + b5d * 0.66, sfx("deep_heartbeat.mp3", max_dur=0.38, fade_out=0.12), gain=0.38, pan=0.0)

    # Signature 2.50s OV Olventech Pure White Liquid Swash Outro
    place(sfx_bus, outro_start - 0.02, sfx("whoosh_swash.mp3", max_dur=0.45, fade_in=0.01, fade_out=0.12), gain=0.50, pan=0.0)
    place(sfx_bus, outro_start + 0.36, sfx("logo_reveal.mp3", max_dur=0.95, fade_in=0.02, fade_out=0.25), gain=0.38, pan=0.0)
    place(sfx_bus, outro_start + 0.44, sfx("crystal_chime.mp3", max_dur=1.00, fade_in=0.02, fade_out=0.32), gain=0.22, pan=0.0)
    place(sfx_bus, outro_start + 0.62, sfx("booked_chime.mp3", max_dur=0.95, fade_in=0.02, fade_out=0.32), gain=0.16, pan=0.0)

    # 4. Smooth Voice-Aware Sidechain Ducking
    vo_env = np.max(np.abs(vo_bus), axis=1)
    win = int(0.14 * SR)
    smooth_env = np.convolve(vo_env, np.ones(win, dtype=np.float32) / win, mode="same")
    speech_amt = np.clip(smooth_env / 0.085, 0.0, 1.0)

    sfx_duck = 1.0 - 0.42 * speech_amt
    bed_duck = 1.0 - 0.62 * speech_amt

    mix = vo_bus * 1.00 + sfx_bus * sfx_duck[:, None] + bed_bus * bed_duck[:, None]

    tail = int(0.32 * SR)
    if tail < n:
        mix[n - tail:] *= np.linspace(1.0, 0.0, tail, dtype=np.float32)[:, None]
    mix = np.tanh(mix * 1.04) * 0.92
    pcm = (np.clip(mix, -1.0, 1.0) * 32767.0).astype("<i2").tobytes()

    is_wav = out_m4a.suffix.lower() == ".wav"
    codec_args = ["-c:a", "pcm_s16le"] if is_wav else ["-c:a", "aac", "-b:a", "192k"]
    subprocess.run(
        [
            "ffmpeg", "-y", "-v", "error",
            "-f", "s16le", "-ar", str(SR), "-ac", "2", "-i", "-",
            "-af", f"highpass=f=45,loudnorm=I=-14:TP=-1.0:LRA=8,apad,atrim=0:{total_dur:.6f}",
            "-ar", "48000", "-ac", "2",
            *codec_args, str(out_m4a),
        ],
        input=pcm, check=True,
    )
    out_timings.write_text(json.dumps(timings, indent=2), encoding="utf-8")
    fmt_lbl = "48kHz WAV" if is_wav else "48kHz AAC"
    print(
        f"[Olven 13.0 Audio Master OK] format={video_format} | bed={bed_fp.name} | vo={has_vo} | "
        f"voice={_ACTIVE_VOICE_ID} | cues={len(all_cues)} | dur={total_dur:.2f}s ({total_frames}f, outro={OUTRO_DUR:.2f}s) | {fmt_lbl} -> {out_m4a}",
        flush=True,
    )


def main():
    spec_path = Path(sys.argv[1])
    out_m4a = Path(sys.argv[2])
    out_timings = Path(sys.argv[3])
    spec = json.loads(spec_path.read_text(encoding="utf-8"))
    build_audio_and_timings(spec, out_m4a, out_timings)


if __name__ == "__main__":
    main()
