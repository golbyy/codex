// Extras do quadro: trazer uma categoria inteira, ajustar o cartão ao texto e apresentar grupo por grupo.
// A classe Quadro, com o básico (criar, ligar, mover, zoom), está em quadro.js.
'use strict';

const LARGURA_DA_FICHA = 260;
const ALTURA_DA_FICHA = 140;
const ESPACO = 20;

// ---------- uma categoria virada em grupo, com as fichas em grade ----------
function trazerCategoria(quadro, categoria, ponto) {
  const jaEstao = quadro.cartoes.map(cartao => cartao.file);
  const fichas = fichasDaCategoria(categoria).filter(ficha => !jaEstao.includes(ficha.id));
  if (!fichas.length) {
    aviso(`Não há ficha de ${PLURAL[categoria]} para trazer.`);
    return;
  }
  const porLinha = Math.ceil(Math.sqrt(fichas.length));
  const linhas = Math.ceil(fichas.length / porLinha);
  const x = Math.round(ponto.x / GRADE) * GRADE;
  const y = Math.round(ponto.y / GRADE) * GRADE;

  const grupo = {
    id: novoId('c'),
    type: 'group',
    label: PLURAL[categoria],
    x,
    y,
    width: porLinha * (LARGURA_DA_FICHA + ESPACO) + ESPACO,
    height: linhas * (ALTURA_DA_FICHA + ESPACO) + ESPACO
  };
  const cartoes = fichas.map((ficha, posicao) => ({
    id: novoId('c'),
    type: 'file',
    file: ficha.id,
    x: x + ESPACO + (posicao % porLinha) * (LARGURA_DA_FICHA + ESPACO),
    y: y + ESPACO + Math.floor(posicao / porLinha) * (ALTURA_DA_FICHA + ESPACO),
    width: LARGURA_DA_FICHA,
    height: ALTURA_DA_FICHA
  }));

  quadro.cartoes = [grupo, ...quadro.cartoes, ...cartoes];
  quadro.escolhidos = new Set([grupo.id]);
  quadro.pintar();
  quadro.salvar();
  quadro.enquadrar();
}

let categoriaParaMontar = null; // { quadro: id, categoria }: o quadro novo se preenche assim que abre
function quadroDaCategoria(categoria) {
  const id = criar('quadros', { titulo: nomeLivre('Quadro de ' + PLURAL[categoria]) });
  categoriaParaMontar = { quadro: id, categoria };
  location.hash = id;
}

// ---------- a altura certa para o texto ----------
function ajustarAoTexto(quadro) {
  for (const cartao of quadro.cartoesEscolhidos()) {
    const elemento = quadro.elementos.get(cartao.id);
    const conteudo = $('.q-cx', elemento);
    if (!conteudo || cartao.type === 'group') continue;
    elemento.style.height = '10px'; // encolhe para medir só o que o texto ocupa
    const sobra = elemento.offsetHeight - conteudo.clientHeight;
    const altura = conteudo.scrollHeight + sobra;
    cartao.height = Math.max(60, Math.ceil(altura / GRADE) * GRADE);
  }
  quadro.pintar();
  quadro.salvar();
}

// ---------- apresentar: passa de grupo em grupo ----------
let apresentacao = null; // { quadro, grupos, atual, vistaDeAntes }

// Na ordem de leitura: de cima para baixo e, na mesma faixa, da esquerda para a direita.
function gruposEmOrdem(quadro) {
  const MESMA_FAIXA = 150;
  return quadro.cartoes
    .filter(cartao => cartao.type === 'group')
    .sort((a, b) => Math.abs(a.y - b.y) > MESMA_FAIXA ? a.y - b.y : a.x - b.x);
}

function comecarApresentacao(quadro) {
  const grupos = gruposEmOrdem(quadro);
  if (!grupos.length) {
    aviso('Crie grupos primeiro: cada grupo vira uma parada da apresentação.');
    return;
  }
  quadro.escolher([]);
  apresentacao = { quadro, grupos, atual: 0, vistaDeAntes: { ...quadro.vista } };
  document.body.classList.add('apresentando');
  quadro.el.insertAdjacentHTML('beforeend', `<div class="q-apresenta" role="toolbar" aria-label="Apresentação">
    <button data-acao="paradaAnterior" aria-label="Anterior"><i class="vira">${icone('seta')}</i></button><span></span>
    <button data-acao="proximaParada" aria-label="Próxima">${icone('seta')}</button>
    <button data-acao="sairDaApresentacao">Sair (Esc)</button></div>`);
  mostrarParada(0);
}

function mostrarParada(numero) {
  const { quadro, grupos } = apresentacao;
  apresentacao.atual = Math.min(Math.max(0, numero), grupos.length - 1);
  const grupo = grupos[apresentacao.atual];
  $('.q-apresenta span', quadro.el).textContent = `${grupo.label || 'Grupo'}, ${apresentacao.atual + 1} de ${grupos.length}`;
  requestAnimationFrame(() => apresentacao && quadro.enquadrar([grupo]));
}

function sairDaApresentacao() {
  if (!apresentacao) return;
  const { quadro, vistaDeAntes } = apresentacao;
  apresentacao = null;
  document.body.classList.remove('apresentando');
  $('.q-apresenta', quadro.el)?.remove();
  quadro.vista = vistaDeAntes;
  quadro.camera();
}

registrarAcoes({
  paradaAnterior: () => mostrarParada(apresentacao.atual - 1),
  proximaParada: () => mostrarParada(apresentacao.atual + 1),
  sairDaApresentacao
});

document.addEventListener('keydown', evento => {
  if (!apresentacao) return;
  const { key } = evento;
  if (key === 'Escape') sairDaApresentacao();
  else if (['ArrowRight', 'ArrowDown', ' ', 'PageDown'].includes(key)) mostrarParada(apresentacao.atual + 1);
  else if (['ArrowLeft', 'ArrowUp', 'PageUp'].includes(key)) mostrarParada(apresentacao.atual - 1);
  else return;
  evento.preventDefault();
  evento.stopPropagation();
}, true);
