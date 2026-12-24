// Liga tudo: ícones, endereço, abas, busca geral, espiada, menus e atalhos.
'use strict';
const ICONES = {
  'x': 'M4 4l8 8M12 4l-8 8',
  'certo': 'M3 8.5l3.2 3L13 4.5',
  'mais': 'M8 3v10M3 8h10',
  'menos': 'M3 8h10',
  'lapis': 'M3 13l.7-3L10.5 3.2l2.3 2.3L6 12.3z',
  'copia': 'M5.5 5.5h8v8h-8zM10.5 5.5v-3h-8v8h3',
  'texto': 'M3 4h10M8 4v9',
  'lixo': 'M2.5 4.5h11M6 4.5V2.5h4v2M4 4.5l.7 9h6.6l.7-9',
  'elo': 'M6.5 9.5l3-3M7 4.5l1.5-1.5a2.8 2.8 0 014 4L11 8.5M9 11.5L7.5 13a2.8 2.8 0 01-4-4L5 7.5',
  'imagem': 'M2.5 3h11v10h-11zM2.5 11l3.5-3.5 3 3 2-2 2.5 2.5',
  'ficha': 'M3 2.5h10v11H3zM5.5 6h5M5.5 9h5',
  'grupo': 'M2.5 4.5v-2h2M11.5 2.5h2v2M13.5 11.5v2h-2M4.5 13.5h-2v-2M5.5 5.5h5v5h-5z',
  'desfaz': 'M5.5 3L2.5 6l3 3M2.5 6h7a3.5 3.5 0 010 7H6',
  'refaz': 'M10.5 3l3 3-3 3M13.5 6h-7a3.5 3.5 0 000 7H10',
  'tela': 'M2.5 5.5v-3h3M10.5 2.5h3v3M13.5 10.5v3h-3M5.5 13.5h-3v-3',
  'cadeado': 'M3.5 7h9v6.5h-9zM5.5 7V5a2.5 2.5 0 015 0v2',
  'lado': 'M2.5 3h11v10h-11zM9 3v10',
  'painel': 'M2.5 3h11v10h-11zM10 3v10',
  'teia': 'M4 4l8 2.5M4 4l2.5 8M6.5 12L12 6.5M4 2.5a1.5 1.5 0 100 3 1.5 1.5 0 000-3zM12 5a1.5 1.5 0 100 3 1.5 1.5 0 000-3zM6.5 10.5a1.5 1.5 0 100 3 1.5 1.5 0 000-3z',
  'alinha': 'M2.5 2.5v11M5 4.5h8v2.5H5zM5 9.5h5V12H5z',
  'cor': 'M8 2.5c2.5 3 4 4.8 4 7a4 4 0 01-8 0c0-2.2 1.5-4 4-7z',
  'seta': 'M3 8h10M9.5 4.5L13 8l-3.5 3.5',
  'seta-b': 'M5 6.5l3 3 3-3',
  'cima': 'M8 13V3M4.5 6.5L8 3l3.5 3.5',
  'baixo': 'M8 3v10M4.5 9.5L8 13l3.5-3.5',
  'baixa': 'M8 2.5v7.5M5 7l3 3 3-3M2.5 13.5h11',
  'sobe': 'M8 10V2.5M5 5.5l3-3 3 3M2.5 13.5h11',
  'estrela': 'M8 2.3l1.700 3.6 4 .5-2.900 2.700.7 3.900L8 11.100 4.5 13l.7-3.900L2.3 6.400l4-.5z',
  'filtro': 'M2.5 4h11M4.5 8h7M6.5 12h3',
  'modelo': 'M3 2.5h10v11H3zM3 6h10M6.5 6v7.5',
  'olho': 'M1.5 8S4 3.8 8 3.8 14.5 8 14.5 8 12 12.2 8 12.2 1.5 8 1.5 8zM8 6.2a1.8 1.8 0 100 3.6 1.8 1.8 0 000-3.6z',
  'pasta': 'M2.5 3.5h4l1.5 2h5.5v7.5h-11z',
  'largo': 'M2 8h12M4.5 5.5L2 8l2.5 2.5M11.5 5.5L14 8l-2.5 2.5',
  'troca': 'M3 5.5h9M9.5 3L12 5.5 9.5 8M13 10.5H4M6.5 8L4 10.5 6.5 13',
  'lua': 'M12.5 9.5A5.2 5.2 0 016.5 3a5.3 5.3 0 106 6.5z',
  'etiqueta': 'M2.5 2.5h5l6 6-5 5-6-6zM5.3 5.3h.01',
  'numero': 'M6 2.5L4.5 13.5M11.5 2.5L10 13.5M3 6h10.5M2.5 10H13',
  'data': 'M2.5 3.5h11v10h-11zM2.5 6.5h11M5.5 2v3M10.5 2v3',
  'tabela': 'M2.5 3h11v10h-11zM2.5 6.3h11M6.5 6.3V13',
  'lista': 'M5.5 4h8M5.5 8h8M5.5 12h8M2.5 4h.01M2.5 8h.01M2.5 12h.01',
  'galeria': 'M2.5 2.5h4.5V7H2.5zM9 2.5h4.5V7H9zM2.5 9h4.5v4.5H2.5zM9 9h4.5v4.5H9z',
  'kanban': 'M2.5 3h3v10h-3zM6.700 3h3v6h-3zM10.900 3h3v8h-3z',
  'casa': 'M2.5 7.5L8 3l5.5 4.5V13h-11zM6.5 13V9.5h3V13',
  'tarefa': 'M2.5 2.5h11v11h-11zM5 8l2.2 2.2L11 6',
  'menu': 'M2.5 4h11M2.5 8h11M2.5 12h11',
  'ajuste': 'M2.5 5h6M11.5 5h2M10 3.5v3M2.5 11h2M7.5 11h6M6 9.5v3'
};
const CHEIOS = {
  alca: 'M5.5 3.5h.01M5.5 8h.01M5.5 12.5h.01M10.5 3.5h.01M10.5 8h.01M10.5 12.5h.01',
  pontos: 'M3.5 8h.01M8 8h.01M12.5 8h.01'
};
const icone = n =>
  `<svg class="ic" viewBox="0 0 16 16" aria-hidden="true" fill="${n === 'estrela-c' ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="${CHEIOS[n] ? 2.2 : 1.3}" stroke-linecap="round" stroke-linejoin="round"><path d="${CHEIOS[n] || ICONES[n.replace('estrela-c', 'estrela')] || ''}"/></svg>`;
for (const x of $$('[data-ic]')) {
  x.insertAdjacentHTML('afterbegin', icone(x.dataset.ic));
}
$('#criar').innerHTML = icone('mais');
const rotaAtual = () => {
  try {
    return decodeURIComponent(location.hash.slice(1)) || 'inicio';
  } catch (e) {
    return 'inicio';
  }
};
const NOMES = {
  inicio: 'Início',
  anotacoes: 'Anotações',
  fichas: 'Fichas',
  tarefas: 'Tarefas',
  grafo: 'Grafo',
  lixeira: 'Lixeira',
  copia: 'Cópia de segurança',
  ajustes: 'Ajustes'
};
const VELHAS = { consulta: 'fichas', backup: 'copia', nova: 'inicio' };
const nomeRota = h => {
  const [a, b] = h.split('/');
  return a === 'fichas' && b
    ? (b === 'pagina' ? 'Páginas' : PLURAL[b]) || 'Fichas'
    : a === 'anotacoes' && guardados.paginas.has(b)
      ? item(b).titulo
    : a === 'visao'
      ? visoes().find(v => v.id === b)?.nome || 'Visão'
      : NOMES[a] || item(h)?.titulo || 'Não existe mais';
};
let grafo = null, quadro = null, espiando = '';
const modal = h => {
  $('#mbox').innerHTML = h;
  $('#modal').hidden = false;
  $('#mbox button')?.focus();
};
const fechar = () => { $('#modal').hidden = true; };

