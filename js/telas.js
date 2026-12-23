// As telas: lista lateral, início, fichas em tabela/kanban/galeria, tarefas, lixeira, cópia, ajustes e o painel da direita.
'use strict';

// ---------- lista lateral ----------
const ramoLista = (chave, tit, corpo, mais, n) =>
  `<section class="ls" data-lista="${chave}"><div class="ls-t"><button class="ls-b" data-abre="${chave}" aria-expanded="${!aberto('f:' + chave)}">${icone('seta-b')}<span>${tit}</span>${n ? `<small>${n}</small>` : ''}</button>${mais || ''}</div>${aberto('f:' + chave) ? '' : corpo}</section>`;
const linhaLado = (n, nivel, tem) =>
  `<div class="no${rotaAtual() === n.id ? ' on' : ''}" draggable="true" data-id="${esc(n.id)}" style="--n:${nivel}">${tem ? `<button class="dobra" data-dobra="${esc(n.id)}" aria-expanded="${aberto(n.id)}" aria-label="${aberto(n.id) ? 'Fechar' : 'Abrir'} ${esc(n.titulo)}">${icone('seta-b')}</button>` : '<span class="dobra"></span>'}<a href="#${esc(n.id)}">${glifoDe(n)}<span>${esc(n.titulo)}</span></a><button class="mini" data-menu="${esc(n.id)}" aria-label="Mais opções de ${esc(n.titulo)}" title="Mais opções">${icone('pontos')}</button>${guardados.notas.has(n.id) ? '' : `<button class="mini" data-dentro="${esc(n.id)}" aria-label="Criar dentro de ${esc(n.titulo)}" title="Criar aqui dentro">${icone('mais')}</button>`}</div>`;
function arvore(id, nivel = 0, vistas = new Set()) {
  return filhas(id).filter(p => !vistas.has(p.id))
    .map(p => {
      vistas.add(p.id);
      const tem = filhas(p.id).length;
      return linhaLado(p, nivel, tem) + (tem && aberto(p.id) ? arvore(p.id, nivel + 1, vistas) : '');
    })
    .join('');
}
function pintarLado() {
  const el = $('#lista');
  const rol = el.scrollTop;
  const devolverFoco = guardarFoco(el);
  const fav = favoritos();
  const r = rotaAtual();
  $$('#lado nav a').forEach(a => a.classList.toggle('on', r.split('/')[0] === a.getAttribute('href').slice(1)));
  el.innerHTML = (fav.length ? ramoLista('fav', 'Favoritos', fav.map(n => linhaLado(n, 0)).join('')) : '')
    + ramoLista(
      'pag',
      'Páginas e quadros',
      (arvore('') || '<p class="vazio">Nada aqui ainda. Clique no + para criar.</p>')
      + '<div class="no raiz" data-id=""></div>',
      `<button class="mini" data-dentro="" aria-label="Nova página ou quadro" title="Nova página ou quadro">${icone('mais')}</button>`
    )
    + ramoLista(
      'fic',
      'Fichas',
      categoriasPrincipais().map(id => categoriaNaLista(id)).join('')
      + visoes()
        .map(v =>
          `<div class="no${r === 'visao/' + v.id ? ' on' : ''}" style="--n:0"><span class="dobra"></span><a href="#visao/${esc(v.id)}">${icone('tabela')}<span>${esc(v.nome)}</span></a><button class="mini" data-visao="${esc(v.id)}" aria-label="Opções de ${esc(v.nome)}">${icone('pontos')}</button></div>`)
        .join(''),
      `<button class="mini" data-acao="novaCategoria" title="Nova categoria" aria-label="Nova categoria">${icone('mais')}</button><a class="mini" href="#fichas" title="Ver todas em tabela" aria-label="Ver todas as fichas">${icone('tabela')}</a>`,
      notas().length || ''
    );
  el.scrollTop = rol;
  devolverFoco();
  $('#n-lixo').textContent = guardados.lixo.size || '';
  $('#mesa').setAttribute('aria-pressed', telaSalva.mesa);
  document.body.classList.toggle('mesa', telaSalva.mesa);
}
const menuCriar = (onde, pai) =>
  menu(
    onde,
    [
      { t: 'Página', i: glifo('pagina'), d: 'texto livre ou pasta', f: () => abrirNovo('paginas', { pai }) },
      {
        t: 'Quadro',
        i: glifo('quadro'),
        d: 'cartões e ligações',
        f: () => abrirNovo('quadros', { pai, titulo: 'Quadro novo' })
      },
      {
        t: 'Ficha',
        i: glifo('personagem'),
        f: () =>
          menuDeCategorias(onde, tipo => abrirNovo('notas', { tipo, pai, titulo: 'Ficha nova' }), { titulo: 'Ficha de quê?' })
      },
      { sep: 1, t: 'A partir de um modelo' },
      ...modelos()
        .map(m => ({
          t: m.t,
          i: icone('modelo'),
          f: () => abrirNovo('paginas', { ...m.f(), pai })
        }))
    ]
  );
let novoAberto = '';
function abrirNovo(col, d) {
  const id = criar(col, { ...d, titulo: d.titulo ? nomeLivre(d.titulo) : 'Sem título' });
  if (d.pai) {
    abrirFechar(d.pai, true);
  }
  novoAberto = id;
  location.hash = id;
  return id;
}

// ---------- modelos ----------
const proxima = p =>
  paginas()
    .reduce((m, x) => Math.max(m, +(x.titulo.match(new RegExp('^' + p + ' (\\d+)', 'i'))?.[1] || 0)), 0)
  + 1;
const MODELOS = [
  {
    t: 'Sessão',
    f: () => ({
      titulo: 'Sessão ' + proxima('Sessão'),
      tags: ['sessão'],
      corpo: `*${dataHoje()}*\n\n> [!voz] Abertura\n> \n\n## Cenas prováveis\n\n- [ ] \n\n> [!segredo] Segredos e pistas\n> \n\n## Quem aparece\n\n- \n\n## O que aconteceu\n\n- \n\n## Recompensas\n\n- \n\n## Para a próxima\n\n- [ ] `
    })
  },
  {
    t: 'Ideia de história',
    f: () => ({
      titulo: 'Ideia nova',
      tags: ['ideia'],
      corpo: '## A ideia em uma frase\n\n\n\n## O que está em jogo\n\n\n\n## Quem quer o quê\n\n| Quem | O que quer | O que esconde |\n|---|---|---|\n|  |  |  |\n\n## Perguntas em aberto\n\n- [ ] '
    })
  },
  {
    t: 'Missão',
    f: () => ({
      titulo: 'Missão nova',
      tags: ['missão'],
      corpo: '**Objetivo:** \n\n**Prazo:** Relógio de 6 partes\n\n## Obstáculos\n\n1. \n\n> [!segredo] Complicação\n> \n\n## Recompensa\n\n- '
    })
  },
  { t: 'Lista de tarefas', f: () => ({ titulo: 'Tarefas', corpo: '- [ ] ' }) }
];
const modelos = () =>
  [...MODELOS, ...paginas().filter(p => p.modelo)
    .map(p => ({
      t: p.titulo,
      f: () => ({
        titulo: p.titulo.replace(/^modelo:?\s*/i, '') || 'Sem título',
        corpo: p.corpo,
        tags: p.tags,
        props: p.props
      })
    }))];
