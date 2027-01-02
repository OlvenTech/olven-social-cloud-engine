#!/usr/bin/env python3
"""48 kHz narration, phrase-timed Foley and non-repeating local music beds."""
from reel_direction import direct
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
OUTRO_DUR = 3.0
EDGE_TTS_RATE = "+0%"
EDGE_VOICE = os.getenv("OLVEN_EDGE_VOICE", "en-US-AvaMultilingualNeural")
BASE_DIR = Path(__file__).resolve().parent
SFX_DIR = BASE_DIR / "assets" / "sfx"
MUSIC_DIR = BASE_DIR / "assets" / "music"
TOPIC_MEMORY_FILE = BASE_DIR / "state" / "topic_memory.json"

KRISTEN_VOICE_ID = "XZUXLIpE3dqJ9aCZUj2R"
BRITTNEY_ID = "kPzsL2i3teMYv0FxEYQ6"  # ElevenLabs Social Media Voice
PREMADE_FEMALE_FALLBACK_ID = "cgSgspJ2msm6clMCkdW9"
FREE_TIER_FLASH_MODEL_ID = "eleven_flash_v2_5"
DEFAULT_VOICE_ID = os.environ.get("ELEVENLABS_VOICE_ID", PREMADE_FEMALE_FALLBACK_ID).strip() or PREMADE_FEMALE_FALLBACK_ID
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

    # 4. Heavy rubber ink stamp slam (low punch + crisp paper slap)
    t = np.linspace(0, 0.24, int(SR * 0.24), endpoint=False)
    body = np.sin(2.0 * np.pi * (115.0 * np.exp(-t * 14.0) + 42.0) * t) * np.exp(-t * 18.0)
    slap = np.convolve(rng.normal(0.0, 1.0, len(t)), np.ones(10) / 10.0, mode="same") * np.exp(-t * 95.0) * 0.55
    out["stamp_slam"] = _stereo_from_mono((body * 0.8 + slap) * 0.85)

    # 5. Subtle crystalline shield deflect ping
    t = np.linspace(0, 0.16, int(SR * 0.16), endpoint=False)
    ping = (0.55 * np.sin(2.0 * np.pi * 660.0 * t) + 0.28 * np.sin(2.0 * np.pi * 990.0 * t)) * np.exp(-t * 30.0) * (1.0 - np.exp(-t * 400.0))
    out["shield_ping"] = _stereo_from_mono(ping * 0.65)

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


