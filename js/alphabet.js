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
    desc: { en: "The real challenge: sounds you'll train your mouth to make.", pt: "O desafio de verdade: sons que sua boca vai precisar aprender." } },
  { id: 5, name: { en: "The signs", pt: "Os sinais" },
    desc: { en: "Two letters with no sound of their own. They change their neighbours.", pt: "Duas letras sem som próprio. Elas mudam as letras vizinhas." } }
];

// [upper, lower, group, name, translit EN, translit PT, IPA, example, ex EN, ex PT, sound EN, sound PT]
RU.letters = [
  ["А","а",1,"а","a","a","a","ма́ма","mom","mãe","Like 'a' in father: mouth wide open, tongue low.","Como o 'a' tônico de 'pá': boca bem aberta, língua baixa."],
  ["Б","б",3,"бэ","b","b","b","бана́н","banana","banana","Like 'b' in bed. Voiced, lips together.","Como o 'b' de bola."],
  ["В","в",2,"вэ","v","v","v","вода́","water","água","Like 'v' in voice. It looks like B, but it is a V!","Como o 'v' de vaca. Parece B, mas é V!"],
  ["Г","г",3,"гэ","g","g","ɡ","газе́та","newspaper","jornal","Like 'g' in go (never like the g of 'gentle'). Before е, и it is soft, as in где. At the end of a word it sounds like к (друг), and in the endings -ого / -его it sounds like в (его, красивого).","Como o 'g' de gato (nunca como o de 'gente'). Antes de е, и é brando, como em где. No fim da palavra soa como к (друг) e nas terminações -ого / -его soa como в (его, красивого)."],
  ["Д","д",3,"дэ","d","d","d","дом","house","casa","Like 'd' in dog, but the tongue tip touches the upper teeth.","Como o 'd' de dado, mas com a ponta da língua nos dentes de cima. Em 'ди', não diga 'dji' como em 'dia'."],
  ["Е","е",1,"е","ye","ie","je","Евро́па","Europe","Europa","Like 'ye' in yes. After a consonant it softens it: нет = [nʲet]; unstressed, it weakens to a short 'yi'.","Como 'iê'. Depois de consoante, suaviza-a: нет = [niét]; sem acento, enfraquece e soa quase 'i'."],
  ["Ё","ё",4,"ё","yo","io","jo","ёж","hedgehog","ouriço","Like 'yo' in yonder. It is always stressed and softens a preceding consonant.","Como 'iô' de 'iôiô'. É sempre tônico e suaviza a consoante anterior."],
  ["Ж","ж",4,"жэ","zh","j","ʐ","жук","beetle","besouro","Like the 's' in pleasure, but voiced and harder, with the tongue tip curled back.","Como o 'j' de janela, mas mais pesado, com a ponta da língua curvada para trás. Nunca como 'dj'."],
  ["З","з",3,"зэ","z","z","z","зонт","umbrella","guarda-chuva","Like 'z' in zoo. Looks like the number 3.","Como o 'z' de zebra. Parece o número 3."],
  ["И","и",3,"и","i","i","i","игра́","game","jogo","Like 'ee' in see, but shorter. It softens a preceding consonant. Looks like a backwards N.","Como o 'i' de vida, mais curto. Suaviza a consoante anterior. Parece um N ao contrário."],
  ["Й","й",3,"и кра́ткое","y","i","j","май","May","maio","A quick glide, like the end of boy or toy. It never forms a syllable.","Um 'i' curtinho que não forma sílaba, como o final de 'pai'."],
  ["К","к",1,"ка","k","k","k","кот","cat","gato","Like 'k' in skate: no puff of air.","Como o 'c' de casa ou o 'qu' de quilo."],
  ["Л","л",3,"эль","l","l","ɫ","ла́мпа","lamp","lâmpada","A dark 'l', like in full or milk: tongue tip on the upper teeth, back of the tongue raised.","Como o 'l' de 'lata', mas com a ponta da língua nos dentes de cima e o fundo da língua levantado, num som mais grave. Nunca vira 'u' como em 'Brasil'."],
  ["М","м",1,"эм","m","m","m","мо́ре","sea","mar","Like 'm' in mom.","Como o 'm' de mala."],
  ["Н","н",2,"эн","n","n","n","нос","nose","nariz","Like 'n' in no, with the tongue on the teeth. It looks like H, but it is an N!","Como o 'n' de nada, com a língua nos dentes. Não nasaliza a vogal antes dele (нос não é 'nõs'). Parece H, mas é N!"],
  ["О","о",1,"о","o","o","o","окно́","window","janela","Stressed: like 'o' in more, but pure, with no 'ow' glide. Unstressed, it weakens to a short 'a' or 'uh'.","Tônico: como o 'ô' de avô, sem virar 'u'. Átono, vira um 'a' curto, nunca 'u' como no 'o' final de 'gato'."],
  ["П","п",3,"пэ","p","p","p","па́па","dad","pai","Like 'p' in spin: no puff of air. Looks like the Greek π.","Como o 'p' de pato. Parece o π grego."],
  ["Р","р",2,"эр","r","r","r","ры́ба","fish","peixe","A trilled r: the tongue tip taps the ridge behind the upper teeth several times, like Spanish 'perro'.","Como o 'r' de 'caro', mas vibrado várias vezes, mesmo no começo da palavra. Nunca como o 'rr' de 'carro'. Parece P!"],
  ["С","с",2,"эс","s","s","s","сок","juice","suco","Like 's' in sun, always voiceless. It looks like C, but it is an S!","Como o 's' de sapo, sempre surdo: entre vogais não vira 'z' como em 'casa'. Parece C, mas é S!"],
  ["Т","т",1,"тэ","t","t","t","торт","cake","bolo","Like 't' in stop, but the tongue tip touches the upper teeth.","Como o 't' de tatu, com a língua nos dentes. Em 'ти', não vira 'tchi' como em 'tia'."],
  ["У","у",2,"у","u","u","u","у́тка","duck","pato","Like 'oo' in boot, with tightly rounded lips. It looks like y, but it is a U!","Como o 'u' de uva, com os lábios bem arredondados. Parece y, mas é U!"],
  ["Ф","ф",3,"эф","f","f","f","фо́то","photo","foto","Like 'f' in fun.","Como o 'f' de faca."],
  ["Х","х",2,"ха","kh","kh","x","хлеб","bread","pão","Like 'ch' in Scottish loch or German Bach: a rough, voiceless hiss at the back of the mouth. It looks like X!","Como o 'rr' de 'carro' no Rio de Janeiro: sopro áspero, sem voz, no fundo da boca. Parece X!"],
  ["Ц","ц",4,"цэ","ts","ts","t͡s","цирк","circus","circo","Like 'ts' in cats, but also at the start of a word. One quick sound.","Como o 'ts' de 'tsunami' ou o 'zz' de 'pizza' (pítsa). Um som só, mesmo no começo da palavra."],
  ["Ч","ч",4,"че","ch","tch","t͡ɕ","чай","tea","chá","Like 'ch' in cheese, always soft: tongue flat and high, lips spread, not rounded as in chair.","Como o 'tch' de 'tchau', mas sempre suave: língua achatada e alta, lábios esticados."],
  ["Ш","ш",4,"ша","sh","ch","ʂ","шко́ла","school","escola","Like 'sh' in shop, but harder: the tongue tip curls back and the lips are slightly rounded.","Como o 'ch' de chave, mas mais grave: ponta da língua curvada para trás e lábios levemente arredondados."],
  ["Щ","щ",4,"ща","shch","chch","ɕː","щека́","cheek","bochecha","A long, soft 'sh': tongue flat and high, lips spread. Say 'fresh sheep' as one smooth, held sound.","Um 'ch' longo e suave, mais agudo que o de 'chave': língua achatada e alta, lábios esticados. Segure o som, sem separar em 't' + 'ch'."],
  ["Ъ","ъ",5,"твёрдый знак","\"","\"","—","подъе́зд","building entrance","entrada do prédio","Hard sign: no sound of its own. It keeps the consonant before it hard and lets the following е, ё, ю, я keep their opening 'y' (подъезд = pad-yezd), instead of softening the consonant.","Sinal duro: sem som próprio. Mantém a consoante anterior dura e deixa a vogal е, ё, ю ou я seguinte conservar o 'i' inicial (подъезд = pad-iêzd), em vez de suavizar a consoante."],
  ["Ы","ы",4,"ы","y","y","ɨ","сыр","cheese","queijo","No English twin: say 'ee' with the tongue pulled back and the lips spread, not rounded.","Sem equivalente: diga 'i' com a língua puxada para trás e os lábios esticados, sem arredondar."],
  ["Ь","ь",5,"мя́гкий знак","'","'","ʲ","соль","salt","sal","Soft sign: no sound and no vowel. It softens the consonant before it, like a tiny 'y'.","Sinal brando: sem som e sem vogal (соль não é 'soli'). Suaviza a consoante anterior, como um 'i' bem leve."],
  ["Э","э",3,"э","e","é","ɛ","э́то","this is","isso é","Like 'e' in bet.","Como o 'é' de café."],
  ["Ю","ю",4,"ю","yu","iu","ju","юг","south","sul","Like the word 'you'. After a consonant it softens it: люблю.","Como o 'iu' de 'viu', numa só sílaba. Depois de consoante, suaviza-a: люблю."],
  ["Я","я",4,"я","ya","ia","ja","я́блоко","apple","maçã","Like 'ya' in yard. Unstressed, it weakens to 'yi'. Looks like a backwards R.","Como 'iá' de 'iaiá'. Sem acento, soa quase 'i'. Parece um R ao contrário. Também significa 'eu'!"]
].map(([up, low, group, name, trEn, trPt, ipa, ex, exEn, exPt, sEn, sPt]) => ({
  up, low, group, name, tr: { en: trEn, pt: trPt }, ipa,
  ex: [ex, exEn, exPt], sound: { en: sEn, pt: sPt }
}));

