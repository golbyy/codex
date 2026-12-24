// Dados do Códex: tipos, armazenamento, campos, lixeira, imagens e cópia de segurança. Os arquivos em js/ dividem o mesmo escopo.
'use strict';
const TIPOS = {
  personagem: 'Personagem',
  reino: 'Reino',
  grupo: 'Grupo',
  lugar: 'Lugar',
  item: 'Item',
  evento: 'Evento',
  criatura: 'Criatura',
  nota: 'Nota'
};
const PLURAL = {
  personagem: 'Personagens',
  reino: 'Reinos',
  grupo: 'Grupos',
  lugar: 'Lugares',
  item: 'Itens',
  evento: 'Eventos',
  criatura: 'Criaturas',
  nota: 'Notas'
};
// O tipo de cada ficha é uma forma em tinta, no lugar de uma cor: o mesmo desenho na lista, no índice e no grafo.
const FORMAS = {
  personagem: '<circle r="5"/>',
  evento: '<circle r="4.2" fill="none" stroke-width="1.6"/>',
  reino: '<rect x="-4.5" y="-4.5" width="9" height="9"/>',
  nota: '<rect x="-4" y="-4" width="8" height="8" fill="none" stroke-width="1.6"/>',
  item: '<path d="M0-5.5 5.5 0 0 5.5-5.5 0Z"/>',
  lugar: '<path d="M0-5.5 5.5 4.5H-5.5Z"/>',
  criatura: '<path d="M0 5.5 5.5-4.5H-5.5Z"/>',
  grupo: '<path d="M5.2 0 2.6 4.5H-2.6L-5.2 0-2.6-4.5H2.6Z"/>',
  quadro: '<rect x="-5" y="-4.4" width="4.6" height="4" fill="none" stroke-width="1.2"/><rect x=".8" y=".6" width="4.4" height="4" fill="none" stroke-width="1.2"/><path d="M-2.8-.4V2.6H.8" fill="none" stroke-width="1.2"/>',
  pagina: '<path d="M-3.6-5H1.4L3.8-2.6V5H-3.6Z M-1.4 0H1.6 M-1.4 2.4H1.6" fill="none" stroke-width="1.3"/>'
};
// Laços: c:'rel' = entre personagens; c:'afi' = pertencer/estar ligado a algo. inv = como o laço aparece do outro lado.
const LACOS = {
  aliado: { n: 'Aliado de', inv: 'Aliado de', c: 'rel' }, amizade: { n: 'Amigo de', inv: 'Amigo de', c: 'rel' }, familia: { n: 'Família de', inv: 'Família de', c: 'rel' },
  romance: { n: 'Romance com', inv: 'Romance com', c: 'rel' }, rival: { n: 'Rival de', inv: 'Rival de', c: 'rel' }, inimigo: { n: 'Inimigo de', inv: 'Inimigo de', c: 'rel' },
  mentor: { n: 'Mentor de', inv: 'Aprendiz de', c: 'rel' }, serve: { n: 'Serve a', inv: 'Servido por', c: 'rel' }, deve: { n: 'Deve favor a', inv: 'Credor de', c: 'rel' },
  membro: { n: 'Membro de', inv: 'Tem como membro', c: 'afi', alvo: 'grupo' }, lidera: { n: 'Lidera', inv: 'Liderado por', c: 'afi', alvo: 'grupo' },
  governa: { n: 'Governa', inv: 'Governado por', c: 'afi', alvo: 'reino' }, nasceu: { n: 'Nasceu em', inv: 'Terra natal de', c: 'afi', alvo: 'reino' },
  vive: { n: 'Vive em', inv: 'Lar de', c: 'afi', alvo: 'lugar' }, fica: { n: 'Fica em', inv: 'Contém', c: 'afi', alvo: 'lugar' },
  possui: { n: 'Possui', inv: 'Pertence a', c: 'afi', alvo: 'item' }, participou: {
    n: 'Participou de',
    inv: 'Teve a participação de',
    c: 'afi',
    alvo: 'evento'
  },
  outro: { n: 'Ligado a', inv: 'Ligado a', c: 'rel' }
};

// ---------- estado ----------
// notas = fichas; paginas = anotações; margens = a anotação de cada ficha (mesmo id); quadros = telas livres no formato JSON Canvas
const COLECOES = ['notas', 'lacos', 'paginas', 'margens', 'quadros', 'ajustes', 'lixo'];
const guardados = Object.fromEntries(COLECOES.map(c => [c, new Map()]));
const pronto = Object.fromEntries(COLECOES.map(c => [c, false]));
let db = null, local = false, desfazer = null, avisoTipo = '', importando = false, planoImport = null;
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = v =>
  String(v ?? '').replace(
    /[&<>"']/g,
    c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])
  );
const semAcento = s => String(s ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); // busca sem ligar para acento
const tipoDe = t => Object.hasOwn(TIPOS, t) ? t : 'nota';
const glifo = t =>
  `<svg class="g" viewBox="-6 -6 12 12" aria-hidden="true" fill="currentColor" stroke="currentColor" stroke-width="0">${Object.hasOwn(FORMAS, t) ? FORMAS[t] : FORMAS.nota}</svg>`;
const novoId = (pre = 'n') => pre + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const ehPagina = id => /^pg-/.test(id || ''), ehQuadro = id => /^qd-/.test(id || '');
const semId = ({ id, ...r }) => r;
const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;
const dataHoje = () =>
  new Date().toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' });
const quandoFoi = ms =>
  ms ? new Date(ms).toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' }).replace('.', '') : '';
