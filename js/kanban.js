// O kanban das fichas. As colunas são categorias (com as subcategorias dentro) ou os valores de um campo, como Papel.
// Elas quebram para a linha de baixo quando não cabem: nada fica escondido para o lado.
'use strict';

const cartaoDoKanban = ficha => `
  <div class="kk" draggable="true" data-id="${esc(ficha.id)}">
    ${figuraOuCaixinha(ficha)}<a href="#${esc(ficha.id)}">${esc(ficha.titulo)}</a>
    <button class="mini" data-acao="menuDoCartao" aria-label="Opções de ${esc(ficha.titulo)}" title="Mover e outras opções">${icone('pontos')}</button>
    ${ficha.resumo ? `<p>${esc(ficha.resumo)}</p>` : ''}
  </div>`;

// visao.maximo: quantas fichas mostrar por coluna quando o kanban está dentro de uma página.
const cartoesDaColuna = (visao, fichas) => fichas.slice(0, visao.maximo).map(cartaoDoKanban).join('');

const botaoNovaFicha = () => `<button class="mini kn" data-acao="novaNoKanban">${icone('mais')}Nova</button>`;

// ---------- colunas por categoria ----------
function partesDaCategoria(visao, id, fichas, nivel = 1) {
  return categoriasDentroDe(id).map(subcategoria => {
    const quantas = fichas.filter(ficha => ramoDaCategoria(subcategoria).includes(tipoDe(ficha.tipo))).length;
    const daqui = fichas.filter(ficha => tipoDe(ficha.tipo) === subcategoria);
    return `<div class="sub" data-g="tipo" data-v="${subcategoria}" style="--n:${nivel}">
      <h4>${glifo(subcategoria)}<a href="#fichas/${subcategoria}">${esc(PLURAL[subcategoria])}</a><small>${quantas}</small></h4>
      ${cartoesDaColuna(visao, daqui)}
      ${partesDaCategoria(visao, subcategoria, fichas, nivel + 1)}
      ${botaoNovaFicha()}
    </div>`;
  }).join('');
}

function colunaDaCategoria(visao, id, fichas, comSubcategorias) {
  const daqui = fichas.filter(ficha => tipoDe(ficha.tipo) === id);
  const total = comSubcategorias
    ? fichas.filter(ficha => ramoDaCategoria(id).includes(tipoDe(ficha.tipo))).length
    : daqui.length;
  return `<section class="kc" data-g="tipo" data-v="${id}">
    <h3 draggable="true" data-arrasta="categoria:${id}">${glifo(id)}<a href="#fichas/${id}">${esc(PLURAL[id])}</a><small>${total}</small>
      <button class="mini" data-acao="menuDaCategoria" data-categoria="${id}" aria-label="Opções de ${esc(PLURAL[id])}" title="Opções da categoria">${icone('pontos')}</button></h3>
    <div class="kc-corpo">
      ${cartoesDaColuna(visao, daqui)}
      ${botaoNovaFicha()}
      ${comSubcategorias ? partesDaCategoria(visao, id, fichas) : ''}
    </div>
  </section>`;
}

function kanbanPorCategoria(visao, fichas) {
  const filtrando = visao.busca || visao.filtros?.length;
  const temFicha = id => fichas.some(ficha => ramoDaCategoria(id).includes(tipoDe(ficha.tipo)));
  const novaColuna = `<button class="kc kc-nova" data-acao="novaCategoria" data-pai="${visao.tipo}">${icone('mais')}Nova categoria</button>`;

  // Dentro de uma categoria: ela mesma primeiro, depois as de dentro. Fora: as principais.
  const colunas = visao.tipo
    ? [colunaDaCategoria(visao, visao.tipo, fichas, false), ...categoriasDentroDe(visao.tipo).map(id => colunaDaCategoria(visao, id, fichas, true))]
    : categoriasPrincipais().filter(id => !filtrando || temFicha(id)).map(id => colunaDaCategoria(visao, id, fichas, true));
  return `<div class="kb" data-dono="${visao.tipo}">${colunas.join('')}${novaColuna}</div>`;
}

