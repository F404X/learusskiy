/* Writing studio logic that needs no server and gives no grade.
   - analyze(): a FORMAT check (lines, punctuation, characters) plus rough verb-tense hints.
   - markSelfReviewed(): the only way the exercise gets marked as finished is the student's own,
     explicit self-assessment. Nothing here ever sets studio.done (the old proficiency certificate)
     and nothing evaluates the Russian itself. */
window.RU = window.RU || {};
RU.writing = (() => {
  const U = RU.util;
  const FUT_MARK = /(^|\s)(завтра|послезавтра|скоро|потом|затем|через\s+\S+|в\s+следующ\S+|на\s+следующ\S+|в\s+будущем|когда-нибудь)(\s|$)/;
  const STOP_PAST = new Set(["школа", "мало", "дела", "стола", "тепло", "весело", "светло", "пола", "сила", "мыло", "мило", "села", "была"]);

  /* Rough hints only, based on word endings and time words. They can be wrong both ways
     (e.g. "Завтра я прочитаю книгу." is a valid future without буду), so the page calls them approximate. */
  function tenseHints(lines) {
    const hint = { past: false, future: false, present: false };
    for (const line of lines) {
      const l = U.norm(line), ws = l.split(/\s+/).filter(Boolean);
      if (ws.some(w => /^(был|была|было|были)$/.test(w) || (/[аеиоуыя]л(а|о|и)?(сь|ся)?$/.test(w) && w.length > 3 && !STOP_PAST.has(w)))) hint.past = true;
      if (ws.some(w => /^буд(у|ешь|ет|ем|ете|ут)$/.test(w)) || (FUT_MARK.test(l) && ws.some(w => w.length > 3 && /(у|ю|ешь|ет|ем|ете|ют|ут|ишь|ит|им|ите|ят|ат|усь|юсь)$/.test(w)))) hint.future = true;
      if (/(^|\s)(я|мы|ты|он|она|они|вы)\s+(не\s+)?\S+(ю|у|ешь|ет|ем|ете|ют|ишь|ит|им|ите|ят|ат|юсь|усь|ется|ются|ится|ятся)(\s|$)/.test(l) && !FUT_MARK.test(l)) hint.present = true;
    }
    return hint;
  }

  /* Format check. Returns facts and issue codes, never a score or a pass/fail on the language. */
  function analyze(text) {
    const lines = text.split("\n").map(x => x.trim()).filter(Boolean);
    const words = U.norm(text).split(/\s+/).filter(Boolean);
    const issues = [];
    let clean = 0;
    lines.forEach((line, i) => {
      const codes = [];
      const body = line.replace(/^[—–-]\s*/, "");
      if (!U.isCyr(body)) codes.push({ code: "noCyr" });
      else {
        const mixed = body.split(/\s+/).filter(U.hasLatinInside);
        if (mixed.length) codes.push({ code: "latin", w: mixed.join(", ") });
        const first = body.match(/[A-Za-zА-Яа-яЁё]/)?.[0];
        if (first && first !== first.toUpperCase()) codes.push({ code: "capital" });
        if (!/[.!?…»)]$/.test(body)) codes.push({ code: "punct" });
        if (body.split(/\s+/).length < 3) codes.push({ code: "short" });
        if (/[^,]\s(что|который|которая|которое|которые|которую|потому что|чтобы|хотя)\s/i.test(U.plain(body).replace(/^\S+\s/, "x ")) && !/,\s(что|котор|потому|чтобы|хотя)/i.test(U.plain(body)) && !/^(что|потому)/i.test(U.plain(body)))
          codes.push({ code: "comma" });
      }
      if (!codes.length) clean++; else issues.push({ i: i + 1, line, codes });
    });
    return { lines, nLines: lines.length, clean, issues, words: words.length, hints: tenseHints(lines) };
  }

  const SELF_QUESTIONS = 4;
  const emptyReview = () => Array(SELF_QUESTIONS).fill(false);

  /* Self-assessment: needs every statement ticked by the student; never touches studio.done. */
  function markSelfReviewed(studio, now = Date.now()) {
    const sr = studio.sr || [];
    if (sr.length !== SELF_QUESTIONS || !sr.every(Boolean)) return studio;
    return { ...studio, selfReviewed: now };
  }
  function undoSelfReview(studio) { return { ...studio, selfReviewed: 0 }; }

  return { analyze, tenseHints, markSelfReviewed, undoSelfReview, emptyReview, SELF_QUESTIONS };
})();
