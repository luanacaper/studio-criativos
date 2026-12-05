/* Studio Criativos · Negócios Creators
   Editor de carrosséis (substitui o Paper). Login e banco = Supabase da Central (nc_docs).
   Coleções: studio_carrosseis/<id> e studio_midia/<id>. O MCP do Claude grava nas mesmas coleções. */
'use strict';
const SB_URL = 'https://ldwrkqlpigjnbulfxsbh.supabase.co';
const SB_KEY = 'sb_publishable_lY-olbrferdwg4fbm7op_w_9M5IymY1';
const COL = 'studio_carrosseis', MID = 'studio_midia';
const VEIO_DO_LINK = /type=(magiclink|recovery|signup|invite)/.test(location.hash);
/* Modo de teste: só em localhost com ?demo (banco falso no navegador, sem login). Nunca vale no domínio. */
const DEMO = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) && new URLSearchParams(location.search).has('demo');
function sbFalso() {
  const chave = 'studio-demo', ler = () => { try { return JSON.parse(localStorage.getItem(chave)) || {}; } catch (e) { return {}; } };
  const gravar = b => localStorage.setItem(chave, JSON.stringify(b));
  const consulta = t => { const f = { t, eq: {}, ids: null, cols: '' }; const q = {
    select(c) { f.cols = c || ''; return q; }, eq(k, v) { f.eq[k] = v; return q; }, in(k, v) { f.ids = v; return q; }, order() { return q; }, limit() { return q; },
    then(ok, erro) { let data;
      if (t === 'nc_admins') data = [{ email: 'teste@local' }];
      else { const b = ler(); data = Object.entries(b[f.eq.col] || {}).filter(([id]) => !f.ids || f.ids.includes(id)).map(([id, d]) => f.cols.includes('thumb:') ? { id, thumb: d.thumb } : { id, data: d, updated_at: d.atualizadoEm }); }
      return Promise.resolve({ data, error: null }).then(ok, erro); },
    upsert(r) { const b = ler(); (b[r.col] = b[r.col] || {})[r.id] = r.data; gravar(b); return Promise.resolve({ error: null }); } }; return q; };
  return { from: consulta, auth: { getSession: async () => ({ data: { session: { user: { email: 'teste@local' } } } }), signOut: async () => {} },
    channel: () => ({ on() { return this; }, subscribe() { return this; } }) };
}
const sb = DEMO ? sbFalso() : window.supabase.createClient(SB_URL, SB_KEY, { auth: { persistSession: true, detectSessionInUrl: true, flowType: 'implicit' } });
const B = window.NC_BLOCOS;
const BASE = new URL('./', location.href).href;
const FORMATOS = { '4:5': [1080, 1350, 'Feed 4:5'], '1:1': [1080, 1080, 'Quadrado 1:1'], '9:16': [1080, 1920, 'Stories 9:16'], '1.91:1': [1200, 628, 'Horizontal 1,91:1'] };
const COR_HEX = Object.fromEntries(B.CORES);
const CICLO = ['terracota', 'mostarda', 'salvia', 'chocolate', 'creme'];
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const novoId = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

const st = {
  user: null, lista: {}, carId: null, car: null, midia: {}, zoom: 0.4,
  sel: null, // { i, el }
  editando: null, hist: [], fut: [], ultimaChave: '', ultimaT: 0,
  sujo: false, timer: null, frames: [], avisos: {}, comboNovo: 'noticia',
};

/* ---------------- Entrada (login com senha, igual à Central) ---------------- */
async function entrar() {
  const { data: { session } } = await sb.auth.getSession();
  if (session) {
    const { data: adm } = await sb.from('nc_admins').select('email');
    if (adm && adm.length) { st.user = session.user; return true; }
    telaLogin('O e-mail ' + session.user.email + ' não tem acesso ao Studio.', true); return false;
  }
  telaLogin('', false); return false;
}
function bolas() {
  return `<div class="bola" style="width:520px;height:520px;right:-160px;top:-180px;background:var(--mostarda)"></div>
  <div class="bola" style="width:300px;height:300px;left:-90px;bottom:-80px;background:var(--salvia)"></div>
  <div class="bola" style="width:140px;height:140px;left:12%;top:14%;background:var(--chocolate)"></div>
  <div class="bola" style="width:70px;height:70px;right:18%;bottom:16%;background:var(--creme)"></div>`;
}
function telaLogin(msg, logado) {
  let salvo = ''; try { salvo = localStorage.getItem('nc-email') || ''; } catch (e) {}
  const e = $('#entrada'); e.hidden = false;
  e.innerHTML = `${bolas()}<form class="cartao" id="fLogin">
    <img src="marca/logo-creme-transparente.svg" alt="Negócios Creators">
    <h1>Studio <span>Criativos</span></h1>
    <p class="leg">Carrosséis da marca, do jeito que a gente quer. <span class="nota">bora criar!</span></p>
    <label class="f">E-mail<input id="lEmail" type="email" autocomplete="username" required></label>
    <label class="f">Senha<input id="lSenha" type="password" autocomplete="current-password"></label>
    <button class="btn terracota" type="submit">Entrar</button>
    <button class="link" type="button" id="lLink">Primeira vez ou esqueceu a senha? Receber link por e-mail</button>
    ${logado ? '<br><button class="link" type="button" id="lSair">Sair desta conta</button>' : ''}
    <p class="msg" id="lMsg" aria-live="polite"></p></form>`;
  const em = $('#lEmail'), se = $('#lSenha'), av = $('#lMsg');
  em.value = salvo; av.textContent = msg;
  $('#fLogin').addEventListener('submit', async ev => {
    ev.preventDefault(); const m = em.value.trim();
    if (!m || !se.value) { av.textContent = 'Preencha o e-mail e a senha.'; return; }
    try { localStorage.setItem('nc-email', m); } catch (x) {}
    av.textContent = 'Entrando…';
    const { error } = await sb.auth.signInWithPassword({ email: m, password: se.value });
    if (error) { av.textContent = /invalid/i.test(error.message) ? 'E-mail ou senha não conferem. Se ainda não criou a senha, use o link por e-mail.' : 'Não deu para entrar: ' + error.message; return; }
    location.reload();
  });
  $('#lLink').onclick = async () => {
    const m = em.value.trim(); if (!m) { av.textContent = 'Digite o seu e-mail primeiro.'; return; }
    av.textContent = 'Enviando…';
    const { error } = await sb.auth.signInWithOtp({ email: m, options: { emailRedirectTo: location.origin + location.pathname, shouldCreateUser: false } });
    av.textContent = error ? 'Não deu para enviar: ' + error.message : 'Pronto! Abra o e-mail e clique no link. Ao entrar, crie a sua senha.';
  };
  const s = $('#lSair'); if (s) s.onclick = async () => { await sb.auth.signOut(); location.reload(); };
  setTimeout(() => (salvo ? se : em).focus(), 50);
}
function trocarSenha(primeira) {
  abrirModal(`<h2>${primeira ? 'Crie a sua senha' : 'Trocar a senha'}</h2>
    <form id="fSenha"><label class="f">Nova senha (mínimo 6 caracteres)<input id="n1" type="password" autocomplete="new-password"></label>
    <label class="f">Repita a senha<input id="n2" type="password" autocomplete="new-password"></label>
    <div class="linha" style="justify-content:flex-start"><button class="btn terracota" type="submit">Salvar senha</button></div>
    <p class="dica" id="nMsg" aria-live="polite"></p></form>`);
  $('#fSenha').addEventListener('submit', async ev => {
    ev.preventDefault(); const a = $('#n1').value, b = $('#n2').value, av = $('#nMsg');
    if (a.length < 6) { av.textContent = 'A senha precisa ter pelo menos 6 caracteres.'; return; }
    if (a !== b) { av.textContent = 'As duas senhas não estão iguais.'; return; }
    av.textContent = 'Salvando…';
    const { error } = await sb.auth.updateUser({ password: a });
    if (error) { av.textContent = 'Não deu para salvar: ' + error.message; return; }
    av.textContent = 'Senha salva!'; setTimeout(fecharModal, 1200);
  });
}