// ---------- colunas por campo ----------
function kanbanPorCampo(visao, fichas, chave, campo) {
  const valorDaFicha = ficha => String(ficha.props[chave] ?? '');
  const valores = [...new Set([...(campo?.ops || []), ...fichas.map(valorDaFicha).filter(Boolean)]), ''];
  const ehLista = campo?.tipo === 'selecao';

  const colunas = valores.map(valor => {
    const daqui = fichas.filter(ficha => valorDaFicha(ficha) === valor);
    if (!valor && !daqui.length) return '';
    const opcoes = ehLista && valor
      ? `<button class="mini" data-acao="menuDaColuna" data-campo-coluna="${esc(chave)}" data-valor="${esc(valor)}" aria-label="Opções da coluna ${esc(valor)}">${icone('pontos')}</button>`
      : '';
    return `<section class="kc" data-g="${esc(chave)}" data-v="${esc(valor)}">
      <h3${ehLista && valor ? ` draggable="true" data-arrasta="coluna:${esc(valor)}"` : ''}>${esc(valor) || 'Sem valor'}<small>${daqui.length}</small>${opcoes}</h3>
      <div class="kc-corpo">${cartoesDaColuna(visao, daqui)}${botaoNovaFicha()}</div>
    </section>`;
  });
  const novaColuna = ehLista
    ? `<button class="kc kc-nova" data-acao="novaColuna" data-campo-coluna="${esc(chave)}">${icone('mais')}Nova coluna</button>`
    : '';
  return `<div class="kb" data-dono="${visao.tipo}">${colunas.join('')}${novaColuna}</div>`;
}

const desenharKanban = (visao, fichas, chave, campo) =>
  chave === 'tipo' ? kanbanPorCategoria(visao, fichas) : kanbanPorCampo(visao, fichas, chave, campo);

// ---------- mexer nas colunas de um campo ----------
const categoriaDoKanban = botao => botao.closest('.kb').dataset.dono;

function mudarOpcoesDoCampo(tipo, chave, mudar) {
  guardarCampos(tipo, camposDe(tipo).map(campo => campo.k === chave ? { ...campo, ops: mudar(campo.ops) } : campo));
}

// Troca o valor do campo em todas as fichas da coluna. Com valor vazio, elas vão para "Sem valor".
function trocarValorDaColuna(tipo, chave, antigo, novo) {
  const donas = tipo === 'pagina' ? paginas() : fichasDaCategoria(donoDosCampos(tipo));
  for (const ficha of donas) {
    if (ficha.props[chave] === antigo) mudarProp(ficha.id, chave, novo);
  }
}

// ---------- arrastar ----------
// Os cartões que estão direto na coluna, sem os das subcategorias.
function cartoesDe(coluna) {
  const corpo = coluna.querySelector(':scope > .kc-corpo') || coluna;
  return [...corpo.querySelectorAll(':scope > .kk')];
}

function porNaColuna(id, coluna) {
  const { g: chave, v: valor } = coluna.dataset;
  if (chave === 'tipo') mudarCategoriaDaFicha(id, valor);
  else mudarProp(id, chave, valor);
}
const nomeDaColuna = ({ dataset: { g: chave, v: valor } }) => chave === 'tipo' ? PLURAL[valor] : valor || 'Sem valor';

// Com outra ordem escolhida (por nome, por data), soltar em outra coluna não marca lugar.
const seguindoOutraOrdem = coluna => !!coluna.closest('#vres') && ordemDe(visaoAtual).k !== 'minha';

// Soltar um cartão numa coluna muda a categoria ou o valor do campo, e o lugar dele entre os outros.
registrarDestino('.kb [data-g]', {
  aceita: (id, coluna) => coluna.dataset.g === 'tipo' ? guardados.notas.has(id) : !!item(id),
  lugar(evento, coluna, id) {
    const cartoes = cartoesDe(coluna);
    const jaEstaAqui = cartoes.some(cartao => idDoElemento(cartao) === id);
    const marcas = jaEstaAqui ? [] : [[coluna, MARCAS.dentro]];
    if (!jaEstaAqui && seguindoOutraOrdem(coluna)) return { marcas, jaEstaAqui };

    const outros = cartoes.filter(cartao => idDoElemento(cartao) !== id);
    const proximo = outros.find(cartao => {
      const caixa = cartao.getBoundingClientRect();
      return evento.clientY < caixa.top + caixa.height / 2;
    });
    if (proximo) marcas.push([proximo, MARCAS.cima]);
    else if (outros.length) marcas.push([outros.at(-1), MARCAS.baixo]);
    const ids = encaixar(outros.map(idDoElemento), id, proximo && idDoElemento(proximo), false);
    return { marcas, jaEstaAqui, ids };
  },
  soltar(id, coluna, { jaEstaAqui, ids }) {
    const nadaMudou = jaEstaAqui && ids.join() === cartoesDe(coluna).map(idDoElemento).join();
    if (nadaMudou) return;
    comDesfazer(() => {
      if (!jaEstaAqui) porNaColuna(id, coluna);
      if (ids) guardarOrdemDasFichas(ids);
    }, jaEstaAqui ? '' : `“${item(id).titulo}” foi para ${nomeDaColuna(coluna)}.`);
    if (ids && coluna.closest('#vres')) usarMinhaOrdem();
  }
});
registrarLista('.kk', {
  arrastar: false,
  irmaos: cartao => cartoesDe(cartao.closest('[data-g]')),
  guardar(ids, cartao) {
    guardarOrdemDasFichas(ids);
    if (cartao.closest('#vres')) usarMinhaOrdem();
  }
});

