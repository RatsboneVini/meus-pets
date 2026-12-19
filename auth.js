/* ================= Conta: Entrar, Criar conta, Esqueci a senha, Sair =================
   v66: SÓ O VISUAL. As telas estão prontas, mas ainda não existe servidor de contas.

   Como funciona hoje (provisório):
   - Nenhuma senha é guardada nem enviada para lugar nenhum. A senha só é conferida (tamanho) e descartada.
   - "Entrar" e "Criar conta" só lembram o e-mail e o nome neste aparelho (localStorage 'mp-conta'),
     para mostrar a conta em Ajustes e o botão Sair funcionar.
   - Os dados dos pets continuam no IndexedDB deste aparelho, como sempre. Sair NÃO apaga nada.

   Para ligar de verdade depois: troque só o miolo das funções do objeto AUTH_BACKEND abaixo
   (entrar, criarConta, recuperarSenha, sair, usuarioAtual). As telas não precisam mudar.
   - Firebase Authentication: signInWithEmailAndPassword, createUserWithEmailAndPassword (+ updateProfile
     para o nome), sendPasswordResetEmail, signOut, onAuthStateChanged / auth.currentUser.
   - Supabase Auth: supabase.auth.signInWithPassword, supabase.auth.signUp({ options: { data: { nome } } }),
     supabase.auth.resetPasswordForEmail, supabase.auth.signOut, supabase.auth.getSession.
   Em caso de erro, jogue new AuthErro('codigo') com um dos códigos de AUTH_MSG (traduza os códigos do serviço). */

/* Exigir login para abrir o app. Deixe false até o serviço de contas estar ligado,
   senão ninguém consegue entrar e os dados ficam inacessíveis. */
const AUTH_OBRIGATORIO = false;
/* Mostrar a tela de Entrar logo depois da tela de abertura para quem não entrou.
   Enquanto AUTH_OBRIGATORIO = false, ela tem o botão "Continuar sem conta" (vale até fechar o app).
   PARA EXIGIR LOGIN: quando o Firebase/Supabase estiver ligado em AUTH_BACKEND, mude AUTH_OBRIGATORIO para true;
   o botão "Continuar sem conta" some sozinho. */
const AUTH_ENTRAR_NA_ABERTURA = true;
const AUTH_SENHA_MIN = 8;

const AUTH_MSG = {
  'email-vazio': 'Digite o seu e-mail.',
  'email-invalido': 'Esse e-mail não parece certo. Confira se tem @ e o final (ex.: .com).',
  'senha-vazia': 'Digite a sua senha.',
  'senha-curta': `A senha precisa ter pelo menos ${AUTH_SENHA_MIN} caracteres.`,
  'senha-fraca': 'Use letras e números na senha.',
  'senha-diferente': 'As duas senhas não são iguais.',
  'nome-vazio': 'Como podemos te chamar?',
  'termos': 'Para criar a conta, marque que você aceita os termos.',
  'login-invalido': 'E-mail ou senha incorretos.',
  'conta-existe': 'Já existe uma conta com esse e-mail. Tente entrar.',
  'muitas-tentativas': 'Muitas tentativas seguidas. Espere alguns minutos e tente de novo.',
  'sem-internet': 'Sem internet. Confira a conexão e tente de novo.',
  'erro': 'Algo deu errado. Tente de novo daqui a pouco.',
};
class AuthErro extends Error { constructor(codigo) { super(AUTH_MSG[codigo] || AUTH_MSG.erro); this.codigo = codigo; } }