/* ---------------- Banco ---------------- */
async function carregarLista() {
  const { data, error } = await sb.from('nc_docs').select('id,data,updated_at').eq('col', COL);
  if (error) { toast('Não deu para carregar: ' + error.message); return; }
  st.lista = {}; (data || []).forEach(r => { st.lista[r.id] = r.data; });
  desenharLista();
}
function ouvir() {
  sb.channel('studio').on('postgres_changes', { event: '*', schema: 'public', table: 'nc_docs' }, p => {
    const row = p.eventType === 'DELETE' ? p.old : p.new;
    if (!row || row.col !== COL) return;
    if (p.eventType === 'DELETE') { delete st.lista[row.id]; desenharLista(); return; }
    st.lista[row.id] = row.data; desenharLista();
    if (row.id === st.carId && st.car && (row.data.versao || 0) !== (st.car.versao || 0)) {
      if (!st.sujo && !st.editando) { st.car = JSON.parse(JSON.stringify(row.data)); aplicarCarrossel(true); toast('Atualizado agora (outra tela ou o Claude).'); }
      else toast('Esse carrossel mudou em outro lugar. Suas mudanças daqui vão valer ao salvar.');
    }
  }).subscribe();
}
function salvarLogo() { st.sujo = true; status('Salvando…'); clearTimeout(st.timer); st.timer = setTimeout(salvarAgora, 800); }
async function salvarAgora() {
  clearTimeout(st.timer); if (!st.car) return;
  st.car.versao = (st.car.versao || 0) + 1;
  st.car.atualizadoEm = new Date().toISOString();
  st.car.atualizadoPor = st.user ? st.user.email : '';
  const id = st.carId, dados = JSON.parse(JSON.stringify(st.car));
  st.lista[id] = dados; desenharLista();
  const { error } = await sb.from('nc_docs').upsert({ col: COL, id, data: dados });
  if (error) { status('⚠ não salvou'); toast('Não deu para salvar: ' + error.message); return; }
  st.sujo = false; status('Salvo ✓');
}
async function garantirMidia(html) {
  const ids = [...new Set([...String(html).matchAll(/midia:([A-Za-z0-9_-]+)/g)].map(m => m[1]))].filter(id => !st.midia[id]);
  if (!ids.length) return;
  const { data } = await sb.from('nc_docs').select('id,data').eq('col', MID).in('id', ids);
  (data || []).forEach(r => { st.midia[r.id] = r.data.dataUrl; });
}

/* ---------------- Lista de carrosséis ---------------- */
function corDo(car, i) { const m = /bg-(terracota|creme|chocolate|salvia|mostarda)/.exec(car?.slides?.[0]?.html || ''); return m ? m[1] : CICLO[i % 5]; }
function desenharLista() {
  const q = ($('#busca').value || '').toLowerCase();
  const itens = Object.entries(st.lista).filter(([, c]) => !c.arquivado && (c.titulo || '').toLowerCase().includes(q))
    .sort((a, b) => (b[1].atualizadoEm || '').localeCompare(a[1].atualizadoEm || ''));
  $('#lista').innerHTML = itens.map(([id, c], i) => {
    const cor = corDo(c, i), tx = ['terracota', 'chocolate'].includes(cor) ? 'creme' : 'chocolate';
    const d = c.atualizadoEm ? new Date(c.atualizadoEm).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }) : '';
    return `<button class="item-car ${id === st.carId ? 'ativo' : ''}" data-id="${esc(id)}">
      <span class="cor" style="background:${COR_HEX[cor]};color:${COR_HEX[tx]}"><svg viewBox="0 0 100 100"><path fill="currentColor" fill-rule="evenodd" d="M50 0A50 50 0 1 1 49.99 0ZM39 29v42l34-21z"/></svg></span>
      <span><div class="t">${esc(c.titulo || 'Sem nome')}</div><div class="m">${(c.slides || []).length} slides · ${esc(c.formato || '4:5')}${d ? ' · ' + d : ''}</div></span></button>`;
  }).join('') || '<p class="dica" style="color:var(--creme);opacity:.7;padding:8px">Nenhum carrossel ainda.</p>';
}

/* ---------------- Abrir carrossel ---------------- */
async function abrir(id) {
  if (st.sujo) await salvarAgora();
  const c = st.lista[id]; if (!c) return;
  st.carId = id; st.car = JSON.parse(JSON.stringify(c)); st.hist = []; st.fut = []; st.sel = null; st.editando = null;
  try { localStorage.setItem('studio-ultimo', id); } catch (e) {}
  history.replaceState(null, '', '#' + id);
  $('#lateral').classList.remove('aberta');
  await aplicarCarrossel(false);
  desenharLista();
}
async function aplicarCarrossel(manterSel) {
  const c = st.car; $('#vazio').hidden = !!c; $('#titulo').value = c ? (c.titulo || '') : '';
  if (!c) { $('#fila').innerHTML = ''; painelEditar(); return; }
  await garantirMidia(c.slides.map(s => s.html).join(' '));
  const selI = manterSel && st.sel ? st.sel.i : null;
  st.sel = null; desenharFila();
  if (selI != null && selI < c.slides.length) setTimeout(() => { const r = raiz(selI); if (r) selecionar(selI, r); }, 400);
  painelEditar(); painelCarrossel(); status(st.sujo ? 'Salvando…' : 'Salvo ✓');
}
const dims = () => FORMATOS[st.car?.formato] || FORMATOS['4:5'];

/* ---------------- Documento de cada slide ---------------- */
const ED_CSS = `.__hov{outline:calc(2px/var(--z,1)) dashed rgba(201,154,46,.9)!important;outline-offset:2px}
.__sel{outline:calc(3px/var(--z,1)) solid #C99A2E!important;outline-offset:3px;cursor:move}
[contenteditable=true]{outline:calc(3px/var(--z,1)) solid #9CAF88!important;cursor:text}
body{cursor:default}`;
function trocaMidia(html) { return String(html).replace(/midia:([A-Za-z0-9_-]+)/g, (m, id) => st.midia[id] || m); }
function docSlide(html, car = st.car, comEditor = true) {
  const [w, h] = FORMATOS[car.formato] || FORMATOS['4:5'];
  return `<!doctype html><html><head><meta charset="utf-8"><base href="${BASE}"><link rel="stylesheet" href="temas/nc.css">
<style>:root{--w:${w}px;--h:${h}px}${car.css || ''}</style>${comEditor ? `<style id="__ed">${ED_CSS}</style>` : ''}</head><body>${trocaMidia(html)}</body></html>`;
}
function desenharFila() {
  const c = st.car, [w, h] = dims(), z = st.zoom;
  $('#zVal').textContent = Math.round(z * 100) + '%';
  const fila = $('#fila'); fila.innerHTML = ''; st.frames = [];
  c.slides.forEach((s, i) => {
    const cor = (/bg-(terracota|creme|chocolate|salvia|mostarda)/.exec(s.html) || [, 'creme'])[1];
    const card = document.createElement('div'); card.className = 'card'; card.dataset.i = i;
    card.innerHTML = `<div class="card-cab" style="width:${w * z}px">
      <span class="card-num" style="background:${COR_HEX[cor]};color:${COR_HEX[['terracota', 'chocolate'].includes(cor) ? 'creme' : 'chocolate']}">${i + 1}</span>
      <input class="card-nome" value="${esc(s.nome || '')}" aria-label="Nome do slide ${i + 1}">
      <span class="selo-lugar"></span>
      <span class="card-acoes">
        <button data-a="esq" title="Mover para a esquerda">←</button><button data-a="dir" title="Mover para a direita">→</button>
        <button data-a="dup" title="Duplicar slide">⧉</button><button data-a="png" title="Baixar este slide">⬇</button><button data-a="del" title="Apagar slide">🗑</button>
      </span></div>
      <div class="moldura" style="width:${w * z}px;height:${h * z}px"><iframe title="Slide ${i + 1}" style="width:${w}px;height:${h}px;transform:scale(${z})"></iframe></div>`;
    fila.append(card);
    const fr = card.querySelector('iframe'); st.frames[i] = fr;
    fr.addEventListener('load', () => prepararFrame(fr, i), { once: true });
    fr.srcdoc = docSlide(s.html);
    card.querySelector('.card-nome').addEventListener('change', ev => { antes('nome'); c.slides[i].nome = ev.target.value; salvarLogo(); });
    card.querySelector('.card-acoes').addEventListener('click', ev => { const a = ev.target.closest('button')?.dataset.a; if (a) acaoSlide(a, i); });
  });
  const novo = document.createElement('button'); novo.className = 'card-novo';
  novo.style.cssText = `width:${Math.max(160, w * z * .6)}px;height:${h * z}px`;
  novo.innerHTML = '<span><i>+</i>Novo slide</span>'; novo.onclick = () => escolherLayout(c.slides.length);
  fila.append(novo);
}
function raiz(i) { const d = st.frames[i]?.contentDocument; return d && d.body ? (d.body.firstElementChild || d.body) : null; }
function prepararFrame(fr, i) {
  const d = fr.contentDocument, w = fr.contentWindow;
  d.documentElement.style.setProperty('--z', st.zoom);
  d.addEventListener('pointerdown', ev => aoApertar(ev, i));
  d.addEventListener('dblclick', ev => aoDuploClique(ev, i));
  d.addEventListener('mouseover', ev => { const el = escolher(ev.target, i); d.querySelectorAll('.__hov').forEach(x => x.classList.remove('__hov')); if (el && el !== st.sel?.el && el !== raiz(i)) el.classList.add('__hov'); });
  d.addEventListener('mouseleave', () => d.querySelectorAll('.__hov').forEach(x => x.classList.remove('__hov')));
  d.addEventListener('keydown', teclas);
  d.addEventListener('input', () => { if (st.editando) { serializar(i); salvarLogo(); } });
  d.addEventListener('click', ev => { if (ev.target.closest('a')) ev.preventDefault(); });
  d.addEventListener('selectionchange', () => { if (st.editando && st.editando.i === i) { const s = w.getSelection(); if (s.rangeCount) st.faixa = s.getRangeAt(0).cloneRange(); } });
  (d.fonts ? d.fonts.ready : Promise.resolve()).then(() => conferirSlide(i));
}

