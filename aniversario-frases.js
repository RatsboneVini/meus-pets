/* =====================================================================
   Frases fofas para o dia do aniversário do pet (v80+)
   - Variam por espécie e fase da vida (1º aniversário, adulto, idoso).
   - Cada pet ganha uma frase diferente a cada ano; irmãos que fazem
     aniversário no mesmo dia não recebem a mesma frase.
   - Usa o apelido do pet quando houver (o primeiro da lista).
   - Só Português (Brasil) e Inglês (decisão de 20/12/2026). Cada frase tem
     as duas versões lado a lado: [pt, en].
   Marcas dentro das frases:
     {c} = apelido (ou nome)   {i} = idade ("2 anos" / "2 years")
     {o} = o/a   {O} = O/A   (concordância pelo sexo do pet, só em português)
   ===================================================================== */
const BDAY_FRASES = {
  Cachorro: {
    primeiro: [
      ['1 aninho de rabo abanando! Parabéns, {c}! 🐶', 'One year of tail wags! Happy birthday, {c}! 🐶'],
      ['Primeiro aniversário d{o} {c}: bolo de petisco liberado! 🎂', "{c}'s first birthday: pupcake for everyone! 🎂"],
      ['Feliz primeiro aninho, {c}! Que venham muitos passeios 🐾', "Happy first birthday, {c}! Here's to many more walks 🐾"],
    ],
    adulto: [
      ['Parabéns, {c}! Mais um ano de lambeijos e rabo abanando 🐶', 'Happy birthday, {c}! Another year of kisses and tail wags 🐶'],
      ['{i} de amor de quatro patas. Feliz aniversário, {c}! 🐾', '{i} of four-legged love. Happy birthday, {c}! 🐾'],
      ['Hoje {c} ganha petisco extra e passeio mais longo! 🦴', 'Today {c} gets extra treats and a longer walk! 🦴'],
      ['{O} melhor amig{o} do mundo faz aniversário hoje: {c}! 🎉', 'The best friend in the world has a birthday today: {c}! 🎉'],
    ],
    idoso: [
      ['{i} de lealdade e carinho. Parabéns, {c}! 🤍', '{i} of loyalty and love. Happy birthday, {c}! 🤍'],
      ['Focinho branquinho, coração enorme. Feliz aniversário, {c}! 🐶', 'Grey muzzle, giant heart. Happy birthday, {c}! 🐶'],
    ],
  },
  Gato: {
    primeiro: [
      ['1 aninho de ronrons! Feliz aniversário, {c}! 🐱', 'One year of purrs! Happy birthday, {c}! 🐱'],
      ['Primeiro aniversário d{o} {c}: sachê de festa liberado! 🎂', "{c}'s first birthday: party treats unlocked! 🎂"],
      ['De filhotinho a gat{o} mais lind{o}: parabéns, {c}! 🐾', 'From tiny kitten to gorgeous cat: happy birthday, {c}! 🐾'],
    ],
    adulto: [
      ['Parabéns, {c}! Mais um ano mandando na casa 👑🐱', 'Happy birthday, {c}! Another year ruling the house 👑🐱'],
      ['{i} de ronrons e pãozinho amassado. Feliz aniversário, {c}! 🐾', '{i} of purrs and biscuit making. Happy birthday, {c}! 🐾'],
      ['Hoje toda caixa de papelão é sua, {c}! Feliz aniversário 📦', 'Today every cardboard box is yours, {c}! Happy birthday 📦'],
      ['Sete vidas e todas com a gente. Parabéns, {c}! 🎉', 'Nine lives, and all of them with us. Happy birthday, {c}! 🎉'],
    ],
    idoso: [
      ['{i} de ronrons e sabedoria felina. Parabéns, {c}! 🤍', '{i} of purrs and feline wisdom. Happy birthday, {c}! 🤍'],
      ['Soneca extra e carinho em dobro hoje, {c}. Feliz aniversário! 🐱', 'Extra naps and double cuddles today, {c}. Happy birthday! 🐱'],
    ],
  },
  Ave: { todos: [['Parabéns, {c}! Hoje o dia é de cantoria 🐦🎶', 'Happy birthday, {c}! Today is all about singing 🐦🎶']] },
  Coelho: { todos: [['Feliz aniversário, {c}! Cenoura extra para comemorar 🐰🥕', 'Happy birthday, {c}! Extra carrot to celebrate 🐰🥕']] },
  Roedor: { todos: [['Parabéns, {c}! Festa com sementinha e rodinha 🐹', 'Happy birthday, {c}! A party with seeds and wheel runs 🐹']] },
  Peixe: { todos: [['Feliz aniversário, {c}! Muitas voltinhas felizes no aquário 🐟', 'Happy birthday, {c}! Lots of happy laps in the tank 🐟']] },
  Tartaruga: { todos: [['Devagar e sempre: parabéns, {c}! 🐢💚', 'Slow and steady: happy birthday, {c}! 🐢💚']] },
  Réptil: { todos: [['Feliz aniversário, {c}! Um dia quentinho de sol para você 🦎', 'Happy birthday, {c}! A warm sunny day just for you 🦎']] },
  geral: {
    primeiro: [['Feliz primeiro aninho, {c}! Que ano mais fofo 🎂', 'Happy first birthday, {c}! What a cute first year 🎂']],
    adulto: [
      ['Parabéns, {c}! Você deixa nossos dias mais felizes 💕', 'Happy birthday, {c}! You make our days happier 💕'],
      ['{i} de muito amor. Feliz aniversário, {c}! 🎉', '{i} of so much love. Happy birthday, {c}! 🎉'],
    ],
    idoso: [
      ['Cada ano com você é um presente, {c}. Parabéns! 🎁', 'Every year with you is a gift, {c}. Happy birthday! 🎁'],
      ['{i} de companheirismo. Que venham muitos mais, {c}! 🤍', "{i} of companionship. Here's to many more, {c}! 🤍"],
    ],
    todos: [
      ['Hoje é dia de festa: {c} faz {i}! 🎉', 'Party day: {c} turns {i}! 🎉'],
      ['{O} aniversariante mais fof{o} do mundo: {c}! 🥳', 'The cutest birthday star in the world: {c}! 🥳'],
    ],
  },
};

