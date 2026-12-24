// Guarda o Códex no aparelho, para ele abrir sem internet. As anotações não passam por aqui.
//
// Tudo entra de uma vez, com o número da versão: nunca se mistura arquivo novo com arquivo velho.
// As duas linhas abaixo são escritas por ferramentas/gerar_pwa.py.
'use strict';

const VERSAO = '2cee01364a4c';
const ARQUIVOS = [
  'index.html',
  'manifest.webmanifest',
  'css/codex.css',
  'js/acoes.js',
  'js/anotacoes.js',
  'js/app.js',
  'js/boas-vindas.js',
  'js/categorias.js',
  'js/dados.js',
  'js/editor.js',
  'js/fichas.js',
  'js/grafo.js',
  'js/kanban.js',
  'js/ordem.js',
  'js/pwa.js',
  'js/quadro-extras.js',
  'js/quadro.js',
  'js/telas.js',
  'js/texto.js',
  'icones/apple-180.png',
  'icones/icone-192.png',
  'icones/icone-512.png',
  'icones/recorte-512.png',
  'mundo-shadow-slave.json'
];

const CAIXA = 'codex-' + VERSAO;
const CAIXA_DAS_LETRAS = 'codex-letras';
const LETRAS = 'https://fonts.googleapis.com/css2?family=Marcellus&family=Source+Sans+3:ital,wght@0,400;0,600;0,700;1,400&display=swap';

async function guardarTudo() {
  const caixa = await caches.open(CAIXA);
  await Promise.all(ARQUIVOS.map(async nome => {
    // o número no fim do endereço impede que venha uma cópia antiga do caminho
    const resposta = await fetch(`${nome}?v=${VERSAO}`, { cache: 'no-store' });
    if (!resposta.ok) throw new Error('não veio: ' + nome);
    await caixa.put(nome, resposta);
  }));
}

// Só os alfabetos que o português usa. Sem elas o Códex abre com a letra do aparelho.
async function guardarLetras() {
  const caixa = await caches.open(CAIXA_DAS_LETRAS);
  if (await caixa.match(LETRAS)) return;
  const folha = await fetch(LETRAS);
  if (!folha.ok) return;
  const blocos = (await folha.clone().text()).split('/*').filter(bloco => /^ latin \*\//.test(bloco));
  const enderecos = blocos.map(bloco => bloco.match(/url\((https:[^)]+)\)/)?.[1]).filter(Boolean);
  await caixa.addAll([...new Set(enderecos)]);
  await caixa.put(LETRAS, folha);
}

self.addEventListener('install', evento => {
  evento.waitUntil(Promise.all([guardarTudo(), guardarLetras().catch(() => { })]));
});

self.addEventListener('activate', evento => {
  evento.waitUntil((async () => {
    const velhas = (await caches.keys()).filter(nome => nome.startsWith('codex-') && nome !== CAIXA && nome !== CAIXA_DAS_LETRAS);
    await Promise.all(velhas.map(nome => caches.delete(nome)));
    await self.clients.claim();
  })());
});

// A página manda isto quando a pessoa aperta "Atualizar".
self.addEventListener('message', evento => {
  if (evento.data === 'atualizar') self.skipWaiting();
});

async function responder(pedido) {
  const endereco = new URL(pedido.url);
  if (endereco.origin === location.origin) {
    const caixa = await caches.open(CAIXA);
    const guardado = await caixa.match(pedido.mode === 'navigate' ? 'index.html' : pedido, { ignoreSearch: true, ignoreVary: true });
    return guardado || fetch(pedido);
  }
  const letra = await caches.match(pedido.url, { cacheName: CAIXA_DAS_LETRAS, ignoreVary: true });
  return letra || fetch(pedido);
}

self.addEventListener('fetch', evento => {
  const { method, url, mode } = evento.request;
  if (method !== 'GET') return;
  const endereco = new URL(url);
  const pasta = new URL('./', location.href).pathname;
  const aPagina = mode !== 'navigate' || [pasta, pasta + 'index.html'].includes(endereco.pathname);
  const daqui = endereco.origin === location.origin && aPagina;
  if (daqui || /^fonts\.(googleapis|gstatic)\.com$/.test(endereco.hostname)) {
    evento.respondWith(responder(evento.request));
  }
});