/* ---------------- Seleção, arrastar, editar texto ---------------- */
function escolher(alvo, i) {
  if (!alvo || alvo.nodeType !== 1) return null;
  const svg = alvo.closest('svg'); if (svg) alvo = svg;
  const d = st.frames[i].contentDocument;
  if (alvo === d.body || alvo === d.documentElement) return raiz(i);
  return alvo;
}
function selecionar(i, el) {
  st.frames.forEach(f => f?.contentDocument?.querySelectorAll('.__sel,.__hov').forEach(x => x.classList.remove('__sel', '__hov')));
  document.querySelectorAll('.card.ativo').forEach(c => c.classList.remove('ativo'));
  st.sel = el ? { i, el } : null;
  if (el) { if (el !== raiz(i)) el.classList.add('__sel'); document.querySelector(`.card[data-i="${i}"]`)?.classList.add('ativo'); }
  painelEditar();
}
function translateDe(el) { const t = (el.style.translate || '').trim().split(/\s+/); return [parseFloat(t[0]) || 0, parseFloat(t[1]) || 0]; }
function aoApertar(ev, i) {
  if (ev.button !== 0) return;
  const el = escolher(ev.target, i);
  if (st.editando) { if (st.editando.i === i && st.editando.el.contains(ev.target)) return; terminarEdicao(); }
  if (!el) return;
  if (st.sel?.el !== el) selecionar(i, el);
  if (el === raiz(i)) return;
  const x0 = ev.clientX, y0 = ev.clientY, [tx, ty] = translateDe(el); let moveu = false;
  const d = st.frames[i].contentDocument;
  const mover = e => {
    let dx = e.clientX - x0, dy = e.clientY - y0;
    if (!moveu && Math.hypot(dx, dy) < 5) return;
    if (!moveu) { moveu = true; antes('arrastar'); }
    if (e.shiftKey) { if (Math.abs(dx) > Math.abs(dy)) dy = 0; else dx = 0; }
    el.style.translate = `${Math.round(tx + dx)}px ${Math.round(ty + dy)}px`;
  };
  const soltar = () => { d.removeEventListener('pointermove', mover); d.removeEventListener('pointerup', soltar); if (moveu) { serializar(i); salvarLogo(); painelEditar(); } };
  d.addEventListener('pointermove', mover); d.addEventListener('pointerup', soltar);
}
function hospedeTexto(el, i) {
  const w = st.frames[i].contentWindow, r = raiz(i);
  while (el && el !== r && el.parentElement && el.parentElement !== r && w.getComputedStyle(el).display.startsWith('inline') && !el.classList.contains('rotulo') && !el.classList.contains('adesivo')) el = el.parentElement;
  return el;
}
function aoDuploClique(ev, i) {
  let el = escolher(ev.target, i); if (!el || el === raiz(i)) return;
  if (el.tagName === 'IMG') { selecionar(i, el); trocarFoto(); return; }
  if (el.tagName.toLowerCase() === 'svg' || !el.textContent.trim()) return;
  el = hospedeTexto(el, i);
  comecarEdicao(i, el, ev);
}
function comecarEdicao(i, el, ev) {
  antes('texto-' + Math.random());
  selecionar(i, el); el.classList.remove('__sel');
  el.contentEditable = 'true'; el.spellcheck = true; el.focus();
  st.editando = { i, el };
  const d = st.frames[i].contentDocument;
  if (ev && d.caretRangeFromPoint) { const r = d.caretRangeFromPoint(ev.clientX, ev.clientY); if (r) { const s = d.getSelection(); s.removeAllRanges(); s.addRange(r); } }
  painelEditar();
}
function terminarEdicao() {
  const e = st.editando; if (!e) return;
  e.el.removeAttribute('contenteditable'); e.el.removeAttribute('spellcheck');
  st.editando = null; st.faixa = null; serializar(e.i); salvarLogo(); selecionar(e.i, e.el);
}
function serializar(i) {
  const d = st.frames[i]?.contentDocument; if (!d) return;
  const c = d.body.cloneNode(true);
  c.querySelectorAll('.__sel,.__hov').forEach(x => x.classList.remove('__sel', '__hov'));
  c.querySelectorAll('[class=""]').forEach(x => x.removeAttribute('class'));
  c.querySelectorAll('[contenteditable]').forEach(x => x.removeAttribute('contenteditable'));
  c.querySelectorAll('[spellcheck]').forEach(x => x.removeAttribute('spellcheck'));
  let html = c.innerHTML.trim();
  for (const [id, url] of Object.entries(st.midia)) if (url && html.includes(url)) html = html.split(url).join('midia:' + id);
  st.car.slides[i].html = html;
  conferirSlide(i);
}

/* ---------------- Histórico ---------------- */
function antes(chave) {
  const t = Date.now();
  if (chave && chave === st.ultimaChave && t - st.ultimaT < 1200) { st.ultimaT = t; return; }
  st.ultimaChave = chave; st.ultimaT = t;
  st.hist.push(JSON.stringify({ slides: st.car.slides, css: st.car.css || '', formato: st.car.formato }));
  if (st.hist.length > 80) st.hist.shift();
  st.fut = [];
}
function desfazer(volta) {
  const de = volta ? st.fut : st.hist, para = volta ? st.hist : st.fut;
  if (!de.length || !st.car) return;
  if (st.editando) terminarEdicao();
  para.push(JSON.stringify({ slides: st.car.slides, css: st.car.css || '', formato: st.car.formato }));
  Object.assign(st.car, JSON.parse(de.pop())); st.ultimaChave = '';
  aplicarCarrossel(true); salvarLogo();
}

