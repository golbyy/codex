// A tela Anotações: à esquerda os cadernos, à direita as anotações do caderno escolhido.
//
// Não há dado novo aqui: um caderno é uma página comum que tem outras dentro (ou que foi criada como caderno).
// Por isso tudo que se organiza aqui muda igual na lista lateral, e o contrário também.
'use strict';

const JEITOS_DE_ORDENAR = { editado: 'Editadas por último', criado: 'Criadas por último', titulo: 'Por nome', minha: 'Na minha ordem' };

// Como a pessoa deixou a tela. Fica salvo neste aparelho.
telaSalva.anotacoes = { ordem: 'editado', ver: 'cartoes', ...telaSalva.anotacoes };
let buscaDeAnotacoes = '';
let tagDeAnotacoes = '';
let anotacoesEscolhidas = null; // null: escolha desligada. Set com ids: escolhendo várias

// ---------- cadernos ----------
const coisasDentroDe = id => filhas(id).filter(coisa => !coisa.modelo);
const ehCaderno = coisa => ehPagina(coisa.id) && !coisa.modelo && (coisa.caderno || coisasDentroDe(coisa.id).length > 0);
const cadernosDentroDe = id => coisasDentroDe(id).filter(ehCaderno);
const cadernoAberto = () => {
  const id = rotaAtual().split('/')[1] || '';
  return ['soltas', 'fichas'].includes(id) || guardados.paginas.has(id) ? id : '';
};

// As anotações que estão direto no caderno. Se a página do caderno tem texto, ela também conta como anotação.
function anotacoesDiretas(id) {
  const caderno = guardados.paginas.get(id);
  const soltas = coisasDentroDe(id).filter(coisa => !ehCaderno(coisa));
  return caderno?.corpo.trim() ? [caderno, ...soltas] : soltas;
}
const anotacoesDentroDe = id => [
  ...anotacoesDiretas(id),
  ...cadernosDentroDe(id).flatMap(caderno => anotacoesDentroDe(caderno.id))
];

// O que foi escrito em "Minhas anotações" de cada ficha, e as páginas guardadas dentro de fichas.
function anotacoesDasFichas() {
  if (telaSalva.mesa) return [];
  const anotadas = notas().filter(ficha => margem(ficha.id).trim());
  const paginasEmFichas = paginas().filter(pagina => guardados.notas.has(pagina.pai));
  return [...anotadas, ...paginasEmFichas];
}

function novoCaderno(nome, pai) {
  const id = criar('paginas', { titulo: nomeLivre(nome), pai, caderno: true });
  gravarTudo();
  return id;
}

// ---------- a coluna de cadernos ----------
function linhaDeCaderno({ rota, nome, quantas, figura, nivel = 0, soltaEm }) {
  const aberta = rotaAtual() === rota;
  const solta = soltaEm === undefined ? '' : ` data-solta-caderno="${esc(soltaEm)}"${soltaEm ? ` data-id="${esc(soltaEm)}"` : ''}`;
  return `<a href="#${esc(rota)}" class="caderno${aberta ? ' on' : ''}" style="--n:${nivel}"${solta}>
    ${figura}<span>${esc(nome)}</span><small>${quantas || ''}</small></a>`;
}

const arvoreDeCadernos = (pai = '', nivel = 0) => cadernosDentroDe(pai).map(caderno =>
  linhaDeCaderno({
    rota: 'anotacoes/' + caderno.id,
    nome: caderno.titulo,
    quantas: anotacoesDentroDe(caderno.id).length,
    figura: icone('pasta'),
    nivel,
    soltaEm: caderno.id
  }) + arvoreDeCadernos(caderno.id, nivel + 1)).join('');

