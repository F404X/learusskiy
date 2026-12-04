/* Router and views. */
(() => {
  const U = RU.util, W = RU.widgets, S = RU.store, X = RU.ex;
  const t = k => RU.t(k);
  const L = () => S.state.lang;
  const loc = o => o?.[L()] ?? o?.en ?? "";
  const mean = arr => arr[L() === "pt" ? 2 : 1];
  let app = document.getElementById("app");
  const root = document.documentElement;
  let cleanup = null;

  /* ---------------- theme & language ---------------- */
  function applyTheme(theme) {
    root.dataset.theme = theme;
    document.querySelector('meta[name="theme-color"]').setAttribute("content", theme === "dark" ? "#0b1018" : "#f3f6fb");
    const b = document.getElementById("theme-toggle");
    b.querySelector("span").textContent = theme === "dark" ? t("light") : t("dark");
  }
  function readTheme() { try { return localStorage.getItem("theme"); } catch { return null; } }
  document.getElementById("theme-toggle").onclick = () => {
    const next = root.dataset.theme === "dark" ? "light" : "dark";
    try { localStorage.setItem("theme", next); } catch { /* ignore */ }
    applyTheme(next);
  };
  document.getElementById("lang-toggle").onclick = () => setLang(L() === "en" ? "pt" : "en");
  function setLang(lang) {
    S.state.lang = lang; S.save();
    paintChrome(); route();
  }
  function paintChrome() {
    root.lang = L() === "pt" ? "pt-BR" : "en";
    document.querySelectorAll("[data-i18n]").forEach(el => { el.textContent = t(el.dataset.i18n); });
    document.getElementById("lang-label").innerHTML = `<span>${L() === "en" ? "EN" : "PT"}</span><span class="muted">/${L() === "en" ? "PT" : "EN"}</span>`;
    applyTheme(root.dataset.theme);
  }

  /* ---------------- router ---------------- */
  const routes = [
    [/^\/?$/, home], [/^\/welcome$/, welcome], [/^\/restore(?:\/([\w-]+))?$/, restore], [/^\/path$/, path],
    [/^\/lesson\/([\w-]+)$/, learn], [/^\/lesson\/([\w-]+)\/practice$/, practice],
    [/^\/testout\/([\w-]+)$/, testOut], [/^\/placement$/, placement],
    [/^\/alphabet$/, alphabet], [/^\/alphabet\/flash$/, flashcards], [/^\/alphabet\/trace$/, tracePage],
    [/^\/alphabet\/keyboard$/, keyboardPage], [/^\/alphabet\/read$/, readWords], [/^\/letters\/(.+)$/, letterDrill],
    [/^\/training$/, training], [/^\/type(?:\/(\w+))?$/, typing], [/^\/review$/, review], [/^\/speak$/, speak], [/^\/write$/, studio], [/^\/progress$/, progress]
  ];
  function route() {
    cleanup?.(); cleanup = null;
    RU.speech.stop?.();
    const hash = decodeURIComponent(location.hash.replace(/^#/, "")) || "/";
    if (!S.state.onboarded && !/^\/(welcome|placement|restore)(\/|$)/.test(hash)) { location.hash = "#/welcome"; return; }
    for (const [re, view] of routes) {
      const m = hash.match(re);
      if (m) {
        // A fresh element per view, so listeners never pile up across routes.
        const fresh = app.cloneNode(false);
        fresh.className = "";
        app.replaceWith(fresh);
        app = fresh;
        view(...m.slice(1));
        markNav(hash);
        window.scrollTo(0, 0);
        app.focus({ preventScroll: true });
        return;
      }
    }
    location.hash = "#/";
  }
  function typing(arg) { RU.typing.mount(app, fn => { cleanup = fn; }, arg); }
  function markNav(hash) {
    const sec = "/" + (hash.split("/")[1] || "");
    document.querySelectorAll("[data-nav]").forEach(a => {
      const target = a.getAttribute("href").slice(1);
      const on = target === sec || (sec === "/lesson" && target === "/path") || (["/alphabet", "/letters", "/review", "/speak", "/write", "/type"].includes(sec) && target === "/training") || (sec === "/testout" && target === "/path");
      a.classList.toggle("is-active", on);
      if (on) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
    });
    document.body.classList.toggle("is-welcome", sec === "/welcome");
    document.body.classList.toggle("is-focus", /^\/(lesson\/[\w-]+\/practice|testout|placement|letters)/.test(hash) || hash.startsWith("/review") && app.querySelector(".session"));
  }
  addEventListener("hashchange", route);

  const html = s => { app.insertAdjacentHTML("beforeend", s); };
  const goalXp = () => ({ 5: 30, 10: 60, 20: 120 }[S.state.goal] || 60);
  const todayXp = () => S.state.days[U.today()] || 0;
  const tr = s => S.showTranslit() ? `<span class="translit">${U.esc(U.translit(U.plain(s), L()))}</span>` : "";

  /* =========================================================
     Welcome & onboarding
     ========================================================= */
  function welcome() {
    let step = 0;
    const picks = new Set();
    let level = "zero";
    html(`<section class="hero shell">
      <canvas class="hero__canvas" aria-hidden="true"></canvas>
      <div class="hero__intro">
        <p class="eyebrow"><span class="marker"></span>${t("heroEyebrow")}</p>
        <h1>${t("heroTitleA")} <span>А</span> ${t("heroTitleB")} <span>Я</span></h1>
        <p class="hero__summary">${t("heroSummary")}</p>
        ${RU.backup.offer ? `<div class="card pad restore-offer"><b>${t("scFound")}</b> <span class="muted small">${restoreSummary(RU.backup.offer.summary)}</span><div class="row"><a class="button button--primary" href="#/restore/${RU.backup.offer.code.replace(/[^\w-]/g, "")}">${t("scRestoreBtn")}</a></div></div>` : ""}
        <p class="small"><a href="#/restore">${t("scHave")}</a></p>
        <div class="hero__chips"><span>${W.icon("alphabet")} ${t("chipAlphabet")}</span><span>${W.icon("speak")} ${t("chipSpeak")}</span><span>${W.icon("write")} ${t("chipWrite")}</span><span>${W.icon("spark")} ${t("chipAdaptive")}</span></div>
      </div>
      <div class="wizard card" aria-live="polite"></div>
    </section>`);
    cleanup = W.floatingLetters(app.querySelector(".hero__canvas"));
    const wiz = app.querySelector(".wizard");
    const steps = [
      () => `<p class="eyebrow">01 · ${t("wizLangEyebrow")}</p><h2>${t("wizLang")}</h2>
        <div class="choice-grid">
          <button class="choice ${L() === "en" ? "is-on" : ""}" data-lang="en"><b>English</b><small>I speak English</small></button>
          <button class="choice ${L() === "pt" ? "is-on" : ""}" data-lang="pt"><b>Português</b><small>Eu falo português</small></button>
        </div>`,
      () => {
        const st = S.state.settings, theme = root.dataset.theme, tl = st.translit;
        const pick = (attr, val, on, label, hint) => `<button class="choice ${on ? "is-on" : ""}" ${attr}="${val}" aria-pressed="${on}"><b>${label}</b>${hint ? `<small>${hint}</small>` : ""}</button>`;
        return `<p class="eyebrow">02 · ${t("wizPrefEyebrow")}</p><h2>${t("wizPref")}</h2>
        <p class="pref__label">${t("prefTheme")}</p>
        <div class="choice-grid">${pick("data-pref-theme", "light", theme === "light", t("dark") === "Dark" ? "☀ Light" : "☀ Claro")}${pick("data-pref-theme", "dark", theme === "dark", t("dark") === "Dark" ? "☾ Dark" : "☾ Escuro")}</div>
        <p class="pref__label">${t("prefTranslit")}</p>
        <div class="choice-grid choice-grid--3">${["auto", "on", "off"].map(v => pick("data-pref-translit", v, tl === v, t("pt_" + v))).join("")}</div>
        <p class="muted small">${t("prefTl_" + tl)}</p>
        <p class="pref__label">${t("prefSound")}</p>
        <div class="choice-grid">${pick("data-pref-autoplay", "1", st.autoplay, t("prefAutoplayOn"))}${pick("data-pref-autoplay", "0", !st.autoplay, t("prefAutoplayOff"))}</div>
        ${RU.backup.supported() ? `<p class="pref__label">${t("prefBackup")} <small class="muted">${t("prefBackupHint")}</small></p>
        <div class="choice-grid">${pick("data-pref-pm", "1", !!st.pwBackup, t("prefYes"))}${pick("data-pref-pm", "0", !st.pwBackup, t("prefNo"))}</div>` : ""}
        <p class="pref__label">${t("prefImport")}</p>
        <div class="row"><a class="button" href="#/restore">${t("prefImportCode")}</a>
          <label class="button">${t("prefImportFile")}<input type="file" accept="application/json" data-act="wiz-import" hidden></label></div>
        <p class="muted small">${t("prefLater")}</p>`;
      },
      () => `<p class="eyebrow">03 · ${t("wizNameEyebrow")}</p><h2>${t("wizName")}</h2>
        <input class="text-input" id="wiz-name" maxlength="30" value="${U.esc(S.state.name)}" placeholder="${U.esc(t("wizNamePh"))}" autocomplete="given-name">
        <p class="muted small">${t("wizNameHint")}</p>`,
      () => `<p class="eyebrow">04 · ${t("wizLevelEyebrow")}</p><h2>${t("wizLevel")}</h2>
        <div class="choice-list">
          ${[["zero", "sprout", "lvlZero", "lvlZeroD"], ["abc", "alphabet", "lvlAbc", "lvlAbcD"], ["test", "target", "lvlTest", "lvlTestD"]].map(([v, e, a, d]) =>
            `<button class="choice choice--row ${level === v ? "is-on" : ""}" data-level="${v}"><span class="choice__icon">${W.icon(e)}</span><span><b>${t(a)}</b><small>${t(d)}</small></span></button>`).join("")}
        </div>`,
      () => `<p class="eyebrow">05 · ${t("wizStyleEyebrow")}</p><h2>${t("wizStyle")}</h2>
        <p class="muted small">${t("wizStyleHint")}</p>
        <div class="choice-grid choice-grid--3">
          ${[["read", "eye"], ["listen", "ear"], ["write", "kbd"], ["speak", "speak"], ["hand", "hand"]].map(([m, e]) =>
            `<button class="choice ${picks.has(m) ? "is-on" : ""}" data-mod="${m}" aria-pressed="${picks.has(m)}"><span class="choice__icon">${W.icon(e)}</span><b>${t("mod_" + m)}</b></button>`).join("")}
        </div>`,
      () => `<p class="eyebrow">06 · ${t("wizGoalEyebrow")}</p><h2>${t("wizGoal")}</h2>
        <div class="choice-grid choice-grid--3">
          ${[[5, "goal5"], [10, "goal10"], [20, "goal20"]].map(([g, k]) =>
            `<button class="choice ${S.state.goal === g ? "is-on" : ""}" data-goal="${g}"><b>${g} min</b><small>${t(k)}</small></button>`).join("")}
        </div>`
    ];
    function draw() {
      wiz.innerHTML = `<div class="wizard__dots">${steps.map((_, i) => `<span class="${i <= step ? "is-on" : ""}"></span>`).join("")}</div>
        ${steps[step]()}
        <div class="wizard__nav">
          ${step ? `<button class="button" data-act="back">${t("back")}</button>` : "<span></span>"}
          <button class="button button--primary" data-act="next">${step === steps.length - 1 ? t("letsGo") : t("next")} ${W.icon("arrow")}</button>
        </div>`;
      wiz.querySelector("#wiz-name")?.addEventListener("input", e => { S.state.name = e.target.value.trim(); });
    }
    wiz.addEventListener("click", e => {
      const b = e.target.closest("button"); if (!b) return;
      if (b.dataset.lang) { S.state.lang = b.dataset.lang; S.save(); paintChrome(); route(); return; }
      if (b.dataset.prefTheme) { try { localStorage.setItem("theme", b.dataset.prefTheme); } catch { /* ignore */ } applyTheme(b.dataset.prefTheme); }
      if (b.dataset.prefTranslit) { S.state.settings.translit = b.dataset.prefTranslit; S.save(); }
      if (b.dataset.prefAutoplay) { S.state.settings.autoplay = b.dataset.prefAutoplay === "1"; S.save(); }
      if (b.dataset.prefPm) { S.state.settings.pwBackup = b.dataset.prefPm === "1"; S.save(); }
      if (b.dataset.level) level = b.dataset.level;
      if (b.dataset.mod) picks.has(b.dataset.mod) ? picks.delete(b.dataset.mod) : picks.add(b.dataset.mod);
      if (b.dataset.goal) S.state.goal = +b.dataset.goal;
      if (b.dataset.act === "back") step--;
      if (b.dataset.act === "next") {
        if (step < steps.length - 1) step++;
        else return finish();
      }
      draw();
    });
    wiz.addEventListener("change", e => {
      if (e.target.dataset.act !== "wiz-import") return;
      const f = e.target.files[0]; if (!f) return;
      f.text().then(txt => {
        try { if (!S.importState(JSON.parse(txt))) throw 0; S.state.onboarded = true; S.save(); paintChrome(); location.hash = "#/"; }
        catch { alert(t("importError")); }
      });
    });
    function finish() {
      // Self-reported preferences are a gentle prior; real answers soon override them.
      picks.forEach(m => { S.state.mod[m].acc = 0.7; });
      S.state.onboarded = true;
      if (level === "abc") placeThrough("abc5");
      S.save();
      if (S.state.settings.pwBackup) RU.backup.store(true);
      location.hash = level === "test" ? "#/placement" : "#/";
    }
    draw();
  }

  function restoreSummary(s) {
    return t("scSummary").replace("{d}", s.lessonsDone).replace("{n}", s.lessonsTotal).replace("{xp}", s.xp).replace("{s}", s.streak);
  }

  function restore(arg) {
    html(`<section class="shell narrow">
      <p class="eyebrow"><span class="marker"></span>${t("scEyebrow")}</p>
      <h1 class="page-title">${t("scRestoreTitle")}</h1>
      <div class="card pad">
        <label>${t("scPaste")}<input class="text-input savecode__input" id="sc-input" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="RU1-XXXXX-XXXXX-…" value="${U.esc(arg || "")}"></label>
        <div class="sc-preview" id="sc-preview" aria-live="polite"></div>
        <div class="row">
          <button class="button button--primary" id="sc-go" disabled>${t("scRestoreBtn")}</button>
          ${RU.backup.supported() ? `<button class="button" id="sc-pm">${t("scFromPm")}</button>` : ""}
          <a class="button" href="#/${S.state.onboarded ? "progress" : "welcome"}">${t("back")}</a>
        </div>
        ${S.state.onboarded ? `<p class="muted small">${t("scReplaceWarn")}</p>` : ""}
      </div>
    </section>`);
    const input = app.querySelector("#sc-input"), prev = app.querySelector("#sc-preview"), go = app.querySelector("#sc-go");
    function check() {
      const v = input.value.trim();
      go.disabled = true; prev.textContent = "";
      if (!v) return;
      const r = S.previewCode(v);
      if (r.ok) { prev.innerHTML = `<p><b>${t("scValid")}</b> ${restoreSummary(r.summary)}</p>`; go.disabled = false; }
      else prev.innerHTML = `<p class="sc-error">${t(r.error === "check" ? "scBadCheck" : "scBadFormat")}</p>`;
    }
    input.addEventListener("input", check);
    go.addEventListener("click", () => {
      const r = S.importCode(input.value);
      if (!r.ok) return check();
      S.state.onboarded = true; S.save();
      RU.backup.clearOffer();
      paintChrome();
      location.hash = "#/";
    });
    app.querySelector("#sc-pm")?.addEventListener("click", () => RU.backup.recover(false).then(code => { if (code) { input.value = code; check(); } else prev.innerHTML = `<p class="sc-error">${t("scNoPm")}</p>`; }));
    check();
  }

  function placeThrough(id) {
    const idx = S.lessonIndex(id);
    RU.lessons.slice(0, idx + 1).forEach(l => {
      const r = S.state.lessons[l.id] || (S.state.lessons[l.id] = { best: 0, last: 0, attempts: 0, done: false, at: 0 });
      if (!r.done) { r.done = true; r.best = Math.max(r.best, 0.8); r.placed = true; }
    });
    S.unlockThrough(idx + 1);
  }

  /* =========================================================
     Home
     ========================================================= */
  function home() {
    const st = S.state;
    const next = S.nextLesson();
    const recs = S.recommendations();
    const due = S.dueKeys().length;
    const recommendations = recs.filter(r => r.kind !== "next").slice(0, 5);
    const prog = Math.min(1, todayXp() / goalXp());
    const learned = Object.entries(st.items).filter(([k]) => k.startsWith("v:") && S.strength(k) >= 0.5).length;
    const wod = wordOfDay();
    html(`<section class="shell home">
      <div class="home__head">
        <div>
          <p class="eyebrow"><span class="marker"></span>${greetingWord()}</p>
          <h1 class="page-title">${st.name ? `${U.esc(st.name)}, ${t("homeTitle")}` : t("homeTitle").replace(/^./, c => c.toUpperCase())}</h1>

        </div>
        <div class="goal">
          <svg viewBox="0 0 44 44" class="goal__ring" aria-hidden="true"><circle cx="22" cy="22" r="19"/><circle cx="22" cy="22" r="19" style="stroke-dasharray:${(prog * 119.4).toFixed(1)} 119.4"/></svg>
          <div><b>${todayXp()}/${goalXp()} XP</b><small>${t("dailyGoal")}</small></div>
          <div class="goal__streak">${W.icon("fire")}<b>${st.streak.days}</b><small>${t("days")}</small></div>
        </div>
      </div>
      ${next ? `<a class="continue card" href="#/lesson/${next.id}">
        <div class="continue__art grid-bg"><span class="ru">${U.esc(next.ru)}</span></div>
        <div class="continue__body">
          <p class="eyebrow">${t("continueEyebrow")} · ${unitLevel(next)}</p>
          <h2>${U.esc(loc(next.title))}</h2>
          <p class="muted">${next.kind === "alphabet" ? t("alphaPracticeHint") : t("continueHint")}</p>
          <span class="button button--primary">${t("start")} ${W.icon("arrow")}</span>
        </div></a>` : `<div class="card pad"><h2>${t("courseDone")}</h2><p class="muted">${t("courseDoneHint")}</p></div>`}
      <div class="home-actions">
        <a class="card quick-action" href="#/review"><span class="quick-action__icon">${W.icon("review")}</span><span><b>${t("navReview")}</b><small>${due ? due + " · " + t("tileReviewDue") : t("tileReview")}</small></span>${W.icon("arrow")}</a>
        <a class="card quick-action" href="#/training"><span class="quick-action__icon">${W.icon("target")}</span><span><b>${t("trainingHome")}</b><small>${t("trainingHomeD")}</small></span>${W.icon("arrow")}</a>
      </div>
      <div class="home__grid">
        <section class="card pad">
          <p class="eyebrow">${t("forYou")}</p>
          <h2 class="h3">${t("recsTitle")}</h2>
          <ul class="recs">${recommendations.slice(0, 2).map(recItem).join("") || `<li class="muted">${t("recsEmpty")}</li>`}</ul>
          ${recommendations.length > 2 ? `<details class="more-recs"><summary>${t("moreRecs")}</summary><ul class="recs">${recommendations.slice(2).map(recItem).join("")}</ul></details>` : ""}
        </section>
        <section class="card pad wod">
          <p class="eyebrow">${t("wordOfDay")}</p>
          <p class="ru ru--big">${U.stressHtml(wod[0])}</p>${tr(wod[0])}
          <p class="muted">${U.esc(mean(wod))}</p>
          <div class="row">${W.audioBtn(wod[0], t("listen"))} ${W.slowBtn(wod[0])}</div>
        </section>
      </div>
      <details class="disclosure card home-stats"><summary>${t("homeDetails")}</summary><div class="disclosure__body"><p class="muted">${paceLine()}</p>
      <div class="stats">
        <div><b>${st.xp}</b><span>XP</span></div>
        <div><b>${RU.lessons.filter(l => st.lessons[l.id]?.done).length}/${RU.lessons.length}</b><span>${t("lessons")}</span></div>
        <div><b>${learned}</b><span>${t("wordsLearned")}</span></div>
        <div><b>${st.notebook.length}</b><span>${t("texts")}</span></div>
      </div><a class="back-link" href="#/progress">${t("navProgress")} ${W.icon("arrow")}</a></div></details>
    </section>`);
  }
  function training() {
    const st = S.state;
    const due = S.dueKeys().length;
    html(`<section class="shell training">
      <h1 class="page-title">${t("navTraining")}</h1>
      <p class="lead">${t("trainingIntro")}</p>
      <div class="tiles">
        ${tile("#/alphabet", "Аа", t("navAlphabet"), t("tileAlphabet"))}
        ${tile("#/review", due, t("navReview"), due ? t("tileReviewDue") : t("tileReview"))}
        ${tile("#/speak", W.icon("speak"), t("navSpeak"), t("tileSpeak"))}
        ${tile("#/write", W.icon("write"), t("navWrite"), t("tileWrite"))}
        ${tile("#/type", W.icon("kbd"), t("tileTypeTitle"), S.typingReady() && !st.typing.runs.length ? t("tileTypeNew") : st.typing.runs.length ? t("tileTypeBest").replace("{n}", Math.max(...Object.values(st.typing.best).map(b => Math.round(b.wpm)))) : t("tileType"))}
      </div>
    </section>`);
  }
  const tile = (href, big, title, sub) => `<a class="tile-link card" href="${href}"><span class="tile-link__big">${big}</span><b>${title}</b><small>${sub}</small></a>`;
  function greetingWord() {
    const h = new Date().getHours();
    const ru = h < 5 ? "Доброй ночи" : h < 12 ? "Доброе утро" : h < 18 ? "Добрый день" : "Добрый вечер";
    return `${ru}!`;
  }
  function paceLine() {
    const p = S.profile();
    if (!S.state.history.length) return t("paceNew");
    const best = p.best ? t("bestBy").replace("{m}", t("mod_" + p.best).toLowerCase()) : "";
    return `${t("pace_" + p.pace)} ${best}`;
  }
  function unitLevel(lesson) {
    const u = RU.units.find(x => x.id === lesson.unit);
    return u.level === "0" ? loc(u.name) : `${u.level} · ${loc(u.name)}`;
  }
  function wordOfDay() {
    const known = RU.lessons.filter(l => S.state.lessons[l.id]?.done && l.vocab);
    const pool = (known.length ? known : RU.lessons.filter(l => l.vocab).slice(0, 2)).flatMap(l => l.vocab);
    const d = new Date(); const seed = d.getFullYear() * 400 + d.getMonth() * 31 + d.getDate();
    return pool[seed % pool.length];
  }
  function recItem(r) {
    const map = {
      retry: () => [`#/lesson/${r.lesson.id}/practice`, "retry", t("recRetry").replace("{l}", loc(r.lesson.title)), t("recRetryD")],
      review: () => [`#/review`, "review", t("recReview").replace("{n}", r.count), t("recReviewD")],
      testout: () => [`#/testout/${r.lesson.id}`, "skip", t("recTestout").replace("{l}", loc(r.lesson.title)), t("recTestoutD")],
      letters: () => [`#/letters/${r.letters.join("")}`, "alphabet", t("recLetters").replace("{l}", r.letters.join(" ")), t("recLettersD")],
      weak: () => [`#/lesson/${r.lesson.id}/practice`, "trend", t("recWeak").replace("{l}", loc(r.lesson.title)), t("recWeakD")],
      modality: () => [r.mod === "speak" ? "#/speak" : r.mod === "hand" ? "#/alphabet/trace" : r.mod === "write" ? "#/write" : "#/review", "target", t("recModality").replace("{m}", t("mod_" + r.mod).toLowerCase()), t("recModalityD")],
      typing: () => ["#/type", "kbd", t("recTyping"), t("recTypingD")],
      typeFocus: () => ["#/type/focus", "kbd", t("recTypeFocus").replace("{l}", r.letters.join(" ")), t("recTypeFocusD")],
      notebook: () => ["#/write", "notebook", t("recNotebook"), t("recNotebookD")],
      speak: () => ["#/speak", "speak", t("recSpeak"), t("recSpeakD")],
      studio: () => ["#/write", "flag", t("recStudio"), t("recStudioD")],
      next: () => [`#/lesson/${r.lesson.id}`, "arrow", loc(r.lesson.title), ""]
    };
    const [href, e, title, sub] = map[r.kind]();
    return `<li><a href="${href}" class="rec"><span class="rec__icon">${W.icon(e)}</span><span><b>${U.esc(title)}</b><small>${U.esc(sub)}</small></span>${W.icon("arrow")}</a></li>`;
  }

  /* =========================================================
     Course path
     ========================================================= */
  function path() {
    const currentUnit = S.nextLesson()?.unit || RU.units[RU.units.length - 1]?.id;
    html(`<section class="shell">
      <p class="eyebrow"><span class="marker"></span>${t("pathEyebrow")}</p>
      <h1 class="page-title">${t("pathTitle")}</h1>
      <p class="muted lead">${t("pathIntro")}</p><p class="muted small course-hint">${t("courseHint")}</p>
      ${RU.units.map(u => {
        const lessons = RU.lessons.filter(l => l.unit === u.id);
        const done = lessons.filter(l => S.state.lessons[l.id]?.done).length;
        return `<details class="unit course-unit card" ${u.id === currentUnit ? "open" : ""}>
          <summary class="unit__head"><span class="unit__level">${u.level}</span><div><h2 class="h3">${loc(u.name)}</h2><small class="muted">${done}/${lessons.length} ${t("completed")}</small></div>
          <div class="meter"><span style="width:${(done / lessons.length) * 100}%"></span></div></summary>
          <ol class="lessons">${lessons.map(l => lessonCard(l)).join("")}</ol>
        </details>`;
      }).join("")}
    </section>`);
  }
  function lessonCard(l) {
    const st = S.lessonStatus(l.id);
    const rec = S.state.lessons[l.id];
    const m = rec?.done ? S.lessonMastery(l) : 0;
    const href = st === "locked" ? `#/testout/${l.id}` : `#/lesson/${l.id}`;
    return `<li><a class="lesson card is-${st}" href="${href}">
      <span class="lesson__ru ru">${U.esc(l.ru)}</span>
      <span class="lesson__title">${U.esc(loc(l.title))}</span>
      <span class="lesson__meta">${st === "locked" ? `${W.icon("lock")} ${t("testOutShort")}` : st === "done" ? `${W.icon("check")} ${Math.round((rec.placed && !rec.attempts ? rec.best : Math.max(rec.best, m)) * 100)}%` : `<b>${t("start")}</b>`}</span>
    </a></li>`;
  }

  /* =========================================================
     Lesson: learn screen
     ========================================================= */
  function learn(id) {
    const l = RU.lessons.find(x => x.id === id);
    if (!l) { location.hash = "#/path"; return; }
    if (S.lessonStatus(id) === "locked") { location.hash = `#/testout/${id}`; return; }
    if (l.kind === "alphabet") return learnAlphabet(l);
    const p = S.profile();
    const listenFirst = p.best === "listen" || p.best === "speak";
    const tableHtml = l.table ? `<div class="table-wrap"><table class="gtable"><thead><tr>${l.table[0].map(c => `<th>${U.stressHtml(c)}</th>`).join("")}</tr></thead>
      <tbody>${l.table.slice(1).map(r => `<tr>${r.map((c, i) => `<td>${i === 0 ? `<b>${U.stressHtml(c)}</b>` : `${U.stressHtml(c)} ${/[а-яё]/i.test(c) && X.audioOk() ? `<button class="mini-say" data-say="${U.esc(c)}" aria-label="${U.esc(t("listen"))}">${W.icon("sound")}</button>` : ""}`}</td>`).join("")}</tr>`).join("")}</tbody></table></div>` : "";
    const grammar = `<section class="card pad learn__grammar"><p class="eyebrow">${t("howItWorks")}</p>${loc(l.grammar)}${tableHtml}</section>`;
    const vocab = `<section class="learn__vocab">
      <div class="section-head"><h2 class="h3">${t("words")}</h2>${X.audioOk() ? `<button class="button" data-act="playall">${W.icon("play")} ${t("playAll")}</button>` : ""}</div>
      <div class="vcards">${l.vocab.map((v, i) => `<button class="vcard card" data-say="${U.esc(v[0])}" data-i="${i}">
        <span class="ru">${U.stressHtml(v[0])}</span>${tr(v[0])}<span class="vcard__mean">${U.esc(mean(v))}</span>${W.icon("sound")}
      </button>`).join("")}</div></section>`;
    const phrases = `<section class="learn__phrases"><h2 class="h3">${t("phrases")}</h2>
      <ul class="phrases">${l.sentences.map(s => `<li class="phrase card"><div><p class="ru">${U.stressHtml(s[0])}</p>${tr(s[0])}<p class="muted">${U.esc(mean(s))}</p></div>
        <div class="row">${W.audioBtn(s[0])}${W.slowBtn(s[0])}</div></li>`).join("")}</ul></section>`;
    const tip = adaptTip(p);
    html(`<section class="shell learn">
      <a class="back-link" href="#/path">${W.icon("left")} ${t("navPath")}</a>
      <header class="learn__head">
        <p class="eyebrow"><span class="marker"></span>${unitLevel(l)}</p>
        <h1 class="page-title"><span class="ru">${U.stressHtml(l.ru)}</span></h1>
        <p class="lead">${U.esc(loc(l.title))}</p>
        ${tip ? `${W.note("spark", tip)}` : ""}
      </header>
      <p class="muted small lesson-hint">${t("lessonSections")}</p>
      ${(listenFirst ? [["phrases", phrases], ["words", vocab], ["lessonGrammar", grammar]] : [["lessonGrammar", grammar], ["words", vocab], ["phrases", phrases]]).map(([label, content], i) => `<details class="disclosure card lesson-section" ${i === 0 ? "open" : ""}><summary><span class="section-number">${i+1}</span>${t(label)}</summary><div class="disclosure__body">${content}</div></details>`).join("")}
      <div class="learn__cta card pad">
        <div><b>${t("readyToPractice")}</b><p class="muted small">${t("practiceHint")}</p></div>
        <a class="button button--primary" href="#/lesson/${l.id}/practice">${t("practice")} ${W.icon("arrow")}</a>
      </div>
    </section>`);
    app.querySelector('[data-act="playall"]')?.addEventListener("click", e => {
      const cards = [...app.querySelectorAll(".vcard")];
      let i = 0;
      const step = () => {
        app.querySelectorAll(".vcard.is-playing").forEach(c => c.classList.remove("is-playing"));
        if (i >= cards.length || !cards[0].isConnected) return;
        const c = cards[i++]; c.classList.add("is-playing"); c.scrollIntoView({ block: "nearest", behavior: "smooth" });
        RU.speech.say(c.dataset.say, { onend: () => setTimeout(step, 450) });
      };
      step();
    });
  }
  function adaptTip(p) {
    if (!S.state.history.length) return "";
    if (p.best === "listen") return t("tipListen");
    if (p.best === "read") return t("tipRead");
    if (p.best === "write") return t("tipWrite");
    if (p.best === "speak") return t("tipSpeak");
    if (p.best === "hand") return t("tipHand");
    return "";
  }

  function learnAlphabet(l) {
    const group = RU.letterGroups.find(g => g.id === l.group);
    const letters = RU.letters.filter(x => x.group === l.group);
    html(`<section class="shell learn">
      <a class="back-link" href="#/path">${W.icon("left")} ${t("navPath")}</a>
      <header class="learn__head">
        <p class="eyebrow"><span class="marker"></span>${t("alphabetGroup")} ${l.group}/5</p>
        <h1 class="page-title">${loc(group.name)}</h1>
        <p class="lead">${loc(group.desc)}</p>
      </header>
      <div class="letter-cards">${letters.map(letterCard).join("")}</div>
      ${l.group === 5 ? `<section class="card pad"><p class="eyebrow">${t("readingTime")}</p><p>${t("readingTimeD")}</p></section>` : ""}
      <div class="learn__cta card pad">
        <div><b>${t("readyToPractice")}</b><p class="muted small">${t("alphaPracticeHint")}</p></div>
        <a class="button button--primary" href="#/lesson/${l.id}/practice">${t("practice")} ${W.icon("arrow")}</a>
      </div>
    </section>`);
    bindLetterCards();
  }
  function letterCard(x) {
    const tip = RU.letterTips[x.up];
    return `<article class="lcard card">
      <div class="lcard__glyphs"><span class="lcard__print">${x.up}${x.low}</span><span class="lcard__cursive">${x.up}${x.low}</span></div>
      <div class="lcard__body">
        <p><b class="accent">“${U.esc(x.tr[L()])}”</b> <span class="muted">[${U.esc(x.ipa)}]</span></p>
        <p>${U.esc(x.sound[L()])}</p>
        ${tip ? `<p class="lcard__tip">${W.icon("bulb")}<span>${U.esc(tip[L()])}</span></p>` : ""}
        <p class="lcard__ex"><span class="ru">${U.letterInWordHtml(x.ex[0], x.low)}</span> · ${U.esc(mean(x.ex))}</p>
        <p class="lcard__legend">${t("exLegend")}</p>
        <div class="row">${W.audioBtn(x.name, t("name"))} ${"аеёиоуыэюя".includes(x.low) ? W.audioBtn(x.name, t("sustain"), "", true) : ""} ${W.audioBtn(x.ex[0], t("example"))} ${W.slowBtn(x.ex[0])}
          <button class="button button--small" data-trace="${x.up}">${W.icon("pen")} ${t("trace")}</button></div>
      </div>
    </article>`;
  }
  function bindLetterCards() {
    app.querySelectorAll("[data-trace]").forEach(b => b.onclick = () => openTrace(b.dataset.trace));
  }
  function openTrace(up) {
    const x = RU.letters.find(l => l.up === up);
    const dlg = document.createElement("dialog");
    dlg.className = "dialog";
    dlg.innerHTML = `<div class="dialog__head"><h2 class="h3">${t("trace")} <span class="ru">${x.up} ${x.low}</span></h2><button class="session__quit" data-close aria-label="${t("close")}">${W.icon("x")}</button></div>
      <div class="seg" role="tablist">${[["low", "print", x.low], ["up", "print", x.up], ["low", "cursive", x.low], ["up", "cursive", x.up]].map(([c, s, g], i) =>
        `<button class="seg__btn ${i === 0 ? "is-on" : ""}" data-text="${g}" data-style="${s}">${s === "cursive" ? `<span class="cursive">${g}</span>` : g}</button>`).join("")}</div>`;
    const board = W.traceBoard({ text: x.low, style: "print", onScore: (s, ok, free) => S.recordAnswer({ mod: "hand", correct: ok, ms: 6000, letter: x.up, key: "l:" + x.up, weight: free ? 1.2 : 1 }) });
    dlg.appendChild(board);
    dlg.addEventListener("click", e => {
      const b = e.target.closest(".seg__btn");
      if (b) { dlg.querySelectorAll(".seg__btn").forEach(x => x.classList.toggle("is-on", x === b)); board.setText(b.dataset.text, b.dataset.style); }
      if (e.target.closest("[data-close]") || e.target === dlg) dlg.close();
    });
    dlg.addEventListener("close", () => dlg.remove());
    document.body.appendChild(dlg);
    dlg.showModal();
  }

  /* =========================================================
     Practice → writing → results
     ========================================================= */
  function practice(id) {
    const l = RU.lessons.find(x => x.id === id);
    if (!l || S.lessonStatus(id) === "locked") { location.hash = "#/path"; return; }
    const session = {};
    const exercises = l.kind === "alphabet" ? X.alphabetSession(l, session) : X.lessonSession(l, session);
    app.className = "focus";
    X.run(app, {
      title: loc(l.title), exercises, session,
      onFinish: res => {
        const passed = S.finishLesson(l.id, res.score, res.ms, res.n);
        if (l.write && !l.write.studio && passed) writeStep(l, () => results(l, res, passed));
        else results(l, res, passed);
      }
    });
  }

  function writeStep(l, done) {
    app.className = "focus";
    app.innerHTML = `<section class="shell narrow writestep">
      <p class="eyebrow"><span class="marker"></span>${t("writeStep")}</p>
      <h1 class="h2">${t("writeStepTitle")}</h1>
      <p class="lead">${U.esc(loc(l.write))}</p>
      <div class="editor card">
        <textarea class="cyr-input editor__text" rows="${Math.max(3, l.write.lines + 1)}" lang="ru" spellcheck="false" placeholder="${U.esc(t("writeHerePh"))}"></textarea>
        <div class="editor__bar"><span class="editor__count"></span><span class="row">
          ${X.audioOk() ? `<button class="button button--small" data-act="hear">${W.icon("sound")} ${t("hearMyText")}</button>` : ""}
          <button class="button button--small" data-act="kbd">${W.icon("kbd")} ${t("keyboard")}</button>
          <button class="button button--small" data-act="model">${t("showExample")}</button></span></div>
        <div class="editor__kbd" hidden></div>
      </div>
      <div class="model card pad" hidden><p class="eyebrow">${t("example")}</p>${l.write.model.split("\n").map(x => `<p class="ru-line">${U.stressHtml(x)} ${X.audioOk() ? W.audioBtn(x) : ""}</p>`).join("")}</div>
      <p class="writestep__msg" aria-live="polite"></p>
      <div class="row row--end">
        <button class="button" data-act="skip">${t("skip")}</button>
        <button class="button button--primary" data-act="save">${t("saveNotebook")} ${W.icon("arrow")}</button>
      </div>
    </section>`;
    const ta = app.querySelector("textarea");
    const count = () => {
      const lines = ta.value.split("\n").filter(x => x.trim()).length;
      app.querySelector(".editor__count").textContent = `${lines}/${l.write.lines} ${t("lines")}`;
      app.querySelector(".editor__count").classList.toggle("is-ok", lines >= l.write.lines);
    };
    ta.addEventListener("input", count); count();
    app.querySelector(".editor__kbd").appendChild(W.keyboard(ta));
    app.addEventListener("click", function h(e) {
      const act = e.target.closest("button")?.dataset.act;
      if (!act) return;
      if (act === "kbd") { const k = app.querySelector(".editor__kbd"); k.hidden = !k.hidden; }
      if (act === "model") app.querySelector(".model").hidden = false;
      if (act === "hear") RU.speech.say(ta.value);
      if (act === "skip") { app.removeEventListener("click", h); done(); }
      if (act === "save") {
        const text = ta.value.trim();
        const lines = text.split("\n").filter(x => x.trim());
        const msg = app.querySelector(".writestep__msg");
        if (!lines.length) { msg.textContent = t("writeSomething"); return; }
        const latin = lines.some(x => x.split(/\s+/).some(U.hasLatinInside));
        if (!lines.some(x => U.isCyr(x))) { msg.textContent = t("needCyrillic"); return; }
        S.state.notebook.push({ id: l.id, text, t: Date.now() });
        S.recordAnswer({ mod: "write", correct: lines.length >= l.write.lines && !latin, ms: 20000, weight: 1.5 });
        S.addXp(10 + lines.length * 2); S.save();
        app.removeEventListener("click", h);
        if (latin) { msg.textContent = t("latinWarning"); setTimeout(done, 1600); } else done();
      }
    });
  }

  function results(l, res, passed) {
    app.className = "";
    const p = S.profile();
    const pct = Math.round(res.score * 100);
    const next = S.nextLesson();
    const mods = Object.entries(res.byMod);
    const strongest = mods.filter(([, v]) => v.n >= 2).sort((a, b) => b[1].c / b[1].n - a[1].c / a[1].n)[0];
    const weakest = mods.filter(([, v]) => v.n >= 2).sort((a, b) => a[1].c / a[1].n - b[1].c / b[1].n)[0];
    if (passed) W.confetti();
    app.innerHTML = `<section class="shell narrow results">
      <div class="results__score" style="--p:${pct}"><span>${pct}%</span></div>
      <h1 class="h2">${passed ? (pct >= 90 ? t("resExcellent") : t("resGood")) : t("resRetry")}</h1>
      <p class="lead">${U.esc(loc(l.title))}</p>
      <div class="card pad">
        <p class="eyebrow">${t("howYouDid")}</p>
        <ul class="bars">${mods.map(([m, v]) => `<li><span>${t("mod_" + m)}</span><div class="meter"><span style="width:${v.c / v.n * 100}%"></span></div><b>${v.c}/${v.n}</b></li>`).join("")}</ul>
        ${W.note("spark", adaptSummary(p, strongest, weakest, res.score))}
      </div>
      ${res.mistakes.length ? `<div class="card pad"><p class="eyebrow">${t("toReview")}</p><ul class="mistakes">${res.mistakes.filter((m, i, a) => a.findIndex(x => (x.full || x.reveal || x.answer) === (m.full || m.reveal || m.answer)) === i).slice(0, 8).map(m => {
        const a = m.full || m.reveal || m.answer;
        return `<li>${a ? `<span class="ru">${U.stressHtml(a)}</span>` : ""} ${m.meaning ? `<span class="muted">· ${U.esc(m.meaning)}</span>` : ""} ${a && X.audioOk() ? W.audioBtn(a) : ""}</li>`;
      }).join("")}</ul></div>` : ""}
      ${passed && l.kind === "alphabet" && S.typingReady() && !S.state.typing.runs.length ? `<div class="card pad">${W.note("kbd", t("typeUnlocked"))}<a class="button button--small" href="#/type">${t("typeUnlockedGo")}</a></div>` : ""}
      <div class="row row--end">
        ${passed ? "" : `<a class="button" href="#/lesson/${l.id}">${t("reviewLesson")}</a>`}
        <a class="button" href="#/lesson/${l.id}/practice" data-again>${t("again")}</a>
        ${passed && next ? `<a class="button button--primary" href="#/lesson/${next.id}">${t("nextLesson")}: ${U.esc(loc(next.title))} ${W.icon("arrow")}</a>` : `<a class="button button--primary" href="#/">${t("home")} ${W.icon("arrow")}</a>`}
      </div>
    </section>`;
    app.querySelector("[data-again]").onclick = e => { e.preventDefault(); practice(l.id); };
  }
  function adaptSummary(p, strongest, weakest, score) {
    const parts = [];
    if (strongest) parts.push(t("sumStrong").replace("{m}", t("mod_" + strongest[0]).toLowerCase()));
    if (weakest && weakest !== strongest && weakest[1].c / weakest[1].n < 0.75) parts.push(t("sumWeak").replace("{m}", t("mod_" + weakest[0]).toLowerCase()));
    parts.push(t("sumPace_" + p.pace));
    if (score < 0.6) parts.push(t("sumRetry"));
    return parts.join(" ");
  }

  /* ---------------- test-out & placement ---------------- */
  function testOut(id) {
    const l = RU.lessons.find(x => x.id === id);
    if (!l) { location.hash = "#/path"; return; }
    if (S.lessonStatus(id) !== "locked") { location.hash = `#/lesson/${id}`; return; }
    html(`<section class="shell narrow">
      <a class="back-link" href="#/path">${W.icon("left")} ${t("navPath")}</a>
      <p class="eyebrow"><span class="marker"></span>${t("testOutEyebrow")}</p>
      <h1 class="page-title">${U.esc(loc(l.title))}</h1>
      <p class="lead">${t("testOutIntro")}</p>
      <div class="row"><a class="button" href="#/path">${t("back")}</a><button class="button button--primary" data-go>${t("startTest")} ${W.icon("arrow")}</button></div>
    </section>`);
    app.querySelector("[data-go]").onclick = () => {
      app.className = "focus";
      document.body.classList.add("is-focus");
      X.run(app, { title: t("testOutEyebrow"), exercises: X.testOutSession(l), onFinish: res => {
        document.body.classList.remove("is-focus");
        const ok = res.score >= 0.8;
        if (ok) { placeThrough(l.id); W.confetti(); }
        app.className = "";
        app.innerHTML = `<section class="shell narrow results">
          <div class="results__score" style="--p:${Math.round(res.score * 100)}"><span>${Math.round(res.score * 100)}%</span></div>
          <h1 class="h2">${ok ? t("testOutPass") : t("testOutFail")}</h1>
          <p class="lead">${ok ? t("testOutPassD") : t("testOutFailD")}</p>
          <div class="row row--end"><a class="button button--primary" href="#/path">${t("navPath")} ${W.icon("arrow")}</a></div>
        </section>`;
      } });
    };
  }

  function placement() {
    S.state.onboarded = true; S.save();
    html(`<section class="shell narrow">
      <p class="eyebrow"><span class="marker"></span>${t("placementEyebrow")}</p>
      <h1 class="page-title">${t("placementTitle")}</h1>
      <p class="lead">${t("placementIntro")}</p>
      <div class="row"><a class="button" href="#/">${t("skip")}</a><button class="button button--primary" data-go>${t("startTest")} ${W.icon("arrow")}</button></div>
    </section>`);
    app.querySelector("[data-go]").onclick = () => {
      app.className = "focus";
      document.body.classList.add("is-focus");
      const exercises = X.placementSession();
      X.run(app, { title: t("placementEyebrow"), exercises, placement: true, onFinish: res => {
        document.body.classList.remove("is-focus");
        const bandOk = [0, 1, 2, 3, 4, 5].map(b => {
          const ex = exercises.filter(e => e.band === b);
          return ex.filter(e => res.answers.get(e)).length >= Math.ceil(ex.length * 0.66);
        });
        let reached = -1;
        for (let b = 0; b < bandOk.length && bandOk[b]; b++) reached = b;
        const lastIds = ["abc5", "verbs2", "time", "dative", "compare", "idioms"];
        if (reached >= 0) placeThrough(lastIds[reached]);
        const levelNames = ["0", "A1", "A1+", "A2", "B1", "B2"];
        const next = S.nextLesson();
        app.className = "";
        app.innerHTML = `<section class="shell narrow results">
          <div class="results__score" style="--p:${Math.round(res.score * 100)}"><span>${reached >= 0 ? levelNames[reached] : W.icon("sprout")}</span></div>
          <h1 class="h2">${reached >= 0 ? t("placedAt").replace("{l}", levelNames[reached]) : t("placedZero")}</h1>
          <p class="lead">${t("placedD")}</p>
          <div class="row row--end">${next ? `<a class="button button--primary" href="#/lesson/${next.id}">${t("start")}: ${U.esc(loc(next.title))} ${W.icon("arrow")}</a>` : ""}</div>
        </section>`;
      } });
    };
  }

  /* =========================================================
     Alphabet hub
     ========================================================= */
  function alphabet() {
    const st = S.state;
    html(`<section class="shell">
      <p class="eyebrow"><span class="marker"></span>${t("alphaEyebrow")}</p>
      <h1 class="page-title">${t("alphaTitle")}</h1>
      <p class="lead muted">${t("alphaIntro")}</p>
      <div class="modes">
        ${mode("#/alphabet/flash", W.icon("cards"), t("modeFlash"), t("modeFlashD"))}
        ${mode(`#/letters/${RU.letters.map(l => l.up).join("")}`, W.icon("ear"), t("modeQuiz"), t("modeQuizD"))}
        ${mode("#/alphabet/trace", W.icon("hand"), t("modeTrace"), t("modeTraceD"))}
        ${mode("#/alphabet/read", W.icon("book"), t("modeRead"), t("modeReadD"))}
        ${mode("#/alphabet/keyboard", W.icon("kbd"), t("modeKbd"), t("modeKbdD"))}
        ${S.typingReady() ? mode("#/type", W.icon("trend"), t("modeType"), t("modeTypeD")) : ""}
      </div>
      <div class="section-head"><h2 class="h3">${t("allLetters")}</h2>
        <div class="seg" role="group"><button class="seg__btn is-on" data-view="print">${t("print")}</button><button class="seg__btn" data-view="cursive"><span class="cursive">${t("cursive")}</span></button></div></div>
      ${RU.letterGroups.map(g => `<section class="agroup">
        <h3 class="agroup__title"><span class="unit__level">${g.id}</span> ${loc(g.name)} <small class="muted">${loc(g.desc)}</small></h3>
        <div class="atiles">${RU.letters.filter(l => l.group === g.id).map(l => {
          const s = st.letters[l.up];
          const lvl = !s ? "" : s.c / s.n >= 0.8 ? "is-good" : s.c / s.n < 0.6 ? "is-weak" : "is-mid";
          return `<button class="atile ${lvl}" data-letter="${l.up}" aria-label="${l.up} ${U.esc(l.tr[L()])}"><span class="atile__g">${l.up}${l.low}</span><small>${U.esc(l.tr[L()])}</small></button>`;
        }).join("")}</div></section>`).join("")}
      <p class="muted small">${t("alphaLegend")}</p>
    </section>`);
    app.addEventListener("click", e => {
      const v = e.target.closest("[data-view]");
      if (v) {
        app.querySelectorAll("[data-view]").forEach(b => b.classList.toggle("is-on", b === v));
        app.classList.toggle("show-cursive", v.dataset.view === "cursive");
      }
      const b = e.target.closest("[data-letter]");
      if (b) letterDialog(b.dataset.letter);
    });
  }
  const mode = (href, e, title, sub) => `<a class="mode card" href="${href}"><span class="mode__icon">${e}</span><b>${title}</b><small>${sub}</small></a>`;
  function letterDialog(up) {
    const x = RU.letters.find(l => l.up === up);
    const dlg = document.createElement("dialog");
    dlg.className = "dialog";
    dlg.innerHTML = `<div class="dialog__head"><p class="eyebrow">${loc(RU.letterGroups[x.group - 1].name)}</p><button class="session__quit" data-close aria-label="${t("close")}">${W.icon("x")}</button></div>
      ${letterCard(x)}`;
    dlg.addEventListener("click", e => {
      if (e.target.closest("[data-close]") || e.target === dlg) dlg.close();
      const tr = e.target.closest("[data-trace]");
      if (tr) { dlg.close(); openTrace(tr.dataset.trace); }
    });
    dlg.addEventListener("close", () => dlg.remove());
    document.body.appendChild(dlg);
    dlg.showModal();
    if (X.audioOk()) RU.speech.say(x.name);
  }

  function flashcards() {
    // Weakest and least-seen letters first.
    const order = RU.letters.slice().sort((a, b) => {
      const sa = S.state.letters[a.up], sb = S.state.letters[b.up];
      const va = sa ? sa.c / sa.n : 0.5, vb = sb ? sb.c / sb.n : 0.5;
      return va - vb || Math.random() - 0.5;
    });
    let i = 0, known = 0;
    html(`<section class="shell narrow">
      <a class="back-link" href="#/alphabet">${W.icon("left")} ${t("navAlphabet")}</a>
      <h1 class="h2">${t("modeFlash")}</h1>
      <p class="muted">${t("flashHint")}</p>
      <div class="flash"></div>
    </section>`);
    const box = app.querySelector(".flash");
    function draw() {
      if (i >= order.length) {
        box.innerHTML = `<div class="card pad center"><h2>${known}/${order.length}</h2><p>${t("flashDone")}</p><a class="button button--primary" href="#/alphabet">${t("navAlphabet")}</a></div>`;
        if (known > order.length * 0.8) W.confetti();
        return;
      }
      const x = order[i];
      box.innerHTML = `<div class="flash__meter"><span style="width:${i / order.length * 100}%"></span></div>
        <button class="fcard" aria-label="${t("flip")}">
          <span class="fcard__front"><span class="fcard__g">${x.up}${x.low}</span><small>${t("tapToFlip")}</small></span>
          <span class="fcard__back"><b class="accent">“${U.esc(x.tr[L()])}”</b><span>${U.esc(x.sound[L()])}</span><span class="ru">${U.stressHtml(x.ex[0])} · ${U.esc(mean(x.ex))}</span></span>
        </button>
        <div class="row row--center">
          <button class="button" data-k="0">${W.icon("x")} ${t("didntKnow")}</button>
          <button class="button button--primary" data-k="1">${W.icon("check")} ${t("knewIt")}</button>
        </div>`;
      const card = box.querySelector(".fcard");
      const t0 = Date.now();
      card.onclick = () => { card.classList.toggle("is-flipped"); if (card.classList.contains("is-flipped") && X.audioOk()) RU.speech.say(x.ex[0]); };
      box.querySelectorAll("[data-k]").forEach(b => b.onclick = () => {
        const ok = b.dataset.k === "1";
        if (ok) known++;
        S.recordAnswer({ mod: "read", correct: ok, ms: Date.now() - t0, letter: x.up, key: "l:" + x.up, weight: 0.5 });
        i++; draw();
      });
    }
    draw();
  }

  function tracePage() {
    let cur = RU.letters[0], style = "print", upper = false;
    html(`<section class="shell">
      <a class="back-link" href="#/alphabet">${W.icon("left")} ${t("navAlphabet")}</a>
      <h1 class="h2">${t("modeTrace")}</h1>
      <p class="muted">${t("traceIntro")}</p>
      <div class="trace-page">
        <div>
          <div class="seg"><button class="seg__btn is-on" data-style="print">${t("print")}</button><button class="seg__btn" data-style="cursive"><span class="cursive">${t("cursive")}</span></button></div>
          <div class="seg"><button class="seg__btn is-on" data-case="low">а б в</button><button class="seg__btn" data-case="up">А Б В</button></div>
          <div class="trace-picker">${RU.letters.map(l => `<button class="atile atile--sm ${l === cur ? "is-on" : ""}" data-l="${l.up}">${l.up}${l.low}</button>`).join("")}</div>
        </div>
        <div class="trace-host card pad">
          <p class="trace-info"></p>
        </div>
      </div>
    </section>`);
    const host = app.querySelector(".trace-host");
    const board = W.traceBoard({ text: cur.low, style, onScore: (s, ok, free) => S.recordAnswer({ mod: "hand", correct: ok, ms: 6000, letter: cur.up, key: "l:" + cur.up, weight: free ? 1.2 : 1 }) });
    host.appendChild(board);
    const info = () => { host.querySelector(".trace-info").innerHTML = `<span class="ru ru--big">${cur.up} ${cur.low}</span> · “${U.esc(cur.tr[L()])}” · ${U.stressHtml(cur.ex[0])} ${X.audioOk() ? W.audioBtn(cur.ex[0]) : ""}`; };
    const update = () => { board.setText(upper ? cur.up : cur.low, style); info(); };
    info();
    app.addEventListener("click", e => {
      const b = e.target.closest("button"); if (!b) return;
      if (b.dataset.l) { cur = RU.letters.find(l => l.up === b.dataset.l); app.querySelectorAll("[data-l]").forEach(x => x.classList.toggle("is-on", x === b)); update(); }
      if (b.dataset.style) { style = b.dataset.style; app.querySelectorAll("[data-style]").forEach(x => x.classList.toggle("is-on", x === b)); update(); }
      if (b.dataset.case) { upper = b.dataset.case === "up"; app.querySelectorAll("[data-case]").forEach(x => x.classList.toggle("is-on", x === b)); update(); }
    });
  }

  function keyboardPage() {
    const words = U.shuffle(RU.readingWords.filter(w => w[0].length <= 9)).slice(0, 12);
    let i = 0, ok = 0;
    html(`<section class="shell narrow">
      <a class="back-link" href="#/alphabet">${W.icon("left")} ${t("navAlphabet")}</a>
      <h1 class="h2">${t("modeKbd")}</h1>
      <p class="muted">${t("kbdIntro")}</p>
      <div class="kbdgame card pad"></div>
    </section>`);
    const box = app.querySelector(".kbdgame");
    function draw() {
      if (i >= words.length) { box.innerHTML = `<h2>${ok}/${words.length}</h2><p>${t("kbdDone")}</p><a class="button button--primary" href="#/alphabet">${t("navAlphabet")}</a>`; if (ok >= 10) W.confetti(); return; }
      const w = words[i]; const target = U.plain(w[0]).toLowerCase();
      box.innerHTML = `<div class="flash__meter"><span style="width:${i / words.length * 100}%"></span></div>
        <p class="eyebrow">${t("typeThis")}</p>
        <p class="kbdgame__word"><span class="ru ru--big">${U.esc(target)}</span> <span class="translit">${U.esc(U.translit(target, L()))}</span> · <span class="muted">${U.esc(mean(w))}</span></p>
        <input class="cyr-input text-input" lang="ru" autocomplete="off" spellcheck="false" aria-label="${U.esc(t("yourAnswer"))}">
        <p class="kbdgame__msg" aria-live="polite"></p>`;
      const input = box.querySelector("input");
      const kb = W.keyboard(input);
      box.appendChild(kb);
      const hint = () => {
        const v = input.value.toLowerCase();
        const nextCh = target.startsWith(v) ? target[v.length] : null;
        kb.querySelectorAll(".kbd__key").forEach(k => k.classList.toggle("is-hint", !!nextCh && k.dataset.k === nextCh));
        input.classList.toggle("is-bad", !target.startsWith(v));
        if (v === target) {
          ok++; S.recordAnswer({ mod: "write", correct: true, ms: 5000, weight: 0.6 });
          box.querySelector(".kbdgame__msg").textContent = U.pick(RU.t("praise"));
          if (X.audioOk()) RU.speech.say(w[0]);
          i++; setTimeout(draw, 700);
        }
      };
      input.addEventListener("input", hint);
      hint(); input.focus();
    }
    draw();
  }

  function readWords() {
    const pool = X.readableWords(5);
    const exercises = U.sample(pool, 10).map(w => {
      const opts = U.shuffle([w, ...U.sample(pool.filter(x => x !== w), 3)]);
      return { type: "mc", mod: "read", key: null, prompt: `<p class="ex__q">${t("readThisWord")}</p><div class="ex__ru"><span class="ru ru--big">${U.stressHtml(w[0])}</span></div>`, options: opts.map(o => ({ html: U.esc(mean(o)), v: o[0] })), answer: w[0], reveal: w[0], meaning: mean(w), sayAfter: w[0] };
    });
    runSimple(t("modeRead"), exercises, "#/alphabet");
  }

  function letterDrill(list) {
    const ups = [...list].filter(c => RU.letters.some(l => l.up === c));
    runSimple(t("letterPractice"), X.letterPractice(ups.length > 12 ? U.sample(ups, 8) : ups), "#/alphabet");
  }

  function runSimple(title, exercises, back) {
    app.className = "focus";
    document.body.classList.add("is-focus");
    X.run(app, { title, exercises, onFinish: res => {
      document.body.classList.remove("is-focus");
      app.className = "";
      S.addXp(Math.round(res.score * 20)); S.save();
      if (res.score >= 0.8) W.confetti();
      app.innerHTML = `<section class="shell narrow results">
        <div class="results__score" style="--p:${Math.round(res.score * 100)}"><span>${Math.round(res.score * 100)}%</span></div>
        <h1 class="h2">${res.score >= 0.8 ? t("resExcellent") : res.score >= 0.6 ? t("resGood") : t("resKeepGoing")}</h1>
        ${W.note("spark", adaptSummary(S.profile(), null, null, res.score))}
        <div class="row row--end"><a class="button" href="${back}">${t("back")}</a><a class="button button--primary" href="#/">${t("home")} ${W.icon("arrow")}</a></div>
      </section>`;
    } });
  }

  /* =========================================================
     Review (spaced repetition)
     ========================================================= */
  function review() {
    const due = S.dueKeys().length;
    const any = Object.keys(S.state.items).some(k => !k.startsWith("l:"));
    if (!any) {
      html(`<section class="shell narrow"><p class="eyebrow"><span class="marker"></span>${t("navReview")}</p><h1 class="page-title">${t("reviewEmpty")}</h1>
        <p class="lead">${t("reviewEmptyD")}</p><a class="button button--primary" href="#/path">${t("navPath")} ${W.icon("arrow")}</a></section>`);
      return;
    }
    html(`<section class="shell narrow">
      <p class="eyebrow"><span class="marker"></span>${t("navReview")}</p>
      <h1 class="page-title">${due ? t("reviewDue").replace("{n}", due) : t("reviewFree")}</h1>
      <p class="lead">${t("reviewIntro")}</p>
      <button class="button button--primary" data-go>${t("start")} ${W.icon("arrow")}</button>
    </section>`);
    app.querySelector("[data-go]").onclick = () => runSimple(t("navReview"), X.reviewSession({}), "#/review");
  }

  /* =========================================================
     Speaking lab
     ========================================================= */
  function speak() {
    const rec = RU.speech.canRecognize(), record = RU.speech.canRecord();
    html(`<section class="shell">
      <p class="eyebrow"><span class="marker"></span>${t("speakEyebrow")}</p>
      <h1 class="page-title">${t("speakTitle")}</h1>
      <p class="lead muted">${t("speakIntro")}</p>
      ${voiceBanner()}
      ${!rec ? W.note("micoff", record ? t("noRecognitionLab") : t("noMicLab")) : ""}
      <div class="card pad stress-game">
        <div class="section-head"><div><p class="eyebrow">${t("stressGame")}</p><h2 class="h3">${t("stressGameTitle")}</h2></div><button class="button button--primary" data-act="stress">${t("play")} ${W.icon("play")}</button></div>
        <div class="stress-host"></div>
      </div>
      ${RU.pron.map(sec => `<details class="pron disclosure card"><summary>${loc(sec.title)}</summary><div class="disclosure__body">
        <p>${loc(sec.text)}</p>
        <ul class="pron__list">${sec.items.map(([ru, note, opt]) => {
          const parts = note.split(" / ");
          const n = parts.length > 1 ? (L() === "pt" ? parts[1] : parts[0]) : note;
          return `<li class="pron__item">
            <div><p class="ru">${U.stressHtml(ru)}</p><p class="muted small">${U.esc(n)}</p><p class="pron__result small" aria-live="polite"></p></div>
            <div class="row">${opt?.pending ? `<small class="muted">${t("pendingNative")}</small>` : `${W.audioBtn(ru)}${W.slowBtn(ru)}`}${rec ? `<button class="mic-btn mic-btn--sm" data-rec="${U.esc(ru)}" aria-label="${U.esc(t("tapAndSpeak"))}">${W.icon("mic")}</button>` : record ? `<button class="mic-btn mic-btn--sm" data-record aria-label="${U.esc(t("recordYourself"))}">${W.icon("mic")}</button>` : ""}</div>
          </li>`;
        }).join("")}</ul></div></details>`).join("")}
    </section>`);
    app.addEventListener("click", async e => {
      const r = e.target.closest("[data-rec]");
      if (r) {
        const out = r.closest(".pron__item").querySelector(".pron__result");
        r.classList.add("is-live"); out.textContent = t("listening");
        RU.speech.recognize({
          onresult: alts => {
            r.classList.remove("is-live");
            const best = alts.map(a => ({ a, s: Math.max(...r.dataset.rec.split(" — ").map(x => U.similarity(a, x))) })).sort((x, y) => y.s - x.s)[0];
            const pct = Math.round(best.s * 100);
            out.innerHTML = `${t("heard")}: «${U.esc(best.a)}» · <b class="${pct >= 75 ? "ok" : "bad"}">${pct}%</b>`;
            S.recordAnswer({ mod: "speak", correct: pct >= 75, ms: 4000, weight: 0.8 });
          },
          onerror: err => { r.classList.remove("is-live"); out.textContent = err === "not-allowed" ? t("micBlocked") : t("didntHear"); },
          onend: () => { r.classList.remove("is-live"); out.textContent = t("didntHear"); }
        });
      }
      const rc = e.target.closest("[data-record]");
      if (rc) {
        const out = rc.closest(".pron__item").querySelector(".pron__result");
        try {
          rc.classList.add("is-live"); out.textContent = t("recording");
          const h = await RU.speech.record(4000);
          const url = await h.done;
          rc.classList.remove("is-live");
          out.innerHTML = `<audio controls src="${url}"></audio>`;
          S.recordAnswer({ mod: "speak", correct: true, ms: 4000, weight: 0.3 });
        } catch { rc.classList.remove("is-live"); out.textContent = t("micBlocked"); }
      }
      if (e.target.closest('[data-act="stress"]')) stressGame(app.querySelector(".stress-host"));
    });
  }
  function voiceBanner() {
    if (!RU.speech.canSpeak()) return W.note("soundoff", t("noTts"));
    if (RU.speech.checked && !RU.speech.hasVoice()) return W.note("soundoff", t("noRuVoice"));
    return "";
  }
  function stressGame(host) {
    const learned = RU.lessons.filter(l => S.state.lessons[l.id]?.done && l.vocab).flatMap(l => l.vocab);
    const pool = (learned.length >= 10 ? learned : RU.lessons.filter(l => l.vocab).flatMap(l => l.vocab))
      .filter(v => !v[0].includes(" ") && (v[0].match(/[аеёиоуыэюя]/gi) || []).length >= 2 && v[0].includes("́"));
    const words = U.sample(pool, 8);
    let i = 0, ok = 0;
    function draw() {
      if (i >= words.length) { host.innerHTML = `<p class="h3">${ok}/${words.length} · ${ok >= 6 ? U.pick(RU.t("praise")) : t("resKeepGoing")}</p>`; return; }
      const w = words[i][0];
      const chars = [...w.normalize("NFD")];
      // Rebuild letters, remembering which vowel carries the stress mark.
      const letters = [];
      // NFD splits й (и + breve) and ё (е + diaeresis): glue those marks back onto their letter, only U+0301 is the stress.
      chars.forEach(c => { if (c === "́") letters[letters.length - 1].stressed = true; else if (/\p{M}/u.test(c)) letters[letters.length - 1].c += c; else letters.push({ c, stressed: false }); });
      host.innerHTML = `<p class="muted small">${t("stressGameHint")} · ${i + 1}/${words.length}</p>
        <div class="stress-word">${letters.map((l, j) => /[аеёиоуыэюя]/i.test(l.c.normalize("NFC")) ? `<button class="stress-v" data-j="${j}">${l.c.normalize("NFC")}</button>` : `<span>${l.c}</span>`).join("")}</div>
        <p class="muted">${U.esc(mean(words[i]))} ${X.audioOk() ? W.audioBtn(w) : ""}</p>`;
      host.querySelectorAll(".stress-v").forEach(b => b.onclick = () => {
        const good = letters[+b.dataset.j].stressed;
        b.classList.add(good ? "is-ok" : "is-bad");
        if (!good) host.querySelectorAll(".stress-v").forEach(x => { if (letters[+x.dataset.j].stressed) x.classList.add("is-ok"); });
        if (good) ok++;
        S.recordAnswer({ mod: X.audioOk() ? "listen" : "read", correct: good, ms: 4000, weight: 0.6 });
        if (X.audioOk()) RU.speech.say(w);
        host.querySelectorAll(".stress-v").forEach(x => x.disabled = true);
        i++; setTimeout(draw, 1300);
      });
    }
    draw();
  }

  /* =========================================================
     Writing studio
     ========================================================= */
  function studio() {
    const st = S.state;
    html(`<section class="shell">
      <p class="eyebrow"><span class="marker"></span>${t("studioEyebrow")}</p>
      <h1 class="page-title">${t("studioTitle")}</h1>
      <p class="lead muted">${t("studioIntro")}</p>
      ${st.studio.done ? `<div class="certificate card"><p class="eyebrow">${t("certEyebrow")}</p><p class="certificate__ru">Ты пи́шешь по-ру́сски!</p><p>${t("certText").replace("{n}", st.name || "—")}</p></div>` : ""}
      <div class="studio">
        <details class="studio__guide disclosure card"><summary>${t("studyGuide")}</summary><div class="disclosure__body">
          <p class="eyebrow">${t("outline")}</p>
          <ol class="outline">${RU.studio.map(s => `<li><b>${loc(s)}</b><div class="starters">${s.starters.map(x => `<button class="chip" data-ins="${U.esc(U.plain(x))}">${U.esc(U.plain(x))}</button>`).join("")}</div></li>`).join("")}</ol>
          <p class="eyebrow">${t("connectors")}</p>
          <div class="starters">${CONNECTORS.map(c => `<button class="chip" data-ins="${c} ">${c}</button>`).join("")}</div>
        </div></details>
        <div class="studio__main">
          <div class="editor card">
            <div class="editor__lines"><ol class="editor__gutter" aria-hidden="true"></ol><textarea class="cyr-input editor__text editor__text--big" lang="ru" spellcheck="false" placeholder="${U.esc(t("studioPh"))}">${U.esc(st.studio.text)}</textarea></div>
            <div class="editor__bar"><span class="editor__count"></span><span class="row">
              ${X.audioOk() ? `<button class="button button--small" data-act="hear">${W.icon("sound")} ${t("hearMyText")}</button>` : ""}
              ${RU.speech.canRecognize() ? `<button class="button button--small" data-act="readaloud">${W.icon("mic")} ${t("readAloud")}</button>` : ""}
              <button class="button button--small" data-act="kbd">${W.icon("kbd")} ${t("keyboard")}</button>
              <button class="button button--small button--primary" data-act="check">${t("checkText")}</button></span></div>
            <div class="editor__kbd" hidden></div>
          </div>
          <div class="report" aria-live="polite"></div>
          ${selfReviewHtml(st)}
          <div class="readaloud card pad" hidden></div>
          <details class="notebook disclosure card">
            <summary>${t("notebook")} <small class="muted">(${st.notebook.length})</small></summary><div class="disclosure__body">
            ${st.notebook.length ? `<ul class="notes">${st.notebook.slice().reverse().map((n, ri) => {
              const l = RU.lessons.find(x => x.id === n.id);
              const idx = st.notebook.length - 1 - ri;
              return `<li class="note card"><p class="eyebrow">${U.esc(l ? loc(l.title) : "")} · ${U.fmtDate(n.t, L())}</p><pre class="note__text">${U.esc(n.text)}</pre>
                <div class="row">${X.audioOk() ? W.audioBtn(n.text, t("listen")) : ""}<button class="button button--small" data-use="${idx}">${t("useInText")}</button></div></li>`;
            }).join("")}</ul>` : `<p class="muted">${t("notebookEmpty")}</p>`}
          </div></details>
        </div>
      </div>
    </section>`);
    const ta = app.querySelector(".editor__text");
    const gutter = app.querySelector(".editor__gutter");
    app.querySelector(".editor__kbd").appendChild(W.keyboard(ta));
    let timer;
    const sync = () => {
      const lines = ta.value.split("\n");
      gutter.innerHTML = lines.map((_, i) => `<li>${i + 1}</li>`).join("");
      gutter.scrollTop = ta.scrollTop;
      const n = lines.filter(x => x.trim()).length;
      const c = app.querySelector(".editor__count");
      c.textContent = `${n}/15 ${t("lines")}`;
      c.classList.toggle("is-ok", n >= 15);
      clearTimeout(timer);
      timer = setTimeout(() => { st.studio.text = ta.value; S.save(); }, 400);
    };
    ta.addEventListener("input", sync);
    ta.addEventListener("scroll", () => { gutter.scrollTop = ta.scrollTop; });
    sync();
    bindSelfReview(app.querySelector(".selfreview"));
    app.addEventListener("click", e => {
      const b = e.target.closest("button"); if (!b) return;
      if (b.dataset.ins) {
        ta.focus();
        const atLineStart = ta.selectionStart === 0 || ta.value[ta.selectionStart - 1] === "\n";
        const isStarter = !CONNECTORS.includes(b.dataset.ins.trim());
        W.insertAt(ta, (isStarter && !atLineStart ? "\n" : "") + b.dataset.ins.replace("…", ""));
      }
      if (b.dataset.use) { const n = st.notebook[+b.dataset.use]; ta.value = (ta.value.trim() ? ta.value.trim() + "\n" : "") + n.text; sync(); ta.focus(); }
      const act = b.dataset.act;
      if (act === "kbd") { const k = app.querySelector(".editor__kbd"); k.hidden = !k.hidden; }
      if (act === "hear") RU.speech.say(ta.value);
      if (act === "check") report(ta.value);
      if (act === "readaloud") readAloud(ta.value);
    });
  }
  const CONNECTORS = ["и", "а", "но", "потому что", "поэтому", "сначала", "потом", "затем", "наконец", "кроме того", "например", "по-моему", "в целом", "хотя", "который", "чтобы", "если", "когда", "во-первых", "во-вторых"];

  /* Format check only: it never judges the Russian and never completes anything. */
  const ISSUE_KEY = { noCyr: "issNoCyr", latin: "issLatin", capital: "issCapital", punct: "issPunct", short: "issShort", comma: "issComma" };
  function report(text) {
    const r = RU.writing.analyze(text);
    const box = app.querySelector(".report");
    const check = (ok, label) => `<li class="${ok ? "ok" : "bad"}">${W.icon(ok ? "check" : "x")} ${label}</li>`;
    const hint = (ok, label) => `<li class="${ok ? "ok" : "hint"}">${W.icon(ok ? "check" : "spark")} ${label}</li>`;
    const why = x => x.codes.map(c => t(ISSUE_KEY[c.code]).replace("{w}", c.w || "")).join(" · ");
    box.innerHTML = `<div class="card pad">
      <p class="eyebrow">${t("formatCheck")}</p>
      <p class="muted small">${r.words} ${t("wordsCount")} · ${r.nLines} ${t("lines")}</p>
      <ul class="checklist">
        ${check(r.nLines >= 15, t("chk15").replace("{n}", r.nLines))}
        ${check(r.issues.length === 0, t("chkClean").replace("{n}", r.clean).replace("{t}", r.nLines))}
      </ul>
      <p class="eyebrow">${t("hintsTitle")}</p>
      <ul class="checklist">${hint(r.hints.present, t("chkPresent"))}${hint(r.hints.past, t("chkPast"))}${hint(r.hints.future, t("chkFuture"))}</ul>
      ${r.issues.length ? `<p class="eyebrow">${t("lineNotes")}</p><ul class="issues">${r.issues.slice(0, 15).map(x => `<li><b>${x.i}.</b> <span class="ru">${U.esc(x.line)}</span><small>${U.esc(why(x))}</small></li>`).join("")}</ul>` : ""}
      <p class="muted small">${t("studioDisclaimer")}</p>
    </div>`;
    box.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  /* Roadmap questions + explicit self-assessment. Saved locally; no score, no certificate. */
  function selfReviewHtml(st) {
    const li = q => `<li>${U.esc(q)}</li>`;
    const part = (title, qs) => `<h3 class="h4">${t(title)}</h3><ul class="srlist">${t(qs).map(li).join("")}</ul>`;
    const boxes = t("srCheck").map((q, i) => `<label class="srcheck"><input type="checkbox" data-sr="${i}" ${st.studio.sr[i] ? "checked" : ""}> ${U.esc(q)}</label>`).join("");
    return `<section class="card pad selfreview">
      <p class="eyebrow">${t("roadmapTitle")}</p>
      ${part("srIntroPart", "srIntroQs")}${part("srDevPart", "srDevQs")}${part("srConclPart", "srConclQs")}
      <p class="eyebrow">${t("srTitle")}</p><p class="muted small">${t("srIntro")}</p>
      ${boxes}
      <div class="row"><button class="button button--small" data-act="selfdone" ${st.studio.sr.every(Boolean) ? "" : "disabled"}>${t("srDone")}</button>
        <button class="button button--small" data-act="selfundo" ${st.studio.selfReviewed ? "" : "hidden"}>${t("srUndo")}</button></div>
      <p class="muted small sr__msg" aria-live="polite">${st.studio.selfReviewed ? t("srMarked").replace("{d}", U.fmtDate(st.studio.selfReviewed, L())) : t("srNeedAll")}</p>
    </section>`;
  }
  function bindSelfReview(root) {
    const st = S.state, msg = () => root.querySelector(".sr__msg"), btn = () => root.querySelector('[data-act="selfdone"]');
    root.addEventListener("change", e => {
      const c = e.target.closest("[data-sr]"); if (!c) return;
      st.studio.sr[+c.dataset.sr] = c.checked;
      btn().disabled = !st.studio.sr.every(Boolean);
      S.save();
    });
    root.addEventListener("click", e => {
      const b = e.target.closest("[data-act]"); if (!b) return;
      if (b.dataset.act === "selfdone") {
        st.studio = RU.writing.markSelfReviewed(st.studio);
        if (st.studio.selfReviewed) {
          // marks the exercise as finished by the student's own say-so; it never touches studio.done (the old certificate)
          S.state.lessons.textcraft = Object.assign(S.state.lessons.textcraft || { attempts: 0 }, { done: true, best: 0, self: true, at: Date.now() });
          msg().textContent = t("srMarked").replace("{d}", U.fmtDate(st.studio.selfReviewed, L()));
          root.querySelector('[data-act="selfundo"]').hidden = false;
        }
      }
      if (b.dataset.act === "selfundo") {
        st.studio = RU.writing.undoSelfReview(st.studio);
        if (S.state.lessons.textcraft?.self && !st.studio.done) delete S.state.lessons.textcraft;
        msg().textContent = t("srNeedAll");
        b.hidden = true;
      }
      S.save();
    });
  }

  function readAloud(text) {
    const lines = text.split("\n").map(x => x.trim()).filter(x => U.isCyr(x));
    const box = app.querySelector(".readaloud");
    if (!lines.length) return;
    box.hidden = false;
    let i = 0, sum = 0;
    function draw() {
      if (i >= lines.length) { box.innerHTML = `<p class="eyebrow">${t("readAloud")}</p><p class="h3">${t("readAloudDone").replace("{p}", Math.round(sum / lines.length))}</p>`; return; }
      box.innerHTML = `<p class="eyebrow">${t("readAloud")} · ${i + 1}/${lines.length}</p>
        <p class="ru ru--line">${U.esc(lines[i])}</p>
        <div class="row">${W.audioBtn(lines[i], t("listenFirst"))}<button class="mic-btn" data-go>${W.icon("mic")}<span>${t("tapAndSpeak")}</span></button><button class="button button--small" data-skip>${t("skip")}</button></div>
        <p class="speak__status" aria-live="polite"></p>`;
      box.querySelector("[data-skip]").onclick = () => { i++; draw(); };
      box.querySelector("[data-go]").onclick = e => {
        const btn = e.currentTarget; btn.classList.add("is-live");
        const status = box.querySelector(".speak__status");
        status.textContent = t("listening");
        RU.speech.recognize({
          onresult: alts => {
            btn.classList.remove("is-live");
            const s = Math.max(...alts.map(a => U.similarity(a, lines[i])));
            const pct = Math.round(s * 100); sum += pct;
            status.innerHTML = `${t("heard")}: «${U.esc(alts[0])}» · <b>${pct}%</b>`;
            S.recordAnswer({ mod: "speak", correct: pct >= 70, ms: 6000 });
            i++; setTimeout(draw, 1500);
          },
          onerror: () => { btn.classList.remove("is-live"); status.textContent = t("didntHear"); },
          onend: () => { btn.classList.remove("is-live"); status.textContent = t("didntHear"); }
        });
      };
    }
    draw();
    box.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }

  /* =========================================================
     Progress & settings
     ========================================================= */
  function profileRadar(st, p) {
    const mods = S.MODS, cx = 180, cy = 132, radius = 83;
    const point = (i, scale) => {
      const angle = -Math.PI / 2 + 2 * Math.PI * i / mods.length;
      return [cx + Math.cos(angle) * radius * scale, cy + Math.sin(angle) * radius * scale];
    };
    const coords = (i, scale) => point(i, scale).map(n => n.toFixed(2)).join(",");
    const values = mods.map(m => st.mod[m]?.n ? Math.min(1, Math.max(0, Number(st.mod[m].acc) || 0)) : null);
    const labels = mods.map((m, i) => `${t("mod_" + m)}: ${values[i] === null ? "—" : Math.round(values[i] * 100) + "%"}`);
    const note = L() === "pt" ? "— indica uma habilidade ainda não avaliada." : "— means a skill has not been assessed yet.";
    return `<figure class="profile-radar">
      <svg class="profile-radar__svg" viewBox="0 0 360 265" role="img" aria-label="${U.esc(labels.join("; ") + ". " + note)}">
        <g class="profile-radar__grid">${[.2,.4,.6,.8,1].map(r => `<polygon points="${mods.map((_, i) => coords(i, r)).join(" ")}"/>`).join("")}</g>
        <g class="profile-radar__axes">${mods.map((_, i) => { const [x,y] = point(i,1); return `<line x1="${cx}" y1="${cy}" x2="${x}" y2="${y}"/>`; }).join("")}</g>
        ${values.some(v => v !== null) ? `<polygon class="profile-radar__shape" points="${values.map((v,i) => coords(i,v ?? 0)).join(" ")}"/>` : ""}
        ${mods.map((m,i) => {
          const value = values[i], [x,y] = point(i,value ?? 0), [lx,ly] = point(i,1.23);
          const state = m === p.best ? "is-best" : m === p.weakest ? "is-weak" : "";
          const anchor = i === 0 ? "middle" : lx > cx ? "start" : "end";
          const labelY = i === 0 ? ly - 10 : ly;
          return `<g class="profile-radar__attribute ${state}">${value === null ? "" : `<circle cx="${x}" cy="${y}" r="3.7"/>`}<text x="${lx}" y="${labelY}" text-anchor="${anchor}"><tspan class="profile-radar__name">${U.esc(t("mod_" + m))}</tspan><tspan class="profile-radar__value" x="${lx}" dy="17">${value === null ? "—" : Math.round(value * 100) + "%"}</tspan></text></g>`;
        }).join("")}
      </svg>
      ${values.some(v => v === null) ? `<figcaption class="muted small">${note}</figcaption>` : ""}
    </figure>`;
  }

  function progress() {
    const st = S.state, p = S.profile();
    const days = [...Array(14)].map((_, i) => {
      const d = new Date(Date.now() - (13 - i) * 864e5);
      const k = `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
      return { d, xp: st.days[k] || 0 };
    });
    const maxXp = Math.max(goalXp(), ...days.map(d => d.xp));
    const lettersGood = Object.values(st.letters).filter(v => v.n >= 2 && v.c / v.n >= 0.8).length;
    const words = Object.keys(st.items).filter(k => k.startsWith("v:") && S.strength(k) >= 0.5).length;
    html(`<section class="shell">
      <p class="eyebrow"><span class="marker"></span>${t("progEyebrow")}</p>
      <h1 class="page-title">${t("progTitle")}</h1>
      <div class="prog-grid">
        <section class="card pad">
          <p class="eyebrow">${t("learningProfile")}</p>
          <h2 class="h3">${p.best ? t("youLearnBest").replace("{m}", t("mod_" + p.best).toLowerCase()) : t("profileBuilding")}</h2>
          ${profileRadar(st, p)}
          <p class="muted small">${t("profileNote")}</p>
        </section>
        <section class="card pad">
          <p class="eyebrow">${t("howWeAdapt")}</p>
          <ul class="adapt-list">
            <li><b>${t("pace")}:</b> ${t("pace_" + p.pace)} ${t("paceEffect_" + p.pace)}</li>
            <li><b>${t("mix")}:</b> ${p.best ? t("mixBest").replace("{m}", t("mod_" + p.best).toLowerCase()) : t("mixNone")} ${p.weakest ? t("mixWeak").replace("{m}", t("mod_" + p.weakest).toLowerCase()) : ""}</li>
            <li><b>${t("translitLabel")}:</b> ${S.showTranslit() ? t("translitOn") : t("translitOff")}</li>
            <li><b>${t("srs")}:</b> ${t("srsD").replace("{n}", S.dueKeys().length)}</li>
          </ul>
        </section>
      </div>
      <div class="stats">
        <div><b>${st.xp}</b><span>XP</span></div>
        <div><b>${st.streak.days}</b><span>${t("streak")}</span></div>
        <div><b>${lettersGood}/33</b><span>${t("lettersMastered")}</span></div>
        <div><b>${words}</b><span>${t("wordsLearned")}</span></div>
      </div>
      <section class="card pad">
        <p class="eyebrow">${t("last14")}</p>
        <div class="activity">${days.map(d => `<div class="activity__day" title="${d.xp} XP"><span style="height:${Math.max(3, d.xp / maxXp * 100)}%" class="${d.xp >= goalXp() ? "is-goal" : ""}"></span><small>${d.d.getDate()}</small></div>`).join("")}</div>
      </section>
      <section class="card pad">
        <p class="eyebrow">${t("units")}</p>
        <ul class="bars">${RU.units.map(u => {
          const ls = RU.lessons.filter(l => l.unit === u.id); const dn = ls.filter(l => st.lessons[l.id]?.done).length;
          return `<li><span>${u.level} · ${loc(u.name)}</span><div class="meter"><span style="width:${dn / ls.length * 100}%"></span></div><b>${dn}/${ls.length}</b></li>`;
        }).join("")}</ul>
      </section>
      <section class="card pad savecode">
        <p class="eyebrow">${t("scEyebrow")}</p>
        <h2 class="h3">${t("scTitle")}</h2>
        <p class="muted small">${t("scHelp")}</p>
        <output class="savecode__code" id="sc-code">${S.exportCode()}</output>
        <div class="row">
          <button class="button" data-act="sc-copy">${t("scCopy")}</button>
          <button class="button" data-act="sc-link">${t("scCopyLink")}</button>
          <a class="button" href="#/restore">${t("scRestoreOpen")}</a>
        </div>
        <p class="muted small status-line" id="sc-status" role="status"></p>
        ${RU.backup.supported() ? `<label><input type="checkbox" data-set="pwBackup" ${st.settings.pwBackup ? "checked" : ""}> ${t("scPm")} <small class="muted">${t("scPmHelp")}</small></label>` : `<p class="muted small">${t("scNoPmSupport")}</p>`}
        <p class="muted small">${t("scNotIncluded")}</p>
      </section>
      <section class="card pad settings">
        <p class="eyebrow">${t("settings")}</p>
        <label>${t("translitLabel")}<select data-set="translit">${["auto", "on", "off"].map(v => `<option value="${v}" ${st.settings.translit === v ? "selected" : ""}>${t("tl_" + v)}</option>`).join("")}</select></label>
        ${RU.speech.ruVoices().length > 1 ? `<label>${t("voiceLabel")}<select data-set="voice"><option value="">${t("voiceAuto")}</option>${RU.speech.ruVoices().map(v => `<option value="${U.esc(v.name)}" ${st.settings.voice === v.name ? "selected" : ""}>${U.esc(v.name)}</option>`).join("")}</select></label>` : ""}
        <label>${t("speechRate")} <input type="range" min="0.5" max="1.2" step="0.05" value="${st.settings.rate}" data-set="rate"> ${W.audioBtn("Привет! Как дела?")}</label>
        <label><input type="checkbox" data-set="autoplay" ${st.settings.autoplay ? "checked" : ""}> ${t("autoplay")}</label>
        <label><input type="checkbox" data-set="phonetic" ${st.settings.phonetic ? "checked" : ""}> ${t("phonetic")} <small class="muted">${t("phoneticHelp")}</small></label>
        <label>${t("dailyGoal")}<select data-set="goal">${[5, 10, 20].map(g => `<option value="${g}" ${st.goal === g ? "selected" : ""}>${g} min</option>`).join("")}</select></label>
        <label>${t("yourName")}<input class="text-input" data-set="name" value="${U.esc(st.name)}" maxlength="30"></label>
        <p class="muted small status-line">${voiceStatus()}</p>
        <div class="row">
          <button class="button" data-act="export">${t("export")}</button>
          <label class="button">${t("import")}<input type="file" accept="application/json" data-act="import" hidden></label>
          <a class="button" href="#/placement">${t("retakePlacement")}</a>
          <button class="button button--danger" data-act="reset">${t("reset")}</button>
        </div>
      </section>
    </section>`);
    app.addEventListener("change", e => {
      const k = e.target.dataset.set;
      if (k) {
        const v = e.target.type === "checkbox" ? e.target.checked : e.target.value;
        if (k === "goal") st.goal = +v; else if (k === "name") st.name = String(v).trim(); else st.settings[k] = k === "rate" ? +v : v;
        S.save();
        if (k === "voice") RU.speech.refreshVoice();
        if (k === "pwBackup" && v) RU.backup.store(true).then(ok => { const el = app.querySelector("#sc-status"); if (el) el.textContent = t(ok ? "scPmSaved" : "scPmFail"); });
      }
      if (e.target.dataset.act === "import") {
        const f = e.target.files[0]; if (!f) return;
        f.text().then(txt => {
          try { const data = JSON.parse(txt); if (data.v !== 1) throw 0; localStorage.setItem("learusskiy:v1", JSON.stringify(data)); location.reload(); }
          catch { alert(t("importError")); }
        });
      }
    });
    app.addEventListener("click", e => {
      const act = e.target.closest("button")?.dataset.act;
      if (act === "reset" && confirm(t("resetConfirm"))) { S.reset(); location.hash = "#/welcome"; }
      if (act === "sc-copy" || act === "sc-link") {
        const code = S.exportCode();
        const text = act === "sc-copy" ? code : `${location.origin}${location.pathname}#/restore/${code}`;
        const done = () => { app.querySelector("#sc-status").textContent = t("scCopied"); };
        (navigator.clipboard?.writeText(text) || Promise.reject()).then(done, () => {
          const r = document.createRange(); r.selectNodeContents(app.querySelector("#sc-code")); const sel = getSelection(); sel.removeAllRanges(); sel.addRange(r);
          app.querySelector("#sc-status").textContent = t("scSelected");
        });
      }
      if (act === "export") {
        const a = document.createElement("a");
        a.href = URL.createObjectURL(new Blob([JSON.stringify(st, null, 1)], { type: "application/json" }));
        a.download = "learusskiy-progress.json"; a.click();
      }
    });
  }
  function voiceStatus() {
    if (!RU.speech.canSpeak()) return W.icon("soundoff") + " " + t("noTts");
    if (!RU.speech.hasVoice()) return W.icon("soundoff") + " " + t("noRuVoice");
    if (RU.speech.hasClips()) return W.icon("sound") + " " + t("clipsOk") + (RU.speech.canRecognize() ? " · " + W.icon("mic") + " " + t("recOk") : " · " + t("noRecognitionShort"));
    return W.icon("sound") + " " + t("voiceOk") + (RU.speech.voiceName() ? ` (${U.esc(RU.speech.voiceName())})` : "") + (RU.speech.canRecognize() ? " · " + W.icon("mic") + " " + t("recOk") : " · " + t("noRecognitionShort"));
  }

  /* ---------------- boot ---------------- */
  applyTheme(readTheme() || (matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark"));
  document.getElementById("year").textContent = new Date().getFullYear();
  paintChrome();
  RU.speech.onVoices(() => { if (/^#\/(speak|progress)/.test(location.hash)) route(); });
  addEventListener("ru-backup-offer", () => { if (location.hash.startsWith("#/welcome")) route(); });
  RU.backup.lookForSaved();
  route();
})();