const CORPO_FICHA = {
  personagem: '## Quem é\n\n\n\n## O que quer\n\n\n\n## Aspecto e Defeito\n\n\n\n> [!segredo]\n> ', lugar: '> [!voz] Primeira impressão\n> \n\n## O que tem aqui\n\n- \n\n## Perigos\n\n- \n\n> [!segredo]\n> ', criatura: '| Vitalidade | Defesa | RD | Ataque | Dano |\n|---|---|---|---|---|\n|  |  |  |  |  |\n\n## Como caça\n\n\n\n**Ponto fraco:** \n\n**Poder:** ',
  item: '**Encantamentos**\n\n- \n\n## De onde veio\n\n', grupo: '## O que querem\n\n\n\n## Quem manda\n\n- \n\n> [!segredo]\n> ', reino: '## Como é viver aqui\n\n\n\n## Quem manda\n\n- ', evento: '## O que aconteceu\n\n\n\n## Consequências\n\n- '
};

// ---------- início ----------
const tarefas = () =>
  todos().filter(n => !ehQuadro(n.id) && !n.modelo)
    .flatMap(n =>
      [['corpo', n.corpo], ['margem', telaSalva.mesa ? '' : margem(n.id)]].flatMap(([onde, t]) =>
        t.split('\n').map((l, ln) => ({ n, onde, ln, m: l.match(TAREFA) }))
          .filter(x => x.m && x.m[4].trim())));
const linhaTarefa = x =>
  `<div class="tarefa"><input type="checkbox" data-tarefa="${esc(x.n.id)}" data-onde="${x.onde}" data-linha="${x.ln}"${x.m[2] === ' ' ? '' : ' checked'} aria-label="${esc(x.m[4])}"><span${x.m[2] === ' ' ? '' : ' class="feito"'}>${inline(x.m[4])}</span></div>`;
function telaInicio() {
  const cs = todos().filter(n => !n.modelo);
  if (!pronto.notas) {
    return '<p class="vazio">Abrindo o códex…</p>';
  }
  if (!cs.length) {
    return telaBoasVindas();
  }
  const rec = cs.sort((a, b) => b.editado - a.editado).slice(0, 9);
  const fav = favoritos();
  const tar = tarefas().filter(x => x.m[2] === ' ');
  return `<div class="folha larga ini"><h1>Início</h1><form id="frapido" class="rapido">${icone('lapis')}<input id="rapido" autocomplete="off" placeholder="Anotar rápido: escreva e aperte Enter" aria-label="Anotar rápido"></form>
<div class="bar"><button data-criar="paginas">${glifo('pagina')}Página</button><button data-criar="quadros">${glifo('quadro')}Quadro</button><button data-criarficha>${glifo('personagem')}Ficha</button>${modelos().slice(0, 3).map((m, i) => `<button data-modelo="${i}">${icone('modelo')}${esc(m.t)}</button>`).join('')}</div>
${fav.length ? `<h2>Favoritos</h2><div class="favs">${fav.map(n => `<a href="#${esc(n.id)}" data-id="${esc(n.id)}">${glifoDe(n)}<span>${esc(n.titulo)}</span></a>`).join('')}</div>` : ''}
<div class="colunas"><section><h2>Continuar de onde parou</h2><ul class="folhas">${rec.map(n => `<li><a href="#${esc(n.id)}">${glifoDe(n)}<b>${esc(n.titulo)}</b><span>${esc(n.resumo || trecho(ehQuadro(n.id) ? plural(n.nodes.length, 'cartão', 'cartões') : n.corpo, 110)) || 'Vazia'}</span><small>${esc(quandoFoi(n.editado))}</small></a></li>`).join('')}</ul></section>
<section><h2>Tarefas abertas</h2>${tar.length ? tar.slice(0, 10).map(x => linhaTarefa(x).replace('</div>', ` <a class="det" href="#${esc(x.n.id)}">${esc(x.n.titulo)}</a></div>`)).join('') + (tar.length > 10 ? `<p><a href="#tarefas">Ver as ${tar.length}</a></p>` : '') : '<p class="vazio">Nenhuma. Escreva <code>[]</code> e um espaço em qualquer página para criar uma.</p>'}</section></div></div>`;
}
let verFeitas = false;
function telaTarefas() {
  const l = tarefas().filter(x => verFeitas || x.m[2] === ' ');
  const por = new Map();
  for (const x of l) {
    por.has(x.n) ? por.get(x.n).push(x) : por.set(x.n, [x]);
  }
  return `<div class="folha"><h1>Tarefas</h1><p class="det">Todas as caixinhas das suas páginas e fichas, juntas.</p><label class="chk"><input type="checkbox" id="verfeitas"${verFeitas ? ' checked' : ''}> Mostrar as feitas</label>${[...por].map(([n, t]) => `<h3 class="gt">${glifoDe(n)}${linkNota(n)}</h3>${t.map(linhaTarefa).join('')}`).join('') || '<p class="vazio">Nada para fazer. Escreva <code>[]</code> e um espaço em qualquer página para criar uma tarefa.</p>'}</div>`;
}
async function anotarRapido(v) {
  const nome = 'Anotações rápidas';
  const p = [...guardados.paginas.values()].find(x => x.titulo === nome);
  const l = `- ${v} *(${new Date().toLocaleDateString('pt-BR')})*`;
  if (p) {
    mudar(p.id, { corpo: l + '\n' + p.corpo }, true);
  } else criar('paginas', { titulo: nome, corpo: l, fixada: true });
  gravarTudo();
  render(true);
  $('#rapido')?.focus();
  aviso(`Guardado em “${nome}”.`);
}

