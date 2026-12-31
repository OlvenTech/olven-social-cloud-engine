"""Build the local latte timeline. Use --preview only for a music and captions draft."""
import argparse
import json
import os
from pathlib import Path
from mix_reel_sfx import build_audio_and_timings
from software_stories import CHECKOUT, validate_story


def cuts(timing):
    words = [w for cue in timing['word_cues'] for w in cue['words']]
    tokens = [w['word'] for w in words]
    if tokens != ' '.join(CHECKOUT['beats']).split():
        raise ValueError('Use the latte script for this timeline')
    anchors = ['So','Your','The','You','Without',"Here's",'Give','Every','The','Want']
    times = [0]
    idx = 0
    for word in anchors:
        idx = tokens.index(word, idx+1)
        times.append(words[idx]['start'])
    if any(b<=a for a,b in zip(times,times[1:]+[timing['outro_start']])):
        raise ValueError('Invalid speech timing')
    return times


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('directory',type=Path)
    parser.add_argument('--preview',action='store_true')
    args=parser.parse_args()
    os.environ['OLVEN_PREVIEW']='1' if args.preview else '0'
    validate_story(CHECKOUT)
    spec=dict(product_frames=CHECKOUT['frames'],service=CHECKOUT['service'],
              reel_script={f'vo_beat{i}':b for i,b in enumerate(CHECKOUT['beats'],1)})
    folder=args.directory
    folder.mkdir(parents=True, exist_ok=True)
    path=folder/'timing.json'
    build_audio_and_timings(spec,folder/'bed.wav',path,record_music=False)
    timing=json.loads(path.read_text())
    timing['cuts']=cuts(timing)
    path.write_text(json.dumps(timing,indent=2))
    (folder/'script.txt').write_text('\n\n'.join(CHECKOUT['beats'])+'\n')


if __name__=='__main__':
    main()
