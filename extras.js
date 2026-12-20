/* Meus Pets · funções extras
   Doses de remédio, diário rápido, emergência, alertas inteligentes, "vou ao vet",
   rotina da casa, calendário do mês, fotos e marcos, aniversários e cartaz de pet perdido.
   Carregado depois do app.js e usa as mesmas funções e o mesmo "state". */

const petHex = (p) => LINE_COLORS[Math.max(0, state.pets.indexOf(p)) % LINE_COLORS.length];
const nowHM = () => { const d = new Date(); return pad(d.getHours()) + ':' + pad(d.getMinutes()); };
const dot = (p) => `<span class="pdot" style="background:${petHex(p)}"></span>`;
const isCat = (p) => p?.species === 'Gato';

/* ================= Novos tipos de registro ================= */
const DI = {
  appetite: ['Normal', 'Comeu pouco', 'Não comeu', 'Comeu muito'],
  water: ['Normal', 'Bebeu pouco', 'Bebeu muito'],
  pee: ['Normal', 'Pouco', 'Muito', 'Não fez', 'Com sangue'],
  poop: ['Normal', 'Mole', 'Diarreia', 'Duro', 'Não fez', 'Com sangue', 'Com vermes'],
  vomit: ['Não', '1 vez', '2 vezes', '3 ou mais'],
  mood: ['😄 Animado', '🙂 Normal', '😴 Quieto', '😿 Triste', '😾 Irritado', '🤒 Parece doente'],
};
const DI_LABEL = { appetite: '🍽️ Comeu', water: '💧 Bebeu', pee: '💛 Xixi', poop: '💩 Cocô', vomit: '🤮 Vômito', mood: '💗 Humor' };
const vomitN = (r) => ({ '1 vez': 1, '2 vezes': 2, '3 ou mais': 3 }[r.vomit] || 0);
function diarioTitle(r) {
  const out = [];
  if (vomitN(r)) out.push('Vomitou ' + r.vomit);
  if (r.appetite && r.appetite !== 'Normal') out.push(r.appetite);
  if (r.water && r.water !== 'Normal') out.push(r.water);
  if (r.pee && r.pee !== 'Normal') out.push('Xixi: ' + r.pee.toLowerCase());
  if (r.poop && r.poop !== 'Normal') out.push('Cocô: ' + r.poop.toLowerCase());
  if (r.mood && !/Normal|Animado/.test(r.mood)) out.push(r.mood);
  if (out.length) return out.join(' · ');
  const ok = ['appetite', 'water', 'pee', 'poop', 'vomit', 'mood'].filter((k) => r[k]);
  return ok.length ? 'Tudo normal ' + (r.mood && /Animado/.test(r.mood) ? '😄' : '✓') : 'Anotação do diário';
}
TYPES.diario = {
  label: 'Diário', plural: 'Diário', icon: '📓',
  fields: [F.date, { k: 'time', label: 'Hora', t: 'time', half: true },
    { k: 'appetite', label: 'Comeu', t: 'select', opts: DI.appetite, half: true }, { k: 'water', label: 'Bebeu', t: 'select', opts: DI.water, half: true },
    { k: 'pee', label: 'Xixi', t: 'select', opts: DI.pee, half: true }, { k: 'poop', label: 'Cocô', t: 'select', opts: DI.poop, half: true },
    { k: 'vomit', label: 'Vômito', t: 'select', opts: DI.vomit, half: true }, { k: 'mood', label: 'Humor', t: 'select', opts: DI.mood }, F.notes],
  title: diarioTitle,
};
/* Respiração em repouso e água bebida */
TYPES.resp = {
  label: 'Respiração', plural: 'Respiração', icon: '🫁',
  fields: [F.date, { k: 'time', label: 'Hora', t: 'time', half: true }, { k: 'rpm', label: 'Respirações por minuto', t: 'number', step: '1', req: true, half: true }, F.notes],
  title: (r) => `${r.rpm} respirações/min em repouso`,
};
TYPES.agua = {
  label: 'Água', plural: 'Água', icon: '💧',
  fields: [F.date, { k: 'ml', label: 'Quanto bebeu (ml)', t: 'number', step: '1', req: true }, F.notes],
  title: (r) => `Bebeu ${Math.round(r.ml)} ml de água`,
};
const MILESTONES = ['Chegou em casa', 'Aniversário', 'Primeiro banho', 'Primeira vacina', 'Castração', 'Primeira viagem', 'Conquista', 'Outro'];
TYPES.foto = {
  label: 'Foto / marco', plural: 'Fotos', icon: '📸',
  fields: [F.date, { k: 'name', label: 'Legenda', t: 'text', ph: 'ex: Dormindo no sofá' }, { k: 'milestone', label: 'É um marco? (opcional)', t: 'select', opts: MILESTONES },
    { k: 'file', label: 'Fotos (pode escolher várias)', t: 'file' }, F.notes],
  title: (r) => r.name || r.milestone || 'Foto',
};
TYPE_COLOR.diario = 'c3'; TYPE_COLOR.foto = 'c6'; TYPE_COLOR.resp = 'c4'; TYPE_COLOR.agua = 'c2';
// ordem do "Registrar rápido": diário logo no começo
{ const order = ['diario', 'resp', 'agua', 'peso', 'vacina', 'remedio', 'alimentacao', 'saude', 'cuidado', 'evento', 'despesa', 'documento', 'foto', 'nota'];
  const copy = { ...TYPES }; for (const k of Object.keys(TYPES)) delete TYPES[k]; for (const k of order) if (copy[k]) TYPES[k] = copy[k];
  for (const k of Object.keys(copy)) if (!TYPES[k]) TYPES[k] = copy[k]; }
PET_TABS.splice(2, 0, ['diario', '📓 Diário']);
PET_TABS.splice(PET_TABS.findIndex((t) => t[0] === 'documento'), 0, ['foto', '📸 Fotos']);

// Remédio: horários das doses
{ const f = TYPES.remedio.fields; const i = f.findIndex((x) => x.k === 'freq');
  f.splice(i + 1, 0, { k: 'times', label: 'Horários das doses (para lembrar e marcar "dei a dose")', t: 'text', ph: 'ex: 08:00, 20:00' }); }

/* ================= Remédio dose a dose ================= */
function medTimes(r) {
  return (String(r.times || '').match(/\d{1,2}(?:[:hH]\d{2})?/g) || [])
    .map((t) => { const [h, m] = t.split(/[:hH]/); return pad(Math.min(23, +h)) + ':' + pad(Math.min(59, +(m || 0))); })
    .filter((v, i, a) => a.indexOf(v) === i).sort();
}
function suggestTimes(freq) {
  const f = (freq || '').toLowerCase();
  const h = (f.match(/(\d+)\s*(h|hora)/) || [])[1];
  if (h) { const n = Math.max(1, Math.round(24 / Number(h))); const start = n >= 3 ? 6 : 8; return [...Array(Math.min(n, 6))].map((_, i) => pad((start + i * Number(h)) % 24) + ':00').sort().join(', '); }
  if (/1\s*x|uma vez|1 vez|diári|por dia/.test(f) && !/2|3/.test(f)) return '08:00';
  if (/2\s*x|duas/.test(f)) return '08:00, 20:00';
  if (/3\s*x|três|tres/.test(f)) return '06:00, 14:00, 22:00';
  return '';
}
function formHook(rec) {
  if (rec.type !== 'remedio') return;
  const fr = $('#f_freq'), tm = $('#f_times');
  if (!fr || !tm) return;
  fr.addEventListener('change', () => { if (!tm.value.trim()) { const s = suggestTimes(fr.value); if (s) { tm.value = s; toast('Horários sugeridos: ' + s); } } });
}
function medActiveOn(r, day) {
  if (r.stopped || !r.date || r.date > day) return false;
  if (!r.days) return true;
  return day <= addDays(r.date, Number(r.days) - 1);
}
function dosesFor(day, petId) {
  const out = [];
  for (const r of state.records) {
    if (r.type !== 'remedio' || (petId && r.petId !== petId)) continue;
    const pet = petById(r.petId); if (!pet || !medActiveOn(r, day)) continue;
    for (const t of medTimes(r)) {
      const key = `${day}T${t}`, v = r.doses?.[key];
      out.push({ r, pet, day, t, key, given: v && v !== 'skip' ? v : null, skipped: v === 'skip' });
    }
  }
  return out.sort((a, b) => (a.day + a.t).localeCompare(b.day + b.t) || a.pet.name.localeCompare(b.pet.name));
}
function doseState(d) {
  if (d.given) return 'dada';
  if (d.skipped) return 'pulada';
  const now = today() + 'T' + nowHM();
  const [hh, mm] = d.t.split(':').map(Number);
  const late = new Date(); late.setHours(hh + 1, mm, 0, 0);
  if (d.day < today() || (d.day === today() && new Date() > late)) return 'esquecida';
  return (d.day + 'T' + d.t) <= now ? 'agora' : 'depois';
}
function forgottenDoses(petId) {
  return dosesFor(addDays(today(), -1), petId).concat(dosesFor(today(), petId)).filter((d) => doseState(d) === 'esquecida');
}
async function setDose(rid, key, val) {
  const r = state.records.find((x) => x.id === rid); if (!r) return;
  r.doses = r.doses || {}; r.edited = Date.now();
  if (val == null) delete r.doses[key]; else r.doses[key] = val;
  const lastDose = val && val !== 'skip' && isLastDose(r, key);
  // guarda só os últimos 120 dias
  // (as doses dadas que saem da lista continuam contando para os frascos)
  const lim = addDays(today(), -120); for (const k of Object.keys(r.doses)) if (k < lim) { if (r.doses[k] !== 'skip') r.dosesPruned = (r.dosesPruned || 0) + 1; delete r.doses[k]; }
  await save(); render();
  if (lastDose) setTimeout(() => finishTreatment(r), 400);
}
/* Era a última dose do tratamento (último dia, todas as doses dadas)? Então pergunta se pode concluir */
function isLastDose(r, key) {
  if (!r.days || r.stopped) return false;
  const end = addDays(r.date, Number(r.days) - 1);
  if (key.slice(0, 10) !== end) return false;
  return medTimes(r).every((t) => { const v = r.doses?.[`${end}T${t}`]; return v && v !== 'skip'; });
}
function doseItem(d) {
  const st = doseState(d);
  const badge = st === 'dada' ? `<span class="badge ok">✓ dada às ${new Date(d.given).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</span>`
    : st === 'pulada' ? `<span class="badge">pulada</span>`
    : st === 'esquecida' ? `<span class="badge bad">Esquecida${d.day < today() ? ' (ontem)' : ''}</span>`
    : st === 'agora' ? `<span class="badge warn">Agora</span>` : `<span class="badge">${d.t}</span>`;
  const btns = st === 'dada' || st === 'pulada' ? `<button class="btn sm ghost" data-undose="${d.r.id}|${d.key}">Desfazer</button>`
    : `<button class="btn sm primary" data-dose="${d.r.id}|${d.key}">✓ Dei a dose</button>${st === 'esquecida' ? `<button class="btn sm ghost" data-skipdose="${d.r.id}|${d.key}">Pular</button>` : ''}`;
  return `<div class="item dose ${st}"><div class="ico c4">💊</div>
    <div class="body"><div class="t">${d.t} · ${esc(d.r.name)}${d.r.dose ? ' · ' + esc(d.r.dose) : ''}</div><div class="s">${dot(d.pet)}<b>${esc(d.pet.name)}</b>${d.r.reason ? ' · ' + esc(d.r.reason) : ''}</div></div>
    <div class="right">${badge}<div class="row" style="margin-top:6px;justify-content:flex-end">${btns}</div></div></div>`;
}
function dosesSectionHTML(petId) {
  const list = dosesFor(today(), petId);
  const old = dosesFor(addDays(today(), -1), petId).filter((d) => doseState(d) === 'esquecida');
  if (!list.length && !old.length) return '';
  const done = list.filter((d) => d.given).length;
  return `<h2>💊 Doses de hoje <span class="badge">${done}/${list.length}</span></h2><div class="list">${old.concat(list).map(doseItem).join('')}</div>`;
}
function bindDoses(root) {
  root.querySelectorAll('[data-dose]').forEach((b) => (b.onclick = (e) => { e.stopPropagation(); const [id, k] = b.dataset.dose.split('|'); setDose(id, k, new Date().toISOString()); toast('Dose registrada 💊'); }));
  root.querySelectorAll('[data-skipdose]').forEach((b) => (b.onclick = (e) => { e.stopPropagation(); const [id, k] = b.dataset.skipdose.split('|'); setDose(id, k, 'skip'); }));
  root.querySelectorAll('[data-undose]').forEach((b) => (b.onclick = (e) => { e.stopPropagation(); const [id, k] = b.dataset.undose.split('|'); setDose(id, k, null); }));
}
function adherence(r, days = 7) {
  let tot = 0, ok = 0;
  for (let i = 0; i < days; i++) {
    const day = addDays(today(), -i);
    if (!medActiveOn(r, day)) continue;
    for (const t of medTimes(r)) { if (day === today() && t > nowHM()) continue; tot++; const v = r.doses?.[`${day}T${t}`]; if (v && v !== 'skip') ok++; }
  }
  return { tot, ok };
}
// Aviso na hora da dose enquanto o app está aberto (com o app fechado, só com nuvem, na etapa final)
// Uma notificação por dose, nunca repetida (mesmo reabrindo o app)
const doseNotified = new Set(JSON.parse(localStorage.getItem('mp-dose-notified') || '[]').filter((k) => k.slice(0, 10) >= addDays(today(), -1)));
async function doseTick() {
  const due = dosesFor(today()).filter((d) => doseState(d) === 'agora' && !doseNotified.has(d.key + d.r.id));
  if (!due.length) return;
  due.forEach((d) => doseNotified.add(d.key + d.r.id));
  try { localStorage.setItem('mp-dose-notified', JSON.stringify([...doseNotified])); } catch {}
  const txt = due.map((d) => `${d.pet.name}: ${d.r.name}${d.r.dose ? ' (' + d.r.dose + ')' : ''}`).join('\n');
  toast('💊 Hora do remédio: ' + due.map((d) => d.pet.name).join(', '));
  if ('Notification' in window && Notification.permission === 'granted') {
    const reg = await navigator.serviceWorker?.getRegistration();
    const dar = due.map((d) => d.r.id + '|' + d.key).join(',');
    const opts = { body: txt, icon: 'icon-192.png', badge: 'icon-192.png', tag: 'dose-' + due[0].key, data: { url: './#home', dar },
      actions: [{ action: 'dar', title: due.length > 1 ? '✓ Dei todos' : '✓ Dei o remédio' }, { action: 'ver', title: 'Abrir' }] };
    if (reg) reg.showNotification('💊 Hora do remédio', opts); else new Notification('💊 Hora do remédio', opts);
  }
  if ((location.hash || '#home') === '#home' || location.hash.startsWith('#pet/')) render();
}
setInterval(doseTick, 60 * 1000);
setTimeout(doseTick, 4000);

/* ================= Diário rápido ================= */
function openDiario(petId) {
  const sel = new Set(petId ? [petId] : []);
  const row = (k) => `<div class="field"><label>${DI_LABEL[k]}</label><div class="chips" style="flex-wrap:wrap">${DI[k].map((o) =>
    `<label class="chip"><input type="radio" name="${k}" value="${esc(o)}" hidden>${esc(o)}</label>`).join('')}</div></div>`;
  openModal({
    title: '📓 Diário rápido',
    body: `${state.pets.length > 1 ? `<div class="field"><label>Quem? (pode marcar vários)</label><div class="chips" style="flex-wrap:wrap">${state.pets.map((p) =>
      `<label class="chip ${sel.has(p.id) ? 'active' : ''}"><input type="checkbox" name="pets" value="${p.id}" ${sel.has(p.id) ? 'checked' : ''} hidden>${petIcon(p)} ${esc(p.name)}</label>`).join('')}</div></div>` : ''}
      <div class="row" style="justify-content:space-between;align-items:center;margin-bottom:6px"><p class="muted small" style="margin:0;flex:1">Toque só no que quiser anotar. O que ficar sem marcar não é salvo.</p>
        <button type="button" class="btn sm" id="diRepeat">🔁 Repetir último</button></div>
      ${['appetite', 'water', 'pee', 'poop', 'vomit', 'mood'].map(row).join('')}
      <div class="field-row">${fieldHTML({ k: 'date', label: 'Data', t: 'date' }, today())}${fieldHTML({ k: 'time', label: 'Hora', t: 'time' }, nowHM())}</div>
      ${fieldHTML({ k: 'notes', label: 'Observação', t: 'textarea' }, '')}`,
    onOpen: () => {
      document.querySelectorAll('#modalBody input[type=radio], #modalBody input[type=checkbox]').forEach((inp) => (inp.onclick = () => {
        // tocar de novo desmarca
        if (inp.type === 'radio' && inp.dataset.was === '1') { inp.checked = false; }
        document.querySelectorAll(`#modalBody input[name="${inp.name}"]`).forEach((o) => { o.dataset.was = o.checked ? '1' : ''; o.parentElement.classList.toggle('active', o.checked); });
      }));
      $('#diRepeat').onclick = () => {
        const chosen = [...document.querySelectorAll('#modalBody input[name="pets"]:checked')].map((b) => b.value);
        const ids = chosen.length ? chosen : state.pets.length === 1 ? [state.pets[0].id] : [];
        const last = state.records.filter((r) => r.type === 'diario' && (!ids.length || ids.includes(r.petId)))
          .sort((a, b) => (b.date + (b.time || '')).localeCompare(a.date + (a.time || '')) || (b.created || 0) - (a.created || 0))[0];
        if (!last) { toast('Ainda não há anotação para repetir'); return; }
        if (!chosen.length && state.pets.length > 1) {
          const b = document.querySelector(`#modalBody input[name="pets"][value="${last.petId}"]`); if (b) { b.checked = true; b.parentElement.classList.add('active'); }
        }
        for (const k of ['appetite', 'water', 'pee', 'poop', 'vomit', 'mood']) {
          document.querySelectorAll(`#modalBody input[name="${k}"]`).forEach((o) => { o.checked = o.value === last[k]; o.dataset.was = o.checked ? '1' : ''; o.parentElement.classList.toggle('active', o.checked); });
        }
        const n = $('#f_notes'); if (n) n.value = last.notes || '';
        toast(`Copiei a anotação de ${fmtD(last.date)}${state.pets.length > 1 ? ' (' + (petById(last.petId)?.name || '') + ')' : ''}. Ajuste e salve`);
      };
    },
    onSave: async (fd) => {
      const pets = state.pets.length > 1 ? fd.getAll('pets') : [state.pets[0]?.id];
      if (!pets.length || !pets[0]) { toast('Escolha o pet'); return false; }
      const data = {};
      for (const k of ['appetite', 'water', 'pee', 'poop', 'vomit', 'mood']) { const v = fd.get(k); if (v) data[k] = v; }
      const notes = (fd.get('notes') || '').trim(); if (notes) data.notes = notes;
      if (!Object.keys(data).length) { toast('Marque pelo menos uma coisa'); return false; }
      for (const pid of pets) state.records.push({ id: uid(), type: 'diario', petId: pid, created: Date.now(), date: fd.get('date') || today(), time: fd.get('time') || null, ...data });
      await save();
      const al = smartAlerts().filter((a) => pets.includes(a.pet.id) && a.level === 'bad');
      toast(al.length ? '⚠️ ' + al[0].text : 'Anotado no diário 📓');
      render();
    },
  });
}
function diarioWeek(petId, days = 7) {
  const from = addDays(today(), -(days - 1));
  const l = state.records.filter((r) => r.type === 'diario' && r.petId === petId && r.date >= from);
  const daysWith = (fn) => new Set(l.filter(fn).map((r) => r.date)).size;
  return {
    n: l.length,
    vomit: l.reduce((s, r) => s + vomitN(r), 0),
    loose: l.filter((r) => r.poop === 'Diarreia' || r.poop === 'Mole').length,
    noEat: daysWith((r) => r.appetite === 'Não comeu'),
    lowEat: daysWith((r) => r.appetite === 'Comeu pouco' || r.appetite === 'Não comeu'),
    blood: l.filter((r) => r.pee === 'Com sangue' || r.poop === 'Com sangue').length,
    noPee: l.filter((r) => r.pee === 'Não fez').length,
    water: l.filter((r) => r.water === 'Bebeu muito').length,
    sad: l.filter((r) => /Quieto|Triste|doente/.test(r.mood || '')).length,
    list: l,
  };
}
function diarioWeekHTML(petId) {
  const w = diarioWeek(petId);
  const parts = [w.vomit && `🤮 ${w.vomit} vômito(s)`, w.loose && `💩 ${w.loose}x cocô mole/diarreia`, w.lowEat && `🍽️ ${w.lowEat} dia(s) comendo pouco ou nada`,
    w.noPee && `💛 ${w.noPee}x sem xixi`, w.blood && `🩸 ${w.blood}x com sangue`, w.water && `💧 ${w.water}x bebendo muito`, w.sad && `😴 ${w.sad}x quieto/triste`].filter(Boolean);
  return `<div class="card"><b>Últimos 7 dias</b> · ${w.n} anotação(ões)<div class="small" style="margin-top:6px">${parts.length ? parts.join(' · ') : (w.n ? 'Tudo normal ✓' : '<span class="muted">Nada anotado ainda.</span>')}</div></div>`;
}

/* ================= Alertas inteligentes ================= */
function smartAlerts(petId) {
  const out = [];
  for (const p of state.pets) {
    if (!petId || p.id === petId) {
      const r = recsOf(p.id, 'resp')[0];
      if (r && r.date >= addDays(today(), -3) && catDog(p) && Number(r.rpm) > 30) out.push({ pet: p, level: Number(r.rpm) > 40 ? 'bad' : 'warn', icon: '🫁', text: `${p.name}: ${r.rpm} respirações por minuto em repouso${Number(r.rpm) > 40 ? '. Procure o veterinário' : '. Conte de novo e avise o vet se repetir'}` });
      const kg = lastKg(p), y = waterDay(p.id, addDays(today(), -1));
      if (kg && y > kg * 100) out.push({ pet: p, level: 'warn', icon: '💧', text: `${p.name} bebeu ${y} ml ontem, bem acima do esperado. Beber muita água pode ser sinal de doença: fale com o vet` });
    }
    if (petId && p.id !== petId) continue;
    const w = diarioWeek(p.id);
    const recent = (days) => w.list.filter((r) => r.date >= addDays(today(), -days));
    if (w.vomit >= 2) out.push({ pet: p, level: w.vomit >= 3 ? 'bad' : 'warn', icon: '🤮', text: `${p.name} vomitou ${w.vomit} vezes em 7 dias` });
    if (w.loose >= 2) out.push({ pet: p, level: 'warn', icon: '💩', text: `${p.name} teve cocô mole ou diarreia ${w.loose} vezes em 7 dias` });
    if (recent(7).some((r) => r.poop === 'Com vermes')) out.push({ pet: p, level: 'warn', icon: '🪱', text: `${p.name} teve cocô com vermes. Fale com o vet sobre o vermífugo (e trate os outros pets da casa também, se ele indicar)` });
    if (recent(2).some((r) => r.pee === 'Com sangue' || r.poop === 'Com sangue')) out.push({ pet: p, level: 'bad', icon: '🩸', text: `${p.name} teve sangue no xixi ou cocô. Fale com o veterinário` });
    if (recent(1).some((r) => r.pee === 'Não fez')) out.push({ pet: p, level: 'bad', icon: '💛', text: isCat(p) ? `${p.name} sem fazer xixi: em gatos isso pode ser urgente` : `${p.name} sem fazer xixi. Fique de olho` });
    if (recent(1).some((r) => r.appetite === 'Não comeu')) out.push({ pet: p, level: isCat(p) ? 'bad' : 'warn', icon: '🍽️', text: isCat(p) ? `${p.name} não comeu. Gato mais de 24 h sem comer precisa de veterinário` : `${p.name} não comeu` });
    else if (w.lowEat >= 3) out.push({ pet: p, level: 'warn', icon: '🍽️', text: `${p.name} comeu pouco em ${w.lowEat} dias da semana` });
    if (recent(2).some((r) => /doente/.test(r.mood || ''))) out.push({ pet: p, level: 'warn', icon: '🤒', text: `${p.name} parecia doente nos últimos dias` });
    // peso
    const ws = recsOf(p.id, 'peso').filter((r) => r.kg);
    if (ws.length >= 2) {
      const [a, b] = ws; const d = (a.kg - b.kg) / b.kg;
      if (Math.abs(d) >= 0.1 && diffDays(a.date, b.date) <= 90) out.push({ pet: p, level: d < 0 ? 'bad' : 'warn', icon: '⚖️', text: `${p.name} ${d < 0 ? 'perdeu' : 'ganhou'} ${Math.abs(Math.round(d * 100))}% do peso desde ${fmtD(b.date)}` });
    }
    const ideal = Number(String(p.idealWeight || '').replace(',', '.'));
    if (ws[0] && ideal > 0 && Math.abs(ws[0].kg - ideal) / ideal > 0.15) out.push({ pet: p, level: 'warn', icon: '⚖️', text: `${p.name} está ${ws[0].kg > ideal ? 'acima' : 'abaixo'} do peso ideal (${wTxt(ws[0].kg, p)}, ideal ${wTxt(ideal, p)})` });
    // doses esquecidas
    const fg = forgottenDoses(p.id);
    if (fg.length) out.push({ pet: p, level: 'warn', icon: '💊', text: `${p.name}: ${fg.length} dose(s) de remédio sem marcar (${fg.map((d) => d.r.name + ' ' + d.t).slice(0, 2).join(', ')})` });
  }
  return out.sort((a, b) => (a.level === b.level ? 0 : a.level === 'bad' ? -1 : 1));
}
function alertsHTML(list) {
  if (!list.length) return '';
  return `<h2>⚠️ Atenção</h2><div class="list">${list.map((a) => `<div class="item alert ${a.level}" data-goalert="${a.pet.id}"><div class="ico">${a.icon}</div>
    <div class="body"><div class="t">${esc(a.text)}</div></div></div>`).join('')}</div>`;
}

/* ================= Rotina da casa ================= */
const houseList = () => state.house || (state.house = []);
const HOUSE_ICONS = ['🪣', '🔄', '💧', '🧽', '🧃', '🥣', '🛏️', '🐶', '🧹', '🪴', '🧺', '🌿', '🌡️', '🧪', '🐾'];
function houseDefaults() {
  const l = [];
  const cat = hasSp('Gato'), dog = onlySp('Cachorro'), cage = hasSp('Ave', 'Coelho', 'Roedor') && knownSpecies().length > 0;
  if (cat) l.push(['🪣', 'Limpar as caixas de areia', 1], ['🔄', 'Trocar toda a areia e lavar as caixas', 15], ['💧', 'Trocar a água / completar a fonte', 1],
    ['🧽', 'Lavar a fonte de água', 7], ['🧃', 'Trocar o filtro da fonte', 30]);
  else if (dog || cage) l.push(['💧', 'Trocar a água dos potes', 1]);
  if (cat || dog || cage) l.push(['🥣', 'Lavar comedouros e potes de água', 2]);
  if (cat || dog) l.push(['🛏️', 'Lavar caminhas e mantas', 15]);
  if (dog) l.push(['🐶', 'Recolher o cocô do quintal', 1]);
  if (cage) l.push(['🧹', 'Limpar a gaiola (fezes e restos de comida)', 1], ['🔄', 'Lavar a gaiola e trocar a forração', 7]);
  if (onlySp('Coelho') || onlySp('Roedor')) l.push(['🌿', 'Repor o feno', 1]);
  if (onlySp('Peixe')) l.push(['💧', 'Trocar parte da água do aquário', 7], ['🧽', 'Limpar o filtro do aquário', 30], ['🧪', 'Testar a água do aquário', 15]);
  if (onlySp('Réptil') || onlySp('Tartaruga')) l.push(['🌡️', 'Conferir a temperatura do terrário', 1], ['🧹', 'Limpar o terrário', 7]);
  if (onlySp('Tartaruga')) l.push(['💧', 'Trocar a água da tartaruga', 7]);
  if (!l.length) l.push(['💧', 'Trocar a água', 1], ['🥣', 'Lavar comedouros e potes de água', 2]);
  return l.map(([icon, name, every]) => ({ id: uid(), icon, name, every, last: null, log: [] }));
}
const houseDue = (t) => (t.last ? addDays(t.last, Number(t.every) || 1) : today());
function houseItem(t) {
  const due = houseDue(t), d = diffDays(due, today());
  const badge = d < 0 ? `<span class="badge bad">Atrasado ${-d} dia(s)</span>` : d === 0 ? `<span class="badge warn">Hoje</span>` : `<span class="badge">${relDays(due)}</span>`;
  return `<div class="item" data-house="${t.id}"><div class="ico c2">${t.icon || '🏠'}</div>
    <div class="body"><div class="t">${esc(t.name)}</div><div class="s">a cada ${t.every} dia(s)${t.last ? ' · feito em ' + fmtD(t.last) : ' · ainda não marcado'}</div></div>
    <div class="right">${badge}<div style="margin-top:6px"><button class="btn sm" data-hdone="${t.id}">✓ Feito</button></div></div></div>`;
}
function bindHouse(root) {
  root.querySelectorAll('[data-hdone]').forEach((b) => (b.onclick = async (e) => {
    e.stopPropagation(); const t = houseList().find((x) => x.id === b.dataset.hdone); if (!t) return;
    t.last = today(); t.log = [today(), ...(t.log || [])].slice(0, 60); await save(); toast('Feito ✓'); render();
  }));
  root.querySelectorAll('[data-house]').forEach((el) => (el.onclick = () => openHouseForm(houseList().find((x) => x.id === el.dataset.house))));
}
function renderRotina() {
  setChrome('Rotina da casa', 'home');
  const l = houseList().slice().sort((a, b) => houseDue(a).localeCompare(houseDue(b)));
  if (!l.length) {
    view.innerHTML = `<div class="empty"><div class="big">🏠</div><p>Tarefas que não são de um pet só: caixas de areia, água da fonte, filtro, potes, caminhas.</p>
      <div class="row" style="justify-content:center"><button class="btn primary" id="hSug">Usar as sugestões</button><button class="btn" id="hNew">+ Criar tarefa</button></div></div>`;
    $('#hSug').onclick = async () => { state.house = houseDefaults(); await save(); renderRotina(); toast('Tarefas criadas. Toque em uma para mudar.'); };
    $('#hNew').onclick = () => openHouseForm();
    return;
  }
  const due = l.filter((t) => houseDue(t) <= today()), later = l.filter((t) => houseDue(t) > today());
  view.innerHTML = (due.length ? `<h2>Para fazer hoje <span class="badge warn">${due.length}</span></h2><div class="list">${due.map(houseItem).join('')}</div>` : `<p class="muted">Tudo em dia por hoje. 🎉</p>`)
    + (later.length ? `<h2>Próximas</h2><div class="list">${later.map(houseItem).join('')}</div>` : '')
    + `<p class="muted small">Toque numa tarefa para mudar o nome, o intervalo ou a última vez que foi feita.</p>`;
  bindHouse(view);
  fab(() => openHouseForm(), 'Nova tarefa');
}
function openHouseForm(t) {
  openModal({
    title: t ? 'Editar tarefa' : '🏠 Nova tarefa da casa',
    body: `<div class="field"><label>Ícone</label><div class="chips" style="flex-wrap:wrap">${HOUSE_ICONS.map((i) => `<label class="chip ${(t?.icon || '🪣') === i ? 'active' : ''}"><input type="radio" name="icon" value="${i}" ${(t?.icon || '🪣') === i ? 'checked' : ''} hidden>${i}</label>`).join('')}</div></div>
      ${fieldHTML({ k: 'name', label: 'Tarefa', t: 'text', req: true, ph: 'ex: Limpar as caixas de areia' }, t?.name)}
      <div class="field-row">${fieldHTML({ k: 'every', label: 'Repetir a cada (dias)', t: 'number', req: true }, t?.every ?? 1)}${fieldHTML({ k: 'last', label: 'Última vez feita', t: 'date' }, t?.last)}</div>
      ${t?.log?.length ? `<p class="muted small">Últimas vezes: ${t.log.slice(0, 8).map(fmtD).join(', ')}</p>` : ''}`,
    onOpen: () => bindScopeLike('icon'),
    onSave: async (fd) => {
      const data = { icon: fd.get('icon') || '🏠', name: (fd.get('name') || '').trim(), every: Math.max(1, Math.round(num(fd.get('every')) || 1)), last: fd.get('last') || null };
      if (!data.name) { toast('Dê um nome à tarefa'); return false; }
      if (t) Object.assign(t, data, { edited: Date.now() }); else houseList().push({ id: uid(), log: [], ...data });
      await save(); render();
    },
    onDelete: t ? async () => { state.house = houseList().filter((x) => x !== t); await save(); render(); } : null,
  });
}
function bindScopeLike(name) {
  const radios = [...document.querySelectorAll(`#modalBody input[name="${name}"]`)];
  const sync = () => radios.forEach((r) => r.parentElement.classList.toggle('active', r.checked));
  radios.forEach((r) => (r.onchange = sync));
}