// ---------- desenhar ----------
const escrevendo = r => {
  const a = document.activeElement;
  return r && a && r.contains(a)
    && a.matches('input:not([type=checkbox]),textarea,select,[contenteditable]');
};
function render(forcar) {
  const h = rotaAtual();
  const [a, b] = h.split('/');
  const m = $('#main');
  const n = item(h);
  atualizarCategorias();
  pintarAbas();
  pintarLado();
  pintarTopo();
  if (importando) {
    return;
  }
  if (!forcar && m.dataset.h === h
    && (escrevendo(m) || quadro || (n && m.contains(document.activeElement)))) {
    if (quadro && !quadro.mexendo && !quadro.editando) {
      const q = guardados.quadros.get(h);
      if (q && !esperandoGravar.has('quadros/' + h)
        && JSON.stringify([q.nodes, q.edges]) !== quadro.foto()) {
        quadro.cartoes = copiaDe(q.nodes);
        quadro.ligacoes = copiaDe(q.edges);
      }
      quadro.pintar();
    }
    pintarPainel();
    return;
  }
  const rol = m.dataset.h === h ? m.scrollTop : 0;
  const rolagens = m.dataset.h === h ? rolagensDoKanban(m) : [];
  const devolverFoco = m.dataset.h === h ? guardarFoco(m) : () => {};
  quadro?.fim();
  quadro = null;
  if (h !== 'grafo') {
    grafo?.fim();
  }
  m.className = '';
  m.dataset.h = h;
  if (n && ehQuadro(h)) {
    m.className = 'cheia';
    m.innerHTML = '<div id="quadro"></div>';
    quadro = new Quadro($('#quadro'), h);
    if (montarLacos === h) {
      montarLacos = '';
      quadro.ligadas(quadro.cartoes[0]);
    }
  } else if (n) {
    telaItem(m, h);
  } else if (a === 'fichas' || a === 'visao') {
    m.innerHTML = telaFichas();
  } else if (a === 'anotacoes') {
    m.innerHTML = telaAnotacoes();
  } else if (h === 'tarefas') {
    m.innerHTML = telaTarefas();
  } else if (h === 'lixeira') {
    m.innerHTML = telaLixeira();
  } else if (h === 'copia') {
    m.innerHTML = telaCopia();
  } else if (h === 'ajustes') {
    m.innerHTML = telaAjustes();
  } else if (h === 'grafo') {
    m.className = 'cheia';
    m.innerHTML = telaGrafo();
    grafo = criarGrafo($('#gfig'), { velho: grafo });
  } else if (h === 'inicio') {
    m.innerHTML = telaInicio();
  } else {
    m.innerHTML = `<div class="folha"><p class="vazio">${pronto.notas && pronto.paginas && pronto.quadros ? 'Isso não existe mais. Talvez esteja na <a href="#lixeira">lixeira</a>.' : 'Abrindo…'}</p></div>`;
  }
  devolverRolagens(m, rolagens);
  devolverFoco();
  m.scrollTop = rol;
  pintarPainel();
  if (espiando && !item(espiando)) fecharEspiada();
}
let tDepois = 0; // depois de salvar, refaz só o que está em volta do texto
function depoisDeSalvar() {
  clearTimeout(tDepois);
  tDepois = setTimeout(() => {
    if (menuAberto || arrastando) {
      return;
    }
    pintarAbas();
    if (!escrevendo($('#lado'))) {
      pintarLado();
    }
    pintarTopo();
    pintarPainel();
  }, 60);
}
function pintarAbas() {
  $('#abas').innerHTML = telaSalva.abas.map((x, i) => {
    const n = item(x.h);
    return `<div class="aba${i === telaSalva.ativa ? ' on' : ''}" draggable="true" data-arrasta="aba:${i}" data-aba="${i}" role="tab" tabindex="0" aria-selected="${i === telaSalva.ativa}" title="${esc(nomeRota(x.h))}">${n ? glifoDe(n) : ''}<span>${esc(nomeRota(x.h))}</span>${telaSalva.abas.length > 1 ? `<button class="mini" data-fechaaba="${i}" aria-label="Fechar aba" tabindex="-1">${icone('x')}</button>` : ''}</div>`;
  })
    .join('')
    + `<button class="mini" data-novaaba aria-label="Nova aba" title="Nova aba">${icone('mais')}</button>`;
}
function pintarTopo() {
  const h = rotaAtual(), n = item(h), el = $('#trilha');
  if (escrevendo(el)) return;
  el.innerHTML = n
    ? trilhaDe(n).map(x => `<a href="#${esc(x.id)}">${esc(x.titulo)}</a><i>/</i>`).join('')
    + (guardados.notas.has(h) && !n.pai ? caminhoDaCategoria(tipoDe(n.tipo)).map(t => `<a href="#fichas/${t}">${esc(PLURAL[t])}</a><i>/</i>`).join('') : '')
    + (ehQuadro(h)
      ? `<input class="tquadro" aria-label="Nome do quadro" value="${esc(n.titulo)}" maxlength="200">`
      : `<b>${esc(n.titulo)}</b>`)
    : `${h.startsWith('fichas/') && Object.hasOwn(TIPOS, h.slice(7)) ? trilhaDaCategoria(h.slice(7)) : ''}<b>${esc(nomeRota(h))}</b>`;
  $('#acoes').innerHTML = n
    ? `<span class="det estado" role="status">${esperandoGravar.size ? 'Salvando…' : 'Salvo'}</span><button class="mini" data-fav aria-pressed="${n.fixada}" title="${n.fixada ? 'Tirar dos favoritos' : 'Pôr nos favoritos'}" aria-label="Favorito">${icone(n.fixada ? 'estrela-c' : 'estrela')}</button>${ehQuadro(h) ? '' : `<button class="mini" data-painel aria-pressed="${telaSalva.painel}" title="Laços e menções (Ctrl+Alt+P)" aria-label="Painel">${icone('painel')}</button>`}<button class="mini" data-menu="${esc(h)}" title="Mais opções" aria-label="Mais opções">${icone('pontos')}</button>`
    : '';
  document.title = nomeRota(h) + ' · Códex';
}