const escaparRegex = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// casa [[Título]] e [[Título|texto]] exatos (não confunde "Rei" com "Reino")
const linkRe = (t, f = 'i') => new RegExp('\\[\\[\\s*' + escaparRegex(t) + '\\s*(\\]\\]|\\|)', f);

// ---------- o jeito da tela: fica neste aparelho, fora da cópia de segurança ----------
const telaSalva = {
  abas: [{ h: 'inicio' }],
  ativa: 0,
  lado: true,
  painel: innerWidth >= 900,
  tema: '',
  mesa: false,
  abertos: [],
  cams: {}
};
try { Object.assign(telaSalva, JSON.parse(localStorage.getItem('codex-tela') || '{}')); } catch (e) { }
if (!Array.isArray(telaSalva.abas) || !telaSalva.abas.length) {
  telaSalva.abas = [{ h: 'inicio' }];
}
telaSalva.ativa = Math.min(Math.max(0, +telaSalva.ativa || 0), telaSalva.abas.length - 1);
if (!Array.isArray(telaSalva.abertos)) telaSalva.abertos = [];
telaSalva.cams ||= {};
const guardarTela = () => {
  try {
    localStorage.setItem('codex-tela', JSON.stringify(telaSalva));
  } catch (e) { }
};
const aberto = k => telaSalva.abertos.includes(k);
const abrirFechar = (k, v) => {
  const tem = aberto(k);
  if (v ?? !tem) { if (!tem) telaSalva.abertos.push(k); } else {
    telaSalva.abertos = telaSalva.abertos.filter(x => x !== k);
  }
  guardarTela();
};

// ---------- achar as coisas ----------
const visivel = n => !telaSalva.mesa || !n.secreta;
const porNome = (a, b) => a.titulo.localeCompare(b.titulo, 'pt', { numeric: true }); // Sessão 2 vem antes de Sessão 10
const porOrdem = (a, b) => ((a.ordem || 0) - (b.ordem || 0)) || porNome(a, b);
const notas = () => [...guardados.notas.values()].filter(visivel).sort(porNome);
const paginas = () => [...guardados.paginas.values()].filter(visivel).sort(porOrdem);
const quadros = () => [...guardados.quadros.values()].filter(visivel).sort(porOrdem);
const todos = () =>
  [...guardados.notas.values(), ...guardados.paginas.values(), ...guardados.quadros.values()].filter(visivel);
const colDe = id =>
  guardados.notas.has(id)
    ? 'notas'
    : guardados.paginas.has(id) ? 'paginas' : guardados.quadros.has(id) ? 'quadros' : '';
const item = id => guardados[colDe(id)]?.get(id);
const tipoItem = n => ehPagina(n.id) ? 'pagina' : ehQuadro(n.id) ? 'quadro' : n.tipo;
const nomeTipo = n => ({ pagina: 'Página', quadro: 'Quadro' })[tipoItem(n)] || TIPOS[tipoDe(n.tipo)];
const glifoDe = n => glifo(tipoItem(n));
const achaEm = (m, t) => { for (const n of m.values()) if (n.titulo.toLowerCase() === t) return n; };
const porTitulo = t => achaEm(guardados.notas, String(t).trim().toLowerCase());
const alvoDe = t => {
  t = String(t).trim().toLowerCase();
  return achaEm(guardados.notas, t) || achaEm(guardados.paginas, t) || achaEm(guardados.quadros, t);
}; // [[Nome]] procura primeiro nas fichas
const margem = id => guardados.margens.get(id)?.texto || '';
const linkNota = n => `<a class="wl" href="#${esc(n.id)}">${esc(n.titulo)}</a>`;
const filhas = id =>
  [...paginas(), ...quadros(), ...notas().filter(n => n.pai)].filter(p => (item(p.pai) ? p.pai : '') === (id || '') && (id || !guardados.notas.has(p.id)))
    .sort(porOrdem);
function ramo(id, vistas = new Set()) {
  if (vistas.has(id)) {
    return vistas;
  }
  vistas.add(id);
  for (const f of filhas(id)) {
    ramo(f.id, vistas);
  }
  return vistas;
}
function trilhaDe(n) {
  const r = [];
  const v = new Set([n.id]);
  for (let x = item(n.pai); x && !v.has(x.id); x = item(x.pai)) {
    v.add(x.id);
    r.unshift(x);
  }
  return r;
}
function lacosDe(id) {
  return [...guardados.lacos.values()].filter(l => l.de === id || l.para === id)
    .map(l => {
      const t = LACOS[l.tipo] || LACOS.outro, ida = l.de === id;
      return { l, c: t.c, rot: ida ? t.n : t.inv, outro: guardados.notas.get(ida ? l.para : l.de) };
    })
    .filter(x => x.outro && visivel(x.outro))
    .sort((a, b) => a.rot.localeCompare(b.rot, 'pt') || porNome(a.outro, b.outro));
}
const textoDe = n =>
  ehQuadro(n.id)
    ? n.nodes.map(x => x.text || x.label || '').join('\n')
    : n.corpo + (margem(n.id) && !telaSalva.mesa ? '\n' + margem(n.id) : '');
const citam = (titulo, id) => {
  const re = linkRe(titulo);
  return todos()
    .filter(o =>
      o.id !== id && (re.test(textoDe(o)) || (ehQuadro(o.id) && o.nodes.some(x => x.file === id))));
};

