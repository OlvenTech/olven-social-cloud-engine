#!/usr/bin/env python3
"""
Olven Tech 17.0 — 3D Isometric Cinema Audio Master & Procedural Foley Engine (mix_reel_sfx.py)

Key Guarantees:
  - 9-Track Non-Repeating Studio Music Pool: rotates across all 9 distinct background scores
    and persists `recent_music_tracks` in `state/topic_memory.json` so no two consecutive videos
    (or any video within the last 6 waves) ever repeat the same background track.
  - Zero High-Pitched "Shreeep" Whooshes: air_swash / whoosh_swash completely removed. Uses
    custom 48kHz procedural cinema foley synthesized in NumPy (deep sub-bass thumps, 12 steel
    vault ratchet clicks, warm cotton paper-rip swipe, heavy rubber ink stamp slams, crystalline
    shield deflect pings, and warm Dmaj9 felt-bell harmonic resolution).
  - Broadcast Shure SM7B EQ Voiceover: ElevenLabs `/with-timestamps` primary (when ELEVENLABS_API_KEY
    is configured) with automatic neural `edge-tts` fallback (`en-US-AndrewMultilingualNeural`,
    WordBoundary) so automated waves are NEVER silent.
  - Exact Punctuated Word-Synced Captions: aligns WordBoundary / ElevenLabs character timings
    back onto original script punctuation so captions NEVER merge across sentence endings.
  - Supports full 6-Act Cloud-Codes/KodeKloud deep breakdowns (~46-64s) AND legacy 4-beat specs.
"""
import asyncio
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
OUTRO_DUR = 1.85
VO_TEMPO_ELEVEN = 1.09
EDGE_TTS_RATE = "+15%"
BASE_DIR = Path(__file__).resolve().parent
SFX_DIR = BASE_DIR / "assets" / "sfx"
MUSIC_DIR = BASE_DIR / "assets" / "music"
TOPIC_MEMORY_FILE = BASE_DIR / "state" / "topic_memory.json"

KRISTEN_VOICE_ID = "XZUXLIpE3dqJ9aCZUj2R"
PREMADE_FEMALE_FALLBACK_ID = "cgSgspJ2msm6clMCkdW9"
FREE_TIER_FLASH_MODEL_ID = "eleven_flash_v2_5"
DEFAULT_VOICE_ID = os.environ.get("ELEVENLABS_VOICE_ID", KRISTEN_VOICE_ID).strip() or KRISTEN_VOICE_ID
DEFAULT_MODEL_ID = os.environ.get("ELEVENLABS_MODEL_ID", "eleven_multilingual_v2").strip() or "eleven_multilingual_v2"
_EXPLICIT_MODEL_ENV = bool(os.environ.get("ELEVENLABS_MODEL_ID", "").strip())
_ACTIVE_VOICE_ID = DEFAULT_VOICE_ID
_ACTIVE_MODEL_ID = DEFAULT_MODEL_ID
_TRIED_LIBRARY_ADD = False

# All 9 distinct studio music beds — curated alternating moods so every wave sounds genuinely fresh!
MUSIC_POOL_9: list[tuple[Path, str]] = [
    (MUSIC_DIR / "nyc_felt_piano_mvt1.mp3", "NYC Felt Piano Mvt 1"),
    (MUSIC_DIR / "zine_tokyo_jazzhop_mint.mp3", "Tokyo Jazz-Hop Mint"),
    (MUSIC_DIR / "zine_midnight_groove_neon.mp3", "Midnight Groove"),
    (MUSIC_DIR / "nyc_felt_piano_mvt2.mp3", "NYC Felt Piano Mvt 2"),
    (MUSIC_DIR / "zine_bossa_studio_wink.mp3", "Editorial Studio Bossa"),
    (SFX_DIR / "bed_deep_urban.mp3", "Deep Urban Pulse"),
    (MUSIC_DIR / "zine_lofi_rhodes_coffee.mp3", "Lo-Fi Rhodes Studio"),
    (MUSIC_DIR / "nyc_felt_piano_mvt3.mp3", "NYC Felt Piano Mvt 3"),
    (MUSIC_DIR / "zine_vulf_indie_funk.mp3", "Indie Funk Momentum"),
]

# Broadcast Shure SM7B EQ chain for warm, studio-mic vocal presence
SM7B_EQ = (
    "highpass=f=80,"
    "equalizer=f=160:width_type=o:width=1.2:g=2.0,"
    "equalizer=f=3200:width_type=o:width=1.4:g=1.8,"
    "acompressor=threshold=-16dB:ratio=2.6:attack=4:release=55:makeup=1.8"
)