// Arrastar o título de uma coluna muda a ordem das colunas.
const colunaArrastada = id => id.match(/^(categoria|coluna):(.*)$/s) || [];
registrarDestino('.kc[data-g]', {
  aceita(id, coluna) {
    const [, tipo, valor] = colunaArrastada(id);
    const destino = coluna.dataset.v;
    if (!tipo || !destino || destino === valor || (tipo === 'categoria') !== (coluna.dataset.g === 'tipo')) return false;
    return tipo === 'coluna' || paiDaCategoria(valor) === paiDaCategoria(destino);
  },
  lugar: (evento, coluna) => ladoDoMouse(evento, coluna, true),
  soltar(id, coluna, { depois }) {
    const [, tipo, valor] = colunaArrastada(id);
    const { g: chave, v: vizinha } = coluna.dataset;
    if (tipo === 'categoria') {
      moverCategoria(valor, paiDaCategoria(valor), vizinha, depois);
      return;
    }
    comDesfazer(() => mudarOpcoesDoCampo(categoriaDoKanban(coluna), chave, opcoes => encaixar(opcoes, valor, vizinha, depois)));
  }
});

// Cada coluna rola sozinha: ao redesenhar, ela volta para onde estava.
const rolagensDoKanban = raiz => $$('.kc[data-g] > .kc-corpo', raiz)
  .filter(corpo => corpo.scrollTop)
  .map(corpo => ({ ...corpo.parentElement.dataset, rolagem: corpo.scrollTop }));

const acharColuna = (raiz, { g, v }) =>
  $$('.kb [data-g]', raiz).find(coluna => coluna.dataset.g === g && coluna.dataset.v === v);

function devolverRolagens(raiz, rolagens) {
  for (const coluna of rolagens) {
    const corpo = acharColuna(raiz, coluna)?.querySelector(':scope > .kc-corpo');
    if (corpo) corpo.scrollTop = coluna.rolagem;
  }
}

// ---------- criar sem sair do kanban ----------
function criarNaColuna(coluna, nome) {
  const dono = categoriaDoKanban(coluna);
  const { g: chave, v: valor } = coluna.dataset;
  const doFiltro = coluna.closest('#vres') ? dadosDosFiltros() : { props: {}, tags: [] };
  const titulo = nomeLivre(nome.replace(/[\[\]|]/g, ' ').trim());
  return criar(dono === 'pagina' ? 'paginas' : 'notas', {
    titulo,
    tipo: chave === 'tipo' ? valor : dono || 'personagem',
    tags: doFiltro.tags,
    props: chave !== 'tipo' && valor ? { ...doFiltro.props, [chave]: valor } : doFiltro.props
  });
}