/* ---------------- Ações de slide ---------------- */
async function acaoSlide(a, i) {
  const s = st.car.slides;
  if (a === 'png') return baixarSlide(i);
  if (a === 'del') { if (s.length === 1) return toast('O carrossel precisa de pelo menos 1 slide.'); if (!confirm(`Apagar o slide ${i + 1}?`)) return; }
  if (st.editando) terminarEdicao();
  antes('slide-' + a + Math.random());
  if (a === 'esq' && i > 0) [s[i - 1], s[i]] = [s[i], s[i - 1]];
  else if (a === 'dir' && i < s.length - 1) [s[i + 1], s[i]] = [s[i], s[i + 1]];
  else if (a === 'dup') s.splice(i + 1, 0, { ...JSON.parse(JSON.stringify(s[i])), id: novoId('s'), nome: (s[i].nome || '') + ' (cópia)' });
  else if (a === 'del') s.splice(i, 1);
  else return;
  st.sel = null; desenharFila(); painelEditar(); salvarLogo();
}
function escolherLayout(pos) {
  const [w, h] = dims(), z = 150 / w;
  const desenhar = () => {
    const c = B.COMBOS[st.comboNovo];
    $('#layouts').innerHTML = Object.entries(B.LAYOUTS).map(([k, L]) =>
      `<button class="lay" data-k="${k}"><div class="lay-prev" style="height:${h * z}px"><iframe tabindex="-1" style="width:${w}px;height:${h}px;transform:scale(${z})" srcdoc="${esc(docSlide(L.html(c), st.car, false))}"></iframe></div>${L.nome}</button>`).join('');
  };
  abrirModal(`<h2>Novo slide</h2><p class="dica">Escolha as cores (combinações oficiais da marca) e o layout. Depois é só editar.</p>
    <div class="combos">${Object.entries(B.COMBOS).map(([k, c]) => `<button class="combo ${k === st.comboNovo ? 'ativo' : ''}" data-c="${k}"><i style="background:${COR_HEX[c.bg]}"></i>${c.nome}</button>`).join('')}</div>
    <div class="layouts" id="layouts"></div>`, true);
  desenhar();
  $('#modal').querySelector('.combos').onclick = ev => { const b = ev.target.closest('.combo'); if (!b) return; st.comboNovo = b.dataset.c; $('#modal').querySelectorAll('.combo').forEach(x => x.classList.toggle('ativo', x === b)); desenhar(); };
  $('#layouts').onclick = ev => {
    const b = ev.target.closest('.lay'); if (!b) return;
    const L = B.LAYOUTS[b.dataset.k]; antes('novo-slide' + Math.random());
    st.car.slides.splice(pos, 0, { id: novoId('s'), nome: L.nome, html: L.html(B.COMBOS[st.comboNovo]) });
    fecharModal(); desenharFila(); salvarLogo();
    setTimeout(() => { document.querySelector(`.card[data-i="${pos}"]`)?.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' }); }, 100);
  };
}

/* ---------------- Painel: Editar ---------------- */
const cs = () => st.frames[st.sel.i].contentWindow.getComputedStyle(st.sel.el);
function hexDe(rgb) { const m = /rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)(?:,\s*([\d.]+))?/.exec(rgb || ''); if (!m || m[4] === '0') return null; return '#' + [m[1], m[2], m[3]].map(n => (+n).toString(16).padStart(2, '0')).join('').toUpperCase(); }
function nomeCor(hex) { return (B.CORES.find(([, h]) => h === hex) || [])[0] || null; }
function amostras(atual, acao, comNada) {
  const nm = nomeCor(atual);
  return `<div class="amostras" data-acao="${acao}">${comNada ? `<button class="amostra nada ${!atual ? 'ativa' : ''}" data-cor="" title="Sem cor"></button>` : ''}
    ${B.CORES.map(([n, h]) => `<button class="amostra ${nm === n ? 'ativa' : ''}" data-cor="var(--${n})" style="background:${h}" title="${n}"></button>`).join('')}
    <input type="color" value="${atual || '#5A3A2E'}" data-livre="1" title="Outra cor (fora da paleta)"></div>`;
}
function campo(rot, prop, val, min, max, passo = 1, un = 'px') {
  return `<div class="campo"><label>${rot}</label><input type="range" data-p="${prop}" data-un="${un}" min="${min}" max="${max}" step="${passo}" value="${val}"><input type="number" data-p="${prop}" data-un="${un}" step="${passo}" value="${val}"></div>`;
}
function painelEditar() {
  const p = $('#abaEditar');
  if (!st.car) { p.innerHTML = '<p class="dica">Abra um carrossel.</p>'; return; }
  if (!st.sel) {
    p.innerHTML = `<div class="sec"><span class="sec-t terracota">Como editar</span>
      <p class="dica"><b>Clique</b> em qualquer coisa do slide para selecionar.<br><b>Clique duas vezes</b> num texto para escrever.<br><b>Arraste</b> para mover (Shift trava a direção).<br><b>Setas</b> movem de pouquinho. <b>Delete</b> apaga.<br><b>Ctrl+Z</b> desfaz, <b>Ctrl+D</b> duplica.</p></div>
      <div class="sec"><span class="sec-t salvia">Dica da marca</span><p class="dica">No máximo <b>3 cores da marca por slide</b> e <b>uma palavra em destaque</b> por manchete. O botão “Conferir marca” avisa quando passar.</p></div>`;
    return;
  }
  const { i, el } = st.sel, r = raiz(i), c = cs(), ehRaiz = el === r;
  const ehImg = el.tagName === 'IMG', ehSvg = el.tagName.toLowerCase() === 'svg';
  const temTexto = !ehImg && !ehSvg && !!el.textContent.trim();
  const cam = []; let n = el; while (n && n !== r.parentElement) { cam.unshift(n); n = n.parentElement; }
  const nomeEl = x => x === r ? 'Slide' : (x.classList[0] && !x.classList[0].startsWith('__') ? x.classList[0] : x.tagName.toLowerCase());
  let h = `<div class="migalha">${cam.map((x, k) => `<button data-cam="${k}" class="${x === el ? 'atual' : ''}">${esc(nomeEl(x))}</button>`).join('')}</div>`;
  if (st.editando) {
    h += `<div class="sec"><span class="sec-t mostarda">Escrevendo</span><p class="dica">Selecione uma palavra e toque numa cor para <b>destacar</b>. Enter quebra a linha. Esc termina.</p>
      <div class="amostras" data-acao="destaque">${B.CORES.filter(([n]) => n !== 'branco').map(([n, hx]) => `<button class="amostra" data-cor="var(--${n})" style="background:${hx}" title="${n}"></button>`).join('')}
      <button class="btn-seg" data-cor="tirar">tirar</button></div>
      <div class="grupo-btn"><button class="btn-seg" data-cmd="bold">Negrito</button><button class="btn-seg" data-fim="1">Pronto ✓</button></div></div>`;
  }
  if (ehRaiz) {
    h += `<div class="sec"><span class="sec-t terracota">Fundo do slide</span>${amostras(hexDe(c.backgroundColor), 'fundo-raiz')}
      <p class="dica">O texto do slide acompanha: em terracota e chocolate fica creme; nas outras, chocolate.</p></div>
      <div class="sec"><span class="sec-t salvia">Margens</span>${campo('Margem', 'padding', parseInt(c.paddingLeft), 0, 200, 4)}${campo('Espaço', 'gap', parseInt(c.rowGap) || 0, 0, 120, 2)}</div>`;
  }
  if (temTexto) {
    h += `<div class="sec"><span class="sec-t terracota">Texto</span>
      ${amostras(hexDe(c.color), 'color')}
      ${campo('Tamanho', 'font-size', parseInt(c.fontSize), 12, 340)}
      <div class="campo duplo"><label>Peso</label><div class="grupo-btn">${[[400, 'Regular'], [500, 'Medium'], [800, 'Extra']].map(([w, t]) => `<button class="btn-seg ${+c.fontWeight === w ? 'ativo' : ''}" data-set="font-weight" data-v="${w}">${t}</button>`).join('')}</div></div>
      ${campo('Entrelinha', 'line-height', (parseFloat(c.lineHeight) / parseFloat(c.fontSize) || 1.2).toFixed(2), .7, 2, .01, '')}
      ${campo('Espaçamento', 'letter-spacing', (parseFloat(c.letterSpacing) / parseFloat(c.fontSize) * 100 || 0).toFixed(1), -8, 20, .5, 'pct')}
      <div class="campo duplo"><label>Alinhar</label><div class="grupo-btn">${[['left', 'Esq.'], ['center', 'Centro'], ['right', 'Dir.']].map(([v, t]) => `<button class="btn-seg ${c.textAlign === v || (v === 'left' && c.textAlign === 'start') ? 'ativo' : ''}" data-set="text-align" data-v="${v}">${t}</button>`).join('')}</div></div>
      ${campo('Largura máx.', 'max-width', parseInt(c.maxWidth) || dims()[0], 100, dims()[0], 10)}
      <div class="campo duplo"><label>Fonte</label><div class="grupo-btn"><button class="btn-seg ${c.fontFamily.includes('Caveat') ? '' : 'ativo'}" data-set="font-family" data-v="">Bricolage</button><button class="btn-seg ${c.fontFamily.includes('Caveat') ? 'ativo' : ''}" data-set="font-family" data-v="Caveat, cursive">Caveat (nota)</button></div></div>
      ${st.editando ? '' : '<button class="btn claro cheio" data-editar="1">✎ Escrever neste texto</button>'}</div>`;
  }
  if (ehSvg) {
    const pon = el.classList.contains('pontos');
    if (pon) h += `<div class="sec"><span class="sec-t terracota">Cores dos pontos</span><p class="dica">Ponto 1</p>${amostras(null, 'var-a')}<p class="dica">Ponto 2 (a interseção fica sempre branca)</p>${amostras(null, 'var-b')}</div>`;
    else h += `<div class="sec"><span class="sec-t terracota">Cor</span>${amostras(hexDe(c.color), 'color')}</div>`;
    h += `<div class="sec"><span class="sec-t salvia">Tamanho</span>${campo('Largura', 'width', parseInt(c.width), 16, 900)}${pon ? '' : campo('Altura', 'height', parseInt(c.height), 16, 900)}</div>`;
  }
  if (ehImg) {
    const op = (c.objectPosition || '50% 30%').split(' ').map(v => parseFloat(v));
    h += `<div class="sec"><span class="sec-t chocolate">Foto</span><button class="btn mostarda cheio" data-foto="1">Trocar foto</button>
      <p class="dica" style="margin-top:10px">Ajuste o foco para o <b>rosto ficar inteiro</b>.</p>
      ${campo('Foco ↔', 'opx', op[0] || 50, 0, 100, 1, '%')}${campo('Foco ↕', 'opy', isNaN(op[1]) ? 30 : op[1], 0, 100, 1, '%')}
      ${campo('Largura', 'width', parseInt(c.width), 40, dims()[0], 2)}${campo('Altura', 'height', parseInt(c.height), 40, dims()[1], 2)}
      ${campo('Cantos', 'border-radius', parseInt(c.borderTopLeftRadius) || 0, 0, 600, 2)}</div>`;
  }
  if (!ehRaiz && !ehImg && !ehSvg) {
    h += `<div class="sec"><span class="sec-t salvia">Caixa</span>${amostras(hexDe(c.backgroundColor), 'background', true)}
      ${campo('Cantos', 'border-radius', parseInt(c.borderTopLeftRadius) || 0, 0, 600, 2)}${campo('Respiro', 'padding', parseInt(c.paddingTop) || 0, 0, 160, 2)}
      ${el.classList.contains('circulo') || el.classList.contains('forma') || el.classList.contains('livre') || el.classList.contains('bloco') ? campo('Largura', 'width', parseInt(c.width), 10, dims()[0] * 1.5, 2) + campo('Altura', 'height', parseInt(c.height), 6, dims()[1] * 1.5, 2) : ''}</div>`;
  }
  if (!ehRaiz) {
    const [tx, ty] = translateDe(el);
    h += `<div class="sec"><span class="sec-t mostarda">Posição</span>
      ${campo('Mover ↔', 'tx', tx, -dims()[0], dims()[0])}${campo('Mover ↕', 'ty', ty, -dims()[1], dims()[1])}
      ${campo('Girar', 'rotate', parseFloat(el.style.rotate) || 0, -45, 45, 1, 'deg')}
      ${campo('Opacidade', 'opacity', Math.round(parseFloat(c.opacity) * 100), 0, 100, 1, 'op')}
      <div class="grupo-btn"><button class="btn-seg" data-z="1">↑ Frente</button><button class="btn-seg" data-z="-1">↓ Trás</button><button class="btn-seg" data-ordem="-1">Subir na ordem</button><button class="btn-seg" data-ordem="1">Descer</button><button class="btn-seg" data-zerar="1">Voltar ao lugar</button></div></div>
      <div class="sec"><div class="grupo-btn"><button class="btn claro" data-dup="1">⧉ Duplicar</button><button class="btn perigo" data-del="1">🗑 Apagar</button></div></div>`;
  }
  p.innerHTML = h;
}
function aplicarEstilo(prop, valor, un) {
  const { i, el } = st.sel; antes('est-' + prop);
  if (prop === 'tx' || prop === 'ty') { const [tx, ty] = translateDe(el); el.style.translate = prop === 'tx' ? `${valor}px ${ty}px` : `${tx}px ${valor}px`; }
  else if (prop === 'opx' || prop === 'opy') { const op = (el.style.objectPosition || cs().objectPosition || '50% 30%').split(' '); if (prop === 'opx') op[0] = valor + '%'; else op[1] = valor + '%'; el.style.objectPosition = op.join(' '); }
  else if (un === 'pct') el.style.letterSpacing = (valor / 100) + 'em';
  else if (un === 'op') el.style.opacity = valor / 100;
  else if (un === 'deg') el.style.rotate = valor + 'deg';
  else el.style.setProperty(prop, un ? valor + un : valor);
  serializar(i); salvarLogo();
}
function aplicarCor(acao, cor) {
  const { i, el } = st.sel;
  if (acao === 'destaque') return destacar(cor);
  antes('cor-' + acao);
  if (acao === 'fundo-raiz') {
    el.classList.remove('bg-terracota', 'bg-creme', 'bg-chocolate', 'bg-salvia', 'bg-mostarda'); el.style.background = '';
    const n = (/--([\w-]+)/.exec(cor) || [])[1];
    if (['terracota', 'creme', 'chocolate', 'salvia', 'mostarda'].includes(n)) el.classList.add('bg-' + n); else { el.style.background = cor; }
  } else if (acao === 'var-a' || acao === 'var-b') el.style.setProperty(acao === 'var-a' ? '--a' : '--b', cor);
  else if (acao === 'background') el.style.background = cor;
  else el.style.color = cor;
  serializar(i); salvarLogo(); painelEditar(); desenharCabecalhos();
}
function destacar(cor) {
  const e = st.editando; if (!e) return;
  const d = st.frames[e.i].contentDocument, s = d.getSelection();
  let r = s.rangeCount ? s.getRangeAt(0) : st.faixa;
  if (!r || r.collapsed) return toast('Selecione a palavra primeiro.');
  if (cor === 'tirar') {
    const sp = (r.commonAncestorContainer.nodeType === 1 ? r.commonAncestorContainer : r.commonAncestorContainer.parentElement).closest('span[style*="color"]');
    if (sp && e.el.contains(sp) && sp !== e.el) sp.replaceWith(...sp.childNodes);
  } else {
    const sp = d.createElement('span'); sp.style.color = cor;
    try { sp.append(r.extractContents()); r.insertNode(sp); } catch (x) { return toast('Não deu para destacar essa parte.'); }
    s.removeAllRanges(); const nr = d.createRange(); nr.selectNodeContents(sp); s.addRange(nr);
  }
  serializar(e.i); salvarLogo();
}
function desenharCabecalhos() {
  st.car.slides.forEach((s, i) => {
    const cor = (/bg-(terracota|creme|chocolate|salvia|mostarda)/.exec(s.html) || [, 'creme'])[1];
    const n = document.querySelector(`.card[data-i="${i}"] .card-num`);
    if (n) { n.style.background = COR_HEX[cor]; n.style.color = COR_HEX[['terracota', 'chocolate'].includes(cor) ? 'creme' : 'chocolate']; }
  });
}

/* ---------------- Painel: Adicionar ---------------- */
async function painelAdicionar() {
  const p = $('#abaAdicionar');
  p.innerHTML = `<div class="sec"><span class="sec-t terracota">Textos e formas</span><div class="grade">${Object.entries(B.ELEMENTOS).filter(([k]) => k !== 'foto').map(([k, e]) => `<button class="tile" data-el="${k}">${k === 'play' ? B.PLAY.replace('<svg', '<svg style="color:#C8603A;width:34px;height:34px"') : k === 'pontos' ? B.pontos() : `<b style="font-weight:800;font-size:15px">Aa</b>`}${e.nome}</button>`).join('')}</div></div>
    <div class="sec"><span class="sec-t chocolate">Fotos</span><button class="btn mostarda cheio" data-subir="1">⬆ Subir foto do computador</button>
      <p class="dica" style="margin:8px 0">Clique numa foto para pôr no slide (ou trocar a foto selecionada).</p><div class="grade" id="fotos"><p class="dica">Carregando…</p></div></div>
    <div class="sec"><span class="sec-t salvia">Logo e símbolo</span><div class="grade">${B.LOGOS.map(l => `<button class="tile logo" style="background:${COR_HEX[(/(terracota|creme|chocolate|salvia|mostarda)/.exec(l.replace('sobre-imagem', 'chocolate')) || [, 'creme'])[1]]}" data-logo="${l}" title="Para fundo ${(/(terracota|creme|chocolate|salvia|mostarda)/.exec(l.replace('sobre-imagem-creme', 'foto')) || [, 'foto'])[1]}"><img src="marca/${l}.svg" alt="${l}"></button>`).join('')}</div></div>`;
  const { data } = await sb.from('nc_docs').select('id,thumb:data->>thumb').eq('col', MID).order('updated_at', { ascending: false }).limit(60);
  const g = $('#fotos'); if (!g) return;
  g.innerHTML = (data || []).map(r => `<button class="tile foto" data-midia="${esc(r.id)}"><img src="${r.thumb}" alt=""></button>`).join('') || '<p class="dica">Nenhuma foto ainda.</p>';
}
function slideAlvo() { return st.sel ? st.sel.i : (st.car.slides.length ? 0 : null); }
function inserir(html) {
  const i = slideAlvo(); if (i == null) return;
  antes('add' + Math.random());
  const r = raiz(i), t = st.frames[i].contentDocument.createElement('template'); t.innerHTML = html.trim();
  const el = t.content.firstElementChild; r.append(el);
  serializar(i); salvarLogo(); selecionar(i, el);
  document.querySelector(`.card[data-i="${i}"]`)?.scrollIntoView({ behavior: 'smooth', inline: 'nearest', block: 'nearest' });
}
async function usarMidia(id) {
  await garantirMidia('midia:' + id);
  if (st.sel && st.sel.el.tagName === 'IMG') { antes('foto'); st.sel.el.src = st.midia[id]; serializar(st.sel.i); salvarLogo(); return; }
  inserir(B.ELEMENTOS.foto.html.replace('marca/avatar-terracota.png', st.midia[id]));
}
function trocarFoto() { $('#arquivo').click(); }
async function subirFoto(f) {
  if (!f) return; toast('Preparando a foto…');
  const img = await new Promise((ok, erro) => { const u = URL.createObjectURL(f), im = new Image(); im.onload = () => ok(im); im.onerror = erro; im.src = u; });
  const reduz = (max, q) => { const k = Math.min(1, max / Math.max(img.width, img.height)); const cv = document.createElement('canvas'); cv.width = Math.round(img.width * k); cv.height = Math.round(img.height * k); cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height); return cv.toDataURL('image/jpeg', q); };
  const id = novoId('m'), dataUrl = reduz(2000, .86), thumb = reduz(320, .7);
  const { error } = await sb.from('nc_docs').upsert({ col: MID, id, data: { nome: f.name, dataUrl, thumb, w: img.width, h: img.height, criadoEm: new Date().toISOString() } });
  if (error) return toast('Não deu para subir: ' + error.message);
  st.midia[id] = dataUrl; toast('Foto pronta ✓'); await usarMidia(id); if (!$('#abaAdicionar').hidden) painelAdicionar();
}

