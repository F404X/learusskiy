/* The 33 letters of the Russian alphabet, grouped by how familiar they look
   to a reader of the Latin alphabet. Each letter carries its name (used for
   text-to-speech), transliteration, IPA, a description of the sound in English
   and Portuguese, and an example word. */
window.RU = window.RU || {};

RU.letterGroups = [
  { id: 1, name: { en: "True friends", pt: "Amigas verdadeiras" },
    desc: { en: "They look and sound (almost) like Latin letters. Free points!", pt: "Parecem e soam (quase) como letras latinas. Pontos de graça!" } },
  { id: 2, name: { en: "False friends", pt: "Falsas amigas" },
    desc: { en: "They look familiar but make a different sound. Don't trust them!", pt: "Parecem conhecidas, mas fazem outro som. Não confie nelas!" } },
  { id: 3, name: { en: "New shapes, familiar sounds", pt: "Formas novas, sons conhecidos" },
    desc: { en: "Strange shapes, but the sounds already exist in your language.", pt: "Formas estranhas, mas os sons já existem no seu idioma." } },
  { id: 4, name: { en: "New sounds", pt: "Sons novos" },
    desc: { en: "The real challenge: sounds you'll train your mouth to make.", pt: "O desafio de verdade: sons que você vai treinar a boca para fazer." } },
  { id: 5, name: { en: "The signs", pt: "Os sinais" },
    desc: { en: "Two letters with no sound of their own. They change their neighbours.", pt: "Duas letras sem som próprio. Elas mudam as vizinhas." } }
];