// Troca o botão "Nova" por um campo. Enter cria e já deixa pronto para a próxima.
function escreverNaColuna(botao) {
  const coluna = botao.closest('[data-g]');
  const campo = document.createElement('input');
  campo.className = 'kn-nome';
  campo.placeholder = 'Nome, e Enter para criar';
  campo.setAttribute('aria-label', 'Nome da ficha nova');
  let acabou = false;

  const terminar = continuar => {
    if (acabou) return;
    acabou = true;
    const nome = campo.value.trim();
    if (!nome) {
      if (campo.isConnected) campo.replaceWith(botao);
      return;
    }
    criarNaColuna(coluna, nome);
    render(true);
    const botaoNovo = continuar && $(':scope > .kc-corpo > .kn, :scope > .kn', acharColuna($('#main'), coluna.dataset));
    if (botaoNovo) escreverNaColuna(botaoNovo);
  };
  campo.addEventListener('keydown', evento => {
    if (evento.key === 'Enter') {
      evento.preventDefault();
      terminar(true);
    } else if (evento.key === 'Escape') {
      evento.preventDefault();
      campo.value = '';
      terminar(false);
    }
  });
  // Espera um instante: redesenhar na hora engoliria o clique que tirou o foco daqui.
  campo.addEventListener('blur', () => setTimeout(() => terminar(false), 200));
  botao.replaceWith(campo);
  campo.focus();
}

// O mesmo que arrastar, para quem está no celular ou no teclado.
function opcoesDoCartao(cartao, onde) {
  return [
    ...opcoesDeLugar(cartao),
    { t: 'Mover para outra coluna', i: icone('troca'), f: () => menuMoverDeColuna(cartao, onde) }
  ];
}

function menuMoverDeColuna(cartao, onde) {
  const { id } = cartao.dataset;
  const { g: chave, v: valorAtual } = cartao.closest('[data-g]').dataset;
  const mudarPara = (fazer, nome) => {
    comDesfazer(fazer, `“${item(id).titulo}” foi para ${nome}.`);
    gravarTudo();
    render(true);
  };
  if (chave === 'tipo') {
    menuDeCategorias(onde, categoria => mudarPara(() => mudarCategoriaDaFicha(id, categoria), PLURAL[categoria]),
      { titulo: 'Mover para', atual: valorAtual });
    return;
  }
  const colunas = [...cartao.closest('.kb').querySelectorAll('.kc[data-g]')].map(coluna => coluna.dataset.v);
  menu(onde, colunas.map(valor => ({
    t: valor || 'Sem valor',
    on: valor === valorAtual,
    f: () => mudarPara(() => mudarProp(id, chave, valor), valor || 'Sem valor')
  })), { tit: 'Mover para' });
}

registrarAcoes({
  novaNoKanban: escreverNaColuna,
  menuDoCartao(botao) {
    menuDe(botao.closest('.kk').dataset.id, botao, opcoesDoCartao(botao.closest('.kk'), botao));
  },

  novaColuna(botao) {
    const chave = botao.dataset.campoColuna;
    const tipo = categoriaDoKanban(botao);
    menu(botao, nome => nome
      ? [{
        t: `Criar a coluna “${nome}”`,
        i: icone('mais'),
        f: () => { mudarOpcoesDoCampo(tipo, chave, opcoes => [...new Set([...opcoes, nome])]); render(true); }
      }]
      : [{ sep: 1, t: 'Ela vira mais uma opção deste campo' }], { busca: 'Nome da coluna' });
  },

  menuDaColuna(botao) {
    const { campoColuna: chave, valor } = botao.dataset;
    const tipo = categoriaDoKanban(botao);
    const mudarLugar = passo => {
      mudarOpcoesDoCampo(tipo, chave, opcoes => {
        const nova = opcoes.filter(opcao => opcao !== valor);
        nova.splice(Math.max(0, opcoes.indexOf(valor) + passo), 0, valor);
        return nova;
      });
      render(true);
    };
    menu(botao, nome => [
      nome && nome !== valor && {
        t: `Mudar o nome para “${nome}”`,
        i: icone('lapis'),
        f: () => {
          mudarOpcoesDoCampo(tipo, chave, opcoes => [...new Set(opcoes.map(opcao => opcao === valor ? nome : opcao))]);
          trocarValorDaColuna(tipo, chave, valor, nome);
          render(true);
        }
      },
      { t: 'Mover para antes', i: icone('cima'), f: () => mudarLugar(-1) },
      { t: 'Mover para depois', i: icone('baixo'), f: () => mudarLugar(1) },
      {
        t: 'Tirar a coluna',
        d: 'as fichas vão para “Sem valor”',
        i: icone('lixo'),
        perigo: true,
        f: () => {
          mudarOpcoesDoCampo(tipo, chave, opcoes => opcoes.filter(opcao => opcao !== valor));
          trocarValorDaColuna(tipo, chave, valor, '');
          render(true);
        }
      }
    ].filter(Boolean), { busca: 'Nome da coluna', valor });
  }
});
