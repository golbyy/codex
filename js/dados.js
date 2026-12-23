// Dados do Códex: tipos, armazenamento, campos, lixeira, imagens e cópia de segurança. Os arquivos em js/ dividem o mesmo escopo.
'use strict';
const TIPOS = { personagem: 'Personagem', reino: 'Reino', grupo: 'Grupo', lugar: 'Lugar', item: 'Item', evento: 'Evento', criatura: 'Criatura', nota: 'Nota' };
const PLURAL = { personagem: 'Personagens', reino: 'Reinos', grupo: 'Grupos', lugar: 'Lugares', item: 'Itens', evento: 'Eventos', criatura: 'Criaturas', nota: 'Notas' };
// O tipo de cada ficha é uma forma em tinta, no lugar de uma cor: o mesmo desenho na lista, no índice e no grafo.
const FORMAS = { personagem: '<circle r="5"/>', evento: '<circle r="4.2" fill="none" stroke-width="1.6"/>', reino: '<rect x="-4.5" y="-4.5" width="9" height="9"/>', nota: '<rect x="-4" y="-4" width="8" height="8" fill="none" stroke-width="1.6"/>', item: '<path d="M0-5.5 5.5 0 0 5.5-5.5 0Z"/>', lugar: '<path d="M0-5.5 5.5 4.5H-5.5Z"/>', criatura: '<path d="M0 5.5 5.5-4.5H-5.5Z"/>', grupo: '<path d="M5.2 0 2.6 4.5H-2.6L-5.2 0-2.6-4.5H2.6Z"/>', quadro: '<rect x="-5" y="-4.4" width="4.6" height="4" fill="none" stroke-width="1.2"/><rect x=".8" y=".6" width="4.4" height="4" fill="none" stroke-width="1.2"/><path d="M-2.8-.4V2.6H.8" fill="none" stroke-width="1.2"/>', pagina: '<path d="M-3.6-5H1.4L3.8-2.6V5H-3.6Z M-1.4 0H1.6 M-1.4 2.4H1.6" fill="none" stroke-width="1.3"/>' };
// Laços: c:'rel' = entre personagens; c:'afi' = pertencer/estar ligado a algo. inv = como o laço aparece do outro lado.
const LACOS = {
  aliado: { n: 'Aliado de', inv: 'Aliado de', c: 'rel' }, amizade: { n: 'Amigo de', inv: 'Amigo de', c: 'rel' }, familia: { n: 'Família de', inv: 'Família de', c: 'rel' },
  romance: { n: 'Romance com', inv: 'Romance com', c: 'rel' }, rival: { n: 'Rival de', inv: 'Rival de', c: 'rel' }, inimigo: { n: 'Inimigo de', inv: 'Inimigo de', c: 'rel' },
  mentor: { n: 'Mentor de', inv: 'Aprendiz de', c: 'rel' }, serve: { n: 'Serve a', inv: 'Servido por', c: 'rel' }, deve: { n: 'Deve favor a', inv: 'Credor de', c: 'rel' },
  membro: { n: 'Membro de', inv: 'Tem como membro', c: 'afi', alvo: 'grupo' }, lidera: { n: 'Lidera', inv: 'Liderado por', c: 'afi', alvo: 'grupo' },
  governa: { n: 'Governa', inv: 'Governado por', c: 'afi', alvo: 'reino' }, nasceu: { n: 'Nasceu em', inv: 'Terra natal de', c: 'afi', alvo: 'reino' },
  vive: { n: 'Vive em', inv: 'Lar de', c: 'afi', alvo: 'lugar' }, fica: { n: 'Fica em', inv: 'Contém', c: 'afi', alvo: 'lugar' },
  possui: { n: 'Possui', inv: 'Pertence a', c: 'afi', alvo: 'item' }, participou: { n: 'Participou de', inv: 'Teve a participação de', c: 'afi', alvo: 'evento' },
  outro: { n: 'Ligado a', inv: 'Ligado a', c: 'rel' }
};

// ---------- estado ----------
// notas = fichas; paginas = anotações; margens = a anotação de cada ficha (mesmo id); quadros = telas livres no formato JSON Canvas
const COLS = ['notas', 'lacos', 'paginas', 'margens', 'quadros', 'ajustes', 'lixo'];
const S = Object.fromEntries(COLS.map(c => [c, new Map()])), pronto = Object.fromEntries(COLS.map(c => [c, false]));
let db = null, local = false, desfazer = null, avisoTipo = '', importando = false, planoImport = null;
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const norm = s => String(s ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); // busca sem ligar para acento
const tipoDe = t => TIPOS[t] ? t : 'nota';
const glifo = t => `<svg class="g" viewBox="-6 -6 12 12" aria-hidden="true" fill="currentColor" stroke="currentColor" stroke-width="0">${FORMAS[t] || FORMAS.nota}</svg>`;
const novoId = (pre = 'n') => pre + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const ehPagina = id => /^pg-/.test(id || ''), ehQuadro = id => /^qd-/.test(id || '');
const semId = ({ id, ...r }) => r;
const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;
const dataHoje = () => new Date().toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' });
const quandoFoi = ms => ms ? new Date(ms).toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' }).replace('.', '') : '';
const escRe = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// casa [[Título]] e [[Título|texto]] exatos (não confunde "Rei" com "Reino")
const linkRe = (t, f = 'i') => new RegExp('\\[\\[\\s*' + escRe(t) + '\\s*(\\]\\]|\\|)', f);

