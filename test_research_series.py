from pathlib import Path
import tempfile
import csv
import json
from copy import deepcopy
from software_stories import CHECKOUT, RELEASE, ORIGINALS, validate_story
import unittest
from unittest.mock import patch

import live_content_generator as studio


class ResearchSeries(unittest.TestCase):
    def test_every_reference_has_one_original_episode(self):
        with (studio.BASE_DIR / "research/episodes.csv").open(encoding="utf-8") as f:
            rows = list(csv.DictReader(f))
        self.assertEqual([int(r["rank"]) for r in rows], list(range(1, 101)))
        for key in ("title", "demonstration", "video_url"):
            self.assertEqual(len({r[key] for r in rows}), 100)
        views = [int(r["views"]) for r in rows]
        self.assertEqual(views, sorted(views, reverse=True))
        self.assertGreaterEqual(min(views), 1_000_000)
        for row in rows:
            self.assertRegex(row["video_url"], r"^https://www\.youtube\.com/watch\?v=[\w-]{11}$")

    def test_scheduled_video_uses_software_instead_of_vehicle_queue(self):
        memory = {"entries": [{"topic_slug": "olven-experiment-002"}]}
        with patch.object(studio, "load_topic_memory", return_value=memory):
            spec, mode = studio.generate_live_spec_with_llm(48, "Slot2", 92, {})
        self.assertEqual(spec["topic_slug"], CHECKOUT["slug"])
        self.assertEqual(spec["product_frames"], CHECKOUT["frames"])
        self.assertEqual(mode, "OLVEN_SOFTWARE")

    def test_interface_recital_and_unrelated_stories_are_rejected(self):
        for original in ORIGINALS:
            validate_story(original)
        for narration in ["On screen the payment log shows two orders and both say paid.",
                          "One tap card activity coffee order coffee order"]:
            bad = deepcopy(CHECKOUT)
            bad["beats"][0] = narration
            with self.assertRaises(ValueError):
                validate_story(bad)
        bad = deepcopy(CHECKOUT)
        bad["beats"] = ["A truck brakes because a passenger moves behind the cab."] * 6
        with self.assertRaisesRegex(ValueError, "software problem"):
            validate_story(bad)

    def test_live_provider_gets_service_and_invalid_copy_falls_back(self):
        root = self.enterContext(tempfile.TemporaryDirectory())
        self.enterContext(patch("lint_human_quality.BASE_DIR", Path(root)))
        memory = {"entries": [{"topic_slug": CHECKOUT["slug"]}]}
        with patch.object(studio, "load_topic_memory", return_value=memory), \
             patch.object(studio, "_detect_llm_provider", return_value=("gemini", "test")), \
             patch.object(studio, "_call_gemini_text", return_value=(json.dumps(RELEASE), "mock")) as call:
            spec, mode = studio.generate_live_spec_with_llm(48, "Slot3", 97, {}, max_retries=1)
            self.assertIn("DevOps",call.call_args.args[2])
            self.assertEqual(mode, "OLVEN_SOFTWARE:mock")
            call.return_value = ("{}", "mock")
            spec, mode = studio.generate_live_spec_with_llm(48, "Slot3", 97, {}, max_retries=1)
            self.assertEqual(mode, "OLVEN_SOFTWARE")
            self.assertEqual(spec["topic_slug"], RELEASE["slug"])

    def test_exhaustion_does_not_resurrect_old_topics(self):
        memory = {"entries":[{"topic_slug":s["slug"]} for s in ORIGINALS]}
        with patch.object(studio,"load_topic_memory",return_value=memory), \
             patch.object(studio,"_detect_llm_provider",return_value=(None,None)):
            with self.assertRaisesRegex(RuntimeError,"No fresh software story"):
                studio.generate_live_spec_with_llm(48,"Slot2",92,{})
