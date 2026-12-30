# Olven field tests

[100 original briefs and their references](episodes.csv)

## What the numbers mean

I ranked the eligible records in the [faceless niches archive](https://github.com/youssef-imlyhen/youtube-faceless-niches/tree/68a014f92e6b66a90483603f54eb63755055fad9/public) by the recorded video view count. The top 100 span 20 channels and 2,444,328 to 175,937,721 views on January 13, 2026. Four exceeded 100 million views. Each row pairs a reference with an original engineering question and demonstration. The view count belongs to the reference alone.

I combined both CSV parts, deduplicated by video ID, and found 9,716 records with at least one million views. Of those, 160 passed either of these filters.

* **Channel** covers channels whose descriptions describe AI production, AI assistance or AI as their focus. The handles were AIDIGICHAOS, LabLifeStories2025, Aiphenomena, AnimalRescueStationTV, HuskyofGod, CinematicWildBeings, BeyondFactoryWorks, Restoration-Factory, AncientHistoryJourney, HopeNestRescue, cccdocumentary, aiwarehouse, aiConvoYT and theAIsearch.
* **Title** covers the remaining videos with explicit titles mentioning AI, artificial intelligence, ChatGPT, deep learning, neural network, reinforcement learning, machine learning or GPT.

The archive mixes Shorts and long videos. AI as subject and AI as production method are different signals. The archive's channel classification and public descriptions cannot prove that every frame is faceless or generated. Direct video access was blocked. These are observations from metadata, not a global ranking or a frame-by-frame study. The videos can overlap in subject and the channels are unevenly represented. A creator's distribution, audience and video age can explain part of the differences.

## Decisions for production

* **Give the viewer a reason to wait.** All ten highest-ranked references are at most a minute long, with a median of 28 seconds. They come from only three channels. Several titles show a rescuer stopping a vehicle before revealing the danger. Test that order with a truck braking on an apparently empty road, then reveal the blind spot. Use an explicitly illustrative simulation.
* **Show the test before teaching the term.** AI Warehouse's dodge example (#30, 11.69M, 40 seconds) describes an action with an observable outcome. A viewer can score a hit or miss without knowing the reward function. Use the same principle for the maze, soccer and stairs episodes. Establish the objective and let viewers predict what the agent will do.
* **Shrink the lesson.** The transformer and attention references (#38 and #81) run over 26 minutes each. Teach only one relationship in the pilot. Hold BANK constant, switch WALKED to PADDLED, then ask the viewer to disambiguate BAT. The moving lines and bars are schematic. They do not represent measured attention scores.
* **Measure outcomes.** Compare the next ten releases within each platform at the same age. Track initial hold, percentage watched, replays and shares per thousand views when available. Compare against the prior ten similar-duration releases. Keep the same cadence while testing the opening. No uplift has been measured yet.

## Delivery

The pilot uses the slug ai-bank-context-test. Once recorded in topic memory, the live video writer reads the next unused brief, excluding reference 81. It sends only the original brief to the writer. Founder stories retain priority. Failed generation follows the existing fallback and leaves the brief available. The history records staging, so consult the publication log separately for delivery. After 99 additional briefs the previous rotation resumes. The series uses the existing schedule, quality checks, and platform toggles.

Run `python -m unittest test_research_series` to verify references, order and prompt isolation.