/* ---------------- Painel: Carrossel ---------------- */
function painelCarrossel() {
  const p = $('#abaCarrossel'); if (!st.car) { p.innerHTML = ''; return; }
  const c = st.car;
  p.innerHTML = `<div class="sec"><span class="sec-t terracota">Formato</span><div class="grupo-btn">${Object.entries(FORMATOS).map(([k, f]) => `<button class="btn-seg ${c.formato === k ? 'ativo' : ''}" data-formato="${k}">${f[2]}</button>`).join('')}</div></div>
    <div class="sec"><span class="sec-t mostarda">Legenda do post</span><textarea class="legenda" id="legenda" placeholder="Legenda para o Instagram…">${esc(c.legenda || '')}</textarea>
      <button class="btn claro" id="copiarLeg" style="margin-top:8px">Copiar legenda</button></div>
    <div class="sec"><span class="sec-t salvia">Ações</span><div class="grupo-btn">
      <button class="btn claro" id="dupCar">⧉ Duplicar carrossel</button><button class="btn perigo" id="arqCar">Arquivar</button></div>
      <p class="dica" style="margin-top:10px">Arquivar tira da lista, mas não apaga. Última edição: ${c.atualizadoEm ? new Date(c.atualizadoEm).toLocaleString('pt-BR') : '—'}${c.atualizadoPor ? ' por ' + esc(c.atualizadoPor) : ''}.</p></div>
    <div class="sec"><span class="sec-t chocolate">Link</span><p class="dica">${esc(location.origin + location.pathname)}#${esc(st.carId)}</p></div>`;
  p.querySelectorAll('[data-formato]').forEach(b => b.onclick = () => { antes('formato'); c.formato = b.dataset.formato; aplicarCarrossel(false); salvarLogo(); });
  $('#legenda').oninput = ev => { c.legenda = ev.target.value; salvarLogo(); };
  $('#copiarLeg').onclick = () => navigator.clipboard.writeText(c.legenda || '').then(() => toast('Legenda copiada ✓'));
  $('#dupCar').onclick = async () => { const id = novoId('c'); const n = { ...JSON.parse(JSON.stringify(c)), titulo: (c.titulo || '') + ' (cópia)', versao: 0 }; st.lista[id] = n; await abrir(id); await salvarAgora(); };
  $('#arqCar').onclick = async () => { if (!confirm('Arquivar este carrossel? Ele sai da lista, mas continua guardado.')) return; c.arquivado = true; await salvarAgora(); st.car = null; st.carId = null; history.replaceState(null, '', location.pathname); aplicarCarrossel(false); desenharLista(); };
}

