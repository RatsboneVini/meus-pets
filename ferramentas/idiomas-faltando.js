/* Mostra, para cada idioma do app, quantos textos ainda não têm tradução.
   Uso:  node ferramentas/idiomas-faltando.js          (resumo)
         node ferramentas/idiomas-faltando.js fr       (lista os textos que faltam em francês)
   Referência: todas as chaves de i18n/en.js e i18n/es.js (toda novidade entra primeiro nelas).
   Texto que fica igual ao português também precisa estar no dicionário (valor = chave),
   assim a conta fica exata. */
const fs = require('fs');
const path = require('path');
const dir = path.join(__dirname, '..');
global.window = {};
const src = fs.readFileSync(path.join(dir, 'i18n.js'), 'utf8');
const langs = Function('return ' + src.match(/const LANGS = (\[[\s\S]*?\n {2}\]);/)[1])().map((l) => l[0]).filter((c) => c !== 'pt-BR');
for (const c of langs) {
  const f = path.join(dir, 'i18n', c + '.js');
  if (fs.existsSync(f)) Function('window', fs.readFileSync(f, 'utf8'))(global.window);
}
const D = global.window.I18N_DICT || {};
const ref = [...new Set([...Object.keys(D.en || {}), ...Object.keys(D.es || {})])];
const only = process.argv[2];
let total = 0;
for (const c of langs) {
  const d = D[c];
  const miss = d ? ref.filter((k) => !(k in d)) : ref;
  const ph = d ? Object.entries(d).filter(([k, v]) => (k.match(/\{\d\}/g) || []).length < (v.match(/\{\d\}/g) || []).length).map(([k]) => k) : [];
  total += miss.length;
  if (only) { if (c === only) { console.log(miss.join('\n')); if (ph.length) console.log('\nCom {n} a mais que o original:\n' + ph.join('\n')); } continue; }
  console.log(`${c.padEnd(8)} ${d ? '' : '(sem arquivo) '}faltam ${miss.length}${ph.length ? ` · ${ph.length} com {n} errado` : ''}`);
}
if (!only) console.log(`\n${langs.length} idiomas, ${ref.length} textos. Total faltando: ${total}`);
process.exitCode = total ? 1 : 0;
