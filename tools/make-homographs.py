#!/usr/bin/env python3
"""Two clips that keep the stress contrast of пла́чу ("I cry") and плачу́ ("I pay").

The text-to-speech service ignores stress marks and SSML phonemes, and always says "плачу" with
the stress on the first syllable. So:
  пла́чу  = the TTS clip as it comes (first syllable stressed), checked below
  плачу́  = the same clip with the two vowels re-shaped (Praat): first vowel shorter, quieter and lower,
            last vowel longer, louder and higher.
These are CANDIDATES only: they are written to audio/pending/ and are not in the manifest, because the second one is a
synthetic reconstruction (the unstressed vowel is not reduced like a native speaker's) and nobody has checked by ear that a
listener hears "choro" vs "pago". The lab hides the audio buttons of these two words until a native recording exists.
To use native recordings later: save them as audio/<sha1 of the word with its stress mark>[:12].mp3 and add the two keys to the manifest.
The script measures duration, loudness and pitch of both vowels and fails if the stressed one
does not dominate in each clip.

    pip install edge-tts praat-parselmouth numpy      (ffmpeg on PATH)
    python tools/make-homographs.py
"""
import asyncio, hashlib, json, subprocess, sys, tempfile
from pathlib import Path
import numpy as np
import parselmouth
from parselmouth.praat import call

ROOT = Path(__file__).resolve().parent.parent
SR = 22050
WORDS = {"пла́чу": 0, "плачу́": 1}   # word with stress mark -> index of the stressed syllable
BASE_VOICE = "ru-RU-SvetlanaNeural"

def tts(text, mp3):
    import edge_tts
    for attempt in range(5):
        try:
            asyncio.run(edge_tts.Communicate(text, BASE_VOICE, rate="-8%").save(str(mp3))); return
        except Exception:
            if attempt == 4: raise

def vowel_spans(snd):
    """Voiced runs: [пла] and [у] are separated by the voiceless ч."""
    p = snd.to_pitch(0.005, 75, 500)
    t = np.array([p.get_time_from_frame_number(i + 1) for i in range(p.get_number_of_frames())])
    v = p.selected_array["frequency"] > 0
    runs, start = [], None
    for i, ok in enumerate(v):
        if ok and start is None: start = i
        if (not ok or i == len(v) - 1) and start is not None:
            runs.append((t[start], t[i - 1] if not ok else t[i])); start = None
    runs = [r for r in runs if r[1] - r[0] > 0.03]
    if len(runs) < 2: raise RuntimeError(f"expected two voiced runs, got {runs}")
    return runs[0], runs[-1]

def measure(snd, span):
    it = snd.to_intensity(); p = snd.to_pitch(0.005, 75, 500)
    a, b = span
    mid = (a + b) / 2; w = (b - a) / 2   # middle half: avoids consonant transitions
    lo, hi = mid - w / 2, mid + w / 2
    f0 = p.selected_array["frequency"]; t = np.array([p.get_time_from_frame_number(i + 1) for i in range(len(f0))])
    m = (t >= lo) & (t <= hi) & (f0 > 0)
    return dict(dur=b - a, db=float(call(it, "Get mean", lo, hi, "energy")), f0=float(np.mean(f0[m])) if m.any() else 0.0)

def reshape(snd, spans, stressed):
    """Return a copy whose stressed vowel is clearly longer, louder and higher than the other one."""
    (a1, b1), (a2, b2) = spans
    total = snd.get_total_duration()
    man = call(snd, "To Manipulation", 0.005, 75, 500)
    pt = call(man, "Extract pitch tier")
    for time_range, factor in (((a1, b1), 0.86 if stressed == 1 else 1.0), ((a2, b2), 1.0 if stressed == 0 else 1.22)):
        if factor != 1.0:
            call(pt, "Formula", f"self * (if x >= {time_range[0]} and x <= {time_range[1]} then {factor} else 1 fi)")
    call([man, pt], "Replace pitch tier")
    dt = call("Create DurationTier", "d", 0, total)
    d1, d2 = (0.7, 1.9) if stressed == 1 else (1.0, 0.85)
    e = 0.004
    for time, val in ((0, 1), (a1 - e, 1), (a1, d1), (b1, d1), (b1 + e, 1), (a2 - e, 1), (a2, d2), (b2, d2), (b2 + e, 1), (total, 1)):
        call(dt, "Add point", max(time, 0), val)
    call([man, dt], "Replace duration tier")
    out = call(man, "Get resynthesis (overlap-add)")
    return out

def gain(snd, spans_after, stressed, amount=3.0):
    """Loudness: the stressed vowel up and the other down by `amount` dB, with 15 ms ramps."""
    x = snd.values[0].copy(); t = np.arange(len(x)) / snd.sampling_frequency
    g = np.ones_like(x)
    for k, (a, b) in enumerate(spans_after):
        db = amount if k == stressed else -amount
        env = np.clip(np.minimum((t - (a - 0.015)) / 0.03, ((b + 0.015) - t) / 0.03), 0, 1)
        g *= 10 ** (db * env / 20)
    y = x * g
    y *= 0.9 / np.abs(y).max()
    return parselmouth.Sound(y, snd.sampling_frequency)

def main():
    out_dir = ROOT / "audio" / "pending"; out_dir.mkdir(exist_ok=True)
    problems, report = [], []
    with tempfile.TemporaryDirectory() as tmp:
        tmp = Path(tmp)
        tts("плачу", tmp / "b.mp3")
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(tmp / "b.mp3"), "-ac", "1", "-ar", str(SR), str(tmp / "b.wav")], check=True)
        base = parselmouth.Sound(str(tmp / "b.wav"))
        s1, s2 = vowel_spans(base)
        # keep only the word itself (drop the silence TTS pads around it)
        base = base.extract_part(max(0, s1[0] - 0.08), s2[1] + 0.08, parselmouth.WindowShape.RECTANGULAR, 1.0, False)
        s1, s2 = vowel_spans(base)
        for word, stressed in WORDS.items():
            snd = base if stressed == 0 else reshape(base, (s1, s2), stressed)
            spans = (s1, s2) if stressed == 0 else vowel_spans(snd)
            snd = gain(snd, spans, stressed, 3.0 if stressed == 0 else 9.0)
            spans = vowel_spans(snd)
            m = [measure(snd, sp) for sp in spans]
            s, o = m[stressed], m[1 - stressed]
            # the first voiced run also holds the л: its vowel is about 65% of it
            vd = lambda k, x: x["dur"] * (0.65 if k == 0 else 1.0)
            ok = vd(stressed, s) > vd(1 - stressed, o) * 1.2 and s["db"] > o["db"] and s["f0"] > o["f0"]
            report.append((word, stressed, m, ok))
            if not ok: problems.append(word)
            name = hashlib.sha1(word.encode("utf-8")).hexdigest()[:12] + ".mp3"
            snd.save(str(tmp / "o.wav"), "WAV")
            subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(tmp / "o.wav"), "-b:a", "64k", str(out_dir / name)], check=True)
    for word, st, m, ok in report:
        print(f"{word}  stressed syllable #{st + 1}  " + "  ".join(f"[{i + 1}] {x['dur']:.2f}s {x['db']:.0f}dB {x['f0']:.0f}Hz" for i, x in enumerate(m)) + ("  OK" if ok else "  FAIL"))
    print("PROBLEMS: " + (", ".join(problems) if problems else "none"))
    return 1 if problems else 0

if __name__ == "__main__":
    sys.exit(main())
