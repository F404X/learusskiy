/* Reusable interface pieces: the Cyrillic keyboard, the handwriting board,
   audio buttons, confetti and the floating-letters background. */
window.RU = window.RU || {};

RU.widgets = (() => {
  const { esc } = RU.util;
  const t = k => RU.t(k);

  /* ---------------- inserting text into inputs ---------------- */
  function insertAt(el, text) {
    const s = el.selectionStart ?? el.value.length;
    const e = el.selectionEnd ?? el.value.length;
    el.value = el.value.slice(0, s) + text + el.value.slice(e);
    const pos = s + text.length;
    el.setSelectionRange?.(pos, pos);
    el.dispatchEvent(new Event("input", { bubbles: true }));
  }

  // Phonetic typing: Latin keys produce Cyrillic letters in .cyr-input fields.
  document.addEventListener("keydown", e => {
    const el = e.target;
    if (!el.classList?.contains("cyr-input") || !RU.store.state.settings.phonetic) return;
    if (e.ctrlKey || e.metaKey || e.altKey || e.key.length !== 1) return;
    const low = e.key.toLowerCase();
    const ru = RU.phonetic[low];
    if (!ru) return;
    e.preventDefault();
    const upper = e.key !== low;
    insertAt(el, upper ? ru.toUpperCase() : ru);
  });

  /* ---------------- on-screen keyboard ---------------- */
  function keyboard(target) {
    const wrap = document.createElement("div");
    wrap.className = "kbd";
    let shift = false;
    const draw = () => {
      wrap.innerHTML = RU.keyboardRows.map(row =>
        `<div class="kbd__row">${row.map(k => `<button type="button" class="kbd__key" data-k="${k}">${shift ? k.toUpperCase() : k}</button>`).join("")}</div>`
      ).join("") + `<div class="kbd__row">
        <button type="button" class="kbd__key kbd__wide ${shift ? "is-on" : ""}" data-act="shift" aria-label="Shift">${icon("shift")}</button>
        <button type="button" class="kbd__key kbd__space" data-act="space">${t("space")}</button>
        <button type="button" class="kbd__key kbd__wide" data-act="back" aria-label="Backspace">${icon("back")}</button>
        <label class="kbd__toggle" title="${esc(t("phoneticHelp"))}"><input type="checkbox" ${RU.store.state.settings.phonetic ? "checked" : ""} data-act="phon"> ${t("phonetic")}</label>
      </div>`;
    };
    draw();
    wrap.addEventListener("mousedown", e => { if (e.target.closest("button")) e.preventDefault(); });
    wrap.addEventListener("click", e => {
      const b = e.target.closest("button");
      if (!b) return;
      const el = typeof target === "function" ? target() : target;
      if (!el) return;
      if (b.dataset.k) {
        insertAt(el, shift ? b.dataset.k.toUpperCase() : b.dataset.k);
        if (shift) { shift = false; draw(); }
      } else if (b.dataset.act === "shift") { shift = !shift; draw(); }
      else if (b.dataset.act === "space") insertAt(el, " ");
      else if (b.dataset.act === "back") {
        const s = el.selectionStart, en = el.selectionEnd;
        if (s === en && s > 0) { el.setSelectionRange(s - 1, s); }
        insertAt(el, "");
      }
      el.focus();
    });
    wrap.addEventListener("change", e => {
      if (e.target.dataset.act === "phon") {
        RU.store.state.settings.phonetic = e.target.checked;
        RU.store.save();
      }
    });
    return wrap;
  }

  /* ---------------- audio buttons ---------------- */
  const audioBtn = (text, label = "", cls = "", long = false) =>
    `<button type="button" class="audio-btn ${cls}" data-say="${esc(text)}"${long ? ' data-long="1"' : ""} aria-label="${esc(t("listen"))}">${icon("sound")}${label ? `<span>${label}</span>` : ""}</button>`;
  const slowBtn = text =>
    `<button type="button" class="audio-btn audio-btn--slow" data-say="${esc(text)}" data-rate="0.55" aria-label="${esc(t("slow"))}" title="${esc(t("slow"))}">0.5×</button>`;

  document.addEventListener("click", e => {
    const b = e.target.closest("[data-say]");
    if (!b) return;
    b.classList.add("is-playing");
    RU.speech.say(b.dataset.say, { rate: b.dataset.rate ? +b.dataset.rate : undefined, long: !!b.dataset.long, onend: () => b.classList.remove("is-playing") });
  });

  /* ---------------- icons ---------------- */
  /* One consistent line-icon set (24px grid, 2px round strokes). Everything
     inherits `currentColor`, so icons follow the surrounding text colour. */
  const ICONS = {
    home: '<path d="M3 11l9-8 9 8"/><path d="M5 10v10h5v-6h4v6h5V10"/>',
    course: '<path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z"/><path d="M9 4v14M15 6v14"/>',
    alphabet: '<path d="M4 20L12 4l8 16"/><path d="M7.5 14h9"/>',
    review: '<path d="M21 12a9 9 0 1 1-3-6.7"/><path d="M21 4v5h-5"/>',
    retry: '<path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 4v5h5"/>',
    speak: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
    mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
    micoff: '<path d="M9 9v2a3 3 0 0 0 5 2.2M15 9.3V6a3 3 0 0 0-5.7-1.3"/><path d="M5 11a7 7 0 0 0 11.5 5.3M19 11a7 7 0 0 1-.5 2.6M12 18v3M3 3l18 18"/>',
    write: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
    hand: '<path d="M3 17c2.5 0 3.5-9 6.5-9S12 16 15 16s3-5 6-5"/>',
    progress: '<path d="M5 20V12M12 20V4M19 20v-9"/>',
    theme: '<circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 0 1 0 18z" fill="currentColor"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>',
    sound: '<path d="M11 5L6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/>',
    soundoff: '<path d="M11 5L6 9H3v6h3l5 4z"/><path d="M22 9l-6 6M16 9l6 6"/>',
    eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    ear: '<path d="M4 15v-3a8 8 0 0 1 16 0v3"/><path d="M4 15h3v5H5a1 1 0 0 1-1-1zM20 15h-3v5h2a1 1 0 0 0 1-1z"/>',
    kbd: '<rect x="2" y="6" width="20" height="12" rx="2"/><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M7 14h10"/>',
    target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1" fill="currentColor"/>',
    sprout: '<path d="M12 21v-9"/><path d="M12 13c0-4-3-6-8-6 0 4 3 6 8 6zM12 15c0-3 2-5 7-5 0 3-2 5-7 5z"/>',
    skip: '<path d="M5 5l7 7-7 7M12 5l7 7-7 7"/>',
    spark: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M19 16l.7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7z"/>',
    trend: '<path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/>',
    notebook: '<path d="M6 3h12a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H6z"/><path d="M6 3v18M10 8h5M10 12h5"/>',
    flag: '<path d="M5 21V4"/><path d="M5 4h12l-2 4 2 4H5"/>',
    bulb: '<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-4 10.5c.7.7 1 1.5 1 2.5h6c0-1 .3-1.8 1-2.5A6 6 0 0 0 12 3z"/>',
    cards: '<path d="M12 3l9 5-9 5-9-5z"/><path d="M3 13l9 5 9-5"/>',
    book: '<path d="M2 5h6a4 4 0 0 1 4 4v11a3 3 0 0 0-3-3H2z"/><path d="M22 5h-6a4 4 0 0 0-4 4v11a3 3 0 0 1 3-3h7z"/>',
    shift: '<path d="M12 4l8 9h-5v7H9v-7H4z"/>',
    back: '<path d="M21 5H9l-6 7 6 7h12z"/><path d="M13 9l4 6M17 9l-4 6"/>',
    left: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>',
    lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
    fire: '<path d="M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 2-5 3-6 0 2 1 3 2 3 0-3-1-6 1-9z" fill="currentColor"/>',
    play: '<path d="M7 5l12 7-12 7z" fill="currentColor"/>',
    stop: '<rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor"/>',
    pen: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
    star: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z" fill="currentColor"/>'
  };
  const icon = (name, cls = "") =>
    `<svg class="icon ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${ICONS[name] || ""}</svg>`;
  // A highlighted note with a leading icon (used for tips and adaptation messages).
  const note = (name, text, cls = "") => `<p class="adapt-note ${cls}">${icon(name)}<span>${text}</span></p>`;

  /* ---------------- handwriting board ---------------- */
  function traceBoard({ text, style = "print", guide = true, onScore }) {
    const el = document.createElement("div");
    el.className = "trace";
    el.innerHTML = `<canvas class="trace__canvas" width="560" height="400" aria-label="${esc(t("traceHere"))}"></canvas>
      <div class="trace__bar">
        <button type="button" class="button" data-act="clear">${t("clear")}</button>
        <button type="button" class="button" data-act="guide">${t("toggleGuide")}</button>
        <button type="button" class="button button--primary" data-act="check">${t("check")}</button>
      </div>
      <p class="trace__msg" aria-live="polite"></p>`;
    const cv = el.querySelector("canvas");
    const ctx = cv.getContext("2d");
    const ink = document.createElement("canvas");
    ink.width = cv.width; ink.height = cv.height;
    const ictx = ink.getContext("2d");
    let showGuide = guide;
    const font = () => style === "cursive" ? `"Marck Script", cursive` : `"IBM Plex Sans", sans-serif`;
    const size = () => {
      const base = style === "cursive" ? 300 : 260;
      const len = [...text].length;
      return len > 2 ? Math.min(base, Math.floor(cv.width / (len * 0.62))) : base;
    };
    const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();

    function paintGlyph(c, color, stroke = 0) {
      c.save();
      c.font = `${size()}px ${font()}`;
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.fillStyle = color;
      c.fillText(text, cv.width / 2, cv.height / 2 + (style === "cursive" ? 0 : 6));
      if (stroke) {
        c.lineWidth = stroke; c.strokeStyle = color; c.lineJoin = "round";
        c.strokeText(text, cv.width / 2, cv.height / 2 + (style === "cursive" ? 0 : 6));
      }
      c.restore();
    }
    function render() {
      ctx.clearRect(0, 0, cv.width, cv.height);
      // writing lines like a school notebook
      ctx.strokeStyle = css("--grid-strong") || "#f6ca4730";
      ctx.lineWidth = 2;
      [0.2, 0.5, 0.8].forEach(f => { ctx.beginPath(); ctx.moveTo(20, cv.height * f); ctx.lineTo(cv.width - 20, cv.height * f); ctx.stroke(); });
      if (showGuide) paintGlyph(ctx, css("--ghost") || "#2a374b");
      ctx.drawImage(ink, 0, 0);
    }
    document.fonts?.load(`100px "Marck Script"`).then(render, render);
    render();

    let drawing = false, last = null;
    const pos = e => {
      const r = cv.getBoundingClientRect();
      return { x: (e.clientX - r.left) * cv.width / r.width, y: (e.clientY - r.top) * cv.height / r.height };
    };
    cv.addEventListener("pointerdown", e => { drawing = true; last = pos(e); cv.setPointerCapture(e.pointerId); dot(last); });
    cv.addEventListener("pointermove", e => {
      if (!drawing) return;
      const p = pos(e);
      ictx.strokeStyle = css("--accent"); ictx.lineWidth = 16; ictx.lineCap = "round"; ictx.lineJoin = "round";
      ictx.beginPath(); ictx.moveTo(last.x, last.y); ictx.lineTo(p.x, p.y); ictx.stroke();
      last = p; render();
    });
    const up = () => { drawing = false; };
    cv.addEventListener("pointerup", up);
    cv.addEventListener("pointercancel", up);
    function dot(p) { ictx.fillStyle = css("--accent"); ictx.beginPath(); ictx.arc(p.x, p.y, 8, 0, 7); ictx.fill(); render(); }

    function score() {
      const W = cv.width, H = cv.height;
      const g = document.createElement("canvas"); g.width = W; g.height = H;
      const gc = g.getContext("2d");
      paintGlyph(gc, "#000");
      const gd = document.createElement("canvas"); gd.width = W; gd.height = H;
      const gdc = gd.getContext("2d");
      paintGlyph(gdc, "#000", 34); // generous zone around the letter
      const a = gc.getImageData(0, 0, W, H).data, b = gdc.getImageData(0, 0, W, H).data, c = ictx.getImageData(0, 0, W, H).data;
      // Ink is drawn thick; widen it for coverage so tracing the middle line counts.
      let glyph = 0, covered = 0, inkPx = 0, inside = 0;
      for (let i = 3; i < a.length; i += 16) {
        const isGlyph = a[i] > 100, isZone = b[i] > 60, isInk = c[i] > 60;
        if (isGlyph) { glyph++; if (isInk || nearInk(i)) covered++; }
        if (isInk) { inkPx++; if (isZone) inside++; }
      }
      function nearInk(i) {
        const px = (i - 3) / 4, x = px % W, y = (px / W) | 0, r = 10;
        for (const [dx, dy] of [[r, 0], [-r, 0], [0, r], [0, -r]]) {
          const xx = x + dx, yy = y + dy;
          if (xx < 0 || yy < 0 || xx >= W || yy >= H) continue;
          if (c[(yy * W + xx) * 4 + 3] > 60) return true;
        }
        return false;
      }
      if (!inkPx) return 0;
      const coverage = glyph ? covered / glyph : 0;
      const precision = inside / inkPx;
      return Math.round((coverage * 0.6 + precision * 0.4) * 100) / 100;
    }

    el.addEventListener("click", e => {
      const act = e.target.closest("button")?.dataset.act;
      const msg = el.querySelector(".trace__msg");
      if (act === "clear") { ictx.clearRect(0, 0, cv.width, cv.height); render(); msg.textContent = ""; }
      if (act === "guide") { showGuide = !showGuide; render(); }
      if (act === "check") {
        const s = score();
        const ok = s >= (showGuide ? 0.62 : 0.5);
        msg.textContent = s === 0 ? t("drawFirst") : `${Math.round(s * 100)}% · ${ok ? t("traceGood") : t("traceTry")}`;
        msg.className = "trace__msg " + (ok ? "is-ok" : "is-bad");
        if (s > 0) onScore?.(s, ok, !showGuide);
      }
    });
    el.setText = (nt, ns) => { text = nt; if (ns) style = ns; ictx.clearRect(0, 0, cv.width, cv.height); el.querySelector(".trace__msg").textContent = ""; document.fonts?.load(`100px "Marck Script"`).then(render, render); render(); };
    return el;
  }

  /* ---------------- confetti ---------------- */
  function confetti() {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const c = document.createElement("canvas");
    c.className = "confetti";
    document.body.appendChild(c);
    const ctx = c.getContext("2d");
    const W = c.width = innerWidth, H = c.height = innerHeight;
    const glyphs = "АБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЫЭЮЯ";
    const accent = getComputedStyle(document.documentElement).getPropertyValue("--accent").trim();
    const text = getComputedStyle(document.documentElement).getPropertyValue("--text").trim();
    const parts = Array.from({ length: 70 }, () => ({
      x: W / 2 + (Math.random() - 0.5) * 120, y: H * 0.45,
      vx: (Math.random() - 0.5) * 14, vy: -Math.random() * 14 - 4,
      r: Math.random() * 6.28, vr: (Math.random() - 0.5) * 0.3,
      g: glyphs[(Math.random() * glyphs.length) | 0], s: 14 + Math.random() * 16,
      col: Math.random() < 0.7 ? accent : text
    }));
    let f = 0;
    (function tick() {
      ctx.clearRect(0, 0, W, H);
      parts.forEach(p => {
        p.vy += 0.35; p.x += p.vx; p.y += p.vy; p.r += p.vr; p.vx *= 0.99;
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r);
        ctx.fillStyle = p.col; ctx.font = `700 ${p.s}px "Space Grotesk", "IBM Plex Sans", sans-serif`;
        ctx.globalAlpha = Math.max(0, 1 - f / 110);
        ctx.fillText(p.g, 0, 0); ctx.restore();
      });
      if (++f < 115) requestAnimationFrame(tick); else c.remove();
    })();
  }

  /* ---------------- floating letters (hero background) ---------------- */
  function floatingLetters(canvas) {
    const ctx = canvas.getContext("2d");
    if (!ctx || matchMedia("(prefers-reduced-motion: reduce)").matches) return () => {};
    const glyphs = "АБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯ";
    let W, H, parts = [], frame, pointer = { x: null, y: null };
    function resize() {
      const r = Math.min(devicePixelRatio || 1, 2);
      W = canvas.clientWidth; H = canvas.clientHeight;
      canvas.width = W * r; canvas.height = H * r; ctx.setTransform(r, 0, 0, r, 0, 0);
      const n = Math.round(Math.min(46, W * H / 16000));
      parts = Array.from({ length: n }, () => ({
        x: Math.random() * W, y: Math.random() * H,
        vx: (Math.random() - 0.5) * 0.25, vy: (Math.random() - 0.5) * 0.25,
        g: glyphs[(Math.random() * glyphs.length) | 0], s: 12 + Math.random() * 22, a: 0.12 + Math.random() * 0.35
      }));
    }
    const rgb = () => getComputedStyle(document.documentElement).getPropertyValue("--particle").trim();
    function tick() {
      ctx.clearRect(0, 0, W, H);
      const col = rgb();
      for (const p of parts) {
        if (pointer.x !== null) {
          const dx = pointer.x - p.x, dy = pointer.y - p.y, d = Math.hypot(dx, dy);
          if (d < 180 && d > 1) { p.vx += dx / d * 0.03; p.vy += dy / d * 0.03; }
        }
        p.vx = RU.util.clamp(p.vx * 0.99, -1.4, 1.4); p.vy = RU.util.clamp(p.vy * 0.99, -1.4, 1.4);
        p.x += p.vx; p.y += p.vy;
        if (p.x < -30) p.x = W + 20; if (p.x > W + 30) p.x = -20;
        if (p.y < -30) p.y = H + 20; if (p.y > H + 30) p.y = -20;
        ctx.fillStyle = `rgba(${col}, ${p.a})`;
        ctx.font = `700 ${p.s}px "Space Grotesk", "IBM Plex Sans", sans-serif`;
        ctx.fillText(p.g, p.x, p.y);
      }
      frame = requestAnimationFrame(tick);
    }
    const host = canvas.parentElement;
    const move = e => { const r = canvas.getBoundingClientRect(); pointer = { x: e.clientX - r.left, y: e.clientY - r.top }; };
    const leave = () => { pointer = { x: null, y: null }; };
    host.addEventListener("pointermove", move);
    host.addEventListener("pointerleave", leave);
    addEventListener("resize", resize);
    resize(); tick();
    return () => { cancelAnimationFrame(frame); removeEventListener("resize", resize); };
  }

  return { keyboard, insertAt, audioBtn, slowBtn, icon, note, traceBoard, confetti, floatingLetters };
})();