function colunaDeCadernos() {
  const fichasDeNota = ramoDaCategoria('nota').map(id => linhaDeCaderno({
    rota: 'fichas/' + id,
    nome: PLURAL[id],
    quantas: fichasDaCategoria(id).length,
    figura: glifo(id),
    nivel: caminhoDaCategoria(id).length - caminhoDaCategoria('nota').length
  }));
  return `<nav class="cadernos" id="cadernos" aria-label="Cadernos">
    ${linhaDeCaderno({ rota: 'anotacoes', nome: 'Todas', quantas: anotacoesDentroDe('').length, figura: icone('lista') })}
    ${linhaDeCaderno({ rota: 'anotacoes/soltas', nome: 'Sem caderno', quantas: anotacoesDiretas('').length, figura: glifo('pagina'), soltaEm: '' })}
    ${linhaDeCaderno({ rota: 'anotacoes/fichas', nome: 'Escritas nas fichas', quantas: anotacoesDasFichas().length, figura: icone('ficha') })}
    <h2>Cadernos<button class="mini" data-acao="novoCaderno" aria-label="Novo caderno" title="Novo caderno">${icone('mais')}</button></h2>
    ${arvoreDeCadernos() || '<p class="vazio">Crie um caderno para juntar anotações do mesmo assunto.</p>'}
    <h2>Fichas de nota</h2>
    ${fichasDeNota.join('')}
  </nav>`;
}

// ---------- os cartões ----------
function contarTarefas(texto) {
  const caixinhas = texto.split('\n').map(linha => linha.match(TAREFA)).filter(Boolean);
  const feitas = caixinhas.filter(caixinha => caixinha[2] !== ' ').length;
  return caixinhas.length ? `${feitas} de ${caixinhas.length} tarefas` : '';
}

function cartaoDeAnotacao(coisa) {
  const naTelaDasFichas = cadernoAberto() === 'fichas';
  const texto = (naTelaDasFichas && margem(coisa.id)) || coisa.corpo || '';
  const escolhendo = anotacoesEscolhidas !== null && !naTelaDasFichas;
  const resumo = ehQuadro(coisa.id) ? plural(coisa.nodes.length, 'cartão', 'cartões') : trecho(texto, 240);
  const rodape = [quandoFoi(coisa.editado), contarTarefas(texto), ...(coisa.tags || []).slice(0, 3)].filter(Boolean);
  return `<article class="anota${coisa.fixada ? ' fixa' : ''}" draggable="true" data-id="${esc(coisa.id)}">
    <h3>${escolhendo ? `<input type="checkbox" data-escolher="${esc(coisa.id)}" aria-label="Escolher ${esc(coisa.titulo)}"${anotacoesEscolhidas.has(coisa.id) ? ' checked' : ''}>` : glifoDe(coisa)}
      <a href="#${esc(coisa.id)}">${esc(coisa.titulo)}</a>
      ${coisa.fixada ? icone('estrela-c') : ''}
      <button class="mini" data-menu="${esc(coisa.id)}" aria-label="Mais opções de ${esc(coisa.titulo)}">${icone('pontos')}</button></h3>
    <p>${esc(resumo) || '<span class="oco">Vazia</span>'}</p>
    <footer>${rodape.map(dado => `<span>${esc(dado)}</span>`).join('')}</footer>
  </article>`;
}

function filtrarAnotacoes(lista) {
  const busca = semAcento(buscaDeAnotacoes);
  const { ordem } = telaSalva.anotacoes;
  const comparar = ordem === 'titulo' ? porNome : (a, b) => b[ordem] - a[ordem];
  const achadas = lista
    .filter(coisa => !busca || semAcento(coisa.titulo + ' ' + textoDe(coisa)).includes(busca))
    .filter(coisa => !tagDeAnotacoes || coisa.tags?.includes(tagDeAnotacoes));
  if (ordem === 'minha') return achadas; // a lista já vem na ordem da árvore de páginas
  return achadas.sort((a, b) => b.fixada - a.fixada || comparar(a, b));
}

function grupoDeAnotacoes(titulo, lista, idDoCaderno) {
  const achadas = filtrarAnotacoes(lista);
  if (!achadas.length) return '';
  const nome = idDoCaderno ? `<a href="#anotacoes/${esc(idDoCaderno)}">${esc(titulo)}</a>` : esc(titulo);
  const cabecalho = titulo ? `<h2 class="gt">${idDoCaderno ? icone('pasta') : ''}${nome}<small>${achadas.length}</small></h2>` : '';
  return `${cabecalho}<div class="anotas ${telaSalva.anotacoes.ver}">${achadas.map(cartaoDeAnotacao).join('')}</div>`;
}