/* ================= Aniversários ================= */
function anniversaries(days = 30) {
  const out = [];
  for (const p of state.pets) {
    for (const [field, kind] of [['birth', 'aniversário'], ['adopted', 'dia que chegou em casa']]) {
      const base = p[field]; if (!base) continue;
      const [, m, d] = base.split('-');
      let y = new Date().getFullYear(); let next = `${y}-${m}-${d}`;
      if (next < today()) { y++; next = `${y}-${m}-${d}`; }
      const years = y - Number(base.slice(0, 4));
      const inDays = diffDays(next, today());
      if (years >= 1 && inDays <= days) out.push({ p, kind, next, years, inDays });
    }
  }
  return out.sort((a, b) => a.inDays - b.inDays);
}
function annivText(a) {
  const n = `${a.years} ano${a.years > 1 ? 's' : ''}`;
  return a.kind === 'aniversário' ? `${a.p.name} faz ${n}` : `${n} que ${a.p.name} chegou em casa`;
}

/* ================= Início ================= */
function homeTopExtras() {
  const due = houseList().filter((t) => houseDue(t) <= today()).length;
  const tile = (id, ic, lbl, cls, badge = '') => `<button class="sc ${cls}" id="${id}"><span class="sc-i">${ic}</span><span class="sc-l">${lbl}</span>${badge}</button>`;
  const on = (typeof homeCfg === 'function' ? homeCfg().tiles : ['qDiario', 'qRotina', 'goPesos', 'qResumo']);
  const tiles = [
    ['qDiario', () => tile('qDiario', ph('notebook'), 'Diário rápido', 'c1', diaryPending() ? '<span class="sc-b">!</span>' : '')],
    ['qRotina', () => tile('qRotina', ph('house-line'), 'Rotina da casa', 'c3', due ? `<span class="sc-b">${due}</span>` : '')],
    ['goPesos', () => tile('goPesos', ph('chart-line-up'), 'Peso de todos', 'c2')],
    ['qResumo', () => tile('qResumo', ph('chart-bar'), 'Resumo do mês', 'c5')]].filter(([id]) => on.includes(id));
  if (!tiles.length) return '';
  return `<div class="shortcuts" style="grid-template-columns:repeat(${tiles.length},1fr)">${tiles.map(([, f]) => f()).join('')}</div>`;
}
/* Lembrete do Diário à noite: aviso no app (e notificação, se permitida) depois do horário, se ainda não anotou hoje */
const diaryTime = () => state.settings.diaryTime || '21:00';
const diaryOn = () => state.settings.diaryRemind !== false;
const diaryPending = () => diaryOn() && state.pets.length > 0 && nowHM() >= diaryTime() && !state.records.some((r) => r.type === 'diario' && r.date === today());
async function diaryNudge() {
  if (!diaryPending() || state.settings.lastDiaryNudge === today()) return;
  state.settings.lastDiaryNudge = today(); await save();
  if ('Notification' in window && Notification.permission === 'granted') {
    const reg = await navigator.serviceWorker?.getRegistration().catch(() => null);
    const opts = { body: 'Como eles passaram o dia? Leva 10 segundos.', icon: 'icon-192.png', badge: 'icon-192.png', tag: 'meus-pets-diario' };
    try { reg ? reg.showNotification('📓 Diário de hoje', opts) : new Notification('📓 Diário de hoje', opts); } catch {}
  }
  toast('📓 Que tal anotar o diário de hoje?');
  const h = location.hash.slice(1).split('/')[0]; if (!h || h === 'home') render();
}
setTimeout(diaryNudge, 2500);
setInterval(diaryNudge, 5 * 60 * 1000);
document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && setTimeout(diaryNudge, 1500));
function diaryICS() {
  const [hh, mm] = diaryTime().split(':');
  const d = today().replace(/-/g, ''), stamp = new Date().toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Meus Pets//PT-BR', 'BEGIN:VEVENT', `UID:diario-diario@meus-pets`, `DTSTAMP:${stamp}`,
    `DTSTART:${d}T${hh}${mm}00`, 'DURATION:PT10M', 'RRULE:FREQ=DAILY', 'SUMMARY:📓 Anotar o diário dos pets', 'DESCRIPTION:Abra o Meus Pets e toque em Diário rápido.',
    'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Anotar o diário dos pets', 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'];
  download('lembrete-diario-pets.ics', new Blob([lines.join('\r\n')], { type: 'text/calendar' }));
  toast('Abra o arquivo baixado para criar o lembrete diário no calendário');
}
function diarySettingsHTML() {
  return `<div class="card stack" style="margin-top:10px"><b>📓 Lembrete do Diário à noite</b>
    <p class="small muted" style="margin:0">Se até esse horário ninguém anotou o diário, o app avisa. Para tocar mesmo com o app fechado, coloque no calendário do celular.</p>
    <div class="row" style="align-items:center"><label class="check" style="margin:0"><input type="checkbox" id="dRemOn" ${diaryOn() ? 'checked' : ''}> Lembrar às</label>
      <input type="time" id="dRemTime" value="${diaryTime()}" style="width:auto"></div>
    <div class="row"><button class="btn" id="dRemIcs">📲 Lembrete diário no calendário</button></div></div>`;
}
function bindDiarySettings() {
  const on = $('#dRemOn'), tm = $('#dRemTime'); if (!on) return;
  on.onchange = async () => { state.settings.diaryRemind = on.checked; await save(); toast(on.checked ? 'Lembrete do Diário ligado' : 'Lembrete do Diário desligado'); };
  tm.onchange = async () => { if (!tm.value) return; state.settings.diaryTime = tm.value; state.settings.lastDiaryNudge = null; await save(); toast('Horário salvo'); };
  $('#dRemIcs').onclick = diaryICS;
}
/* Tela Pets: avisos, datas especiais e (depois) os cards */
function petsTopExtras() {
  let h = state.pets.length ? `<div class="row" style="margin-bottom:8px"><button class="btn sm" onclick="go('cuidador')">🧳 Ficha para o cuidador</button><button class="btn sm" onclick="go('comportamento')">🎓 Adestramento e comportamento</button></div>` : '';
  const todayA = anniversaries(0);
  if (todayA.length) h += todayA.map((a) => `<div class="card party">🎉 <b>Hoje: ${esc(annivText(a))}!</b> 🎂</div>`).join('');
  h += alertsHTML(smartAlerts());
  const an = anniversaries(30).filter((a) => a.inDays > 0);
  if (an.length) h += `<h2>🎂 Próximas datas especiais</h2><div class="list">${an.map((a) => `<div class="item" data-pet="${a.p.id}">${avatarHTML(a.p)}
    <div class="body"><div class="t">${esc(annivText(a))}</div><div class="s">${fmtD(a.next)} · ${relDays(a.next)}</div></div><div class="right">🎂</div></div>`).join('')}</div>`;
  return h;
}
function homeMidExtras() { return ''; }
function bindHomeExtras(root = view) {
  const q = (id) => root.querySelector('#' + id);
  if (q('qDiario')) q('qDiario').onclick = () => openDiario();
  if (q('qRotina')) q('qRotina').onclick = () => go('rotina');
  if (q('qEmerg')) q('qEmerg').onclick = () => go('emergencia');
  if (q('qResumo')) q('qResumo').onclick = () => go('resumo');
  if (q('qBusca')) q('qBusca').onclick = () => go('busca');
  if (q('goPesos')) q('goPesos').onclick = () => go('pesos');
  if (q('pDiario')) q('pDiario').onclick = () => openDiario(q('pDiario').dataset.pid);
  bindDoses(root);
  bindHouse(root);
  root.querySelectorAll('[data-goalert]').forEach((el) => (el.onclick = () => go('pet/' + el.dataset.goalert + '/diario')));
  root.querySelectorAll('.item[data-pet]').forEach((el) => (el.onclick = () => go('pet/' + el.dataset.pet + '/foto')));
}
function petSummaryExtras(p) {
  return alertsHTML(smartAlerts(p.id)) + dosesSectionHTML(p.id)
    + `<div class="row" style="margin:12px 0 4px"><button class="btn sm primary" id="pDiario" data-pid="${p.id}">📓 Anotar no diário</button></div>`;
}
function notifyExtras() {
  const out = smartAlerts().filter((a) => a.level === 'bad').map((a) => '⚠️ ' + a.text);
  const due = houseList().filter((t) => houseDue(t) < today());
  if (due.length) out.push(`🏠 ${due.length} tarefa(s) da casa atrasada(s)`);
  anniversaries(0).forEach((a) => out.push('🎉 ' + annivText(a)));
  return out;
}

/* ================= Abas do pet: diário e fotos ================= */
function petTabHook(id, tab, body) {
  if (tab === 'diario') {
    const list = recsOf(id, 'diario');
    body.innerHTML = alertsHTML(smartAlerts(id)) + homeHealthHTML(id) + diarioWeekHTML(id)
      + (list.length ? `<div class="list" style="margin-top:12px">${list.slice(0, 60).map((r) => recordItem(r)).join('')}</div>${list.length > 60 ? moreButton([() => `<div class="list">${list.slice(60).map((r) => recordItem(r)).join('')}</div>`]) : ''}`
        : `<div class="empty"><div class="big">📓</div><p>Anote rapidinho como o pet está: se comeu, bebeu, fez xixi e cocô, se vomitou e o humor. O app avisa quando algo se repete.</p></div>`);
    bindItems(body); bindHomeExtras(body); bindHomeHealth(body, id);
    fab(() => openDiario(id), 'Anotar no diário');
    return true;
  }
  if (tab === 'foto') {
    const p = petById(id);
    const list = recsOf(id, 'foto');
    const files = list.flatMap((r) => recFiles(r).map((fid) => ({ r, fid })));
    const marcos = list.filter((r) => r.milestone);
    const info = [];
    if (p.birth) { const a = anniversaries(400).find((x) => x.p === p && x.kind === 'aniversário'); info.push(`🎂 Nasceu em ${fmtD(p.birth)}${a ? ` · faz ${a.years} ano(s) ${a.inDays ? relDays(a.next) : 'hoje! 🎉'}` : ''}`); }
    if (p.adopted) info.push(`🏡 Chegou em casa em ${fmtD(p.adopted)} (${age(p.adopted)})`);
    body.innerHTML = (info.length ? `<div class="card small">${info.join('<br>')}</div>` : `<p class="muted small">Dica: em <b>Editar</b>, coloque a data em que ${esc(p.name)} chegou em casa para lembrar desse dia todo ano.</p>`)
      + (files.length ? `<div class="gallery">${files.map(({ r, fid }) => `<button class="gthumb" data-gallery="${r.id}"><img data-thumb="${fid}" alt=""><span>${fmtD(r.date)}</span></button>`).join('')}</div>`
        : `<div class="empty"><div class="big">📸</div><p>Guarde aqui as fotos de ${esc(p.name)} e os momentos especiais: chegada em casa, aniversários, castração, primeira viagem…</p></div>`)
      + (marcos.length ? `<h2>🏁 Marcos</h2><div class="list timeline">${marcos.map((r) => recordItem(r)).join('')}</div>` : '')
      + (list.length ? `<h2>Todas as fotos</h2><div class="list">${list.map((r) => recordItem(r)).join('')}</div>` : '');
    bindItems(body);
    fab(() => openRecordForm({ type: 'foto', petId: id }), 'Adicionar fotos');
    return true;
  }
  return false;
}

/* ================= Calendário do mês ================= */
let calState = { month: '', day: '', pet: '' };
function calEvents(fromD, toD) {
  const ev = [];
  for (const r of state.records) {
    const pet = petById(r.petId); if (!pet) continue;
    if (r.date && r.date >= fromD && r.date <= toD && r.type !== 'despesa' && r.type !== 'documento' && r.type !== 'nota')
      ev.push({ day: r.date, pet, r, label: (r.type === 'evento' ? '' : TYPES[r.type].icon + ' ') + (r.type === 'evento' ? '📅 ' + r.name + (r.time ? ' às ' + r.time : '') : TYPES[r.type].title(r)), done: r.type !== 'evento' });
    if (r.nextDate && !r.done && r.nextDate >= fromD && r.nextDate <= toD && !((r.type === 'vacina' || r.type === 'cuidado') && doneLater(r)))
      ev.push({ day: r.nextDate, pet, r, label: '⏰ ' + reminderLabel({ r }), done: false });
  }
  for (const p of state.pets) for (const [k, kind] of [['birth', '🎂 Aniversário'], ['adopted', '🏡 Dia que chegou']]) {
    if (!p[k]) continue;
    for (let y = Number(fromD.slice(0, 4)); y <= Number(toD.slice(0, 4)); y++) { const d = `${y}${p[k].slice(4)}`; if (d >= fromD && d <= toD && y > Number(p[k].slice(0, 4))) ev.push({ day: d, pet: p, label: `${kind} (${y - Number(p[k].slice(0, 4))} anos)`, done: false, party: true }); }
  }
  return ev.filter((e) => !calState.pet || e.pet.id === calState.pet);
}
function renderCalendar(box) {
  const m = calState.month || today().slice(0, 7);
  const [y, mo] = m.split('-').map(Number);
  const first = new Date(y, mo - 1, 1), daysIn = new Date(y, mo, 0).getDate();
  const fromD = `${m}-01`, toD = `${m}-${pad(daysIn)}`;
  const ev = calEvents(fromD, toD);
  const byDay = {}; ev.forEach((e) => (byDay[e.day] = byDay[e.day] || []).push(e));
  const title = first.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
  let cells = '';
  for (let i = 0; i < first.getDay(); i++) cells += '<span></span>';
  for (let d = 1; d <= daysIn; d++) {
    const ds = `${m}-${pad(d)}`, l = byDay[ds] || [];
    const kinds = [...new Set(l.map((e) => (e.party ? 'party' : tcat(e.r))))];
    cells += `<button class="cday ${ds === today() ? 'today' : ''} ${ds === calState.day ? 'sel' : ''} ${l.some((e) => !e.done && ds < today() && !e.party) ? 'late' : ''}" data-cday="${ds}">
      <span class="n">${d}</span><span class="dots">${kinds.filter((k) => k !== 'party').slice(0, 4).map((k) => `<i class="tdot tc-${k}"></i>`).join('')}${l.some((e) => e.party) ? '🎂' : ''}</span></button>`;
  }
  const sel = calState.day && calState.day.startsWith(m) ? calState.day : (today().startsWith(m) ? today() : '');
  const dayList = sel ? (byDay[sel] || []) : [];
  box.innerHTML = tcatLegend() + `<div class="calhead"><button class="btn sm" id="cPrev">‹</button><b>${esc(title[0].toUpperCase() + title.slice(1))}</b><button class="btn sm" id="cNext">›</button></div>
    <div class="chips" style="flex-wrap:wrap;margin:8px 0"><button class="chip ${!calState.pet ? 'active' : ''}" data-cpet="">Todos</button>${state.pets.map((p) =>
      `<button class="chip ${calState.pet === p.id ? 'active' : ''}" data-cpet="${p.id}">${avatarHTML(p, 'mini')} ${esc(p.name)}</button>`).join('')}</div>
    <div class="cal"><span class="wd">D</span><span class="wd">S</span><span class="wd">T</span><span class="wd">Q</span><span class="wd">Q</span><span class="wd">S</span><span class="wd">S</span>${cells}</div>
    ${sel ? `<h2>${fmtD(sel)}</h2>` + (dayList.length ? `<div class="list agenda">${dayList.map((e) => { const k = e.party ? 'party' : tcat(e.r); return `<div class="item typed tc-${k} ${e.done ? '' : 'pending'}" ${e.r ? `data-rec="${e.r.id}"` : ''}>
      <div class="ico">${e.party ? '🎂' : ph((e.r && KIND_PH[e.r.kind]) || TCATS[k][1])}</div><div class="body"><div class="t">${esc(e.label.replace(/^\S+\s/, (m) => (/[\u{1F300}-\u{1FAFF}\u2600-\u27BF]/u.test(m) ? '' : m)))}</div>
      <div class="s tcl">${TCATS[k][0]}</div>
      <div class="s">${miniPets([e.pet])}<b>${esc(e.pet.name)}</b> · ${e.party ? 'data especial' : e.done ? 'registrado' : 'lembrete'}</div></div></div>`; }).join('')}</div>` : '<p class="muted">Nada neste dia.</p>') : '<p class="muted small">Toque num dia para ver o que tem nele.</p>'}`;
  const shift = (n) => { const d = new Date(y, mo - 1 + n, 1); calState.month = `${d.getFullYear()}-${pad(d.getMonth() + 1)}`; calState.day = ''; renderCalendar(box); };
  $('#cPrev').onclick = () => shift(-1); $('#cNext').onclick = () => shift(1);
  box.querySelectorAll('[data-cday]').forEach((b) => (b.onclick = () => { calState.day = b.dataset.cday; renderCalendar(box); }));
  box.querySelectorAll('[data-cpet]').forEach((b) => (b.onclick = () => { calState.pet = b.dataset.cpet; renderCalendar(box); }));
  bindItems(box);
  if (state.pets.length) fab(() => pickPet((pid) => openRecordForm({ type: 'evento', petId: pid, date: sel || today() })), 'Novo compromisso');
}

/* ================= Emergência ================= */
const TOX_FOODS = [
  ['Chocolate e cacau', 'cães e gatos; quanto mais amargo, pior'], ['Café, chá preto e energéticos', 'cafeína'], ['Uva e uva-passa', 'cães: podem causar insuficiência renal'],
  ['Cebola, alho, cebolinha e alho-poró', 'crus, cozidos ou em pó (inclusive em temperos e papinhas)'], ['Xilitol', 'adoçante de chicletes, balas, bolos diet e pasta de dente humana'],
  ['Bebida alcoólica', ''], ['Massa crua com fermento', ''], ['Macadâmia', 'cães'], ['Abacate', 'caroço e casca; risco também de engasgo'],
  ['Ossos cozidos', 'podem lascar e perfurar'], ['Leite e derivados', 'gatos e cães adultos: diarreia'], ['Sal em excesso e salgadinhos', ''], ['Comida muito gordurosa', 'pode causar pancreatite'],
];
const TOX_PRODUCTS = [
  ['Paracetamol', 'muito tóxico para gatos, mesmo em dose pequena'], ['Ibuprofeno, diclofenaco, nimesulida e aspirina', 'nunca dar remédio de gente sem o vet mandar'],
  ['Antipulgas de cachorro com permetrina', 'NUNCA usar em gato. Evite que o gato lamba o cachorro logo depois da aplicação'],
  ['Óleos essenciais (melaleuca, eucalipto, citronela…)', 'gatos são muito sensíveis, inclusive em difusor'], ['Água sanitária, desinfetante com fenol/creolina, naftalina', ''],
  ['Veneno de rato e inseticidas', 'leve a embalagem ao veterinário'], ['Cigarro e nicotina', ''],
];
const TOX_PLANTS = [
  ['Lírios (todos os tipos de Lilium e o lírio-de-um-dia)', 'GATOS: até o pólen e a água do vaso podem causar falência dos rins'], ['Comigo-ninguém-pode', ''], ['Copo-de-leite', ''],
  ['Costela-de-adão', ''], ['Jiboia', ''], ['Antúrio', ''], ['Lírio-da-paz', 'irrita boca e garganta'], ['Espada-de-são-jorge', ''], ['Azaleia', ''],
  ['Espirradeira (oleandro)', 'muito tóxica para o coração'], ['Cica / sagu-de-jardim', 'muito tóxica para o fígado'], ['Babosa (aloe)', ''], ['Bulbos de tulipa e narciso', ''],
  ['Hortênsia', ''], ['Bico-de-papagaio', 'irritação leve'], ['Aspargo-samambaia', ''],
];
/* Listas por espécie (aparecem conforme os animais do tutor) */
const TOX_BIRDS = [
  ['Abacate', 'muito tóxico para aves, mesmo pouco'], ['Chocolate, café e cafeína', ''], ['Sal e salgadinhos', ''], ['Bebida alcoólica', ''],
  ['Fumaça de panela antiaderente (teflon) superaquecida', 'pode matar em minutos: mantenha a ave longe da cozinha'],
  ['Aerossóis, velas perfumadas, cigarro e produtos de limpeza com cheiro forte', 'o pulmão das aves é muito sensível'],
  ['Caroços e sementes de maçã, pera, cereja e pêssego', ''], ['Chumbo e zinco', 'tintas velhas, gaiolas enferrujadas, bijuterias e brinquedos de metal'],
];
const TOX_SMALL = [
  ['Antibiótico ou remédio de outro animal', 'vários antibióticos comuns (amoxicilina, por exemplo) podem matar coelhos e roedores. Só o que o vet de exóticos receitar'],
  ['Antipulgas com fipronil', 'não use em coelhos'], ['Chocolate, doces, pão e biscoito', ''], ['Cebola, alho e alho-poró', ''], ['Abacate', ''],
  ['Folhas e brotos de batata e de tomate', ''], ['Feijão cru', ''], ['Ruibarbo', ''],
  ['Alface americana em excesso', 'causa diarreia; prefira folhas escuras'], ['Fios elétricos', 'eles roem: proteja os fios'],
];
const TOX_REPT = [
  ['Vaga-lume', 'muito tóxico para lagartos (como o dragão-barbudo)'], ['Insetos pegos na rua', 'podem ter veneno ou inseticida'], ['Abacate', ''], ['Ruibarbo', ''],
  ['Ivermectina', 'pode matar tartarugas e jabutis'], ['Remédio de outro animal', 'só com receita do vet de répteis'],
];
const TOX_FISH = [
  ['Aerossóis, inseticidas e perfumes perto do aquário', ''], ['Sabão, detergente e água sanitária', 'nunca lave nada do aquário com eles'],
  ['Água da torneira sem anticloro', ''], ['Comida em excesso', 'a sobra apodrece e vira amônia'], ['Remédio de aquário em dose errada', 'siga a bula e tire o carvão do filtro só se ela pedir'],
  ['Objetos de metal e enfeites não próprios para aquário', ''],
];
function emergSignsHTML() {
  const L = ['Dificuldade para respirar ou desmaio', 'Convulsão ou fraqueza muito forte', 'Sangramento que não para, queda, atropelamento ou mordida', 'Comeu algo tóxico (veja as listas abaixo)'];
  if (hasSp('Gato', 'Cachorro')) L.push('Vômitos ou diarreia que não param, ou com sangue', 'Olho machucado, muito vermelho ou fechado');
  if (hasSp('Gato')) L.push('Gato respirando pela boca', '<b>Gato fazendo força na caixa de areia sem sair xixi</b> (principalmente machos)', 'Gato mais de 24 h sem comer');
  if (hasSp('Cachorro')) L.push('Barriga inchada e dura, com tentativa de vomitar sem sair nada (cães)');
  if (onlySp('Coelho')) L.push('<b>Coelho sem comer ou sem fazer cocô por mais de 12 horas</b>', 'Coelho com a cabeça torta ou andando em círculos');
  if (onlySp('Roedor')) L.push('Roedor sem comer, muito parado ou com o bumbum molhado (diarreia)');
  if (onlySp('Ave')) L.push('<b>Ave no fundo da gaiola</b>, de penas arrepiadas ou balançando a cauda ao respirar', 'Ave sangrando (pena quebrada sangra muito)');
  if (onlySp('Réptil') || onlySp('Tartaruga')) L.push('Réptil respirando de boca aberta ou com bolhas no nariz', 'Olhos inchados ou fechados, ou casco mole ou rachado');
  if (onlySp('Peixe')) L.push('Peixes respirando na superfície ou boiando de lado: teste e troque parte da água já');
  return `<div class="card"><ul class="tight">${L.map((x) => `<li>${x}</li>`).join('')}</ul></div>`;
}
function emergToxGroups() {
  const g = [];
  if (hasSp('Gato', 'Cachorro')) g.push(['🍫 Alimentos (cães e gatos)', TOX_FOODS], ['💊 Remédios e produtos (cães e gatos)', TOX_PRODUCTS], ['🪴 Plantas (cães e gatos)', TOX_PLANTS]);
  if (onlySp('Ave')) g.push(['🐦 Para aves', TOX_BIRDS]);
  if (onlySp('Coelho') || onlySp('Roedor')) g.push(['🐰 Para coelhos e roedores', TOX_SMALL]);
  if (onlySp('Réptil') || onlySp('Tartaruga')) g.push(['🦎 Para répteis e tartarugas', TOX_REPT]);
  if (onlySp('Peixe')) g.push(['🐟 Para peixes', TOX_FISH]);
  if (!g.length) g.push(['🍫 Alimentos', TOX_FOODS], ['💊 Remédios e produtos', TOX_PRODUCTS], ['🪴 Plantas', TOX_PLANTS]);
  return g;
}
function renderEmergencia() {
  setChrome('Emergência', 'home');
  const cs = state.contacts.filter((c) => c.phone && (c.kind === 'Clínica 24h' || c.kind === 'Veterinário'))
    .sort((a, b) => (a.kind === 'Clínica 24h' ? -1 : 1) - (b.kind === 'Clínica 24h' ? -1 : 1));
  const petVets = state.pets.filter((p) => p.vetPhone && !cs.some((c) => digits(c.phone) === digits(p.vetPhone)));
  const tox = (title, l) => `<details class="card tox"><summary>${title} <span class="badge">${l.length}</span></summary><ul>${l.map(([n, d]) => `<li data-tx="${esc((n + ' ' + d).toLowerCase())}"><b>${esc(n)}</b>${d ? ` · <span class="muted">${esc(d)}</span>` : ''}</li>`).join('')}</ul></details>`;
  view.innerHTML = `<div class="card emerg"><b>Em emergência, ligue antes de sair</b> para a clínica saber que você está chegando.</div>
    <h2>📞 Ligar agora</h2>
    <div class="list">${cs.map((c) => `<div class="item"><div class="ico c3">${ph(CONTACT_PH[c.kind] || 'address-book')}</div><div class="body"><div class="t">${esc(c.name)}</div>
      <div class="s">${esc([c.kind, c.hours, c.address].filter(Boolean).join(' · '))}</div>
      <div class="row" style="margin-top:8px"><a class="btn sm danger" href="tel:${digits(c.phone)}">📞 Ligar</a><a class="btn sm" href="https://wa.me/${waNumber(c.phone)}" target="_blank" rel="noopener">💬 WhatsApp</a>
      ${c.address ? `<a class="btn sm" href="https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(c.address)}" target="_blank" rel="noopener">🧭 Ir até lá</a>` : ''}</div></div></div>`).join('')}
    ${petVets.map((p) => `<div class="item"><div class="ico">🩺</div><div class="body"><div class="t">${esc(p.vet || 'Veterinário')} (de ${esc(p.name)})</div>
      <div class="row" style="margin-top:8px"><a class="btn sm danger" href="tel:${digits(p.vetPhone)}">📞 Ligar</a></div></div></div>`).join('')}
    <div class="item"><div class="ico">☎️</div><div class="body"><div class="t">Disque-Intoxicação (Anvisa) · 0800 722 6001</div>
      <div class="s">Ligação grátis, 24 h. Encaminha para o centro de informação toxicológica (CIATox) da sua região. Para o seu pet, ligue também para o veterinário.</div>
      <div class="row" style="margin-top:8px"><a class="btn sm" href="tel:08007226001">📞 Ligar</a></div></div></div></div>
    ${!cs.some((c) => c.kind === 'Clínica 24h') ? `<div class="row" style="margin-top:8px"><button class="btn sm primary" id="eAdd">+ Cadastrar minha clínica 24h</button></div>` : ''}
    <div class="row" style="margin-top:8px"><a class="btn" href="https://www.google.com/maps/search/cl%C3%ADnica+veterin%C3%A1ria+24+horas" target="_blank" rel="noopener">🔎 Clínica 24h perto de mim</a>${knownSpecies().some((x) => !['Gato', 'Cachorro'].includes(x)) ? `<a class="btn" href="https://www.google.com/maps/search/veterin%C3%A1rio+de+animais+ex%C3%B3ticos" target="_blank" rel="noopener">🔎 Vet de exóticos perto de mim</a>` : ''}</div>

    <h2>🚑 Vá ao veterinário já se…</h2>
    ${emergSignsHTML()}
    <h2>🧯 Enquanto isso</h2>
    <div class="card"><ul class="tight">
      <li><b>Não provoque vômito</b> sem orientação do veterinário</li>
      <li>Não dê remédio de gente</li>
      <li>Leve a embalagem do que ele comeu ou do produto</li>
      <li>Transporte em caixa de transporte ou enrolado numa toalha, com calma${onlySp('Ave') || onlySp('Réptil') || onlySp('Tartaruga') || onlySp('Coelho') ? '. Aves, répteis e coelhos precisam ficar aquecidos no caminho' : ''}</li>
      <li>Use o botão ${ph('stethoscope', 'inl')} <b>Vou ao vet</b> na tela do pet para mostrar o histórico</li></ul></div>

    <h2>☠️ Tóxicos para os seus pets</h2>
    <input type="search" id="txs" placeholder="Procurar (ex: chocolate, abacate, remédio)" class="search">
    ${emergToxGroups().map(([t, l]) => tox(t, l)).join('')}
    <p class="muted small">Lista de referência, não substitui o veterinário. Se tiver dúvida se algo é tóxico, ligue para ele.</p>`;
  const ea = $('#eAdd'); if (ea) ea.onclick = () => { openContactForm(); setTimeout(() => { const k = $('#f_kind'); if (k) k.value = 'Clínica 24h'; const h = $('#f_hours'); if (h) h.value = '24 horas'; }, 0); };
  $('#txs').oninput = (e) => {
    const q = e.target.value.trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
    view.querySelectorAll('details.tox').forEach((d) => {
      let any = false;
      d.querySelectorAll('li').forEach((li) => { const ok = !q || li.dataset.tx.normalize('NFD').replace(/[̀-ͯ]/g, '').includes(q); li.hidden = !ok; any ||= ok; });
      d.open = !!q && any; d.hidden = !!q && !any;
    });
  };
}

