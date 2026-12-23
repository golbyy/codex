// Categorias das fichas: Personagens, Lugares… e as que você criar, com categorias dentro de categorias.
//
// As oito primeiras vêm de fábrica (TIPOS, PLURAL e FORMAS, em dados.js). As suas ficam salvas em
// ajustes/categorias, assim: { lista: [{ id: 'cat-deuses', nome: 'Deuses', forma: 'estrela', pai: '' }] }.
// A ficha guarda só o id da categoria, no campo "tipo".
'use strict';

const CATEGORIAS_DE_FABRICA = { nomes: { ...TIPOS }, plurais: { ...PLURAL } };

// Desenhos que uma categoria sua pode ter. "vazada" quer dizer só o contorno.
const DESENHOS = {
  estrela: { nome: 'Estrela', traco: 'M0-5.6 1.4-1.9 5.3-1.7 2.3.7 3.3 4.5 0 2.4-3.3 4.5-2.3.7-5.3-1.7-1.4-1.9Z' },
  coroa: { nome: 'Coroa', traco: 'M-5-3.8-2.5-.5 0-4.8 2.5-.5 5-3.8 4.2 4H-4.2Z' },
  lua: { nome: 'Lua', traco: 'M2.5-5A5.3 5.3 0 1 0 2.5 5 5.6 5.6 0 0 1 2.5-5Z' },
  chama: { nome: 'Chama', traco: 'M0-5.5C3-2 4.2 0 4.2 1.6A4.2 4.2 0 0 1-4.2 1.6C-4.2 0-3-2 0-5.5Z' },
  escudo: { nome: 'Escudo', traco: 'M-4.5-4.8H4.5V.5C4.5 3 2.5 4.6 0 5.5-2.5 4.6-4.5 3-4.5.5Z' },
  cruz: { nome: 'Cruz', traco: 'M-1.7-5H1.7V-1.7H5V1.7H1.7V5H-1.7V1.7H-5V-1.7H-1.7Z' },
  ampulheta: { nome: 'Ampulheta', traco: 'M-4.2-5H4.2L.9 0 4.2 5H-4.2L-.9 0Z' },
  losango: { nome: 'Losango vazado', traco: 'M0-5 5 0 0 5-5 0Z', vazada: true },
  triangulo: { nome: 'Triângulo vazado', traco: 'M0-5 5 4.2H-5Z', vazada: true },
  hexagono: { nome: 'Hexágono vazado', traco: 'M4.9 0 2.4 4.2H-2.4L-4.9 0-2.4-4.2H2.4Z', vazada: true }
};

// ---------- ler ----------
const categoriasSalvas = () => guardados.ajustes.get('categorias')?.lista || [];
const buscarCategoria = id => categoriasSalvas().find(categoria => categoria.id === id);
const ehCategoriaMinha = id => /^cat-/.test(id);
const desenhoDaCategoria = id => DESENHOS[buscarCategoria(id)?.forma];
const nomeDaCategoria = id => PLURAL[id] || 'Fichas';

function paiDaCategoria(id) {
  const pai = buscarCategoria(id)?.pai || '';
  return TIPOS[pai] ? pai : '';
}
const categoriasDentroDe = pai =>
  naMinhaOrdem('categorias', Object.keys(TIPOS).filter(id => paiDaCategoria(id) === pai), id => id);
const categoriasPrincipais = () => categoriasDentroDe('');

// A categoria e todas as que estão dentro dela, na ordem em que aparecem na lista.
const ramoDaCategoria = id => [id, ...categoriasDentroDe(id).flatMap(ramoDaCategoria)];

// De fora para dentro: ['nota', 'cat-poder'].
function caminhoDaCategoria(id) {
  const caminho = [];
  for (let atual = id; atual && !caminho.includes(atual); atual = paiDaCategoria(atual)) {
    caminho.unshift(atual);
  }
  return caminho;
}
const fichasDaCategoria = id => {
  const ramo = ramoDaCategoria(id);
  return notas().filter(ficha => ramo.includes(tipoDe(ficha.tipo)));
};

