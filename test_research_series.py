import csv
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

    def test_pilot_then_one_pass_without_repeating_the_pilot(self):
        memory = {"entries": []}
        self.assertIsNone(studio.next_research_episode(memory))
        memory["entries"].append({"topic_slug": "ai-bank-context-test"})
        for i in range(1, 101):
            if i == 81:
                continue
            episode = studio.next_research_episode(memory)
            self.assertEqual(episode["id"], 1000 + i)
            self.assertEqual(episode, studio.next_research_episode(memory))
            memory["entries"].append(episode)
        self.assertIsNone(studio.next_research_episode(memory))

    def test_provider_receives_only_original_brief(self):
        memory = {"entries": [{"topic_slug": "ai-bank-context-test"}]}
        with patch.object(studio, "load_topic_memory", return_value=memory), \
             patch.object(studio, "_detect_llm_provider", return_value=("gemini", "test")), \
             patch.object(studio, "_call_gemini_text", return_value=("{}", "mock")) as call:
            spec, mode = studio.generate_live_spec_with_llm(47, "Slot4", 90, {}, max_retries=1)
        prompt = call.call_args.args[2]
        self.assertIn("A truck brakes for an empty road", prompt)
        self.assertNotIn("Golden Retriever Stops Truck", prompt)
        self.assertIsNone(spec)
        self.assertEqual(mode, "LLM_FAILED:gemini")