// ---------- endereço e abas ----------
function rota() {
  gravarTudo();
  fichasEscolhidas = null;
  fechar();
  fecharMenu();
  Previa.fechar();
  let h = rotaAtual();
  if (VELHAS[h]) {
    history.replaceState(null, '', '#' + VELHAS[h]);
    h = VELHAS[h];
  }
  const [a, b] = h.split('/');
  if (a === 'visao') {
    const v = visoes().find(x => x.id === b);
    if (v) {
      visaoAtual = {
        filtros: [],
        ordem: null,
        agrupar: '',
        busca: '',
        ...copiaDe(v)
      };
      if (!JEITOS_DE_VER[visaoAtual.ver]) visaoAtual.ver = 'tabela'; // já existiram lista e galeria
      // uma visão guardada com uma tag pronta, que não existe mais, ficaria sempre vazia
      visaoAtual.filtros = (visaoAtual.filtros || [])
        .filter(f => f.k !== 'tags' || !TAGS_PRONTAS.has(f.v) || todasTags().includes(f.v));
      // visões antigas guardavam "por nome" sem ninguém ter escolhido
      const { k, d } = visaoAtual.ordem || {};
      if (visaoAtual.ver === 'kanban' && k === 'titulo' && d === 1) visaoAtual.ordem = null;
      visaoAberta = b;
    }
  } else if (a === 'fichas') {
    const tipo = b && (Object.hasOwn(TIPOS, b) || b === 'pagina') ? b : '';
    if (porTag) {
      visaoAtual = {
        ...visaoAtual,
        tipo: '',
        filtros: [{ k: 'tags', op: 'e', v: porTag }],
        agrupar: '',
        busca: ''
      };
      porTag = '';
    } else if (visaoAberta || visaoAtual.tipo !== tipo || !b) {
      visaoAtual = visaoDaCategoria(tipo);
    }
    visaoAberta = '';
  }
  telaSalva.abas[telaSalva.ativa] = { h };
  guardarTela();
  if (innerWidth < 900) {
    lado(false);
  }
  render(true);
  $('#main').scrollTop = 0;
}
let porTag = '';
const irPara = (h, e) => {
  if (e?.shiftKey && item(h) && !ehQuadro(h)) {
    espiar(h);
  } else if (e && (e.ctrlKey || e.metaKey || e.button === 1)) abrirAba(h, true); else location.hash = h;
};
function abrirAba(h, fundo) {
  telaSalva.abas.splice(telaSalva.ativa + 1, 0, { h });
  if (fundo) {
    guardarTela();
    pintarAbas();
    aviso(`“${nomeRota(h)}” abriu em outra aba.`);
  } else {
    telaSalva.ativa++;
    trocarAba(telaSalva.ativa);
  }
}
function trocarAba(i) {
  telaSalva.ativa = i;
  guardarTela();
  if (rotaAtual() === telaSalva.abas[i].h) {
    render(true);
  } else location.hash = telaSalva.abas[i].h;
}
const abasFechadas = [];
function menuDaAba(i, onde) {
  const { h } = telaSalva.abas[i];
  menu(onde, [
    telaSalva.abas.length > 1 && { t: 'Fechar', i: icone('x'), f: () => fecharAba(i) },
    telaSalva.abas.length > 1 && {
      t: 'Fechar as outras',
      i: icone('x'),
      f: () => {
        abasFechadas.push(...telaSalva.abas.filter((aba, k) => k !== i).map(aba => aba.h));
        telaSalva.abas = [{ h }];
        trocarAba(0);
        pintarAbas();
      }
    },
    { t: 'Duplicar a aba', i: icone('copia'), f: () => abrirAba(h) },
    abasFechadas.length > 0 && { t: 'Reabrir a última fechada', i: icone('desfaz'), f: () => abrirAba(abasFechadas.pop()) }
  ].filter(Boolean));
}
registrarDestino('.aba', {
  aceita: id => id.startsWith('aba:'),
  lugar: (evento, alvo) => ladoDoMouse(evento, alvo, true),
  soltar(id, alvo, { depois }) {
    const { abas, ativa } = telaSalva;
    const arrastada = abas[+id.slice(4)];
    const vizinha = abas[+alvo.dataset.aba];
    if (arrastada === vizinha) return;
    telaSalva.abas = encaixar(abas, arrastada, vizinha, depois);
    telaSalva.ativa = telaSalva.abas.indexOf(abas[ativa]);
    guardarTela();
  }
});
function fecharAba(i) {
  if (telaSalva.abas.length < 2) {
    return;
  }
  abasFechadas.push(telaSalva.abas[i].h);
  telaSalva.abas.splice(i, 1);
  const era = i === telaSalva.ativa;
  if (i < telaSalva.ativa || telaSalva.ativa >= telaSalva.abas.length) {
    telaSalva.ativa--;
  }
  if (era) {
    trocarAba(telaSalva.ativa);
  } else {
    guardarTela();
    pintarAbas();
  }
}
function lado(v = !document.body.classList.contains('com-lado')) {
  if (innerWidth >= 900) {
    telaSalva.lado = v;
    guardarTela();
  }
  document.body.classList.toggle('com-lado', v);
  $('#blado').setAttribute('aria-expanded', v);
}

// ---------- espiada: abrir ao lado ----------
function espiar(id) {
  if (!item(id)) {
    return;
  }
  if (ehQuadro(id)) {
    location.hash = id;
    return;
  }
  gravarTudo();
  espiando = id;
  $('#espiada').hidden = false;
  $('#esp-abrir').href = '#' + id;
  telaItem($('#esp-corpo'), id, true);
  $('#esp-corpo').scrollTop = 0;
}
function fecharEspiada() {
  if (!espiando) {
    return;
  }
  gravarTudo();
  espiando = '';
  $('#espiada').hidden = true;
  $('#esp-corpo').innerHTML = '';
  if (quadro) {
    quadro.pintar();
  } else if (!escrevendo($('#main'))) render(true);
}
// ---------- prévia ao passar o mouse num link ----------
const Previa = {
  el: null, t: 0, fechar() {
    clearTimeout(this.t);
    this.el?.remove();
    this.el = null;
  },
  ver(a) {
    const n = item(decodeURIComponent(a.getAttribute('href').slice(1)));
    if (!n || ehQuadro(n.id) || n.id === rotaAtual() || !a.isConnected || menuAberto) {
      return;
    }
    this.fechar();
    const el = this.el = document.createElement('div');
    el.className = 'previa corpo';
    el.innerHTML = `<div class="pv-t">${n.imagem ? `<span>${imgTag(n.imagem)}</span>` : ''}<b>${glifoDe(n)}${esc(n.titulo)}</b></div>${n.resumo ? `<p class="det">${esc(n.resumo)}</p>` : ''}${md(n.corpo.slice(0, 1500)) || '<p class="vazio">Sem texto ainda.</p>'}`;
    document.body.append(el);
    const r = a.getBoundingClientRect();
    el.style.left = Math.max(8, Math.min(r.left, innerWidth - el.offsetWidth - 8)) + 'px';
    el.style.top = (r.bottom + el.offsetHeight + 12 > innerHeight && r.top > el.offsetHeight
      ? r.top - el.offsetHeight - 6
      : r.bottom + 6)
      + 'px';
    el.onmouseleave = () => this.fechar();
  }
};
if (matchMedia('(hover:hover)').matches) {
  document.addEventListener('mouseover', e => {
    const a = e.target.closest?.('#main a[href^="#"],#painel a[href^="#"],#espiada a[href^="#"]');
    if (!a || Previa.el?.contains(a)) {
      return;
    }
    clearTimeout(Previa.t);
    Previa.t = setTimeout(() => Previa.ver(a), 550);
  });
  document.addEventListener('mouseout', e => {
    if (e.target.closest?.('a[href^="#"]')) {
      clearTimeout(Previa.t);
      Previa.t = setTimeout(() => {
        if (!Previa.el?.matches(':hover')) {
          Previa.fechar();
        }
      }, 220);
    }
  });
}

