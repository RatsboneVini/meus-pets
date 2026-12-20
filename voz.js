/* Meus Pets · Registro por voz
   O tutor fala uma frase ("Malfoy tomou o vermífugo hoje", "Gastei 120 reais de ração para a Amora")
   e o app entende pet, tipo de registro, data e valor, e abre o formulário já preenchido para conferir e salvar.
   Nada é salvo sem a pessoa tocar em Salvar, ou terminar a frase com "salvar dados" (salva sozinho se estiver tudo certo).
   - Voz vira texto pelo reconhecimento do próprio navegador (Web Speech API). Sem custo para o app.
   - Onde o navegador não reconhece voz, a pessoa escreve ou usa o microfone do teclado; o entendimento é o mesmo.
   - O entendimento é local, por regras (vozEntender). Não manda nada para servidor nosso.
   Carregado depois de app.js e extras.js. */

/* ---------------- textos da tela ----------------
   Escritos em português e traduzidos pelo i18n.js do app (dicionários i18n/<idioma>.js, bloco "Registro por voz"). */
const vzLang = () => window.APP_LOCALE || window.APP_LANG || document.documentElement.lang || navigator.language || 'pt-BR';
const vzBase = () => String(window.APP_LANG || vzLang()).slice(0, 2).toLowerCase();
const vt = (s) => (typeof window.tr === 'function' ? window.tr(s) : s);
// o entendimento das frases (palavras de pet, vacina, gasto, datas) existe em português, inglês e espanhol
const vzParserLang = () => ['pt', 'en', 'es'].includes(vzBase());