// Sobe pelas categorias até achar uma que tenha o que se procura. Assim, "Vilões" usa os campos de "Personagens".
const primeiraComValor = (id, temValor) => caminhoDaCategoria(id).reverse().find(temValor);
// Categoria sem desenho escolhido usa o da categoria de fábrica em que ela está.
const tipoDeFabrica = id => primeiraComValor(id, categoria => CATEGORIAS_DE_FABRICA.nomes[categoria]);
const modeloDaCategoria = id => CORPO_FICHA[primeiraComValor(id, categoria => CORPO_FICHA[categoria])];

// Refaz TIPOS, PLURAL e FORMAS juntando as de fábrica com as suas. Chamada a cada vez que a tela é desenhada.
function atualizarCategorias() {
  const { nomes, plurais } = CATEGORIAS_DE_FABRICA;
  for (const id of Object.keys(TIPOS)) {
    if (!nomes[id]) {
      delete TIPOS[id];
      delete PLURAL[id];
      delete FORMAS[id];
    }
  }
  Object.assign(TIPOS, nomes);
  Object.assign(PLURAL, plurais);

  for (const { id, nome, forma } of categoriasSalvas()) {
    if (nome || ehCategoriaMinha(id)) {
      TIPOS[id] = nome || 'Sem nome';
      PLURAL[id] = TIPOS[id];
    }
    if (!ehCategoriaMinha(id)) continue;
    const herdado = !DESENHOS[forma] && FORMAS[tipoDeFabrica(id)];
    if (herdado) {
      FORMAS[id] = herdado;
      continue;
    }
    const desenho = DESENHOS[forma] || DESENHOS.losango;
    const pintura = desenho.vazada ? ' fill="none" stroke-width="1.5"' : '';
    FORMAS[id] = `<path d="${desenho.traco}"${pintura}/>`;
  }
}

// Confere uma lista que veio de fora: só ids válidos, sem repetir, e nenhuma categoria dentro dela mesma.
function limparCategorias(lista) {
  const porId = new Map();
  for (const categoria of listaDe(lista)) {
    const { id, nome, forma, pai } = categoria || {};
    const idValido = Object.hasOwn(CATEGORIAS_DE_FABRICA.nomes, id) || /^cat-[a-z0-9-]{1,50}$/.test(id || '');
    if (!idValido || porId.has(id)) continue;
    porId.set(id, { id, nome: texto(nome).slice(0, 80), forma: texto(forma), pai: texto(pai) });
  }
  for (const categoria of porId.values()) {
    const caminho = new Set([categoria.id]);
    for (let acima = porId.get(categoria.pai); acima; acima = porId.get(acima.pai)) {
      if (caminho.has(acima.id)) {
        categoria.pai = '';
        break;
      }
      caminho.add(acima.id);
    }
  }
  return [...porId.values()];
}

// Acha pelo id ou pelo nome: numa página dá para escrever "tipo: Deuses".
function acharCategoria(nomeOuId) {
  if (Object.hasOwn(TIPOS, nomeOuId)) return nomeOuId;
  const procurado = semAcento(nomeOuId);
  return Object.keys(TIPOS).find(id => [TIPOS[id], PLURAL[id]].some(nome => semAcento(nome) === procurado)) || '';
}

// Para as listas de escolher: as de dentro aparecem recuadas.
const opcaoDeCategoria = id => [id, '\u2003'.repeat(caminhoDaCategoria(id).length - 1) + PLURAL[id]];

// ---------- mudar ----------
function salvarCategorias(lista) {
  guardarDepois('ajustes', 'categorias', { lista }, 0);
  atualizarCategorias();
}

function mudarCategoria(id, mudancas) {
  const jaSalva = buscarCategoria(id);
  const atual = jaSalva || { id, nome: '', forma: '', pai: '' };
  const nova = { ...atual, ...mudancas };
  const lista = categoriasSalvas();
  salvarCategorias(jaSalva ? lista.map(categoria => categoria.id === id ? nova : categoria) : [...lista, nova]);
}

// O id sai do nome ("Deuses" vira "cat-deuses") e ganha um número se já existir.
function novoIdDeCategoria(nome) {
  const base = 'cat-' + (semAcento(nome).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'nova');
  let id = base;
  for (let numero = 2; TIPOS[id]; numero++) id = `${base}-${numero}`;
  return id;
}