def _stereo_from_mono(mono: np.ndarray) -> np.ndarray:
    x = np.clip(mono.astype(np.float32), -0.98, 0.98)
    return np.stack([x, x], axis=-1)


def synth_procedural_foley() -> dict[str, np.ndarray]:
    """Generate clean 48kHz studio cinema foley in pure NumPy (ZERO harsh whoosh/shreeep!)."""
    rng = np.random.default_rng(2026)
    out: dict[str, np.ndarray] = {}

    # 1. Deep cinema sub-bass impact thump (68Hz -> 30Hz)
    t = np.linspace(0, 0.42, int(SR * 0.42), endpoint=False)
    freq = 68.0 * np.exp(-t * 7.5) + 30.0
    phase = 2.0 * np.pi * np.cumsum(freq) / SR
    env = np.exp(-t * 9.0) * (1.0 - np.exp(-t * 280.0))
    out["sub_thump"] = _stereo_from_mono((np.sin(phase) * 0.85 + np.sin(phase * 2.0) * 0.18) * env)

    # 2. Precision mechanical steel vault ratchet tick
    t = np.linspace(0, 0.08, int(SR * 0.08), endpoint=False)
    tick = (
        0.45 * np.sin(2.0 * np.pi * 1120.0 * t) * np.exp(-t * 95.0)
        + 0.35 * np.sin(2.0 * np.pi * 2480.0 * t) * np.exp(-t * 140.0)
        + 0.22 * rng.normal(0.0, 1.0, len(t)) * np.exp(-t * 220.0)
    )
    out["vault_tick"] = _stereo_from_mono(tick * 0.72)

    # 3. Tactile warm cotton paper-rip swipe (band-limited, ZERO shrill whistle!)
    t = np.linspace(0, 0.28, int(SR * 0.28), endpoint=False)
    raw = rng.normal(0.0, 1.0, len(t))
    warm = np.convolve(raw, np.ones(12) / 12.0, mode="same") - np.convolve(raw, np.ones(42) / 42.0, mode="same")
    env = (np.sin(np.pi * (t / 0.28)) ** 1.4) * (0.7 + 0.3 * np.sin(2.0 * np.pi * 28.0 * t))
    out["paper_rip"] = _stereo_from_mono(warm * env * 1.75)

    # 4. Heavy rubber ink stamp slam (low punch + crisp paper slap)
    t = np.linspace(0, 0.24, int(SR * 0.24), endpoint=False)
    body = np.sin(2.0 * np.pi * (115.0 * np.exp(-t * 14.0) + 42.0) * t) * np.exp(-t * 18.0)
    slap = np.convolve(rng.normal(0.0, 1.0, len(t)), np.ones(10) / 10.0, mode="same") * np.exp(-t * 95.0) * 0.55
    out["stamp_slam"] = _stereo_from_mono((body * 0.8 + slap) * 0.85)

    # 5. Subtle crystalline shield deflect ping
    t = np.linspace(0, 0.16, int(SR * 0.16), endpoint=False)
    ping = (0.55 * np.sin(2.0 * np.pi * 660.0 * t) + 0.28 * np.sin(2.0 * np.pi * 990.0 * t)) * np.exp(-t * 30.0) * (1.0 - np.exp(-t * 400.0))
    out["shield_ping"] = _stereo_from_mono(ping * 0.65)

    # 6. Warm Apple/studio Dmaj9 felt bell resolution chord
    t = np.linspace(0, 1.35, int(SR * 1.35), endpoint=False)
    chord = np.zeros_like(t)
    for i, f in enumerate([293.66, 369.99, 440.00, 554.37, 659.25]):
        chord += (0.24 / (1.0 + 0.2 * i)) * np.sin(2.0 * np.pi * f * t) * np.exp(-t * (2.2 + i * 0.35))
    chord *= (1.0 - np.exp(-t * 45.0))
    out["resolve_chord"] = _stereo_from_mono(chord * 0.80)

    return out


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
            i0 = max(0, idx[0] - int(0.010 * SR))
            i1 = min(len(x), idx[-1] + int(0.038 * SR))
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


def load_looped_bed(
    fp: Path,
    target_dur: float,
    start_offset_sec: float = 0.0,
    fade_in: float = 0.35,
    fade_out: float = 0.65,
    af: str | None = None,
) -> np.ndarray:
    """Seamlessly crossfade-loops a music track with optional start-offset variation."""
    raw = load_stereo(fp, trim_silence=False, max_dur=None, fade_in=0.01, fade_out=0.01, af=af)
    target_n = max(1, int(round(target_dur * SR)))
    if len(raw) < SR:
        return np.zeros((target_n, 2), dtype=np.float32)

    # Rotate starting phrase cleanly by start_offset_sec so even returning tracks open fresh
    if start_offset_sec > 0.5 and len(raw) > int((start_offset_sec + 4.0) * SR):
        off_n = int(start_offset_sec * SR) % len(raw)
        raw = np.concatenate([raw[off_n:], raw[:off_n]], axis=0)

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
        return True
    except Exception:
        return False


