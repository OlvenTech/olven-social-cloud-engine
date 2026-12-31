import json
import os
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

import numpy as np

import mix_reel_sfx as mix
from reel_direction import direct, SUBJECTS


class StudioTests(unittest.TestCase):
    def test_software_voice_is_brittney_or_explicit_failure(self):
        from software_stories import CHECKOUT
        spec = dict(product_frames=CHECKOUT['frames'], reel_script={
            f'vo_beat{i}':text for i,text in enumerate(CHECKOUT['beats'],1)})
        with patch.dict(os.environ, {"ELEVENLABS_API_KEY":"", "OLVEN_PREVIEW":"0"}), \
             patch.object(mix,"synth_edge_tts_clip_with_words") as edge, \
             patch.object(mix,"_post_elevenlabs_with_timestamps",return_value=(False,[])) as tts:
            with self.assertRaisesRegex(RuntimeError,"ELEVENLABS_API_KEY"):
                mix.build_audio_and_timings(spec,Path("unused.wav"),Path("unused.json"))
            tts.assert_not_called()
            os.environ["ELEVENLABS_API_KEY"]="mock"
            with self.assertRaisesRegex(RuntimeError,"Brittney"):
                mix.build_audio_and_timings(spec,Path("unused.wav"),Path("unused.json"))
            tts.assert_called_once()
            _,voice,payload,_=tts.call_args.args
            self.assertEqual(voice,"kPzsL2i3teMYv0FxEYQ6")
            self.assertEqual(payload["text"]," ".join(CHECKOUT["beats"]))
            edge.assert_not_called()

    def test_latte_picture_follows_word_times(self):
        from studio.latte import cuts, CHECKOUT
        words=[dict(word=w,start=i*.4) for i,w in enumerate(" ".join(CHECKOUT["beats"]).split())]
        timeline=cuts(dict(word_cues=[dict(words=words)],outro_start=len(words)*.4))
        self.assertEqual(len(timeline),11)
        self.assertEqual([words[round(t/.4)]['word'] for t in timeline],
                         ['Six','So','Your','The','You','Without',"Here's",'Give','Every','The','Want'])

    def test_cuts_on_phrase_boundaries(self):
        scenes = [dict(start=4*i, end=4*i+4) for i in range(6)]
        cues = [dict(start=4*i+1.65, words=[]) for i in range(6)]
        shots = direct({"topic_slug":"olven-experiment-001"}, scenes, cues)
        self.assertEqual([s["angle"] for s in shots[:2]], ["side", "reverse"])
        self.assertEqual([s["crossing"] for s in shots], [True,True,False,True,False,True])
        for shot,cue in zip(shots,cues):
            self.assertAlmostEqual(shot["hit"]*30,round(shot["hit"]*30))
            self.assertLessEqual(abs(shot["hit"]-cue["start"]), .017)
        for shot in direct({"shots":[{},None,{"subject":"invalid"}]}, scenes, cues):
            self.assertIn(shot["subject"], SUBJECTS)

    def test_music_wrap_with_offset_has_no_step(self):
        # Mismatched end and beginning make an unblended join detectable.
        raw = np.repeat(np.linspace(-1,1,mix.SR*2,dtype=np.float32)[:,None],2,axis=1)
        with patch.object(mix, "load_stereo", return_value=raw):
            bed=mix.load_looped_bed(Path("fixture"),7.5, .7)
        self.assertTrue(np.isfinite(bed).all())
        self.assertEqual(len(bed),int(7.5*mix.SR))
        self.assertLess(np.max(np.abs(np.diff(bed,axis=0))),.001)
        self.assertEqual(np.max(np.abs(bed[[0,-1]])),0)

    def test_duck_anticipates_speech_and_recovers_smoothly(self):
        vo=np.zeros((mix.SR*2,2),dtype=np.float32)
        vo[mix.SR//2:mix.SR]=.1
        envelope=mix.speech_envelope(vo)
        self.assertGreater(envelope[mix.SR//2],.9)
        self.assertGreater(envelope[mix.SR+100],.6)
        self.assertLess(envelope[-1],.04)
        self.assertLess(np.abs(np.diff(envelope)).max(),.002)

    def test_narrated_mix_and_fallback_use_no_network(self):
        # Exercise real decoding, EQ, mastering and clock generation with local speech.
        spec={"reel_script":{f"vo_beat{i}":"Olven Tech." for i in range(1,7)}}
        takes=[]
        def voice(text,dst):
            takes.append(text)
            dst.write_bytes((mix.SFX_DIR/"vo_outro_olventech.mp3").read_bytes())
            return True,[{"word":"Olven","start":0,"end":.3},{"word":"Tech.","start":.31,"end":.6}]
        with tempfile.TemporaryDirectory() as tmp, patch.dict(os.environ, {"ELEVENLABS_API_KEY":"","OLVEN_PREVIEW":"0"}), \
             patch.object(mix,"_record_music_track") as record, patch.object(mix,"synth_edge_tts_clip_with_words",side_effect=voice):
            wav,meta=Path(tmp)/"mix.wav",Path(tmp)/"timing.json"
            mix.build_audio_and_timings(spec,wav,meta)
            data=json.loads(meta.read_text())
            self.assertEqual(takes, [" ".join(["Olven Tech."]*6)])
            self.assertTrue(data["has_vo"])
            self.assertEqual(len(data["word_cues"]),6)
            self.assertEqual(len(data["shots"]),6)
            record.assert_called_once()
            import wave
            with wave.open(str(wav)) as f:
                self.assertEqual(f.getframerate(),48000)
                self.assertAlmostEqual(f.getnframes()/48000,data["duration"],places=3)

    def test_missing_voice_does_not_stage(self):
        with patch.dict(os.environ,{"OLVEN_PREVIEW":"0","ELEVENLABS_API_KEY":""}), \
             patch.object(mix,"synth_edge_tts_clip_with_words",return_value=(False,[])):
            with self.assertRaisesRegex(RuntimeError,"Incomplete narration"):
                spec = {"reel_script": {f"vo_beat{i}":"Test speech" for i in range(1,5)}}
                mix.build_audio_and_timings(spec,Path("unused.wav"),Path("unused.json"))

    def test_no_demo_copy_substituted_for_incomplete_scripts(self):
        for count in (0, 3, 5):
            spec = {"reel_script": {f"vo_beat{i+1}":"A phrase" for i in range(count)}}
            with self.assertRaisesRegex(ValueError, "complete narration"):
                mix.build_audio_and_timings(spec,Path("unused.wav"),Path("unused.json"))

    def test_music_rotation_excludes_previous_eight(self):
        recent = [p.name for p, _ in mix.MUSIC_POOL_9[:-1]]
        with patch.object(mix, "_load_recent_music_tracks", return_value=recent):
            track, _, _ = mix._choose_music_bed(90)
            self.assertEqual(track, mix.MUSIC_POOL_9[-1][0])

    def test_repeating_attack_pattern_aligns_to_period(self):
        step = mix.SR // 100
        raw = np.zeros((mix.SR*8,2),dtype=np.float32)
        for i in range(0,800,50):
            raw[i*step:(i+2)*step]=.25
        start, end, overlap = mix.loop_points(raw, .45)
        self.assertEqual(start, 50*step)
        self.assertEqual((end-overlap) % (step*50), 0)

    def test_spoken_numbers_do_not_shift_later_captions(self):
        raw = [dict(word=w,start=i*.25,end=i*.25+.20) for i,w in
               enumerate("Cost eighteen dollars per order".split())]
        words = mix.align_performance("Cost $18 per order",raw,1.25)
        self.assertEqual([w["word"] for w in words],["Cost","$18","per","order"])
        self.assertEqual(words[-1]["start"],1.)
