// Quadros: espaço livre com cartões, grupos e ligações, no formato aberto JSON Canvas (o mesmo do Canvas do Obsidian).
// Em type "file", o campo file guarda o id da ficha/página, ou "img:…"/endereço de uma imagem. Na exportação vira nome de arquivo.
'use strict';
const GRADE = 20;
const CORES = ['', '1', '2', '3', '4', '5', '6'];
const NOMES_COR = ['Sem cor', 'Vermelho', 'Laranja', 'Amarelo', 'Verde', 'Azul', 'Roxo'];
const ehImg = f => /^(img:|https?:)/.test(f || '');
const corCss = c => /^[1-6]$/.test(c || '') ? `var(--c${c})` : c || '';
const VET = { top: [0, -1], right: [1, 0], bottom: [0, 1], left: [-1, 0] };
const pontoLado = (n, s) => ({
  x: n.x + n.width * (s === 'left' ? 0 : s === 'right' ? 1 : .5),
  y: n.y + n.height * (s === 'top' ? 0 : s === 'bottom' ? 1 : .5),
  v: VET[s]
});
function ladosAuto(a, b) {
  const dx = b.x + b.width / 2 - a.x - a.width / 2;
  const dy = b.y + b.height / 2 - a.y - a.height / 2;
  return Math.abs(dx) / (a.width + b.width) > Math.abs(dy) / (a.height + b.height)
    ? (dx > 0 ? ['right', 'left'] : ['left', 'right'])
    : (dy > 0 ? ['bottom', 'top'] : ['top', 'bottom']);
}
let cartoesCopiados = null; // cartões copiados, valem de um quadro para outro

class Quadro {
  constructor(el, id) {
    const q = guardados.quadros.get(id);
    Object.assign(
      this,
      {
        el,
        id,
        cartoes: copiaDe(q.nodes),
        ligacoes: copiaDe(q.edges),
        escolhidos: new Set(),
        historico: [],
        passo: -1,
        elementos: new Map(),
        dedos: new Map(),
        espaco: false
      }
    );
    el._qd = this;
    this.vista = telaSalva.cams[id] || null;
    this.ouvintes = new AbortController();
    this.historico = [this.foto()];
    this.passo = 0;
    el.classList.add('qd');
    el.innerHTML = `<div class="q-mundo"><div class="q-grupos"></div><svg class="q-fios" aria-hidden="true"></svg><div class="q-nos"></div><div class="q-rots"></div></div><div class="q-laco" hidden></div><p class="q-vazio">Dê dois cliques em qualquer lugar para escrever um cartão,<br>ou arraste uma ficha da lista ao lado para cá.</p>
<div class="q-acoes" role="toolbar" aria-label="Seleção" hidden></div>
<div class="q-barra" role="toolbar" aria-label="Quadro">${[['texto', 'Cartão de texto', 'texto'], ['ficha', 'Ficha ou página', 'ficha'], ['imagem', 'Imagem', 'imagem'], ['link', 'Endereço da internet', 'elo'], ['grupo', 'Grupo', 'grupo']].map(([k, t, i]) => `<button data-q="${k}" title="${t}">${icone(i)}<span>${t.split(' ')[0] === 'Cartão' ? 'Texto' : t.split(' ')[0]}</span></button>`).join('')}</div>
<div class="q-zoom" role="toolbar" aria-label="Zoom"><button data-q="desfaz" title="Desfazer (Ctrl+Z)" aria-label="Desfazer">${icone('desfaz')}</button><button data-q="refaz" title="Refazer (Ctrl+Y)" aria-label="Refazer">${icone('refaz')}</button><button data-q="menos" title="Afastar" aria-label="Afastar">${icone('menos')}</button><button data-q="cem" class="pc" title="Voltar para 100%">100%</button><button data-q="mais" title="Aproximar" aria-label="Aproximar">${icone('mais')}</button><button data-q="tudo" title="Ver tudo (Shift+1)" aria-label="Ver tudo">${icone('tela')}</button><button data-q="apresenta" title="Apresentar: passa de grupo em grupo" aria-label="Apresentar">${icone('olho')}</button><button data-q="trava" title="Travar: só olhar" aria-label="Travar">${icone('cadeado')}</button><button data-q="ajuda" title="Como usar" aria-label="Como usar">?</button></div>`;
    this.mundo = $('.q-mundo', el);
    const o = { signal: this.ouvintes.signal };
    el.addEventListener('pointerdown', e => this.apertou(e), o);
    el.addEventListener('dblclick', e => this.duplo(e), o);
    el.addEventListener('wheel', e => this.rolou(e), { ...o, passive: false });
    el.addEventListener('contextmenu', e => this.direito(e), o);
    el.addEventListener('dragstart', e => e.preventDefault(), o);
    el.addEventListener('click', e => {
      if (this.arrastou) {
        e.preventDefault();
        e.stopPropagation();
        this.arrastou = false;
        return;
      }
      const b = e.target.closest('[data-q]');
      if (b) {
        this.acao(b.dataset.q, b);
      }
    }, { ...o, capture: true });
    el.addEventListener('dragover', e => {
      if (e.dataTransfer.types.some(t => ['Files', 'text/codex', 'text/uri-list'].includes(t))) {
        e.preventDefault();
        e.dataTransfer.dropEffect = 'copy';
      }
    }, o);
    el.addEventListener('drop', e => this.soltou(e), o);
    addEventListener('keydown', e => this.tecla(e), o);
    addEventListener('keyup', e => {
      if (e.key === ' ') {
        this.espaco = false;
        el.classList.remove('mao');
      }
    }, o);
    addEventListener('paste', e => this.cola(e), o);
    addEventListener('copy', e => {
      if (this.minhas(e) && this.escolhidos.size && this.copiar(e)) {
        e.preventDefault();
      }
    }, o);
    addEventListener('cut', e => {
      if (this.minhas(e) && this.escolhidos.size && !this.travado && this.copiar(e)) {
        e.preventDefault();
        this.apagar();
      }
    }, o);
    this.tamanho = new ResizeObserver(() => {
      if (!this.vista && el.clientWidth) {
        this.enquadrar();
      }
      this.camera();
    });
    this.tamanho.observe(el);
    if (!this.vista && el.clientWidth) {
      this.enquadrar();
    }
    this.pintar();
    if (categoriaParaMontar?.quadro === id) {
      const { categoria } = categoriaParaMontar;
      categoriaParaMontar = null;
      trazerCategoria(this, categoria, { x: 0, y: 0 });
    }
  }
  fim() {
    sairDaApresentacao();
    this.fecharTexto();
    this.ouvintes.abort();
    this.tamanho.disconnect();
    telaSalva.cams[this.id] = this.vista;
    guardarTela();
  }
  get travado() { return !!guardados.quadros.get(this.id)?.travado; }
  foto() { return JSON.stringify([this.cartoes, this.ligacoes]); }
  cartao(id) { return this.cartoes.find(x => x.id === id); }
  salvar() {
    const f = this.foto();
    if (f === this.historico[this.passo]) {
      return;
    }
    this.historico.length = this.passo + 1;
    this.historico.push(f);
    if (this.historico.length > 120) {
      this.historico.shift();
    }
    this.passo = this.historico.length - 1;
    this.gravar();
  }
  gravar() { mudar(this.id, { nodes: copiaDe(this.cartoes), edges: copiaDe(this.ligacoes) }, true); }
  voltar(d) {
    if (!this.historico[this.passo + d]) {
      return;
    }
    this.passo += d;
    [this.cartoes, this.ligacoes] = JSON.parse(this.historico[this.passo]);
    this.escolhidos.clear();
    this.pintar();
    this.gravar();
  }

