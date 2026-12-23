// Pôr as coisas na ordem que a pessoa quiser, arrastando ou pelo menu, e desfazer com Ctrl+Z.
//
// Páginas, quadros e cadernos já guardam o lugar neles mesmos (campo "ordem"). O resto fica em
// ajustes/ordem, assim: { listas: { fichas: [ids], favoritos: [ids], categorias: [ids] } }.
// O que ainda não foi arrumado vem depois, na ordem de sempre.
'use strict';

// ---------- a ordem guardada ----------
const ordemSalva = nome => listaDe(guardados.ajustes.get('ordem')?.listas?.[nome]);

function naMinhaOrdem(nome, coisas, idDe = coisa => coisa.id) {
  const lugares = new Map(ordemSalva(nome).map((id, lugar) => [id, lugar]));
  const lugarDe = coisa => lugares.get(idDe(coisa)) ?? 1e9;
  return [...coisas].sort((a, b) => lugarDe(a) - lugarDe(b));
}

// Troca de lugar só os ids que mudaram. Os outros da lista ficam onde estavam.
function trocarDeLugar(lista, novaSequencia) {
  const mexidos = new Set(novaSequencia);
  const fila = [...novaSequencia];
  return [...new Set([...lista, ...novaSequencia])].map(id => mexidos.has(id) ? fila.shift() : id);
}

// companheiros: todos que dividem a mesma lista, inclusive os que um filtro escondeu.
function guardarOrdem(nome, ids, companheiros) {
  const listas = guardados.ajustes.get('ordem')?.listas || {};
  const nova = trocarDeLugar([...ordemSalva(nome), ...companheiros], ids);
  guardarDepois('ajustes', 'ordem', { listas: { ...listas, [nome]: nova } }, 0);
}

function guardarOrdemDasFichas(ids) {
  const categorias = new Set(ids.map(id => item(id).tipo));
  const companheiras = [
    ...notas().filter(ficha => categorias.has(ficha.tipo)),
    ...(ids.some(ehPagina) ? paginas() : [])
  ];
  guardarOrdem('fichas', ids, naMinhaOrdem('fichas', companheiras).map(ficha => ficha.id));
}

// Uma ficha que muda de categoria perde o lugar antigo: entra no fim da nova.
function esquecerLugar(id) {
  const listas = guardados.ajustes.get('ordem')?.listas;
  if (!ordemSalva('fichas').includes(id)) return;
  guardarDepois('ajustes', 'ordem', { listas: { ...listas, fichas: listas.fichas.filter(outra => outra !== id) } }, 0);
}

// ---------- páginas, quadros e cadernos ----------
const paiDe = id => item(item(id)?.pai) ? item(id).pai : '';

function ordenarIrmas(pai, ids) {
  trocarDeLugar(filhas(pai).map(irma => irma.id), ids).forEach((id, lugar) => {
    if (item(id).ordem !== lugar + 1) mudar(id, { ordem: lugar + 1 });
  });
}

function moverPerto(id, vizinha, depois) {
  const pai = paiDe(vizinha);
  const irmas = filhas(pai).filter(irma => irma.id !== id);
  const lugar = irmas.findIndex(irma => irma.id === vizinha);
  return mover(id, pai, irmas[depois ? lugar + 1 : lugar]?.id);
}

// ---------- desfazer ----------
const passosFeitos = [];

function lembrarDesfazer(desfazerIsso) {
  const passo = { desfazerIsso };
  passosFeitos.push(passo);
  if (passosFeitos.length > 40) passosFeitos.shift();
  return passo;
}

async function desfazerPasso(passo) {
  const lugar = passosFeitos.indexOf(passo);
  if (lugar < 0) return;
  passosFeitos.splice(lugar, 1);
  await passo.desfazerIsso();
}

const CAMPOS_QUE_VOLTAM = ['tipo', 'pai', 'ordem', 'fixada', 'tags'];
const AJUSTES_QUE_VOLTAM = { ordem: { listas: {} }, categorias: { lista: [] }, campos: { tipos: {} } };

function oQueMudou(antes, depois) {
  const campos = CAMPOS_QUE_VOLTAM.filter(campo => antes[campo] !== depois[campo]);
  const chaves = Object.keys({ ...antes.props, ...depois.props })
    .filter(chave => antes.props[chave] !== depois.props[chave]);
  return { campos, chaves };
}