RU.letterTips = {
  "Ы": { en: "Trick: say 'oo' and, without moving your tongue, spread your lips into a smile.", pt: "Truque: diga 'u' e, sem mexer a língua, abra os lábios num sorriso." },
  "Р": { en: "Trick: the quick tongue tap in American 'butter' or 'ladder' is one р. Repeat it fast several times to make it trill.", pt: "Truque: o 'r' de 'caro' é uma única batida de р. Repita 'ra-ra-ra' bem rápido, com a ponta da língua atrás dos dentes de cima, até vibrar." },
  "Х": { en: "Trick: start to say 'k', but let the air hiss through instead of stopping it, like clearing your throat softly.", pt: "Truque: comece a dizer 'c' de 'casa', mas deixe o ar passar raspando em vez de fechar a garganta." },
  "Щ": { en: "Trick: smile and say 'sh' with the middle of your tongue high, holding it longer than ш.", pt: "Truque: sorria e diga 'ch' com o meio da língua alto, segurando mais tempo que o ш." },
  "Ж": { en: "Trick: say ш and add voice (buzz) to it.", pt: "Truque: diga ш e ligue a voz, como quem passa de 'ch' para 'j'." },
  "Ш": { en: "Trick: lips slightly rounded, tongue tip up and back. Always hard: even in ши, the и sounds like ы.", pt: "Truque: lábios levemente arredondados, ponta da língua para cima e para trás. Sempre duro: em ши, o и soa como ы." },
  "Л": { en: "Trick: press the tongue tip to your upper teeth and raise the back of the tongue, as in 'full'.", pt: "Truque: ponta da língua nos dentes de cima e o fundo da língua levantado, como se fosse dizer 'u'." },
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
  ["ка́рта","map, card","mapa, carta"],["раке́та","rocket","foguete"],["Москва́","Moscow","Moscou"],["суп","soup","sopa"],
  ["сестра́","sister","irmã"],["метро́","subway","metrô"],["такси́","taxi","táxi"],["ко́смос","space, cosmos","espaço, cosmo"],
  ["банк","bank","banco"],["парк","park","parque"],["спорт","sport","esporte"],["футбо́л","football","futebol"],
  ["телефо́н","phone","telefone"],["лимо́н","lemon","limão"],["фо́то","photo","foto"],["бана́н","banana","banana"],
  ["до́ктор","doctor","médico, doutor"],["тури́ст","tourist","turista"],["ра́дио","radio","rádio"],["э́то","this is","isso é"],
  ["дом","house","casa"],["а́дрес","address","endereço"],["кафе́","café","café"],["авто́бус","bus","ônibus"],
  ["аэропо́рт","airport","aeroporto"],["рестора́н","restaurant","restaurante"],["пиани́но","piano","piano"],
  ["шокола́д","chocolate","chocolate"],["пи́цца","pizza","pizza"],["джи́нсы","jeans","jeans"],["чай","tea","chá"],
  ["компью́тер","computer","computador"],["ёж","hedgehog","ouriço"],["язы́к","language, tongue","língua"],
  ["хокке́й","hockey","hóquei"],["журна́л","magazine","revista"],["ме́неджер","manager","gerente"],
  ["щи","cabbage soup","sopa de repolho"],["борщ","borscht","borche"],["ю́мор","humor","humor"],
  ["мать","mother","mãe"],["день","day","dia"],["объе́кт","object","objeto"],["слова́рь","dictionary","dicionário"],
  ["Росси́я","Russia","Rússia"],["Брази́лия","Brazil","Brasil"],["университе́т","university","universidade"]
  ,["теа́тр","theater","teatro"],["бале́т","ballet","balé"],["сала́т","salad","salada"],["му́зыка","music","música"],["те́ннис","tennis","tênis"],["орке́стр","orchestra","orquestra"],["па́спорт","passport","passaporte"],["мото́р","motor","motor"],["па́нда","panda","panda"],["тигр","tiger","tigre"],["зе́бра","zebra","zebra"],["клуб","club","clube"],["шо́у","show","show"],["ли́фт","elevator","elevador"],["фи́рма","company, firm","empresa"]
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