def _alignment_to_words(alignment: dict) -> list[dict]:
    chars = alignment.get("characters") or []
    starts = alignment.get("character_start_times_seconds") or []
    ends = alignment.get("character_end_times_seconds") or []
    words: list[dict] = []
    cur = ""
    w_start = None
    w_end = None
    for ch, s, e in zip(chars, starts, ends):
        if ch.isspace():
            if cur.strip():
                words.append({"word": cur.strip(), "start": float(w_start), "end": float(w_end)})
            cur = ""
            w_start = None
            w_end = None
        else:
            if w_start is None:
                w_start = s
            cur += ch
            w_end = e
    if cur.strip() and w_start is not None:
        words.append({"word": cur.strip(), "start": float(w_start), "end": float(w_end)})
    return words


def _align_punctuation(script_text: str, raw_words: list[dict], total_dur: float) -> list[dict]:
    """Map word timings back onto punctuated script tokens so captions break cleanly at '.', '?', '!'."""
    tokens = [tok for tok in re.split(r"\s+", (script_text or "").strip()) if tok]
    if not tokens:
        return []
    if not raw_words:
        weights = [
            max(2.0, float(len(re.sub(r"[^a-zA-Z0-9]", "", tok))))
            + (3.0 if tok.endswith((".", "?", "!")) else (1.5 if tok.endswith(",") else 0.0))
            for tok in tokens
        ]
        tot_w = sum(weights) or 1.0
        usable = max(0.2, total_dur - 0.08)
        cur = 0.03
        out = []
        for tok, w in zip(tokens, weights):
            wdur = usable * (w / tot_w)
            out.append({"word": tok, "start": round(cur, 3), "end": round(cur + max(0.08, wdur - 0.015), 3)})
            cur += wdur
        return out

    def norm(s: str) -> str:
        return re.sub(r"[^a-z0-9]", "", s.lower())

    aligned: list[dict] = []
    ri = 0
    for stok in tokens:
        sn = norm(stok)
        if ri < len(raw_words):
            s_t = float(raw_words[ri]["start"])
            e_t = float(raw_words[ri]["end"])
            rn = norm(raw_words[ri]["word"])
            ri += 1
            while ri < len(raw_words) and len(rn) < len(sn) and sn.startswith(rn):
                rn += norm(raw_words[ri]["word"])
                e_t = float(raw_words[ri]["end"])
                ri += 1
            aligned.append({"word": stok, "start": round(s_t, 3), "end": round(max(s_t + 0.06, e_t), 3)})
        else:
            prev_e = aligned[-1]["end"] if aligned else 0.04
            aligned.append({"word": stok, "start": round(prev_e + 0.02, 3), "end": round(min(total_dur, prev_e + 0.16), 3)})
    return aligned


def _post_elevenlabs_with_timestamps(api_key: str, voice_id: str, payload: dict, dst: Path) -> tuple[bool, list[dict]]:
    url = f"https://api.elevenlabs.io/v1/text-to-speech/{voice_id}/with-timestamps?output_format=mp3_44100_128"
    req = urllib.request.Request(
        url,
        data=json.dumps(payload).encode("utf-8"),
        headers={"xi-api-key": api_key, "Content-Type": "application/json", "Accept": "application/json"},
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=45) as resp:
        data = json.loads(resp.read().decode("utf-8"))
    b64 = data.get("audio_base64")
    if not b64:
        return False, []
    dst.write_bytes(base64.b64decode(b64))
    align = data.get("normalized_alignment") or data.get("alignment") or {}
    return True, _alignment_to_words(align)