// ---------- fichas: tabela, lista, galeria e kanban ----------
const JEITOS_DE_VER = { tabela: 'Tabela', lista: 'Lista', galeria: 'Galeria', kanban: 'Kanban' };
let visaoAtual = {
  tipo: '',
  ver: 'tabela',
  filtros: [],
  ordem: null, // null: a ordem de costume (ver ordemDe, em fichas.js)
  agrupar: '',
  busca: ''
};
let visaoAberta = '';
const CONDICOES = { e: 'é', nao: 'não é', tem: 'contém', cheio: 'está preenchido', vazio: 'está vazio' };
const camposDaVisao = v => v.tipo ? camposDe(v.tipo) : [];
const valorDe = (n, k) =>
  k === 'titulo'
    ? n.titulo
    : k === 'tipo'
      ? nomeTipo(n)
      : k === 'resumo'
        ? n.resumo || ''
        : k === 'tags'
          ? n.tags.join(', ')
          : k === 'editado' || k === 'criado'
            ? n[k]
            : k === 'lacos' ? lacosDe(n.id).length : n.props?.[k] ?? '';
function filtrar(v) {
  const q = semAcento(v.busca);
  const F = (v.filtros || []).map(f => ({
    ...f,
    a: semAcento(f.v),
    alvo: f.k === 'laco' && f.v ? porTitulo(f.v) : null
  }));
  const casa = (n, f) => {
    if (f.k === 'laco') {
      if (f.v && !f.alvo) {
        return f.op === 'nao';
      }
      const [k, dir] = (f.l || '').split('|');
      const L = LACOS[k];
      const tem = lacosDe(n.id)
        .some(x =>
          (!k || (x.l.tipo === k && (L.n === L.inv || (dir === 'ida' ? x.l.de : x.l.para) === n.id)))
          && (!f.alvo || x.outro.id === f.alvo.id));
      return f.op === 'nao' ? !tem : tem;
    }
    if (f.k === 'tags') {
      const t = n.tags.map(semAcento);
      return f.op === 'cheio'
        ? t.length
        : f.op === 'vazio'
          ? !t.length
          : !f.a
          || (f.op === 'nao'
            ? !t.includes(f.a)
            : f.op === 'tem' ? t.some(x => x.includes(f.a)) : t.includes(f.a));
    }
    const x = semAcento(valorDe(n, f.k));
    return f.op === 'cheio'
      ? !!x
      : f.op === 'vazio'
        ? !x
        : !f.a ? true : f.op === 'nao' ? x !== f.a : f.op === 'tem' ? x.includes(f.a) : x === f.a;
  };
  const o = ordemDe(v);
  const base = v.tipo === 'pagina'
    ? paginas().filter(p => !p.modelo)
    : v.tipo ? fichasDaCategoria(v.tipo) : notas();
  const sel = camposDaVisao(v).find(c => c.k === o.k && c.tipo === 'selecao');
  const achadas = base.filter(n =>
    (!q
      || semAcento([
        n.titulo,
        n.resumo,
        n.tags.join(' '),
        Object.values(n.props).join(' '),
        n.corpo
      ].join(' '))
        .includes(q))
    && F.every(f => casa(n, f)));
  if (o.k === 'minha') return naMinhaOrdem('fichas', achadas);
  return achadas.sort((a, b) => {
      let x = valorDe(a, o.k);
      let y = valorDe(b, o.k);
      if ((x === '') !== (y === '')) {
        return x === '' ? 1 : -1;
      }
      if (sel) {
        x = sel.ops.indexOf(x);
        y = sel.ops.indexOf(y);
      }
      return ((typeof x === 'number' && typeof y === 'number'
        ? x - y
        : String(x).localeCompare(String(y), 'pt', { numeric: true }))
        || porNome(a, b)) * o.d;
    });
}
const etiqueta = (v, c) =>
  v === '' || v == null
    ? ''
    : c?.tipo === 'sim'
      ? icone('certo')
      : c?.tipo === 'data'
        ? esc(new Date(v + 'T12:00').toLocaleDateString('pt-BR'))
        : c?.tipo === 'selecao' ? `<span class="et">${esc(v)}</span>` : esc(v);
// Sem escolha: por subcategoria, se houver; senão pelo primeiro campo de lista (Papel, Patente…).
function colunasAutomaticas(v) {
  if (v.tipo !== 'pagina' && (!v.tipo || categoriasDentroDe(v.tipo).length)) return 'tipo';
  const campoDeLista = camposDaVisao(v).find(c => c.tipo === 'selecao');
  return campoDeLista?.k || (v.tipo === 'pagina' ? '' : 'tipo');
}
const grupoDe = v =>
  v.agrupar
  || (v.ver === 'kanban' ? colunasAutomaticas(v) : '');
