/* =====================================================================
   Momentos para celebrar (v75)
   - Cartão do pet: imagem bonita (foto, idade, dias juntos) para postar ou mandar.
   - Retrospectiva do ano: passeios, peso, marcos, cuidados e gastos de um ano.
   - Lembrete de aniversário: aviso antes do dia, cartão e mensagem prontos,
     e opção de pôr os aniversários no calendário do celular (toca com o app fechado).
   Tudo usa só os dados guardados neste aparelho. Nada é enviado para servidor.
   Textos montados no código passam por t()/tr() para a tradução (i18n.js).
   ===================================================================== */
const T_ = (s, ...a) => TR_(s.replace(/\{(\d+)\}/g, (_, n) => a[n] ?? ''));
const TR_ = (s) => (typeof tr === 'function' ? tr(s) : s);
const isFem = (p) => p?.sex === 'Fêmea';
const slug = (s) => String(s || 'pet').toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'pet';

/* ---------- compartilhar uma imagem (celular: menu de compartilhar; computador: baixa o arquivo) ---------- */
async function shareImage(canvas, fileName, title, text) {
  const blob = await new Promise((res) => canvas.toBlob(res, 'image/jpeg', 0.92));
  const file = new File([blob], fileName, { type: 'image/jpeg' });
  try {
    if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file], title, text }); return; }
  } catch (e) { if (e.name === 'AbortError') return; }
  download(fileName, blob);
  toast(T_('Imagem salva. Agora é só postar!'));
}
async function shareText(text) {
  try { if (navigator.share) { await navigator.share({ text }); return; } } catch (e) { if (e.name === 'AbortError') return; }
  try { await navigator.clipboard.writeText(text); toast(T_('Mensagem copiada')); } catch { toast(T_('Não deu para copiar. Selecione o texto e copie.')); }
}

/* ---------- desenho ---------- */
const CARD_THEMES = [
  ['rosa', 'Rosa', '#fff0f5', '#ffc9dc', '#c2457f'],
  ['lilas', 'Lilás', '#f4efff', '#d6c7fb', '#6d4fb8'],
  ['menta', 'Menta', '#ecfaf3', '#b5e8cf', '#2f7d5b'],
  ['azul', 'Azul', '#eef6ff', '#bcd9f7', '#2f5f9b'],
  ['sol', 'Amarelo', '#fffbea', '#fbe39a', '#8a6410'],
];
const cardTheme = (k) => CARD_THEMES.find((x) => x[0] === k) || CARD_THEMES[0];
function cvs(W, H) { const c = document.createElement('canvas'); c.width = W; c.height = H; return [c, c.getContext('2d')]; }
const cFont = (g, w, sz) => (g.font = `${w} ${sz}px Nunito, ui-rounded, system-ui, sans-serif`);
function cCenter(g, txt, x, y, maxW) {
  g.textAlign = 'center';
  if (maxW) { let s = String(txt); while (s.length > 3 && g.measureText(s).width > maxW) s = s.slice(0, -2) + '…'; g.fillText(s, x, y); }
  else g.fillText(txt, x, y);
  g.textAlign = 'left';
}
function cWrap(g, txt, x, y, maxW, lh, maxLines = 2) {
  const words = String(txt).split(/\s+/); const lines = []; let line = '';
  for (const w of words) { const test = line ? line + ' ' + w : w; if (g.measureText(test).width > maxW && line) { lines.push(line); line = w; } else line = test; }
  if (line) lines.push(line);
  lines.slice(0, maxLines).forEach((l, i) => cCenter(g, l, x, y + i * lh));
  return y + Math.min(lines.length, maxLines) * lh;
}
function paw(g, x, y, s, color, alpha = 0.18) {
  g.save(); g.globalAlpha = alpha; g.fillStyle = color;
  g.beginPath(); g.ellipse(x, y + s * 0.35, s * 0.42, s * 0.34, 0, 0, Math.PI * 2); g.fill();
  [[-0.42, -0.12], [-0.15, -0.38], [0.15, -0.38], [0.42, -0.12]].forEach(([dx, dy]) => { g.beginPath(); g.ellipse(x + dx * s, y + dy * s, s * 0.14, s * 0.18, 0, 0, Math.PI * 2); g.fill(); });
  g.restore();
}
function confetti(g, W, H, colors, n = 70) {
  let seed = 7; const rnd = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
  for (let i = 0; i < n; i++) {
    g.save(); g.fillStyle = colors[i % colors.length]; g.globalAlpha = 0.75;
    g.translate(rnd() * W, rnd() * H * 0.42); g.rotate(rnd() * Math.PI);
    if (i % 3) g.fillRect(-9, -4, 18, 8); else { g.beginPath(); g.arc(0, 0, 7, 0, Math.PI * 2); g.fill(); }
    g.restore();
  }
}
async function drawPhoto(g, p, src, x, y, w, h, r, ring, bg) {
  g.save(); g.fillStyle = ring; g.beginPath(); g.roundRect(x - 14, y - 14, w + 28, h + 28, r + 14); g.fill(); g.restore();
  g.save(); g.beginPath(); g.roundRect(x, y, w, h, r); g.clip(); g.fillStyle = bg; g.fillRect(x, y, w, h);
  if (src) {
    const img = new Image(); img.src = src; await img.decode().catch(() => {});
    if (img.width) { const k = Math.max(w / img.width, h / img.height); g.drawImage(img, x + (w - img.width * k) / 2, y + (h - img.height * k) / 2, img.width * k, img.height * k); }
  } else { cFont(g, 400, Math.round(w * 0.42)); g.fillStyle = '#000'; cCenter(g, petIcon(p), x + w / 2, y + h / 2 + w * 0.15); }
  g.restore();
}
let logoImg = null;
async function drawBrand(g, W, y, color) {
  if (!logoImg) { logoImg = new Image(); logoImg.src = 'logo-topo.png'; await logoImg.decode().catch(() => {}); }
  cFont(g, 800, 30); const label = T_('Feito com {0}', window.APP_NAME || 'Meus Pets');
  const tw = g.measureText(label).width, s = 46, total = s + 12 + tw, x0 = (W - total) / 2;
  if (logoImg.width) { g.save(); g.beginPath(); g.roundRect(x0, y - s + 10, s, s, 12); g.clip(); g.drawImage(logoImg, x0, y - s + 10, s, s); g.restore(); }
  g.fillStyle = color; g.globalAlpha = 0.85; g.fillText(label, x0 + s + 12, y); g.globalAlpha = 1;
}

