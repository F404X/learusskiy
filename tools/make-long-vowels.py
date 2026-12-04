#!/usr/bin/env python3
"""Make sustained ("long") vowel clips for the alphabet screens.

    pip install edge-tts praat-parselmouth numpy      (ffmpeg must be on PATH)
    python tools/make-long-vowels.py

A TTS voice says a lone vowel in about 0.2 s, and repeating it ("иии") makes it stutter.
So each vowel is synthesised once, then its steady voiced part is lengthened with
Praat's PSOLA (the base vowel is already spoken slowly, so the stretch stays small) (overlap-add on pitch periods): pitch stays, vowel quality stays, nothing
is repeated and no pause appears. For я е ё ю the opening /j/ glide is kept at normal
speed and only the vowel core is stretched.

Output: audio/long/<hash>.mp3 and audio/long-vowels.json ({"а": "long/<hash>.mp3", ...}).
Normal clips (audio/manifest.json) are not touched. It prints a validation table
(duration, pitch, formants, largest click) so a bad result is caught without listening.
"""
import asyncio, hashlib, json, subprocess, sys, tempfile
from pathlib import Path
import numpy as np
import parselmouth
from parselmouth.praat import call

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "audio" / "long"
VOICE = "ru-RU-SvetlanaNeural"
VOWELS = "аоуэыиеёюя"
IOTATED = set("еёюя")
# A bare "ы" is read almost like "и" (F2 ~2500 Hz vs ~1900 for a real ы), so take the vowel out of "сыт".
BASE = {"ы": "сыт"}
TARGET = 0.9    # seconds: long enough to hear the vowel quality, short enough to stay natural
SR = 44100

def synth(text: str, wav: Path):
    import edge_tts
    mp3 = wav.with_suffix(".mp3")
    for attempt in range(5):
        try:
            asyncio.run(edge_tts.Communicate(text, VOICE, rate="-40%").save(str(mp3)))
            break
        except Exception:
            if attempt == 4: raise
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(mp3), "-ac", "1", "-ar", str(SR), str(wav)], check=True)

def voiced_span(snd):
    pitch = snd.to_pitch(0.005, 75, 500)
    t = np.array([pitch.get_time_from_frame_number(i + 1) for i in range(pitch.get_number_of_frames())])
    f0 = pitch.selected_array["frequency"]
    ok = f0 > 0
    if not ok.any(): raise RuntimeError("no voiced part found")
    return t[ok][0], t[ok][-1]

def trim(snd, margin=0.06):
    """TTS pads its clips with silence: keep only the sound, with a little margin."""
    v0, v1 = voiced_span(snd)
    return snd.extract_part(max(0, v0 - margin), min(snd.get_total_duration(), v1 + margin), parselmouth.WindowShape.RECTANGULAR, 1.0, False)

def steady_start(snd, v0, v1):
    """Time where F1 and F2 settle near their final values: for я е ё ю this is the end of the /j/ glide."""
    f = snd.to_formant_burg(0.005, 5, 5500, 0.025, 50)
    ts = np.arange(v0, v1, 0.005)
    f1 = np.array([f.get_value_at_time(1, t) for t in ts]); f2 = np.array([f.get_value_at_time(2, t) for t in ts])
    n = len(ts); tail = slice(int(n * 0.65), n)
    t1, t2 = np.nanmedian(f1[tail]), np.nanmedian(f2[tail])
    near = (np.abs(f1 - t1) < 0.15 * t1) & (np.abs(f2 - t2) < 0.12 * t2)
    for i in range(n - 4):
        if near[i:i + 5].all(): return ts[i]
    return ts[int(n * 0.5)]

