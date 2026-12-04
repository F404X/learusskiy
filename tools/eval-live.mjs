// ANTHROPIC_API_KEY=... node tools/eval-live.mjs   (needs network; sends 3 test texts to the real model)
// Expected: word lists -> FAIL, 15 grammatical but unrelated sentences -> FAIL, coherent text with beginner mistakes -> PASS.
import { evaluate } from "../functions/_rubric.js";
const key = process.env.ANTHROPIC_API_KEY;
if (!key) { console.log("Set ANTHROPIC_API_KEY to run this check against the real model."); process.exit(2); }
const T = {
  "word lists (the 100/100 text)": [false, `Я буду школа в.\nОн читает стол без.\nВчера окно гулял по.\nСначала и потом для.\nПотом но и у.\nПоэтому парк и кот.\nПотому что мяч дом.\nУ шкафа не море.\nКнига вчера ложка.\nБольшой зелёный понедельник.\nСобака чемодан дерево.\nДом карандаш мужчина.\nТетрадь, птица, дорога.\nДождь шапка облако.\nЧай река железо.`],
  "15 grammatical but unrelated sentences": [false, `Я читаю книгу.\nСегодня в Африке очень жарко.\nМой брат любит синий цвет.\nВчера мы купили новый диван.\nСобака спит под столом.\nУ нас в городе есть большой парк.\nОна не знает, где ключи.\nЗавтра будет дождь.\nЭтот фильм очень длинный.\nНа столе стоит чашка чая.\nМы не были в Японии.\nОн всегда рано встаёт.\nМашина стоит возле дома.\nЯ не люблю грибы.\nВ магазине нет хлеба.`],
  "coherent text with beginner mistakes": [true, `Привет! Меня зовут Педро, мне тридцать лет.\nЯ из Бразилия, но сейчас живу в Лиссабон.\nУ меня есть жена и два дети.\nЯ работаю программист в маленькой компании.\nУтром я завтракаю и еду на работу на метро.\nМне нравится футбол, и я часто играю с друзьями.\nВчера я был в музее, там было очень интересно.\nЗавтра я прочитаю новую книгу по-русски.\nЧерез год я хочу поехать в Москву.\nЯ учу русский, потому что у меня есть русские друзья.\nОни говорят, что русский язык трудный, но красивый.\nЯ думаю, что они правы, поэтому занимаюсь каждый день.\nВ целом, я доволен своим прогрессом.\nМне кажется, что скоро я смогу говорить свободно.\nЯ очень люблю этот язык.`]
};
let bad = 0;
for (const [name, [expect, text]] of Object.entries(T)) {
  const v = await evaluate(text, { apiKey: key, model: process.env.ANTHROPIC_MODEL || "claude-sonnet-5-5" });
  const ok = v.pass === expect; if (!ok) bad++;
  console.log(`${ok ? "OK  " : "WRONG"} ${name}: pass=${v.pass}`, Object.fromEntries(Object.entries(v.criteria).map(([k, c]) => [k, c.level])));
}
process.exit(bad ? 1 : 0);
