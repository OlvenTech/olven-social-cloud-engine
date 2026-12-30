"""Build the edit once, in seconds, for both the camera and the mixer."""
import re

SUBJECTS = {
    "rail": r"train|rail|locomotive",
    "road": r"truck|car|bus|driving|brake|vehicle|traffic|road|wheel",
    "drone": r"drone|rotor|propeller|flight|helicopter",
    "lens": r"camera|lens|light|sensor|focus|image|pixel|vision|mirror",
    "orbit": r"earth|satellite|planet|gravity|space|ocean|gps|world",
    "robot": r"robot|agent|bot|ai|machine|humanoid|brain",
    "phone": r"phone|app|screen|battery|text|message",
    "chip": r"chip|processor|gpu|cpu|silicon|memory|computer|model",
    "wave": r"sound|echo|noise|radio|vibration|pulse|voice|frequency|signal",
    "network": r"network|link|server|route|data|packet|attention|weight|connection",
}


def subject(text, default):
    for key, pattern in SUBJECTS.items():
        if re.search(rf"\b({pattern})(?:s|ing|ed)?\b", text, re.I):
            return key
    return default


def direct(spec, scenes, cues):
    supplied = spec.get("shots")
    if spec.get("topic_slug") == "olven-experiment-001":
        supplied = [
            dict(subject="road", angle="side", action="stop", label="Empty lane?"),
            dict(subject="road", angle="reverse", action="scan", label="Look again"),
            dict(subject="lens", angle="orbit", action="separate", label="One viewpoint"),
            dict(subject="road", angle="side", action="stop", label="Out of sight"),
            dict(subject="network", angle="orbit", action="connect", label="Combine both views"),
            dict(subject="road", angle="overhead", action="scan", label="See the gap?"),
        ]
    if not isinstance(supplied, list):
        supplied = []
    hero = subject(str(spec.get("headline", "")), "chip")
    shots = []
    for i, scene in enumerate(scenes):
        start, end = scene["start"], scene["end"]
        words = [w for cue in cues for w in cue["words"] if start <= w["start"] < end]
        hint = supplied[i] if i < len(supplied) and isinstance(supplied[i], dict) else {}
        text = " ".join(w["word"] for w in words)
        prop = hint.get("subject")
        if not isinstance(prop, str) or prop not in SUBJECTS:
            prop = subject(text, [hero, "lens", "network", hero, "chip", hero][i])
        action = hint.get("action")
        if action not in ("scan", "separate", "connect", "stop"):
            action = ["stop", "separate", "scan", "stop", "connect", "scan"][i]
        act = (spec.get("cinema_3d") or {}).get(f"act{i+1}", {})
        lines = [act.get("title_l1"), act.get("title_l2")]
        if i == 0:
            lines = [spec.get("poster_line1"), spec.get("poster_line2")]
        label = hint.get("label")
        if not isinstance(label, str) or not any(ch.isalnum() for ch in label):
            label = " ".join(str(part) for part in lines if part) or act.get("line1") or text
        label = " ".join(str(label).replace("*", "").split()[:5])[:40].strip()
        # Snap the close-up to a spoken phrase, never cut in the middle of a word.
        beats = [c["start"] for c in cues if start + .30*(end-start) < c["start"] < start + .74*(end-start)]
        target = start + .48*(end-start)
        hit = min(beats, key=lambda s: abs(s-target), default=target)
        angle = hint.get("angle")
        if angle not in ("overhead", "side", "reverse", "orbit"):
            angle = ["orbit", "side", "overhead", "orbit", "reverse", "side"][i]
        crossing = spec.get("topic_slug") == "olven-experiment-001" and prop == "road"
        shots.append(dict(angle=angle, crossing=crossing, subject=prop, action=action, label=label, start=start, end=end,
                          hit=round(hit*30)/30, index=i))
    return shots