/* -------- Camada de autenticação (troque o miolo daqui ao ligar Firebase ou Supabase) -------- */
const AUTH_BACKEND = {
  provisorio: true, // tire quando ligar o serviço de verdade (some o aviso "Prévia" das telas)
  _guardar(u) { try { localStorage.setItem('mp-conta', JSON.stringify(u)); } catch (e) {} return u; },
  _espera: () => new Promise((r) => setTimeout(r, 700)),
  usuarioAtual() { try { return JSON.parse(localStorage.getItem('mp-conta') || 'null'); } catch (e) { return null; } },
  async entrar(email, senha) {
    // FIREBASE/SUPABASE: conferir e-mail e senha no servidor aqui.
    await this._espera();
    if (!navigator.onLine) throw new AuthErro('sem-internet');
    const antes = this.usuarioAtual();
    return this._guardar({ email, nome: antes && antes.email === email ? antes.nome : '', provisorio: true });
  },
  async criarConta(nome, email, senha) {
    // FIREBASE/SUPABASE: criar a conta no servidor aqui (a senha vai só para o serviço, nunca para o app).
    await this._espera();
    if (!navigator.onLine) throw new AuthErro('sem-internet');
    return this._guardar({ email, nome, provisorio: true });
  },
  async recuperarSenha(email) {
    // FIREBASE/SUPABASE: pedir o e-mail de redefinir senha aqui.
    await this._espera();
    if (!navigator.onLine) throw new AuthErro('sem-internet');
    return true;
  },
  async sair() {
    // FIREBASE/SUPABASE: encerrar a sessão no serviço aqui.
    try { localStorage.removeItem('mp-conta'); } catch (e) {}
  },
};
window.Auth = AUTH_BACKEND;

/* -------- Validação -------- */
const authEmailOk = (s) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s);
function authValida(campos) {
  const erros = {};
  if ('nome' in campos && !campos.nome.trim()) erros.nome = 'nome-vazio';
  if ('email' in campos) { const e = campos.email.trim(); if (!e) erros.email = 'email-vazio'; else if (!authEmailOk(e)) erros.email = 'email-invalido'; }
  if ('senha' in campos) {
    const s = campos.senha;
    if (!s) erros.senha = 'senha-vazia';
    else if (campos.nova && s.length < AUTH_SENHA_MIN) erros.senha = 'senha-curta';
    else if (campos.nova && !(/[a-zA-ZÀ-ú]/.test(s) && /\d/.test(s))) erros.senha = 'senha-fraca';
  }
  if ('senha2' in campos && campos.senha && campos.senha2 !== campos.senha) erros.senha2 = 'senha-diferente';
  if ('termos' in campos && !campos.termos) erros.termos = 'termos';
  return erros;
}
/* força da senha: 0 a 3 */
function authForca(s) {
  if (!s) return 0;
  let p = 0;
  if (s.length >= AUTH_SENHA_MIN) p++;
  if (/[a-zA-ZÀ-ú]/.test(s) && /\d/.test(s)) p++;
  if (s.length >= 12 || /[^a-zA-Z0-9]/.test(s) || (/[a-z]/.test(s) && /[A-Z]/.test(s))) p++;
  return s.length < AUTH_SENHA_MIN ? Math.min(p, 1) : p;
}

/* -------- Telas -------- */
const AUTH_ROTAS = { entrar: () => authTelaEntrar(), 'criar-conta': () => authTelaCriar(), 'esqueci-senha': () => authTelaEsqueci() };
/* Chamada no começo do render(): devolve true se desenhou uma tela de conta */
let authAbertura = true; // primeira tela desde que o app abriu
let authDestino = 'config'; // para onde ir depois de entrar ou de "Continuar sem conta"
const authPulou = () => { try { return sessionStorage.getItem('mp-sem-conta') === '1'; } catch (e) { return false; } };
function authGate(route) {
  const abrindo = authAbertura; authAbertura = false;
  if (AUTH_ROTAS[route]) { if (abrindo) authDestino = 'home'; AUTH_ROTAS[route](); return true; }
  if (abrindo && AUTH_ENTRAR_NA_ABERTURA && !AUTH_OBRIGATORIO && !Auth.usuarioAtual() && !authPulou()) {
    authDestino = location.hash.slice(1) || 'home'; authTelaEntrar(); return true;
  }
  if (AUTH_OBRIGATORIO && !Auth.usuarioAtual()) { authTelaEntrar(); return true; }
  return false;
}

