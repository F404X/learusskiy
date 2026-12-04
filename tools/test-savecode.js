// node tools/test-savecode.js : the save code round-trips, rejects typos, and stays short for beginners.
const vm = require("vm"), fs = require("fs"), path = require("path"), assert = require("assert");
const root = path.join(__dirname, "..");
global.window = global;
const mem = {};
global.localStorage = { getItem: k => mem[k] ?? null, setItem: (k, v) => { mem[k] = String(v); } };
for (const f of ["util", "alphabet", "course", "course-b1", "course-pt", "writing", "savecode", "store"]) vm.runInThisContext(fs.readFileSync(path.join(root, "js", f + ".js"), "utf8"));
const S = RU.store, C = RU.savecode;

// 1. the superincreasing sequence: each weight beats the sum of the previous ones, and every subset decodes uniquely
const w = C.superincreasing(12);
for (let i = 1; i < w.length; i++) assert(w[i] > w.slice(0, i).reduce((a, b) => a + b, 0n), "not superincreasing at " + i);
const seen = new Set();
for (let m = 0; m < 1 << 12; m++) {
  const flags = w.map((_, i) => !!(m >> i & 1)), total = C.flagsToNumber(flags, w);
  assert(!seen.has(total), "two subsets with the same sum"); seen.add(total);
  assert.deepStrictEqual(C.numberToFlags(total, w), flags);
}

// 2. an empty learner has a short code; the code grows with progress
const empty = S.exportCode();
assert(empty.length < 60, "fresh code too long: " + empty);

// 3. a busy learner round-trips
const st = S.state;
st.onboarded = true; st.lang = "pt"; st.goal = 20; st.unlocked = 5; st.streak = { days: 12, last: "2026-12-3" };
st.settings.translit = "off"; st.settings.autoplay = false; st.settings.phonetic = true;
RU.lessons.slice(0, 20).forEach((l, i) => { st.lessons[l.id] = { best: 0.6 + (i % 5) / 10, last: 1, attempts: 2, done: i % 7 !== 3, at: 1 }; });
for (const l of RU.lessons.slice(0, 20)) for (const k of S.itemKeys(l)) { S.recordAnswer({ mod: "read", correct: true, key: k }); S.recordAnswer({ mod: "listen", correct: Math.random() > 0.3, key: k, letter: RU.letters[(k.length * 7) % 33].up }); }
st.xp = 4321; st.streak = { days: 12, last: "2026-12-3" };
st.mod.speak = { acc: 0.42, rt: 8250, n: 77 };
const code = S.exportCode();
console.log("busy code:", code.length, "chars:", code);
const pv = S.previewCode(code);
assert(pv.ok);
const doneBefore = Object.values(st.lessons).filter(l => l.done).length;
assert.strictEqual(pv.summary.lessonsDone, doneBefore);
const before = JSON.parse(JSON.stringify(st));
const masteryBefore = RU.lessons.slice(0, 20).map(l => S.lessonMastery(l));
st.notebook.push({ id: "x", text: "Привет", t: 1 }); st.name = "Ana";
S.importCode("  " + code.toLowerCase().replace(/-/g, " ") + " ");
const after = S.state;
assert.strictEqual(after.name, "Ana"); assert.strictEqual(after.notebook.length, 1, "free text must survive a code restore");
assert.strictEqual(after.lang, "pt"); assert.strictEqual(after.goal, 20); assert.strictEqual(after.xp, 4321); assert.strictEqual(after.unlocked, 5);
assert.deepStrictEqual(after.streak, before.streak);
// only finished lessons are carried (an unfinished lesson has nothing worth a code)
assert.deepStrictEqual(Object.keys(after.lessons).sort(), Object.entries(before.lessons).filter(([, v]) => v.done).map(([k]) => k).sort());
assert.strictEqual(after.mod.speak.n, 77); assert(Math.abs(after.mod.speak.acc - 0.42) < 0.01); assert.strictEqual(after.mod.speak.rt, 8250);
assert.strictEqual(after.settings.translit, "off"); assert.strictEqual(after.settings.phonetic, true); assert.strictEqual(after.settings.autoplay, false);
RU.lessons.slice(0, 20).forEach((l, i) => before.lessons[l.id]?.done && assert(Math.abs(S.lessonMastery(l) - masteryBefore[i]) < 0.2, `mastery drifted for ${l.id}: ${masteryBefore[i]} -> ${S.lessonMastery(l)}`));
assert.strictEqual(S.exportCode(), code, "encode(decode(code)) must be stable");

// 4. typos and junk are rejected, never half-applied
const flat = code.replace(/-/g, "");
for (const bad of ["", "hello world", "RU1-0000", flat.slice(0, -1), flat.slice(0, 10) + (flat[10] === "A" ? "B" : "A") + flat.slice(11)]) {
  const r = S.previewCode(bad); assert(!r.ok, "accepted: " + bad);
}
// every single-character substitution is caught by the check value
let missed = 0;
for (let i = 3; i < flat.length; i++) for (const c of "0123456789ABCDEFGHJKMNPQRSTVWXYZ") if (c !== flat[i] && S.previewCode(flat.slice(0, i) + c + flat.slice(i + 1)).ok) missed++;
assert.strictEqual(missed, 0, "single-character errors slipped through: " + missed);

// 5. look-alike characters are forgiven (O/0, I/L/1)
assert(S.previewCode("RU1-" + code.slice(4).replace(/0/g, "o").replace(/1/g, "l")).ok);
console.log("save code tests: all passed");
