/* Gera icon-splash-512.png: logo + nome do app embaixo, no fundo do background_color do manifest.
   O Android (Chrome) usa o maior ícone "any" do manifest na tela que aparece ao abrir o app instalado.
   O ícone da tela inicial continua só com a logo (icon-maskable-512.png e icon-192.png).

   Como usar (na pasta do repositório):  node ferramentas/gerar-icone-splash.js "Nome do App"
   Sem nome, usa o APP_NAME do index.html. Precisa do Playwright (require('playwright')). */
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const raiz = path.join(__dirname, '..');
const nome = process.argv[2] || (fs.readFileSync(path.join(raiz, 'index.html'), 'utf8').match(/APP_NAME = '([^']+)'/) || [])[1] || 'Meus Pets';
const FUNDO = '#fff7fa';   // igual a "background_color" no manifest.webmanifest
const COR = '#d9659a';     // rosa do nome (mesmo da tela de abertura)
const logo = 'data:image/png;base64,' + fs.readFileSync(path.join(raiz, 'icon-512.png')).toString('base64');

(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 512, height: 512 }, deviceScaleFactor: 1 });
  await p.setContent(`<!DOCTYPE html><html><head>
    <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Nunito:wght@800&display=block">
    <style>html,body{margin:0;width:512px;height:512px;background:${FUNDO};overflow:hidden}
    .w{width:512px;height:512px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px}
    img{width:330px;height:330px;border-radius:50%}
    .n{font-family:Nunito,ui-rounded,system-ui,sans-serif;font-weight:800;color:${COR};font-size:68px;line-height:1;white-space:nowrap;letter-spacing:.5px}</style></head>
    <body><div class="w"><img src="${logo}"><div class="n" id="n"></div></div></body></html>`);
  await p.evaluate((t) => { document.getElementById('n').textContent = t; }, nome);
  await p.evaluate(() => document.fonts.ready);
  // diminui a letra se o nome for comprido
  await p.evaluate(() => { const n = document.getElementById('n'); let s = 68; while (n.scrollWidth > 470 && s > 30) { s -= 2; n.style.fontSize = s + 'px'; } });
  const usouNunito = await p.evaluate(() => document.fonts.check('800 20px Nunito'));
  await p.screenshot({ path: path.join(raiz, 'icon-splash-512.png') });
  await b.close();
  console.log(`icon-splash-512.png gerado com "${nome}"${usouNunito ? '' : ' (AVISO: fonte Nunito não carregou, sem internet?)'}`);
})();
