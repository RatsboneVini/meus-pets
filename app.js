/* Meus Pets — app web instalável (PWA), dados salvos só no aparelho (IndexedDB). */
'use strict';

/* ---------------- Armazenamento (IndexedDB) ---------------- */
const DB_NAME = 'meus-pets';
let dbPromise;
function openDB() {
  if (!dbPromise) {
    dbPromise = new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        db.createObjectStore('kv');
        db.createObjectStore('files');
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }
  return dbPromise;
}
async function idb(store, mode, fn) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(store, mode);
    const r = fn(tx.objectStore(store));
    tx.oncomplete = () => resolve(r && 'result' in r ? r.result : undefined);
    tx.onerror = () => reject(tx.error);
  });
}
const kvGet = (k) => idb('kv', 'readonly', (s) => s.get(k));
const kvSet = (k, v) => idb('kv', 'readwrite', (s) => s.put(v, k));
const fileGet = (k) => idb('files', 'readonly', (s) => s.get(k));
const fileSet = (k, v) => idb('files', 'readwrite', (s) => s.put(v, k));
const fileDel = (k) => idb('files', 'readwrite', (s) => s.delete(k));
const fileKeys = () => idb('files', 'readonly', (s) => s.getAllKeys());

let state = { pets: [], records: [], contacts: [], stock: [], settings: {} };
async function load() {
  const s = await kvGet('state');
  if (s) state = Object.assign({ pets: [], records: [], contacts: [], stock: [], settings: {} }, s);
}
/* Só uma janela/aba do app por vez salva os dados: se abrir em outra, esta para e avisa (senão uma apagaria o que a outra salvou) */
let tabInactive = false;
const TAB_ID = Math.random().toString(36).slice(2);
const tabChan = typeof BroadcastChannel === 'function' ? new BroadcastChannel('meus-pets-tab') : null;
function deactivateTab() {
  if (tabInactive) return; tabInactive = true;
  try { document.querySelectorAll('dialog[open]').forEach((d) => d.close()); } catch {}
  const o = document.createElement('div'); o.className = 'tab-lock';
  o.innerHTML = `<div class="tab-lock-box"><div style="font-size:2rem">🐾</div><h3>O app foi aberto em outra janela</h3>
    <p>Para não misturar as informações, ele fica ativo em uma janela só.</p><button class="btn primary" type="button">Usar nesta janela</button></div>`;
  o.querySelector('button').onclick = () => location.reload();
  document.body.appendChild(o);
}
if (tabChan) {
  tabChan.onmessage = (e) => { if (e.data?.hello && e.data.hello !== TAB_ID) deactivateTab(); };
  tabChan.postMessage({ hello: TAB_ID });
}
async function save() {
  if (tabInactive) return;
  driveSchedule();
  await kvSet('state', state);
}

/* ---------------- Utilidades ---------------- */
const $ = (sel, el = document) => el.querySelector(sel);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const pad = (n) => String(n).padStart(2, '0');
const toISO = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const today = () => toISO(new Date());
const parseD = (s) => { if (!s) return null; const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const fmtD = (s) => { const d = parseD(s); return d ? d.toLocaleDateString(LOC()) : ''; };
const addDays = (s, n) => { const d = parseD(s); d.setDate(d.getDate() + n); return toISO(d); };
const diffDays = (a, b) => Math.round((parseD(a) - parseD(b)) / 86400000);
const LOC = () => window.APP_LOCALE || 'pt-BR';
const wdNarrow = (d) => (LOC() === 'pt-BR' ? 'DSTQQSS'[d.getDay()] : d.toLocaleDateString(LOC(), { weekday: 'narrow' }));
const money = (v) => (Number(v) || 0).toLocaleString(LOC(), { style: 'currency', currency: window.APP_CURRENCY || 'BRL' });
/* Número digitado do jeito brasileiro: "1.250,50", "R$ 1.250", "4,5". Em valores (money), "1.250" é mil duzentos e cinquenta. */
const num = (v, money) => {
  if (v === '' || v == null) return null;
  if (typeof v === 'number') return v;
  let t = String(v).replace(/[^\d.,-]/g, '');
  if (t === '') return null;
  // com ponto e vírgula, o último é o separador decimal ("1.250,50" ou "1,250.50")
  if (t.includes(',') && t.includes('.')) t = t.lastIndexOf(',') > t.lastIndexOf('.') ? t.replace(/\./g, '').replace(',', '.') : t.replace(/,/g, '');
  else if (t.includes(',')) t = /^-?\d{1,3}(,\d{3})+$/.test(t) && (0.5).toLocaleString(LOC()).includes('.') ? t.replace(/,/g, '') : t.replace(',', '.');
  else if (money && /^-?\d{1,3}(\.\d{3})+$/.test(t) && !(0.5).toLocaleString(LOC()).includes('.')) t = t.replace(/\./g, '');
  return Number(t);
};

function age(birth) {
  if (!birth) return '';
  const b = parseD(birth), n = new Date();
  let months = (n.getFullYear() - b.getFullYear()) * 12 + (n.getMonth() - b.getMonth());
  if (n.getDate() < b.getDate()) months--;
  if (months < 0) return '';
  const y = Math.floor(months / 12), m = months % 12;
  if (y === 0) return m <= 0 ? 'menos de 1 mês' : `${m} ${m === 1 ? 'mês' : 'meses'}`;
  return `${y} ${y === 1 ? 'ano' : 'anos'}` + (m ? ` e ${m} ${m === 1 ? 'mês' : 'meses'}` : '');
}
function relDays(s) {
  const d = diffDays(s, today());
  if (d === 0) return 'hoje';
  if (d === 1) return 'amanhã';
  if (d === -1) return 'ontem';
  return d > 0 ? `em ${d} dias` : `há ${-d} dias`;
}
function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toast.h);
  toast.h = setTimeout(() => t.classList.remove('show'), 1800);
}

/* ---------------- Tipos de registro ---------------- */
const SPECIES = { Cachorro: '🐶', Gato: '🐱', Ave: '🐦', Coelho: '🐰', Roedor: '🐹', Peixe: '🐟', Réptil: '🦎', Tartaruga: '🐢', Outro: '🐾' };
/* Espécies do tutor: escolhidas na boas-vindas/Ajustes (settings.species + settings.otherSpecies, escritas em "Outro") e as dos pets cadastrados */
const SP_PLURAL = { Cachorro: 'os cães', Gato: 'os gatos', Ave: 'as aves', Coelho: 'os coelhos', Roedor: 'os roedores', Peixe: 'os peixes', Réptil: 'os répteis', Tartaruga: 'as tartarugas' };
function spPlural(s) {
  if (SP_PLURAL[s]) return SP_PLURAL[s];
  const l = String(s).trim().toLowerCase();
  const pl = /ão$/.test(l) ? l.replace(/ão$/, 'ões') : /[aeiouáéíóú]$/.test(l) ? l + 's' : /[rsz]$/.test(l) ? l + 'es' : /l$/.test(l) ? l.replace(/l$/, 'is') : /m$/.test(l) ? l.replace(/m$/, 'ns') : l + 's';
  return (/a$/.test(l) ? 'as ' : 'os ') + pl;
}
const otherSpecies = () => (state.settings.otherSpecies || []).filter(Boolean);
function knownSpecies() {
  const order = Object.keys(SPECIES);
  const set = new Set([...(state.settings.species || []).filter((x) => x !== 'Outro'), ...otherSpecies(), ...state.pets.map((p) => p.species).filter(Boolean)]);
  return [...set].sort((a, b) => ((order.indexOf(a) + 1) || 90) - ((order.indexOf(b) + 1) || 90));
}
/* Sem nenhuma informação (app novo, sem escolha) mostra tudo */
const hasSp = (...l) => { const k = knownSpecies(); return !k.length || l.some((x) => k.includes(x)); };
const onlySp = (x) => knownSpecies().includes(x);
/* Peso: guardado sempre em kg; cada pet mostra na unidade escolhida (g para bichos pequenos) */
const wUnitOf = (p) => p?.wUnit || (['Roedor', 'Ave', 'Peixe'].includes(p?.species) ? 'g' : 'kg');
const wNum = (kg, u) => (u === 'g' ? Math.round(Number(kg) * 1000) : Math.round(Number(kg) * 1000) / 1000);
function wTxt(kg, p, signed) {
  const n = Number(kg); if (kg == null || kg === '' || !isFinite(n)) return '';
  const u = wUnitOf(p), v = wNum(n, u);
  return `${signed && v > 0 ? '+' : ''}${v.toLocaleString(LOC(), { maximumFractionDigits: u === 'g' ? 0 : 3 })} ${u}`;
}
const idealKg = (p) => Number(String(p?.idealWeight || '').replace(',', '.')) || 0;
const speciesOpts = (cur) => [...new Set([...knownSpecies(), ...(cur ? [cur] : []), ...Object.keys(SPECIES)])];
const BLOOD_TYPES = ['A', 'B', 'AB', 'DEA 1.1 positivo', 'DEA 1.1 negativo', 'Não sei'];
const VACINAS_SUG = ['V8', 'V10', 'V11', 'Antirrábica', 'Gripe canina (tosse dos canis)', 'Giárdia', 'Leishmaniose', 'V3 felina', 'V4 felina', 'V5 felina', 'FeLV'];

const F = {
  date: { k: 'date', label: 'Data', t: 'date', req: true, def: () => today() },
  next: (label = 'Próxima data / lembrete') => ({ k: 'nextDate', label, t: 'date' }),
  cost: { k: 'cost', label: 'Custo (R$)', t: 'money' },
  vet: { k: 'vet', label: 'Veterinário / local', t: 'text' },
  notes: { k: 'notes', label: 'Observações', t: 'textarea' },
};

/* Categorias de gastos */
const EXP_CATS = { 'Ração': '🥣', 'Ração úmida / sachê': '🥫', 'Petiscos': '🍪', 'Areia': '🪣', 'Tapete higiênico': '🧻', 'Veterinário': '🩺', 'Vacinas': '💉',
  'Exames': '🧪', 'Medicamentos': '💊', 'Antipulgas e vermífugos': '🪱', 'Banho, tosa e higiene': '🛁', 'Acessórios e brinquedos': '🧸',
  'Plano de saúde': '📋', 'Hospedagem / passeador': '🏠', 'Feno e verduras': '🌿', 'Substrato e forração': '🍂', 'Gaiola, aquário e terrário': '🏡', 'Outros': '📦' };
const EXP_CAT_NAMES = Object.keys(EXP_CATS);
const CAT_PH = { 'Ração': 'bowl-food', 'Ração úmida / sachê': 'jar', 'Petiscos': 'cookie', 'Areia': 'shovel', 'Tapete higiênico': 'toilet-paper', 'Veterinário': 'stethoscope', 'Vacinas': 'syringe',
  'Exames': 'test-tube', 'Medicamentos': 'pill', 'Antipulgas e vermífugos': 'bug', 'Banho, tosa e higiene': 'bathtub', 'Acessórios e brinquedos': 'tennis-ball',
  'Plano de saúde': 'clipboard-text', 'Hospedagem / passeador': 'house-line', 'Feno e verduras': 'leaf', 'Substrato e forração': 'plant', 'Gaiola, aquário e terrário': 'cube', 'Outros': 'package' };
/* Categorias que só fazem sentido para algumas espécies (as outras aparecem sempre) */
const EXOTIC = ['Ave', 'Coelho', 'Roedor', 'Peixe', 'Réptil', 'Tartaruga'];
const CAT_SPECIES = { 'Ração úmida / sachê': ['Gato', 'Cachorro'], 'Areia': ['Gato', 'Coelho', 'Roedor'], 'Tapete higiênico': ['Cachorro', 'Coelho'],
  'Banho, tosa e higiene': ['Gato', 'Cachorro', 'Coelho', 'Roedor'], 'Antipulgas e vermífugos': ['Gato', 'Cachorro', 'Coelho', 'Roedor', 'Ave', 'Réptil', 'Tartaruga'],
  'Feno e verduras': ['Coelho', 'Roedor', 'Tartaruga', 'Réptil', 'Ave'], 'Substrato e forração': ['Roedor', 'Réptil', 'Tartaruga', 'Peixe', 'Ave', 'Coelho'], 'Gaiola, aquário e terrário': EXOTIC };
const hasCustomSp = () => knownSpecies().some((x) => !SPECIES[x] || x === 'Outro');
const catFits = (c) => !CAT_SPECIES[c] || hasCustomSp() || hasSp(...CAT_SPECIES[c]);
const expCatOpts = (cur) => EXP_CAT_NAMES.filter((c) => c === cur || catFits(c));
const catIcon = (c) => (typeof ph === 'function' && ph(CAT_PH[c] || 'package', 'inl')) || EXP_CATS[c] || '📦';
/* Converte as categorias antigas (antes de 16/12) para as novas, olhando a descrição */
function legacyCat(c, name) {
  const n = (name || '').toLowerCase();
  if (c === 'Ração e petiscos') return /úmid|umid|sach/.test(n) ? 'Ração úmida / sachê' : /petisc|snack|biscoit/.test(n) ? 'Petiscos' : 'Ração';
  if (c === 'Banho e higiene') return /areia/.test(n) ? 'Areia' : /tapete/.test(n) ? 'Tapete higiênico' : 'Banho, tosa e higiene';
  return c;
}
function migrateCats() {
  for (const r of state.records) if (r.type === 'despesa' && r.category && !EXP_CATS[r.category]) {
    const c = legacyCat(r.category, r.name); r.category = EXP_CATS[c] ? c : 'Outros';
  }
}

/* Marcas: lembra as já usadas e se os pets gostaram */
const BRAND_RATINGS = ['😻 Amaram', '🙂 Gostaram', '😐 Mais ou menos', '🙀 Não gostaram', '🤔 Ainda não sei'];
function knownBrands() {
  const b = new Set();
  state.records.forEach((r) => r.brand && b.add(r.brand.trim()));
  state.stock.forEach((it) => it.brand && b.add(it.brand.trim()));
  return [...b].sort((x, y) => x.localeCompare(y, LOC()));
}
const BRAND_FIELD = { k: 'brand', label: 'Marca', t: 'text', ph: 'ex: Golden, Pipicat', half: true, get list() { return knownBrands(); } };
function knownShops() {
  const b = new Set();
  state.records.forEach((r) => r.shop && b.add(r.shop.trim()));
  state.stock.forEach((it) => it.shop && b.add(it.shop.trim()));
  return [...b].sort((x, y) => x.localeCompare(y, LOC()));
}
const SHOP_FIELD = { k: 'shop', label: 'Loja', t: 'text', ph: 'ex: Petz, Cobasi, Shopee', half: true, get list() { return knownShops(); } };
const RATING_FIELD = { k: 'liked', label: 'Eles gostaram?', t: 'select', opts: BRAND_RATINGS, half: true };
const TYPES = {
  peso: {
    label: 'Peso', plural: 'Peso', icon: '⚖️',
    fields: [F.date, { k: 'kg', label: 'Peso', t: 'number', step: '0.01', req: true, half: true }, { k: 'wunit', label: 'Unidade', t: 'select', opts: ['kg', 'g'], req: true, half: true }, F.notes],
    title: (r) => wTxt(r.kg, petById(r.petId)),
  },
  vacina: {
    label: 'Vacina', plural: 'Vacinas', icon: '💉', finCat: 'Veterinário',
    fields: [{ k: 'name', label: 'Vacina', t: 'text', list: VACINAS_SUG, req: true }, F.date, F.next('Próximo reforço'),
      { k: 'lote', label: 'Lote', t: 'text', half: true }, { ...F.vet, half: true }, F.cost, F.notes],
    title: (r) => r.name,
  },
  remedio: {
    label: 'Medicamento', plural: 'Medicamentos', icon: '💊', finCat: 'Medicamentos',
    fields: [{ k: 'name', label: 'Medicamento', t: 'text', req: true },
      { k: 'dose', label: 'Dosagem prescrita', t: 'text', ph: 'ex: 1 comprimido de 50 mg', half: true },
      { k: 'freq', label: 'Frequência', t: 'text', ph: 'ex: a cada 12 h', half: true },
      { ...F.date, label: 'Início' }, { k: 'days', label: 'Duração (dias) — vazio se contínuo', t: 'number', step: '1', half: true },
      { k: 'perPack', label: 'Doses em cada frasco/caixa (opcional)', t: 'number', step: '1', half: true }, { k: 'packs', label: 'Frascos/caixas que você tem', t: 'number', step: '1', half: true },
      { k: 'reason', label: 'Motivo', t: 'text', half: true }, F.cost, F.notes],
    title: (r) => r.name + (r.dose ? ` · ${r.dose}` : ''),
  },
  alimentacao: {
    label: 'Alimentação', plural: 'Alimentação', icon: '🥣', finCat: 'Ração e petiscos',
    fields: [{ k: 'brand', label: 'Marca', t: 'text', req: true, half: true },
      { k: 'kind', label: 'Tipo', t: 'select', opts: ['Ração seca', 'Ração úmida', 'Alimentação natural', 'Petisco', 'Suplemento', 'Outro'], half: true },
      { k: 'flavor', label: 'Sabor / linha', t: 'text', half: true },
      { k: 'amount', label: 'Quantidade', t: 'text', ph: 'ex: 150 g/dia em 2 refeições', half: true },
      { ...F.date, label: 'Desde' }, F.cost, F.notes],
    title: (r) => [r.brand, r.flavor].filter(Boolean).join(' · '),
  },
  saude: {
    label: 'Saúde', plural: 'Saúde', icon: '🩺', finCat: 'Veterinário',
    fields: [{ k: 'kind', label: 'Tipo', t: 'select', opts: ['Consulta', 'Exame', 'Doença', 'Alergia', 'Sintoma', 'Cirurgia', 'Internação'], req: true },
      { k: 'name', label: 'Descrição', t: 'text', req: true, ph: 'ex: Check-up anual, Hemograma, Dermatite' },
      F.date, F.next('Retorno / próxima'), F.vet, F.cost, F.notes],
    title: (r) => `${r.kind}: ${r.name}`,
  },
  cuidado: {
    label: 'Cuidado', plural: 'Cuidados', icon: '🛁', finCat: 'Banho e higiene',
    fields: [{ k: 'kind', label: 'Tipo', t: 'select', opts: ['Banho', 'Tosa', 'Antipulgas / carrapatos', 'Vermífugo', 'Unhas', 'Dentes', 'Ouvidos', 'Outro'], req: true },
      { k: 'name', label: 'Produto / local', t: 'text' }, F.date, F.next('Próxima vez'), F.cost, F.notes],
    title: (r) => r.kind + (r.name ? ` · ${r.name}` : ''),
  },
  evento: {
    label: 'Compromisso', plural: 'Compromissos', icon: '📅',
    fields: [{ k: 'name', label: 'Compromisso', t: 'text', req: true }, { ...F.date, label: 'Data' },
      { k: 'time', label: 'Hora', t: 'time', half: true }, { k: 'place', label: 'Local', t: 'text', half: true }, F.notes],
    title: (r) => r.name,
  },
  despesa: {
    label: 'Gasto', plural: 'Gastos', icon: '💰',
    fields: [{ k: 'category', label: 'Categoria', t: 'select', opts: (v) => expCatOpts(v), req: true },
      { k: 'name', label: 'Descrição', t: 'text' }, BRAND_FIELD, RATING_FIELD, SHOP_FIELD, { ...F.date, label: 'Data da compra', half: true },
      { ...F.cost, label: 'Valor total (R$)', req: true, half: true }, { k: 'installments', label: 'Parcelas (1 = à vista)', t: 'number', step: '1', ph: '1', half: true }, F.notes],
    title: (r) => r.name || r.category,
  },
  documento: {
    label: 'Documento', plural: 'Documentos', icon: '📁',
    fields: [{ k: 'kind', label: 'Tipo', t: 'select', opts: ['Carteirinha de vacinação', 'Receita', 'Exame', 'Fotografia', 'Laudo', 'Registro / pedigree', 'Outro'], req: true },
      { k: 'name', label: 'Título', t: 'text', req: true }, F.date, { k: 'file', label: 'Fotos ou PDFs (pode escolher vários)', t: 'file' }, F.notes],
    title: (r) => r.name,
  },
  nota: {
    label: 'Observação', plural: 'Observações', icon: '📝',
    fields: [F.date, { k: 'name', label: 'Título (opcional)', t: 'text', ph: 'ex: Comportamento, Brincadeiras, Lembrar de…' },
      { k: 'notes', label: 'Observação', t: 'textarea', req: true, ph: 'Escreva aqui qualquer coisa sobre o pet' }],
    title: (r) => r.name || 'Observação',
  },
};
const KIND_ICON = { Vermífugo: '🪱', 'Antipulgas / carrapatos': '🐜', Banho: '🛁', Tosa: '✂️', Unhas: '💅', Dentes: '🦷', Ouvidos: '👂',
  Consulta: '🩺', Exame: '🧪', Doença: '🤒', Alergia: '🤧', Sintoma: '⚠️', Cirurgia: '🏥', Internação: '🏥' };
const recIcon = (r) => KIND_ICON[r.kind] || TYPES[r.type].icon;
const TYPE_PH = { resp: 'wind', agua: 'drop', peso: 'scales', vacina: 'syringe', remedio: 'pill', alimentacao: 'bowl-food', saude: 'stethoscope', cuidado: 'bathtub', evento: 'calendar-dots', despesa: 'wallet', documento: 'folder-simple', nota: 'note-pencil', diario: 'notebook', foto: 'camera' };
const KIND_PH = { Vermífugo: 'bug', 'Antipulgas / carrapatos': 'bug-beetle', Banho: 'bathtub', Tosa: 'scissors', Unhas: 'paw-print', Dentes: 'tooth', Ouvidos: 'ear',
  Consulta: 'stethoscope', Exame: 'test-tube', Doença: 'thermometer', Alergia: 'flower', Sintoma: 'warning-circle', Cirurgia: 'first-aid', Internação: 'first-aid-kit' };
const SPECIES_PH = { Cachorro: 'dog', Gato: 'cat', Ave: 'bird', Coelho: 'rabbit', Peixe: 'fish', Roedor: 'hamster', Réptil: 'lizard', Tartaruga: 'turtle' };
const STOCK_PH = { 'Ração': 'bowl-food', 'Ração úmida / sachê': 'jar', 'Areia': 'shovel', 'Petisco': 'cookie', 'Medicamento': 'pill', 'Antipulgas / vermífugo': 'bug-beetle', 'Tapete higiênico': 'toilet-paper', 'Feno': 'leaf', 'Substrato / forração': 'plant', 'Outro': 'package' };
const CONTACT_PH = { 'Veterinário': 'stethoscope', 'Clínica 24h': 'ambulance', 'Pet shop': 'storefront', 'Banho e tosa': 'bathtub', 'Hotel / cuidador': 'house-line', 'Outro': 'address-book' };
const recPh = (r) => (typeof ph === 'function' && ph(KIND_PH[r.kind] || TYPE_PH[r.type])) || recIcon(r);
const petPh = (p) => (typeof ph === 'function' && ph(SPECIES_PH[p?.species] || 'paw-print')) || petIcon(p);
/* Gastos que não são de um pet só (ração de gato, areia…): ficam sem pet, com um "para quem" */
const SCOPES = { geral: '🏠 Geral (casa toda)', gatos: '🐱 Todos os gatos', caes: '🐶 Todos os cães' };
const scopeKey = (sp) => (sp === 'Gato' ? 'gatos' : sp === 'Cachorro' ? 'caes' : 'sp:' + sp);
const scopeText = (sp) => `${SPECIES[sp] || '🐾'} Tod${spPlural(sp).startsWith('as') ? 'as' : 'os'} ${spPlural(sp)}`;
const scopeLabel = (r) => SCOPES[r.scope] || (String(r.scope || '').startsWith('sp:') ? scopeText(r.scope.slice(3)) : '🏠 Geral');
const whoLabel = (r) => petById(r.petId)?.name || scopeLabel(r);
function scopeOptions() {
  const o = { geral: SCOPES.geral };
  for (const sp of knownSpecies()) {
    if (sp === 'Outro') continue;
    const k = scopeKey(sp); o[k] = SCOPES[k] || scopeText(sp);
  }
  return o;
}
function scopeChipsHTML(selected, withPets) {
  const opts = Object.entries(scopeOptions());
  if (withPets) opts.push(['pets', '🐾 Pets específicos']);
  return `<div class="field"><label>Para quem é esse gasto?</label><div class="chips" style="flex-wrap:wrap">${opts.map(([k, l]) =>
    `<label class="chip ${k === selected ? 'active' : ''}"><input type="radio" name="scope" value="${k}" ${k === selected ? 'checked' : ''} hidden>${l}</label>`).join('')}</div></div>`;
}
function bindScopeChips(onChange) {
  const radios = [...document.querySelectorAll('#modalBody input[name="scope"]')];
  const sync = () => { radios.forEach((r) => r.parentElement.classList.toggle('active', r.checked)); onChange && onChange(radios.find((r) => r.checked)?.value); };
  radios.forEach((r) => (r.onchange = sync));
  sync();
}
const recFiles = (r) => r.fileIds || (r.fileId ? [r.fileId] : []);
/* Compra parcelada: cada parcela entra no mês em que é paga (1ª no mês da compra) */
function addMonthsTo(s, n) {
  const [y, m, d] = s.split('-').map(Number);
  const last = new Date(y, m - 1 + n + 1, 0).getDate();
  const dt = new Date(y, m - 1 + n, Math.min(d, last));
  return toISO(dt);
}
function costParts(r) {
  const n = Math.max(1, Math.min(48, Math.round(Number(r.installments) || 1)));
  const cents = Math.round(Number(r.cost) * 100);
  if (n === 1) return [{ ...r, _src: r }];
  const part = Math.floor(cents / n), extra = cents - part * n;
  return [...Array(n)].map((_, i) => ({ ...r, _src: r, cost: (part + (i < extra ? 1 : 0)) / 100, date: addMonthsTo(r.date, i), _parcel: `${i + 1}/${n}` }));
}
function finCategory(r) {
  if (r.type === 'despesa') { const c = legacyCat(r.category, r.name); return EXP_CATS[c] ? c : 'Outros'; }
  if (r.type === 'vacina') return 'Vacinas';
  if (r.type === 'remedio') return 'Medicamentos';
  if (r.type === 'saude') return r.kind === 'Exame' ? 'Exames' : 'Veterinário';
  if (r.type === 'alimentacao') return r.kind === 'Ração úmida' ? 'Ração úmida / sachê' : r.kind === 'Petisco' ? 'Petiscos' : 'Ração';
  if (r.type === 'cuidado') return /Vermífugo|Antipulgas/.test(r.kind || '') ? 'Antipulgas e vermífugos' : 'Banho, tosa e higiene';
  return 'Outros';
}

