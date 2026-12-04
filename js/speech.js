/* Speaking and listening: browser text-to-speech for Russian, speech
   recognition for checking pronunciation, and a recorder fallback so learners
   can compare their own voice with the model. */
window.RU = window.RU || {};

RU.speech = (() => {
  const synth = window.speechSynthesis;
  let voice = null;
  let voicesChecked = false;
  const listeners = [];

  function pickVoice() {
    if (!synth) return;
    const voices = synth.getVoices();
    if (!voices.length) return;
    voicesChecked = true;
    const ru = voices.filter(v => /^ru/i.test(v.lang));
    const saved = RU.store?.state.settings.voice;
    voice = (saved && ru.find(v => v.name === saved)) || ru.find(v => /google/i.test(v.name)) || ru.find(v => /milena|yuri|irina|svetlana|dariya|natural/i.test(v.name)) || ru[0] || null;
    listeners.forEach(fn => fn());
  }
  if (synth) {
    pickVoice();
    synth.addEventListener?.("voiceschanged", pickVoice);
    setTimeout(() => { voicesChecked = true; pickVoice(); listeners.forEach(fn => fn()); }, 1500);
  }

  // Russian voices installed on this device, for the voice picker.
  const ruVoices = () => (synth ? synth.getVoices().filter(v => /^ru/i.test(v.lang)) : []);
  const voiceName = () => voice?.name || "";
  // Re-pick after the learner chooses a voice (no listeners fired, so the page stays put).
  const refreshVoice = () => {
    const l = listeners.splice(0);
    pickVoice();
    listeners.push(...l);
  };
  /* Pre-generated audio clips (audio/manifest.json maps a text to an mp3, see tools/make-audio.py).
     They sound much better than a device voice, so they win whenever one exists. */
  let clips = {};
  let clipCount = 0;
  let player = null;
  fetch("audio/manifest.json", { cache: "no-cache" }).then(r => (r.ok ? r.json() : {})).then(m => {
    clips = m || {};
    clipCount = Object.keys(clips).length;
    if (clipCount) { voicesChecked = true; listeners.forEach(fn => fn()); }
  }).catch(() => { /* no clips: the browser voice is used */ });

  /* Sustained vowels for the alphabet screens (audio/long-vowels.json, see tools/make-long-vowels.py). */
  let longClips = {};
  fetch("audio/long-vowels.json", { cache: "no-cache" }).then(r => (r.ok ? r.json() : {})).then(m => { longClips = m || {}; }).catch(() => {});

  const clean = text => RU.util.plain(text).replace(/[—–]/g, ",").trim();
  const hasClips = () => clipCount > 0;
  function stop() {
    synth?.cancel();
    if (player) { player.onended = player.onerror = null; player.pause(); player = null; }
  }

  const canSpeak = () => !!synth || clipCount > 0;
  const hasVoice = () => !!voice || clipCount > 0;
  const onVoices = fn => listeners.push(fn);

  function say(text, { rate, onend, long } = {}) {
    stop();
    // homographs (пла́чу / плачу́) have clips stored under the word WITH its stress mark
    const isLong = long && longClips[clean(text)];
    const file = isLong || clips[String(text).normalize("NFC").trim()] || clips[clean(text)];
    const wanted = rate ?? RU.store.state.settings.rate;
    if (file) {
      const a = player = new Audio("audio/" + file);
      a.playbackRate = isLong ? 1 : RU.util.clamp(wanted / 0.92, 0.5, 1.5);   // clips are recorded at about 0.92x
      a.onended = () => { player = null; onend?.(); };
      a.onerror = () => { player = null; speak(text, wanted, onend); };   // clip missing: use the device voice
      a.play().catch(() => { player = null; speak(text, wanted, onend); });
      return;
    }
    speak(text, wanted, onend);
  }

  function speak(text, rate, onend) {
    if (!synth) { onend?.(); return; }
    const u = new SpeechSynthesisUtterance(clean(text));
    u.lang = "ru-RU";
    if (voice) u.voice = voice;
    u.rate = rate;
    u.onend = () => onend?.();
    u.onerror = () => onend?.();
    synth.speak(u);
  }

  /* ---------------- recognition ---------------- */
  const Rec = window.SpeechRecognition || window.webkitSpeechRecognition;
  const canRecognize = () => !!Rec;

  function recognize({ onresult, onerror, onend }) {
    if (!Rec) { onerror?.("unsupported"); return null; }
    const r = new Rec();
    r.lang = "ru-RU";
    r.interimResults = false;
    r.maxAlternatives = 5;
    let got = false;
    r.onresult = e => {
      got = true;
      const alts = Array.from(e.results[0]).map(a => a.transcript);
      onresult?.(alts);
    };
    r.onerror = e => onerror?.(e.error);
    r.onend = () => { if (!got) onend?.(); };
    try { r.start(); } catch (e) { onerror?.("start"); }
    return r;
  }

  /* ---------------- recorder ---------------- */
  const canRecord = () => !!(navigator.mediaDevices?.getUserMedia && window.MediaRecorder);

  async function record(maxMs = 6000) {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const rec = new MediaRecorder(stream);
    const chunks = [];
    rec.ondataavailable = e => chunks.push(e.data);
    const done = new Promise(res => {
      rec.onstop = () => {
        stream.getTracks().forEach(t => t.stop());
        res(URL.createObjectURL(new Blob(chunks, { type: rec.mimeType || "audio/webm" })));
      };
    });
    rec.start();
    const timer = setTimeout(() => rec.state !== "inactive" && rec.stop(), maxMs);
    return { stop: () => { clearTimeout(timer); if (rec.state !== "inactive") rec.stop(); }, done };
  }

  return { say, stop, hasClips, ruVoices, voiceName, refreshVoice, canSpeak, hasVoice, onVoices, get checked() { return voicesChecked; }, canRecognize, recognize, canRecord, record };
})();
