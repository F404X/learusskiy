/* Automatic backup that does not live in the site's own storage.

   Clearing "cookies and site data" removes localStorage, IndexedDB and caches together, so a copy in
   any of those would vanish too. What survives is outside the origin's sandbox:
   - the save code, which the learner keeps anywhere (notes app, message to self, bookmark of the restore link);
   - the browser's password manager, through the Credential Management API: the save code is stored as
     the "password" of a "learusskiy-progress" entry. In Chromium (Chrome, Edge, the Android app) that
     entry is kept and synced with the Google/Microsoft account; clearing site data leaves it alone
     unless the learner also ticks "Passwords". Other browsers have no PasswordCredential: this layer
     simply stays off there and the code remains the way.
   It is opt-in (storing can show a "save password?" prompt) and it never overwrites progress by itself:
   on a fresh install it only offers to restore. */
window.RU = window.RU || {};

RU.backup = (() => {
  const ID = "learusskiy-progress";
  const META = "learusskiy:bk";           // { code, t } of the last copy sent to the password manager
  const EVERY = 6 * 36e5;                 // at most one write per 6 hours, unless forced
  let timer = null, offer = null, persisted = false;

  const S = () => RU.store;
  const supported = () => !!(window.PasswordCredential && navigator.credentials?.store && navigator.credentials?.get);
  const enabled = () => !!S().state.settings.pwBackup && supported();
  const readMeta = () => { try { return JSON.parse(localStorage.getItem(META)) || {}; } catch { return {}; } };
  const writeMeta = m => { try { localStorage.setItem(META, JSON.stringify(m)); } catch { /* ignore */ } };

  // Ask the browser not to evict this site's storage under disk pressure (it cannot stop a manual clear).
  function persist() {
    if (persisted || !navigator.storage?.persist) return;
    persisted = true;
    navigator.storage.persist().catch(() => {});
  }

  async function store(force) {
    if (!enabled() || !S().state.onboarded) return false;
    const code = S().exportCode(), meta = readMeta();
    if (!force && (meta.code === code || Date.now() - (meta.t || 0) < EVERY)) return false;
    try {
      await navigator.credentials.store(new PasswordCredential({ id: ID, name: "learusskiy", password: code }));
      writeMeta({ code, t: Date.now() });
      return true;
    } catch { return false; }
  }

  // Called from store.save() after every change; cheap, debounced.
  function touch() {
    if (!S() || !S().state.onboarded) { return; }
    persist();
    if (!enabled()) return;
    clearTimeout(timer);
    timer = setTimeout(() => store(false), 20000);
  }

  // The learner left the page: do the pending write now.
  function flushNow() { if (timer) { clearTimeout(timer); timer = null; store(false); } }

  // Read the code from the password manager. `silent` never shows UI; otherwise the browser may show a chooser.
  async function recover(silent) {
    if (!supported()) return null;
    try {
      const c = await navigator.credentials.get({ password: true, mediation: silent ? "silent" : "optional" });
      return c && c.id === ID && typeof c.password === "string" ? c.password : null;
    } catch { return null; }
  }

  // A fresh install: look (without UI) for a saved copy and keep it as an offer. Never applies anything.
  async function lookForSaved() {
    if (S().state.onboarded) return null;
    const code = await recover(true);
    const p = code && S().previewCode(code);
    if (p && p.ok && (p.summary.lessonsDone || p.summary.xp)) {
      offer = { code, summary: p.summary };
      window.dispatchEvent(new CustomEvent("ru-backup-offer"));
    }
    return offer;
  }

  // After "reset everything": the copy in the password manager must not resurrect the old progress.
  async function wipe() {
    clearTimeout(timer); timer = null;
    if (!supported() || !readMeta().code) return;
    try {
      const code = RU.savecode.encode(S().state, S());
      await navigator.credentials.store(new PasswordCredential({ id: ID, name: "learusskiy", password: code }));
      writeMeta({ code, t: Date.now() });
      navigator.credentials.preventSilentAccess?.();
    } catch { /* ignore */ }
  }

  addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") flushNow(); });
  addEventListener("pagehide", flushNow);

  return { supported, enabled, store, touch, recover, lookForSaved, wipe, persist, get offer() { return offer; }, clearOffer() { offer = null; } };
})();