// ---------- busca geral ----------
function buscaGeral() {
  const el = $('#modal');
  modal('<input id="qk" autocomplete="off" placeholder="Procurar ou criar" aria-label="Procurar ou criar" role="combobox"><ul id="qkl"></ul>');
  el.classList.add('alto');
  let ops = [];
  let on = 0;
  const inp = $('#qk');
  const ul = $('#qkl');
  inp.focus();
  const CMD = [
    ['Página nova', () => abrirNovo('paginas', {}), glifo('pagina')],
    ['Anotação nova', () => abrirNovo('paginas', {}), icone('lapis')],
    ['Categoria nova', () => pedirNovaCategoria($('#abuscar'), '', id => { location.hash = 'fichas/' + id; }), icone('mais')],
    ['Quadro novo', () => abrirNovo('quadros', { titulo: 'Quadro novo' }), glifo('quadro')],
    ...Object.keys(TIPOS)
      .map(t =>
        ['Ficha nova: ' + TIPOS[t], () => abrirNovo('notas', { tipo: t, titulo: 'Ficha nova' }), glifo(t)]),
    ...modelos()
      .map(m =>
        ['Novo a partir do modelo: ' + m.t, () => abrirNovo('paginas', m.f()), icone('modelo')]),
    ...Object.entries(NOMES).map(([k, t]) => ['Ir para ' + t, () => { location.hash = k; }, icone('seta')]),
    ['Ligar ou desligar o modo mesa', () => modoMesa(), icone('olho')],
    ['Tema claro ou escuro', () => tema(escuro() ? 'light' : 'dark'), icone('lua')]
  ].map(([t, f, i]) => ({ t, f, i, d: 'comando' }));
  const lista = () => {
    const v = inp.value.trim();
    const q = semAcento(v);
    const abre = n => e => irPara(n.id, e);
    const T0 = todos();
    const nomes = T0.filter(n => semAcento(n.titulo).includes(q)).sort((a, b) => q ? (semAcento(b.titulo).startsWith(q) - semAcento(a.titulo).startsWith(q)) || a.titulo.length - b.titulo.length : b.editado - a.editado).slice(
      0,
      q ? 8 : 7
    );
    const ja = new Set(nomes);
    ops = nomes.map(n => ({ t: n.titulo, d: trilhaDe(n).map(x => x.titulo).join(' / ') || nomeTipo(n), i: glifoDe(n), f: abre(n) }));
    if (q) {
      ops.push(...CMD.filter(c => semAcento(c.t).includes(q)).slice(0, 5));
    } else ops.push(...CMD.slice(0, 3));
    if (q.length > 1) {
      ops.push(...T0.filter(n => !ja.has(n)).map(n => { const t = (n.resumo ? n.resumo + ' ' : '') + semMarcas(textoDe(n)) + ' ' + (n.tags || []).join(' '), k = semAcento(t).indexOf(q); return k < 0 ? null : { t: n.titulo, d: (k > 25 ? '…' : '') + t.slice(Math.max(0, k - 25), k + 60), i: glifoDe(n), f: abre(n), txt: 1 }; }).filter(Boolean).slice(
        0,
        12
      ));
    }
    if (v && !/[\[\]|]/.test(v) && !alvoDe(v)) {
      ops.push(
        { t: `Criar a página “${v}”`, i: icone('mais'), f: () => abrirNovo('paginas', { titulo: v }) },
        {
          t: `Criar a ficha “${v}”`,
          i: icone('mais'),
          f: () => abrirNovo('notas', { titulo: v, tipo: 'personagem' })
        }
      );
    }
    on = 0;
    ul.innerHTML = ops.map((o, i) =>
      `<li data-o="${i}" class="${i ? '' : 'on'}${o.txt ? ' txt' : ''}">${o.i}<span>${esc(o.t)}</span><small>${esc(o.d || '')}</small></li>`)
      .join('');
  };
  const usa = (i, e) => {
    const o = ops[i];
    if (!o) {
      return;
    }
    fechar();
    o.f(e);
  };
  lista();
  inp.oninput = lista;
  ul.onclick = e => {
    const li = e.target.closest('[data-o]');
    if (li) {
      usa(+li.dataset.o, e);
    }
  };
  inp.onkeydown = e => {
    const d = e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0;
    if (d && ops.length) {
      e.preventDefault();
      on = (on + d + ops.length) % ops.length;
      [...ul.children].forEach((x, i) => x.classList.toggle('on', i === on));
      ul.children[on].scrollIntoView({ block: 'nearest' });
    } else if (e.key === 'Enter') {
      e.preventDefault();
      usa(on, e);
    }
  };
}

// ---------- menu de cada coisa ----------
const escuro = () =>
  telaSalva.tema ? telaSalva.tema === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
function tema(t) {
  telaSalva.tema = t;
  guardarTela();
  if (t) {
    document.documentElement.dataset.theme = t;
  } else delete document.documentElement.dataset.theme;
  pintarBarra();
  grafo?.recolor?.();
  grafinho?.recolor?.();
  if (rotaAtual() === 'ajustes') {
    render(true);
  }
}
function modoMesa() {
  telaSalva.mesa = !telaSalva.mesa;
  guardarTela();
  if (espiando) {
    fecharEspiada();
  }
  const n = item(rotaAtual());
  if (n && !visivel(n)) {
    location.hash = 'inicio';
  } else render(true);
  aviso(telaSalva.mesa
    ? 'Modo mesa ligado: segredos e anotações suas estão escondidos.'
    : 'Modo mesa desligado.');
}
function duplicar(id) {
  const n = item(id);
  const { id: _, ...d } = n;
  abrirNovo(
    colDe(id),
    { ...copiaDe(d), titulo: n.titulo + ' (cópia)', fixada: false, criado: Date.now(), editado: Date.now() }
  );
}
function virarFicha(id, tipo) {
  const p = item(id);
  const { id: _, larga, modelo, props, ...d } = p;
  const fs = filhas(id).map(f => f.id);
  const nova = novoId();
  const x = semId(normal('notas', { ...d, tipo, editado: Date.now() }, nova));
  gravarTudo();
  guardados.notas.set(nova, { ...x, id: nova });
  gravarDocumento('notas', nova, x, true);
  for (const f of fs) {
    mudar(f, { pai: nova });
  }
  for (const q of [...guardados.quadros.values()]) {
    if (q.nodes.some(k => k.file === id)) {
      mudar(q.id, { nodes: q.nodes.map(k => k.file === id ? { ...k, file: nova } : k) });
    }
  }
  apagarDocumento('paginas', id, true);
  telaSalva.abas.forEach(a => {
    if (a.h === id) {
      a.h = nova;
    }
  });
  location.hash = nova;
  aviso('A página virou ficha. Os links continuam valendo.');
}
// deLugar: opções a mais, no começo, para quem está numa lista que dá para arrumar
function menuDe(id, onde, deLugar = opcoesDeLugar(onde)) {
  const n = item(id);
  if (!n) {
    return;
  }
  const col = colDe(id);
  const Q = col === 'quadros';
  const muda = p => {
    mudar(id, p);
    gravarTudo();
    render(true);
  };
  menu(
    onde,
    [
      ...deLugar,
      deLugar.length > 0 && { sep: 1 },
      {
        t: 'Mudar o nome',
        i: icone('lapis'),
        f: () =>
          menu(onde, nome => nome && nome !== n.titulo
            ? [{
              t: `Mudar o nome para “${nome}”`,
              i: icone('lapis'),
              f: () => {
                renomear(id, nome);
                gravarTudo();
                render(true);
              }
            }]
            : [{ sep: 1, t: 'Os links para cá mudam junto' }], { busca: 'Nome', valor: n.titulo })
      },
      {
        t: n.fixada ? 'Tirar dos favoritos' : 'Pôr nos favoritos',
        i: icone('estrela'),
        f: () => muda({ fixada: !n.fixada })
      },
      !Q && { t: 'Abrir ao lado', d: 'Shift+clique', i: icone('lado'), f: () => espiar(id) },
      { t: 'Abrir em outra aba', d: 'Ctrl+clique', i: icone('mais'), f: () => abrirAba(id) },
      {
        t: 'Mover para…',
        i: icone('pasta'),
        f: () => {
          const r = ramo(id);
          menuCoisas(onde, x => {
            if (mover(id, x.id)) {
              render(true);
            }
          }, {
            busca: 'Guardar dentro de',
            so: x => !r.has(x.id) && !guardados.notas.has(x.id) && !ehQuadro(x.id),
            topo: [{
              t: guardados.notas.has(id) ? 'Fora de qualquer página' : 'Começo da lista',
              i: icone('cima'),
              f: () => {
                mover(id, '');
                render(true);
              }
            }]
          });
        }
      },
      { t: 'Duplicar', i: icone('copia'), f: () => duplicar(id) },
      {
        t: 'Copiar o link [[ ]]',
        i: icone('elo'),
        f: () =>
          navigator.clipboard?.writeText(`[[${n.titulo}]]`)
            .then(() => aviso('Copiado. Cole em qualquer texto.'))
            .catch(() => { })
      },
      { sep: 1 },
      !Q
      && {
        t: n.larga ? 'Largura normal' : 'Largura cheia',
        i: icone('largo'),
        f: () => muda({ larga: !n.larga })
      },
      {
        t: n.secreta ? 'Deixar de ser secreta' : 'Marcar como secreta',
        d: 'some no modo mesa',
        i: icone('olho'),
        f: () => muda({ secreta: !n.secreta })
      },
      col === 'paginas'
      && {
        t: n.modelo ? 'Deixar de ser modelo' : 'Usar como modelo',
        i: icone('modelo'),
        f: () => muda({ modelo: !n.modelo })
      },
      col === 'paginas' && {
        t: n.caderno ? 'Deixar de ser caderno' : 'Usar como caderno',
        i: icone('pasta'),
        f: () => muda({ caderno: !n.caderno })
      },
      col === 'paginas'
      && {
        t: 'Virar ficha',
        i: icone('ficha'),
        f: () =>
          menuDeCategorias(onde, tipo => virarFicha(id, tipo), { titulo: 'Ficha de quê?' })
      },
      col === 'notas'
      && { t: 'Montar um quadro com os laços', i: icone('teia'), f: () => quadroDosLacos(id) },
      {
        t: Q ? 'Baixar para o Obsidian (.canvas)' : 'Baixar como texto (.md)',
        i: icone('baixa'),
        f: () =>
          Q ? baixar(n.titulo + '.canvas', paraCanvas(n)) : baixar(n.titulo + '.md', n.corpo, 'text/markdown')
      },
      { sep: 1 },
      { t: 'Jogar na lixeira', i: icone('lixo'), perigo: true, f: () => jogarFora(id) }
    ]
  );
}