function authCampo({ id, label, tipo = 'text', icone, auto, ph: dica = '', valor = '', extra = '' }) {
  const senha = tipo === 'password';
  return `<div class="field auth-field" data-f="${id}">
    <label for="au-${id}">${label}</label>
    <div class="auth-input">${icone ? `<span class="auth-ico">${ph(icone)}</span>` : ''}
      <input id="au-${id}" name="${id}" type="${tipo}" autocomplete="${auto || 'off'}" placeholder="${esc(dica)}" value="${esc(valor)}"
        ${tipo === 'email' ? 'inputmode="email" autocapitalize="none" spellcheck="false"' : ''} aria-describedby="au-${id}-err">
      ${senha ? `<button type="button" class="auth-olho" data-olho="au-${id}" aria-label="Mostrar senha">Mostrar</button>` : ''}
    </div>${extra}
    <div class="auth-err" id="au-${id}-err" role="alert"></div>
  </div>`;
}
function authMoldura(titulo, sub, corpo, rodape = '') {
  document.body.classList.add('auth-mode');
  setChrome('', false);
  const prev = Auth.provisorio ? `<div class="auth-previa">${ph('lightbulb')}<span><b>Prévia.</b> As contas ainda não estão ligadas: nada é enviado e nenhuma senha é guardada. Seus dados continuam neste aparelho.</span></div>` : '';
  view.innerHTML = `<div class="auth-wrap">
    <div class="auth-top"><img src="icon-192.png" alt="" width="84" height="84"><div class="auth-app">${esc(APP_NAME)}</div></div>
    <div class="auth-card">
      <h2 class="auth-h">${titulo}</h2>${sub ? `<p class="auth-sub">${sub}</p>` : ''}
      ${prev}
      ${corpo}
    </div>
    ${rodape}
    ${AUTH_OBRIGATORIO ? '' : `<button type="button" class="btn auth-semconta" id="auVoltar">Continuar sem conta</button>
      ${Auth.provisorio ? '<p class="auth-dica auth-centro">Enquanto as contas não estão ligadas, você usa o app normalmente, com os dados neste aparelho.</p>' : ''}`}
  </div>`;
  const v = $('#auVoltar'); if (v) v.onclick = () => { try { sessionStorage.setItem('mp-sem-conta', '1'); } catch (e) {} authIr(authDestino); };
  view.querySelectorAll('[data-olho]').forEach((b) => (b.onclick = () => {
    const i = document.getElementById(b.dataset.olho); const mostrar = i.type === 'password';
    i.type = mostrar ? 'text' : 'password'; b.textContent = mostrar ? 'Ocultar' : 'Mostrar';
    b.setAttribute('aria-label', mostrar ? 'Ocultar senha' : 'Mostrar senha');
  }));
}
function authMostraErros(form, erros) {
  form.querySelectorAll('.auth-field').forEach((f) => {
    const cod = erros[f.dataset.f]; const i = f.querySelector('input');
    f.classList.toggle('bad', !!cod); if (i) i.setAttribute('aria-invalid', cod ? 'true' : 'false');
    f.querySelector('.auth-err').textContent = cod ? AUTH_MSG[cod] : '';
  });
  const primeiro = form.querySelector('.auth-field.bad input'); if (primeiro) primeiro.focus();
}
function authErroGeral(form, msg) {
  const el = form.querySelector('.auth-geral'); el.textContent = msg || ''; el.hidden = !msg;
}
/* liga validação, envio e o estado "carregando" do botão */
function authForm(form, { ler, enviar, rotulo, rotuloCarregando }) {
  let tentou = false;
  const btn = form.querySelector('.auth-enviar');
  form.addEventListener('input', () => { if (tentou) { const e = authValida(ler()); form.querySelectorAll('.auth-field').forEach((f) => { if (!e[f.dataset.f]) { f.classList.remove('bad'); f.querySelector('.auth-err').textContent = ''; } }); } authErroGeral(form, ''); });
  form.onsubmit = async (ev) => {
    ev.preventDefault(); tentou = true;
    const dados = ler(); const erros = authValida(dados);
    authMostraErros(form, erros); authErroGeral(form, '');
    if (Object.keys(erros).length) return;
    btn.disabled = true; btn.textContent = rotuloCarregando;
    try { await enviar(dados); }
    catch (e) { authErroGeral(form, e instanceof AuthErro ? e.message : AUTH_MSG.erro); btn.disabled = false; btn.textContent = rotulo; }
  };
}
const authIr = (h) => { if ((location.hash.slice(1) || 'home') === h) render(); else go(h); };
const authAposEntrar = (u) => { toast(u.nome ? `Oi, ${u.nome.split(' ')[0]}! 🐾` : 'Você entrou 🐾'); authIr(AUTH_OBRIGATORIO ? 'home' : authDestino); };

