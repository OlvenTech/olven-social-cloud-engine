import json
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch
import os

from PIL import Image
from cinema_catalog import CATALOG, plan, record
from live_content_generator import product_spec
from mix_reel_sfx import build_audio_and_timings
from software_stories import ORIGINALS, OFFLINE


class CinemaTests(unittest.TestCase):
    def test_nonrepeating_cast_and_visuals(self):
        self.assertEqual(len(set(CATALOG)),1000)
        for i in range(4):
            with Image.open(f"assets/cast/{i}.png") as image:
                self.assertEqual(image.width,image.height)
                self.assertGreater(image.width,1000)
        with tempfile.TemporaryDirectory() as tmp:
            path=Path(tmp)/"ledger.json"
            spec=product_spec(OFFLINE,{},93,48,"Slot3")
            for seq in range(101):
                spec.update(seq_index=seq,topic_slug=f"draft-{seq}")
                spec["direction"]=plan(spec,path)
                subjects = [shot["subject"] for shot in spec["direction"]["shots"]]
                self.assertTrue(all(a!=b for a,b in zip(subjects,subjects[1:])))
                record(spec,path)
                with self.assertRaises(ValueError):
                    record(spec,path)
            rows=json.loads(path.read_text())
            self.assertEqual({row["character"] for row in rows[:-1]},set(range(100)))
            self.assertIsNone(rows[-1]["character"])
            self.assertEqual(len({k for row in rows for k in row["visuals"]}),2424)

    @patch.dict(os.environ,{"OLVEN_PREVIEW":"1"})
    def test_duration_and_logo(self):
        for story in ORIGINALS:
            spec=product_spec(story,{},93,48,"Slot3")
            count=sum(len(spec["reel_script"][f"vo_beat{i}"].split()) for i in range(1,7))
            self.assertTrue(145<=count<=180)
        spec.update(seq_index=93)
        with tempfile.TemporaryDirectory() as tmp:
            meta=Path(tmp)/"timings.json"
            spec["direction"]=plan(spec,Path(tmp)/"empty.json")
            build_audio_and_timings(spec,Path(tmp)/"audio.wav",meta,record_music=False)
            timing=json.loads(meta.read_text())
            self.assertTrue(45<=timing["duration"]<=90)
            self.assertEqual(timing["total_frames"]-round(timing["outro_start"]*30),90)
            for count in (8,50):
                spec["reel_script"]={f"vo_beat{i}":"word "*count for i in range(1,7)}
                with self.assertRaisesRegex(ValueError,"45"):
                    build_audio_and_timings(spec,Path(tmp)/"unused.wav",meta)

    def test_first_wave_has_matching_script_and_only_runs_once(self):
        from cinema_pipeline import OPENING
        from cinema_catalog import APPROVED, approved_story
        spec=product_spec(approved_story(),{},94,48,'Slot4')
        timing=json.loads((OPENING/'timing.json').read_text())
        self.assertEqual(spec['topic_slug'],APPROVED)
        words=[w['word'] for cue in timing['word_cues'] for w in cue['words']]
        self.assertEqual(words,' '.join(approved_story()['beats']).split())
        with tempfile.TemporaryDirectory() as tmp:
            path=Path(tmp)/'history.json'
            spec['direction']=plan(spec,path)
            record(spec,path)
            with self.assertRaises(ValueError):
                plan(spec,path)

    def test_shot_timing(self):
        from cinema_pipeline import timeline
        for first in (True,False):
            shots=timeline(dict(beats=[dict(start=i*9,end=(i+1)*9) for i in range(6)],
                                outro_start=54),first)
            self.assertEqual(len(shots),29)
            self.assertEqual(shots[-1],[54])
            self.assertTrue(all(a[0]<b[0] for a,b in zip(shots,shots[1:])))
