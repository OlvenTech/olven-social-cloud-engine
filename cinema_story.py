"""Cut full-frame photographs and product evidence on spoken words."""
import re
import shutil
from PIL import Image
from cinema_catalog import FILM_ROOT

# Each row follows a single narration beat. Bare names start on its first frame.
# Paper and tablet are reusable sets. Characters and inserts belong to one film.
CUTS = {
    'quote-approval-version': [
        'quote invoice@accounting hero@would check@little',
        'paper desk@edited boxes@supplier paper@ordinary',
        'desk sign@signing list@shopping',
        'approval paper@same revision@try hold@payment',
        'archive paper@total review@payment currency@including',
        'paper relief@person compare@extra',
    ],
    'online-game-prediction': [
        'door game@snapped desk@who', 'server controller@tapping desk@another-city',
        'desk paper@history', 'desk shut@closed paper@official',
        'desk paper@small', 'paper desk@next',
    ],
    'backup-restore-test': [
        'drive restore@nobody queue@queue', 'paper desk@checked',
        'desk paper@without', 'paper luggage@luggage',
        'desk printer@first', 'paper desk@repeat',
    ],
}
SETS = {'desk','paper','quote','invoice','check','hold','review','compare','currency'}


def storyboard(spec, timing, folder):
    slug = spec['topic_slug']
    words = [w for c in timing['word_cues'] for w in c['words']]
    tokens = [re.sub('[^a-z0-9]', '', w['word'].lower()) for w in words]
    cuts = CUTS.get(slug)
    frames = spec['product_frames']
    if len(frames) != 6 or len(timing['beats']) != 6 or not words:
        raise ValueError('Missing spoken product states')
    shots, sources = [], set()
    for i, beat in enumerate(timing['beats']):
        start = beat['start']
        end = timing['beats'][i+1]['start'] if i < 5 else timing['outro_start']
        indices = [j for j,w in enumerate(words) if start <= w['start'] < end]
        if not indices:
            raise ValueError('Empty spoken beat')
        if cuts:
            for item in cuts[i].split():
                scene, _, cue = item.partition('@')
                at = start
                if cue:
                    phrase = cue.split('-')
                    match = next((j for j in indices if tokens[j:j+len(phrase)] == phrase), None)
                    if match is None:
                        raise ValueError(f'Missing narration cue {cue}')
                    at = words[match]['start']
                shots.append([round(at*20)/20, scene, i])
        else:
            # For new scripts use only the current beat's two concrete examples.
            # Prefer the second value's spoken label or a sentence boundary.
            kind, _, _, _, _, label, value = frames[i]
            keys = set(re.findall(r'[a-z0-9]{3,}', (label+' '+value).lower()))
            middle = (start+end)/2
            choices = [j for j in indices if start+1.35 < words[j]['start'] < end-1.35]
            if not choices:
                raise ValueError('Too little speech for both product states')
            j = min(choices, key=lambda j:(tokens[j] not in keys,
                    not words[j-1]['word'].endswith(('.', '?', '!')), abs(words[j]['start']-middle)))
            scene = 'paper' if kind in ('receipt','ledger') else 'desk'
            other = 'desk' if scene == 'paper' else 'paper'
            shots.extend([[round(start*20)/20, scene, i, 0],
                          [round(words[j]['start']*20)/20, other, i, 1]])
    shots.append([timing['outro_start']])
    if shots[0][0] != 0 or any(b[0]-a[0] < .55 for a,b in zip(shots,shots[1:])):
        raise ValueError('Invalid cut spacing')
    if spec.get("trend_anchor"):
        timing.update(plates=[], trend=True, variant=spec["seq_index"], timeline=shots)
        return
    for _, scene, *_ in shots[:-1]:
        name = 'paper' if scene in ('paper','quote','invoice','compare','currency') else 'desk' if scene in SETS else scene
        sources.add(name)
    for name in sorted(sources):
        src = FILM_ROOT/'plates'/f'{name}.png'
        with Image.open(src) as photo:
            if min(photo.width, photo.height*9/16) < 900:
                raise ValueError(f'Insufficient portrait detail in {name}')
        shutil.copy(src, folder)
    timing.update(plates=sorted(sources), examples=frames, timeline=shots)
