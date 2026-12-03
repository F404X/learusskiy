/* Typing test: speed and accuracy on the Cyrillic keyboard, in the spirit of Monkeytype.
   Time or word limits, live WPM, per-second chart, and per-letter stats that feed
   the "weak spots" word set. */
window.RU = window.RU || {};

RU.typing = (() => {
  const U = RU.util, S = RU.store, W = RU.widgets;
  const t = k => RU.t(k);
  const L = () => S.state.lang;
  const AMOUNTS = { time: [15, 30, 60, 120], words: [10, 25, 50, 100] };
  const SRCS = ["letters", "words", "sentences", "focus"];

  /* ---------------- text sources ---------------- */

  // Lowercase single words from the course vocabulary and the reading list.
  let wordPool = null;
  function words() {
    if (wordPool) return wordPool;
    const seen = new Map();
    const add = (ru, en, pt) => {
      const w = U.plain(ru).toLowerCase().replace(/[?!.,]/g, "");
      if (!/^[а-яё]{2,12}$/.test(w) || seen.has(w)) return;
      seen.set(w, { w, en, pt });
    };
    RU.readingWords.forEach(r => add(r[0], r[1], r[2]));
    RU.lessons.forEach(l => (l.vocab || []).forEach(v => add(v[0], v[1], v[2])));
    wordPool = [...seen.values()];
    return wordPool;
  }

  // Whole sentences, kept with their punctuation, split into typeable words.
  let sentencePool = null;
  function sentences() {
    if (sentencePool) return sentencePool;
    const out = [];
    RU.lessons.forEach(l => (l.sentences || []).forEach(s => {
      const ru = U.plain(s[0]).replace(/[—–]/g, "-").replace(/[«»]/g, '"').replace(/…/g, "...").replace(/\s+/g, " ").trim();
      if (!/^[А-Яа-яЁё0-9 .,!?:;'"()\-]+$/.test(ru)) return;
      out.push({ words: ru.split(" "), en: s[1], pt: s[2] });
    }));
    sentencePool = out;
    return out;
  }

  const CONS = "бвгдзклмнпрстфхцчшщж", VOW = "аеёиоуыэюя";
  const pickOf = s => s[Math.floor(Math.random() * s.length)];
  function syllableWord(focus) {
    const n = 2 + Math.floor(Math.random() * 4);
    let w = "", wantC = Math.random() < 0.7;
    while (w.length < n) {
      // Prefer a weak letter of the kind (consonant/vowel) the pattern needs.
      const mine = focus ? [...focus].filter(c => (VOW.includes(c)) !== wantC) : [];
      if (mine.length && Math.random() < 0.6) w += pickOf(mine);
      else w += pickOf(wantC ? CONS : VOW);
      wantC = !wantC;
    }
    return w;
  }

  // The letters worth drilling, from long-term typing stats.
  const focusLetters = () => S.typingWeak().map(x => x.ch);

  // A generator that keeps handing out words for the chosen source.
  function makeSource(src) {
    let focus = src === "focus" ? focusLetters() : [];
    if (src === "focus" && !focus.length) src = "words";
    let bag = [], sentBag = [];
    const nextWord = () => {
      if (!bag.length) {
        let pool = words();
        if (src === "focus") {
          const hit = pool.filter(p => focus.some(ch => p.w.includes(ch)));
          pool = hit.length >= 8 ? hit : pool;
          // Words with more of the weak letters come first.
          pool = pool.slice().sort((a, b) => count(b.w, focus) - count(a.w, focus) + (Math.random() - 0.5) * 1.5);
        } else pool = U.shuffle(pool);
        bag = pool.slice();
      }
      return bag.shift();
    };
    return {
      src,
      take(n) {
        const out = [];
        while (out.length < n) {
          if (src === "letters") out.push({ w: syllableWord(null) });
          else if (src === "sentences") {
            if (!sentBag.length) sentBag = U.shuffle(sentences());
            const s = sentBag.shift();
            s.words.forEach(w => out.push({ w, en: s.en, pt: s.pt }));
          } else {
            if (src === "focus" && Math.random() < 0.25) out.push({ w: syllableWord(focus) });
            else out.push(nextWord());
          }
        }
        return out;
      }
    };
  }
  const count = (w, letters) => [...w].filter(c => letters.includes(c)).length;

  /* ---------------- scoring helpers ---------------- */

  // On a Russian keyboard ё is awkward, so е is accepted for it.
  const same = (typed, target) => typed === target || (target === "ё" && typed === "е");
  const wordOk = (typed, target) => typed.length === target.length && [...typed].every((c, i) => same(c, target[i]));
  const prefixOk = (typed, target) => typed.length <= target.length && [...typed].every((c, i) => same(c, target[i]));

  // Consistency as Monkeytype defines it: low variation in per-second speed scores high.
  function consistency(raws) {
    const xs = raws.filter(v => v > 0);
    if (xs.length < 3) return 100;
    const mean = xs.reduce((a, b) => a + b, 0) / xs.length;
    const sd = Math.sqrt(xs.reduce((a, b) => a + (b - mean) ** 2, 0) / xs.length);
    const cv = sd / mean;
    return Math.round(100 * (1 - Math.tanh(cv + cv ** 3 / 3 + cv ** 5 / 5)));
  }

  /* ---------------- the view ---------------- */

  function mount(app, setCleanup, arg) {
    const cfg = S.state.typing.cfg;
    if (arg === "focus") { cfg.src = "focus"; cfg.mode = "words"; cfg.amount = 25; S.save(); }
    const coarse = matchMedia("(pointer: coarse)").matches;
    if (cfg.osk === null) cfg.osk = coarse;
    if (!AMOUNTS[cfg.mode].includes(cfg.amount)) cfg.amount = AMOUNTS[cfg.mode][1];
    const hasFocus = () => S.typingWeak().length > 0;
    if (cfg.src === "focus" && !hasFocus()) cfg.src = "words";

    let st = null, source = null, timer = null, kb = null, caret = null, offset = 0, lineH = 40, lastText = null;

    app.insertAdjacentHTML("beforeend", `<section class="shell tt">
      <p class="eyebrow"><span class="marker"></span>${t("navType")}</p>
      <h1 class="page-title">${t("ttTitle")}</h1>
      <p class="lead">${t("ttIntro")}</p>
      <div class="tt-opts" data-opts></div>
      <div class="tt-stage" data-stage></div>
    </section>`);
    const optsEl = app.querySelector("[data-opts]"), stage = app.querySelector("[data-stage]");

    const chip = (attrs, label, on, extra = "") => `<button type="button" class="tt-chip ${on ? "is-on" : ""} ${extra}" ${attrs} aria-pressed="${!!on}">${label}</button>`;
    function drawOpts() {
      const srcs = SRCS.filter(s => s !== "focus" || hasFocus());
      optsEl.innerHTML = `
        <div class="tt-group" role="group" aria-label="${t("ttSource")}">${srcs.map(s => chip(`data-src="${s}"`, t("ttSrc_" + s), cfg.src === s)).join("")}</div>
        <div class="tt-group" role="group">${["time", "words"].map(m => chip(`data-mode="${m}"`, t("ttMode_" + m), cfg.mode === m)).join("")}</div>
        <div class="tt-group" role="group">${AMOUNTS[cfg.mode].map(a => chip(`data-amount="${a}"`, a, cfg.amount === a)).join("")}</div>
        <div class="tt-group tt-group--toggles">
          ${chip(`data-tog="meaning"`, `${W.icon("eye")} ${t("ttMeaning")}`, cfg.meaning)}
          ${chip(`data-tog="osk"`, `${W.icon("kbd")} ${t("ttOsk")}`, cfg.osk)}
          ${chip(`data-tog="latin"`, `${W.icon("globe")} ${t("ttLatin")}`, S.state.settings.phonetic)}
        </div>`;
    }
    optsEl.addEventListener("click", e => {
      const b = e.target.closest("button"); if (!b) return;
      if (b.dataset.src) cfg.src = b.dataset.src;
      if (b.dataset.mode) { cfg.mode = b.dataset.mode; cfg.amount = AMOUNTS[cfg.mode][1]; }
      if (b.dataset.amount) cfg.amount = +b.dataset.amount;
      if (b.dataset.tog === "meaning") cfg.meaning = !cfg.meaning;
      if (b.dataset.tog === "osk") cfg.osk = !cfg.osk;
      if (b.dataset.tog === "latin") S.state.settings.phonetic = !S.state.settings.phonetic;
      S.save(); drawOpts();
      if (b.dataset.tog) { applyOsk(); input?.focus(); } else newTest();
    });

    /* ---- test surface ---- */
    let input = null, wordsEl = null, inner = null, view = null;
    function buildStage() {
      stage.innerHTML = `
        <div class="tt-live" aria-live="off">
          <b class="tt-live__main" data-main></b>
          <span class="tt-live__stat"><b data-wpm>0</b> ${t("ttWpm")}</span>
          <span class="tt-live__stat"><b data-acc>100%</b> ${t("ttAcc")}</span>
        </div>
        <div class="tt-view" data-view>
          <div class="tt-inner" data-inner></div>
          <div class="tt-focus" data-blur>${t("ttBlur")}</div>
          <input class="tt-input cyr-input" lang="ru" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" aria-label="${U.esc(t("ttTitle"))}">
        </div>
        <p class="tt-meaning" data-meaning></p>
        <div class="tt-bar">
          <button type="button" class="button button--small" data-restart>${t("ttNext")}</button>
          <span class="tt-help muted">${t("ttHelp")}</span>
        </div>
        <div data-kb></div>`;
      view = stage.querySelector("[data-view]"); inner = stage.querySelector("[data-inner]"); input = stage.querySelector("input");
      stage.querySelector("[data-restart]").onclick = () => newTest();
      view.addEventListener("pointerdown", e => { e.preventDefault(); input.focus(); });
      input.addEventListener("focus", () => view.classList.remove("is-blur"));
      input.addEventListener("blur", () => { if (st && !st.done) view.classList.add("is-blur"); });
      input.addEventListener("input", onInput);
      input.addEventListener("keydown", onKey);
      applyOsk();
    }

    function applyOsk() {
      const host = stage.querySelector("[data-kb]");
      if (!host || !input) return;
      host.innerHTML = "";
      kb = null;
      input.inputMode = cfg.osk ? "none" : "text";
      if (cfg.osk) { kb = W.keyboard(input); host.appendChild(kb); hintKey(); }
    }
    function hintKey() {
      if (!kb || !st || st.done) return;
      const w = st.words[st.idx]; if (!w) return;
      const v = st.typed[st.idx] || "";
      const ch = v.length < w.w.length ? w.w[v.length] : " ";
      kb.querySelectorAll(".kbd__key").forEach(k => k.classList.toggle("is-hint",
        ch === " " ? k.dataset.act === "space" : !!k.dataset.k && k.dataset.k === ch.toLowerCase()));
    }

    /* ---- words on screen ---- */
    function wordHtml(i) {
      const w = st.words[i].w, typed = st.typed[i] || "", committed = i < st.idx;
      const n = Math.max(w.length, typed.length);
      let h = "", bad = false;
      for (let j = 0; j < n; j++) {
        const c = w[j] ?? typed[j];
        let cls = "";
        if (j >= w.length) { cls = "is-extra"; bad = true; }
        else if (j < typed.length) { cls = same(typed[j], w[j]) ? "is-ok" : "is-bad"; if (cls === "is-bad") bad = true; }
        else if (committed) { cls = "is-miss"; bad = true; }
        h += `<span class="tt-c ${cls}">${U.esc(c)}</span>`;
      }
      return `<span class="tt-w ${bad && committed ? "is-wrong" : ""}" data-i="${i}">${h}</span>`;
    }
    function paintWord(i) {
      const el = inner.children[i + 1];   // child 0 is the caret
      if (el) el.outerHTML = wordHtml(i);
    }
    function appendWords(list) {
      const start = st.words.length;
      st.words.push(...list);
      inner.insertAdjacentHTML("beforeend", list.map((_, k) => wordHtml(start + k)).join(""));
    }
    function placeCaret() {
      const wEl = inner.children[st.idx + 1]; if (!wEl) return;
      const typed = st.typed[st.idx] || "";
      const chars = wEl.children;
      let left, top;
      const ci = Math.min(typed.length, chars.length);
      if (ci < chars.length) { left = chars[ci].offsetLeft; top = chars[ci].offsetTop; }
      else { const last = chars[chars.length - 1]; left = last.offsetLeft + last.offsetWidth; top = last.offsetTop; }
      const h = lineH * 0.72;
      caret.style.transform = `translate(${left}px, ${top + (lineH - h) / 2}px)`;
      caret.style.height = h + "px";
      // Scroll so the current word stays on the middle line.
      const rel = wEl.offsetTop - offset;
      if (rel >= lineH * 2 - 2) { offset = wEl.offsetTop - lineH; inner.style.transform = `translateY(${-offset}px)`; }
      else if (rel < 0) { offset = Math.max(0, wEl.offsetTop); inner.style.transform = `translateY(${-offset}px)`; }
      const w = st.words[st.idx];
      const m = stage.querySelector("[data-meaning]");
      m.textContent = cfg.meaning && w && w[L()] ? w[L()] : "";
    }

    /* ---- stats ---- */
    function tally(elapsed) {
      let correctChars = 0, allChars = 0, ok = 0, bad = 0, extra = 0, miss = 0;
      for (let i = 0; i <= st.idx && i < st.words.length; i++) {
        const typed = st.typed[i] || "", target = st.words[i].w, committed = i < st.idx;
        if (!typed && !committed) continue;
        const n = Math.max(typed.length, target.length);
        for (let j = 0; j < n; j++) {
          if (j >= target.length) extra++;
          else if (j < typed.length) { if (same(typed[j], target[j])) ok++; else bad++; }
          else if (committed) miss++;
        }
        if (committed) { allChars += typed.length + 1; if (wordOk(typed, target)) correctChars += target.length + 1; }
        else { allChars += typed.length; if (prefixOk(typed, target)) correctChars += typed.length; }
      }
      const min = Math.max(elapsed, 1) / 60000;
      return { wpm: correctChars / 5 / min, raw: allChars / 5 / min, allChars, ok, bad, extra, miss };
    }
    const accuracy = () => { const n = st.keyOk + st.keyBad; return n ? st.keyOk / n : 1; };
    const elapsed = () => st.started ? (st.endAt ?? Date.now()) - st.started : 0;

    function paintLive() {
      if (!st.started) return;
      const el = elapsed();
      const tl = tally(cfg.mode === "time" ? Math.min(el, cfg.amount * 1000) : el);
      stage.querySelector("[data-wpm]").textContent = Math.round(tl.wpm);
      stage.querySelector("[data-acc]").textContent = Math.round(accuracy() * 100) + "%";
      stage.querySelector("[data-main]").textContent = cfg.mode === "time"
        ? Math.max(0, Math.ceil(cfg.amount - el / 1000))
        : `${Math.min(st.idx, cfg.amount)}/${cfg.amount}`;
    }
    function tick() {
      const el = elapsed();
      // One sample per elapsed second for the chart.
      while (st.samples.length < Math.floor(el / 1000) && st.samples.length < (cfg.mode === "time" ? cfg.amount : 9999)) {
        const sec = st.samples.length + 1;
        const tl = tally(sec * 1000);
        st.samples.push({ sec, wpm: tl.wpm, raw: (tl.allChars - st.prevChars) * 12, err: st.keyBad - st.prevBad });
        st.prevChars = tl.allChars; st.prevBad = st.keyBad;
      }
      paintLive();
      if (cfg.mode === "time" && el >= cfg.amount * 1000) finish();
    }

    /* ---- test lifecycle ---- */
    function newTest(again) {
      clearInterval(timer);
      view?.classList.remove("is-done");
      if (!stage.querySelector("[data-view]")) buildStage();
      stage.classList.remove("is-running", "is-result");
      let list;
      if (again && lastText) list = lastText.map(w => ({ ...w }));
      else {
        source = makeSource(cfg.src);
        list = source.take(cfg.mode === "words" ? cfg.amount : 70);
        lastText = list.slice(0, cfg.mode === "words" ? cfg.amount : 70).map(w => ({ ...w }));
      }
      st = { words: [], typed: [""], idx: 0, started: 0, endAt: null, done: false, keyOk: 0, keyBad: 0, samples: [], prevChars: 0, prevBad: 0, letters: {}, lastKey: 0, prevVal: "" };
      inner.innerHTML = `<span class="tt-caret" aria-hidden="true"></span>`;
      caret = inner.firstChild; offset = 0; inner.style.transform = "";
      appendWords(list);
      lineH = parseFloat(getComputedStyle(inner).lineHeight) || 40;
      input.value = ""; input.disabled = false;
      stage.querySelector("[data-main]").textContent = cfg.mode === "time" ? cfg.amount : `0/${cfg.amount}`;
      stage.querySelector("[data-wpm]").textContent = "0";
      stage.querySelector("[data-acc]").textContent = "100%";
      stage.querySelector(".tt-live").hidden = false;
      view.hidden = false;
      stage.querySelector("[data-meaning]").hidden = false;
      stage.querySelector(".tt-bar").hidden = false;
      stage.querySelector("[data-kb]").hidden = false;
      stage.querySelector("[data-result]")?.remove();
      optsEl.classList.remove("is-hidden");
      placeCaret(); hintKey();
      input.focus({ preventScroll: true });
    }

    function onKey(e) {
      if (e.key === "Tab") { e.preventDefault(); newTest(); return; }
      if (e.key === "Escape") { e.preventDefault(); input.blur(); return; }
      // Backspace on an empty word steps back into a wrong word, as in Monkeytype.
      if (e.key === "Backspace" && input.value === "" && st && st.idx > 0 && !st.done) {
        const prev = st.typed[st.idx - 1] || "";
        if (!wordOk(prev, st.words[st.idx - 1].w)) {
          e.preventDefault();
          st.typed.pop(); st.idx--;
          paintWord(st.idx + 1); paintWord(st.idx);
          input.value = prev; st.prevVal = prev;
          input.setSelectionRange(prev.length, prev.length);
          placeCaret(); hintKey();
        }
      }
    }

    function onInput() {
      if (!st || st.done) { input.value = ""; return; }
      let v = input.value;
      const target = st.words[st.idx].w;
      // A space ends the word (an empty word ignores it).
      let commit = false;
      const sp = v.indexOf(" ");
      if (sp !== -1) {
        if (sp === 0 && v.length === 1) { input.value = ""; return; }
        commit = true; v = v.slice(0, sp);
      }
      const now = Date.now();
      if (!st.started && v.length) {
        st.started = now; st.lastKey = 0;
        stage.classList.add("is-running"); optsEl.classList.add("is-hidden");
        timer = setInterval(tick, 100);
      }
      // Count every added character as a keystroke, right or wrong.
      for (let j = st.prevVal.length; j < v.length; j++) {
        const ok = j < target.length && same(v[j], target[j]);
        if (ok) st.keyOk++; else st.keyBad++;
        if (j < target.length && /[а-яё]/.test(target[j])) {
          const ch = target[j];
          const rec = st.letters[ch] || (st.letters[ch] = { n: 0, e: 0, ms: 0 });
          rec.n++; if (!ok) rec.e++;
          if (st.lastKey && now - st.lastKey < 3000) rec.ms += now - st.lastKey;
        }
        st.lastKey = now;
      }
      st.typed[st.idx] = v; st.prevVal = v;
      if (cfg.mode === "time" && st.idx > st.words.length - 30) appendWords(source.take(30));
      paintWord(st.idx);
      if (commit) {
        st.idx++; st.typed[st.idx] = ""; st.prevVal = ""; input.value = "";
        paintWord(st.idx - 1);
        if (cfg.mode === "words" && st.idx >= cfg.amount) { finish(); return; }
      } else if (cfg.mode === "words" && st.idx === cfg.amount - 1 && v.length >= target.length) {
        st.endAt = now; finish(); return;
      }
      placeCaret(); paintLive(); hintKey();
    }

    function finish() {
      if (st.done) return;
      st.done = true; clearInterval(timer);
      st.endAt = st.endAt ?? Date.now();
      const el = cfg.mode === "time" ? cfg.amount * 1000 : st.endAt - st.started;
      st.endAt = st.started + el;
      // Close out the chart with the final partial second.
      const tl = tally(el);
      const last = st.samples.at(-1)?.sec ?? 0;
      if (el / 1000 - last >= 0.5) st.samples.push({ sec: +(el / 1000).toFixed(1), wpm: tl.wpm, raw: (tl.allChars - st.prevChars) * 12 / Math.max(0.5, el / 1000 - last), err: st.keyBad - st.prevBad });
      input.blur(); input.disabled = true;
      showResult(tl, el);
    }

    /* ---- results ---- */
    function showResult(tl, el) {
      const acc = accuracy();
      const valid = el >= 5000 && tl.allChars >= 10;
      const run = { mode: cfg.mode, amount: cfg.amount, src: cfg.src, wpm: Math.round(tl.wpm), raw: Math.round(tl.raw), acc: Math.round(acc * 100) / 100 };
      const cons = consistency(st.samples.map(s => s.raw));
      const rec = valid ? S.recordTyping(run, st.letters) : { isBest: false, prev: null };
      const weak = Object.entries(st.letters)
        .filter(([, v]) => v.e > 0)
        .sort((a, b) => b[1].e - a[1].e || b[1].ms - a[1].ms).slice(0, 6);
      const label = cfg.mode === "time" ? `${cfg.amount}${t("ttSec")}` : `${cfg.amount} ${t("ttMode_words")}`;
      const feedback = !valid ? t("ttFbShort") : acc < 0.9 ? t("ttFbAcc") : run.wpm >= 35 && acc >= 0.96 ? t("ttFbFast") : t("ttFbOk");
      const level = run.wpm < 10 ? 0 : run.wpm < 20 ? 1 : run.wpm < 35 ? 2 : run.wpm < 50 ? 3 : 4;
      view.hidden = true;
      stage.querySelector(".tt-live").hidden = true;
      stage.querySelector("[data-meaning]").hidden = true;
      stage.querySelector(".tt-bar").hidden = true;
      stage.querySelector("[data-kb]").hidden = true;
      optsEl.classList.remove("is-hidden");
      stage.classList.remove("is-running"); stage.classList.add("is-result");
      stage.insertAdjacentHTML("beforeend", `<div class="tt-result" data-result>
        <div class="tt-big">
          <div><small>${t("ttWpm")}</small><b>${run.wpm}</b></div>
          <div><small>${t("ttAcc")}</small><b>${Math.round(acc * 100)}%</b></div>
        </div>
        ${rec.isBest && rec.prev ? `<p class="tt-best">${W.icon("trend")} ${t("ttNewBest")}</p>` : rec.isBest ? `<p class="tt-best">${W.icon("trend")} ${t("ttFirstRun")}</p>` : rec.prev ? `<p class="muted tt-prevbest">${t("ttBest").replace("{n}", Math.round(rec.prev.wpm))}</p>` : ""}
        <div class="tt-chart card pad">${chart(st.samples)}
          <ul class="tt-legend"><li class="tt-legend__wpm">${t("ttWpm")}</li><li class="tt-legend__raw">${t("ttRaw")}</li><li class="tt-legend__err">${t("ttErrs")}</li></ul>
        </div>
        <dl class="tt-stats">
          <div><dt>${t("ttTestType")}</dt><dd>${t("ttMode_" + cfg.mode)} ${label}<br><span class="muted">${t("ttSrc_" + cfg.src)}</span></dd></div>
          <div><dt>${t("ttRaw")}</dt><dd>${run.raw}</dd></div>
          <div title="${U.esc(t("ttCharsD"))}"><dt>${t("ttChars")}</dt><dd>${tl.ok}/${tl.bad}/${tl.extra}/${tl.miss}</dd></div>
          <div><dt>${t("ttConsist")}</dt><dd>${cons}%</dd></div>
          <div><dt>${t("ttTime")}</dt><dd>${Math.round(el / 1000)}${t("ttSec")}</dd></div>
          <div><dt>${t("ttLevel")}</dt><dd>${t("ttLv" + level)}</dd></div>
        </dl>
        <div class="card pad tt-weak">
          <p class="eyebrow">${t("ttWeak")}</p>
          ${weak.length ? `<ul class="tt-weak__list">${weak.map(([ch, v]) => `<li><span class="ru">${ch}</span><small>${v.e} ${t("ttErrs")}</small></li>`).join("")}</ul>` : `<p class="muted">${t("ttWeakNone")}</p>`}
          ${W.note("spark", feedback)}
        </div>
        <div class="row row--end">
          <button class="button" data-again>${t("ttRetry")}</button>
          ${S.typingWeak().length ? `<button class="button" data-focus>${t("ttFocusBtn")}</button>` : ""}
          <button class="button button--primary" data-new>${t("ttNext")} ${W.icon("arrow")}</button>
        </div>
      </div>`);
      const r = stage.querySelector("[data-result]");
      r.querySelector("[data-new]").onclick = () => newTest();
      r.querySelector("[data-again]").onclick = () => newTest(true);
      const f = r.querySelector("[data-focus]");
      if (f) f.onclick = () => { cfg.src = "focus"; S.save(); drawOpts(); newTest(); };
      drawOpts();
      if (valid && run.wpm >= 30 && acc >= 0.95) W.confetti?.();
      r.querySelector("[data-new]").focus({ preventScroll: true });
    }

    // Per-second speed chart: net WPM, raw WPM and error marks.
    function chart(samples) {
      if (samples.length < 2) return `<p class="muted center">—</p>`;
      const w = 640, h = 190, pl = 34, pr = 10, pt = 10, pb = 24;
      const maxV = Math.max(10, ...samples.map(s => Math.max(s.wpm, s.raw)));
      const top = Math.ceil(maxV / 20) * 20;
      const maxT = samples.at(-1).sec;
      const X = s => pl + (s / maxT) * (w - pl - pr);
      const Y = v => pt + (1 - Math.min(v, top) / top) * (h - pt - pb);
      const line = key => samples.map((s, i) => `${i ? "L" : "M"}${X(s.sec).toFixed(1)} ${Y(s[key]).toFixed(1)}`).join("");
      const grid = [0, 0.5, 1].map(f => { const v = Math.round(top * f); return `<line x1="${pl}" x2="${w - pr}" y1="${Y(v)}" y2="${Y(v)}" class="tt-grid"/><text x="${pl - 6}" y="${Y(v) + 4}" text-anchor="end">${v}</text>`; }).join("");
      const ticks = [0, 0.5, 1].map(f => `<text x="${X(maxT * f)}" y="${h - 6}" text-anchor="middle">${Math.round(maxT * f)}${t("ttSec")}</text>`).join("");
      const errs = samples.filter(s => s.err > 0).map(s => `<path class="tt-x" d="M${X(s.sec) - 3} ${Y(0) - 9}l6 6m0-6l-6 6"/>`).join("");
      return `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${U.esc(t("ttWpm"))}" class="tt-svg">${grid}${ticks}<path class="tt-line tt-line--raw" d="${line("raw")}"/><path class="tt-line tt-line--wpm" d="${line("wpm")}"/>${errs}</svg>`;
    }

    // Typing anywhere on the page starts focus, like Monkeytype.
    const anyKey = e => {
      if (!input || st?.done || document.activeElement === input) return;
      if (e.ctrlKey || e.metaKey || e.altKey || /^(Tab|Escape|F\d+|Shift|Control|Alt|Meta)$/.test(e.key)) return;
      if (/^(INPUT|TEXTAREA|BUTTON|SELECT|A)$/.test(document.activeElement?.tagName)) return;
      input.focus();
    };
    const resultKey = e => {
      if (!st?.done || e.target.closest?.("button, a")) return;
      if (e.key === "Enter" || e.key === "Tab") { e.preventDefault(); newTest(); }
    };
    const onResize = () => { if (st && !st.done) { lineH = parseFloat(getComputedStyle(inner).lineHeight) || lineH; placeCaret(); } };
    document.addEventListener("keydown", anyKey);
    document.addEventListener("keydown", resultKey);
    addEventListener("resize", onResize);
    setCleanup(() => {
      clearInterval(timer);
      document.removeEventListener("keydown", anyKey);
      document.removeEventListener("keydown", resultKey);
      removeEventListener("resize", onResize);
    });

    drawOpts(); buildStage(); newTest();
  }

  return { mount };
})();