function formaAindaNaoUsada() {
  const usadas = categoriasSalvas().map(categoria => categoria.forma);
  return Object.keys(DESENHOS).find(forma => !usadas.includes(forma)) || 'losango';
}

function criarCategoria(nome, pai = '') {
  const repetida = categoriasDentroDe(pai).find(id => semAcento(PLURAL[id]) === semAcento(nome));
  if (repetida) {
    aviso(`Já existe “${PLURAL[repetida]}” aqui.`);
    return repetida;
  }
  const id = novoIdDeCategoria(nome);
  salvarCategorias([...categoriasSalvas(), { id, nome, forma: formaAindaNaoUsada(), pai }]);
  if (pai) abrirFechar('t:' + pai, true);
  aviso(`Categoria “${nome}” criada. Arraste fichas para ela, ou crie novas ali dentro.`);
  return id;
}

// Apagar não apaga ficha nenhuma: elas e as subcategorias sobem para a categoria de cima (ou para Notas).
function apagarCategoria(id) {
  const nome = PLURAL[id];
  const destino = paiDaCategoria(id);
  const listaDeAntes = categoriasSalvas();
  const fichasDeAntes = notas().filter(ficha => ficha.tipo === id).map(ficha => ficha.id);

  for (const ficha of fichasDeAntes) mudar(ficha, { tipo: destino || 'nota' }, true);
  salvarCategorias(listaDeAntes
    .filter(categoria => categoria.id !== id)
    .map(categoria => categoria.pai === id ? { ...categoria, pai: destino } : categoria));
  gravarTudo();

  if (rotaAtual() === 'fichas/' + id) location.hash = destino ? 'fichas/' + destino : 'fichas';
  else render(true);

  aviso(`“${nome}” foi apagada. As fichas foram para ${nomeDaCategoria(destino || 'nota')}.`, {
    acao: 'Desfazer',
    fn: () => {
      salvarCategorias(listaDeAntes);
      for (const ficha of fichasDeAntes) mudar(ficha, { tipo: id }, true);
      gravarTudo();
      render(true);
    }
  });
}

function mudarCategoriaDaFicha(idDaFicha, categoria) {
  if (!guardados.notas.has(idDaFicha) || item(idDaFicha).tipo === categoria) return;
  esquecerLugar(idDaFicha);
  mudar(idDaFicha, { tipo: categoria }, true);
}

// Põe uma categoria antes ou depois de outra. Se for preciso, ela muda de pai.
function moverCategoria(id, pai, vizinha, depois) {
  comDesfazer(() => {
    if (paiDaCategoria(id) !== pai) mudarCategoria(id, { pai });
    const irmas = categoriasDentroDe(pai);
    guardarOrdem('categorias', encaixar(irmas, id, vizinha, depois), irmas);
  });
  if (pai) abrirFechar('t:' + pai, true);
}

// ---------- menus ----------
// Escolher uma categoria, com as subcategorias recuadas. Digitar um nome novo oferece criar.
function menuDeCategorias(onde, aoEscolher, { titulo = 'Qual categoria?', atual = '', fora = [] } = {}) {
  menu(onde, busca => {
    const opcoes = Object.keys(TIPOS)
      .filter(id => !fora.includes(id) && semAcento(PLURAL[id]).includes(semAcento(busca)))
      .map(id => ({
        t: PLURAL[id],
        d: paiDaCategoria(id) ? 'em ' + PLURAL[paiDaCategoria(id)] : '',
        i: glifo(id),
        on: id === atual,
        f: () => aoEscolher(id)
      }));
    const jaExiste = Object.values(PLURAL).some(nome => semAcento(nome) === semAcento(busca));
    if (busca && !jaExiste) {
      opcoes.push({
        t: `Criar a categoria “${busca}”`,
        i: icone('mais'),
        f: () => aoEscolher(criarCategoria(busca))
      });
    }
    return opcoes;
  }, { busca: titulo });
}

