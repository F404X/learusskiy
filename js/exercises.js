/* Exercise engine: builds adaptive practice sessions and runs them. */
window.RU = window.RU || {};

RU.ex = (() => {
  const U = RU.util;
  const W = RU.widgets;
  const S = RU.store;
  const t = k => RU.t(k);
  const L = () => S.state.lang;
  const mean = arr => arr[L() === "pt" ? 2 : 1];

  /* ---------------- display helpers ---------------- */
  const tr = s => S.showTranslit() ? `<span class="translit">${U.esc(U.translit(U.plain(s), L()))}</span>` : "";
  const ruBlock = (s, big = false) => `<span class="ru ${big ? "ru--big" : ""}">${U.stressHtml(s)}</span>${tr(s)}`;
  const audioOk = () => RU.speech.canSpeak() && (RU.speech.hasVoice() || !RU.speech.checked);

  /* ---------------- resolving items ---------------- */
  function item(key) {
    const [kind, id, idx] = key.split(":");
    if (kind === "l") return { kind, letter: RU.letters.find(l => l.up === id) };
    const lesson = RU.lessons.find(l => l.id === id);
    if (!lesson) return null;
    const src = { v: lesson.vocab, s: lesson.sentences, d: lesson.drills }[kind];
    if (!src || !src[+idx]) return null;
    return { kind, lesson, i: +idx, data: src[+idx] };
  }

  /* ---------------- choosing a modality ---------------- */
  function chooseMod(plan, allowed, session) {
    const avail = allowed.filter(m =>
      !(m === "listen" && (!audioOk() || session.noListen)) &&
      !(m === "speak" && (session.noSpeak || !RU.speech.canSpeak() && !RU.speech.canRecognize())));
    if (!avail.length) return "read";
    const total = avail.reduce((a, m) => a + (plan.weights[m] || 1), 0);
    let r = Math.random() * total;
    for (const m of avail) { r -= plan.weights[m] || 1; if (r <= 0) return m; }
    return avail[0];
  }

  /* ---------------- exercise generators ---------------- */
  function distract(pool, correct, n = 3) {
    const uniq = [...new Set(pool.filter(x => U.norm(x) !== U.norm(correct)))];
    return U.sample(uniq, n);
  }
  const allVocab = () => RU.lessons.flatMap(l => l.vocab || []);

  function genVocab(key, mod, prod) {
    const it = item(key); const w = it.data; const lesson = it.lesson;
    const pool = (lesson.vocab.length >= 5 ? lesson.vocab : lesson.vocab.concat(allVocab().slice(0, 40)));
    const m = mean(w);
    if (mod === "speak") return { type: "speak", mod, key, text: w[0], meaning: m };
    if (mod === "listen") {
      if (prod) return { type: "type", mod, key, say: w[0], prompt: `<p class="ex__q">${t("typeWhatYouHear")}</p>`, answer: w[0], meaning: m };
      const opts = U.shuffle([w, ...U.sample(pool.filter(x => x !== w), 3)]);
      return { type: "mc", mod, key, say: w[0], prompt: `<p class="ex__q">${t("whatDidYouHear")}</p>`, options: opts.map(o => ({ html: mean(o), v: o[0] })), answer: w[0], reveal: w[0], meaning: m };
    }
    if (prod || mod === "write") return { type: "type", mod: "write", key, prompt: `<p class="ex__q">${t("writeInRussian")}</p><p class="ex__meaning">${U.esc(m)}</p>`, answer: w[0], meaning: m, sayAfter: w[0] };
    if (Math.random() < 0.5) {
      const opts = U.shuffle([w, ...U.sample(pool.filter(x => x !== w), 3)]);
      return { type: "mc", mod: "read", key, prompt: `<p class="ex__q">${t("whatDoesItMean")}</p><div class="ex__ru">${ruBlock(w[0], true)}</div>`, options: opts.map(o => ({ html: U.esc(mean(o)), v: o[0] })), answer: w[0], reveal: w[0], meaning: m };
    }
    const opts = U.shuffle([w, ...U.sample(pool.filter(x => x !== w), 3)]);
    return { type: "mc", mod: "read", key, prompt: `<p class="ex__q">${t("chooseRussian")}</p><p class="ex__meaning">${U.esc(m)}</p>`, options: opts.map(o => ({ html: ruBlock(o[0]), v: o[0] })), answer: w[0], reveal: w[0], meaning: m };
  }

  function genSentence(key, mod, prod) {
    const it = item(key); const s = it.data; const lesson = it.lesson;
    const m = mean(s);
    const words = U.plain(s[0]).replace(/[—–]/g, " ").split(/\s+/).filter(Boolean);
    const tiles = () => U.shuffle(words.concat(distract(allVocab().map(v => U.plain(v[0])).filter(x => !x.includes(" ")), "", words.length > 6 ? 1 : 2)));
    if (mod === "speak") return { type: "speak", mod, key, text: s[0], meaning: m };
    if (mod === "listen") {
      if (prod && words.length <= 7) return { type: "type", mod, key, say: s[0], prompt: `<p class="ex__q">${t("typeWhatYouHear")}</p>`, answer: s[0], meaning: m, long: true };
      if (prod) return { type: "build", mod, key, say: s[0], prompt: `<p class="ex__q">${t("buildWhatYouHear")}</p>`, tiles: tiles(), answer: s[0], meaning: m };
      const others = lesson.sentences.filter(x => x !== s);
      const opts = U.shuffle([s, ...U.sample(others, Math.min(2, others.length))]);
      return { type: "mc", mod, key, say: s[0], prompt: `<p class="ex__q">${t("whatDidYouHear")}</p>`, options: opts.map(o => ({ html: U.esc(mean(o)), v: o[0] })), answer: s[0], reveal: s[0], meaning: m };
    }
    if (prod || mod === "write") return { type: "build", mod: "write", key, prompt: `<p class="ex__q">${t("translate")}</p><p class="ex__meaning">${U.esc(m)}</p>`, tiles: tiles(), answer: s[0], meaning: m, sayAfter: s[0] };
    const others = lesson.sentences.filter(x => x !== s);
    const opts = U.shuffle([s, ...U.sample(others, Math.min(2, others.length))]);
    return { type: "mc", mod: "read", key, prompt: `<p class="ex__q">${t("whatDoesItMean")}</p><div class="ex__ru">${ruBlock(s[0])}</div>`, options: opts.map(o => ({ html: U.esc(mean(o)), v: o[0] })), answer: s[0], reveal: s[0], meaning: m, sayAfter: s[0] };
  }

  function genDrill(key, prod) {
    const it = item(key); const [q, a, wrong, hEn, hPt] = it.data;
    const hint = L() === "pt" ? hPt : hEn;
    const full = q.replace(/\s*\([^)]*[A-Za-z]{3,}[^)]*\)\s*/g, " ").trim().replace("___", a);   // spoken text: no English clue
    const shown = L() === "pt" && RU.promptPt?.[q] || q;
    const qHtml = U.stressHtml(shown).replace("___", '<span class="gap">___</span>');
    const base = { key, answer: a, hint, full, meaning: hint };
    if (prod) return { ...base, type: "type", mod: "write", prompt: `<p class="ex__q">${t("fillGap")}</p><p class="ex__drill">${qHtml}</p><p class="ex__hint">${U.esc(hint)}</p>`, sayAfter: full };
    const opts = U.shuffle([a, ...wrong]);
    return { ...base, type: "mc", mod: "read", prompt: `<p class="ex__q">${t("fillGap")}</p><p class="ex__drill">${qHtml}</p><p class="ex__hint">${U.esc(hint)}</p>`, options: opts.map(o => ({ html: ruBlock(o), v: o })), reveal: full, sayAfter: full };
  }

  function genMatch(keys) {
    const pairs = keys.map(k => { const it = item(k); return [it.data[0], mean(it.data), k]; });
    return { type: "match", mod: "read", pairs };
  }

  /* Letters */
  // The sound note may say "looks like C, but it is S!", which gives the answer away in a quiz.
  function soundHint(letter, lang) {
    const parts = letter.sound[lang].split(/(?<=[.!])\s+/).filter(p => !/\b(looks? like|parece)\b/i.test(p));
    return parts.join(" ") || letter.sound[lang];
  }
  function knownLetters(uptoGroup) { return RU.letters.filter(l => l.group <= uptoGroup); }
  function genLetter(letter, mod, prod, group) {
    const key = "l:" + letter.up;
    const peers = knownLetters(Math.max(group, 1)).filter(l => l !== letter);
    const lang = L();
    if (mod === "hand") return { type: "trace", mod, key, letter: letter.up, text: Math.random() < 0.5 ? letter.low : letter.up, style: S.state.mod.hand.acc > 0.7 && Math.random() < 0.5 ? "cursive" : "print" };
    if (mod === "speak") return { type: "speak", mod, key, letter: letter.up, text: letter.ex[0], meaning: mean(letter.ex) };
    if (mod === "listen") {
      // If the example word does not start with this letter, ask which letter is IN the word,
      // and keep letters that appear in the word out of the wrong options.
      const word = U.plain(letter.ex[0]).toLowerCase();
      const starts = word[0] === letter.low;
      const wrong = starts ? peers : peers.filter(p => !word.includes(p.low));
      const opts = U.shuffle([letter, ...U.sample(wrong.length >= 3 ? wrong : peers, 3)]);
      return { type: "mc", mod, key, letter: letter.up, say: letter.ex[0], prompt: `<p class="ex__q">${t(starts ? "whichLetterStarts" : "whichLetterIn")}</p>`, options: opts.map(o => ({ html: `<span class="ru ru--big">${o.up}${o.low}</span>`, v: o.up })), answer: letter.up, reveal: letter.ex[0], meaning: mean(letter.ex), revealHtml: `<b>${letter.up}</b> · ${U.stressHtml(letter.ex[0])}` };
    }
    if (prod || mod === "write") return { type: "type", mod: "write", key, letter: letter.up, prompt: `<p class="ex__q">${t("typeTheLetter")}</p><p class="ex__meaning">“${U.esc(letter.tr[lang])}” · <small>${U.esc(soundHint(letter, lang))}</small></p>`, answer: letter.low, single: true, sayAfter: letter.ex[0] };
    if (Math.random() < 0.5) {
      const opts = U.shuffle([letter, ...U.sample(peers.filter(p => p.tr[lang] !== letter.tr[lang]), 3)]);
      return { type: "mc", mod: "read", key, letter: letter.up, prompt: `<p class="ex__q">${t("whatSound")}</p><div class="ex__ru"><span class="ru ru--huge">${letter.up} ${letter.low}</span></div>`, options: opts.map(o => ({ html: `<b>${U.esc(o.tr[lang])}</b> <small class="muted">[${U.esc(o.ipa)}]</small>`, v: o.up })), answer: letter.up, reveal: letter.ex[0], meaning: mean(letter.ex), revealHtml: `${letter.up} = “${U.esc(letter.tr[lang])}” · ${U.stressHtml(letter.ex[0])}` };
    }
    const opts = U.shuffle([letter, ...U.sample(peers, 3)]);
    return { type: "mc", mod: "read", key, letter: letter.up, prompt: `<p class="ex__q">${t("whichLetterIs")}</p><p class="ex__meaning">“${U.esc(letter.tr[lang])}” · <small>${U.esc(soundHint(letter, lang))}</small></p>`, options: opts.map(o => ({ html: `<span class="ru ru--big">${o.up} ${o.low}</span>`, v: o.up })), answer: letter.up, reveal: letter.ex[0], meaning: mean(letter.ex), revealHtml: `${letter.up} · ${U.stressHtml(letter.ex[0])}` };
  }
  function readableWords(group) {
    const letters = new Set(knownLetters(group).flatMap(l => [l.low]));
    return RU.readingWords.filter(w => [...U.plain(w[0]).toLowerCase()].every(c => letters.has(c) || c === "-" || c === " "));
  }
  function genReadWord(word, group) {
    const pool = readableWords(group);
    const opts = U.shuffle([word, ...U.sample(pool.filter(w => w !== word), 3)]);
    return { type: "mc", mod: "read", key: null, prompt: `<p class="ex__q">${t("readThisWord")}</p><div class="ex__ru"><span class="ru ru--big">${U.stressHtml(word[0])}</span></div>`, options: opts.map(o => ({ html: U.esc(mean(o)), v: o[0] })), answer: word[0], reveal: word[0], meaning: mean(word), sayAfter: word[0], wordCheck: true };
  }

  /* ---------------- session builders ---------------- */
  function weightedKeys(keys, n) {
    // Prefer weaker items, with some randomness.
    return keys.map(k => ({ k, w: (1.15 - S.strength(k)) * (0.6 + Math.random()) }))
      .sort((a, b) => b.w - a.w).slice(0, n).map(x => x.k);
  }

  function lessonSession(lesson, session = {}) {
    const plan = S.sessionPlan(lesson);
    const out = [];
    const prodRoll = () => Math.random() < plan.production;
    const vKeys = lesson.vocab.map((_, i) => `v:${lesson.id}:${i}`);
    const sKeys = lesson.sentences.map((_, i) => `s:${lesson.id}:${i}`);
    const dKeys = lesson.drills.map((_, i) => `d:${lesson.id}:${i}`);

    out.push(genMatch(U.sample(vKeys, Math.min(5, vKeys.length))));
    const drillN = Math.min(dKeys.length, Math.ceil(plan.length * 0.4));
    weightedKeys(dKeys, drillN).forEach(k => out.push(genDrill(k, prodRoll())));
    const rest = plan.length - out.length;
    const vN = Math.ceil(rest * 0.55), sN = rest - vN;
    weightedKeys(vKeys, vN).forEach(k => out.push(genVocab(k, chooseMod(plan, ["read", "listen", "write", "speak"], session), prodRoll())));
    weightedKeys(sKeys, sN).forEach(k => out.push(genSentence(k, chooseMod(plan, ["read", "listen", "write", "speak"], session), prodRoll())));

    // Speaking is part of the goal: make sure there is at least one, and one listening.
    if (!out.some(e => e.mod === "speak") && !session.noSpeak) out.push(genSentence(U.pick(sKeys), "speak", false));
    if (!out.some(e => e.mod === "listen") && audioOk()) out.push(genVocab(U.pick(vKeys), "listen", false));
    return order(out);
  }

  // Recognition first, then production, so each session ramps up.
  function order(list) {
    const rank = e => e.type === "match" ? 0 : e.type === "mc" ? 1 : e.type === "build" ? 2 : e.type === "trace" ? 2 : e.type === "type" ? 3 : 4;
    return list.map(e => ({ e, r: rank(e) + Math.random() * 1.6 })).sort((a, b) => a.r - b.r).map(x => x.e);
  }

  function alphabetSession(lesson, session = {}) {
    const plan = S.sessionPlan(lesson);
    const letters = RU.letters.filter(l => l.group === lesson.group);
    const out = [];
    const n = Math.max(plan.length, letters.length * 2);
    const mods = ["read", "listen", "write", "hand", "speak"];
    const weights = Object.assign({}, plan.weights, { hand: plan.weights.hand + 0.3 });
    for (let i = 0; i < n; i++) {
      const letter = letters[i % letters.length];
      const mod = chooseMod({ ...plan, weights }, i < letters.length ? ["read", "listen"] : mods, session);
      out.push(genLetter(letter, mod, i >= letters.length && Math.random() < plan.production, lesson.group));
    }
    // Real words made only of letters learned so far.
    const words = readableWords(lesson.group);
    U.sample(words, Math.min(lesson.group >= 3 ? 4 : 3, words.length)).forEach(w => out.push(genReadWord(w, lesson.group)));
    return order(out);
  }

  function letterPractice(letterUps, session = {}) {
    const plan = S.sessionPlan(null);
    const out = [];
    letterUps.forEach(u => {
      const letter = RU.letters.find(l => l.up === u);
      if (!letter) return;
      ["read", "listen", "hand", "write"].forEach(m => {
        const mod = m === "listen" && !audioOk() ? "read" : m;
        out.push(genLetter(letter, mod, m === "write", 5));
      });
    });
    return order(out).slice(0, Math.max(plan.length, 8));
  }

  function reviewSession(session = {}) {
    const plan = S.sessionPlan(null);
    let keys = S.dueKeys();
    if (keys.length < 6) {
      const learned = Object.keys(S.state.items).filter(k => !k.startsWith("l:"));
      keys = keys.concat(weightedKeys(learned.filter(k => !keys.includes(k)), 12 - keys.length));
    }
    keys = weightedKeys(keys, plan.length + 2).filter(k => item(k));
    const prod = () => Math.random() < Math.min(0.9, plan.production + 0.15);
    return order(keys.map(k => {
      const kind = k[0];
      if (kind === "d") return genDrill(k, prod());
      const mod = chooseMod(plan, ["read", "listen", "write", "speak"], session);
      return kind === "v" ? genVocab(k, mod, prod()) : genSentence(k, mod, prod());
    }));
  }

  function testOutSession(lesson) {
    // Production-heavy check over this lesson and the two before it.
    const i = S.lessonIndex(lesson.id);
    const scope = RU.lessons.slice(Math.max(0, i - 2), i + 1).filter(l => l.kind !== "alphabet");
    if (!scope.length) return alphabetSession(lesson);
    const out = [];
    scope.forEach(l => {
      U.sample(l.drills.map((_, j) => `d:${l.id}:${j}`), 3).forEach(k => out.push(genDrill(k, true)));
      U.sample(l.vocab.map((_, j) => `v:${l.id}:${j}`), 2).forEach(k => out.push(genVocab(k, "write", true)));
    });
    return U.shuffle(out).slice(0, 14);
  }

  function placementSession() {
    // Three questions per band, from reading Cyrillic up to B2.
    const bands = [
      { band: 0, ids: ["abc1", "abc2", "abc3", "abc4"] },
      { band: 1, ids: ["greet", "intro", "gender", "verbs1"] },
      { band: 2, ids: ["location", "food", "time", "adjectives"] },
      { band: 3, ids: ["accusative", "past", "genitive", "dative"] },
      { band: 4, ids: ["motion", "aspect", "imperative", "compare"] },
      { band: 5, ids: ["complex", "prefixes", "participles", "idioms"] }
    ];
    const out = [];
    bands.forEach(b => {
      if (b.band === 0) {
        U.sample(RU.readingWords.filter(w => w[0].length > 3), 3).forEach(w => out.push({ ...genReadWord(w, 5), band: 0, placement: true }));
        return;
      }
      U.sample(b.ids, 3).forEach(id => {
        const l = RU.lessons.find(x => x.id === id);
        const k = `d:${id}:${Math.floor(Math.random() * l.drills.length)}`;
        out.push({ ...genDrill(k, false), band: b.band, key: null, placement: true });
      });
    });
    return out;
  }

  /* ---------------- the session runner ---------------- */
  function run(host, { title, exercises, onFinish, placement = false, session = {} }) {
    const queue = exercises.slice();
    const total = queue.length;
    const firstTry = new Map();
    const byMod = {};
    const mistakes = [];
    let done = 0;
    let started = Date.now();
    let current = null;

    host.innerHTML = `<div class="session">
      <div class="session__top">
        <button type="button" class="session__quit" aria-label="${U.esc(t("quit"))}">${W.icon("x")}</button>
        <div class="session__bar"><span style="width:0%"></span></div>
        <span class="session__count">0/${total}</span>
      </div>
      <p class="session__title eyebrow">${U.esc(title)}</p>
      <div class="session__stage"></div>
      <div class="session__feedback" hidden></div>
    </div>`;
    const stage = host.querySelector(".session__stage");
    const fb = host.querySelector(".session__feedback");
    host.querySelector(".session__quit").onclick = () => { if (confirm(t("quitConfirm"))) history.back(); };

    function progress() {
      host.querySelector(".session__bar span").style.width = `${(done / total) * 100}%`;
      host.querySelector(".session__count").textContent = `${done}/${total}`;
    }

    function next() {
      fb.hidden = true;
      fb.className = "session__feedback";
      current = queue.shift();
      if (!current) return finish();
      // Swap exercises whose modality the learner switched off for this session.
      if ((current.mod === "listen" && session.noListen) || (current.mod === "speak" && session.noSpeak)) {
        const wasAgain = current.again;
        if (!placement && current.key) {
          const it = item(current.key);
          if (it?.kind === "v") current = genVocab(current.key, "read", false);
          else if (it?.kind === "s") current = genSentence(current.key, "read", false);
          else if (current.letter) current = genLetter(RU.letters.find(l => l.up === current.letter), "read", false, 5);
          else { done++; progress(); return next(); }
          current.again = wasAgain;
        } else { done++; progress(); return next(); }
      }
      started = Date.now();
      render(current);
    }

    function render(ex) {
      stage.innerHTML = "";
      const box = document.createElement("div");
      box.className = `ex ex--${ex.type}`;
      stage.appendChild(box);
      const answer = (correct, extra = {}) => grade(ex, correct, extra);
      ({ mc: renderMc, type: renderType, match: renderMatch, build: renderBuild, speak: renderSpeak, trace: renderTrace }[ex.type])(box, ex, answer);
      if (ex.say) {
        const ctrl = document.createElement("div");
        ctrl.className = "ex__listen";
        ctrl.innerHTML = `${W.audioBtn(ex.say, t("play"), "audio-btn--big")} ${W.slowBtn(ex.say)}
          <button type="button" class="text-btn" data-off="listen">${t("cantListen")}</button>`;
        box.prepend(ctrl);
        if (S.state.settings.autoplay) setTimeout(() => RU.speech.say(ex.say), 250);
      }
      box.querySelector('[data-off="listen"]')?.addEventListener("click", () => { session.noListen = true; queue.unshift(ex); next(); });
      box.querySelector('[data-off="speak"]')?.addEventListener("click", () => { session.noSpeak = true; queue.unshift(ex); next(); });
      box.querySelector("input, textarea")?.focus({ preventScroll: true });
    }

    function grade(ex, correct, { weight = 1, note = "" } = {}) {
      const ms = Date.now() - started;
      if (!placement) S.recordAnswer({ mod: ex.mod, correct, ms, key: ex.key, letter: ex.letter, weight });
      const bm = byMod[ex.mod] || (byMod[ex.mod] = { c: 0, n: 0 });
      bm.n++; if (correct) bm.c++;
      if (!ex.again) { firstTry.set(ex, correct); done++; }
      // A missed item comes back a few exercises later, once.
      if (!correct && !placement && !ex.again) {
        queue.splice(Math.min(queue.length, 2 + Math.floor(Math.random() * 3)), 0, { ...ex, again: true });
        mistakes.push(ex);
      }
      progress();
      showFeedback(ex, correct, note);
    }

    function showFeedback(ex, correct, note) {
      if (placement) { setTimeout(next, 150); return; }
      fb.hidden = false;
      fb.className = "session__feedback " + (correct ? "is-ok" : "is-bad");
      const answerText = ex.reveal || ex.full || ex.answer;
      const msg = correct ? U.pick(RU.t("praise")) : t("notQuite");
      fb.innerHTML = `<div class="fb__body">
          <p class="fb__title">${W.icon(correct ? "check" : "x")} ${U.esc(msg)}</p>
          ${ex.type !== "match" && answerText ? `<p class="fb__answer">${ex.revealHtml || ruBlock(answerText)} ${audioOk() ? W.audioBtn(answerText) : ""}</p>` : ""}
          ${ex.meaning && ex.type !== "match" ? `<p class="fb__meaning">${U.esc(ex.meaning)}</p>` : ""}
          ${note ? `<p class="fb__note">${note}</p>` : ""}
        </div>
        <button type="button" class="button button--primary fb__next">${t("continue")} ${W.icon("arrow")}</button>`;
      const btn = fb.querySelector(".fb__next");
      btn.onclick = next;
      btn.focus({ preventScroll: true });
      if (correct && ex.sayAfter && audioOk() && S.state.settings.autoplay && ex.mod !== "listen") RU.speech.say(ex.sayAfter);
    }

    function finish() {
      const vals = [...firstTry.values()];
      const score = vals.length ? vals.filter(Boolean).length / vals.length : 0;
      host.innerHTML = "";
      onFinish({ score, byMod, mistakes, n: vals.length, ms: Date.now() - runStart, answers: firstTry, exercises });
    }
    const runStart = Date.now();

    /* Keyboard shortcuts: 1-4 choose, Enter continues. */
    const onKey = e => {
      if (!host.isConnected) { document.removeEventListener("keydown", onKey); return; }
      if (e.key === "Enter" && !fb.hidden) { e.preventDefault(); next(); return; }
      if (/^[1-6]$/.test(e.key) && fb.hidden && !/INPUT|TEXTAREA/.test(document.activeElement?.tagName)) {
        stage.querySelectorAll(".opt")[+e.key - 1]?.click();
      }
    };
    document.addEventListener("keydown", onKey);

    progress();
    next();
  }

  /* ---------------- renderers ---------------- */
  function renderMc(box, ex, answer) {
    box.insertAdjacentHTML("beforeend", `${ex.prompt}<div class="opts">${ex.options.map((o, i) =>
      `<button type="button" class="opt" data-v="${U.esc(o.v)}"><kbd>${i + 1}</kbd><span>${o.html}</span></button>`).join("")}</div>`);
    box.querySelectorAll(".opt").forEach(b => b.onclick = () => {
      if (box.dataset.locked) return;
      box.dataset.locked = 1;
      const ok = U.norm(b.dataset.v) === U.norm(ex.answer);
      b.classList.add(ok ? "is-ok" : "is-bad");
      if (!ok) box.querySelector(`.opt[data-v="${CSS.escape(ex.answer)}"]`)?.classList.add("is-ok");
      answer(ok);
    });
  }

  function renderType(box, ex, answer) {
    const tag = ex.long ? "textarea" : "input";
    box.insertAdjacentHTML("beforeend", `${ex.prompt}
      <form class="type-form">
        <${tag} class="cyr-input ${ex.single ? "cyr-input--single" : ""}" ${tag === "input" ? 'type="text"' : 'rows="2"'} autocomplete="off" autocapitalize="off" spellcheck="false" lang="ru" aria-label="${U.esc(t("yourAnswer"))}" placeholder="${U.esc(t("typeHere"))}"${ex.single ? ' maxlength="2"' : ""}></${tag}>
        <button class="button button--primary" type="submit">${t("check")}</button>
      </form>`);
    const input = box.querySelector(".cyr-input");
    box.appendChild(W.keyboard(input));
    box.querySelector("form").onsubmit = e => {
      e.preventDefault();
      if (box.dataset.locked) return;
      const v = input.value.trim();
      if (!v) { input.focus(); return; }
      box.dataset.locked = 1;
      input.readOnly = true;
      const a = U.norm(v), b = U.norm(ex.answer);
      let ok = a === b, note = "";
      if (!ok && /[a-z]/i.test(v)) note = t("latinWarning");
      else if (!ok && !ex.single && b.length > 3 && U.similarity(a, b) >= 0.86) { ok = true; note = t("typoNote"); }
      input.classList.add(ok ? "is-ok" : "is-bad");
      answer(ok, { note });
    };
    box.querySelector("textarea")?.addEventListener("keydown", e => {
      if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); box.querySelector("form").requestSubmit(); }
    });
  }

  function renderMatch(box, ex, answer) {
    const left = U.shuffle(ex.pairs), right = U.shuffle(ex.pairs);
    box.insertAdjacentHTML("beforeend", `<p class="ex__q">${t("matchPairs")}</p>
      <div class="match"><div class="match__col">${left.map(p => `<button type="button" class="match__item" data-k="${p[2]}" data-side="l">${ruBlock(p[0])}</button>`).join("")}</div>
      <div class="match__col">${right.map(p => `<button type="button" class="match__item" data-k="${p[2]}" data-side="r">${U.esc(p[1])}</button>`).join("")}</div></div>`);
    let sel = null, errors = 0, matched = 0;
    box.querySelectorAll(".match__item").forEach(b => b.onclick = () => {
      if (b.classList.contains("is-done")) return;
      if (b.dataset.side === "l" && audioOk()) RU.speech.say(ex.pairs.find(p => p[2] === b.dataset.k)[0]);
      if (!sel || sel.dataset.side === b.dataset.side) {
        box.querySelectorAll(".is-sel").forEach(x => x.classList.remove("is-sel"));
        sel = b; b.classList.add("is-sel"); return;
      }
      if (sel.dataset.k === b.dataset.k) {
        [sel, b].forEach(x => { x.classList.remove("is-sel"); x.classList.add("is-done"); });
        S.recordAnswer({ mod: "read", correct: true, ms: 3000, key: b.dataset.k });
        matched++;
        if (matched === ex.pairs.length) answer(errors <= 1, { note: errors ? `${errors} ${t("mistakes")}` : "" });
      } else {
        errors++;
        S.recordAnswer({ mod: "read", correct: false, ms: 3000, key: sel.dataset.k });
        [sel, b].forEach(x => { x.classList.add("is-shake"); setTimeout(() => x.classList.remove("is-shake", "is-sel"), 450); });
      }
      sel = null;
    });
  }

  function renderBuild(box, ex, answer) {
    box.insertAdjacentHTML("beforeend", `${ex.prompt}
      <div class="build__line" aria-live="polite"></div>
      <div class="build__bank">${ex.tiles.map((w, i) => `<button type="button" class="tile" data-i="${i}">${U.esc(w)}</button>`).join("")}</div>
      <div class="build__actions"><button type="button" class="button button--primary" data-act="check">${t("check")}</button></div>`);
    const line = box.querySelector(".build__line");
    box.querySelector(".build__bank").addEventListener("click", e => {
      const b = e.target.closest(".tile"); if (!b || box.dataset.locked) return;
      const c = b.cloneNode(true); b.disabled = true; c.dataset.from = b.dataset.i; line.appendChild(c);
      if (audioOk() && ex.mod !== "listen") RU.speech.say(b.textContent, { rate: 1 });
    });
    line.addEventListener("click", e => {
      const b = e.target.closest(".tile"); if (!b || box.dataset.locked) return;
      box.querySelector(`.build__bank .tile[data-i="${b.dataset.from}"]`).disabled = false; b.remove();
    });
    box.querySelector('[data-act="check"]').onclick = () => {
      if (box.dataset.locked) return;
      const built = [...line.querySelectorAll(".tile")].map(x => x.textContent).join(" ");
      if (!built) return;
      box.dataset.locked = 1;
      const ok = U.norm(built) === U.norm(ex.answer);
      line.classList.add(ok ? "is-ok" : "is-bad");
      answer(ok);
    };
  }

  function renderSpeak(box, ex, answer) {
    const canRec = RU.speech.canRecognize();
    const canRecord = RU.speech.canRecord();
    box.insertAdjacentHTML("beforeend", `<p class="ex__q">${t("sayItAloud")}</p>
      <div class="ex__ru">${ruBlock(ex.text, ex.text.length < 14)}</div>
      ${ex.meaning ? `<p class="ex__meaning">${U.esc(ex.meaning)}</p>` : ""}
      <div class="speak">
        ${W.audioBtn(ex.text, t("listenFirst"))} ${W.slowBtn(ex.text)}
        ${canRec ? `<button type="button" class="mic-btn" data-act="rec">${W.icon("mic")}<span>${t("tapAndSpeak")}</span></button>` : ""}
        ${!canRec && canRecord ? `<button type="button" class="mic-btn" data-act="record">${W.icon("mic")}<span>${t("recordYourself")}</span></button>` : ""}
      </div>
      <p class="speak__status" aria-live="polite">${!canRec ? t("noRecognition") : ""}</p>
      <div class="speak__self" ${canRec ? "hidden" : ""}>
        <button type="button" class="button" data-act="self-ok">${W.icon("check")} ${t("iSaidIt")}</button>
        <button type="button" class="button" data-act="self-bad">${t("notYet")}</button>
      </div>
      <button type="button" class="text-btn" data-off="speak">${t("cantSpeak")}</button>`);
    const status = box.querySelector(".speak__status");
    let tries = 0;
    box.querySelector('[data-act="rec"]')?.addEventListener("click", e => {
      const btn = e.currentTarget;
      if (box.dataset.locked) return;
      btn.classList.add("is-live"); status.textContent = t("listening");
      RU.speech.recognize({
        onresult: alts => {
          btn.classList.remove("is-live");
          const best = alts.map(a => ({ a, s: U.similarity(a, ex.text) })).sort((x, y) => y.s - x.s)[0];
          const pct = Math.round(best.s * 100);
          tries++;
          if (best.s >= 0.75) {
            box.dataset.locked = 1;
            status.innerHTML = `${t("heard")}: «${U.esc(best.a)}» · ${pct}%`;
            answer(true, { note: `${t("heard")}: «${U.esc(best.a)}» · ${pct}%` });
          } else {
            status.innerHTML = `${t("heard")}: «${U.esc(best.a)}» · ${pct}% · ${t("tryAgain")}`;
            if (tries >= 3) { box.dataset.locked = 1; answer(false, { note: t("speakTip") }); }
          }
        },
        onerror: err => {
          btn.classList.remove("is-live");
          status.textContent = err === "not-allowed" ? t("micBlocked") : t("didntHear");
          box.querySelector(".speak__self").hidden = false;
        },
        onend: () => { btn.classList.remove("is-live"); status.textContent = t("didntHear"); box.querySelector(".speak__self").hidden = false; }
      });
    });
    box.querySelector('[data-act="record"]')?.addEventListener("click", async e => {
      const btn = e.currentTarget;
      try {
        btn.classList.add("is-live"); status.textContent = t("recording");
        const r = await RU.speech.record(5000);
        btn.onclick = () => r.stop();
        const url = await r.done;
        btn.classList.remove("is-live");
        status.innerHTML = `<audio controls src="${url}"></audio> <small>${t("compare")}</small>`;
      } catch { btn.classList.remove("is-live"); status.textContent = t("micBlocked"); }
    });
    box.querySelector('[data-act="self-ok"]').onclick = () => { if (!box.dataset.locked) { box.dataset.locked = 1; answer(true, { weight: 0.4 }); } };
    box.querySelector('[data-act="self-bad"]').onclick = () => { if (!box.dataset.locked) { box.dataset.locked = 1; answer(false, { weight: 0.4 }); } };
  }

  function renderTrace(box, ex, answer) {
    const letter = RU.letters.find(l => l.up === ex.letter);
    box.insertAdjacentHTML("beforeend", `<p class="ex__q">${ex.style === "cursive" ? t("traceCursive") : t("tracePrint")}</p>
      <p class="ex__meaning"><span class="ru ru--big">${ex.text}</span>${ex.style === "cursive" ? ` <span class="muted">=</span> <span class="cursive ru--big">${ex.text}</span>` : ""} · “${U.esc(letter.tr[L()])}” ${audioOk() ? W.audioBtn(letter.ex[0]) : ""}</p>`);
    if (ex.style === "cursive") box.insertAdjacentHTML("beforeend", W.note("hand", t("cursiveNote")));
    let tries = 0;
    const board = W.traceBoard({ text: ex.text, style: ex.style, onScore: (s, ok) => {
      tries++;
      if (ok || tries >= 3) { if (!box.dataset.locked) { box.dataset.locked = 1; answer(ok, { note: `${Math.round(s * 100)}%` }); } }
    } });
    box.appendChild(board);
  }

  return { lessonSession, alphabetSession, letterPractice, reviewSession, testOutSession, placementSession, run, item, ruBlock, readableWords, audioOk };
})();
