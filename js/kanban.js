// O kanban das fichas. As colunas são categorias (com as subcategorias dentro) ou os valores de um campo, como Papel.
// Elas quebram para a linha de baixo quando não cabem: nada fica escondido para o lado.
'use strict';

const cartaoDoKanban = ficha => `
  <div class="kk" draggable="true" data-id="${esc(ficha.id)}">
    ${glifoDe(ficha)}<a href="#${esc(ficha.id)}">${esc(ficha.titulo)}</a>
    <button class="mini" data-acao="moverCartao" aria-label="Mover ${esc(ficha.titulo)}" title="Mover para outra coluna">${icone('troca')}</button>
    ${ficha.resumo ? `<p>${esc(ficha.resumo)}</p>` : ''}
  </div>`;

// visao.maximo: quantas fichas mostrar por coluna quando o kanban está dentro de uma página.
const cartoesDaColuna = (visao, fichas) => fichas.slice(0, visao.maximo).map(cartaoDoKanban).join('');

const botaoNovaFicha = () => `<button class="mini kn" data-knova>${icone('mais')}Nova</button>`;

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
    <h3>${glifo(id)}<a href="#fichas/${id}">${esc(PLURAL[id])}</a><small>${total}</small>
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
      <h3>${esc(valor) || 'Sem valor'}<small>${daqui.length}</small>${opcoes}</h3>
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

// Soltar um cartão numa coluna, ou numa parte dela, muda a categoria ou o valor do campo.
registrarDestino('.kb [data-g]', {
  aceita: (id, coluna) => coluna.dataset.g !== 'tipo' || guardados.notas.has(id),
  soltar(id, coluna) {
    const { g: chave, v: valor } = coluna.dataset;
    if (chave === 'tipo') mudarCategoriaDaFicha(id, valor);
    else if (chave) mudarProp(id, chave, valor);
  }
});

registrarAcoes({
  // O mesmo que arrastar, para quem está no celular ou no teclado.
  moverCartao(botao) {
    const { id } = botao.closest('.kk').dataset;
    const { g: chave, v: valorAtual } = botao.closest('[data-g]').dataset;
    const terminar = () => { gravarTudo(); render(true); };
    if (chave === 'tipo') {
      const mudar = categoria => { mudarCategoriaDaFicha(id, categoria); terminar(); };
      menuDeCategorias(botao, mudar, { titulo: 'Mover para', atual: valorAtual });
      return;
    }
    const colunas = [...botao.closest('.kb').querySelectorAll('.kc[data-g]')].map(coluna => coluna.dataset.v);
    menu(botao, colunas.map(valor => ({
      t: valor || 'Sem valor',
      on: valor === valorAtual,
      f: () => { mudarProp(id, chave, valor); terminar(); }
    })), { tit: 'Mover para' });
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
