"""Build a single isolated photographic film for the scheduled publisher."""
import os
import hashlib
import json
import shutil
import subprocess
import tempfile
from pathlib import Path

from cinema_catalog import APPROVED, HISTORY, ROOT, approved_story, history, plan

FILM = ROOT / 'cinema'
OPENING = FILM / 'order208'


def select_episode(day, slot, index):
    from live_content_generator import load_topic_memory
    from human_craft_studio import load_pending_founder_story
    from daily_trends import research, build_episode
    if load_pending_founder_story():
        from generate_and_stage_day import build_spec_for_day
        return build_spec_for_day(day,seq_index=index,slot=slot,media_type='video')
    memory=load_topic_memory()
    cache=os.getenv("OLVEN_TRENDS")
    report=json.loads(Path(cache).read_text()) if cache else research(memory)
    print("Research feeds",report['feeds'],len(report['ranked']),"eligible topics")
    return build_episode(day,slot,index,memory,report)


def timeline(timing,portrait_first):
    # Four live-action reaction shots and 24 narrative inserts. Each animation
    # stays inside its own shot so interpolation never bridges an edit.
    shots=[]
    for i,beat in enumerate(timing['beats']):
        start=beat['start']
        end=beat['end'] if i<5 else timing['outro_start']
        ids=[(2+i//3,i%3*4+j) for j in range(4)]
        if i in (0,1,3,5):
            idx={0:8,1:7,3:6,5:9}[i]
            ids.insert((0 if portrait_first else 1) if i==0 else (3 if i==5 else 2),
                       (idx,list(range(12))))
        remaining=end-start
        for j,(sheet,cell) in enumerate(ids):
            close=(j+i)%2
            shots.append([round(start*20)/20,sheet,cell,1+.12*close,1.12-.12*close])
            span=1.25 if isinstance(cell,list) else remaining/(len(ids)-j)
            start+=span
            remaining-=span
    shots.append([timing["outro_start"]])
    if any(b[0]<=a[0] for a,b in zip(shots,shots[1:])):
        raise ValueError("Spoken beat too short for a clean edit")
    return shots


def render(spec,master,delivery,*,ledger=HISTORY):
    from mix_reel_sfx import build_audio_and_timings
    d=spec['direction']
    if d!=plan(spec,ledger):
        raise ValueError("Stale episode")
    with tempfile.TemporaryDirectory(prefix="olven_film_") as tmp:
        folder=Path(tmp)
        audio=folder/'mix.wav'
        meta=folder/'timing.json'
        if d['approved']:
            for file in OPENING.glob('*.png'):
                shutil.copy(file,folder)
            shutil.copy(OPENING/'shots.js',folder)
            subprocess.run(['ffmpeg','-v','error','-i',OPENING/'mix.flac',audio],check=True)
            timing=json.loads((OPENING/'timing.json').read_text())
            timing.update(approved=True,frames=1331,duration=66.55,outro_start=63.55)
        else:
            from cinema_story import storyboard
            build_audio_and_timings(spec,audio,meta)
            timing=json.loads(meta.read_text())
            if not timing['has_vo'] or not timing['exact_word_ts']:
                raise ValueError("A timed narration is required")
            frames=round(timing['duration']*20)
            timing.update(approved=False,frames=frames,duration=frames/20,outro_start=(frames-60)/20)
            if timing.get("trend"):
                timing["timeline"][-1]=[timing["outro_start"]]
            else:
                storyboard(spec,timing,folder)
            spec["film_cuts"]=timing["timeline"][:-1]
        meta.write_text(json.dumps(timing))
        hashes=[hashlib.sha256(p.read_bytes()).hexdigest() for p in folder.glob('*.png')
                if p.stem not in ('paper','desk')]
        used={h for row in history(ledger) for h in row.get('images',[])}
        if len(set(hashes))!=len(hashes) or used.intersection(hashes):
            raise ValueError("Repeated artwork")
        spec['film_hashes']=hashes
        subprocess.run(['node',FILM/'render.cjs',folder,master,delivery],check=True)
