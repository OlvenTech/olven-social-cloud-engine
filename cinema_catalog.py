"""Persistent, topic-directed casting and photographic shot briefs."""
import hashlib
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent
FILM_ROOT = ROOT / "cinema"
HISTORY = ROOT / "state/cinema_history.json"
APPROVED = "order-208-bakery"
SUBJECTS = (
    "workplace exterior", "customer's device", "printed evidence", "physical product",
    "employee's hands", "working terminal", "network hardware", "work surface",
    "customer's surroundings", "physical consequence",
)
ANGLES = ("overhead", "eye level", "low angle", "side profile", "three quarter",
          "tight crop", "through glass", "over the shoulder", "at counter height", "detail")
LIGHT = ("amber window", "early daylight", "copper reflections", "soft side",
         "muted skylight", "late afternoon", "warm practical", "diffused daylight",
         "soft tungsten", "golden rim")
CATALOG = [(s,a,l) for s in SUBJECTS for a in ANGLES for l in LIGHT]


def history(path=HISTORY):
    return json.loads(path.read_text()) if path.exists() else []


def approved_story():
    lines = (ROOT/'cinema/order208/script.txt').read_text().splitlines()
    opening,rest = lines[1].split(' The second')
    return dict(service="Full-stack systems", slug=APPROVED,
                title="One payment. Why did the bakery make two cakes?",
                poster=["ONE PAYMENT","TWO CAKES"],
                beats=[lines[0]+' '+opening,'The second'+rest+' '+lines[2],*lines[3:]],
                frames=[
                    ["receipt","Two cakes","Bakery","Payments","1","Cakes","2"],
                    ["trace","Order sent","Payment confirmed","Service","Bakery","Order","208"],
                    ["trace","Late reply","Acknowledgement","Bakery","Service","Reply","Timeout"],
                    ["ledger","Retry","Kitchen queue","First","208","Second","208"],
                    ["ledger","One order ID","Unique constraint","Order","208","Duplicate","Ignored"],
                    ["receipt","One ticket","Kitchen","Payment","1","Cakes","1"],
                ])


def plan(spec,path=HISTORY):
    past=history(path)
    slug=spec["topic_slug"]
    if any(row["topic"]==slug for row in past):
        raise ValueError("Episode already staged")
    if slug==APPROVED:
        return dict(topic=slug,character="chef208",shots=[],approved=True)
    if spec.get("render_style") == "story":
        from cinema_story import CUTS
        rows = CUTS.get(slug, [])
        names = [item.split("@")[0] for row in rows for item in row.split()]
        cast = next((name for name in names if name in {"hero","game","restore"}), None)
        shots = [dict(id=f"{slug}/{i}",subject=frame[2],brief=frame[1])
                 for i,frame in enumerate(spec["product_frames"])]
        return dict(topic=slug,character=cast,shots=shots,approved=False)
    def rank(key):
        return hashlib.sha256(f"{slug}/{key}".encode()).digest()
    available=set(range(100))-{row["character"] for row in past}
    character=min(available,key=rank,default=None)
    used={k for row in past for k in row["visuals"]}
    shots=[]
    for frame in spec["product_frames"]:
        order={"receipt":[2,3,4,9],"trace":[1,6,5,8],
               "ledger":[5,4,7,2],"split":[0,1,8,9]}[frame[0]]
        for subject in order:
            edition=0
            while True:
                ids=range(edition*1000+subject*100,edition*1000+subject*100+100)
                choices=set(ids)-used
                if choices:
                    break
                edition+=1
            key=min(choices,key=rank)
            used.add(key)
            shots.append(dict(id=key,subject=SUBJECTS[subject],brief=", ".join(CATALOG[key%1000])))
    return dict(topic=slug,character=character,shots=shots,approved=False,
                portrait_first=bool(spec["seq_index"]%2))


def record(spec,path=HISTORY):
    d=spec["direction"]
    if d!=plan(spec,path):
        raise ValueError("Stale visual selection")
    rows=history(path)
    rows.append(dict(topic=d["topic"],character=d["character"],cuts=spec.get("film_cuts",[]),
                     visuals=[s["id"] for s in d["shots"]],images=spec.get("film_hashes",[])))
    path.write_text(json.dumps(rows,indent=2)+"\n")