def _post_elevenlabs_tts(api_key: str, voice_id: str, payload: dict, dst: Path) -> bool:
    url = f"https://api.elevenlabs.io/v1/text-to-speech/{voice_id}?output_format=mp3_44100_128"
    req = urllib.request.Request(
        url,
        data=json.dumps(payload).encode("utf-8"),
        headers={"xi-api-key": api_key, "Content-Type": "application/json", "Accept": "audio/mpeg"},
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=45) as resp:
        dst.write_bytes(resp.read())
    return True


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

    def _build_payload(model_id: str) -> dict:
        p = {
            "text": text.strip(),
            "model_id": model_id,
            "voice_settings": {
                "stability": 0.44,
                "similarity_boost": 0.80,
                "style": 0.24,
                "use_speaker_boost": True,
            },
        }
        if prev_text:
            p["previous_text"] = prev_text.strip()
        if next_text:
            p["next_text"] = next_text.strip()
        return p

    def _try_call(vid: str) -> tuple[bool, list[dict]]:
        global _ACTIVE_MODEL_ID
        models = [_ACTIVE_MODEL_ID]
        if not _EXPLICIT_MODEL_ENV and FREE_TIER_FLASH_MODEL_ID not in models:
            models.append(FREE_TIER_FLASH_MODEL_ID)
        for mid in models:
            payload = _build_payload(mid)
            try:
                if want_timestamps:
                    ok, words = _post_elevenlabs_with_timestamps(api_key, vid, payload, dst)
                    if ok:
                        _ACTIVE_MODEL_ID = mid
                        return True, words
                _post_elevenlabs_tts(api_key, vid, payload, dst)
                _ACTIVE_MODEL_ID = mid
                return True, []
            except urllib.error.HTTPError as e:
                err_body = ""
                try:
                    err_body = e.read().decode("utf-8", errors="ignore")[:220]
                except Exception:
                    pass
                print(f"[ElevenLabs HTTP {e.code} voice={vid} model={mid}] {err_body}", flush=True)
                if e.code == 402 and mid != FREE_TIER_FLASH_MODEL_ID:
                    continue
                if e.code in (401, 402, 404):
                    return False, []
            except Exception as e:
                print(f"[ElevenLabs err voice={vid} model={mid}] {e}", flush=True)
        return False, []

    ok, words = _try_call(_ACTIVE_VOICE_ID)
    if ok:
        return True, words
    if _ACTIVE_VOICE_ID == KRISTEN_VOICE_ID and _try_add_library_voice(api_key, KRISTEN_VOICE_ID):
        ok, words = _try_call(KRISTEN_VOICE_ID)
        if ok:
            return True, words
    if _ACTIVE_VOICE_ID != PREMADE_FEMALE_FALLBACK_ID:
        ok, words = _try_call(PREMADE_FEMALE_FALLBACK_ID)
        if ok:
            _ACTIVE_VOICE_ID = PREMADE_FEMALE_FALLBACK_ID
            return True, words
    return False, []


def synth_edge_tts_clip_with_words(text: str, dst: Path) -> tuple[bool, list[dict]]:
    """High-craft neural voiceover fallback via Microsoft Edge Neural TTS (free, WordBoundary sync)."""
    try:
        import edge_tts  # type: ignore
    except Exception:
        return False, []

    async def _run() -> tuple[bool, list[dict]]:
        voices = ["en-US-AndrewMultilingualNeural", "en-US-GuyNeural", "en-US-ChristopherNeural"]
        for attempt in range(4):
            v = voices[min(attempt, len(voices) - 1)]
            try:
                try:
                    comm = edge_tts.Communicate(text.strip(), voice=v, rate=EDGE_TTS_RATE, boundary="WordBoundary")
                except TypeError:
                    comm = edge_tts.Communicate(text.strip(), voice=v, rate=EDGE_TTS_RATE)
                raw_words: list[dict] = []
                chunks: list[bytes] = []
                async for chunk in comm.stream():
                    if chunk["type"] == "audio":
                        chunks.append(chunk["data"])
                    elif chunk["type"] == "WordBoundary":
                        raw_words.append({
                            "word": chunk["text"],
                            "start": chunk["offset"] / 1e7,
                            "end": (chunk["offset"] + max(800_000, chunk["duration"])) / 1e7,
                        })
                if chunks:
                    dst.write_bytes(b"".join(chunks))
                    return True, raw_words
            except Exception as exc:
                print(f"[edge-tts retry {attempt+1}/4 voice={v}] {exc}", flush=True)
                await asyncio.sleep(0.8 + attempt * 0.6)
        return False, []

    try:
        return asyncio.run(_run())
    except Exception as exc:
        print(f"[edge-tts fallback error] {exc}", flush=True)
        return False, []