const petById = (id) => state.pets.find((p) => p.id === id);
const recsOf = (petId, type) => state.records
  .filter((r) => r.petId === petId && (!type || r.type === type))
  .sort((a, b) => (b.date || '').localeCompare(a.date || '') || (b.created || 0) - (a.created || 0));
const petIcon = (p) => SPECIES[p?.species] || '🐾';
const petColor = (p) => 'c' + ((Math.max(0, state.pets.indexOf(p)) % 6) + 1);
const TYPE_COLOR = { peso: 'c2', vacina: 'c1', remedio: 'c4', alimentacao: 'c5', saude: 'c3', cuidado: 'c2', evento: 'c4', despesa: 'c5', documento: 'c6', nota: 'c3' };
const icoHTML = (r) => `<div class="ico ${TYPE_COLOR[r.type] || ''}">${recPh(r)}</div>`;
const avatarHTML = (p, cls = '') => `<div class="avatar ${cls} ${p?.id ? petColor(p) : ''}">${p?.photo ? `<img src="${p.photo}" alt="">` : petPh(p)}</div>`;

function medStatus(r) {
  if (r.stopped) return { active: false, label: `Tratamento concluído${r.stoppedAt ? ' em ' + fmtD(r.stoppedAt) : ''}` };
  if (!r.days) return { active: true, label: 'Uso contínuo' };
  const end = addDays(r.date, Number(r.days) - 1);
  if (end < today()) return { active: false, label: `Terminou em ${fmtD(end)}` };
  if (r.date > today()) return { active: false, label: `Começa ${relDays(r.date)}` };
  return { active: true, label: `Até ${fmtD(end)} (${diffDays(end, today()) + 1} dia(s))` };
}

/* Tutor marcou que deu todas as doses: sai do Início e fica guardado na ficha do pet, em Medicamentos */
async function finishTreatment(r, ask = true) {
  const p = petById(r.petId);
  if (ask && !(await appConfirm(`Você deu todas as doses de ${r.name}? O tratamento sai do Início e fica guardado na ficha de ${p?.name || 'seu pet'}, em Medicamentos. Nada é apagado.`, { title: 'Concluir tratamento?', ok: 'Sim, concluir' }))) return false;
  r.stopped = true; r.stoppedAt = today(); r.edited = Date.now();
  await save(); render();
  toast(`✓ Tratamento concluído. Fica guardado em ${p?.name || 'Pets'} › Medicamentos`);
  return true;
}

/* Lembretes: tudo que tem próxima data e ainda não foi feito */
function reminders() {
  const out = [];
  for (const r of state.records) {
    if (r.done) continue;
    const pet = petById(r.petId);
    if (!pet) continue;
    if (r.type === 'evento' && r.date) out.push({ r, pet, when: r.date });
    else if (r.nextDate && !((r.type === 'vacina' || r.type === 'cuidado') && doneLater(r))) out.push({ r, pet, when: r.nextDate });
  }
  return out.sort((a, b) => a.when.localeCompare(b.when));
}
function reminderLabel({ r }) {
  if (r.type === 'vacina') return `Reforço: ${r.name}`;
  if (r.type === 'saude') return `Retorno: ${r.name}`;
  if (r.type === 'cuidado') return r.kind + (r.name ? ` · ${r.name}` : '');
  return TYPES[r.type].title(r);
}

/* ---------------- Roteamento ---------------- */
const view = $('#view');
function go(hash) { location.hash = hash; }
window.addEventListener('hashchange', render);

function setChrome(title, back) {
  $('#title').textContent = title;
  $('#backBtn').hidden = !back;
  $('#backBtn').onclick = () => (back === true ? history.back() : go(back));
  const route = location.hash.slice(1).split('/')[0] || 'home';
  document.querySelectorAll('.tabbar button').forEach((b) => b.classList.toggle('active', b.dataset.route === (route === 'pet' ? 'pets' : route)));
}
document.querySelectorAll('.tabbar button').forEach((b) => (b.onclick = () => go(b.dataset.route)));

function render() {
  const [route, ...args] = location.hash.slice(1).split('/');
  document.querySelectorAll('.fab').forEach((f) => f.remove());
  migrateCats();
  document.body.classList.remove('welcoming', 'auth-mode');
  if (typeof authGate === 'function' && authGate(route)) { window.scrollTo(0, 0); return; }
  if (needsWelcome() && route !== 'config') { renderWelcome(); window.scrollTo(0, 0); return; }
  if (route === 'pet' && petById(args[0])) renderPet(args[0], args[1] || 'resumo');
  else if (route === 'pets') renderPets();
  else if (route === 'agenda') renderAgenda();
  else if (route === 'gastos') renderGastos();
  else if (route === 'config') renderConfig();
  else if (route === 'estoque') renderEstoque();
  else if (route === 'contatos') renderContatos();
  else if (route === 'pesos') renderPesos();
  else if (route === 'carteira' && petById(args[0])) renderCarteira(args[0]);
  else if (route === 'historico' && petById(args[0])) renderHistorico(args[0]);
  else if (typeof EXTRA_ROUTES !== 'undefined' && EXTRA_ROUTES[route] && EXTRA_ROUTES[route](...args) !== false) {}
  else renderHome();
  window.scrollTo(0, 0);
}

function fab(onclick, label = 'Adicionar') {
  document.querySelectorAll('.fab').forEach((f) => f.remove());
  const b = document.createElement('button');
  b.className = 'fab'; b.textContent = '+'; b.title = label; b.setAttribute('aria-label', label);
  b.onclick = onclick;
  document.body.appendChild(b);
}

/* ---------------- Telas ---------------- */
/* Junta lembretes iguais no mesmo dia (ex.: vermífugo de 3 gatos) num só item */
function groupReminders(list) {
  const map = new Map();
  for (const x of list) {
    const key = x.when + '|' + x.r.type + '|' + reminderLabel(x) + '|' + (x.r.time || '');
    if (!map.has(key)) map.set(key, []);
    map.get(key).push(x);
  }
  return [...map.values()];
}
function reminderList(list, showPet = true) {
  return `<div class="list">${(showPet ? groupReminders(list) : list.map((x) => [x])).map((g) => reminderItem(g, showPet)).join('')}</div>`;
}
/* Cor por tipo de compromisso (Agenda) */
const TCATS = { vac: ['Vacina', 'syringe'], par: ['Vermífugo e antipulgas', 'bug'], med: ['Remédio', 'pill'], vet: ['Consulta e exame', 'stethoscope'], evt: ['Compromisso', 'calendar-dots'], out: ['Banho e outros cuidados', 'bathtub'], party: ['Data especial', 'paw-print'] };
function tcat(r) {
  if (!r) return 'party';
  if (r.type === 'vacina') return 'vac';
  if (r.type === 'cuidado' && /Vermífugo|Antipulgas/.test(r.kind || '')) return 'par';
  if (r.type === 'remedio') return 'med';
  if (r.type === 'saude') return 'vet';
  if (r.type === 'evento') return 'evt';
  return 'out';
}
const tcatLegend = (keys) => `<div class="tlegend">${(keys || ['vac', 'par', 'med', 'vet', 'evt', 'out']).map((k) => `<span class="tl tc-${k}"><i></i>${TCATS[k][0]}</span>`).join('')}</div>`;
const miniPets = (pets) => `<span class="minis">${pets.slice(0, 5).map((p) => avatarHTML(p, 'mini')).join('')}${pets.length > 5 ? `<b>+${pets.length - 5}</b>` : ''}</span>`;
function agendaList(list) {
  return `<div class="list agenda">${groupReminders(list).map((g) => reminderItem(g, true, false, true)).join('')}</div>`;
}
function reminderItem(g, showPet = true, compact = false, typed = false) {
  const x = g[0];
  const d = diffDays(x.when, today());
  const badge = d < 0 ? `<span class="badge bad">Atrasado · ${relDays(x.when)}</span>`
    : d <= 7 ? `<span class="badge warn">${relDays(x.when)}</span>` : `<span class="badge">${relDays(x.when)}</span>`;
  const names = g.map((y) => y.pet.name).join(', ');
  const tc = typed ? tcat(x.r) : '';
  return `<div class="item ${tc ? 'typed tc-' + tc : ''}" ${g.length === 1 ? `data-rec="${x.r.id}"` : ''}>
    ${tc ? `<div class="ico">${ph(KIND_PH[x.r.kind] || TCATS[tc][1])}</div>` : icoHTML(x.r)}
    <div class="body"><div class="t">${esc(reminderLabel(x))}</div>
      ${tc ? `<div class="s tcl">${TCATS[tc][0]}</div>` : ''}
      <div class="s">${tc ? miniPets(g.map((y) => y.pet)) : ''}${showPet ? `<b>${esc(names)}</b>${compact && !x.r.time ? '' : ' · '}` : ''}${compact ? (x.r.time ? 'às ' + esc(x.r.time) : '') : fmtD(x.when) + (x.r.time ? ' às ' + esc(x.r.time) : '')}</div></div>
    <div class="right">${compact ? '' : badge}<div style="margin-top:6px"><button class="btn sm" data-done="${g.map((y) => y.r.id).join(',')}">✓ Feito</button></div></div>
  </div>`;
}
function bindItems(root = view) {
  root.querySelectorAll('[data-done]').forEach((b) => (b.onclick = (e) => { e.stopPropagation(); markDone(b.dataset.done); }));
  root.querySelectorAll('[data-rec]').forEach((el) => (el.onclick = () => openRecordForm(state.records.find((r) => r.id === el.dataset.rec))));
  root.querySelectorAll('[data-gallery]').forEach((b) => (b.onclick = (e) => { e.stopPropagation(); openGallery(state.records.find((r) => r.id === b.dataset.gallery)); }));
  hydrateThumbs(root);
}

/* ---------- Aviso: "seus lembretes estão ligados?" ---------- */
function notifState() {
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
  const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  if (!('Notification' in window)) return ios && !standalone ? 'ios-install' : 'unsupported';
  return Notification.permission; // granted | denied | default
}
function notifNudgeHTML() {
  const st = notifState();
  if (st === 'granted' || st === 'unsupported') return '';
  if ((state.settings.nudgeUntil || '') > today()) return '';
  const msg = st === 'denied'
    ? 'Os avisos estão bloqueados no navegador. Toque no cadeado ao lado do endereço (ou em Ajustes do celular → Notificações) e permita os avisos do Meus Pets.'
    : st === 'ios-install'
      ? 'No iPhone, os avisos só funcionam com o app na Tela de Início: toque em Compartilhar → "Adicionar à Tela de Início" e abra por lá.'
      : 'Ligue os avisos para não perder vacina, remédio, vermífugo e ração acabando.';
  return `<div class="notif-nudge" id="notifNudge"><div style="font-size:1.6rem">${ph('bell-ringing')}</div><div style="flex:1"><div class="nn-t">Seus lembretes estão ligados?</div>
    <div class="small">${msg}</div><div class="row">${st === 'default' ? '<button class="btn sm primary" id="nnOn">Ligar avisos</button>' : ''}<button class="btn sm ghost" id="nnLater">Agora não</button></div></div></div>`;
}
function bindNotifNudge() {
  const on = $('#nnOn'), later = $('#nnLater');
  if (on) on.onclick = async () => { await enableNotifications(); render(); };
  if (later) later.onclick = async () => { state.settings.nudgeUntil = addDays(today(), 7); await save(); $('#notifNudge')?.remove(); };
}

// Cronômetro, glicemia e insulina ficam só dentro do Diário do pet (pedido dele)
let typeFits = (k) => !/^(glicemia|insulina|atividade)$/.test(k);
/* ---------- Personalizar Início: a pessoa escolhe o que aparece ---------- */
const HOME_TILES = [['qDiario', 'Diário rápido'], ['qRotina', 'Rotina da casa'], ['goPesos', 'Peso de todos'], ['qResumo', 'Resumo do mês']];
function homeCfg() {
  const h = state.settings.home || {};
  return { tiles: h.tiles || HOME_TILES.map((t) => t[0]), next: h.next !== false, meds: h.meds !== false };
}
function openHomeCustom() {
  const c = homeCfg();
  const ck = (name, val, on, label) => `<label class="check hc-row"><input type="checkbox" name="${name}" value="${val}" ${on ? 'checked' : ''}> ${label}</label>`;
  openModal({ title: '✏️ Personalizar Início', saveLabel: 'Salvar',
    body: `<p class="small muted" style="margin-top:0">Escolha o que aparece na tela inicial. O resto continua nas outras abas.</p>
      <div class="hc-group"><div class="hc-t">Atalhos</div>${HOME_TILES.map(([id, l]) => ck('tile', id, c.tiles.includes(id), l)).join('')}</div>
      <div class="hc-group"><div class="hc-t">Cartões</div>${ck('next', '1', c.next, 'Próximos dias (vacinas, remédios, compromissos)')}${ck('meds', '1', c.meds, 'Medicamentos em uso e doses de hoje')}</div>`,
    onSave: async (fd) => { state.settings.home = { tiles: fd.getAll('tile'), next: fd.get('next') === '1', meds: fd.get('meds') === '1' }; await save(); toast('Início salvo ✓'); render(); } });
}
function renderHome() {
  setChrome(APP_NAME);
  if (!state.pets.length) { view.innerHTML = petsEmptyHTML(); bindPetsEmpty(); return; }
  const rem = reminders();
  const late = rem.filter((x) => x.when < today());
  const soon = rem.filter((x) => x.when >= today() && diffDays(x.when, today()) <= 14);
  const meds = state.records.filter((r) => r.type === 'remedio' && petById(r.petId) && medStatus(r).active);
  let html = homeHelloHTML(late, soon) + notifNudgeHTML() + homeTopExtras();
  const hc = homeCfg();
  // Próximos dias, agrupado por dia
  if (hc.next) html += `<div class="sec-h"><h2>${ph('calendar-dots', 'inl')} Próximos dias</h2>${late.length ? `<span class="badge bad">${late.length} atrasado(s)</span>` : ''}<a href="#agenda" class="sec-link">Agenda ›</a></div>`;
  if (!hc.next) { /* escondido em Personalizar Início */ }
  else if (late.length || soon.length) {
    const groups = [];
    if (late.length) groups.push(['Atrasados', late, 'bad']);
    const byDay = {};
    soon.forEach((x) => (byDay[x.when] = byDay[x.when] || []).push(x));
    Object.keys(byDay).sort().forEach((d) => groups.push([dayLabel(d), byDay[d], '']));
    html += `<div class="card day-card">${groups.map(([lbl, list, cls]) => `<div class="day-h ${cls}">${esc(lbl)}</div>
      <div class="list compact">${groupReminders(list).map((g) => reminderItem(g, true, cls !== 'bad')).join('')}</div>`).join('')}</div>`;
  } else html += `<div class="card day-card empty-line">Nada pendente nos próximos 14 dias. 🎉</div>`;
  // Medicamentos em uso, com as doses de hoje em cada um
  const doses = typeof dosesFor === 'function' ? dosesFor(today()) : [];
  const oldDoses = typeof dosesFor === 'function' ? dosesFor(addDays(today(), -1)).filter((d) => doseState(d) === 'esquecida') : [];
  if (meds.length && hc.meds) {
    const given = doses.filter((d) => d.given).length;
    html += `<div class="sec-h"><h2>${ph('pill', 'inl')} Medicamentos em uso</h2>${doses.length ? `<span class="badge ${given === doses.length ? 'good' : ''}">${given}/${doses.length} doses hoje</span>` : ''}</div>
      <div class="card med-card">${meds.map((r) => {
        const p = petById(r.petId);
        const mine = oldDoses.filter((d) => d.r.id === r.id).concat(doses.filter((d) => d.r.id === r.id));
        return `<div class="med-row"><div class="med-main" data-rec="${r.id}">${icoHTML(r)}<div class="body"><div class="t">${esc(r.name)}${r.dose ? ' · ' + esc(r.dose) : ''}</div>
          <div class="s">${typeof dot === 'function' ? dot(p) : ''}<b>${esc(p.name)}</b> · ${esc(medStatus(r).label)}</div>${typeof treatHTML === 'function' ? treatHTML(r) : ''}</div></div>
          ${mine.length ? `<div class="dose-chips">${mine.map((d) => { const st = doseState(d);
            return `<button class="dchip ${st}" data-dchip="${d.r.id}|${d.key}|${st}">${st === 'dada' ? '✓ ' : st === 'esquecida' ? '⚠️ ' : ''}${d.day < today() ? 'ontem ' : ''}${d.t}</button>`; }).join('')}</div>` : ''}
          <div class="med-end"><button class="btn sm ghost" data-finish="${r.id}">✓ Concluir tratamento</button></div></div>`;
      }).join('')}${doses.length ? '<div class="small muted" style="margin-top:6px">Toque no horário quando der a dose. Tocar de novo desfaz.</div>' : ''}</div>`;
  }
  html += `<div style="text-align:center;margin:18px 0 6px"><button class="btn sm ghost" id="homeCustom">✏️ Personalizar Início</button></div>`;
  view.innerHTML = html;
  bindItems();
  bindHomeExtras();
  bindNotifNudge();
  $('#homeCustom').onclick = openHomeCustom;
  view.querySelectorAll('[data-finish]').forEach((b) => (b.onclick = (e) => { e.stopPropagation(); const r = state.records.find((x) => x.id === b.dataset.finish); if (r) finishTreatment(r); }));
  view.querySelectorAll('[data-dchip]').forEach((b) => (b.onclick = (e) => {
    e.stopPropagation();
    const [id, k, st] = b.dataset.dchip.split('|');
    if (st === 'dada' || st === 'pulada') { setDose(id, k, null); toast('Dose desfeita'); } else { setDose(id, k, new Date().toISOString()); toast('Dose registrada 💊'); }
  }));
}
function dayLabel(d) {
  const n = diffDays(d, today());
  if (n === 0) return 'Hoje';
  if (n === 1) return 'Amanhã';
  const s = parseD(d).toLocaleDateString(LOC(), { weekday: 'long', day: '2-digit', month: '2-digit' });
  return s[0].toUpperCase() + s.slice(1);
}
function homeHelloHTML(late, soon) {
  const h = new Date().getHours();
  const hi = h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite';
  const d = new Date().toLocaleDateString(LOC(), { weekday: 'long', day: 'numeric', month: 'long' });
  const doses = typeof dosesFor === 'function' ? dosesFor(today()) : [];
  const left = doses.filter((x) => !x.given && !x.skipped).length;
  const todayN = soon.filter((x) => x.when === today()).length;
  const bits = [];
  if (late.length) bits.push(`${late.length} atrasado${late.length > 1 ? 's' : ''}`);
  if (todayN) bits.push(`${todayN} para hoje`);
  if (left) bits.push(`${left} dose${left > 1 ? 's' : ''} de remédio`);
  return `<div class="hello"><div class="hello-t">${hi}! <span class="emo">${ph('paw-print', 'inl')}</span></div><div class="hello-d">${d[0].toUpperCase() + d.slice(1)}</div>
    <div class="hello-s">${bits.length ? 'Hoje: ' + bits.join(' · ') : 'Tudo em dia com os ' + state.pets.length + ' pets 💕'}</div></div>`;
}
function petsEmptyHTML() {
  return `<div class="empty"><div class="big">🐾</div><h2>${state.settings.species ? 'Agora, o primeiro pet!' : 'Bem-vindo!'}</h2>
      <p>Cadastre seu primeiro pet para começar a registrar vacinas, peso, remédios, gastos e muito mais.</p>
      <div class="row" style="justify-content:center"><button class="btn primary" id="addPet">+ Cadastrar pet</button>
      <label class="btn">⬆️ Importar backup<input type="file" id="impHome" accept=".json,application/json" hidden></label></div></div>`;
}
/* ---------- Boas-vindas: "Quais pets você tem?" (também em Ajustes; depois vira parte do cadastro) ---------- */
const capSp = (t) => { t = String(t).trim().replace(/\s+/g, ' '); return t ? t[0].toUpperCase() + t.slice(1).toLowerCase() : ''; };
function speciesPickerHTML(sel, others) {
  const on = new Set(sel); if (others.length) on.add('Outro');
  return `<div class="sp-grid">${Object.keys(SPECIES).map((k) => `<label class="sp-card ${on.has(k) ? 'on' : ''}"><input type="checkbox" value="${k}" ${on.has(k) ? 'checked' : ''}>
      <span class="sp-ic">${ph(SPECIES_PH[k] || 'paw-print') || SPECIES[k]}</span><span class="sp-n">${k}</span></label>`).join('')}</div>
    <div class="field sp-other" ${on.has('Outro') ? '' : 'hidden'}><label for="spOther">Qual espécie? Se for mais de uma, separe por vírgula</label>
      <input type="text" id="spOther" placeholder="ex: furão, porco, cabra" value="${esc(others.join(', '))}"></div>`;
}
function bindSpeciesPicker(root, onChange) {
  const boxes = [...root.querySelectorAll('.sp-card input')], other = root.querySelector('.sp-other'), txt = root.querySelector('#spOther');
  const get = () => {
    const sp = boxes.filter((b) => b.checked).map((b) => b.value);
    const others = sp.includes('Outro') ? [...new Set(txt.value.split(/[,;\n]/).map(capSp).filter(Boolean))] : [];
    return { sp: sp.filter((x) => x !== 'Outro' || !others.length), others };
  };
  boxes.forEach((b) => (b.onchange = () => {
    b.parentElement.classList.toggle('on', b.checked);
    if (b.value === 'Outro') { other.hidden = !b.checked; if (b.checked) txt.focus(); }
    onChange && onChange(get());
  }));
  txt.oninput = () => onChange && onChange(get());
  return get;
}
async function saveSpecies({ sp, others }) {
  state.settings.species = sp.filter((x) => x !== 'Outro' || !others.length);
  state.settings.otherSpecies = others;
  await save();
}
const needsWelcome = () => !state.pets.length && !state.settings.species && !state.settings.welcomeSkipped;
function renderWelcome() {
  setChrome(APP_NAME);
  document.body.classList.add('welcoming');
  view.innerHTML = `<div class="welcome"><div class="w-logo"><img src="icon-512.png" alt=""></div>
    <h1>Quais pets você tem?</h1><p class="muted">Marque todos. Assim o app mostra só o que serve para eles.</p>
    ${speciesPickerHTML([], [])}
    <button class="btn primary w-go" id="wGo" disabled>Continuar</button>
    <p class="small muted w-note">Dá para mudar depois em Ajustes.</p>
    <p class="w-note"><button class="btn ghost sm" id="wSkip">Pular por agora</button></p>
    <p class="small w-note"><label class="link">Já usa o app? Importar backup<input type="file" id="impW" accept=".json,application/json" hidden></label></p></div>`;
  const get = bindSpeciesPicker(view, (v) => ($('#wGo').disabled = !v.sp.length));
  $('#wGo').onclick = async () => {
    const v = get(); if (!v.sp.length) return;
    if (v.sp.includes('Outro') && !v.others.length) { toast('Escreva qual é a espécie'); $('#spOther').focus(); return; }
    await saveSpecies(v); document.body.classList.remove('welcoming'); go('pets'); render();
  };
  $('#impW').onchange = (e) => e.target.files[0] && importBackup(e.target.files[0]);
  $('#wSkip').onclick = async () => { state.settings.welcomeSkipped = true; await save(); document.body.classList.remove('welcoming'); go('pets'); render(); };
}
function speciesSettingsHTML() {
  const sel = (state.settings.species || knownSpecies().filter((x) => SPECIES[x]));
  return `<h2>🐾 Meus tipos de pets</h2><div class="card stack"><p class="small muted" style="margin:0">O app mostra grupos de gastos, dicas, cuidados e alertas conforme os animais marcados.</p>
    <div id="spSet">${speciesPickerHTML(sel, otherSpecies())}</div><div class="row"><button class="btn primary" id="spSave">Salvar</button></div></div>`;
}
function bindSpeciesSettings() {
  const root = $('#spSet'); if (!root) return;
  const get = bindSpeciesPicker(root);
  $('#spSave').onclick = async () => {
    const v = get();
    if (v.sp.includes('Outro') && !v.others.length) { toast('Escreva qual é a espécie'); return; }
    await saveSpecies(v); toast('Tipos de pets salvos'); renderConfig();
  };
}
function bindPetsEmpty() {
  const ap = $('#addPet'); if (ap) ap.onclick = () => openPetForm();
  const ih = $('#impHome'); if (ih) ih.onchange = (e) => e.target.files[0] && importBackup(e.target.files[0]);
}
function quickAddAny() { pickPet((pid) => quickAdd(pid)); }