/* ================= Vou ao vet ================= */
function renderVet(id) {
  const p = petById(id);
  setChrome('Vou ao vet', 'pet/' + id);
  const ws = recsOf(id, 'peso').filter((r) => r.kg);
  const meds = recsOf(id, 'remedio').filter((r) => medActiveOn(r, today()));
  const cond = recsOf(id, 'saude').filter((r) => r.kind === 'Doença' || r.kind === 'Alergia');
  const from6 = addDays(today(), -180);
  const health = recsOf(id, 'saude').filter((r) => r.date >= from6 && !(r.kind === 'Doença' || r.kind === 'Alergia'));
  const w14 = diarioWeek(id, 14);
  const abn = w14.list.filter((r) => diarioTitle(r) !== 'Tudo normal ✓' && !/^Tudo normal/.test(diarioTitle(r))).sort((a, b) => b.date.localeCompare(a.date));
  const vac = recsOf(id, 'vacina');
  const lastBy = (kind) => recsOf(id, 'cuidado').find((r) => r.kind === kind);
  const food = recsOf(id, 'alimentacao')[0];
  const al = smartAlerts(id);
  const castr = p.neutered ? 'castrado(a)' : p.neutered === false ? 'não castrado(a)' : '';
  const L = [];
  L.push(`🩺 Resumo para a consulta · ${p.name} · ${fmtD(today())}`);
  L.push([p.species, p.breed, p.sex, p.birth && age(p.birth), castr].filter(Boolean).join(' · '));
  if (ws[0]) L.push(`Peso: ${wTxt(ws[0].kg, petById(id))} em ${fmtD(ws[0].date)}${ws[1] ? ` (antes: ${wTxt(ws[1].kg, petById(id))} em ${fmtD(ws[1].date)})` : ''}`);
  if (al.length) L.push('', '⚠️ Atenção:', ...al.map((a) => '• ' + a.text));
  const sec = [];
  sec.push(['📓 Diário dos últimos 14 dias', w14.n ? [
    [w14.vomit && `${w14.vomit} vômito(s)`, w14.loose && `${w14.loose}x cocô mole/diarreia`, w14.lowEat && `${w14.lowEat} dia(s) comendo pouco ou nada`, w14.noPee && `${w14.noPee}x sem xixi`, w14.blood && `${w14.blood}x com sangue`, w14.water && `${w14.water}x bebendo muito`, w14.sad && `${w14.sad}x quieto/triste`].filter(Boolean).join(', ') || 'Sem alterações anotadas',
    ...abn.slice(0, 12).map((r) => `${fmtD(r.date)}${r.time ? ' ' + r.time : ''}: ${diarioTitle(r)}${r.notes ? ' (' + r.notes + ')' : ''}`)] : ['Nada anotado no diário']]);
  sec.push(['💊 Remédios em uso', meds.length ? meds.map((r) => { const a = adherence(r); return `${r.name}${r.dose ? ' · ' + r.dose : ''}${r.freq ? ' · ' + r.freq : ''} · desde ${fmtD(r.date)}${a.tot ? ` · tomou ${a.ok} de ${a.tot} doses nos últimos 7 dias` : ''}`; }) : ['Nenhum']]);
  if (cond.length) sec.push(['🤧 Doenças e alergias', cond.map((r) => `${r.kind}: ${r.name}${r.notes ? ' (' + r.notes + ')' : ''}`)]);
  sec.push(['🩺 Consultas, exames e sintomas (6 meses)', health.length ? health.map((r) => `${fmtD(r.date)} · ${r.kind}: ${r.name}${r.vet ? ' · ' + r.vet : ''}${r.notes ? ' (' + r.notes + ')' : ''}`) : ['Nenhum registro']]);
  const vacLines = []; const seen = new Set();
  for (const r of vac) { const k = (r.name || '').toLowerCase(); if (seen.has(k)) continue; seen.add(k); vacLines.push(`${r.name}: última em ${fmtD(r.date)}${r.nextDate ? `, próxima ${fmtD(r.nextDate)}${r.nextDate < today() ? ' (ATRASADA)' : ''}` : ''}`); }
  sec.push(['💉 Vacinas', vacLines.length ? vacLines : ['Nenhuma registrada']]);
  const vm = lastBy('Vermífugo'), ap = lastBy('Antipulgas / carrapatos');
  sec.push(['🪱 Vermífugo e antipulgas', [vm ? `Vermífugo: ${fmtD(vm.date)}${vm.name ? ' (' + vm.name + ')' : ''}` : 'Vermífugo: sem registro', ap ? `Antipulgas: ${fmtD(ap.date)}${ap.name ? ' (' + ap.name + ')' : ''}` : 'Antipulgas: sem registro']]);
  if (planLine(p)) sec.push(['🪪 Plano de saúde', [planLine(p)]]);
  if (food) sec.push(['🥣 Alimentação', [[food.brand, food.flavor, food.kind, food.amount].filter(Boolean).join(' · ')]]);
  const qs = p.vetQuestions || '';
  view.innerHTML = `<div class="carteira">
    <div class="ch"><div class="ct-title">🩺 Resumo para a consulta</div><div class="small">${esc(p.name)} · ${fmtD(today())}</div></div>
    <div class="cp">${avatarHTML(p, 'lg')}<div><h2>${esc(p.name)}</h2><div class="small muted">${esc(L[1])}</div>${ws[0] ? `<div class="small">${esc(L[2])}</div>` : ''}</div></div>
    ${al.length ? `<h3>⚠️ Atenção</h3><ul class="tight">${al.map((a) => `<li>${esc(a.text)}</li>`).join('')}</ul>` : ''}
    ${sec.map(([t, ls]) => `<h3>${t}</h3><ul class="tight">${ls.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`).join('')}
    <h3>❓ Perguntas para o veterinário</h3>
    <div style="padding:0 18px"><textarea id="vq" rows="4" placeholder="Anote aqui o que quer perguntar na consulta" style="width:100%">${esc(qs)}</textarea><div class="printonly" style="white-space:pre-line">${esc(qs)}</div></div>
  </div>
  <div class="quick noprint" style="margin-top:14px"><button class="btn primary" id="vShare">📤 Enviar resumo</button><button class="btn" id="vPrint">📄 PDF / imprimir</button>
    <button class="btn" id="vEvent">📅 Marcar consulta</button><button class="btn" id="vAfter">📝 Registrar a consulta</button></div>
  <p class="muted small noprint">Mostre esta tela na consulta ou envie pelo WhatsApp. Depois, registre o que o veterinário disse em "Registrar a consulta".</p>`;
  let t; $('#vq').oninput = (e) => { clearTimeout(t); t = setTimeout(async () => { p.vetQuestions = e.target.value; await save(); }, 600); };
  const text = () => {
    const out = [...L];
    for (const [ti, ls] of sec) out.push('', ti, ...ls.map((x) => '• ' + x));
    if ((p.vetQuestions || '').trim()) out.push('', '❓ Perguntas', p.vetQuestions.trim());
    return out.join('\n');
  };
  $('#vShare').onclick = async () => {
    const tx = text();
    try { if (navigator.share) { await navigator.share({ title: 'Resumo ' + p.name, text: tx }); return; } } catch (e) { if (e.name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(tx); toast('Resumo copiado. É só colar no WhatsApp'); } catch { window.open('https://wa.me/?text=' + encodeURIComponent(tx), '_blank'); }
  };
  $('#vPrint').onclick = () => { const o = document.title; document.title = `Resumo vet ${p.name} ${today()}`; window.print(); setTimeout(() => (document.title = o), 1000); };
  $('#vEvent').onclick = () => openRecordForm({ type: 'evento', petId: id, name: 'Consulta veterinária' });
  $('#vAfter').onclick = () => openRecordForm({ type: 'saude', petId: id, kind: 'Consulta', name: 'Consulta', date: today(), vet: p.vet || null });
}

/* ================= Cartaz de pet perdido ================= */
function lostWaLink(p, phone) {
  const d = digits(phone); if (d.length < 10) return '';
  const msg = `Olá! Vi o cartaz e acho que encontrei ${p.sex === 'Fêmea' ? 'a' : 'o'} ${p.name}.`;
  return `https://wa.me/${waNumber(phone)}?text=${encodeURIComponent(msg)}`;
}
function qrMatrix(text) {
  const q = qrcode(0, 'M'); q.addData(text); q.make();
  const n = q.getModuleCount(); return { n, dark: (r, c) => q.isDark(r, c) };
}
async function lostCanvas(p, L) {
  const W = 1240, H = 1754, c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d');
  const font = (w, sz) => (g.font = `${w} ${sz}px Nunito, system-ui, sans-serif`);
  const center = (t, y) => { g.textAlign = 'center'; g.fillText(t, W / 2, y); g.textAlign = 'left'; };
  const wrap = (t, x, y, maxW, lh, maxLines = 3) => {
    const words = String(t).split(/\s+/); let line = '', n = 0;
    for (const w of words) { const test = line ? line + ' ' + w : w; if (g.measureText(test).width > maxW && line) { g.fillText(line, x, y); y += lh; line = w; if (++n >= maxLines - 1) { } } else line = test; }
    if (line) { g.fillText(line, x, y); y += lh; } return y;
  };
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, W, H);
  g.fillStyle = '#d62f4b'; g.fillRect(0, 0, W, 230);
  g.fillStyle = '#ffffff'; font(900, 120); center('PROCURA-SE', 150);
  const fem = p.sex === 'Fêmea';
  const spW = { Gato: fem ? 'GATA' : 'GATO', Cachorro: fem ? 'CACHORRA' : 'CACHORRO', Coelho: fem ? 'COELHA' : 'COELHO', Ave: 'AVE', Tartaruga: 'TARTARUGA', Roedor: 'PET', Réptil: 'PET', Peixe: 'PET', Outro: 'PET' }[p.species]
    || String(p.species || 'PET').toUpperCase();
  const femW = ['AVE', 'TARTARUGA'].includes(spW) || fem;
  font(700, 42); center(`${spW} PERDID${femW ? 'A' : 'O'}`, 205);
  // foto
  const ph = { x: 120, y: 270, w: 1000, h: 760 };
  g.fillStyle = '#f3e6ea'; g.beginPath(); g.roundRect(ph.x, ph.y, ph.w, ph.h, 30); g.fill();
  const src = L.photo || p.photo;
  if (src) {
    const img = new Image(); img.src = src; await img.decode().catch(() => {});
    if (img.width) { g.save(); g.beginPath(); g.roundRect(ph.x, ph.y, ph.w, ph.h, 30); g.clip(); const k = Math.max(ph.w / img.width, ph.h / img.height);
      g.drawImage(img, ph.x + (ph.w - img.width * k) / 2, ph.y + (ph.h - img.height * k) / 2, img.width * k, img.height * k); g.restore(); }
  } else { font(400, 300); center(petIcon(p), ph.y + 500); }
  let y = ph.y + ph.h + 110;
  g.fillStyle = '#2b1b24'; font(900, 110); center(p.name.toUpperCase(), y); y += 70;
  g.fillStyle = '#4a3a43'; font(600, 40);
  const desc = [p.species, p.breed, p.sex, p.color, p.birth && age(p.birth)].filter(Boolean).join(' · ');
  center(desc, y); y += 60;
  font(500, 36);
  if (L.details) { g.textAlign = 'center'; const words = L.details; g.textAlign = 'left';
    const lines = []; let line = ''; for (const w of words.split(/\s+/)) { const t = line ? line + ' ' + w : w; if (g.measureText(t).width > 1000 && line) { lines.push(line); line = w; } else line = t; } if (line) lines.push(line);
    lines.slice(0, 3).forEach((ln) => { center(ln, y); y += 48; }); y += 10; }
  if (L.place || L.date) { g.fillStyle = '#d62f4b'; font(800, 38); center(`Visto por último${L.place ? ' em ' + L.place : ''}${L.date ? ' · ' + fmtD(L.date) : ''}`, y); y += 60; }
  if (L.reward) { g.fillStyle = '#2b1b24'; font(900, 46); center('RECOMPENSA' + (L.reward.trim() && !/^sim$/i.test(L.reward.trim()) ? ': ' + L.reward : ''), y); y += 60; }
  // rodapé com contato + QR
  const fy = H - 330;
  g.fillStyle = '#ffe5ec'; g.fillRect(0, fy, W, 330);
  g.fillStyle = '#2b1b24'; font(800, 44); g.fillText('Se encontrar, me avise:', 80, fy + 90);
  font(900, 84); g.fillText(L.phone || '', 80, fy + 190);
  font(600, 30); g.fillStyle = '#6b2f4e'; g.fillText('Ligue ou chame no WhatsApp. Aponte a', 80, fy + 250); g.fillText('câmera para o código ao lado →', 80, fy + 290);
  const link = lostWaLink(p, L.phone);
  if (link) {
    const { n, dark } = qrMatrix(link); const size = 270, cell = size / (n + 8), qx = W - size - 60, qy = fy + 30;
    g.fillStyle = '#fff'; g.fillRect(qx, qy, size, size); g.fillStyle = '#000';
    for (let r = 0; r < n; r++) for (let cc = 0; cc < n; cc++) if (dark(r, cc)) g.fillRect(qx + (cc + 4) * cell, qy + (r + 4) * cell, Math.ceil(cell), Math.ceil(cell));
  }
  return c;
}
function renderPerdido(id) {
  const p = petById(id);
  setChrome('Pet perdido', 'pet/' + id);
  const L = p.lost || (p.lost = {});
  if (!L.details) L.details = [p.neutered ? 'castrad' + (p.sex === 'Fêmea' ? 'a' : 'o') : '', p.chip ? 'tem microchip' : ''].filter(Boolean).join(', ');
  view.innerHTML = `<p class="muted small noprint">Preencha e gere o cartaz para imprimir ou mandar nos grupos do bairro. O código QR abre o WhatsApp com o seu número.</p>
    <div class="card noprint stack">
      ${!p.photo ? `<p class="small" style="margin:0">⚠️ ${esc(p.name)} ainda não tem foto. Coloque uma em <b>Editar</b> na tela do pet, ou escolha aqui:</p>` : ''}
      <label class="btn sm">📷 ${p.photo ? 'Usar outra foto no cartaz' : 'Escolher foto'}<input type="file" accept="image/*" id="lPhoto" hidden></label>
      ${fieldHTML({ k: 'place', label: 'Visto pela última vez em (bairro, rua)', t: 'text', ph: 'ex: Rua das Flores, Vila Nova' }, L.place)}
      <div class="field-row">${fieldHTML({ k: 'date', label: 'Data', t: 'date' }, L.date || today())}${fieldHTML({ k: 'phone', label: 'Telefone / WhatsApp', t: 'tel', ph: '(11) 91234-5678' }, L.phone || state.settings.ownerPhone)}</div>
      ${fieldHTML({ k: 'details', label: 'Características (cor, coleira, jeito)', t: 'textarea' }, L.details)}
      ${fieldHTML({ k: 'reward', label: 'Recompensa (opcional)', t: 'text', ph: 'ex: Sim, ou R$ 200' }, L.reward)}
      <button class="btn primary" id="lMake">🖼️ Gerar cartaz</button>
    </div>
    <div id="lOut"></div>`;
  let photo = null;
  $('#lPhoto').onchange = async (e) => { const f = e.target.files[0]; if (!f) return; photo = await resizeImage(f, 1400, 0.85); toast('Foto escolhida'); };
  $('#lMake').onclick = async () => {
    for (const k of ['place', 'date', 'phone', 'details', 'reward']) L[k] = ($('#f_' + k)?.value || '').trim();
    if (digits(L.phone).length < 10) { toast('Coloque o telefone com DDD'); return; }
    state.settings.ownerPhone = L.phone; await save();
    await document.fonts?.ready;
    const c = await lostCanvas(p, { ...L, photo });
    const url = c.toDataURL('image/jpeg', 0.9);
    $('#lOut').innerHTML = `<img src="${url}" class="poster" alt="Cartaz">
      <div class="quick noprint" style="margin-top:12px"><button class="btn primary" id="lShare">📤 Compartilhar</button><button class="btn" id="lPrint">🖨️ Imprimir / PDF</button></div>
      <p class="muted small noprint">Dica: além do cartaz, avise o microchip/clínica, os grupos de WhatsApp e Facebook do bairro e os pet shops por perto.</p>`;
    const name = `procura-se-${p.name.toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '-')}.jpg`;
    $('#lShare').onclick = async () => {
      const blob = await (await fetch(url)).blob(); const file = new File([blob], name, { type: 'image/jpeg' });
      try { if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file], title: 'Procura-se ' + p.name }); return; } } catch (e) { if (e.name === 'AbortError') return; }
      download(name, blob);
    };
    $('#lPrint').onclick = () => { document.body.classList.add('print-poster'); window.print(); setTimeout(() => document.body.classList.remove('print-poster'), 1000); };
    $('#lOut').scrollIntoView({ behavior: 'smooth' });
  };
}

/* ================= Rotas ================= */
const EXTRA_ROUTES = {
  emergencia: () => renderEmergencia(),
  rotina: () => renderRotina(),
  vet: (id) => (petById(id) ? renderVet(id) : false),
  perdido: (id) => (petById(id) ? renderPerdido(id) : false),
};

/* Parcelas em todo registro que tem custo (a 1ª parcela cai no mês do registro) */
for (const [k, T] of Object.entries(TYPES)) {
  if (k === 'despesa' || T.fields.some((f) => f.k === 'installments')) continue;
  const i = T.fields.findIndex((f) => f.k === 'cost');
  if (i < 0) continue;
  T.fields[i] = { ...T.fields[i], half: true };
  T.fields.splice(i + 1, 0, { k: 'installments', label: 'Parcelas (1 = à vista)', t: 'number', step: '1', ph: '1', half: true });
}

/* Estoque ligado a remédios e antipulgas: desconta a cada dose dada / aplicação registrada */
function stockForMed(name) {
  const n = (name || '').trim().toLowerCase();
  return state.stock.filter((it) => it.linkMed && it.linkMed.trim().toLowerCase() === n);
}
function stockAdjust(it, delta) {
  const st = stockStatus(it);
  it.qty = Math.max(0, Math.round((st.left + delta) * 100) / 100); it.updated = today(); it.edited = Date.now();
}
// desconta do estoque ao registrar um cuidado; ao excluir (ou trocar o tipo) devolve o que foi descontado
function stockAfterRecord(r) {
  if (r.type !== 'cuidado') return;
  const used = [];
  for (const it of state.stock.filter((x) => x.linkCare && x.linkCare === r.kind)) { const q = Number(it.perUse) || 1; stockAdjust(it, -q); used.push([it.id, q]); }
  if (used.length) r.stockUsed = used; else delete r.stockUsed;
}
function stockUndoRecord(r) {
  for (const [id, q] of r.stockUsed || []) { const it = state.stock.find((x) => x.id === id); if (it) stockAdjust(it, Number(q) || 0); }
  delete r.stockUsed;
}
{
  const orig = setDose;
  // eslint-disable-next-line no-global-assign
  setDose = async function (rid, key, val) {
    const r = state.records.find((x) => x.id === rid);
    if (r) {
      const before = r.doses?.[key], wasGiven = before && before !== 'skip', nowGiven = val && val !== 'skip';
      if (wasGiven !== nowGiven) for (const it of stockForMed(r.name)) {
        stockAdjust(it, (nowGiven ? -1 : 1) * (Number(it.perUse) || 1));
        const st = stockStatus(it);
        if (nowGiven && st.low) setTimeout(() => toast(`💊 ${r.name}: ${st.out ? 'acabou' : 'restam ' + st.leftLabel}. Hora de comprar`), 900);
      }
    }
    return orig(rid, key, val);
  };
}