/* ---------------- Novo carrossel ---------------- */
function novoCarrossel() {
  let formato = '4:5', base = 'exemplo';
  abrirModal(`<h2>Novo carrossel</h2>
    <label class="f">Nome<input id="nTit" placeholder="Ex.: Mídia kit que marca responde"></label>
    <div class="f">Formato<div class="opcoes" id="nFmt">${Object.entries(FORMATOS).map(([k, f]) => `<button class="opcao ${k === formato ? 'ativa' : ''}" data-v="${k}"><b>${f[2]}</b>${f[0]}×${f[1]}</button>`).join('')}</div></div>
    <div class="f">Começar com<div class="opcoes" id="nBase">
      <button class="opcao ativa" data-v="exemplo"><b>Exemplo colorido</b>8 slides com todas as cores da marca</button>
      <button class="opcao" data-v="simples"><b>Capa + chamada</b>2 slides para completar</button>
      ${st.car ? '<button class="opcao" data-v="dup"><b>Cópia do atual</b>mesmo conteúdo</button>' : ''}</div></div>
    <button class="btn terracota" id="nCriar">Criar carrossel</button>`);
  const marcar = (sel, cb) => $(sel).onclick = ev => { const b = ev.target.closest('.opcao'); if (!b) return; $(sel).querySelectorAll('.opcao').forEach(x => x.classList.toggle('ativa', x === b)); cb(b.dataset.v); };
  marcar('#nFmt', v => formato = v); marcar('#nBase', v => base = v);
  setTimeout(() => $('#nTit').focus(), 50);
  $('#nCriar').onclick = async () => {
    const titulo = $('#nTit').value.trim() || 'Carrossel novo';
    let slides;
    if (base === 'dup') slides = JSON.parse(JSON.stringify(st.car.slides));
    else if (base === 'simples') slides = [{ id: novoId('s'), nome: 'Capa', html: B.LAYOUTS.capa.html(B.COMBOS.noticia) }, { id: novoId('s'), nome: 'Chamada', html: B.LAYOUTS.cta.html(B.COMBOS.marca) }];
    else slides = exemplo().slides;
    const id = novoId('c');
    st.lista[id] = { titulo, formato, tema: 'nc', css: '', legenda: base === 'exemplo' ? exemplo().legenda : '', slides, versao: 0, criadoEm: new Date().toISOString() };
    fecharModal(); await abrir(id); await salvarAgora();
  };
}
function exemplo() {
  const P = B.PLAY, pt = B.pontos, id = () => novoId('s');
  const p = (c, s = 40) => P.replace('class="play"', `class="play" style="width:${s}px;height:${s}px;color:var(--${c})"`);
  return { legenda: 'Seu mídia kit tá trabalhando por você ou contra? ▶\n\nJuntei 6 ajustes rápidos que fazem a marca responder: resultado primeiro, público claro, poucos cases, pacotes, link vivo e foco no que a marca ganha.\n\nSalva pra revisar o seu hoje e manda pra amiga criadora que tá montando o dela 💛\n\n#creators #ugc #midiakit #negocioscreators', slides: [
    { id: id(), nome: 'Capa', html: `<section class="slide bg-terracota">
  <div class="circulo" style="width:660px;height:660px;right:-250px;top:-230px;background:var(--mostarda)"></div>
  <div class="circulo" style="width:170px;height:170px;right:150px;top:380px;background:var(--creme)"></div>
  <span class="rotulo sobre" style="color:var(--terracota)">${p('terracota', 34)}Dicas pra criadores</span>
  <div class="espaco"></div>
  <span class="adesivo sobre" style="background:var(--creme);color:var(--terracota);align-self:flex-start">6 ajustes</span>
  <h1 class="manchete sobre">Seu mídia kit tá <span style="color:var(--mostarda-clara)">afastando</span> marca?</h1>
  <p class="sub sobre">O que mudar pra marca ler, entender e responder.</p>
  <div class="rodape"><span>@negocioscreators</span><span class="linha-flex" style="gap:14px">arrasta pro lado<span style="color:var(--mostarda-clara)">${p('mostarda-clara', 40).replace(/style="[^"]*"/, 'style="width:40px;height:40px"')}</span></span></div>
</section>` },
    { id: id(), nome: 'Resultado', html: `<section class="slide bg-mostarda">
  <div class="linha-flex"><span class="rotulo" style="background:var(--chocolate);color:var(--creme)">${p('mostarda', 34)}Ajuste 1</span></div>
  <div class="espaco"></div>
  <div class="numero t-creme">01</div>
  <h2 class="titulo">Comece pelo resultado</h2>
  <p class="corpo" style="max-width:860px">A marca lê em segundos. Abra com o que você já entregou: views, cliques, cupom usado. Número com print, nunca de cabeça.</p>
  <div class="rodape"><span>@negocioscreators</span><span>1/6</span></div>
</section>` },
    { id: id(), nome: 'Público', html: `<section class="slide bg-salvia">
  <div class="circulo" style="width:460px;height:460px;right:-170px;top:-170px;background:var(--creme)"></div>
  <span class="rotulo" style="background:var(--creme)">${p('salvia', 34)}Ajuste 2</span>
  <div class="espaco"></div>
  <h2 class="titulo">Mostre quem te <span class="t-creme">assiste</span></h2>
  <div class="bloco" style="background:var(--chocolate);color:var(--creme)">
    <ul class="lista">
      <li>${p('salvia', 44)}<span>Idade e gênero do público</span></li>
      <li>${p('salvia', 44)}<span>Cidades que mais assistem</span></li>
      <li>${p('salvia', 44)}<span>Do que essa galera gosta</span></li>
    </ul>
  </div>
  <p class="sub sobre">Isso pesa mais que o total de seguidores.</p>
  <div class="rodape"><span>@negocioscreators</span><span>2/6</span></div>
</section>` },
    { id: id(), nome: 'Cases', html: `<section class="slide bg-chocolate">
  <span class="rotulo">${p('chocolate', 34)}Ajuste 3</span>
  <div class="espaco"></div>
  <div class="linha-flex" style="gap:18px;align-items:flex-end">
    <div class="numero t-mostarda">3</div>
    <div class="coluna" style="gap:6px;padding-bottom:26px"><span class="sub">cases,</span><span class="sub" style="opacity:.75">não 30</span></div>
  </div>
  <h2 class="titulo">Escolha os trabalhos que conversam com a marca que você quer fechar</h2>
  <p class="corpo" style="opacity:.85">Menos portfólio, mais encaixe.</p>
  <div class="rodape"><span>@negocioscreators</span><span>3/6</span></div>
</section>` },
    { id: id(), nome: 'Pacotes', html: `<section class="slide bg-creme">
  <span class="rotulo" style="background:var(--terracota);color:var(--creme)">${p('creme', 34)}Ajuste 4</span>
  <h2 class="titulo" style="margin-top:30px">Tenha <span class="t-terracota">pacotes</span>, não um preço solto</h2>
  <div class="coluna" style="gap:18px;margin-top:20px">
    <div class="bloco linha-flex" style="width:820px;background:var(--terracota);color:var(--creme);justify-content:space-between"><span class="sub" style="font-weight:800">Básico</span><span class="corpo">1 reels</span></div>
    <div class="bloco linha-flex" style="width:820px;background:var(--chocolate);color:var(--creme);justify-content:space-between;translate:42px 0"><span class="sub" style="font-weight:800">Completo</span><span class="corpo">reels + stories</span></div>
    <div class="bloco linha-flex" style="width:820px;background:var(--terracota);color:var(--creme);justify-content:space-between;translate:84px 0"><span class="sub" style="font-weight:800">Campanha</span><span class="corpo">+ uso de imagem</span></div>
  </div>
  <div class="rodape"><span>@negocioscreators</span><span>4/6</span></div>
</section>` },
    { id: id(), nome: 'Link vivo', html: `<section class="slide bg-terracota">
  <div class="circulo" style="width:380px;height:380px;right:-110px;top:180px;background:var(--mostarda)"></div>
  <span class="rotulo" style="color:var(--terracota)">${p('terracota', 34)}Ajuste 5</span>
  <div class="espaco"></div>
  <span class="adesivo" style="background:var(--creme);color:var(--terracota);align-self:flex-start;transform:rotate(4deg)">PDF de 2024? 👀</span>
  <h2 class="manchete">Um link só, sempre <span class="t-mostarda-clara">atualizado</span></h2>
  <p class="sub">Atualize todo mês. Mídia kit parado no Drive não fecha publi.</p>
  <div class="rodape"><span>@negocioscreators</span><span>5/6</span></div>
</section>` },
    { id: id(), nome: 'Ganho da marca', html: `<section class="slide bg-salvia" style="padding:0;gap:0">
  <div class="coluna" style="flex:1.1;padding:96px 88px 50px;justify-content:flex-end">
    <span class="rotulo" style="background:var(--chocolate);color:var(--creme)">${p('salvia', 34)}Ajuste 6</span>
    <h2 class="titulo">Fale do que a marca ganha</h2>
  </div>
  <div class="coluna" style="flex:1;padding:50px 88px 80px;background:var(--creme);color:var(--chocolate)">
    <p class="sub">Troque “eu amo a sua marca” por <b style="font-weight:800">o que ela leva</b>: alcance no público certo, conteúdo pronto pra anúncio e venda.</p>
    <div class="espaco"></div>
    <div class="rodape" style="margin-top:0">${pt('var(--salvia)', 'var(--chocolate)')}<span>6/6</span></div>
  </div>
</section>` },
    { id: id(), nome: 'Chamada', html: `<section class="slide bg-chocolate centro" style="justify-content:center">
  <div class="circulo" style="width:340px;height:340px;left:-120px;bottom:-120px;background:var(--mostarda)"></div>
  <div class="circulo" style="width:200px;height:200px;right:-60px;top:110px;background:var(--creme)"></div>
  <img class="logo sobre" style="height:200px" src="marca/logo-chocolate-transparente.svg" alt="Negócios Creators">
  <h2 class="titulo sobre" style="margin-top:50px">Bora dar o <span class="t-mostarda">play</span> no seu mídia kit?</h2>
  <p class="sub sobre">Salva e manda pra amiga criadora.</p>
  <p class="nota sobre t-mostarda" style="transform:rotate(-4deg)">salva esse!</p>
</section>` },
  ] };
}

