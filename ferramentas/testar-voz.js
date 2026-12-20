// Testa o entendimento das frases do registro por voz sem abrir o app.
// Uso: node ferramentas/testar-voz.js            (frases de exemplo)
//      node ferramentas/testar-voz.js "Amora pesou 12 kg"
global.window={};global.localStorage={getItem:()=>global.LANG||''}; global.document={documentElement:{lang:'pt-BR'}}; global.navigator={language:'pt-BR'};
const fs=require('fs'); eval(fs.readFileSync(require('path').join(__dirname,'..','voz-frases.js'),'utf8')); const src=fs.readFileSync(require('path').join(__dirname,'..','voz.js'),'utf8'); eval(src.slice(0, src.indexOf('/* ================= Tela'))+';global.vozEntender=vozEntender;global.vzWake=vzWake;');
const pets=[['a','Amora','Cachorro'],['f','Framboesa','Gato'],['j','Jasmin','Gato','mamãe'],['p','Pipoca','Gato'],['m','Malia','Gato'],['s','Serena','Gato'],['b','Bartolomeu','Gato'],['mf','Malfoy','Gato','malmal'],['ms','Marisol','Gato'],['l','Lupita','Gato','lulu']].map(([id,name,species,nick])=>({id,name,species,nick}));
const hoje='2026-12-20';
const cases=process.argv.slice(2).length?process.argv.slice(2):[
'Malfoy tomou o vermífugo hoje','Gastei 120 reais de ração para a Amora','Gastei R$ 89,90 de areia para os gatos','A Amora pesou 12,5 kg','Lupita pesa 3 quilos e 200 gramas',
'A mamãe tomou a vacina V5 ontem','Amora tomou a vacina antirrábica dia 15','Pipoca vomitou duas vezes ontem','Serena não comeu hoje e está quieta','Passeei com a Amora 40 minutos',
'Amora passeou uma hora e meia','Malmal começou o remédio prednisolona de 12 em 12 horas por 7 dias','Consulta da Amora amanhã às 15h','Banho na Amora, custou 60 reais','Bravecto na Amora hoje',
'Malfoi, Bartolomeu e Serena tomaram vermífugo','Comprei brinquedo de 35 reais','Lulu está espirrando muito','Paguei cento e cinquenta reais na consulta da Framboesa',
'Marisol fez cocô mole','Jasmin tomou antipulgas segunda-feira','Amora vai tomar vacina na sexta','Lupita weighs 3.2 kg','Malfoy tomou o vermífugo hoje salvar dados','Gastei 120 reais de ração para a Amora, salvar dados.','Amora pesa 12 kg pode salvar os dados','Malfoy took the dewormer today save data','Gasté 120 en comida para Amora guardar datos','Lulu adora o sofá salvar dados'];
for(const c of cases){const r=vozEntender(c,pets,{hoje,meds:['Prednisolona']});console.log(c,'\n   ->',r.autoSave?'[SALVAR]':'',r.type,JSON.stringify(r.petIds),r.date,JSON.stringify(r.fields),r.diario?JSON.stringify(r.diario):'');}

// ---- "voz pet" no meio da fala
for (const t of ['voz pet, Malfoy tomou o vermífugo hoje salvar dados', 'voice pet Amora weighs 12 kg save data', 'ボイスペット', 'voz pequena']) console.log(JSON.stringify(t), '-> voz pet?', JSON.stringify(vzWake(t)));

// ---- Regra dos idiomas: todo idioma do app precisa de "voz pet" (wake) e "salvar dados" (save) em voz-frases.js
{
  const path = require('path'), root = path.join(__dirname, '..');
  const F = global.window.VZ_FRASES;
  const codes = [...fs.readFileSync(path.join(root, 'i18n.js'), 'utf8').matchAll(/^\s*\['([\w-]+)', '[^']+', '[\w-]+'\]/gm)].map((m) => m[1]);
  let bad = 0;
  for (const c of codes) {
    const f = F[c];
    if (!f || !f.wake?.length || !f.save?.length) { console.log('FALTA frase de voz para o idioma', c); bad++; continue; }
    const dictFile = path.join(root, 'i18n', c + '.js');
    if (fs.existsSync(dictFile)) {
      const d = fs.readFileSync(dictFile, 'utf8');
      const m = d.match(/"Dica: termine a frase com “salvar dados” para salvar sem tocar": "([^"]*)"/);
      if (m && !f.save.some((s) => m[1].includes(s))) { console.log('Dica do idioma', c, 'não usa uma frase de salvar da tabela:', m[1]); bad++; }
    }
  }
  console.log(`Idiomas no app: ${codes.length}. Com "voz pet" e "salvar dados": ${codes.length - bad}.`);
  if (bad) process.exitCode = 1;
}