// O que vai do lado direito, conforme o caderno escolhido.
function conteudoDasAnotacoes() {
  const escolhido = cadernoAberto();
  if (escolhido === 'fichas') return grupoDeAnotacoes('', anotacoesDasFichas());
  if (escolhido === 'soltas') return grupoDeAnotacoes('', anotacoesDiretas(''));

  const cadernos = cadernosDentroDe(escolhido).map(caderno =>
    grupoDeAnotacoes(caderno.titulo, anotacoesDentroDe(caderno.id), caderno.id));
  return grupoDeAnotacoes(escolhido ? '' : 'Sem caderno', anotacoesDiretas(escolhido)) + cadernos.join('');
}

function barraDeEscolhidas() {
  if (anotacoesEscolhidas === null || cadernoAberto() === 'fichas') return '';
  const quantas = anotacoesEscolhidas.size;
  const travado = quantas ? '' : ' disabled';
  return `<div class="escolhidas" role="toolbar" aria-label="Anotações escolhidas">
    <b>${quantas ? plural(quantas, 'escolhida', 'escolhidas') : 'Marque as que quer arrumar'}</b>
    <button data-acao="moverEscolhidas"${travado}>${icone('pasta')}Mover para…</button>
    <button data-acao="etiquetarEscolhidas"${travado}>${icone('etiqueta')}Colocar tag</button>
    <button data-acao="descartarEscolhidas"${travado}>${icone('lixo')}Lixeira</button>
    <button class="mini" data-acao="escolherVarias">Pronto</button>
  </div>`;
}

const AVISO_DE_VAZIO = {
  '': 'Nenhuma anotação ainda. Clique em “Nova anotação” para começar.',
  soltas: 'Nada solto: tudo está em algum caderno.',
  fichas: 'O que você escrever em “Minhas anotações”, dentro de uma ficha, aparece aqui.'
};