// ---------- campos de cada tipo (as propriedades do Notion) ----------
const PATENTES = ['Dormente', 'Desperto', 'Ascendido', 'Transcendente', 'Supremo', 'Sagrado', 'Divino'];
const sel = (nome, ...ops) => ({ k: semAcento(nome).replace(/[^a-z0-9]+/g, '_'), nome, tipo: 'selecao', ops });
const txt = (nome, tipo = 'texto') => ({ k: semAcento(nome).replace(/[^a-z0-9]+/g, '_'), nome, tipo });
const CAMPOS = {
  personagem: [
    sel('Papel', 'Jogador', 'Aliado', 'Neutro', 'Antagonista'),
    sel('Situação', 'Vivo', 'Morto', 'Desaparecido', 'Desconhecida'),
    sel('Patente', ...PATENTES),
    txt('Aspecto')
  ],
  reino: [txt('Governante'), sel('Situação', 'De pé', 'Em crise', 'Caído')],
  grupo: [sel('Atitude', 'Hostil', 'Desconfiado', 'Neutro', 'Amigável', 'Leal')],
  lugar: [sel('Mundo', 'Mundo desperto', 'Reino dos Sonhos'), sel('Perigo', '1', '2', '3', '4', '5')],
  item: [
    sel('Forma', 'Arma', 'Armadura', 'Amuleto', 'Ferramenta', 'Outra'),
    sel('Patente', 'Dormente', 'Desperta', 'Ascendida', 'Transcendente', 'Suprema', 'Sagrada', 'Divina'),
    txt('Nível', 'numero')
  ],
  evento: [txt('Ordem', 'numero')],
  criatura: [sel('Patente', 'Dormente', 'Desperta', 'Caída', 'Corrompida', 'Grande', 'Amaldiçoada', 'Profana'), sel('Classe', 'Fera', 'Monstro', 'Demônio', 'Diabo', 'Tirano', 'Terror', 'Titã')],
  nota: [], pagina: [sel('Situação', 'Ideia', 'Rascunho', 'Pronta', 'Já usada'), txt('Data', 'data')]
};
const camposSalvosDe = t => {
  const c = guardados.ajustes.get('campos')?.tipos?.[t];
  return Array.isArray(c) ? c : CAMPOS[t];
};
// Uma subcategoria sem campos próprios usa (e muda) os da categoria de cima.
const donoDosCampos = t => primeiraComValor(t, camposSalvosDe) || t;
const camposDe = t => camposSalvosDe(donoDosCampos(t)) || [];
const guardarCampos = (t, lista) =>
  guardarDepois(
    'ajustes',
    'campos',
    { tipos: { ...(guardados.ajustes.get('campos')?.tipos || {}), [donoDosCampos(t)]: lista } },
    0
  );
const visoes = () => guardados.ajustes.get('visoes')?.lista || [];
const guardarVisoes = lista => guardarDepois('ajustes', 'visoes', { lista }, 0);
const todasTags = () =>
  [...new Set([...guardados.notas.values(), ...guardados.paginas.values()].flatMap(n => n.tags))].sort((a, b) => a.localeCompare(b, 'pt'));

function aviso(m, o = {}) {
  const a = $('#aviso');
  avisoTipo = m ? (o.tipo || '') : '';
  desfazer = m && o.fn || null;
  if (desfazer && o.acao === 'Desfazer') { // o botão do aviso e o Ctrl+Z fazem a mesma coisa
    const passo = lembrarDesfazer(o.fn);
    desfazer = () => desfazerPasso(passo);
  }
  clearTimeout(aviso.t);
  a.innerHTML = m
    ? `<span>${esc(m)}</span>${o.acao ? `<button id="avisoAcao">${esc(o.acao)}</button>` : ''}<button class="mini" id="avisoX" aria-label="Fechar aviso">${icone('x')}</button>`
    : '';
  a.classList.toggle('on', !!m);
  if (m && !o.tipo) {
    aviso.t = setTimeout(() => aviso(''), o.acao ? 10000 : 5000);
  }
}

