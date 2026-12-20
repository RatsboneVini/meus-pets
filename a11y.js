/* =====================================================================
   Acessibilidade (pessoas cegas ou com baixa visão)
   - Leitor de tela (TalkBack no Android, VoiceOver no iPhone/Mac, NVDA no PC):
     nomes nos botões, itens clicáveis viram "botão", agenda e gráficos com texto,
     abas e filtros dizem qual está selecionado, aviso falado ao trocar de tela.
   - Ajustes > Acessibilidade: letra até "Máxima", alto contraste, botões maiores,
     menos animação. A letra também segue o tamanho de fonte do celular.
   Este arquivo só ACRESCENTA atributos à tela já desenhada; não muda os textos do app.
   Textos novos ficam todos em A11Y_TXT (para a tradução).
   ===================================================================== */
const A11Y_TXT = {
  secao: 'Acessibilidade',
  intro: 'Para quem enxerga pouco ou usa leitor de tela (TalkBack no Android, VoiceOver no iPhone).',
  contraste: 'Alto contraste', contrasteD: 'Letras mais escuras, bordas fortes e cores mais firmes.',
  botoes: 'Botões maiores', botoesD: 'Botões e filtros maiores, mais fáceis de tocar.',
  movimento: 'Menos animação', movimentoD: 'Tira os movimentos da tela. Já fica ligado se o celular pedir menos movimento.',
  sistema: 'A letra também acompanha o tamanho de fonte escolhido no celular.',
  pular: 'Pular para o conteúdo',
  menu: 'Menu principal',
  hoje: 'hoje', atrasado: 'tem item atrasado', nada: 'nada marcado', aniversario: 'data especial',
  selecionado: 'selecionado',
  medicoes: (n) => `${n} ${n === 1 ? 'medição' : 'medições'}`,
  de: (a, b) => `de ${a} para ${b}`,
  horario: 'Horário',
  tela: (t) => `Tela: ${t}`
};
const A11Y_SIZES = [['1.4', 'Enorme'], ['1.6', 'Máxima']];

/* ---------- preferências (guardadas em state.settings, espelhadas no localStorage para valer já na abertura) ---------- */
const a11yPrefs = () => {
  const s = (typeof state !== 'undefined' && state.settings) || {};
  return { contrast: !!s.a11yContrast, big: !!s.a11yBig, motion: !!s.a11yMotion };
};
function applyA11y() {
  const p = a11yPrefs(), el = document.documentElement;
  el.toggleAttribute('data-contrast', p.contrast);
  el.toggleAttribute('data-big', p.big);
  el.toggleAttribute('data-calm', p.motion);
  const fs = Number((typeof state !== 'undefined' && state.settings && state.settings.fontSize) || 1);
  el.toggleAttribute('data-fsbig', fs >= 1.4);
  try { localStorage.setItem('mp-a11y', JSON.stringify(Object.assign({ fsbig: fs >= 1.4 }, p))); } catch (e) {}
}
/* tamanho de fonte do sistema no iPhone (Dynamic Type): o Safari só informa por esta fonte especial */
(function sysFont() {
  if (!(window.CSS && CSS.supports && CSS.supports('font', '-apple-system-body'))) return;
  const probe = document.createElement('span'); probe.style.font = '-apple-system-body'; probe.style.position = 'absolute'; probe.style.visibility = 'hidden';
  probe.textContent = 'a'; document.body.appendChild(probe);
  const px = parseFloat(getComputedStyle(probe).fontSize); probe.remove();
  if (px > 0) document.documentElement.style.setProperty('--fs-sys', String(Math.min(Math.max(px / 17, 0.85), 2.2)));
})();

/* Ajustes: mais dois tamanhos de letra + seção Acessibilidade */
if (typeof FONT_SIZES !== 'undefined') A11Y_SIZES.forEach((x) => { if (!FONT_SIZES.some((f) => f[0] === x[0])) FONT_SIZES.push(x); });
if (typeof applyFontSize === 'function') { const o = applyFontSize; applyFontSize = function () { o(); applyA11y(); }; }
if (typeof applyTheme === 'function') { const o = applyTheme; applyTheme = function () { o(); applyA11y(); }; }
if (typeof renderConfig === 'function') { const o = renderConfig; renderConfig = function () {
  o();
  // os botões "Aa" novos ganham o tamanho da própria letra, como os outros
  view.querySelectorAll('.fs-box [data-fs]').forEach((b) => { const i = A11Y_SIZES.findIndex((x) => x[0] === b.dataset.fs); if (i >= 0) b.style.fontSize = [1.24, 1.36][i] + 'rem'; });
  const anchor = view.querySelector('.fs-box') || [...view.querySelectorAll('h2')].find((x) => x.textContent.trim() === 'Aparência')?.nextElementSibling;
  if (!anchor) return;
  const p = a11yPrefs(), T = A11Y_TXT;
  const sw = (k, on, t, d) => `<label class="a11y-row"><span class="a11y-tx"><b>${t}</b><span class="small muted">${d}</span></span>
    <input type="checkbox" role="switch" data-a11y="${k}" ${on ? 'checked' : ''}></label>`;
  const box = document.createElement('section'); box.className = 'a11y-box'; box.setAttribute('aria-labelledby', 'a11yH');
  box.innerHTML = `<h2 id="a11yH">${T.secao}</h2><div class="card"><p class="small muted" style="margin-top:0">${T.intro}</p>
    ${sw('a11yContrast', p.contrast, T.contraste, T.contrasteD)}${sw('a11yBig', p.big, T.botoes, T.botoesD)}${sw('a11yMotion', p.motion, T.movimento, T.movimentoD)}
    <p class="small muted" style="margin-bottom:0">${T.sistema}</p></div>`;
  anchor.after(box);
  box.querySelectorAll('[data-a11y]').forEach((c) => (c.onchange = async () => { state.settings[c.dataset.a11y] = c.checked; applyA11y(); await save(); }));
}; }

