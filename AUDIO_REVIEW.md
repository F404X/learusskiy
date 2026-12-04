# Clips that need a human listener

None of these were heard by a person while they were made: only measured, and **measurements are not proof that a clip sounds natural**. Please listen on a phone speaker and on headphones.

## 1. The ten sustained vowels (`audio/long-vowels.json`, button "Held sound" on each vowel card)
Stretched with PSOLA from a slowly spoken TTS vowel (about 0.9 s). The automated checks (`python tools/check-vowels.py`) only compare each clip with the unstretched source: they found no added clicks,
cuts or frozen sections, and the opening /j/ of я е ё ю is the same length as in the unstretched source (one /j/, not repeated).
What the measurements cannot say: whether the held vowel sounds natural. The loudness envelope is more regular after stretching
(buzz 0.8-0.9 against 0.7-0.8 in the source), so listen for a "machine" tone.

| Listen for | Clips |
|---|---|
| Robotic / buzzy timbre, any click at the start or end | all ten |
| и and ы side by side: ы must sound dark/central, not like и (F2 about 1880 Hz vs 2760 Hz) | и, ы (ы is cut from "сыт") |
| я е ё ю: a short /j/ first, then one steady vowel, no second "y" | я, е, ё, ю |
| е: the vowel after the /j/ drifts (F1 rises) more than in the others | е |

Both modes exist on every vowel card: **"Nome da letra"** plays the normal clip, **"Som sustentado"** plays the held one. The normal vowel clips are the short TTS ones with the silent tail trimmed; they were not changed otherwise.

## 2. пла́чу / плачу́ ("I cry" / "I pay")
The TTS voice ignores stress marks, so these cannot be produced reliably. Two candidates were built (`python tools/make-homographs.py`, output in `audio/pending/`):
the first is the voice's own reading (stress on пла); the second is that clip re-shaped so the last vowel is longer, louder and higher.
Two ids and matching measurements do not prove a listener can tell "choro" from "pago", and the second one keeps an unreduced first vowel, which a native speaker would not say.
**Decision: both are left out of the site.** The two items in the Pronunciation lab show "Audio pending" instead of a button. They need a native recording of each word.

## 3. Words whose stress mark was corrected in the lessons
The audio is generated from the plain word, so the marks do not change the clips; but please listen to confirm the voice says them with the right stress:
кото́рый (час), Мари́я / Мари́и, отправле́ние, велико́, счастли́вым, and the vocabulary words ве́тер, о́блако, де́ньги, о́фис.
