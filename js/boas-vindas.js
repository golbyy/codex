// A primeira tela de quem abre o códex vazio: dois jeitos de começar e uma amostra da teia.
'use strict';

// Um pedaço do mundo que vem pronto. São fichas e laços de verdade; só as posições são escolhidas à mão.
const AMOSTRA_FICHAS = {
  Rain: { tipo: 'personagem', x: 62, y: 56 },
  Sunny: { tipo: 'personagem', x: 188, y: 108 },
  Periferia: { tipo: 'lugar', x: 98, y: 212 },
  'Capital do Quadrante Norte': { tipo: 'lugar', x: 238, y: 246 },
  'Academia dos Despertos': { tipo: 'lugar', x: 372, y: 142 },
  Governo: { tipo: 'grupo', x: 424, y: 42 },
  Jet: { tipo: 'personagem', x: 552, y: 50 },
  Nephis: { tipo: 'personagem', x: 566, y: 156 },
  'Chama Imortal': { tipo: 'grupo', x: 462, y: 232 },
  Effie: { tipo: 'personagem', x: 612, y: 250 },
  Kai: { tipo: 'personagem', x: 690, y: 188 },
  Cassie: { tipo: 'personagem', x: 676, y: 84 }
};
const AMOSTRA_LACOS = [
  ['Sunny', 'Rain', 'irmãos'], // com texto: os laços de Sunny, que ficam em vermelho
  ['Sunny', 'Periferia', 'nasceu em'],
  ['Periferia', 'Capital do Quadrante Norte'],
  ['Academia dos Despertos', 'Capital do Quadrante Norte'],
  ['Governo', 'Academia dos Despertos'],
  ['Jet', 'Governo'],
  ['Jet', 'Nephis'],
  ['Nephis', 'Chama Imortal'],
  ['Effie', 'Nephis'],
  ['Kai', 'Nephis'],
  ['Cassie', 'Nephis']
];

// No celular não cabe tudo: o que fica à direita daqui some, em vez de aparecer cortado.
const LIMITE_NO_CELULAR = 300;
const classeSeLonge = x => x > LIMITE_NO_CELULAR ? ' class="longe"' : '';

function desenharAmostra() {
  const linhas = AMOSTRA_LACOS.map(([nomeDe, nomePara, texto]) => {
    const de = AMOSTRA_FICHAS[nomeDe];
    const para = AMOSTRA_FICHAS[nomePara];
    const linha = `<line x1="${de.x}" y1="${de.y}" x2="${para.x}" y2="${para.y}"${texto ? ' class="fio"' : classeSeLonge(Math.max(de.x, para.x))}/>`;
    const legenda = texto ? `<text class="laco" x="${(de.x + para.x) / 2}" y="${(de.y + para.y) / 2 + 4}">${texto}</text>` : '';
    return linha + legenda;
  });
  const fichas = Object.entries(AMOSTRA_FICHAS).map(([nome, { tipo, x, y }]) => `
    <g${classeSeLonge(x)}>
      <g transform="translate(${x} ${y}) scale(1.6)" fill="currentColor" stroke="currentColor" stroke-width="0">${FORMAS[tipo]}</g>
      <text x="${x}" y="${y + 26}">${nome}</text>
    </g>`);
  return `<svg width="750" height="285" viewBox="0 0 750 285" aria-hidden="true">${linhas.join('')}${fichas.join('')}</svg>`;
}

const telaBoasVindas = () => `
  <div class="folha boas">
    <h1>Comece o seu códex</h1>
    <p>Aqui ficam as páginas, as fichas e os quadros da sua campanha. Tudo se salva sozinho, neste navegador.</p>
    ${conviteDoApp()}
    <div class="duas">
      <button class="opcao" data-comecar="mundo">
        <b>Com o mundo de Shadow Slave</b>
        <span>235 fichas do mundo já ligadas entre si, 164 delas de personagens, pastas para a campanha e um quadro de exemplo.</span>
      </button>
      <button class="opcao" data-comecar="pastas">
        <b>Só com as pastas</b>
        <span>Um guia rápido e as pastas da campanha, sem nada do mundo de Shadow Slave.</span>
      </button>
    </div>
    <p class="det">Já usava antes? <a href="#copia">Carregue a sua cópia de segurança</a>.</p>
    <figure class="amostra-teia">
      ${desenharAmostra()}
      <figcaption>Um pedaço do mundo que vem pronto. Cada forma é um tipo de ficha, e cada linha é um laço entre duas.</figcaption>
    </figure>
  </div>`;