// ---------- cliques ----------
const redesenharVisao = () => {
  const r = $('#vres');
  if (!r) return;
  const rolagens = rolagensDoKanban(r);
  r.innerHTML = desenharVisao(visaoAtual);
  devolverRolagens(r, rolagens);
};
document.addEventListener('click', async e => {
  const t = e.target, D = s => t.closest(s), art = D('[data-item]'), id = art?.dataset.item;
  let x;
  if (t.id === 'modal' || D('[data-x]')) {
    fechar();
    return;
  }
  if (D('#avisoX')) {
    aviso('');
    return;
  }
  if (D('#avisoAcao')) {
    const f = desfazer;
    aviso('');
    await f?.();
    return;
  }
  x = D('a[href^="#"]');
  if (x && !x.classList.contains('novo') && !x.dataset.tag
    && (e.ctrlKey || e.metaKey || e.shiftKey)) {
    e.preventDefault();
    irPara(decodeURIComponent(x.getAttribute('href').slice(1)), e);
    return;
  }
  if (x && x.closest('.previa')) Previa.fechar();
  if (x = D('a.wl.novo')) {
    e.preventDefault();
    const nt = x.dataset.t;
    const onde = { x: e.clientX, y: e.clientY };
    menu(
      onde,
      [{
        t: 'Criar uma página',
        i: glifo('pagina'),
        f: () => abrirNovo('paginas', { titulo: nt })
      }, ...Object.keys(TIPOS)
        .map(k => ({
          t: 'Criar uma ficha de ' + TIPOS[k].toLowerCase(),
          i: glifo(k),
          f: () => abrirNovo('notas', { titulo: nt, tipo: k })
        }))],
      { tit: `“${nt}” ainda não existe` }
    );
    return;
  }
  if (x = D('[data-abre]')) {
    abrirFechar('f:' + x.dataset.abre);
    pintarLado();
    return;
  }
  if (x = D('[data-dobra]')) {
    const k = x.dataset.dobra;
    abrirFechar(k);
    pintarLado();
    $(`[data-dobra="${CSS.escape(k)}"]`)?.focus();
    return;
  }
  if (x = D('[data-dentro]')) {
    menuCriar(x, x.dataset.dentro);
    return;
  }
  if (x = D('[data-menu]')) {
    menuDe(x.dataset.menu, x);
    return;
  }
  if (x = D('[data-nova]')) {
    abrirNovo('notas', { tipo: x.dataset.nova, titulo: 'Ficha nova' });
    return;
  }
  if (x = D('[data-visao]')) {
    const v = visoes().find(y => y.id === x.dataset.visao);
    menu(
      x,
      q =>
        [q && q !== v.nome
          && {
          t: `Mudar o nome para “${q}”`,
          i: icone('lapis'),
          f: () => {
            guardarVisoes(visoes().map(y => y.id === v.id ? { ...y, nome: q } : y));
            render(true);
          }
        }, {
          t: 'Apagar esta visão',
          d: 'as fichas ficam',
          i: icone('lixo'),
          perigo: true,
          f: () => {
            guardarVisoes(visoes().filter(y => y.id !== v.id));
            if (rotaAtual() === 'visao/' + v.id) {
              location.hash = 'fichas';
            } else render(true);
          }
        }].filter(Boolean),
      { busca: 'Nome da visão', valor: v.nome }
    );
    return;
  }
  if (x = D('[data-fechaaba]')) {
    fecharAba(+x.dataset.fechaaba);
    return;
  }
  if (x = D('[data-aba]')) {
    trocarAba(+x.dataset.aba);
    return;
  }
  if (D('[data-novaaba]')) {
    abrirAba('inicio');
    return;
  }
  if (D('#blado,#cortina')) {
    lado();
    return;
  }
  if (D('#abuscar')) {
    buscaGeral();
    return;
  }
  if (D('#criar')) {
    menuCriar(D('#criar'), '');
    return;
  }
  if (D('#mesa')) {
    modoMesa();
    return;
  }
  if (D('#esp-fecha')) {
    fecharEspiada();
    return;
  }
  if (D('#esp-abrir')) {
    const h = espiando;
    e.preventDefault();
    fecharEspiada();
    location.hash = h;
    return;
  }
  if (D('[data-fav]')) {
    const r = rotaAtual();
    mudar(r, { fixada: !item(r).fixada });
    gravarTudo();
    pintarTopo();
    pintarLado();
    return;
  }
  if (D('[data-painel]')) {
    telaSalva.painel = !telaSalva.painel;
    guardarTela();
    pintarTopo();
    pintarPainel();
    return;
  }
  if (x = D('[data-comecar]')) {
    x.disabled = true;
    await comecar(x.dataset.comecar);
    return;
  }
  if (x = D('[data-criar]')) {
    abrirNovo(x.dataset.criar, x.dataset.criar === 'quadros' ? { titulo: 'Quadro novo' } : {});
    return;
  }
  if (x = D('[data-criarficha]')) {
    menuDeCategorias(x, tipo => abrirNovo('notas', { tipo, titulo: 'Ficha nova' }), { titulo: 'Ficha de quê?' });
    return;
  }
  if (x = D('[data-modelo]')) {
    abrirNovo('paginas', modelos()[+x.dataset.modelo].f());
    return;
  }
  // dentro de uma ficha ou página
  const repinta = () => {
    const p = art && $('.onde-props', art);
    if (p && item(id)) {
      p.innerHTML = propsHTML(item(id));
    }
    redesenharVisao();
  };
  if (x = D('[data-prop]')) {
    if (x.querySelector('input')) {
      return;
    }
    editarProp(x.dataset.de, x.dataset.prop, x, () => {
      if (art) {
        repinta();
      } else if ($('#vres')) redesenharVisao(); else render();
    });
    return;
  }
  if (x = D('[data-tag]')) {
    e.preventDefault();
    porTag = x.dataset.tag;
    if (rotaAtual() === 'fichas') {
      rota();
    } else location.hash = 'fichas';
    return;
  }
  if (x = D('[data-tiratag]')) {
    mudar(id, { tags: item(id).tags.filter(y => y !== x.dataset.tiratag) }, true);
    repinta();
    return;
  }
  if (x = D('[data-maistag]')) {
    const n = item(id);
    const poe = g => {
      mudar(id, { tags: [...new Set([...item(id).tags, g])] }, true);
      repinta();
    };
    menu(x, q => {
      const l = todasTags().filter(g => !n.tags.includes(g) && semAcento(g).includes(semAcento(q)))
        .slice(0, 30)
        .map(g => ({ t: g, f: () => poe(g) }));
      if (q && !todasTags().includes(q)) {
        l.push({ t: `Criar a tag “${q}”`, i: icone('mais'), f: () => poe(q.replace(/,/g, ' ').trim()) });
      }
      return l;
    }, { busca: 'Nome da tag' });
    return;
  }
  if (x = D('[data-novocampo]')) {
    novoCampo(tipoItem(item(id)), x, repinta);
    return;
  }
  if (x = D('[data-campo]')) {
    menuCampo(tipoItem(item(id)), x.dataset.campo, x, repinta);
    return;
  }
  const refaz = () => {
    gravarTudo();
    if (art.closest('#espiada')) {
      telaItem($('#esp-corpo'), id, true);
    } else render(true);
    pintarLado();
  };
  if (x = D('[data-tipo]')) {
    menuDeCategorias(x, tipo => {
      mudarCategoriaDaFicha(id, tipo);
      refaz();
    }, { titulo: 'Mudar para qual categoria?', atual: item(id).tipo });
    return;
  }
  if (x = D('[data-retrato]')) {
    menu(
      x,
      q =>
        [
          /^https?:\/\/\S+$/.test(q)
          && {
            t: 'Usar este endereço', i: icone('elo'), f: () => {
              mudar(id, { imagem: q }, true);
              refaz();
            }
          },
          {
            t: 'Escolher do computador',
            i: icone('imagem'),
            f: async () => {
              const [f] = await pedirArquivo('image/*');
              const r = f && await IMG.deArquivo(f);
              if (r) {
                mudar(id, { imagem: r.ref }, true);
                refaz();
              }
            }
          },
          item(id).imagem
          && {
            t: 'Tirar a imagem', i: icone('x'), f: () => {
              mudar(id, { imagem: '' }, true);
              refaz();
            }
          }
        ].filter(Boolean),
      { busca: 'Cole o endereço de uma imagem' }
    );
    return;
  }
  if (D('[data-corpo]')) {
    mudar(id, { corpo: modeloDaCategoria(item(id).tipo) }, true);
    refaz();
    return;
  }
  if (x = D('[data-usar]')) {
    const m = MODELOS[+x.dataset.usar].f();
    const n = item(id);
    if (n.titulo === 'Sem título') {
      renomear(id, nomeLivre(m.titulo));
    }
    mudar(id, { corpo: m.corpo, tags: [...new Set([...n.tags, ...(m.tags || [])])] }, true);
    refaz();
    return;
  }
  // painel
  if (D('[data-novolaco]')) {
    formLaco();
    return;
  }
  if (D('[data-fazerquadro]')) {
    quadroDosLacos(rotaAtual());
    return;
  }
  if (x = D('[data-ligar]')) {
    ligarSoltos(x.dataset.ligar, item(rotaAtual()).titulo);
    gravarTudo();
    pintarPainel();
    return;
  }
  if (x = D('[data-ir]')) {
    const ed = $('#main .onde-ed')?._ed;
    const tit = titulosDe(item(rotaAtual()).corpo);
    const k = tit.findIndex(y => y.i === +x.dataset.ir);
    const alvo = $$(':scope>.b-t1,:scope>.b-t2,:scope>.b-t3', ed?.el || document.body)[k];
    alvo?.scrollIntoView({ block: 'start' });
    return;
  }
  if (x = D('[data-dl]')) {
    const l = guardados.lacos.get(x.dataset.dl);
    if (!l) {
      return;
    }
    await apagarDocumento('lacos', l.id, true);
    pintarPainel();
    aviso(
      'Laço tirado.',
      {
        acao: 'Desfazer',
        fn: async () => {
          guardados.lacos.set(l.id, l);
          await gravarDocumento('lacos', l.id, semId(l), true);
          pintarPainel();
        }
      }
    );
    return;
  }
  // fichas em tabela
  if (x = D('[data-ver]')) {
    visaoAtual.ver = x.dataset.ver;
    lembrarDaTela({ ver: visaoAtual.ver });
    render(true);
    return;
  }
  if (x = D('[data-ord]')) {
    if (!$('#vres')?.contains(x)) {
      return;
    }
    const k = x.dataset.ord;
    const ordem = ordemDe(visaoAtual);
    escolherOrdem({ k, d: ordem.k === k ? -ordem.d : 1 });
    $('#vordem').outerHTML = escolhaDeOrdem(visaoAtual);
    redesenharVisao();
    return;
  }
  if (D('[data-mf]')) {
    visaoAtual.filtros.push({ k: camposDaVisao(visaoAtual)[0]?.k || 'resumo', op: 'e', v: '' });
    render(true);
    return;
  }
  if (x = D('[data-tiraf]')) {
    visaoAtual.filtros.splice(+x.closest('.filtro').dataset.i, 1);
    render(true);
    return;
  }
  if (x = D('[data-espia]')) {
    espiar(x.dataset.espia);
    return;
  }
  if (D('[data-novada]')) {
    abrirNovo(
      visaoAtual.tipo === 'pagina' ? 'paginas' : 'notas',
      {
        tipo: visaoAtual.tipo || 'personagem',
        titulo: visaoAtual.tipo === 'pagina' ? '' : 'Ficha nova',
        ...dadosDosFiltros()
      }
    );
    return;
  }
  if (x = D('[data-guardavisao]')) {
    const { busca, ...d } = copiaDe(visaoAtual);
    if (visaoAberta) {
      guardarVisoes(visoes().map(v => v.id === visaoAberta ? { ...v, ...d } : v));
      aviso('Visão atualizada.');
    } else {
      menu(
        x,
        q =>
          q
            ? [{
              t: `Guardar como “${q}”`,
              i: icone('certo'),
              f: () => {
                const n = novoId('v');
                guardarVisoes([...visoes(), { ...d, id: n, nome: q }]);
                location.hash = 'visao/' + n;
              }
            }]
            : [{ sep: 1, t: 'Ela aparece na lista, em Fichas' }],
        { busca: 'Nome desta visão' }
      );
    }
    return;
  }
  // lixeira, cópia, ajustes, grafo
  if (x = D('[data-volta]')) {
    await restaurar(x.dataset.volta);
    aviso('De volta ao lugar.');
    return;
  }
  if (x = D('[data-some]')) {
    const l = guardados.lixo.get(x.dataset.some);
    modal(`<h3 id="mtit">Apagar “${esc(l?.doc?.titulo)}” de vez?</h3><p>Isso não tem volta.</p><div class="bar"><button class="pri" data-somesim="${esc(l.id)}">Apagar de vez</button><button data-x>Cancelar</button></div>`);
    return;
  }
  if (D('[data-esvaziar]')) {
    modal(`<h3 id="mtit">Esvaziar a lixeira?</h3><p>${plural(guardados.lixo.size, 'item some', 'itens somem')} de vez. Isso não tem volta.</p><div class="bar"><button class="pri" data-somesim="">Esvaziar</button><button data-x>Cancelar</button></div>`);
    return;
  }
  if (x = D('[data-somesim]')) {
    const k = x.dataset.somesim;
    fechar();
    for (const l of k ? [k] : [...guardados.lixo.keys()]) {
      await apagarDocumento('lixo', l, true);
    }
    render(true);
    return;
  }
  if (x = D('[data-tema]')) {
    tema(x.dataset.tema);
    return;
  }
  if (x = D('[data-k]')) {
    const lig = x.getAttribute('aria-pressed') !== 'true';
    $$('.chave button').forEach(b => b.setAttribute('aria-pressed', b === x && lig));
    grafo?.destacar(lig ? n => n.tipo === x.dataset.k : null);
    return;
  }
  if (D('#bbaixar')) {
    const d = new Date();
    const guardou = await baixar(
      `codex ${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}.json`,
      await backupJSON(true)
    );
    if (guardou) $('#bmsg').textContent = 'Baixado. Guarde num lugar seguro.';
    return;
  }
  if (D('#bcopiar')) {
    try {
      await navigator.clipboard.writeText(await backupJSON());
      $('#bmsg').textContent = 'Copiado, sem as imagens.';
    } catch (err) {
      $('#bmsg').textContent = 'O navegador não deixou copiar. Use Baixar.';
    }
    return;
  }
  if (D('#bimport')) {
    const p = planoImport;
    if (!p) {
      return;
    }
    planoImport = null;
    $('#bimport').disabled = true;
    if (await importar(p, (i, n) => { $('#bprev').textContent = `Carregando ${i} de ${n}…`; })) {
      location.hash = 'inicio';
    } else render(true);
  }
});
document.addEventListener('auxclick', e => {
  if (e.button !== 1) {
    return;
  }
  const a = e.target.closest('a[href^="#"]');
  const b = e.target.closest('[data-aba]');
  if (a) {
    e.preventDefault();
    irPara(decodeURIComponent(a.getAttribute('href').slice(1)), e);
  } else if (b) {
    fecharAba(+b.dataset.aba);
  }
});
// Botão direito: as opções do que está embaixo do mouse.
const TEM_MENU = '#lista .no, .kk, .anota, .caderno, .tv tbody tr, .favs a';
document.addEventListener('contextmenu', e => {
  const onde = { x: e.clientX, y: e.clientY };
  const aba = e.target.closest('.aba');
  const coisa = e.target.closest(TEM_MENU);
  const categoria = e.target.closest('[data-arrasta^="categoria:"], [data-solta-categoria]');
  // segurar o dedo num cartão é para arrastar; ali o menu fica no botão de três pontos
  const segurandoCartao = e.pointerType === 'touch' && !e.target.closest('#lista');
  if (segurandoCartao || e.target.closest('input, textarea, [contenteditable]')) return;
  if (aba) menuDaAba(+aba.dataset.aba, onde);
  else if (coisa?.dataset.id) {
    menuDe(coisa.dataset.id, onde, coisa.matches('.kk') ? opcoesDoCartao(coisa, onde) : opcoesDeLugar(coisa));
  } else if (categoria) {
    menuDaCategoria(categoria.dataset.soltaCategoria || categoriaArrastada(categoria.dataset.arrasta), onde);
  } else return;
  e.preventDefault();
});
document.addEventListener('submit', e => {
  e.preventDefault();
  if (e.target.id === 'frapido') {
    const v = $('#rapido').value.trim();
    if (v) {
      anotarRapido(v);
    }
  }
});