/* ---------------- Conferir marca ---------------- */
const BRAND = { '#C8603A': 'terracota', '#F3EBDF': 'creme', '#5A3A2E': 'chocolate', '#9CAF88': 'salvia', '#C99A2E': 'mostarda', '#F3D27A': 'mostarda', '#FFFFFF': 'branco' };
function fundoDe(el, w) { while (el) { const b = hexDe(w.getComputedStyle(el).backgroundColor); if (b) return b; el = el.parentElement; } return null; }
function conferirSlide(i) {
  const fr = st.frames[i], d = fr?.contentDocument, w = fr?.contentWindow; if (!d || !d.body) return;
  const r = raiz(i), usadas = new Set(), fora = new Set(), av = [];
  const temFotoCheia = !!r.querySelector('.foto-cheia');
  [r, ...r.querySelectorAll('*')].forEach(el => {
    if (el.closest('svg') && el.tagName.toLowerCase() !== 'svg') {
      if (el.closest('svg.pontos') || el.closest('svg.play')) { const f = hexDe(w.getComputedStyle(el).fill); if (f && BRAND[f] && BRAND[f] !== 'branco') usadas.add(BRAND[f]); }
      return;
    }
    if (el.tagName === 'IMG') return;
    const c = w.getComputedStyle(el); if (c.display === 'none' || +c.opacity === 0) return;
    const bg = hexDe(c.backgroundColor);
    if (bg && !el.classList.contains('veu')) { if (BRAND[bg]) { if (BRAND[bg] !== 'branco') usadas.add(BRAND[bg]); } else fora.add(bg); }
    const textoProprio = [...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim());
    if (textoProprio || el.tagName.toLowerCase() === 'svg') {
      const tx = hexDe(c.color); if (!tx) return;
      if (BRAND[tx]) { if (BRAND[tx] !== 'branco' && textoProprio) usadas.add(BRAND[tx]); } else if (tx === '#000000') av.push('Texto preto puro: use chocolate.'); else if (textoProprio) fora.add(tx);
      if (!textoProprio || temFotoCheia) return;
      const f = BRAND[fundoDe(el, w)], t = BRAND[tx], g = parseFloat(c.fontSize);
      const trecho = '“' + el.textContent.trim().slice(0, 24) + '”';
      if (tx === '#C99A2E' && (f === 'creme' || f === 'salvia')) av.push(`Texto mostarda sobre ${f}: ${trecho}`);
      if (t === 'salvia' && f === 'creme') av.push(`Texto sálvia sobre creme: ${trecho}`);
      if (t === 'terracota' && f === 'mostarda' && g < 40) av.push(`Terracota pequeno sobre mostarda: ${trecho}`);
      if (tx === fundoDe(el, w)) av.push(`Texto da mesma cor do fundo: ${trecho}`);
    }
  });
  if (usadas.size > 3) av.unshift(`${usadas.size} cores da marca neste slide (${[...usadas].join(', ')}). O máximo é 3.`);
  if (fora.size) av.push('Cor fora da paleta: ' + [...fora].join(', '));
  st.avisos[i] = av;
  const lugar = document.querySelector(`.card[data-i="${i}"] .selo-lugar`);
  if (lugar) lugar.innerHTML = av.length ? `<span class="selo av" title="${esc(av.join('\n'))}">⚠ ${av.length}</span>` : '<span class="selo ok">✓ marca</span>';
}
function conferirTudo() {
  st.car?.slides.forEach((_, i) => conferirSlide(i));
  const itens = Object.entries(st.avisos).filter(([, a]) => a.length);
  abrirModal(`<h2>Conferir marca</h2>${itens.length ? `<p class="dica">Regras do guia da Negócios Creators. Clique no slide para corrigir.</p>
    ${itens.map(([i, a]) => `<p style="font-weight:800;margin:14px 0 6px">Slide ${+i + 1} · ${esc(st.car.slides[i]?.nome || '')}</p><ul class="avisos">${a.map(x => `<li>${esc(x)}</li>`).join('')}</ul>`).join('')}`
    : '<p class="dica" style="font-size:16px">Tudo dentro das regras da marca ✓<br>Até 3 cores por slide, sem combinação proibida, sem preto puro.</p>'}`);
}

/* ---------------- Exportar PNG ---------------- */
async function pngDoSlide(i) {
  const fr = st.frames[i], d = fr.contentDocument, [w, h] = dims();
  d.querySelectorAll('.__sel,.__hov').forEach(x => x.classList.remove('__sel', '__hov'));
  const ed = d.getElementById('__ed'); if (ed) ed.disabled = true;
  try {
    await d.fonts.ready;
    return await modernScreenshot.domToBlob(raiz(i), { scale: 2, width: w, height: h, type: 'image/png' });
  } finally { if (ed) ed.disabled = false; if (st.sel?.i === i && st.sel.el !== raiz(i)) st.sel.el.classList.add('__sel'); }
}
const nomeArq = (i) => `${String(i + 1).padStart(2, '0')}-${(st.car.slides[i].nome || 'slide').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\w]+/g, '-').toLowerCase()}.png`;
function baixarBlob(blob, nome) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nome; document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000); }
async function baixarSlide(i) { if (st.editando) terminarEdicao(); toast('Gerando PNG…'); baixarBlob(await pngDoSlide(i), nomeArq(i)); toast('PNG baixado ✓'); }
async function baixarTudo() {
  if (!st.car) return; if (st.editando) terminarEdicao();
  const zip = new JSZip(), n = st.car.slides.length;
  for (let i = 0; i < n; i++) { toast(`Gerando ${i + 1} de ${n}…`); zip.file(nomeArq(i), await pngDoSlide(i)); }
  if (st.car.legenda) zip.file('legenda.txt', st.car.legenda);
  const base = (st.car.titulo || 'carrossel').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\w]+/g, '-').toLowerCase();
  baixarBlob(await zip.generateAsync({ type: 'blob' }), base + '.zip'); toast(`<b>${n} PNGs</b> baixados em alta (2x) ✓`);
}

