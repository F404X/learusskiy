// Prints every Russian text the site can speak, as a JSON array.
// The text is normalised exactly like RU.speech.say does (no stress marks, dashes as commas).
const vm = require("vm"), fs = require("fs"), path = require("path");
global.window = global;
for (const f of ["util", "alphabet", "course", "course-b1", "course-pt"]) vm.runInThisContext(fs.readFileSync(path.join(__dirname, "..", "js", f + ".js"), "utf8"));
const norm = s => RU.util.plain(s).replace(/[—–]/g, ",").trim();
const out = new Set();
const add = s => { const n = norm(String(s)); if (n && /[А-Яа-яЁё]/.test(n)) out.add(n); };
RU.letters.forEach(l => { add(l.name); add(l.ex[0]); });
RU.readingWords.forEach(w => add(w[0]));
RU.lessons.forEach(l => { (l.vocab || []).forEach(v => add(v[0])); (l.sentences || []).forEach(s => add(s[0])); });
(function walk(o) {
  if (typeof o === "string") { if (/[А-Яа-яЁё]/.test(o) && o.length <= 160 && !/[A-Za-z]{3}/.test(o)) add(o); }
  else if (o && typeof o === "object") Object.values(o).forEach(walk);
})(RU.pron);
add("Привет! Как дела?");
console.log(JSON.stringify([...out], null, 0));
