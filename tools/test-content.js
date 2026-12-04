// node tools/test-content.js : structural checks of the course content.
const vm = require("vm"), fs = require("fs"), path = require("path");
global.window = global;
for (const f of ["util", "alphabet", "course", "course-b1", "course-pt"]) vm.runInThisContext(fs.readFileSync(path.join(__dirname, "..", "js", f + ".js"), "utf8"));
// same normalisation the answer checker uses: no stress marks, case-insensitive, ё = е
const key = s => RU.util.norm(s);
let bad = 0;
const fail = (...a) => { bad++; console.log("FAIL", ...a); };
for (const l of RU.lessons) for (const d of l.drills || []) {
  const [prompt, ans, wrong] = d;
  if (!prompt.includes("___")) fail(l.id, "no blank:", prompt);
  const all = [ans, ...wrong].map(key);
  if (new Set(all).size !== all.length) fail(l.id, "equivalent alternatives after normalisation:", prompt, [ans, ...wrong].join(" | "));
}
// every drill prompt with English words must have a Portuguese version (6th element)
const EN = /[A-Za-z]{3,}/;
const missing = RU.lessons.flatMap(l => (l.drills || []).filter(d => EN.test(d[0].replace(/___/g, "")) && !RU.promptPt[d[0]]).map(d => l.id + ": " + d[0]));
if (missing.length) fail(missing.length + " drill prompts with English text lack a Portuguese version (RU.promptPt):\n  " + missing.join("\n  "));
// corrections made after the lesson review must not come back
const all = JSON.stringify([RU.lessons, RU.studio, RU.pron]);
const must = ["Кото́рый час", "Мари́я", "Мари́и", "отправле́ние", "велико́", "счастли́вым", "ве́тер", "о́блако", "де́ньги", "о́фис", "об А́нне", "о Евро́пе", "брить", "futuro composto", "<b>simple future</b>", "last digits", "112 рубле́й", "it is no longer needed", "В це́лом я дово́лен", "спорт, ___ футбо́л", "небольшо́й чемода́н"];
const mustNot = ["Ко́торый", "Ма́рия", "Ма́рии", "отпра́вление", "ве́лико", "сча́стливым", "це́лом,", "наприме́р, футбо́л", "оди́н небольшо́й бага́ж", "5+ → genitive plural", "prefix + ходи́ть/-езжа́ть = <b>imperfective</b>"];
for (const m of must) if (!all.includes(m)) fail("missing correction:", m);
for (const m of mustNot) if (all.includes(m)) fail("old wording is back:", m);
const asp = RU.lessons.find(l => l.id === "aspect").drills.find(d => d[1] === "прочита́л");
if (!/бо́льше не нужна́/.test(asp[0])) fail("aspect drill lost its completion context:", asp[0]);
console.log(bad ? `${bad} problem(s)` : "content tests: all passed");
process.exit(bad ? 1 : 0);