  // ---------- câmera ----------
  camera() {
    const c = this.vista ||= { x: 60, y: 60, k: 1 };
    this.mundo.style.transform = `translate(${c.x}px,${c.y}px) scale(${c.k})`;
    const g = GRADE * c.k * (c.k < .4 ? 5 : 1);
    this.el.style.backgroundSize = `${g}px ${g}px`;
    this.el.style.backgroundPosition = `${c.x}px ${c.y}px`;
    this.el.style.setProperty('--k', c.k);
    $('.pc', this.el).textContent = Math.round(c.k * 100) + '%';
    this.barraDeAcoes();
    clearTimeout(this.tc);
    this.tc = setTimeout(() => {
      telaSalva.cams[this.id] = this.vista;
      guardarTela();
    }, 400);
  }
  ponto(e) {
    const r = this.el.getBoundingClientRect();
    const c = this.vista;
    return {
      x: (e.clientX - r.left - c.x) / c.k,
      y: (e.clientY - r.top - c.y) / c.k
    };
  }
  meio() {
    return {
      x: (this.el.clientWidth / 2 - this.vista.x) / this.vista.k,
      y: (this.el.clientHeight / 2 - this.vista.y) / this.vista.k
    };
  }
  zoom(f, cx = this.el.clientWidth / 2, cy = this.el.clientHeight / 2) {
    const c = this.vista;
    const k = Math.min(3, Math.max(.1, c.k * f));
    c.x = cx - (cx - c.x) * k / c.k;
    c.y = cy - (cy - c.y) * k / c.k;
    c.k = k;
    this.camera();
  }
  caixa(l, nomes) {
    const x = Math.min(...l.map(n => n.x));
    const y = Math.min(...l.map(n => n.y - (nomes && n.type === 'group' ? 34 : 0)));
    return {
      x,
      y,
      w: Math.max(...l.map(n => n.x + n.width)) - x,
      h: Math.max(...l.map(n => n.y + n.height)) - y
    };
  }
  enquadrar(l = this.cartoes) {
    const W = this.el.clientWidth;
    const H = this.el.clientHeight;
    if (!l.length || !W) {
      this.vista = { x: W / 2, y: H / 2, k: 1 };
      this.camera();
      return;
    }
    const b = this.caixa(l, true);
    const k = Math.min(1.2, Math.max(.1, Math.min((W - 90) / b.w, (H - 170) / b.h)));
    this.vista = {
      k,
      x: W / 2 - (b.x + b.w / 2) * k,
      y: (H - 30) / 2 - (b.y + b.h / 2) * k
    };
    this.camera();
  }
  rolou(e) {
    if (e.target.closest('.q-editando')) {
      return;
    }
    const rolavel = e.target.closest('.no-q.on .q-cx');
    if (rolavel && !e.ctrlKey && !e.metaKey && rolavel.scrollHeight > rolavel.clientHeight + 2) {
      return;
    }
    e.preventDefault();
    const r = this.el.getBoundingClientRect();
    if (e.ctrlKey || e.metaKey) {
      this.zoom(Math.exp(-Math.max(-60, Math.min(60, e.deltaY)) * .006), e.clientX - r.left, e.clientY - r.top);
    } else {
      const m = e.deltaMode === 1 ? 30 : 1;
      this.vista.x -= (e.shiftKey ? e.deltaY : e.deltaX) * m;
      this.vista.y -= (e.shiftKey ? 0 : e.deltaY) * m;
      this.camera();
    }
  }

