// O Códex como aplicativo: instalar no celular, abrir sem internet e avisar quando há versão nova.
// Quem guarda os arquivos no aparelho é o sw.js, na pasta de fora.
'use strict';

const instalado = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const ehIphone = /iPhone|iPad|iPod/.test(navigator.userAgent)
  || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1); // o iPad se apresenta como Mac
const podeTerApp = 'serviceWorker' in navigator && location.protocol.startsWith('http') && !window.claude;
let pedidoDeInstalar = null; // o navegador entrega isto quando deixa a página mostrar o próprio botão
let instalouAgora = false;

// ---------- a cor da barra do celular ----------
function pintarBarra() {
  const marca = $('meta[name=theme-color]');
  if (marca) marca.content = escuro() ? '#131517' : '#f8f7f4';
}

// ---------- instalar ----------
const COMO_NO_IPHONE = `
  <ol>
    <li>Abra esta página no Safari e toque em <b>Compartilhar</b>, o quadrado com a seta para cima.</li>
    <li>Escolha <b>Adicionar à Tela de Início</b>.</li>
  </ol>
  <p class="det">No iPhone, o aplicativo começa vazio: ele não enxerga o que você escreveu no Safari. Se já tem coisa aqui, <a href="#copia">baixe a cópia de segurança</a> antes e carregue lá dentro.</p>`;
const COMO_NOS_OUTROS = '<p>Abra o menu do navegador e escolha <b>Instalar aplicativo</b> ou <b>Adicionar à tela inicial</b>.</p>';

function ajusteDoApp() {
  if (!podeTerApp) return '';
  let texto;
  if (instalado || instalouAgora) {
    texto = '<p>O Códex está instalado e abre sem internet. As suas anotações ficam neste aparelho, então guarde uma <a href="#copia">cópia de segurança</a> de vez em quando.</p>';
  } else {
    const jeito = pedidoDeInstalar
      ? `<div class="bar"><button class="pri" data-acao="instalarApp">${icone('baixa')}Instalar o Códex</button></div>`
      : ehIphone ? COMO_NO_IPHONE : COMO_NOS_OUTROS;
    texto = `<p>Instalado, o Códex ganha um ícone próprio, usa a tela inteira e abre sem internet.</p>${jeito}`;
  }
  return `<h2>Aplicativo</h2>${texto}`;
}

// Uma linha no início, só no celular e só até a pessoa instalar ou dispensar.
function conviteDoApp() {
  const noCelular = matchMedia('(hover: none)').matches;
  if (!podeTerApp || !noCelular || instalado || instalouAgora || telaSalva.semConvite) return '';
  const botao = pedidoDeInstalar
    ? '<button data-acao="instalarApp">Instalar</button>'
    : '<a class="btn" href="#ajustes">Ver como</a>';
  return `<div class="convite"><span>Instale o Códex no celular para usar em tela inteira e sem internet.</span>${botao}<button class="mini" data-acao="dispensarConvite" aria-label="Dispensar">${icone('x')}</button></div>`;
}

// Se a pessoa já está escrevendo, a tela fica como está: o convite muda na próxima vez.
const redesenharConvite = () => {
  if (document.activeElement?.matches('input, textarea')) return;
  if (['inicio', 'ajustes'].includes(rotaAtual())) render(true);
};

registrarAcoes({
  async instalarApp() {
    const pedido = pedidoDeInstalar;
    if (!pedido) return;
    pedidoDeInstalar = null; // cada pedido só vale uma vez
    pedido.prompt();
    await pedido.userChoice;
    redesenharConvite();
  },
  dispensarConvite() {
    telaSalva.semConvite = true;
    guardarTela();
    redesenharConvite();
  }
});

addEventListener('beforeinstallprompt', evento => {
  evento.preventDefault();
  pedidoDeInstalar = evento;
  redesenharConvite();
});
addEventListener('appinstalled', () => {
  instalouAgora = true;
  redesenharConvite();
});

// ---------- versão nova ----------
const UMA_HORA = 60 * 60 * 1000;

function avisarVersaoNova(nova) {
  aviso('Há uma versão nova do Códex.', {
    tipo: 'versao',
    acao: 'Atualizar',
    fn() {
      gravarTudo();
      navigator.serviceWorker.addEventListener('controllerchange', () => location.reload(), { once: true });
      nova.postMessage('atualizar');
    }
  });
}

async function ligarApp() {
  if (!podeTerApp) return;
  let registro;
  try { registro = await navigator.serviceWorker.register('sw.js'); } catch (e) { return; }
  const olhar = nova => {
    // sem controller é a primeira visita: não há versão velha para trocar
    if (nova?.state === 'installed' && navigator.serviceWorker.controller) avisarVersaoNova(nova);
  };
  const acompanhar = nova => nova?.addEventListener('statechange', () => olhar(nova));
  olhar(registro.waiting);
  acompanhar(registro.installing); // pode já ter começado a baixar
  registro.addEventListener('updatefound', () => acompanhar(registro.installing));
  const procurar = () => registro.update().catch(() => { }); // sem internet, fica para depois
  procurar();
  // O aplicativo pode ficar dias aberto no celular: ao voltar para ele, procura versão nova.
  let ultimaVez = Date.now();
  document.addEventListener('visibilitychange', () => {
    if (document.hidden || Date.now() - ultimaVez < UMA_HORA) return;
    ultimaVez = Date.now();
    procurar();
  });
}
addEventListener('load', ligarApp);
