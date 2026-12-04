// node tools/test-writing.js : the Writing studio is static and never grades the Russian.
const vm = require("vm"), fs = require("fs"), path = require("path"), assert = require("assert");
const root = path.join(__dirname, "..");
global.window = global;
// an old saved state: a student who already has the (old) certificate, notes and a text
const saved = { v: 1, lang: "pt", onboarded: true, studio: { text: "Старый текст.", best: 88, done: true }, notebook: [{ id: "greet", text: "Привет!", t: 1 }] };
const mem = { "learusskiy:v1": JSON.stringify(saved) };
global.localStorage = { getItem: k => mem[k] ?? null, setItem: (k, v) => { mem[k] = String(v); } };
for (const f of ["util", "alphabet", "course", "course-b1", "course-pt", "writing", "store", "i18n"]) vm.runInThisContext(fs.readFileSync(path.join(root, "js", f + ".js"), "utf8"));
const W = RU.writing, S = RU.store;

const WORD_LIST = `Я буду школа в.\nОн читает стол без.\nВчера окно гулял по.\nСначала и потом для.\nПотом но и у.\nПоэтому парк и кот.\nПотому что мяч дом.\nУ шкафа не море.\nКнига вчера ложка.\nБольшой зелёный понедельник.\nСобака чемодан дерево.\nДом карандаш мужчина.\nТетрадь, птица, дорога.\nДождь шапка облако.\nЧай река железо.`;
const UNRELATED = `Я читаю книгу.\nСегодня в Африке очень жарко.\nМой брат любит синий цвет.\nВчера мы купили новый диван.\nСобака спит под столом.\nУ нас в городе есть большой парк.\nОна не знает, где ключи.\nЗавтра будет дождь.\nЭтот фильм очень длинный.\nНа столе стоит чашка чая.\nМы не были в Японии.\nОн всегда рано встаёт.\nМашина стоит возле дома.\nЯ не люблю грибы.\nВ магазине нет хлеба.`;
const COHERENT = `Привет! Меня зовут Педро, мне тридцать лет.\nЯ из Бразилия, но сейчас живу в Лиссабон.\nУ меня есть жена и два дети.\nЯ работаю программист в маленькой компании.\nУтром я завтракаю и еду на работа на метро.\nМне нравится футбол, и я часто играю с друзьями.\nВчера я был в музее, там было очень интересно.\nЗавтра я прочитаю новую книгу по-русски.\nЧерез год я хочу поехать в Москву.\nЯ учу русский, потому что у меня есть русские друзья.\nОни говорят, что русский язык трудный, но красивый.\nЯ думаю, что они правы, поэтому занимаюсь каждый день.\nВ целом я доволен своим прогрессом.\nМне кажется, что скоро я смогу говорить свободно.\nЯ очень люблю этот язык.`;

// 1. The format check returns facts only: no score, no pass flag, no "approved", and it never touches the saved state.
for (const [name, text] of [["word list", WORD_LIST], ["15 unrelated sentences", UNRELATED], ["coherent text", COHERENT]]) {
  const before = JSON.stringify(S.state.studio);
  const r = W.analyze(text);
  assert.equal(r.nLines, 15, name);
  for (const k of ["score", "pass", "passed", "approved", "done", "level", "grade"]) assert.ok(!(k in r), `${name}: analyze() must not return "${k}"`);
  assert.equal(JSON.stringify(S.state.studio), before, name + ": state changed by the format check");
}