function desenharVisao(v, max = 1e9) {
  const l = filtrar(v);
  const C = camposDaVisao(v);
  const g = grupoDe(v);
  const cg = C.find(c => c.k === g);
  if (!l.length && v.ver !== 'kanban') {
    return `<p class="vazio">${v.filtros?.length || v.busca ? 'Nada com esses filtros. Tire um deles para ver mais.' : 'Nada por aqui ainda.'}</p>`;
  }
  const cab = n => `${figuraOuCaixinha(n)}<a href="#${esc(n.id)}">${esc(n.titulo)}</a>`;
  const props = n => C.map(c => etiqueta(n.props[c.k], c)).filter(Boolean).slice(0, 3).join(' ');
  const tab = L => {
    const o = ordemDe(v);
    const th = (k, t) =>
      `<th><button data-ord="${esc(k)}" aria-label="Ordenar por ${esc(t)}">${esc(t)}${o.k === k ? `<i class="${o.d < 0 ? 'vira' : ''}">${icone('seta-b')}</i>` : ''}</button></th>`;
    return `<div class="scroll"><table class="tv"><thead><tr>${th('titulo', 'Nome')}${v.tipo ? '' : th('tipo', 'Tipo')}${C.map(c => th(c.k, c.nome)).join('')}${v.tipo === 'pagina' ? '' : th('resumo', 'Resumo')}${th('tags', 'Tags')}${v.tipo ? th('editado', 'Editada') : th('lacos', 'Laços')}</tr></thead><tbody>${L.slice(0, max).map(n => `<tr data-id="${esc(n.id)}" draggable="true"><td class="tn">${cab(n)}<button class="mini" data-espia="${esc(n.id)}" title="Abrir ao lado" aria-label="Abrir ${esc(n.titulo)} ao lado">${icone('lado')}</button></td>${v.tipo ? '' : `<td>${esc(nomeTipo(n))}</td>`}${C.map(c => `<td><button class="cel" data-prop="${esc(c.k)}" data-de="${esc(n.id)}" aria-label="${esc(c.nome)} de ${esc(n.titulo)}">${etiqueta(n.props[c.k], c)}</button></td>`).join('')}${v.tipo === 'pagina' ? '' : `<td class="tr">${esc(n.resumo)}</td>`}<td class="tr">${esc(n.tags.join(', '))}</td><td>${v.tipo ? esc(quandoFoi(n.editado)) : lacosDe(n.id).length || ''}</td></tr>`).join('')}</tbody></table></div>`;
  };
  const lis = L =>
    `<ul class="lv">${L.slice(0, max).map(n => `<li data-id="${esc(n.id)}" draggable="true">${cab(n)}<span>${esc(n.resumo || trecho(n.corpo, 100))}</span>${props(n)}</li>`).join('')}</ul>`;
  const gal = L =>
    `<div class="gv">${L.slice(0, max).map(n => `<div class="gc" data-id="${esc(n.id)}" draggable="true">${n.imagem ? `<span class="gi">${imgTag(n.imagem)}</span>` : ''}<b>${cab(n)}</b><small>${esc(n.resumo || trecho(n.corpo, 80))}</small>${props(n) ? `<span class="gp">${props(n)}</span>` : ''}</div>`).join('')}</div>`;
  if (v.ver === 'kanban') {
    return desenharKanban({ ...v, maximo: max }, l, g, cg);
  }
  const um = { tabela: tab, lista: lis, galeria: gal }[v.ver] || tab;
  if (!g) {
    return um(l) + (l.length > max ? `<p class="det">E mais ${l.length - max}.</p>` : '');
  }
  const m = new Map();
  for (const n of l) {
    const k = String(valorDe(n, g)) || 'Sem valor';
    m.has(k) ? m.get(k).push(n) : m.set(k, [n]);
  }
  const ord = cg?.ops ? k => (cg.ops.indexOf(k) + 1) || 99 : () => 0;
  return [...m].sort((a, b) => ord(a[0]) - ord(b[0]) || a[0].localeCompare(b[0], 'pt'))
    .map(([k, L]) => `<h3 class="gt">${esc(k)} <small>${L.length}</small></h3>${um(L)}`)
    .join('');
}
// Lista vazia dentro de uma página: um botão cria a ficha já com o que a lista pede (por exemplo, Papel: Jogador).
function conviteParaCriar(categoria, filtros) {
  const valores = Object.fromEntries(filtros.filter(filtro => filtro.k !== 'tags').map(filtro => [filtro.k, filtro.v]));
  const tags = filtros.filter(filtro => filtro.k === 'tags').map(filtro => filtro.v);
  return `<p class="vazio">Nenhuma ficha aqui ainda.
    <button data-acao="criarFichaDaLista" data-categoria="${categoria}" data-ficha="${esc(JSON.stringify({ props: valores, tags }))}">
      ${icone('mais')}Criar a primeira</button></p>`;
}
registrarAcoes({
  criarFichaDaLista(botao) {
    abrirNovo('notas', { ...JSON.parse(botao.dataset.ficha), tipo: botao.dataset.categoria, titulo: 'Ficha nova' });
  }
});
function visaoEmbutida(linhas) {
  const c = {};
  for (const l of linhas) {
    const m = l.match(/^\s*([\wçã]+)\s*:\s*(.*?)\s*$/);
    if (m) {
      c[semAcento(m[1])] = m[2];
    }
  }
  const tipo = c.tipo === 'pagina' ? 'pagina' : acharCategoria(c.tipo);
  const acha = t =>
    camposDe(tipo).find(x => semAcento(x.nome) === semAcento(t) || x.k === t)?.k
    || (/^(tipo|tags)$/.test(t) ? t : '');
  const filtros = c.tag ? [{ k: 'tags', op: 'e', v: c.tag }] : [];
  for (const x of camposDe(tipo)) {
    const v = c[x.k] || c[semAcento(x.nome)];
    if (v) {
      filtros.push({ k: x.k, op: 'e', v });
    }
  }
  const visao = {
    tipo,
    ver: JEITOS_DE_VER[c.ver] ? c.ver : 'tabela',
    filtros,
    agrupar: c.agrupar ? acha(c.agrupar) : '',
    ordem: null,
    busca: ''
  };
  const listaVazia = tipo && tipo !== 'pagina' && visao.ver !== 'kanban' && !filtrar(visao).length;
  return `<div class="embutida">${listaVazia ? conviteParaCriar(tipo, filtros) : desenharVisao(visao, +c.limite || 30)}</div>`;
}
const OPCOES_LACO = Object.entries(LACOS)
  .flatMap(([k, v]) =>
    v.n === v.inv ? [[k + '|ida', v.n]] : [[k + '|ida', v.n], [k + '|volta', v.inv]]);
function telaFichas() {
  const v = visaoAtual;
  const C = camposDaVisao(v);
  const sv = visoes().find(x => x.id === visaoAberta);
  const op = (l, a) =>
    l.map(([k, t]) => `<option value="${esc(k)}"${k === a ? ' selected' : ''}>${esc(t)}</option>`).join('');
  const campos = [
    ['tags', 'Tags'],
    ...(v.tipo ? [] : [['tipo', 'Tipo']]),
    ...C.map(c => [c.k, c.nome]),
    ['resumo', 'Resumo'],
    ...(v.tipo === 'pagina' ? [] : [['laco', 'Laço']])
  ];
  return `<div class="folha toda fichas"><div class="fcab"><h1>${esc(sv?.nome || (v.tipo === 'pagina' ? 'Páginas' : v.tipo ? PLURAL[v.tipo] : 'Todas as fichas'))}</h1>${v.tipo && v.tipo !== 'pagina' && !sv ? `<button class="mini" data-acao="menuDaCategoria" data-categoria="${v.tipo}" title="Opções da categoria" aria-label="Opções da categoria">${icone('pontos')}</button>` : ''}<button data-acao="escolherFichas" aria-pressed="${fichasEscolhidas !== null}">${icone('certo')}Escolher várias</button><button data-guardavisao>${icone('estrela')}${sv ? 'Guardar mudanças' : 'Guardar visão'}</button>${v.tipo === 'pagina' || sv ? '' : `<button data-acao="novaCategoria" data-pai="${v.tipo}">${icone('kanban')}Nova categoria</button>`}<button class="pri" data-novada>${icone('mais')}${v.tipo === 'pagina' ? 'Nova página' : 'Nova ficha'}</button></div>
<div class="vb"><span class="seg" role="group" aria-label="Jeito de ver">${Object.entries(JEITOS_DE_VER).map(([k, t]) => `<button data-ver="${k}" aria-pressed="${v.ver === k}">${icone(k)}<span>${t}</span></button>`).join('')}</span>
<select id="vtipo" aria-label="O que mostrar">${op([['', 'Todas as fichas'], ...categoriasPrincipais().flatMap(ramoDaCategoria).map(opcaoDeCategoria), ['pagina', 'Páginas']], v.tipo)}</select>
<select id="vagrupar" aria-label="Agrupar">${op([['', v.ver === 'kanban' ? 'Colunas: auto' : 'Sem agrupar'], ...(v.tipo === 'pagina' ? [] : [['tipo', 'Por categoria']]), ...C.filter(c => c.tipo !== 'data').map(c => [c.k, 'Por ' + c.nome.toLowerCase()])], v.agrupar)}</select>
${escolhaDeOrdem(v)}
<button data-mf>${icone('filtro')}Filtrar</button><input id="vbusca" type="search" placeholder="Procurar aqui" aria-label="Procurar aqui" value="${esc(v.busca)}"></div>
${(v.filtros || []).map((f, i) => `<div class="filtro" data-i="${i}"><select data-f="k" aria-label="Campo">${op(campos, f.k)}</select>${f.k === 'laco' ? `<select data-f="op" aria-label="Condição">${op([['e', 'tem'], ['nao', 'não tem']], f.op)}</select><select data-f="l" aria-label="Laço">${op([['', 'qualquer laço'], ...OPCOES_LACO], f.l || '')}</select><input data-f="v" list="titulos" placeholder="com quem (vazio: qualquer)" aria-label="Com quem" value="${esc(f.v || '')}">` : `<select data-f="op" aria-label="Condição">${op(Object.entries(CONDICOES), f.op)}</select>${/cheio|vazio/.test(f.op) ? '' : `<input data-f="v" list="dl-${i}" placeholder="valor" aria-label="Valor" value="${esc(f.v || '')}"><datalist id="dl-${i}">${(f.k === 'tags' ? todasTags() : f.k === 'tipo' ? Object.values(TIPOS) : C.find(c => c.k === f.k)?.ops || []).map(x => `<option value="${esc(x)}">`).join('')}</datalist>`}`}<button class="mini" data-tiraf aria-label="Tirar filtro">${icone('x')}</button></div>`).join('')}
<datalist id="titulos">${notas().map(n => `<option value="${esc(n.titulo)}">`).join('')}</datalist>${v.tipo && v.tipo !== 'pagina' && !sv ? faixaDeSubcategorias(v.tipo) : ''}${barraDeFichasEscolhidas()}<div id="vres">${desenharVisao(v)}</div></div>`;
}

