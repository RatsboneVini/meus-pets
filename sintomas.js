/* =====================================================================
   Guia de sintomas: "preciso ir ao veterinário?" (v75)
   Ajuda a decidir a URGÊNCIA, em três níveis. Não dá diagnóstico e não
   substitui o veterinário. Complementa a tela de Emergência (tóxicos e
   sinais graves), que continua igual.
   Cada sintoma: [id, ícone, nome, espécies (vazio = todas), agora[], hoje[], observar[], dica]
   ===================================================================== */
const SINT_LEVELS = [
  ['agora', '🔴', 'Emergência: vá agora', 'Ligue para a clínica 24h e saia já.'],
  ['hoje', '🟠', 'Veterinário hoje (até 24 h)', 'Ligue para o veterinário e marque para hoje ou amanhã cedo.'],
  ['observar', '🟢', 'Observe em casa', 'Anote no Diário. Se não melhorar em 1 a 2 dias, ou piorar, marque consulta.'],
];
const SINTOMAS = [
  ['vomito', '🤮', 'Vômito', [],
    ['Vômito com sangue ou parecendo borra de café', 'Vomita sem parar, um atrás do outro', 'Tenta vomitar e não sai nada, com a barriga inchada', 'Pode ter engolido algo tóxico, um brinquedo, linha ou osso', 'Filhote, idoso ou muito fraco e vomitando'],
    ['Vomitou mais de 2 vezes em 24 horas', 'Vômito junto com diarreia', 'Não quer comer nem beber água', 'Vômitos que voltam há vários dias'],
    ['Vomitou uma vez e depois ficou normal: come, bebe e brinca', 'Bola de pelo de vez em quando (gatos)', 'Comeu rápido demais e devolveu a comida'],
    'Deixe água fresca e anote quantas vezes vomitou e como era. Não dê remédio de gente.'],
  ['diarreia', '💩', 'Diarreia', [],
    ['Diarreia com muito sangue, ou fezes pretas', 'Diarreia com fraqueza forte, gengiva pálida ou barriga dura', 'Filhote com diarreia e muito quieto'],
    ['Diarreia há mais de 24 horas', 'Um pouco de sangue ou muco nas fezes', 'Diarreia junto com vômito ou sem comer'],
    ['Uma ou duas vezes, e o pet segue animado e comendo', 'Logo depois de trocar a ração ou comer algo diferente'],
    'Deixe água à vontade e anote as vezes no Diário. Leve uma foto das fezes para o veterinário, se puder.'],
  ['comer', '🍽️', 'Não quer comer', [],
    ['Gato há mais de 24 horas sem comer', 'Coelho ou roedor há mais de 12 horas sem comer ou sem fazer cocô', 'Sem comer e também muito fraco, vomitando ou com dor'],
    ['Cachorro há mais de 24 horas sem comer', 'Comendo bem menos há 2 dias ou mais', 'Emagrecendo sem motivo', 'Dificuldade para mastigar, baba ou mau hálito forte'],
    ['Pulou uma refeição, mas está ativo e bebendo água', 'Dia muito quente, mudança de casa ou de rotina'],
    'Ofereça a comida de sempre, um pouco morna para gatos. Não force e não troque tudo de uma vez.'],
  ['xixi', '💛', 'Xixi diferente', [],
    ['Faz força na caixa ou no tapete e não sai xixi (principalmente gatos machos)', 'Chora ou mia de dor ao tentar fazer xixi'],
    ['Xixi com sangue', 'Muitas idas ao banheiro com pouco xixi', 'Começou a fazer xixi fora do lugar, de repente'],
    ['Bebendo e fazendo mais xixi que o normal há alguns dias (vale marcar consulta: pode ser sinal de rim ou diabetes)'],
    'Observe se sai xixi de verdade. Gato que não faz xixi é emergência, mesmo de madrugada.'],
  ['respiracao', '🫁', 'Respiração e tosse', [],
    ['Dificuldade para respirar ou gengiva roxa ou azulada', 'Gato respirando de boca aberta', 'Respiração muito rápida mesmo parado, com o corpo fazendo força'],
    ['Respiração em repouso acima de 40 por minuto, dormindo (use o contador de respiração do app)', 'Tosse que não passa ou está piorando', 'Tosse com cansaço ou desmaio em passeios'],
    ['Alguns espirros, sem outros sinais', 'Tossiu uma vez depois de beber água ou puxar a coleira'],
    'Conte a respiração com o pet dormindo: cada subida e descida do peito é uma. Deixe o ambiente fresco e calmo.'],
  ['pele', '🐾', 'Coceira, pele e inchaço', [],
    ['Rosto ou focinho inchando rápido, ou inchaço com falta de ar (alergia forte)', 'Ferida funda sangrando ou mordida de outro animal'],
    ['Ferida com pus ou cheiro ruim', 'Lambendo ou coçando até machucar', 'Caroço quente e dolorido'],
    ['Coceira leve', 'Viu pulgas: use o antipulgas indicado para a espécie e o peso', 'Queda de pelo na troca de estação'],
    'Não use remédio ou pomada de gente. Para pulgas, siga o calendário de antipulgas do app.'],
  ['mancando', '🦴', 'Mancando ou com dor', [],
    ['Depois de queda, atropelamento ou briga', 'Osso aparecendo ou pata torta', 'Não consegue ficar de pé, ou arrasta as patas de trás'],
    ['Não apoia a pata há algumas horas', 'Grita ou chora quando é tocado', 'Pata ou junta inchada'],
    ['Manca um pouco mas apoia a pata, e melhora em 1 a 2 dias de repouso'],
    'Deixe em repouso, sem pular nem correr. Nunca dê remédio de dor de gente: muitos são tóxicos para pets.'],
  ['olhos', '👁️', 'Olhos', [],
    ['Olho machucado, saltado para fora ou muito vermelho e fechado', 'Produto químico no olho: lave com soro e vá'],
    ['Secreção amarela ou verde', 'Piscando muito, lacrimejando com dor ou evitando a luz', 'Olho ficou opaco ou azulado de repente'],
    ['Remela clara de vez em quando'],
    'Não use colírio de gente. Evite que ele coce o olho com a pata.'],
  ['ouvidos', '👂', 'Ouvidos', [],
    ['Coelho com a cabeça torta ou andando em círculos'],
    ['Cabeça torta, perda de equilíbrio ou dor forte', 'Orelha inchada como uma bolsa'],
    ['Coçando a orelha, com cera escura ou cheiro'],
    'Não coloque cotonete nem produtos dentro do ouvido sem orientação.'],
  ['fraqueza', '😴', 'Fraqueza, desmaio ou convulsão', [],
    ['Convulsão (tremores fortes, baba, sem responder)', 'Desmaiou ou não consegue levantar', 'Gengiva branca ou muito pálida', 'Corpo muito quente depois de calor ou exercício (insolação)'],
    ['Muito quieto, escondido ou sem vontade de nada há mais de um dia', 'Tremendo e sem querer se mexer'],
    ['Mais cansado no dia da vacina ou depois de um passeio longo, e melhora no dia seguinte'],
    'Na convulsão, afaste móveis e não coloque a mão na boca dele. Marque quanto tempo durou. Na insolação, molhe com água fresca (não gelada) a caminho da clínica.'],
  ['ferida', '🩹', 'Sangramento e machucados', [],
    ['Sangramento que não para depois de 5 minutos apertando com um pano limpo', 'Mordida de outro animal, mesmo pequena por fora', 'Queimadura ou choque elétrico'],
    ['Corte pequeno, mas fundo', 'Unha quebrada sangrando ou muito dolorida'],
    ['Arranhão superficial, que já parou de sangrar'],
    'Aperte com pano limpo. Ave sangrando por pena quebrada precisa de veterinário logo.'],
  ['engoliu', '☠️', 'Comeu algo que não devia', [],
    ['Comeu algo da lista de tóxicos (chocolate, uva, remédio de gente, lírio para gatos…)', 'Engoliu brinquedo, osso, meia ou linha (nunca puxe uma linha saindo da boca ou do bumbum)', 'Comeu e agora vomita, treme ou está fraco'],
    ['Comeu algo estranho, não sabe se é tóxico: ligue para o veterinário e pergunte'],
    ['Comeu um pouco de comida de gente que não é tóxica e está normal'],
    'Não provoque vômito sem orientação. Leve a embalagem do que ele comeu.'],
  ['ave', '🐦', 'Aves', ['Ave'],
    ['Ave no fundo da gaiola, sem conseguir subir no poleiro', 'Respira balançando a cauda ou de bico aberto', 'Sangrando'],
    ['Penas arrepiadas e dormindo muito durante o dia', 'Sem comer ou fezes muito diferentes', 'Ovo preso (fêmea fazendo força sem botar)'],
    ['Trocando penas, mas ativa e comendo'],
    'Aves escondem a doença: quando aparece, já é sério. Mantenha a ave aquecida e sem barulho.'],
  ['coelho', '🐰', 'Coelhos e roedores', ['Coelho', 'Roedor'],
    ['Sem comer ou sem fazer cocô por mais de 12 horas', 'Barriga inchada e dura', 'Cabeça torta ou caindo de lado'],
    ['Cocôs bem menores ou ligados por pelos', 'Bumbum sujo ou molhado (diarreia)', 'Babando ou com dentes grandes demais'],
    ['Comendo, fazendo cocô e ativo, com um espirro de vez em quando'],
    'Ofereça feno à vontade. Coelho parado sem comer é sempre urgente.'],
  ['reptil', '🦎', 'Répteis e tartarugas', ['Réptil', 'Tartaruga'],
    ['Respira de boca aberta ou tem bolhas no nariz', 'Casco mole, rachado ou machucado', 'Muito parado e sem reagir, mesmo aquecido'],
    ['Olhos inchados ou fechados', 'Sem comer há mais tempo que o normal da espécie', 'Troca de pele presa nos dedos ou nos olhos'],
    ['Comendo menos no frio ou na hibernação, mas ativo'],
    'Confira a temperatura e a luz do terrário: muitos problemas vêm daí.'],
];
const sintVisible = () => SINTOMAS.filter(([, , , sp]) => !sp.length || sp.some((x) => onlySp(x)));
function sintCardHTML([id, ic, name, , agora, hoje, obs, tip]) {
  const lv = { agora, hoje, observar: obs };
  const txt = [name, ...agora, ...hoje, ...obs, tip].join(' ').toLowerCase();
  return `<details class="card sint" data-sid="${id}" data-tx="${esc(txt)}"><summary><span class="sint-i" aria-hidden="true">${ic}</span> <b>${esc(name)}</b></summary>
    ${SINT_LEVELS.map(([k, e, title, what]) => lv[k].length ? `<div class="sint-lv lv-${k}"><div class="sint-h"><span aria-hidden="true">${e}</span> <b>${esc(title)}</b></div>
      <ul>${lv[k].map((x) => `<li>${esc(x)}</li>`).join('')}</ul><div class="small sint-what">${esc(what)}</div></div>` : '').join('')}
    ${tip ? `<p class="small sint-tip"><b>Enquanto isso:</b> ${esc(tip)}</p>` : ''}
    <div class="row sint-acts">${id === 'engoliu' ? `<button class="btn sm" data-go="emergencia">☠️ Lista de tóxicos</button>` : ''}${id === 'respiracao' && state.pets.some((p) => catDog(p)) ? `<button class="btn sm" data-breath>🫁 Contar a respiração</button>` : ''}<button class="btn sm" data-diary>📓 Anotar no Diário</button></div></details>`;
}
function renderSintomas() {
  setChrome('Sintomas', 'emergencia');
  const vets = state.contacts.filter((c) => c.phone && (c.kind === 'Clínica 24h' || c.kind === 'Veterinário'))
    .sort((a, b) => (a.kind === 'Clínica 24h' ? -1 : 1) - (b.kind === 'Clínica 24h' ? -1 : 1));
  const petVet = state.pets.find((p) => p.vetPhone);
  const call = vets[0] ? [vets[0].name, vets[0].phone] : petVet ? [petVet.vet || 'Veterinário', petVet.vetPhone] : null;
  view.innerHTML = `<div class="card sint-warn" role="note"><b>Este guia não dá diagnóstico e não substitui o veterinário.</b>
      Ele só ajuda a decidir a pressa. Na dúvida, ligue para o veterinário: é sempre a escolha certa.</div>
    <div class="row" style="margin:10px 0">${call ? `<a class="btn sm danger" href="tel:${digits(call[1])}">📞 Ligar: ${esc(call[0])}</a>` : ''}<button class="btn sm" data-go="emergencia">🚑 Emergência</button>
      <a class="btn sm" href="https://www.google.com/maps/search/cl%C3%ADnica+veterin%C3%A1ria+24+horas" target="_blank" rel="noopener">🔎 Clínica 24h perto de mim</a></div>
    <div class="sint-legend" aria-label="O que cada cor quer dizer">${SINT_LEVELS.map(([k, e, title]) => `<span class="lv-${k}"><span aria-hidden="true">${e}</span> ${esc(title)}</span>`).join('')}</div>
    <h2>O que o seu pet está sentindo?</h2>
    <input type="search" id="sints" class="search" placeholder="Procurar (ex: vômito, tosse, mancando)" aria-label="Procurar sintoma">
    <div id="sintList">${sintVisible().map(sintCardHTML).join('')}</div>
    <p class="muted small" id="sintNone" hidden>Nada encontrado. Se o pet não parece bem e você não sabe o que é, ligue para o veterinário.</p>
    <p class="muted small" style="margin-top:14px">Guia de referência com sinais gerais de alerta. Cada pet é único: o veterinário que conhece o seu pet é quem decide.</p>`;
  view.querySelectorAll('[data-go]').forEach((b) => (b.onclick = () => go(b.dataset.go)));
  view.querySelectorAll('[data-diary]').forEach((b) => (b.onclick = () => openDiario()));
  view.querySelectorAll('[data-breath]').forEach((b) => (b.onclick = () => openBreathCounter(state.pets.find((p) => catDog(p)).id)));
  const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  $('#sints').oninput = (e) => {
    const q = norm(e.target.value.trim()); let any = false;
    view.querySelectorAll('details.sint').forEach((d) => {
      const ok = !q || norm(d.dataset.tx).includes(q) || norm(d.textContent).includes(q);
      d.hidden = !ok; d.open = !!q && ok; any ||= ok;
    });
    $('#sintNone').hidden = any;
  };
}
EXTRA_ROUTES.sintomas = () => renderSintomas();
/* Botão do guia na tela de Emergência e no "Vou ao vet" */
if (typeof renderEmergencia === 'function') { const o = renderEmergencia; renderEmergencia = function () {
  o.apply(this, arguments);
  if ($('#goSint')) return;
  const first = view.querySelector('.card.emerg');
  first?.insertAdjacentHTML('afterend', `<button class="btn primary sint-go" id="goSint" style="width:100%;margin-top:10px">🩺 Guia de sintomas: preciso ir ao veterinário?</button>`);
  $('#goSint') && ($('#goSint').onclick = () => go('sintomas'));
}; }
if (typeof renderVet === 'function') { const o = renderVet; renderVet = function () {
  const r = o.apply(this, arguments);
  if (!$('#goSint')) { view.insertAdjacentHTML('beforeend', `<div class="row noprint" style="margin-top:14px"><button class="btn" id="goSint">🩺 Guia de sintomas</button></div>`); $('#goSint').onclick = () => go('sintomas'); }
  return r;
}; }