function authTelaEntrar() {
  const u = Auth.usuarioAtual();
  authMoldura('Entrar', 'Que bom te ver de novo! Entre para ver seus pets.', `
    <form id="auForm" novalidate>
      ${authCampo({ id: 'email', label: 'E-mail', tipo: 'email', icone: 'envelope-simple', auto: 'email', ph: 'voce@email.com', valor: u ? u.email : '' })}
      ${authCampo({ id: 'senha', label: 'Senha', tipo: 'password', icone: 'lock', auto: 'current-password', ph: 'Sua senha' })}
      <div class="auth-linha"><button type="button" class="auth-link" id="auEsqueci">Esqueci minha senha</button></div>
      <div class="auth-geral" role="alert" hidden></div>
      <button type="submit" class="btn primary auth-enviar">Entrar</button>
    </form>`,
    `<p class="auth-troca">Ainda não tem conta? <button type="button" class="auth-link" id="auCriar">Criar conta</button></p>`);
  $('#auEsqueci').onclick = () => go('esqueci-senha');
  $('#auCriar').onclick = () => go('criar-conta');
  const form = $('#auForm');
  authForm(form, {
    rotulo: 'Entrar', rotuloCarregando: 'Entrando…',
    ler: () => ({ email: form.email.value.trim(), senha: form.senha.value }),
    enviar: async (d) => authAposEntrar(await Auth.entrar(d.email, d.senha)),
  });
}

function authTelaCriar() {
  authMoldura('Criar conta', 'Leva menos de um minuto. É grátis.', `
    <form id="auForm" novalidate>
      ${authCampo({ id: 'nome', label: 'Seu nome', icone: 'identification-card', auto: 'name', ph: 'Como podemos te chamar?' })}
      ${authCampo({ id: 'email', label: 'E-mail', tipo: 'email', icone: 'envelope-simple', auto: 'email', ph: 'voce@email.com' })}
      ${authCampo({ id: 'senha', label: 'Senha', tipo: 'password', icone: 'lock', auto: 'new-password', ph: `Mínimo ${AUTH_SENHA_MIN} caracteres`,
        extra: `<div class="auth-forca" aria-hidden="true"><i></i><i></i><i></i></div><div class="auth-dica" id="auForcaTxt">Use pelo menos ${AUTH_SENHA_MIN} caracteres, com letras e números.</div>` })}
      ${authCampo({ id: 'senha2', label: 'Repita a senha', tipo: 'password', icone: 'lock', auto: 'new-password', ph: 'Digite a senha de novo' })}
      <div class="field auth-field" data-f="termos">
        <label class="check auth-check"><input type="checkbox" name="termos" id="au-termos" aria-describedby="au-termos-err">
          <span>Li e aceito os Termos de uso e a Política de privacidade.</span></label>
        <div class="auth-err" id="au-termos-err" role="alert"></div>
      </div>
      <div class="auth-geral" role="alert" hidden></div>
      <button type="submit" class="btn primary auth-enviar">Criar conta</button>
    </form>`,
    `<p class="auth-troca">Já tem conta? <button type="button" class="auth-link" id="auEntrar">Entrar</button></p>`);
  $('#auEntrar').onclick = () => go('entrar');
  const form = $('#auForm');
  const barra = form.querySelector('.auth-forca'); const txt = $('#auForcaTxt');
  form.senha.addEventListener('input', () => {
    const f = authForca(form.senha.value); barra.dataset.n = f;
    txt.textContent = !form.senha.value ? `Use pelo menos ${AUTH_SENHA_MIN} caracteres, com letras e números.`
      : ['Senha muito curta', 'Senha fraca: misture letras e números', 'Senha boa', 'Senha forte 💪'][f];
  });
  authForm(form, {
    rotulo: 'Criar conta', rotuloCarregando: 'Criando conta…',
    ler: () => ({ nome: form.nome.value.trim(), email: form.email.value.trim(), senha: form.senha.value, senha2: form.senha2.value, termos: form.termos.checked, nova: true }),
    enviar: async (d) => authAposEntrar(await Auth.criarConta(d.nome, d.email, d.senha)),
  });
}