// [upper, lower, group, name, translit EN, translit PT, IPA, example, ex EN, ex PT, sound EN, sound PT]
RU.letters = [
  ["А","а",1,"а","a","a","a","ма́ма","mom","mãe","Like 'a' in father.","Como o 'a' de casa."],
  ["Б","б",3,"бэ","b","b","b","бана́н","banana","banana","Like 'b' in bed.","Como o 'b' de bola."],
  ["В","в",2,"вэ","v","v","v","вода́","water","água","Like 'v' in voice. It looks like B, but it is a V!","Como o 'v' de vaca. Parece B, mas é V!"],
  ["Г","г",3,"гэ","g","g","ɡ","газе́та","newspaper","jornal","Like 'g' in go. Always hard.","Como o 'g' de gato. Sempre duro, nunca como em 'gente'."],
  ["Д","д",3,"дэ","d","d","d","дом","house","casa","Like 'd' in dog, with the tongue touching the teeth.","Como o 'd' de dado, sem virar 'dj' como no 'dia' carioca."],
  ["Е","е",1,"е","ye","ie","je","Евро́па","Europe","Europa","Like 'ye' in yes. After a consonant it softens it: нет = [nʲet].","Como 'ie' em 'iê'. Depois de consoante, suaviza: нет = [niét]."],
  ["Ё","ё",4,"ё","yo","io","jo","ёж","hedgehog","ouriço","Like 'yo' in yogurt. It is always stressed.","Como 'iô'. É sempre a sílaba tônica."],
  ["Ж","ж",4,"жэ","zh","j","ʐ","жук","beetle","besouro","Like the 's' in pleasure, but harder, with the tongue curled back.","Como o 'j' de janela, com a língua mais para trás."],
  ["З","з",3,"зэ","z","z","z","зонт","umbrella","guarda-chuva","Like 'z' in zoo. Looks like the number 3.","Como o 'z' de zebra. Parece o número 3."],
  ["И","и",3,"и","i","i","i","игра́","game","jogo","Like 'ee' in see. Looks like a backwards N.","Como o 'i' de vida. Parece um N ao contrário."],
  ["Й","й",3,"и кра́ткое","y","i","j","май","May","maio","A short 'y', like the end of boy.","Um 'i' curtinho, como em 'pai'."],
  ["К","к",1,"ка","k","k","k","кот","cat","gato","Like 'k' in skate, without a puff of air.","Como o 'c' de casa."],
  ["Л","л",3,"эль","l","l","ɫ","ла́мпа","lamp","luminária","A dark 'l', like in full, with the tongue against the teeth.","Um 'l' encorpado, com a língua nos dentes. Nunca vira 'u' como em 'Brasil'."],
  ["М","м",1,"эм","m","m","m","мо́ре","sea","mar","Like 'm' in mom.","Como o 'm' de mãe."],
  ["Н","н",2,"эн","n","n","n","нос","nose","nariz","Like 'n' in no. It looks like H, but it is an N!","Como o 'n' de nada. Parece H, mas é N!"],
  ["О","о",1,"о","o","o","o","окно́","window","janela","Stressed: like 'o' in more. Unstressed, it sounds like 'a'.","Tônico: como o 'ó' de avó. Átono, soa como 'a'."],
  ["П","п",3,"пэ","p","p","p","па́па","dad","pai","Like 'p' in spin. Looks like the Greek π.","Como o 'p' de pato. Parece o π grego."],
  ["Р","р",2,"эр","r","r","r","ры́ба","fish","peixe","A rolled, trilled r, like Spanish 'perro'. It looks like P!","Um 'r' vibrado, como em 'caro', vibrando a ponta da língua. Parece P!"],
  ["С","с",2,"эс","s","s","s","сок","juice","suco","Like 's' in sun. It looks like C, but it is an S!","Como o 's' de sapo. Parece C, mas é S!"],
  ["Т","т",1,"тэ","t","t","t","торт","cake","bolo","Like 't' in stop, with the tongue on the teeth.","Como o 't' de tatu, sem virar 'tch' como no 'tia' carioca."],
  ["У","у",2,"у","u","u","u","у́тка","duck","pato","Like 'oo' in boot. It looks like y, but it is a U!","Como o 'u' de uva. Parece y, mas é U!"],
  ["Ф","ф",3,"эф","f","f","f","фо́то","photo","foto","Like 'f' in fun.","Como o 'f' de faca."],
  ["Х","х",2,"ха","kh","kh","x","хлеб","bread","pão","Like 'ch' in Scottish loch or German Bach. It looks like X!","Como o 'rr' carioca de 'carro', raspado na garganta. Parece X!"],
  ["Ц","ц",4,"цэ","ts","ts","t͡s","цирк","circus","circo","Like 'ts' in cats.","Como o 'ts' de 'tsunami'."],
  ["Ч","ч",4,"че","ch","tch","t͡ɕ","чай","tea","chá","Like 'ch' in chair, but softer.","Como o 'tch' de 'tchau'."],
  ["Ш","ш",4,"ша","sh","ch","ʂ","шко́ла","school","escola","Like 'sh' in shop, hard, with the tongue curled back.","Como o 'ch' de chave, com a língua mais para trás."],
  ["Щ","щ",4,"ща","shch","chtch","ɕː","щека́","cheek","bochecha","A long, soft 'sh', like in 'fresh sheep'.","Um 'ch' longo e suave, com a língua colada no céu da boca: 'chhhi'."],
  ["Ъ","ъ",5,"твёрдый знак","\"","\"","—","подъе́зд","building entrance","entrada do prédio","Hard sign: no sound. It makes a tiny break before е, ё, ю, я.","Sinal duro: sem som. Faz uma pequena pausa antes de е, ё, ю, я."],
  ["Ы","ы",4,"ы","y","y","ɨ","сыр","cheese","queijo","No English twin: say 'ee' while pulling your tongue back, as if starting to say 'oo'.","Sem equivalente: diga 'i' puxando a língua para trás, como se fosse dizer 'u'."],
  ["Ь","ь",5,"мя́гкий знак","'","'","ʲ","соль","salt","sal","Soft sign: no sound. It softens the consonant before it, like a tiny 'y'.","Sinal brando: sem som. Suaviza a consoante anterior, como um 'i' bem leve."],
  ["Э","э",3,"э","e","é","ɛ","э́то","this is","isso é","Like 'e' in bet.","Como o 'é' de café."],
  ["Ю","ю",4,"ю","yu","iu","ju","юг","south","sul","Like the word 'you'.","Como 'iu'."],
  ["Я","я",4,"я","ya","ia","ja","я́блоко","apple","maçã","Like 'ya' in yard. Looks like a backwards R. It also means 'I'!","Como 'iá'. Parece um R ao contrário. Também significa 'eu'!"]
].map(([up, low, group, name, trEn, trPt, ipa, ex, exEn, exPt, sEn, sPt]) => ({
  up, low, group, name, tr: { en: trEn, pt: trPt }, ipa,
  ex: [ex, exEn, exPt], sound: { en: sEn, pt: sPt }
}));