// ---------- escrever e mudar ----------
function previa(txt) {
  planoImport = null;
  const b = $('#bimport');
  const p = $('#bprev');
  b.disabled = true;
  if (!txt.trim()) {
    p.textContent = '';
    return;
  }
  const r = lerBackup(txt);
  if (r.erro) {
    p.textContent = r.erro;
    return;
  }
  const c = contarPlano(r.plano);
  p.textContent = c.s;
  b.disabled = !c.tem;
  if (c.tem) {
    planoImport = r.plano;
  }
}
document.addEventListener('input', e => {
  const t = e.target;
  const id = t.closest('[data-item]')?.dataset.item;
  if (t.classList.contains('titulo')) {
    t.value = t.value.replace(/\n/g, '');
    altura(t);
  }
  if (t.classList.contains('resumo')) {
    t.value = t.value.replace(/\n/g, ' ');
    altura(t);
  }
  if (t.classList.contains('resumo')) {
    mudar(id, { resumo: t.value.trim() }, true);
  }
  if (t.id === 'vbusca') {
    visaoAtual.busca = t.value;
    redesenharVisao();
  }
  if (t.id === 'bin') {
    previa(t.value);
  }
  if (t.id === 'gbusca') {
    const q = semAcento(t.value.trim());
    grafo?.destacar(q ? n => semAcento(n.titulo).includes(q) : null);
  }
  if (t.dataset.f === 'v') {
    visaoAtual.filtros[+t.closest('.filtro').dataset.i].v = t.value;
    redesenharVisao();
  }
});
document.addEventListener('change', async e => {
  const t = e.target;
  const id = t.closest('[data-item]')?.dataset.item;
  if (t.classList.contains('titulo')) {
    const v = renomear(id, t.value);
    t.value = v === 'Sem título' ? '' : v;
    gravarTudo();
    return;
  }
  if (t.classList.contains('tquadro')) {
    t.value = renomear(rotaAtual(), t.value);
    gravarTudo();
    return;
  }
  if (t.dataset.tarefa) {
    const n = item(t.dataset.tarefa);
    const ln = +t.dataset.linha;
    if (!n) {
      return;
    }
    if (t.dataset.onde === 'margem') {
      mudarMargem(n.id, marcar(margem(n.id), ln, t.checked));
    } else mudar(n.id, { corpo: marcar(n.corpo, ln, t.checked) }, true);
    t.nextElementSibling?.classList.toggle('feito', t.checked);
    return;
  }
  if (t.id === 'verfeitas') {
    verFeitas = t.checked;
    render(true);
  }
  if (t.id === 'vtipo') {
    visaoAtual = {
      ...visaoAtual,
      tipo: t.value,
      filtros: visaoAtual.filtros.filter(f => f.k === 'tags' || f.k === 'laco'),
      agrupar: '',
      ordem: null
    };
    if (visaoAberta) {
      render(true);
    } else location.hash = t.value ? 'fichas/' + t.value : 'fichas';
  }
  if (t.id === 'vagrupar') {
    visaoAtual.agrupar = t.value;
    lembrarDaTela({ grupos: { ...telaSalva.fichas.grupos, [visaoAtual.tipo]: t.value } });
    redesenharVisao();
  }
  if (t.dataset.f && t.dataset.f !== 'v') {
    const f = visaoAtual.filtros[+t.closest('.filtro').dataset.i];
    f[t.dataset.f] = t.value;
    if (t.dataset.f === 'k') {
      Object.assign(f, { op: 'e', v: '', l: '' });
    }
    render(true);
  }
  if (t.id === 'barq' && t.files[0]) previa(await t.files[0].text());
  if (t.id === 'bobs' && t.files.length) {
    const l = [...t.files].sort((a, b) => a.name.endsWith('.canvas') - b.name.endsWith('.canvas'));
    let k = 0;
    let ruins = 0;
    for (const f of l) {
      const nome = f.name.replace(/\.(md|canvas)$/i, '').replace(/[\[\]|]/g, ' ');
      const tx = await f.text();
      try {
        if (/\.canvas$/i.test(f.name)) {
          criar('quadros', { titulo: nomeLivre(nome), ...deCanvas(tx) });
        } else {
          criar('paginas', { titulo: nomeLivre(nome), corpo: tx.replace(/^---\n[\s\S]*?\n---\n/, '').trim() });
        }
        k++;
      } catch (err) {
        ruins++;
      }
    }
    render(true);
    aviso(`${plural(k, 'arquivo virou parte', 'arquivos viraram parte')} do códex.${ruins ? ` ${plural(ruins, 'não abriu', 'não abriram')}.` : ''}`);
  }
});

