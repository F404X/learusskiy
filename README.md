# learusskiy

Learn Russian from **А** to **Я**: an adaptive course for English and Portuguese speakers. It uses the colour scheme of the <picture><source media="(prefers-color-scheme: dark)" srcset="assets/f404x-logo-dark.svg"><source media="(prefers-color-scheme: light)" srcset="assets/f404x-logo-light.svg"><img src="assets/f404x-logo-light.svg" height="20" alt="F404X"></picture> F404X portfolio.

Open `index.html` through any static server (for example `python3 -m http.server`). There is no build step and no dependencies.

## What's inside
- **Cyrillic alphabet, 5 ways:** letter groups (true friends, false friends, new shapes, new sounds, signs), flashcards, a listen/see/type/draw quiz, handwriting tracing in print and cursive, reading real words, and a ЙЦУКЕН keyboard trainer.
- **33 lessons, from the alphabet to an introduction to advanced topics (not a full B2 or C1 course):** greetings, cases, verbs of motion, aspect, participles, idioms and text-building. That adds up to about 320 words, 170 phrases and 150 grammar drills.
- **Pronunciation:** text-to-speech for every word, plus a slow mode, IPA and sound tips in EN/PT. Speech recognition scores you where the browser supports it; elsewhere you can record yourself. There's also a stress trainer and tongue twisters.
- **Writing:** a mini writing task after each lesson goes into your notebook. The Writing Studio guides you to the final goal, a 15-line text, and checks lines, tenses, connectors and cases.
- **Typing:** a Monkeytype-style speed test (time or word limits, live WPM, accuracy, per-second chart, consistency). It tracks which letters you miss or type slowly and builds a "weak spots" word set. Open any time from the Typing tab; the course recommends it once you know the alphabet.
- **Adaptive learning:** it tracks accuracy and speed for reading, listening, writing, speaking and handwriting. Sessions lean toward how you learn best while still training your weak spot. Session length and difficulty follow your pace. Spaced repetition schedules reviews, transliteration hints fade as you improve, and you can take a placement test or test out of lessons.

Progress is saved in `localStorage`, and you can export or import it from the Progress page.

## Save code

The Progress page shows a short **save code** (`RU1-XXXXX-…`, about 65 characters after the first lessons, ~110 for a long course): the learner profile packed into one integer written in base 32 with a 2-character check value. The "finished lessons" flags are a subset sum over a superincreasing sequence (each weight is larger than the sum of all previous ones, so no weight is a sum of others and every total decodes to exactly one subset). Everything else is quantised and packed in mixed radix. It restores lessons, scores, memory strength, letters, XP, streak and settings; free text and typing history stay in the JSON export. Only ever **append** lessons to `RU.lessons`, or old codes would point at the wrong lessons. Restore at `#/restore` or through the "restore link".

**Automatic backup outside the browser's storage:** clearing site data wipes localStorage, IndexedDB and caches together, so none can hold a surviving copy. The opt-in option stores the code in the browser's password manager (Credential Management API, Chromium/Android app only; untested on real devices). On a fresh install the app looks for it silently and only *offers* to restore. The app also asks the browser for persistent storage to avoid eviction.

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

## Writing studio

The Writing studio is fully static: no server, no external service, and the text never leaves the browser. It does **not** grade the Russian.

- **Free writing** with a roadmap (introduction, development, conclusion), starters and linking words. The text is saved locally as you type.
- **Format check**: lines, punctuation, capital letters, characters. It is labelled as a format check, never as an evaluation of the language. Verb-tense hints are rough (word endings and time words) and are labelled approximate: *Завтра я прочитаю книгу.* is a valid future without *буду*.
- **Self-review**: questions about the task, development, coherence and comprehensibility, and four statements the student ticks. "Mark as self-reviewed" is explicit, can be undone, and issues **no grade and no certificate**. Certificates from earlier versions and all saved progress are kept.

## Tests

```
node tools/test-writing.js      # studio: no automatic approval, self-review, saved progress kept, future hint, no external AI left
node tools/test-savecode.js     # save code: round trip, typo detection, superincreasing sequence
node tools/test-content.js      # drills: equivalent alternatives, Portuguese prompts
python tools/check-vowels.py    # objective checks of the sustained vowel clips (not a proof of naturalness)
```

Not covered by any test: whether the Russian text, the audio and the translations sound right to a native speaker. See `REVIEW_NOTES.md` and `AUDIO_REVIEW.md`.
