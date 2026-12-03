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
  const canSpeak = () => !!synth;
  const hasVoice = () => !!voice;
  const onVoices = fn => listeners.push(fn);

  function say(text, { rate, onend } = {}) {
    if (!synth) { onend?.(); return; }
    synth.cancel();
    const u = new SpeechSynthesisUtterance(RU.util.plain(text).replace(/[—–]/g, ","));
    u.lang = "ru-RU";
    if (voice) u.voice = voice;
    u.rate = rate ?? RU.store.state.settings.rate;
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

  return { say, ruVoices, voiceName, refreshVoice, canSpeak, hasVoice, onVoices, get checked() { return voicesChecked; }, canRecognize, recognize, canRecord, record };
})();