// Faz a mudança e guarda como voltar atrás. Só o que ela mudou volta: o que foi escrito depois fica.
function comDesfazer(fazer, mensagem) {
  const antes = ['notas', 'paginas', 'quadros'].flatMap(colecao => [...guardados[colecao].values()]);
  const ajustesDeAntes = new Map(guardados.ajustes);
  fazer();

  const mudadas = antes
    .filter(coisa => item(coisa.id) && item(coisa.id) !== coisa)
    .map(coisa => ({ coisa, ...oQueMudou(coisa, item(coisa.id)) }))
    .filter(({ campos, chaves }) => campos.length || chaves.length);
  const ajustes = Object.keys(AJUSTES_QUE_VOLTAM)
    .filter(nome => guardados.ajustes.get(nome) !== ajustesDeAntes.get(nome));
  if (!mudadas.length && !ajustes.length) return;

  const voltar = () => {
    for (const { coisa, campos, chaves } of mudadas) {
      if (!item(coisa.id)) continue;
      mudar(coisa.id, Object.fromEntries(campos.map(campo => [campo, coisa[campo]])));
      for (const chave of chaves) mudarProp(coisa.id, chave, coisa.props[chave]);
    }
    for (const nome of ajustes) {
      guardarDepois('ajustes', nome, semId(ajustesDeAntes.get(nome) || AJUSTES_QUE_VOLTAM[nome]), 0);
    }
    gravarTudo();
    render(true);
  };
  if (mensagem) aviso(mensagem, { acao: 'Desfazer', fn: voltar });
  else lembrarDesfazer(voltar);
}

// ---------- para que lado do mouse a coisa vai cair ----------
const MARCAS = { cima: 'solta-a', baixo: 'solta-d', esquerda: 'solta-e', direita: 'solta-f', dentro: 'solta' };

// Lado a lado (abas, favoritos, colunas) olha esquerda e direita; em lista, em cima e embaixo.
function ladoDoMouse(evento, alvo, ladoALado) {
  const caixa = alvo.getBoundingClientRect();
  const depois = ladoALado
    ? evento.clientX > caixa.left + caixa.width / 2
    : evento.clientY > caixa.top + caixa.height / 2;
  const marca = ladoALado ? (depois ? 'direita' : 'esquerda') : (depois ? 'baixo' : 'cima');
  return { depois, marcas: [[alvo, MARCAS[marca]]] };
}

// Nas linhas que também guardam coisas dentro: as pontas mudam a ordem, o meio guarda dentro.
function pontaOuDentro(evento, alvo) {
  const caixa = alvo.getBoundingClientRect();
  const altura = (evento.clientY - caixa.top) / caixa.height;
  if (altura >= .28 && altura <= .72) return { dentro: true, marcas: [[alvo, MARCAS.dentro]] };
  return ladoDoMouse(evento, alvo, false);
}

function encaixar(ids, id, vizinho, depois) {
  const nova = ids.filter(outro => outro !== id);
  const lugar = nova.indexOf(vizinho);
  nova.splice(lugar < 0 ? nova.length : lugar + (depois ? 1 : 0), 0, id);
  return nova;
}

// ---------- listas que se arrumam ----------
// irmaos(elemento): os elementos da mesma lista, na ordem da tela.
// guardar(ids, elemento, id): grava a ordem nova.
// arrastar: false quando outro lugar do código já cuida do arrastar.
const listasArrumaveis = [];
const idDoElemento = elemento => elemento.dataset.id;

function registrarLista(seletor, { irmaos, guardar, aceita = () => true, arrastar = true }) {
  listasArrumaveis.push({ seletor, irmaos, guardar });
  if (!arrastar) return;
  registrarDestino(seletor, {
    aceita: (id, alvo) => !!item(id) && idDoElemento(alvo) !== id && aceita(id, alvo),
    lugar(evento, alvo) {
      const topo = alvo.getBoundingClientRect().top;
      const ladoALado = irmaos(alvo).some(irmao => irmao !== alvo && irmao.getBoundingClientRect().top === topo);
      return ladoDoMouse(evento, alvo, ladoALado);
    },
    soltar(id, alvo, { depois }) {
      const ids = encaixar(irmaos(alvo).map(idDoElemento), id, idDoElemento(alvo), depois);
      comDesfazer(() => guardar(ids, alvo, id));
    }
  });
}

function acharLista(elemento) {
  for (const lista of listasArrumaveis) {
    const alvo = elemento?.closest?.(lista.seletor);
    if (alvo) return { ...lista, alvo };
  }
  return null;
}

