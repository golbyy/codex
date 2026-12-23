// Liga botões a funções, e lugares onde se solta algo arrastado a funções.
//
// Botões: No HTML: <button data-acao="novaCategoria">. No código: registrarAcoes({ novaCategoria(botao) { ... } }).
// Vale para tudo que é novo (categorias, kanban, anotações e extras do quadro). Os botões mais antigos estão em app.js.
'use strict';

const acoesRegistradas = {};

function registrarAcoes(acoes) {
  Object.assign(acoesRegistradas, acoes);
}

document.addEventListener('click', evento => {
  const botao = evento.target.closest('[data-acao]');
  if (!botao) return;
  const fazer = acoesRegistradas[botao.dataset.acao];
  if (fazer) fazer(botao, evento);
});

// Lugares onde dá para soltar o que está sendo arrastado. Quem ouve o mouse é app.js; aqui fica só a lista.
const destinosDeArrasto = [];

// lugar(evento, alvo, id) é opcional: diz de que lado vai cair e o que marcar na tela (ver ordem.js).
function registrarDestino(seletor, { aceita, soltar, lugar = (evento, alvo) => ({ marcas: [[alvo, 'solta']] }) }) {
  destinosDeArrasto.push({ seletor, aceita, soltar, lugar });
}

function acharDestino(elemento, idArrastado) {
  for (const destino of destinosDeArrasto) {
    const alvo = elemento.closest?.(destino.seletor);
    if (alvo && destino.aceita(idArrastado, alvo)) return { ...destino, alvo };
  }
  return null;
}
