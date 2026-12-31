"""Assemble live-action source strips without calling a paid image service."""
from pathlib import Path
import hashlib
import shutil
import subprocess
from cinema_catalog import FILM_ROOT, ROOT, SUBJECTS

NAMES=('turn','compare','blink','offer')


def prepare(spec,folder):
    d=spec['direction']
    supplied=FILM_ROOT/d['topic']
    names=(*NAMES,'macro','story','face')
    if supplied.is_dir() and supplied.parent==FILM_ROOT:
        for name in names:
            shutil.copy(supplied/f'{name}.png',folder)
        return False
    # Only use hands, instruments and locations for cutaways. The story's
    # protagonist is selected separately, never from group footage.
    clips=spec['media_bundle']['clips']
    paths=[Path(clips[k]) for k in ('coding','scale','skyline') if clips.get(k) and Path(clips[k]).is_file()]
    if not paths:
        raise ValueError('Missing live action footage')
    for i,name in enumerate(NAMES):
        src=paths[i%len(paths)]
        seed=int(hashlib.sha256(f"{d['topic']}/{i}".encode()).hexdigest()[:8],16)
        duration=float(subprocess.check_output(['ffprobe','-v','error','-of','csv=p=0',
                                                '-show_entries','format=duration',src]))
        start=(seed%10000)/10000*max(0,duration-1.4)
        # Keep the source camera fixed within each shot.
        x=.25+((seed//10000)%1000)/2000
        vf=(f'fps=12,scale=272:484:force_original_aspect_ratio=increase,'
            f'crop=272:484:(iw-272)*{x}:(ih-484)/2,'
            'colorbalance=rm=.065:bm=-.055,tile=4x3,scale=1086:1448')
        subprocess.run(['ffmpeg','-v','error','-ss',str(start),'-i',src,'-vf',vf,
                        '-frames:v','1',folder/f'{name}.png'],check=True)
        if not (folder/f'{name}.png').exists():
            raise ValueError('Missing photographic strip')
    shutil.copy(FILM_ROOT/'library.png',folder/'macro.png')
    shutil.copy(folder/'macro.png',folder/'story.png')
    actor=d['character']
    shutil.copy(ROOT/'assets/cast'/f'{actor//25}.png' if actor is not None else folder/'macro.png',
                folder/'face.png')
    return True


def pick_cutaways(spec,folder):
    """Replace repeat photo setups with a distinct frame from working footage."""
    clips=spec['media_bundle']['clips']
    sources=[Path(clips[k]) for k in ('coding','scale','skyline') if clips.get(k) and Path(clips[k]).is_file()]
    seen=set()
    extra=[]
    for i,shot in enumerate(spec['direction']['shots']):
        text=spec['reel_script'][f'vo_beat{i//4+1}'].lower()
        item=SUBJECTS.index(shot['subject'])
        commerce=any(w in text for w in ('order','payment','shop','cart','delivery','checkout'))
        if (item in (3,9) and not commerce) or (item in seen and item not in (1,2)):
            src=sources[len(extra)%len(sources)]
            seed=int(hashlib.sha256(f"{spec['topic_slug']}/{i}".encode()).hexdigest()[:8],16)
            duration=float(subprocess.check_output(['ffprobe','-v','error','-of','csv=p=0',
                                                   '-show_entries','format=duration',src]))
            start=(seed%10000)/10000*max(0,duration-.5)
            x=.18+.64*((seed//10000)%1000)/1000
            vf=(f'scale=540:960:force_original_aspect_ratio=increase,crop=540:960:(iw-540)*{x}:(ih-960)/2,'
                'colorbalance=rm=.065:bm=-.055')
            subprocess.run(['ffmpeg','-v','error','-ss',str(start),'-i',src,'-vf',vf,
                            '-frames:v','1',folder/f'insert{i}.png'],check=True)
            extra.append(i)
        seen.add(item)
    return extra