/* ================= Entendimento da frase (puro: dá para testar sem tela) ================= */
const vzNorm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .replace(/r\$\s*/g, ' r$ ').replace(/[“”"!?;:]/g, ' ').replace(/[,.](?=\s|$)/g, '').replace(/\s+/g, ' ').trim();

// números por extenso (pt, es, en) viram algarismos: "cento e vinte reais" -> "120 reais"
const VZ_NUM = {
  zero: 0, um: 1, uma: 1, uno: 1, una: 1, one: 1, a: null, dois: 2, duas: 2, two: 2, tres: 3, three: 3, quatro: 4, cuatro: 4, four: 4,
  cinco: 5, five: 5, seis: 6, six: 6, sete: 7, siete: 7, seven: 7, oito: 8, ocho: 8, eight: 8, nove: 9, nueve: 9, nine: 9,
  dez: 10, diez: 10, ten: 10, onze: 11, eleven: 11, doze: 12, doce: 12, twelve: 12, treze: 13, trece: 13, thirteen: 13,
  quatorze: 14, catorze: 14, catorce: 14, fourteen: 14, quinze: 15, quince: 15, fifteen: 15, dezesseis: 16, dezasseis: 16, sixteen: 16,
  dezessete: 17, seventeen: 17, dezoito: 18, eighteen: 18, dezenove: 19, nineteen: 19, vinte: 20, veinte: 20, twenty: 20,
  trinta: 30, treinta: 30, thirty: 30, quarenta: 40, cuarenta: 40, forty: 40, cinquenta: 50, cincuenta: 50, fifty: 50,
  sessenta: 60, sesenta: 60, sixty: 60, setenta: 70, seventy: 70, oitenta: 80, ochenta: 80, eighty: 80, noventa: 90, ninety: 90,
  cem: 100, cento: 100, cien: 100, ciento: 100, hundred: 100, duzentos: 200, duzentas: 200, doscientos: 200, trezentos: 300, trescientos: 300,
  quatrocentos: 400, cuatrocientos: 400, quinhentos: 500, quinientos: 500, seiscentos: 600, seiscientos: 600, setecentos: 700, setecientos: 700,
  oitocentos: 800, ochocientos: 800, novecentos: 900, novecientos: 900, mil: 1000, thousand: 1000,
};
function vzWordsToNum(s) {
  const t = s.split(' '), out = [];
  for (let i = 0; i < t.length; i++) {
    if (VZ_NUM[t[i]] == null) { out.push(t[i]); continue; }
    let total = 0, cur = 0, j = i;
    for (; j < t.length; j++) {
      const w = t[j], v = VZ_NUM[w];
      if (v != null) {
        if (v === 100 && (w === 'hundred') && cur) cur *= 100;
        else if (v === 1000) { total += (cur || 1) * 1000; cur = 0; } else cur += v;
      } else if ((w === 'e' || w === 'y' || w === 'and') && VZ_NUM[t[j + 1]] != null && t[j + 1] !== 'uma' && t[j + 1] !== 'um') continue;
      else break;
    }
    // "um"/"uma" sozinhos só viram número antes de unidade ("uma hora", "um quilo"); senão é artigo
    const val = total + cur;
    if (j === i + 1 && /^(um|uma|uno|una|one)$/.test(t[i]) && !/^(hora|horas|hour|quilo|kilo|kg|real|dolar|dollar|euro|peso|vez|dia|semana|mes)/.test(t[j] || '')) { out.push(t[i]); continue; }
    out.push(String(val)); i = j - 1;
  }
  return out.join(' ');
}
const vzNumber = (s) => {
  s = String(s).trim();
  if (/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(s)) return Number(s.replace(/\./g, '').replace(',', '.'));
  if (/^\d{1,3}(,\d{3})+(\.\d+)?$/.test(s)) return Number(s.replace(/,/g, ''));
  return Number(s.replace(',', '.'));
};
function vzLev(a, b) {
  if (Math.abs(a.length - b.length) > 1) return 9;
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[a.length][b.length];
}

const VZ_WEEK = [['domingo', 'sunday'], ['segunda', 'lunes', 'monday'], ['terca', 'martes', 'tuesday'], ['quarta', 'miercoles', 'wednesday'], ['quinta', 'jueves', 'thursday'], ['sexta', 'viernes', 'friday'], ['sabado', 'saturday']];
const VZ_MONTH = [['janeiro', 'enero', 'january'], ['fevereiro', 'febrero', 'february'], ['marco', 'marzo', 'march'], ['abril', 'april'], ['maio', 'mayo', 'may'], ['junho', 'junio', 'june'],
  ['julho', 'julio', 'july'], ['agosto', 'august'], ['setembro', 'septiembre', 'setiembre', 'september'], ['outubro', 'octubre', 'october'], ['novembro', 'noviembre', 'november'], ['dezembro', 'diciembre', 'december']];
const vzISO = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const vzAdd = (iso, n) => { const d = new Date(iso + 'T12:00:00'); d.setDate(d.getDate() + n); return vzISO(d); };

function vzDate(s, hoje) {
  const base = new Date(hoje + 'T12:00:00');
  if (/\b(anteontem|anteayer|day before yesterday)\b/.test(s)) return vzAdd(hoje, -2);
  if (/\b(depois de amanha|pasado manana|day after tomorrow)\b/.test(s)) return vzAdd(hoje, 2);
  if (/\b(ontem|ayer|yesterday)\b/.test(s)) return vzAdd(hoje, -1);
  if (/\b(amanha|tomorrow)\b/.test(s) || /\bmanana\b/.test(s) && !/\b(de|por|la|esta) manana\b/.test(s)) return vzAdd(hoje, 1);
  let m = s.match(/\b(?:ha|faz|hace)\s+(\d+)\s+(dias?|semanas?)\b/) || s.match(/\b(\d+)\s+(days?|weeks?)\s+ago\b/);
  if (m) return vzAdd(hoje, -Number(m[1]) * (/^sem|^week/.test(m[2]) ? 7 : 1));
  if (/\b(semana passada|last week|semana pasada)\b/.test(s)) return vzAdd(hoje, -7);
  m = s.match(/\b(\d{1,2})\s*[/-]\s*(\d{1,2})(?:\s*[/-]\s*(\d{2,4}))?\b/);
  if (m) {
    let [d, mo] = [Number(m[1]), Number(m[2])];
    if (vzBase() === 'en' && d <= 12 && mo > 12) [d, mo] = [mo, d];
    let y = m[3] ? Number(m[3].length === 2 ? '20' + m[3] : m[3]) : base.getFullYear();
    if (mo >= 1 && mo <= 12 && d >= 1 && d <= 31) {
      let iso = vzISO(new Date(y, mo - 1, d, 12));
      if (!m[3] && iso > vzAdd(hoje, 60)) iso = vzISO(new Date(y - 1, mo - 1, d, 12));
      return iso;
    }
  }
  const monthRe = VZ_MONTH.map((ns) => ns.join('|')).join('|');
  m = s.match(new RegExp(`\\b(?:dia\\s+)?(\\d{1,2})\\s+(?:de\\s+|of\\s+)?(${monthRe})\\b`)) || s.match(new RegExp(`\\b(${monthRe})\\s+(\\d{1,2})\\b`));
  if (m) {
    const [dn, mn] = /^\d/.test(m[1]) ? [m[1], m[2]] : [m[2], m[1]];
    const mo = VZ_MONTH.findIndex((ns) => ns.includes(mn));
    let iso = vzISO(new Date(base.getFullYear(), mo, Number(dn), 12));
    if (iso > vzAdd(hoje, 60)) iso = vzISO(new Date(base.getFullYear() - 1, mo, Number(dn), 12));
    return iso;
  }
  m = s.match(/\b(?:dia|el dia|on the)\s+(\d{1,2})\b/);
  if (m && Number(m[1]) <= 31) {
    const d = new Date(base.getFullYear(), base.getMonth(), Number(m[1]), 12);
    let iso = vzISO(d);
    if (iso > hoje && !/\b(vai|vou|proxim\w*|marc\w*|marq\w*|agend\w*|will|next|voy|va a)\b/.test(s)) { d.setMonth(d.getMonth() - 1); iso = vzISO(d); }
    return iso;
  }
  for (let i = 0; i < 7; i++) {
    const w = VZ_WEEK[i].find((n) => new RegExp(`\\b${n}(-feira)?\\b`).test(s));
    if (!w) continue;
    const diff = (i - base.getDay() + 7) % 7;
    const future = /\b(que vem|proxim[ao]|next|proximo|que viene)\b/.test(s) || /\b(vai|vou|will|voy|va a)\b/.test(s);
    if (future) return vzAdd(hoje, diff || 7);
    return vzAdd(hoje, diff ? diff - 7 : 0);
  }
  return hoje;
}

/* tipos: [regex, o que vira] (ordem importa; o primeiro que bater vale) */
const VZ_CARE = [
  [/\b(vermifug\w*|vermes|verme|desverminei|deworm\w*|desparasit\w*)\b/, 'Vermífugo'],
  [/\b(antipulgas?|pulgas?|carrapat\w*|pipeta|bravecto|nexgard|simparic|credeli|revolution|flea|fleas|ticks?|garrapat\w*)\b/, 'Antipulgas / carrapatos'],
  [/\b(banho|banhou|banhei|bath|bathed|bano|banamos|banado)\b/, 'Banho'],
  [/\b(tosa|tosou|tosei|tosado|groom\w*|haircut|corte de pelo|peluqueria)\b/, 'Tosa'],
  [/\b(unhas?|unas?|nails?)\b/, 'Unhas'],
  [/\b(dentes|escov\w* (os )?dentes|teeth|dientes)\b/, 'Dentes'],
  [/\b(ouvidos?|orelhas?|ears?|oidos?|orejas?)\b/, 'Ouvidos'],
];
const VZ_EXP_CAT = [
  [/\b(sache|saches|umida|lata|latinha|patê|pate|wet food|humeda)\b/, 'Ração úmida / sachê'],
  [/\b(racao|racoes|comida|food|kibble|pienso|alimento)\b/, 'Ração'],
  [/\b(petiscos?|bifinhos?|snacks?|treats?|premios?|golosinas?)\b/, 'Petiscos'],
  [/\b(areia|litter|arena)\b/, 'Areia'],
  [/\b(tapetes?|pads?|panales?)\b/, 'Tapete higiênico'],
  [/\b(vermifug\w*|antipulgas?|pulgas?|carrapat\w*|bravecto|nexgard|simparic|flea|dewormer)\b/, 'Antipulgas e vermífugos'],
  [/\b(vacinas?|vaccines?|vacunas?)\b/, 'Vacinas'],
  [/\b(exames?|exams?|tests?|examen(es)?|analisis|hemograma|ultrassom|raio x)\b/, 'Exames'],
  [/\b(remedios?|medicamentos?|medicine|meds|medicinas?|antibiotic\w*|comprimidos?|farmacia|pharmacy)\b/, 'Medicamentos'],
  [/\b(veterinari\w*|vet|consulta|clinica|cirurgia|castracao|checkup|check up)\b/, 'Veterinário'],
  [/\b(banho|tosa|bath|grooming|bano|peluqueria|shampoo)\b/, 'Banho, tosa e higiene'],
  [/\b(brinquedos?|coleira|guia|cama|caminha|arranhador|comedouro|bebedouro|toys?|collar|leash|bed|juguetes?)\b/, 'Acessórios e brinquedos'],
  [/\b(plano|convenio|seguro|insurance)\b/, 'Plano de saúde'],
  [/\b(hotel|hospedagem|passeador|dog walker|cuidador|creche|daycare|guarderia)\b/, 'Hospedagem / passeador'],
  [/\b(feno|verduras|hay|heno)\b/, 'Feno e verduras'],
];
const VZ_VAC = [[/\bv ?8\b|\boctupla\b/, 'V8'], [/\bv ?10\b|\bdectupla\b/, 'V10'], [/\bv ?11\b/, 'V11'], [/\bantirrabica|\braiva\b|\brabies\b|\brabia\b/, 'Antirrábica'],
  [/\bgripe|tosse dos canis|kennel cough|bordetella/, 'Gripe canina (tosse dos canis)'], [/\bgiardia\b/, 'Giárdia'], [/\bleishmaniose|leishmania/, 'Leishmaniose'],
  [/\bv ?3\b|\btriplice felina\b/, 'V3 felina'], [/\bv ?4\b|\bquadrupla felina\b/, 'V4 felina'], [/\bv ?5\b|\bquintupla\b/, 'V5 felina'], [/\bfelv\b|\bleucemia felina\b/, 'FeLV']];
const VZ_STOP = new Set(['de', 'do', 'da', 'dos', 'das', 'o', 'a', 'os', 'as', 'um', 'uma', 'the', 'el', 'la', 'los', 'las', 'para', 'pra', 'pro', 'for', 'no', 'na', 'em', 'hoje', 'ontem', 'amanha',
  'today', 'yesterday', 'hoy', 'ayer', 'e', 'y', 'and', 'com', 'with', 'con', 'que', 'ele', 'ela', 'dele', 'dela', 'mg', 'as', 'at', 'a cada', 'cada', 'every', 'de novo', 'again', 'tomou', 'tomar', 'deu', 'dei', 'took', 'gave', 'tomo']);

const VZ_DIARIO = [
  [/\b(vomit\w*|vomited|threw up|vomito|vomitou)\b/, 'vomit', (s) => /\b(3|tres|tres vezes|varias|muitas|three|several)\b/.test(s) ? '3 ou mais' : /\b(2|duas|dos|twice|two)\b/.test(s) ? '2 vezes' : '1 vez'],
  [/\b(diarreia|diarrea|diarrhea)\b/, 'poop', () => 'Diarreia'],
  [/\b(coco|fezes|poop|caca|heces)\b.*\b(mole|soft|blanda)\b/, 'poop', () => 'Mole'],
  [/\b(coco|fezes|poop|caca|heces)\b.*\b(sangue|blood|sangre)\b/, 'poop', () => 'Com sangue'],
  [/\b(coco|fezes|poop)\b.*\b(vermes|worms|gusanos)\b/, 'poop', () => 'Com vermes'],
  [/\b(xixi|urina|pee|pis|orina)\b.*\b(sangue|blood|sangre)\b/, 'pee', () => 'Com sangue'],
  [/\b(nao|no|didn t|didnt|did not)\s+(fez|hizo)?\s*(xixi|pee|pis)\b/, 'pee', () => 'Não fez'],
  [/\b(nao comeu|no comio|didn t eat|didnt eat|did not eat|sem comer|nao quis comer)\b/, 'appetite', () => 'Não comeu'],
  [/\b(comeu pouco|comio poco|ate little|ate a little|comendo pouco)\b/, 'appetite', () => 'Comeu pouco'],
  [/\b(comeu muito|comio mucho|ate a lot)\b/, 'appetite', () => 'Comeu muito'],
  [/\b(comeu bem|comeu normal|comio bien|ate well)\b/, 'appetite', () => 'Normal'],
  [/\b(bebeu muita|bebendo muita|bebio mucha|drank a lot|drinking a lot)\b/, 'water', () => 'Bebeu muito'],
  [/\b(bebeu pouca|bebio poca|drank little)\b/, 'water', () => 'Bebeu pouco'],
  [/\b(triste|sad)\b/, 'mood', () => '😿 Triste'], [/\b(quiet[oa]|apatic[oa]|quiet|lethargic|decaid[oa])\b/, 'mood', () => '😴 Quieto'],
  [/\b(animad[oa]|feliz|happy|playful|alegre|brincalhao)\b/, 'mood', () => '😄 Animado'], [/\b(irritad[oa]|bravo|brava|angry|grumpy|enojad[oa])\b/, 'mood', () => '😾 Irritado'],
  [/\b(doente|parece doente|sick|enferm[oa]|malzinho)\b/, 'mood', () => '🤒 Parece doente'],
];

/* "salvar dados" no fim da frase: salva sem tocar (pt, en, es). Devolve o texto sem o comando. */
const VZ_SAVE_WORDS = [
  'salvar dados', 'salva dados', 'salve dados', 'salvar os dados', 'salvar meus dados', 'pode salvar os dados', 'pode salvar dados', 'gravar dados', 'guardar dados', // pt
  'save data', 'save the data', 'save my data', // en
  'guardar datos', 'guarda datos', 'guarda los datos', 'guardar los datos', 'guardar mis datos', // es
  'enregistrer les données', 'enregistrer les donnees', 'sauvegarder les données', 'enregistre les données', // fr
  'daten speichern', 'speichere daten', 'die daten speichern', // de
  'salva dati', 'salva i dati', 'salvare i dati', // it
  'gegevens opslaan', 'sla gegevens op', 'zapisz dane', 'verileri kaydet', 'simpan data', 'simpen data', 'i-save ang data', 'hifadhi data', 'lưu dữ liệu',
  'сохранить данные', 'сохрани данные', 'зберегти дані', 'збережи дані', 'שמור נתונים', 'احفظ البيانات', 'ذخیره داده‌ها', 'ذخیره داده ها', 'ڈیٹا محفوظ کریں', 'معلومات خوندي کړه',
  'ውሂብ አስቀምጥ', 'डेटा सेव करो', 'डेटा सेव करें', 'डेटा सहेजें', 'डेटा सेव्ह करा', 'डाटा सेभ गर', 'ডেটা সেভ করো', 'ਡਾਟਾ ਸੇਵ ਕਰੋ', 'ડેટા સેવ કરો', 'தரவைச் சேமி',
  'డేటా సేవ్ చేయి', 'ಡೇಟಾ ಉಳಿಸು', 'ഡാറ്റ സേവ് ചെയ്യുക', 'දත්ත සුරකින්න', 'บันทึกข้อมูล', 'ບັນທຶກຂໍ້ມູນ', 'ဒေတာ သိမ်းပါ', 'រក្សាទុកទិន្នន័យ', '데이터 저장', '데이터 저장해',
  'データを保存', 'データ保存', '保存数据', '儲存資料', '保存數據',
];
const vzFold = (t) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').normalize('NFC');
function vzSaveCmd(texto) {
  let t = String(texto || '').trim().normalize('NFC');
  const core = t.replace(/[\s.,;:!?。！？、…-]+$/u, '');
  const f = vzFold(core);
  for (const w of VZ_SAVE_WORDS.map(vzFold).sort((a, b) => b.length - a.length)) {
    if (!f.endsWith(w)) continue;
    const before = f.slice(0, f.length - w.length);
    if (before && !/[\s,.;:!?、。，-]$/u.test(before) && /[a-z\u00c0-\u024f\u0400-\u04ff]$/i.test(before)) continue; // "xsalvar dados" não conta
    // tira o comando (e um "e"/"and"/"y"/"então" antes dele)
    let rest = core.slice(0, core.length - (f.length - before.length)).replace(/[\s,.;:!?、。，-]+$/u, '');
    rest = rest.replace(/\s+(e|and|y|then|então|entao|et|und|i)$/i, '');
    return { text: rest.trim(), save: true };
  }
  return { text: t, save: false };
}

/**
 * Entende uma frase. pets = [{id, name, nick, species}], extra = {meds: [nomes], hoje: 'AAAA-MM-DD'}
 * Devolve { type, petIds, date, fields, diario, heard, summary[] }.
 */
function vozEntender(texto, pets, extra = {}) {
  const hoje = extra.hoje || (typeof today === 'function' ? today() : vzISO(new Date()));
  const cmd = vzSaveCmd(texto);
  texto = cmd.text;
  let s = vzWordsToNum(vzNorm(texto)).replace(/\bv (\d{1,2})\b/g, 'v$1').replace(/\b(\d+) (horas?|hours?|quilos?|kilos?|kg) (?:e|y|and a) (?:meia|meio|media|half)\b/g, '$1.5 $2').replace(/\b(\d+) e meio\b/g, '$1.5').replace(/\b(\d+) e meia\b/g, '$1.5');
  const out = { type: null, petIds: [], date: vzDate(s, hoje), fields: {}, diario: null, heard: texto, autoSave: cmd.save };

  // --- pets (nome, apelidos; tolera 1 letra trocada em nomes longos)
  const words = s.split(' ');
  for (const p of pets) {
    const names = [p.name, ...String(p.nick || '').split(/[,;/]/)].map(vzNorm).filter((n) => n.length >= 2);
    const hit = names.some((n) => new RegExp(`(^| )${n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}( |$)`).test(s)
      || (!n.includes(' ') && n.length >= 6 && words.some((w) => w[0] === n[0] && w.length >= 5 && vzLev(w, n) <= 1)));
    if (hit) out.petIds.push(p.id);
  }
  const SPG = { Gato: /\b(gatos|gatas|gatinhos|cats|kitties)\b/, Cachorro: /\b(cachorros|caes|cachorras|dogs|perros|perritos)\b/ };
  for (const [sp, re] of Object.entries(SPG)) if (re.test(s)) pets.filter((p) => p.species === sp).forEach((p) => out.petIds.includes(p.id) || out.petIds.push(p.id));
  if (!out.petIds.length && /\b(todos os pets|todos eles|todos|everyone|all (the )?pets|all of them|todas las mascotas)\b/.test(s)) out.petIds = pets.map((p) => p.id);

  // --- valor em dinheiro
  let cost = null;
  let m = s.match(/(?:r\$|us\$|\$|€|£)\s*(\d[\d.,]*)/) || s.match(/(\d[\d.,]*)\s*(?:reais|real|rs|dolares|dollars?|bucks|euros?|pesos|soles|libras|pounds)\b/);
  if (m) {
    cost = vzNumber(m[1].replace(/[.,]$/, ''));
    const c = s.match(/\b(?:e|y|and)\s+(\d{1,2})\s*(?:centavos|cents|centimos)\b/);
    if (c && Number.isInteger(cost)) cost += Number(c[1]) / 100;
  }
  const spentVerb = /\b(gastei|gastamos|paguei|pagamos|comprei|compramos|custou|custaram|spent|paid|bought|cost|gaste|pague|compre|costo)\b/.test(s);
  if (cost == null && spentVerb) {
    // "gastei 120 de ração": número solto, que não seja peso, data, parcelas nem hora
    const n = s.replace(/\b\d{1,2}\s*[/-]\s*\d{1,2}([/-]\d{2,4})?\b/g, ' ').match(/(?:^| )(\d[\d.,]*)(?!\s*(?:kg|quilos?|kilos?|g|gramas?|x|vezes|parcelas|cuotas|h|horas|min|minutos|dias|de (?:janeiro|fevereiro|marco|abril|maio|junho|julho|agosto|setembro|outubro|novembro|dezembro)))(?= |$)/);
    if (n && !/\b(dia|as|at|a las)\s*$/.test(s.slice(0, n.index + 1))) cost = vzNumber(n[1].replace(/[.,]$/, ''));
  }

  // --- tipo
  const care = VZ_CARE.find(([re]) => re.test(s));
  const vac = /\b(vacin\w*|vaccin\w*|vacun\w*|reforco|booster)\b/.test(s) || VZ_VAC.some(([re]) => re.test(s));
  const weight = s.match(/(\d+(?:[.,]\d+)?)\s*(kg|quilos?|kilos?|kilogramas?|g|gramas?|grams?|gramos?|lbs?|libras?|pounds?)\b/);
  const isWeight = weight && /\b(pes\w*|weigh\w*|kg|quilos?|kilos?|balanca|bascula|scale)\b/.test(s) && !spentVerb && cost == null;
  const med = /\b(remedios?|medicamentos?|medicacao|medicine|medication|medicina|comprimidos?|pills?|pastillas?|antibiotic\w*|xarope|gotas|capsulas?|insulina|tablets?|jarabe)\b/.test(s)
    || (extra.meds || []).some((n) => n && new RegExp(`\\b${vzNorm(n).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`).test(s));
  const walk = s.match(/\b(passe\w*|caminh\w*|walk\w*|pase\w*|dormiu|dormindo|slept|nap|durmio|siesta|brinc\w*|played|jugo|jugando|trein\w*|train\w*|entren\w*)\b/);
  const health = s.match(/\b(consulta|veterinari\w*|vet|check ?up|exames?|exams?|examen|hemograma|ultrassom|raio x|cirurgia|surgery|cirugia|retorno)\b/);
  const SYMPT = [[/\b(tosse|tossindo|tossiu|cough\w*|tos)\b/, 'Tosse'], [/\b(espirr\w*|sneez\w*|estornud\w*)\b/, 'Espirros'], [/\b(cocei?r\w*|se coca|itch\w*|picazon|rascando)\b/, 'Coceira'],
    [/\b(manca\w*|mancou|limp\w*|cojea\w*)\b/, 'Mancando'], [/\b(febre|fever|fiebre)\b/, 'Febre'], [/\b(ferida|machucad\w*|wound|herida)\b/, 'Ferida'], [/\b(queda de pelo|caindo pelo|perdendo pelo)\b/, 'Queda de pelo'],
    [/\b(convuls\w*|seizure)\b/, 'Convulsão'], [/\b(olho|olhos|eye|eyes|ojo)\b.*\b(vermelh\w*|remel\w*|lacrimej\w*|red|rojo)\b/, 'Olho irritado']];
  const sympt = SYMPT.find(([re]) => re.test(s));
  const diario = {};
  for (const [re, k, fn] of VZ_DIARIO) if (!diario[k] && re.test(s)) diario[k] = fn(s);
  const future = out.date > hoje;

  if (spentVerb || (cost != null && !care && !vac && !med && !health)) {
    out.type = 'despesa';
    // categoria: a que aparece primeiro na frase (sachê/úmida ganha de ração)
    const cat = VZ_EXP_CAT[0][0].test(s) ? VZ_EXP_CAT[0] : VZ_EXP_CAT.map((c) => [c, s.search(c[0])]).filter((x) => x[1] >= 0).sort((a, b) => a[1] - b[1]).map((x) => x[0])[0];
    out.fields.category = cat ? cat[1] : 'Outros';
    if (cost != null) out.fields.cost = cost;
    if (extra.brands) { const b = extra.brands.find((x) => x && new RegExp(`\\b${vzNorm(x).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`).test(s)); if (b) out.fields.brand = b; }
    if (extra.shops) { const b = extra.shops.find((x) => x && new RegExp(`\\b${vzNorm(x).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`).test(s)); if (b) out.fields.shop = b; }
    const inst = s.match(/\b(\d{1,2})\s*(?:x|vezes|parcelas|installments|cuotas)\b/);
    if (inst && Number(inst[1]) > 1 && Number(inst[1]) <= 24) out.fields.installments = Number(inst[1]);
  } else if (isWeight) {
    out.type = 'peso';
    let v = vzNumber(weight[1]);
    const u = weight[2];
    const g = s.match(/\b(?:kg|quilos?|kilos?)\s+e\s+(\d{1,3})\s*(?:g|gramas?)\b/);
    if (/^(g|gram)/.test(u)) { out.fields.kg = v / 1000; out.fields.wunit = 'g'; }
    else if (/^(lb|libra|pound)/.test(u)) { out.fields.kg = Math.round(v * 453.592) / 1000; out.fields.wunit = 'kg'; }
    else { out.fields.kg = v + (g ? Number(g[1]) / 1000 : 0); out.fields.wunit = 'kg'; }
  } else if (vac) {
    out.type = 'vacina';
    const vn = VZ_VAC.find(([re]) => re.test(s));
    if (vn) out.fields.name = vn[1];
  } else if (care) {
    out.type = 'cuidado'; out.fields.kind = care[1];
    const prod = s.match(/\b(bravecto|nexgard|simparic|credeli|revolution|drontal|milbemax|endogard|vermivet|frontline|advocate|seresto)\b/);
    if (prod) out.fields.name = prod[1][0].toUpperCase() + prod[1].slice(1);
  } else if (med) {
    out.type = 'remedio';
    const known = (extra.meds || []).find((n) => n && new RegExp(`\\b${vzNorm(n).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`).test(s));
    if (known) out.fields.name = known;
    else {
      const k = s.match(/\b(?:remedio|medicamento|medicacao|medicine|medication|medicina|antibiotico|antibiotic)\s+(.+)$/);
      if (k) {
        const name = k[1].split(' ').filter((w) => !VZ_STOP.has(w) && !/^\d/.test(w) && !pets.some((p) => vzNorm(p.name) === w)).slice(0, 2).join(' ');
        if (name) out.fields.name = name.replace(/\b\w/g, (c) => c.toUpperCase());
      }
    }
    const fq = s.match(/\b(?:de|a cada|every|cada)\s+(\d{1,2})\s*(?:em \d+ )?\s*(?:h|horas|hours)\b/);
    if (fq) out.fields.freq = `a cada ${fq[1]} h`;
    const days = s.match(/\b(?:por|durante|for)\s+(\d{1,3})\s*(?:dias|days)\b/);
    if (days) out.fields.days = Number(days[1]);
    const dose = s.match(/\b(\d+(?:[.,]\d+)?)\s*(mg|ml|gotas|comprimidos?|drops|tablets?)\b/);
    if (dose) out.fields.dose = `${dose[1]} ${dose[2]}`;
  } else if (health) {
    out.type = 'saude';
    out.fields.kind = /\b(exame|exames|exam|exams|examen|hemograma|ultrassom|raio x)\b/.test(s) ? 'Exame' : /\b(cirurgia|surgery|cirugia)\b/.test(s) ? 'Cirurgia' : 'Consulta';
    out.fields.name = out.fields.kind === 'Consulta' ? (/\bretorno\b/.test(s) ? 'Retorno' : 'Consulta') : '';
  } else if (sympt && !Object.keys(diario).length) {
    out.type = 'saude'; out.fields.kind = 'Sintoma'; out.fields.name = sympt[1];
  } else if (walk && !Object.keys(diario).length) {
    out.type = 'atividade';
    const w = walk[1];
    out.fields.kind = /^(dorm|slept|nap|durm|siest)/.test(w) ? 'Sono' : /^(brinc|play|jug)/.test(w) ? 'Brincadeira' : /^(trein|train|entren)/.test(w) ? 'Treino' : 'Passeio';
    let min = null;
    const mm = s.match(/(\d+(?:[.,]\d+)?)\s*(min|minutos?|minutes?|mins?)\b/), hh = s.match(/(\d+(?:[.,]\d+)?)\s*(h|horas?|hours?|hrs?)\b/);
    if (hh && !/\b(as|at|a las)\s+\d+\s*(h|horas)\b/.test(s)) min = Math.round(vzNumber(hh[1]) * 60);
    if (mm) min = (min || 0) + Math.round(vzNumber(mm[1]));
    if (/\bmeia hora|media hora|half an hour\b/.test(s)) min = (min || 0) + 30;
    if (min) out.fields.min = min;
  } else if (Object.keys(diario).length) {
    out.type = 'diario'; out.diario = diario;
  }
  if (cost != null && out.type && out.type !== 'despesa') out.fields.cost = cost;

  // hora ("às 15h", "at 3 pm", "a las 10")
  const tm = s.match(/\b(?:as|at|a las|a la)\s+(\d{1,2})(?:[:h ](\d{2}))?\s*(h|horas|pm|am|da tarde|da noite|de la tarde|de la noche)?\b/);
  if (tm && Number(tm[1]) <= 23) {
    let h = Number(tm[1]);
    if (/pm|tarde|noite|noche/.test(tm[3] || '') && h < 12) h += 12;
    out.fields.time = `${String(h).padStart(2, '0')}:${tm[2] || '00'}`;
  }

  // vacina, consulta, cuidado ou remédio no futuro: vira compromisso na agenda
  if (future && ['vacina', 'saude', 'cuidado', 'remedio', null].includes(out.type) && (out.type || /\b(vai|vou|marc\w*|marq\w*|agend\w*|will|appointment|cita)\b/.test(s))) {
    const T = { vacina: 'Vacina' + (out.fields.name ? ' ' + out.fields.name : ''), saude: out.fields.kind || 'Consulta', cuidado: out.fields.kind, remedio: 'Remédio' + (out.fields.name ? ' ' + out.fields.name : '') };
    out.fields = { name: T[out.type] || 'Compromisso', time: out.fields.time };
    out.type = 'evento';
  }
  if (!out.type) { out.type = 'nota'; out.fields.notes = String(texto).trim(); }
  if (out.type !== 'nota' && out.type !== 'diario') out.fields.notes = '';
  if (out.type === 'diario') out.fields.notes = String(texto).trim();
  return out;
}

/* ================= Tela ================= */
const VZ_REC = window.SpeechRecognition || window.webkitSpeechRecognition;
const VZ_MIC = '<svg class="phi" viewBox="0 0 256 256" fill="currentColor" aria-hidden="true"><path d="M168,64v64a40,40,0,0,1-80,0V64a40,40,0,0,1,80,0Z" opacity="0.2"/><path d="M128,176a48.05,48.05,0,0,0,48-48V64a48,48,0,0,0-96,0v64A48.05,48.05,0,0,0,128,176ZM96,64a32,32,0,0,1,64,0v64a32,32,0,0,1-64,0Zm40,143.6V232a8,8,0,0,1-16,0V207.6A80.11,80.11,0,0,1,48,128a8,8,0,0,1,16,0,64,64,0,0,0,128,0,8,8,0,0,1,16,0A80.11,80.11,0,0,1,136,207.6Z"/></svg>';
let vzActive = null;

function vzExamples() {
  const ps = state.pets, b = vzBase();
  const dog = ps.find((p) => p.species === 'Cachorro') || ps[0], cat = ps.find((p) => p.species === 'Gato') || ps[1] || ps[0];
  const cat2 = ps.filter((p) => p !== cat && p !== dog)[1] || ps.find((p) => p !== cat && p !== dog) || cat;
  const n1 = cat ? cat.name : 'Mel', n2 = dog ? dog.name : 'Thor', n3 = cat2 ? cat2.name : n1;
  if (b === 'es') return [`${n1} tomó el desparasitante hoy`, `Gasté 120 en comida para ${n2}`, `${n2} pesa 12,5 kg`, `${n3} vomitó dos veces ayer`];
  if (b === 'pt') return [`${n1} tomou o vermífugo hoje`, `Gastei 120 reais de ração para ${dog && dog.sex === 'Macho' ? 'o' : 'a'} ${n2}`, `${n2} pesou 12,5 kg`, `${n3} vomitou duas vezes ontem`];
  return [`${n1} took the dewormer today`, `I spent 120 on food for ${n2}`, `${n2} weighs 12.5 kg`, `${n3} vomited twice yesterday`];
}

function vzStop() { if (vzActive) { try { vzActive.abort(); } catch (e) {} vzActive = null; } }

function openVoz(ctx = {}) {
  vzStop();
  const ok = !!VZ_REC;
  openModal({
    title: '🎤 ' + vt('Registrar falando'),
    saveLabel: vt('Entender e conferir'),
    body: `${vzParserLang() ? '' : `<p class="vz-note">${esc(vt('Por enquanto o registro por voz entende frases em português, inglês e espanhol. Em outros idiomas, a frase fica como observação.'))}</p>`}
      <p class="small muted" style="margin-top:0">${esc(vt('Fale uma frase como:'))}</p>
      <ul class="vz-ex small" data-noi18n>${vzExamples().map((e) => `<li>“${esc(e)}”</li>`).join('')}</ul>
      <p class="small vz-tip">💾 ${esc(vt('Dica: termine a frase com “salvar dados” para salvar sem tocar.'))}</p>
      ${ok ? `<div class="vz-mic-wrap"><button type="button" class="vz-mic" id="vzMic" aria-pressed="false" aria-label="${esc(vt('Toque e fale'))}">${VZ_MIC}</button>
        <div class="vz-mic-l" id="vzMicL" aria-hidden="true">${esc(vt('Toque e fale'))}</div></div>`
        : `<p class="vz-note">${esc(vt('Este navegador não transforma voz em texto aqui. Use o microfone do teclado (🎤) para ditar, ou escreva.'))}</p>`}
      <div class="field"><label for="vzText">${esc(ok ? vt('O que você disse (pode corrigir)') : vt('Fale ou escreva o que aconteceu'))}</label>
        <textarea id="vzText" name="vzText" rows="2" autocomplete="off" placeholder="${esc(vt('Fale ou escreva o que aconteceu'))}"></textarea></div>
      <div id="vzStatus" class="small vz-status" role="status" aria-live="polite"></div>
      <p class="small muted" style="margin-bottom:0">${esc(vt('A voz vira texto pelo serviço de voz do navegador (Google ou Apple).'))}</p>`,
    onOpen: () => {
      const ta = $('#vzText'), st = $('#vzStatus'), mic = $('#vzMic');
      $('#modalCancel').addEventListener('click', vzStop, { once: true });
      if (!ok) { ta.focus(); return; }
      const setOn = (on) => {
        mic.classList.toggle('on', on); mic.setAttribute('aria-pressed', on ? 'true' : 'false');
        $('#vzMicL').textContent = vt(on ? 'Ouvindo… pode falar' : 'Toque e fale');
      };
      const start = () => {
        vzStop();
        const r = new VZ_REC();
        r.lang = vzLang(); r.interimResults = true; r.continuous = false; r.maxAlternatives = 1;
        let finalTxt = '', failed = false;
        r.onstart = () => { setOn(true); st.textContent = ''; };
        r.onresult = (e) => {
          let interim = '';
          for (let i = e.resultIndex; i < e.results.length; i++) {
            if (e.results[i].isFinal) finalTxt += e.results[i][0].transcript; else interim += e.results[i][0].transcript;
          }
          ta.value = (finalTxt + ' ' + interim).trim();
        };
        r.onerror = (e) => {
          failed = true;
          st.textContent = e.error === 'aborted' ? '' : vt(e.error === 'no-speech' ? 'Não ouvi nada. Toque no microfone e fale de novo.'
            : e.error === 'not-allowed' || e.error === 'service-not-allowed' ? 'O microfone está bloqueado. Libere o microfone nas configurações do navegador ou use o microfone do teclado.'
              : 'Não consegui usar o microfone. Escreva a frase ou use o microfone do teclado.');
        };
        r.onend = () => {
          setOn(false); vzActive = null;
          const txt = ta.value.trim();
          if (!failed && txt && modal.open && $('#vzText') === ta) {
            st.textContent = vt('Você disse:') + ' “' + txt + '”';
            // segue sozinho para o formulário (menos toques); lá dá para conferir e corrigir tudo
            setTimeout(() => { if (modal.open && $('#vzText') === ta && !vzActive) { modal.close(); vozAplicar(ta.value, ctx); } }, 900);
          }
        };
        vzActive = r;
        try { r.start(); } catch (e) { st.textContent = vt('Não consegui usar o microfone. Escreva a frase ou use o microfone do teclado.'); }
      };
      mic.onclick = () => (vzActive ? vzActive.stop() : start());
      ta.addEventListener('input', () => vzActive && vzStop());
      start();
    },
    onSave: (fd) => {
      const t = (fd.get('vzText') || '').trim();
      if (!t) { toast(vt('Fale ou escreva o que aconteceu')); return false; }
      vzStop(); modal.close(); vozAplicar(t, ctx); return false;
    },
  });
}
modal.addEventListener('close', () => vzStop());

function vzSummary(r) {
  const names = r.petIds.map((id) => petById(id)?.name).filter(Boolean);
  const T = r.type === 'diario' ? { icon: '📓', label: 'Diário' } : TYPES[r.type] || {};
  const icon = (typeof KIND_ICON !== 'undefined' && KIND_ICON[r.fields.kind]) || (r.type === 'despesa' && typeof EXP_CATS !== 'undefined' && EXP_CATS[r.fields.category]) || T.icon || '';
  let what = r.type === 'peso' && r.fields.kg ? wTxt(r.fields.kg, petById(r.petIds[0])) : r.type === 'atividade' && r.fields.min ? `${r.fields.kind} ${fmtMin(r.fields.min)}` : r.fields.kind && r.fields.name && r.type === 'saude' ? `${r.fields.kind}: ${r.fields.name}` : r.fields.kind || r.fields.category || r.fields.name || T.label || '';
  if (r.type === 'diario' && r.diario && typeof DI_LABEL !== 'undefined') what = Object.entries(r.diario).map(([k, v]) => `${DI_LABEL[k].replace(/^\S+\s/, '')}: ${v}`).join(', ');
  if (r.type === 'evento' && r.fields.time) what += ' ' + r.fields.time;
  const d = r.date === today() ? vt('hoje') : r.date === addDays(today(), -1) ? vt('ontem') : fmtD(r.date);
  return [icon ? icon + ' ' + what : what, names.join(', '), d, r.fields.cost != null ? vt('R$') + ' ' + (r.fields.cost.toLocaleString ? r.fields.cost.toLocaleString(window.APP_LOCALE || 'pt-BR', { maximumFractionDigits: 2 }) : r.fields.cost) : ''].filter(Boolean).join(' · ');
}

function vozAplicar(texto, ctx = {}) {
  const r = vozEntender(texto, state.pets, {
    meds: [...new Set(state.records.filter((x) => x.type === 'remedio' && x.name).map((x) => x.name))],
    brands: typeof knownBrands === 'function' ? knownBrands() : [], shops: typeof knownShops === 'function' ? knownShops() : [],
  });
  if (!r.petIds.length && ctx.petId) r.petIds = [ctx.petId];
  if (!r.petIds.length && state.pets.length === 1) r.petIds = [state.pets[0].id];
  if (!r.petIds.length && state.pets.length > 1 && r.type !== 'despesa') {
    // não deu para saber o pet: pergunta com botões grandes e segue
    return openModal({
      title: vt('Para qual pet?'),
      body: `<p class="small muted" style="margin-top:0">${esc(vt('Você disse:'))} “${esc(r.heard)}”</p>
        <div class="list">${state.pets.map((p) => `<button type="button" class="card pet-card" data-vzp="${p.id}">${avatarHTML(p)}<div class="name">${esc(p.name)}</div></button>`).join('')}</div>`,
      onOpen: () => document.querySelectorAll('[data-vzp]').forEach((b) => (b.onclick = () => { modal.close(); vzOpenForm(r, [b.dataset.vzp], r.heard); })),
    });
  }
  vzOpenForm(r, r.petIds, r.heard);
}

function vzOpenForm(r, petIds, texto) {
  r.petIds = petIds;
  const multi = petIds.length > 1;
  if (r.type === 'diario') {
    openDiario(petIds[0]);
    const body = $('#modalBody');
    petIds.forEach((id) => { const b = body.querySelector(`input[name="pets"][value="${id}"]`); if (b) { b.checked = true; b.parentElement.classList.add('active'); } });
    for (const [k, v] of Object.entries(r.diario || {})) {
      body.querySelectorAll(`input[name="${k}"]`).forEach((o) => { o.checked = o.value === v; o.dataset.was = o.checked ? '1' : ''; o.parentElement.classList.toggle('active', o.checked); });
    }
    const d = body.querySelector('#f_date'); if (d) d.value = r.date;
    const n = body.querySelector('#f_notes'); if (n) n.value = r.fields.notes || '';
  } else {
    // só passa os campos que esse tipo de registro tem (senão iriam junto para o registro salvo)
    const keys = new Set((TYPES[r.type]?.fields || []).map((f) => f.k));
    const rec = { type: r.type };
    for (const [k, v] of Object.entries({ date: r.date, ...r.fields })) if (keys.has(k) && v != null && v !== '') rec[k] = v;
    if (multi) rec.petIds = petIds; else rec.petId = petIds[0] || null;
    if (r.type === 'despesa' && !petIds.length) delete rec.petId;
    window.vzNoTimerAsk = true;
    try { openRecordForm(rec); } finally { window.vzNoTimerAsk = false; }
    // a próxima data sugerida (vermífugo +90 dias etc.) é calculada a partir da data falada
    const fd = $('#f_date'); if (fd) fd.dispatchEvent(new Event('change'));
  }
  vzBanner(r, texto);
  if (r.autoSave) vzAutoSave(r);
}

/* Salvar por fala: só salva sozinho se o tipo foi entendido e nada obrigatório ficou vazio */
function vzAutoSave(r) {
  const form = $('#modalForm'), msg = $('#vzMsg');
  const warn = (t) => { if (msg) { msg.textContent = t; msg.classList.add('warn'); } const b = $('.vz-banner'); if (b) b.focus(); };
  if (r.type === 'nota') return warn(`${vt('Não salvei sozinho.')} ${vt('Não entendi o tipo de registro. Deixei como observação.')}`);
  const missing = [...form.querySelectorAll('#modalBody :invalid')].filter((e) => e.name)
    .map((e) => (form.querySelector(`label[for="${e.id}"]`)?.textContent || e.name).trim());
  if (missing.length) return warn(`${vt('Não salvei sozinho.')} ${vt('Falta preencher:')} ${[...new Set(missing)].join(', ')}. ${vt('Confira os campos e toque em Salvar.')}`);
  const summary = vzSummary(r);
  form.requestSubmit();
  // o salvar do app é assíncrono: quando a janela fecha, deu certo; se continuar aberta, o app recusou (e já avisou o motivo)
  let n = 0;
  const check = () => {
    if (!modal.open || !$('#vzMsg')) { toast(`🎤 ${vt('Salvo por voz:')} ${summary}`); return; }
    if (++n < 15) return setTimeout(check, 200);
    warn(`${vt('Não salvei sozinho.')} ${vt('Confira os campos e toque em Salvar.')}`);
  };
  setTimeout(check, 200);
}

function vzBanner(r, texto) {
  const body = $('#modalBody');
  if (!body) return;
  const el = document.createElement('div');
  el.className = 'vz-banner';
  el.setAttribute('role', 'status');
  el.innerHTML = `<div><b>🎤 ${esc(vt('Entendi:'))}</b> ${esc(vzSummary(r))}</div>
    <div class="small muted">${esc(vt('Você disse:'))} “${esc(texto)}”</div>
    <div class="small" id="vzMsg">${esc(vt(r.type === 'nota' ? 'Não entendi o tipo de registro. Deixei como observação.' : 'Confira os campos e toque em Salvar.'))}</div>
    <button type="button" class="btn sm" id="vzAgain">${VZ_MIC} ${esc(vt('Falar de novo'))}</button>`;
  body.prepend(el);
  $('#vzAgain').onclick = () => { modal.close(); openVoz({ petId: r.petIds.length === 1 ? r.petIds[0] : null }); };
  // leitor de tela: começa pelo resumo do que foi entendido
  el.tabIndex = -1; setTimeout(() => el.focus(), 50);
}

/* ---------------- botões de entrada ---------------- */
// 1) microfone no topo, em todas as telas
(function vzTopButton() {
  const sb = $('#searchBtn');
  if (!sb || $('#vozBtn')) return;
  const b = document.createElement('button');
  b.className = 'icon-btn'; b.id = 'vozBtn'; b.innerHTML = VZ_MIC;
  b.setAttribute('aria-label', vt('Registrar falando')); b.title = vt('Registrar falando');
  b.onclick = () => { const m = location.hash.match(/^#pet\/([^/]+)/); openVoz({ petId: m ? m[1] : null }); };
  sb.parentNode.insertBefore(b, sb);
})();
// 2) "O que você quer registrar?" ganha o botão Falar no topo
if (typeof quickAdd === 'function') {
  const origQuick = quickAdd;
  quickAdd = function (petId) {
    origQuick(petId);
    const body = $('#modalBody');
    if (!body || $('#vzQuick')) return;
    const b = document.createElement('button');
    b.type = 'button'; b.id = 'vzQuick'; b.className = 'btn primary vz-quick';
    b.innerHTML = `${VZ_MIC} ${esc(vt('Registrar falando'))}`;
    b.onclick = () => { modal.close(); openVoz({ petId }); };
    body.prepend(b);
  };
}
