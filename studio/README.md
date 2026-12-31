# The twelve-dollar latte

The local master is a custom edit for one Olven software story. Its picture and foley are timed to the words in the voiceover. The 3D edit runs separately from distribution. The scheduled product renderer shares the revised storytelling prompt, voice selection and quieter palette.

## Review

In the unpacked archive, edit/film.mp4 is the master. When edit/timing.json has has_vo set to false, this is a music and effects draft with estimated caption timing. For a picture edit, import edit/checkout.edl at 30 fps non-drop and relink to film.mp4. Use 1080 × 1920. Titles and subtitles are burned in. Add mix.wav at zero or combine bed.wav and effects.wav. Mute embedded audio if using the WAV files. Premiere import hasn't been tested.

## Rebuild

Work in a copy. The commands overwrite local outputs. Use Blender 4.3, FFmpeg, Python 3.12 with NumPy, Node with npm and Chromium. Run from the archive root. When using the repository instead, replace edit with the path to the extracted edit folder. Re-render the transparent image sequences from the four packed scenes.

    npm ci
    npx playwright install chromium
    blender -b edit/plates/latte.blend -o //latte_ -a
    blender -b edit/plates/card.blend -o //card_ -a
    blender -b edit/plates/server.blend -o //server_ -a
    blender -b edit/plates/chip.blend -o //chip_ -a

For the voiced version, supply ELEVENLABS_API_KEY through the runtime secret store. The account needs access to Brittney (kPzsL2i3teMYv0FxEYQ6). The following command sends the narration text to ElevenLabs and uses account credits. Append --preview for an offline timing draft instead. To reuse the supplied tracks skip this step.

    python -m studio.latte edit

After generating the audio and timestamps, run the following.

    python studio/foley.py edit
    node studio/edit.js edit proof
    node studio/edit.js edit
    python studio/package_cut.py edit

Edit the shots in engines/checkout.js and the six lines in software_stories.py. Update the anchor words in studio/latte.py if rewriting the lines. Scene geometry is in studio/objects.py. No command here stages or publishes media.
