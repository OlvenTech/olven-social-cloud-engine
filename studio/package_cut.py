"""Export a portable checkout edit including a 30fps CMX 3600 picture list."""
from pathlib import Path
import json, sys, math, zipfile

root=Path(__file__).resolve().parent.parent
folder=Path(sys.argv[1])
timing=json.loads((folder/'timing.json').read_text())
def tc(frame):
    minutes,rest=divmod(frame,1800)
    seconds,frames=divmod(rest,30)
    return f'00:{minutes:02}:{seconds:02}:{frames:02}'

starts=timing['cuts']+[timing['outro_start']]
cuts=[math.ceil(t*30) for t in starts]+[timing['total_frames']]
lines=['TITLE: OLVEN CHECKOUT','FCM: NON-DROP FRAME','']
for i,(a,b) in enumerate(zip(cuts,cuts[1:]),1):
    lines.extend([f'{i:03}  AX       V     C        {tc(a)} {tc(b)} {tc(a)} {tc(b)}',
                  '* FROM CLIP NAME: film.mp4',''])
(folder/'checkout.edl').write_text('\r\n'.join(lines))
with zipfile.ZipFile(folder/'sources.zip','w',compression=zipfile.ZIP_DEFLATED) as archive:
    for f in ['film.mp4','checkout.edl','timing.json','bed.wav','effects.wav','mix.wav',
              'script.txt','plates/latte.blend','plates/card.blend','plates/chip.blend','plates/server.blend']:
        archive.write(folder/f,'edit/'+f)
    for f in ['package.json','package-lock.json','render_video.js','engines/studio.js',
              'engines/product.js','engines/miniatures.js','engines/checkout.js',
              'studio/latte.py','software_stories.py','mix_reel_sfx.py','reel_direction.py',
              'assets/music/'+timing['music_track'],'studio/objects.py','studio/edit.js','studio/foley.py','studio/package_cut.py',
              'assets/logo_black_on_white.png','assets/logo_white_on_black.png',
              'assets/PlusJakartaSans.woff2','assets/Anton.woff2','assets/IBMPlexMono.woff2']:
        archive.write(root/f,f)
    archive.write(root/'studio/README.md','README.md')