def loop_points(raw, requested):
    """Look for repeated onset patterns near the ends of a bed.

    Compare short-time energies instead of absolute samples so stereo phase and
    a changing melody do not obscure the drum rhythm. Use the longest clean
    repeat within tolerance. Non-rhythmic material keeps the full tail.
    """
    step = SR // 100
    frames = len(raw) // step
    tail = len(raw)
    offset = round(requested * SR)
    overlap = min(round(.48 * SR), len(raw) // 5)
    if frames >= 600:
        mono_power = np.mean(raw[:frames*step]**2, axis=1)
        envelope = np.log(1e-7 + mono_power.reshape(-1,step).mean(axis=1))
        onsets = np.maximum(0, np.diff(envelope, prepend=envelope[0]))
        # Score repeats with at least 1.5 seconds of supporting evidence.
        correlations = []
        for lag in range(int(.64*frames), frames-149):
            a, b = onsets[:-lag], onsets[lag:]
            score = np.dot(a,b) / (np.linalg.norm(a)*np.linalg.norm(b)+1e-8)
            correlations.append((score,lag))
        best = max(correlations)[0]
        if best > .44:
            period = max(lag for score,lag in correlations if score >= best*.95)
            tail = period*step + overlap
            # Start at a nearby attack. Leave room for the first crossfade.
            at = min(max(0,round(requested*100)), period-60)
            offset = (at + int(np.argmax(onsets[at:at+35]))) * step
    return min(max(0,offset),tail-2*overlap), tail, overlap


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

    # Keep the original tail intact. Crossfade only where we actually wrap.
    # The same clip can recur many times over a long script.
    offset, tail, xf = loop_points(raw, start_offset_sec)
    raw = raw[:tail]
    out = np.zeros((target_n, 2), dtype=np.float32)
    written = min(target_n, len(raw) - offset)
    out[:written] = raw[offset:offset + written]
    phase = np.linspace(0, np.pi / 2, xf, dtype=np.float32)[:, None]
    while written < target_n:
        out[written-xf:written] *= np.cos(phase)
        out[written-xf:written] += raw[:xf] * np.sin(phase)
        count = min(target_n - written, len(raw) - xf)
        out[written:written+count] = raw[xf:xf+count]
        written += count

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


def align_performance(text, raw, duration):
    from difflib import SequenceMatcher
    tokens = text.split()
    def norm(word):
        return re.sub(r"[^a-z0-9]", "", word.lower())
    if not raw:
        return _align_punctuation(text, [], duration)
    result = []
    match = SequenceMatcher(None, [norm(w) for w in tokens],
                            [norm(w["word"]) for w in raw], autojunk=False)
    for tag,i,j,a,b in match.get_opcodes():
        if tag == "equal":
            result.extend(dict(w,word=t) for t,w in zip(tokens[i:j],raw[a:b]))
        elif i < j:
            start = raw[a]["start"] if a < b else (result[-1]["end"] if result else 0)
            end = raw[b]["start"] if b < len(raw) else duration
            if end - start < .04*(j-i):
                return _align_punctuation(text, [], duration)
            step = (end-start)/(j-i)
            for k,t in enumerate(tokens[i:j]):
                result.append(dict(word=t,start=start+k*step,end=start+(k+1)*step))
    if any(w["start"] >= w["end"] or w["end"] > duration+.05 for w in result):
        return _align_punctuation(text, [], duration)
    return result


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
                print(f"[ElevenLabs HTTP {e.code} model={mid}] " + ("quota exhausted" if "quota_exceeded" in err_body else "request failed"), flush=True)
                if (e.code == 402 or "quota_exceeded" in err_body) and mid != FREE_TIER_FLASH_MODEL_ID:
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
        # Include trusted system CAs in managed workspaces.
        if hasattr(edge_tts, "network") and hasattr(edge_tts.network, "SSL_CTX"):
            edge_tts.network.SSL_CTX.load_default_certs()
    except Exception:
        return False, []

    async def _run() -> tuple[bool, list[dict]]:
        v = EDGE_VOICE
        for attempt in range(4):
            try:
                try:
                    comm = edge_tts.Communicate(text.strip(), voice=v, proxy=os.getenv("HTTPS_PROXY"), rate=EDGE_TTS_RATE, boundary="WordBoundary")
                except TypeError:
                    comm = edge_tts.Communicate(text.strip(), voice=v, proxy=os.getenv("HTTPS_PROXY"), rate=EDGE_TTS_RATE)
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


def level(clip, db):
    """Match active RMS while keeping headroom for transient peaks."""
    rms = np.sqrt(np.mean(clip ** 2))
    return clip * min(10 ** (db / 20) / max(rms, 1e-6), .94 / max(np.abs(clip).max(), 1e-6))


def speech_envelope(vo):
    # 10ms RMS detector, 50ms lookahead and a slow release across syllables.
    step = SR // 100
    energy = np.mean(vo**2, axis=1)
    frames = np.pad(energy, (0, -len(vo) % step)).reshape(-1, step)
    strength = np.clip((np.sqrt(frames.mean(axis=1)) - .004) / .035, 0, 1)
    env = np.zeros_like(strength)
    last = 0.
    for i, value in enumerate(strength):
        last += (.42 if value > last else .038) * (value - last)
        env[i] = last
    return np.interp(np.arange(len(vo)) + 5*step, np.arange(len(env))*step, env).astype(np.float32)


def score_edits(bus, shots, outro):
    sounds = synth_procedural_foley()
    # A short, low filtered rush crosses the cut. Its transient lands on the picture.
    rng = np.random.default_rng(314)
    t = np.arange(int(.42*SR)) / SR
    noise = rng.normal(size=(len(t), 2))
    airy = np.stack([np.convolve(ch, np.hanning(68)/34, mode="same") for ch in noise.T], axis=1)
    glide = airy * np.sin(np.pi*t/.42)[:, None]**3
    for shot in shots:
        at, hit, prop = shot["start"], shot["hit"], shot["subject"]
        pan = .45 if shot["index"] % 2 else -.45
        if shot["index"]:
            place(bus, at-.21, glide, .22, pan)
        place(bus, at, sounds["sub_thump"], .23 if shot["index"] in (0, 4) else .11)
        if prop in ("road", "rail", "drone"):
            # Low motor decelerating into the close-up. No tonal sweep above 200 Hz.
            u = np.arange(round((hit-at)*SR)) / SR
            phase = 2*np.pi*np.cumsum(52 + 35*(1-u/(hit-at))) / SR
            motor = (np.sin(phase) + .34*np.sin(2*phase)) * np.sin(np.pi*u/(hit-at))**2
            place(bus, at, _stereo_from_mono(motor), .056, pan)
        if shot["action"] == "separate":
            for offset in (-.13, -.065, 0):
                place(bus, hit+offset, sounds["vault_tick"], .16, pan)
        elif shot["action"] == "stop":
            place(bus, hit, sounds["stamp_slam"], .22)
        elif shot["action"] == "connect":
            place(bus, hit, sounds["shield_ping"], .21, -pan)
        else:
            place(bus, hit-.21, glide, .30, -pan)
        if prop == "lens":
            place(bus, hit+.055, sounds["vault_tick"], .13, -pan)
    place(bus, outro-.21, glide, .2)
    # Soft glass resonance follows the two strokes of the logo.
    u = np.arange(int(2.1*SR))/SR
    for delay, hz, pan in [(.08, 523.25, -.24), (.46, 784, .24)]:
        tone = np.sin(2*np.pi*hz*u) + .18*np.sin(2*np.pi*hz*2.005*u)
        place(bus, outro+delay, _stereo_from_mono(tone*(1-np.exp(-120*u))*np.exp(-3*u)), .105, pan)


def build_audio_and_timings(spec: dict, out_m4a: Path, out_timings: Path, *, record_music=True):
    rs = spec.get("reel_script") or {}
    video_format = (
        spec.get("video_format")
        or spec.get("craft_format")
        or rs.get("video_format")
        or "was_isometric_cloud"
    )
    seq_index = int(spec.get("seq_index", os.environ.get("OLVEN_SEQ_INDEX", 0)) or 0)

    # Never fill missing narration with unrelated demo copy.
    beat_texts = [str(rs.get(f"vo_beat{i}") or "").strip() for i in range(1,7)]
    if not any(beat_texts[4:]):
        beat_texts = beat_texts[:4]
    if not all(beat_texts):
        raise ValueError("Provide four or six complete narration beats")
    if len(beat_texts) == 6:
        act_ids = ["act1_siege", "act2_mechanism", "act3_bottleneck", "act4_catch", "act5_defense", "act6_close"]
    else:
        act_ids = ["beat1", "beat2", "beat3", "beat4"]

    num_beats = len(beat_texts)
    api_key = os.environ.get("ELEVENLABS_API_KEY", "").strip()
    # Record a single performance. Picture edits follow the speaker, so a cut
    # never changes the voice, resets its cadence or inserts a gap in a sentence.
    narration = " ".join(beat_texts)
    voice = None
    vo_engine = "none"
    raw = []
    trim = 0.
    if os.getenv("OLVEN_PREVIEW") != "1":
        with tempfile.TemporaryDirectory(prefix="olven_voice_") as tmp:
            dst = Path(tmp)/"performance.mp3"
            ok = False
            if spec.get("product_frames") and (api_key or not spec.get("direction")):
                if not api_key:
                    raise RuntimeError("Software narration requires ELEVENLABS_API_KEY. Use OLVEN_PREVIEW=1 for a voiceless draft.")
                payload = {
                    "text": narration, "model_id": "eleven_multilingual_v2",
                    "voice_settings": {"stability": .36, "similarity_boost": .78,
                                       "style": .38, "use_speaker_boost": True},
                }
                try:
                    ok, raw = _post_elevenlabs_with_timestamps(api_key, BRITTNEY_ID, payload, dst)
                except (OSError, ValueError) as exc:
                    if not spec.get("direction"):
                        raise
                    print(f"Brittney unavailable ({type(exc).__name__}). Trying Ava.")
                    ok, raw = False, []
                ok = bool(ok and raw)
                if not ok and not spec.get("direction"):
                    raise RuntimeError("Missing Brittney narration or timestamps. Check ElevenLabs voice access.")
                vo_engine = f"elevenlabs:{BRITTNEY_ID}"
            elif api_key:
                ok, raw = synth_elevenlabs_clip_with_words(api_key, narration, dst, want_timestamps=True)
                vo_engine = f"elevenlabs:{_ACTIVE_VOICE_ID}"
            if not ok:
                ok, raw = synth_edge_tts_clip_with_words(narration, dst)
                vo_engine = f"edge-tts:{EDGE_VOICE}"
            if not ok or (spec.get("direction") and not raw):
                raise RuntimeError("Incomplete narration. Retry TTS before staging a public reel.")
            voice, trim = load_stereo_with_trim_offset(dst, thresh=.012, af=SM7B_EQ)
            if len(voice) < .1*SR or np.max(np.abs(voice)) < .01:
                raise RuntimeError("Incomplete narration. Audio was empty.")
    has_vo = voice is not None
    duration = len(voice)/SR if has_vo else max(5, len(narration.split())/2.9)
    scale = 1.
    if spec.get("direction") and has_vo and not 42 <= duration <= 86:
        # Only modest tempo corrections are safe for a spoken performance.
        target = max(42.5,min(duration,86.))
        if not .9 <= duration/target <= 1.1:
            raise ValueError("Narration outside safe tempo range")
        fmt = ["-f","f32le","-ar",str(SR),"-ac","2"]
        pcm = subprocess.check_output(["ffmpeg","-v","error",*fmt,"-i","-",
                                      "-af",f"atempo={duration/target}",*fmt,"-"],
                                      input=voice.astype("<f4").tobytes())
        voice = np.frombuffer(pcm,dtype="<f4").reshape(-1,2)
        scale = len(voice)/SR/duration
        duration = len(voice)/SR
    boundaries = [dict(word=w["word"], start=max(0,(w["start"]-trim)*scale),
                       end=min(duration,(w["end"]-trim)*scale)) for w in raw]
    has_exact_ts = bool(boundaries)
    # Number expansion and contractions can change the token count. Match the
    # transcript globally so one mismatch doesn't shift every later caption.
    words = align_performance(narration, boundaries, duration)
    beats, vo_words_local = [], []
    cursor = 0
    start = 0.
    for idx, text in enumerate(beat_texts):
        stop = cursor + len(text.split())
        end = words[stop]["start"] if stop < len(words) else duration + .24
        beats.append(dict(index=idx, id=act_ids[idx], start=start, vo_at=start,
                          end=end, dur=end-start))
        vo_words_local.append([dict(word=w["word"], start=w["start"]-start,
                                     end=w["end"]-start) for w in words[cursor:stop]])
        cursor, start = stop, end
    t_cursor = start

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

    outro_frame = round(t_cursor*30)
    outro_start = outro_frame/30
    total_frames = outro_frame + round(OUTRO_DUR*30)
    if spec.get("direction") and not 1350 <= total_frames <= 2700:
        raise ValueError("Short must be 45–90 seconds including the logo")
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
    shots = direct(spec, scenes, all_cues)

    if spec.get("product_frames"):
        for shot,frame in zip(shots,spec["product_frames"]):
            shot["subject"] = "product"
            shot["action"] = dict(receipt="stop",trace="scan",ledger="separate",split="connect")[frame[0]]
    timings = {
        "direction": spec.get("direction"),
        "product_frames": spec.get("product_frames"),
        "service": spec.get("service"),
        "version": "19.0",
        "shots": shots,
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

    if spec.get("trend_anchor"):
        from cinema_story import storyboard
        storyboard(spec,timings,None)
        for shot,cut in zip(shots,timings["timeline"][1::2]):
            shot["hit"]=cut[0]
        bed_label="Olven Pulse"
        timings.update(music_label=bed_label,music_track="pulse-"+str(seq_index),music_offset=0)
    # Mix 3 clean buses: VO (broadcast EQ) + Procedural Cinema Foley (zero shreeep!) + Rotating Music Bed (sidechain ducked)
    n = int(round(total_dur * SR))
    vo_bus = np.zeros((n, 2), dtype=np.float32)
    sfx_bus = np.zeros((n, 2), dtype=np.float32)
    bed_bus = np.zeros((n, 2), dtype=np.float32)

    if has_vo:
        place(vo_bus, 0., level(voice, -18))

    if spec.get("trend_anchor"):
        from cinema.pulse import score
        score(bed_bus, sfx_bus, timings, SR)
    elif not bed_fp.exists():
        raise FileNotFoundError("No bundled music bed available")
    else:
        bed = load_looped_bed(
            bed_fp,
            target_dur=max(2.0, total_dur - 0.05),
            start_offset_sec=bed_offset,
            fade_in=0.055,
            fade_out=1.65,
            af="highpass=f=48,equalizer=f=2400:width_type=o:width=2:g=-3,lowpass=f=14000",
        )
        if not np.any(bed):
            raise ValueError("Music bed was silent")
        place(bed_bus, 0., level(bed, -23 if has_vo else -18))
    score_edits(sfx_bus, shots, outro_start)
    speech = speech_envelope(vo_bus)
    # Pull the score back under the question, open it up on the reveal.
    arc = np.interp(np.arange(n), np.array([0, scenes[3]["start"]-.24, scenes[3]["start"],
                    scenes[4]["start"]-.24, scenes[4]["start"], outro_start])*SR,
                    [1., .92, .43, .48, 1.12, 1.]).astype(np.float32)
    mix = vo_bus + sfx_bus * .74 * (1-.26*speech[:, None]) + bed_bus * (arc*(1-.54*speech))[:, None]
    tail = int(0.24 * SR)
    if tail < n:
        mix[n - tail :] *= np.linspace(1.0, 0.0, tail, dtype=np.float32)[:, None]
    mix = mix * min(1., .94 / max(1e-6, np.max(np.abs(mix))))
    pcm = (np.clip(mix, -1.0, 1.0) * 32767.0).astype("<i2").tobytes()

    is_wav = out_m4a.suffix.lower() == ".wav"
    codec_args = ["-c:a", "pcm_s16le"] if is_wav else ["-c:a", "aac", "-b:a", "192k"]
    subprocess.run(
        [
            "ffmpeg", "-y", "-v", "error",
            "-f", "s16le", "-ar", str(SR), "-ac", "2", "-i", "-",
            "-af", f"highpass=f=45,loudnorm=I=-14:TP=-1.8:LRA=8,aresample=48000,asetpts=N/SR/TB,apad=whole_len={n},atrim=end_sample={n}",
            "-ar", "48000", "-ac", "2",
            *codec_args, str(out_m4a),
        ],
        input=pcm,
        check=True,
    )
    if record_music and has_vo and not spec.get("trend_anchor"):
        _record_music_track(bed_fp.name)
    out_timings.write_text(json.dumps(timings, indent=2), encoding="utf-8")
    fmt_lbl = "48kHz WAV" if is_wav else "48kHz AAC"
    print(
        f"[Olven 19.0 Audio Master OK] music='{bed_label}' | "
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