function renderPets() {
  setChrome('Pets');
  let html = '';
  if (!state.pets.length) html = petsEmptyHTML();
  else {
    html += driveHomeBanner();
    html += typeof petsTopExtras === 'function' ? petsTopExtras() : '';
    html += `<h2>Seus pets <span class="badge">${state.pets.length}</span></h2><div class="grid pets">` + state.pets.map((p) => {
      const w = recsOf(p.id, 'peso')[0];
      return `<button class="card pet-card ${petColor(p)}" data-pet="${p.id}">${avatarHTML(p)}
        <div><div class="name">${esc(p.name)}</div>
        <div class="muted small">${esc([p.breed || p.species, age(p.birth)].filter(Boolean).join(' · '))}</div>
        ${w ? `<div class="muted small">${wTxt(w.kg, p)}</div>` : ''}</div></button>`;
    }).join('') + `</div>`;
  }
  view.innerHTML = html;
  view.querySelectorAll('[data-pet]').forEach((b) => (b.onclick = () => go('pet/' + b.dataset.pet)));
  bindPetsEmpty();
  bindItems();
  const gb = $('#gBanner'); if (gb) gb.onclick = driveBackupNow;
  bindHomeExtras();
  fab(() => openPetForm(), 'Cadastrar pet');
}

const PET_TABS = [['resumo', 'Resumo'], ['linha', '🕒 Linha do tempo'], ['peso', '⚖️ Peso'], ['vacina', '💉 Vacinas'], ['remedio', '💊 Medicamentos'], ['alimentacao', '🥣 Alimentação'],
  ['saude', '🩺 Saúde'], ['cuidado', '🛁 Cuidados'], ['evento', '📅 Compromissos'], ['despesa', '💰 Gastos'], ['documento', '📁 Documentos'], ['nota', '📝 Observações']];

function renderPet(id, tab) {
  const p = petById(id);
  setChrome(p.name, 'pets');
  let html = `<div class="pet-head">${avatarHTML(p, 'lg')}<div class="info"><h2>${esc(p.name)}</h2>
    <div class="muted">${esc([p.species, p.breed, p.sex].filter(Boolean).join(' · '))}</div>
    ${p.birth ? `<div class="muted small">${esc(age(p.birth))} · nasceu em ${fmtD(p.birth)}</div>` : ''}</div>
    <button class="btn sm" id="editPet">Editar</button></div>
    <div class="quick" style="margin-top:12px"><button class="btn primary" id="goCart">🪪 Carteira de vacinação</button>
    <button class="btn primary" id="goHist">📄 Histórico em PDF</button>
    <button class="btn" id="goVet">🩺 Vou ao vet</button><button class="btn" id="goLost">🆘 Pet perdido</button></div>`;
  html += `<div class="tabs">${PET_TABS.filter((t) => !t[2] || t[2](p, t[0] === tab)).map(([k, l]) => `<button data-tab="${k}" class="${k === tab ? 'active' : ''}">${l}</button>`).join('')}</div>`;
  html += `<div id="tabBody"></div>`;
  view.innerHTML = html;
  $('#editPet').onclick = () => openPetForm(p);
  $('#goCart').onclick = () => go('carteira/' + id);
  $('#goHist').onclick = () => go('historico/' + id);
  $('#goVet').onclick = () => go('vet/' + id);
  $('#goLost').onclick = () => go('perdido/' + id);
  view.querySelectorAll('[data-tab]').forEach((b) => (b.onclick = () => history.replaceState(null, '', `#pet/${id}/${b.dataset.tab}`) || renderPet(id, b.dataset.tab)));
  const body = $('#tabBody');
  view.querySelector('.tabs .active')?.scrollIntoView({ inline: 'center', block: 'nearest' });

  if (tab === 'resumo') {
    body.innerHTML = petSummary(p);
    body.querySelectorAll('[data-add]').forEach((b) => (b.onclick = () => openRecordForm({ type: b.dataset.add, petId: id })));
    bindItems(body);
    bindHomeExtras(body);
    fab(() => quickAdd(id), 'Novo registro');
    return;
  }
  if (tab === 'linha') {
    body.innerHTML = timelineHTML(recsOf(id), false);
    bindItems(body);
    fab(() => quickAdd(id), 'Novo registro');
    return;
  }
  if (tab === 'documento') {
    const docs = recsOf(id, 'documento');
    const groups = TYPES.documento.fields[0].opts.map((k) => [k, docs.filter((d) => d.kind === k)]).filter(([, l]) => l.length);
    body.innerHTML = docs.length ? groups.map(([k, l]) => `<h2>${esc(k)} <span class="badge">${l.reduce((n, d) => n + recFiles(d).length, 0)} arquivo(s)</span></h2><div class="list">${l.map((d) => recordItem(d)).join('')}</div>`).join('')
      : `<div class="empty"><div class="big">📁</div><p>Guarde aqui fotos da carteirinha, receitas, exames e outros documentos. Dá pra anexar várias fotos em cada um.</p></div>`;
    bindItems(body);
    fab(() => openRecordForm({ type: 'documento', petId: id }), 'Adicionar documento');
    return;
  }
  if (typeof petTabHook === 'function' && petTabHook(id, tab, body)) return;
  const list = recsOf(id, tab);
  let top = '';
  if (tab === 'peso') top = weightChart(list) + `<button class="btn sm" id="cmpPesos" style="margin-bottom:10px">📈 Comparar com os outros pets</button>`;
  if (tab === 'despesa') {
    const all = state.records.filter((r) => r.petId === id && Number(r.cost) > 0 && r.date).flatMap(costParts);
    const y = String(new Date().getFullYear());
    top = `<div class="stats"><div class="stat"><div class="v">${money(all.filter((r) => (r.date || '').startsWith(y)).reduce((s, r) => s + Number(r.cost), 0))}</div><div class="l">Gasto em ${y}</div></div>
      <div class="stat"><div class="v">${money(all.reduce((s, r) => s + Number(r.cost), 0))}</div><div class="l">Total registrado</div></div></div>
      <p class="muted small">Aqui aparecem só os gastos avulsos. Custos lançados em vacinas, consultas, remédios etc. também entram no total e na aba Gastos.</p>`;
  }
  body.innerHTML = top + (list.length ? `<div class="list">${list.map((r) => recordItem(r)).join('')}</div>`
    : `<div class="empty"><div class="big">${TYPES[tab].icon}</div><p>Nenhum registro de ${TYPES[tab].plural.toLowerCase()} ainda.</p></div>`);
  bindItems(body);
  const cp = $('#cmpPesos'); if (cp) cp.onclick = () => go('pesos');
  fab(() => openRecordForm({ type: tab, petId: id }), 'Adicionar ' + TYPES[tab].label);
}

function recordItem(r, showWho = false) {
  const T = TYPES[r.type];
  const sub = [];
  if (showWho) sub.push(whoLabel(r));
  if (r.type === 'remedio') sub.push(r.freq, r.times ? '⏰ ' + medTimes(r).join(', ') : '', medStatus(r).label);
  else if (r.type === 'alimentacao') sub.push(r.kind, r.amount, 'desde ' + fmtD(r.date));
  else sub.push(fmtD(r.date) + (r.time ? ' às ' + r.time : ''));
  if (r.nextDate && r.type !== 'evento') sub.push((r.done ? '✓ ' : 'Próx.: ') + fmtD(r.nextDate));
  if (r.vet) sub.push(r.vet);
  if (r.type === 'despesa') sub.push(r.category, r.brand && '🏷️ ' + r.brand, r.liked, r.shop && '🛒 ' + r.shop);
  if (Number(r.installments) > 1 && Number(r.cost) > 0) sub.push(`${r.installments}x de ${money(Number(r.cost) / Number(r.installments))}`);
  const right = Number(r.cost) > 0 ? money(r.cost) : '';
  return `<div class="item ${r.done ? 'done' : ''}" data-rec="${r.id}">${icoHTML(r)}
    <div class="body"><div class="t">${esc(T.title(r))}</div><div class="s">${esc(sub.filter(Boolean).join(' · '))}</div>
    ${typeof treatHTML === 'function' ? treatHTML(r) : ''}
    ${r.notes ? `<div class="s" style="white-space:pre-line">${esc(r.notes)}</div>` : ''}
    ${recFiles(r).length ? `<div class="thumbs" data-gallery="${r.id}">${recFiles(r).slice(0, 6).map((fid) => `<span class="thumb"><img data-thumb="${fid}" alt=""></span>`).join('')}${recFiles(r).length > 6 ? `<span class="thumb more">+${recFiles(r).length - 6}</span>` : ''}</div>` : ''}</div>
    <div class="right">${right}</div></div>`;
}