RU.letterTips = {
  "Ы": { en: "Trick: say 'i' with a pencil gently between your teeth, or say 'u' and then spread your lips without moving the tongue.", pt: "Truque: diga 'u' e, sem mexer a língua, abra os lábios num sorriso." },
  "Р": { en: "Trick: say 'butter' fast in American English. That flap is a single Russian р; keep it going to trill.", pt: "Truque: o 'r' de 'caro' já é um р curto. Para vibrar, repita-o seguido: 'rrr'." },
  "Х": { en: "Trick: breathe out a 'k' without closing your throat, like clearing it softly.", pt: "Truque: é o 'rr' de 'carro' no Rio, mas sem voz e mais raspado." },
  "Щ": { en: "Trick: smile and say 'sh' with the middle of your tongue high, holding it longer than ш.", pt: "Truque: sorria e diga 'ch' com o meio da língua alto, segurando mais tempo que o ш." },
  "Ж": { en: "Trick: say ш and add voice (buzz) to it.", pt: "Truque: diga ш e acrescente vibração da voz." },
  "Ш": { en: "Trick: lips slightly rounded, tongue tip up and back. Always hard: ши sounds like 'shy'.", pt: "Truque: lábios levemente arredondados, ponta da língua para cima e para trás. Sempre duro: ши soa quase 'chy'." },
  "Л": { en: "Trick: press the tongue tip to your upper teeth and lower the back of the tongue.", pt: "Truque: ponta da língua nos dentes de cima e o fundo da língua abaixado." },
  "Ь": { en: "Compare: мат (checkmate) and мать (mother). Only the final т changes.", pt: "Compare: мат (xeque-mate) e мать (mãe). Só o т final muda." },
  "Ъ": { en: "Compare: сел (sat down) and съел (ate up). The ъ keeps с and е apart.", pt: "Compare: сел (sentou) e съел (comeu tudo). O ъ separa с e е." },
  "О": { en: "Listen to молоко́ (milk): only the last о is a real 'o'. The others sound like 'a' and 'uh'.", pt: "Ouça молоко́ (leite): só o último о é um 'o' de verdade. Os outros soam 'a' e 'â'." }
};

/* Real words for reading practice. Many are cognates, so a learner who decodes
   them correctly will recognise the meaning. The app only offers words made of
   letters the learner has studied. */
RU.readingWords = [
  ["ма́ма","mom","mãe"],["кот","cat","gato"],["там","there","lá"],["так","so, like this","assim"],
  ["кто","who","quem"],["тома́т","tomato","tomate"],["ата́ка","attack","ataque"],["ко́ма","coma","coma"],
  ["нос","nose","nariz"],["сок","juice","suco"],["сто","hundred","cem"],["торт","cake","bolo"],
  ["ка́рта","map","mapa"],["раке́та","rocket","foguete"],["Москва́","Moscow","Moscou"],["суп","soup","sopa"],
  ["сестра́","sister","irmã"],["метро́","subway","metrô"],["такси́","taxi","táxi"],["ко́смос","space","cosmo"],
  ["банк","bank","banco"],["парк","park","parque"],["спорт","sport","esporte"],["футбо́л","football","futebol"],
  ["телефо́н","phone","telefone"],["лимо́н","lemon","limão"],["фо́то","photo","foto"],["бана́н","banana","banana"],
  ["до́ктор","doctor","doutor"],["тури́ст","tourist","turista"],["ра́дио","radio","rádio"],["э́то","this is","isso é"],
  ["дом","house","casa"],["а́дрес","address","endereço"],["кафе́","café","café"],["авто́бус","bus","ônibus"],
  ["аэропо́рт","airport","aeroporto"],["рестора́н","restaurant","restaurante"],["пиани́но","piano","piano"],
  ["шокола́д","chocolate","chocolate"],["пи́цца","pizza","pizza"],["джи́нсы","jeans","jeans"],["чай","tea","chá"],
  ["компью́тер","computer","computador"],["ёж","hedgehog","ouriço"],["язы́к","language, tongue","língua"],
  ["хокке́й","hockey","hóquei"],["журна́л","magazine","revista"],["ме́неджер","manager","gerente"],
  ["щи","cabbage soup","sopa de repolho"],["борщ","borscht","borsch"],["ю́мор","humor","humor"],
  ["мать","mother","mãe"],["день","day","dia"],["объе́кт","object","objeto"],["слова́рь","dictionary","dicionário"],
  ["Росси́я","Russia","Rússia"],["Брази́лия","Brazil","Brasil"],["университе́т","university","universidade"]
];

/* Standard ЙЦУКЕН layout and a phonetic Latin-to-Cyrillic map for people
   without a Russian keyboard. */
RU.keyboardRows = [
  "йцукенгшщзхъ".split(""),
  "фывапролджэ".split(""),
  "ячсмитьбюё".split("")
];
RU.phonetic = {
  a:"а", b:"б", v:"в", g:"г", d:"д", e:"е", z:"з", i:"и", j:"й", k:"к", l:"л", m:"м",
  n:"н", o:"о", p:"п", r:"р", s:"с", t:"т", u:"у", f:"ф", h:"х", c:"ц", w:"ш", x:"щ",
  y:"ы", q:"я", "`":"ё", "'":"ь", "\\":"э", "[":"ю", "]":"ъ", ";":"ж", "=":"ч"
};