// ---------- arrastar: lista, kanban e quadro ----------
let arrastando = '';
const semMarca = () =>
  Object.values(MARCAS).forEach(marca => $$('.' + marca).forEach(x => x.classList.remove(marca)));
document.addEventListener('dragstart', e => {
  if (e.target.closest?.('input, textarea')) {
    return;
  }
  // abas, categorias e colunas: arrastando vira "aba:2", "categoria:cat-deuses"…
  const alca = e.target.closest?.('[data-arrasta]');
  if (alca) {
    arrastando = alca.dataset.arrasta;
    e.dataTransfer.setData('text/plain', alca.textContent.trim());
    e.dataTransfer.effectAllowed = 'move';
    return;
  }
  const id = e.target.closest?.(TEM_MENU)?.dataset.id;
  if (!id) {
    return;
  }
  arrastando = id;
  e.dataTransfer.setData('text/codex', id);
  e.dataTransfer.setData('text/plain', `[[${item(id)?.titulo}]]`);
  e.dataTransfer.effectAllowed = 'copyMove';
  Previa.fechar();
});
document.addEventListener('dragend', () => {
  arrastando = '';
  semMarca();
});
document.addEventListener('dragover', e => {
  if (!arrastando) {
    return;
  }
  const x = e.target.closest?.('#lista .no');
  const destino = acharDestino(e.target, arrastando);
  semMarca();
  if (destino) {
    e.preventDefault();
    for (const [elemento, marca] of destino.lugar(e, destino.alvo, arrastando).marcas) elemento.classList.add(marca);
    return;
  }
  if (!x || !item(arrastando) || x.dataset.id == null || x.dataset.id === arrastando) {
    return;
  }
  const sec = x.previousElementSibling?.closest?.('.ls') || x.closest('.ls');
  if (!sec || $('.ls-b', sec).dataset.abre !== 'pag') {
    return;
  }
  e.preventDefault();
  const r = x.getBoundingClientRect();
  const y = (e.clientY - r.top) / r.height;
  x.classList.add(!x.dataset.id ? 'solta-a' : y < .28 ? 'solta-a' : y > .72 ? 'solta-d' : 'solta');
});
document.addEventListener('drop', e => {
  if (!arrastando) {
    return;
  }
  const id = arrastando;
  const x = e.target.closest?.('#lista .no');
  const destino = acharDestino(e.target, id);
  if (destino) {
    e.preventDefault();
    arrastando = '';
    destino.soltar(id, destino.alvo, destino.lugar(e, destino.alvo, id));
    semMarca();
    gravarTudo();
    render(true);
    return;
  }
  const m = x
    && (x.classList.contains('solta')
      ? 0
      : x.classList.contains('solta-a') ? -1 : x.classList.contains('solta-d') ? 1 : null);
  if (m == null) {
    return;
  }
  e.preventDefault();
  const al = item(x.dataset.id);
  arrastando = '';
  comDesfazer(() => {
    if (!al) mover(id, '');
    else if (!m) mover(id, al.id);
    else moverPerto(id, al.id, m > 0);
  });
  gravarTudo();
  render();
});