// ---------- o jeito da tela: fica neste aparelho, fora da cópia de segurança ----------
const T = { abas: [{ h: 'inicio' }], ativa: 0, lado: true, painel: innerWidth >= 900, tema: '', mesa: false, abertos: [], cams: {} };
try { Object.assign(T, JSON.parse(localStorage.getItem('codex-tela') || '{}')) } catch (e) { }
if (!Array.isArray(T.abas) || !T.abas.length) T.abas = [{ h: 'inicio' }]; T.ativa = Math.min(Math.max(0, +T.ativa || 0), T.abas.length - 1);
if (!Array.isArray(T.abertos)) T.abertos = []; T.cams ||= {};
const guardarTela = () => { try { localStorage.setItem('codex-tela', JSON.stringify(T)) } catch (e) { } };
const aberto = k => T.abertos.includes(k), abrirFechar = (k, v) => { const tem = aberto(k); if (v ?? !tem) { if (!tem) T.abertos.push(k) } else T.abertos = T.abertos.filter(x => x !== k); guardarTela() };

// ---------- achar as coisas ----------
const visivel = n => !T.mesa || !n.secreta;
const porNome = (a, b) => a.titulo.localeCompare(b.titulo, 'pt', { numeric: true }); // Sessão 2 vem antes de Sessão 10
const cmp = (a, b) => ((a.ordem || 0) - (b.ordem || 0)) || porNome(a, b);
const notas = () => [...S.notas.values()].filter(visivel).sort(porNome);
const paginas = () => [...S.paginas.values()].filter(visivel).sort(cmp);
const quadros = () => [...S.quadros.values()].filter(visivel).sort(cmp);
const todos = () => [...S.notas.values(), ...S.paginas.values(), ...S.quadros.values()].filter(visivel);
const colDe = id => S.notas.has(id) ? 'notas' : S.paginas.has(id) ? 'paginas' : S.quadros.has(id) ? 'quadros' : '';
const item = id => S[colDe(id)]?.get(id);
const tipoItem = n => ehPagina(n.id) ? 'pagina' : ehQuadro(n.id) ? 'quadro' : n.tipo;
const nomeTipo = n => ({ pagina: 'Página', quadro: 'Quadro' })[tipoItem(n)] || TIPOS[n.tipo];
const glifoDe = n => glifo(tipoItem(n));
const achaEm = (m, t) => { for (const n of m.values()) if (n.titulo.toLowerCase() === t) return n };
const porTitulo = t => achaEm(S.notas, String(t).trim().toLowerCase());
const alvoDe = t => { t = String(t).trim().toLowerCase(); return achaEm(S.notas, t) || achaEm(S.paginas, t) || achaEm(S.quadros, t) }; // [[Nome]] procura primeiro nas fichas
const margem = id => S.margens.get(id)?.texto || '';
const linkNota = n => `<a class="wl" href="#${esc(n.id)}">${esc(n.titulo)}</a>`;
const filhas = id => [...paginas(), ...quadros(), ...notas().filter(n => n.pai)].filter(p => (item(p.pai) ? p.pai : '') === (id || '') && (id || !S.notas.has(p.id))).sort(cmp);
function ramo(id, vistas = new Set()) { if (vistas.has(id)) return vistas; vistas.add(id); for (const f of filhas(id)) ramo(f.id, vistas); return vistas }
function trilhaDe(n) { const r = [], v = new Set([n.id]); for (let x = item(n.pai); x && !v.has(x.id); x = item(x.pai)) { v.add(x.id); r.unshift(x) } return r }
function lacosDe(id) {
  return [...S.lacos.values()].filter(l => l.de === id || l.para === id).map(l => {
    const t = LACOS[l.tipo] || LACOS.outro, ida = l.de === id;
    return { l, c: t.c, rot: ida ? t.n : t.inv, outro: S.notas.get(ida ? l.para : l.de) };
  }).filter(x => x.outro && visivel(x.outro)).sort((a, b) => a.rot.localeCompare(b.rot, 'pt') || porNome(a.outro, b.outro));
}
const textoDe = n => ehQuadro(n.id) ? n.nodes.map(x => x.text || x.label || '').join('\n') : n.corpo + (margem(n.id) && !T.mesa ? '\n' + margem(n.id) : '');
const citam = (titulo, id) => { const re = linkRe(titulo); return todos().filter(o => o.id !== id && (re.test(textoDe(o)) || (ehQuadro(o.id) && o.nodes.some(x => x.file === id)))) };