  // ---------- desenho ----------
  recheio(n) {
    if (n.type === 'text') {
      return `<div class="q-cx corpo">${n.text.trim() ? md(n.text) : '<p class="det">Dois cliques para escrever</p>'}</div>`;
    }
    if (n.type === 'link') {
      let h = n.url;
      try {
        h = new URL(n.url).hostname.replace(/^www\./, '');
      } catch (e) { }
      const ok = /^https?:\/\//.test(n.url);
      return `<div class="q-cx q-link">${icone('elo')}<b>${esc(h)}</b>${ok ? `<a href="${esc(n.url)}" target="_blank" rel="noopener">${esc(n.url)}</a>` : `<span>${esc(n.url)}</span>`}</div>`;
    }
    if (n.type === 'group') return `<div class="q-nome">${esc(n.label) || 'Grupo'}</div>`;
    if (ehImg(n.file)) return `<div class="q-cx q-img">${imgTag(n.file, '')}</div>`;
    const x = item(n.file);
    if (!x || !visivel(x)) {
      return `<div class="q-cx"><p class="vazio">${x ? 'Escondido no modo mesa.' : 'Isto não existe mais.'}</p></div>`;
    }
    return `<div class="q-cab">${glifoDe(x)}${linkNota(x)}<small>${esc(nomeTipo(x))}</small></div><div class="q-cx corpo">${x.imagem ? `<div class="q-ret">${imgTag(x.imagem)}</div>` : ''}${x.resumo ? `<p class="det">${esc(x.resumo)}</p>` : ''}${ehQuadro(x.id) ? `<p class="det">${plural(x.nodes.length, 'cartão', 'cartões')}</p>` : md(x.corpo.slice(0, 4000))}</div>`;
  }
  pintar() {
    const vistos = new Set(), g = $('.q-grupos', this.el), l = $('.q-nos', this.el);
    let ng = 0, nl = 0;
    for (const n of this.cartoes) {
      vistos.add(n.id);
      let d = this.elementos.get(n.id);
      const x = n.type === 'file' && !ehImg(n.file) ? item(n.file) : null;
      const sig = JSON.stringify([
        n.type,
        n.text,
        n.url,
        n.label,
        n.file,
        x?.editado,
        x?.titulo,
        telaSalva.mesa
      ]);
      if (!d) {
        d = document.createElement('div');
        d.dataset.n = n.id;
        this.elementos.set(n.id, d);
      }
      if (d._sig !== sig && !(this.editando === n.id)) {
        d._sig = sig;
        d.innerHTML = this.recheio(n) + LADOS.map(s => `<i class="pt" data-s="${s}"></i>`).join('')
          + ['n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw'].map(r => `<i class="rz" data-r="${r}"></i>`)
            .join('');
      }
      const pai = n.type === 'group' ? g : l;
      const k = n.type === 'group' ? ng++ : nl++;
      if (pai.children[k] !== d && this.editando !== n.id) {
        pai.insertBefore(d, pai.children[k] || null);
      }
      this.posicionar(n, d);
    }
    for (const [id, d] of this.elementos) if (!vistos.has(id)) {
      d.remove();
      this.elementos.delete(id);
    }
    $('.q-vazio', this.el).hidden = !!this.cartoes.length;
    this.fios();
    this.camera();
    this.el.classList.toggle('travado', this.travado);
    $('[data-q=trava]', this.el).classList.toggle('on', this.travado);
  }
  posicionar(n, d = this.elementos.get(n.id)) {
    d.className = `no-q t-${n.type}${this.escolhidos.has(n.id) ? ' on' : ''}${this.editando === n.id ? ' q-editando' : ''}${n.color ? ' cor' : ''}`;
    d.style.cssText = `left:${n.x}px;top:${n.y}px;width:${n.width}px;height:${n.height}px;${n.color ? `--cor:${corCss(n.color)}` : ''}`;
  }
  curva(a, b) {
    const d = Math.hypot(b.x - a.x, b.y - a.y);
    const c = Math.min(220, Math.max(30, d / 2.4));
    const p1 = { x: a.x + a.v[0] * c, y: a.y + a.v[1] * c };
    const p2 = { x: b.x + b.v[0] * c, y: b.y + b.v[1] * c };
    return {
      d: `M${a.x} ${a.y}C${p1.x} ${p1.y} ${p2.x} ${p2.y} ${b.x} ${b.y}`,
      m: { x: (a.x + 3 * p1.x + 3 * p2.x + b.x) / 8, y: (a.y + 3 * p1.y + 3 * p2.y + b.y) / 8 }
    };
  }
  pontas(e) {
    const a = this.cartao(e.fromNode);
    const b = this.cartao(e.toNode);
    if (!a || !b) {
      return null;
    }
    const [s, t] = ladosAuto(a, b);
    return [pontoLado(a, e.fromSide || s), pontoLado(b, e.toSide || t)];
  }
  fios() {
    const seta = p => {
      const [x, y] = p.v;
      const s = 9;
      return `<path class="seta" d="M${p.x} ${p.y}L${p.x + x * s - y * s * .55} ${p.y + y * s + x * s * .55}L${p.x + x * s + y * s * .55} ${p.y + y * s - x * s * .55}Z"/>`;
    };
    let h = '';
    let r = '';
    for (const e of this.ligacoes) {
      const p = this.pontas(e);
      if (!p) {
        continue;
      }
      const c = this.curva(...p);
      const on = this.escolhidos.has(e.id);
      h += `<g data-e="${esc(e.id)}" class="${on ? 'on' : ''}"${e.color ? ` style="--cor:${corCss(e.color)}"` : ''}><path class="pega" d="${c.d}"/><path class="lin" d="${c.d}"/>${e.toEnd === 'none' ? '' : seta(p[1])}${e.fromEnd === 'arrow' ? seta(p[0]) : ''}</g>`;
      if (e.label) {
        r += `<span class="q-rot${on ? ' on' : ''}" data-e="${esc(e.id)}" style="left:${c.m.x}px;top:${c.m.y}px">${esc(e.label)}</span>`;
      }
    }
    if (this.temp) {
      h += `<g class="on"><path class="lin" d="${this.curva(...this.temp).d}"/>${seta(this.temp[1])}</g>`;
    }
    $('.q-fios', this.el).innerHTML = h;
    $('.q-rots', this.el).innerHTML = r;
  }
  escolher(ids, soma) {
    if (!soma) {
      this.escolhidos.clear();
    }
    for (const i of ids) {
      soma && this.escolhidos.has(i) ? this.escolhidos.delete(i) : this.escolhidos.add(i);
    }
    for (const n of this.cartoes) {
      this.posicionar(n);
    }
    this.fios();
    this.barraDeAcoes();
  }
  cartoesEscolhidos() { return this.cartoes.filter(n => this.escolhidos.has(n.id)); }
  barraDeAcoes() {
    const b = $('.q-acoes', this.el);
    const l = this.cartoesEscolhidos();
    const e = this.ligacoes.filter(x => this.escolhidos.has(x.id));
    if ((!l.length && !e.length) || this.mexendo || this.editando || this.travado) {
      b.hidden = true;
      return;
    }
    const um = l.length === 1 && !e.length ? l[0] : null;
    const fio = e.length === 1 && !l.length ? e[0] : null;
    const B = (k, t, i) => `<button data-q="${k}" title="${t}" aria-label="${t}">${icone(i)}</button>`;
    const x = um?.type === 'file' && !ehImg(um.file) ? item(um.file) : null;
    b.innerHTML = B('cor', 'Cor', 'cor')
      + (um && (um.type === 'text' || um.type === 'group' || um.type === 'link')
        ? B('editar', 'Editar', 'lapis')
        : '')
      + (x ? B('ver', 'Abrir ao lado', 'lado') : '')
      + (x && guardados.notas.has(x.id) ? B('ligadas', 'Trazer quem tem laço com ela', 'teia') : '')
      + (um?.type === 'text' ? B('vira', 'Transformar em página ou ficha', 'ficha') : '')
      + (l.length > 1 ? B('alinha', 'Alinhar e arrumar', 'alinha') + B('agrupa', 'Agrupar', 'grupo') : '')
      + (fio
        ? B('rotulo', 'Escrever na ligação', 'lapis') + B('direcao', 'Setas', 'seta')
        + B('laco', 'Virar laço entre as fichas', 'teia')
        : '')
      + (l.some(n => n.type === 'text' || n.type === 'file') ? B('ajusta', 'Ajustar a altura ao texto', 'troca') : '')
      + (l.length ? B('duplica', 'Duplicar (Ctrl+D)', 'copia') : '')
      + B('apaga', 'Tirar do quadro (Del)', 'lixo');
    b.hidden = false;
    const c = this.vista;
    let bx;
    if (l.length) {
      bx = this.caixa(l);
    } else {
      const p = this.pontas(e[0]), m = this.curva(...p).m;
      bx = { x: m.x, y: m.y - 14, w: 0, h: 28 };
    }
    const w = b.offsetWidth;
    const x0 = bx.x * c.k + c.x + bx.w * c.k / 2 - w / 2;
    const y0 = bx.y * c.k + c.y - 52 - (um?.type === 'group' ? 24 : 0);
    b.style.left = Math.max(8, Math.min(x0, this.el.clientWidth - w - 8)) + 'px';
    b.style.top = (y0 < 8 ? Math.min((bx.y + bx.h) * c.k + c.y + 12, this.el.clientHeight - 110) : y0)
      + 'px';
  }

