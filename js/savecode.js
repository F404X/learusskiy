/* Save code: the whole learner profile as ONE integer, written in base 32.

   How it works
   - "Done" flags (one per lesson) use a superincreasing sequence w1=1, w2>w1, w3>w1+w2, ...
     Each weight is bigger than the sum of all the previous ones, so no weight is ever a sum of
     other weights (the list is sum-free in the strong sense) and any total decodes back to exactly
     one subset, greedily, from the largest weight down. The tightest such sequence is 1,2,4,8...
     so the flags cost one bit each, no more.
   - Everything else (scores, memory strength, letters, XP...) is quantised and packed into the same
     integer in mixed radix: n = n * radix + digit. Fields that stay zero for a beginner go first
     (the highest digits), so a short course history gives a short code.
   - The integer is written in base 32 (no I, L, O, U), a 2-character check value is appended and
     the result is grouped in blocks of five: "RU1-3K9TQ-...".

   The code is lossy on purpose. It restores progress, scores, letters, memory strength per lesson
   and settings. It does not carry free text (name, notebook, writing studio) or typing history;
   the JSON export remains the full backup. Lessons must only ever be appended to RU.lessons,
   otherwise old codes would point at the wrong lessons. */
window.RU = window.RU || {};

RU.savecode = (() => {
  const PREFIX = "RU1";
  const ALPHA = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
  const DAY = 864e5;
  const EPOCH = Date.UTC(2024, 0, 1);
  const CHECK = 1021n;                       // prime below 32^2
  const MODS = ["read", "listen", "write", "speak", "hand"];
  const GOALS = [5, 10, 20];
  const TRANSLIT = ["auto", "on", "off"];

  /* ---------- superincreasing sequence ---------- */

  function superincreasing(n) {
    const w = []; let sum = 0n;
    for (let i = 0; i < n; i++) { const x = sum + 1n; w.push(x); sum += x; }
    return w;
  }
  const flagsToNumber = (flags, w) => flags.reduce((a, f, i) => a + (f ? w[i] : 0n), 0n);
  function numberToFlags(total, w) {
    const flags = new Array(w.length).fill(false);
    for (let i = w.length - 1; i >= 0; i--) if (total >= w[i]) { flags[i] = true; total -= w[i]; }
    return flags;
  }

  /* ---------- mixed-radix packing ---------- */

  const packer = () => {
    let n = 0n;
    return {
      push(radix, v) { const r = BigInt(radix); v = BigInt(Math.max(0, Math.min(radix - 1, Math.round(v) || 0))); n = n * r + v; },
      pushBig(radix, v) { n = n * radix + (v < radix ? v : radix - 1n); },
      get n() { return n; }
    };
  };
  const unpacker = n => ({
    pop(radix) { const r = BigInt(radix); const v = n % r; n /= r; return Number(v); },
    popBig(radix) { const v = n % radix; n /= radix; return v; }
  });

  /* ---------- base 32 + check ---------- */

  const toBase32 = n => { if (n === 0n) return "0"; let s = ""; while (n > 0n) { s = ALPHA[Number(n % 32n)] + s; n /= 32n; } return s; };
  const fromBase32 = s => { let n = 0n; for (const c of s) n = n * 32n + BigInt(ALPHA.indexOf(c)); return n; };
  const checkOf = n => { const c = Number(n % CHECK); return ALPHA[c >> 5] + ALPHA[c & 31]; };

  function normalise(text) {
    let s = String(text || "").toUpperCase().replace(/[\s\-_.]/g, "");
    if (s.startsWith(PREFIX)) s = s.slice(PREFIX.length);
    return s.replace(/O/g, "0").replace(/[IL]/g, "1").replace(/U/g, "V");
  }

  /* ---------- fields ---------- */

  const dayNo = str => {
    const m = /^(\d+)-(\d+)-(\d+)$/.exec(str || "");
    return m ? Math.max(1, Math.round((Date.UTC(+m[1], +m[2] - 1, +m[3]) - EPOCH) / DAY) + 1) : 0;
  };
  const dayStr = no => { if (!no) return ""; const d = new Date(EPOCH + (no - 1) * DAY); return `${d.getUTCFullYear()}-${d.getUTCMonth() + 1}-${d.getUTCDate()}`; };

  const letterDigit = v => {
    if (!v || !v.n) return 0;
    const nb = v.n < 4 ? 0 : v.n < 10 ? 1 : 2;
    return 1 + nb * 4 + Math.round((v.c / v.n) * 3);
  };
  const letterFromDigit = d => {
    if (!d) return null;
    const nb = Math.floor((d - 1) / 4), ab = (d - 1) % 4, n = [3, 6, 12][nb];
    return { c: Math.round((ab / 3) * n), n };
  };

  // 0..7: how well the items of a lesson are known (the same measure the store uses).
  const masteryDigit = (S, lesson) => Math.round(S.lessonMastery(lesson) * 7);

  function restoreItems(state, lesson, digit, S) {
    if (!digit) return;
    // Pick the (reps, ok) out of four tries whose strength (0.15*ok + 0.1*reps) is closest to the stored one,
    // so that re-encoding a restored profile gives the same digit again.
    const s = digit / 7;
    let reps = 0, ok = 0, best = 9;
    for (let r = 0; r <= 4; r++) for (let o = r; o <= 4; o++) {
      const err = Math.abs(0.15 * o + 0.1 * r - s);
      if (err < best - 1e-9) { best = err; reps = r; ok = o; }
    }
    if (!reps && !ok) return;
    let interval = 0;
    for (let r = 1; r <= reps; r++) interval = r === 1 ? 1 : r === 2 ? 3 : Math.round(interval * 2.5);
    for (const key of S.itemKeys(lesson)) {
      state.items[key] = { ef: 2.5, int: interval, due: Date.now() + interval * DAY, reps, lapses: 0, ok, n: 4 };
    }
  }

  /* ---------- encode ---------- */

  // Push order (high digits first). decode() pops in exactly the opposite order.
  function encode(state, S) {
    const L = RU.lessons, P = packer();
    for (let i = RU.letters.length - 1; i >= 0; i--) P.push(13, letterDigit(state.letters[RU.letters[i].up]));
    for (const m of [...MODS].reverse()) {
      const v = state.mod[m];
      P.push(256, v.n); P.push(121, v.rt / 250); P.push(64, v.acc * 63);
    }
    P.push(2, state.settings.phonetic ? 1 : 0);
    P.push(2, state.settings.autoplay ? 1 : 0);
    P.push(3, Math.max(0, TRANSLIT.indexOf(state.settings.translit)));
    P.push(16384, dayNo(state.streak.last));
    P.push(1024, state.streak.days);
    P.push(1 << 22, state.xp);
    P.push(64, state.unlocked);
    P.push(4, Math.max(0, GOALS.indexOf(state.goal)));
    P.push(2, state.onboarded ? 1 : 0);
    P.push(2, state.lang === "pt" ? 1 : 0);
    // Per-lesson details exist only for finished lessons (last to first): best score 60..100% and memory strength.
    const done = L.map(l => !!state.lessons[l.id]?.done);
    for (let i = L.length - 1; i >= 0; i--) if (done[i]) {
      P.push(5, ((state.lessons[L[i].id].best || 0.6) - 0.6) * 10);
      P.push(8, masteryDigit(S, L[i]));
    }
    // Which lessons are finished: a subset sum over a superincreasing sequence.
    P.pushBig(2n ** BigInt(L.length), flagsToNumber(done, superincreasing(L.length)));
    P.push(256, L.length);                   // layout: how many lessons this code knows about
    const n = P.n;
    return PREFIX + "-" + (toBase32(n) + checkOf(n)).replace(/(.{5})(?=.)/g, "$1-");
  }

  /* ---------- decode ---------- */

  // Returns { ok:true, data } or { ok:false, error }. `data` holds progress fields only.
  function decode(text) {
    const s = normalise(text);
    if (s.length < 4 || [...s].some(c => !ALPHA.includes(c))) return { ok: false, error: "format" };
    const n = fromBase32(s.slice(0, -2));
    if (checkOf(n) !== s.slice(-2)) return { ok: false, error: "check" };
    const U = unpacker(n), d = {};
    const N = U.pop(256);
    if (!N) return { ok: false, error: "format" };      // an all-zero number is not a save
    const flags = numberToFlags(U.popBig(2n ** BigInt(N)), superincreasing(N));
    d.lessons = flags.map(done => {
      if (!done) return { done: false, best: 0, mastery: 0 };
      const mastery = U.pop(8), best = 0.6 + U.pop(5) / 10;
      return { done: true, best, mastery };
    });
    d.lang = U.pop(2) ? "pt" : "en";
    d.onboarded = !!U.pop(2);
    d.goal = GOALS[U.pop(4)] || 10;
    d.unlocked = U.pop(64);
    d.xp = U.pop(1 << 22);
    d.streakDays = U.pop(1024);
    d.streakLast = dayStr(U.pop(16384));
    d.translit = TRANSLIT[U.pop(3)] || "auto";
    d.autoplay = !!U.pop(2);
    d.phonetic = !!U.pop(2);
    d.mod = {};
    for (const m of MODS) { const acc = U.pop(64) / 63, rt = U.pop(121) * 250, cnt = U.pop(256); d.mod[m] = { acc, rt, n: cnt }; }
    d.letters = RU.letters.map(() => letterFromDigit(U.pop(13)));
    return { ok: true, data: d };
  }

  // Overlay decoded progress on a state object, keeping its free text (name, notebook, studio, typing).
  function apply(state, d, S) {
    const L = RU.lessons;
    Object.assign(state, { lang: d.lang, onboarded: d.onboarded, goal: d.goal, unlocked: d.unlocked, xp: d.xp });
    state.streak = { days: d.streakDays, last: d.streakLast };
    Object.assign(state.settings, { translit: d.translit, autoplay: d.autoplay, phonetic: d.phonetic });
    for (const m of MODS) state.mod[m] = d.mod[m];
    state.letters = {};
    RU.letters.forEach((l, i) => { if (d.letters[i]) state.letters[l.up] = d.letters[i]; });
    state.lessons = {}; state.items = {}; state.history = [];
    d.lessons.slice(0, L.length).forEach((rec, i) => {
      if (!rec.done) return;
      state.lessons[L[i].id] = { best: rec.best, last: rec.best, attempts: 1, done: true, at: 0, restored: true };
      restoreItems(state, L[i], rec.mastery, S);
    });
    return state;
  }

  // Short human summary, so a restore can be confirmed before it replaces anything.
  function summary(d) {
    return { lessonsDone: d.lessons.filter(l => l.done).length, lessonsTotal: d.lessons.length, xp: d.xp, streak: d.streakDays };
  }

  return { encode, decode, apply, summary, superincreasing, flagsToNumber, numberToFlags, _internal: { normalise, toBase32, fromBase32, checkOf, packer, unpacker, restoreItems, letterFromDigit, MODS, TRANSLIT, GOALS, dayStr } };
})();