// ---------- teclado ----------
document.addEventListener('keydown', e => {
  const c = e.ctrlKey || e.metaKey;
  const k = e.key.toLowerCase();
  const t = e.target;
  if (c && !e.shiftKey && !e.altKey && k === 'k') {
    e.preventDefault();
    if ($('#modal').hidden) {
      buscaGeral();
    } else fechar();
    return;
  }
  if (c && k === '\\') {
    e.preventDefault();
    lado();
    return;
  }
  if (c && e.altKey && k === 'n') {
    e.preventDefault();
    abrirNovo('paginas', {});
    return;
  }
  if (c && e.altKey && k === 'p') {
    e.preventDefault();
    telaSalva.painel = !telaSalva.painel;
    guardarTela();
    pintarTopo();
    pintarPainel();
    return;
  }
  if (e.key === 'Escape' && !e.defaultPrevented) {
    if (!$('#modal').hidden) {
      fechar();
    } else if (espiando && !escrevendo($('#espiada'))) fecharEspiada();
    return;
  }
  if (t.matches?.('.titulo,.tquadro,.resumo') && e.key === 'Enter') {
    e.preventDefault();
    t.blur();
    const ed = $('.onde-ed', t.closest('[data-item]') || document.body)?._ed;
    ed?.focar(0, 0);
  }
  if (t.matches?.('.titulo') && e.key === 'ArrowDown') {
    const ed = $('.onde-ed', t.closest('[data-item]'))?._ed;
    if (ed) {
      e.preventDefault();
      ed.focar(0, 0);
    }
  }
  if (t.matches?.('.aba') && e.key === 'Enter') trocarAba(+t.dataset.aba);
});
addEventListener('pagehide', gravarTudo);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    gravarTudo();
  }
});
addEventListener('hashchange', rota);
matchMedia('(prefers-color-scheme: dark)')
  .addEventListener?.('change', () => {
    pintarBarra();
    grafo?.recolor?.();
    grafinho?.recolor?.();
  });

// ---------- início ----------
async function conectar() {
  let d = null;
  try { d = window.claude?.use ? await window.claude.use('db') : null; } catch (e) { d = null; }
  if (!d) {
    local = true;
    lerLocal();
    for (const c of COLECOES) {
      pronto[c] = true;
    }
    navigator.storage?.persist?.();
    render(true);
    return;
  }
  db = d;
  COLECOES.forEach(ouvir);
}
function iniciar() {
  tema(telaSalva.tema);
  document.body.classList.toggle('com-lado', innerWidth >= 900 && telaSalva.lado);
  if (!location.hash && telaSalva.abas[telaSalva.ativa].h !== 'inicio') {
    history.replaceState(null, '', '#' + telaSalva.abas[telaSalva.ativa].h);
  }
  rota();
  conectar();
}
// As letras chegam depois da página: com elas o título e o resumo podem mudar de altura.
document.fonts?.addEventListener('loadingdone', () => $$('.titulo, .resumo').forEach(altura));
window.claude?.hot?.snapshot?.(() => {
  gravarTudo();
  return { hash: location.hash };
});
window.claude?.hot?.ready ? window.claude.hot.ready(iniciar) : iniciar();