// destino: 'subir', 'descer', 'comeco' ou 'fim'.
function mudarDeLugar({ alvo, irmaos, guardar, seletor }, destino) {
  const ids = irmaos(alvo).map(idDoElemento);
  const id = idDoElemento(alvo);
  const lugar = ids.indexOf(id);
  const novo = { subir: lugar - 1, descer: lugar + 1, comeco: 0, fim: ids.length - 1 }[destino];
  if (novo < 0 || novo >= ids.length || novo === lugar) return;
  ids.splice(lugar, 1);
  ids.splice(novo, 0, id);
  comDesfazer(() => guardar(ids, alvo, id));
  gravarTudo();
  render(true);
  focarNaLista(seletor, id);
}

function focarNaLista(seletor, id, raiz = document) {
  const naTela = $$(seletor, raiz).find(elemento => idDoElemento(elemento) === id);
  (naTela?.matches('a') ? naTela : naTela?.querySelector('a'))?.focus({ preventScroll: true });
}

// Redesenhar a tela tira o foco do teclado. Chame antes; a função que volta devolve o foco.
function guardarFoco(raiz) {
  const lista = raiz.contains(document.activeElement) && acharLista(document.activeElement);
  if (!lista) return () => {};
  const id = idDoElemento(lista.alvo);
  return () => focarNaLista(lista.seletor, id, raiz);
}

// O mesmo que arrastar, para quem está no celular ou no teclado.
function opcoesDeLugar(elemento) {
  const lista = acharLista(elemento);
  if (!lista) return [];
  const irmaos = lista.irmaos(lista.alvo);
  const lugar = irmaos.indexOf(lista.alvo);
  const opcao = (nome, figura, destino, atalho) =>
    ({ t: nome, i: icone(figura), d: atalho, f: () => mudarDeLugar(lista, destino) });
  return [
    lugar > 0 && opcao('Subir', 'cima', 'subir', 'Alt+↑'),
    lugar < irmaos.length - 1 && opcao('Descer', 'baixo', 'descer', 'Alt+↓'),
    lugar > 1 && opcao('Levar para o começo', 'cima', 'comeco'),
    lugar < irmaos.length - 2 && opcao('Levar para o fim', 'baixo', 'fim')
  ].filter(Boolean);
}

// Na lista ao lado: favoritos, fichas e páginas (estas já se arrastam em app.js).
const linhasDaLista = (nome, serve = () => true) =>
  $$(`#lista [data-lista=${nome}] .no[data-id]:not(.raiz)`).filter(linha => serve(item(idDoElemento(linha))));

function guardarFavoritos(ids, alvo, id) {
  if (!item(id).fixada) mudar(id, { fixada: true });
  guardarOrdem('favoritos', ids, favoritos().map(coisa => coisa.id));
}
const favoritos = () => naMinhaOrdem('favoritos', todos().filter(coisa => coisa.fixada).sort(porNome));

registrarLista('#lista [data-lista=fav] .no[data-id]', {
  irmaos: () => linhasDaLista('fav'),
  guardar: guardarFavoritos
});
registrarLista('.favs a[data-id]', {
  irmaos: alvo => [...alvo.parentElement.children],
  guardar: guardarFavoritos
});
registrarLista('#lista [data-lista=fic] .no[data-id]', {
  aceita: id => guardados.notas.has(id),
  irmaos: alvo => linhasDaLista('fic', ficha => ficha.tipo === item(idDoElemento(alvo)).tipo),
  guardar(ids, alvo, id) {
    mudarCategoriaDaFicha(id, item(idDoElemento(alvo)).tipo);
    guardarOrdemDasFichas(ids);
  }
});
registrarLista('#lista [data-lista=pag] .no[data-id]:not(.raiz)', {
  arrastar: false,
  irmaos: alvo => linhasDaLista('pag', coisa => paiDe(coisa.id) === paiDe(idDoElemento(alvo))),
  guardar: (ids, alvo, id) => ordenarIrmas(paiDe(id), ids)
});

// ---------- teclado ----------
document.addEventListener('keydown', evento => {
  const { target: onde, key, altKey } = evento;
  const digitando = onde.matches?.('input, textarea, select, [contenteditable]');
  if (evento.defaultPrevented || digitando) return;

  if (altKey && (key === 'ArrowUp' || key === 'ArrowDown')) {
    const lista = acharLista(onde);
    if (!lista) return;
    evento.preventDefault();
    mudarDeLugar(lista, key === 'ArrowUp' ? 'subir' : 'descer');
    return;
  }
  const ctrlZ = (evento.ctrlKey || evento.metaKey) && !evento.shiftKey && key.toLowerCase() === 'z';
  if (ctrlZ && !quadro && passosFeitos.length) { // o quadro tem o desfazer dele
    evento.preventDefault();
    desfazerPasso(passosFeitos.at(-1)).then(() => aviso('Desfeito.'));
  }
});
