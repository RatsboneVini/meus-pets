/* ================= Idiomas (i18n) =================
   O app é escrito em português. Para outros idiomas, este arquivo troca os textos na tela
   usando um dicionário (i18n/<código>.js): chave = texto em português, valor = tradução.
   {0}, {1}... marcam partes que mudam (nomes, números, datas).
   Para adicionar um idioma: crie i18n/<código>.js com I18N_DICT['<código>'] = {...},
   coloque o idioma em LANGS abaixo e o arquivo em sw.js (FILES). */
(function () {
  // [código, nome no próprio idioma, locale padrão para datas/números, pronto?]
  const LANGS = [
    ['pt-BR', 'Português (Brasil)', 'pt-BR'],
    ['en', 'English', 'en-US'],
    ['es', 'Español', 'es-ES'],
    ['id', 'Bahasa Indonesia', 'id-ID'],
    ['ms', 'Bahasa Melayu', 'ms-MY'],
    ['jv', 'Basa Jawa', 'jv-ID'],
    ['su', 'Basa Sunda', 'su-ID'],
    ['de', 'Deutsch', 'de-DE'],
    ['fil', 'Filipino', 'fil-PH'],
    ['fr', 'Français', 'fr-FR'],
    ['it', 'Italiano', 'it-IT'],
    ['sw', 'Kiswahili', 'sw-KE'],
    ['nl', 'Nederlands', 'nl-NL'],
    ['pl', 'Polski', 'pl-PL'],
    ['pt-PT', 'Português (Portugal)', 'pt-PT'],
    ['vi', 'Tiếng Việt', 'vi-VN'],
    ['tr', 'Türkçe', 'tr-TR'],
    ['ru', 'Русский', 'ru-RU'],
    ['uk', 'Українська', 'uk-UA'],
    ['he', 'עברית', 'he-IL'],
    ['ur', 'اردو', 'ur-PK'],
    ['ar', 'العربية', 'ar-EG'],
    ['ps', 'پښتو', 'ps-AF'],
    ['fa', 'فارسی', 'fa-IR'],
    ['am', 'አማርኛ', 'am-ET'],
    ['ne', 'नेपाली', 'ne-NP'],
    ['mr', 'मराठी', 'mr-IN'],
    ['hi', 'हिन्दी', 'hi-IN'],
    ['bn', 'বাংলা', 'bn-BD'],
    ['pa', 'ਪੰਜਾਬੀ', 'pa-IN'],
    ['gu', 'ગુજરાતી', 'gu-IN'],
    ['ta', 'தமிழ்', 'ta-IN'],
    ['te', 'తెలుగు', 'te-IN'],
    ['kn', 'ಕನ್ನಡ', 'kn-IN'],
    ['ml', 'മലയാളം', 'ml-IN'],
    ['si', 'සිංහල', 'si-LK'],
    ['th', 'ไทย', 'th-TH'],
    ['lo', 'ລາວ', 'lo-LA'],
    ['my', 'မြန်မာ', 'my-MM'],
    ['km', 'ខ្មែរ', 'km-KH'],
    ['ko', '한국어', 'ko-KR'],
    ['ja', '日本語', 'ja-JP'],
    ['zh-Hans', '简体中文', 'zh-CN'],
    ['zh-Hant', '繁體中文', 'zh-TW'],
  ];
  const RTL = ['ar', 'he', 'fa', 'ur', 'ps'];
  const KEY = 'mp-lang', CUR_KEY = 'mp-currency';
  const codes = LANGS.map((l) => l[0]);
  const base = (c) => String(c || '').toLowerCase().split('-')[0];

  function detect() {
    const list = (navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || 'pt-BR']);
    // nomes antigos/alternativos que o celular pode usar
    const ALIAS = { iw: 'he', in: 'id', ji: 'yi', tl: 'fil', no: 'nb', nn: 'nb', mo: 'ro', 'pt-ao': 'pt-PT', 'pt-mz': 'pt-PT', 'pt-cv': 'pt-PT', 'pt-gw': 'pt-PT', 'pt-st': 'pt-PT', 'pt-tl': 'pt-PT' };
    for (let n of list) {
      n = String(n);
      const low = n.toLowerCase();
      if (base(n) === 'zh') return /tw|hk|mo|hant/.test(low) ? 'zh-Hant' : 'zh-Hans';
      if (base(n) === 'pt') return low === 'pt-br' || low === 'pt' ? 'pt-BR' : (ALIAS[low] || (low.startsWith('pt-pt') ? 'pt-PT' : 'pt-BR'));
      n = ALIAS[low] || ALIAS[base(n)] || n;
      const exact = codes.find((c) => c.toLowerCase() === String(n).toLowerCase());
      if (exact) return exact;
      const b = codes.find((c) => base(c) === base(n));
      if (b) return b;
    }
    return 'en'; // idioma do aparelho sem tradução: inglês atende mais gente que português
  }
  let saved = null; try { saved = localStorage.getItem(KEY); } catch (e) {}
  const lang = codes.includes(saved) ? saved : detect();
  const info = LANGS.find((l) => l[0] === lang);
  // locale para datas e números: usa o do aparelho se for do mesmo idioma (en-GB, es-MX...)
  const navL = navigator.language || '';
  let locale = base(navL) === base(lang) && navL.includes('-') ? navL : info[2];
  // navegador sem datas nesse idioma: usa inglês (melhor que cair no português)
  try { if (!Intl.DateTimeFormat.supportedLocalesOf([locale]).length) locale = 'en-US'; } catch (e) {}

  // moeda: escolhida em Ajustes; sem escolha, pelo país do aparelho
  const REGION_CUR = { BR: 'BRL', US: 'USD', GB: 'GBP', PT: 'EUR', ES: 'EUR', FR: 'EUR', DE: 'EUR', IT: 'EUR', IE: 'EUR', NL: 'EUR', BE: 'EUR', AT: 'EUR',
    FI: 'EUR', GR: 'EUR', LU: 'EUR', MT: 'EUR', SK: 'EUR', SI: 'EUR', EE: 'EUR', LV: 'EUR', LT: 'EUR', HR: 'EUR', CY: 'EUR',
    MX: 'MXN', AR: 'ARS', CL: 'CLP', CO: 'COP', PE: 'PEN', UY: 'UYU', PY: 'PYG', BO: 'BOB', VE: 'VES', EC: 'USD', CA: 'CAD', AU: 'AUD', NZ: 'NZD', IN: 'INR',
    JP: 'JPY', CN: 'CNY', TW: 'TWD', HK: 'HKD', MO: 'MOP', KR: 'KRW', CH: 'CHF', AO: 'AOA', MZ: 'MZN', ZA: 'ZAR', CV: 'CVE',
    RU: 'RUB', UA: 'UAH', PL: 'PLN', TR: 'TRY', CZ: 'CZK', HU: 'HUF', RO: 'RON', BG: 'BGN', RS: 'RSD', BA: 'BAM', MK: 'MKD', AL: 'ALL', BY: 'BYN',
    SE: 'SEK', NO: 'NOK', DK: 'DKK', IS: 'ISK', IL: 'ILS', EG: 'EGP', SA: 'SAR', AE: 'AED', MA: 'MAD', DZ: 'DZD', TN: 'TND', JO: 'JOD', IQ: 'IQD', IR: 'IRR', PK: 'PKR', AF: 'AFN',
    BD: 'BDT', NP: 'NPR', LK: 'LKR', ID: 'IDR', MY: 'MYR', SG: 'SGD', TH: 'THB', VN: 'VND', PH: 'PHP', KH: 'KHR', LA: 'LAK', MM: 'MMK',
    KE: 'KES', TZ: 'TZS', UG: 'UGX', ET: 'ETB', NG: 'NGN', GH: 'GHS', SO: 'SOS', RW: 'RWF', MG: 'MGA', GE: 'GEL', AM: 'AMD', AZ: 'AZN', KZ: 'KZT', UZ: 'UZS',
    KG: 'KGS', TJ: 'TJS', MN: 'MNT', HT: 'HTG', CR: 'CRC', GT: 'GTQ', DO: 'DOP', CU: 'CUP', PA: 'USD', SV: 'USD', HN: 'HNL', NI: 'NIO' };
  // primeiro as mais usadas; depois todas as outras que o navegador conhece
  const TOP = ['BRL', 'USD', 'EUR', 'GBP', 'ARS', 'MXN', 'CLP', 'COP', 'PEN', 'UYU', 'PYG', 'CAD', 'AUD', 'CHF', 'JPY', 'CNY', 'INR', 'AOA', 'MZN'];
  let allCur = [];
  try { allCur = Intl.supportedValuesOf('currency'); } catch (e) {}
  const CURRENCIES = [...TOP, ...Object.values(REGION_CUR), ...allCur].filter((c, i, a) => a.indexOf(c) === i);
  let savedCur = null; try { savedCur = localStorage.getItem(CUR_KEY); } catch (e) {}
  const region = (navL.split(/[-_]/).slice(1).find((p) => /^[a-z]{2}$/i.test(p)) || '').toUpperCase();
  const currency = savedCur || REGION_CUR[region] || (lang === 'pt-BR' ? 'BRL' : 'USD');
  let curSym = 'R$';
  try { curSym = (0).toLocaleString(locale, { style: 'currency', currency, currencyDisplay: 'narrowSymbol' }).replace(/[\d\s.,\u00a0]/g, '') || currency; } catch (e) { curSym = currency; }

  window.APP_LANG = lang;
  window.APP_LOCALE = locale;
  window.APP_CURRENCY = currency;
  window.APP_LANGS = LANGS;
  window.APP_CURRENCIES = CURRENCIES;
  document.documentElement.lang = lang;
  document.documentElement.dir = RTL.includes(base(lang)) ? 'rtl' : 'ltr';

  window.I18N_DICT = window.I18N_DICT || {};
  if (lang !== 'pt-BR') document.write(`<script src="i18n/${lang}.js"><\/script>`);

  /* ---------- tradutor ---------- */
  let dict = null, patterns = [];
  const cache = new Map();
  const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  function compile() {
    dict = window.I18N_DICT[lang] || null;
    if (!dict) return;
    patterns = Object.keys(dict).filter((k) => /\{\d+\}/.test(k)).map((k) => {
      const parts = k.split(/(\{\d+\})/);
      let src = '^', order = [];
      parts.forEach((p, i) => {
        const m = p.match(/^\{(\d+)\}$/);
        if (!m) { src += esc(p); return; }
        order.push(Number(m[1]));
        // grudado no fim de uma palavra (ex.: "Peso{0}" = "" ou " · 5 kg"): vazio ou começando sem letra,
        // para "Conta{0}" não pegar "Contatos"
        const glued = /\p{L}$/u.test(parts[i - 1] || '') && i === parts.length - 2;
        const gluedStart = /^\p{L}/u.test(parts[i + 1] || '') || /\p{L}$/u.test(parts[i - 1] || '');
        src += glued ? '((?:[^\\p{L}][\\s\\S]*?)?)' : gluedStart ? '([\\s\\S]*?)' : '([\\s\\S]+?)';
      });
      return { re: new RegExp(src + '$', 'su'), order, k, lit: k.replace(/\{\d+\}/g, '').length };
    }).sort((a, b) => b.lit - a.lit);
  }
  function lookup(c, depth) {
    if (cache.has(c)) return cache.get(c);
    let r = dict[c];
    if (r == null && depth < 3) {
      for (const p of patterns) {
        const m = c.match(p.re);
        if (!m) continue;
        const vals = {};
        p.order.forEach((n, i) => { const v = m[i + 1]; vals[n] = v && /\p{L}/u.test(v) ? part(v, depth + 1) : v; });
        r = dict[p.k].replace(/\{(\d+)\}/g, (_, n) => vals[n] ?? '');
        break;
      }
      // "Parte · Parte" (muito usado nas listas)
      if (r == null && c.includes(' · ')) {
        const parts = c.split(' · ');
        const t = parts.map((x) => tr(x, depth + 1));
        if (t.some((x, i) => x !== parts[i])) r = t.join(' · ');
      }
    }
    if (cache.size > 5000) cache.clear();
    cache.set(c, r == null ? null : r);
    return r;
  }
  // pedaço variável dentro de um texto: traduz se for um texto conhecido (também em minúscula: "peso" → "weight")
  function part(v, depth) {
    const t = tr(v, depth);
    if (t !== v) return t;
    const cap = v.charAt(0).toUpperCase() + v.slice(1);
    if (cap !== v && dict[cap] != null) return dict[cap].charAt(0).toLowerCase() + dict[cap].slice(1);
    return v;
  }
  function tr(s, depth = 0) {
    if (s == null) return s;
    s = String(s);
    let out = s;
    if (dict && /\p{L}/u.test(s)) {
      const m = s.match(/^([^\p{L}\p{N}]*)([\s\S]*?)([\s:.,!?…]*)$/u);
      if (m && m[2]) {
        const r = lookup(m[2].replace(/\s+/g, ' '), depth);
        if (r != null) out = m[1] + r + m[3];
        else if (depth === 0 && window.I18N_MISSES) window.I18N_MISSES.add(m[2].replace(/\s+/g, ' '));
      }
    }
    if (curSym !== 'R$' && out.includes('R$')) out = out.replace(/R\$/g, curSym);
    return out;
  }
  window.tr = (s) => tr(s);
  /* Para textos montados no código: t('Olá {0}', nome) */
  window.t = (s, ...a) => tr(s).replace(/\{(\d+)\}/g, (_, n) => (a[n] ?? ''));

  const active = () => (dict || curSym !== 'R$');
  const ATTRS = ['placeholder', 'title', 'aria-label', 'alt'];
  const SKIP = new Set(['SCRIPT', 'STYLE', 'TEXTAREA', 'CODE', 'svg']);
  function skipEl(el) {
    for (let e = el; e && e.nodeType === 1; e = e.parentElement) {
      if (SKIP.has(e.nodeName) || e.isContentEditable || e.getAttribute('translate') === 'no' || e.hasAttribute('data-noi18n')) return true;
    }
    return false;
  }
  // guarda o que já foi traduzido, para não traduzir a tradução de novo
  const doneText = new WeakMap(), doneAttr = new WeakMap();
  function doText(n) {
    const v = n.nodeValue;
    if (!v || doneText.get(n) === v || !/\p{L}/u.test(v) || skipEl(n.parentElement)) return;
    const t = tr(v);
    doneText.set(n, t);
    if (t !== v) n.nodeValue = t;
  }
  function doAttrs(el) {
    if (skipEl(el)) return;
    let memo = doneAttr.get(el);
    for (const a of ATTRS) {
      const v = el.getAttribute(a);
      if (!v || !/\p{L}/u.test(v) || (memo && memo[a] === v)) continue;
      const t = tr(v);
      if (!memo) doneAttr.set(el, (memo = {}));
      memo[a] = t;
      if (t !== v) el.setAttribute(a, t);
    }
    if (el.nodeName === 'INPUT' && (el.type === 'button' || el.type === 'submit') && el.value) { const t = tr(el.value); if (t !== el.value) el.value = t; }
  }
  function walk(root) {
    if (!root) return;
    if (root.nodeType === 3) return doText(root);
    if (root.nodeType !== 1 && root.nodeType !== 11) return;
    if (root.nodeType === 1) doAttrs(root);
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
    let n;
    while ((n = w.nextNode())) { if (n.nodeType === 3) doText(n); else doAttrs(n); }
  }
  window.translateDOM = walk;

  function startObserver() {
    compile();
    if (!active()) return;
    walk(document.body);
    if (document.title) document.title = tr(document.title);
    new MutationObserver((list) => {
      for (const m of list) {
        if (m.type === 'childList') m.addedNodes.forEach(walk);
        else if (m.type === 'characterData') doText(m.target);
        else if (m.type === 'attributes') doAttrs(m.target);
      }
    }).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });
    // avisos do sistema (notificações) também traduzidos
    const SR = window.ServiceWorkerRegistration && ServiceWorkerRegistration.prototype;
    if (SR && SR.showNotification) {
      const orig = SR.showNotification;
      SR.showNotification = function (title, opts) {
        if (opts && opts.body) opts = Object.assign({}, opts, { body: tr(opts.body) });
        return orig.call(this, tr(title), opts);
      };
    }
  }

  /* ---------- Ajustes: escolher idioma e moeda ---------- */
  function settingsHTML() {
    const opts = LANGS.map(([c, n]) => `<option value="${c}" ${c === lang ? 'selected' : ''}>${n}</option>`).join('');
    const cur = CURRENCIES.includes(currency) ? CURRENCIES : [currency, ...CURRENCIES];
    let cname = (c) => c;
    try { const dn = new Intl.DisplayNames([locale], { type: 'currency' }); cname = (c) => `${dn.of(c)} (${c})`; } catch (e) {}
    return `<h2 id="i18nH"><span aria-hidden="true">🌐</span> Idioma</h2>
    <div class="card stack">
      <label class="small" for="i18nLang" style="margin:0"><b>Idioma do app</b>${base(lang) === 'en' ? '' : ' <span translate="no" data-noi18n lang="en">· Language</span>'}</label>
      <select id="i18nLang" translate="no" data-noi18n style="width:100%">${opts}</select>
      <label class="small" for="i18nCur" style="margin:0"><b>Moeda</b></label>
      <select id="i18nCur" data-noi18n style="width:100%">${cur.map((c) => `<option value="${c}" ${c === currency ? 'selected' : ''}>${cname(c)}</option>`).join('')}</select>
      <p class="small muted" style="margin:0">Trocar a moeda não converte valores já salvos, só muda o símbolo.</p>
      ${['pt-BR', 'en', 'es'].includes(lang) ? '' : '<p class="small muted" style="margin:0"><b>Tradução automática</b></p>'}
      <p class="small muted" style="margin:0">Traduções feitas com cuidado, mas ainda sem revisão de um falante nativo. Achou algo estranho? Conte pelo "Fale conosco".</p>
    </div>`;
  }
  function hookSettings() {
    if (typeof renderConfig !== 'function') return;
    const orig = renderConfig;
    renderConfig = function () {
      orig.apply(this, arguments);
      const view = document.getElementById('view');
      if (!view || document.getElementById('i18nH')) return;
      const box = document.createElement('div');
      box.innerHTML = settingsHTML();
      view.prepend(...box.childNodes);
      document.getElementById('i18nLang').onchange = (e) => { try { localStorage.setItem(KEY, e.target.value); } catch (er) {} location.reload(); };
      document.getElementById('i18nCur').onchange = (e) => { try { localStorage.setItem(CUR_KEY, e.target.value); } catch (er) {} location.reload(); };
    };
  }
  document.addEventListener('DOMContentLoaded', () => { hookSettings(); startObserver(); });
})();
