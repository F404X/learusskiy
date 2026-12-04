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

The Writing studio separates a local **format check** (lines, punctuation, characters; never a language grade) from a **language evaluation** by a rubric (task, development, coherence, comprehensibility). The evaluation runs in a Cloudflare Pages Function, `functions/api/evaluate.js`, which calls the Anthropic API. The key never reaches the browser, the student is told before the text is sent, and student texts are never logged (the function has no console calls). Without the evaluator, or if the call fails, times out or hits a limit, the evaluation stays **pending**: the exercise is not marked as done and no new certificate appears.

### Setup (Cloudflare Pages > Settings)

| What | Name | Notes |
|---|---|---|
| Secret | `ANTHROPIC_API_KEY` | required |
| KV binding | `RATE_KV` | required: without it the endpoint refuses to run (fail closed), so spending cannot be unlimited by mistake |
| Variable | `ANTHROPIC_MODEL` | optional, default `claude-sonnet-5-5`; a smaller model costs less but may judge coherence worse |
| Variables | `PER_IP_HOUR` (5), `PER_IP_DAY` (20), `DAILY_LIMIT` (300) | optional limits; the last one is the whole site per day |

Built-in protections: text of at most 4000 characters and 60 lines, request body of at most 16 KB, a 20 s timeout on the model call (one retry if the model misquotes), same-origin requests only, and the three limits above (KV counters are not atomic, so a burst can overshoot a little).

### Controlling the cost before opening the site to the public

1. Every evaluation is one model call: about 1k tokens of fixed instructions plus the student's text (at most ~4000 characters) as input, and at most 1500 tokens of output. Multiply by your model's current price per million tokens (check Anthropic's pricing page) to get the cost per evaluation.
2. Worst case per day is `DAILY_LIMIT` x that cost. Choose `DAILY_LIMIT` from the daily budget you accept, not the other way round.
3. Set a **monthly spend limit on the workspace of the API key** in the Anthropic Console. That is the hard stop; the KV counters are the soft one.
4. Use a dedicated key for this site, so it can be revoked without touching anything else, and rotate it if it ever shows up in a log or a repository.
5. Watch the first days (Console usage page and Cloudflare analytics) and lower the limits if needed.

## Tests

```
node tools/test-studio.mjs      # rubric/pass rule and endpoint, with a mocked model
node tools/test-content.js      # drills: equivalent alternatives, Portuguese prompts
ANTHROPIC_API_KEY=... node tools/eval-live.mjs   # the 3 regression texts against the real model
```