// ---------- armazenamento ----------
async function gravarDocumento(col, id, data, quieto) {
  data = copiaDe(data);
  if (local) {
    guardados[col].set(id, { ...data, id });
    salvarLocal();
    if (!quieto) {
      render(true);
    }
    return true;
  }
  try {
    await db.collection(col).doc(id).set(data);
    return true;
  } catch (e) {
    aviso(
      e?.code === 'quota_exceeded'
        ? 'O códex está cheio: apague fichas antigas para criar novas.'
        : 'Não consegui salvar agora. Tente de novo em instantes.',
      { tipo: 'erro' }
    );
    return false;
  }
}
async function apagarDocumento(col, id, quieto) {
  guardados[col].delete(id);
  const k = col + '/' + id;
  clearTimeout(esperandoGravar.get(k)?.t);
  esperandoGravar.delete(k);
  if (local) {
    salvarLocal();
    if (!quieto) render(true);
    return true;
  }
  try {
    await db.collection(col).doc(id).delete();
    return true;
  } catch (e) {
    aviso('Não consegui apagar agora.', { tipo: 'erro' });
    return false;
  }
}
// Sem o banco do Claude (página aberta direto do computador), tudo fica guardado neste navegador.
let tLocal = 0;
function gravarLocal() {
  clearTimeout(tLocal);
  tLocal = 0;
  try {
    localStorage.setItem(
      'codex-local',
      JSON.stringify(Object.fromEntries(COLECOES.map(c => [c, [...guardados[c].values()]])))
    );
  } catch (e) {
    aviso('Este navegador não deixou salvar. Guarde uma cópia de segurança antes de fechar.', { tipo: 'erro' });
  }
}
const salvarLocal = () => { if (!tLocal) tLocal = setTimeout(gravarLocal, 250); };
function lerLocal() {
  try {
    const d = JSON.parse(localStorage.getItem('codex-local') || '{}');
    for (const c of COLECOES) {
      guardados[c] = new Map((Array.isArray(d[c]) ? d[c] : []).map(x => [x.id, normal(c, x, x.id)]));
    }
  } catch (e) { }
}
// Anotações se salvam sozinhas: guarda na hora na memória e grava pouco depois da última tecla, uma escrita por vez.
const esperandoGravar = new Map();
let filaGrava = Promise.resolve();
const estado = m => $$('.estado').forEach(e => { e.textContent = m; });
function guardarDepois(col, id, dados, espera = 700) {
  const k = col + '/' + id;
  clearTimeout(esperandoGravar.get(k)?.t);
  guardados[col].set(id, { ...dados, id });
  esperandoGravar.set(k, { col, id, dados, t: setTimeout(() => gravarPend(k), espera) });
  estado('Salvando…');
}
function gravarPend(k) {
  const p = esperandoGravar.get(k);
  if (!p) return filaGrava;
  clearTimeout(p.t);
  p.t = 0;
  return filaGrava = filaGrava.then(async () => {
    if (esperandoGravar.get(k) !== p) return;
    const ok = await gravarDocumento(p.col, p.id, semId(p.dados), true);
    if (esperandoGravar.get(k) !== p) return; // já tem texto mais novo na fila
    if (ok) {
      esperandoGravar.delete(k);
      if (!esperandoGravar.size) {
        estado('Salvo');
        depoisDeSalvar();
      }
    } else {
      estado('Não salvou. Tento de novo em instantes.');
      p.t = setTimeout(() => gravarPend(k), 10000);
    }
  });
}
const gravarTudo = () => {
  for (const k of [...esperandoGravar.keys()]) {
    gravarPend(k);
  }
  if (tLocal) {
    gravarLocal();
  }
};
const mudar = (id, parte, texto) => {
  const col = colDe(id);
  const n = guardados[col]?.get(id);
  if (n) {
    guardarDepois(col, id, { ...n, ...parte, editado: texto ? Date.now() : n.editado });
  }
};
const mudarProp = (id, k, v) => {
  const n = item(id);
  if (!n) {
    return;
  }
  const props = { ...n.props };
  if (v === '' || v == null || v === false) {
    delete props[k];
  } else props[k] = v;
  mudar(id, { props }, true);
};
function mudarMargem(id, texto) {
  if (texto.trim()) guardarDepois('margens', id, { texto, editado: Date.now() });
  else if (guardados.margens.has(id)) {
    apagarDocumento('margens', id, true);
    estado('Salvo');
  }
}
// O banco é texto de fora: normaliza cada documento antes de usar.
const texto = v => String(v ?? ''), listaDe = v => Array.isArray(v) ? v : [];
const propsDe = p => {
  const r = {};
  if (p && typeof p === 'object' && !Array.isArray(p)) {
    for (const [k, v] of Object.entries(p)) if (['string', 'number', 'boolean'].includes(typeof v)) r[k] = v;
  }
  return r;
};
const LADOS = ['top', 'right', 'bottom', 'left'];
const corOk = c => /^[1-6]$|^#[0-9a-f]{6}$/i.test(c) ? c : undefined;
const copiaDe = o => JSON.parse(JSON.stringify(o));
function normalQuadro(d) {
  const ids = new Set(), num = (v, p) => Number.isFinite(+v) ? Math.round(+v) : p;
  const nodes = listaDe(d.nodes)
    .filter(n =>
      n && typeof n.id === 'string' && ['text', 'file', 'link', 'group'].includes(n.type) && !ids.has(n.id)
      && ids.add(n.id))
    .map(n =>
      copiaDe({
        id: n.id, type: n.type, x: num(n.x, 0), y: num(n.y, 0), width: Math.max(40, num(n.width, 260)), height: Math.max(30, num(n.height, 120)), color: corOk(n.color),
        ...(n.type === 'text'
          ? { text: texto(n.text) }
          : n.type === 'file'
            ? { file: texto(n.file) }
            : n.type === 'link' ? { url: texto(n.url) } : { label: texto(n.label) })
      }));
  const edges = listaDe(d.edges)
    .filter(e => e && typeof e.id === 'string' && ids.has(e.fromNode) && ids.has(e.toNode))
    .map(e =>
      copiaDe({
        id: e.id, fromNode: e.fromNode, toNode: e.toNode, fromSide: LADOS.includes(e.fromSide) ? e.fromSide : undefined, toSide: LADOS.includes(e.toSide) ? e.toSide : undefined,
        fromEnd: e.fromEnd === 'arrow' ? 'arrow' : undefined, toEnd: e.toEnd === 'none' ? 'none' : undefined, color: corOk(e.color), label: e.label ? texto(e.label) : undefined
      }));
  return { nodes, edges };
}
// Uma categoria que ainda não conhecemos fica guardada como veio: pode ser só a lista de categorias que não chegou.
const tipoGuardado = t => /^[a-z0-9-]{1,60}$/.test(t || '') ? t : 'nota';
// As fichas prontas já vieram com tags. Quem ainda tem essas fichas guardadas perde só as tags prontas:
// as que a pessoa criou ficam.
const TAGS_PRONTAS = new Set([
  'Shadow Slave', 'personagem da novel', 'spoiler', 'poder', 'lugares', 'Feitiço', 'história', 'daemon',
  'Os Sinos do Planalto', 'Bestiário', 'Memória', 'planalto', 'facção', 'Porto Vigia', 'Clã Ardósia',
  'personagem pronto', 'Calados', 'Ato 4', 'Ato 5', 'regra', 'Coro do Badalo', 'Sineiros',
  'Primeiro Pesadelo', 'Companhia Ferro-Velho', 'Clã credor'
]);
function semTagsProntas(id, tags) {
  const veioPronta = /^sp-/.test(id) && (tags.includes('Shadow Slave') || tags.includes('Os Sinos do Planalto'));
  return veioPronta ? tags.filter(tag => !TAGS_PRONTAS.has(tag)) : tags;
}
function normal(col, d, id) {
  const base = {
    id,
    titulo: texto(d.titulo || 'Sem título'),
    pai: texto(d.pai),
    fixada: !!d.fixada,
    secreta: !!d.secreta,
    ordem: +d.ordem || 0,
    criado: +d.criado || 0,
    editado: +d.editado || 0
  };
  const escrita = {
    corpo: texto(d.corpo),
    tags: semTagsProntas(id, listaDe(d.tags).map(String)),
    props: propsDe(d.props),
    larga: !!d.larga,
    modelo: !!d.modelo,
    caderno: !!d.caderno
  };
  if (col === 'notas') {
    return { ...base, ...escrita, tipo: tipoGuardado(d.tipo), resumo: texto(d.resumo), imagem: texto(d.imagem) };
  }
  if (col === 'paginas') return { ...base, ...escrita };
  if (col === 'quadros') return { ...base, travado: !!d.travado, ...normalQuadro(d) };
  if (col === 'margens') return { id, texto: texto(d.texto), editado: +d.editado || 0 };
  if (col === 'ajustes' && id === 'categorias') return { id, lista: limparCategorias(d.lista) };
  if (col === 'ajustes' || col === 'lixo') return { ...copiaDe(d), id };
  return {
    id,
    de: texto(d.de),
    para: texto(d.para),
    tipo: LACOS[d.tipo] ? d.tipo : 'outro',
    detalhe: texto(d.detalhe),
    quando: texto(d.quando),
    criado: +d.criado || 0
  };
}
function ouvir(col) {
  const t = setTimeout(
    () =>
      aviso('O códex está demorando para responder. Os dados podem estar desatualizados.', { tipo: 'conexao' }),
    10000
  );
  db.collection(col)
    .onSnapshot(snap => {
      if (!snap.metadata?.fromCache) {
        clearTimeout(t);
        if (avisoTipo === 'conexao') aviso('');
      }
      guardados[col] = new Map(snap.docs.map(d => [d.id, normal(col, d.data() || {}, d.id)]));
      for (const p of esperandoGravar.values()) {
        if (p.col === col) guardados[col].set(p.id, { ...p.dados, id: p.id });
      }// o que ainda está sendo salvo vale mais
      pronto[col] = true;
      render();
    }, () => {
      clearTimeout(t);
      aviso('A conexão com o códex caiu. Recarregue a página para continuar editando.', { tipo: 'conexao' });
    });
}
// Outra aba do navegador salvou: relê, sem perder o que está sendo escrito aqui.
addEventListener('storage', e => {
  if (local && e.key === 'codex-local') {
    lerLocal();
    for (const p of esperandoGravar.values()) {
      guardados[p.col].set(p.id, { ...p.dados, id: p.id });
    }
    render();
  }
});