// 2. Nothing in the studio logic can complete the exercise or issue the certificate automatically.
const empty = { text: WORD_LIST, best: 0, done: false, sr: W.emptyReview(), selfReviewed: 0 };
for (const text of [WORD_LIST, UNRELATED]) {
  W.analyze(text);
  const after = W.markSelfReviewed({ ...empty, text });          // pressing "done" without ticking anything
  assert.deepEqual(after, { ...empty, text });
  assert.equal(after.selfReviewed, 0); assert.equal(after.done, false);
}
const src = fs.readFileSync(path.join(root, "js", "writing.js"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
assert.ok(!/\bdone\s*[:=]\s*true/.test(src), "writing.js must never set done = true");

// 3. Self-assessment: needs all four statements ticked by the student, and still never sets done.
let part = { ...empty, sr: [true, true, true, false] };
assert.equal(W.markSelfReviewed(part).selfReviewed, 0);
const full = { ...empty, sr: [true, true, true, true] };
const marked = W.markSelfReviewed(full, 1234);
assert.equal(marked.selfReviewed, 1234); assert.equal(marked.done, false);
assert.equal(W.undoSelfReview(marked).selfReviewed, 0);
// an old certificate survives both marking and undoing
assert.equal(W.markSelfReviewed({ ...full, done: true }, 5).done, true);
assert.equal(W.undoSelfReview({ ...full, done: true, selfReviewed: 5 }).done, true);

// 4. A coherent text with beginner mistakes can be written, saved and reviewed without being blocked.
S.state.studio.text = COHERENT; S.save();
assert.equal(JSON.parse(mem["learusskiy:v1"]).studio.text, COHERENT);
S.state.studio.sr = [true, true, true, true]; S.state.studio = W.markSelfReviewed(S.state.studio, 99); S.save();
assert.equal(JSON.parse(mem["learusskiy:v1"]).studio.selfReviewed, 99);

// 5. Old progress is preserved: the old certificate, best score, notebook and defaults for the new fields.
assert.equal(S.state.studio.done, true);
assert.equal(S.state.studio.best, 88);
assert.equal(S.state.notebook.length, 1);
assert.deepEqual(RU.store.state.studio.sr, [true, true, true, true]);   // saved above
assert.ok(Array.isArray(JSON.parse(mem["learusskiy:v1"]).studio.sr));

// 6. Tense hints are approximate; the future perfective without буду is recognised as future.
assert.equal(W.tenseHints(["Завтра я прочитаю книгу."]).future, true);
assert.equal(W.tenseHints(["Через год я напишу письмо."]).future, true);
assert.equal(W.tenseHints(["Я буду читать книгу."]).future, true);
assert.equal(W.tenseHints(["Вчера я читал книгу."]).future, false);
for (const lang of ["en", "pt"]) assert.match(RU.i18n[lang].hintsTitle, /approximate|aproximadas/);

// 7. The page says plainly that this is a format check and a self-review, not an evaluation of the Russian.
assert.match(RU.i18n.en.formatCheck, /not a language evaluation/);
assert.match(RU.i18n.pt.formatCheck, /não é avaliação do idioma/);

// 8. No external AI/API integration remains anywhere in the project (docs and code).
const bad = [];
(function walk(d) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    if ([".git", "audio", "fonts", "samples", "node_modules"].includes(e.name)) continue;
    const p = path.join(d, e.name);
    if (e.isDirectory()) walk(p);
    else if (/\.(js|mjs|py|md|html|css|json|webmanifest)$/.test(e.name) && e.name !== "test-writing.js") {
      const txt = fs.readFileSync(p, "utf8");
      if (/anthropic|api\/evaluate|ANTHROPIC_API_KEY|RATE_KV|x-api-key|\/v1\/messages/i.test(txt)) bad.push(path.relative(root, p));
    }
  }
})(root);
assert.deepEqual(bad, [], "external AI references remain in: " + bad.join(", "));
assert.ok(!fs.existsSync(path.join(root, "functions")), "functions/ must not exist");

// the self-review panel must be wired up on the Studio page (it once was bound in the wrong function)
const app = fs.readFileSync(path.join(root, "js", "app.js"), "utf8");
const studioBody = app.slice(app.indexOf("function studio()"), app.indexOf("function selfReviewHtml"));
assert.ok(studioBody.includes("bindSelfReview("), "studio() must call bindSelfReview");
assert.equal(app.split("bindSelfReview(").length - 1, 2, "bindSelfReview: one definition and one call");

console.log("writing studio tests: all passed");