function authTelaEsqueci() {
  const u = Auth.usuarioAtual();
  authMoldura('Esqueci minha senha', 'Digite o e-mail da sua conta. Vamos mandar um link para você criar uma senha nova.', `
    <form id="auForm" novalidate>
      ${authCampo({ id: 'email', label: 'E-mail', tipo: 'email', icone: 'envelope-simple', auto: 'email', ph: 'voce@email.com', valor: u ? u.email : '' })}
      <div class="auth-geral" role="alert" hidden></div>
      <button type="submit" class="btn primary auth-enviar">Enviar link</button>
    </form>`,
    `<p class="auth-troca">Lembrou a senha? <button type="button" class="auth-link" id="auEntrar">Voltar para Entrar</button></p>`);
  $('#auEntrar').onclick = () => go('entrar');
  const form = $('#auForm');
  authForm(form, {
    rotulo: 'Enviar link', rotuloCarregando: 'Enviando…',
    ler: () => ({ email: form.email.value.trim() }),
    enviar: async (d) => {
      await Auth.recuperarSenha(d.email);
      form.outerHTML = `<div class="auth-ok">${ph('envelope-simple')}<p><b>Pronto!</b> Se existir uma conta com <b>${esc(d.email)}</b>, você vai receber um e-mail com o link em alguns minutos.</p>
        <p class="small muted">Não chegou? Olhe a caixa de spam ou lixo eletrônico.</p>
        <button type="button" class="btn primary auth-enviar" id="auOk">Voltar para Entrar</button></div>`;
      $('#auOk').onclick = () => go('entrar');
    },
  });
}

/* -------- Ajustes: seção "Conta" com Entrar / Sair -------- */
function contaSectionHTML() {
  const u = Auth.usuarioAtual();
  const tag = Auth.provisorio ? ' <span class="badge">prévia</span>' : '';
  if (!u) return `<h2>👤 Conta${tag}</h2>
    <div class="card stack"><p class="small muted" style="margin:0">Com uma conta você vai poder guardar seus dados na nuvem e usar em mais de um aparelho.${Auth.provisorio ? ' Ainda em construção: por enquanto dá para ver as telas.' : ''}</p>
      <div class="row"><button class="btn primary" id="contaEntrar">Entrar</button><button class="btn" id="contaCriar">Criar conta</button></div></div>`;
  const ini = (u.nome || u.email).trim().charAt(0).toUpperCase();
  return `<h2>👤 Conta${tag}</h2>
    <div class="card stack"><div class="conta-quem"><span class="conta-ini">${esc(ini)}</span><div><b>${esc(u.nome || 'Sua conta')}</b><div class="small muted">${esc(u.email)}</div></div></div>
      ${Auth.provisorio ? '<p class="small muted" style="margin:0">Ainda não está ligada a um servidor: seus dados continuam só neste aparelho.</p>' : ''}
      <div class="row"><button class="btn danger-soft" id="contaSair">Sair da conta</button></div></div>`;
}
function bindContaSection() {
  const e = $('#contaEntrar'); if (e) e.onclick = () => { authDestino = 'config'; go('entrar'); };
  const c = $('#contaCriar'); if (c) c.onclick = () => { authDestino = 'config'; go('criar-conta'); };
  const s = $('#contaSair'); if (s) s.onclick = async () => {
    if (!(await appConfirm('Seus pets e registros continuam guardados neste aparelho.', { title: 'Sair da conta?', ok: 'Sair' }))) return;
    await Auth.sair(); toast('Você saiu da conta');
    if (AUTH_OBRIGATORIO) go('entrar'); else render();
  };
}