const bdayIsEn = () => String(document.documentElement.lang || '').toLowerCase().startsWith('en');
/* apelido carinhoso: o primeiro da lista, com a primeira letra maiúscula ("malmal" → "Malmal") */
function bdayCallName(p) {
  const n = String(p.nick || '').split(',').map((s) => s.trim()).filter(Boolean)[0];
  return n ? n.charAt(0).toUpperCase() + n.slice(1) : p.name;
}
/* fase para as frases: 1º aniversário, adulto ou idoso (usa a fase da vida do app quando existe) */
function bdayStage(p, years) {
  if (years <= 1) return 'primeiro';
  const k = typeof lifeStage === 'function' ? lifeStage(p).k : 'adulto';
  return k === 'idoso' ? 'idoso' : 'adulto';
}
function bdayPool(p, years) {
  const st = bdayStage(p, years), sp = BDAY_FRASES[p.species] || {}, g = BDAY_FRASES.geral;
  return [...(sp[st] || []), ...(sp.todos || []), ...(g[st] || []), ...g.todos];
}
function bdayHash(s) { let h = 2166136261; for (const ch of String(s)) { h ^= ch.codePointAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
function bdayFill(tpl, p, years, en) {
  const fem = p.sex === 'Fêmea';
  const idade = en ? `${years} ${years === 1 ? 'year' : 'years'}` : years === 1 ? '1 aninho' : `${years} anos`;
  return tpl.replace(/\{c\}/g, bdayCallName(p)).replace(/\{i\}/g, idade)
    .replace(/\{o\}/g, fem ? 'a' : 'o').replace(/\{O\}/g, fem ? 'A' : 'O');
}
/* índice da frase do ano: muda todo ano e não repete entre pets que fazem aniversário no mesmo dia.
   shift > 0 = "outra frase" (botão no cartão). */
function bdayPhraseIndex(p, years, shift = 0) {
  const pool = bdayPool(p, years), md = (p.birth || '').slice(5), year = Number((p.birth || '0').slice(0, 4)) + years;
  const used = new Set();
  for (const o of state.pets) {
    if (o === p) break;
    if (o.birth && o.birth.slice(5) === md) { const oy = year - Number(o.birth.slice(0, 4)); if (oy >= 1) used.add(bdayPool(o, oy)[bdayPhraseIndex(o, oy)][0]); }
  }
  let i = bdayHash(p.id + ':' + year) % pool.length, tries = 0;
  while (used.has(pool[i][0]) && tries++ < pool.length) i = (i + 1) % pool.length;
  return (i + shift) % pool.length;
}
function bdayPhrase(p, years, shift = 0) {
  const pool = bdayPool(p, years), en = bdayIsEn();
  return bdayFill(pool[bdayPhraseIndex(p, years, shift)][en ? 1 : 0], p, years, en);
}