// ---------- criar, renomear, mover, jogar fora ----------
const nomeLivre = t => {
  let n = 2, r = t;
  while (alvoDe(r)) r = `${t} (${n++})`;
  return r;
};
const fimDa = pai => filhas(pai).reduce((m, x) => Math.max(m, x.ordem || 0), 0);
function criar(col, dados) {
  const id = novoId({ paginas: 'pg-', quadros: 'qd-' }[col] || 'n');
  const d = semId(normal(col, { criado: Date.now(), editado: Date.now(), ...dados }, id));
  d.ordem = fimDa(d.pai) || 0;
  guardados[col].set(id, { ...d, id });
  gravarDocumento(col, id, d, true);
  return id;
}
// Trocar o nome atualiza os [[links]] em todo lugar
function renomearLinks(antigo, novo) {
  let k = 0;
  const re = linkRe(antigo);
  const sub = t => t.replace(linkRe(antigo, 'gi'), (m, fim) => '[[' + novo + fim);
  for (const [col, c] of [['notas', 'corpo'], ['paginas', 'corpo'], ['margens', 'texto']]) {
    for (const [id, o] of [...guardados[col]]) {
      if (re.test(o[c])) {
        guardarDepois(col, id, { ...o, [c]: sub(o[c]) }, 0);
        k++;
      };
    }
  }
  for (const [id, o] of [...guardados.quadros]) {
    if (o.nodes.some(n => re.test(n.text || ''))) {
      guardarDepois('quadros', id, {
        ...o,
        nodes: o.nodes.map(n => n.text ? { ...n, text: sub(n.text) } : n)
      }, 0);
      k++;
    };
  }
  return k;
}
function renomear(id, bruto) {
  const p = item(id);
  if (!p) {
    return '';
  }
  let novo = bruto.replace(/[\[\]|\n]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 200) || 'Sem título';
  const velho = p.titulo;
  if (novo === velho) return novo;
  const outro = alvoDe(novo);
  if (outro && outro.id !== id && novo !== 'Sem título') {
    novo = nomeLivre(novo);
    aviso(`Já existe algo com esse nome, então ficou “${novo}”.`);
  }
  const unico = velho !== 'Sem título' && alvoDe(velho)?.id === id;
  mudar(id, { titulo: novo }, true);
  if (unico) {
    const k = renomearLinks(velho, novo);
    if (k) {
      aviso(`Links atualizados em ${plural(k, 'lugar', 'lugares')}.`);
    }
  }
  return novo;
}
function mover(id, pai, antesDe) { // antesDe: id da irmã que vem logo depois
  if (id === pai || (pai && ramo(id).has(pai))) {
    aviso('Não dá para guardar uma coisa dentro dela mesma.');
    return false;
  }
  const irmas = filhas(pai).filter(x => x.id !== id);
  const i = antesDe ? irmas.findIndex(x => x.id === antesDe) : irmas.length;
  irmas.splice(i < 0 ? irmas.length : i, 0, { ...item(id), id });
  mudar(id, { pai: pai || '' });
  irmas.forEach((x, k) => {
    if ((item(x.id).ordem || 0) !== k + 1) {
      mudar(x.id, { ordem: k + 1 });
    }
  });
  if (pai) {
    abrirFechar(pai, true);
  }
  return true;
}
async function jogarFora(id, quieto) {
  const col = colDe(id), n = item(id);
  if (!n) return;
  gravarTudo();
  const ls = col === 'notas' ? [...guardados.lacos.values()].filter(l => l.de === id || l.para === id) : [];
  const mg = guardados.margens.get(id);
  const fs = filhas(id).map(f => f.id);
  const lx = 'lx-' + id;
  const d = copiaDe({ col, doc: n, lacos: ls, margem: mg || null, filhas: fs, quando: Date.now() });
  guardados.lixo.set(lx, { ...d, id: lx });
  if (!await gravarDocumento('lixo', lx, d, true)) {
    guardados.lixo.delete(lx);
    return;
  }
  for (const f of fs) {
    mudar(f, { pai: n.pai });
  }
  for (const l of ls) {
    await apagarDocumento('lacos', l.id, true);
  }
  if (mg) {
    await apagarDocumento('margens', id, true);
  }
  await apagarDocumento(col, id, true);
  telaSalva.abas = telaSalva.abas.filter((a, i) => a.h !== id || i === telaSalva.ativa);
  telaSalva.ativa = Math.min(telaSalva.ativa, telaSalva.abas.length - 1);
  guardarTela();
  if (espiando === id) {
    fecharEspiada();
  }
  if (rotaAtual() === id) {
    location.hash = n.pai && item(n.pai) ? n.pai : 'inicio';
  } else render(true);
  if (!quieto) aviso(`“${n.titulo}” foi para a lixeira.`, { acao: 'Desfazer', fn: () => restaurar(lx, true) });
}
async function restaurar(lx, abrir) {
  const x = guardados.lixo.get(lx);
  if (!x || !['notas', 'paginas', 'quadros'].includes(x.col)) {
    return;
  }
  const d = normal(x.col, x.doc, x.doc.id);
  if (d.titulo !== 'Sem título' && alvoDe(d.titulo)) d.titulo = nomeLivre(d.titulo);
  guardados[x.col].set(d.id, d);
  if (!await gravarDocumento(x.col, d.id, semId(d), true)) {
    return;
  }
  if (x.margem) {
    guardados.margens.set(d.id, x.margem);
    await gravarDocumento('margens', d.id, semId(x.margem), true);
  }
  for (const l of listaDe(x.lacos)) {
    if (guardados.notas.has(l.de) && guardados.notas.has(l.para)) {
      guardados.lacos.set(l.id, l);
      await gravarDocumento('lacos', l.id, semId(l), true);
    };
  }
  for (const f of listaDe(x.filhas)) if (item(f)) mudar(f, { pai: d.id });
  await apagarDocumento('lixo', lx, true);
  if (abrir && location.hash !== '#' + d.id) {
    location.hash = d.id;
  } else render(true);
}
function criarLaco(de, para, tipo, detalhe = '', quando = '') {
  if (de === para) {
    aviso('Uma ficha não pode ter laço com ela mesma.');
    return false;
  }
  const sim = LACOS[tipo].n === LACOS[tipo].inv;
  if ([...guardados.lacos.values()].some(l =>
    l.tipo === tipo && ((l.de === de && l.para === para) || (sim && l.de === para && l.para === de)))) {
    aviso('Esse laço já existe.');
    return false;
  }
  const id = novoId('l');
  const d = { de, para, tipo, detalhe, quando, criado: Date.now() };
  guardados.lacos.set(id, { ...d, id });
  gravarDocumento('lacos', id, d, true);
  return true;
}