function petSummary(p) {
  const w = recsOf(p.id, 'peso');
  const food = recsOf(p.id, 'alimentacao')[0];
  const meds = recsOf(p.id, 'remedio').filter((r) => medStatus(r).active);
  const cond = recsOf(p.id, 'saude').filter((r) => r.kind === 'Doença' || r.kind === 'Alergia');
  const rem = reminders().filter((x) => x.pet.id === p.id).slice(0, 6);
  const lastVac = recsOf(p.id, 'vacina')[0];
  const y = String(new Date().getFullYear());
  const spent = state.records.filter((r) => r.petId === p.id && Number(r.cost) > 0 && r.date).flatMap(costParts).filter((r) => r.date.startsWith(y)).reduce((s, r) => s + (Number(r.cost) || 0), 0);
  let wDelta = '';
  if (w.length > 1) { const d = w[0].kg - w[1].kg; wDelta = wTxt(d, p, true); }
  let h = `<div class="stats">
    <div class="stat"><div class="v">${w[0] ? wTxt(w[0].kg, p) : '—'}</div><div class="l">Peso${wDelta ? ' · ' + wDelta : ''}</div></div>
    <div class="stat"><div class="v">${lastVac ? fmtD(lastVac.date) : '—'}</div><div class="l">Última vacina${lastVac ? ' · ' + esc(lastVac.name) : ''}</div></div>
    <div class="stat"><div class="v">${money(spent)}</div><div class="l">Gastos em ${y}</div></div></div>`;

  h += petSummaryExtras(p);
  h += `<h2>Lembretes</h2>` + (rem.length ? reminderList(rem, false) : `<p class="muted">Nenhum lembrete pendente.</p>`);
  if (meds.length) h += `<h2>Medicamentos em uso</h2><div class="list">${meds.map(recordItem).join('')}</div>`;
  if (cond.length) h += `<h2>Doenças e alergias</h2><div class="list">${cond.map(recordItem).join('')}</div>`;
  if (food) h += `<h2>Alimentação atual</h2><div class="list">${recordItem(food)}</div>`;
  const notas = recsOf(p.id, 'nota').slice(0, 3);
  h += `<h2>Observações</h2>` + (notas.length ? `<div class="list">${notas.map(recordItem).join('')}</div>` : '')
    + `<div class="row" style="margin-top:8px"><button class="btn sm" data-add="nota">📝 Nova observação</button></div>`;

  const facts = [['Espécie', p.species], ['Raça', p.breed], ['Sexo', p.sex], ['Pelagem / cor', p.color], ['Castrado(a)', p.neutered ? 'Sim' + (p.neuterDate ? ` (em ${fmtD(p.neuterDate)})` : '') : (p.neutered === false ? 'Não' : '')],
    ['Microchip', p.chip], ['Tipo sanguíneo', p.blood], ['Peso ideal', idealKg(p) ? wTxt(idealKg(p), p) : ''], ['Veterinário', p.vet], ['Telefone do vet', p.vetPhone], ['Observações', p.notes]].filter(([, v]) => v);
  h += planCardHTML(p);
  h += `<h2>Ficha</h2><div class="card"><dl class="facts">${facts.map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`).join('')}</dl>
    ${!p.chip || !p.blood || !p.color ? `<p class="small muted" style="margin:10px 0 0">Complete castração, microchip, pelagem e tipo sanguíneo em <b>Editar</b>.</p>` : ''}</div>`;

  h += `<h2>Registrar rápido</h2><div class="row">${Object.entries(TYPES).filter(([k]) => typeFits(k, p)).map(([k, T]) => `<button class="btn sm" data-add="${k}">${T.icon} ${T.label}</button>`).join('')}</div>`;
  return h;
}

/* ---------- Plano de saúde / convênio ---------- */
function planLine(p) {
  const c = p.plan; if (!c || !(c.op || c.card)) return '';
  return [c.op, c.name, c.card && 'carteirinha ' + c.card, c.grace && (c.grace > today() ? 'carência até ' + fmtD(c.grace) : 'sem carência'), c.phone && 'tel. ' + c.phone].filter(Boolean).join(' · ');
}
function planCardHTML(p) {
  const c = p.plan;
  if (!c || !Object.values(c).some(Boolean)) return '';
  const d = (x) => Math.round((new Date(x + 'T12:00') - new Date(today() + 'T12:00')) / 864e5);
  let grace = '';
  if (c.grace) { const n = d(c.grace); grace = n > 0 ? `<span class="badge warn">Carência: faltam ${n} dia(s) (até ${fmtD(c.grace)})</span>` : `<span class="badge ok">✓ Carência cumprida</span>`; }
  let valid = '';
  if (c.valid) { const n = d(c.valid); valid = n < 0 ? `<span class="badge bad">Venceu em ${fmtD(c.valid)}</span>` : n <= 30 ? `<span class="badge warn">Renova em ${n} dia(s)</span>` : ''; }
  const row = (k, v) => v ? `<div><span>${k}</span><b>${esc(v)}</b></div>` : '';
  return `<h2>🪪 Carteirinha do convênio</h2><div class="plan-card">
    <div class="pc-top"><div><div class="pc-op">${esc(c.op || 'Plano de saúde')}</div>${c.name ? `<div class="pc-name">${esc(c.name)}</div>` : ''}</div><div class="pc-pet">${esc(p.name)}</div></div>
    ${c.card ? `<div class="pc-num">${esc(c.card)}</div>` : ''}
    <div class="pc-grid">${row('Titular', c.holder)}${row('Início', c.start && fmtD(c.start))}${row('Validade', c.valid && fmtD(c.valid))}${row('Mensalidade', c.price && 'R$ ' + c.price.replace(/^R\$\s*/, ''))}</div>
    ${grace || valid ? `<div class="pc-tags">${grace}${valid}</div>` : ''}
    ${c.notes ? `<p class="small" style="margin:8px 0 0">${esc(c.notes)}</p>` : ''}
    <div class="row" style="margin-top:10px">${c.phone ? `<a class="btn sm primary" href="tel:${digits(c.phone)}">📞 Ligar para a operadora</a>` : ''}${c.card ? `<button class="btn sm" data-copyplan="${esc(c.card)}">📋 Copiar nº</button>` : ''}</div>
  </div>`;
}
document.addEventListener('click', async (e) => {
  const b = e.target.closest('[data-copyplan]'); if (!b) return;
  try { await navigator.clipboard.writeText(b.dataset.copyplan); toast('Número copiado'); } catch { toast('Não deu para copiar'); }
});

/* ---------- Carteira de vacinação digital ---------- */
function carteiraData(p) {
  const asc = (l) => l.slice().sort((a, b) => (a.date || '').localeCompare(b.date || ''));
  const vac = asc(recsOf(p.id, 'vacina'));
  const verm = asc(recsOf(p.id, 'cuidado').filter((r) => r.kind === 'Vermífugo'));
  const pulga = asc(recsOf(p.id, 'cuidado').filter((r) => r.kind === 'Antipulgas / carrapatos'));
  const castr = p.neutered ? 'Sim' + (p.neuterDate ? ` (${fmtD(p.neuterDate)})` : '') : (p.neutered === false ? 'Não' : '');
  const info = [['Espécie', p.species], ['Raça', p.breed], ['Sexo', p.sex], ['Nascimento', p.birth ? fmtD(p.birth) : ''],
    ['Pelagem', p.color], ['Microchip', p.chip], ['Castrado(a)', castr], ['Tipo sanguíneo', p.blood]].filter((x) => x[1]);
  return { vac, verm, pulga, info };
}
/* Já existe uma dose/aplicação posterior do mesmo tipo? Então a "próxima" já foi feita */
function doneLater(r) {
  return state.records.some((o) => o !== r && o.petId === r.petId && o.type === r.type && (o.kind || '') === (r.kind || '')
    && (r.type !== 'vacina' || (o.name || '').trim().toLowerCase() === (r.name || '').trim().toLowerCase()) && (o.date || '') > (r.date || ''));
}
function renderCarteira(id) {
  const p = petById(id);
  setChrome('Carteira de vacinação', 'pet/' + id + '/vacina');
  const { vac, verm, pulga, info } = carteiraData(p);
  const nx = (r) => !r.nextDate ? '—' : doneLater(r) ? `<span class="muted">${fmtD(r.nextDate)} ✓</span>` : `<span class="${r.nextDate < today() ? 'late' : ''}">${fmtD(r.nextDate)}</span>`;
  const table = (title, list, cols) => `<h3>${title}</h3>` + (list.length
    ? `<div class="tw"><table class="ct"><thead><tr>${cols.map((c) => `<th class="${c[2] || ''}">${c[0]}</th>`).join('')}</tr></thead><tbody>${list.map((r) => `<tr>${cols.map((c) => `<td class="${c[2] || ''}">${c[1](r)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`
    : `<p class="muted small">Nenhum registro ainda.</p>`);
  view.innerHTML = `<div class="carteira" id="carteira">
    <div class="ch"><div class="ct-title">🐾 Carteira de Vacinação</div><div class="small">Meus Pets</div></div>
    <div class="cp">${avatarHTML(p, 'lg')}<div><h2>${esc(p.name)}</h2>
      <div class="cinfo">${info.map(([k, v]) => `<div><b>${k}:</b> ${esc(v)}</div>`).join('')}</div></div></div>
    ${table('💉 Vacinas', vac, [['Data', (r) => fmtD(r.date)], ['Vacina', (r) => esc(r.name)], ['Lote', (r) => esc(r.lote || '—')], ['Veterinário', (r) => esc(r.vet || '—'), 'hide-sm'], ['Próx. dose', nx]])}
    ${table('🪱 Vermífugos', verm, [['Data', (r) => fmtD(r.date)], ['Produto', (r) => esc(r.name || '—')], ['Próxima', nx]])}
    ${table('🐜 Antipulgas / carrapatos', pulga, [['Data', (r) => fmtD(r.date)], ['Produto', (r) => esc(r.name || '—')], ['Próxima', nx]])}
    <div class="muted small" style="margin-top:10px">Emitida em ${fmtD(today())}</div>
  </div>
  <div class="row noprint" style="margin-top:14px;gap:8px;flex-wrap:wrap">
    <button class="btn primary" id="cShare">📤 Compartilhar imagem</button>
    <button class="btn" id="cPrint">📄 Salvar PDF / imprimir</button>
    <button class="btn" id="cAdd">+ Vacina</button>
  </div>
  <p class="muted small noprint">A imagem pode ser enviada no WhatsApp ou mostrada no veterinário. Para PDF, escolha "Salvar como PDF" na tela de impressão.</p>`;
  $('#cPrint').onclick = () => { const t = document.title; document.title = `Carteira de vacinacao ${p.name}`; window.print(); setTimeout(() => (document.title = t), 1000); };
  $('#cAdd').onclick = () => openRecordForm({ type: 'vacina', petId: id });
  $('#cShare').onclick = () => shareCarteira(p);
}
async function carteiraCanvas(p) {
  const { vac, verm, pulga, info } = carteiraData(p);
  const W = 1080, pad = 48, S = 2;
  const sections = [['Vacinas', vac, true], ['Vermífugos', verm, false], ['Antipulgas / carrapatos', pulga, false]];
  const rowH = 58;
  let H = 200 + 260 + Math.ceil(info.length / 2) * 0 + 40;
  sections.forEach(([, l]) => (H += 90 + Math.max(l.length, 1) * rowH + 20));
  H += 80;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d');
  const font = (w, sz) => (g.font = `${w} ${sz}px Nunito, system-ui, sans-serif`);
  g.fillStyle = '#fff7fa'; g.fillRect(0, 0, W, H);
  const rr = (x, y, w, h, r, fill) => { g.beginPath(); g.roundRect(x, y, w, h, r); g.fillStyle = fill; g.fill(); };
  rr(0, 0, W, 170, 0, '#ffc8dd');
  g.fillStyle = '#6b2f4e'; font(800, 54); g.fillText('🐾 Carteira de Vacinação', pad, 95);
  font(600, 28); g.fillText('Meus Pets · emitida em ' + fmtD(today()), pad, 140);
  let y = 200;
  rr(pad, y, W - pad * 2, 240, 28, '#ffffff');
  // foto
  const cx = pad + 120, cy = y + 120, rad = 90;
  g.save(); g.beginPath(); g.arc(cx, cy, rad, 0, Math.PI * 2); g.fillStyle = '#ffe5ec'; g.fill(); g.clip();
  if (p.photo) { const img = new Image(); img.src = p.photo; await img.decode().catch(() => {}); if (img.width) { const k = Math.max(rad * 2 / img.width, rad * 2 / img.height); g.drawImage(img, cx - img.width * k / 2, cy - img.height * k / 2, img.width * k, img.height * k); } }
  else { font(400, 100); g.textAlign = 'center'; g.fillText(petIcon(p), cx, cy + 35); g.textAlign = 'left'; }
  g.restore();
  const tx = pad + 250;
  g.fillStyle = '#3d2a35'; font(800, 48); g.fillText(p.name, tx, y + 70);
  font(500, 25);
  info.slice(0, 8).forEach(([k, v], i) => {
    const col = i % 2, row = Math.floor(i / 2);
    const t = `${k}: ${v}`;
    g.fillStyle = '#6d5a66'; g.fillText(t.length > 30 ? t.slice(0, 29) + '…' : t, tx + col * 370, y + 115 + row * 34);
  });
  y += 270;
  for (const [title, list, isVac] of sections) {
    g.fillStyle = '#d9659a'; font(800, 36); g.fillText(title, pad, y + 40); y += 60;
    const cols = isVac ? [['Data', 0], ['Vacina', 170], ['Lote', 520], ['Próx. dose', 760]] : [['Data', 0], ['Produto', 170], ['Próxima', 760]];
    rr(pad, y, W - pad * 2, 44, 12, '#ffe5ec');
    g.fillStyle = '#6b2f4e'; font(800, 24); cols.forEach(([h, x]) => g.fillText(h, pad + 18 + x, y + 30)); y += 50;
    if (!list.length) { g.fillStyle = '#9a8792'; font(500, 24); g.fillText('Nenhum registro ainda.', pad + 18, y + 34); y += rowH; }
    list.forEach((r, i) => {
      if (i % 2) rr(pad, y, W - pad * 2, rowH - 4, 10, '#ffffff');
      const cut = (t, n) => (t && t.length > n ? t.slice(0, n - 1) + '…' : t || '—');
      const vals = isVac ? [fmtD(r.date), cut(r.name, 22), cut(r.lote, 14), r.nextDate ? fmtD(r.nextDate) : '—'] : [fmtD(r.date), cut(r.name, 36), r.nextDate ? fmtD(r.nextDate) : '—'];
      font(600, 25);
      const dl = doneLater(r); if (dl && r.nextDate) vals[vals.length - 1] += ' ✓';
      vals.forEach((v, j) => { g.fillStyle = j === vals.length - 1 && r.nextDate ? (dl ? '#9a8792' : r.nextDate < today() ? '#c0392b' : '#3d2a35') : '#3d2a35'; g.fillText(v, pad + 18 + cols[j][1], y + 36); });
      y += rowH;
    });
    y += 30;
  }
  return c;
}
async function shareCarteira(p) {
  try {
    await document.fonts?.ready;
    const c = await carteiraCanvas(p);
    const blob = await new Promise((res) => c.toBlob(res, 'image/png'));
    const name = `carteira-vacinacao-${p.name.toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '-')}.png`;
    const file = new File([blob], name, { type: 'image/png' });
    if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file], title: 'Carteira de vacinação · ' + p.name }); return; }
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    toast('Imagem salva 🐾');
  } catch (e) { if (e.name !== 'AbortError') toast('Não consegui gerar a imagem'); }
}

/* ---------- Histórico completo (ficha + todos os registros) para PDF ---------- */
const histUI = { from: '' };
function renderHistorico(id) {
  const p = petById(id);
  setChrome('Histórico completo', 'pet/' + id);
  const inP = (r) => !histUI.from || (r.date || '') >= histUI.from;
  const asc = (l) => l.filter(inP).sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  const rs = (t) => asc(recsOf(p.id, t));
  const castr = p.neutered ? 'Sim' + (p.neuterDate ? ` (${fmtD(p.neuterDate)})` : '') : (p.neutered === false ? 'Não' : '');
  const lastW = recsOf(p.id, 'peso')[0];
  const info = [['Espécie', p.species], ['Raça', p.breed], ['Sexo', p.sex], ['Nascimento', p.birth ? `${fmtD(p.birth)} (${age(p.birth)})` : ''],
    ['Pelagem / cor', p.color], ['Microchip', p.chip], ['Castrado(a)', castr], ['Tipo sanguíneo', p.blood],
    ['Peso atual', lastW ? `${wTxt(lastW.kg, p)} (${fmtD(lastW.date)})` : ''], ['Peso ideal', idealKg(p) ? wTxt(idealKg(p), p) : ''],
    ['Veterinário', p.vet], ['Telefone do vet', p.vetPhone], ['Plano de saúde', planLine(p)]].filter((x) => x[1]);
  const e = (v) => esc(v || '—');
  const nx = (r) => !r.nextDate ? '—' : doneLater(r) ? `${fmtD(r.nextDate)} ✓` : `<span class="${r.nextDate < today() ? 'late' : ''}">${fmtD(r.nextDate)}</span>`;
  const table = (title, list, cols) => !list.length ? '' : `<h3>${title} <span class="badge">${list.length}</span></h3><div class="tw"><table class="ct"><thead><tr>${cols.map((c) => `<th>${c[0]}</th>`).join('')}</tr></thead>
    <tbody>${list.map((r) => `<tr>${cols.map((c) => `<td>${c[1](r)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  const obs = (r) => esc(r.notes || '');
  const sections = [
    table('🩺 Saúde (consultas, exames, doenças, alergias)', rs('saude'), [['Data', (r) => fmtD(r.date)], ['Tipo', (r) => e(r.kind)], ['Descrição', (r) => e(r.name)], ['Veterinário', (r) => e(r.vet)], ['Retorno', nx], ['Obs.', obs]]),
    table('💉 Vacinas', rs('vacina'), [['Data', (r) => fmtD(r.date)], ['Vacina', (r) => e(r.name)], ['Lote', (r) => e(r.lote)], ['Veterinário', (r) => e(r.vet)], ['Próx. dose', nx]]),
    table('💊 Medicamentos', rs('remedio'), [['Início', (r) => fmtD(r.date)], ['Medicamento', (r) => e(r.name)], ['Dosagem', (r) => e(r.dose)], ['Frequência', (r) => e(r.freq)], ['Duração', (r) => r.days ? r.days + ' dias' : 'contínuo'], ['Motivo', (r) => e(r.reason)]]),
    table('🛁 Cuidados (vermífugo, antipulgas, banho…)', rs('cuidado'), [['Data', (r) => fmtD(r.date)], ['Tipo', (r) => e(r.kind)], ['Produto / local', (r) => e(r.name)], ['Próxima', nx]]),
    table('⚖️ Peso', rs('peso'), [['Data', (r) => fmtD(r.date)], ['Peso', (r) => wTxt(r.kg, p)], ['Obs.', obs]]),
    table('🥣 Alimentação', rs('alimentacao'), [['Desde', (r) => fmtD(r.date)], ['Marca', (r) => e(r.brand)], ['Tipo', (r) => e(r.kind)], ['Sabor', (r) => e(r.flavor)], ['Quantidade', (r) => e(r.amount)]]),
    table('📝 Observações', rs('nota'), [['Data', (r) => fmtD(r.date)], ['Título', (r) => e(r.name)], ['Observação', obs]]),
    table('📁 Documentos guardados no app', rs('documento'), [['Data', (r) => fmtD(r.date)], ['Tipo', (r) => e(r.kind)], ['Título', (r) => e(r.name)], ['Arquivos', (r) => recFiles(r).length]]),
  ].join('');
  const periods = [['', 'Tudo'], [addMonths(-12), 'Último ano'], [addMonths(-6), '6 meses'], [addMonths(-3), '3 meses']];
  view.innerHTML = `<div class="chips noprint" style="margin-bottom:10px">${periods.map(([v, l]) => `<button class="chip ${histUI.from === v ? 'active' : ''}" data-from="${v}">${l}</button>`).join('')}</div>
  <div class="carteira">
    <div class="ch"><div class="ct-title">🐾 Histórico de saúde · ${esc(p.name)}</div><div class="small">Meus Pets · emitido em ${fmtD(today())}${histUI.from ? ` · registros desde ${fmtD(histUI.from)}` : ''}</div></div>
    <div class="cp">${avatarHTML(p, 'lg')}<div><h2>${esc(p.name)}</h2><div class="cinfo">${info.map(([k, v]) => `<div><b>${k}:</b> ${esc(v)}</div>`).join('')}</div></div></div>
    ${p.notes ? `<h3>Observações gerais</h3><p class="small">${esc(p.notes)}</p>` : ''}
    ${sections || '<p class="muted">Nenhum registro nesse período.</p>'}
  </div>
  <div class="row noprint" style="margin-top:14px;gap:8px;flex-wrap:wrap"><button class="btn primary" id="hPrint">📄 Exportar PDF</button>
    <button class="btn" id="hCart">🪪 Carteira de vacinação</button></div>
  <p class="muted small noprint">Ao tocar em "Exportar PDF", escolha <b>Salvar como PDF</b> na tela que abrir. Depois é só enviar pelo WhatsApp ou e-mail.</p>`;
  view.querySelectorAll('[data-from]').forEach((b) => (b.onclick = () => { histUI.from = b.dataset.from; renderHistorico(id); }));
  $('#hPrint').onclick = () => { const t = document.title; document.title = `Historico ${p.name} ${today()}`; window.print(); setTimeout(() => (document.title = t), 1000); };
  $('#hCart').onclick = () => go('carteira/' + id);
}
function addMonths(n) { const d = new Date(); d.setMonth(d.getMonth() + n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }

/* ---------- Evolução do peso: vários pets no mesmo gráfico ---------- */
const LINE_COLORS = ['#d9659a', '#5b9bd5', '#e6a23c', '#4caf7d', '#9b7fd1', '#e0603f', '#2fb3b0', '#b8a019', '#8d6e63', '#3f5fbf', '#a3b84a', '#c04fd0'];
const pesoUI = { sel: null, period: 'tudo', mode: 'kg' };
function renderPesos() {
  setChrome('Evolução do peso', 'home');
  const withW = state.pets.filter((p) => recsOf(p.id, 'peso').some((r) => r.kg != null && r.date));
  const color = (p) => LINE_COLORS[state.pets.indexOf(p) % LINE_COLORS.length];
  if (!withW.length) {
    view.innerHTML = `<div class="empty"><div class="big">⚖️</div><p>Ainda não há pesagens. Registre o peso na aba ⚖️ Peso de cada pet e a evolução aparece aqui.</p></div>`;
    return;
  }
  if (!pesoUI.sel) {
    const cats = withW.filter((p) => p.species === 'Gato');
    pesoUI.sel = new Set((cats.length && cats.length < withW.length ? cats : withW).map((p) => p.id));
  }
  const groups = [['todos', '🐾 Todos', withW]];
  for (const sp of knownSpecies()) {
    const l = withW.filter((p) => p.species === sp);
    if (l.length && l.length < withW.length) { const t = spPlural(sp).slice(3); groups.push([scopeKey(sp), `${SPECIES[sp] || '🐾'} ${t[0].toUpperCase() + t.slice(1)}`, l]); }
  }
  const same = (l) => l.length === pesoUI.sel.size && l.every((p) => pesoUI.sel.has(p.id));
  const periods = [['3m', '3 meses', 3], ['6m', '6 meses', 6], ['1a', '1 ano', 12], ['tudo', 'Tudo', 0]];
  const per = periods.find((x) => x[0] === pesoUI.period);
  let from = '';
  if (per[2]) { const d = new Date(); d.setMonth(d.getMonth() - per[2]); from = d.toISOString().slice(0, 10); }
  const series = withW.filter((p) => pesoUI.sel.has(p.id)).map((p) => {
    const all = recsOf(p.id, 'peso').filter((r) => r.kg != null && r.date).sort((a, b) => a.date.localeCompare(b.date));
    const pts = all.filter((r) => !from || r.date >= from);
    return { p, pts, all, color: color(p) };
  }).filter((s) => s.pts.length);
  const chips = `<div class="chips">${groups.map(([k, lbl, l]) => `<button class="chip ${same(l) ? 'active' : ''}" data-grp="${k}">${lbl}</button>`).join('')}</div>
    <div class="chips" style="margin-top:6px;flex-wrap:wrap">${withW.map((p) => `<button class="chip ${pesoUI.sel.has(p.id) ? 'active' : ''}" data-pp="${p.id}"><span style="display:inline-block;width:10px;height:10px;border-radius:50%;background:${color(p)};margin-right:6px"></span>${esc(p.name)}</button>`).join('')}</div>
    <div class="chips" style="margin-top:6px;flex-wrap:wrap">${periods.map(([k, l]) => `<button class="chip ${pesoUI.period === k ? 'active' : ''}" data-per="${k}">${l}</button>`).join('')}
      <button class="chip ${pesoUI.mode === 'kg' ? 'active' : ''}" data-mode="kg">kg</button><button class="chip ${pesoUI.mode === 'pct' ? 'active' : ''}" data-mode="pct">% de variação</button></div>`;
  let html = chips;
  html += series.length ? multiWeightChart(series, pesoUI.mode) : `<p class="muted">Nenhuma pesagem nesse período para os pets escolhidos.</p>`;
  if (series.length) {
    html += `<div class="list">${series.map((s) => {
      const last = s.all[s.all.length - 1], prev = s.all[s.all.length - 2];
      const dif = prev ? Number(last.kg) - Number(prev.kg) : null;
      const ideal = idealKg(s.p) || null;
      const kg = (v) => wTxt(v, s.p);
      return `<div class="item" data-gp="${s.p.id}">${avatarHTML(s.p)}
        <div class="body"><div class="t"><span style="display:inline-block;width:10px;height:10px;border-radius:50%;background:${s.color};margin-right:6px"></span>${esc(s.p.name)} · ${kg(Number(last.kg))}</div>
        <div class="s">última pesagem ${fmtD(last.date)}${dif != null ? ` · ${dif > 0 ? '▲ +' : dif < 0 ? '▼ ' : '= '}${dif ? kg(dif) : 'igual'} desde ${fmtD(prev.date)}` : ''}${ideal ? ` · ideal ${kg(ideal)}` : ''}</div></div></div>`;
    }).join('')}</div>`;
  }
  html += `<p class="muted small">Toque nos nomes para mostrar ou esconder cada pet. Em "% de variação" dá para comparar gatos e cães juntos, porque cada linha começa em 0%.</p>`;
  view.innerHTML = html;
  view.querySelectorAll('[data-grp]').forEach((b) => (b.onclick = () => { pesoUI.sel = new Set(groups.find((g) => g[0] === b.dataset.grp)[2].map((p) => p.id)); renderPesos(); }));
  view.querySelectorAll('[data-pp]').forEach((b) => (b.onclick = () => { const id = b.dataset.pp; pesoUI.sel.has(id) ? pesoUI.sel.delete(id) : pesoUI.sel.add(id); renderPesos(); }));
  view.querySelectorAll('[data-per]').forEach((b) => (b.onclick = () => { pesoUI.period = b.dataset.per; renderPesos(); }));
  view.querySelectorAll('[data-mode]').forEach((b) => (b.onclick = () => { pesoUI.mode = b.dataset.mode; renderPesos(); }));
  view.querySelectorAll('[data-gp]').forEach((b) => (b.onclick = () => go('pet/' + b.dataset.gp + '/peso')));
}
function multiWeightChart(series, mode) {
  const W = 420, H = 260, L = 54, R = 10, T = 12, B = 30;
  const val = (s, r) => mode === 'pct' ? ((Number(r.kg) / Number(s.pts[0].kg)) - 1) * 100 : Number(r.kg);
  const allX = [], allY = [];
  series.forEach((s) => s.pts.forEach((r) => { allX.push(parseD(r.date).getTime()); allY.push(val(s, r)); }));
  let x0 = Math.min(...allX), x1 = Math.max(...allX); if (x0 === x1) { x0 -= 864e5 * 3; x1 += 864e5 * 3; }
  let y0 = Math.min(...allY), y1 = Math.max(...allY);
  const padY = Math.max((y1 - y0) * 0.12, mode === 'pct' ? 2 : 0.2); y0 -= padY; y1 += padY;
  if (mode === 'kg' && y0 < 0) y0 = 0;
  const X = (v) => L + ((v - x0) / (x1 - x0)) * (W - L - R), Y = (v) => T + (1 - (v - y0) / (y1 - y0)) * (H - T - B);
  const fmtY = (v) => mode === 'pct' ? (v > 0 ? '+' : '') + Math.round(v) + '%' : v.toFixed(1).replace('.', ',');
  let grid = '';
  for (let i = 0; i <= 4; i++) {
    const v = y0 + ((y1 - y0) * i) / 4;
    grid += `<line class="axis" x1="${L}" x2="${W - R}" y1="${Y(v)}" y2="${Y(v)}"/><text class="lbl" x="${L - 6}" y="${Y(v) + 4}" text-anchor="end">${fmtY(v)}</text>`;
  }
  if (mode === 'pct' && y0 < 0 && y1 > 0) grid += `<line x1="${L}" x2="${W - R}" y1="${Y(0)}" y2="${Y(0)}" stroke="var(--muted)" stroke-dasharray="4 4"/>`;
  const lines = series.map((s) => {
    const xy = s.pts.map((r) => [X(parseD(r.date).getTime()), Y(val(s, r))]);
    const d = xy.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
    return `<path d="${d}" fill="none" stroke="${s.color}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>` +
      xy.map(([x, y], i) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4" fill="${s.color}"><title>${esc(s.p.name)} · ${fmtD(s.pts[i].date)}: ${wTxt(s.pts[i].kg, s.p)}</title></circle>`).join('');
  }).join('');
  const d0 = new Date(x0), d1 = new Date(x1);
  const f = (d) => d.toLocaleDateString(LOC());
  return `<div class="card"><svg class="chart big" viewBox="0 0 ${W} ${H}" role="img" aria-label="Evolução do peso dos pets">${grid}${lines}
    <text class="lbl" x="${L}" y="${H - 8}">${f(d0)}</text><text class="lbl" x="${W - R}" y="${H - 8}" text-anchor="end">${f(d1)}</text></svg></div>`;
}

function weightChart(list) {
  const pts = list.filter((r) => r.kg != null && r.date).slice().sort((a, b) => a.date.localeCompare(b.date));
  if (pts.length < 2) return pts.length ? '' : '';
  const W = 600, H = 220, L = 44, R = 14, T = 14, B = 30;
  const wp = petById(pts[0].petId), wg = wUnitOf(wp) === 'g';
  const xs = pts.map((p) => parseD(p.date).getTime()), ys = pts.map((p) => Number(p.kg) * (wg ? 1000 : 1));
  let x0 = Math.min(...xs), x1 = Math.max(...xs); if (x0 === x1) x1 = x0 + 1;
  let y0 = Math.min(...ys), y1 = Math.max(...ys); const padY = Math.max((y1 - y0) * 0.15, wg ? 2 : 0.2); y0 -= padY; y1 += padY;
  const X = (v) => L + ((v - x0) / (x1 - x0)) * (W - L - R), Y = (v) => T + (1 - (v - y0) / (y1 - y0)) * (H - T - B);
  const path = pts.map((p, i) => `${i ? 'L' : 'M'}${X(xs[i]).toFixed(1)},${Y(ys[i]).toFixed(1)}`).join(' ');
  let grid = '';
  for (let i = 0; i <= 3; i++) {
    const v = y0 + ((y1 - y0) * i) / 3;
    grid += `<line class="axis" x1="${L}" x2="${W - R}" y1="${Y(v)}" y2="${Y(v)}"/><text class="lbl" x="${L - 6}" y="${Y(v) + 4}" text-anchor="end">${v.toFixed(wg ? 0 : 1).replace('.', ',')}</text>`;
  }
  const first = pts[0], last = pts[pts.length - 1];
  return `<div class="card"><svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Gráfico de peso">${grid}
    <path class="line" d="${path}"/>${pts.map((p, i) => `<circle class="dot" cx="${X(xs[i])}" cy="${Y(ys[i])}" r="4"><title>${fmtD(p.date)}: ${wTxt(p.kg, wp)}</title></circle>`).join('')}
    <text class="lbl" x="${L}" y="${H - 8}">${fmtD(first.date)}</text><text class="lbl" x="${W - R}" y="${H - 8}" text-anchor="end">${fmtD(last.date)}</text></svg></div>`;
}

/* Linha do tempo: tudo que aconteceu, do mais novo ao mais antigo, separado por mês */
/* "Ver mais": listas longas mostram só o começo; o resto entra quando a pessoa pede (deixa o app leve com anos de registros) */
const moreChunks = new Map();
function moreButton(chunks) {
  if (!chunks.length) return '';
  const k = uid(); moreChunks.set(k, chunks);
  return `<button type="button" class="btn more-btn" data-more="${k}">Ver mais antigos</button>`;
}
document.addEventListener('click', (e) => {
  const b = e.target.closest && e.target.closest('[data-more]'); if (!b) return;
  const chunks = moreChunks.get(b.dataset.more) || []; moreChunks.delete(b.dataset.more);
  const next = chunks.shift(); if (!next) { b.remove(); return; }
  const box = document.createElement('div'); box.innerHTML = next() + moreButton(chunks);
  bindItems(box); b.replaceWith(...box.childNodes);
});
function timelineHTML(records, showWho) {
  const list = records.filter((r) => r.date).sort((a, b) => b.date.localeCompare(a.date) || (b.created || 0) - (a.created || 0));
  if (!list.length) return `<div class="empty"><div class="big">🕒</div><p>Ainda não há registros. Tudo o que você registrar aparece aqui, mês a mês.</p></div>`;
  const byMonth = new Map();
  list.forEach((r) => { const k = r.date.slice(0, 7); if (!byMonth.has(k)) byMonth.set(k, []); byMonth.get(k).push(r); });
  const monthHTML = ([k, rs]) => {
    const [y, m] = k.split('-').map(Number);
    const label = new Date(y, m - 1, 1).toLocaleDateString(LOC(), { month: 'long', year: 'numeric' });
    const spent = rs.reduce((t, r) => t + (Number(r.cost) || 0), 0);
    return `<h2 class="month">${esc(label.charAt(0).toUpperCase() + label.slice(1))} <span class="badge">${rs.length}</span>${spent ? ` <span class="badge warn">${money(spent)}</span>` : ''}</h2>
      <div class="list timeline">${rs.map((r) => recordItem(r, showWho)).join('')}</div>`;
  };
  // 3 meses de cara; depois, de 6 em 6
  const months = [...byMonth.entries()], first = months.slice(0, 3), rest = [];
  for (let i = 3; i < months.length; i += 6) { const part = months.slice(i, i + 6); rest.push(() => part.map(monthHTML).join('')); }
  return first.map(monthHTML).join('') + moreButton(rest);
}
let agendaMode = 'proximos';
function renderAgenda() {
  setChrome('Agenda');
  const rem = reminders();
  const late = rem.filter((x) => x.when < today());
  const next = rem.filter((x) => x.when >= today());
  let h = `<div class="chips" style="margin-bottom:12px"><button class="chip ${agendaMode === 'proximos' ? 'active' : ''}" data-am="proximos">📅 Próximos</button>
    <button class="chip ${agendaMode === 'mes' ? 'active' : ''}" data-am="mes">🗓️ Mês</button>
    <button class="chip ${agendaMode === 'historico' ? 'active' : ''}" data-am="historico">🕒 Linha do tempo</button></div>`;
  if (agendaMode === 'mes') {
    view.innerHTML = h + '<div id="calBox"></div>';
    view.querySelectorAll('[data-am]').forEach((b) => (b.onclick = () => { agendaMode = b.dataset.am; renderAgenda(); }));
    renderCalendar($('#calBox'));
    return;
  }
  if (agendaMode === 'historico') {
    view.innerHTML = h + timelineHTML(state.records.filter((r) => petById(r.petId) || (r.type === 'despesa' && !r.petId)), true);
    view.querySelectorAll('[data-am]').forEach((b) => (b.onclick = () => { agendaMode = b.dataset.am; renderAgenda(); }));
    bindItems();
    return;
  }
  h += `<div class="row"><button class="btn sm" id="ics">📲 Enviar lembretes para o calendário do celular</button>
    <button class="btn sm" id="notif">🔔 Ativar avisos</button></div>`;
  h += tcatLegend();
  if (late.length) h += `<h2>Atrasados <span class="badge bad">${late.length}</span></h2>${agendaList(late)}`;
  h += `<h2>Próximos</h2>` + (next.length ? agendaList(next)
    : `<div class="empty"><div class="big">📅</div><p>Sem compromissos. Ao registrar vacinas, cuidados ou consultas, preencha a "próxima data" para criar lembretes.</p></div>`);
  view.innerHTML = h;
  view.querySelectorAll('[data-am]').forEach((b) => (b.onclick = () => { agendaMode = b.dataset.am; renderAgenda(); }));
  bindItems();
  $('#ics').onclick = exportICS;
  $('#notif').onclick = enableNotifications;
  if (state.pets.length) fab(() => pickPet((pid) => openRecordForm({ type: 'evento', petId: pid })), 'Novo compromisso');
}

let gastosFilter = { period: 'outro', month: '', pet: '', cat: '' };
function renderGastos() {
  setChrome('Gastos');
  const now = new Date();
  const ymOf = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
  const thisM = ymOf(now), prevM = ymOf(new Date(now.getFullYear(), now.getMonth() - 1, 1)), y = String(now.getFullYear());
  const f = gastosFilter;
  const selM = f.period === 'mes' ? thisM : f.period === 'passado' ? prevM : f.period === 'outro' ? (f.month || thisM) : '';
  const inPeriod = (d) => selM ? (d || '').startsWith(selM) : f.period === 'ano' ? (d || '').startsWith(y) : true;
  const okPet = (r) => !f.pet || (f.pet === '__geral' ? !petById(r.petId) : r.petId === f.pet);
  const base = state.records.filter((r) => Number(r.cost) > 0 && r.date && (petById(r.petId) || (r.type === 'despesa' && !r.petId)) && okPet(r)).flatMap(costParts);
  const futureParc = base.filter((r) => r._parcel && r.date.slice(0, 7) > thisM);
  const inP = base.filter((r) => inPeriod(r.date));
  const recs = inP.filter((r) => !f.cat || finCategory(r) === f.cat).sort((a, b) => b.date.localeCompare(a.date));
  const sum = (l) => l.reduce((s, r) => s + Number(r.cost), 0);
  const totalP = sum(inP), total = sum(recs);
  const byCat = {}; inP.forEach((r) => { const c = finCategory(r); byCat[c] = (byCat[c] || 0) + Number(r.cost); });
  const cats = Object.entries(byCat).sort((a, b) => b[1] - a[1]);
  const max = cats[0]?.[1] || 1;
  const budgets = state.settings.budgets || {};
  const mName = (ym) => { const [yy, mm] = ym.split('-').map(Number); const t = new Date(yy, mm - 1, 1).toLocaleDateString(LOC(), { month: 'long', year: 'numeric' }); return t[0].toUpperCase() + t.slice(1); };
  const perLabel = selM ? mName(selM) : f.period === 'ano' ? 'em ' + y : 'no total';

  let h = `<div class="chips" style="flex-wrap:wrap">${[['tudo', 'Tudo']].map(([k, l]) => `<button class="chip ${f.period === k ? 'active' : ''}" data-per="${k}">${l}</button>`).join('')}
    <label class="chip ${f.period === 'outro' ? 'active' : ''}">📅 ${f.period === 'outro' ? esc(mName(selM)) : 'Escolher mês'}<input type="month" id="gMonth" value="${selM || thisM}" style="width:0;height:0;opacity:0;border:0;padding:0"></label></div>
    <div class="chips" style="margin-top:6px">
    <button class="chip ${!f.pet ? 'active' : ''}" data-gpet="">Todos</button>
    <button class="chip ${f.pet === '__geral' ? 'active' : ''}" data-gpet="__geral">🏠 Gerais</button>
    ${state.pets.map((p) => `<button class="chip ${f.pet === p.id ? 'active' : ''}" data-gpet="${p.id}">${petIcon(p)} ${esc(p.name)}</button>`).join('')}</div>`;
  { const dg = dupGroups(); if (dg.length) h += `<div class="card warn-box" style="margin-top:10px">⚠️ <b>Encontrei ${dg.length} registro(s) com o custo repetido em vários pets</b>
    <div class="small">Ex.: ${esc(TYPES[dg[0][0].type].title(dg[0][0]))}, ${money(dg[0][0].cost)} em ${dg[0].length} pets. Isso pode estar aumentando os totais.</div>
    <button class="btn sm primary" id="fixDup" style="margin-top:8px">Revisar e corrigir</button></div>`; }
  if (f.pet && f.pet !== '__geral') h += `<p class="muted small">Mostrando só os gastos deste pet. Os gastos gerais (ração, areia da casa toda…) ficam em "🏠 Gerais".</p>`;
  // comparação com o mês anterior
  let cmp = '';
  if (selM) {
    const [yy, mm] = selM.split('-').map(Number); const pm = ymOf(new Date(yy, mm - 2, 1));
    const prevT = sum(base.filter((r) => r.date.startsWith(pm)));
    if (prevT > 0) { const d = (totalP - prevT) / prevT * 100; cmp = `<div class="l">${d > 0 ? '▲' : '▼'} ${Math.abs(Math.round(d))}% vs mês anterior</div>`; }
  }
  const monthsWith = new Set(inP.map((r) => r.date.slice(0, 7))).size || 1;
  h += `<div class="stats" style="margin-top:12px"><div class="stat"><div class="v">${money(totalP)}</div><div class="l">Total ${esc(perLabel)}</div>${cmp}</div>
    ${selM ? `<div class="stat"><div class="v">${cats.length}</div><div class="l">Categorias com gasto</div></div>` : `<div class="stat"><div class="v">${money(totalP / monthsWith)}</div><div class="l">Média por mês</div></div>`}
    <div class="stat"><div class="v">${inP.length}</div><div class="l">Lançamentos</div></div>
    ${futureParc.length ? `<div class="stat"><div class="v">${money(sum(futureParc))}</div><div class="l">Parcelas a pagar nos próximos meses (${futureParc.length})</div></div>` : ''}</div>`;
  if (typeof gastosTopHTML === 'function') h += gastosTopHTML({ selM, thisM, f, base, mName });
  // por categoria
  const budgetCats = Object.keys(budgets).filter((c) => budgets[c] > 0 && !byCat[c]);
  h += `<h2>Por categoria <button class="btn sm" id="gBudget" style="float:right">🎯 Limites por mês</button></h2>`;
  if (cats.length || (selM && budgetCats.length)) {
    h += `<div class="card">${cats.concat(selM ? budgetCats.map((c) => [c, 0]) : []).map(([c, v]) => {
      const bud = selM && budgets[c] > 0 ? budgets[c] : 0;
      const pct = totalP ? Math.round((v / totalP) * 100) : 0;
      const w = bud ? Math.min(100, (v / bud) * 100) : (v / max) * 100;
      const over = bud && v > bud;
      return `<button class="cat-row ${f.cat === c ? 'sel' : ''}" data-gcat="${esc(c)}"><span class="cn">${catIcon(c)} ${esc(c)}</span>
        <div class="bar-wrap"><div class="bar ${over ? 'over' : bud && v > bud * 0.8 ? 'near' : ''}" style="width:${w}%"></div></div>
        <span class="cv"><b>${money(v)}</b><small>${bud ? `de ${money(bud)}${over ? ' · passou!' : ''}` : pct + '%'}</small></span></button>`;
    }).join('')}</div><p class="muted small">Toque numa categoria para ver só os lançamentos dela.</p>`;
  } else h += `<p class="muted">Nenhum gasto ${selM ? 'em ' : ''}${esc(selM ? perLabel.toLowerCase() : perLabel)}.</p>`;
  // por mês (12 meses)
  const lastM = base.reduce((m, r) => (r.date.slice(0, 7) > m ? r.date.slice(0, 7) : m), thisM);
  const end = selM && selM > lastM ? selM : selM && selM < thisM ? selM : lastM;
  const [ey, em] = end.split('-').map(Number);
  const months = [...Array(12)].map((_, i) => ymOf(new Date(ey, em - 12 + i, 1)));
  const baseC = base.filter((r) => !f.cat || finCategory(r) === f.cat);
  const byM = months.map((m) => [m, sum(baseC.filter((r) => r.date.startsWith(m)))]);
  const maxM = Math.max(...byM.map((x) => x[1]), 1);
  if (byM.some((x) => x[1] > 0)) {
    h += `<h2>Por mês${f.cat ? ` · ${catIcon(f.cat)} ${esc(f.cat)}` : ''}</h2><div class="card"><div class="mchart">${byM.map(([m, v]) => {
      const [yy, mm] = m.split('-').map(Number);
      const lbl = new Date(yy, mm - 1, 1).toLocaleDateString(LOC(), { month: 'short' }).replace('.', '');
      return `<button class="mcol ${m === selM ? 'sel' : ''} ${m > thisM ? 'fut' : ''}" data-gm="${m}" title="${esc(mName(m))}: ${money(v)}"><span class="mv">${v ? money(v).replace(/[^\d.,]/g, '').replace(/[.,]\d\d$/, '') : ''}</span><span class="mb" style="height:${(v / maxM) * 85}%"></span><span class="ml">${lbl}</span></button>`;
    }).join('')}</div></div><p class="muted small">Toque num mês para ver os gastos dele.</p>`;
  }
  if (typeof gastosMoreHTML === 'function') h += gastosMoreHTML({ selM, thisM, f, base, inP, mName, perLabel });
  // lojas no período
  const shops = {};
  inP.filter((r) => !f.cat || finCategory(r) === f.cat).forEach((r) => { const k = (r.shop || '').trim(); if (!k) return; const s2 = shops[k.toLowerCase()] || (shops[k.toLowerCase()] = { name: k, total: 0, n: 0 }); s2.total += Number(r.cost); s2.n++; });
  const sl = Object.values(shops).sort((a, b) => b.total - a.total);
  if (sl.length) h += `<h2>🛒 Por loja · ${esc(perLabel)}</h2><div class="card">${sl.map((x) => `<div class="cat-row" style="cursor:default"><span class="cn">🛒 ${esc(x.name)}</span>
    <div class="bar-wrap"><div class="bar" style="width:${(x.total / sl[0].total) * 100}%"></div></div><span class="cv"><b>${money(x.total)}</b><small>${x.n} compra(s)</small></span></div>`).join('')}</div>`;
  // marcas (todas as compras, sem filtro de período)
  const brands = {};
  const seenG = new Set();
  state.records.filter((r) => r.brand && okPet(r) && (!f.cat || finCategory(r) === f.cat) && (r.type === 'despesa' || Number(r.cost) > 0)).forEach((r) => {
    const k = r.brand.trim().toLowerCase();
    const b = brands[k] || (brands[k] = { name: r.brand.trim(), n: 0, total: 0, last: null, cats: new Set(), liked: null, likedDate: '', recs: [] });
    b.recs.push(r); b.total += Number(r.cost) || 0; b.cats.add(finCategory(r));
    const gk = r.groupId || r.id; if (!seenG.has(gk)) { seenG.add(gk); b.n++; }
    if (!b.last || r.date > b.last.date) b.last = r;
    if (r.liked && (r.date || '') >= b.likedDate) { b.liked = r.liked; b.likedDate = r.date || ''; }
  });
  const bl = Object.values(brands).sort((a, b) => (b.last?.date || '').localeCompare(a.last?.date || ''));
  if (bl.length) h += `<h2>🏷️ Marcas que você já comprou</h2><div class="list">${bl.map((b) => `<div class="item" data-brand="${esc(b.name.toLowerCase())}">
    <div class="ico c6">${b.liked ? b.liked.split(' ')[0] : '🏷️'}</div><div class="body"><div class="t">${esc(b.name)}</div>
    <div class="s">${esc([...b.cats].join(', '))} · ${b.n} compra(s) · última em ${fmtD(b.last.date)}${b.last.name ? ' (' + esc(b.last.name) + ')' : ''}</div>
    <div class="s">${b.liked ? esc(b.liked) : '<span class="muted">Ainda não disse se gostaram. Toque para avaliar.</span>'}</div></div>
    <div class="right"><b>${money(b.total)}</b></div></div>`).join('')}</div>`;
  // lançamentos
  h += `<h2>Lançamentos${f.cat ? ` · ${catIcon(f.cat)} ${esc(f.cat)} <button class="chip" id="gClearCat">✕ limpar</button>` : ''}${f.cat ? ` <span class="badge">${money(total)}</span>` : ''}</h2>` + (recs.length ? `<div class="list">${recs.map((r) =>
    `<div class="item" data-rec="${r.id}">${icoHTML(r)}<div class="body"><div class="t">${esc(TYPES[r.type].title(r))}</div>
      <div class="s">${esc(whoLabel(r))} · ${catIcon(finCategory(r))} ${esc(finCategory(r))} · ${r._parcel ? `parcela ${r._parcel} · comprado em ${fmtD(r._src.date)}` : fmtD(r.date)}</div>
      ${r.brand || r.shop ? `<div class="s">${[r.brand && '🏷️ ' + esc(r.brand) + (r.liked ? ' ' + esc(r.liked.split(' ')[0]) : ''), r.shop && '🛒 ' + esc(r.shop)].filter(Boolean).join(' · ')}</div>` : ''}</div>
      <div class="right"><b>${money(r.cost)}</b>${r._parcel ? `<div class="small muted">de ${money(r._src.cost)}</div>` : ''}</div></div>`).join('')}</div>`
    : `<p class="muted">Nenhum gasto no período.</p>`);
  h += `<div class="row" style="margin-top:14px"><button class="btn sm" id="csv">⬇️ Exportar planilha (CSV)</button></div>`;
  view.innerHTML = h;
  view.querySelectorAll('[data-per]').forEach((b) => (b.onclick = () => { f.period = b.dataset.per; renderGastos(); }));
  const gm = $('#gMonth');
  gm.onchange = () => { if (gm.value) { f.period = 'outro'; f.month = gm.value; renderGastos(); } };
  gm.parentElement.onclick = (e) => { if (e.target !== gm) { e.preventDefault(); try { gm.showPicker(); } catch { gm.focus(); gm.click(); } } };
  view.querySelectorAll('[data-gpet]').forEach((b) => (b.onclick = () => { f.pet = b.dataset.gpet; renderGastos(); }));
  view.querySelectorAll('[data-gcat]').forEach((b) => (b.onclick = () => { f.cat = f.cat === b.dataset.gcat ? '' : b.dataset.gcat; renderGastos(); }));
  view.querySelectorAll('[data-gm]').forEach((b) => (b.onclick = () => { const m = b.dataset.gm; f.period = 'outro'; f.month = m; renderGastos(); }));
  const cc = $('#gClearCat'); if (cc) cc.onclick = () => { f.cat = ''; renderGastos(); };
  $('#gBudget').onclick = openBudgetForm;
  view.querySelectorAll('[data-brand]').forEach((el) => (el.onclick = () => openBrand(brands[el.dataset.brand])));
  const dg = dupGroups(); const fx = $('#fixDup');
  if (fx) fx.onclick = () => openDupFix(dg);
  $('#csv').onclick = () => exportCSV(recs);
  bindItems();
  if (typeof bindGastosExtra === 'function') bindGastosExtra(view);
  if (state.pets.length) fab(() => openRecordForm({ type: 'despesa', petId: null, category: f.cat || undefined }), 'Novo gasto');
}
function openBrand(b) {
  if (!b) return;
  const recs = b.recs.slice().sort((x, y) => (y.date || '').localeCompare(x.date || ''));
  openModal({
    title: `🏷️ ${b.name}`,
    body: `<p class="muted small" style="margin-top:0">${b.n} compra(s) · total ${money(b.total)}. Toque numa compra para ver, avaliar ou corrigir.</p>
      <div class="list">${recs.map((r) => `<div class="item" data-brec="${r.id}">${icoHTML(r)}<div class="body"><div class="t">${esc(TYPES[r.type].title(r))}</div>
      <div class="s">${esc(whoLabel(r))} · ${fmtD(r.date)}${r.shop ? ' · 🛒 ' + esc(r.shop) : ''}${r.liked ? ' · ' + esc(r.liked) : ''}</div></div><div class="right"><b>${money(r.cost)}</b></div></div>`).join('')}</div>`,
    saveLabel: 'Fechar', onSave: () => {},
    onOpen: () => document.querySelectorAll('[data-brec]').forEach((el) => (el.onclick = () => { modal.close(); openRecordForm(state.records.find((r) => r.id === el.dataset.brec)); })),
  });
}
/* Registros antigos feitos para vários pets de uma vez copiaram o custo inteiro em cada pet.
   Aqui eles são encontrados para a pessoa decidir se o valor era o total (e dividir) ou de cada pet. */
function dupGroups() {
  const cand = state.records.filter((r) => r.type !== 'despesa' && Number(r.cost) > 0 && !r.groupId && !r.costChecked && petById(r.petId));
  const groups = new Map();
  for (const r of cand) {
    const k = [r.type, r.date, r.cost, r.brand || '', r.name || '', r.kind || ''].join('|');
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k).push(r);
  }
  return [...groups.values()].filter((g) => g.length > 1 && new Set(g.map((r) => r.petId)).size === g.length
    && Math.max(...g.map((r) => r.created || 0)) - Math.min(...g.map((r) => r.created || 0)) < 10000);
}
function openDupFix(groups) {
  openModal({
    title: '🔎 Custos repetidos',
    body: `<p class="small" style="margin-top:0">Esses registros foram feitos para vários pets de uma vez, e o valor ficou repetido em cada um. Diga como era cada um:</p>
      ${groups.map((g, i) => { const r = g[0]; return `<div class="card" style="margin-bottom:10px"><b>${TYPES[r.type].icon} ${esc(TYPES[r.type].title(r))}</b> · ${fmtD(r.date)}
        <div class="small muted">${g.map((x) => esc(petById(x.petId).name)).join(', ')} · ${money(r.cost)} em cada = ${money(r.cost * g.length)}</div>
        <div class="chips" style="flex-wrap:wrap;margin-top:8px">
        <label class="chip active"><input type="radio" name="g${i}" value="total" checked hidden>Era o total: ${money(r.cost)} dividido</label>
        <label class="chip"><input type="radio" name="g${i}" value="cada" hidden>Cada pet custou ${money(r.cost)}</label></div></div>`; }).join('')}`,
    saveLabel: 'Corrigir',
    onOpen: () => groups.forEach((_, i) => bindScopeLike('g' + i)),
    onSave: async (fd) => {
      groups.forEach((g, i) => {
        const gid = uid();
        const split = fd.get('g' + i) === 'total';
        const cents = Math.round(Number(g[0].cost) * 100), part = Math.floor(cents / g.length), extra = cents - part * g.length;
        g.forEach((r, j) => { r.groupId = gid; r.costChecked = true; if (split) { r.cost = (part + (j < extra ? 1 : 0)) / 100; r.notes = [r.notes, `Custo total dividido entre ${g.length} pets.`].filter(Boolean).join('\n'); } });
      });
      await save(); toast('Corrigido ✓'); render();
    },
  });
}
function openBudgetForm() {
  const b = state.settings.budgets || {};
  openModal({
    title: '🎯 Limite de gasto por mês',
    body: `<p class="muted small" style="margin-top:0">Coloque quanto quer gastar por mês em cada categoria. Deixe vazio para não ter limite. Na aba Gastos, cada barra mostra quanto do limite já foi usado no mês.</p>
      ${EXP_CAT_NAMES.filter((c) => catFits(c) || b[c]).map((c) => `<div class="field" style="display:flex;align-items:center;gap:10px"><label style="flex:1;margin:0">${catIcon(c)} ${esc(c)}</label>
        <input type="number" inputmode="decimal" step="0.01" min="0" name="${esc(c)}" value="${b[c] || ''}" placeholder="R$" style="width:120px"></div>`).join('')}`,
    onSave: async (fd) => {
      const out = {};
      for (const c of EXP_CAT_NAMES) { const v = num(fd.get(c) || '', true); if (v > 0) out[c] = v; }
      state.settings.budgets = out; await save(); renderGastos(); toast('Limites salvos 🎯');
    },
  });
}

function renderConfig() {
  setChrome('Ajustes', true);
  const theme = state.settings.theme || 'auto';
  view.innerHTML = `
  ${typeof contaSectionHTML === 'function' ? contaSectionHTML() : ''}
  ${speciesSettingsHTML()}
  ${driveSectionHTML()}
  <h2>🔒 Seus dados são seus</h2>
  <div class="card stack">
    <p class="small data-own" style="margin:0"><b>Seus dados são seus.</b> Ficam guardados só neste aparelho, sem conta. Exportar é <b>sempre grátis</b>, sem limite de pets, vacinas ou registros, e nenhuma atualização vai esconder o seu histórico.</p>
    <p class="small muted" style="margin:0">Faça um backup de vez em quando (salve o arquivo no Google Drive, por exemplo). Para usar no celular e no computador, exporte num e importe no outro.</p>
    ${state.settings.drive?.enabled ? '' : state.settings.lastBackup ? `<p class="small" style="margin:0">Último backup: ${new Date(state.settings.lastBackup).toLocaleString(LOC())}</p>` : '<p class="small" style="margin:0"><span class="badge warn">Nenhum backup feito ainda</span></p>'}
    <div class="row"><button class="btn primary" id="exp">⬇️ Exportar backup</button>
    <label class="btn">⬆️ Importar backup<input type="file" id="imp" accept=".json,application/json" hidden></label></div>
  </div>
  <h2>Avisos</h2>
  <div class="card stack"><p class="small" style="margin:0">Situação: <b>${{ granted: '✅ avisos ligados', denied: '⛔ bloqueados no navegador', default: '⚪ ainda não ligados', 'ios-install': '📱 adicione à Tela de Início para ligar', unsupported: 'este navegador não mostra avisos' }[notifState()]}</b></p>
    <p class="small muted" style="margin:0">Hoje o app avisa quando é aberto. Para receber alarmes mesmo com o app fechado,
    use "Enviar ao calendário": os lembretes vão para o calendário do celular (Google Agenda / Apple Calendário).</p>
    <div class="row"><button class="btn" id="notif">🔔 Ativar avisos</button><button class="btn" id="ics">📲 Enviar ao calendário</button></div></div>
  ${typeof diarySettingsHTML === 'function' ? diarySettingsHTML() : ''}
  <h2>Aparência</h2>
  <div><div class="chips">${[['auto', 'Automático'], ['light', 'Claro'], ['dark', 'Escuro']].map(([k, l]) => `<button class="chip ${theme === k ? 'active' : ''}" data-theme="${k}">${l}</button>`).join('')}</div>
  <p class="small muted" style="margin:6px 0 0">Automático segue o modo claro ou escuro do celular.</p></div>
  <h2>Instalar no celular ou computador</h2>
  <div class="card small"><p style="margin-top:0"><b>Android (Chrome):</b> menu ⋮ → "Instalar app" ou "Adicionar à tela inicial".</p>
    <p><b>iPhone (Safari):</b> botão Compartilhar → "Adicionar à Tela de Início".</p>
    <p style="margin-bottom:0"><b>Computador (Chrome/Edge):</b> ícone de instalar na barra de endereço.</p></div>
  <h2>✉️ Fale conosco</h2>
  <div class="card stack"><p class="small muted" style="margin:0">Tem uma dúvida, sugestão, reclamação ou elogio? Escreva para a gente.</p>
    <div class="row"><button class="btn primary" id="talk">✉️ Enviar mensagem</button></div></div>
  <h2>Zona de perigo</h2>
  <button class="btn danger" id="wipe">Apagar todos os dados deste aparelho</button>
  <p class="muted small" style="margin-top:24px">${APP_NAME} · versão ${APP_VER} · funciona offline</p>`;
  if (typeof bindContaSection === 'function') bindContaSection();
  bindDriveSection(); bindSpeciesSettings(); if (typeof bindDiarySettings === 'function') bindDiarySettings();
  $('#talk').onclick = openFeedback;
  $('#exp').onclick = exportBackup;
  $('#imp').onchange = (e) => { const f = e.target.files[0]; e.target.value = ''; if (f) importBackup(f); };
  $('#notif').onclick = enableNotifications;
  $('#ics').onclick = exportICS;
  view.querySelectorAll('[data-theme]').forEach((b) => (b.onclick = async () => { state.settings.theme = b.dataset.theme; applyTheme(); await save(); renderConfig(); }));
  $('#wipe').onclick = async () => {
    if (!(await appConfirm('Todos os pets e registros deste aparelho serão apagados. Isso não pode ser desfeito.', { title: 'Apagar tudo?', ok: 'Apagar tudo', danger: true }))) return;
    state = { pets: [], records: [], contacts: [], stock: [], settings: {} };
    for (const k of await fileKeys()) await fileDel(k);
    await save(); toast('Dados apagados'); go('home');
  };
}
/* ---------------- Contatos ---------------- */
const CONTACT_KINDS = { 'Veterinário': '🩺', 'Clínica 24h': '🚑', 'Pet shop': '🛍️', 'Banho e tosa': '🛁', 'Hotel / cuidador': '🏠', 'Outro': '📇' };
const CONTACT_FIELDS = [
  { k: 'kind', label: 'Tipo', t: 'select', opts: Object.keys(CONTACT_KINDS), req: true, half: true },
  { k: 'name', label: 'Nome', t: 'text', req: true, half: true },
  { k: 'phone', label: 'Telefone', t: 'tel', ph: '(11) 91234-5678', half: true },
  { k: 'hours', label: 'Horário', t: 'text', ph: 'ex: 24 horas, seg a sáb 9h às 18h', half: true },
  { k: 'instagram', label: 'Instagram', t: 'text', ph: '@perfil ou link', half: true },
  { k: 'site', label: 'Site', t: 'text', ph: 'ex: www.clinica.com.br', half: true },
  { k: 'address', label: 'Endereço', t: 'text' },
  { k: 'notes', label: 'Observações', t: 'textarea' },
];
function instaUrl(s) {
  s = String(s || '').trim(); if (!s) return '';
  const m = s.match(/instagram\.com\/([A-Za-z0-9._]+)/i);
  const user = (m ? m[1] : s.replace(/^@/, '')).replace(/[^A-Za-z0-9._]/g, '');
  return user ? 'https://instagram.com/' + user : '';
}
const instaHandle = (s) => { const u = instaUrl(s); return u ? '@' + u.split('/').pop() : ''; };
function siteUrl(s) {
  s = String(s || '').trim(); if (!s || /\s/.test(s)) return '';
  if (!/^https?:\/\//i.test(s)) { if (/^[a-z][a-z0-9+.-]*:/i.test(s)) return ''; s = 'https://' + s; }
  try { const u = new URL(s); return /^https?:$/.test(u.protocol) && u.hostname.includes('.') ? u.href : ''; } catch { return ''; }
}
const digits = (s) => String(s || '').replace(/\D/g, '');
const waNumber = (s) => { const d = digits(s); return d.length <= 11 ? '55' + d : d; };

function renderContatos() {
  setChrome('Contatos');
  const order = Object.keys(CONTACT_KINDS);
  const list = state.contacts.slice().sort((a, b) => order.indexOf(a.kind) - order.indexOf(b.kind) || a.name.localeCompare(b.name));
  let h = '';
  if (!list.length) {
    h = `<div class="empty"><div class="big">📞</div><p>Guarde aqui o veterinário, a clínica 24h, o pet shop e outros contatos importantes.</p>
      <button class="btn primary" id="addC">+ Adicionar contato</button></div>`;
  } else {
    h = `<div class="list">${list.map((c, i) => `<div class="item" data-contact="${c.id}">
      <div class="ico c${(i % 6) + 1}">${ph(CONTACT_PH[c.kind] || 'address-book') || CONTACT_KINDS[c.kind] || '📇'}</div>
      <div class="body"><div class="t">${esc(c.name)}</div>
        <div class="s">${esc([c.kind, c.phone, c.hours].filter(Boolean).join(' · '))}</div>
        ${c.instagram || c.site ? `<div class="s">${esc([instaHandle(c.instagram), siteUrl(c.site).replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '')].filter(Boolean).join(' · '))}</div>` : ''}
        ${c.address ? `<div class="s">${esc(c.address)}</div>` : ''}
        ${c.notes ? `<div class="s" style="white-space:pre-line">${esc(c.notes)}</div>` : ''}
        <div class="row" style="margin-top:8px">
          ${c.phone ? `<a class="btn sm primary" href="tel:${digits(c.phone)}">📞 Ligar</a>
          <a class="btn sm" href="https://wa.me/${waNumber(c.phone)}" target="_blank" rel="noopener">💬 WhatsApp</a>` : ''}
          ${instaUrl(c.instagram) ? `<a class="btn sm" href="${esc(instaUrl(c.instagram))}" target="_blank" rel="noopener">📸 Instagram</a>` : ''}
          ${siteUrl(c.site) ? `<a class="btn sm" href="${esc(siteUrl(c.site))}" target="_blank" rel="noopener">🌐 Site</a>` : ''}
          ${c.address ? `<a class="btn sm" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(c.address)}" target="_blank" rel="noopener">📍 Mapa</a>` : ''}
        </div></div></div>`).join('')}</div>`;
  }
  view.innerHTML = h;
  const add = $('#addC'); if (add) add.onclick = () => openContactForm();
  view.querySelectorAll('[data-contact]').forEach((el) => (el.onclick = (e) => { if (e.target.closest('a')) return; openContactForm(state.contacts.find((c) => c.id === el.dataset.contact)); }));
  fab(() => openContactForm(), 'Novo contato');
}
function openContactForm(c) {
  openModal({
    title: c ? 'Editar contato' : '📞 Novo contato',
    body: fieldsHTML(CONTACT_FIELDS, c || {}),
    onSave: async (fd) => {
      const data = Object.fromEntries(CONTACT_FIELDS.map((f) => [f.k, (fd.get(f.k) || '').toString().trim()]));
      if (c) Object.assign(c, data, { edited: Date.now() }); else state.contacts.push({ id: uid(), created: Date.now(), ...data });
      await save(); toast('Contato salvo ✓'); render();
    },
    onDelete: c ? async () => { state.contacts = state.contacts.filter((x) => x.id !== c.id); await save(); toast('Contato excluído'); render(); } : null,
  });
}

/* ---------------- Estoque ---------------- */
const STOCK_KINDS = { 'Ração': '🥣', 'Ração úmida / sachê': '🥫', 'Areia': '🪣', 'Petisco': '🍪', 'Medicamento': '💊', 'Antipulgas / vermífugo': '🐜', 'Tapete higiênico': '🧻', 'Feno': '🌿', 'Substrato / forração': '🍂', 'Outro': '📦' };
const stockTitle = (it) => (['Outro', 'Medicamento', 'Antipulgas / vermífugo'].includes(it.kind) && it.name && it.name !== it.kind ? it.name : it.kind || it.name);
const STOCK_UNITS = ['kg', 'g', 'L', 'mL', 'pacotes', 'sachês', 'latas', 'unidades', 'comprimidos', 'pipetas', 'doses'];
const medNames = () => [...new Set(state.records.filter((r) => r.type === 'remedio' && r.name).map((r) => r.name.trim()))].sort();
const STOCK_FIELDS = [
  { k: 'kind', label: 'Tipo', t: 'select', opts: (v) => Object.keys(STOCK_KINDS).filter((k) => k === v || catFits({ 'Ração úmida / sachê': 'Ração úmida / sachê', 'Areia': 'Areia', 'Tapete higiênico': 'Tapete higiênico', 'Feno': 'Feno e verduras', 'Substrato / forração': 'Substrato e forração' }[k])), req: true, half: true },
  { k: 'name', label: 'Produto', t: 'text', half: true },
  BRAND_FIELD,
  { ...RATING_FIELD },
  { k: 'qty', label: 'Quanto tem agora', t: 'number', req: true, half: true },
  { k: 'unit', label: 'Unidade', t: 'select', opts: STOCK_UNITS, req: true, half: true },
  { k: 'linkMed', label: 'É o remédio (desconta a cada "Dei a dose")', t: 'select', get opts() { return medNames(); }, half: true },
  { k: 'linkCare', label: 'Usado em (desconta a cada aplicação registrada)', t: 'select', opts: ['Antipulgas / carrapatos', 'Vermífugo'], half: true },
  { k: 'perUse', label: 'Quanto gasta por dose', t: 'number', ph: '1', half: true },
  { k: 'monthly', label: 'Quanto usa por mês', t: 'number', ph: 'ex: 8', half: true },
  { k: 'expiry', label: 'Validade', t: 'date', half: true },
  { k: 'track', label: 'Como descontar o estoque', t: 'select', opts: ['Automático, pelo consumo do mês', 'Só quando eu tocar em "Usei"'] },
  { k: 'alertQty', label: 'Avisar quando restar (quantidade)', t: 'number', ph: 'ex: 2', half: true },
  { k: 'alertDays', label: 'ou quando faltar (dias)', t: 'number', ph: 'ex: 7', half: true },
  { ...SHOP_FIELD, label: 'Loja onde compra', half: false },
  { k: 'notes', label: 'Observações', t: 'textarea' },
];
/* Consumo diário convertido para a unidade do estoque (ex.: 150 g/dia num saco em kg = 0,15 kg/dia) */
const UNIT_FACTOR = { g: ['kg', 1000], kg: ['kg', 1], mL: ['L', 1000], L: ['L', 1] };
function dailyInStockUnit(it) {
  if (Number(it.monthly) > 0) return Number(it.monthly) / 30; // consumo por mês, na unidade do estoque
  if (Number(it.lasts) > 0) return (Number(it.buyQty ?? it.qty) || 0) / Number(it.lasts); // durabilidade: a compra dura N dias
  const d = Number(it.daily) || 0;
  const du = it.dailyUnit || it.unit;
  if (!d || du === it.unit) return d;
  const a = UNIT_FACTOR[du], b = UNIT_FACTOR[it.unit];
  if (a && b && a[0] === b[0]) return (d / a[1]) * b[1];
  return d; // unidades diferentes que não dá pra converter: usa como está
}
/* Itens ligados a remédio/antipulgas ou com desconto manual não perdem estoque com o tempo, só com o uso marcado */
const stockManual = (it) => !!(it.linkMed || it.linkCare || (it.track || '').startsWith('Só'));
function linkedRate(it) {
  // quanto o remédio ligado gasta por dia: doses por dia de todos os pets que tomam × quanto gasta por dose
  if (!it.linkMed || typeof medTimes !== 'function') return 0;
  const per = Number(it.perUse) || 1;
  return state.records.filter((r) => r.type === 'remedio' && (r.name || '').trim().toLowerCase() === it.linkMed.trim().toLowerCase() && petById(r.petId) && medActiveOn(r, today()))
    .reduce((s2, r) => s2 + medTimes(r).length * per, 0);
}
function stockStatus(it) {
  const daily = linkedRate(it) || dailyInStockUnit(it);
  const used = stockManual(it) ? 0 : daily * Math.max(0, diffDays(today(), it.updated || today()));
  const left = Math.max(0, (Number(it.qty) || 0) - used);
  const days = daily > 0 ? Math.floor(left / daily) : Infinity;
  const hasQty = it.alertQty != null && it.alertQty !== '', hasDays = it.alertDays != null && it.alertDays !== '';
  const lowByQty = hasQty && left <= Number(it.alertQty);
  const lowByDays = daily > 0 && (hasDays ? days <= Number(it.alertDays) : !hasQty && days <= 7);
  const fmt = (n) => (Math.round(n * 10) / 10).toLocaleString(LOC());
  const expDays = it.expiry ? diffDays(it.expiry, today()) : Infinity;
  const expSoon = expDays <= 15;
  return { left, days, low: lowByQty || lowByDays || left <= 0, out: left <= 0, expDays, expSoon, expired: expDays < 0,
    leftLabel: `${fmt(left)} ${it.unit}`, endDate: days === Infinity ? '' : addDays(today(), days) };
}
function stockPrices(it) {
  const buys = state.records.filter((r) => r.type === 'despesa' && r.stockId === it.id && Number(r.cost) > 0 && Number(r.qtyBought) > 0)
    .sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  if (!buys.length) return null;
  const unitP = (r) => Number(r.cost) / Number(r.qtyBought);
  const byShop = {};
  buys.forEach((r) => { const k = (r.shop || 'Sem loja').trim(); if (!byShop[k] || unitP(r) < byShop[k]) byShop[k] = unitP(r); });
  const best = Object.entries(byShop).sort((a, b) => a[1] - b[1])[0];
  return { last: buys[0], lastUnit: unitP(buys[0]), best: { shop: best[0], unit: best[1] }, shops: Object.keys(byShop).length };
}
function priceLine(it) {
  const pr = stockPrices(it); if (!pr) return '';
  const u = it.unit;
  const bestTxt = pr.shops > 1 ? ` · mais barato: ${esc(pr.best.shop)} (${money(pr.best.unit)}/${esc(u)})` : '';
  return `💲 último: ${money(pr.last.cost)} por ${String(pr.last.qtyBought).replace('.', ',')} ${esc(u)}${pr.last.shop ? ' na ' + esc(pr.last.shop) : ''} em ${fmtD(pr.last.date)}${bestTxt}`;
}
function stockItemHTML(it, i = 0) {
  const st = stockStatus(it);
  const pct = Number(it.qty) > 0 ? Math.min(100, (st.left / Number(it.qty)) * 100) : 0;
  const expB = st.expired ? '<span class="badge bad">Vencido</span>' : st.expSoon ? `<span class="badge warn">Vence ${st.expDays === 0 ? 'hoje' : `em ${st.expDays} dia(s)`}</span>` : '';
  const badge = st.out ? '<span class="badge bad">Acabou</span>' : st.low ? `<span class="badge warn">${st.days === Infinity ? 'Acabando' : `Acaba ${st.days === 0 ? 'hoje' : `em ${st.days} dia(s)`}`}</span>`
    : st.days === Infinity ? '' : `<span class="badge">~${st.days} dias</span>`;
  return `<div class="item" data-stock="${it.id}"><div class="ico c${(i % 6) + 1}">${ph(STOCK_PH[it.kind] || 'package') || STOCK_KINDS[it.kind] || '📦'}</div>
    <div class="body"><div class="t">${esc(stockTitle(it))}${it.brand ? ` <span class="muted small">· ${esc(it.brand)}</span>` : ''}${it.liked ? ` <span class="small">${esc(it.liked.split(' ')[0])}</span>` : ''}</div>
      <div class="s">${it.kind === 'Outro' ? 'Outro · ' : ''}${stockManual(it) ? 'tem' : 'resta ~'} ${esc(st.leftLabel)}${it.linkMed ? ` · remédio ${esc(it.linkMed)}` + (linkedRate(it) ? ` (${String(Math.round(linkedRate(it) * 100) / 100).replace('.', ',')}/dia)` : '') : ''}${it.linkCare ? ` · ${esc(it.linkCare.split(' ')[0].toLowerCase())}` : ''}${Number(it.monthly) > 0 ? ` · usa ${String(it.monthly).replace('.', ',')} ${esc(it.unit)}/mês` : Number(it.lasts) > 0 ? ` · dura ${it.lasts} dias` : it.daily ? ` · usa ${String(it.daily).replace('.', ',')} ${esc(it.dailyUnit || it.unit)}/dia` : ''}${st.endDate ? ' · até ' + fmtD(st.endDate) : ''}${it.expiry ? ' · validade ' + fmtD(it.expiry) : ''}${it.shop ? ' · 🛒 ' + esc(it.shop) : ''}</div>
      ${priceLine(it) ? `<div class="s">${priceLine(it)}</div>` : ''}
      <div style="height:8px;border-radius:4px;background:var(--line);margin-top:6px;overflow:hidden"><div style="height:100%;width:${pct}%;background:${st.low ? 'var(--warn)' : 'var(--btn)'}"></div></div>
      ${st.low || st.expSoon || st.expired ? `<button class="btn sm primary" data-buy="${it.id}" style="margin-top:8px">🛍️ Comprar de novo</button>` : ''}
    </div>
    <div class="right">${badge}${expB}<div class="row" style="margin-top:6px;justify-content:flex-end;gap:4px"><button class="btn sm ghost" data-use="${it.id}">➖ Usei</button><button class="btn sm" data-restock="${it.id}">🛒 Comprei</button></div></div></div>`;
}
function bindStock(root = view) {
  root.querySelectorAll('[data-restock]').forEach((b) => (b.onclick = (e) => { e.stopPropagation(); openRestock(state.stock.find((x) => x.id === b.dataset.restock)); }));
  root.querySelectorAll('[data-buy]').forEach((b) => (b.onclick = (e) => { e.stopPropagation(); openBuy(state.stock.find((x) => x.id === b.dataset.buy)); }));
  root.querySelectorAll('[data-use]').forEach((b) => (b.onclick = (e) => { e.stopPropagation(); openUse(state.stock.find((x) => x.id === b.dataset.use)); }));
  root.querySelectorAll('[data-stock]').forEach((el) => (el.onclick = () => openStockForm(state.stock.find((x) => x.id === el.dataset.stock))));
}
function renderEstoque() {
  setChrome('Estoque');
  const items = state.stock.slice().sort((a, b) => { const x = stockStatus(a), y = stockStatus(b); return (y.low - x.low) || ((x.days === y.days ? 0 : x.days - y.days) || 0) || a.name.localeCompare(b.name); });
  view.innerHTML = items.length
    ? `<button class="btn primary" id="shopList" style="width:100%;margin-bottom:10px">🛒 Lista de compras${shoppingList().length ? ` (${shoppingList().length})` : ''}</button>
       <p class="muted small" style="margin-top:0">Cadastre o que você tem em casa agora e quanto usa por mês. O app desconta sozinho e avisa quando for hora de comprar. Quando comprar, toque em "Comprei"; para corrigir quanto tem, toque no item.</p>
       <div class="list">${items.map(stockItemHTML).join('')}</div>`
    : `<div class="empty"><div class="big">📦</div><p>Cadastre ração, areia, sachês e o que mais quiser acompanhar. O app avisa quando estiver acabando.</p>
       <button class="btn primary" id="addS">+ Adicionar item</button></div>`;
  const add = $('#addS'); if (add) add.onclick = () => openStockForm();
  const sl = $('#shopList'); if (sl) sl.onclick = openShopping;
  bindStock();
  fab(() => openStockForm(), 'Novo item de estoque');
}
function openStockForm(it) {
  let cur = { unit: 'kg', kind: 'Ração' };
  if (it) {
    const st = stockStatus(it);
    const legacyM = Number(it.monthly) > 0 ? it.monthly : dailyInStockUnit(it) > 0 ? Math.round(dailyInStockUnit(it) * 30 * 100) / 100 : null;
    cur = { ...it, qty: Math.round(st.left * 100) / 100, monthly: legacyM,
      brand: it.brand || (it.kind !== 'Outro' && it.name && it.name !== it.kind ? it.name : ''), name: it.kind === 'Outro' ? it.name : '' };
  }
  openModal({
    title: it ? 'Editar item' : '📦 Novo item de estoque',
    body: fieldsHTML(STOCK_FIELDS, cur) + `<p class="muted small">Se não preencher o aviso, o app avisa 7 dias antes de acabar.</p>`,
    onOpen: () => {
      const kind = $('#f_kind'), nameBox = $('#f_name').closest('.field') || $('#f_name').parentElement;
      const unit = $('#f_unit'), mLabel = document.querySelector('label[for="f_monthly"]') || $('#f_monthly').closest('.field')?.querySelector('label');
      const box = (id) => $(id).closest('.field');
      const sync = () => {
        const k = kind.value, isMed = k === 'Medicamento', isCare = k === 'Antipulgas / vermífugo';
        nameBox.style.display = k === 'Outro' || isMed || isCare ? '' : 'none';
        box('#f_linkMed').style.display = isMed ? '' : 'none';
        box('#f_linkCare').style.display = isCare ? '' : 'none';
        box('#f_perUse').style.display = isMed || isCare ? '' : 'none';
        const linked = (isMed && $('#f_linkMed').value) || (isCare && $('#f_linkCare').value);
        box('#f_track').style.display = linked ? 'none' : '';
        box('#f_monthly').style.display = isMed && $('#f_linkMed').value ? 'none' : '';
        if (mLabel) mLabel.textContent = `Quanto usa por mês (${unit.value})`;
      };
      kind.onchange = () => {
        if (!it) { if (kind.value === 'Medicamento') unit.value = 'comprimidos'; else if (kind.value === 'Antipulgas / vermífugo') unit.value = 'pipetas'; else if (['comprimidos', 'pipetas'].includes(unit.value)) unit.value = 'kg'; }
        sync();
      };
      unit.onchange = sync; $('#f_linkMed').onchange = sync; $('#f_linkCare').onchange = sync; sync();
    },
    onSave: async (fd) => {
      const data = {};
      for (const f of STOCK_FIELDS) {
        let v = (fd.get(f.k) || '').toString().trim();
        if (f.t === 'number') { v = num(v); if (v != null && isNaN(v)) { toast(`"${f.label}" precisa ser um número`); return false; } }
        data[f.k] = v === '' ? null : v;
      }
      const named = ['Outro', 'Medicamento', 'Antipulgas / vermífugo'].includes(data.kind);
      if (data.kind === 'Outro' && !data.name) { toast('Diga qual é o produto'); return false; }
      if (!named || !data.name) data.name = data.kind === 'Medicamento' && data.linkMed ? data.linkMed : data.kind;
      if (data.kind !== 'Medicamento') data.linkMed = null;
      if (data.kind !== 'Antipulgas / vermífugo') data.linkCare = null;
      if (data.alertQty == null && data.alertDays == null) data.alertDays = 7;
      data.buyQty = Math.max(data.qty || 0, data.monthly || 0);
      data.updated = today();
      Object.assign(data, { lasts: null, daily: null, dailyUnit: null });
      if (it) Object.assign(it, data, { edited: Date.now() }); else state.stock.push({ id: uid(), created: Date.now(), ...data });
      await save(); toast('Estoque salvo ✓'); render();
    },
    onDelete: it ? async () => { state.stock = state.stock.filter((x) => x.id !== it.id); await save(); toast('Item excluído'); render(); } : null,
  });
}
/* Baixa o estoque (uso real). A quantidade passa a ser a contada, a partir de hoje. */
function stockTake(it, amount) {
  const st = stockStatus(it);
  it.qty = Math.max(0, Math.round((st.left - amount) * 100) / 100); it.updated = today();
  it.uses = [{ d: today(), q: amount }, ...(it.uses || [])].slice(0, 60);
}
function openUse(it, why = '', qtyDef = null) {
  const st = stockStatus(it);
  const countable = ['pacotes', 'sachês', 'latas', 'unidades', 'comprimidos', 'pipetas', 'doses'].includes(it.unit);
  openModal({
    title: `➖ Usei: ${stockTitle(it)}${it.brand ? ' · ' + it.brand : ''}`,
    body: `<p class="muted small" style="margin-top:0">${stockManual(it) ? 'Tem' : 'Resta ~'} ${esc(st.leftLabel)}.</p>
      ${typeof lossChipsHTML === 'function' ? lossChipsHTML(why) : ''}
      ${fieldHTML({ k: 'used', label: `Quanto usou / abriu (${it.unit})`, t: 'number', req: true }, qtyDef ?? (countable ? 1 : ''))}
      ${!stockManual(it) ? `<label class="check"><input type="checkbox" name="manual"> Descontar só quando eu tocar em "Usei" (desliga o desconto automático pelo consumo do mês)</label>` : ''}`,
    saveLabel: 'Baixar do estoque', onOpen: () => typeof bindLossChips === 'function' && bindLossChips(),
    onSave: async (fd) => {
      const u = num(fd.get('used'));
      if (!u || isNaN(u) || u <= 0) { toast('Informe quanto usou'); return false; }
      if (fd.get('manual') === 'on') it.track = 'Só quando eu tocar em "Usei"';
      stockTake(it, u);
      const w = fd.get('why'); if (w && typeof recordLoss === 'function') recordLoss(it, u, w);
      await save(); toast(`Baixado. ${stockManual(it) ? 'Tem' : 'Resta ~'} ${stockStatus(it).leftLabel}`); render();
    },
  });
}
function shoppingList() {
  return state.stock.map((it) => ({ it, st: stockStatus(it), pr: stockPrices(it) })).filter(({ st }) => st.low || st.out || st.expSoon)
    .sort((a, b) => (b.st.out - a.st.out) || (a.st.days - b.st.days));
}
function openShopping() {
  const l = shoppingList();
  const suggest = (it) => { const m = Number(it.monthly) || (linkedRate(it) ? linkedRate(it) * 30 : 0) || Number(it.buyQty) || 0; return m ? Math.ceil(m * 10) / 10 : ''; };
  const line = ({ it, st, pr }) => `${STOCK_KINDS[it.kind] || '📦'} ${stockTitle(it)}${it.brand ? ' ' + it.brand : ''}${suggest(it) ? ` · ${String(suggest(it)).replace('.', ',')} ${it.unit}` : ''}`
    + `${st.out ? ' (acabou)' : st.expired ? ' (vencido)' : st.expSoon && !st.low ? ' (vencendo)' : ''}${pr ? ` · melhor preço: ${pr.best.shop}` : it.shop ? ` · ${it.shop}` : ''}`;
  openModal({
    title: '🛒 Lista de compras',
    body: l.length ? `<p class="muted small" style="margin-top:0">Itens acabando, vencendo ou que já acabaram. Desmarque o que não quiser.</p>
      ${l.map((x, i) => `<label class="check" style="align-items:flex-start"><input type="checkbox" name="sl" value="${i}" checked> <span>${esc(line(x))}</span></label>`).join('')}
      ${fieldHTML({ k: 'extra', label: 'Mais alguma coisa? (um por linha)', t: 'textarea' }, '')}
      <div class="row" style="margin-top:8px"><button type="button" class="btn primary" id="slWa">💬 Mandar no WhatsApp</button><button type="button" class="btn" id="slCopy">📋 Copiar</button></div>`
      : `<p>Nada acabando agora. 🎉</p>${fieldHTML({ k: 'extra', label: 'Quer montar uma lista mesmo assim? (um por linha)', t: 'textarea' }, '')}
      <div class="row" style="margin-top:8px"><button type="button" class="btn primary" id="slWa">💬 Mandar no WhatsApp</button><button type="button" class="btn" id="slCopy">📋 Copiar</button></div>`,
    saveLabel: 'Fechar', onSave: () => {},
    onOpen: () => {
      const text = () => {
        const fd = new FormData($('#modalForm'));
        const items = fd.getAll('sl').map((i) => '• ' + line(l[Number(i)]));
        const extra = (fd.get('extra') || '').split('\n').map((x) => x.trim()).filter(Boolean).map((x) => '• ' + x);
        return `🛒 Compras dos pets (${fmtD(today())})\n` + items.concat(extra).join('\n');
      };
      $('#slWa').onclick = () => window.open('https://wa.me/?text=' + encodeURIComponent(text()), '_blank');
      $('#slCopy').onclick = async () => { try { await navigator.clipboard.writeText(text()); toast('Lista copiada'); } catch { toast('Não consegui copiar'); } };
    },
  });
}
function openRestock(it) {
  const st = stockStatus(it);
  openModal({
    title: `🛒 Comprei: ${it.name}`,
    body: `<p class="muted small" style="margin-top:0">Agora resta ~${esc(st.leftLabel)}.</p>
      ${fieldHTML({ k: 'add', label: `Quanto comprou (${it.unit})`, t: 'number', req: true }, '')}
      <div class="field-row">${fieldHTML({ ...BRAND_FIELD, label: 'Marca (troque se comprou outra)' }, it.brand)}${fieldHTML(RATING_FIELD, it.liked)}</div>
      ${fieldHTML({ ...SHOP_FIELD, label: 'Loja', half: false }, it.shop)}
      <div class="field-row">${fieldHTML({ k: 'cost', label: 'Quanto pagou no total (R$) · opcional, entra nos Gastos', t: 'money' }, '')}
      ${fieldHTML({ k: 'installments', label: 'Parcelas (1 = à vista)', t: 'number', ph: '1' }, '')}</div>
      <div class="field-row">${fieldHTML({ k: 'buyDate', label: 'Data da compra', t: 'date', req: true }, today())}${fieldHTML({ k: 'expiry', label: 'Validade do que comprou', t: 'date' }, '')}</div>
      ${scopeChipsHTML(it.scope || (scopeOptions().gatos && (it.kind === 'Areia' || /gat/i.test(it.name)) ? 'gatos' : 'geral'), false)}`,
    onOpen: () => { bindScopeChips(); if (typeof restockPriceHint === 'function') restockPriceHint(it); },
    onSave: async (fd) => {
      const add = num(fd.get('add')); const cost = num(fd.get('cost'), true);
      if (add == null || isNaN(add) || add <= 0) { toast('Informe quanto comprou'); return false; }
      if (cost != null && isNaN(cost)) { toast('Valor inválido'); return false; }
      const buyDate = fd.get('buyDate') || today();
      if (buyDate > today()) { toast('A data da compra não pode ser no futuro'); return false; }
      // o que tem hoje + o que comprou
      if (typeof addLot === 'function') addLot(it, st.left, add, fd.get('expiry') || null);
      it.qty = st.left + add; it.updated = today();
      if (fd.get('expiry')) it.expiry = fd.get('expiry');
      it.qty = Math.round(it.qty * 100) / 100; it.lastBuy = buyDate;
      it.buyQty = it.qty; it.buyDate = it.updated;
      const scope = fd.get('scope') || 'geral';
      it.scope = scope;
      const boughtQty = add;
      it.brand = (fd.get('brand') || '').toString().trim() || null; it.liked = fd.get('liked') || null;
      it.shop = (fd.get('shop') || '').toString().trim() || it.shop || null;
      let rid = null;
      if (cost > 0) {
        rid = uid();
        const cat = { 'Ração': 'Ração', 'Ração úmida / sachê': 'Ração úmida / sachê', 'Petisco': 'Petiscos', 'Areia': 'Areia', 'Medicamento': 'Medicamentos', 'Antipulgas / vermífugo': 'Antipulgas e vermífugos', 'Tapete higiênico': 'Tapete higiênico', 'Feno': 'Feno e verduras', 'Substrato / forração': 'Substrato e forração' }[it.kind] || 'Outros';
        state.records.push({ id: rid, type: 'despesa', petId: null, scope, created: Date.now(), category: cat, stockId: it.id, qtyBought: boughtQty, name: stockTitle(it), brand: it.brand || null, liked: it.liked || null, shop: it.shop || null, date: buyDate, cost, installments: Math.max(1, Math.round(num(fd.get('installments')) || 1)), notes: null });
      }
      it.buys = [{ d: buyDate, q: add, cost: cost > 0 ? cost : null, shop: it.shop, brand: it.brand, exp: fd.get('expiry') || null, rid }, ...(it.buys || [])].slice(0, 100);
      await save(); toast('Estoque atualizado'); render();
    },
  });
}

/* Tema: Claro, Escuro ou Automático (segue o celular) */
const darkMQ = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
function applyTheme() {
  const t = state.settings.theme || 'auto';
  const dark = t === 'dark' || (t === 'auto' && darkMQ?.matches);
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  try { localStorage.setItem('mp-theme', t); } catch (e) {}
  const mc = document.querySelector('meta[name="theme-color"]'); if (mc) mc.content = dark ? '#221c28' : '#ffffff';
}
darkMQ?.addEventListener?.('change', () => { if ((state.settings.theme || 'auto') === 'auto') applyTheme(); });

/* ---------------- Formulários ---------------- */
const modal = $('#modal');
/* ---------- Janela de confirmação do próprio app (no lugar do confirm do navegador) ---------- */
function appConfirm(text, { title = '', ok = 'Sim', cancel = 'Cancelar', danger = false } = {}) {
  return new Promise((resolve) => {
    const d = document.createElement('dialog'); d.className = 'app-confirm';
    d.innerHTML = `<div class="ac-box">${title ? `<h3>${esc(title)}</h3>` : ''}<p>${esc(text).replace(/\n/g, '<br>')}</p>
      <div class="ac-actions"><button type="button" class="btn ghost" data-v="0">${esc(cancel)}</button><button type="button" class="btn ${danger ? 'danger' : 'primary'}" data-v="1">${esc(ok)}</button></div></div>`;
    document.body.appendChild(d);
    let done = false; const end = (v) => { if (done) return; done = true; d.close(); d.remove(); resolve(v); };
    d.querySelectorAll('[data-v]').forEach((b) => (b.onclick = () => end(b.dataset.v === '1')));
    d.addEventListener('cancel', (e) => { e.preventDefault(); end(false); });
    d.addEventListener('click', (e) => { if (e.target === d) end(false); });
    d.showModal();
  });
}
/* Escolha com várias opções; tocar fora ou voltar = null (não faz nada) */
function appChoose(text, { title = '', options = [] } = {}) {
  return new Promise((resolve) => {
    const d = document.createElement('dialog'); d.className = 'app-confirm';
    d.innerHTML = `<div class="ac-box">${title ? `<h3>${esc(title)}</h3>` : ''}<p>${esc(text).replace(/\n/g, '<br>')}</p>
      <div class="ac-actions">${options.map(([v, l, cls], i) => `<button type="button" class="btn ${cls || 'ghost'}" data-i="${i}">${esc(l)}</button>`).join('')}</div></div>`;
    document.body.appendChild(d);
    let done = false; const end = (v) => { if (done) return; done = true; d.close(); d.remove(); resolve(v); };
    d.querySelectorAll('[data-i]').forEach((b) => (b.onclick = () => end(options[+b.dataset.i][0])));
    d.addEventListener('cancel', (e) => { e.preventDefault(); end(null); });
    d.addEventListener('click', (e) => { if (e.target === d) end(null); });
    d.showModal();
  });
}
function openModal({ title, body, onSave, onDelete, saveLabel = 'Salvar', onOpen }) {
  $('#modalTitle').textContent = title;
  $('#modalBody').innerHTML = body;
  $('#modalSave').textContent = saveLabel;
  $('#modalSave').hidden = !onSave;
  $('#modalDelete').hidden = !onDelete;
  $('#modalDelete').onclick = async () => { if (await appConfirm('Este item será apagado.', { title: 'Excluir?', ok: 'Excluir', danger: true })) { await onDelete(); modal.close(); } };
  $('#modalCancel').onclick = () => modal.close();
  $('#modalForm').onsubmit = async (e) => {
    e.preventDefault();
    if (!onSave) return modal.close();
    const ok = await onSave(new FormData($('#modalForm')));
    if (ok !== false) modal.close();
  };
  modal.showModal();
  onOpen && onOpen();
}

function fieldHTML(f, val) {
  const id = 'f_' + f.k, req = f.req ? 'required' : '';
  const v = val ?? (f.def ? f.def() : '');
  let input;
  if (f.t === 'textarea') input = `<textarea id="${id}" name="${f.k}" ${req}>${esc(v)}</textarea>`;
  else if (f.t === 'select') input = `<select id="${id}" name="${f.k}" ${req}>${f.req ? '' : '<option value=""></option>'}${(typeof f.opts === 'function' ? f.opts(v) : f.opts).map((o) => `<option ${o === v ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select>`;
  else if (f.t === 'file') input = `${(val || []).length ? `<div class="thumbs" id="keepFiles">${val.map((fid) => `<label class="thumb"><img data-thumb="${fid}" alt=""><input type="checkbox" name="keep" value="${fid}" checked hidden><span class="x" title="Remover">×</span></label>`).join('')}</div>` : ''}
    <input id="${id}" name="${f.k}" type="file" accept="image/*,application/pdf" multiple>`;
  else {
    const type = f.t === 'money' || f.t === 'number' ? 'text' : f.t;
    const mode = f.t === 'money' || f.t === 'number' ? 'inputmode="decimal"' : '';
    const shown = (f.t === 'money' || f.t === 'number') && v !== '' && v != null ? String(v).replace('.', ',') : v;
    input = `<input id="${id}" name="${f.k}" type="${type}" ${mode} value="${esc(shown)}" ${req} ${f.ph ? `placeholder="${esc(f.ph)}"` : ''} ${f.list ? `list="${id}_l"` : ''}>`
      + (f.list ? `<datalist id="${id}_l">${f.list.map((o) => `<option value="${esc(o)}">`).join('')}</datalist>` : '');
  }
  return `<div class="field"><label for="${id}">${esc(f.label)}</label>${input}</div>`;
}
function fieldsHTML(fields, rec) {
  let out = '', buf = [];
  const flush = () => { if (buf.length) { out += buf.length === 2 ? `<div class="field-row">${buf.join('')}</div>` : buf.join(''); buf = []; } };
  for (const f of fields) {
    const h = fieldHTML(f, f.t === 'file' ? recFiles(rec) : rec[f.k]);
    if (f.half) { buf.push(h); if (buf.length === 2) flush(); } else { flush(); out += h; }
  }
  flush();
  return out;
}

function openPetForm(pet) {
  const p = pet || {};
  const body = `
    <div class="row" style="margin-bottom:12px">${avatarHTML(p, 'lg')}<label class="btn sm">📷 Foto<input type="file" name="photo" accept="image/*" hidden id="petPhoto"></label></div>
    ${fieldHTML({ k: 'name', label: 'Nome', t: 'text', req: true }, p.name)}
    ${fieldHTML({ k: 'nick', label: 'Apelidos (opcional, separados por vírgula)', t: 'text', ph: 'ex: mamãe, malmal. Ajuda o registro por voz' }, p.nick)}
    <div class="field-row">${fieldHTML({ k: 'species', label: 'Espécie', t: 'select', opts: speciesOpts(p.species), req: true }, p.species)}
    ${fieldHTML({ k: 'breed', label: 'Raça', t: 'text', ph: 'ex: SRD, Shih Tzu' }, p.breed)}</div>
    <div id="spOtherRow" hidden>${fieldHTML({ k: 'speciesOther', label: 'Qual espécie?', t: 'text', ph: 'ex: furão, porco, cabra' }, '')}</div>
    <div class="field-row">${fieldHTML({ k: 'sex', label: 'Sexo', t: 'select', opts: ['Macho', 'Fêmea'] }, p.sex)}
    ${fieldHTML({ k: 'birth', label: 'Nascimento (aprox. se não souber)', t: 'date' }, p.birth)}</div>
    <div class="field-row">${fieldHTML({ k: 'adopted', label: 'Chegou em casa em', t: 'date' }, p.adopted)}<div></div></div>
    <label class="check" style="margin:0 0 12px"><input type="checkbox" name="diabetic" ${p.diabetic ? 'checked' : ''}> Diabético(a): mostra glicemia e insulina no Diário</label>
    <div class="field-row"><div><label class="check" style="margin-top:28px"><input type="checkbox" name="neutered" ${p.neutered ? 'checked' : ''}> Castrado(a)</label></div>
    ${fieldHTML({ k: 'neuterDate', label: 'Data da castração', t: 'date' }, p.neuterDate)}</div>
    <div class="field-row">${fieldHTML({ k: 'blood', label: 'Tipo sanguíneo', t: 'text', list: BLOOD_TYPES, ph: 'ex: A, B, DEA 1.1 negativo' }, p.blood)}
    <div class="field"><label for="f_idealWeight">Peso ideal</label><div class="unit-row"><input id="f_idealWeight" name="idealWeight" type="text" inputmode="decimal" placeholder="opcional"
      value="${idealKg(p) ? String(wNum(idealKg(p), wUnitOf(p))).replace('.', ',') : ''}"><select name="wUnit" id="f_wUnit" aria-label="Unidade do peso">${['kg', 'g'].map((u) => `<option ${u === wUnitOf(p) ? 'selected' : ''}>${u}</option>`).join('')}</select></div></div></div>
    <div class="field-row">${fieldHTML({ k: 'color', label: 'Pelagem / cor', t: 'text' }, p.color)}
    ${fieldHTML({ k: 'chip', label: 'Microchip', t: 'text' }, p.chip)}</div>
    <details class="plan-form" ${p.plan && p.plan.op ? 'open' : ''}><summary>🪪 Plano de saúde / convênio</summary>
    <div class="field-row">${fieldHTML({ k: 'planOp', label: 'Operadora', t: 'text', ph: 'ex: Petlove Saúde' }, (p.plan || {}).op)}
    ${fieldHTML({ k: 'planName', label: 'Plano', t: 'text', ph: 'ex: Completo' }, (p.plan || {}).name)}</div>
    <div class="field-row">${fieldHTML({ k: 'planCard', label: 'Nº da carteirinha', t: 'text' }, (p.plan || {}).card)}
    ${fieldHTML({ k: 'planHolder', label: 'Titular', t: 'text' }, (p.plan || {}).holder)}</div>
    <div class="field-row">${fieldHTML({ k: 'planStart', label: 'Início do plano', t: 'date' }, (p.plan || {}).start)}
    ${fieldHTML({ k: 'planGrace', label: 'Fim da carência', t: 'date' }, (p.plan || {}).grace)}</div>
    <div class="field-row">${fieldHTML({ k: 'planValid', label: 'Validade / renovação', t: 'date' }, (p.plan || {}).valid)}
    ${fieldHTML({ k: 'planPhone', label: 'Tel. da operadora', t: 'tel' }, (p.plan || {}).phone)}</div>
    <div class="field-row">${fieldHTML({ k: 'planPrice', label: 'Mensalidade (R$)', t: 'text', ph: 'entra nos gastos todo mês' }, (p.plan || {}).price)}<div></div></div>
    ${fieldHTML({ k: 'planNotes', label: 'Cobertura / observações', t: 'text', ph: 'ex: cirurgia só após 180 dias' }, (p.plan || {}).notes)}
    </details>
    <div class="field-row">${fieldHTML({ k: 'vet', label: 'Veterinário', t: 'text' }, p.vet)}
    ${fieldHTML({ k: 'vetPhone', label: 'Telefone do vet', t: 'tel' }, p.vetPhone)}</div>
    ${fieldHTML({ k: 'notes', label: 'Observações (temperamento, cuidados especiais…)', t: 'textarea' }, p.notes)}`;
  let photo = p.photo;
  openModal({
    title: pet ? 'Editar pet' : 'Novo pet', body,
    onOpen: () => {
      const spSel = $('#f_species'), spRow = $('#spOtherRow');
      if (spSel && spRow) { const sync = () => (spRow.hidden = spSel.value !== 'Outro'); spSel.onchange = sync; sync(); }
      $('#petPhoto').onchange = async (e) => {
        const f = e.target.files[0]; if (!f) return;
        photo = await resizeImage(f, 400, 0.82);
        $('#modalBody .avatar').innerHTML = `<img src="${photo}" alt="">`;
      };
    },
    onSave: async (fd) => {
      const data = Object.fromEntries(['name', 'nick', 'species', 'breed', 'sex', 'birth', 'adopted', 'color', 'chip', 'vet', 'vetPhone', 'notes', 'neuterDate', 'blood', 'idealWeight'].map((k) => [k, (fd.get(k) || '').trim()]));
      data.neutered = fd.get('neutered') === 'on';
      data.diabetic = fd.get('diabetic') === 'on';
      const plan = Object.fromEntries(['Op', 'Name', 'Card', 'Holder', 'Start', 'Grace', 'Valid', 'Phone', 'Price', 'Notes'].map((k) => [k.toLowerCase(), (fd.get('plan' + k) || '').trim()]));
      data.plan = Object.values(plan).some(Boolean) ? plan : null;
      const oldPlan = pet && pet.plan ? { ...pet.plan } : null;
      if (data.plan && oldPlan && oldPlan.fixedId) data.plan.fixedId = oldPlan.fixedId;
      data.wUnit = fd.get('wUnit') === 'g' ? 'g' : 'kg';
      if (data.idealWeight) {
        const iw = Number(data.idealWeight.replace(/\s*k?g$/i, '').replace(',', '.'));
        if (!(iw > 0)) { toast('Peso ideal precisa ser um número'); return false; }
        data.idealWeight = String(data.wUnit === 'g' ? Math.round(iw) / 1000 : iw);
      }
      const spo = capSp(fd.get('speciesOther') || '');
      if (data.species === 'Outro' && spo) {
        data.species = spo;
        if (!otherSpecies().includes(spo)) state.settings.otherSpecies = [...otherSpecies(), spo];
      }
      data.photo = photo;
      if (pet) Object.assign(pet, data, { edited: Date.now() });
      else { data.id = uid(); data.created = Date.now(); state.pets.push(data); }
      if (typeof syncPlanExpense === 'function') syncPlanExpense(pet || data, oldPlan);
      await save(); toast('Pet salvo ✓'); pet ? render() : go('pet/' + data.id);
    },
    onDelete: pet ? async () => {
      if (!(await appConfirm(`${pet.name} e todos os registros dele(a) serão apagados.`, { title: 'Excluir pet?', ok: 'Excluir', danger: true }))) return;
      for (const r of state.records.filter((r) => r.petId === pet.id)) for (const fid of recFiles(r)) await fileDel(fid);
      state.records = state.records.filter((r) => r.petId !== pet.id);
      state.pets = state.pets.filter((x) => x.id !== pet.id);
      await save(); toast('Pet excluído'); go('pets');
    } : null,
  });
}

function openRecordForm(rec) {
  if (rec.type === 'diario' && !rec.id) return openDiario(rec.petId);
  const T = TYPES[rec.type];
  const isNew = !rec.id;
  const pet = petById(rec.petId);
  let body = '';
  const multi = isNew && state.pets.length > 1;
  const scoped = isNew && rec.type === 'despesa';
  if (scoped) body += scopeChipsHTML(rec.petId || rec.petIds ? 'pets' : 'geral', true);
  if (multi) {
    body += `<div class="field" id="petsField"><label>Para quais pets? (pode marcar vários)</label><div class="chips" style="flex-wrap:wrap">
      ${state.pets.map((p) => { const on = (rec.petIds || [rec.petId]).includes(p.id); return `<label class="chip ${on ? 'active' : ''}"><input type="checkbox" name="pets" value="${p.id}" ${on ? 'checked' : ''} hidden>${petIcon(p)} ${esc(p.name)}</label>`; }).join('')}
      <button type="button" class="chip" id="allPets">Todos</button></div></div>`;
  }
  const wu = rec.type === 'peso' ? (rec.wunit || wUnitOf(pet)) : null;
  body += fieldsHTML(T.fields, wu ? { ...rec, wunit: wu, kg: rec.kg != null && rec.kg !== '' ? wNum(rec.kg, wu) : rec.kg } : rec);
  const costSplit = multi && rec.type !== 'despesa' && T.fields.some((f) => f.k === 'cost');
  if (costSplit) {
    const def = ['vacina', 'saude'].includes(rec.type) ? 'cada' : 'total';
    body += `<div class="field"><label>Se marcar vários pets, o custo é:</label><div class="chips" style="flex-wrap:wrap">
      <label class="chip ${def === 'total' ? 'active' : ''}"><input type="radio" name="costMode" value="total" ${def === 'total' ? 'checked' : ''} hidden>Total da compra (dividir entre eles)</label>
      <label class="chip ${def === 'cada' ? 'active' : ''}"><input type="radio" name="costMode" value="cada" ${def === 'cada' ? 'checked' : ''} hidden>Valor de cada pet</label></div></div>`;
  }
  if (!isNew && rec.type === 'remedio') body += `<label class="check"><input type="checkbox" name="stopped" ${rec.stopped ? 'checked' : ''}> Tratamento concluído (dei todas as doses). Sai do Início e fica guardado aqui.</label>`;
  if (!isNew && rec.nextDate && rec.type !== 'evento') body += `<label class="check"><input type="checkbox" name="done" ${rec.done ? 'checked' : ''}> Lembrete concluído</label>`;
  openModal({
    title: `${T.icon} ${isNew ? 'Novo registro' : 'Editar'}: ${T.label}${pet && !multi && !scoped ? ' · ' + pet.name : (!isNew && !pet && rec.type === 'despesa' ? ' · ' + scopeLabel(rec) : '')}`,
    body,
    onOpen: () => {
      if (isNew) autoNext(rec);
      formHook(rec);
      hydrateThumbs($('#modalBody'));
      document.querySelectorAll('#keepFiles .thumb').forEach((t) => (t.querySelector('.x').onclick = (e) => {
        e.preventDefault(); const cb = t.querySelector('input'); cb.checked = !cb.checked; t.classList.toggle('removed', !cb.checked);
      }));
      if (costSplit) { const rs = [...document.querySelectorAll('#modalBody input[name="costMode"]')]; rs.forEach((r) => (r.onchange = () => rs.forEach((x) => x.parentElement.classList.toggle('active', x.checked)))); }
      if (scoped) bindScopeChips((v) => { const pf = $('#petsField'); if (pf) pf.style.display = v === 'pets' ? '' : 'none'; });
      if (!multi) return;
      const boxes = [...document.querySelectorAll('#modalBody input[name="pets"]')];
      const sync = () => boxes.forEach((b) => b.parentElement.classList.toggle('active', b.checked));
      boxes.forEach((b) => (b.onchange = sync));
      $('#allPets').onclick = () => { const all = !boxes.every((b) => b.checked); boxes.forEach((b) => (b.checked = all)); sync(); };
    },
    onSave: async (fd) => {
      const scope = scoped ? fd.get('scope') : null;
      const general = scope && scope !== 'pets';
      const petIds = general ? [null] : multi ? fd.getAll('pets') : [rec.petId || state.pets[0]?.id];
      if (!petIds.length || (!general && !petIds[0])) { toast('Marque pelo menos um pet'); return false; }
      const data = {};
      for (const f of T.fields) {
        if (f.t === 'file') continue;
        let v = (fd.get(f.k) ?? '').toString().trim();
        if (f.t === 'money' || f.t === 'number') { v = num(v, f.t === 'money'); if (v != null && isNaN(v)) { toast(`"${f.label}" precisa ser um número`); return false; } }
        data[f.k] = v === '' ? null : v;
      }
      if (!isNew && rec.nextDate !== undefined) data.done = fd.get('done') === 'on';
      if (!isNew && rec.type === 'remedio') { data.stopped = fd.get('stopped') === 'on'; data.stoppedAt = data.stopped ? (rec.stoppedAt || today()) : null; }
      if (rec.type === 'peso' && data.kg != null) {
        if (data.wunit === 'g') data.kg = Math.round(data.kg) / 1000;
        if (data.kg <= 0) { toast('Peso inválido'); return false; }
        for (const pid of petIds) { const pp = petById(pid); if (pp) pp.wUnit = data.wunit; }
      }
      if (data.nextDate && data.date && data.nextDate < data.date) { toast('A próxima data é antes da data do registro'); return false; }
      if (T.fields.some((f) => f.t === 'file')) {
        const keep = fd.getAll('keep');
        for (const old of recFiles(rec)) if (!keep.includes(old)) await fileDel(old);
        const ids = [...keep];
        for (const file of fd.getAll('file')) {
          if (!file || !file.size) continue;
          const blob = file.type.startsWith('image/') ? await resizeImageBlob(file, 1800, 0.85) : file;
          const fid = uid();
          await fileSet(fid, { blob, name: file.name, type: blob.type || file.type });
          ids.push(fid);
        }
        data.fileIds = ids;
        if (!isNew) delete rec.fileId;
      }
      if (general) data.scope = scope;
      // gasto marcado para vários pets: o valor é dividido entre eles, para o total não contar em dobro
      // divide em centavos: o que sobra vai 1 centavo para os primeiros, para a soma bater com o total
      let splitTotal = null;
      if (isNew && costSplit && petIds.length > 1 && data.cost && fd.get('costMode') === 'total') {
        splitTotal = data.cost;
        data.notes = [data.notes, `Custo total dividido entre ${petIds.length} pets.`].filter(Boolean).join('\n');
      }
      if (isNew && petIds.length > 1) data.groupId = uid();
      if (isNew && rec.type === 'despesa' && petIds.length > 1 && data.cost) {
        splitTotal = data.cost;
        data.notes = [data.notes, `Valor total dividido entre ${petIds.length} pets.`].filter(Boolean).join('\n');
      }
      if (isNew) {
        for (const [i, pid] of petIds.entries()) {
          const r = Object.assign({ type: rec.type, created: Date.now() }, rec, data, { id: uid(), petId: pid });
          if (splitTotal != null) { const c = Math.round(splitTotal * 100), n = petIds.length; r.cost = (Math.floor(c / n) + (i < c % n ? 1 : 0)) / 100; }
          delete r.petIds;
          // um arquivo pertence a um registro só: nos demais pets, guardamos uma cópia
          if (r.fileIds?.length && i > 0) {
            const copies = [];
            for (const fid of r.fileIds) { const f = await fileGet(fid); const nid = uid(); if (f) { await fileSet(nid, f); copies.push(nid); } }
            r.fileIds = copies;
          }
          state.records.push(r);
          if (typeof stockAfterRecord === 'function') stockAfterRecord(r);
        }
      } else {
        // mudou quantos frascos tem: a conta recomeça a partir de agora
        if (rec.type === 'remedio' && typeof medGiven === 'function' && (Number(data.packs) !== Number(rec.packs) || Number(data.perPack) !== Number(rec.perPack))) data.packsBase = medGiven(rec);
        const kindChanged = rec.type === 'cuidado' && data.kind != null && data.kind !== rec.kind && typeof stockUndoRecord === 'function';
        if (kindChanged) stockUndoRecord(rec);
        Object.assign(rec, data, { edited: Date.now() });
        if (kindChanged) stockAfterRecord(rec);
      }
      await save(); toast(petIds.length > 1 ? `Salvo para ${petIds.length} pets ✓` : 'Salvo ✓'); render();
    },
    onDelete: isNew ? null : async () => {
      for (const fid of recFiles(rec)) await fileDel(fid);
      if (typeof stockUndoRecord === 'function') stockUndoRecord(rec);
      state.records = state.records.filter((r) => r.id !== rec.id);
      await save(); toast('Excluído'); render();
    },
  });
}

/* Sugere a próxima data conforme o tipo (o usuário pode mudar). Só preenche enquanto ele não editar o campo. */
const NEXT_DAYS = { Vermífugo: 90, 'Antipulgas / carrapatos': 30, Banho: 15, Tosa: 45, Unhas: 30 };
function autoNext(rec) {
  const next = $('#f_nextDate'), date = $('#f_date'), kind = $('#f_kind');
  if (!next || !date) return;
  let touched = !!next.value;
  next.addEventListener('input', () => (touched = true));
  const upd = () => {
    if (touched || !date.value) return;
    const n = rec.type === 'vacina' ? 365 : NEXT_DAYS[kind?.value];
    next.value = n ? addDays(date.value, n) : '';
  };
  date.addEventListener('change', upd);
  kind?.addEventListener('change', upd);
  upd();
}

function quickAdd(petId) {
  openModal({
    title: 'O que você quer registrar?',
    body: `<div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(140px,1fr))">${Object.entries(TYPES).filter(([k]) => typeFits(k, petById(petId))).map(([k, T]) => `<button type="button" class="btn" data-q="${k}">${T.icon} ${T.label}</button>`).join('')}</div>`,
    onOpen: () => document.querySelectorAll('[data-q]').forEach((b) => (b.onclick = () => { modal.close(); openRecordForm({ type: b.dataset.q, petId }); })),
  });
}
function pickPet(cb) {
  if (state.pets.length === 1) return cb(state.pets[0].id);
  openModal({
    title: 'Para qual pet?',
    body: `<div class="list">${state.pets.map((p) => `<button type="button" class="card pet-card" data-pp="${p.id}">${avatarHTML(p)}<div class="name">${esc(p.name)}</div></button>`).join('')}</div>`,
    onOpen: () => document.querySelectorAll('[data-pp]').forEach((b) => (b.onclick = () => { modal.close(); cb(b.dataset.pp); })),
  });
}

/* "Feito": conclui o lembrete e já cria o próximo registro com o mesmo intervalo */
async function markDone(ids) {
  const recs = ids.split(',').map((id) => state.records.find((x) => x.id === id)).filter(Boolean);
  const r = recs[0];
  if (!r) return;
  recs.forEach((x) => (x.done = true));
  if (r.type === 'evento') { await save(); toast('Compromisso concluído'); return render(); }
  const interval = r.nextDate && r.date ? diffDays(r.nextDate, r.date) : 0;
  const copy = { type: r.type, petId: r.petId, date: today(), petIds: recs.map((x) => x.petId) };
  ['name', 'kind', 'vet', 'lote'].forEach((k) => r[k] && (copy[k] = r[k]));
  if (interval > 0) copy.nextDate = addDays(today(), interval);
  await save();
  render();
  openRecordForm(copy);
  toast('Lembrete concluído. Confira o novo registro.');
}

/* ---------------- Imagens e arquivos ---------------- */
function loadImg(file) {
  return new Promise((res, rej) => { const img = new Image(); img.onload = () => res(img); img.onerror = rej; img.src = URL.createObjectURL(file); });
}
async function drawResized(file, max) {
  const img = await loadImg(file);
  const s = Math.min(1, max / Math.max(img.width, img.height));
  const c = document.createElement('canvas');
  c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
  const ctx2 = c.getContext('2d');
  ctx2.fillStyle = '#fff'; ctx2.fillRect(0, 0, c.width, c.height); // fundo branco (PNG transparente vira JPEG)
  ctx2.drawImage(img, 0, 0, c.width, c.height);
  URL.revokeObjectURL(img.src);
  return c;
}
async function resizeImage(file, max, q) { return (await drawResized(file, max)).toDataURL('image/jpeg', q); }
async function resizeImageBlob(file, max, q) {
  try { const c = await drawResized(file, max); return await new Promise((r) => c.toBlob(r, 'image/jpeg', q)); } catch { return file; }
}
const thumbCache = new Map();
async function hydrateThumbs(root) {
  for (const img of root.querySelectorAll('img[data-thumb]')) {
    const id = img.dataset.thumb;
    if (!thumbCache.has(id)) {
      const f = await fileGet(id);
      thumbCache.set(id, f ? ((f.type || '').startsWith('image/') ? URL.createObjectURL(f.blob) : 'pdf') : 'missing');
    }
    const u = thumbCache.get(id);
    if (u === 'pdf' || u === 'missing') { img.replaceWith(Object.assign(document.createElement('span'), { className: 'pdf', textContent: u === 'pdf' ? '📄 PDF' : '?' })); }
    else img.src = u;
  }
}
async function openGallery(r) {
  const ids = recFiles(r);
  const items = [];
  for (const id of ids) { const f = await fileGet(id); if (f) items.push({ id, f, url: URL.createObjectURL(f.blob) }); }
  openModal({
    title: `${TYPES[r.type].icon} ${TYPES[r.type].title(r)}`,
    body: items.map(({ f, url }) => (f.type || '').startsWith('image/')
      ? `<div style="margin-bottom:12px"><img src="${url}" style="width:100%;border-radius:14px" alt=""><a class="btn sm" href="${url}" download="${esc(f.name || 'foto.jpg')}">⬇️ Baixar</a></div>`
      : `<div style="margin-bottom:12px"><a class="btn" href="${url}" target="_blank" download="${esc(f.name || 'documento.pdf')}">📄 ${esc(f.name || 'Abrir PDF')}</a></div>`).join('') || '<p class="muted">Sem arquivos.</p>',
    saveLabel: 'Fechar',
    onSave: () => {},
  });
}
async function openFile(fileId) {
  const f = await fileGet(fileId);
  if (!f) return toast('Arquivo não encontrado');
  const url = URL.createObjectURL(f.blob);
  const isImg = (f.type || '').startsWith('image/');
  openModal({
    title: f.name || 'Documento',
    body: isImg ? `<img src="${url}" style="width:100%;border-radius:10px" alt="">` : `<p>Arquivo ${esc(f.type || '')}.</p>`,
    saveLabel: 'Fechar',
    onSave: () => {},
    onOpen: () => {
      const a = document.createElement('a');
      a.href = url; a.download = f.name || 'documento'; a.className = 'btn'; a.textContent = isImg ? '⬇️ Baixar' : '📄 Abrir / baixar';
      if (!isImg) a.target = '_blank';
      $('#modalBody').appendChild(a);
    },
  });
}
function download(name, blob) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
const blobToDataURL = (b) => new Promise((r) => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(b); });
const dataURLToBlob = async (u) => (await fetch(u)).blob();

/* ---------------- Backup ---------------- */
async function backupPayload() {
  const files = {};
  for (const k of await fileKeys()) { const f = await fileGet(k); files[k] = { name: f.name, type: f.type, data: await blobToDataURL(f.blob) }; }
  return { app: 'meus-pets', version: 1, exported: new Date().toISOString(), state, files };
}
async function exportBackup() {
  const payload = await backupPayload();
  download(`meus-pets-backup-${today()}.json`, new Blob([JSON.stringify(payload)], { type: 'application/json' }));
  state.settings.lastBackup = Date.now();
  await save();
  toast('Backup exportado');
  if (location.hash.startsWith('#config')) renderConfig();
}
async function importBackup(file) {
  try { await importData(JSON.parse(await file.text())); }
  catch (e) { console.error(e); toast('Não consegui ler esse arquivo de backup'); }
}
async function importData(data) {
  {
    if (data.app !== 'meus-pets' || !data.state) throw new Error('formato');
    const mode = state.pets.length
      ? await appChoose('Quer juntar o backup com o que já está no app, ou trocar tudo pelo backup?', { title: 'Importar backup',
        options: [[null, 'Cancelar'], ['replace', 'Substituir tudo', 'danger'], ['merge', 'Juntar', 'primary']] })
      : 'replace';
    if (!mode) { toast('Importação cancelada'); return; }
    if (mode === 'replace' && !(await appConfirm('Tudo o que está no app agora será trocado pelo backup. Isso não pode ser desfeito.', { title: 'Substituir tudo?', ok: 'Substituir', danger: true }))) { toast('Importação cancelada'); return; }
    if (mode === 'replace') {
      for (const k of await fileKeys()) await fileDel(k);
      const drive = state.settings.drive;
      state = Object.assign({ pets: [], records: [], contacts: [], stock: [], settings: {} }, data.state);
      if (drive) state.settings.drive = drive;
    } else {
      // junta por id; se o mesmo item existe nos dois, fica a versão editada por último
      const stamp = (x) => Number(x.edited) || Number(x.created) || 0;
      const mergeList = (k) => {
        const cur = state[k] || (state[k] = []);
        const idx = new Map(cur.map((x, i) => [x.id, i]));
        for (const x of data.state[k] || []) {
          if (!x || x.id == null) { if (x) cur.push(x); continue; }
          if (!idx.has(x.id)) { idx.set(x.id, cur.length); cur.push(x); continue; }
          const i = idx.get(x.id); if (stamp(x) > stamp(cur[i])) cur[i] = x;
        }
      };
      ['pets', 'records', 'contacts', 'stock'].forEach(mergeList);
      // rotina da casa: tarefas com id, ou pelo nome
      const hk = (t) => t.id || t.name;
      const house = state.house || (state.house = []);
      for (const t of data.state.house || []) if (!house.some((x) => hk(x) === hk(t))) house.push(t);
      // ajustes: o que não existe aqui vem do backup (limites de gastos também, categoria a categoria)
      const bs = data.state.settings || {};
      for (const [k, v] of Object.entries(bs)) if (k !== 'drive' && state.settings[k] == null) state.settings[k] = v;
      if (bs.budgets) state.settings.budgets = Object.assign({}, bs.budgets, state.settings.budgets || {});
      if (bs.species) state.settings.species = [...new Set([...(state.settings.species || []), ...bs.species])];
      if (bs.otherSpecies) state.settings.otherSpecies = [...new Set([...(state.settings.otherSpecies || []), ...bs.otherSpecies])];
    }
    for (const [k, f] of Object.entries(data.files || {})) await fileSet(k, { name: f.name, type: f.type, blob: await dataURLToBlob(f.data) });
    await save(); applyTheme();
    toast('Backup importado'); go('home'); render();
  }
}
function exportCSV(recs) {
  const rows = [['Data', 'Pet / para quem', 'Categoria', 'Descrição', 'Marca', 'Loja', 'Gostaram?', 'Parcela', 'Valor']].concat(recs.map((r) => [fmtD(r.date), whoLabel(r).replace(/^\S+ /, ''), finCategory(r), TYPES[r.type].title(r), r.brand || '', r.shop || '', r.liked || '', r._parcel || 'à vista', String(r.cost).replace('.', ',')]));
  const csv = '﻿' + rows.map((r) => r.map((c) => `"${String(c ?? '').replace(/"/g, '""')}"`).join(';')).join('\r\n');
  download(`gastos-pets-${today()}.csv`, new Blob([csv], { type: 'text/csv;charset=utf-8' }));
}

/* ---------------- Backup automático no Google Drive ----------------
   Usa a conta Google que a pessoa escolher ao conectar (pode ser qualquer uma).
   O app só enxerga os arquivos que ele mesmo criou no Drive (permissão drive.file). */
const GOOGLE_CLIENT_ID = '';

/* ---------------- Fale conosco ----------------
   Envia pelo Web3Forms (grátis, sem servidor). A chave NÃO é o e-mail: ela só aponta para o e-mail
   cadastrado no web3forms.com. Para trocar o e-mail que recebe, gere uma chave nova lá e troque aqui. */
const FEEDBACK_KEY = '';
const APP_VER = 'v80';
const FEEDBACK_KINDS = { 'Dúvida': '🤔', 'Sugestão': '💡', 'Reclamação': '😕', 'Elogio': '💖' };
function openFeedback(kind) {
  if (!FEEDBACK_KEY) { toast('O Fale conosco ainda está sendo configurado'); return; }
  const k0 = FEEDBACK_KINDS[kind] ? kind : 'Sugestão';
  openModal({
    title: '✉️ Fale conosco', saveLabel: 'Enviar',
    body: `<div class="field"><label>Sobre o quê?</label><div class="chips" style="flex-wrap:wrap">${Object.entries(FEEDBACK_KINDS).map(([k, e]) =>
        `<label class="chip ${k === k0 ? 'active' : ''}"><input type="radio" name="kind" value="${k}" ${k === k0 ? 'checked' : ''} hidden><span class="emo">${e}</span> ${k}</label>`).join('')}</div></div>
      ${fieldHTML({ k: 'message', label: 'Sua mensagem', t: 'textarea', req: true })}
      ${fieldHTML({ k: 'name', label: 'Seu nome (opcional)', t: 'text' })}
      ${fieldHTML({ k: 'email', label: 'Seu e-mail, se quiser resposta (opcional)', t: 'email' })}
      <input type="checkbox" name="botcheck" hidden tabindex="-1" autocomplete="off">
      <p class="small muted" style="margin:0">Vai só o que você escrever aqui, com a versão do app. Os dados dos seus pets não são enviados.</p>`,
    onOpen: () => {
      const radios = [...document.querySelectorAll('#modalBody input[name="kind"]')];
      radios.forEach((r) => (r.onchange = () => radios.forEach((x) => x.parentElement.classList.toggle('active', x.checked))));
      setTimeout(() => $('#f_message')?.focus(), 50);
    },
    onSave: async (fd) => {
      const msg = String(fd.get('message') || '').trim();
      if (msg.length < 3) { toast('Escreva sua mensagem'); return false; }
      if (fd.get('botcheck')) return true;
      if (!navigator.onLine) { toast('Sem internet. Tente de novo quando conectar'); return false; }
      const kind = fd.get('kind') || 'Sugestão', name = String(fd.get('name') || '').trim(), email = String(fd.get('email') || '').trim();
      const btn = $('#modalSave'); btn.disabled = true; btn.textContent = 'Enviando…';
      try {
        const body = { access_key: FEEDBACK_KEY, subject: `Meus Pets · ${kind}`, from_name: name || 'Usuário do Meus Pets', tipo: kind, message: msg,
          nome: name || '(não informado)', versao: APP_VER, aparelho: navigator.userAgent.slice(0, 160) };
        if (email) body.email = email;
        const r = await fetch('https://api.web3forms.com/submit', { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(body) });
        const j = await r.json().catch(() => ({}));
        if (!r.ok || !j.success) throw new Error(j.message || r.status);
        toast('Mensagem enviada. Obrigado! 💕'); return true;
      } catch (e) {
        console.warn('feedback', e); toast('Não foi possível enviar agora. Tente de novo mais tarde'); return false;
      } finally { btn.disabled = false; btn.textContent = 'Enviar'; }
    },
  });
}
const DRIVE_FILE = 'meus-pets-backup.json';
const DRIVE_SCOPE = 'https://www.googleapis.com/auth/drive.file openid email';
let gToken = null, gExpiry = 0, gisLoading = null, driveTimer = null, driveBusy = false;
const driveCfg = () => state.settings.drive || (state.settings.drive = {});
const driveClientId = () => (state.settings.drive && state.settings.drive.clientId) || GOOGLE_CLIENT_ID;
const tokenOk = () => gToken && Date.now() < gExpiry - 60000;

function loadGIS() {
  if (window.google?.accounts?.oauth2) return Promise.resolve();
  return gisLoading || (gisLoading = new Promise((res, rej) => {
    const sc = document.createElement('script');
    sc.src = 'https://accounts.google.com/gsi/client'; sc.async = true;
    sc.onload = res; sc.onerror = () => { gisLoading = null; rej(new Error('sem internet')); };
    document.head.appendChild(sc);
  }));
}
/* Precisa ser chamado a partir de um toque do usuário (abre a janelinha do Google). */
async function driveAuth(chooseAccount = false) {
  if (tokenOk() && !chooseAccount) return gToken;
  if (!driveClientId()) throw new Error('falta a chave do Google (Client ID) em Ajustes');
  await loadGIS();
  return new Promise((resolve, reject) => {
    const tc = google.accounts.oauth2.initTokenClient({
      client_id: driveClientId(), scope: DRIVE_SCOPE,
      callback: (r) => {
        if (r.error) return reject(new Error(r.error_description || r.error));
        gToken = r.access_token; gExpiry = Date.now() + (Number(r.expires_in) || 3600) * 1000; resolve(gToken);
      },
      error_callback: (e) => reject(new Error(e?.type === 'popup_closed' ? 'janela fechada' : (e?.type || 'cancelado'))),
    });
    const cfg = driveCfg();
    tc.requestAccessToken(chooseAccount ? { prompt: 'select_account' } : { prompt: '', login_hint: cfg.email || undefined });
  });
}
async function gfetch(url, opts = {}) {
  const r = await fetch(url, { ...opts, headers: { ...(opts.headers || {}), Authorization: 'Bearer ' + gToken } });
  if (r.status === 401) { gToken = null; throw new Error('a conexão com o Google expirou, toque de novo'); }
  if (!r.ok) { const e = new Error('Google Drive respondeu ' + r.status); e.status = r.status; throw e; }
  return r;
}
async function driveFind() {
  const q = encodeURIComponent(`name='${DRIVE_FILE}' and trashed=false`);
  const j = await (await gfetch(`https://www.googleapis.com/drive/v3/files?q=${q}&orderBy=modifiedTime%20desc&fields=files(id,modifiedTime)&spaces=drive`)).json();
  return j.files?.[0] || null;
}
async function driveUpload() {
  if (driveBusy) return;
  driveBusy = true;
  try {
    const cfg = driveCfg();
    const body = JSON.stringify(await backupPayload());
    const boundary = 'meuspets' + uid();
    const meta = cfg.fileId ? {} : { name: DRIVE_FILE, mimeType: 'application/json', description: 'Backup do app Meus Pets' };
    const multipart = `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(meta)}\r\n`
      + `--${boundary}\r\nContent-Type: application/json\r\n\r\n${body}\r\n--${boundary}--`;
    const url = cfg.fileId
      ? `https://www.googleapis.com/upload/drive/v3/files/${cfg.fileId}?uploadType=multipart&fields=id`
      : 'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id';
    let r;
    try {
      r = await gfetch(url, { method: cfg.fileId ? 'PATCH' : 'POST', headers: { 'Content-Type': `multipart/related; boundary=${boundary}` }, body: multipart });
    } catch (e) {
      if (cfg.fileId && e.status === 404) { cfg.fileId = null; driveBusy = false; return driveUpload(); } // arquivo apagado no Drive: cria de novo
      throw e;
    }
    const j = await r.json();
    if (j.id) cfg.fileId = j.id;
    cfg.last = Date.now(); cfg.dirty = false;
    await kvSet('state', state);
  } finally { driveBusy = false; }
}
function driveSchedule() {
  const cfg = state.settings.drive;
  if (!cfg?.enabled) return;
  cfg.dirty = true;
  clearTimeout(driveTimer);
  driveTimer = setTimeout(() => { if (tokenOk()) driveUpload().catch((e) => console.warn(e)); }, 5000);
}
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden' && state.settings.drive?.enabled && state.settings.drive.dirty && tokenOk()) driveUpload().catch(() => {});
});
async function driveConnect() {
  try {
    await driveAuth(true);
    const u = await (await gfetch('https://www.googleapis.com/oauth2/v3/userinfo')).json();
    const cfg = driveCfg();
    cfg.email = u.email; cfg.enabled = true;
    const found = await driveFind();
    if (found) {
      cfg.fileId = found.id;
      await kvSet('state', state);
      if (await appConfirm(`Já existe um backup no Drive de ${u.email} (salvo em ${new Date(found.modifiedTime).toLocaleString(LOC())}). Quer trazer esses dados para este aparelho?`, { title: 'Backup encontrado', ok: 'Trazer dados', cancel: 'Agora não' })) {
        return driveRestore();
      }
    }
    await driveUpload();
    toast('Drive conectado e backup feito ✓');
    render();
  } catch (e) { console.error(e); toast('Não foi possível conectar: ' + e.message); }
}
async function driveBackupNow() {
  try { await driveAuth(); await driveUpload(); toast('Backup salvo no Google Drive ✓'); render(); }
  catch (e) { console.error(e); toast('Falha no backup: ' + e.message); }
}
async function driveRestore() {
  try {
    await driveAuth();
    const cfg = driveCfg();
    const f = cfg.fileId ? { id: cfg.fileId } : await driveFind();
    if (!f) return toast('Nenhum backup encontrado no Drive');
    const data = await (await gfetch(`https://www.googleapis.com/drive/v3/files/${f.id}?alt=media`)).json();
    await importData(data);
  } catch (e) { console.error(e); toast('Não foi possível restaurar: ' + e.message); }
}
async function driveDisconnect() {
  if (!(await appConfirm('O arquivo que já está no Drive continua lá.', { title: 'Parar o backup automático?', ok: 'Parar backup' }))) return;
  try { if (gToken && window.google?.accounts?.oauth2) google.accounts.oauth2.revoke(gToken, () => {}); } catch {}
  gToken = null;
  const cfg = driveCfg(); cfg.enabled = false; cfg.fileId = null; cfg.email = null;
  await kvSet('state', state); toast('Drive desconectado'); render();
}
function driveSectionHTML() {
  const cfg = state.settings.drive || {};
  const when = cfg.last ? new Date(cfg.last).toLocaleString(LOC()) : 'nunca';
  let h = `<h2>☁️ Backup automático no Google Drive</h2><div class="card stack">`;
  if (!driveClientId()) {
    h += `<p class="small muted" style="margin:0">Para ligar, cole aqui a chave gratuita do Google (Client ID). Só precisa fazer isso uma vez.</p>
      <div class="field" style="margin:0"><input id="gcid" placeholder="123456-abc.apps.googleusercontent.com"></div>
      <div class="row"><button class="btn primary" id="gcidSave">Salvar chave</button></div>`;
  } else if (!cfg.enabled) {
    h += `<p class="small muted" style="margin:0">Guarda uma cópia de tudo (pets, registros, fotos e documentos) no seu Google Drive, sozinho, sempre que você mudar algo.
      Pode ser <b>qualquer conta Google</b>: você escolhe na hora de conectar.</p>
      <div class="row"><button class="btn primary" id="gConnect">Conectar conta Google</button></div>`;
  } else {
    h += `<p class="small" style="margin:0">Conectado: <b>${esc(cfg.email || 'conta Google')}</b><br>Último backup: ${esc(when)}
      ${cfg.dirty ? ' <span class="badge warn">alterações ainda não salvas</span>' : ' <span class="badge">em dia</span>'}</p>
      <p class="small muted" style="margin:0">Enquanto o app estiver aberto, cada alteração vai para o Drive em alguns segundos. Por segurança o Google pede para reconfirmar a conta de vez em quando: é só tocar em "Fazer backup agora".</p>
      <div class="row"><button class="btn primary" id="gNow">☁️ Fazer backup agora</button><button class="btn" id="gRestore">⬇️ Restaurar do Drive</button>
      <button class="btn ghost" id="gOff">Desconectar</button></div>`;
  }
  return h + `</div>`;
}
function bindDriveSection() {
  const on = (id, fn) => { const el = $('#' + id); if (el) el.onclick = fn; };
  on('gcidSave', async () => {
    const v = ($('#gcid').value || '').trim();
    if (!/\.apps\.googleusercontent\.com$/.test(v)) return toast('Essa chave não parece um Client ID do Google');
    driveCfg().clientId = v; await kvSet('state', state); toast('Chave salva'); render();
  });
  on('gConnect', driveConnect);
  on('gNow', driveBackupNow);
  on('gRestore', driveRestore);
  on('gOff', driveDisconnect);
}
function driveHomeBanner() {
  const cfg = state.settings.drive;
  if (!cfg?.enabled || tokenOk()) return '';
  const stale = !cfg.last || Date.now() - cfg.last > 86400000;
  if (!cfg.dirty && !stale) return '';
  return `<div class="item c2" style="align-items:center;margin-bottom:6px"><div class="ico">☁️</div>
    <div class="body"><div class="t">Backup no Drive pendente</div><div class="s">Último: ${cfg.last ? new Date(cfg.last).toLocaleString(LOC()) : 'nunca'}</div></div>
    <button class="btn sm primary" id="gBanner">Salvar agora</button></div>`;
}

/* ---------------- Calendário e avisos ---------------- */
function exportICS() {
  const rem = reminders().filter((x) => x.when >= addDays(today(), -1));
  if (!rem.length) return toast('Nenhum lembrete futuro para enviar');
  const stamp = new Date().toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
  const icsEsc = (s) => String(s).replace(/[\\;,]/g, (c) => '\\' + c).replace(/\n/g, '\\n');
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Meus Pets//PT-BR', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH'];
  for (const x of rem) {
    const d = x.when.replace(/-/g, '');
    lines.push('BEGIN:VEVENT', `UID:${x.r.id}-${d}@meus-pets`, `DTSTAMP:${stamp}`);
    if (x.r.time) {
      const t = x.r.time.replace(':', '') + '00';
      lines.push(`DTSTART:${d}T${t}`, 'DURATION:PT1H');
    } else {
      lines.push(`DTSTART;VALUE=DATE:${d}`, `DTEND;VALUE=DATE:${addDays(x.when, 1).replace(/-/g, '')}`);
    }
    lines.push(`SUMMARY:${icsEsc(`${petIcon(x.pet)} ${x.pet.name}: ${reminderLabel(x)}`)}`);
    if (x.r.notes || x.r.place) lines.push(`DESCRIPTION:${icsEsc([x.r.place, x.r.notes].filter(Boolean).join('\n'))}`);
    lines.push('BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${icsEsc(x.pet.name + ': ' + reminderLabel(x))}`, x.r.time ? 'TRIGGER:-PT2H' : 'TRIGGER:-PT15H', 'END:VALARM');
    lines.push('BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${icsEsc(x.pet.name + ': ' + reminderLabel(x))}`, 'TRIGGER:-P1D', 'END:VALARM', 'END:VEVENT');
  }
  lines.push('END:VCALENDAR');
  download(`lembretes-pets-${today()}.ics`, new Blob([lines.join('\r\n')], { type: 'text/calendar' }));
  toast('Abra o arquivo baixado para adicionar ao calendário');
}
async function enableNotifications() {
  if (!('Notification' in window)) return toast('Este navegador não suporta avisos');
  const p = await Notification.requestPermission();
  if (p === 'granted') { state.settings.notify = true; await save(); toast('Avisos ativados'); notifyDue(true); }
  else toast('Permissão de avisos negada');
}
async function notifyDue(force) {
  if (!('Notification' in window) || Notification.permission !== 'granted') return;
  if (!force && state.settings.lastNotify === today()) return;
  const due = reminders().filter((x) => x.when <= today());
  const low = state.stock.filter((it) => stockStatus(it).low);
  state.stock.filter((it) => stockStatus(it).expSoon).forEach((it) => low.includes(it) || low.push(it));
  state.settings.lastNotify = today(); await save();
  if (!due.length && !low.length && !notifyExtras().length) return force && toast('Nada para hoje');
  const lines = due.map((x) => `${x.pet.name}: ${reminderLabel(x)} (${relDays(x.when)})`).concat(low.map((it) => `📦 ${stockTitle(it)} ${stockStatus(it).low ? 'acabando' : 'vencendo'}`), notifyExtras());
  const body = lines.slice(0, 6).join('\n') + (lines.length > 6 ? `\n+${lines.length - 6}` : '');
  const reg = await navigator.serviceWorker?.getRegistration();
  const opts = { body, icon: 'icon-192.png', badge: 'icon-192.png', tag: 'meus-pets-hoje', data: { url: './#agenda' } };
  const ttl = `🐾 ${lines.length} aviso(s) de hoje`;
  if (reg) reg.showNotification(ttl, opts); else new Notification(ttl, opts);
}

/* ---------------- Teclado do celular: nada fica escondido ---------------- */
(function keyboardGuard() {
  const vv = window.visualViewport; if (!vv) return;
  const upd = () => {
    document.documentElement.style.setProperty('--vvh', vv.height + 'px');
    document.body.classList.toggle('kb', vv.height < window.innerHeight * 0.75 && /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName || ''));
  };
  vv.addEventListener('resize', upd); vv.addEventListener('scroll', upd); upd();
  document.addEventListener('focusin', (e) => {
    const el = e.target; if (!/INPUT|TEXTAREA/.test(el.tagName) || /checkbox|radio|file|date|time/.test(el.type)) return;
    setTimeout(() => { upd(); el.scrollIntoView({ block: 'center', behavior: 'smooth' }); }, 300);
  });
  document.addEventListener('focusout', () => setTimeout(upd, 100));
})();

/* ---------------- Instalação (PWA) ---------------- */
let installEvt;
window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); installEvt = e; $('#installBtn').hidden = false; });
$('#installBtn').onclick = async () => { if (!installEvt) return; installEvt.prompt(); await installEvt.userChoice; installEvt = null; $('#installBtn').hidden = true; };
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then((reg) => {
    const check = () => reg.update().catch(() => {});
    document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && check());
    setInterval(check, 30 * 60 * 1000);
  }).catch(() => {});
  // Quando chega versão nova, recarrega sozinho (só se já havia uma versão antes)
  let reloaded = false;
  const hadController = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadController || reloaded) return;
    reloaded = true; location.reload();
  });
}

