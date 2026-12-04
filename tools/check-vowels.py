#!/usr/bin/env python3
"""Objective checks on the sustained vowel clips (a listening test stays necessary: see AUDIO_REVIEW.md).

    pip install praat-parselmouth numpy      (ffmpeg on PATH)
    python tools/check-vowels.py

For each clip in audio/long-vowels.json it reports:
  click      largest sample-to-sample jump relative to the clip peak (a hard click is > 0.5)
  seam       largest jump of the spectrum between neighbouring 10 ms frames, relative to the clip's median jump
             (a cut or a splice shows as a spike; the values for natural speech are about 5-12)
  flat       median similarity of neighbouring frames in the sustained part (1.00 = frozen, robotic)
  buzz       how periodic the loudness envelope is at 8-40 ms (repeated copies of one pitch cycle raise it: about 0.7-0.8
             in the unstretched source, 0.8-0.9 after stretching. Higher means a more "machine-like" steady voice; listen)
  hnr        harmonics-to-noise ratio in the sustained part
  j / jrep   (я е ё ю) length of the opening /j/ and how many separate /j/-like stretches there are (must be 1)
and a side-by-side of the sustained и and ы (F1, F2, F2 contour).
"""
import json, subprocess, sys, tempfile
from pathlib import Path
import numpy as np
import parselmouth

ROOT = Path(__file__).resolve().parent.parent
SR = 22050

def load(rel, tmp):
    wav = tmp / "x.wav"
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(ROOT / "audio" / rel), "-ac", "1", "-ar", str(SR), str(wav)], check=True)
    return parselmouth.Sound(str(wav))

def frames(x):
    n, hop = int(0.025 * SR), int(0.010 * SR)
    win = np.hanning(n)
    spec = [np.log(np.abs(np.fft.rfft(x[i:i + n] * win)) + 1e-6) for i in range(0, len(x) - n, hop)]
    return np.array(spec)

def analyse(snd, iotated):
    x = snd.values[0]
    out = {"dur": snd.get_total_duration()}
    out["click"] = float(np.abs(np.diff(x)).max() / np.abs(x).max())
    S = frames(x)
    d = np.linalg.norm(np.diff(S, axis=0), axis=1)
    out["seam"] = float(d.max() / (np.median(d) + 1e-9))
    p = snd.to_pitch(0.005, 75, 500); f0 = p.selected_array["frequency"]
    t = np.array([p.get_time_from_frame_number(i + 1) for i in range(len(f0))]); v = t[f0 > 0]
    a, b = v[0], v[-1]
    lo, hi = int(((a + 0.35 * (b - a)) / 0.01)), int(((a + 0.8 * (b - a)) / 0.01))   # sustained part
    core = S[lo:hi]
    sim = [float(np.dot(core[i], core[i + 1]) / (np.linalg.norm(core[i]) * np.linalg.norm(core[i + 1]))) for i in range(len(core) - 1)]
    out["flat"] = float(np.median(sim))
    env = np.abs(x); k = int(0.002 * SR); env = np.convolve(env, np.ones(k) / k, mode="same")
    seg = env[int((a + 0.35 * (b - a)) * SR): int((a + 0.8 * (b - a)) * SR)]; seg = seg - seg.mean()
    ac = np.correlate(seg, seg, "full")[len(seg) - 1:]; ac /= ac[0] + 1e-9
    out["buzz"] = float(ac[int(0.008 * SR): int(0.040 * SR)].max())
    hnr = snd.to_harmonicity_cc(0.01, 75, 0.1, 1.0)
    h = hnr.values[0]; h = h[(hnr.xs() > a + 0.35 * (b - a)) & (hnr.xs() < a + 0.8 * (b - a))]
    out["hnr"] = float(np.median(h)) if len(h) else float("nan")
    form = snd.to_formant_burg(0.005, 5, 5500, 0.025, 50)
    ts = np.arange(a, b, 0.005)
    f1 = np.array([form.get_value_at_time(1, q) for q in ts]); f2 = np.array([form.get_value_at_time(2, q) for q in ts])
    if iotated:
        jlike = (f1 < 450) & (f2 > 2200)           # the /j/ glide: low F1, high F2
        runs, cur = [], 0
        for q in jlike:
            if q: cur += 1
            elif cur: runs.append(cur); cur = 0
        if cur: runs.append(cur)
        runs = [r for r in runs if r >= 4]     # at least 20 ms
        out["j"] = runs[0] * 0.005 if runs else 0.0
        out["jrep"] = len(runs)
    n = len(ts); out["f1"] = float(np.nanmedian(f1[n // 2:])); out["f2"] = float(np.nanmedian(f2[n // 2:]))
    out["f2_track"] = [round(float(np.nanmedian(f2[i * n // 5:(i + 1) * n // 5]))) for i in range(5)]
    return out

def main():
    man = json.loads((ROOT / "audio" / "long-vowels.json").read_text("utf-8"))
    bad, res = [], {}
    with tempfile.TemporaryDirectory() as tmp:
        for ch in "аоуэыиеёюя":
            r = res[ch] = analyse(load(man[ch], Path(tmp)), ch in "еёюя")
            flags = []
            # thresholds calibrated on the unstretched TTS vowels (click up to 1.6, seam 5-6, flat 0.955-0.99, j count 1-2 from the
            # formant tracker itself): a flag means the stretching made it worse than the source, not that the source is perfect
            if r["click"] > 2.0: flags.append("click")
            if r["seam"] > 12: flags.append("seam/cut")
            if r["flat"] > 0.995: flags.append("frozen/robotic")
            if r["buzz"] > 0.95: flags.append("buzz")
            if r["hnr"] < 8: flags.append("noisy")
            if ch in "еёюя" and not 0.03 <= r["j"] <= 0.35: flags.append(f"j length {r['j']:.2f}")
            if flags: bad.append(f"{ch}: {', '.join(flags)}")
            print(f"{ch}  dur {r['dur']:.2f}  click {r['click']:.2f}  seam {r['seam']:.1f}  flat {r['flat']:.3f}  buzz {r['buzz']:.2f}  hnr {r['hnr']:.0f}"
                  + (f"  j {r['j']:.2f}s x{r['jrep']}" if ch in "еёюя" else "") + (f"   <-- {', '.join(flags)}" if flags else ""))
    i, y = res["и"], res["ы"]
    print(f"\nи vs ы   F1 {i['f1']:.0f} / {y['f1']:.0f}   F2 {i['f2']:.0f} / {y['f2']:.0f}   F2 contour и {res['и']['f2_track']}  ы {res['ы']['f2_track']}")
    if i["f2"] - y["f2"] < 500: bad.append("ы too close to и")
    print("FLAGGED: " + ("; ".join(bad) if bad else "none"))
    return 1 if bad else 0

if __name__ == "__main__":
    sys.exit(main())
