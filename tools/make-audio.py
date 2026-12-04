#!/usr/bin/env python3
"""Generate natural-sounding audio for every Russian text on the site.

    pip install edge-tts
    python tools/make-audio.py            # makes audio/*.mp3 and audio/manifest.json
    git add audio && git commit -m "Add audio" && git push

It only generates clips that do not exist yet, so it is safe to run again after
adding lessons. The site plays a clip when one exists and falls back to the
browser voice otherwise.

Voices: ru-RU-SvetlanaNeural (female, default) or ru-RU-DmitryNeural (male).
Uses Microsoft Edge's online text-to-speech through the edge-tts package, which
is an unofficial client: fine for a personal learning site, but check the terms
if you plan a commercial product.
"""
import argparse, asyncio, hashlib, json, subprocess, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "audio"

def clip_name(text: str) -> str:
    # Vowel letters were regenerated: a new file name beats browsers' cached old clip. (Long versions: tools/make-long-vowels.py)
    salt = "|v7" if text.lower() in VOWELS else ""
    return hashlib.sha1((text + salt).encode("utf-8")).hexdigest()[:12] + ".mp3"

# A bare vowel letter is read too short (and "о" like "а"): stress it explicitly and slow it down.
# У is the exception: "ууу" sounded best to a native speaker.
VOWELS = set("аеёиоуыэюя")
def spoken(text: str) -> str:
    if text.lower() == "у":
        return "ууу"
    return text + "́" if text.lower() in VOWELS else text
def rate_for(text: str, rate: str) -> str:
    return "-20%" if text.lower() in VOWELS else rate

async def main(voice: str, rate: str, workers: int) -> int:
    try:
        import edge_tts
    except ImportError:
        sys.exit("Install the generator first:  pip install edge-tts")
    texts = json.loads(subprocess.check_output(["node", str(ROOT / "tools" / "collect-texts.js")]))
    OUT.mkdir(exist_ok=True)
    manifest_path = OUT / "manifest.json"
    manifest = json.loads(manifest_path.read_text("utf-8")) if manifest_path.exists() else {}
    todo = [t for t in texts if not (OUT / clip_name(t)).exists()]
    print(f"{len(texts)} texts, {len(todo)} to generate with {voice}")
    sem = asyncio.Semaphore(workers)
    failed = []

    async def one(i: int, text: str):
        async with sem:
            for attempt in range(3):
                try:
                    tmp = OUT / (clip_name(text) + ".part")
                    await edge_tts.Communicate(spoken(text), voice, rate=rate_for(text, rate)).save(str(tmp))
                    if tmp.stat().st_size < 500:
                        raise RuntimeError("empty audio")
                    tmp.rename(OUT / clip_name(text))
                    print(f"[{i + 1}/{len(todo)}] {text[:50]}")
                    return
                except Exception as e:  # network hiccups: retry
                    await asyncio.sleep(1.5 * (attempt + 1))
                    err = e
            failed.append((text, str(err)))
            print(f"FAILED: {text[:50]}  ({err})")

    await asyncio.gather(*(one(i, t) for i, t in enumerate(todo)))
    for t in texts:
        if (OUT / clip_name(t)).exists():
            manifest[t] = clip_name(t)
    manifest_path.write_text(json.dumps(dict(sorted(manifest.items())), ensure_ascii=False, indent=0), "utf-8")
    size = sum(f.stat().st_size for f in OUT.glob("*.mp3")) / 1e6
    print(f"done: {len(manifest)} clips in the manifest, {size:.1f} MB, {len(failed)} failed")
    return 1 if failed else 0

if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--voice", default="ru-RU-SvetlanaNeural")
    ap.add_argument("--rate", default="-8%", help="speaking speed, e.g. -10%% for slower")
    ap.add_argument("--workers", type=int, default=4)
    a = ap.parse_args()
    sys.exit(asyncio.run(main(a.voice, a.rate, a.workers)))
