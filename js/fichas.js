// O que a tela Fichas tem além de mostrar: escolher a ordem, mexer em várias de uma vez
// e lembrar como cada categoria foi deixada.
'use strict';

// Fica salvo neste aparelho. "ordens" e "grupos" são por categoria.
telaSalva.fichas = { ver: 'tabela', ordens: {}, grupos: {}, ...telaSalva.fichas };

// ---------- como a tela foi deixada ----------
function visaoDaCategoria(tipo) {
  const { ver, ordens, grupos } = telaSalva.fichas;
  const grupo = grupos[tipo] || '';
  const grupoExiste = grupo === 'tipo' || camposDaVisao({ tipo }).some(campo => campo.k === grupo);
  return {
    tipo,
    ver: JEITOS_DE_VER[ver] ? ver : 'tabela',
    filtros: [],
    ordem: ordens[tipo] || null,
    agrupar: grupoExiste ? grupo : '',
    busca: ''
  };
}
visaoAtual = visaoDaCategoria('');

function lembrarDaTela(mudancas) {
  if (visaoAberta) return; // numa visão guardada, quem decide é o botão "Guardar visão"
  Object.assign(telaSalva.fichas, mudancas);
  guardarTela();
}

// Uma ficha criada com filtros ligados já nasce passando por eles.
function dadosDosFiltros() {
  const { filtros } = visaoAtual;
  const exatos = filtros.filter(filtro => filtro.op === 'e' && filtro.v);
  const temCampo = chave => camposDaVisao(visaoAtual).some(campo => campo.k === chave);
  return {
    props: Object.fromEntries(exatos.filter(filtro => temCampo(filtro.k)).map(filtro => [filtro.k, filtro.v])),
    tags: exatos.filter(filtro => filtro.k === 'tags').map(filtro => filtro.v)
  };
}

// ---------- ordem ----------
// Sem escolha, o kanban usa a ordem arrumada à mão e o resto vai por nome.
const ordemDe = visao => visao.ordem || { k: visao.ver === 'kanban' ? 'minha' : 'titulo', d: 1 };

function escolherOrdem(ordem) {
  visaoAtual.ordem = ordem;
  if (visaoAberta) guardarVisoes(visoes().map(visao => visao.id === visaoAberta ? { ...visao, ordem } : visao));
  else lembrarDaTela({ ordens: { ...telaSalva.fichas.ordens, [visaoAtual.tipo]: ordem } });
}

function usarMinhaOrdem() {
  if (ordemDe(visaoAtual).k === 'minha') return;
  escolherOrdem({ k: 'minha', d: 1 });
  aviso('As fichas agora seguem a sua ordem. Dá para trocar no alto da tela.');
}

function escolhaDeOrdem(visao) {
  const { k: chave, d: sentido } = ordemDe(visao);
  const atual = `${chave}|${sentido}`;
  const opcoes = [
    ['minha|1', 'Na minha ordem'],
    ['titulo|1', 'Nome, de A a Z'],
    ['titulo|-1', 'Nome, de Z a A'],
    ['editado|-1', 'Editadas por último'],
    ['criado|-1', 'Criadas por último'],
    ...camposDaVisao(visao).map(campo => [campo.k + '|1', 'Por ' + campo.nome.toLowerCase()])
  ];
  if (!opcoes.some(([valor]) => valor === atual)) { // veio de um clique no alto da tabela
    const nomes = { tipo: 'tipo', resumo: 'resumo', tags: 'tags', lacos: 'laços', editado: 'edição', criado: 'criação' };
    const nome = nomes[chave] || camposDaVisao(visao).find(campo => campo.k === chave)?.nome.toLowerCase() || chave;
    opcoes.push([atual, `Por ${nome}${sentido < 0 ? ', ao contrário' : ''}`]);
  }
  const linhas = opcoes.map(([valor, nome]) =>
    `<option value="${esc(valor)}"${valor === atual ? ' selected' : ''}>${esc(nome)}</option>`);
  return `<select id="vordem" aria-label="Ordem">${linhas.join('')}</select>`;
}

// Arrastar na tabela, na lista e na galeria. No kanban quem cuida é a coluna.
registrarLista('#vres :is(.tv tbody tr, .lv li, .gc)', {
  aceita: (id, alvo) => [...alvo.parentElement.children].some(irmao => idDoElemento(irmao) === id),
  irmaos: alvo => [...alvo.parentElement.children],
  guardar(ids) {
    guardarOrdemDasFichas(ids);
    usarMinhaOrdem();
  }
});

// ---------- escolher várias ----------
let fichasEscolhidas = null; // null: desligado. Set com ids: escolhendo

function figuraOuCaixinha(ficha) {
  if (fichasEscolhidas === null) return glifoDe(ficha);
  return `<input type="checkbox" data-escolher-ficha="${esc(ficha.id)}" aria-label="Escolher ${esc(ficha.titulo)}"${fichasEscolhidas.has(ficha.id) ? ' checked' : ''}>`;
}

