// Testa o entendimento das frases do registro por voz sem abrir o app.
// Uso: node ferramentas/testar-voz.js            (frases de exemplo)
//      node ferramentas/testar-voz.js "Amora pesou 12 kg"
global.localStorage={getItem:()=>global.LANG||''}; global.document={documentElement:{lang:'pt-BR'}}; global.navigator={language:'pt-BR'};
const fs=require('fs'); const src=fs.readFileSync(require('path').join(__dirname,'..','voz.js'),'utf8'); eval(src.slice(0, src.indexOf('/* ================= Tela'))+';global.vozEntender=vozEntender;');
const pets=[['a','Amora','Cachorro'],['f','Framboesa','Gato'],['j','Jasmin','Gato','mamãe'],['p','Pipoca','Gato'],['m','Malia','Gato'],['s','Serena','Gato'],['b','Bartolomeu','Gato'],['mf','Malfoy','Gato','malmal'],['ms','Marisol','Gato'],['l','Lupita','Gato','lulu']].map(([id,name,species,nick])=>({id,name,species,nick}));
const hoje='2026-12-20';
const cases=process.argv.slice(2).length?process.argv.slice(2):[
'Malfoy tomou o vermífugo hoje','Gastei 120 reais de ração para a Amora','Gastei R$ 89,90 de areia para os gatos','A Amora pesou 12,5 kg','Lupita pesa 3 quilos e 200 gramas',
'A mamãe tomou a vacina V5 ontem','Amora tomou a vacina antirrábica dia 15','Pipoca vomitou duas vezes ontem','Serena não comeu hoje e está quieta','Passeei com a Amora 40 minutos',
'Amora passeou uma hora e meia','Malmal começou o remédio prednisolona de 12 em 12 horas por 7 dias','Consulta da Amora amanhã às 15h','Banho na Amora, custou 60 reais','Bravecto na Amora hoje',
'Malfoi, Bartolomeu e Serena tomaram vermífugo','Comprei brinquedo de 35 reais','Lulu está espirrando muito','Paguei cento e cinquenta reais na consulta da Framboesa',
'Marisol fez cocô mole','Jasmin tomou antipulgas segunda-feira','Amora vai tomar vacina na sexta','Lupita weighs 3.2 kg','Malfoy tomou o vermífugo hoje salvar dados','Gastei 120 reais de ração para a Amora, salvar dados.','Amora pesa 12 kg pode salvar os dados','Malfoy took the dewormer today save data','Gasté 120 en comida para Amora guardar datos','Lulu adora o sofá salvar dados'];
for(const c of cases){const r=vozEntender(c,pets,{hoje,meds:['Prednisolona']});console.log(c,'\n   ->',r.autoSave?'[SALVAR]':'',r.type,JSON.stringify(r.petIds),r.date,JSON.stringify(r.fields),r.diario?JSON.stringify(r.diario):'');}
