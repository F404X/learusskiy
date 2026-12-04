# learusskiy

Learn Russian from **А** to **Я**: an adaptive course for English and Portuguese speakers. It uses the colour scheme of the F404X portfolio.

Open `index.html` through any static server (for example `python3 -m http.server`). There is no build step and no dependencies.

## What's inside
- **Cyrillic alphabet, 5 ways:** letter groups (true friends, false friends, new shapes, new sounds, signs), flashcards, a listen/see/type/draw quiz, handwriting tracing in print and cursive, reading real words, and a ЙЦУКЕН keyboard trainer.
- **33 lessons, from the alphabet to an introduction to advanced topics (not a full B2 or C1 course):** greetings, cases, verbs of motion, aspect, participles, idioms and text-building. That adds up to about 320 words, 170 phrases and 150 grammar drills.
- **Pronunciation:** text-to-speech for every word, plus a slow mode, IPA and sound tips in EN/PT. Speech recognition scores you where the browser supports it; elsewhere you can record yourself. There's also a stress trainer and tongue twisters.
- **Writing:** a mini writing task after each lesson goes into your notebook. The Writing Studio guides you to the final goal, a 15-line text, and checks lines, tenses, connectors and cases.
- **Typing:** a Monkeytype-style speed test (time or word limits, live WPM, accuracy, per-second chart, consistency). It tracks which letters you miss or type slowly and builds a "weak spots" word set. Open any time from the Typing tab; the course recommends it once you know the alphabet.
- **Adaptive learning:** it tracks accuracy and speed for reading, listening, writing, speaking and handwriting. Sessions lean toward how you learn best while still training your weak spot. Session length and difficulty follow your pace. Spaced repetition schedules reviews, transliteration hints fade as you improve, and you can take a placement test or test out of lessons.

Progress is saved in `localStorage`, and you can export or import it from the Progress page.

## Natural voice clips (optional)

By default the site speaks with the voice installed on the learner's device, which can sound poor
(especially for single letters). To use good neural voices instead, generate audio files once:

```bash
pip install edge-tts
python tools/make-audio.py          # ~620 short mp3 files in audio/ (about 10 MB) + audio/manifest.json
git add audio && git commit -m "Add voice clips" && git push
```

The site plays a clip when one exists for the text and falls back to the device voice otherwise, so
you can regenerate any time after adding lessons (only new texts are generated). Use `--voice ru-RU-DmitryNeural`
for a male voice or `--rate=-15%` for slower speech.

## Writing studio evaluation

The Writing studio separates a local **format check** (lines, punctuation, characters; never a language grade) from a **language evaluation** by a rubric (task, development, coherence, comprehensibility). The evaluation runs in a Cloudflare Pages Function, `functions/api/evaluate.js`, which calls the Anthropic API. Set the secret `ANTHROPIC_API_KEY` (optionally `ANTHROPIC_MODEL`) in Cloudflare Pages > Settings > Variables and secrets. The key never reaches the browser, and the student is told before the text is sent. Without the secret, or if the call fails, the evaluation stays pending and the exercise is not marked as done.

## Tests

```
node tools/test-studio.mjs      # rubric/pass rule and endpoint, with a mocked model
node tools/test-content.js      # drills: equivalent alternatives, Portuguese prompts
ANTHROPIC_API_KEY=... node tools/eval-live.mjs   # the 3 regression texts against the real model
```