/* ---------- números do pet ---------- */
function daysTogether(p) { return p.adopted && p.adopted <= today() ? diffDays(today(), p.adopted) : null; }
function yearsOn(p, dateISO) { return p.birth ? Number(dateISO.slice(0, 4)) - Number(p.birth.slice(0, 4)) : 0; }
const yearsTxt = (n) => `${n} ${n === 1 ? 'ano' : 'anos'}`; // em português: o tradutor cuida da frase inteira
function nextBirthday(p) {
  if (!p.birth) return null;
  const [, m, d] = p.birth.split('-'); let y = Number(today().slice(0, 4));
  let next = `${y}-${m}-${d}`; if (next < today()) { y++; next = `${y}-${m}-${d}`; }
  return { date: next, years: y - Number(p.birth.slice(0, 4)), inDays: diffDays(next, today()) };
}

/* =================== Cartão do pet =================== */
async function petCardCanvas(p, o) {
  const W = 1080, H = 1350; const [c, g] = cvs(W, H);
  const [, , bg, mid, ink] = cardTheme(o.theme);
  const grad = g.createLinearGradient(0, 0, 0, H); grad.addColorStop(0, bg); grad.addColorStop(1, mid);
  g.fillStyle = grad; g.fillRect(0, 0, W, H);
  [[90, 120, 90], [980, 260, 70], [60, 760, 60], [1010, 900, 100], [150, 1240, 70], [930, 1260, 60]].forEach(([x, y, s]) => paw(g, x, y, s, ink));
  if (o.bday) confetti(g, W, H, [ink, '#f7b8cf', '#ffd166', '#a9e0c6', '#b3d3f5']);
  let y = 70;
  if (o.bday) {
    g.fillStyle = ink; cFont(g, 900, 76); cCenter(g, T_('Feliz aniversário!'), W / 2, y + 70, W - 120); y += 110;
  }
  const ph = o.bday ? 540 : 720, px = (W - ph) / 2;
  await drawPhoto(g, p, o.photo || p.photo, px, y + 20, ph, ph, 60, '#ffffff', mid);
  y += 20 + ph + 110;
  g.fillStyle = '#3b2f45'; cFont(g, 900, 104); cCenter(g, p.name, W / 2, y, W - 120);
  y += 62; cFont(g, 700, 38); g.fillStyle = '#5b4e66';
  const sub = [p.species && TR_(p.species), p.breed].filter(Boolean).join(' · ');
  if (sub) { cCenter(g, sub, W / 2, y, W - 160); y += 58; }
  const phrase = (o.phrase || '').trim();
  if (phrase) { g.fillStyle = ink; cFont(g, 800, 42); y = cWrap(g, phrase, W / 2, y + 6, W - 180, 52, 2) + 8; }
  // números
  const stats = [];
  if (o.showAge && p.birth) stats.push(o.bday ? [String(o.years), o.years === 1 ? T_('ano hoje') : T_('anos hoje')] : [TR_(age(p.birth)), T_('de idade')]);
  const dj = daysTogether(p);
  if (o.showDays && dj != null) stats.push([dj.toLocaleString(LOC()), dj === 1 ? T_('dia juntos') : T_('dias juntos')]);
  if (stats.length) {
    const cw = stats.length === 1 ? 560 : 860, cx = (W - cw) / 2, cy = Math.min(y + 10, H - 270), ch = 150;
    g.save(); g.fillStyle = 'rgba(255,255,255,.85)'; g.beginPath(); g.roundRect(cx, cy, cw, ch, 40); g.fill(); g.restore();
    const colW = cw / stats.length;
    stats.forEach(([v, l], i) => {
      const mx = cx + colW * i + colW / 2;
      g.fillStyle = ink; cFont(g, 900, v.length > 12 ? 44 : 62); cCenter(g, v, mx, cy + 78, colW - 30);
      g.fillStyle = '#5b4e66'; cFont(g, 700, 30); cCenter(g, l, mx, cy + 122, colW - 30);
      if (i) { g.fillStyle = 'rgba(0,0,0,.08)'; g.fillRect(cx + colW * i, cy + 30, 2, ch - 60); }
    });
  }
  await drawBrand(g, W, H - 44, '#5b4e66');
  return c;
}
function defaultPhrase(p, bday, years) {
  if (bday) return typeof bdayPhrase === 'function' ? bdayPhrase(p, years) : T_(isFem(p) ? 'Hoje a {0} faz {1}! 🎉' : 'Hoje o {0} faz {1}! 🎉', p.name, yearsTxt(years));
  return T_('Meu amor de quatro patas');
}
function renderCartao(id, mode) {
  const p = petById(id); if (!p) return false;
  const bday = mode === 'aniversario';
  const nb = nextBirthday(p);
  const years = nb ? (nb.inDays === 0 ? nb.years : nb.years) : 0;
  setChrome(bday ? 'Cartão de aniversário' : 'Cartão do pet', 'pet/' + id);
  const s = state.settings.card || (state.settings.card = {});
  const o = { theme: s.theme || 'rosa', showAge: s.showAge !== false, showDays: s.showDays !== false, phrase: defaultPhrase(p, bday, years), bday, years, photo: null };
  const dj = daysTogether(p);
  view.innerHTML = `<p class="muted small">Uma imagem bonita para postar no Instagram, mandar no WhatsApp ou guardar. Tudo é feito no seu celular.</p>
    <div class="card stack">
      ${!p.photo ? `<p class="small" style="margin:0">${esc(p.name)} ainda não tem foto. Escolha uma aqui ou coloque em <b>Editar</b>, na tela do pet.</p>` : ''}
      <label class="btn sm" style="align-self:flex-start">📷 ${p.photo ? 'Usar outra foto' : 'Escolher foto'}<input type="file" accept="image/*" id="ccPhoto" hidden></label>
      <div><div class="small" style="margin-bottom:6px"><b>Cor do cartão</b></div>
        <div class="chips" role="group" aria-label="Cor do cartão">${CARD_THEMES.map(([k, l, , m]) => `<button type="button" class="chip cc-theme ${k === o.theme ? 'active' : ''}" data-cct="${k}" aria-pressed="${k === o.theme}"><span class="cc-dot" style="background:${m}" aria-hidden="true"></span>${l}</button>`).join('')}</div></div>
      <div class="field"><label for="ccPhrase">Frase (opcional)</label><input type="text" id="ccPhrase" maxlength="90" value="${esc(o.phrase)}" data-noi18n>${bday ? `<button type="button" class="btn sm" id="ccNext" style="margin-top:6px">🔄 Outra frase</button>` : ''}</div>
      <label class="check" style="margin:0"><input type="checkbox" id="ccAge" ${o.showAge ? 'checked' : ''} ${p.birth ? '' : 'disabled'}> Mostrar a idade${p.birth ? '' : ' (coloque a data de nascimento em Editar)'}</label>
      <label class="check" style="margin:0"><input type="checkbox" id="ccDays" ${o.showDays ? 'checked' : ''} ${dj != null ? '' : 'disabled'}> Mostrar os dias juntos${dj != null ? '' : ' (coloque a data em que chegou em casa em Editar)'}</label>
    </div>
    <div id="ccOut" aria-live="polite"></div>
    <div class="quick" style="margin-top:12px"><button class="btn primary" id="ccShare">📤 Compartilhar</button><button class="btn" id="ccSave">⬇️ Salvar imagem</button></div>
    ${bday ? `<button class="btn" id="ccMsg" style="width:100%;margin-top:4px">💬 Mensagem de aniversário pronta</button>` : ''}`;
  let canvas = null, busy = 0;
  const draw = async () => {
    const my = ++busy; await document.fonts?.ready;
    const c = await petCardCanvas(p, o); if (my !== busy) return;
    canvas = c;
    $('#ccOut').innerHTML = `<img src="${c.toDataURL('image/jpeg', 0.85)}" class="poster" alt="${esc(T_('Prévia do cartão de {0}', p.name))}">`;
  };
  view.querySelectorAll('[data-cct]').forEach((b) => (b.onclick = async () => {
    o.theme = b.dataset.cct; s.theme = o.theme; save();
    view.querySelectorAll('[data-cct]').forEach((x) => { x.classList.toggle('active', x === b); x.setAttribute('aria-pressed', x === b); });
    draw();
  }));
  let shift = 0;
  if ($('#ccNext')) $('#ccNext').onclick = () => { shift++; o.phrase = $('#ccPhrase').value = bdayPhrase(p, years, shift); draw(); };
  let tmr; $('#ccPhrase').oninput = (e) => { o.phrase = e.target.value; clearTimeout(tmr); tmr = setTimeout(draw, 350); };
  $('#ccAge').onchange = (e) => { o.showAge = s.showAge = e.target.checked; save(); draw(); };
  $('#ccDays').onchange = (e) => { o.showDays = s.showDays = e.target.checked; save(); draw(); };
  $('#ccPhoto').onchange = async (e) => { const f = e.target.files[0]; if (!f) return; o.photo = await resizeImage(f, 1400, 0.88); draw(); };
  const fname = () => `${bday ? 'aniversario' : 'cartao'}-${slug(p.name)}.jpg`;
  $('#ccShare').onclick = async () => { if (!canvas) await draw(); shareImage(canvas, fname(), p.name, bday ? bdayMessage(p, years) : ''); };
  $('#ccSave').onclick = async () => { if (!canvas) await draw(); canvas.toBlob((b) => { download(fname(), b); toast(T_('Imagem salva')); }, 'image/jpeg', 0.92); };
  if ($('#ccMsg')) $('#ccMsg').onclick = () => openBdayMessage(p, years);
  draw();
}