function pedirNovaCategoria(onde, pai, depois) {
  const ajuda = pai ? `Vai ficar dentro de ${PLURAL[pai]}` : 'Por exemplo: Deuses, Facções, Magias';
  menu(onde, nome => nome
    ? [{ t: `Criar “${nome}”`, i: icone('mais'), f: () => depois(criarCategoria(nome, pai)) }]
    : [{ sep: 1, t: ajuda }], { busca: 'Nome da categoria' });
}

function menuDaCategoria(id, onde) {
  const redesenhar = () => render(true);
  const irmas = categoriasDentroDe(paiDaCategoria(id));
  const lugar = irmas.indexOf(id);
  const trocarCom = (vizinha, depois) => {
    moverCategoria(id, paiDaCategoria(id), vizinha, depois);
    gravarTudo();
    redesenhar();
  };
  const opcoes = nome => [
    nome && nome !== PLURAL[id] && {
      t: `Mudar o nome para “${nome}”`,
      i: icone('lapis'),
      f: () => { mudarCategoria(id, { nome }); redesenhar(); }
    },
    { t: 'Criar categoria aqui dentro', i: icone('mais'), f: () => pedirNovaCategoria(onde, id, redesenhar) },
    { t: 'Trazer fichas para cá', i: icone('ficha'), f: () => menuTrazerFichas(id, onde) },
    { t: 'Montar um quadro com ela', i: glifo('quadro'), f: () => quadroDaCategoria(id) },
    ehCategoriaMinha(id) && { t: 'Mudar o desenho', i: glifo(id), f: () => menuDeDesenhos(id, onde) },
    lugar > 0 && { t: 'Subir', i: icone('cima'), f: () => trocarCom(irmas[lugar - 1], false) },
    lugar < irmas.length - 1 && { t: 'Descer', i: icone('baixo'), f: () => trocarCom(irmas[lugar + 1], true) },
    { t: 'Colocar dentro de outra', i: icone('pasta'), f: () => menuMoverCategoria(id, onde) },
    ehCategoriaMinha(id) && {
      t: 'Apagar a categoria',
      d: 'as fichas ficam',
      i: icone('lixo'),
      perigo: true,
      f: () => apagarCategoria(id)
    }
  ].filter(Boolean);
  menu(onde, opcoes, { busca: 'Nome da categoria', valor: PLURAL[id] });
}

function menuDeDesenhos(id, onde) {
  const opcoes = Object.entries(DESENHOS).map(([forma, { nome, traco, vazada }]) => ({
    t: nome,
    i: `<svg class="g" viewBox="-6 -6 12 12" fill="${vazada ? 'none' : 'currentColor'}" stroke="currentColor" stroke-width="${vazada ? 1.5 : 0}"><path d="${traco}"/></svg>`,
    f: () => { mudarCategoria(id, { forma }); render(true); }
  }));
  menu(onde, opcoes, { tit: 'Desenho da categoria' });
}

function menuMoverCategoria(id, onde) {
  const mover = pai => {
    moverCategoria(id, pai);
    render(true);
  };
  const proibidas = ramoDaCategoria(id); // uma categoria não cabe dentro dela mesma
  const destinos = Object.keys(TIPOS).filter(destino => !proibidas.includes(destino));
  menu(onde, [
    { t: 'Nenhuma: fica na lista principal', i: icone('cima'), f: () => mover('') },
    ...destinos.map(destino => ({ t: PLURAL[destino], i: glifo(destino), f: () => mover(destino) }))
  ], { busca: 'Colocar dentro de' });
}

// O menu continua aberto depois de cada clique, para trazer várias fichas de uma vez.
function menuTrazerFichas(id, onde) {
  menu(onde, busca => {
    const achadas = notas()
      .filter(ficha => ficha.tipo !== id && semAcento(ficha.titulo).includes(semAcento(busca)))
      .slice(0, 40);
    return achadas.map(ficha => ({
      t: ficha.titulo,
      d: nomeTipo(ficha),
      i: glifoDe(ficha),
      fica: true,
      f: () => {
        mudarCategoriaDaFicha(ficha.id, id);
        menuAberto?.el.querySelector('.mb')?.dispatchEvent(new Event('input')); // tira da lista a que já veio
      }
    }));
  }, {
    busca: `Trazer para ${PLURAL[id]}`,
    largo: true,
    fim: () => { gravarTudo(); render(true); }
  });
}