def _group_words_to_cues(words: list[dict], max_words: int = 3, max_chars: int = 19) -> list[dict]:
    """Group punctuated words into crisp 1-3 word broadcast captions that NEVER cross sentence endings."""
    cues: list[dict] = []
    buf: list[dict] = []
    for w in words:
        tok = w["word"]
        buf.append({"word": tok, "start": round(float(w["start"]), 3), "end": round(float(w["end"]), 3)})
        hard_break = tok.endswith((".", "?", "!"))
        soft_break = tok.endswith(",")
        char_len = sum(len(x["word"]) + 1 for x in buf)
        if hard_break or (soft_break and len(buf) >= 2) or len(buf) >= max_words or char_len >= max_chars:
            cues.append({
                "start": buf[0]["start"],
                "end": round(buf[-1]["end"] + (0.04 if hard_break else 0.05), 3),
                "words": buf,
            })
            buf = []
    if buf:
        cues.append({"start": buf[0]["start"], "end": round(buf[-1]["end"] + 0.10, 3), "words": buf})
    for i in range(len(cues) - 1):
        if cues[i]["end"] > cues[i + 1]["start"] - 0.01:
            cues[i]["end"] = max(cues[i]["start"] + 0.08, round(cues[i + 1]["start"] - 0.01, 3))
    return cues


def _load_recent_music_tracks() -> list[str]:
    try:
        if TOPIC_MEMORY_FILE.exists():
            mem = json.loads(TOPIC_MEMORY_FILE.read_text(encoding="utf-8"))
            rec = mem.get("recent_music_tracks")
            if isinstance(rec, list):
                return [str(x) for x in rec]
    except Exception:
        pass
    return []


def _record_music_track(track_name: str) -> None:
    """Persist last used music track to state/topic_memory.json so no two waves ever repeat music."""
    if os.environ.get("OLVEN_NO_MEMORY_WRITE") == "1":
        return
    try:
        mem = {}
        if TOPIC_MEMORY_FILE.exists():
            mem = json.loads(TOPIC_MEMORY_FILE.read_text(encoding="utf-8"))
        rec = [str(x) for x in mem.get("recent_music_tracks", []) if x != track_name]
        rec.append(track_name)
        mem["recent_music_tracks"] = rec[-12:]
        TOPIC_MEMORY_FILE.parent.mkdir(parents=True, exist_ok=True)
        TOPIC_MEMORY_FILE.write_text(json.dumps(mem, indent=2, ensure_ascii=False), encoding="utf-8")
    except Exception:
        pass