function telaAnotacoes() {
  const escolhido = cadernoAberto();
  const caderno = guardados.paginas.get(escolhido);
  const titulos = { '': 'Anotações', soltas: 'Sem caderno', fichas: 'Escritas nas fichas' };
  const { ordem, ver } = telaSalva.anotacoes;
  const deCima = caderno ? trilhaDe(caderno) : [];
  const opcoes = (lista, atual) => lista.map(([valor, nome]) =>
    `<option value="${esc(valor)}"${valor === atual ? ' selected' : ''}>${esc(nome)}</option>`).join('');
  const filtrando = buscaDeAnotacoes || tagDeAnotacoes;
  const vazio = filtrando ? 'Nada com esse filtro.' : AVISO_DE_VAZIO[escolhido] || 'Caderno vazio. Crie uma anotação ou arraste uma para cá.';

  return `<div class="tela-anotacoes">
    <button class="abre-cadernos" data-acao="abrirCadernos" aria-expanded="false" aria-controls="cadernos">
      ${icone('pasta')}<span>${escolhido ? esc(caderno?.titulo || titulos[escolhido]) : 'Cadernos'}</span>${icone('seta-b')}</button>
    ${colunaDeCadernos()}
    <section class="lado-direito">
      ${deCima.length ? `<div class="de-cima">${deCima.map(pai => `<a href="#anotacoes/${esc(pai.id)}">${esc(pai.titulo)}</a><i>/</i>`).join('')}</div>` : ''}
      <div class="fcab">
        <h1>${esc(caderno?.titulo || titulos[escolhido] || 'Anotações')}</h1>
        ${caderno ? `<a class="btn" href="#${esc(caderno.id)}" title="A página do próprio caderno">${glifo('pagina')}Abrir a página</a>
          <button class="mini" data-menu="${esc(caderno.id)}" aria-label="Opções do caderno">${icone('pontos')}</button>` : ''}
        <button data-acao="novoCaderno">${icone('pasta')}Novo caderno</button>
        <button class="pri" data-acao="novaAnotacao">${icone('mais')}Nova anotação</button>
      </div>
      <div class="vb">
        <input id="busca-anotacoes" type="search" placeholder="Procurar nas anotações" aria-label="Procurar nas anotações" value="${esc(buscaDeAnotacoes)}">
        ${escolhaDeTag(opcoes)}
        <select id="ordem-anotacoes" aria-label="Ordem">${opcoes(Object.entries(JEITOS_DE_ORDENAR), ordem)}</select>
        <span class="seg" role="group" aria-label="Jeito de ver">
          <button data-acao="verAnotacoes" data-ver-como="cartoes" aria-pressed="${ver === 'cartoes'}">${icone('galeria')}<span>Cartões</span></button>
          <button data-acao="verAnotacoes" data-ver-como="linhas" aria-pressed="${ver === 'linhas'}">${icone('lista')}<span>Lista</span></button>
        </span>
        ${escolhido === 'fichas' ? '' : `<button data-acao="escolherVarias" aria-pressed="${anotacoesEscolhidas !== null}">${icone('certo')}Escolher várias</button>`}
      </div>
      ${barraDeEscolhidas()}
      <div id="lista-anotacoes">${conteudoDasAnotacoes() || `<p class="vazio">${vazio}</p>`}</div>
    </section>
  </div>`;
}
// Sem nenhuma tag criada, a escolha nem aparece.
function escolhaDeTag(opcoes) {
  const tags = todasTagsDasPaginas();
  if (!tags.length && !tagDeAnotacoes) return '';
  const lista = [['', 'Todas as tags'], ...tags.map(tag => [tag, tag])];
  return `<select id="tag-anotacoes" aria-label="Só com a tag">${opcoes(lista, tagDeAnotacoes)}</select>`;
}
const todasTagsDasPaginas = () => [...new Set(paginas().flatMap(pagina => pagina.tags))].sort((a, b) => a.localeCompare(b, 'pt'));

// ---------- botões ----------
function menuDeCadernos(onde, aoEscolher) {
  menuCoisas(onde, caderno => aoEscolher(caderno.id), {
    busca: 'Para qual caderno?',
    so: coisa => ehCaderno(coisa) && !anotacoesEscolhidas?.has(coisa.id),
    topo: [{ t: 'Tirar do caderno', i: icone('cima'), f: () => aoEscolher('') }],
    criar: nome => [{ t: `Criar o caderno “${nome}”`, i: icone('mais'), f: () => aoEscolher(novoCaderno(nome, '')) }]
  });
}

function terminarEscolha() {
  gravarTudo();
  anotacoesEscolhidas = null;
  render(true);
}

registrarAcoes({
  // No celular a lista de cadernos fica recolhida atrás deste botão.
  abrirCadernos(botao) {
    const estaAberta = $('#cadernos').classList.toggle('aberta');
    botao.setAttribute('aria-expanded', estaAberta);
  },
  novaAnotacao() {
    const pai = guardados.paginas.has(cadernoAberto()) ? cadernoAberto() : '';
    abrirNovo('paginas', { pai });
  },
  novoCaderno(botao) {
    const pai = guardados.paginas.has(cadernoAberto()) ? cadernoAberto() : '';
    const ajuda = pai ? `Vai ficar dentro de ${item(pai).titulo}` : 'Por exemplo: Sessões, Vilões, Ideias soltas';
    menu(botao, nome => nome
      ? [{ t: `Criar “${nome}”`, i: icone('mais'), f: () => { location.hash = 'anotacoes/' + novoCaderno(nome, pai); } }]
      : [{ sep: 1, t: ajuda }], { busca: 'Nome do caderno' });
  },
  verAnotacoes(botao) {
    telaSalva.anotacoes.ver = botao.dataset.verComo;
    guardarTela();
    render(true);
  },
  escolherVarias() {
    anotacoesEscolhidas = anotacoesEscolhidas === null ? new Set() : null;
    render(true);
  },
  moverEscolhidas(botao) {
    menuDeCadernos(botao, destino => {
      for (const id of anotacoesEscolhidas) mover(id, destino);
      terminarEscolha();
    });
  },
  etiquetarEscolhidas(botao) {
    const etiquetar = tag => {
      for (const id of anotacoesEscolhidas) {
        if (!ehQuadro(id)) mudar(id, { tags: [...new Set([...item(id).tags, tag])] }, true);
      }
      terminarEscolha();
    };
    menu(botao, busca => {
      const tags = todasTagsDasPaginas().filter(tag => semAcento(tag).includes(semAcento(busca)));
      const opcoes = tags.map(tag => ({ t: tag, f: () => etiquetar(tag) }));
      if (busca && !tags.includes(busca)) opcoes.push({ t: `Criar a tag “${busca}”`, i: icone('mais'), f: () => etiquetar(busca) });
      return opcoes;
    }, { busca: 'Nome da tag' });
  },
  async descartarEscolhidas() {
    const ids = [...anotacoesEscolhidas];
    anotacoesEscolhidas = null;
    await descartarVarias(ids);
  }
});

