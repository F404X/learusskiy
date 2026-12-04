/* Learner state and the adaptive model.

   The model tracks five ways of learning ("modalities"):
     read   - recognising written Russian (multiple choice, matching)
     listen - understanding audio
     write  - producing Russian by typing
     speak  - saying words aloud
     hand   - drawing letters by hand
   For each it keeps an exponential moving average of accuracy and response
   time. Together with a spaced-repetition schedule per item and the score
   history, it decides how sessions are built and what to recommend next. */
window.RU = window.RU || {};

RU.store = (() => {
  const KEY = "learusskiy:v1";
  const MODS = ["read", "listen", "write", "speak", "hand"];
  const DAY = 864e5;

  const fresh = () => ({
    v: 1,
    lang: (navigator.language || "en").toLowerCase().startsWith("pt") ? "pt" : "en",
    onboarded: false,
    name: "",
    goal: 10,
    unlocked: 0,           // index of the furthest lesson unlocked by placement / test-out
    mod: Object.fromEntries(MODS.map(m => [m, { acc: 0.6, rt: 6000, n: 0 }])),
    letters: {},           // letter -> { c, n }
    lessons: {},           // id -> { best, last, attempts, done, at }
    items: {},             // key -> { ef, int, due, reps, lapses, ok, n }
    history: [],           // { t, id, score, ms, n }
    notebook: [],          // { id, text, t }
    studio: { text: "", best: 0, done: false, sr: [false, false, false, false], selfReviewed: 0 },
    typing: {
      cfg: { mode: "time", amount: 30, src: "words", meaning: true, osk: null },
      best: {},            // "time-30-words" -> { wpm, acc, t }
      runs: [],            // { t, wpm, raw, acc, mode, amount, src }
      keys: {}             // letter -> { n, e, ms } across all tests
    },
    xp: 0,
    streak: { days: 0, last: "" },
    days: {},              // date -> xp earned that day
    settings: { translit: "auto", voice: "", rate: 0.9, phonetic: false, autoplay: true }
  });

  let state = fresh();
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const saved = JSON.parse(raw);
      state = Object.assign(fresh(), saved);
      state.mod = Object.assign(fresh().mod, saved.mod);
      state.settings = Object.assign(fresh().settings, saved.settings);
      state.studio = Object.assign(fresh().studio, saved.studio);
      state.typing = Object.assign(fresh().typing, saved.typing);
      state.typing.cfg = Object.assign(fresh().typing.cfg, saved.typing?.cfg);
    }
  } catch { /* Storage can be unavailable; the app still works for this visit. */ }

  const save = () => {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* ignore */ }
    RU.backup?.touch();
  };

  const reset = () => {
    const lang = state.lang;
    state = fresh();
    state.lang = lang;
    save();
    RU.backup?.wipe();
  };

  /* ---------------- save code ---------------- */

  const exportCode = () => RU.savecode.encode(state, api);
  const previewCode = text => { const r = RU.savecode.decode(text); return r.ok ? { ok: true, data: r.data, summary: RU.savecode.summary(r.data) } : r; };
  // Replace the progress in `state` with the one in a code; free text (name, notebook, studio, typing) stays.
  function importCode(text) {
    const r = RU.savecode.decode(text);
    if (!r.ok) return r;
    RU.savecode.apply(state, r.data, api);
    save();
    return { ok: true, summary: RU.savecode.summary(r.data) };
  }
  // Replace everything with a full JSON backup (export file, or a mirror kept by RU.backup).
  function importState(obj) {
    if (!obj || obj.v !== 1) return false;
    state = Object.assign(fresh(), obj);
    state.mod = Object.assign(fresh().mod, obj.mod);
    state.settings = Object.assign(fresh().settings, obj.settings);
    state.studio = Object.assign(fresh().studio, obj.studio);
    state.typing = Object.assign(fresh().typing, obj.typing);
    state.typing.cfg = Object.assign(fresh().typing.cfg, obj.typing?.cfg);
    save();
    return true;
  }

  /* ---------------- answers & spaced repetition ---------------- */

  function recordAnswer({ mod, correct, ms = 5000, key, letter, weight = 1 }) {
    if (mod && state.mod[mod]) {
      const m = state.mod[mod];
      const a = 0.14 * weight;
      m.acc = m.acc * (1 - a) + (correct ? 1 : 0) * a;
      m.rt = m.rt * 0.85 + Math.min(ms, 30000) * 0.15;
      m.n++;
    }
    if (letter) {
      const l = state.letters[letter] || (state.letters[letter] = { c: 0, n: 0 });
      l.n++;
      if (correct) l.c++;
    }
    if (key) schedule(key, correct, ms);
    if (correct) addXp(2);
    save();
  }

  // SM-2-style scheduling, with "quick and correct" counting as an easy recall.
  function schedule(key, correct, ms) {
    const it = state.items[key] || (state.items[key] = { ef: 2.5, int: 0, due: 0, reps: 0, lapses: 0, ok: 0, n: 0 });
    const q = correct ? (ms < 3500 ? 5 : ms < 9000 ? 4 : 3) : 1;
    it.n++;
    if (correct) {
      it.ok++;
      it.reps++;
      it.int = it.reps === 1 ? 1 : it.reps === 2 ? 3 : Math.round(it.int * it.ef);
    } else {
      it.reps = 0;
      it.lapses++;
      it.int = 0;
    }
    it.ef = Math.max(1.3, it.ef + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02)));
    it.due = Date.now() + (it.int ? it.int * DAY : 10 * 60 * 1000);
  }

  // 0..1: how well an item is known.
  const strength = key => {
    const it = state.items[key];
    if (!it || !it.n) return 0;
    const acc = it.ok / it.n;
    return Math.min(1, acc * 0.6 + Math.min(it.reps, 4) / 4 * 0.4);
  };

  const dueKeys = () => {
    const now = Date.now();
    return Object.entries(state.items).filter(([k, it]) => it.due <= now && !k.startsWith("l:")).map(([k]) => k);
  };

  /* ---------------- XP, streak ---------------- */

  function addXp(n) {
    state.xp += n;
    const d = RU.util.today();
    state.days[d] = (state.days[d] || 0) + n;
    if (state.streak.last !== d) {
      const y = new Date(Date.now() - DAY);
      const yd = `${y.getFullYear()}-${y.getMonth() + 1}-${y.getDate()}`;
      state.streak.days = state.streak.last === yd ? state.streak.days + 1 : 1;
      state.streak.last = d;
    }
  }

  /* ---------------- lessons ---------------- */

  const lessonIndex = id => RU.lessons.findIndex(l => l.id === id);

  function lessonStatus(id) {
    const i = lessonIndex(id);
    const rec = state.lessons[id];
    if (rec?.done) return "done";
    if (i === 0 || i <= state.unlocked) return "open";
    const prev = RU.lessons[i - 1];
    return state.lessons[prev.id]?.done ? "open" : "locked";
  }

  function finishLesson(id, score, ms, n) {
    const rec = state.lessons[id] || (state.lessons[id] = { best: 0, last: 0, attempts: 0, done: false, at: 0 });
    rec.attempts++;
    rec.last = score;
    rec.best = Math.max(rec.best, score);
    rec.at = Date.now();
    const passed = score >= 0.6;
    if (passed) rec.done = true;
    state.history.push({ t: Date.now(), id, score, ms, n });
    if (state.history.length > 300) state.history.shift();
    addXp(Math.round(20 + score * 30));
    save();
    return passed;
  }

  function unlockThrough(index) {
    state.unlocked = Math.max(state.unlocked, index);
    save();
  }

  const lessonMastery = lesson => {
    const keys = itemKeys(lesson);
    if (!keys.length) return state.lessons[lesson.id]?.best || 0;
    return keys.reduce((a, k) => a + strength(k), 0) / keys.length;
  };

  function itemKeys(lesson) {
    if (lesson.kind === "alphabet") {
      return RU.letters.filter(l => l.group === lesson.group).map(l => "l:" + l.up);
    }
    return [
      ...(lesson.vocab || []).map((_, i) => `v:${lesson.id}:${i}`),
      ...(lesson.sentences || []).map((_, i) => `s:${lesson.id}:${i}`),
      ...(lesson.drills || []).map((_, i) => `d:${lesson.id}:${i}`)
    ];
  }

  /* ---------------- the learner profile ---------------- */

  function profile() {
    const ranked = MODS
      .filter(m => m !== "hand" || state.mod.hand.n > 0)
      .map(m => ({ m, ...state.mod[m] }))
      .sort((a, b) => b.acc - a.acc);
    const recent = state.history.slice(-6);
    const avg = recent.length ? recent.reduce((a, h) => a + h.score, 0) / recent.length : null;
    const msPer = recent.length ? recent.reduce((a, h) => a + h.ms / Math.max(1, h.n), 0) / recent.length : null;
    let pace = "steady";
    if (avg !== null && recent.length >= 2) {
      if (avg >= 0.88 && msPer < 7000) pace = "fast";
      else if (avg < 0.7) pace = "careful";
    }
    const enough = ranked.filter(r => r.n >= 4);
    const best = enough.length ? enough[0].m : null;
    const weakest = enough.length > 1 ? enough[enough.length - 1].m : null;
    return { ranked, best, weakest, pace, avg, msPer };
  }

  const alphabetDone = () => RU.lessons.filter(l => l.kind === "alphabet").every(l => lessonStatus(l.id) === "done" || lessonIndex(l.id) < state.unlocked);

  // Transliteration hints fade out once the learner can read Cyrillic.
  function showTranslit() {
    const s = state.settings.translit;
    if (s === "on") return true;
    if (s === "off") return false;
    if (!alphabetDone()) return true;
    return state.mod.read.n < 25 || state.mod.read.acc < 0.78;
  }

  /* ---------------- typing ---------------- */

  // The typing test opens up in the learning path once the alphabet is known.
  function typingReady() {
    if (!alphabetDone()) return false;
    const ls = Object.values(state.letters);
    const n = ls.reduce((a, v) => a + v.n, 0);
    const c = ls.reduce((a, v) => a + v.c, 0);
    return n < 20 || c / n >= 0.7;
  }

  // Letters that cause errors or take noticeably longer than the rest.
  function typingWeak() {
    const entries = Object.entries(state.typing.keys).filter(([, v]) => v.n >= 6);
    if (entries.length < 5) return [];
    const avg = entries.reduce((a, [, v]) => a + v.ms / v.n, 0) / entries.length || 1;
    return entries
      .map(([ch, v]) => ({ ch, n: v.n, err: v.e, score: (v.e / v.n) * 3 + Math.max(0, v.ms / v.n / avg - 1) * 0.6 }))
      .filter(x => x.score > 0.35 && x.err >= 2)
      .sort((a, b) => b.score - a.score)
      .slice(0, 6);
  }

  // Store one finished test. Returns whether it is a new personal best.
  function recordTyping(run, letters) {
    const ty = state.typing;
    const key = `${run.mode}-${run.amount}-${run.src}`;
    const prev = ty.best[key];
    const isBest = !prev || run.wpm > prev.wpm;
    if (isBest) ty.best[key] = { wpm: run.wpm, acc: run.acc, t: Date.now() };
    ty.runs.push({ t: Date.now(), wpm: run.wpm, raw: run.raw, acc: run.acc, mode: run.mode, amount: run.amount, src: run.src });
    if (ty.runs.length > 40) ty.runs.shift();
    for (const [ch, v] of Object.entries(letters)) {
      const k = ty.keys[ch] || (ty.keys[ch] = { n: 0, e: 0, ms: 0 });
      k.n += v.n; k.e += v.e; k.ms += v.ms;
      if (k.n > 150) { k.n *= 0.5; k.e *= 0.5; k.ms *= 0.5; }   // keep it recent
    }
    // Typing feeds the "write" side of the learner model without touching response times.
    const m = state.mod.write;
    m.acc = m.acc * 0.88 + run.acc * 0.12;
    m.n++;
    addXp(Math.max(3, Math.min(25, Math.round(run.wpm / 3))));
    save();
    return { isBest, prev };
  }

  const troubleLetters = () => Object.entries(state.letters)
    .filter(([, v]) => v.n >= 2 && v.c / v.n < 0.7)
    .sort((a, b) => a[1].c / a[1].n - b[1].c / b[1].n)
    .map(([k]) => k);

  /* ---------------- recommendations ---------------- */

  function nextLesson() {
    return RU.lessons.find(l => lessonStatus(l.id) === "open") || null;
  }

  function weakLesson() {
    const done = RU.lessons.filter(l => state.lessons[l.id]?.done && l.kind !== "alphabet");
    let worst = null, wm = 1;
    for (const l of done) {
      const m = lessonMastery(l);
      if (m < wm) { wm = m; worst = l; }
    }
    return wm < 0.55 ? worst : null;
  }

  function recommendations() {
    const p = profile();
    const recs = [];
    const next = nextLesson();
    const due = dueKeys().length;
    const lastScore = state.history.at(-1)?.score;

    if (lastScore !== undefined && lastScore < 0.65 && state.history.at(-1)) {
      const l = RU.lessons.find(x => x.id === state.history.at(-1).id);
      if (l) recs.push({ kind: "retry", lesson: l, priority: 95 });
    }
    if (due >= 8) recs.push({ kind: "review", count: due, priority: 90 });
    if (next) recs.push({ kind: "next", lesson: next, priority: 80 });
    if (p.pace === "fast" && next) {
      const i = lessonIndex(next.id);
      const after = RU.lessons[i + 1];
      if (after && lessonStatus(after.id) === "locked") recs.push({ kind: "testout", lesson: after, priority: 70 });
    }
    const trouble = troubleLetters();
    if (trouble.length) recs.push({ kind: "letters", letters: trouble.slice(0, 6), priority: 75 });
    const weak = weakLesson();
    if (weak) recs.push({ kind: "weak", lesson: weak, priority: 65 });
    if (p.weakest && state.mod[p.weakest].acc < 0.65) recs.push({ kind: "modality", mod: p.weakest, priority: 60 });
    if (typingReady()) {
      const ty = state.typing, weakT = typingWeak();
      if (!ty.runs.length) recs.push({ kind: "typing", priority: 58 });
      else if (weakT.length) recs.push({ kind: "typeFocus", letters: weakT.slice(0, 5).map(w => w.ch), priority: 57 });
      else if (Date.now() - ty.runs.at(-1).t > 3 * DAY) recs.push({ kind: "typing", priority: 44 });
    }
    if (due > 0 && due < 8) recs.push({ kind: "review", count: due, priority: 55 });

    const doneCount = RU.lessons.filter(l => state.lessons[l.id]?.done && l.kind !== "alphabet").length;
    if (doneCount >= 3 && state.notebook.length < Math.floor(doneCount / 2)) recs.push({ kind: "notebook", priority: 50 });
    if (doneCount >= 6 && state.mod.speak.n < 10) recs.push({ kind: "speak", priority: 48 });
    if (doneCount >= 12 && !state.studio.done) recs.push({ kind: "studio", priority: 45 });

    // Keep one of each kind, highest priority first.
    const seen = new Set();
    return recs.sort((a, b) => b.priority - a.priority).filter(r => !seen.has(r.kind) && seen.add(r.kind));
  }

  /* How a practice session should be built, given the profile. */
  function sessionPlan(lesson) {
    const p = profile();
    const mastery = lesson ? lessonMastery(lesson) : 0.5;
    let length = p.pace === "fast" ? 10 : p.pace === "careful" ? 14 : 12;
    let production = 0.3 + mastery * 0.4 + (p.pace === "fast" ? 0.15 : p.pace === "careful" ? -0.1 : 0);
    production = RU.util.clamp(production, 0.15, 0.85);
    const weights = { read: 1, listen: 1, write: 1, speak: 0.7, hand: 1 };
    if (p.best) weights[p.best] += 1.1;            // lean into how they learn best
    if (p.weakest) weights[p.weakest] += 0.4;      // but keep training the weak spot
    return { length, production, weights, pace: p.pace, best: p.best, weakest: p.weakest };
  }

  const api = {
    get state() { return state; },
    MODS, save, reset, exportCode, previewCode, importCode, importState, recordAnswer, strength, dueKeys, addXp,
    lessonStatus, finishLesson, unlockThrough, lessonMastery, lessonIndex, itemKeys,
    profile, showTranslit, typingReady, typingWeak, recordTyping, troubleLetters, recommendations, sessionPlan, nextLesson, alphabetDone
  };
  return api;
})();