function barraDeFichasEscolhidas() {
  if (fichasEscolhidas === null) return '';
  const quantas = fichasEscolhidas.size;
  const travado = quantas ? '' : ' disabled';
  const saoPaginas = visaoAtual.tipo === 'pagina';
  const temLista = camposDaVisao(visaoAtual).some(campo => campo.tipo === 'selecao');
  return `<div class="escolhidas" role="toolbar" aria-label="Fichas escolhidas">
    <b>${quantas ? plural(quantas, 'escolhida', 'escolhidas') : 'Marque as que quer mudar'}</b>
    <button data-acao="marcarTodasAsFichas">${icone('certo')}Todas daqui</button>
    ${saoPaginas ? '' : `<button data-acao="categoriaDasEscolhidas"${travado}>${icone('pasta')}Categoria</button>`}
    ${temLista ? `<button data-acao="campoDasEscolhidas"${travado}>${icone('lista')}Campo</button>` : ''}
    <button data-acao="tagDasEscolhidas"${travado}>${icone('etiqueta')}Colocar tag</button>
    <button data-acao="lixeiraDasEscolhidas"${travado}>${icone('lixo')}Lixeira</button>
    <button class="mini" data-acao="escolherFichas">Pronto</button>
  </div>`;
}

function mudarEscolhidas(mudarUma, mensagem) {
  const ids = [...fichasEscolhidas].filter(item);
  fichasEscolhidas = null;
  comDesfazer(() => ids.forEach(mudarUma), `${plural(ids.length, 'ficha', 'fichas')}: ${mensagem}.`);
  gravarTudo();
  render(true);
}

// Joga várias fora e oferece trazer todas de volta de uma vez.
async function descartarVarias(ids) {
  for (const id of ids) await jogarFora(id, true);
  render(true);
  aviso(`${plural(ids.length, 'item foi', 'itens foram')} para a lixeira.`, {
    acao: 'Desfazer',
    fn: async () => { for (const id of ids) await restaurar('lx-' + id); }
  });
}

function menuDeTags(onde, aoEscolher) {
  menu(onde, busca => {
    const opcoes = todasTags()
      .filter(tag => semAcento(tag).includes(semAcento(busca)))
      .slice(0, 30)
      .map(tag => ({ t: tag, f: () => aoEscolher(tag) }));
    if (busca && !todasTags().includes(busca)) {
      opcoes.push({ t: `Criar a tag “${busca}”`, i: icone('mais'), f: () => aoEscolher(busca.replace(/,/g, ' ').trim()) });
    }
    return opcoes;
  }, { busca: 'Nome da tag' });
}

registrarAcoes({
  escolherFichas() {
    fichasEscolhidas = fichasEscolhidas === null ? new Set() : null;
    render(true);
  },
  marcarTodasAsFichas() {
    const daqui = filtrar(visaoAtual).map(ficha => ficha.id);
    const jaEstaoTodas = daqui.every(id => fichasEscolhidas.has(id));
    fichasEscolhidas = new Set(jaEstaoTodas ? [] : daqui);
    render(true);
  },
  categoriaDasEscolhidas(botao) {
    menuDeCategorias(botao, categoria =>
      mudarEscolhidas(id => mudarCategoriaDaFicha(id, categoria), 'agora em ' + PLURAL[categoria]), { titulo: 'Mover para' });
  },
  campoDasEscolhidas(botao) {
    const campos = camposDaVisao(visaoAtual).filter(campo => campo.tipo === 'selecao');
    const escolherValor = campo => menu(botao, [
      ...campo.ops.map(valor => ({
        t: valor,
        f: () => mudarEscolhidas(id => mudarProp(id, campo.k, valor), `${campo.nome} agora é ${valor}`)
      })),
      { t: 'Limpar', i: icone('x'), f: () => mudarEscolhidas(id => mudarProp(id, campo.k, ''), `${campo.nome} ficou sem valor`) }
    ], { tit: campo.nome });
    if (campos.length === 1) escolherValor(campos[0]);
    else menu(botao, campos.map(campo => ({ t: campo.nome, f: () => escolherValor(campo) })), { tit: 'Mudar qual campo?' });
  },
  tagDasEscolhidas(botao) {
    menuDeTags(botao, tag => mudarEscolhidas(
      id => mudar(id, { tags: [...new Set([...item(id).tags, tag])] }, true), `com a tag ${tag}`));
  },
  async lixeiraDasEscolhidas() {
    const ids = [...fichasEscolhidas].filter(item);
    fichasEscolhidas = null;
    await descartarVarias(ids);
  }
});

document.addEventListener('change', evento => {
  const { id, value, checked, dataset } = evento.target;
  if (dataset.escolherFicha) {
    checked ? fichasEscolhidas.add(dataset.escolherFicha) : fichasEscolhidas.delete(dataset.escolherFicha);
    $('.escolhidas').outerHTML = barraDeFichasEscolhidas();
  } else if (id === 'vordem') {
    const [chave, sentido] = value.split('|');
    escolherOrdem({ k: chave, d: +sentido });
    redesenharVisao();
  }
});