document.addEventListener('input', evento => {
  if (evento.target.id !== 'busca-anotacoes') return;
  buscaDeAnotacoes = evento.target.value;
  $('#lista-anotacoes').innerHTML = conteudoDasAnotacoes() || '<p class="vazio">Nada com esse filtro.</p>';
});
document.addEventListener('change', evento => {
  const { id, value, dataset, checked } = evento.target;
  if (dataset.escolher) {
    checked ? anotacoesEscolhidas.add(dataset.escolher) : anotacoesEscolhidas.delete(dataset.escolher);
    $('.escolhidas').outerHTML = barraDeEscolhidas();
  } else if (id === 'tag-anotacoes') {
    tagDeAnotacoes = value;
    render(true);
  } else if (id === 'ordem-anotacoes') {
    telaSalva.anotacoes.ordem = value;
    guardarTela();
    render(true);
  }
});

// Soltar uma anotação em cima de um caderno guarda ela lá. Um caderno, nas pontas, muda de ordem.
registrarDestino('[data-solta-caderno]', {
  aceita: (id, alvo) => !!item(id) && alvo.dataset.soltaCaderno !== id,
  lugar: (evento, alvo, id) => alvo.dataset.id && ehCaderno(item(id))
    ? pontaOuDentro(evento, alvo)
    : { dentro: true, marcas: [[alvo, MARCAS.dentro]] },
  soltar(id, alvo, { dentro, depois }) {
    const caderno = alvo.dataset.soltaCaderno;
    comDesfazer(() => dentro ? mover(id, caderno) : moverPerto(id, caderno, depois));
  }
});
registrarLista('.caderno[data-id]', {
  arrastar: false,
  irmaos: alvo => $$('.caderno[data-id]').filter(outro => paiDe(idDoElemento(outro)) === paiDe(idDoElemento(alvo))),
  guardar: (ids, alvo, id) => ordenarIrmas(paiDe(id), ids)
});

// Arrastar um cartão para perto de outro. Se o outro for de outro caderno, ele vai junto para lá.
registrarLista('.anota', {
  aceita: (id, alvo) => cadernoAberto() !== 'fichas' && !guardados.notas.has(id) && !ehCaderno(item(idDoElemento(alvo))),
  irmaos: alvo => cadernoAberto() === 'fichas' ? [alvo] : [...alvo.parentElement.children]
    .filter(outro => paiDe(idDoElemento(outro)) === paiDe(idDoElemento(alvo))),
  guardar(ids, alvo, id) {
    const pai = paiDe(idDoElemento(alvo));
    if (paiDe(id) !== pai && !mover(id, pai)) return;
    ordenarIrmas(pai, ids);
    if (telaSalva.anotacoes.ordem === 'minha') return;
    telaSalva.anotacoes.ordem = 'minha';
    guardarTela();
    aviso('As anotações agora seguem a sua ordem. Dá para trocar no alto da tela.');
  }
});