def _choose_music_bed(seq_index: int = 0) -> tuple[Path, str, float]:
    """
    Pick a genuinely varied background music track across all 9 studio scores.
    Strictly excludes the last 6 used tracks stored in state/topic_memory.json!
    Also varies the starting offset (0s / 5s / 11s) across cycles for extra musical freshness.
    """
    available = [(p, lbl) for p, lbl in MUSIC_POOL_9 if p.exists()]
    if not available:
        return SFX_DIR / "bed_deep_urban.mp3", "Deep Urban Pulse", 0.0

    recent = _load_recent_music_tracks()
    win = max(1, len(available) - 1)
    cooldown = set(recent[-win:])  # Play ALL 9 unique studio tracks before repeating any track!
    fresh = [(p, lbl) for p, lbl in available if p.name not in cooldown]
    pool = fresh if fresh else [x for x in available if x[0].name != (recent[-1] if recent else "")] or available

    pick_idx = abs(int(seq_index)) % len(pool)
    chosen_path, chosen_label = pool[pick_idx]
    offset_choices = [0.0, 5.5, 11.0]
    start_offset = offset_choices[(abs(int(seq_index)) // max(1, len(available))) % len(offset_choices)]
    return chosen_path, chosen_label, start_offset


def build_audio_and_timings(spec: dict, out_m4a: Path, out_timings: Path):
    rs = spec.get("reel_script") or {}
    video_format = (
        spec.get("video_format")
        or spec.get("craft_format")
        or rs.get("video_format")
        or "was_isometric_cloud"
    )
    seq_index = int(spec.get("seq_index", os.environ.get("OLVEN_SEQ_INDEX", 0)) or 0)

    # Support full 6-Act Cloud-Codes/KodeKloud deep breakdown OR legacy 4-beat specs cleanly!
    has_6_acts = bool((rs.get("vo_beat5") or "").strip() and (rs.get("vo_beat6") or "").strip())
    if has_6_acts:
        beat_texts = [(rs.get(f"vo_beat{i+1}") or "").strip() for i in range(6)]
        act_ids = ["act1_siege", "act2_mechanism", "act3_bottleneck", "act4_catch", "act5_defense", "act6_close"]
        default_durs = [7.8, 9.2, 8.0, 9.8, 11.5, 4.4]
        min_durs = [4.2, 4.8, 4.5, 5.5, 6.2, 3.0]
        pads_after = [0.14, 0.14, 0.16, 0.16, 0.16, 0.28]
    else:
        default_4 = [
            "Fifty thousand bots hit your login page with wrong passwords. Every one gets rejected, yet your real buyers get locked out too.",
            "Good security runs bcrypt at two hundred fifty milliseconds per check. Four cores lock solid at sixteen logins a second while requests pile up.",
            "Auto-scaling hands attackers an eighteen thousand dollar cloud bill, and blocking one IP breaks against ten thousand rotating residential addresses.",
            "Real teams put a token bucket at the edge, add per-account backoff, and isolate auth workers. Is your auth worker isolated?",
        ]
        raw4 = [(rs.get(f"vo_beat{i+1}") or default_4[i]).strip() for i in range(4)]
        # Map 4 beats cleanly into 6 acts by splitting middle beats or keeping 4 spoken beats mapped to 6 visual acts
        beat_texts = raw4
        act_ids = ["beat1", "beat2", "beat3", "beat4"]
        default_durs = [4.6, 5.4, 5.6, 4.4]
        min_durs = [3.2, 3.6, 3.8, 3.0]
        pads_after = [0.12, 0.14, 0.14, 0.22]

    num_beats = len(beat_texts)
    api_key = os.environ.get("ELEVENLABS_API_KEY", "").strip()
    vo_clips: list[np.ndarray | None] = [None] * num_beats
    vo_words_local: list[list[dict]] = [[] for _ in range(num_beats)]
    vo_engine = "none"

    with tempfile.TemporaryDirectory(prefix="olven17_vo_") as tmp:
        tmp_dir = Path(tmp)
        # 1. Try ElevenLabs first when API key is present
        if api_key:
            for idx in range(num_beats):
                prv = beat_texts[idx - 1] if idx > 0 else None
                nxt = beat_texts[idx + 1] if idx < num_beats - 1 else None
                p = tmp_dir / f"vo_{idx}.mp3"
                ok, words = synth_elevenlabs_clip_with_words(api_key, beat_texts[idx], p, prv, nxt, want_timestamps=True)
                if ok:
                    clip, trim_lead = load_stereo_with_trim_offset(
                        p,
                        trim_silence=True,
                        thresh=0.02,
                        fade_in=0.008,
                        fade_out=0.028,
                        af=f"{SM7B_EQ},atempo={VO_TEMPO_ELEVEN:.2f}",
                    )
                    vo_clips[idx] = clip
                    clip_dur = len(clip) / float(SR)
                    shifted = []
                    for w in words:
                        ws = max(0.0, (w["start"] / VO_TEMPO_ELEVEN) - trim_lead)
                        we = min(clip_dur, max(ws + 0.05, (w["end"] / VO_TEMPO_ELEVEN) - trim_lead))
                        shifted.append({"word": w["word"], "start": ws, "end": we})
                    vo_words_local[idx] = _align_punctuation(beat_texts[idx], shifted, clip_dur)
                    vo_engine = f"elevenlabs:{_ACTIVE_VOICE_ID}"

        # 2. Automatic neural edge-tts fallback for any beat not synthesized by ElevenLabs!
        for idx in range(num_beats):
            if vo_clips[idx] is not None:
                continue
            p = tmp_dir / f"edge_{idx}.mp3"
            ok, words = synth_edge_tts_clip_with_words(beat_texts[idx], p)
            if ok:
                clip, trim_lead = load_stereo_with_trim_offset(
                    p,
                    trim_silence=True,
                    thresh=0.018,
                    fade_in=0.008,
                    fade_out=0.026,
                    af=SM7B_EQ,
                )
                vo_clips[idx] = clip
                clip_dur = len(clip) / float(SR)
                shifted = []
                for w in words:
                    ws = max(0.0, w["start"] - trim_lead)
                    we = min(clip_dur, max(ws + 0.05, w["end"] - trim_lead))
                    shifted.append({"word": w["word"], "start": ws, "end": we})
                vo_words_local[idx] = _align_punctuation(beat_texts[idx], shifted, clip_dur)
                if vo_engine == "none":
                    vo_engine = "edge-tts:AndrewMultilingualNeural"

    has_vo = any(c is not None for c in vo_clips)
    has_exact_ts = any(bool(w) for w in vo_words_local)

    beats: list[dict] = []
    t_cursor = 0.05
    for idx in range(num_beats):
        lead_pad = 0.02 if idx == 0 else 0.04
        tail_pad = pads_after[idx]
        if vo_clips[idx] is not None:
            vo_dur = len(vo_clips[idx]) / float(SR)
            slot_dur = max(min_durs[idx], round(lead_pad + vo_dur + tail_pad, 3))
        else:
            vo_dur = default_durs[idx] - lead_pad - tail_pad
            slot_dur = default_durs[idx]
            vo_words_local[idx] = _align_punctuation(beat_texts[idx], [], vo_dur)
        b_start = round(t_cursor, 3)
        b_vo_at = round(b_start + lead_pad, 3)
        b_end = round(b_start + slot_dur, 3)
        beats.append({
            "index": idx,
            "id": act_ids[idx],
            "start": b_start,
            "vo_at": b_vo_at,
            "end": b_end,
            "dur": round(b_end - b_start, 3),
        })
        t_cursor = b_end

    # Map spoken beats onto the 6 visual 3D isometric cinema acts!
    visual_act_ids = ["act1_siege", "act2_mechanism", "act3_bottleneck", "act4_catch", "act5_defense", "act6_close"]
    scenes: list[dict] = []
    if num_beats == 6:
        for idx, b in enumerate(beats):
            scenes.append({
                "index": idx,
                "id": visual_act_ids[idx],
                "beat": idx,
                "start": b["start"],
                "end": b["end"],
                "dur": b["dur"],
            })
    else:
        # Cleanly map 4-beat legacy specs across all 6 3D isometric visual acts
        split_ratios = [[1.0], [0.52, 0.48], [0.46, 0.54], [1.0]]
        for b_idx, ratios in enumerate(split_ratios):
            b = beats[b_idx]
            st = b["start"]
            for r_i, frac in enumerate(ratios):
                en = b["end"] if r_i == len(ratios) - 1 else round(st + b["dur"] * frac, 3)
                s_idx = len(scenes)
                scenes.append({
                    "index": s_idx,
                    "id": visual_act_ids[s_idx],
                    "beat": b_idx,
                    "start": round(st, 3),
                    "end": round(en, 3),
                    "dur": round(en - st, 3),
                })
                st = en

    outro_start = round(t_cursor, 3)
    total_frames = int(round((outro_start + OUTRO_DUR) * 30))
    total_dur = round(total_frames / 30.0, 6)

    # Punctuated broadcast kinetic captions synced to millisecond VO boundaries
    all_cues: list[dict] = []
    for idx in range(num_beats):
        off = beats[idx]["vo_at"]
        beat_words = [
            {"word": w["word"], "start": round(off + w["start"], 3), "end": round(off + w["end"], 3)}
            for w in vo_words_local[idx]
        ]
        all_cues.extend(_group_words_to_cues(beat_words, max_words=3, max_chars=19))

    bed_fp, bed_label, bed_offset = _choose_music_bed(seq_index)
    _record_music_track(bed_fp.name)

    timings = {
        "version": "17.0",
        "video_format": video_format,
        "craft_format": video_format,
        "music_track": bed_fp.name,
        "music_label": bed_label,
        "music_offset": bed_offset,
        "vo_engine": vo_engine,
        "duration": total_dur,
        "total_frames": total_frames,
        "outro_start": outro_start,
        "outro_dur": OUTRO_DUR,
        "has_vo": has_vo,
        "show_subtitles": True,
        "exact_word_ts": has_exact_ts,
        "beats": beats,
        "scenes": scenes,
        "word_cues": all_cues,
    }

    # Mix 3 clean buses: VO (broadcast EQ) + Procedural Cinema Foley (zero shreeep!) + Rotating Music Bed (sidechain ducked)
    n = int(round(total_dur * SR))
    vo_bus = np.zeros((n, 2), dtype=np.float32)
    sfx_bus = np.zeros((n, 2), dtype=np.float32)
    bed_bus = np.zeros((n, 2), dtype=np.float32)

    for idx in range(num_beats):
        if vo_clips[idx] is not None:
            place(vo_bus, beats[idx]["vo_at"], vo_clips[idx], gain=1.08, pan=0.0)

    if bed_fp.exists():
        bed = load_looped_bed(
            bed_fp,
            target_dur=max(2.0, total_dur - 0.05),
            start_offset_sec=bed_offset,
            fade_in=0.30,
            fade_out=0.75,
            af="highpass=f=42,lowpass=f=4200",
        )
        place(bed_bus, 0.0, bed, gain=0.14 if has_vo else 0.32, pan=0.0)

    # Synthesize procedural cinema foley (ZERO air_swash / whoosh_swash!)
    foley = synth_procedural_foley()
    ui_click_fp = SFX_DIR / "ui_click.mp3"
    ui_select_fp = SFX_DIR / "ui_select.mp3"
    ui_click = load_stereo(ui_click_fp, max_dur=0.09, fade_out=0.025, af="lowpass=f=3200") if ui_click_fp.exists() else foley["vault_tick"]
    ui_select = load_stereo(ui_select_fp, max_dur=0.10, fade_out=0.03, af="lowpass=f=3200") if ui_select_fp.exists() else foley["shield_ping"]

    sc_map = {s["id"]: s for s in scenes}
    # Act 1: Cold-open sub-bass drop + tension hit at ~62%
    a1 = sc_map["act1_siege"]
    place(sfx_bus, a1["start"] + 0.03, foley["sub_thump"], gain=0.36)
    place(sfx_bus, a1["start"] + a1["dur"] * 0.62, foley["sub_thump"], gain=0.40)

    # Act 2: Sub hit + 12 mechanical steel vault ratchet ticks synced to the 12 locking rings!
    a2 = sc_map["act2_mechanism"]
    place(sfx_bus, a2["start"] + 0.02, foley["sub_thump"], gain=0.28)
    for ring in range(12):
        rt = a2["start"] + 0.22 + (ring / 12.0) * (a2["dur"] * 0.46)
        place(sfx_bus, rt, foley["vault_tick"], gain=0.19 + 0.012 * ring, pan=(-0.12 if ring % 2 == 0 else 0.12))
    place(sfx_bus, a2["start"] + a2["dur"] * 0.56, foley["sub_thump"], gain=0.32)

    # Act 3: 4-Core silicon lock thump
    a3 = sc_map["act3_bottleneck"]
    place(sfx_bus, a3["start"] + 0.03, foley["sub_thump"], gain=0.36)
    place(sfx_bus, a3["start"] + 0.48, ui_click, gain=0.18)

    # Act 4: Tactile cotton paper-rip wipe + cursor click + 2 heavy rubber stamp slams!
    a4 = sc_map["act4_catch"]
    place(sfx_bus, max(0.0, a4["start"] - 0.04), foley["paper_rip"], gain=0.38)
    place(sfx_bus, a4["start"] + 0.65, ui_click, gain=0.24)
    place(sfx_bus, a4["start"] + a4["dur"] * 0.29, foley["stamp_slam"], gain=0.38)
    place(sfx_bus, a4["start"] + a4["dur"] * 0.51, foley["paper_rip"], gain=0.32)
    place(sfx_bus, a4["start"] + a4["dur"] * 0.77, foley["stamp_slam"], gain=0.38)

    # Act 5: Force-field deflection pings + backoff lock + warm harmonic resolve chord!
    a5 = sc_map["act5_defense"]
    place(sfx_bus, a5["start"] + 0.02, foley["sub_thump"], gain=0.30)
    place(sfx_bus, a5["start"] + min(1.1, a5["dur"] * 0.12), foley["shield_ping"], gain=0.24, pan=-0.10)
    place(sfx_bus, a5["start"] + min(1.8, a5["dur"] * 0.20), foley["shield_ping"], gain=0.22, pan=0.10)
    place(sfx_bus, a5["start"] + a5["dur"] * 0.36, ui_select, gain=0.24)
    place(sfx_bus, a5["start"] + a5["dur"] * 0.46, foley["vault_tick"], gain=0.22)
    place(sfx_bus, a5["start"] + a5["dur"] * 0.68, foley["resolve_chord"], gain=0.30)

    # Act 6 & OV White Swash Outro: minimal sub hit + warm Dmaj9 chord signoff
    a6 = sc_map["act6_close"]
    place(sfx_bus, a6["start"] + 0.02, foley["sub_thump"], gain=0.30)
    place(sfx_bus, outro_start + 0.04, foley["resolve_chord"], gain=0.28)

    # Smooth sidechain ducking under voiceover
    vo_env = np.max(np.abs(vo_bus), axis=1)
    win = int(0.10 * SR)
    smooth_env = np.convolve(vo_env, np.ones(win, dtype=np.float32) / win, mode="same")
    speech_amt = np.clip(smooth_env / 0.085, 0.0, 1.0)

    sfx_duck = 1.0 - 0.35 * speech_amt
    bed_duck = 1.0 - 0.56 * speech_amt

    mix = vo_bus * 1.00 + sfx_bus * sfx_duck[:, None] + bed_bus * bed_duck[:, None]
    tail = int(0.24 * SR)
    if tail < n:
        mix[n - tail :] *= np.linspace(1.0, 0.0, tail, dtype=np.float32)[:, None]
    mix = np.tanh(mix * 1.02) * 0.92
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
        input=pcm,
        check=True,
    )
    out_timings.write_text(json.dumps(timings, indent=2), encoding="utf-8")
    fmt_lbl = "48kHz WAV" if is_wav else "48kHz AAC"
    print(
        f"[Olven 17.0 Audio Master OK] music='{bed_label}' ({bed_fp.name} +{bed_offset:.1f}s) | "
        f"vo={vo_engine} | acts={len(scenes)} | cues={len(all_cues)} | "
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