/* ================= Busca geral ================= */
const normTxt = (s) => String(s ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
const SKIP_KEYS = new Set(['id', 'petId', 'created', 'groupId', 'fileId', 'fileIds', 'doses', 'photo', 'stockId', 'times']);
function objText(o) {
  return Object.entries(o || {}).filter(([k, v]) => !SKIP_KEYS.has(k) && (typeof v === 'string' || typeof v === 'number'))
    .map(([, v]) => (typeof v === 'string' && (v.startsWith('data:') || v.length > 2000) ? '' : String(v))).join(' ');
}
function searchAll(q) {
  const words = normTxt(q).split(/\s+/).filter(Boolean);
  if (!words.length) return null;
  const hit = (txt) => { const t = normTxt(txt); return words.every((w) => t.includes(w)); };
  const pets = state.pets.filter((p) => hit(objText(p) + ' ' + (p.nick || '')));
  const recs = state.records.filter((r) => TYPES[r.type]).filter((r) => {
    const p = petById(r.petId);
    let extra = '';
    try { extra = TYPES[r.type].label + ' ' + TYPES[r.type].title(r) + ' ' + (r.cost ? finCategory(r) : ''); } catch { /* registro incompleto */ }
    return hit(objText(r) + ' ' + extra + ' ' + (p ? p.name : 'geral casa') + ' ' + (r.date ? fmtD(r.date) : ''));
  }).sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  const stock = state.stock.filter((it) => hit(objText(it) + ' ' + stockTitle(it)));
  const contacts = state.contacts.filter((c) => hit(objText(c)));
  const house = houseList().filter((t) => hit(objText(t)));
  return { pets, recs, stock, contacts, house, total: pets.length + recs.length + stock.length + contacts.length + house.length };
}
function searchResultsHTML(q) {
  const res = searchAll(q);
  if (!res) return `<p class="muted">Digite um nome, remédio, marca, loja, vacina, veterinário… Busca em pets, registros, estoque, contatos e rotina.</p>`;
  if (!res.total) return `<div class="empty"><div class="big">🔍</div><p>Nada encontrado para "${esc(q)}".</p></div>`;
  let h = `<p class="muted small">${res.total} resultado(s)</p>`;
  if (res.pets.length) h += `<h2>Pets</h2><div class="list">${res.pets.map((p) => `<div class="item" data-pet="${p.id}">${avatarHTML(p)}
    <div class="body"><div class="t">${esc(p.name)}</div><div class="s">${esc([p.breed || p.species, age(p.birth)].filter(Boolean).join(' · '))}</div></div></div>`).join('')}</div>`;
  if (res.recs.length) {
    const shown = res.recs.slice(0, 80);
    h += `<h2>Registros <span class="badge">${res.recs.length}</span></h2><div class="list">${shown.map((r) => {
      const p = petById(r.petId); let t = '';
      try { t = TYPES[r.type].title(r); } catch { t = TYPES[r.type].label; }
      return `<div class="item" data-rec="${r.id}">${icoHTML(r)}<div class="body"><div class="t">${esc(t)}</div>
        <div class="s">${p ? `<b>${esc(p.name)}</b> · ` : ''}${esc(TYPES[r.type].label)}${r.date ? ' · ' + fmtD(r.date) : ''}${r.brand ? ' · ' + esc(r.brand) : ''}${r.shop ? ' · ' + esc(r.shop) : ''}</div></div>
        ${Number(r.cost) > 0 ? `<div class="right"><b>${money(r.cost)}</b></div>` : ''}</div>`;
    }).join('')}</div>${res.recs.length > shown.length ? `<p class="muted small">Mostrando os ${shown.length} mais recentes. Digite mais palavras para refinar.</p>` : ''}`;
  }
  if (res.stock.length) h += `<h2>Estoque</h2><div class="list">${res.stock.map(stockItemHTML).join('')}</div>`;
  if (res.contacts.length) h += `<h2>Contatos</h2><div class="list">${res.contacts.map((c) => `<div class="item" data-scontact="${c.id}"><div class="ico c3">📇</div>
    <div class="body"><div class="t">${esc(c.name)}</div><div class="s">${esc([c.kind, c.phone].filter(Boolean).join(' · '))}</div></div></div>`).join('')}</div>`;
  if (res.house.length) h += `<h2>Rotina da casa</h2><div class="list">${res.house.map(houseItem).join('')}</div>`;
  return h;
}
function renderBusca(q0 = '') {
  setChrome('Buscar', 'home');
  const q = decodeURIComponent(q0 || '');
  view.innerHTML = `<div class="search-box"><input type="search" id="sQ" placeholder="Buscar em tudo (ex.: Suprema, vermífugo, Petz)" value="${esc(q)}" autocomplete="off"></div>
    <div id="sRes"></div>`;
  const inp = $('#sQ'), out = $('#sRes');
  const paint = () => {
    out.innerHTML = searchResultsHTML(inp.value);
    out.querySelectorAll('[data-pet]').forEach((b) => (b.onclick = () => go('pet/' + b.dataset.pet)));
    out.querySelectorAll('[data-scontact]').forEach((el) => (el.onclick = () => openContactForm(state.contacts.find((c) => c.id === el.dataset.scontact))));
    bindItems(out); bindStock(out); bindHouse(out);
    history.replaceState(null, '', '#busca/' + encodeURIComponent(inp.value));
  };
  let tm; inp.oninput = () => { clearTimeout(tm); tm = setTimeout(paint, 180); };
  paint();
  setTimeout(() => inp.focus(), 50);
}

/* ================= Resumo do mês ================= */
const monthLabel = (ym) => { const [y, m] = ym.split('-').map(Number); const s = new Date(y, m - 1, 1).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' }); return s[0].toUpperCase() + s.slice(1); };
const shiftMonth = (ym, n) => addMonthsTo(ym + '-01', n).slice(0, 7);
function costBase() {
  return state.records.filter((r) => Number(r.cost) > 0 && r.date && (petById(r.petId) || (r.type === 'despesa' && !r.petId))).flatMap(costParts);
}
function monthData(ym) {
  const base = costBase();
  const inM = base.filter((r) => r.date.slice(0, 7) === ym);
  const total = inM.reduce((s, r) => s + Number(r.cost), 0);
  const prevTotal = base.filter((r) => r.date.slice(0, 7) === shiftMonth(ym, -1)).reduce((s, r) => s + Number(r.cost), 0);
  const byCat = {}; const byPet = {};
  for (const r of inM) {
    byCat[finCategory(r)] = (byCat[finCategory(r)] || 0) + Number(r.cost);
    const k = petById(r.petId) ? r.petId : '__geral'; byPet[k] = (byPet[k] || 0) + Number(r.cost);
  }
  const parcels = inM.filter((r) => r._parcel).reduce((s, r) => s + Number(r.cost), 0);
  const recs = state.records.filter((r) => petById(r.petId) && r.date && r.date.slice(0, 7) === ym);
  const of = (fn) => recs.filter(fn).sort((a, b) => a.date.localeCompare(b.date));
  const nextM = shiftMonth(ym, 1);
  const next = reminders().filter((x) => x.when.slice(0, 7) === nextM);
  const nextParcels = base.filter((r) => r._parcel && r.date.slice(0, 7) === nextM).reduce((s, r) => s + Number(r.cost), 0);
  // peso: último do mês comparado ao anterior a ele
  const weights = state.pets.map((p) => {
    const l = recsOf(p.id, 'peso').filter((r) => r.kg && r.date <= ym + '-31');
    const last = l.find((r) => r.date.slice(0, 7) === ym); if (!last) return null;
    const prev = l.find((r) => r.date < last.date);
    return { p, kg: Number(last.kg), diff: prev ? Number(last.kg) - Number(prev.kg) : null };
  }).filter(Boolean);
  const diario = state.pets.map((p) => {
    const l = recs.filter((r) => r.type === 'diario' && r.petId === p.id);
    const vom = l.reduce((s, r) => s + vomitN(r), 0);
    const other = l.filter((r) => !vomitN(r) && diarioTitle(r) !== 'Anotação do diário' && !/^Tudo normal/.test(diarioTitle(r))).length;
    return vom || other ? { p, vom, other } : null;
  }).filter(Boolean);
  return {
    ym, total, prevTotal, byCat, byPet, parcels, nextM, next, nextParcels, weights, diario,
    vet: of((r) => r.type === 'saude'), vac: of((r) => r.type === 'vacina'),
    para: of((r) => r.type === 'cuidado' && /Vermífugo|Antipulgas/.test(r.kind || '')),
    care: of((r) => r.type === 'cuidado' && !/Vermífugo|Antipulgas/.test(r.kind || '')),
    meds: of((r) => r.type === 'remedio'),
  };
}
const namesOf = (list) => [...new Set(list.map((r) => petById(r.petId)?.name).filter(Boolean))];
function groupByTitle(list) {
  const m = new Map();
  for (const r of list) { const t = TYPES[r.type].title(r); if (!m.has(t)) m.set(t, []); m.get(t).push(r); }
  return [...m.entries()];
}
function summaryText(d) {
  const L = [`🐾 Resumo de ${monthLabel(d.ym)}`, '', `💰 Gastos: ${money(d.total)}`];
  for (const [c, v] of Object.entries(d.byCat).sort((a, b) => b[1] - a[1])) L.push(`   ${c}: ${money(v)}`);
  const sec = (title, list) => { if (!list.length) return; L.push('', title); for (const [t, rs] of groupByTitle(list)) L.push(`   ${t}: ${namesOf(rs).join(', ')} (${[...new Set(rs.map((r) => fmtD(r.date).slice(0, 5)))].join(', ')})`); };
  sec('🩺 Consultas e exames', d.vet); sec('💉 Vacinas', d.vac); sec('🐛 Vermífugo e antipulgas', d.para); sec('💊 Remédios iniciados', d.meds);
  if (d.weights.length) { L.push('', '⚖️ Peso'); for (const w of d.weights) L.push(`   ${w.p.name}: ${wTxt(w.kg, w.p)}${w.diff != null ? ` (${wTxt(w.diff, w.p, true)})` : ''}`); }
  if (d.next.length || d.nextParcels) {
    L.push('', `📅 ${monthLabel(d.nextM)}`);
    for (const g of groupReminders(d.next)) L.push(`   ${fmtD(g[0].when)} · ${reminderLabel(g[0])} · ${g.map((x) => x.pet.name).join(', ')}`);
    if (d.nextParcels) L.push(`   Parcelas a pagar: ${money(d.nextParcels)}`);
  }
  return L.join('\n');
}
function renderResumo(ym) {
  if (!/^\d{4}-\d{2}$/.test(ym || '')) ym = today().slice(0, 7);
  setChrome('Resumo do mês', 'home');
  const d = monthData(ym);
  const budgets = state.settings.budgets || {};
  const diffPct = d.prevTotal ? Math.round(((d.total - d.prevTotal) / d.prevTotal) * 100) : null;
  const health = d.vet.length + d.vac.length + d.para.length;
  let h = `<div class="month-nav"><button class="btn sm" id="rPrev">‹</button><b>${esc(monthLabel(ym))}</b><button class="btn sm" id="rNext">›</button></div>
    <div class="stats">
      <div class="stat"><div class="v">${money(d.total)}</div><div class="l">gasto no mês${diffPct != null ? ` · ${diffPct > 0 ? '▲' : diffPct < 0 ? '▼' : '='} ${Math.abs(diffPct)}% vs. mês anterior` : ''}</div></div>
      <div class="stat"><div class="v">${d.vet.length}</div><div class="l">consultas e exames</div></div>
      <div class="stat"><div class="v">${d.vac.length + d.para.length}</div><div class="l">vacinas, vermífugos e antipulgas</div></div>
    </div>`;
  // gastos
  const cats = Object.entries(d.byCat).sort((a, b) => b[1] - a[1]);
  h += `<h2>💰 Gastos</h2>`;
  if (cats.length) {
    const max = cats[0][1];
    h += `<div class="card">${cats.map(([c, v]) => { const bud = budgets[c] > 0 ? budgets[c] : 0, over = bud && v > bud;
      return `<div class="cat-row" style="cursor:default"><span class="cn">${catIcon(c)} ${esc(c)}</span>
        <div class="bar-wrap"><div class="bar ${over ? 'over' : ''}" style="width:${bud ? Math.min(100, (v / bud) * 100) : (v / max) * 100}%"></div></div>
        <span class="cv"><b>${money(v)}</b><small>${bud ? `de ${money(bud)}${over ? ' · passou!' : ''}` : Math.round((v / d.total) * 100) + '%'}</small></span></div>`; }).join('')}
      ${d.parcels ? `<p class="muted small" style="margin:6px 6px 0">Inclui ${money(d.parcels)} em parcelas.</p>` : ''}</div>`;
    const pets = Object.entries(d.byPet).sort((a, b) => b[1] - a[1]);
    h += `<div class="card" style="margin-top:10px"><b>Por pet</b>${pets.map(([id, v]) => `<div class="cat-row" style="cursor:default"><span class="cn">${id === '__geral' ? '🏠 Geral / casa' : dot(petById(id)) + ' ' + esc(petById(id).name)}</span>
      <div class="bar-wrap"><div class="bar" style="width:${(v / pets[0][1]) * 100}%"></div></div><span class="cv"><b>${money(v)}</b></span></div>`).join('')}</div>`;
  } else h += `<p class="muted">Nenhum gasto neste mês.</p>`;
  // saúde e cuidados
  const block = (title, list) => !list.length ? '' : `<h2>${title} <span class="badge">${list.length}</span></h2><div class="list">${groupByTitle(list).map(([t, rs]) => `<div class="item" ${rs.length === 1 ? `data-rec="${rs[0].id}"` : ''}>${icoHTML(rs[0])}
    <div class="body"><div class="t">${esc(t)}</div><div class="s"><b>${esc(namesOf(rs).join(', '))}</b> · ${[...new Set(rs.map((r) => fmtD(r.date)))].join(', ')}</div></div></div>`).join('')}</div>`;
  h += block('🩺 Consultas e exames', d.vet) + block('💉 Vacinas', d.vac) + block('🐛 Vermífugo e antipulgas', d.para) + block('💊 Remédios iniciados', d.meds) + block('🛁 Outros cuidados', d.care);
  if (!health && !d.meds.length && !d.care.length) h += `<p class="muted">Nenhum registro de saúde ou cuidados neste mês.</p>`;
  if (d.weights.length) h += `<h2>⚖️ Peso no fim do mês</h2><div class="list">${d.weights.map((w) => `<div class="item" data-pet="${w.p.id}">${avatarHTML(w.p)}
    <div class="body"><div class="t">${esc(w.p.name)} · ${wTxt(w.kg, w.p)}</div><div class="s">${w.diff == null ? 'primeira pesagem' : w.diff === 0 ? 'manteve o peso' : `${w.diff > 0 ? 'ganhou' : 'perdeu'} ${wTxt(Math.abs(w.diff), w.p)} desde a pesagem anterior`}</div></div></div>`).join('')}</div>`;
  if (d.diario.length) h += `<h2>📓 Diário: pontos de atenção</h2><div class="list">${d.diario.map((x) => `<div class="item" data-goalert="${x.p.id}">${avatarHTML(x.p)}
    <div class="body"><div class="t">${esc(x.p.name)}</div><div class="s">${[x.vom ? `vomitou ${x.vom} vez(es)` : '', x.other ? `${x.other} dia(s) com algo diferente` : ''].filter(Boolean).join(' · ')}</div></div></div>`).join('')}</div>`;
  // próximo mês
  h += `<h2>📅 O que vem em ${esc(monthLabel(d.nextM).split(' de ')[0].toLowerCase())}</h2>`;
  h += d.next.length ? reminderList(d.next) : `<p class="muted">Nenhum lembrete marcado para ${esc(monthLabel(d.nextM))}.</p>`;
  if (d.nextParcels) h += `<p class="muted">💳 Parcelas que caem em ${esc(monthLabel(d.nextM))}: <b>${money(d.nextParcels)}</b></p>`;
  h += `<div class="row no-print" style="margin-top:16px"><button class="btn primary" id="rShare">💬 Enviar resumo</button><button class="btn" id="rCopy">📋 Copiar</button><button class="btn" id="rPrint">🖨️ Imprimir / PDF</button></div>`;
  view.innerHTML = h;
  $('#rPrev').onclick = () => go('resumo/' + shiftMonth(ym, -1));
  $('#rNext').onclick = () => go('resumo/' + shiftMonth(ym, 1));
  view.querySelectorAll('[data-pet]').forEach((b) => (b.onclick = () => go('pet/' + b.dataset.pet)));
  view.querySelectorAll('[data-goalert]').forEach((el) => (el.onclick = () => go('pet/' + el.dataset.goalert + '/diario')));
  bindItems();
  $('#rShare').onclick = () => window.open('https://wa.me/?text=' + encodeURIComponent(summaryText(d)), '_blank');
  $('#rCopy').onclick = async () => { try { await navigator.clipboard.writeText(summaryText(d)); toast('Resumo copiado'); } catch { toast('Não deu para copiar'); } };
  $('#rPrint').onclick = () => window.print();
}
EXTRA_ROUTES.busca = (q) => renderBusca(q);
EXTRA_ROUTES.resumo = (ym) => renderResumo(ym);
{ const sb = document.getElementById('searchBtn'); if (sb) sb.onclick = () => go('busca');
  const eb = document.getElementById('emergBtn'); if (eb) eb.onclick = () => go('emergencia');
  const mb = document.getElementById('menuBtn'); if (mb) mb.onclick = () => go('config'); }

/* ================= Recompra em 1 toque (links de afiliado) ================= */
/* Preencha com os dados de afiliado do dono do app. Ficam no código porque valem para todo mundo que usar o app.
   amazonTag: a tag do Amazon Associados (ex.: 'nome-20'); entra em todo link da Amazon.
   links: link de afiliado pronto por produto, para cada loja. A chave são palavras do produto (marca + tipo),
   ex.: { 'suprema racao': 'https://mercadolivre.com/sec/xxxx' }. */
const AFILIADOS = {
  amazonTag: '',
  links: { amazon: {}, ml: {}, shopee: {}, petlove: {} },
};
const BUY_STORES = [
  { k: 'amazon', name: 'Amazon', icon: '📦', match: /amazon/i, search: (q) => 'https://www.amazon.com.br/s?k=' + encodeURIComponent(q) },
  { k: 'ml', name: 'Mercado Livre', icon: '🤝', match: /mercado ?livre|^ml$/i, search: (q) => 'https://lista.mercadolivre.com.br/' + encodeURIComponent(q.replace(/\s+/g, '-')) },
  { k: 'shopee', name: 'Shopee', icon: '🧡', match: /shopee/i, search: (q) => 'https://shopee.com.br/search?keyword=' + encodeURIComponent(q) },
  { k: 'petlove', name: 'Petlove', icon: '💜', match: /pet ?love/i, search: (q) => 'https://www.petlove.com.br/busca?q=' + encodeURIComponent(q) },
];
const buyQuery = (it) => [it.kind === 'Ração úmida / sachê' ? 'sachê' : ['Outro', 'Medicamento', 'Antipulgas / vermífugo'].includes(it.kind) ? '' : it.kind, stockTitle(it) !== it.kind ? stockTitle(it) : '', it.brand].filter(Boolean).join(' ');
function amazonWithTag(url) {
  if (!AFILIADOS.amazonTag) return url;
  try { const u = new URL(url); if (!/amazon\./.test(u.hostname)) return url; u.searchParams.set('tag', AFILIADOS.amazonTag); return u.href; } catch { return url; }
}
const safeHttp = (url) => { try { const u = new URL(url); return /^https?:$/.test(u.protocol) ? u.href : ''; } catch { return ''; } };
function catalogLink(store, it) {
  const txt = normTxt(stockTitle(it) + ' ' + (it.brand || '') + ' ' + it.kind);
  for (const [key, url] of Object.entries(AFILIADOS.links[store.k] || {})) if (normTxt(key).split(/\s+/).every((w) => txt.includes(w))) return url;
  return '';
}
function buyOptions(it) {
  const q = buyQuery(it) || stockTitle(it);
  const buys = state.records.filter((r) => r.type === 'despesa' && r.stockId === it.id && Number(r.cost) > 0 && Number(r.qtyBought) > 0);
  const opts = BUY_STORES.map((s) => {
    const own = safeHttp((it.links || {})[s.k] || ''), cat = catalogLink(s, it);
    let url = own || cat || s.search(q), aff = !!cat;
    if (s.k === 'amazon' && AFILIADOS.amazonTag) { url = amazonWithTag(url); aff = true; }
    const seen = (it.seen || {})[s.k];
    const paid = buys.filter((r) => s.match.test(r.shop || '')).map((r) => Number(r.cost) / Number(r.qtyBought));
    let unit = null, src = '';
    if (seen && Number(seen.price) > 0 && Number(seen.qty) > 0) { unit = Number(seen.price) / Number(seen.qty); src = `visto por ${money(seen.price)}${seen.date ? ' em ' + fmtD(seen.date) : ''}`; }
    else if (paid.length) { unit = Math.min(...paid); src = 'pelo que você já pagou'; }
    return { ...s, url, aff, direct: !!(own || cat), unit, src };
  });
  // outras lojas onde já comprou (Petz, Cobasi…), só para comparar
  const others = {};
  for (const r of buys) { const sh = (r.shop || '').trim(); if (!sh || BUY_STORES.some((s) => s.match.test(sh))) continue; const u = Number(r.cost) / Number(r.qtyBought); if (!others[sh] || u < others[sh]) others[sh] = u; }
  const all = opts.filter((o) => o.unit != null).map((o) => o.unit).concat(Object.values(others));
  const min = all.length ? Math.min(...all) : null;
  return { q, opts, others, min };
}
function openBuy(it) {
  if (!it) return;
  const { q, opts, others, min } = buyOptions(it);
  const u = esc(it.unit || 'un.');
  const row = (o) => `<div class="item buy-row ${min != null && o.unit === min ? 'best' : ''}"><div class="ico c2">${o.icon}</div>
    <div class="body"><div class="t">${o.name}${min != null && o.unit === min ? ' <span class="badge good">⭐ mais barato</span>' : ''}</div>
      <div class="s">${o.unit != null ? `${money(o.unit)}/${u} · ${esc(o.src)}` : 'sem preço registrado'}${o.direct ? ' · link do produto' : ' · busca na loja'}</div></div>
    <div class="right"><a class="btn sm primary" href="${esc(o.url)}" target="_blank" rel="noopener sponsored">Abrir</a></div></div>`;
  const oth = Object.entries(others).sort((a, b) => a[1] - b[1]);
  const anyAff = opts.some((o) => o.aff);
  openModal({
    title: `🛍️ Comprar: ${stockTitle(it)}`,
    body: `<p class="muted small" style="margin-top:0">Buscando por "${esc(q)}". O "mais barato" usa os preços que você registrou (nas compras ou abaixo); as lojas não deixam o app consultar o preço ao vivo.</p>
      <div class="list">${opts.slice().sort((a, b) => (a.unit ?? 1e9) - (b.unit ?? 1e9)).map(row).join('')}</div>
      ${oth.length ? `<p class="small" style="margin:8px 0 0">Outras lojas onde você comprou: ${oth.map(([n, v]) => `${esc(n)} ${money(v)}/${u}${v === min ? ' ⭐' : ''}`).join(' · ')}</p>` : ''}
      <details style="margin-top:12px"><summary><b>✏️ Anotar preço visto ou colar link do produto</b></summary>
        ${BUY_STORES.map((s) => `<div class="field-row">
          ${fieldHTML({ k: 'price_' + s.k, label: `${s.name}: preço (R$)`, t: 'money' }, it.seen?.[s.k]?.price ?? '')}
          ${fieldHTML({ k: 'qty_' + s.k, label: `quantidade (${it.unit || 'un.'})`, t: 'number' }, it.seen?.[s.k]?.qty ?? (it.buyQty || ''))}</div>
          ${fieldHTML({ k: 'link_' + s.k, label: `Link do produto na ${s.name} (opcional)`, t: 'text', ph: 'cole aqui' }, it.links?.[s.k] || '')}`).join('')}
      </details>
      ${anyAff ? '<p class="muted small">Alguns links são de afiliado: a compra pode gerar comissão para o criador do app, sem custo a mais para você.</p>' : ''}`,
    saveLabel: 'Salvar preços e links',
    onSave: async (fd) => {
      it.seen = it.seen || {}; it.links = it.links || {};
      for (const s of BUY_STORES) {
        const pr = num(fd.get('price_' + s.k), true), qt = num(fd.get('qty_' + s.k)), ln = safeHttp((fd.get('link_' + s.k) || '').trim());
        const old = it.seen[s.k];
        if (pr > 0 && qt > 0) it.seen[s.k] = { price: pr, qty: qt, date: old && old.price === pr && old.qty === qt ? old.date : today() }; else delete it.seen[s.k];
        if (ln) it.links[s.k] = ln; else delete it.links[s.k];
      }
      await save(); toast('Preços e links salvos'); render();
    },
  });
}

/* ================= Fase da vida, check-up e calculadora de ração ================= */
function ageMonths(p) {
  if (!p.birth) return null;
  const b = parseD(p.birth), n = parseD(today());
  let m = (n.getFullYear() - b.getFullYear()) * 12 + (n.getMonth() - b.getMonth()); if (n.getDate() < b.getDate()) m--;
  return Math.max(0, m);
}
const isDog = (p) => p?.species === 'Cachorro';
function lifeStage(p) {
  const m = ageMonths(p);
  if (m == null) return { k: 'adulto', label: 'Adulto', guess: true };
  const y = m / 12;
  const sp = p.species;
  if (sp === 'Peixe') return { k: 'adulto', label: 'Adulto' };
  if (sp === 'Coelho') return m < 6 ? { k: 'filhote', label: 'Filhote' } : y < 5 ? { k: 'adulto', label: 'Adulto' } : { k: 'idoso', label: 'Idoso (5+ anos)' };
  if (sp === 'Roedor') return m < 3 ? { k: 'filhote', label: 'Filhote' } : y < 2 ? { k: 'adulto', label: 'Adulto' } : { k: 'idoso', label: 'Idoso (2+ anos)' };
  if (sp === 'Ave') return m < 6 ? { k: 'filhote', label: 'Filhote' } : { k: 'adulto', label: 'Adulto' };
  if (y < 1) return { k: 'filhote', label: 'Filhote' };
  if (!isDog(p) && !isCat(p)) return { k: 'adulto', label: 'Adulto' };
  if (isDog(p)) return y < 7 ? { k: 'adulto', label: 'Adulto' } : { k: 'idoso', label: 'Idoso' };
  if (!isCat(p)) return y < 7 ? { k: 'adulto', label: 'Adulto' } : { k: 'idoso', label: 'Idoso' };
  return y < 7 ? { k: 'adulto', label: 'Adulto' } : y < 11 ? { k: 'maduro', label: 'Maduro (7 a 10 anos)' } : { k: 'idoso', label: 'Idoso' };
}
const STAGE_TIPS = {
  gato: {
    filhote: [['💉', 'Vacinas', 'Série da V4 ou V5 a partir de 8 semanas, a cada 3 a 4 semanas até umas 16 semanas, e a antirrábica. O vet define o calendário.'],
      ['🐛', 'Vermífugo', 'Bem mais frequente que no adulto até uns 6 meses (o vet diz o intervalo).'],
      ['🥣', 'Alimentação', 'Ração de filhote, em 3 a 4 refeições por dia.'],
      ['✂️', 'Castração', 'Converse com o vet sobre a idade certa (costuma ser por volta de 4 a 6 meses).']],
    adulto: [['🩺', 'Check-up', 'Uma consulta por ano, junto com o reforço das vacinas.'],
      ['🐛', 'Vermífugo e antipulgas', 'Em dia, no intervalo que o vet indicar (muitas vezes a cada 3 meses).'],
      ['🥣', 'Alimentação', 'Ração de adulto (de castrado, se for o caso) e de olho no peso.'],
      ['💧', 'Água', 'Gatos bebem pouco: fonte, vários potes e sachê ajudam os rins.'],
      ['🦷', 'Dentes', 'Olhe a boca de vez em quando: mau hálito e tártaro pedem avaliação.']],
    maduro: [['🩺', 'Check-up', 'Uma consulta por ano, agora com exame de sangue e de urina.'],
      ['⚖️', 'Peso', 'Pese todo mês: ganhar ou perder peso sem motivo é um aviso.'],
      ['🥣', 'Alimentação', 'Pergunte ao vet se já vale trocar para ração 7+.'],
      ['🎾', 'Atividade', 'Brincadeiras curtas todo dia mantêm o peso e a cabeça ativos.']],
    idoso: [['🩺', 'Check-up', 'Consulta a cada 6 meses, com exame de sangue, urina e pressão.'],
      ['👀', 'Fique de olho', 'Beber mais água, emagrecer, mudar o uso da caixa de areia ou ter dificuldade para pular.'],
      ['🏠', 'Casa', 'Caixa de areia de borda baixa, rampas ou degraus para os lugares altos.'],
      ['🥣', 'Alimentação', 'Ração sênior se o vet indicar, e mais sachê para hidratar.']],
  },
  cao: {
    filhote: [['💉', 'Vacinas', 'Série da V8 ou V10 a partir de 6 a 8 semanas, a cada 3 a 4 semanas até umas 16 semanas, e a antirrábica.'],
      ['🐛', 'Vermífugo', 'Bem mais frequente que no adulto nos primeiros meses (o vet diz o intervalo).'],
      ['🥣', 'Alimentação', 'Ração de filhote do porte dele, em 3 a 4 refeições por dia.'],
      ['🚶', 'Passeios', 'Rua só depois das vacinas completas; antes disso, socialização em casa.']],
    adulto: [['🩺', 'Check-up', 'Uma consulta por ano, com reforço da V8/V10 e da antirrábica.'],
      ['🐛', 'Vermífugo e antipulgas', 'Em dia, no intervalo que o vet indicar.'],
      ['🥣', 'Alimentação', 'Ração de adulto do porte dele, controlando o peso.'],
      ['🏃', 'Exercício', 'Passeio todo dia; o quanto depende da raça e do porte.'],
      ['🦷', 'Dentes', 'Escovar os dentes algumas vezes por semana evita tártaro.']],
    idoso: [['🩺', 'Check-up', 'Consulta a cada 6 meses, com exame de sangue e de urina (cães grandes envelhecem mais cedo).'],
      ['🦴', 'Articulações', 'Dificuldade para levantar ou subir escada merece uma avaliação.'],
      ['🥣', 'Alimentação', 'Ração sênior se o vet indicar e de olho no peso.'],
      ['🚶', 'Exercício', 'Passeios mais curtos e mais vezes por dia.']],
  },
};
Object.assign(STAGE_TIPS, {
  coelho: {
    filhote: [['🌿', 'Feno à vontade', 'Desde pequeno: o feno é a base da alimentação e gasta os dentes, que crescem a vida toda.'],
      ['🥣', 'Alimentação', 'Ração própria para coelho e verduras introduzidas aos poucos, uma de cada vez.'],
      ['🩺', 'Veterinário', 'Uma consulta com veterinário de animais exóticos logo no começo.'],
      ['✂️', 'Castração', 'Converse com o vet sobre a idade certa (nas fêmeas, protege contra câncer de útero).']],
    adulto: [['🌿', 'Feno à vontade', 'É a maior parte da dieta. Verduras folhosas todo dia, ração com moderação e fruta só como petisco.'],
      ['🦷', 'Dentes', 'Crescem sempre. Babar, comer menos ou escolher comida pede consulta.'],
      ['⚠️', 'Atenção', 'Parou de comer ou de fazer cocô por mais de 12 horas é emergência.'],
      ['🏃', 'Espaço', 'Precisa sair da gaiola e correr todo dia, em local seguro (cuidado com fios).'],
      ['🩺', 'Check-up', 'Uma consulta por ano com veterinário de exóticos.']],
    idoso: [['🩺', 'Check-up', 'Consulta a cada 6 meses, olhando dentes, peso e articulações.'],
      ['⚖️', 'Peso', 'Pese todo mês: emagrecer pode ser problema nos dentes.'],
      ['🏠', 'Casa', 'Piso que não escorrega e caixa de areia de borda baixa.']],
  },
  roedor: {
    filhote: [['🥣', 'Alimentação', 'Ração própria da espécie (hamster, porquinho-da-índia, chinchila e gerbil comem coisas diferentes).'],
      ['🤲', 'Manuseio', 'Pegue com calma e perto do chão para ele se acostumar sem cair.']],
    adulto: [['🥣', 'Alimentação', 'Ração da espécie. Porquinho-da-índia precisa de vitamina C todo dia e de feno à vontade.'],
      ['🦷', 'Dentes', 'Crescem sempre: dê feno e madeira própria para roer.'],
      ['🏠', 'Gaiola', 'Espaçosa e limpa, com forração sem pó. Evite serragem de pinho ou cedro, de cheiro forte.'],
      ['🛁', 'Banho', 'Chinchila toma banho de pó, nunca de água. Hamster também não precisa de banho de água.'],
      ['🩺', 'Check-up', 'Uma consulta por ano com veterinário de exóticos.']],
    idoso: [['🩺', 'Check-up', 'Consulta a cada 6 meses: caroços, dentes e peso merecem atenção.'],
      ['⚖️', 'Peso', 'Pese toda semana ou a cada 15 dias. Em bicho pequeno, poucos gramas fazem diferença.']],
  },
  ave: {
    filhote: [['🥣', 'Alimentação', 'Papinha de filhote só com orientação: errar a temperatura ou a quantidade machuca o papo.'],
      ['🩺', 'Veterinário', 'Uma consulta com veterinário de aves logo no começo.']],
    adulto: [['🥣', 'Alimentação', 'Ração extrusada da espécie com legumes e verduras. Só semente fica pobre em nutrientes.'],
      ['☀️', 'Sol', 'Banho de sol todo dia (com sombra e água por perto) ou lâmpada UVB.'],
      ['🏠', 'Gaiola', 'Grande, com poleiros de grossuras diferentes, longe da cozinha e de correntes de vento.'],
      ['🧸', 'Companhia', 'Brinquedos e conversa todo dia evitam tédio e arrancar as penas.'],
      ['⚠️', 'Atenção', 'Ave doente esconde os sintomas: penas arrepiadas e muito tempo quieta é sinal de alerta.'],
      ['🩺', 'Check-up', 'Uma consulta por ano com veterinário de aves.']],
  },
  peixe: {
    adulto: [['💧', 'Água', 'Troque de 10% a 25% da água por semana, sempre com anticloro e na mesma temperatura.'],
      ['🧪', 'Testes', 'Teste amônia, nitrito e pH de vez em quando, principalmente se algum peixe ficar diferente.'],
      ['🥣', 'Alimentação', 'Pouca comida: o que comerem em 2 a 3 minutos. Sobra estraga a água.'],
      ['🔄', 'Filtro', 'Lave a mídia do filtro com água do próprio aquário, nunca da torneira.'],
      ['🌡️', 'Temperatura', 'Peixe tropical precisa de termostato e temperatura estável.']],
  },
  reptil: {
    filhote: [['🥣', 'Alimentação', 'Filhotes comem mais vezes que adultos. Siga o que o veterinário indicar para a espécie.']],
    adulto: [['🌡️', 'Temperatura', 'Terrário com um lado quente e um lado mais fresco, com termômetro dos dois lados.'],
      ['☀️', 'Luz UVB', 'Lâmpada UVB todo dia. Troque no prazo do fabricante: ela perde força mesmo acesa.'],
      ['🦴', 'Cálcio', 'Suplemento de cálcio e vitamina D3 conforme a espécie.'],
      ['🐛', 'Insetos', 'Só insetos de criação. Os da rua podem ter veneno, e vaga-lume é tóxico.'],
      ['🩺', 'Check-up', 'Uma consulta por ano com veterinário de répteis.']],
  },
  tartaruga: {
    filhote: [['🥣', 'Alimentação', 'Filhotes comem todo dia. Siga o que o veterinário indicar para a espécie.']],
    adulto: [['💧', 'Água', 'Tartaruga aquática precisa de água filtrada e trocada com frequência, e de uma área seca para se aquecer.'],
      ['☀️', 'Luz UVB', 'Lâmpada UVB e de aquecimento todo dia, ou sol com sombra disponível.'],
      ['🐢', 'Casco', 'Casco mole ou deformado é sinal de falta de UVB ou de cálcio.'],
      ['🥣', 'Alimentação', 'Dieta própria da espécie: jabuti come verduras e legumes; tigre-d\'água come ração e proteína.'],
      ['🩺', 'Check-up', 'Uma consulta por ano com veterinário de répteis.']],
  },
  outro: {
    adulto: [['🩺', 'Veterinário', 'Procure um veterinário que atenda essa espécie (de animais exóticos ou silvestres) e faça uma consulta por ano.'],
      ['🥣', 'Alimentação', 'Siga a dieta própria da espécie, indicada pelo veterinário.'],
      ['⚖️', 'Peso', 'Pese todo mês: mudar de peso sem motivo é um aviso.']],
  },
});
const SP_TIPS_KEY = { Cachorro: 'cao', Gato: 'gato', Coelho: 'coelho', Roedor: 'roedor', Ave: 'ave', Peixe: 'peixe', Réptil: 'reptil', Tartaruga: 'tartaruga' };
const tipsFor = (p) => { const t = STAGE_TIPS[SP_TIPS_KEY[p.species] || 'outro']; const st = lifeStage(p); return t[st.k] || t.adulto; };
const canFoodCalc = (p) => isDog(p) || isCat(p);
function checkupInfo(p) {
  const st = lifeStage(p);
  const every = st.k === 'idoso' ? 6 : 12;
  const needExam = st.k === 'maduro' || st.k === 'idoso';
  const sa = recsOf(p.id, 'saude');
  const lastC = sa.find((r) => r.kind === 'Consulta');
  const lastE = sa.find((r) => r.kind === 'Exame');
  const mk = (last, months) => { if (st.k === 'filhote' || p.species === 'Peixe') return null; if (!last) return { never: true }; const due = addMonthsTo(last.date, months); return { last: last.date, due, days: diffDays(due, today()) }; };
  return { st, every, check: mk(lastC, every), exam: needExam ? mk(lastE, every) : null };
}
function checkupDueList() {
  const out = [];
  for (const p of state.pets) {
    const c = checkupInfo(p);
    for (const [what, x] of [['Check-up', c.check], ['Exames de sangue e urina', c.exam]]) {
      if (!x) continue;
      if (x.never) out.push({ p, what, never: true, every: c.every });
      else if (x.days <= 30) out.push({ p, what, due: x.due, days: x.days, every: c.every });
    }
  }
  return out;
}
function checkupHomeHTML() {
  const l = checkupDueList(); if (!l.length) return '';
  const dated = l.filter((x) => !x.never).sort((a, b) => a.days - b.days);
  const never = {}; l.filter((x) => x.never).forEach((x) => (never[x.what] = never[x.what] || []).push(x.p));
  let h = `<h2>🩺 Check-up e exames</h2><div class="list">`;
  h += dated.map((x) => `<div class="item" data-pet="${x.p.id}">${avatarHTML(x.p)}<div class="body"><div class="t">${esc(x.what)} · ${esc(x.p.name)}</div>
    <div class="s">a cada ${x.every} meses · ${x.days < 0 ? 'venceu' : 'vence'} ${fmtD(x.due)}</div></div>
    <div class="right"><span class="badge ${x.days < 0 ? 'bad' : 'warn'}">${relDays(x.due)}</span><div style="margin-top:6px"><button class="btn sm" data-cdone="${x.p.id}" data-cwhat="${esc(x.what)}">✓ Já fiz</button></div></div></div>`).join('');
  h += Object.entries(never).map(([what, ps]) => `<div class="item" data-gocheck="1"><div class="ico c3">🩺</div><div class="body"><div class="t">${esc(what)}: nenhum registrado</div>
    <div class="s">${esc(ps.map((p) => p.name).join(', '))}. Registre a última vez em Saúde (tipo ${what === 'Check-up' ? 'Consulta' : 'Exame'}) para o app lembrar.</div></div></div>`).join('');
  return h + `</div>`;
}
function bindCheckups(root) {
  root.querySelectorAll('[data-cdone]').forEach((b) => (b.onclick = (e) => {
    e.stopPropagation();
    const ex = b.dataset.cwhat !== 'Check-up';
    openRecordForm({ type: 'saude', petId: b.dataset.cdone, kind: ex ? 'Exame' : 'Consulta', name: ex ? 'Exame de sangue e urina' : 'Check-up', date: today() });
  }));
  root.querySelectorAll('[data-gocheck]').forEach((el) => (el.onclick = () => {
    const ps = checkupDueList().filter((x) => x.never); if (ps[0]) go('pet/' + ps[0].p.id + '/saude');
  }));
}
function stageCardHTML(p) {
  const c = checkupInfo(p);
  const line = (x, what) => !x ? '' : x.never ? `<div class="small">🩺 ${what}: nenhum registrado (recomendado a cada ${c.every} meses)</div>`
    : `<div class="small">🩺 ${what}: último em ${fmtD(x.last)} · próximo ${fmtD(x.due)} <span class="badge ${x.days < 0 ? 'bad' : x.days <= 30 ? 'warn' : ''}">${relDays(x.due)}</span></div>`;
  return `<div class="card stage-card"><div class="row" style="justify-content:space-between;align-items:center"><b>🌱 Fase da vida: ${esc(c.st.label)}</b>
      ${canFoodCalc(p) ? `<button class="btn sm" data-foodcalc="${p.id}">🧮 Quanto dar de ração</button>` : ''}</div>
    ${c.st.guess ? '<div class="small muted">Sem data de nascimento: considerei adulto. Cadastre em Editar para dicas certas.</div>' : ''}
    ${line(c.check, 'Check-up')}${line(c.exam, 'Exames de sangue e urina')}
    <details style="margin-top:6px"><summary class="small"><b>Dicas para esta fase</b></summary>
      <div class="list" style="margin-top:6px">${tipsFor(p).map(([i, t, d]) => `<div class="item"><div class="ico c5">${i}</div><div class="body"><div class="t">${t}</div><div class="s">${d}</div></div></div>`).join('')}</div>
      <p class="muted small">Orientações gerais. Siga sempre o que o veterinário dele indicar.</p></details></div>`;
}

/* Calculadora de ração: energia diária = 70 × peso^0,75 × fator da fase (referência veterinária comum) */
function foodFactor(p, lose) {
  const m = ageMonths(p), st = lifeStage(p);
  if (isDog(p)) {
    if (st.k === 'filhote') return m != null && m < 4 ? 3 : 2;
    if (lose) return 1;
    return st.k === 'idoso' ? 1.4 : p.neutered ? 1.6 : 1.8;
  }
  if (st.k === 'filhote') return 2.5;
  if (lose) return 0.8;
  return st.k === 'idoso' ? 1.1 : p.neutered ? 1.2 : 1.4;
}
const lastKg = (p) => { const w = recsOf(p.id, 'peso').find((r) => r.kg); return w ? Number(w.kg) : null; };
function foodCalc(p, f) {
  const kg = Number(f.kg) || 0; if (!kg) return null;
  const ideal = Number(String(p.idealWeight || '').replace(',', '.')) || 0;
  const lose = f.goal === 'perder' && ideal > 0 && ideal < kg;
  const baseKg = lose ? ideal : kg;
  const kcal = 70 * Math.pow(baseKg, 0.75) * foodFactor(p, f.goal === 'perder');
  const wetK = (Number(f.wet) || 0) * (Number(f.wetKcal) || 0);
  const dryK = Math.max(0, kcal - wetK);
  const grams = Number(f.kcalKg) > 0 ? dryK / (Number(f.kcalKg) / 1000) : 0;
  return { kcal: Math.round(kcal), grams: Math.round(grams), perMeal: Math.round(grams / (Number(f.meals) || 1)), lose, baseKg };
}
function stockFoodMonthly(it) {
  let tot = 0, ok = true;
  for (const p of state.pets) {
    const f = p.food; if (!f) continue;
    if (f.stockId === it.id) { const r = foodCalc(p, { ...f, kg: lastKg(p) || f.kg }); if (r) tot += r.grams * 30; }
    if (f.wetStockId === it.id) tot += (Number(f.wet) || 0) * 30 * 1000; // sachês, guardado em "miligramas" para separar
  }
  if (it.kind === 'Ração úmida / sachê') return ['sachês', 'latas', 'unidades', 'pacotes'].includes(it.unit) ? Math.round(tot / 1000) : null;
  if (it.unit === 'kg') return Math.round(tot / 100) / 10;
  if (it.unit === 'g') return Math.round(tot);
  return ok ? null : null;
}
function openFoodCalc(p) {
  const f = p.food || {};
  const kg = lastKg(p) || f.kg || '';
  const ideal = Number(String(p.idealWeight || '').replace(',', '.')) || 0;
  const dry = state.stock.filter((it) => it.kind === 'Ração'), wet = state.stock.filter((it) => it.kind === 'Ração úmida / sachê');
  const sel = (name, list, v) => `<select id="f_${name}" name="${name}"><option value="">não ligar</option>${list.map((it) => `<option value="${it.id}" ${it.id === v ? 'selected' : ''}>${esc(stockTitle(it) + (it.brand ? ' · ' + it.brand : ''))}</option>`).join('')}</select>`;
  openModal({
    title: `🧮 Ração de ${p.name}`,
    body: `<div class="field-row">${fieldHTML({ k: 'kg', label: 'Peso atual (kg)', t: 'number' }, kg)}
        <div class="field"><label for="f_goal">Objetivo</label><select id="f_goal" name="goal"><option value="manter">Manter o peso</option><option value="perder" ${f.goal === 'perder' || (!f.goal && ideal && kg > ideal * 1.1) ? 'selected' : ''}>Perder peso</option></select></div></div>
      <div class="field-row">${fieldHTML({ k: 'kcalKg', label: 'Energia da ração seca (kcal/kg, vem no saco)', t: 'number' }, f.kcalKg || (isDog(p) ? 3600 : 3800))}
        ${fieldHTML({ k: 'meals', label: 'Refeições por dia', t: 'number' }, f.meals || (lifeStage(p).k === 'filhote' ? 4 : 2))}</div>
      <div class="field-row">${fieldHTML({ k: 'wet', label: 'Sachês ou latas por dia', t: 'number' }, f.wet ?? 0)}
        ${fieldHTML({ k: 'wetKcal', label: 'kcal de cada sachê (vem na embalagem)', t: 'number' }, f.wetKcal || 70)}</div>
      <div class="field-row"><div class="field"><label for="f_stockId">Ração seca do estoque</label>${sel('stockId', dry, f.stockId)}</div>
        <div class="field"><label for="f_wetStockId">Sachê do estoque</label>${sel('wetStockId', wet, f.wetStockId)}</div></div>
      <p class="muted small" style="margin-top:0">Ligando ao estoque, o consumo do mês passa a ser a soma de todos os pets ligados àquela ração.</p>
      <div class="card" id="fcOut" style="background:var(--p2)"></div>
      <p class="muted small">Estimativa pela fórmula usada por veterinários (energia de repouso × fator da fase${p.neutered ? ', castrado' : ''}). Cada pet é diferente: confirme com o vet e ajuste pelo peso nas próximas pesagens.</p>`,
    saveLabel: 'Salvar e ligar ao estoque',
    onOpen: () => {
      const read = () => { const fd = new FormData($('#modalForm')); return { kg: num(fd.get('kg')), goal: fd.get('goal'), kcalKg: num(fd.get('kcalKg')), meals: num(fd.get('meals')), wet: num(fd.get('wet')) || 0, wetKcal: num(fd.get('wetKcal')) || 0 }; };
      const paint = () => {
        const r = foodCalc(p, read());
        $('#fcOut').innerHTML = !r ? 'Informe o peso para calcular.' : `<div style="font-size:1.4rem;font-weight:800">${r.grams} g de ração seca por dia</div>
          <div class="small">${Number(read().meals) > 1 ? `${r.perMeal} g por refeição · ` : ''}${r.kcal} kcal por dia${read().wet ? ` · já descontando ${String(read().wet).replace('.', ',')} sachê(s)` : ''}</div>
          ${r.lose ? `<div class="small">Para perder peso: calculado sobre o peso ideal (${String(r.baseKg).replace('.', ',')} kg). Faça devagar e com o vet.</div>` : read().goal === 'perder' && !ideal ? '<div class="small">Cadastre o peso ideal em Editar para o cálculo de perda de peso ficar certo.</div>' : ''}
          <div class="small">Por mês: ~${(r.grams * 30 / 1000).toFixed(1).replace('.', ',')} kg</div>`;
      };
      $('#modalForm').oninput = paint; $('#modalForm').onchange = paint; paint();
    },
    onSave: async (fd) => {
      const prevLinks = [p.food?.stockId, p.food?.wetStockId];
      p.food = { kg: num(fd.get('kg')), goal: fd.get('goal'), kcalKg: num(fd.get('kcalKg')), meals: num(fd.get('meals')), wet: num(fd.get('wet')) || 0, wetKcal: num(fd.get('wetKcal')) || 0, stockId: fd.get('stockId') || '', wetStockId: fd.get('wetStockId') || '' };
      $('#modalForm').oninput = null; $('#modalForm').onchange = null;
      const ids = new Set([p.food.stockId, p.food.wetStockId, ...prevLinks].filter(Boolean)), msgs = [];
      for (const id of ids) {
        const it = state.stock.find((x) => x.id === id); if (!it) continue;
        const m = stockFoodMonthly(it);
        if (m != null && m > 0 && m !== Number(it.monthly)) {
          const who = state.pets.filter((x) => x.food && (x.food.stockId === id || x.food.wetStockId === id)).map((x) => x.name).join(', ');
          const ok = !Number(it.monthly) || await appConfirm(`Atualizar o consumo de "${stockTitle(it)}" no Estoque de ${String(it.monthly).replace('.', ',')} para ${String(m).replace('.', ',')} ${it.unit} por mês?\n\nÉ a soma dos pets ligados a ela: ${who}. Se outros pets também comem, ligue cada um antes.`);
          if (ok) { it.monthly = m; msgs.push(`${stockTitle(it)}: ${String(m).replace('.', ',')} ${it.unit}/mês`); }
        }
        else if (m == null) msgs.push(`${stockTitle(it)}: unidade "${it.unit}" não dá para calcular, use kg ou g`);
      }
      await save(); toast(msgs.length ? 'Estoque atualizado · ' + msgs.join(' · ') : 'Cálculo salvo'); render();
    },
  });
}
{
  const origSummary = petSummaryExtras, origBind = bindHomeExtras, origAgenda = renderAgenda;
  // eslint-disable-next-line no-global-assign
  petSummaryExtras = (p) => stageCardHTML(p) + origSummary(p);
  // eslint-disable-next-line no-global-assign
  // eslint-disable-next-line no-global-assign
  renderAgenda = () => {
    origAgenda();
    if (agendaMode !== 'proximos' && agendaMode) return;
    const h = checkupHomeHTML(); if (!h) return;
    view.insertAdjacentHTML('beforeend', `<div id="ckBox">${h}</div>`);
    const box = $('#ckBox');
    box.querySelectorAll('[data-pet]').forEach((b) => (b.onclick = () => go('pet/' + b.dataset.pet)));
    bindCheckups(box);
  };
  // eslint-disable-next-line no-global-assign
  bindHomeExtras = (root = view) => {
    origBind(root); bindCheckups(root);
    root.querySelectorAll('[data-foodcalc]').forEach((b) => (b.onclick = () => openFoodCalc(petById(b.dataset.foodcalc))));
    root.querySelectorAll('[data-pet]').forEach((b) => { if (!b.onclick) b.onclick = () => go('pet/' + b.dataset.pet); });
  };
}

/* ================= Ficha para o cuidador =================
   Uma página com o que quem fica com os pets precisa: comida, remédios, saúde, rotina e contatos. */
const sitterCfg = () => state.settings.sitter || (state.settings.sitter = {});
function sitterPets() { const c = sitterCfg(); const ids = c.pets && c.pets.length ? c.pets : state.pets.map((p) => p.id); return state.pets.filter((p) => ids.includes(p.id)); }
function sitterData(p) {
  const foods = recsOf(p.id, 'alimentacao').filter((r) => r.kind !== 'Petisco').slice(0, 3);
  const f = p.food; let calc = null;
  if (f && typeof foodCalc === 'function' && canFoodCalc(p)) calc = foodCalc(p, { ...f, kg: lastKg(p) || f.kg });
  const meds = recsOf(p.id, 'remedio').filter((r) => medStatus(r).active);
  const cond = recsOf(p.id, 'saude').filter((r) => r.kind === 'Doença' || r.kind === 'Alergia');
  const w = recsOf(p.id, 'peso')[0];
  return { foods, f, calc, meds, cond, w };
}
const sitterFoodLines = (d) => [
  ...d.foods.map((r) => [r.kind, r.brand, r.flavor].filter(Boolean).join(' · ') + (r.amount ? ` · ${r.amount}` : '')),
  ...(d.calc && d.calc.grams ? [`Ração seca: ${d.calc.grams} g por dia${Number(d.f.meals) > 1 ? `, em ${d.f.meals} refeições de ${d.calc.perMeal} g` : ''}`] : []),
  ...(d.f && Number(d.f.wet) > 0 ? [`Sachê / úmida: ${String(d.f.wet).replace('.', ',')} por dia`] : []),
];
const sitterMedLine = (r) => [r.name, r.dose, r.freq, r.times ? 'horários: ' + medTimes(r).join(', ') : '', medStatus(r).label].filter(Boolean).join(' · ') + (r.notes ? ` (${r.notes})` : '');
function sitterContacts() {
  const cs = state.contacts.filter((c) => c.phone && ['Clínica 24h', 'Veterinário'].includes(c.kind)).map((c) => [c.kind === 'Clínica 24h' ? 'Clínica 24h' : 'Veterinário', c.name, c.phone, c.address]);
  for (const p of sitterPets()) if (p.vetPhone && !cs.some((c) => digits(c[2]) === digits(p.vetPhone))) cs.push(['Veterinário de ' + p.name, p.vet || '', p.vetPhone, '']);
  return cs;
}
function sitterText() {
  const c = sitterCfg(), L = ['🐾 FICHA PARA O CUIDADOR'];
  if (c.from || c.to) L.push(`Período: ${c.from ? fmtD(c.from) : '?'} a ${c.to ? fmtD(c.to) : '?'}`);
  if (c.name || c.phone) L.push(`Tutor: ${[c.name, c.phone].filter(Boolean).join(' · ')}`);
  for (const p of sitterPets()) {
    const d = sitterData(p);
    L.push('', `■ ${p.name.toUpperCase()} (${[p.species, p.sex, p.birth && age(p.birth), d.w && wTxt(d.w.kg, p)].filter(Boolean).join(', ')})`);
    const fl = sitterFoodLines(d); if (fl.length) { L.push('🥣 Comida:'); fl.forEach((x) => L.push('   ' + x)); }
    if (d.meds.length) { L.push('💊 Remédios:'); d.meds.forEach((r) => L.push('   ' + sitterMedLine(r))); }
    if (d.cond.length) L.push('⚠️ Saúde: ' + d.cond.map((r) => `${r.kind}: ${r.name || ''}`).join('; '));
    if (p.notes) L.push('📝 Jeitinho: ' + p.notes);
    if (p.chip) L.push('Microchip: ' + p.chip);
    if (planLine(p)) L.push('🪪 Convênio: ' + planLine(p));
  }
  const hs = houseList(); if (hs.length) { L.push('', '🏠 ROTINA DA CASA'); hs.forEach((t) => L.push(`   ${t.name} · a cada ${t.every} dia(s)`)); }
  const cs = sitterContacts(); if (cs.length) { L.push('', '📞 EMERGÊNCIA'); cs.forEach(([k, n, ph, a]) => L.push(`   ${k}: ${[n, ph, a].filter(Boolean).join(' · ')}`)); }
  if (c.notes) L.push('', '💬 RECADOS', c.notes);
  return L.join('\n');
}
function renderCuidador() {
  setChrome('Ficha do cuidador', 'pets');
  if (!state.pets.length) { view.innerHTML = `<div class="empty"><div class="big">🐾</div><p>Cadastre seus pets primeiro.</p></div>`; return; }
  const c = sitterCfg(), sel = new Set(sitterPets().map((p) => p.id));
  const sec = (t, inner) => inner ? `<div class="sf-sec"><div class="sf-t">${t}</div>${inner}</div>` : '';
  const ul = (l) => l.length ? `<ul class="tight">${l.map((x) => `<li>${x}</li>`).join('')}</ul>` : '';
  const pets = sitterPets().map((p) => {
    const d = sitterData(p);
    return `<div class="card sf-pet">${avatarHTML(p)}<div class="sf-body"><div class="sf-name">${esc(p.name)}</div>
      <div class="small muted">${esc([p.species, p.breed, p.sex, p.birth && age(p.birth), d.w && wTxt(d.w.kg, p)].filter(Boolean).join(' · '))}</div>
      ${sec('🥣 Comida', ul(sitterFoodLines(d).map(esc)) || '<div class="small muted">Nada cadastrado em Alimentação.</div>')}
      ${sec('💊 Remédios', ul(d.meds.map((r) => esc(sitterMedLine(r)))))}
      ${sec('⚠️ Saúde', ul(d.cond.map((r) => `<b>${esc(r.kind)}:</b> ${esc(r.name || '')}${r.notes ? ' · ' + esc(r.notes) : ''}`)))}
      ${sec('📝 Jeitinho e cuidados', p.notes ? `<div class="small">${esc(p.notes)}</div>` : '')}
      ${p.chip ? `<div class="small muted">Microchip: ${esc(p.chip)}</div>` : ''}</div></div>`;
  }).join('');
  const hs = houseList(), cs = sitterContacts();
  view.innerHTML = `<div class="no-print">
      <p class="muted small" style="margin-top:0">Junte numa página o que quem vai ficar com seus pets precisa saber, e mande pelo WhatsApp ou imprima.</p>
      <div class="field"><label>Quais pets?</label><div class="chips" style="flex-wrap:wrap">${state.pets.map((p) => `<label class="chip ${sel.has(p.id) ? 'active' : ''}"><input type="checkbox" value="${p.id}" ${sel.has(p.id) ? 'checked' : ''} hidden data-sp>${petIcon(p)} ${esc(p.name)}</label>`).join('')}</div></div>
      <div class="field-row"><div class="field"><label for="sfFrom">De</label><input type="date" id="sfFrom" value="${esc(c.from || '')}"></div><div class="field"><label for="sfTo">Até</label><input type="date" id="sfTo" value="${esc(c.to || '')}"></div></div>
      <div class="field-row"><div class="field"><label for="sfName">Seu nome</label><input id="sfName" value="${esc(c.name || '')}"></div><div class="field"><label for="sfPhone">Seu telefone</label><input id="sfPhone" type="tel" value="${esc(c.phone || '')}"></div></div>
      <div class="field"><label for="sfNotes">Recados para o cuidador</label><textarea id="sfNotes" placeholder="ex: a ração fica no armário da área; o cachorro só sai de coleira">${esc(c.notes || '')}</textarea></div>
      <div class="row" style="margin-bottom:14px"><button class="btn primary" id="sfWa">💬 Enviar pelo WhatsApp</button><button class="btn" id="sfCopy">📋 Copiar</button><button class="btn" id="sfPrint">🖨️ Imprimir ou PDF</button></div>
    </div>
    <div class="sitter">
      <h2 class="sf-h">🐾 Ficha para quem vai cuidar</h2>
      ${c.from || c.to ? `<p class="small" style="margin:0 0 6px">Período: <b>${c.from ? fmtD(c.from) : '?'}</b> a <b>${c.to ? fmtD(c.to) : '?'}</b></p>` : ''}
      ${c.name || c.phone ? `<p class="small" style="margin:0 0 10px">Tutor: <b>${esc([c.name, c.phone].filter(Boolean).join(' · '))}</b></p>` : ''}
      ${pets}
      ${hs.length ? `<h3>🏠 Rotina da casa</h3><div class="card"><ul class="tight">${hs.map((t) => `<li>${esc(t.name)} · a cada ${t.every} dia(s)</li>`).join('')}</ul></div>` : ''}
      <h3>📞 Emergência</h3><div class="card">${cs.length ? `<ul class="tight">${cs.map(([k, n, ph, a]) => `<li><b>${esc(k)}:</b> ${esc([n, ph, a].filter(Boolean).join(' · '))}</li>`).join('')}</ul>` : '<p class="small muted" style="margin:0">Cadastre o veterinário ou a clínica 24h em Contatos.</p>'}
        <p class="small" style="margin:6px 0 0">Disque-Intoxicação (Anvisa): 0800 722 6001</p></div>
      ${c.notes ? `<h3>💬 Recados</h3><div class="card small" style="white-space:pre-wrap">${esc(c.notes)}</div>` : ''}
    </div>`;
  const saveCfg = async () => { Object.assign(sitterCfg(), { from: $('#sfFrom').value, to: $('#sfTo').value, name: $('#sfName').value.trim(), phone: $('#sfPhone').value.trim(), notes: $('#sfNotes').value.trim() }); await save(); };
  ['#sfFrom', '#sfTo', '#sfName', '#sfPhone', '#sfNotes'].forEach((s) => ($(s).onchange = async () => { await saveCfg(); renderCuidador(); }));
  view.querySelectorAll('[data-sp]').forEach((b) => (b.onchange = async () => {
    const ids = [...view.querySelectorAll('[data-sp]:checked')].map((x) => x.value);
    if (!ids.length) { b.checked = true; toast('Escolha pelo menos um pet'); return; }
    sitterCfg().pets = ids.length === state.pets.length ? [] : ids; await saveCfg(); renderCuidador();
  }));
  $('#sfWa').onclick = async () => { await saveCfg(); window.open('https://wa.me/?text=' + encodeURIComponent(sitterText()), '_blank'); };
  $('#sfCopy').onclick = async () => { await saveCfg(); try { await navigator.clipboard.writeText(sitterText()); toast('Ficha copiada'); } catch { toast('Não deu para copiar'); } };
  $('#sfPrint').onclick = async () => { await saveCfg(); const t = document.title; document.title = 'Ficha do cuidador'; window.print(); setTimeout(() => (document.title = t), 500); };
}
EXTRA_ROUTES.cuidador = () => renderCuidador();

/* ================= Adestramento e comportamento (trilhas grátis) =================
   Conteúdo geral, com reforço positivo. Cada lição: [id, título, minutos, passos[], dica] */
const TRAILS = [
  { id: 'base', sp: null, icon: '💛', title: 'Antes de tudo: como ensinar', lessons: [
    ['rp', 'Recompense o que você quer', 3, ['Dê um petisco pequeno ou carinho no exato segundo em que ele faz a coisa certa.', 'Ignore o que não quer (sem gritar): bronca ensina medo, não ensina o certo.', 'Sessões curtas, de 3 a 5 minutos, e pare enquanto ele ainda está animado.'], 'Use petiscos bem pequenos (do tamanho de um grão de feijão) para não engordar.'],
    ['mk', 'A palavra "isso!"', 5, ['Diga "isso!" com voz alegre e dê um petisco logo em seguida. Repita 10 vezes.', 'Depois, diga "isso!" no momento em que ele acerta algo e então recompense.', 'Com o tempo, a palavra vira um aviso de "acertou, vem prêmio".'], 'Pode usar um clicker no lugar da palavra, funciona igual.'],
  ] },
  { id: 'cao', sp: ['Cachorro'], icon: '🐶', title: 'Cães: comandos básicos', lessons: [
    ['nome', 'Atender pelo nome', 5, ['Diga o nome uma vez. Olhou para você? "Isso!" e petisco.', 'Treine em lugares calmos e depois com distrações.', 'Nunca use o nome para dar bronca.'], 'Se ele não olhar, faça um som com a boca e recompense quando olhar.'],
    ['senta', 'Senta', 5, ['Segure o petisco perto do focinho e leve devagar para cima e para trás da cabeça.', 'Quando o bumbum encostar no chão, "isso!" e petisco.', 'Depois de algumas vezes, diga "senta" antes do gesto.'], 'Não empurre o bumbum dele: deixe ele descobrir sozinho.'],
    ['deita', 'Deita', 5, ['Com ele sentado, leve o petisco do focinho até o chão, entre as patas.', 'Quando deitar, "isso!" e petisco.', 'Adicione a palavra "deita" quando ele já fizer o movimento.'], 'Treine num tapete: em piso frio muitos cães não gostam de deitar.'],
    ['fica', 'Fica', 7, ['Peça "senta", mostre a mão aberta e diga "fica".', 'Espere 1 segundo e recompense. Aumente o tempo aos poucos.', 'Depois aumente a distância, um passo por vez.'], 'Volte até ele para recompensar, em vez de chamar.'],
    ['vem', 'Vem quando chamado', 7, ['Em casa, diga "vem!" com voz alegre e recompense muito quando chegar.', 'Treine com outra pessoa: cada um chama de um lado.', 'Nunca chame para algo ruim (banho, bronca).'], 'O "vem" é o comando que mais protege: vale o melhor petisco.'],
    ['guia', 'Passear sem puxar', 10, ['Puxou? Pare e fique parado até a guia afrouxar.', 'Guia frouxa: siga andando e recompense ao seu lado.', 'Mude de direção de vez em quando para ele prestar atenção em você.'], 'Peitoral com argola na frente ajuda; evite enforcador.'],
  ] },
  { id: 'caoComp', sp: ['Cachorro'], icon: '🏠', title: 'Cães: comportamento em casa', lessons: [
    ['xixi', 'Xixi no lugar certo', 7, ['Leve ao lugar do xixi ao acordar, depois de comer e de brincar.', 'Fez no lugar certo? Festa e petisco na hora.', 'Errou? Limpe com produto enzimático, sem bronca.'], 'Filhote segura o xixi mais ou menos 1 hora para cada mês de idade.'],
    ['morde', 'Mordidas de filhote', 5, ['Mordeu a mão? Diga "ai" e pare a brincadeira por alguns segundos.', 'Ofereça um mordedor no lugar e elogie quando ele morder o brinquedo.', 'Tenha brinquedos de roer em todos os cômodos.'], 'Morder é normal até uns 6 meses: troque de dentes.'],
    ['sozinho', 'Ficar sozinho com calma', 10, ['Saia por 1 minuto e volte, sem festa na saída nem na chegada.', 'Aumente o tempo aos poucos, ao longo de dias.', 'Deixe um brinquedo recheável só para esses momentos.'], 'Destruição, choro e xixi só quando sozinho podem ser ansiedade de separação: fale com o vet.'],
    ['late', 'Latidos demais', 7, ['Descubra o motivo: tédio, medo, alerta ou pedido de atenção.', 'Não grite junto: para ele, você está latindo também.', 'Recompense os momentos de silêncio e gaste energia com passeios e brincadeiras.'], 'Cão cansado e com a cabeça ocupada late bem menos.'],
    ['visitas', 'Não pular nas visitas', 5, ['Pulou? Vire de costas e cruze os braços.', 'As 4 patas no chão? Aí sim, carinho e atenção.', 'Peça "senta" quando alguém chegar.'], 'Combine com as visitas para todos fazerem igual.'],
  ] },
  { id: 'gato', sp: ['Gato'], icon: '🐱', title: 'Gatos: convivência feliz', lessons: [
    ['areia', 'Caixa de areia sem problemas', 5, ['Tenha uma caixa por gato, mais uma extra.', 'Retire as fezes todo dia e troque toda a areia regularmente.', 'Deixe em lugar calmo, longe da comida e da água.'], 'Xixi fora da caixa pode ser doença (como cistite): procure o vet antes de tudo.'],
    ['arranha', 'Arranhar o arranhador, não o sofá', 5, ['Coloque arranhadores perto do sofá e onde ele dorme. Arranhar é natural e necessário.', 'Esfregue erva-de-gato ou brinque com uma varinha perto do arranhador.', 'Cubra o sofá por um tempo com manta ou fita dupla face.'], 'Prefira arranhadores altos e firmes, que não balançam.'],
    ['brinca', 'Brincadeira diária', 10, ['Use varinha e imite uma presa: esconda, corra, pare.', 'Deixe ele pegar a "presa" no final.', 'Dê a comida logo depois: caçar, pegar, comer, dormir.'], '2 sessões de 10 minutos por dia reduzem arranhões, mordidas e travessuras à noite.'],
    ['mao', 'Morder ou arranhar a mão', 5, ['Nunca brinque com as mãos: use brinquedos.', 'Atacou a mão? Fique parado e pare a brincadeira.', 'Observe a cauda batendo e as orelhas para trás: é hora de parar o carinho.'], 'Muitos gatos gostam de carinho só na cabeça e nas bochechas.'],
    ['caixa', 'Caixa de transporte sem estresse', 7, ['Deixe a caixa aberta em casa, com manta e petiscos dentro.', 'Dê refeições perto e depois dentro dela.', 'Feche a porta por poucos segundos e aumente aos poucos.'], 'Assim a ida ao vet deixa de ser um susto.'],
    ['unha', 'Cortar unhas e escovar', 7, ['Toque as patinhas no carinho do dia a dia e recompense.', 'Corte só a ponta branca, uma ou duas unhas por vez.', 'Escove com sessões curtas, quando ele estiver calmo.'], 'Na dúvida de onde cortar, peça para o vet mostrar.'],
    ['novo', 'Apresentar um gato novo', 15, ['Deixe o novo num cômodo separado, com tudo dele, por alguns dias.', 'Troque cheiros: mantas e brinquedos de um para o outro.', 'Depois, se vejam por uma tela ou porta entreaberta, comendo petisco.'], 'Vá devagar: pode levar semanas. Bufar no começo é normal.'],
    ['alto', 'Casa boa para gato', 5, ['Ofereça lugares altos: prateleiras, nichos e topo de móveis.', 'Janela com tela para observar a rua.', 'Esconderijos e caminhas em lugares calmos.'], 'Gato que tem para onde subir e se esconder fica bem menos estressado.'],
  ] },
  { id: 'coelho', sp: ['Coelho', 'Roedor'], icon: '🐰', title: 'Coelhos e roedores: confiança', lessons: [
    ['chao', 'Ganhar a confiança', 10, ['Sente no chão e deixe ele vir até você.', 'Ofereça uma folha ou petisco na mão aberta.', 'Evite pegar por cima, como um predador faria.'], 'Paciência: alguns levam semanas para se soltar.'],
    ['pegar', 'Pegar no colo com segurança', 5, ['Apoie sempre o peito e o bumbum, perto do seu corpo.', 'Fique sentado ou perto do chão: uma queda pode quebrar a coluna.', 'Nunca pegue coelho pelas orelhas.'], 'Muitos coelhos não gostam de colo: carinho no chão também vale.'],
    ['caixaC', 'Caixa de areia para coelho', 7, ['Coloque a caixa no canto onde ele já costuma fazer.', 'Ponha feno em cima: coelhos comem e fazem ao mesmo tempo.', 'Use areia de papel ou madeira, nunca de gato aglomerante.'], 'A castração ajuda muito a marcar menos território.'],
    ['roer', 'Roer e cavar sem estrago', 5, ['Ofereça madeira própria, papelão e feno para roer.', 'Uma caixa com papel picado para cavar.', 'Proteja os fios da casa.'], 'Roer é necessário: os dentes crescem a vida toda.'],
  ] },
  { id: 'ave', sp: ['Ave'], icon: '🐦', title: 'Aves: convivência', lessons: [
    ['dedo', 'Subir no dedo', 7, ['Encoste o dedo de leve na barriga, logo acima das patas, e diga "sobe".', 'Subiu? Elogie e dê um petisco (semente preferida).', 'Treine perto da gaiola, em sessões curtas.'], 'Se ela morder, mexa o dedo devagar, sem puxar rápido.'],
    ['grito', 'Gritos demais', 7, ['Não responda ao grito (nem para brigar).', 'Dê atenção quando ela fizer sons tranquilos.', 'Mantenha horários fixos de luz e escuro (umas 10 a 12 horas de sono).'], 'Tédio é a causa mais comum: brinquedos e companhia ajudam.'],
    ['forragear', 'Brincar de procurar comida', 5, ['Esconda sementes em papel amassado ou rolo de papelão.', 'Comece fácil e dificulte aos poucos.', 'Troque os brinquedos de lugar toda semana.'], 'Na natureza, aves passam horas procurando comida.'],
  ] },
];
const trainDone = () => state.settings.trainDone || (state.settings.trainDone = {});
const trailsFor = () => TRAILS.filter((t) => !t.sp || hasSp(...t.sp));
function renderComportamento(tid, lid) {
  const t = TRAILS.find((x) => x.id === tid);
  if (t && lid) return renderLesson(t, lid);
  if (t) {
    setChrome(t.title, 'comportamento');
    const done = trainDone();
    view.innerHTML = `<div class="list">${t.lessons.map(([id, title, min], i) => { const ok = done[t.id + '.' + id];
      return `<div class="item" data-lesson="${id}"><div class="ico ${ok ? 'c3' : 'c' + ((i % 6) + 1)}">${ok ? '✓' : i + 1}</div><div class="body"><div class="t">${esc(title)}</div>
        <div class="s">${min} min${ok ? ' · concluída em ' + fmtD(ok) : ''}</div></div><div class="right">›</div></div>`; }).join('')}</div>`;
    view.querySelectorAll('[data-lesson]').forEach((el) => (el.onclick = () => go(`comportamento/${t.id}/${el.dataset.lesson}`)));
    return;
  }
  setChrome('Adestramento e comportamento', 'pets');
  const done = trainDone();
  view.innerHTML = `<p class="muted small" style="margin-top:0">Trilhas curtas, com reforço positivo. Faça uma lição por vez e marque quando o seu pet aprender.</p>
    <div class="list">${trailsFor().map((t) => { const n = t.lessons.filter(([id]) => done[t.id + '.' + id]).length, pct = Math.round((n / t.lessons.length) * 100);
      return `<div class="item" data-trail="${t.id}"><div class="ico c4">${t.icon}</div><div class="body"><div class="t">${esc(t.title)}</div>
        <div class="s">${n} de ${t.lessons.length} lições</div><div class="bar-wrap" style="margin-top:6px"><div class="bar" style="width:${pct}%"></div></div></div><div class="right">›</div></div>`; }).join('')}</div>
    <p class="muted small">Orientações gerais. Medo, agressividade ou mudança de comportamento de repente pedem uma consulta com o veterinário ou um adestrador.</p>`;
  view.querySelectorAll('[data-trail]').forEach((el) => (el.onclick = () => go('comportamento/' + el.dataset.trail)));
}
function renderLesson(t, lid) {
  const i = t.lessons.findIndex((l) => l[0] === lid); if (i < 0) return renderComportamento(t.id);
  const [id, title, min, steps, tip] = t.lessons[i], key = t.id + '.' + id, ok = trainDone()[key], next = t.lessons[i + 1];
  setChrome(title, 'comportamento/' + t.id);
  view.innerHTML = `<div class="card"><div class="small muted">${esc(t.title)} · lição ${i + 1} de ${t.lessons.length} · ${min} min</div>
      <ol class="steps">${steps.map((s) => `<li>${esc(s)}</li>`).join('')}</ol>
      <div class="tipbox">💡 ${esc(tip)}</div></div>
    <div class="row" style="margin-top:12px"><button class="btn ${ok ? '' : 'primary'}" id="lDone">${ok ? '↩️ Desmarcar' : '✓ Ele aprendeu!'}</button>
      ${next ? `<button class="btn" id="lNext">Próxima: ${esc(next[1])} ›</button>` : ''}</div>`;
  $('#lDone').onclick = async () => { const d = trainDone(); if (d[key]) delete d[key]; else d[key] = today(); await save(); toast(d[key] ? 'Muito bem! 🎉' : 'Desmarcada'); renderLesson(t, lid); };
  if (next) $('#lNext').onclick = () => go(`comportamento/${t.id}/${next[0]}`);
}
EXTRA_ROUTES.comportamento = (tid, lid) => renderComportamento(tid, lid);

/* ---------- Respiração em repouso (contador) e água por dia ---------- */
const catDog = (p) => isCat(p) || isDog(p);
function respLevel(p, rpm) {
  if (!catDog(p)) return null;
  return rpm > 40 ? { k: 'bad', t: 'Alta: procure o veterinário' } : rpm > 30 ? { k: 'warn', t: 'Acima do normal: conte de novo e avise o vet se repetir' } : { k: 'good', t: 'Normal (abaixo de 30)' };
}
const waterDay = (id, d) => state.records.filter((r) => r.type === 'agua' && r.petId === id && r.date === d).reduce((s, r) => s + (Number(r.ml) || 0), 0);
function homeHealthHTML(id) {
  const p = petById(id), rs = recsOf(id, 'resp').filter((r) => r.rpm);
  const last = rs[0], lv = last && respLevel(p, Number(last.rpm));
  const kg = lastKg(p), ref = kg ? Math.round(kg * 50) : null;
  const days = [...Array(7)].map((_, i) => addDays(today(), i - 6)), vals = days.map((d) => waterDay(id, d)), max = Math.max(...vals, ref || 0, 1);
  return `<div class="hh-grid">
    <div class="card hh"><b>🫁 Respiração em repouso</b>
      ${last ? `<div class="hh-v">${last.rpm}<small> /min</small></div><div class="small muted">${fmtD(last.date)}${last.time ? ' ' + last.time : ''}</div>${lv ? `<span class="badge ${lv.k}">${lv.t}</span>` : ''}`
        : `<div class="small muted" style="margin:6px 0">Conte com ele dormindo ou bem relaxado. O vet costuma pedir para gatos e cães com problema no coração.</div>`}
      ${rs.length > 1 ? `<div class="small muted" style="margin-top:4px">Antes: ${rs.slice(1, 5).map((r) => r.rpm).join(', ')}</div>` : ''}
      <button class="btn sm primary" data-breath style="margin-top:8px">⏱️ Contar agora</button></div>
    <div class="card hh"><b>💧 Água hoje</b><div class="hh-v">${vals[6]}<small> ml</small></div>
      ${ref ? `<div class="small muted">Referência: uns ${ref} ml/dia (com a água da comida úmida)</div>` : ''}
      <div class="wbars">${vals.map((v, i) => `<div class="wb" title="${fmtD(days[i])}: ${v} ml"><div style="height:${Math.round((v / max) * 100)}%"></div><span>${'DSTQQSS'[parseD(days[i]).getDay()]}</span></div>`).join('')}</div>
      <div class="row" style="margin-top:8px"><button class="btn sm" data-water="50">+50</button><button class="btn sm" data-water="100">+100</button><button class="btn sm" data-water="0">Outro</button></div></div>
  </div>`;
}
function bindHomeHealth(root, id) {
  const b = root.querySelector('[data-breath]'); if (b) b.onclick = () => openBreathCounter(id);
  root.querySelectorAll('[data-water]').forEach((x) => (x.onclick = async () => {
    const ml = Number(x.dataset.water);
    if (!ml) return openRecordForm({ type: 'agua', petId: id });
    const r = state.records.find((r) => r.type === 'agua' && r.petId === id && r.date === today());
    if (r) r.ml = (Number(r.ml) || 0) + ml; else state.records.push({ id: uid(), type: 'agua', petId: id, created: Date.now(), date: today(), ml });
    await save(); toast(`+${ml} ml 💧 Hoje: ${waterDay(id, today())} ml`); render();
  }));
}
function openBreathCounter(petId) {
  let pid = petId || (state.pets.length === 1 ? state.pets[0].id : null), secs = 30, n = 0, t0 = 0, timer = null, result = null;
  openModal({
    title: '🫁 Contar respiração', saveLabel: 'Salvar',
    body: `${!petId && state.pets.length > 1 ? `<div class="field"><label>Qual pet?</label><div class="chips" style="flex-wrap:wrap">${state.pets.map((p) => `<label class="chip"><input type="radio" name="bpet" value="${p.id}" hidden>${petIcon(p)} ${esc(p.name)}</label>`).join('')}</div></div>` : ''}
      <p class="small muted" style="margin-top:0">Com ele dormindo ou bem relaxado, toque no botão cada vez que o peito <b>sobe e desce</b> (isso é uma respiração).</p>
      <div class="field"><label>Tempo</label><div class="chips">${[15, 30, 60].map((x) => `<label class="chip ${x === 30 ? 'active' : ''}"><input type="radio" name="bsecs" value="${x}" ${x === 30 ? 'checked' : ''} hidden>${x} segundos</label>`).join('')}</div></div>
      <button type="button" class="breath-btn" id="bTap"><span id="bN">Toque para começar</span><small id="bT"></small></button>
      <div id="bRes" class="breath-res"></div>`,
    onOpen: () => {
      const chips = (name, cb) => document.querySelectorAll(`#modalBody input[name="${name}"]`).forEach((r) => (r.onchange = () => { document.querySelectorAll(`#modalBody input[name="${name}"]`).forEach((o) => o.parentElement.classList.toggle('active', o.checked)); cb(r.value); }));
      chips('bpet', (v) => (pid = v)); chips('bsecs', (v) => { if (!timer) secs = Number(v); });
      const finish = () => {
        clearInterval(timer); timer = null; result = Math.round(n * (60 / secs));
        const lv = respLevel(petById(pid), result);
        $('#bN').textContent = `${result} por minuto`; $('#bT').textContent = `${n} respirações em ${secs} s`;
        $('#bRes').innerHTML = (lv ? `<span class="badge ${lv.k}">${lv.t}</span>` : '') + `<div class="small muted" style="margin-top:6px">Toque em Salvar para guardar, ou no botão para contar de novo.</div>`;
        $('#bTap').classList.add('done');
      };
      $('#bTap').onclick = () => {
        if (!pid) { toast('Escolha o pet primeiro'); return; }
        if (!timer) { n = 0; result = null; t0 = Date.now(); $('#bRes').innerHTML = ''; $('#bTap').classList.remove('done');
          timer = setInterval(() => { const left = Math.max(0, secs - Math.floor((Date.now() - t0) / 1000)); $('#bT').textContent = `faltam ${left} s`; if (left <= 0) finish(); }, 200);
          $('#bN').textContent = '0'; $('#bT').textContent = `faltam ${secs} s`; if (navigator.vibrate) navigator.vibrate(30); return; }
        n++; $('#bN').textContent = String(n); if (navigator.vibrate) navigator.vibrate(15);
      };
    },
    onSave: async () => {
      if (timer) { toast('Espere o tempo acabar'); return false; }
      if (result == null || !pid) { toast('Faça a contagem primeiro'); return false; }
      state.records.push({ id: uid(), type: 'resp', petId: pid, created: Date.now(), date: today(), time: nowHM(), rpm: result, secs });
      await save(); toast('Respiração salva 🫁'); render();
    },
  });
  modal.addEventListener('close', () => { clearInterval(timer); timer = null; }, { once: true });
}
{ const _orf = openRecordForm; openRecordForm = function (rec) { if (rec && rec.type === 'resp' && !rec.id) return openBreathCounter(rec.petId); return _orf(rec); }; }

/* ================= Glicemia e insulina (pets diabéticos) ================= */
const GLU_MOMENTS = ['Jejum / antes da comida', 'Antes da insulina', '2 horas depois', '4 horas depois', '6 horas depois', '8 horas depois', 'Curva glicêmica', 'Sintoma (fraqueza, tremor)', 'Outro'];
TYPES.glicemia = {
  label: 'Glicemia', plural: 'Glicemia', icon: '🩸',
  fields: [F.date, { k: 'time', label: 'Hora', t: 'time', half: true, def: () => nowHM() }, { k: 'mgdl', label: 'Glicemia (mg/dL)', t: 'number', step: '1', req: true, half: true },
    { k: 'moment', label: 'Quando foi medida', t: 'select', opts: GLU_MOMENTS }, F.notes],
  title: (r) => `Glicemia ${Math.round(r.mgdl)} mg/dL${r.moment ? ' · ' + r.moment.toLowerCase() : ''}`,
};
TYPES.insulina = {
  label: 'Insulina', plural: 'Insulina', icon: '💉',
  fields: [F.date, { k: 'time', label: 'Hora', t: 'time', half: true, def: () => nowHM() }, { k: 'ui', label: 'Dose (unidades, UI)', t: 'number', step: '0.5', req: true, half: true },
    { k: 'name', label: 'Insulina', t: 'text', ph: 'ex: Caninsulin, Lantus' }, { k: 'ate', label: 'Comeu antes?', t: 'select', opts: ['Sim, comeu bem', 'Comeu pouco', 'Não comeu'] }, F.notes],
  title: (r) => `Insulina ${String(r.ui).replace('.', ',')} UI${r.name ? ' · ' + r.name : ''}`,
};
TYPE_COLOR.glicemia = 'c1'; TYPE_COLOR.insulina = 'c4';
if (typeof TYPE_PH !== 'undefined') { TYPE_PH.glicemia = 'drop-half'; TYPE_PH.insulina = 'syringe'; }
const hasGlu = (p) => p && (p.diabetic || state.records.some((r) => r.petId === p.id && (r.type === 'glicemia' || r.type === 'insulina')));
function gluRange(p) { return { min: Number(p.gluMin) || (isCat(p) ? 80 : 100), max: Number(p.gluMax) || (isCat(p) ? 300 : 250) }; }
function gluLevel(p, v) {
  const g = gluRange(p);
  if (v < 60) return { k: 'bad', t: 'Muito baixa: risco de hipoglicemia' };
  if (v < g.min) return { k: 'warn', t: 'Abaixo da faixa' };
  if (v > 400) return { k: 'bad', t: 'Muito alta' };
  if (v > g.max) return { k: 'warn', t: 'Acima da faixa' };
  return { k: 'ok', t: 'Dentro da faixa' };
}
function gluChart(p, days = 14) {
  const from = addDays(today(), -days + 1);
  const pts = recsOf(p.id, 'glicemia').filter((r) => r.mgdl && r.date >= from).map((r) => ({ r, t: parseD(r.date).getTime() + (r.time ? (Number(r.time.slice(0, 2)) * 60 + Number(r.time.slice(3, 5))) * 60000 : 12 * 3600000), v: Number(r.mgdl) })).sort((a, b) => a.t - b.t);
  if (!pts.length) return '';
  const g = gluRange(p), W = 600, H = 220, L = 40, R = 12, T = 12, B = 28;
  const x0 = parseD(from).getTime(), x1 = parseD(today()).getTime() + 864e5;
  const y1 = Math.max(450, ...pts.map((q) => q.v + 20)), y0 = 0;
  const X = (v) => L + ((v - x0) / (x1 - x0)) * (W - L - R), Y = (v) => T + (1 - (v - y0) / (y1 - y0)) * (H - T - B);
  let grid = `<rect x="${L}" y="${Y(g.max)}" width="${W - L - R}" height="${Y(g.min) - Y(g.max)}" fill="#d9f5e3" opacity=".7"/>`;
  for (const v of [0, 100, 200, 300, 400].filter((v) => v <= y1)) grid += `<line class="axis" x1="${L}" x2="${W - R}" y1="${Y(v)}" y2="${Y(v)}"/><text class="lbl" x="${L - 6}" y="${Y(v) + 4}" text-anchor="end">${v}</text>`;
  const path = pts.map((q, i) => `${i ? 'L' : 'M'}${X(q.t).toFixed(1)},${Y(q.v).toFixed(1)}`).join(' ');
  const col = (v) => ({ ok: '#3f8f6b', warn: '#94590f', bad: '#c2415d' })[gluLevel(p, v).k];
  return `<div class="card"><svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Gráfico de glicemia">${grid}<path class="line" d="${path}"/>
    ${pts.map((q) => `<circle cx="${X(q.t)}" cy="${Y(q.v)}" r="5" fill="${col(q.v)}"><title>${fmtD(q.r.date)} ${q.r.time || ''}: ${q.v} mg/dL</title></circle>`).join('')}
    <text class="lbl" x="${L}" y="${H - 8}">${fmtD(from)}</text><text class="lbl" x="${W - R}" y="${H - 8}" text-anchor="end">hoje</text></svg>
    <div class="small muted">Faixa verde = meta de ${g.min} a ${g.max} mg/dL. Últimos ${days} dias.</div></div>`;
}
function gluTabHTML(p) {
  const g = gluRange(p), gl = recsOf(p.id, 'glicemia'), ins = recsOf(p.id, 'insulina');
  const last = gl[0], lv = last && gluLevel(p, Number(last.mgdl));
  const insToday = ins.filter((r) => r.date === today());
  const curve = gl.filter((r) => r.date === today()).sort((a, b) => (a.time || '').localeCompare(b.time || ''));
  if (!hasGlu(p)) return `<details class="card glu-off"><summary>🩸 Glicemia e insulina</summary><p class="small muted">Para pets diabéticos: anote glicemia e insulina e veja o gráfico com a meta do veterinário.</p>
    <div class="row"><button class="btn sm primary" data-add="glicemia">🩸 Medir glicemia</button><button class="btn sm" data-add="insulina">💉 Anotar insulina</button></div></details>`;
  let h = `<div class="sec-h"><h2>🩸 Glicemia e insulina</h2></div><div class="hh-grid"><div class="card hh"><b>🩸 Última glicemia</b>${last ? `<div class="hh-v">${Math.round(last.mgdl)}<small> mg/dL</small></div>
      <div class="small muted">${fmtD(last.date)}${last.time ? ' ' + last.time : ''}${last.moment ? ' · ' + esc(last.moment) : ''}</div><span class="badge ${lv.k}">${lv.t}</span>`
      : '<div class="small muted" style="margin:6px 0">Nenhuma medição ainda.</div>'}
      <button class="btn sm primary" data-add="glicemia" style="margin-top:8px">🩸 Medir glicemia</button></div>
    <div class="card hh"><b>💉 Insulina hoje</b><div class="hh-v">${insToday.length}<small> dose(s)</small></div>
      <div class="small muted">${insToday.map((r) => `${r.time || ''} ${String(r.ui).replace('.', ',')} UI`).join(' · ') || 'Nenhuma dose anotada hoje'}</div>
      <button class="btn sm primary" data-add="insulina" style="margin-top:8px">💉 Anotar insulina</button></div></div>`;
  h += `<div class="sec-h"><h3>📈 Gráfico</h3><button type="button" class="btn sm ghost" id="gluRange">🎯 Meta: ${g.min}–${g.max}</button></div>` + (gluChart(p) || '<p class="muted small">O gráfico aparece com a primeira medição.</p>');
  if (curve.length > 1) h += `<h3>Curva de hoje</h3><div class="chips" style="flex-wrap:wrap">${curve.map((r) => `<span class="chip ${gluLevel(p, Number(r.mgdl)).k === 'ok' ? '' : 'active'}">${r.time || '?'} · ${Math.round(r.mgdl)}</span>`).join('')}</div>`;
  h += `<p class="small muted">A meta e a dose de insulina são definidas pelo veterinário. Para o app lembrar do horário da insulina, cadastre-a também em <b>Medicamentos</b> com os horários.</p>`;
  const list = gl.concat(ins).sort((a, b) => (b.date + (b.time || '')).localeCompare(a.date + (a.time || '')));
  if (list.length) h += `<details class="glu-list"><summary>Ver medições e doses (${list.length})</summary><div class="list">${list.slice(0, 60).map((r) => recordItem(r)).join('')}</div></details>`;
  return h;
}
function openGluRange(p) {
  const g = gluRange(p);
  openModal({ title: '🎯 Meta de glicemia', body: `<p class="small muted" style="margin-top:0">Use a faixa que o veterinário passou. O app avisa quando a medição sair dela.</p>
    <div class="field-row">${fieldHTML({ k: 'gmin', label: 'Mínimo (mg/dL)', t: 'number' }, g.min)}${fieldHTML({ k: 'gmax', label: 'Máximo (mg/dL)', t: 'number' }, g.max)}</div>`,
    onSave: async (fd) => { const a = num(fd.get('gmin')), b = num(fd.get('gmax')); if (!(a > 0 && b > a)) { toast('Confira os valores'); return false; }
      p.gluMin = a; p.gluMax = b; await save(); toast('Meta salva ✓'); render(); } });
}
function gluAlerts(p) {
  const out = [], r = recsOf(p.id, 'glicemia')[0];
  if (r && r.date >= addDays(today(), -2)) {
    const v = Number(r.mgdl), lv = gluLevel(p, v);
    if (lv.k === 'bad' && v < 60) out.push({ pet: p, level: 'bad', icon: '🩸', text: `${p.name}: glicemia ${v} mg/dL, muito baixa. Ofereça comida se estiver acordado e ligue para o veterinário agora. Não dê insulina` });
    else if (lv.k === 'bad') out.push({ pet: p, level: 'bad', icon: '🩸', text: `${p.name}: glicemia ${v} mg/dL, muito alta. Avise o veterinário` });
    else if (lv.k === 'warn') out.push({ pet: p, level: 'warn', icon: '🩸', text: `${p.name}: glicemia ${v} mg/dL, ${lv.t.toLowerCase()} (meta ${gluRange(p).min}–${gluRange(p).max})` });
  }
  const ins = recsOf(p.id, 'insulina')[0];
  if (ins && ins.ate === 'Não comeu' && ins.date === today()) out.push({ pet: p, level: 'warn', icon: '🩸', text: `${p.name} tomou insulina sem comer hoje. Fique de olho em fraqueza ou tremores` });
  return out;
}
{ const orig = smartAlerts; smartAlerts = function (petId) { const out = orig(petId); for (const p of state.pets) if ((!petId || p.id === petId) && hasGlu(p)) out.push(...gluAlerts(p)); return out; }; }
{ const origHook = petTabHook; petTabHook = function (id, tab, body) {
  if (tab === 'glicemia') tab = 'diario'; // links antigos
  const done = origHook(id, tab, body);
  if (tab === 'diario' && done) {
    const p = petById(id), box = document.createElement('div');
    box.className = 'glu-sec'; box.innerHTML = gluTabHTML(p);
    const hh = body.querySelector('.hh-grid');
    hh ? hh.after(box) : body.prepend(box);
    box.querySelectorAll('[data-add]').forEach((b) => (b.onclick = () => openRecordForm({ type: b.dataset.add, petId: id })));
    const gr = box.querySelector('#gluRange'); if (gr) gr.onclick = () => openGluRange(p);
    bindItems(box);
  }
  return done;
}; }

/* ================= Cronômetro de passeio, sono, treino ================= */
const ACT_KINDS = [['Passeio', '🦮', '#7cc4a4'], ['Sono', '🌙', '#a99be0'], ['Treino', '🎾', '#f0a35e'], ['Brincadeira', '🧶', '#ef8fb6']];
TYPES.atividade = {
  label: 'Atividade', plural: 'Atividades', icon: '⏱️',
  fields: [F.date, { k: 'time', label: 'Começou às', t: 'time', half: true }, { k: 'min', label: 'Duração (minutos)', t: 'number', step: '1', req: true, half: true },
    { k: 'kind', label: 'O quê', t: 'select', opts: ACT_KINDS.map((k) => k[0]), req: true }, F.notes],
  title: (r) => `${r.kind || 'Atividade'}: ${fmtMin(r.min)}`,
};
TYPE_COLOR.atividade = 'c2';
if (typeof TYPE_PH !== 'undefined') TYPE_PH.atividade = 'timer';
function fmtMin(m) { m = Math.round(Number(m) || 0); return m >= 60 ? `${Math.floor(m / 60)}h${m % 60 ? String(m % 60).padStart(2, '0') : ''}` : `${m} min`; }
const actTimer = () => { try { return JSON.parse(localStorage.getItem('mp-timer') || 'null'); } catch { return null; } };
const setActTimer = (t) => { if (t) localStorage.setItem('mp-timer', JSON.stringify(t)); else localStorage.removeItem('mp-timer'); updateTimerPill(); };
const timerSecs = (t) => Math.floor(((t.paused ? t.paused : Date.now()) - t.start - (t.pauseTotal || 0)) / 1000);
const mmss = (s) => `${Math.floor(s / 3600) ? Math.floor(s / 3600) + ':' : ''}${String(Math.floor(s / 60) % 60).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
function actDay(id, d, kind) { return recsOf(id, 'atividade').filter((r) => r.date === d && (!kind || r.kind === kind)).reduce((s, r) => s + (Number(r.min) || 0), 0); }
function actCardHTML(id) {
  const days = [...Array(7)].map((_, i) => addDays(today(), i - 6));
  const per = days.map((d) => ACT_KINDS.map(([k]) => actDay(id, d, k)));
  const tot = per.map((a) => a.reduce((s, x) => s + x, 0)), max = Math.max(...tot, 30);
  const t = actTimer(), mine = t && t.petId === id;
  return `<div class="card hh act-card"><b>⏱️ Atividade hoje</b><div class="hh-v">${fmtMin(tot[6])}</div>
    <div class="small muted">${ACT_KINDS.map(([k, e], i) => per[6][i] ? `${e} ${fmtMin(per[6][i])}` : '').filter(Boolean).join(' · ') || 'Nada cronometrado hoje'}</div>
    <div class="wbars act">${days.map((d, i) => `<div class="wb" title="${fmtD(d)}: ${fmtMin(tot[i])}"><div class="stack" style="height:${Math.round((tot[i] / max) * 100)}%">${ACT_KINDS.map(([k, e, c], j) => per[i][j] ? `<i style="flex:${per[i][j]};background:${c}"></i>` : '').join('')}</div><span>${'DSTQQSS'[parseD(d).getDay()]}</span></div>`).join('')}</div>
    <div class="small muted act-leg">${ACT_KINDS.map(([k, e, c]) => `<span><i style="background:${c}"></i>${k}</span>`).join('')}</div>
    <button class="btn sm primary" data-timer="${id}" style="margin-top:8px">${mine ? '⏱️ Ver cronômetro (' + mmss(timerSecs(t)) + ')' : '⏱️ Iniciar cronômetro'}</button></div>`;
}
function openTimer(petId) {
  let t = actTimer();
  if (t && petId && t.petId !== petId) { const o = petById(t.petId); appConfirm(`Já tem um cronômetro rodando${o ? ' para ' + o.name : ''}.`, { title: 'Cronômetro em andamento', ok: 'Abrir ele', cancel: 'Voltar' }).then((y) => y && openTimer()); return; }
  let pid = t ? t.petId : petId || (state.pets.length === 1 ? state.pets[0].id : null), kind = t ? t.kind : 'Passeio', iv = null;
  const body = `${!t && !petId && state.pets.length > 1 ? `<div class="field"><label>Qual pet?</label><div class="chips" style="flex-wrap:wrap">${state.pets.map((p) => `<label class="chip"><input type="radio" name="tpet" value="${p.id}" hidden>${petIcon(p)} ${esc(p.name)}</label>`).join('')}</div></div>` : pid ? `<p style="margin-top:0"><b>${esc(petById(pid).name)}</b></p>` : ''}
    <div class="field"><label>O quê</label><div class="chips" style="flex-wrap:wrap">${ACT_KINDS.map(([k, e]) => `<label class="chip ${k === kind ? 'active' : ''}"><input type="radio" name="tkind" value="${k}" ${k === kind ? 'checked' : ''} hidden>${e} ${k}</label>`).join('')}</div></div>
    <div class="timer-face" id="tFace">00:00</div>
    <div class="row" style="justify-content:center"><button type="button" class="btn primary" id="tGo"></button><button type="button" class="btn" id="tStop">⏹️ Parar e salvar</button><button type="button" class="btn ghost" id="tDiscard">Descartar</button></div>
    <p class="small muted" style="text-align:center">Pode fechar esta tela ou o app: o tempo continua contando.</p>`;
  const paint = () => {
    t = actTimer();
    $('#tFace') && ($('#tFace').textContent = t ? mmss(timerSecs(t)) : '00:00');
    if ($('#tGo')) $('#tGo').textContent = !t ? '▶️ Começar' : t.paused ? '▶️ Continuar' : '⏸️ Pausar';
    if ($('#tStop')) $('#tStop').hidden = !t; if ($('#tDiscard')) $('#tDiscard').hidden = !t;
  };
  openModal({ title: '⏱️ Cronômetro', body, onOpen: () => {
    document.querySelectorAll('#modalBody input[name="tpet"]').forEach((r) => (r.onchange = () => { pid = r.value; document.querySelectorAll('#modalBody input[name="tpet"]').forEach((o) => o.parentElement.classList.toggle('active', o.checked)); }));
    document.querySelectorAll('#modalBody input[name="tkind"]').forEach((r) => (r.onchange = () => { kind = r.value; document.querySelectorAll('#modalBody input[name="tkind"]').forEach((o) => o.parentElement.classList.toggle('active', o.checked)); const c = actTimer(); if (c) setActTimer({ ...c, kind }); }));
    $('#tGo').onclick = () => {
      const c = actTimer();
      if (!c) { if (!pid) return toast('Escolha o pet'); setActTimer({ petId: pid, kind, start: Date.now(), date: today(), time: nowHM(), pauseTotal: 0 }); }
      else if (c.paused) setActTimer({ ...c, pauseTotal: (c.pauseTotal || 0) + (Date.now() - c.paused), paused: null });
      else setActTimer({ ...c, paused: Date.now() });
      paint();
    };
    $('#tStop').onclick = async () => {
      const c = actTimer(); if (!c) return;
      const min = Math.max(1, Math.round(timerSecs(c) / 60));
      state.records.push({ id: uid(), type: 'atividade', petId: c.petId, created: Date.now(), date: c.date, time: c.time, min, kind: c.kind });
      setActTimer(null); clearInterval(iv); modal.close(); await save(); toast(`${c.kind}: ${fmtMin(min)} salvo ✓`); render();
    };
    $('#tDiscard').onclick = async () => { if (!(await appConfirm('O tempo contado será perdido.', { title: 'Descartar este tempo?', ok: 'Descartar', danger: true }))) return; setActTimer(null); paint(); };
    paint(); iv = setInterval(() => (modal.open ? paint() : clearInterval(iv)), 1000);
  } });
}
function updateTimerPill() {
  let el = $('#timerPill'); const t = actTimer();
  if (!t) { el && el.remove(); return; }
  if (!el) { el = document.createElement('button'); el.id = 'timerPill'; el.className = 'timer-pill'; el.onclick = () => openTimer(); document.body.appendChild(el); }
  const p = petById(t.petId), k = ACT_KINDS.find((x) => x[0] === t.kind) || ACT_KINDS[0];
  el.textContent = `${k[1]} ${p ? p.name + ' · ' : ''}${mmss(timerSecs(t))}${t.paused ? ' ⏸' : ''}`;
}
setInterval(updateTimerPill, 1000); setTimeout(updateTimerPill, 500);
{ const origHH = homeHealthHTML, origBHH = bindHomeHealth;
  homeHealthHTML = (id) => origHH(id).replace(/<\/div>\s*$/, actCardHTML(id) + '</div>');
  bindHomeHealth = (root, id) => { origBHH(root, id); root.querySelectorAll('[data-timer]').forEach((b) => (b.onclick = () => openTimer(b.dataset.timer))); }; }
{ const origOpen = openRecordForm; openRecordForm = function (rec) {
  if (rec.type === 'atividade' && !rec.id) {
    if (actTimer()) return openTimer(rec.petId);
    return appConfirm('Quer marcar o tempo agora com o cronômetro, ou digitar quanto tempo durou?', { title: '⏱️ Atividade', ok: '⏱️ Usar cronômetro', cancel: '✏️ Digitar o tempo' }).then((y) => (y ? openTimer(rec.petId) : origOpen(rec)));
  }
  return origOpen(rec); }; }

/* ================= Clicker e apito (adestramento) ================= */
let audioCtx = null;
function actx() { audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)(); if (audioCtx.state === 'suspended') audioCtx.resume(); return audioCtx; }
function playClick() {
  const ac = actx(), t0 = ac.currentTime;
  for (const [dt, f] of [[0, 3200], [0.045, 2600]]) { // "clique-claque" do clicker de plástico
    const len = Math.floor(ac.sampleRate * 0.03), buf = ac.createBuffer(1, len, ac.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 6);
    const src = ac.createBufferSource(), bp = ac.createBiquadFilter(), g = ac.createGain();
    src.buffer = buf; bp.type = 'bandpass'; bp.frequency.value = f; bp.Q.value = 2.5; g.gain.value = 2.2;
    src.connect(bp).connect(g).connect(ac.destination); src.start(t0 + dt);
  }
  navigator.vibrate?.(15);
}
function playWhistle(kind = 'chamar') {
  const ac = actx(), t0 = ac.currentTime, o = ac.createOscillator(), g = ac.createGain(), lfo = ac.createOscillator(), lg = ac.createGain();
  o.type = 'sine'; lfo.frequency.value = 7; lg.gain.value = kind === 'chamar' ? 60 : 0;
  lfo.connect(lg).connect(o.frequency);
  const f = o.frequency;
  if (kind === 'chamar') { f.setValueAtTime(2400, t0); f.linearRampToValueAtTime(3300, t0 + 0.35); f.setValueAtTime(2400, t0 + 0.5); f.linearRampToValueAtTime(3300, t0 + 0.85); }
  else { f.setValueAtTime(3000, t0); }
  const dur = kind === 'chamar' ? 0.9 : 0.6;
  g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(0.35, t0 + 0.03); g.gain.setValueAtTime(0.35, t0 + dur - 0.08); g.gain.linearRampToValueAtTime(0, t0 + dur);
  o.connect(g).connect(ac.destination); o.start(t0); lfo.start(t0); o.stop(t0 + dur); lfo.stop(t0 + dur);
}
function clickerHTML() {
  return `<div class="card clicker"><div class="ck-h"><b>🔔 Clicker e apito</b><span class="small muted">Aumente o volume do celular</span></div>
    <div class="ck-row"><button type="button" class="ck-btn ck-click" data-snd="click">Clique!</button>
      <div class="ck-side"><button type="button" class="btn" data-snd="chamar">📣 Apito: chamar</button><button type="button" class="btn" data-snd="parar">✋ Apito curto</button></div></div>
    <details class="small"><summary>Como usar o clicker</summary><ol class="steps">
      <li>Primeiro "carregue" o clicker: clique e dê um petisco na hora, umas 10 vezes seguidas, sem pedir nada.</li>
      <li>Depois, peça o comando (ex: senta). No instante em que ele acertar, clique e dê o petisco.</li>
      <li>O clique marca o momento exato do acerto. Sessões curtas, de 3 a 5 minutos, funcionam melhor.</li>
      <li>Apito: use sempre o mesmo som para chamar e recompense quando ele vier.</li></ol></details></div>`;
}
function bindClicker(root = view) {
  root.querySelectorAll('[data-snd]').forEach((b) => (b.onpointerdown = (e) => { e.preventDefault(); const k = b.dataset.snd; k === 'click' ? playClick() : playWhistle(k); b.classList.add('hit'); setTimeout(() => b.classList.remove('hit'), 120); }));
}
{ const origRC = renderComportamento, origRL = renderLesson;
  renderComportamento = function (tid, lid) { origRC(tid, lid); if (!tid) { view.insertAdjacentHTML('afterbegin', clickerHTML()); bindClicker(); } };
  renderLesson = function (t, lid) { origRL(t, lid); view.insertAdjacentHTML('beforeend', clickerHTML()); bindClicker(); };
  EXTRA_ROUTES.comportamento = (tid, lid) => renderComportamento(tid, lid); }

/* ================= Check-in do mês (5 perguntas para notar doença cedo) ================= */
const CHECKIN_Q = [
  ['apetite', '🍽️', 'Apetite', 'Está comendo como sempre? (nem bem menos, nem muito mais)'],
  ['agua', '💧', 'Água', 'Está bebendo a mesma quantidade de água de sempre?'],
  ['xixi', '🚽', 'Xixi', 'Xixi igual? (sem fazer mais vezes, bolas maiores na areia ou fora do lugar)'],
  ['pelo', '✨', 'Pelo e higiene', 'Pelo bonito e se limpando como antes? (sem pelo feio nem lambendo demais um lugar)'],
  ['humor', '⚡', 'Comportamento', 'Ativo como sempre? (sem se esconder, dormir mais, brincar ou pular menos)'],
];
TYPES.checkin = {
  label: 'Check-in do mês', plural: 'Check-ins', icon: '📋',
  fields: [F.date, F.notes],
  title: (r) => { const ch = CHECKIN_Q.filter(([k]) => r.a?.[k] === 'mudou').map((q) => q[2].toLowerCase()); return ch.length ? `Check-in do mês: mudou ${ch.join(', ')}` : 'Check-in do mês: tudo normal ✓'; },
};
TYPE_COLOR.checkin = 'c5';
if (typeof TYPE_PH !== 'undefined') TYPE_PH.checkin = 'clipboard-text';
{ const tf = typeFits; typeFits = (k) => k !== 'checkin' && tf(k); }
const monthKey = (d = today()) => d.slice(0, 7);
const checkinOf = (id, m = monthKey()) => recsOf(id, 'checkin').find((r) => (r.date || '').slice(0, 7) === m);
function openCheckin(petId, rec) {
  const p = petById(petId), a = { ...(rec?.a || {}) };
  openModal({ title: `📋 Check-in do mês · ${p.name}`, saveLabel: 'Salvar check-in', onDelete: rec ? async () => { state.records = state.records.filter((x) => x !== rec); await save(); render(); } : null,
    body: `<p class="small muted" style="margin-top:0">Gatos e cães escondem quando estão doentes. Responder isto uma vez por mês ajuda a notar mudanças cedo. Compare com o mês passado.</p>
      ${CHECKIN_Q.map(([k, e, t, q]) => `<div class="field ci-q"><label><b>${e} ${t}</b> · ${q}</label><div class="chips">
        <label class="chip ${a[k] === 'ok' ? 'active' : ''}"><input type="radio" name="ci_${k}" value="ok" ${a[k] === 'ok' ? 'checked' : ''} hidden>Igual</label>
        <label class="chip warnchip ${a[k] === 'mudou' ? 'active' : ''}"><input type="radio" name="ci_${k}" value="mudou" ${a[k] === 'mudou' ? 'checked' : ''} hidden>Mudou</label></div></div>`).join('')}
      ${fieldHTML({ k: 'notes', label: 'O que mudou? (opcional)', t: 'textarea' }, rec?.notes)}`,
    onOpen: () => document.querySelectorAll('#modalBody .ci-q input').forEach((r) => (r.onchange = () => r.closest('.chips').querySelectorAll('input').forEach((o) => o.parentElement.classList.toggle('active', o.checked)))),
    onSave: async (fd) => {
      const ans = Object.fromEntries(CHECKIN_Q.map(([k]) => [k, fd.get('ci_' + k) || '']));
      if (CHECKIN_Q.some(([k]) => !ans[k])) { toast('Responda as 5 perguntas'); return false; }
      if (rec) Object.assign(rec, { a: ans, notes: (fd.get('notes') || '').trim() });
      else state.records.push({ id: uid(), type: 'checkin', petId, created: Date.now(), date: today(), a: ans, notes: (fd.get('notes') || '').trim() });
      await save();
      const n = Object.values(ans).filter((v) => v === 'mudou').length;
      toast(n ? `Salvo ✓ ${n} mudança(s): vale comentar com o vet` : 'Salvo ✓ Tudo normal este mês 💕'); render();
    } });
}
function checkinCardHTML(id) {
  const r = checkinOf(id), last = recsOf(id, 'checkin')[0];
  const mes = new Date(today() + 'T12:00').toLocaleDateString('pt-BR', { month: 'long' });
  const ch = r ? CHECKIN_Q.filter(([k]) => r.a?.[k] === 'mudou') : [];
  return `<div class="card hh ci-card"><b>📋 Check-in do mês</b>
    ${r ? `<div class="small" style="margin:6px 0">Feito em ${fmtD(r.date)}: ${ch.length ? `<span class="badge warn">mudou ${ch.map((q) => q[2].toLowerCase()).join(', ')}</span>` : '<span class="badge ok">tudo normal</span>'}</div>
        <button class="btn sm" data-checkin="${id}" data-rec="${r.id}">Ver ou editar</button>`
      : `<div class="small muted" style="margin:6px 0">5 perguntas rápidas para notar doença cedo. Ainda não feito em ${mes}.${last ? ` Último: ${fmtD(last.date)}.` : ''}</div>
        <button class="btn sm primary" data-checkin="${id}">📋 Fazer agora (1 min)</button>`}</div>`;
}
{ const origSA = smartAlerts; smartAlerts = function (petId) {
  const out = origSA(petId);
  for (const p of state.pets) {
    if (petId && p.id !== petId) continue;
    const r = recsOf(p.id, 'checkin')[0];
    if (r && r.date >= addDays(today(), -35)) { const ch = CHECKIN_Q.filter(([k]) => r.a?.[k] === 'mudou'); if (ch.length) out.push({ pet: p, level: ch.length >= 2 ? 'bad' : 'warn', icon: '📋', text: `${p.name}: no check-in do mês você notou mudança em ${ch.map((q) => q[2].toLowerCase()).join(', ')}. Vale contar ao veterinário` }); }
  }
  return out; }; }
{ const origOpen2 = openRecordForm; openRecordForm = function (rec) { if (rec.type === 'checkin') return openCheckin(rec.petId, rec.id ? rec : null); return origOpen2(rec); }; }
{ const origHH2 = homeHealthHTML, origBHH2 = bindHomeHealth;
  homeHealthHTML = (id) => origHH2(id).replace(/<\/div>\s*$/, checkinCardHTML(id) + '</div>');
  bindHomeHealth = (root, id) => { origBHH2(root, id); root.querySelectorAll('[data-checkin]').forEach((b) => (b.onclick = (e) => { e.stopPropagation(); openCheckin(b.dataset.checkin, b.dataset.rec ? state.records.find((x) => x.id === b.dataset.rec) : null); })); }; }

/* ================= Tratamento longo: "Dia 23 de 84" e frascos que restam ================= */
/* Doses dadas desde o início (inclusive as antigas que já saíram da lista) */
const medGiven = (r) => (r.dosesPruned || 0) + Object.values(r.doses || {}).filter((v) => v && v !== 'skip').length;
function treatInfo(r) {
  if (r.type !== 'remedio') return null;
  const out = {};
  if (Number(r.days) > 1 && r.date <= today()) {
    const end = addDays(r.date, Number(r.days) - 1);
    if (end >= today()) { out.day = diffDays(today(), r.date) + 1; out.total = Number(r.days); out.left = diffDays(end, today()); }
  }
  const per = Number(r.perPack), packs = Number(r.packs);
  if (per > 0 && packs > 0) {
    // "frascos que você tem" vale a partir de quando foi preenchido: só desconta as doses dadas depois disso
    const given = Math.max(0, medGiven(r) - (Number(r.packsBase) || 0));
    const rem = Math.max(0, per * packs - given);
    out.dosesLeft = rem; out.packsLeft = Math.round((rem / per) * 10) / 10;
    const perDay = medTimes(r).length || 0;
    if (perDay && out.left != null) { out.need = perDay * (out.left + 1); out.short = rem < out.need; }
    else if (perDay) out.daysLeft = Math.floor(rem / perDay);
  }
  return Object.keys(out).length ? out : null;
}
function treatLabel(r) {
  const t = treatInfo(r); if (!t) return '';
  const a = [];
  if (t.day) a.push(`Dia ${t.day} de ${t.total}`);
  if (t.dosesLeft != null) a.push(`restam ${String(t.packsLeft).replace('.', ',')} frasco(s) · ${t.dosesLeft} dose(s)${t.short ? ' · ⚠️ vai faltar, compre mais' : t.daysLeft != null ? ` · dá para ~${t.daysLeft} dia(s)` : ''}`);
  return a.join(' · ');
}
{ const origMS = medStatus; medStatus = function (r) { const s = origMS(r); const t = r.type === 'remedio' && s.active ? treatInfo(r) : null;
    if (t?.day) s.label = `Dia ${t.day} de ${t.total} · faltam ${t.left} dia(s)`;
    s.progress = t?.day ? Math.round((t.day / t.total) * 100) : null; return s; }; }
{ const origSA2 = smartAlerts; smartAlerts = function (petId) { const out = origSA2(petId);
  for (const r of state.records) { if (r.type !== 'remedio' || (petId && r.petId !== petId)) continue; const p = petById(r.petId); if (!p || !medStatus(r).active) continue;
    const t = treatInfo(r); if (t?.short) out.push({ pet: p, level: 'warn', icon: '💊', text: `${p.name}: ${r.name} vai acabar antes do fim do tratamento (restam ${t.dosesLeft} doses, precisa de ${t.need}). Compre mais` }); }
  return out; }; }

function treatHTML(r) {
  if (r.type !== 'remedio' || !medStatus(r).active) return '';
  const t = treatInfo(r); if (!t) return '';
  let h = '';
  if (t.day) h += `<div class="tr-bar"><div style="width:${Math.round((t.day / t.total) * 100)}%"></div></div>`;
  if (t.dosesLeft != null) {
    const packs = Number(r.packs), pl = t.packsLeft, plTxt = Number.isInteger(pl) ? pl : String(pl).replace('.', ',');
    const perDay = medTimes(r).length || 0, lasts = perDay ? Math.floor(t.dosesLeft / perDay) : null;
    h += `<div class="tr-line">${ph('jar', 'inl')} Frascos: restam ${plTxt} de ${packs} (cerca de ${t.dosesLeft} dose${t.dosesLeft === 1 ? '' : 's'})</div>`;
    if (t.short) h += `<div class="tr-warn">⚠️ Vai faltar, compre mais: dá para mais ${lasts} dia(s), mas o tratamento ainda tem ${t.left} dia(s)</div>`;
    else if (lasts != null && t.left == null && lasts <= 7) h += `<div class="tr-warn">⚠️ Acaba em ${lasts} dia(s): compre mais</div>`;
  }
  return h;
}

/* ================= Limite diário de petiscos ================= */
TYPES.petisco = {
  label: 'Petiscos do dia', plural: 'Petiscos', icon: '🍪',
  fields: [F.date, { k: 'n', label: 'Quantos petiscos', t: 'number', half: true }, F.notes],
  title: (r) => `Petiscos: ${Number(r.n) || 0}${r.max ? ` de ${r.max}` : ''}${r.max && Number(r.n) > Number(r.max) ? ' (passou do limite)' : ''}`,
};
TYPE_COLOR.petisco = 'c4';
if (typeof TYPE_PH !== 'undefined') TYPE_PH.petisco = 'cookie';
{ const tf = typeFits; typeFits = (k) => k !== 'petisco' && tf(k); }
const treatRec = (id, d = today()) => recsOf(id, 'petisco').find((r) => r.date === d);
const treatCount = (id, d = today()) => Number(treatRec(id, d)?.n) || 0;
async function addTreat(id, delta) {
  const p = petById(id), max = Number(p.treatMax) || 0;
  let r = treatRec(id);
  if (!r) { if (delta < 0) return; r = { id: uid(), type: 'petisco', petId: id, created: Date.now(), date: today(), n: 0 }; state.records.push(r); }
  r.n = Math.max(0, (Number(r.n) || 0) + delta); if (max) r.max = max;
  if (!r.n) state.records = state.records.filter((x) => x !== r);
  await save(); render();
  if (delta > 0 && max && r.n > max) toast(`⚠️ ${p.name} passou do limite: ${r.n} de ${max} petiscos hoje`);
  else if (delta > 0 && max && r.n === max) toast(`🍪 ${p.name} chegou ao limite de hoje (${max})`);
  else if (delta > 0) toast(`🍪 Petisco anotado (${r.n} hoje)`);
}
function openTreatLimit(id) {
  const p = petById(id);
  openModal({ title: `🍪 Limite de petiscos · ${p.name}`, saveLabel: 'Salvar limite',
    body: `<p class="small muted" style="margin-top:0">Petiscos devem ser no máximo 10% do que o pet come no dia. O veterinário pode dizer o número certo para ${esc(p.name)}, principalmente se estiver acima do peso.</p>
      ${fieldHTML({ k: 'treatMax', label: 'Quantos petiscos por dia, no máximo?', t: 'number' }, p.treatMax || '')}
      <p class="small muted">Deixe em branco para só contar, sem limite.</p>`,
    onSave: async (fd) => {
      const v = parseInt(String(fd.get('treatMax') || '').replace(/\D/g, ''), 10);
      p.treatMax = v > 0 ? v : null; const r = treatRec(id); if (r) r.max = p.treatMax || undefined;
      await save(); toast(p.treatMax ? `Limite salvo ✓ ${p.treatMax} por dia` : 'Sem limite ✓'); render();
    } });
}
function treatCardHTML(id) {
  const p = petById(id), max = Number(p.treatMax) || 0, n = treatCount(id), over = max && n > max;
  const days = [...Array(7)].map((_, i) => addDays(today(), i - 6)), cnt = days.map((d) => treatCount(id, d));
  const top = Math.max(...cnt, max, 1), overDays = max ? cnt.filter((c) => c > max).length : 0;
  const dots = max ? [...Array(Math.max(max, n))].map((_, i) => `<i class="${i < n ? (i >= max ? 'over' : 'on') : ''}"></i>`).join('') : '';
  return `<div class="card hh tc-card"><div class="row" style="justify-content:space-between;align-items:center;gap:6px"><b>🍪 Petiscos hoje</b>
      <button class="btn sm ghost" data-treatlim="${id}">${max ? `Limite: ${max}/dia` : 'Definir limite'}</button></div>
    <div class="tc-main"><button class="btn tc-btn" data-treat="${id}" data-d="-1" aria-label="Tirar um" ${n ? '' : 'disabled'}>−</button>
      <div class="tc-n ${over ? 'over' : ''}">${n}${max ? `<small> de ${max}</small>` : ''}</div>
      <button class="btn primary tc-btn" data-treat="${id}" data-d="1" aria-label="Dei um petisco">+</button></div>
    ${dots ? `<div class="tc-dots">${dots}</div>` : ''}
    ${over ? `<div class="tr-warn">⚠️ Passou do limite de hoje em ${n - max}. Que tal trocar o próximo por carinho ou brincadeira?</div>` : max && n === max ? `<div class="small" style="color:var(--ok,#2f8f5b);margin-top:6px">✓ Chegou ao limite de hoje</div>` : ''}
    <div class="small muted" style="margin-top:8px">Últimos 7 dias</div><div class="wbars act tc-week">${days.map((d, i) => `<div class="wb" title="${fmtD(d)}: ${cnt[i]}"><div class="stack" style="height:${Math.round((cnt[i] / top) * 100)}%"><i style="flex:1;background:${max && cnt[i] > max ? '#f2a7a7' : '#f7c9a0'}"></i></div><span>${'DSTQQSS'[parseD(d).getDay()]}</span></div>`).join('')}</div>
    <div class="small muted">${max ? (overDays ? `Passou do limite em ${overDays} dia(s) nesta semana` : 'Dentro do limite a semana toda 💕') : 'Toque + a cada petisco que der'}</div></div>`;
}
{ const origSA3 = smartAlerts; smartAlerts = function (petId) {
  const out = origSA3(petId);
  for (const p of state.pets) {
    if (petId && p.id !== petId) continue;
    const max = Number(p.treatMax) || 0, n = treatCount(p.id);
    if (max && n > max) out.push({ pet: p, level: 'warn', icon: '🍪', text: `${p.name} já ganhou ${n} petiscos hoje (limite ${max})` });
  }
  return out; }; }
{ const origHook3 = petTabHook; petTabHook = function (id, tab, body) {
  const done = origHook3(id, tab, body);
  if (tab === 'alimentacao' && !done) queueMicrotask(() => {
    if (body.querySelector('.tc-card')) return;
    const box = document.createElement('div'); box.className = 'tc-wrap'; box.innerHTML = treatCardHTML(id); body.prepend(box);
    box.querySelectorAll('[data-treat]').forEach((b) => (b.onclick = (e) => { e.stopPropagation(); addTreat(b.dataset.treat, Number(b.dataset.d)); }));
    box.querySelectorAll('[data-treatlim]').forEach((b) => (b.onclick = (e) => { e.stopPropagation(); openTreatLimit(b.dataset.treatlim); }));
  });
  return done;
}; }

/* ================= Gastos: fixos que se repetem, custo por pet, reembolso do convênio, previsão ================= */
const REPEAT_STEP = { 'Todo mês': 1, 'A cada 2 meses': 2, 'A cada 3 meses': 3, 'Todo ano': 12 };
const REPEAT_FIELD = { k: 'repeat', label: 'Gasto fixo (repete sozinho)', t: 'select', req: true, def: () => 'Não se repete', opts: ['Não se repete', ...Object.keys(REPEAT_STEP)] };
const REIMB_OPTS = ['Não tem', 'Vou pedir', 'Já pedi', 'Recebido'];
const REIMB_FIELDS = [{ k: 'reimb', label: 'Reembolso do convênio', t: 'select', req: true, def: () => 'Não tem', opts: REIMB_OPTS, half: true }, { k: 'reimbVal', label: 'Valor que voltou (R$)', t: 'money', half: true }];
const hasPlans = () => state.pets.some((p) => p.plan && (p.plan.op || p.plan.name));
{ const df = TYPES.despesa.fields; const i = df.findIndex((x) => x.k === 'installments'); df.splice(i + 1, 0, REPEAT_FIELD); }
for (const t of ['saude', 'vacina', 'remedio', 'despesa']) {
  const base = TYPES[t].fields;
  Object.defineProperty(TYPES[t], 'fields', { configurable: true, get() {
    if (!hasPlans()) return base;
    const out = base.slice(), i = out.findIndex((x) => x.k === 'notes') - 1;
    out.splice(i + 1, 0, ...REIMB_FIELDS); return out;
  } });
}
const isFixed = (r) => r.type === 'despesa' && REPEAT_STEP[r.repeat] && !r.fromRepeat;
const reimbOn = (r) => r.reimb && r.reimb !== 'Não tem';
function runRepeats() {
  const t = today(); let n = 0; const gids = {};
  for (const r of state.records.filter(isFixed)) {
    const step = REPEAT_STEP[r.repeat]; let k = (r.repeatN || 0) + 1;
    for (let d = addMonthsTo(r.date, k * step); d <= t && k < 600; k++, d = addMonthsTo(r.date, k * step)) {
      const c = { ...r, id: uid(), date: d, created: Date.now(), fromRepeat: r.id, repeat: 'Não se repete', repeatN: undefined, reimb: undefined, reimbVal: undefined };
      delete c.fileIds; delete c.fileId;
      if (r.groupId) c.groupId = gids[r.groupId + d] || (gids[r.groupId + d] = uid());
      state.records.push(c); r.repeatN = k; n++;
    }
  }
  return n;
}
/* Mensalidade do convênio (Plano de saúde na ficha do pet) vira gasto fixo mensal daquele pet.
   O vínculo fica em p.plan.fixedId; mudar o valor encerra o fixo antigo e abre outro (o histórico fica com o valor antigo). */
const PLAN_CAT = 'Plano de saúde';
function planFixedName(c) { return 'Mensalidade do convênio' + (c && c.op ? ' · ' + c.op : ''); }
function planAnchor(c) {
  const t = today();
  if (c.start && c.start > t) return c.start;
  const day = Number((c.start || t).slice(8, 10)), ym = t.slice(0, 7) + '-01';
  const clamp = (first) => { const [y, m] = first.split('-').map(Number); const last = new Date(y, m, 0).getDate(); return first.slice(0, 8) + String(Math.min(day, last)).padStart(2, '0'); };
  let d = clamp(ym);
  if (d > t) d = clamp(addMonthsTo(ym, -1));
  if (c.start && d < c.start) d = c.start;
  return d;
}
function planPrice(c) { const v = c && c.price ? num(c.price, true) : null; return v > 0 ? Math.round(v * 100) / 100 : null; }
// para a repetição; se a primeira mensalidade ainda nem chegou, some com ela
function stopPlanFixed(rec) {
  if (rec.date > today() && !rec.repeatN) { state.records = state.records.filter((r) => r !== rec); return; }
  rec.repeat = 'Não se repete'; rec.edited = Date.now();
}
function syncPlanExpense(p, oldPlan) {
  const c = p.plan, price = planPrice(c), oldPrice = planPrice(oldPlan);
  const fid = (c && c.fixedId) || (oldPlan && oldPlan.fixedId);
  let rec = fid && state.records.find((r) => r.id === fid);
  // já existe um fixo de plano de saúde lançado à mão para este pet? usa ele em vez de duplicar
  if (!rec && !fid) rec = state.records.find((r) => isFixed(r) && r.petId === p.id && r.category === PLAN_CAT);
  const active = rec && isFixed(rec);
  if (!price) { if (active) stopPlanFixed(rec); if (c) delete c.fixedId; return; }
  if (rec && price === Number(rec.cost)) { c.fixedId = rec.id; if (active) rec.name = planFixedName(c); return; }
  if (fid && price === oldPrice) { c.fixedId = fid; return; } // valor igual: respeita se a pessoa parou ou apagou
  let date = planAnchor(c);
  if (active) { date = rec.date > today() && !rec.repeatN ? rec.date : addMonthsTo(rec.date, ((rec.repeatN || 0) + 1) * REPEAT_STEP[rec.repeat]); stopPlanFixed(rec); }
  const r = { id: uid(), type: 'despesa', petId: p.id, category: PLAN_CAT, name: planFixedName(c), date, cost: price, installments: 1, repeat: 'Todo mês', planFixed: true, created: Date.now() };
  state.records.push(r); c.fixedId = r.id;
}
// pets que já tinham mensalidade antes desta versão
function syncAllPlans() {
  let n = 0;
  for (const p of state.pets) if (p.plan && planPrice(p.plan) && !p.plan.fixedId) { syncPlanExpense(p, null); n++; }
  return n;
}
let repeatsDay = '';
{ const _render = render; render = function (...a) {
  if (state && state.records && repeatsDay !== today()) {
    repeatsDay = today(); const m = syncAllPlans(), n = runRepeats();
    if (m && !n) save();
    if (n) { save(); setTimeout(() => toast(`🔁 ${n} gasto(s) fixo(s) lançado(s) sozinho(s)`), 600); }
  }
  return _render.apply(this, a); }; }
// datas que um fixo ainda vai lançar dentro do mês ym
function fixedDue(r, ym) {
  const step = REPEAT_STEP[r.repeat], out = [];
  for (let k = (r.repeatN || 0) + 1; k < 600; k++) { const d = addMonthsTo(r.date, k * step); if (d.slice(0, 7) > ym) break; if (d.slice(0, 7) === ym) out.push(d); }
  return out;
}
function scopePets(r) {
  if (r.petId) return [r.petId];
  const sc = r.scope || 'geral';
  const sp = sc === 'gatos' ? 'Gato' : sc === 'caes' ? 'Cachorro' : sc.startsWith('sp:') ? sc.slice(3) : null;
  const l = state.pets.filter((p) => !sp || p.species === sp);
  return (l.length ? l : state.pets).map((p) => p.id);
}
function gastosTopHTML({ selM, thisM, f, base, mName }) {
  const ym = selM || (f.period === 'tudo' ? '' : thisM);
  if (!ym || ym < thisM) return '';
  const okPet = (r) => !f.pet || (f.pet === '__geral' ? !petById(r.petId) : r.petId === f.pet);
  const fixed = state.records.filter((r) => isFixed(r) && okPet(r));
  const due = fixed.flatMap((r) => fixedDue(r, ym).map((d) => ({ r, d })));
  const already = base.filter((r) => r.date.startsWith(ym)).reduce((s, r) => s + Number(r.cost), 0);
  const parc = base.filter((r) => r._parcel && r.date.startsWith(ym)).reduce((s, r) => s + Number(r.cost), 0);
  const dueT = due.reduce((s, x) => s + Number(x.r.cost) / Math.max(1, Math.round(Number(x.r.installments) || 1)), 0);
  if (!due.length && !parc && !fixed.length) return '';
  return `<div class="card fc-card"><div class="row" style="justify-content:space-between;align-items:baseline"><b>🔮 Previsão de ${esc(mName(ym).split(' ')[0].toLowerCase())}</b><b class="fc-v">${money(already + dueT)}</b></div>
    <div class="small muted">${money(already)} já lançado${parc ? ` (inclui ${money(parc)} de parcelas)` : ''}${due.length ? ` + ${money(dueT)} de ${due.length} gasto(s) fixo(s) que ainda vão cair` : ''}</div>
    ${due.length ? `<div class="fc-list">${due.sort((a, b) => a.d.localeCompare(b.d)).map(({ r, d }) => `<span class="chip">🔁 ${fmtD(d).slice(0, 5)} · ${esc(r.name || r.category)} · ${money(Number(r.cost) / Math.max(1, Math.round(Number(r.installments) || 1)))}</span>`).join('')}</div>` : ''}</div>`;
}
function gastosMoreHTML({ selM, thisM, f, base, inP, mName }) {
  let h = '';
  // gastos fixos
  const fixed = state.records.filter((r) => isFixed(r) && (!f.pet || (f.pet === '__geral' ? !petById(r.petId) : r.petId === f.pet)));
  const fixedG = []; const seen = new Set();
  for (const r of fixed) { const k = r.groupId || r.id; if (seen.has(k)) { const g = fixedG.find((x) => x.k === k); g.cost += Number(r.cost); g.n++; continue; } seen.add(k); fixedG.push({ k, r, cost: Number(r.cost), n: 1 }); }
  const perMonth = fixedG.reduce((s, g) => s + g.cost / REPEAT_STEP[g.r.repeat], 0);
  h += `<h2>🔁 Gastos fixos ${fixedG.length ? `<span class="badge">${money(perMonth)}/mês</span>` : ''}</h2>`;
  h += fixedG.length ? `<div class="list">${fixedG.map(({ r, cost, n }) => {
    const next = r.date > today() && !r.repeatN ? r.date : addMonthsTo(r.date, ((r.repeatN || 0) + 1) * REPEAT_STEP[r.repeat]);
    return `<div class="item" data-rec="${r.id}">${icoHTML(r)}<div class="body"><div class="t">${esc(r.name || r.category)}</div>
      <div class="s">${esc(r.repeat)} · ${n > 1 ? n + ' pets' : esc(whoLabel(r))} · próximo em ${fmtD(next)}</div></div><div class="right"><b>${money(cost)}</b></div></div>`; }).join('')}</div>
      <p class="muted small">Eles entram sozinhos na data. Para parar, abra o gasto e troque para "Não se repete".</p>`
    : `<p class="muted small">Ração, areia ou plano de saúde todo mês? Ao lançar o gasto, escolha "Todo mês" em "Gasto fixo" e ele entra sozinho nos próximos meses.</p>`;
  // custo por pet
  if (!f.pet && state.pets.length > 1) {
    const ym = selM || thisM, y = ym.slice(0, 4);
    const all = state.records.filter((r) => Number(r.cost) > 0 && r.date && (petById(r.petId) || (r.type === 'despesa' && !r.petId))).flatMap(costParts);
    const per = Object.fromEntries(state.pets.map((p) => [p.id, { m: 0, y: 0, shared: 0 }]));
    for (const r of all) {
      if (!r.date.startsWith(y)) continue;
      const ids = scopePets(r), v = Number(r.cost) / ids.length;
      for (const id of ids) { const o = per[id]; if (!o) continue; o.y += v; if (r.date.startsWith(ym)) o.m += v; if (!r.petId) o.shared += v; }
    }
    const rows = state.pets.map((p) => [p, per[p.id]]).filter(([, o]) => o.y > 0).sort((a, b) => b[1].y - a[1].y);
    if (rows.length) {
      const mx = rows[0][1].y || 1, mon = mName(ym).split(' ')[0].toLowerCase();
      h += `<h2>🐾 Custo por pet</h2><div class="card">${rows.map(([p, o]) => `<button class="cp-row" data-gpet2="${p.id}"><div class="cp-top"><span class="cp-n">${petIcon(p)} ${esc(p.name)}</span><span class="cp-v"><b>${money(o.m)}</b> <small>em ${mon}</small></span></div>
        <div class="bar-wrap"><div class="bar" style="width:${(o.y / mx) * 100}%"></div></div><div class="small muted">${money(o.y)} em ${y}${o.shared ? ` · ${money(o.shared)} de uso comum` : ''}</div></button>`).join('')}</div>
        <p class="muted small">Compras de uso comum (ex.: areia para todos os gatos) são divididas entre os pets daquele grupo.</p>`;
    }
  }
  // reembolso do convênio
  const rb = state.records.filter((r) => reimbOn(r) && Number(r.cost) > 0 && (!f.pet || r.petId === f.pet));
  if (rb.length || hasPlans()) {
    const ask = rb.filter((r) => r.reimb === 'Vou pedir'), wait = rb.filter((r) => r.reimb === 'Já pedi');
    const got = rb.filter((r) => r.reimb === 'Recebido' && (!selM || (r.reimbDate || r.date || '').startsWith(selM)));
    const s = (l) => l.reduce((t, r) => t + Number(r.cost), 0), sg = got.reduce((t, r) => t + (Number(r.reimbVal) || 0), 0);
    h += `<h2>🪪 Reembolso do convênio</h2><div class="stats">
      <div class="stat"><div class="v">${ask.length}</div><div class="l">A pedir · ${money(s(ask))}</div></div>
      <div class="stat"><div class="v">${wait.length}</div><div class="l">Pedidos, aguardando · ${money(s(wait))}</div></div>
      <div class="stat"><div class="v">${money(sg)}</div><div class="l">Já voltou${selM ? ' em ' + esc(mName(selM).split(' ')[0].toLowerCase()) : ''}</div></div></div>`;
    const pend = ask.concat(wait).sort((a, b) => a.date.localeCompare(b.date));
    h += pend.length ? `<div class="list">${pend.map((r) => `<div class="item" data-rec="${r.id}">${icoHTML(r)}<div class="body"><div class="t">${esc(TYPES[r.type].title(r))}</div>
      <div class="s">${esc(whoLabel(r))} · ${fmtD(r.date)} · <span class="badge ${r.reimb === 'Vou pedir' ? 'warn' : ''}">${esc(r.reimb)}</span></div></div>
      <div class="right"><b>${money(r.cost)}</b><div class="row" style="gap:4px;justify-content:flex-end;margin-top:4px">${r.reimb === 'Vou pedir' ? `<button class="btn sm" data-rbstep="${r.id}">Já pedi</button>` : `<button class="btn sm primary" data-rbstep="${r.id}">Voltou</button>`}</div></div></div>`).join('')}</div>`
      : `<p class="muted small">${rb.length ? 'Nenhum reembolso pendente.' : 'Ao lançar uma consulta, exame, vacina ou gasto, marque "Vou pedir" em "Reembolso do convênio" para acompanhar aqui.'}</p>`;
  }
  return h;
}
function bindGastosExtra(root) {
  root.querySelectorAll('[data-gpet2]').forEach((b) => (b.onclick = () => { gastosFilter.pet = b.dataset.gpet2; renderGastos(); scrollTo(0, 0); }));
  root.querySelectorAll('[data-rbstep]').forEach((b) => (b.onclick = (e) => {
    e.stopPropagation(); const r = state.records.find((x) => x.id === b.dataset.rbstep); if (!r) return;
    if (r.reimb === 'Vou pedir') { r.reimb = 'Já pedi'; r.reimbAsked = today(); save().then(() => { toast('Marcado como pedido ✓'); render(); }); return; }
    openModal({ title: '🪪 Reembolso recebido', saveLabel: 'Salvar',
      body: `<p class="small muted" style="margin-top:0">${esc(TYPES[r.type].title(r))} · ${money(r.cost)}</p>${fieldHTML({ k: 'reimbVal', label: 'Quanto voltou? (R$)', t: 'money' }, r.reimbVal ?? r.cost)}${fieldHTML({ k: 'reimbDate', label: 'Quando voltou', t: 'date' }, today())}`,
      onSave: async (fd) => { const v = num(fd.get('reimbVal'), true); if (v == null || isNaN(v)) { toast('Informe o valor'); return false; }
        Object.assign(r, { reimb: 'Recebido', reimbVal: v, reimbDate: fd.get('reimbDate') || today() }); await save(); toast('Reembolso salvo ✓'); render(); } });
  }));
}

/* ================= Estoque: histórico, preço por kg, validade por pacote, perdas ================= */
const PRICE_UNIT = { g: ['kg', 1000], mL: ['L', 1000] };
function unitPriceTxt(pricePerStockUnit, unit) {
  const c = PRICE_UNIT[unit]; return c ? `${money(pricePerStockUnit * c[1])}/${c[0]}` : `${money(pricePerStockUnit)}/${unit === 'unidades' ? 'un.' : unit.replace(/s$/, '')}`;
}
// histórico: compras guardadas no item + compras antigas que só existem como gasto ligado ao item
function stockBuys(it) {
  const own = (it.buys || []).map((b) => ({ ...b }));
  const known = new Set(own.map((b) => b.rid).filter(Boolean));
  const legacy = state.records.filter((r) => r.type === 'despesa' && r.stockId === it.id && !known.has(r.id) && Number(r.qtyBought) > 0)
    .map((r) => ({ d: r.date, q: Number(r.qtyBought), cost: Number(r.cost) || null, shop: r.shop, brand: r.brand, rid: r.id }));
  const l = own.concat(legacy).sort((a, b) => (b.d || '').localeCompare(a.d || ''));
  l.forEach((b, i) => { b.unit = b.cost && b.q ? b.cost / b.q : null; const next = l[i - 1]; b.lasted = next ? diffDays(next.d, b.d) : null; });
  return l;
}
// consumo real pelo histórico: o que foi comprado entre a primeira e a última compra, dividido pelos dias
function realMonthly(it) {
  const l = stockBuys(it); if (l.length < 2) return null;
  const first = l[l.length - 1], last = l[0], days = diffDays(last.d, first.d);
  if (days < 20) return null;
  const q = l.slice(1).reduce((s, b) => s + Number(b.q || 0), 0) - (Number(it.lossQty) || 0);
  return q > 0 ? Math.round((q / days) * 30 * 10) / 10 : null;
}
function consumptionHint(it) {
  if (stockManual(it)) return null;
  const real = realMonthly(it), cur = Number(it.monthly) || 0;
  if (!real) return null;
  if (cur && Math.abs(real - cur) / cur < 0.2) return null;
  return real;
}
// validade por pacote: o que vence primeiro é usado primeiro
function addLot(it, leftNow, add, exp) {
  let lots = lotsLeft(it, leftNow);
  if (!(it.lots || []).length && leftNow > 0) lots = [{ exp: it.expiry || null, q: leftNow }];
  lots.push({ exp, q: add, d: today() });
  it.lots = lots.map((l) => ({ exp: l.exp || null, q: Math.round(l.q * 100) / 100, d: l.d || null }));
}
function lotsLeft(it, left) {
  if (!(it.lots || []).length) return [];
  const byExp = it.lots.slice().sort((a, b) => (b.exp || '9999').localeCompare(a.exp || '9999')); // mais tarde primeiro
  let rest = left; const out = [];
  for (const l of byExp) { if (rest <= 0) break; const q = Math.min(Number(l.q) || 0, rest); if (q > 0) out.push({ ...l, q }); rest -= q; }
  if (rest > 0.001 && out.length) out[out.length - 1].q += rest;
  return out.sort((a, b) => (a.exp || '9999').localeCompare(b.exp || '9999'));
}
{ const origSS = stockStatus; stockStatus = function (it) {
  if (!(it.lots || []).length) return origSS(it);
  const base = origSS({ ...it, expiry: null }), lots = lotsLeft(it, base.left);
  const exp = lots.find((l) => l.exp)?.exp || null;
  return exp ? { ...origSS({ ...it, expiry: exp }), lots } : { ...base, lots };
}; }
// perdas
const LOSS_WHY = [['', '✓ Usei normalmente'], ['Venceu', '⏰ Venceu'], ['Estragou', '🦠 Estragou'], ['Não comeram', '🙅 Não comeram']];
function lossChipsHTML(why = '') {
  return `<div class="field"><label>O que aconteceu?</label><div class="chips" style="flex-wrap:wrap">${LOSS_WHY.map(([v, l]) => `<label class="chip ${v === why ? 'active' : ''}"><input type="radio" name="why" value="${v}" ${v === why ? 'checked' : ''} hidden>${l}</label>`).join('')}</div>
    <p class="small muted" style="margin:6px 0 0">Se foi perda, o app guarda quanto dinheiro foi embora.</p></div>`;
}
function bindLossChips() {
  document.querySelectorAll('#modalBody input[name="why"]').forEach((r) => (r.onchange = () => document.querySelectorAll('#modalBody input[name="why"]').forEach((o) => o.parentElement.classList.toggle('active', o.checked))));
}
function recordLoss(it, q, why) {
  const pr = stockPrices(it), value = pr ? Math.round(pr.lastUnit * q * 100) / 100 : null;
  it.losses = [{ d: today(), q, why, value }, ...(it.losses || [])].slice(0, 100);
  it.lossQty = (Number(it.lossQty) || 0) + q;
  if (it.uses && it.uses[0]) it.uses[0].why = why;
  setTimeout(() => toast(`Perda registrada${value ? ': ' + money(value) : ''}`), 400);
}
const lossTotal = (it, from = '') => (it.losses || []).filter((l) => !from || l.d >= from).reduce((s, l) => s + (Number(l.value) || 0), 0);
// linhas extras no item do estoque
{ const origSIH = stockItemHTML; stockItemHTML = function (it, i = 0) {
  const st = stockStatus(it), extra = [];
  const effExp = st.lots ? (st.lots.find((l) => l.exp)?.exp || null) : it.expiry;
  let h = origSIH(effExp === it.expiry ? it : { ...it, expiry: effExp }, i);
  const pr = stockPrices(it);
  if (pr) h = h.replace(/(💲 último: [^<]*?)( · mais barato|<\/div>)/, (m, a, b) => `${a} = ${unitPriceTxt(pr.lastUnit, it.unit)}${b}`);
  if (st.lots && st.lots.filter((l) => l.exp).length > 1) {
    extra.push(`<div class="s lot-line">📦 ${st.lots.length} pacotes em casa:${st.lots.map((l, j) => `<div class="lot">${String(Math.round(l.q * 10) / 10).replace('.', ',')} ${esc(it.unit)} · ${l.exp ? 'vence ' + fmtD(l.exp) : 'sem validade'}${j === 0 && l.exp ? ' <b>· use primeiro</b>' : ''}</div>`).join('')}</div>`);
  }
  const hint = consumptionHint(it);
  if (hint) extra.push(`<div class="s"><button class="btn sm ghost" data-fixuse="${it.id}">💡 Pelo histórico você usa ~${String(hint).replace('.', ',')} ${esc(it.unit)}/mês. Ajustar?</button></div>`);
  if (st.expired && st.left > 0) extra.push(`<div class="s"><button class="btn sm ghost" data-discard="${it.id}">🗑️ Descartar o vencido</button></div>`);
  extra.push(`<div class="s"><button class="btn sm ghost st-hist" data-hist="${it.id}">📜 Histórico e preços${(it.losses || []).length ? ' · perdas' : ''}</button></div>`);
  return h.replace('<div style="height:8px;border-radius:4px', extra.join('') + '<div style="height:8px;border-radius:4px');
}; }
{ const origBS = bindStock; bindStock = function (root = view) {
  origBS(root);
  const find = (id) => state.stock.find((x) => x.id === id);
  root.querySelectorAll('[data-hist]').forEach((b) => (b.onclick = (e) => { e.stopPropagation(); openStockHistory(find(b.dataset.hist)); }));
  root.querySelectorAll('[data-fixuse]').forEach((b) => (b.onclick = async (e) => { e.stopPropagation(); const it = find(b.dataset.fixuse), v = consumptionHint(it); if (!v) return;
    if (!(await appConfirm(`Trocar "quanto usa por mês" de ${String(it.monthly || 0).replace('.', ',')} para ${String(v).replace('.', ',')} ${it.unit}? A conta de quando acaba fica mais certa.`, { title: 'Ajustar consumo', ok: 'Ajustar' }))) return;
    const st = stockStatus(it); it.qty = Math.round(st.left * 100) / 100; it.updated = today(); it.monthly = v; await save(); toast('Consumo ajustado ✓'); render(); }));
  root.querySelectorAll('[data-discard]').forEach((b) => (b.onclick = (e) => { e.stopPropagation(); const it = find(b.dataset.discard), st = stockStatus(it);
    const q = st.lots ? st.lots.filter((l) => l.exp && l.exp < today()).reduce((s, l) => s + l.q, 0) : st.left;
    openUse(it, 'Venceu', Math.round((q || st.left) * 100) / 100); }));
}; }
function openStockHistory(it) {
  const buys = stockBuys(it), losses = it.losses || [], st = stockStatus(it);
  const withP = buys.filter((b) => b.unit), best = withP.length ? Math.min(...withP.map((b) => b.unit)) : null;
  const real = realMonthly(it), y = today().slice(0, 4);
  openModal({ title: `📜 ${stockTitle(it)}${it.brand ? ' · ' + it.brand : ''}`, saveLabel: 'Fechar', onSave: () => {},
    body: `${real ? `<div class="card hist-sum"><b>Consumo real:</b> ~${String(real).replace('.', ',')} ${esc(it.unit)}/mês <span class="muted small">(cadastrado: ${String(it.monthly || 0).replace('.', ',')})</span></div>` : ''}
      <h3 style="margin:10px 0 6px">🛒 Compras</h3>
      ${buys.length ? `<div class="list compact">${buys.map((b) => `<div class="item"><div class="body"><div class="t">${fmtD(b.d)} · ${String(b.q).replace('.', ',')} ${esc(it.unit)}${b.cost ? ' · ' + money(b.cost) : ''}</div>
        <div class="s">${[b.unit ? `<b class="${b.unit === best && withP.length > 1 ? 'best-p' : ''}">${unitPriceTxt(b.unit, it.unit)}${b.unit === best && withP.length > 1 ? ' · melhor preço' : ''}</b>` : '', b.shop && '🛒 ' + esc(b.shop), b.brand && '🏷️ ' + esc(b.brand), b.exp && 'validade ' + fmtD(b.exp), b.lasted != null ? `durou ${b.lasted} dia(s)` : 'em uso'].filter(Boolean).join(' · ')}</div></div></div>`).join('')}</div>`
        : '<p class="muted small">Nenhuma compra registrada ainda. Toque em "Comprei" quando comprar e o histórico aparece aqui.</p>'}
      ${st.lots && st.lots.length ? `<h3 style="margin:14px 0 6px">📦 Pacotes em casa</h3>${st.lots.map((l, j) => `<div class="small">${j === 0 && l.exp ? '👉 ' : ''}${l.exp ? 'Vence ' + fmtD(l.exp) : 'Sem validade'} · ${String(Math.round(l.q * 10) / 10).replace('.', ',')} ${esc(it.unit)}${l.exp && l.exp < today() ? ' <span class="badge bad">vencido</span>' : ''}</div>`).join('')}` : ''}
      <h3 style="margin:14px 0 6px">💸 Perdas ${lossTotal(it) ? `<span class="badge bad">${money(lossTotal(it))}</span>` : ''}</h3>
      ${losses.length ? `<div class="list compact">${losses.map((l) => `<div class="item"><div class="body"><div class="t">${fmtD(l.d)} · ${String(l.q).replace('.', ',')} ${esc(it.unit)} · ${esc(l.why)}</div></div><div class="right">${l.value ? money(l.value) : ''}</div></div>`).join('')}</div>
        <p class="muted small">Perdido em ${y}: ${money(lossTotal(it, y + '-01-01'))}</p>`
        : '<p class="muted small">Nenhuma perda. Se algo vencer, estragar ou eles não comerem, use "Usei" e escolha o motivo.</p>'}` });
}
// dica de preço por kg ao registrar uma compra
function restockPriceHint(it) {
  const add = $('#f_add'), cost = $('#f_cost'); if (!add || !cost) return;
  const box = document.createElement('div'); box.className = 'small price-hint'; cost.closest('.field-row').after(box);
  const pr = stockPrices(it);
  const upd = () => {
    const q = num(add.value), c = num(cost.value, true);
    if (!(q > 0 && c > 0)) { box.innerHTML = pr ? `Última compra: ${unitPriceTxt(pr.lastUnit, it.unit)}${pr.shops > 1 ? ` · mais barato: ${unitPriceTxt(pr.best.unit, it.unit)} na ${esc(pr.best.shop)}` : ''}` : ''; return; }
    const u = c / q; let cmp = '';
    if (pr) { const d = (u - pr.best.unit) / pr.best.unit * 100; cmp = Math.abs(d) < 1 ? ' · igual ao melhor preço' : d < 0 ? ` · <b class="best-p">${Math.round(-d)}% mais barato</b> que o melhor já pago` : ` · ${Math.round(d)}% mais caro que o melhor (${unitPriceTxt(pr.best.unit, it.unit)}${pr.best.shop !== 'Sem loja' ? ' na ' + esc(pr.best.shop) : ''})`; }
    box.innerHTML = `💲 Sai a <b>${unitPriceTxt(u, it.unit)}</b>${cmp}`;
  };
  add.addEventListener('input', upd); cost.addEventListener('input', upd); upd();
}
// total perdido no topo do Estoque
{ const origRE = renderEstoque; renderEstoque = function () {
  origRE();
  const y = today().slice(0, 4), t = state.stock.reduce((s, it) => s + lossTotal(it, y + '-01-01'), 0);
  if (t > 0) { const d = document.createElement('p'); d.className = 'small loss-top'; d.innerHTML = `💸 Perdido em ${y} (venceu, estragou ou não comeram): <b>${money(t)}</b>`; const l = view.querySelector('.list'); l && l.before(d); }
}; }
stockPrices = function (it) {
  const buys = stockBuys(it).filter((b) => b.unit);
  if (!buys.length) return null;
  const byShop = {};
  buys.forEach((b) => { const k = (b.shop || 'Sem loja').trim(); if (!byShop[k] || b.unit < byShop[k]) byShop[k] = b.unit; });
  const best = Object.entries(byShop).sort((a, b) => a[1] - b[1])[0], l = buys[0];
  return { last: { cost: l.cost, qtyBought: l.q, shop: l.shop, date: l.d }, lastUnit: l.unit, best: { shop: best[0], unit: best[1] }, shops: Object.keys(byShop).length };
};

/* ================= Plano de vacinas sugerido (cães e gatos) ================= */
// Calendário de referência comum no Brasil (WSAVA/CFMV). Sempre confirmar com o veterinário.
const VAC_PLAN = {
  Gato: [
    { k: 'pol', name: 'V4 ou V5 felina', re: /\bv\s?[345]\b|felina|quíntupla|quadrupla|quádrupla|tríplice felina/i, start: 60, doses: 3, gap: 21, why: 'Protege contra rinotraqueíte, calicivírus, panleucopenia (e clamídia na V5).' },
    { k: 'raiva', name: 'Antirrábica', re: /r[aá]bic|raiva/i, start: 84, doses: 1, gap: 0, why: 'Obrigatória por lei em muitas cidades.' },
    { k: 'felv', name: 'FeLV (leucemia felina)', re: /felv|leucemia/i, start: 60, doses: 2, gap: 21, why: 'Indicada para gatos que saem de casa ou convivem com gatos novos. Precisa de teste antes.', opt: true },
  ],
  Cachorro: [
    { k: 'pol', name: 'V8 ou V10', re: /\bv\s?(8|10|11)\b|óctupla|octupla|déctupla|polivalente/i, start: 45, doses: 3, gap: 21, why: 'Protege contra cinomose, parvovirose, hepatite, leptospirose e outras.' },
    { k: 'raiva', name: 'Antirrábica', re: /r[aá]bic|raiva/i, start: 84, doses: 1, gap: 0, why: 'Obrigatória por lei em muitas cidades.' },
    { k: 'gripe', name: 'Gripe canina (tosse dos canis)', re: /gripe|tosse|bordetella|kc\b/i, start: 60, doses: 1, gap: 0, why: 'Indicada para cães que vão a creche, hotel, banho e tosa ou parques.', opt: true },
    { k: 'giardia', name: 'Giárdia', re: /gi[aá]rdia/i, start: 56, doses: 2, gap: 21, why: 'Indicada em locais com muitos cães.', opt: true },
  ],
};
function vacPlan(p) {
  const plan = VAC_PLAN[p.species]; if (!plan) return null;
  const t = today(), recs = recsOf(p.id, 'vacina').slice().sort((a, b) => (a.date || '').localeCompare(b.date || ''));
  const ageD = p.birth ? diffDays(t, p.birth) : null;
  return plan.map((v) => {
    const got = recs.filter((r) => v.re.test(r.name || ''));
    const last = got[got.length - 1];
    const sched = state.records.find((r) => r.type === 'evento' && r.petId === p.id && r.vacSug === v.k && r.date >= addDays(t, -30));
    let st, next, label;
    const puppy = ageD != null && ageD < 365;
    if (!got.length) {
      if (puppy) { next = addDays(p.birth, v.start); if (next < t) next = t; label = `1ª dose${v.doses > 1 ? ` de ${v.doses}` : ''}`; }
      else { next = t; label = 'Se já tomou, registre com o +. Se não, o vet indica as doses'; }
      st = v.opt ? 'opt' : puppy ? (next <= t ? 'late' : 'todo') : 'none';
    } else if (puppy && got.length < v.doses && p.birth && got.every((r) => diffDays(r.date, p.birth) < 200)) {
      next = addDays(last.date, v.gap); label = `${got.length + 1}ª dose de ${v.doses}`; st = next < t ? 'late' : 'todo';
    } else {
      next = last.nextDate || addDays(last.date, 365); label = 'Reforço anual';
      st = next < t ? 'late' : diffDays(next, t) <= 30 ? 'soon' : 'ok';
    }
    return { ...v, got: got.length, last, next, label, st, sched };
  });
}
function vacPlanHTML(p) {
  const l = vacPlan(p);
  if (!l) return `<div class="card vp-card"><b>💡 Plano de vacinas sugerido</b><p class="small muted" style="margin:6px 0 0">Para ${esc(spPlural(p.species || 'pet'))}, o calendário de vacinas varia bastante. Pergunte ao veterinário quais são indicadas.</p></div>`;
  const B = { none: ['warn', 'Sem registro'], ok: ['ok', 'Em dia'], soon: ['warn', 'Reforço em breve'], late: ['bad', 'Atrasada'], todo: ['', 'Sugerida'], opt: ['', 'Opcional'] };
  const pend = l.filter((v) => !v.sched && v.st !== 'ok' && v.st !== 'opt');
  return `<div class="card vp-card"><div class="row" style="justify-content:space-between;align-items:center"><b>💡 Plano de vacinas sugerido</b>${p.birth ? '' : '<span class="small muted">sem data de nascimento</span>'}</div>
    ${l.map((v) => `<div class="vp-row"><div class="vp-main"><div class="vp-n">${esc(v.name)} <span class="badge ${B[v.st][0]}">${B[v.st][1]}</span></div>
      <div class="small muted">${v.got ? `${v.got} dose(s) registrada(s), última em ${fmtD(v.last.date)} · ` : ''}${esc(v.label)}${v.st === 'none' || (v.opt && !v.got) ? '' : ` · ${v.next <= today() ? 'já pode tomar' : 'em ' + fmtD(v.next)}`}</div>
      ${v.opt && !v.got ? `<div class="small muted">${esc(v.why)}</div>` : ''}</div>
      <div>${v.sched ? `<span class="small vp-ok">📅 lembrete ${fmtD(v.sched.date)}</span>` : v.st === 'ok' ? '' : `<button class="btn sm" data-vsug="${v.k}">📅 Lembrar</button>`}</div></div>`).join('')}
    ${pend.length > 1 ? `<button class="btn sm primary" data-vsugall style="margin-top:8px">📅 Criar todos os lembretes (${pend.length})</button>` : ''}
    <p class="small muted" style="margin:8px 0 0">Sugestão baseada no calendário mais usado no Brasil. O veterinário pode mudar as datas e as vacinas para ${esc(p.name)}.${p.birth ? '' : ' Com a data de nascimento, o plano de filhote fica certinho.'}</p></div>`;
}
async function vacRemind(p, keys) {
  const l = vacPlan(p).filter((v) => keys.includes(v.k) && !v.sched);
  for (const v of l) state.records.push({ id: uid(), type: 'evento', petId: p.id, created: Date.now(), vacSug: v.k, name: `Vacina: ${v.name} (${v.label.split(':')[0].toLowerCase()})`, date: v.next < today() ? today() : v.next, notes: 'Lembrete do plano de vacinas sugerido. Confirme com o veterinário.' });
  await save(); toast(l.length > 1 ? `${l.length} lembretes criados na Agenda ✓` : 'Lembrete criado na Agenda ✓'); render();
}
{ const origHook4 = petTabHook; petTabHook = function (id, tab, body) {
  const done = origHook4(id, tab, body);
  if (tab === 'vacina' && !done) queueMicrotask(() => {
    if (body.querySelector('.vp-card')) return;
    const p = petById(id), box = document.createElement('div'); box.className = 'vp-wrap'; box.innerHTML = vacPlanHTML(p); body.prepend(box);
    box.querySelectorAll('[data-vsug]').forEach((b) => (b.onclick = () => vacRemind(p, [b.dataset.vsug])));
    const all = box.querySelector('[data-vsugall]'); if (all) all.onclick = () => vacRemind(p, vacPlan(p).filter((v) => v.st !== 'ok' && v.st !== 'opt').map((v) => v.k));
  });
  return done;
}; }

/* ================= Tamanho da letra ================= */
const FONT_SIZES = [['1', 'Normal'], ['1.12', 'Grande'], ['1.25', 'Maior']];
function applyFontSize() { document.documentElement.style.setProperty('--fs', state.settings.fontSize || '1'); }
{ const origAT = applyTheme; applyTheme = function () { origAT(); applyFontSize(); }; }
{ const origRC = renderConfig; renderConfig = function () {
  origRC();
  const h = [...view.querySelectorAll('h2')].find((x) => x.textContent.trim() === 'Aparência'); if (!h) return;
  const cur = String(state.settings.fontSize || '1');
  const box = document.createElement('div'); box.className = 'fs-box';
  box.innerHTML = `<div class="small muted" style="margin:12px 0 6px">Tamanho da letra</div><div class="chips">${FONT_SIZES.map(([v, l], i) => `<button class="chip ${cur === v ? 'active' : ''}" data-fs="${v}" style="font-size:${[0.9, 1, 1.12][i]}rem">Aa ${l}</button>`).join('')}</div>`;
  h.nextElementSibling.after(box);
  box.querySelectorAll('[data-fs]').forEach((b) => (b.onclick = async () => { state.settings.fontSize = b.dataset.fs; applyFontSize(); await save(); renderConfig(); }));
}; }
setTimeout(() => { try { applyFontSize(); } catch {} }, 0);