/* =================== Aniversário =================== */
const bdayCfg = () => { const b = state.settings.bday || {}; return { on: b.on !== false, days: b.days == null ? 3 : Number(b.days) }; };
function birthdaysSoon(maxDays) {
  return state.pets.map((p) => ({ p, b: nextBirthday(p) })).filter((x) => x.b && x.b.years >= 1 && x.b.inDays <= maxDays)
    .sort((a, b) => a.b.inDays - b.b.inDays);
}
function bdayMessage(p, years) {
  const fofa = typeof bdayPhrase === 'function' ? bdayPhrase(p, years) + '\n\n' : '';
  return fofa + '🎂 ' + T_(isFem(p) ? 'Hoje é aniversário da {0}! Ela está fazendo {1}. Obrigado por cada dia ao meu lado, te amo' : 'Hoje é aniversário do {0}! Ele está fazendo {1}. Obrigado por cada dia ao meu lado, te amo', p.name, yearsTxt(years)) + '! 🐾🎉';
}
function openBdayMessage(p, years) {
  const msg = bdayMessage(p, years);
  openModal({ title: T_('Mensagem pronta'),
    body: `<p class="small muted" style="margin-top:0">Pode mudar o texto antes de mandar.</p><textarea id="bdMsg" rows="5" style="width:100%">${esc(msg)}</textarea>
      <div class="row" style="margin-top:10px"><button type="button" class="btn primary" id="bdShare">📤 Compartilhar</button>
      <a class="btn" id="bdWa" target="_blank" rel="noopener">💬 WhatsApp</a><button type="button" class="btn" id="bdCopy">📋 Copiar</button></div>`,
    onOpen: () => {
      const val = () => $('#bdMsg').value;
      const upd = () => ($('#bdWa').href = 'https://wa.me/?text=' + encodeURIComponent(val()));
      upd(); $('#bdMsg').oninput = upd;
      $('#bdShare').onclick = () => shareText(val());
      $('#bdCopy').onclick = async () => { try { await navigator.clipboard.writeText(val()); toast(T_('Mensagem copiada')); } catch { $('#bdMsg').select(); } };
    } });
}
function bdayHomeHTML() {
  const cfg = bdayCfg(); if (!cfg.on) return '';
  const list = birthdaysSoon(cfg.days); if (!list.length) return '';
  return list.map(({ p, b }) => {
    const today0 = b.inDays === 0;
    const head = today0 ? T_('Hoje é aniversário de {0}!', p.name) : T_('{0} faz {1}', p.name, yearsTxt(b.years)) + ' ' + TR_(relDays(b.date));
    return `<div class="card party bday-card" role="group" aria-label="${esc(head)}"><div class="bday-t"><span aria-hidden="true">${today0 ? '🎉' : '🎂'}</span> <b>${esc(head)}</b>${today0 ? ` <span>${esc(yearsTxt(b.years))}</span>` : ` <span class="small">(${fmtD(b.date)})</span>`}</div>
      ${today0 && typeof bdayPhrase === 'function' ? `<p class="bday-frase" data-noi18n>${esc(bdayPhrase(p, b.years))}</p>` : ''}
      <div class="row bday-btns"><button class="btn sm primary" data-bdcard="${p.id}">🖼️ ${today0 ? 'Cartão de aniversário' : 'Preparar cartão'}</button><button class="btn sm" data-bdmsg="${p.id}">💬 Mensagem pronta</button></div></div>`;
  }).join('');
}
function bindBday(root) {
  root.querySelectorAll('[data-bdcard]').forEach((b) => (b.onclick = (e) => { e.stopPropagation(); go('cartao/' + b.dataset.bdcard + '/aniversario'); }));
  root.querySelectorAll('[data-bdmsg]').forEach((b) => (b.onclick = (e) => { e.stopPropagation(); const p = petById(b.dataset.bdmsg); openBdayMessage(p, nextBirthday(p).years); }));
}
/* no dia: aviso com a mensagem fofa (uma vez por dia; notificação se os avisos estiverem permitidos) */
async function bdayTodayNudge() {
  if (!bdayCfg().on || state.settings.lastBdayToday === today()) return;
  const list = birthdaysSoon(0).filter((x) => x.b.inDays === 0); if (!list.length) return;
  state.settings.lastBdayToday = today(); await save();
  const fr = list.map(({ p, b }) => (typeof bdayPhrase === 'function' ? bdayPhrase(p, b.years) : T_('{0} faz {1}', p.name, yearsTxt(b.years))));
  toast('🎂 ' + fr[0]);
  if ('Notification' in window && Notification.permission === 'granted') {
    const reg = await navigator.serviceWorker?.getRegistration().catch(() => null);
    const title = list.length === 1 ? T_('🎉 Hoje é aniversário de {0}!', list[0].p.name) : T_('🎉 Hoje tem aniversário!');
    const opts = { body: fr.join('\n'), icon: 'icon-192.png', badge: 'icon-192.png', tag: 'meus-pets-aniversario-hoje', data: { url: './#home' } };
    try { reg ? reg.showNotification(title, opts) : new Notification(title, opts); } catch {}
  }
}
setTimeout(bdayTodayNudge, 3000);
document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && setTimeout(bdayTodayNudge, 1500));
/* aviso dias antes (uma vez por dia) */
async function bdayNudge() {
  const cfg = bdayCfg(); if (!cfg.on || !cfg.days || state.settings.lastBdayNudge === today()) return;
  const soon = birthdaysSoon(cfg.days).filter((x) => x.b.inDays > 0); if (!soon.length) return;
  state.settings.lastBdayNudge = today(); await save();
  const lines = soon.map(({ p, b }) => T_('{0} faz {1}', p.name, yearsTxt(b.years)) + ' ' + TR_(relDays(b.date)));
  toast('🎂 ' + lines[0]);
  if ('Notification' in window && Notification.permission === 'granted') {
    const reg = await navigator.serviceWorker?.getRegistration().catch(() => null);
    const opts = { body: lines.join('\n'), icon: 'icon-192.png', badge: 'icon-192.png', tag: 'meus-pets-aniversario', data: { url: './#home' } };
    try { reg ? reg.showNotification(T_('🎂 Aniversário chegando'), opts) : new Notification(T_('🎂 Aniversário chegando'), opts); } catch {}
  }
}
setTimeout(bdayNudge, 3500);
document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && setTimeout(bdayNudge, 2000));
function bdayICS() {
  const pets = state.pets.filter((p) => p.birth); if (!pets.length) return toast(T_('Nenhum pet com data de nascimento'));
  const d = bdayCfg().days, stamp = new Date().toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
  const icsEsc = (s) => String(s).replace(/[\\;,]/g, (c) => '\\' + c).replace(/\n/g, '\\n');
  const L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Meus Pets//PT-BR', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH'];
  for (const p of pets) {
    const start = (p.birth.slice(5) === '02-29' ? p.birth.slice(0, 4) + '-02-28' : p.birth).replace(/-/g, '');
    const title = T_('🎂 Aniversário de {0}', p.name);
    L.push('BEGIN:VEVENT', `UID:aniversario-${p.id}@meus-pets`, `DTSTAMP:${stamp}`, `DTSTART;VALUE=DATE:${start}`, 'RRULE:FREQ=YEARLY', `SUMMARY:${icsEsc(title)}`, 'TRANSP:TRANSPARENT',
      `DESCRIPTION:${icsEsc(T_('Hoje é dia de festa para {0}! Abra o app para ver a mensagem e o cartão de aniversário.', bdayCallName(p)))}`,
      'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${icsEsc(title)}`, 'TRIGGER:PT9H', 'END:VALARM');
    if (d > 0) L.push('BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${icsEsc(title)}`, `TRIGGER:-PT${d * 24 - 9}H`, 'END:VALARM');
    L.push('END:VEVENT');
  }
  L.push('END:VCALENDAR');
  download('aniversarios-dos-pets.ics', new Blob([L.join('\r\n')], { type: 'text/calendar' }));
  toast(T_('Abra o arquivo baixado para pôr os aniversários no calendário'));
}
function bdaySettingsHTML() {
  const c = bdayCfg();
  return `<div class="card stack" id="bdSet" style="margin-top:10px"><b>🎂 Aniversário dos pets</b>
    <p class="small muted" style="margin:0">O app avisa antes do aniversário e no dia, com cartão e mensagem prontos para compartilhar.</p>
    <div class="row" style="align-items:center"><label class="check" style="margin:0"><input type="checkbox" id="bdOn" ${c.on ? 'checked' : ''}> Lembrar</label>
      <select id="bdDays" style="width:auto" aria-label="Quantos dias antes">${[[0, 'só no dia'], [1, '1 dia antes'], [3, '3 dias antes'], [7, '7 dias antes']].map(([v, l]) => `<option value="${v}" ${c.days === v ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
    <div class="row"><button class="btn" id="bdIcs">📲 Aniversários no calendário</button></div>
    <p class="small muted" style="margin:0">No calendário do celular o aviso toca mesmo com o app fechado, todo ano.</p></div>`;
}
if (typeof renderConfig === 'function') { const o = renderConfig; renderConfig = function () {
  o.apply(this, arguments);
  if ($('#bdSet')) return;
  const anchor = $('#dRemIcs')?.closest('.card');
  const box = document.createElement('div'); box.innerHTML = bdaySettingsHTML();
  if (anchor) anchor.after(box.firstElementChild); else view.append(box.firstElementChild);
  const st = () => (state.settings.bday = state.settings.bday || {});
  $('#bdOn').onchange = async (e) => { st().on = e.target.checked; await save(); toast(e.target.checked ? T_('Lembrete de aniversário ligado') : T_('Lembrete de aniversário desligado')); };
  $('#bdDays').onchange = async (e) => { st().days = Number(e.target.value); state.settings.lastBdayNudge = null; await save(); toast(T_('Salvo')); };
  $('#bdIcs').onclick = bdayICS;
}; }

/* =================== Retrospectiva do ano =================== */
function retroYear() { const d = today(); return d.slice(5, 7) === '01' ? String(Number(d.slice(0, 4)) - 1) : d.slice(0, 4); }
function retroData(p, Y) {
  const inY = (r) => r.date && r.date.startsWith(Y);
  const recs = state.records.filter((r) => r.petId === p.id && inY(r));
  const of = (type) => recs.filter((r) => r.type === type);
  const act = of('atividade');
  const minOf = (l) => l.reduce((s, r) => s + (Number(r.min) || 0), 0);
  const walks = act.filter((r) => r.kind === 'Passeio'), play = act.filter((r) => r.kind === 'Brincadeira' || r.kind === 'Treino');
  const byMonth = {}; act.filter((r) => r.kind !== 'Sono').forEach((r) => (byMonth[r.date.slice(5, 7)] = (byMonth[r.date.slice(5, 7)] || 0) + (Number(r.min) || 0)));
  const bestM = Object.entries(byMonth).sort((a, b) => b[1] - a[1])[0];
  const w = of('peso').filter((r) => r.kg).sort((a, b) => a.date.localeCompare(b.date));
  const cost = state.records.filter((r) => r.petId === p.id && Number(r.cost) > 0 && r.date).flatMap(costParts).filter(inY);
  const byCat = {}; cost.forEach((r) => (byCat[finCategory(r)] = (byCat[finCategory(r)] || 0) + Number(r.cost)));
  const topCat = Object.entries(byCat).sort((a, b) => b[1] - a[1])[0];
  const marcos = of('foto').filter((r) => r.milestone).map((r) => ({ date: r.date, t: r.name || r.milestone }));
  if (p.adopted && p.adopted.startsWith(Y)) marcos.push({ date: p.adopted, t: 'Chegou em casa' });
  else if (p.adopted && p.adopted.slice(0, 4) < Y && `${Y}${p.adopted.slice(4)}` <= today()) marcos.push({ date: `${Y}${p.adopted.slice(4)}`, t: T_('{0} juntos', yearsTxt(Number(Y) - Number(p.adopted.slice(0, 4)))) });
  if (p.birth && p.birth.slice(0, 4) < Y && `${Y}${p.birth.slice(4)}` <= today()) marcos.push({ date: `${Y}${p.birth.slice(4)}`, t: T_('Fez {0}', yearsTxt(Number(Y) - Number(p.birth.slice(0, 4)))) });
  else if (p.birth && p.birth.startsWith(Y)) marcos.push({ date: p.birth, t: 'Nasceu' });
  marcos.sort((a, b) => a.date.localeCompare(b.date));
  const start = [Y + '-01-01', p.adopted, p.birth].filter(Boolean).sort().pop();
  const end = [Y + '-12-31', today()].sort()[0];
  const days = start <= end ? diffDays(end, start) + 1 : 0;
  const photos = of('foto').reduce((s, r) => s + Math.max(1, recFiles(r).length), 0);
  return {
    Y, days, walks: walks.length, walkMin: minOf(walks), playMin: minOf(play), bestM,
    w0: w[0], w1: w[w.length - 1], vac: of('vacina').length, vet: of('saude').length,
    care: of('cuidado').length, meds: of('remedio').length, diary: new Set(of('diario').map((r) => r.date)).size,
    photos, marcos, spent: cost.reduce((s, r) => s + Number(r.cost), 0), topCat, total: recs.length,
  };
}
const monthName = (Y, mm) => { const s = new Date(Number(Y), Number(mm) - 1, 1).toLocaleDateString(LOC(), { month: 'long' }); return s[0].toUpperCase() + s.slice(1); };
function retroStats(p, d, withMoney) {
  const S = [];
  if (d.days) S.push(['🗓️', d.days.toLocaleString(LOC()), d.days === 1 ? 'dia juntos' : 'dias juntos']);
  if (d.walks) S.push(['🦮', String(d.walks), T_('passeios · {0}', fmtMin(d.walkMin))]);
  if (d.playMin) S.push(['🎾', fmtMin(d.playMin), 'de brincadeira e treino']);
  if (d.bestM) S.push(['⭐', monthName(d.Y, d.bestM[0]), 'mês mais ativo']);
  if (d.w0 && d.w1 && d.w0 !== d.w1) S.push(['⚖️', `${wTxt(d.w0.kg, p)} → ${wTxt(d.w1.kg, p)}`, 'peso no ano']);
  else if (d.w1) S.push(['⚖️', wTxt(d.w1.kg, p), 'último peso']);
  if (d.vac) S.push(['💉', String(d.vac), d.vac === 1 ? 'vacina' : 'vacinas']);
  if (d.vet) S.push(['🩺', String(d.vet), d.vet === 1 ? 'consulta ou exame' : 'consultas e exames']);
  if (d.care) S.push(['🛁', String(d.care), d.care === 1 ? 'cuidado registrado' : 'cuidados registrados']);
  if (d.diary) S.push(['📓', String(d.diary), d.diary === 1 ? 'dia no diário' : 'dias no diário']);
  if (d.photos) S.push(['📸', String(d.photos), d.photos === 1 ? 'foto guardada' : 'fotos guardadas']);
  if (withMoney && d.spent) S.push(['💰', money(d.spent), d.topCat ? T_('gastos no ano · mais com {0}', TR_(d.topCat[0])) : 'gastos no ano']);
  return S;
}
async function retroCanvas(p, d, withMoney) {
  const W = 1080, H = 1920; const [c, g] = cvs(W, H);
  const [, , bg, mid, ink] = cardTheme(state.settings.card?.theme || 'lilas');
  const grad = g.createLinearGradient(0, 0, W, H); grad.addColorStop(0, bg); grad.addColorStop(1, mid);
  g.fillStyle = grad; g.fillRect(0, 0, W, H);
  [[100, 140, 90], [990, 330, 80], [70, 980, 70], [1010, 1500, 90], [120, 1800, 70]].forEach(([x, y, s]) => paw(g, x, y, s, ink, 0.14));
  g.fillStyle = ink; cFont(g, 800, 44); cCenter(g, T_('Retrospectiva {0}', d.Y), W / 2, 130);
  await drawPhoto(g, p, p.photo, (W - 400) / 2, 190, 400, 400, 200, '#ffffff', mid);
  g.fillStyle = '#3b2f45'; cFont(g, 900, 96); cCenter(g, p.name, W / 2, 720, W - 120);
  cFont(g, 700, 36); g.fillStyle = '#5b4e66'; cCenter(g, T_('O ano de {0} em números', p.name), W / 2, 780, W - 140);
  const S = retroStats(p, d, withMoney).slice(0, d.marcos.length ? 6 : 8);
  const cols = 2, tw = 450, th = 200, gap = 30, x0 = (W - (tw * cols + gap)) / 2; let y = 840;
  S.forEach(([ic, v, l], i) => {
    const x = x0 + (i % cols) * (tw + gap), yy = y + Math.floor(i / cols) * (th + gap);
    g.save(); g.fillStyle = 'rgba(255,255,255,.88)'; g.beginPath(); g.roundRect(x, yy, tw, th, 36); g.fill(); g.restore();
    cFont(g, 400, 46); g.fillStyle = '#000'; g.fillText(ic, x + 30, yy + 70);
    g.fillStyle = ink; cFont(g, 900, v.length > 14 ? 40 : v.length > 9 ? 50 : 62); g.fillText(v.length > 22 ? v.slice(0, 21) + '…' : v, x + 30, yy + 140);
    g.fillStyle = '#5b4e66'; cFont(g, 700, 28); let lab = TR_(l); while (lab.length > 3 && g.measureText(lab).width > tw - 60) lab = lab.slice(0, -2) + '…'; g.fillText(lab, x + 30, yy + 180);
  });
  y += Math.ceil(S.length / cols) * (th + gap) + 20;
  const mk = d.marcos.slice(-3);
  if (mk.length && y < H - 300) {
    g.fillStyle = ink; cFont(g, 900, 40); cCenter(g, T_('Momentos do ano'), W / 2, y + 30); y += 80;
    cFont(g, 700, 34); g.fillStyle = '#3b2f45';
    mk.forEach((m) => { if (y > H - 170) return; cCenter(g, `${fmtD(m.date).slice(0, 5)} · ${TR_(m.t)}`, W / 2, y, W - 160); y += 52; });
  }
  await drawBrand(g, W, H - 60, '#5b4e66');
  return c;
}
function renderRetro(id, Y) {
  const pets = state.pets; if (!pets.length) return false;
  const p = petById(id) || pets[0];
  if (!/^\d{4}$/.test(Y || '')) Y = retroYear();
  setChrome('Retrospectiva', petById(id) ? 'pet/' + p.id : 'home');
  const years = [...new Set(state.records.filter((r) => r.petId === p.id && r.date).map((r) => r.date.slice(0, 4)).concat([today().slice(0, 4)]))].filter((y) => y <= today().slice(0, 4)).sort().reverse();
  const d = retroData(p, Y);
  const S = retroStats(p, d, true);
  const withMoney = !!state.settings.retroMoney;
  view.innerHTML = `${pets.length > 1 ? `<div class="chips" role="group" aria-label="Pet" style="margin-bottom:8px">${pets.map((x) => `<button class="chip ${x === p ? 'active' : ''}" data-rpet="${x.id}" aria-pressed="${x === p}">${esc(x.name)}</button>`).join('')}</div>` : ''}
    ${years.length > 1 ? `<div class="chips" role="group" aria-label="Ano" style="margin-bottom:10px">${years.map((y) => `<button class="chip ${y === Y ? 'active' : ''}" data-ryear="${y}" aria-pressed="${y === Y}">${y}</button>`).join('')}</div>` : ''}
    <div class="card retro-hero">${avatarHTML(p, 'lg')}<div><div class="small muted">Retrospectiva ${Y}</div><h2 style="margin:2px 0 0">${esc(p.name)}</h2>
      <div class="small muted">${Y === today().slice(0, 4) && today().slice(5) < '12-31' ? 'Ano ainda em andamento: os números vão crescendo.' : 'Como foi o ano, em números.'}</div></div></div>
    ${S.length ? `<div class="retro-grid">${S.map(([ic, v, l]) => `<div class="retro-stat"><span class="ri" aria-hidden="true">${ic}</span><b>${esc(v)}</b><span>${esc(l)}</span></div>`).join('')}</div>`
      : `<div class="empty"><div class="big">🏆</div><p>Ainda não há registros de ${esc(p.name)} em ${Y}. Anote passeios, peso, vacinas e fotos que a retrospectiva se monta sozinha.</p></div>`}
    ${d.marcos.length ? `<h2>🏁 Momentos do ano</h2><div class="list">${d.marcos.map((m) => `<div class="item" style="cursor:default"><div class="ico c6" aria-hidden="true">✨</div><div class="body"><div class="t">${esc(m.t)}</div><div class="s">${fmtD(m.date)}</div></div></div>`).join('')}</div>` : ''}
    ${d.spent ? `<p class="small muted" style="margin-top:12px">Gastos aparecem só aqui no app. Na imagem, só se você quiser.</p>` : ''}
    ${S.length ? `<div class="card stack" style="margin-top:12px"><b>📤 Imagem para compartilhar</b>
      ${d.spent ? `<label class="check" style="margin:0"><input type="checkbox" id="rMoney" ${withMoney ? 'checked' : ''}> Mostrar os gastos na imagem</label>` : ''}
      <div id="rOut" aria-live="polite"></div>
      <div class="quick"><button class="btn primary" id="rShare">📤 Compartilhar</button><button class="btn" id="rSave">⬇️ Salvar imagem</button></div></div>` : ''}`;
  view.querySelectorAll('[data-rpet]').forEach((b) => (b.onclick = () => go(`retro/${b.dataset.rpet}/${Y}`)));
  view.querySelectorAll('[data-ryear]').forEach((b) => (b.onclick = () => go(`retro/${p.id}/${b.dataset.ryear}`)));
  if (!S.length) return;
  let canvas = null;
  const draw = async () => { await document.fonts?.ready; canvas = await retroCanvas(p, d, !!state.settings.retroMoney);
    $('#rOut').innerHTML = `<img src="${canvas.toDataURL('image/jpeg', 0.82)}" class="poster retro-img" alt="${esc(T_('Prévia da retrospectiva {0} de {1}', Y, p.name))}">`; };
  if ($('#rMoney')) $('#rMoney').onchange = async (e) => { state.settings.retroMoney = e.target.checked; await save(); draw(); };
  const fname = `retrospectiva-${Y}-${slug(p.name)}.jpg`;
  $('#rShare').onclick = async () => { if (!canvas) await draw(); shareImage(canvas, fname, T_('Retrospectiva {0}', Y) + ' · ' + p.name); };
  $('#rSave').onclick = async () => { if (!canvas) await draw(); canvas.toBlob((b) => { download(fname, b); toast(T_('Imagem salva')); }, 'image/jpeg', 0.92); };
  draw();
}
/* Início: em dezembro e janeiro, chamada para a retrospectiva */
function retroHomeHTML() {
  const m = today().slice(5, 7); if (m !== '12' && m !== '01') return '';
  const Y = retroYear(); if (state.settings.retroSeen === Y) return '';
  if (!state.records.some((r) => r.date && r.date.startsWith(Y) && petById(r.petId))) return '';
  return `<div class="card retro-call"><span class="rc-i" aria-hidden="true">🏆</span><div class="body"><b>Retrospectiva ${Y}</b><div class="small">Veja o ano dos seus pets em números e compartilhe.</div></div>
    <button class="btn sm primary" id="rcGo">Ver</button><button class="icon-btn" id="rcX" aria-label="Esconder">✕</button></div>`;
}

/* =================== Ligações com as telas existentes =================== */
EXTRA_ROUTES.cartao = (id, mode) => renderCartao(id, mode);
EXTRA_ROUTES.retro = (id, y) => renderRetro(id, y);
if (typeof homeTopExtras === 'function') { const o = homeTopExtras; homeTopExtras = function () { return bdayHomeHTML() + retroHomeHTML() + o.apply(this, arguments); }; }
if (typeof bindHomeExtras === 'function') { const o = bindHomeExtras; bindHomeExtras = function (root = view) {
  o.call(this, root); bindBday(root);
  const g1 = root.querySelector('#rcGo'), x1 = root.querySelector('#rcX');
  if (g1) g1.onclick = () => go('retro');
  if (x1) x1.onclick = async () => { state.settings.retroSeen = retroYear(); await save(); x1.closest('.retro-call').remove(); };
}; }
if (typeof renderPet === 'function') { const o = renderPet; renderPet = function (id) {
  o.apply(this, arguments);
  const q = view.querySelector('.quick'); if (!q || $('#goCard')) return;
  q.insertAdjacentHTML('beforeend', `<button class="btn" id="goCard">🖼️ Cartão do pet</button><button class="btn" id="goRetro">🏆 Retrospectiva</button>`);
  $('#goCard').onclick = () => { const b = nextBirthday(petById(id)); go('cartao/' + id + (b && b.inDays === 0 && b.years >= 1 ? '/aniversario' : '')); };
  $('#goRetro').onclick = () => go('retro/' + id);
}; }
