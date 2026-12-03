/* Small shared helpers. */
window.RU = window.RU || {};

RU.util = (() => {
  const STRESS = /́/g;

  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  // Show the stress mark in a visible, styled way.
  const stressHtml = s => esc(s).replace(/([аеёиоуыэюяАЕЁИОУЫЭЮЯ])́/g, '<span class="stress">$1́</span>');

  // Like stressHtml, but underlines the first occurrence of `letter` (the one being taught).
  const letterInWordHtml = (word, letter) => {
    const target = String(letter).toLowerCase();
    let done = false;
    return String(word ?? "").normalize("NFC").replace(/([А-Яа-яЁё])(\u0301?)/g, (m, c, acc) => {
      const isTarget = !done && c.toLowerCase() === target;
      if (isTarget) done = true;
      let h = esc(c);
      if (acc) h = `<span class="stress">${h}${acc}</span>`;
      return isTarget ? `<span class="target">${h}</span>` : h;
    });
  };

  const plain = s => String(s ?? "").replace(STRESS, "");

  // Normalise an answer for comparison: no stress marks, ё = е, no punctuation.
  const norm = s => plain(s).toLowerCase()
    .replace(/ё/g, "е")
    .replace(/[.,!?;:«»"“”()…]/g, " ")
    .replace(/\s[—–-]\s|^[—–-]\s?/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  const shuffle = arr => {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  const pick = arr => arr[Math.floor(Math.random() * arr.length)];
  const sample = (arr, n) => shuffle(arr).slice(0, n);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  function lev(a, b) {
    if (a === b) return 0;
    const m = a.length, n = b.length;
    if (!m) return n;
    if (!n) return m;
    let prev = Array.from({ length: n + 1 }, (_, i) => i);
    for (let i = 1; i <= m; i++) {
      const cur = [i];
      for (let j = 1; j <= n; j++) {
        cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      }
      prev = cur;
    }
    return prev[n];
  }
  const similarity = (a, b) => {
    const x = norm(a), y = norm(b);
    if (!x && !y) return 1;
    return 1 - lev(x, y) / Math.max(x.length, y.length);
  };

  /* Transliteration adapted to the learner's language: Portuguese speakers
     read "ch" as English "sh", so ш becomes "ch" for them, ч becomes "tch". */
  const TR = {
    en: { а:"a",б:"b",в:"v",г:"g",д:"d",е:"e",ё:"yo",ж:"zh",з:"z",и:"i",й:"y",к:"k",л:"l",м:"m",н:"n",о:"o",п:"p",р:"r",с:"s",т:"t",у:"u",ф:"f",х:"kh",ц:"ts",ч:"ch",ш:"sh",щ:"shch",ъ:"",ы:"y",ь:"'",э:"e",ю:"yu",я:"ya" },
    pt: { а:"a",б:"b",в:"v",г:"g",д:"d",е:"e",ё:"io",ж:"j",з:"z",и:"i",й:"i",к:"k",л:"l",м:"m",н:"n",о:"o",п:"p",р:"r",с:"s",т:"t",у:"u",ф:"f",х:"kh",ц:"ts",ч:"tch",ш:"ch",щ:"chtch",ъ:"",ы:"y",ь:"'",э:"é",ю:"iu",я:"ia" }
  };
  const VOWELS = "аеёиоуыэюя";
  function translit(s, lang = "en") {
    const map = TR[lang] || TR.en;
    let out = "";
    const str = String(s ?? "");
    for (let i = 0; i < str.length; i++) {
      const ch = str[i];
      const low = ch.toLowerCase();
      if (low === "е") {
        // Find the previous real letter (skipping stress marks).
        let k = i - 1;
        while (k >= 0 && str[k] === "́") k--;
        const prev = k >= 0 ? str[k].toLowerCase() : "";
        const startOrVowel = !prev || !/[а-яё]/.test(prev) || VOWELS.includes(prev) || prev === "ъ" || prev === "ь";
        let r = startOrVowel ? (lang === "pt" ? "ie" : "ye") : "e";
        out += ch === low ? r : r[0].toUpperCase() + r.slice(1);
        continue;
      }
      if (map[low] !== undefined) {
        const r = map[low];
        out += ch === low || !r ? r : r[0].toUpperCase() + r.slice(1);
      } else out += ch;
    }
    // Put the stress accent on the last vowel letter of a multi-letter vowel ("ya" -> "yá").
    return out.normalize("NFC");
  }

  const isCyr = s => /[а-яё]/i.test(s);
  const hasLatinInside = word => /[а-яё]/i.test(word) && /[a-z]/i.test(word);

  const fmtDate = (ts, lang) => new Date(ts).toLocaleDateString(lang === "pt" ? "pt-BR" : "en-GB", { day: "numeric", month: "short" });

  const today = () => {
    const d = new Date();
    return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
  };

  return { esc, stressHtml, letterInWordHtml, plain, norm, shuffle, pick, sample, clamp, lev, similarity, translit, isCyr, hasLatinInside, fmtDate, today, VOWELS };
})();