// ---------- na lista lateral ----------
function categoriaNaLista(id, nivel = 0) {
  const chave = 't:' + id;
  const nome = esc(PLURAL[id]);
  const dentro = categoriasDentroDe(id);
  const fichas = naMinhaOrdem('fichas', notas().filter(ficha => tipoDe(ficha.tipo) === id));
  const quantas = fichasDaCategoria(id).length;
  const temAlgo = dentro.length || fichas.length;
  const estaAberta = temAlgo && aberto(chave);

  const linha = `<div class="no${rotaAtual() === 'fichas/' + id ? ' on' : ''}" style="--n:${nivel}" data-solta-categoria="${id}" draggable="true" data-arrasta="categoria:${id}">
    <button class="dobra" data-dobra="${chave}" aria-expanded="${!!estaAberta}" aria-label="Mostrar ${nome}"${temAlgo ? '' : ' disabled'}>${icone('seta-b')}</button>
    <a href="#fichas/${id}">${glifo(id)}<span>${nome}</span><small>${quantas || ''}</small></a>
    <button class="mini" data-acao="menuDaCategoria" data-categoria="${id}" title="Opções da categoria" aria-label="Opções de ${nome}">${icone('pontos')}</button>
    <button class="mini" data-nova="${id}" title="Criar ficha aqui" aria-label="Criar em ${nome}">${icone('mais')}</button>
  </div>`;
  if (!estaAberta) return linha;
  return linha
    + dentro.map(subcategoria => categoriaNaLista(subcategoria, nivel + 1)).join('')
    + fichas.map(ficha => linhaLado(ficha, nivel + 1)).join('');
}

// Na tela de uma categoria: de onde ela vem e o que tem dentro.
function trilhaDaCategoria(id) {
  const deCima = caminhoDaCategoria(id).slice(0, -1);
  return deCima.map(pai => `<a href="#fichas/${pai}">${esc(PLURAL[pai])}</a><i>/</i>`).join('');
}
function faixaDeSubcategorias(id) {
  const atalhos = categoriasDentroDe(id).map(subcategoria => `
    <a href="#fichas/${subcategoria}" data-solta-categoria="${subcategoria}">
      ${glifo(subcategoria)}${esc(PLURAL[subcategoria])}<small>${fichasDaCategoria(subcategoria).length}</small>
    </a>`);
  return atalhos.length ? `<div class="subcategorias">${atalhos.join('')}</div>` : '';
}

registrarAcoes({
  novaCategoria(botao) {
    const { pai = '' } = botao.dataset;
    const naTelaDeFichas = !!$('#vres') && !botao.closest('#lado');
    pedirNovaCategoria(botao, pai, id => {
      if (naTelaDeFichas) render(true);
      else location.hash = 'fichas/' + id;
    });
  },
  menuDaCategoria(botao) {
    menuDaCategoria(botao.dataset.categoria, botao);
  }
});

// Soltar uma ficha em cima de uma categoria muda a categoria dela.
registrarDestino('[data-solta-categoria]', {
  aceita: id => guardados.notas.has(id),
  soltar(id, alvo) {
    const categoria = alvo.dataset.soltaCategoria;
    if (item(id).tipo === categoria) return;
    comDesfazer(() => mudarCategoriaDaFicha(id, categoria), `“${item(id).titulo}” foi para ${PLURAL[categoria]}.`);
  }
});

// Soltar uma categoria em outra: nas pontas muda a ordem, no meio guarda dentro.
const categoriaArrastada = id => id.startsWith('categoria:') ? id.slice('categoria:'.length) : '';
registrarDestino('#lista [data-solta-categoria]', {
  aceita: (id, alvo) => !!categoriaArrastada(id) && !ramoDaCategoria(categoriaArrastada(id)).includes(alvo.dataset.soltaCategoria),
  lugar: pontaOuDentro,
  soltar(id, alvo, { dentro, depois }) {
    const vizinha = alvo.dataset.soltaCategoria;
    if (dentro) moverCategoria(categoriaArrastada(id), vizinha);
    else moverCategoria(categoriaArrastada(id), paiDaCategoria(vizinha), vizinha, depois);
  }
});
