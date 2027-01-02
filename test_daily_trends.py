import json
import os
import tempfile
import unittest
from datetime import datetime, timezone, timedelta
from pathlib import Path
from unittest.mock import patch
import daily_trends as d
import run_cloud_wave as wave

NOW=datetime(2027,1,2,12,tzinfo=timezone.utc)

def row(title,age,count):
    return title,"https://example.org/"+title.replace(" ","-"),(NOW-timedelta(hours=age)).isoformat(),count

class DailyTrends(unittest.TestCase):
    def test_four_slots(self):
        items=[row(name,2,25000) for name in ("AI agents","Kubernetes","Passkeys","Game engines","AI agents on phones")]
        memory={"entries":[]}
        with tempfile.TemporaryDirectory() as tmp,patch.object(wave,"STATE_FILE",Path(tmp)/"cursor"):
            for i in range(4):
                ranked=d.rank({"YouTube":items},NOW,memory)
                pick=ranked[0]
                memory["entries"].append(dict(source_signal=pick["title"],source_url=pick["url"],
                    trend_anchor=pick["anchor"],trend_service=pick["service"]))
                wave.save_next_cursor(51,"Slot"+str(i+1),104+i,"video")
            self.assertEqual(wave.load_cursor(),dict(day_num=52,slot="Slot1",seq_index=108,media_type="video"))
        self.assertEqual(len({r["trend_service"] for r in memory["entries"]}),4)

    def test_fresh_relevant_and_fast(self):
        rows=[row("ChatGPT",4,100000),row("React Native",20,100000),
              row("iOS",25,20000000),row("Cloud computing",-2,8000000),
              row("Celebrity giveaway",1,99999999),row("SQL",0,0)]
        ranked=d.rank({"YouTube":rows},NOW,{})
        self.assertEqual([p["title"] for p in ranked],["ChatGPT","React Native"])
        self.assertEqual(ranked[0]["per_hour"],25000)
        self.assertEqual(ranked[0]["metric"],"views")

    @patch.dict(os.environ,{"YOUTUBE_API_KEY":"fixture"})
    @patch("daily_trends.read")
    def test_video_statistics(self,read):
        read.side_effect=[{"items":[{"id":{"videoId":"abc"}}]},
            {"items":[{"id":"abc","snippet":{"title":"AI agents","publishedAt":"2027-01-02T10:30:00Z"},
                       "statistics":{"viewCount":"81550"}}]}]
        rows=list(d.youtube(NOW))
        self.assertEqual(read.call_args_list[0].kwargs["params"]["order"],"viewCount")
        self.assertEqual(d.rank({"YouTube":rows},NOW,{})[0]["count"],81550)

    def test_source_is_carried_into_spec(self):
        report=dict(as_of=NOW.isoformat(),feeds={"YouTube":"unavailable"},
          ranked=d.rank({"Hacker News":[row("Avoid AI lock in",2,129)]},NOW,{}))
        spec,signals=d.build_episode(50,"Slot2",100,{"entries":[]},report)
        self.assertEqual(spec["source_url"],report["ranked"][0]["url"])
        self.assertIn("129 points",d.dossier(50,spec,signals))
        self.assertEqual(spec["trend"]["branding"],"indirect")

    @patch.dict(os.environ,{"GEMINI_API_KEY":"fixture"})
    @patch("live_content_generator._call_gemini_text")
    def test_writer_must_follow_trend(self,call):
        story=json.loads(Path("research/lock_in.json").read_text())
        story["beats"][4]="Olven Tech could build that comparison. "+story["beats"][4]
        call.return_value=json.dumps(story),"fixture"
        report=dict(as_of=NOW.isoformat(),ranked=d.rank({"DEV":[row("AI agents",1,80)]},NOW,{}))
        with self.assertRaises(RuntimeError):
            d.build_episode(50,"Slot3",101,{"entries":[]},report)
        report["ranked"]=d.rank({"DEV":[row("AI lock in",1,80)]},NOW,{})
        spec,_=d.build_episode(50,"Slot3",101,{"entries":[]},report)
        self.assertEqual(spec["trend"]["branding"],"direct")
        self.assertIn("AI lock in",call.call_args.args[2])

    @patch.dict(os.environ,{"GEMINI_API_KEY":""})
    def test_no_stale_fallback(self):
        with self.assertRaises(RuntimeError):
            d.build_episode(51,"Slot1",104,{},dict(ranked=[]))