/* ---------------- Início ---------------- */
(async function start() {
  // espera os outros scripts (extras.js) carregarem antes de desenhar a tela
  if (document.readyState === 'loading') await new Promise((r) => document.addEventListener('DOMContentLoaded', r));
  try { await load(); } catch (e) { console.error(e); toast('Não foi possível abrir o armazenamento'); }
  if (navigator.storage?.persist) navigator.storage.persist().catch(() => {});
  // Link especial ?inicial carrega os pets iniciais (só se o app estiver vazio)
  if (new URLSearchParams(location.search).has('inicial')) {
    if (!state.pets.length) {
      try {
        const data = await (await fetch('inicial.json', { cache: 'no-store' })).json();
        state = Object.assign({ pets: [], records: [], contacts: [], stock: [], settings: {} }, data.state);
        await save();
        setTimeout(() => toast(`${state.pets.length} pets carregados 🐾`), 300);
      } catch (e) { console.error(e); }
    }
    history.replaceState(null, '', location.pathname + location.hash);
  }
  applyTheme();
  await applyNotifAction(new URLSearchParams(location.search).get('dar'));
  render();
  notifyDue(false);
})();
/* "Dei o remédio" tocado direto na notificação */
async function applyNotifAction(dar) {
  if (!dar || typeof setDose !== 'function') return;
  const list = dar.split(',').map((x) => x.split('|')).filter((x) => x.length === 2);
  for (const [rid, key] of list) { const r = state.records.find((x) => x.id === rid); if (r && !(r.doses || {})[key]) await setDose(rid, key, new Date().toISOString()); }
  if (list.length) setTimeout(() => toast(list.length > 1 ? `${list.length} doses registradas ✓` : 'Dose registrada ✓'), 300);
  history.replaceState(null, '', location.pathname + (location.hash || '#home'));
}
navigator.serviceWorker?.addEventListener('message', (e) => { if (e.data?.dar) applyNotifAction(e.data.dar); });