def lengthen(snd, letter):
    v0, v1 = voiced_span(snd)
    skip = (steady_start(snd, v0, v1) - v0 + 0.01) if letter in IOTATED else (0.015 if letter in BASE else 0.03)   # keep the /j/ glide as it is
    a, b = v0 + skip, v1 - (0.01 if letter in BASE else 0.03)                                            # drop the last release
    assert b - a > 0.04, "vowel core too short"
    total = snd.get_total_duration()
    a0, b0 = a, b
    for _ in range(5):   # Praat will not stretch a sound more than ~3x in one pass, so go in steps
        total = snd.get_total_duration()
        rest = total - (b - a)
        f = min((TARGET - rest) / (b - a), (2.7 * total - rest) / (b - a))
        if f <= 1.02: break
        man = call(snd, "To Manipulation", 0.005, 75, 500)
        tier = call("Create DurationTier", "d", 0, total)
        e = 0.004
        for time, val in ((0, 1), (a - e, 1), (a, f), (b, f), (b + e, 1), (total, 1)):
            call(tier, "Add point", time, val)
        call([man, tier], "Replace duration tier")
        snd = call(man, "Get resynthesis (overlap-add)")
        b = a + f * (b - a)
    return snd, (a0, b0, a, b)

def finish(snd):
    x = snd.values[0].copy()
    n_in, n_out = int(0.02 * SR), int(0.06 * SR)
    x[:n_in] *= np.linspace(0, 1, n_in)
    x[-n_out:] *= np.linspace(1, 0, n_out)
    x *= 0.9 / np.abs(x).max()
    return parselmouth.Sound(x, SR)

def stats(snd, mid):
    pitch = snd.to_pitch(0.005, 75, 500)
    f0 = pitch.selected_array["frequency"]; f0 = f0[f0 > 0]
    form = snd.to_formant_burg(0.005, 5, 5500, 0.025, 50)
    f1 = form.get_value_at_time(1, mid); f2 = form.get_value_at_time(2, mid)
    x = snd.values[0]
    click = float(np.abs(np.diff(x)).max() / np.abs(x).max())
    return dict(dur=snd.get_total_duration(), f0=float(np.median(f0)), f1=f1, f2=f2, click=click)

def main():
    OUT.mkdir(parents=True, exist_ok=True)
    manifest, rows = {}, {}
    with tempfile.TemporaryDirectory() as tmp:
        for ch in VOWELS:
            wav = Path(tmp) / f"{ch}.wav"
            synth(BASE.get(ch, ch), wav)
            base = trim(parselmouth.Sound(str(wav)), 0.01 if ch in BASE else 0.06)
            long, info = lengthen(base, ch)
            long = finish(long)
            data = long.values[0].tobytes()
            name = "long/" + hashlib.sha1(data).hexdigest()[:12] + ".mp3"
            out_wav = Path(tmp) / f"{ch}-long.wav"
            long.save(str(out_wav), "WAV")
            subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(out_wav), "-b:a", "96k", str(ROOT / "audio" / name)], check=True)
            manifest[ch] = name
            a0, b0, a1, b1 = info
            rows[ch] = (stats(base, (a0 + b0) / 2), stats(long, (a1 + b1) / 2), (a0, b0, b1))
    (ROOT / "audio" / "long-vowels.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=0), "utf-8")

    print("vowel  dur(s)   f0 base→long   F1 base→long    F2 base→long   click  stretch")
    bad = []
    for ch, (b, l, (a_, b_, b1)) in rows.items():
        print(f"  {ch}    {b['dur']:.2f}→{l['dur']:.2f}   {b['f0']:5.0f}→{l['f0']:5.0f}    {b['f1']:5.0f}→{l['f1']:5.0f}    {b['f2']:5.0f}→{l['f2']:5.0f}   {l['click']:.2f}   x{(b1 - a_) / (b_ - a_):.1f}")
        if not 0.9 <= l["dur"] <= 1.6: bad.append(f"{ch}: duration {l['dur']:.2f}s")
        if abs(l["f0"] - b["f0"]) > 0.12 * b["f0"]: bad.append(f"{ch}: pitch moved")
        if abs(l["f2"] - b["f2"]) > 0.15 * b["f2"]: bad.append(f"{ch}: formants moved")
        if l["click"] > 0.5: bad.append(f"{ch}: possible click")
    if rows["ы"][1]["f2"] >= rows["и"][1]["f2"] - 500: bad.append("ы is too close to и (F2)")
    print("\nPROBLEMS: " + ("; ".join(bad) if bad else "none"))
    return 1 if bad else 0

if __name__ == "__main__":
    sys.exit(main())