/* ---------- leitor de tela: completa a tela depois de cada desenho ---------- */
const A11Y_CLICK = '[data-rec], [data-gallery], .item, .med-main, .pet-card, label.link';
const isNative = (e) => /^(BUTTON|A|INPUT|SELECT|TEXTAREA|SUMMARY|LABEL)$/.test(e.tagName) && !(e.tagName === 'LABEL' && e.classList.contains('link'));
function a11yFix(root = document) {
  // 1) itens que abrem algo ao tocar (cartões da lista, remédios) viram "botão" e funcionam pelo teclado
  root.querySelectorAll(A11Y_CLICK).forEach((e) => {
    if (e.closest('button, a') && e.tagName !== 'BUTTON' && e.tagName !== 'A') return;
    if (isNative(e) || e.hasAttribute('role')) return;
    if (e.querySelector('button, a[href], input, select, textarea')) return; // tem botões dentro: cada um já é tocável
    if (!e.onclick && !e.hasAttribute('data-rec') && !e.hasAttribute('data-gallery')) return;
    e.setAttribute('role', 'button'); if (!e.hasAttribute('tabindex')) e.tabIndex = 0;
  });
  // 2) filtros e abas: dizem qual está escolhido
  root.querySelectorAll('.chip, .tabs button, .dchip, .cat-row, .mcol').forEach((b) => {
    if (b.tagName !== 'BUTTON' || b.closest('.fc-list')) return;
    const on = b.classList.contains('active') || b.classList.contains('sel');
    b.setAttribute('aria-pressed', on ? 'true' : 'false');
    if (b.classList.contains('mcol') && b.title && !b.getAttribute('aria-label')) b.setAttribute('aria-label', b.title);
  });
  document.querySelectorAll('.tabbar button').forEach((b) => { if (b.classList.contains('active')) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
  // 3) calendário do mês: cada dia diz a data inteira e o que tem nele (as bolinhas coloridas não falam)
  root.querySelectorAll('.cal').forEach((cal) => cal.querySelectorAll('.wd').forEach((w) => w.setAttribute('aria-hidden', 'true')));
  root.querySelectorAll('button.cday[data-cday]').forEach((b) => {
    const ds = b.dataset.cday, d = new Date(ds + 'T12:00:00');
    const parts = [d.toLocaleDateString(document.documentElement.lang || 'pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })];
    if (b.classList.contains('today')) parts.push(A11Y_TXT.hoje);
    const kinds = [...b.querySelectorAll('.tdot')].map((i) => [...i.classList].find((c) => c.startsWith('tc-'))?.slice(3)).filter(Boolean);
    const names = kinds.map((k) => (typeof TCATS !== 'undefined' && TCATS[k] ? TCATS[k][0] : '')).filter(Boolean);
    if (/🎂/.test(b.textContent)) names.push(A11Y_TXT.aniversario);
    parts.push(names.length ? names.join(', ') : A11Y_TXT.nada);
    if (b.classList.contains('late')) parts.push(A11Y_TXT.atrasado);
    b.setAttribute('aria-label', parts.join(', '));
    b.setAttribute('aria-pressed', b.classList.contains('sel') ? 'true' : 'false');
  });
  // 4) gráficos: o leitor ouve um resumo (primeira e última medição de cada pet)
  root.querySelectorAll('svg.chart[role="img"]').forEach((svg) => {
    if (svg.dataset.a11y) return; svg.dataset.a11y = '1';
    const base = svg.getAttribute('aria-label') || '';
    const pts = [...svg.querySelectorAll('title')].map((t) => t.textContent.trim()).filter(Boolean);
    if (!pts.length) return;
    const groups = new Map();
    pts.forEach((t) => { const m = t.match(/^(.*?) · (.*)$/); const k = m ? m[1] : ''; const v = m ? m[2] : t; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(v); });
    const desc = [...groups].map(([k, l]) => `${k ? k + ': ' : ''}${A11Y_TXT.medicoes(l.length)}${l.length > 1 ? ', ' + A11Y_TXT.de(l[0], l[l.length - 1]) : ', ' + l[0]}`).join('. ');
    svg.setAttribute('aria-label', `${base}. ${desc}.`);
  });
  // 5) campos sem nome e janelas
  root.querySelectorAll('input:not([type="hidden"]):not([aria-label]), select:not([aria-label]), textarea:not([aria-label])').forEach((i) => {
    if (i.labels && i.labels.length) return; if (i.getAttribute('aria-labelledby')) return;
    const n = i.title || i.placeholder || (i.type === 'time' ? A11Y_TXT.horario : ''); if (n) i.setAttribute('aria-label', n);
  });
  document.querySelectorAll('dialog').forEach((d) => {
    if (d.hasAttribute('aria-labelledby') || d.hasAttribute('aria-label')) return;
    const h = d.querySelector('h2, h3'); if (!h) return;
    if (!h.id) h.id = 'dlg' + Math.random().toString(36).slice(2, 8);
    d.setAttribute('aria-labelledby', h.id);
  });
  // telas de conta (sem a barra do topo): o título da tela vale como título principal
  if (document.body.classList.contains('auth-mode')) { const h = document.querySelector('#view h2'); if (h && !document.querySelector('#view h1')) { h.setAttribute('role', 'heading'); h.setAttribute('aria-level', '1'); } }
  // tabelas largas que rolam de lado (carteira de vacinação): dá para rolar pelo teclado
  root.querySelectorAll('.tw').forEach((w) => { if (w.scrollWidth > w.clientWidth && !w.hasAttribute('tabindex')) { w.tabIndex = 0; w.setAttribute('role', 'region'); w.setAttribute('aria-label', w.closest('section, .card, .carteira')?.querySelector('h3, h2')?.textContent || 'Tabela'); } });
  // 6) imagens sem descrição (fotos dos registros): ficam como decorativas, o texto ao lado já diz o que é
  root.querySelectorAll('img:not([alt])').forEach((i) => i.setAttribute('alt', ''));
}

/* teclado: Enter e Espaço acionam os itens que viraram "botão" */
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Enter' && e.key !== ' ') return;
  const t = e.target; if (!(t instanceof HTMLElement) || t.getAttribute('role') !== 'button' || isNative(t)) return;
  e.preventDefault(); t.click();
});

/* troca de tela: o leitor anuncia o título e o foco vai para o topo da tela nova */
let a11yFirst = true;
const a11yLive = document.createElement('div'); a11yLive.className = 'sr-only'; a11yLive.setAttribute('aria-live', 'polite'); a11yLive.setAttribute('aria-atomic', 'true');
document.body.appendChild(a11yLive);
function a11yNewScreen() {
  const t = (document.getElementById('title')?.textContent || '').trim();
  const app = window.APP_NAME || '';
  document.title = t && t !== app ? `${t} · ${app}` : app;
  if (a11yFirst) { a11yFirst = false; return; }
  if (document.querySelector('dialog[open]')) return;
  const v = document.getElementById('view');
  const h = (document.body.classList.contains('auth-mode') || document.body.classList.contains('welcoming')) ? v.querySelector('h1, h2') : document.getElementById('title');
  const target = h && h.offsetParent !== null ? h : v;
  if (!target.hasAttribute('tabindex')) target.tabIndex = -1;
  try { target.focus({ preventScroll: true }); } catch (e) {}
  a11yLive.textContent = ''; setTimeout(() => { a11yLive.textContent = A11Y_TXT.tela(t || app); }, 60);
}
window.addEventListener('hashchange', () => setTimeout(a11yNewScreen, 30));

/* fixos da página */
(function a11yStatic() {
  const toastEl = document.getElementById('toast');
  if (toastEl) { toastEl.setAttribute('aria-live', 'polite'); toastEl.setAttribute('aria-atomic', 'true'); }
  const nav = document.querySelector('.tabbar'); if (nav) nav.setAttribute('aria-label', A11Y_TXT.menu);
  document.querySelectorAll('.tabbar button span').forEach((s) => s.setAttribute('aria-hidden', 'true'));
  const modalEl = document.getElementById('modal'); if (modalEl) modalEl.setAttribute('aria-labelledby', 'modalTitle');
  const v = document.getElementById('view');
  if (v && !document.querySelector('.skip-link')) {
    const a = document.createElement('a'); a.className = 'skip-link'; a.href = '#'; a.textContent = A11Y_TXT.pular;
    a.onclick = (e) => { e.preventDefault(); v.focus(); };
    (document.querySelector('.topbar') || document.body).prepend(a);
  }
})();

/* observa a tela: a cada desenho novo, completa (agrupado num quadro só para não pesar) */
let a11yQ = 0;
new MutationObserver(() => {
  if (a11yQ) return;
  a11yQ = requestAnimationFrame(() => { a11yQ = 0; try { a11yFix(); } catch (e) { console.error(e); } });
}).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
setTimeout(() => { try { applyA11y(); a11yFix(); a11yNewScreen(); } catch (e) { console.error(e); } }, 0);