// ---------- imagens: ficam no navegador (IndexedDB), que aguenta bem mais que o resto ----------
const IMG = {
  cache: new Map(), abrir: null,
  banco() {
    return this.abrir ??= new Promise((ok, ruim) => {
      const r = indexedDB.open('codex-imagens', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('img');
      r.onsuccess = () => ok(r.result);
      r.onerror = () => ruim(r.error);
    });
  },
  async op(modo, f) {
    const b = await this.banco();
    return new Promise((ok, ruim) => {
      const r = f(b.transaction('img', modo).objectStore('img'));
      r.onsuccess = () => ok(r.result);
      r.onerror = () => ruim(r.error);
    });
  },
  async ler(id) {
    if (!this.cache.has(id)) {
      let v = '';
      try {
        v = await this.op('readonly', s => s.get(id)) || '';
      } catch (e) { }
      this.cache.set(id, v);
    }
    return this.cache.get(id);
  },
  async por(id, url) {
    this.cache.set(id, url);
    await this.op('readwrite', s => s.put(url, id));
  },
  async deArquivo(f) {
    const url = URL.createObjectURL(f), im = new Image();
    im.src = url;
    try {
      await im.decode();
    } catch (e) {
      aviso('Não consegui abrir essa imagem.');
      return null;
    } finally {
      URL.revokeObjectURL(url);
    }
    const k = Math.min(1, 1600 / Math.max(im.naturalWidth, im.naturalHeight));
    const c = document.createElement('canvas');
    c.width = Math.max(1, im.naturalWidth * k);
    c.height = Math.max(1, im.naturalHeight * k);
    c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
    const id = novoId('i');
    try {
      await this.por(id, c.toDataURL('image/webp', .85));
    } catch (e) {
      aviso('Este navegador não deixou guardar a imagem.');
      return null;
    }
    return { ref: 'img:' + id, w: c.width, h: c.height };
  }
};
const imgTag = (ref, alt = '', extra = '') =>
  /^img:/.test(ref)
    ? `<img data-img="${esc(ref.slice(4))}" alt="${esc(alt)}"${extra}>`
    : /^https?:\/\//.test(ref)
      ? `<img src="${esc(ref)}" alt="${esc(alt)}" loading="lazy" referrerpolicy="no-referrer"${extra}>`
      : '';
const hidratar = r =>
  $$('img[data-img]:not([src])', r)
    .forEach(async i => {
      const u = await IMG.ler(i.dataset.img);
      if (u) {
        i.src = u;
      } else i.classList.add('perdida');
    });
new MutationObserver(l => { if (l.some(m => m.addedNodes.length)) hidratar(document); }).observe(
  document.documentElement,
  { childList: true, subtree: true }
);
const pedirArquivo = (aceita, varios) =>
  new Promise(ok => {
    const i = document.createElement('input');
    i.type = 'file';
    i.accept = aceita;
    i.multiple = !!varios;
    i.onchange = () => ok([...i.files]);
    i.oncancel = () => ok([]);
    i.click();
  });
// Devolve false se a pessoa desistiu no menu de compartilhar.
async function baixar(nome, conteudo, tipo = 'application/json') {
  nome = nome.replace(/[\\/:*?"<>|]/g, '-');
  // No aplicativo do iPhone um download abre uma tela sem saída: lá quem guarda o arquivo é o menu de compartilhar.
  if (instalado && ehIphone) {
    const arquivo = new File([conteudo], nome, { type: tipo });
    if (navigator.canShare?.({ files: [arquivo] })) {
      try {
        await navigator.share({ files: [arquivo] });
        return true;
      } catch (e) { if (e.name === 'AbortError') return false; }
    }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([conteudo], { type: tipo }));
  a.download = nome;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  return true;
}

// ---------- cópia de segurança ----------
async function backupJSON(comImagens) {
  const d = new Date();
  const dia = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const r = {
    formato: 'codex-rpg',
    versao: 3,
    exportado: dia,
    ...Object.fromEntries(['notas', 'lacos', 'paginas', 'margens', 'quadros', 'ajustes'].map(c => [c, [...guardados[c].values()]]))
  };
  if (comImagens) {
    r.imagens = {};
    for (const id of new Set([...JSON.stringify(r).matchAll(/img:(i[a-z0-9]+)/g)].map(m => m[1]))) {
      const u = await IMG.ler(id);
      if (u) {
        r.imagens[id] = u;
      }
    }
  }
  return JSON.stringify(r, null, 1);
}
function lerBackup(txt) {
  let d;
  try { d = JSON.parse(txt); } catch (e) { return { erro: 'Esse texto não é um JSON válido.' }; }
  if (!d || !['notas', 'paginas', 'quadros'].some(c => Array.isArray(d[c]))) {
    return { erro: 'Não achei fichas nem páginas nesse texto.' };
  }
  const idOk = v => typeof v === 'string' && /^[A-Za-z0-9_-]{1,80}$/.test(v);
  const agora = Date.now();
  const nomes = new Set();
  const mapa = new Map();
  const p = {
    novas: [],
    atualizadas: [],
    puladas: [],
    lacos: [],
    lacosPulados: 0,
    paginas: [],
    margens: [],
    quadros: [],
    ajustes: [],
    imagens: [],
    velhas: 0
  };
  // o que a cópia não traz (pasta, campos, imagem) continua como está aqui
  const junta = (col, n, extra) => {
    const cá = guardados[col].get(n.id);
    return semId(normal(col, { criado: agora, editado: agora, ...(cá || {}), ...n, ...extra }, n.id));
  };
  for (const n of listaDe(d.notas)) {
    const titulo = typeof n?.titulo === 'string' ? n.titulo.trim().slice(0, 200) : '';
    const chave = titulo.toLowerCase();
    if (!idOk(n?.id) || !titulo || /[\[\]|]/.test(titulo) || nomes.has(chave)) {
      p.puladas.push(titulo || '(sem nome)');
      continue;
    }
    nomes.add(chave);
    const igual = porTitulo(titulo);
    const cá = guardados.notas.get(n.id);
    const dados = () => junta('notas', n, { titulo });
    if (igual && igual.id !== n.id) {
      mapa.set(n.id, igual.id);
      p.puladas.push(titulo);
    } // já existe com outro código: fica a sua, e os laços apontam para ela
    else {
      mapa.set(n.id, n.id);
      if (!cá) {
        p.novas.push({ id: n.id, dados: dados() });
      } else if (cá.editado > (+n.editado || 0)) {
        p.velhas++;
      } else p.atualizadas.push({ id: n.id, dados: dados() });
    }
  }
  const alvo = v => mapa.get(v) || (guardados.notas.has(v) ? v : null);
  const ja = new Set([...guardados.lacos.values()].map(l => l.de + '>' + l.para + '>' + l.tipo));
  for (const l of listaDe(d.lacos)) {
    const de = alvo(l?.de);
    const para = alvo(l?.para);
    const tipo = LACOS[l?.tipo] ? l.tipo : 'outro';
    const k = de + '>' + para + '>' + tipo;
    if (!idOk(l?.id) || !de || !para || de === para || (!guardados.lacos.has(l.id) && ja.has(k))) {
      p.lacosPulados++;
      continue;
    }
    ja.add(k);
    p.lacos.push({
      id: l.id,
      novo: !guardados.lacos.has(l.id),
      dados: {
        de,
        para,
        tipo,
        detalhe: texto(l.detalhe).slice(0, 200),
        quando: texto(l.quando).slice(0, 100),
        criado: +l.criado || agora
      }
    });
  }
  for (const [col, ok] of [['paginas', ehPagina], ['quadros', ehQuadro]]) for (const x of listaDe(d[col])) {
    const titulo = texto(x?.titulo).replace(/[\[\]|]/g, '').trim().slice(0, 200);
    if (!idOk(x?.id) || !ok(x.id) || !titulo) {
      continue;
    }
    const cá = guardados[col].get(x.id);
    if (cá && cá.editado >= (+x.editado || 0)) {
      p.velhas++;
      continue;
    }
    p[col].push({ id: x.id, novo: !cá, dados: junta(col, x, { titulo }) });
  }
  for (const x of listaDe(d.margens)) {
    const id = alvo(x?.id);
    const t = texto(x?.texto);
    if (!id || !t.trim()) {
      continue;
    }
    const cá = guardados.margens.get(id);
    if (cá && cá.editado >= (+x.editado || 0)) {
      p.velhas++;
    } else p.margens.push({ id, dados: { texto: t, editado: +x.editado || agora } });
  }
  for (const x of listaDe(d.ajustes)) {
    if (['campos', 'visoes', 'ordem'].includes(x?.id) && !guardados.ajustes.has(x.id)) {
      p.ajustes.push({ id: x.id, dados: semId(x) });
    }
  }
  // das categorias da cópia, entram só as que ainda não existem aqui
  const daCopia = limparCategorias(listaDe(d.ajustes).find(x => x?.id === 'categorias')?.lista);
  const categoriasNovas = daCopia.filter(categoria => !buscarCategoria(categoria.id));
  if (categoriasNovas.length) {
    p.ajustes.push({ id: 'categorias', dados: { lista: limparCategorias([...categoriasSalvas(), ...categoriasNovas]) } });
  }
  if (d.imagens && typeof d.imagens === 'object') {
    for (const [id, u] of Object.entries(d.imagens)) {
      if (/^i[a-z0-9]+$/.test(id) && /^data:image\/(webp|png|jpeg|gif);base64,/.test(u)) {
        p.imagens.push([id, u]);
      }
    }
  }
  return { plano: p };
}
function contarPlano(p) {
  const partes = [], ln = p.lacos.filter(x => x.novo).length, la = p.lacos.length - ln;
  if (p.novas.length) partes.push('criar ' + plural(p.novas.length, 'ficha nova', 'fichas novas'));
  if (p.atualizadas.length || la) {
    partes.push('atualizar '
      + [p.atualizadas.length && plural(p.atualizadas.length, 'ficha', 'fichas'), la && plural(la, 'laço', 'laços')].filter(Boolean)
        .join(' e '));
  }
  if (ln) partes.push('ligar ' + plural(ln, 'laço novo', 'laços novos'));
  if (p.paginas.length) partes.push('trazer ' + plural(p.paginas.length, 'página', 'páginas'));
  if (p.quadros.length) partes.push('trazer ' + plural(p.quadros.length, 'quadro', 'quadros'));
  if (p.margens.length) {
    partes.push('trazer a sua anotação em ' + plural(p.margens.length, 'ficha', 'fichas'));
  }
  let s = partes.length
    ? `Isso vai ${partes.join(', ').replace(/, ([^,]*)$/, ' e $1')}.`
    : 'Nada novo para carregar.';
  if (p.puladas.length) {
    s += ` ${plural(p.puladas.length, 'ficha fica', 'fichas ficam')} de fora porque o nome já existe ou não serve: ${p.puladas.slice(0, 5).join(', ')}${p.puladas.length > 5 ? '…' : ''}.`;
  }
  if (p.lacosPulados) {
    s += ` ${plural(p.lacosPulados, 'laço fica', 'laços ficam')} de fora (repetido ou sem as duas fichas).`;
  }
  if (p.velhas) {
    s += ` ${plural(p.velhas, 'item fica como está', 'itens ficam como estão')}: o daqui é igual ou mais novo.`;
  }
  return { s, tem: !!partes.length };
}
async function importar(p, passo = () => { }) {
  gravarTudo();
  await filaGrava; // o que ainda estava sendo salvo entra antes, para não passar por cima da cópia
  importando = true;
  const fila = [
    ['notas', [...p.novas, ...p.atualizadas]],
    ['lacos', p.lacos],
    ['paginas', p.paginas],
    ['quadros', p.quadros],
    ['margens', p.margens],
    ['ajustes', p.ajustes]
  ].flatMap(([c, l]) => l.map(x => [c, x]));
  let i = 0;
  let falhas = 0;
  for (const [id, u] of p.imagens) try { await IMG.por(id, u); } catch (e) { falhas++; }
  for (const [col, x] of fila) {
    guardados[col].set(x.id, { ...x.dados, id: x.id });
    if (!await gravarDocumento(col, x.id, x.dados, true)) {
      falhas++;
    }
    passo(++i, fila.length);
  }
  importando = false;
  if (local) gravarLocal();
  aviso(
    falhas
      ? `${plural(falhas, 'item falhou', 'itens falharam')}. Carregue a mesma cópia de novo: o que já entrou não se repete.`
      : `Pronto: ${plural(fila.length, 'item carregado', 'itens carregados')}.`,
    falhas ? { tipo: 'erro' } : {}
  );
  return !falhas;
}