// ---------- campos de cada tipo (as propriedades do Notion) ----------
const PATENTES = ['Dormente', 'Desperto', 'Ascendido', 'Transcendente', 'Supremo', 'Sagrado', 'Divino'];
const sel = (nome, ...ops) => ({ k: norm(nome).replace(/[^a-z0-9]+/g, '_'), nome, tipo: 'selecao', ops }), txt = (nome, tipo = 'texto') => ({ k: norm(nome).replace(/[^a-z0-9]+/g, '_'), nome, tipo });
const CAMPOS = {
  personagem: [sel('Papel', 'Jogador', 'Aliado', 'Neutro', 'Antagonista'), sel('Situação', 'Vivo', 'Morto', 'Desaparecido', 'Desconhecida'), sel('Patente', ...PATENTES), txt('Aspecto')],
  reino: [txt('Governante'), sel('Situação', 'De pé', 'Em crise', 'Caído')],
  grupo: [sel('Atitude', 'Hostil', 'Desconfiado', 'Neutro', 'Amigável', 'Leal')],
  lugar: [sel('Mundo', 'Mundo desperto', 'Reino dos Sonhos'), sel('Perigo', '1', '2', '3', '4', '5')],
  item: [sel('Forma', 'Arma', 'Armadura', 'Amuleto', 'Ferramenta', 'Outra'), sel('Patente', 'Dormente', 'Desperta', 'Ascendida', 'Transcendente', 'Suprema', 'Sagrada', 'Divina'), txt('Nível', 'numero')],
  evento: [txt('Quando'), txt('Ordem', 'numero')],
  criatura: [sel('Patente', 'Dormente', 'Desperta', 'Caída', 'Corrompida', 'Grande', 'Amaldiçoada', 'Profana'), sel('Classe', 'Fera', 'Monstro', 'Demônio', 'Diabo', 'Tirano', 'Terror', 'Titã')],
  nota: [], pagina: [sel('Situação', 'Ideia', 'Rascunho', 'Pronta', 'Já usada'), txt('Data', 'data')]
};
const camposDe = t => { const c = S.ajustes.get('campos')?.tipos?.[t]; return Array.isArray(c) ? c : CAMPOS[t] || [] };
const guardarCampos = (t, lista) => guardarDepois('ajustes', 'campos', { tipos: { ...(S.ajustes.get('campos')?.tipos || {}), [t]: lista } }, 0);
const visoes = () => S.ajustes.get('visoes')?.lista || [];
const guardarVisoes = lista => guardarDepois('ajustes', 'visoes', { lista }, 0);
const todasTags = () => [...new Set([...S.notas.values(), ...S.paginas.values()].flatMap(n => n.tags))].sort((a, b) => a.localeCompare(b, 'pt'));

function aviso(m, o = {}) {
  const a = $('#aviso'); avisoTipo = m ? (o.tipo || '') : ''; desfazer = m && o.fn || null; clearTimeout(aviso.t);
  a.innerHTML = m ? `<span>${esc(m)}</span>${o.acao ? `<button id="avisoAcao">${esc(o.acao)}</button>` : ''}<button class="mini" id="avisoX" aria-label="Fechar aviso">${ic('x')}</button>` : '';
  a.classList.toggle('on', !!m); if (m && !o.tipo) aviso.t = setTimeout(() => aviso(''), o.acao ? 10000 : 5000);
}