// ---------- campos editáveis ----------
function editarProp(id, k, onde, depois) {
  const n = item(id);
  const c = camposDe(tipoItem(n)).find(x => x.k === k);
  if (!n || !c) {
    return;
  }
  const v = n.props[k] ?? '';
  const poe = x => {
    mudarProp(id, k, x);
    depois?.();
  };
  if (c.tipo === 'sim') return poe(!v);
  if (c.tipo === 'selecao') {
    return menu(onde, q => {
      const l = c.ops.filter(o => semAcento(o).includes(semAcento(q)))
        .map(o => ({ t: o, on: o === v, f: () => poe(o) }));
      if (q && !c.ops.some(o => semAcento(o) === semAcento(q))) {
        l.push({
          t: `Criar “${q}”`,
          i: icone('mais'),
          f: () => {
            guardarCampos(tipoItem(n), camposDe(tipoItem(n)).map(x => x.k === k ? { ...x, ops: [...x.ops, q] } : x));
            poe(q);
          }
        });
      }
      if (v && !q) {
        l.push({ t: 'Limpar', i: icone('x'), f: () => poe('') });
      }
      return l;
    }, { busca: c.nome });
  }
  const i = document.createElement('input');
  i.type = { numero: 'number', data: 'date' }[c.tipo] || 'text';
  i.value = v;
  i.className = 'pi';
  i.setAttribute('aria-label', c.nome);
  let foi = false;
  const fim = g => {
    if (foi) {
      return;
    }
    foi = true;
    if (g) {
      poe(i.value === '' ? '' : c.tipo === 'numero' ? +i.value : i.value.trim());
    } else depois?.();
  };
  onde.replaceChildren(i);
  i.focus();
  i.onclick = e => e.stopPropagation();
  i.onblur = () => fim(true);
  i.onkeydown = e => {
    e.stopPropagation();
    if (e.key === 'Enter') {
      e.preventDefault();
      fim(true);
    }
    if (e.key === 'Escape') {
      fim(false);
    }
  };
}
function propsHTML(n) {
  const t = tipoItem(n);
  const C = camposDe(t);
  return `<div class="props"><div class="pp"><span class="pk">${icone('etiqueta')}Tags</span><span class="pv tags">${n.tags.map(x => `<span class="tag"><a href="#fichas" data-tag="${esc(x)}">${esc(x)}</a><button data-tiratag="${esc(x)}" aria-label="Tirar a tag ${esc(x)}">${icone('x')}</button></span>`).join('')}<button class="mini" data-maistag aria-label="Colocar tag" title="Colocar tag">${n.tags.length ? icone('mais') : 'Colocar tag'}</button></span></div>
${C.map(c => `<div class="pp"><button class="pk" data-campo="${esc(c.k)}" title="Mudar este campo">${icone({ selecao: 'lista', numero: 'numero', data: 'data', sim: 'certo' }[c.tipo] || 'texto')}${esc(c.nome)}</button><button class="pv" data-prop="${esc(c.k)}" data-de="${esc(n.id)}">${etiqueta(n.props[c.k], c) || '<span class="oco">Vazio</span>'}</button></div>`).join('')}<button class="mini pmais" data-novocampo>${icone('mais')}Campo novo para ${t === 'pagina' ? 'todas as páginas' : esc(PLURAL[donoDosCampos(tipoDe(t))].toLowerCase())}</button></div>`;
}
const TIPOS_CAMPO = {
  texto: 'Texto',
  selecao: 'Escolha de uma lista',
  numero: 'Número',
  data: 'Data',
  sim: 'Sim ou não'
};
const novoCampo = (t, onde, f) =>
  menu(
    onde,
    q =>
      q
        ? Object.entries(TIPOS_CAMPO)
          .map(([k, n]) => ({
            t: n,
            f: () => {
              const L = camposDe(t);
              let c = semAcento(q).replace(/[^a-z0-9]+/g, '_') || 'campo';
              if (L.some(x => x.nome === q)) {
                aviso('Já existe um campo com esse nome.');
                return;
              }
              while (L.some(x => x.k === c)) {
                c += '_';
              }
              guardarCampos(t, [...L, { k: c, nome: q, tipo: k, ...(k === 'selecao' ? { ops: [] } : {}) }]);
              f();
            }
          }))
        : [{ sep: 1, t: 'Escreva o nome e escolha o tipo' }],
    { busca: 'Nome do campo' }
  );