/* ---------------- Teclado ---------------- */
function teclas(ev) {
  const k = ev.key, mod = ev.ctrlKey || ev.metaKey;
  const alvoCampo = ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName) && !ev.target.ownerDocument?.defaultView?.frameElement;
  if (st.editando) {
    if (k === 'Escape') { ev.preventDefault(); terminarEdicao(); }
    else if (k === 'Enter' && !ev.shiftKey) { ev.preventDefault(); st.frames[st.editando.i].contentDocument.execCommand('insertLineBreak'); }
    return;
  }
  if (alvoCampo) return;
  if (mod && k.toLowerCase() === 'z') { ev.preventDefault(); desfazer(ev.shiftKey); return; }
  if (mod && k.toLowerCase() === 'y') { ev.preventDefault(); desfazer(true); return; }
  if (mod && k.toLowerCase() === 's') { ev.preventDefault(); salvarAgora(); return; }
  if (!st.sel) return;
  const { i, el } = st.sel, ehRaiz = el === raiz(i);
  if (k === 'Escape') { selecionar(null, null); return; }
  if (ehRaiz) return;
  if (k === 'Delete' || k === 'Backspace') { ev.preventDefault(); antes('del' + Math.random()); el.remove(); serializar(i); salvarLogo(); selecionar(i, raiz(i)); }
  else if (mod && k.toLowerCase() === 'd') { ev.preventDefault(); duplicarEl(); }
  else if (k === 'Enter') { ev.preventDefault(); if (el.textContent.trim() && el.tagName !== 'IMG') comecarEdicao(i, hospedeTexto(el, i)); }
  else if (k.startsWith('Arrow')) {
    ev.preventDefault(); const p = ev.shiftKey ? 10 : 2, [tx, ty] = translateDe(el); antes('seta');
    const dx = k === 'ArrowLeft' ? -p : k === 'ArrowRight' ? p : 0, dy = k === 'ArrowUp' ? -p : k === 'ArrowDown' ? p : 0;
    el.style.translate = `${tx + dx}px ${ty + dy}px`; serializar(i); salvarLogo();
  }
}
function duplicarEl() {
  const { i, el } = st.sel; antes('dup' + Math.random());
  const c = el.cloneNode(true); c.classList.remove('__sel', '__hov'); const [tx, ty] = translateDe(el); c.style.translate = `${tx + 30}px ${ty + 30}px`;
  el.after(c); serializar(i); salvarLogo(); selecionar(i, c);
}

/* ---------------- Modal / toast / status ---------------- */
function abrirModal(html, larga) { const m = $('#modal'); m.hidden = false; m.innerHTML = `<div class="caixa ${larga ? 'larga' : ''}" role="dialog" aria-modal="true"><button class="fechar" aria-label="Fechar">×</button>${html}</div>`; m.querySelector('.fechar').onclick = fecharModal; m.onclick = ev => { if (ev.target === m) fecharModal(); }; }
function fecharModal() { const m = $('#modal'); m.hidden = true; m.innerHTML = ''; }
let tToast; function toast(h) { const t = $('#toast'); t.innerHTML = h; t.hidden = false; clearTimeout(tToast); tToast = setTimeout(() => t.hidden = true, 3200); }
function status(t) { $('#status').textContent = t; }
function mudarZoom(f) { st.zoom = Math.min(1, Math.max(.15, Math.round((st.zoom + f) * 100) / 100)); try { localStorage.setItem('studio-zoom', st.zoom); } catch (e) {} if (st.car) { const sel = st.sel?.i; desenharFila(); if (sel != null) setTimeout(() => { const r = raiz(sel); if (r) selecionar(sel, r); }, 400); } }

/* ---------------- Ligações da interface ---------------- */
function ligar() {
  $('#bNovo').onclick = novoCarrossel; $('#bNovo2').onclick = novoCarrossel;
  $('#bExemplo').onclick = async () => { const id = novoId('c'); const e = exemplo(); st.lista[id] = { titulo: 'Exemplo · Mídia kit que marca responde', formato: '4:5', tema: 'nc', css: '', legenda: e.legenda, slides: e.slides, versao: 0, criadoEm: new Date().toISOString() }; await abrir(id); await salvarAgora(); };
  $('#bMenu').onclick = () => $('#lateral').classList.toggle('aberta');
  $('#busca').oninput = desenharLista;
  $('#lista').onclick = ev => { const b = ev.target.closest('.item-car'); if (b) abrir(b.dataset.id); };
  $('#titulo').oninput = ev => { if (st.car) { st.car.titulo = ev.target.value; salvarLogo(); } };
  $('#bDesfazer').onclick = () => desfazer(false); $('#bRefazer').onclick = () => desfazer(true);
  $('#bConferir').onclick = conferirTudo; $('#bBaixar').onclick = baixarTudo;
  $('#zMenos').onclick = () => mudarZoom(-.05); $('#zMais').onclick = () => mudarZoom(.05);
  $('#bConta').textContent = (st.user.email || '?')[0].toUpperCase();
  $('#bConta').onclick = () => { abrirModal(`<h2>Sua conta</h2><p class="dica">${esc(st.user.email)}</p><div class="linha" style="justify-content:flex-start"><button class="btn" id="cSenha">Trocar senha</button><button class="btn perigo" id="cSair">Sair</button></div>`); $('#cSenha').onclick = () => trocarSenha(false); $('#cSair').onclick = async () => { await sb.auth.signOut(); location.reload(); }; };
  document.querySelectorAll('.aba').forEach(a => a.onclick = () => {
    document.querySelectorAll('.aba').forEach(x => x.classList.toggle('ativa', x === a));
    ['editar', 'adicionar', 'carrossel'].forEach(n => $('#aba' + n[0].toUpperCase() + n.slice(1)).hidden = n !== a.dataset.aba);
    if (a.dataset.aba === 'adicionar') painelAdicionar(); if (a.dataset.aba === 'carrossel') painelCarrossel();
  });
  const pe = $('#abaEditar');
  pe.addEventListener('mousedown', ev => { if (st.editando && ev.target.closest('button')) ev.preventDefault(); });
  pe.addEventListener('input', ev => { const t = ev.target; if (!st.sel) return;
    if (t.dataset.p) { const par = t.closest('.campo'); par.querySelectorAll('input').forEach(x => { if (x !== t) x.value = t.value; }); aplicarEstilo(t.dataset.p, t.value, t.dataset.un); }
    if (t.dataset.livre) aplicarCor(t.closest('.amostras').dataset.acao, t.value);
  });
  pe.addEventListener('click', ev => {
    const b = ev.target.closest('button'); if (!b || !st.sel) return; const { i, el } = st.sel;
    if (b.dataset.cam != null) { const r = raiz(i), cam = []; let n = el; while (n && n !== r.parentElement) { cam.unshift(n); n = n.parentElement; } if (st.editando) terminarEdicao(); selecionar(i, cam[+b.dataset.cam]); }
    else if (b.dataset.cor != null) aplicarCor(b.closest('.amostras').dataset.acao, b.dataset.cor);
    else if (b.dataset.set) { antes('set-' + b.dataset.set); el.style.setProperty(b.dataset.set, b.dataset.v); serializar(i); salvarLogo(); painelEditar(); }
    else if (b.dataset.cmd) { st.frames[i].contentDocument.execCommand(b.dataset.cmd); serializar(i); salvarLogo(); }
    else if (b.dataset.fim) terminarEdicao();
    else if (b.dataset.editar) comecarEdicao(i, hospedeTexto(el, i));
    else if (b.dataset.foto) trocarFoto();
    else if (b.dataset.z) { antes('z'); el.style.zIndex = (parseInt(cs().zIndex) || 0) + (+b.dataset.z) * 5; if (cs().position === 'static') el.style.position = 'relative'; serializar(i); salvarLogo(); }
    else if (b.dataset.ordem) { antes('ordem' + Math.random()); if (+b.dataset.ordem < 0 && el.previousElementSibling) el.previousElementSibling.before(el); else if (+b.dataset.ordem > 0 && el.nextElementSibling) el.nextElementSibling.after(el); serializar(i); salvarLogo(); }
    else if (b.dataset.zerar) { antes('zerar'); el.style.translate = ''; el.style.rotate = ''; serializar(i); salvarLogo(); painelEditar(); }
    else if (b.dataset.dup) duplicarEl();
    else if (b.dataset.del) { antes('del' + Math.random()); el.remove(); serializar(i); salvarLogo(); selecionar(i, raiz(i)); }
  });
  $('#abaAdicionar').addEventListener('click', ev => {
    const b = ev.target.closest('button'); if (!b || !st.car) return;
    if (b.dataset.el) inserir(B.ELEMENTOS[b.dataset.el].html);
    else if (b.dataset.logo) inserir(`<img class="logo livre" style="left:88px;top:96px;height:120px" src="marca/${b.dataset.logo}.svg" alt="Negócios Creators">`);
    else if (b.dataset.midia) usarMidia(b.dataset.midia);
    else if (b.dataset.subir) { st.fotoNova = true; trocarFoto(); }
  });
  $('#arquivo').onchange = async ev => {
    const f = ev.target.files[0]; ev.target.value = ''; if (!f) return;
    if (!st.fotoNova && st.sel?.el.tagName !== 'IMG') st.sel = null;
    st.fotoNova = false; await subirFoto(f);
  };
  document.addEventListener('keydown', teclas);
  window.addEventListener('beforeunload', ev => { if (st.sujo) { salvarAgora(); ev.preventDefault(); ev.returnValue = ''; } });
}

/* ---------------- Início ---------------- */
(async function iniciar() {
  if (!(await entrar())) return;
  try { st.zoom = parseFloat(localStorage.getItem('studio-zoom')) || (innerWidth < 1300 ? .32 : .4); } catch (e) {}
  $('#app').hidden = false; ligar();
  await carregarLista(); ouvir();
  let alvo = location.hash.slice(1); try { alvo = alvo || localStorage.getItem('studio-ultimo'); } catch (e) {}
  if (alvo && st.lista[alvo] && !st.lista[alvo].arquivado) await abrir(alvo); else aplicarCarrossel(false);
  if (VEIO_DO_LINK) setTimeout(() => trocarSenha(true), 600);
})();