// ---------- armazenamento ----------
async function put(col, id, data, quieto) {
  data = limpo(data); if (local) { S[col].set(id, { ...data, id }); salvarLocal(); if (!quieto) render(true); return true }
  try { await db.collection(col).doc(id).set(data); return true }
  catch (e) { aviso(e?.code === 'quota_exceeded' ? 'O códex está cheio: apague fichas antigas para criar novas.' : 'Não consegui salvar agora. Tente de novo em instantes.', { tipo: 'erro' }); return false }
}
async function del(col, id, quieto) {
  S[col].delete(id); const k = col + '/' + id; clearTimeout(pend.get(k)?.t); pend.delete(k);
  if (local) { salvarLocal(); if (!quieto) render(true); return true }
  try { await db.collection(col).doc(id).delete(); return true } catch (e) { aviso('Não consegui apagar agora.', { tipo: 'erro' }); return false }
}
// Sem o banco do Claude (página aberta direto do computador), tudo fica guardado neste navegador.
let tLocal = 0;
function gravarLocal() {
  clearTimeout(tLocal); tLocal = 0;
  try { localStorage.setItem('codex-local', JSON.stringify(Object.fromEntries(COLS.map(c => [c, [...S[c].values()]])))) }
  catch (e) { aviso('Este navegador não deixou salvar. Guarde uma cópia de segurança antes de fechar.', { tipo: 'erro' }) }
}
const salvarLocal = () => { if (!tLocal) tLocal = setTimeout(gravarLocal, 250) };
function lerLocal() {
  try { const d = JSON.parse(localStorage.getItem('codex-local') || '{}'); for (const c of COLS) S[c] = new Map((Array.isArray(d[c]) ? d[c] : []).map(x => [x.id, normal(c, x, x.id)])) } catch (e) { }
}
// Anotações se salvam sozinhas: guarda na hora na memória e grava pouco depois da última tecla, uma escrita por vez.
const pend = new Map(); let filaGrava = Promise.resolve();
const estado = m => $$('.estado').forEach(e => { e.textContent = m });
function guardarDepois(col, id, dados, espera = 700) {
  const k = col + '/' + id; clearTimeout(pend.get(k)?.t); S[col].set(id, { ...dados, id });
  pend.set(k, { col, id, dados, t: setTimeout(() => gravarPend(k), espera) }); estado('Salvando…');
}
function gravarPend(k) {
  const p = pend.get(k); if (!p) return filaGrava; clearTimeout(p.t); p.t = 0;
  return filaGrava = filaGrava.then(async () => {
    if (pend.get(k) !== p) return;
    const ok = await put(p.col, p.id, semId(p.dados), true);
    if (pend.get(k) !== p) return; // já tem texto mais novo na fila
    if (ok) { pend.delete(k); if (!pend.size) { estado('Salvo'); depoisDeSalvar() } }
    else { estado('Não salvou. Tento de novo em instantes.'); p.t = setTimeout(() => gravarPend(k), 10000) }
  });
}
const gravarTudo = () => { for (const k of [...pend.keys()]) gravarPend(k); if (tLocal) gravarLocal() };
const mudar = (id, parte, texto) => { const col = colDe(id), n = S[col]?.get(id); if (n) guardarDepois(col, id, { ...n, ...parte, editado: texto ? Date.now() : n.editado }) };
const mudarProp = (id, k, v) => { const n = item(id); if (!n) return; const props = { ...n.props }; if (v === '' || v == null || v === false) delete props[k]; else props[k] = v; mudar(id, { props }, true) };
function mudarMargem(id, texto) {
  if (texto.trim()) guardarDepois('margens', id, { texto, editado: Date.now() });
  else if (S.margens.has(id)) { del('margens', id, true); estado('Salvo') }
}
// O banco é texto de fora: normaliza cada documento antes de usar.
const texto = v => String(v ?? ''), listaDe = v => Array.isArray(v) ? v : [];
const propsDe = p => { const r = {}; if (p && typeof p === 'object' && !Array.isArray(p)) for (const [k, v] of Object.entries(p)) if (['string', 'number', 'boolean'].includes(typeof v)) r[k] = v; return r };
const LADOS = ['top', 'right', 'bottom', 'left'], corOk = c => /^[1-6]$|^#[0-9a-f]{6}$/i.test(c) ? c : undefined, limpo = o => JSON.parse(JSON.stringify(o));
function normalQuadro(d) {
  const ids = new Set(), num = (v, p) => Number.isFinite(+v) ? Math.round(+v) : p;
  const nodes = listaDe(d.nodes).filter(n => n && typeof n.id === 'string' && ['text', 'file', 'link', 'group'].includes(n.type) && !ids.has(n.id) && ids.add(n.id)).map(n => limpo({
    id: n.id, type: n.type, x: num(n.x, 0), y: num(n.y, 0), width: Math.max(40, num(n.width, 260)), height: Math.max(30, num(n.height, 120)), color: corOk(n.color),
    ...(n.type === 'text' ? { text: texto(n.text) } : n.type === 'file' ? { file: texto(n.file) } : n.type === 'link' ? { url: texto(n.url) } : { label: texto(n.label) })
  }));
  const edges = listaDe(d.edges).filter(e => e && typeof e.id === 'string' && ids.has(e.fromNode) && ids.has(e.toNode)).map(e => limpo({
    id: e.id, fromNode: e.fromNode, toNode: e.toNode, fromSide: LADOS.includes(e.fromSide) ? e.fromSide : undefined, toSide: LADOS.includes(e.toSide) ? e.toSide : undefined,
    fromEnd: e.fromEnd === 'arrow' ? 'arrow' : undefined, toEnd: e.toEnd === 'none' ? 'none' : undefined, color: corOk(e.color), label: e.label ? texto(e.label) : undefined
  }));
  return { nodes, edges };
}
function normal(col, d, id) {
  const base = { id, titulo: texto(d.titulo || 'Sem título'), pai: texto(d.pai), fixada: !!d.fixada, secreta: !!d.secreta, ordem: +d.ordem || 0, criado: +d.criado || 0, editado: +d.editado || 0 };
  const escrita = { corpo: texto(d.corpo), tags: listaDe(d.tags).map(String), props: propsDe(d.props), larga: !!d.larga, modelo: !!d.modelo };
  if (col === 'notas') return { ...base, ...escrita, tipo: tipoDe(d.tipo), resumo: texto(d.resumo), imagem: texto(d.imagem) };
  if (col === 'paginas') return { ...base, ...escrita };
  if (col === 'quadros') return { ...base, travado: !!d.travado, ...normalQuadro(d) };
  if (col === 'margens') return { id, texto: texto(d.texto), editado: +d.editado || 0 };
  if (col === 'ajustes' || col === 'lixo') return { ...limpo(d), id };
  return { id, de: texto(d.de), para: texto(d.para), tipo: LACOS[d.tipo] ? d.tipo : 'outro', detalhe: texto(d.detalhe), quando: texto(d.quando), criado: +d.criado || 0 };
}
function ouvir(col) {
  const t = setTimeout(() => aviso('O códex está demorando para responder. Os dados podem estar desatualizados.', { tipo: 'conexao' }), 10000);
  db.collection(col).onSnapshot(snap => {
    if (!snap.metadata?.fromCache) { clearTimeout(t); if (avisoTipo === 'conexao') aviso('') }
    S[col] = new Map(snap.docs.map(d => [d.id, normal(col, d.data() || {}, d.id)]));
    for (const p of pend.values()) if (p.col === col) S[col].set(p.id, { ...p.dados, id: p.id }); // o que ainda está sendo salvo vale mais
    pronto[col] = true; render();
  }, () => { clearTimeout(t); aviso('A conexão com o códex caiu. Recarregue a página para continuar editando.', { tipo: 'conexao' }) });
}
// Outra aba do navegador salvou: relê, sem perder o que está sendo escrito aqui.
addEventListener('storage', e => { if (local && e.key === 'codex-local') { lerLocal(); for (const p of pend.values()) S[p.col].set(p.id, { ...p.dados, id: p.id }); render() } });

