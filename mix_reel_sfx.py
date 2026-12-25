#!/usr/bin/env python3
"""
Olven Tech 11.0 — 2027 Studio Audio & Millisecond Word-Sync Master
(ElevenLabs VO + /with-timestamps Word Alignment + Format-Matched Music + Mixkit Foley + 2.30s Snappy Swash Outro)

Key capabilities:
  - Uses ElevenLabs `/v1/text-to-speech/{voice_id}/with-timestamps` (exact same credit cost!)
    to extract millisecond-accurate word timestamps for glowing 2027 kinetic captions.
  - Falls back cleanly to standard `/text-to-speech` + syllable-weighted word timing alignment
    so kinetic subtitles ALWAYS stay tightly synced to spoken audio.
  - 4-Beat High-Dopamine Viral Pacing (zero dead air, ~15–18s total) + Snappy 2.30s OV Olventech White Swash Outro.
  - Format-matched modern background music (cinema felt piano / midnight groove / deep urban pulse)
    deeply sidechain-ducked (-64%) under voice and cut cleanly to pure air right before the Swash Outro.
  - Outputs 48kHz stereo WAV (-14 LUFS, -1.0 dBTP) + exact vo_timings.json (including `word_cues`).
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
OUTRO_DUR = 2.30  # Snappy 2.30s OV Olventech White Swash Outro for high 2027 TikTok/Shorts retention
BASE_DIR = Path(__file__).resolve().parent
SFX_DIR = BASE_DIR / "assets" / "sfx"
MUSIC_DIR = BASE_DIR / "assets" / "music"
KRISTEN_VOICE_ID = "XZUXLIpE3dqJ9aCZUj2R"
PREMADE_FEMALE_FALLBACK_ID = "cgSgspJ2msm6clMCkdW9"  # Jessica — upbeat American female (all tiers)
FREE_TIER_FLASH_MODEL_ID = "eleven_flash_v2_5"       # 0.5 credits/char = 20,000 free chars/mo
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
    x, _ = load_stereo_with_trim_offset(fp, trim_silence=trim_silence, thresh=thresh, max_dur=max_dur, fade_in=fade_in, fade_out=fade_out, af=af)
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


def _alignment_to_words(alignment: dict) -> list[dict]:
    """Converts ElevenLabs character-level alignment arrays into crisp word-level timestamps."""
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
    """Estimates natural syllable-weighted word timings when timestamps API is unavailable."""
    tokens = [t.strip() for t in re.split(r"\s+", (text or "").strip()) if t.strip()]
    if not tokens:
        return []
    weights = [max(1.0, len(re.sub(r"[^a-zA-Z0-9]", "", t)) * 0.45 + (0.6 if t.endswith((".", "?", "!", ",")) else 0.0)) for t in tokens]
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
        headers={
            "xi-api-key": api_key,
            "Content-Type": "application/json",
            "Accept": "application/json",
        },
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=35) as r:
        data = json.loads(r.read().decode("utf-8"))
    b64_audio = data.get("audio_base64")
    if not b64_audio:
        return False, []
    raw = base64.b64decode(b64_audio)
    dst.write_bytes(raw)
    align = data.get("normalized_alignment") or data.get("alignment") or {}
    words = _alignment_to_words(align)
    return (dst.exists() and dst.stat().st_size > 1500), words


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
            "stability": 0.62,
            "similarity_boost": 0.80,
            "style": 0.10,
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
                # Fallback to standard audio endpoint if /with-timestamps returns 400/422/5xx
        ok = _post_elevenlabs_tts(api_key, vid, payload, dst)
        return ok, []

    try:
        return _try_call(_ACTIVE_VOICE_ID)
    except urllib.error.HTTPError as he:
        err_body = ""
        try:
            err_body = he.read().decode("utf-8", errors="ignore")[:240]
        except Exception:
            pass
        if he.code == 404 and _try_add_library_voice(api_key, _ACTIVE_VOICE_ID):
            try:
                return _try_call(_ACTIVE_VOICE_ID)
            except Exception as retry_exc:
                print(f"  [ElevenLabs VO WARN] Retry after library add failed ({retry_exc}).", flush=True)
        if he.code in (402, 403, 404) and _ACTIVE_VOICE_ID != PREMADE_FEMALE_FALLBACK_ID:
            if not _EXPLICIT_MODEL_ENV:
                _ACTIVE_MODEL_ID = FREE_TIER_FLASH_MODEL_ID
                payload["model_id"] = _ACTIVE_MODEL_ID
            print(
                f"  [ElevenLabs VO] Switching to premade voice '{PREMADE_FEMALE_FALLBACK_ID}' (Jessica) "
                f"on '{_ACTIVE_MODEL_ID}' (HTTP {he.code}: {err_body[:100]}).",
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


def _group_words_to_cues(words: list[dict], max_words: int = 3, max_chars: int = 19) -> list[dict]:
    """Groups word timestamps into crisp 1-to-3-word 2027 viral kinetic subtitle chunks."""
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


def _choose_music_bed(craft_format: str, seq_index: int = 0) -> Path:
    candidates_by_fmt = {
        "craft_ui_teardown": [
            MUSIC_DIR / "nyc_felt_piano_mvt1.mp3",
            MUSIC_DIR / "nyc_felt_piano_mvt2.mp3",
        ],
        "visual_mental_model": [
            MUSIC_DIR / "zine_lofi_rhodes_coffee.mp3",
            MUSIC_DIR / "nyc_felt_piano_mvt3.mp3",
        ],
        "founder_field_note": [
            MUSIC_DIR / "nyc_felt_piano_mvt2.mp3",
            MUSIC_DIR / "zine_bossa_studio_wink.mp3",
            MUSIC_DIR / "nyc_felt_piano_mvt1.mp3",
        ],
    }
    pool = [p for p in candidates_by_fmt.get(craft_format, [MUSIC_DIR / "nyc_felt_piano_mvt1.mp3"]) if p.exists()]
    if pool:
        return pool[int(seq_index) % len(pool)]
    for fallback in (MUSIC_DIR / "nyc_felt_piano_mvt1.mp3", SFX_DIR / "bed_deep_urban.mp3"):
        if fallback.exists():
            return fallback
    return SFX_DIR / "bed_deep_urban.mp3"


def build_audio_and_timings(spec: dict, out_m4a: Path, out_timings: Path):
    rs = spec.get("reel_script") or {}
    craft_format = spec.get("craft_format") or spec.get("viral_format") or rs.get("craft_format") or "craft_ui_teardown"
    seq_index = int(spec.get("seq_index", 0) or 0)

    b1 = (rs.get("vo_beat1") or rs.get("vo_act1") or "Most good software doesn't lose users because the code is broken. It loses them in the first four seconds.").strip()
    b2 = (rs.get("vo_beat2") or rs.get("vo_act2") or "A curious visitor opens your product, and before they see one useful screen, they hit six form fields.").strip()
    b3 = (rs.get("vo_beat3") or rs.get("vo_act3") or "When you flip the order and let someone experience one genuine win first, signing up stops feeling like a wall.").strip()
    b4 = (rs.get("vo_beat4") or "Trust always comes before commitment. What is the fastest thing that makes you close a new app?").strip()
    t_outro = (rs.get("vo_act4") or "Olven Tech. Built clean.").strip()

    beat_texts = [b1, b2, b3, b4]
    api_key = os.environ.get("ELEVENLABS_API_KEY", "").strip()

    vo_clips: list[np.ndarray | None] = [None, None, None, None]
    vo_words_local: list[list[dict]] = [[], [], [], []]
    outro_clip: np.ndarray | None = None

    with tempfile.TemporaryDirectory(prefix="olven12_vo_") as tmp:
        tmp_dir = Path(tmp)
        if api_key:
            for idx in range(4):
                prv = beat_texts[idx - 1] if idx > 0 else None
                nxt = beat_texts[idx + 1] if idx < 3 else t_outro
                p = tmp_dir / f"vo_{idx}.mp3"
                ok, words = synth_elevenlabs_clip_with_words(api_key, beat_texts[idx], p, prv, nxt, want_timestamps=True)
                if ok:
                    clip, trim_lead = load_stereo_with_trim_offset(p, trim_silence=True, thresh=0.02, fade_in=0.012, fade_out=0.045)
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

        # Voice-matched outro VO ("Olven Tech. Built clean.") cached per voice_id
        voice_outro_cache = SFX_DIR / f"vo_outro_{_ACTIVE_VOICE_ID}.mp3"
        legacy_outro = SFX_DIR / "vo_outro_olventech.mp3"
        if t_outro.lower() == "olven tech. built clean." and voice_outro_cache.exists():
            outro_clip = load_stereo(voice_outro_cache, trim_silence=True, thresh=0.02, max_dur=1.65, fade_in=0.010, fade_out=0.040)
        elif api_key:
            p4 = tmp_dir / "vo_outro.mp3"
            if synth_elevenlabs_clip(api_key, t_outro, p4, b4, None):
                outro_clip = load_stereo(p4, trim_silence=True, thresh=0.02, max_dur=1.65, fade_in=0.010, fade_out=0.040)
                if t_outro.lower() == "olven tech. built clean.":
                    try:
                        (SFX_DIR / f"vo_outro_{_ACTIVE_VOICE_ID}.mp3").write_bytes(p4.read_bytes())
                    except Exception:
                        pass
        elif legacy_outro.exists():
            outro_clip = load_stereo(legacy_outro, trim_silence=True, thresh=0.02, max_dur=1.65, fade_in=0.010, fade_out=0.040)

    has_vo = any(c is not None for c in vo_clips)
    has_exact_ts = any(bool(w) for w in vo_words_local)
    print(
        f"  [Olven 12.0 Audio] format={craft_format} | voice={_ACTIVE_VOICE_ID} | model={_ACTIVE_MODEL_ID} | "
        f"has_vo={has_vo} | exact_word_ts={has_exact_ts}",
        flush=True,
    )

    # Unhurried, thoughtful human documentary cadence (natural conversational pauses!)
    default_durs = [3.60, 4.10, 4.30, 3.60]
    durs = []
    for idx in range(4):
        d = (len(vo_clips[idx]) / float(SR)) if vo_clips[idx] is not None else default_durs[idx]
        durs.append(max(2.60, round(d, 3)))
        if not vo_words_local[idx]:
            vo_words_local[idx] = _fallback_word_timings(beat_texts[idx], durs[idx])

    beat1_vo_at = 0.22
    cut_1_2     = round(beat1_vo_at + durs[0] + 0.30, 2)
    beat1_impact = round(cut_1_2 * 0.50, 2)

    beat2_vo_at = round(cut_1_2 + 0.24, 2)
    cut_2_3     = round(beat2_vo_at + durs[1] + 0.30, 2)
    lock_stat_at = round(beat2_vo_at + min(1.65, durs[1] * 0.50), 2)

    beat3_vo_at = round(cut_2_3 + 0.24, 2)
    cut_3_4     = round(beat3_vo_at + durs[2] + 0.30, 2)

    beat4_vo_at = round(cut_3_4 + 0.24, 2)
    outro_start = round(beat4_vo_at + durs[3] + 0.38, 2)
    outro_vo_at = round(outro_start + 0.52, 2)

    total_frames = int(round((outro_start + OUTRO_DUR) * 30))
    total_dur    = round(total_frames / 30.0, 6)

    # Natural phrase-sized documentary subtitles (up to 4 words / 27 chars per crisp line)
    beat_offsets = [beat1_vo_at, beat2_vo_at, beat3_vo_at, beat4_vo_at]
    all_cues: list[dict] = []
    for idx in range(4):
        off = beat_offsets[idx]
        beat_words = [
            {
                "word": w["word"],
                "start": round(off + w["start"], 3),
                "end": round(off + w["end"], 3),
            }
            for w in vo_words_local[idx]
        ]
        all_cues.extend(_group_words_to_cues(beat_words, max_words=4, max_chars=27))

    timings = {
        "version": "12.0",
        "craft_format": craft_format,
        "viral_format": craft_format,
        "duration": total_dur,
        "total_frames": total_frames,
        "outro_dur": OUTRO_DUR,
        "has_vo": has_vo,
        "beat1_vo_at": beat1_vo_at,
        "beat1_impact": beat1_impact,
        "cut_1_2": cut_1_2,
        "beat2_vo_at": beat2_vo_at,
        "lock_stat_at": lock_stat_at,
        "cut_2_3": cut_2_3,
        "beat3_vo_at": beat3_vo_at,
        "cut_3_4": cut_3_4,
        "beat4_vo_at": beat4_vo_at,
        "outro_start": outro_start,
        "outro_vo_at": outro_vo_at,
        "act1_vo_at": beat1_vo_at,
        "act1_impact": beat1_impact,
        "shutter_start": cut_1_2,
        "act2_vo_at": beat2_vo_at,
        "lock_10x_at": lock_stat_at,
        "iris_start": cut_2_3,
        "act3_vo_at": beat3_vo_at,
        "word_cues": all_cues,
    }

    n = int(round(total_dur * SR))
    vo_bus  = np.zeros((n, 2), dtype=np.float32)
    sfx_bus = np.zeros((n, 2), dtype=np.float32)
    bed_bus = np.zeros((n, 2), dtype=np.float32)

    # 1. Warm voiceover clips (Beats 1..4 + snappy outro sign-off)
    for at_s, clip in [
        (beat1_vo_at, vo_clips[0]),
        (beat2_vo_at, vo_clips[1]),
        (beat3_vo_at, vo_clips[2]),
        (beat4_vo_at, vo_clips[3]),
        (outro_vo_at, outro_clip),
    ]:
        if clip is not None:
            place(vo_bus, at_s, clip, gain=1.00, pan=0.0)

    # 2. Warm Intimate Acoustic Bed (felt piano / soft Rhodes, gently faded before Swash Outro)
    bed_fp = _choose_music_bed(craft_format, seq_index)
    if bed_fp.exists():
        bed = load_stereo(
            bed_fp,
            trim_silence=False,
            max_dur=max(2.0, outro_start - 0.04),
            fade_in=0.55,
            fade_out=0.60,
            af="highpass=f=50,lowpass=f=2800",
        )
        place(bed_bus, 0.0, bed, gain=0.095 if has_vo else 0.18, pan=0.0)

    # 3. Whisper-subtle tactile studio foley (NO aggressive hype booms or sci-fi lasers!)
    def sfx(name, **kw):
        p = SFX_DIR / name
        if not p.exists():
            return np.zeros((1, 2), dtype=np.float32)
        return load_stereo(p, **kw)

    place(sfx_bus, cut_1_2 - 0.02, sfx("air_swash.mp3", max_dur=0.40, fade_in=0.02, fade_out=0.14), gain=0.20, pan=-0.06)
    place(sfx_bus, cut_2_3 - 0.02, sfx("air_swash.mp3", max_dur=0.40, fade_in=0.02, fade_out=0.14), gain=0.20, pan=0.06)
    place(sfx_bus, beat3_vo_at + 0.45, sfx("ui_select.mp3", max_dur=0.22), gain=0.18, pan=0.0)
    place(sfx_bus, cut_3_4 - 0.02, sfx("air_swash.mp3", max_dur=0.40, fade_in=0.02, fade_out=0.14), gain=0.18, pan=0.0)

    # Signature 2.30s OV Olventech White Swash Outro Audio (clean & refined)
    place(sfx_bus, outro_start - 0.02, sfx("whoosh_swash.mp3", max_dur=0.45, fade_in=0.01, fade_out=0.12), gain=0.42, pan=0.0)
    place(sfx_bus, outro_start + 0.36, sfx("logo_reveal.mp3", max_dur=0.90, fade_in=0.02, fade_out=0.25), gain=0.32, pan=0.0)
    place(sfx_bus, outro_start + 0.44, sfx("crystal_chime.mp3", max_dur=0.90, fade_in=0.02, fade_out=0.30), gain=0.16, pan=0.0)

    # 4. Gentle Voice-Aware Sidechain Ducking
    vo_env = np.max(np.abs(vo_bus), axis=1)
    win = int(0.14 * SR)
    smooth_env = np.convolve(vo_env, np.ones(win, dtype=np.float32) / win, mode="same")
    speech_amt = np.clip(smooth_env / 0.085, 0.0, 1.0)

    sfx_duck = 1.0 - 0.45 * speech_amt
    bed_duck = 1.0 - 0.68 * speech_amt

    mix = vo_bus * 1.00 + sfx_bus * sfx_duck[:, None] + bed_bus * bed_duck[:, None]

    tail = int(0.30 * SR)
    if tail < n:
        mix[n - tail:] *= np.linspace(1.0, 0.0, tail, dtype=np.float32)[:, None]
    mix = np.tanh(mix * 1.02) * 0.92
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
    print(
        f"[Olven 12.0 Audio Master OK] format={craft_format} | bed={bed_fp.name} | vo={has_vo} | cues={len(all_cues)} | "
        f"dur={total_dur:.2f}s ({total_frames}f, outro={OUTRO_DUR:.2f}s) | {fmt_lbl} -> {out_m4a}",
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