function menuCampo(t, k, onde, f) {
  const L = camposDe(t), i = L.findIndex(c => c.k === k), c = L[i], poe = l => {
    guardarCampos(t, l);
    f();
  };
  menu(
    onde,
    q =>
      [
        q !== c.nome && q
        && {
          t: `Mudar o nome para “${q}”`,
          i: icone('lapis'),
          f: () => poe(L.map(x => x === c ? { ...c, nome: q } : x))
        },
        c.tipo === 'selecao'
        && {
          t: 'Tirar uma opção da lista',
          i: icone('lista'),
          f: () =>
            menu(
              onde,
              c.ops.map(o => ({ t: o, i: icone('x'), f: () => poe(L.map(x => x === c ? { ...c, ops: c.ops.filter(y => y !== o) } : x)) })),
              { tit: 'Tirar qual?' }
            )
        },
        i > 0
        && {
          t: 'Subir',
          i: icone('cima'),
          f: () => {
            const l = [...L];
            [l[i - 1], l[i]] = [l[i], l[i - 1]];
            poe(l);
          }
        },
        i < L.length - 1
        && {
          t: 'Descer',
          i: icone('baixo'),
          f: () => {
            const l = [...L];
            [l[i + 1], l[i]] = [l[i], l[i + 1]];
            poe(l);
          }
        },
        {
          t: 'Tirar este campo',
          d: 'os valores ficam guardados',
          i: icone('lixo'),
          perigo: true,
          f: () => poe(L.filter(x => x !== c))
        }
      ].filter(Boolean),
    { busca: 'Nome do campo', valor: c.nome }
  );
}

// ---------- uma ficha ou página ----------
function telaItem(el, id, ladinho) {
  const n = item(id);
  const F = guardados.notas.has(id);
  el.innerHTML = `<article class="folha${n.larga ? ' larga' : ''}" data-item="${esc(id)}">${F ? `<div class="cab-ficha"><button class="retrato${n.imagem ? '' : ' sem'}" data-retrato title="${n.imagem ? 'Trocar a imagem' : 'Colocar uma imagem'}" aria-label="Imagem da ficha">${n.imagem ? imgTag(n.imagem) : glifoDe(n)}</button><div>` : ''}
<button class="chip" ${F ? 'data-tipo title="Mudar o tipo"' : 'disabled'}>${glifoDe(n)}${esc(nomeTipo(n))}${n.secreta ? ' secreta' : ''}${n.modelo ? ' modelo' : ''}</button><textarea class="titulo" rows="1" maxlength="200" aria-label="Nome">${n.titulo === 'Sem título' ? '' : esc(n.titulo)}</textarea>${F ? `<textarea class="resumo" rows="1" maxlength="300" placeholder="Resumo em uma linha" aria-label="Resumo">${esc(n.resumo)}</textarea></div></div>` : ''}
<div class="onde-props">${propsHTML(n)}</div><div class="onde-ed"></div>${F ? `<section class="margem"><h2>${icone('olho')}Minhas anotações</h2><p class="det">Só suas: carregar uma cópia do mundo não mexe aqui, e somem no modo mesa.</p><div class="onde-mg"></div></section>` : ''}
${filhas(id).length ? `<section class="dentro"><h2>Aqui dentro</h2>${filhas(id).map(x => `<a href="#${esc(x.id)}">${glifoDe(x)}<span>${esc(x.titulo)}</span></a>`).join('')}</section>` : ''}</article>`;
  const ti = $('.titulo', el);
  ti.placeholder = 'Sem título';
  altura(ti);
  if (F) altura($('.resumo', el));
  const e = new Editor($('.onde-ed', el), {
    valor: n.corpo,
    dono: id,
    dica: 'Escreva aqui, ou digite / para escolher um bloco',
    guardar: t => mudar(id, { corpo: t }, true)
  });
  if (F) {
    new Editor($('.onde-mg', el), {
      valor: margem(id),
      dono: id,
      dica: 'Ideias, segredos, o que mudou na sua mesa',
      guardar: t => mudarMargem(id, t)
    });
  }
  if (!n.corpo.trim() && (F ? modeloDaCategoria(n.tipo) : true)) {
    const d = document.createElement('div');
    d.className = 'sugere';
    d.innerHTML = F
      ? `<button class="mini" data-corpo>${icone('modelo')}Começar com um modelo pronto</button>`
      : MODELOS.map((m, i) => `<button class="mini" data-usar="${i}">${icone('modelo')}${m.t}</button>`)
        .join('');
    $('.onde-ed', el).after(d);
  }
  if (novoAberto === id && !ladinho) {
    novoAberto = '';
    ti.focus();
    ti.select();
  }
  return e;
}