// ---------- criar, renomear, mover, jogar fora ----------
const nomeLivre = t => { let n = 2, r = t; while (alvoDe(r)) r = `${t} (${n++})`; return r };
const fimDa = pai => filhas(pai).reduce((m, x) => Math.max(m, x.ordem || 0), 0);
function criar(col, dados) {
  const id = novoId({ paginas: 'pg-', quadros: 'qd-' }[col] || 'n'), d = semId(normal(col, { criado: Date.now(), editado: Date.now(), ...dados }, id));
  d.ordem = fimDa(d.pai) || 0; S[col].set(id, { ...d, id }); put(col, id, d, true); return id;
}
// Trocar o nome atualiza os [[links]] em todo lugar
function renomearLinks(antigo, novo) {
  let k = 0; const re = linkRe(antigo), sub = t => t.replace(linkRe(antigo, 'gi'), (m, fim) => '[[' + novo + fim);
  for (const [col, c] of [['notas', 'corpo'], ['paginas', 'corpo'], ['margens', 'texto']]) for (const [id, o] of [...S[col]]) if (re.test(o[c])) { guardarDepois(col, id, { ...o, [c]: sub(o[c]) }, 0); k++ }
  for (const [id, o] of [...S.quadros]) if (o.nodes.some(n => re.test(n.text || ''))) { guardarDepois('quadros', id, { ...o, nodes: o.nodes.map(n => n.text ? { ...n, text: sub(n.text) } : n) }, 0); k++ }
  return k;
}
function renomear(id, bruto) {
  const p = item(id); if (!p) return ''; let novo = bruto.replace(/[\[\]|\n]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 200) || 'Sem título'; const velho = p.titulo;
  if (novo === velho) return novo; const outro = alvoDe(novo);
  if (outro && outro.id !== id && novo !== 'Sem título') { novo = nomeLivre(novo); aviso(`Já existe algo com esse nome, então ficou “${novo}”.`) }
  const unico = velho !== 'Sem título' && alvoDe(velho)?.id === id;
  mudar(id, { titulo: novo }, true);
  if (unico) { const k = renomearLinks(velho, novo); if (k) aviso(`Links atualizados em ${plural(k, 'lugar', 'lugares')}.`) }
  return novo;
}
function mover(id, pai, antesDe) { // antesDe: id da irmã que vem logo depois
  if (id === pai || (pai && ramo(id).has(pai))) { aviso('Não dá para guardar uma coisa dentro dela mesma.'); return false }
  const irmas = filhas(pai).filter(x => x.id !== id), i = antesDe ? irmas.findIndex(x => x.id === antesDe) : irmas.length; irmas.splice(i < 0 ? irmas.length : i, 0, { ...item(id), id });
  mudar(id, { pai: pai || '' }); irmas.forEach((x, k) => { if ((item(x.id).ordem || 0) !== k + 1) mudar(x.id, { ordem: k + 1 }) }); if (pai) abrirFechar(pai, true); return true;
}
async function jogarFora(id) {
  const col = colDe(id), n = item(id); if (!n) return; gravarTudo();
  const ls = col === 'notas' ? [...S.lacos.values()].filter(l => l.de === id || l.para === id) : [], mg = S.margens.get(id), fs = filhas(id).map(f => f.id), lx = 'lx-' + id;
  const d = limpo({ col, doc: n, lacos: ls, margem: mg || null, filhas: fs, quando: Date.now() });
  S.lixo.set(lx, { ...d, id: lx }); if (!await put('lixo', lx, d, true)) { S.lixo.delete(lx); return }
  for (const f of fs) mudar(f, { pai: n.pai }); for (const l of ls) await del('lacos', l.id, true); if (mg) await del('margens', id, true); await del(col, id, true);
  T.abas = T.abas.filter((a, i) => a.h !== id || i === T.ativa); T.ativa = Math.min(T.ativa, T.abas.length - 1); guardarTela();
  if (espiando === id) fecharEspiada(); if (rotaAtual() === id) location.hash = n.pai && item(n.pai) ? n.pai : 'inicio'; else render(true);
  aviso(`“${n.titulo}” foi para a lixeira.`, { acao: 'Desfazer', fn: () => restaurar(lx, true) });
}
async function restaurar(lx, abrir) {
  const x = S.lixo.get(lx); if (!x || !['notas', 'paginas', 'quadros'].includes(x.col)) return; const d = normal(x.col, x.doc, x.doc.id);
  if (d.titulo !== 'Sem título' && alvoDe(d.titulo)) d.titulo = nomeLivre(d.titulo);
  S[x.col].set(d.id, d); if (!await put(x.col, d.id, semId(d), true)) return; if (x.margem) { S.margens.set(d.id, x.margem); await put('margens', d.id, semId(x.margem), true) }
  for (const l of listaDe(x.lacos)) if (S.notas.has(l.de) && S.notas.has(l.para)) { S.lacos.set(l.id, l); await put('lacos', l.id, semId(l), true) }
  for (const f of listaDe(x.filhas)) if (item(f)) mudar(f, { pai: d.id });
  await del('lixo', lx, true); if (abrir && location.hash !== '#' + d.id) location.hash = d.id; else render(true);
}
function criarLaco(de, para, tipo, detalhe = '', quando = '') {
  if (de === para) { aviso('Uma ficha não pode ter laço com ela mesma.'); return false }
  const sim = LACOS[tipo].n === LACOS[tipo].inv;
  if ([...S.lacos.values()].some(l => l.tipo === tipo && ((l.de === de && l.para === para) || (sim && l.de === para && l.para === de)))) { aviso('Esse laço já existe.'); return false }
  const id = novoId('l'), d = { de, para, tipo, detalhe, quando, criado: Date.now() }; S.lacos.set(id, { ...d, id }); put('lacos', id, d, true); return true;
}