  // ---------- criar ----------
  colocar(n, ed) {
    const x = { id: novoId('c'), width: 260, height: 120, ...n };
    x.x = Math.round(x.x / GRADE) * GRADE;
    x.y = Math.round(x.y / GRADE) * GRADE;
    x.type === 'group' ? this.cartoes.unshift(x) : this.cartoes.push(x);
    this.escolhidos = new Set([x.id]);
    this.pintar();
    if (ed) {
      this.escrever(x.id, true);
    } else this.salvar();
    return x;
  }
  porTexto(p, text = '') {
    return this.colocar(
      {
        type: 'text',
        text,
        x: p.x - 130,
        y: p.y - 30,
        ...(text
          ? { height: Math.min(400, 60 + Math.ceil(text.length / 32) * 24 + text.split('\n').length * 12) }
          : {})
      },
      !text
    );
  }
  porCoisa(p, id) {
    const x = item(id);
    return this.colocar({
      type: 'file',
      file: id,
      x: p.x - 150,
      y: p.y - 40,
      width: 300,
      height: x && ehQuadro(id) ? 100 : 200
    });
  }
  async porImagens(p, arqs) {
    for (const f of arqs) {
      const r = await IMG.deArquivo(f);
      if (!r) {
        continue;
      }
      const w = Math.min(360, r.w);
      this.colocar({
        type: 'file',
        file: r.ref,
        x: p.x - w / 2,
        y: p.y - w * r.h / r.w / 2,
        width: Math.round(w),
        height: Math.round(w * r.h / r.w)
      });
      p = { x: p.x + 40, y: p.y + 40 };
    }
  }
  ligar(a, b, extra = {}) {
    if (a === b || this.ligacoes.some(e => e.fromNode === a && e.toNode === b && e.label === extra.label)) {
      return null;
    }
    const e = copiaDe({ id: novoId('e'), fromNode: a, toNode: b, ...extra });
    this.ligacoes.push(e);
    return e;
  }
  menuPor(onde, p, de) { // o que criar neste ponto; de: a ponta de onde a ligação veio
    const fim = n => {
      if (de) {
        this.ligar(de.id, n.id, { fromSide: de.s });
        this.fios();
        if (!this.editando) {
          this.salvar();
        }
      }
    };
    menuCoisas(
      onde,
      x => fim(this.porCoisa(p, x.id)),
      {
        busca: 'Procurar ficha, página ou quadro',
        so: x => x.id !== this.id,
        topo: [
          { t: 'Cartão de texto', i: icone('texto'), f: () => fim(this.porTexto(p)) },
          !de && {
            t: 'Uma categoria inteira',
            i: icone('grupo'),
            f: () => menuDeCategorias(onde, id => trazerCategoria(this, id, p), { titulo: 'Trazer qual categoria?' })
          }
        ].filter(Boolean),
        criar: q =>
          [{
            t: `Criar a ficha “${q}”`,
            i: icone('mais'),
            f: () => fim(this.porCoisa(p, criar('notas', { titulo: q, tipo: 'personagem' })))
          }, {
            t: `Criar a página “${q}”`,
            i: icone('mais'),
            f: () => fim(this.porCoisa(p, criar('paginas', { titulo: q })))
          }]
      }
    );
  }
  ligadas(n) { // põe em volta da ficha tudo que tem laço com ela
    const ls = lacosDe(n.file);
    const novos = ls.filter(x => !this.cartoes.some(y => y.file === x.outro.id)).map(x => x.outro)
      .filter((x, i, a) => a.indexOf(x) === i);
    if (!ls.length) {
      aviso('Essa ficha ainda não tem laços.');
      return;
    }
    const cx = n.x + n.width / 2;
    const cy = n.y + n.height / 2;
    const r = Math.max(420, novos.length * 300 / (2 * Math.PI));
    novos.forEach((x, i) => {
      const a = -Math.PI / 2 + i * 2 * Math.PI / novos.length;
      this.cartoes.push({
        id: novoId('c'),
        type: 'file',
        file: x.id,
        x: Math.round((cx + Math.cos(a) * r * 1.15 - 120) / GRADE) * GRADE,
        y: Math.round((cy + Math.sin(a) * r * .8 - 60) / GRADE) * GRADE,
        width: 240,
        height: 120
      });
    });
    for (const x of ls) {
      const y = this.cartoes.find(k => k.file === x.outro.id);
      if (!y) {
        continue;
      }
      const [a, b] = x.l.de === n.file ? [n.id, y.id] : [y.id, n.id];
      const L = LACOS[x.l.tipo];
      if (!this.ligacoes.some(e => (e.fromNode === a && e.toNode === b) || (e.fromNode === b && e.toNode === a))) {
        this.ligar(
          a,
          b,
          { label: L.n + (x.l.detalhe ? ', ' + x.l.detalhe : ''), toEnd: L.n === L.inv ? 'none' : undefined }
        );
      }
    }
    this.pintar();
    this.salvar();
    this.enquadrar();
  }
  escrever(id, novo) {
    const n = this.cartao(id);
    const d = this.elementos.get(id);
    if (!n || this.travado || !['text', 'group', 'link'].includes(n.type)) {
      return;
    }
    const k = { text: 'text', group: 'label', link: 'url' }[n.type];
    this.editando = id;
    this.novo = novo;
    this.escolhidos = new Set([id]);
    this.posicionar(n);
    this.barraDeAcoes();
    $('.q-vazio', this.el).hidden = true;
    const c = $('.q-cx,.q-nome', d);
    const ta = document.createElement(n.type === 'text' ? 'textarea' : 'input');
    ta.className = n.type === 'text' ? 'ed' : 'q-campo';
    ta.value = n[k];
    ta.setAttribute('aria-label', 'Texto do cartão');
    c.replaceChildren(ta);
    ta.focus({ preventScroll: true });
    ta.setSelectionRange(ta.value.length, ta.value.length);
    ta.oninput = () => {
      n[k] = ta.value;
      if (n.type === 'text') {
        Sugestoes.ver(ta, { dono: this.id });
        const h = ta.scrollHeight + 26;
        if (h > n.height && h < 640) {
          n.height = Math.ceil(h / GRADE) * GRADE;
          this.posicionar(n);
        }
      }
    };
    ta.onkeydown = e => {
      if (Sugestoes.tecla(e)) {
        return;
      }
      if (e.key === 'Escape' || (e.key === 'Enter' && (n.type !== 'text' || e.ctrlKey))) {
        e.preventDefault();
        e.stopPropagation();
        this.fecharTexto();
      } else if ((e.ctrlKey || e.metaKey) && 'bi'.includes(e.key.toLowerCase())) {
        e.preventDefault();
        envolver(ta, e.key.toLowerCase() === 'b' ? '**' : '*');
      }
    };
    ta.onblur = () =>
      setTimeout(() => {
        if (this.editando === id && document.hasFocus() && document.activeElement !== ta) {
          this.fecharTexto();
        }
      });
  }
  fecharTexto() {
    const id = this.editando;
    if (!id) {
      return;
    }
    this.editando = null;
    Sugestoes.fechar();
    BarraFormatar.fechar();
    const n = this.cartao(id);
    const d = this.elementos.get(id);
    if (d) {
      d._sig = '';
    }
    if (n?.type === 'text' && !n.text.trim() && this.novo) {
      this.cartoes = this.cartoes.filter(x => x !== n);
      this.ligacoes = this.ligacoes.filter(e => e.fromNode !== id && e.toNode !== id);
      this.escolhidos.clear();
    }
    this.pintar();
    this.salvar();
  }
  apagar() {
    const s = this.escolhidos;
    this.cartoes = this.cartoes.filter(n => !s.has(n.id));
    this.ligacoes = this.ligacoes.filter(e => !s.has(e.id) && !s.has(e.fromNode) && !s.has(e.toNode));
    this.escolhidos = new Set();
    this.pintar();
    this.salvar();
  }
  dentro(g) {
    return this.cartoes.filter(n =>
      n !== g && n.x >= g.x && n.y >= g.y && n.x + n.width <= g.x + g.width
      && n.y + n.height <= g.y + g.height);
  }
  clonar(nodes, edges, dx, dy) {
    const m = new Map(nodes.map(n => [n.id, novoId('c')]));
    const N = nodes.map(n => ({ ...n, id: m.get(n.id), x: n.x + dx, y: n.y + dy }));
    this.cartoes.push(...N);
    this.ligacoes.push(...edges.filter(e => m.has(e.fromNode) && m.has(e.toNode))
      .map(e => ({
        ...e,
        id: novoId('e'),
        fromNode: m.get(e.fromNode),
        toNode: m.get(e.toNode)
      })));
    this.escolhidos = new Set(m.values());
    this.pintar();
    return N;
  }

