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
console.log(bad ? `${bad} problem(s)` : "content tests: all passed");
process.exit(bad ? 1 : 0);