// ---------- imagens: ficam no navegador (IndexedDB), que aguenta bem mais que o resto ----------
const IMG = {
  cache: new Map(), abrir: null,
  banco() { return this.abrir ??= new Promise((ok, ruim) => { const r = indexedDB.open('codex-imagens', 1); r.onupgradeneeded = () => r.result.createObjectStore('img'); r.onsuccess = () => ok(r.result); r.onerror = () => ruim(r.error) }) },
  async op(modo, f) { const b = await this.banco(); return new Promise((ok, ruim) => { const r = f(b.transaction('img', modo).objectStore('img')); r.onsuccess = () => ok(r.result); r.onerror = () => ruim(r.error) }) },
  async ler(id) { if (!this.cache.has(id)) { let v = ''; try { v = await this.op('readonly', s => s.get(id)) || '' } catch (e) { } this.cache.set(id, v) } return this.cache.get(id) },
  async por(id, url) { this.cache.set(id, url); await this.op('readwrite', s => s.put(url, id)) },
  async deArquivo(f) {
    const url = URL.createObjectURL(f), im = new Image(); im.src = url;
    try { await im.decode() } catch (e) { aviso('Não consegui abrir essa imagem.'); return null } finally { URL.revokeObjectURL(url) }
    const k = Math.min(1, 1600 / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas'); c.width = Math.max(1, im.naturalWidth * k); c.height = Math.max(1, im.naturalHeight * k); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
    const id = novoId('i'); try { await this.por(id, c.toDataURL('image/webp', .85)) } catch (e) { aviso('Este navegador não deixou guardar a imagem.'); return null }
    return { ref: 'img:' + id, w: c.width, h: c.height };
  }
};
const imgTag = (ref, alt = '', extra = '') => /^img:/.test(ref) ? `<img data-img="${esc(ref.slice(4))}" alt="${esc(alt)}"${extra}>` : /^https?:\/\//.test(ref) ? `<img src="${esc(ref)}" alt="${esc(alt)}" loading="lazy" referrerpolicy="no-referrer"${extra}>` : '';
const hidratar = r => $$('img[data-img]:not([src])', r).forEach(async i => { const u = await IMG.ler(i.dataset.img); if (u) i.src = u; else i.classList.add('perdida') });
new MutationObserver(l => { if (l.some(m => m.addedNodes.length)) hidratar(document) }).observe(document.documentElement, { childList: true, subtree: true });
const pedirArquivo = (aceita, varios) => new Promise(ok => { const i = document.createElement('input'); i.type = 'file'; i.accept = aceita; i.multiple = !!varios; i.onchange = () => ok([...i.files]); i.oncancel = () => ok([]); i.click() });
function baixar(nome, conteudo, tipo = 'application/json') { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([conteudo], { type: tipo })); a.download = nome.replace(/[\\/:*?"<>|]/g, '-'); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000) }

// ---------- cópia de segurança ----------
async function backupJSON(comImagens) {
  const d = new Date(), dia = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const r = { formato: 'codex-rpg', versao: 3, exportado: dia, ...Object.fromEntries(['notas', 'lacos', 'paginas', 'margens', 'quadros', 'ajustes'].map(c => [c, [...S[c].values()]])) };
  if (comImagens) { r.imagens = {}; for (const id of new Set([...JSON.stringify(r).matchAll(/img:(i[a-z0-9]+)/g)].map(m => m[1]))) { const u = await IMG.ler(id); if (u) r.imagens[id] = u } }
  return JSON.stringify(r, null, 1);
}
function lerBackup(txt) {
  let d; try { d = JSON.parse(txt) } catch (e) { return { erro: 'Esse texto não é um JSON válido.' } }
  if (!d || !['notas', 'paginas', 'quadros'].some(c => Array.isArray(d[c]))) return { erro: 'Não achei fichas nem páginas nesse texto.' };
  const idOk = v => typeof v === 'string' && /^[A-Za-z0-9_-]{1,80}$/.test(v), agora = Date.now(), nomes = new Set(), mapa = new Map();
  const p = { novas: [], atualizadas: [], puladas: [], lacos: [], lacosPulados: 0, paginas: [], margens: [], quadros: [], ajustes: [], imagens: [], velhas: 0 };
  // o que a cópia não traz (pasta, campos, imagem) continua como está aqui
  const junta = (col, n, extra) => { const cá = S[col].get(n.id); return semId(normal(col, { criado: agora, editado: agora, ...(cá || {}), ...n, ...extra }, n.id)) };
  for (const n of listaDe(d.notas)) {
    const titulo = typeof n?.titulo === 'string' ? n.titulo.trim().slice(0, 200) : '', chave = titulo.toLowerCase();
    if (!idOk(n?.id) || !titulo || /[\[\]|]/.test(titulo) || nomes.has(chave)) { p.puladas.push(titulo || '(sem nome)'); continue }
    nomes.add(chave); const igual = porTitulo(titulo), cá = S.notas.get(n.id), dados = () => junta('notas', n, { titulo });
    if (igual && igual.id !== n.id) { mapa.set(n.id, igual.id); p.puladas.push(titulo) } // já existe com outro código: fica a sua, e os laços apontam para ela
    else { mapa.set(n.id, n.id); if (!cá) p.novas.push({ id: n.id, dados: dados() }); else if (cá.editado > (+n.editado || 0)) p.velhas++; else p.atualizadas.push({ id: n.id, dados: dados() }) }
  }
  const alvo = v => mapa.get(v) || (S.notas.has(v) ? v : null), ja = new Set([...S.lacos.values()].map(l => l.de + '>' + l.para + '>' + l.tipo));
  for (const l of listaDe(d.lacos)) {
    const de = alvo(l?.de), para = alvo(l?.para), tipo = LACOS[l?.tipo] ? l.tipo : 'outro', k = de + '>' + para + '>' + tipo;
    if (!idOk(l?.id) || !de || !para || de === para || (!S.lacos.has(l.id) && ja.has(k))) { p.lacosPulados++; continue }
    ja.add(k); p.lacos.push({ id: l.id, novo: !S.lacos.has(l.id), dados: { de, para, tipo, detalhe: texto(l.detalhe).slice(0, 200), quando: texto(l.quando).slice(0, 100), criado: +l.criado || agora } });
  }
  for (const [col, ok] of [['paginas', ehPagina], ['quadros', ehQuadro]]) for (const x of listaDe(d[col])) {
    const titulo = texto(x?.titulo).replace(/[\[\]|]/g, '').trim().slice(0, 200); if (!idOk(x?.id) || !ok(x.id) || !titulo) continue;
    const cá = S[col].get(x.id); if (cá && cá.editado >= (+x.editado || 0)) { p.velhas++; continue } p[col].push({ id: x.id, novo: !cá, dados: junta(col, x, { titulo }) });
  }
  for (const x of listaDe(d.margens)) {
    const id = alvo(x?.id), t = texto(x?.texto); if (!id || !t.trim()) continue; const cá = S.margens.get(id);
    if (cá && cá.editado >= (+x.editado || 0)) p.velhas++; else p.margens.push({ id, dados: { texto: t, editado: +x.editado || agora } });
  }
  for (const x of listaDe(d.ajustes)) if (['campos', 'visoes'].includes(x?.id) && !S.ajustes.has(x.id)) p.ajustes.push({ id: x.id, dados: semId(x) });
  if (d.imagens && typeof d.imagens === 'object') for (const [id, u] of Object.entries(d.imagens)) if (/^i[a-z0-9]+$/.test(id) && /^data:image\/(webp|png|jpeg|gif);base64,/.test(u)) p.imagens.push([id, u]);
  return { plano: p };
}
function contarPlano(p) {
  const partes = [], ln = p.lacos.filter(x => x.novo).length, la = p.lacos.length - ln;
  if (p.novas.length) partes.push('criar ' + plural(p.novas.length, 'ficha nova', 'fichas novas'));
  if (p.atualizadas.length || la) partes.push('atualizar ' + [p.atualizadas.length && plural(p.atualizadas.length, 'ficha', 'fichas'), la && plural(la, 'laço', 'laços')].filter(Boolean).join(' e '));
  if (ln) partes.push('ligar ' + plural(ln, 'laço novo', 'laços novos'));
  if (p.paginas.length) partes.push('trazer ' + plural(p.paginas.length, 'página', 'páginas'));
  if (p.quadros.length) partes.push('trazer ' + plural(p.quadros.length, 'quadro', 'quadros'));
  if (p.margens.length) partes.push('trazer a sua anotação em ' + plural(p.margens.length, 'ficha', 'fichas'));
  let s = partes.length ? `Isso vai ${partes.join(', ').replace(/, ([^,]*)$/, ' e $1')}.` : 'Nada novo para carregar.';
  if (p.puladas.length) s += ` ${plural(p.puladas.length, 'ficha fica', 'fichas ficam')} de fora porque o nome já existe ou não serve: ${p.puladas.slice(0, 5).join(', ')}${p.puladas.length > 5 ? '…' : ''}.`;
  if (p.lacosPulados) s += ` ${plural(p.lacosPulados, 'laço fica', 'laços ficam')} de fora (repetido ou sem as duas fichas).`;
  if (p.velhas) s += ` ${plural(p.velhas, 'item fica como está', 'itens ficam como estão')}: o daqui é igual ou mais novo.`;
  return { s, tem: !!partes.length };
}
async function importar(p, passo = () => { }) {
  importando = true; const fila = [['notas', [...p.novas, ...p.atualizadas]], ['lacos', p.lacos], ['paginas', p.paginas], ['quadros', p.quadros], ['margens', p.margens], ['ajustes', p.ajustes]].flatMap(([c, l]) => l.map(x => [c, x])); let i = 0, falhas = 0;
  for (const [id, u] of p.imagens) try { await IMG.por(id, u) } catch (e) { falhas++ }
  for (const [col, x] of fila) { S[col].set(x.id, { ...x.dados, id: x.id }); if (!await put(col, x.id, x.dados, true)) falhas++; passo(++i, fila.length) }
  importando = false; if (local) gravarLocal();
  aviso(falhas ? `${plural(falhas, 'item falhou', 'itens falharam')}. Carregue a mesma cópia de novo: o que já entrou não se repete.` : `Pronto: ${plural(fila.length, 'item carregado', 'itens carregados')}.`, falhas ? { tipo: 'erro' } : {}); return !falhas;
}