  // ---------- mouse e dedo ----------
  apertou(e) {
    const t = e.target;
    if (t.closest('.q-barra,.q-zoom,.q-acoes') || t.closest('.q-editando .ed,.q-editando input')) {
      return;
    }
    if (this.editando) {
      this.fecharTexto();
    }
    document.activeElement?.blur?.();
    this.arrastou = false;
    this.dedos.set(e.pointerId, e);
    const tira = ev => {
      this.dedos.delete(ev.pointerId);
    };
    addEventListener('pointerup', tira, { once: true });
    addEventListener('pointercancel', tira, { once: true });
    if (this.dedos.size === 2) {
      this.largar?.();
      this.doisDedos();
      return;
    }
    if (e.button === 2) return;
    const dn = t.closest('.no-q');
    const n = dn && this.cartao(dn.dataset.n);
    const de = t.closest('[data-e]');
    const P0 = this.ponto(e);
    const toque = e.pointerType === 'touch';
    const c0 = { ...this.vista };
    const ouve = (move, fim) => {
      const m = ev => {
        if (ev.pointerId !== e.pointerId) {
          return;
        }
        if (!this.arrastou && Math.hypot(ev.clientX - e.clientX, ev.clientY - e.clientY) < 4) {
          return;
        }
        this.arrastou = true;
        this.mexendo = true;
        move(ev, this.ponto(ev));
      };
      const f = ev => {
        if (ev && ev.pointerId !== e.pointerId) {
          return;
        }
        removeEventListener('pointermove', m);
        removeEventListener('pointerup', f);
        removeEventListener('pointercancel', f);
        this.largar = null;
        this.mexendo = false;
        fim(ev, ev ? this.ponto(ev) : P0);
        this.barraDeAcoes();
        if (this.arrastou) {
          setTimeout(() => { this.arrastou = false; }, 0);
        }
      };
      this.largar = () => f();
      addEventListener('pointermove', m);
      addEventListener('pointerup', f);
      addEventListener('pointercancel', f);
      this.barraDeAcoes();
    };
    if (e.button === 1 || this.espaco || this.travado || (toque && !n && !de)) {
      e.preventDefault();
      ouve(ev => {
        this.vista.x = c0.x + ev.clientX - e.clientX;
        this.vista.y = c0.y + ev.clientY - e.clientY;
        this.camera();
      }, () => {
        if (!this.arrastou && !this.travado) {
          this.escolher([]);
        }
      });
      return;
    }
    if (t.matches('.pt')) {
      e.preventDefault();
      const s = t.dataset.s, a = pontoLado(n, s);
      let alvo = null;
      ouve((ev, p) => {
        alvo?.classList.remove('mira');
        alvo = document.elementFromPoint(ev.clientX, ev.clientY)?.closest('.no-q');
        if (alvo === dn || !this.el.contains(alvo)) {
          alvo = null;
        }
        alvo?.classList.add('mira');
        this.temp = [a, { ...p, v: [-a.v[0], -a.v[1]] }];
        this.fios();
      }, (ev, p) => {
        alvo?.classList.remove('mira');
        this.temp = null;
        if (!this.arrastou || !ev) {
          this.fios();
          return;
        }
        if (alvo) {
          const b = this.cartao(alvo.dataset.n);
          const lado = LADOS.map(k => ({ k, d: Math.hypot(pontoLado(b, k).x - p.x, pontoLado(b, k).y - p.y) }))
            .sort((x, y) => x.d - y.d)[0].k;
          const x = this.ligar(n.id, b.id, { fromSide: s, toSide: lado });
          if (x) {
            this.escolhidos = new Set([x.id]);
            this.pintar();
            this.salvar();
          }
        } else {
          this.fios();
          this.menuPor(
            { x: ev.clientX, y: ev.clientY },
            { x: p.x + a.v[0] * 100, y: p.y + a.v[1] * 40 + 20 },
            { id: n.id, s }
          );
        }
      });
      return;
    }
    if (t.matches('.rz')) {
      e.preventDefault();
      const r = t.dataset.r;
      const b = { ...n };
      const prop = b.width / b.height;
      const img = n.type === 'file' && ehImg(n.file);
      ouve((ev, p) => {
        const g = v => ev.ctrlKey ? Math.round(v) : Math.round(v / GRADE) * GRADE;
        const dx = p.x - P0.x;
        const dy = p.y - P0.y;
        let { x, y, width: w, height: h } = b;
        if (r.includes('e')) {
          w = Math.max(80, g(b.x + b.width + dx) - b.x);
        }
        if (r.includes('s')) {
          h = Math.max(40, g(b.y + b.height + dy) - b.y);
        }
        if (r.includes('w')) {
          x = Math.min(b.x + b.width - 80, g(b.x + dx));
          w = b.x + b.width - x;
        }
        if (r.includes('n')) {
          y = Math.min(b.y + b.height - 40, g(b.y + dy));
          h = b.y + b.height - y;
        }
        if (ev.shiftKey !== img && r.length === 2) {
          h = Math.round(w / prop);
        }
        Object.assign(n, { x, y, width: w, height: h });
        this.posicionar(n);
        this.fios();
      }, () => this.salvar());
      return;
    }
    if (n) {
      if (!this.escolhidos.has(n.id) && !e.shiftKey) this.escolher([n.id]);
      let leva = null;
      ouve((ev, p) => {
        if (!leva) {
          if (!this.escolhidos.has(n.id)) {
            this.escolher([n.id], true);
          }
          if (e.altKey) {
            this.clonar(this.cartoesEscolhidos(), this.ligacoes, 0, 0);
          }
          leva = new Map();
          for (const x of this.cartoesEscolhidos()) {
            leva.set(x, { x: x.x, y: x.y });
            if (x.type === 'group') {
              for (const y of this.dentro(x)) leva.set(y, { x: y.x, y: y.y });
            }
          }
          this.ancora = leva.get(n) || [...leva.values()][0];
        }
        let dx = p.x - P0.x;
        let dy = p.y - P0.y;
        if (ev.shiftKey) {
          Math.abs(dx) > Math.abs(dy) ? dy = 0 : dx = 0;
        }
        if (!ev.ctrlKey) {
          dx = Math.round((this.ancora.x + dx) / GRADE) * GRADE - this.ancora.x;
          dy = Math.round((this.ancora.y + dy) / GRADE) * GRADE - this.ancora.y;
        }
        for (const [x, o] of leva) {
          x.x = Math.round(o.x + dx);
          x.y = Math.round(o.y + dy);
          this.posicionar(x);
        }
        this.fios();
      }, () => {
        if (leva) {
          this.salvar();
        } else if (e.shiftKey) {
          this.escolher([n.id], true);
        } else if (this.escolhidos.size > 1) this.escolher([n.id]);
      });
      return;
    }
    if (de) {
      this.escolher([de.dataset.e], e.shiftKey);
      return;
    }
    const lx = $('.q-laco', this.el);
    const antes = e.shiftKey ? new Set(this.escolhidos) : new Set();
    if (!e.shiftKey) {
      this.escolher([]);
    }
    const r = this.el.getBoundingClientRect();
    ouve((ev, p) => {
      lx.hidden = false;
      Object.assign(
        lx.style,
        {
          left: Math.min(e.clientX, ev.clientX) - r.left + 'px',
          top: Math.min(e.clientY, ev.clientY) - r.top + 'px',
          width: Math.abs(ev.clientX - e.clientX) + 'px',
          height: Math.abs(ev.clientY - e.clientY) + 'px'
        }
      );
      const x0 = Math.min(P0.x, p.x);
      const x1 = Math.max(P0.x, p.x);
      const y0 = Math.min(P0.y, p.y);
      const y1 = Math.max(P0.y, p.y);
      this.escolher([...antes, ...this.cartoes.filter(n =>
        n.type === 'group'
          ? n.x >= x0 && n.y >= y0 && n.x + n.width <= x1 && n.y + n.height <= y1
          : n.x < x1 && n.x + n.width > x0 && n.y < y1 && n.y + n.height > y0)
        .map(n => n.id)]);
    }, () => {
      lx.hidden = true;
    });
  }
  doisDedos() {
    const l = () => [...this.dedos.values()];
    const r = this.el.getBoundingClientRect();
    let [a, b] = l();
    let d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
    let mx = (a.clientX + b.clientX) / 2;
    let my = (a.clientY + b.clientY) / 2;
    const m = e => {
      if (!this.dedos.has(e.pointerId)) {
        return;
      }
      this.dedos.set(e.pointerId, e);
      if (this.dedos.size < 2) {
        return;
      }
      [a, b] = l();
      const d2 = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
      const x = (a.clientX + b.clientX) / 2;
      const y = (a.clientY + b.clientY) / 2;
      this.vista.x += x - mx;
      this.vista.y += y - my;
      mx = x;
      my = y;
      if (d) {
        this.zoom(d2 / d, x - r.left, y - r.top);
      }
      d = d2;
    };
    const f = () => {
      removeEventListener('pointermove', m);
      removeEventListener('pointerup', f);
    };
    addEventListener('pointermove', m);
    addEventListener('pointerup', f);
  }
  duplo(e) {
    if (this.travado || e.target.closest('.q-barra,.q-zoom,.q-acoes,.ed,input')) {
      return;
    }
    const de = e.target.closest('[data-e]');
    if (de) {
      this.escolher([de.dataset.e]);
      this.acao('rotulo');
      return;
    }
    const d = e.target.closest('.no-q');
    const n = d && this.cartao(d.dataset.n);
    if (!n || (n.type === 'group' && !e.target.closest('.q-nome'))) {
      this.porTexto(this.ponto(e));
      return;
    }
    e.preventDefault();
    if (n.type === 'file') { if (item(n.file)) espiar(n.file); } else {
      this.escrever(n.id);
    }
  }
  soltou(e) {
    if (this.travado) {
      return;
    }
    const id = e.dataTransfer.getData('text/codex');
    const p = this.ponto(e);
    const f = [...e.dataTransfer.files];
    if (id && item(id)) {
      e.preventDefault();
      if (id !== this.id) {
        this.porCoisa(p, id);
      }
    } else if (f.length) {
      e.preventDefault();
      this.porImagens(p, f.filter(x => /^image\//.test(x.type)));
    } else {
      const u = e.dataTransfer.getData('text/uri-list').split('\n')[0];
      if (u) {
        e.preventDefault();
        this.porEndereco(p, u);
      }
    }
  }
  porEndereco(p, u) {
    return /\.(png|jpe?g|gif|webp|avif)(\?|$)/i.test(u)
      ? this.colocar({ type: 'file', file: u, x: p.x - 150, y: p.y - 100, width: 300, height: 200 })
      : this.colocar({ type: 'link', url: u, x: p.x - 140, y: p.y - 40, width: 280, height: 100 });
  }
  direito(e) {
    if (e.target.closest('.ed,input')) {
      return;
    }
    e.preventDefault();
    const p = this.ponto(e);
    const d = e.target.closest('.no-q');
    const f = e.target.closest('[data-e]');
    const aqui = { x: e.clientX, y: e.clientY };
    if (this.travado) {
      menu(aqui, [{
        t: 'Destravar o quadro',
        i: icone('cadeado'),
        f: () => this.acao('trava')
      }]);
      return;
    }
    if (d || f) {
      const id = d?.dataset.n || f.dataset.e;
      if (!this.escolhidos.has(id)) {
        this.escolher([id]);
      }
      const n = this.cartao(id);
      menu(
        aqui,
        [
          n && ['text', 'group', 'link'].includes(n.type)
          && { t: 'Editar', i: icone('lapis'), f: () => this.escrever(id) },
          n?.type === 'file' && item(n.file)
          && { t: 'Abrir', i: icone('ficha'), f: () => { location.hash = n.file; } },
          n?.type === 'file' && item(n.file)
          && { t: 'Abrir ao lado', i: icone('lado'), f: () => espiar(n.file) },
          n?.type === 'file' && !ehImg(n.file)
          && {
            t: 'Trocar por outra',
            i: icone('troca'),
            f: () => menuCoisas(aqui, x => {
              n.file = x.id;
              this.pintar();
              this.salvar();
            })
          },
          n && { t: 'Duplicar', d: 'Ctrl+D', i: icone('copia'), f: () => this.acao('duplica') },
          n
          && {
            t: 'Trazer para a frente',
            i: icone('cima'),
            f: () => {
              this.cartoes = [...this.cartoes.filter(x => !this.escolhidos.has(x.id)), ...this.cartoesEscolhidos()];
              this.pintar();
              this.salvar();
            }
          },
          n
          && {
            t: 'Mandar para trás',
            i: icone('baixo'),
            f: () => {
              this.cartoes = [...this.cartoesEscolhidos(), ...this.cartoes.filter(x => !this.escolhidos.has(x.id))];
              this.pintar();
              this.salvar();
            }
          },
          { t: 'Tirar do quadro', d: 'Del', i: icone('lixo'), perigo: true, f: () => this.apagar() }
        ]
      );
      return;
    }
    menu(
      aqui,
      [
        { t: 'Cartão de texto', i: icone('texto'), f: () => this.porTexto(p) },
        { t: 'Ficha ou página', i: icone('ficha'), f: () => this.menuPor(aqui, p) },
        {
          t: 'Uma categoria inteira',
          i: icone('kanban'),
          f: () => menuDeCategorias(aqui, id => trazerCategoria(this, id, p), { titulo: 'Trazer qual categoria?' })
        },
        {
          t: 'Imagem do computador',
          i: icone('imagem'),
          f: async () => this.porImagens(p, await pedirArquivo('image/*', true))
        },
        {
          t: 'Grupo',
          i: icone('grupo'),
          f: () =>
            this.colocar({ type: 'group', label: 'Grupo', x: p.x - 200, y: p.y - 140, width: 400, height: 280 })
        },
        cartoesCopiados && { t: 'Colar', d: 'Ctrl+V', i: icone('copia'), f: () => this.colarCartoes(p) },
        {
          t: 'Selecionar tudo',
          d: 'Ctrl+A',
          i: icone('grupo'),
          f: () => this.escolher(this.cartoes.map(n => n.id))
        },
        { t: 'Ver tudo', d: 'Shift+1', i: icone('tela'), f: () => this.enquadrar() }
      ]
    );
  }
  minhas(e) {
    return this.el.isConnected && !e.target.closest?.('input,textarea,select,[contenteditable],.blocos,.menu')
      && !menuAberto
      && $('#modal').hidden
      && !this.editando;
  }
  copiar(e) {
    const l = this.cartoesEscolhidos();
    if (!l.length) {
      return false;
    }
    cartoesCopiados = {
      nodes: copiaDe(l),
      edges: copiaDe(this.ligacoes.filter(x => this.escolhidos.has(x.fromNode) && this.escolhidos.has(x.toNode)))
    };
    e.clipboardData.setData('text/plain', JSON.stringify(cartoesCopiados));
    return true;
  }
  colarCartoes(p = this.meio(), r = cartoesCopiados) {
    const b = this.caixa(r.nodes);
    this.clonar(
      r.nodes,
      r.edges || [],
      Math.round((p.x - b.x - b.w / 2) / GRADE) * GRADE,
      Math.round((p.y - b.y - b.h / 2) / GRADE) * GRADE
    );
    this.salvar();
  }
  cola(e) {
    if (!this.minhas(e) || this.travado) {
      return;
    }
    const t = e.clipboardData.getData('text/plain').trim();
    const f = [...e.clipboardData.files].filter(x => /^image\//.test(x.type));
    const p = this.meio();
    if (f.length) {
      e.preventDefault();
      this.porImagens(p, f);
      return;
    }
    if (!t) {
      return;
    }
    e.preventDefault();
    if (/^\{\s*"nodes"/.test(t)) {
      try {
        const r = normalQuadro(JSON.parse(t));
        if (r.nodes.length) {
          this.colarCartoes(p, r);
          return;
        }
      } catch (x) { };
    }
    if (/^https?:\/\/\S+$/.test(t)) {
      this.porEndereco(p, t);
    } else this.porTexto(p, t);
  }
  tecla(e) {
    if (!this.minhas(e)) {
      return;
    }
    const k = e.key;
    const c = e.ctrlKey || e.metaKey;
    if (e.target.closest?.('button,a') && (k === ' ' || k === 'Enter')) {
      return;
    }
    if (k === ' ') {
      this.espaco = true;
      this.el.classList.add('mao');
      e.preventDefault();
      return;
    }
    if (e.shiftKey && e.code === 'Digit1') {
      this.enquadrar();
      e.preventDefault();
      return;
    }
    if (e.shiftKey && e.code === 'Digit2') {
      if (this.cartoesEscolhidos().length) {
        this.enquadrar(this.cartoesEscolhidos());
      }
      e.preventDefault();
      return;
    }
    if (this.travado) {
      return;
    }
    if (c && k.toLowerCase() === 'z') {
      this.voltar(e.shiftKey ? 1 : -1);
    } else if (c && k.toLowerCase() === 'y') {
      this.voltar(1);
    } else if (c && k.toLowerCase() === 'a') {
      this.escolher([...this.cartoes, ...this.ligacoes].map(x => x.id));
    } else if (c && k.toLowerCase() === 'd' && this.escolhidos.size) {
      this.acao('duplica');
    } else if (c && k.toLowerCase() === 'g' && this.escolhidos.size) {
      this.acao('agrupa');
    } else if ((k === 'Delete' || k === 'Backspace') && this.escolhidos.size) {
      this.apagar();
    } else if (k === 'Escape' && this.escolhidos.size) {
      this.escolher([]);
    } else if (k === 'Enter' && this.cartoesEscolhidos().length === 1) {
      const n = this.cartoesEscolhidos()[0];
      if (n.type === 'file') { if (item(n.file)) espiar(n.file); } else {
        this.escrever(n.id);
      }
    } else if (/^Arrow/.test(k) && this.cartoesEscolhidos().length) {
      const d = e.shiftKey ? GRADE * 5 : GRADE;
      const x = k === 'ArrowLeft' ? -d : k === 'ArrowRight' ? d : 0;
      const y = k === 'ArrowUp' ? -d : k === 'ArrowDown' ? d : 0;
      for (const n of this.cartoesEscolhidos()) {
        n.x += x;
        n.y += y;
        this.posicionar(n);
      }
      this.fios();
      this.barraDeAcoes();
      this.salvar();
    } else {
      return;
    }
    e.preventDefault();
  }

  // ---------- botões ----------
  async acao(q, b) {
    const l = this.cartoesEscolhidos();
    const fio = this.ligacoes.find(x => this.escolhidos.has(x.id));
    const aqui = b || $('.q-barra', this.el);
    const p = this.meio();
    const desl = this.cartoes.length % 5 * 20;
    const pe = { x: p.x + desl, y: p.y + desl };
    if (this.travado
      && ['texto', 'ficha', 'imagem', 'link', 'grupo', 'desfaz', 'refaz'].includes(q)) {
      aviso('O quadro está travado. Clique no cadeado para mexer.');
      return;
    }
    if (q === 'texto') {
      this.porTexto(pe);
    } else if (q === 'ficha') {
      this.menuPor(aqui, pe);
    } else if (q === 'grupo') {
      this.colocar({ type: 'group', label: 'Grupo', x: pe.x - 200, y: pe.y - 140, width: 400, height: 280 });
    } else if (q === 'imagem') {
      this.porImagens(pe, await pedirArquivo('image/*', true));
    } else if (q === 'link') {
      menu(
        aqui,
        v =>
          /^https?:\/\/\S+$/.test(v)
            ? [{ t: 'Colocar no quadro', i: icone('elo'), f: () => this.porEndereco(pe, v) }]
            : [],
        { busca: 'Cole o endereço (https://…)', largo: true }
      );
    } else if (q === 'desfaz') {
      this.voltar(-1);
    } else if (q === 'refaz') {
      this.voltar(1);
    } else if (q === 'mais') {
      this.zoom(1.25);
    } else if (q === 'menos') {
      this.zoom(.8);
    } else if (q === 'cem') {
      this.zoom(1 / this.vista.k);
    } else if (q === 'apresenta') {
      comecarApresentacao(this);
    } else if (q === 'ajusta') {
      ajustarAoTexto(this);
    } else if (q === 'tudo') {
      this.enquadrar();
    } else if (q === 'trava') {
      mudar(this.id, { travado: !this.travado });
      this.escolhidos.clear();
      this.pintar();
    } else if (q === 'ajuda') {
      modal(`<h3 id="mtit">Como usar o quadro</h3><table class="atalhos">${[['Dois cliques no vazio', 'novo cartão de texto'], ['Dois cliques num cartão', 'editar, ou abrir a ficha ao lado'], ['Arrastar da lista', 'traz uma ficha, página ou quadro'], ['Bolinha na borda', 'arraste até outro cartão para ligar; solte no vazio para criar'], ['Arrastar no vazio', 'seleciona vários'], ['Espaço e arrastar', 'anda pelo quadro (ou a roda do mouse)'], ['Ctrl e roda do mouse', 'zoom'], ['Shift e clique', 'soma à seleção'], ['Alt e arrastar', 'duplica'], ['Shift+1 e Shift+2', 'ver tudo, ver a seleção'], ['Ctrl+G', 'agrupar'], ['Ctrl enquanto move', 'sem grudar na grade']].map(([a, c]) => `<tr><td>${a}</td><td>${c}</td></tr>`).join('')}</table><div class="bar"><button class="pri" data-x>Entendi</button></div>`);
    } else if (q === 'apaga') {
      this.apagar();
    } else if (q === 'duplica') {
      this.clonar(l, this.ligacoes, 40, 40);
      this.salvar();
    } else if (q === 'editar') {
      this.escrever(l[0].id);
    } else if (q === 'ver') {
      espiar(l[0].file);
    } else if (q === 'ligadas') {
      this.ligadas(l[0]);
    } else if (q === 'cor') {
      menu(
        aqui,
        CORES.map((c, i) => ({
          t: NOMES_COR[i],
          i: `<i class="amostra" style="background:${corCss(c) || 'transparent'}"></i>`,
          f: () => {
            for (const x of [...this.cartoes, ...this.ligacoes]) {
              if (this.escolhidos.has(x.id)) { if (c) x.color = c; else delete x.color; };
            }
            this.pintar();
            this.salvar();
          }
        }))
      );
    } else if (q === 'agrupa') {
      const c = this.caixa(l);
      this.colocar({
        type: 'group',
        label: 'Grupo',
        x: c.x - 20,
        y: c.y - 40,
        width: c.w + 40,
        height: c.h + 60
      });
    } else if (q === 'vira') {
      menu(
        aqui,
        [['paginas', 'pagina', 'Página'], ...Object.keys(TIPOS).map(t => ['notas', t, 'Ficha: ' + TIPOS[t]])].map(([col, t, n]) => ({
          t: n,
          i: glifo(t),
          f: () => {
            const x = l[0];
            const [cab, ...r] = x.text.trim().split('\n');
            const nome = semMarcas(cab).slice(0, 80) || 'Sem título';
            const id = criar(
              col,
              { titulo: nomeLivre(nome), tipo: t, corpo: r.join('\n').trim() || (semMarcas(cab).length > 80 ? x.text : '') }
            );
            delete x.text;
            x.type = 'file';
            x.file = id;
            x.width = Math.max(260, x.width);
            x.height = Math.max(120, x.height);
            this.pintar();
            this.salvar();
          }
        }))
      );
    } else if (q === 'alinha') {
      const b0 = this.caixa(l);
      const A = (t, f) => ({
        t, f: () => {
          f();
          this.pintar();
          this.salvar();
        }
      });
      const por = k => [...l].sort((a, z) => a[k] - z[k]);
      const fila = (k, t) => {
        let v = b0[k];
        for (const n of por(k)) {
          n[k] = v;
          if (k === 'x') {
            n.y = b0.y;
          } else n.x = b0.x;
          v += n[t] + GRADE * 2;
        }
      };
      menu(
        aqui,
        [
          A('Pela esquerda', () => l.forEach(n => n.x = b0.x)),
          A('Pelo centro', () => l.forEach(n => n.x = Math.round(b0.x + b0.w / 2 - n.width / 2))),
          A('Pela direita', () => l.forEach(n => n.x = b0.x + b0.w - n.width)),
          A('Pelo alto', () => l.forEach(n => n.y = b0.y)),
          A('Pelo meio', () => l.forEach(n => n.y = Math.round(b0.y + b0.h / 2 - n.height / 2))),
          A('Por baixo', () => l.forEach(n => n.y = b0.y + b0.h - n.height)),
          { sep: 1, t: 'Arrumar' },
          A('Em linha', () => fila('x', 'width')),
          A('Em coluna', () => fila('y', 'height')),
          A('Em grade', () => {
            const c = Math.ceil(Math.sqrt(l.length));
            const w = Math.max(...l.map(n => n.width)) + 40;
            const h = Math.max(...l.map(n => n.height)) + 40;
            [...l].sort((a, z) => a.y - z.y || a.x - z.x)
              .forEach((n, i) => {
                n.x = b0.x + i % c * w;
                n.y = b0.y + Math.floor(i / c) * h;
              });
          }),
          A('Mesmo tamanho', () => {
            const w = Math.max(...l.map(n => n.width));
            const h = Math.max(...l.map(n => n.height));
            l.forEach(n => {
              n.width = w;
              n.height = h;
            });
          })
        ]
      );
    } else if (q === 'rotulo' && fio) {
      menu(
        aqui,
        v =>
          [{
            t: v ? `Escrever “${v}”` : 'Deixar sem texto',
            i: icone('certo'),
            f: () => {
              if (v) fio.label = v; else delete fio.label;
              this.fios();
              this.salvar();
            }
          }],
        { busca: 'O que esta ligação diz', valor: fio.label || '' }
      );
    } else if (q === 'direcao' && fio) {
      menu(
        aqui,
        [
          ['Seta para lá', 0, 1],
          ['Seta para cá', 1, 0],
          ['Dos dois lados', 1, 1],
          ['Sem seta', 0, 0]
        ].map(([t, a, z]) => ({
          t,
          f: () => {
            a ? fio.fromEnd = 'arrow' : delete fio.fromEnd;
            z ? delete fio.toEnd : fio.toEnd = 'none';
            this.fios();
            this.salvar();
          }
        }))
      );
    } else if (q === 'laco' && fio) {
      const a = this.cartao(fio.fromNode).file;
      const z = this.cartao(fio.toNode).file;
      if (!guardados.notas.has(a) || !guardados.notas.has(z)) {
        aviso('Laço só existe entre duas fichas. Ligue dois cartões de ficha.');
        return;
      }
      menu(
        aqui,
        Object.entries(LACOS)
          .map(([k, L]) => ({
            t: L.n,
            f: () => {
              if (criarLaco(a, z, k)) {
                aviso('Laço criado: aparece nas duas fichas e no grafo.');
              }
              fio.label = L.n;
              if (L.n === L.inv) {
                fio.toEnd = 'none';
              }
              this.fios();
              this.salvar();
            }
          })),
        { busca: `${item(a).titulo} é o quê de ${item(z).titulo}?`, largo: true }
      );
    }
  }
}
// ---------- trocar arquivos com o Obsidian ----------
const paraCanvas = q =>
  JSON.stringify(
    {
      nodes: q.nodes.map(n => {
        if (n.type !== 'file' || ehImg(n.file)) {
          return n.type === 'file' && /^http/.test(n.file)
            ? { ...copiaDe(n), type: 'link', url: n.file, file: undefined }
            : n;
        }
        const x = item(n.file);
        return {
          ...n,
          file: (x?.titulo || 'Sem título') + (x && ehQuadro(x.id) ? '.canvas' : '.md'),
          codexId: n.file
        };
      }),
      edges: q.edges
    },
    null,
    '\t'
  );
function deCanvas(txt) {
  const d = JSON.parse(txt);
  if (!Array.isArray(d.nodes)) {
    throw new Error('sem nodes');
  }
  return normalQuadro({
    nodes: d.nodes.map(n => {
      if (n.type !== 'file') {
        return n;
      }
      if (ehImg(n.file) || item(n.file)) {
        return n;
      }
      if (item(n.codexId)) {
        return { ...n, file: n.codexId };
      }
      const nome = String(n.file || '').split('/').pop().replace(/\.(md|canvas)$/, '');
      const x = alvoDe(nome);
      return x ? { ...n, file: x.id } : { ...n, type: 'text', text: `[[${nome}]]` };
    }),
    edges: d.edges
  });
}
function quadroDosLacos(id) {
  const n = item(id);
  const qd = criar(
    'quadros',
    {
      titulo: nomeLivre('Laços de ' + n.titulo),
      pai: n.pai,
      nodes: [{
        id: 'centro',
        type: 'file',
        file: id,
        x: -150,
        y: -100,
        width: 300,
        height: 200,
        color: '1'
      }],
      edges: []
    }
  );
  telaSalva.cams[qd] = null;
  montarLacos = qd;
  location.hash = qd;
}
let montarLacos = '';