// ---------- painel da direita: laços, menções, sumário e o grafo de perto ----------
let grafinho = null;
function pintarPainel() {
  const el = $('#painel');
  const id = rotaAtual();
  const n = item(id);
  const mostra = telaSalva.painel && !!n && !ehQuadro(id);
  document.body.classList.toggle('com-painel', mostra);
  grafinho?.fim();
  grafinho = null;
  if (!mostra) {
    el.innerHTML = '';
    return;
  }
  if (el.contains(document.activeElement) && document.activeElement.matches('input,select')) {
    return;
  }
  const F = guardados.notas.has(id);
  const ls = F ? lacosDe(id) : [];
  const tits = titulosDe(n.corpo);
  const cit = citam(n.titulo, id);
  const ja = new Set(cit.map(x => x.id));
  const re = n.titulo.length > 3 && n.titulo !== 'Sem título'
    ? new RegExp(`(^|[^\\p{L}\\p{N}\\[|])(${escaparRegex(n.titulo)})(?![\\p{L}\\p{N}\\]|])`, 'iu')
    : null;
  const solta = re
    ? todos().filter(x => x.id !== id && !ehQuadro(x.id) && !ja.has(x.id) && re.test(x.corpo)).slice(0, 12)
    : [];
  const perto = new Set([id, ...ls.map(x => x.outro.id), ...cit.map(x => x.id)]);
  for (const m of textoDe(n).matchAll(/\[\[([^\]|\n]+)/g)) {
    const x = alvoDe(m[1]);
    if (x) {
      perto.add(x.id);
    }
  }
  const grupo = (t, l) =>
    l.length
      ? `<h3>${t}</h3>${l.map(x => `<div class="lc"><span class="rt">${esc(x.rot)}</span><a href="#${esc(x.outro.id)}">${glifo(x.outro.tipo)}<span>${esc(x.outro.titulo)}</span></a>${x.l.detalhe || x.l.quando ? `<small>${esc([x.l.detalhe, x.l.quando].filter(Boolean).join(', '))}</small>` : ''}<button class="mini" data-dl="${esc(x.l.id)}" aria-label="Tirar o laço com ${esc(x.outro.titulo)}">${icone('x')}</button></div>`).join('')}`
      : '';
  const pal = semMarcas(n.corpo).split(' ').filter(Boolean).length;
  el.innerHTML = `${F ? `<section><div class="pt-t"><h2>Laços</h2><button class="mini" data-novolaco>${icone('mais')}Novo</button></div>${grupo('Faz parte de', ls.filter(x => x.c === 'afi')) + grupo('Relações', ls.filter(x => x.c === 'rel')) || '<p class="vazio">Diga quem é aliado, onde vive, a que grupo pertence.</p>'}<div id="lacoform"></div></section>` : ''}
${tits.length > 1 ? `<section><h2>Nesta página</h2>${tits.map(x => `<button class="tit" data-ir="${x.i}" style="--n:${x.n - 1}">${esc(x.t)}</button>`).join('')}</section>` : ''}
${perto.size > 1 ? `<section><div class="pt-t"><h2>De perto</h2>${F ? `<button class="mini" data-fazerquadro>${icone('teia')}Virar quadro</button>` : ''}</div><div class="grafinho"></div></section>` : ''}
<section><h2>Mencionada em</h2>${cit.map(x => `<a class="lk" href="#${esc(x.id)}">${glifoDe(x)}<span>${esc(x.titulo)}</span></a>`).join('') || '<p class="vazio">Ninguém aponta para cá ainda.</p>'}${solta.length ? `<h3>Citam o nome, sem link</h3>${solta.map(x => `<div class="lc"><a href="#${esc(x.id)}">${glifoDe(x)}<span>${esc(x.titulo)}</span></a><button class="mini" data-ligar="${esc(x.id)}">Ligar</button></div>`).join('')}` : ''}</section>
<p class="det">${plural(pal, 'palavra', 'palavras')}${n.editado ? `, editada em ${esc(quandoFoi(n.editado))}` : ''}</p>`;
  const g = $('.grafinho', el);
  if (g) grafinho = criarGrafo(g, { centro: id, so: perto });
}
const ligarSoltos = (de, titulo) => {
  const x = item(de);
  const re = new RegExp(`(^|[^\\p{L}\\p{N}\\[|])(${escaparRegex(titulo)})(?![\\p{L}\\p{N}\\]|])`, 'iu');
  if (x) {
    mudar(
      de,
      { corpo: x.corpo.replace(re, (m, a, b) => a + (b === titulo ? `[[${titulo}]]` : `[[${titulo}|${b}]]`)) },
      true
    );
  }
};
function formLaco() {
  const id = rotaAtual();
  const b = $('#lacoform');
  b.innerHTML = `<form id="flaco"><label>Esta ficha<select id="lt">${OPCOES_LACO.map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select></label><button type="button" class="escolhe" id="la">Escolher a ficha</button><div class="duas"><input id="ld" placeholder="Detalhe (opcional)" aria-label="Detalhe"><input id="lq" placeholder="Quando (opcional)" aria-label="Quando"></div><div class="bar"><button class="pri" disabled>Criar laço</button><button type="button" id="lfecha">Cancelar</button></div></form>`;
  let alvo = '';
  const f = $('#flaco');
  const ok = n => {
    alvo = n.id;
    $('#la').innerHTML = glifoDe(n) + esc(n.titulo);
    $('.pri', f).disabled = false;
    $('.pri', f).focus();
  };
  $('#la').onclick = e =>
    menuCoisas(
      e.currentTarget,
      ok,
      {
        so: n => guardados.notas.has(n.id) && n.id !== id,
        busca: 'Com quem ou o quê',
        criar: q =>
          [{
            t: `Criar a ficha “${q}”`,
            i: icone('mais'),
            f: () =>
              ok(item(criar('notas', {
                titulo: q,
                tipo: LACOS[$('#lt').value.split('|')[0]].alvo || 'personagem'
              })))
          }]
      }
    );
  f.onsubmit = e => {
    e.preventDefault();
    e.stopPropagation();
    const [k, d] = $('#lt').value.split('|');
    if (alvo
      && criarLaco(...(d === 'ida' ? [id, alvo] : [alvo, id]), k, $('#ld').value.trim(), $('#lq').value.trim())) {
      document.activeElement?.blur();
      pintarPainel();
    }
  };
  $('#lfecha').onclick = () => {
    b.innerHTML = '';
  };
  $('#lt').focus();
}

// ---------- lixeira, cópia e ajustes ----------
function telaLixeira() {
  const l = [...guardados.lixo.values()].sort((a, b) => b.quando - a.quando);
  return `<div class="folha"><h1>Lixeira</h1><p class="det">O que você jogou fora fica aqui até você esvaziar.</p>${l.length ? `<div class="bar"><button data-esvaziar>${icone('lixo')}Esvaziar</button></div><ul class="lv">${l.map(x => `<li>${glifo(x.col === 'paginas' ? 'pagina' : x.col === 'quadros' ? 'quadro' : tipoDe(x.doc?.tipo))}<b>${esc(x.doc?.titulo)}</b><span>${esc(quandoFoi(x.quando))}</span><button data-volta="${esc(x.id)}">Trazer de volta</button><button class="mini" data-some="${esc(x.id)}">Apagar de vez</button></li>`).join('')}</ul>` : '<p class="vazio">Vazia.</p>'}</div>`;
}
function telaCopia() {
  return `<div class="folha"><h1>Cópia de segurança</h1><p>${local ? 'O códex fica salvo <b>só neste navegador</b>. Se você limpar os dados dele ou trocar de aparelho, é esta cópia que traz tudo de volta.' : 'O códex fica salvo na sua conta do Claude. As imagens ficam só neste navegador.'}</p>
<h2>Guardar</h2><p class="det">${plural(guardados.notas.size, 'ficha', 'fichas')}, ${plural(guardados.paginas.size, 'página', 'páginas')}, ${plural(guardados.quadros.size, 'quadro', 'quadros')} e ${plural(guardados.lacos.size, 'laço', 'laços')}, com as imagens.</p><div class="bar"><button class="pri" id="bbaixar">${icone('baixa')}Baixar a cópia</button><button id="bcopiar">Copiar como texto</button><span class="det" id="bmsg" role="status"></span></div>
<h2>Carregar</h2><p class="det">Nada se repete: o que tem o mesmo código é atualizado, e o que você editou aqui depois fica como está.</p><div class="bar"><label class="btn">${icone('sobe')}Escolher o arquivo<input id="barq" type="file" accept=".json,application/json"></label></div><details><summary>Ou colar o texto</summary><textarea id="bin" spellcheck="false" aria-label="Texto da cópia"></textarea></details><p id="bprev" role="status"></p><div class="bar"><button class="pri" id="bimport" disabled>Carregar no códex</button></div>
<h2>Trazer do Obsidian</h2><p class="det">Escolha notas <code>.md</code> e quadros <code>.canvas</code>. As notas viram páginas, e os links [[ ]] continuam funcionando.</p><div class="bar"><label class="btn">${icone('sobe')}Escolher notas e quadros<input id="bobs" type="file" multiple accept=".md,.canvas"></label></div>
${local ? `<h2>O mundo de Shadow Slave</h2><p class="det">Traz ou atualiza as 88 fichas da novel. As suas edições e anotações ficam. Tem spoiler.</p><div class="bar"><button data-comecar="mundo">Carregar o mundo</button></div>` : ''}</div>`;
}
const ATALHOS = [
  ['Ctrl+K', 'procurar, abrir e criar qualquer coisa'],
  ['Ctrl+Alt+N', 'página nova'],
  ['Ctrl+\\', 'mostrar ou esconder a lista'],
  ['Ctrl+Alt+P', 'mostrar ou esconder o painel'],
  ['Ctrl e clique num link', 'abrir em outra aba'],
  ['Shift e clique num link', 'abrir ao lado'],
  ['/', 'escolher um bloco'],
  ['[[ ou @', 'ligar a uma ficha ou página'],
  ['Arrastar', 'mudar a ordem de cartões, colunas, favoritos, páginas, categorias e abas'],
  ['Alt+↑ e Alt+↓', 'subir ou descer o bloco, o cartão ou a linha da lista'],
  ['Botão direito', 'as opções de um cartão, de uma linha, de uma categoria ou de uma aba'],
  ['Ctrl+D', 'duplicar o bloco'],
  ['Ctrl+Enter', 'marcar a tarefa'],
  ['Esc', 'selecionar o bloco inteiro'],
  ['Ctrl+Z e Ctrl+Y', 'desfazer e refazer no texto; fora dele, Ctrl+Z desfaz a última mudança de lugar']
];
const telaAjustes = () =>
  `<div class="folha"><h1>Ajustes</h1><h2>Aparência</h2><span class="seg" role="group" aria-label="Tema">${[['', 'Como o aparelho'], ['light', 'Claro'], ['dark', 'Escuro']].map(([k, t]) => `<button data-tema="${k}" aria-pressed="${telaSalva.tema === k}">${t}</button>`).join('')}</span><h2>Modo mesa</h2><p>Para mostrar a tela aos jogadores: esconde os blocos “Segredo do mestre”, as suas anotações nas fichas e tudo que você marcou como secreto. Liga e desliga no olho, embaixo da lista. Não é uma senha: quem mexer no seu navegador consegue ver.</p><h2>Atalhos</h2><table class="atalhos">${ATALHOS.map(([a, b]) => `<tr><td>${esc(a)}</td><td>${b}</td></tr>`).join('')}</table></div>`;
const telaGrafo = () => {
  const c = {};
  for (const n of todos()) {
    const t = guardados.notas.has(n.id) ? tipoDe(n.tipo) : tipoItem(n);
    c[t] = (c[t] || 0) + 1;
  }
  return `<div class="gtop"><div class="chave" role="group" aria-label="Destacar">${[...Object.keys(TIPOS), 'pagina', 'quadro'].filter(t => c[t]).map(t => `<button data-k="${t}" aria-pressed="false">${glifo(t)}${esc(PLURAL[t]) || (t === 'pagina' ? 'Páginas' : 'Quadros')} <small>${c[t]}</small></button>`).join('')}</div><input id="gbusca" type="search" placeholder="Destacar pelo nome" aria-label="Destacar pelo nome"></div><div id="gfig"></div>`;
};

// ---------- primeira vez ----------
const GUIA = `Este é o seu códex. Dá para clicar em qualquer texto e escrever: tudo se salva sozinho.\n\n## Em cinco minutos\n\n- [ ] Clique nesta linha e mude o texto\n- [ ] Numa linha vazia, digite / e escolha um bloco\n- [ ] Digite [[ e escolha uma ficha para ligar\n- [ ] Passe o mouse à esquerda de um bloco e arraste pela alça\n- [ ] Aperte Ctrl+K e procure qualquer coisa\n- [ ] Arraste uma página para dentro de outra na lista ao lado\n\n> [!ideia] Página também é pasta\n> Tudo pode ficar dentro de tudo: sessões dentro da campanha, fichas dentro de uma sessão, quadros onde fizer sentido.\n\n> [!segredo] Só o mestre vê\n> Blocos como este somem no modo mesa, o olho embaixo da lista.\n\n## Personagens da mesa\n\n\`\`\`fichas\ntipo: personagem\npapel: Jogador\nver: tabela\n\`\`\``;
function pastas() {
  if ([...guardados.paginas.values()].some(p => p.titulo === 'Comece aqui')) {
    return;
  }
  const g = criar('paginas', { titulo: 'Comece aqui', corpo: GUIA, fixada: true });
  const c = criar('paginas', {
    titulo: nomeLivre('Campanha'),
    corpo: 'O que é esta campanha, em poucas linhas.'
  });
  criar(
    'paginas',
    { titulo: nomeLivre('Sessões'), pai: c, caderno: true, corpo: 'Crie cada sessão aqui dentro, com o modelo Sessão.' }
  );
  criar('paginas', { titulo: nomeLivre('Ideias'), pai: c });
  criar('paginas', { titulo: nomeLivre('Segredos do mestre'), pai: c, secreta: true });
  criar(
    'quadros',
    {
      titulo: nomeLivre('Teia da campanha'),
      pai: c,
      nodes: [
        { id: 'g1', type: 'group', label: 'Primeiro arco', x: -40, y: -60, width: 720, height: 300 },
        {
          id: 'a',
          type: 'text',
          text: '**O começo**\nOs personagens chegam à Academia.',
          x: 0,
          y: 0,
          width: 280,
          height: 120,
          color: '1'
        },
        {
          id: 'b',
          type: 'text',
          text: '**O problema**\nO que dá errado?',
          x: 380,
          y: 0,
          width: 260,
          height: 120
        },
        { id: 'c', type: 'file', file: g, x: 0, y: 300, width: 300, height: 200 }
      ],
      edges: [{ id: 'e1', fromNode: 'a', fromSide: 'right', toNode: 'b', toSide: 'left', label: 'leva a' }]
    }
  );
  telaSalva.abertos.push(c);
  guardarTela();
  return g;
}
async function comecar(q) {
  if (q === 'mundo') {
    let t;
    aviso('Carregando o mundo…');
    try {
      const r = await fetch('mundo-shadow-slave.json');
      if (!r.ok) {
        throw 0;
      }
      t = await r.text();
    } catch (e) {
      aviso('Não consegui baixar o mundo daqui. Escolha o arquivo mundo-shadow-slave.json nesta tela.');
      location.hash = 'copia';
      return;
    }
    const r = lerBackup(t);
    if (r.erro) {
      aviso(r.erro);
      return;
    }
    if (!await importar(r.plano)) {
      return;
    }
  }
  const g = pastas();
  gravarTudo();
  if (g) location.hash = g; else render(true);
}
