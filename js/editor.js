// O editor em blocos: cada bloco aparece pronto e vira texto quando você clica nele (como a edição ao vivo do Obsidian),
// com alça, menu da barra e arrastar (como no Notion). O que fica guardado é sempre markdown.
'use strict';

// ---------- menus que flutuam: usados na página inteira ----------
let mn = null;
function fecharMenu(devolve) { if (!mn) return; const o = mn; mn = null; o.el.remove(); if (devolve) o.antes?.focus?.({ preventScroll: true }); o.fim?.() }
// itens: lista ou função(busca) de { t, d, i, f, on, perigo, sep }. onde: elemento ou { x, y }.
function menu(onde, itens, o = {}) {
  fecharMenu(); const el = document.createElement('div'); el.className = 'menu'; el.setAttribute('role', 'menu'); if (o.largo) el.classList.add('largo');
  el.innerHTML = `${o.tit ? `<p class="mt">${esc(o.tit)}</p>` : ''}${o.busca ? `<input class="mb" autocomplete="off" placeholder="${esc(o.busca)}" aria-label="${esc(o.busca)}" value="${esc(o.valor || '')}">` : ''}<ul></ul>${o.rodape ? `<p class="mr">${o.rodape}</p>` : ''}`;
  document.body.append(el); const ul = $('ul', el), b = $('.mb', el), m = mn = { el, antes: document.activeElement, fim: o.fim, on: 0, l: [] };
  const pinta = () => $$('li[data-m]', ul).forEach((x, i) => { x.classList.toggle('on', i === m.on); if (i === m.on) x.scrollIntoView({ block: 'nearest' }) });
  const lista = () => {
    const q = norm(b?.value.trim()); m.l = typeof itens === 'function' ? itens(b?.value.trim() || '') : itens.filter(x => x && (!q || (!x.sep && norm(x.t).includes(q)))); let k = 0; m.on = Math.max(0, o.busca ? 0 : -1);
    ul.innerHTML = m.l.map(x => x.sep ? `<li class="sep">${esc(x.t || '')}</li>` : `<li role="menuitem" data-m="${k++}" class="${x.perigo ? 'perigo' : ''}">${x.i || ''}<span>${esc(x.t)}</span>${x.d ? `<small>${esc(x.d)}</small>` : ''}${x.on ? ic('certo') : ''}</li>`).join('') || '<li class="vazio">Nada encontrado.</li>'; m.l = m.l.filter(x => !x.sep); pinta();
  };
  const vai = i => { const x = m.l[i]; if (!x) return; if (!x.fica) fecharMenu(true); x.f?.() };
  lista();
  const r = onde instanceof Element ? onde.getBoundingClientRect() : { left: onde.x, right: onde.x, top: onde.y, bottom: onde.y }, w = el.offsetWidth, h = el.offsetHeight;
  el.style.left = Math.max(8, Math.min(r.left, innerWidth - w - 8)) + 'px'; el.style.top = (r.bottom + h + 12 > innerHeight && r.top > h + 12 ? r.top - h - 4 : Math.max(8, Math.min(r.bottom + 4, innerHeight - h - 8))) + 'px';
  el.addEventListener('mousedown', e => { if (!e.target.closest('input')) e.preventDefault() });
  el.addEventListener('click', e => { const li = e.target.closest('[data-m]'); if (li) vai(+li.dataset.m) });
  el.addEventListener('pointermove', e => { const li = e.target.closest('[data-m]'); if (li && +li.dataset.m !== m.on) { m.on = +li.dataset.m; pinta() } });
  b?.addEventListener('input', lista);
  m.tecla = e => {
    const d = e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0;
    if (d && m.l.length) { m.on = (m.on + d + m.l.length) % m.l.length; pinta() } else if (e.key === 'Enter') vai(Math.max(0, m.on)); else if (e.key === 'Escape') fecharMenu(true); else if (e.key === 'Tab') fecharMenu(true); else return false;
    e.preventDefault(); e.stopPropagation(); return true;
  };
  if (b) { b.focus(); b.select() } return m;
}
document.addEventListener('keydown', e => { if (mn) mn.tecla(e) }, true);
document.addEventListener('pointerdown', e => { if (mn && !mn.el.contains(e.target)) fecharMenu() }, true);

// ---------- o que a barra oferece ----------
const TABELA = '| Coluna | Coluna |\n|---|---|\n|  |  |\n|  |  |';
const BLOCOS = [
  { t: 'Texto', v: 'texto', d: 'parágrafo comum' }, { t: 'Título 1', v: 't1', d: '#' }, { t: 'Título 2', v: 't2', d: '##' }, { t: 'Título 3', v: 't3', d: '###' },
  { t: 'Lista', v: 'lista', d: '-' }, { t: 'Lista numerada', v: 'numerada', d: '1.' }, { t: 'Tarefa', v: 'tarefa', d: '[]' }, { t: 'Citação', v: 'citacao', d: '>' },
  { t: 'Destaque', v: 'nota', d: 'caixa de aviso' }, { t: 'Segredo do mestre', v: 'segredo', d: 'some no modo mesa' }, { t: 'Ler em voz alta', v: 'voz', d: 'texto para os jogadores' },
  { t: 'Recolhível', v: 'dobra', d: 'abre e fecha' }, { t: 'Tabela', poe: TABELA }, { t: 'Linha divisória', poe: '---' }, { t: 'Código', v: 'codigo', d: '```' },
  { t: 'Imagem', f: 'imagem', d: 'do computador ou da internet' }, { t: 'Página aqui dentro', f: 'pagina' }, { t: 'Quadro aqui dentro', f: 'quadro' },
  { t: 'Lista de fichas', f: 'fichas', d: 'tabela que se atualiza' }, { t: 'Mostrar uma ficha', f: 'embutir', d: 'dentro deste texto' }, { t: 'Ligar a algo', txt: '[[' }, { t: 'Data de hoje', txt: () => dataHoje() }
];
const VIRA = BLOCOS.filter(b => b.v);

// ---------- sugestões enquanto se escreve: [[, @ e / ----------
const Sug = {
  el: null, ta: null, ops: [], on: 0,
  fechar() { this.el?.remove(); this.el = null; this.ops = [] },
  ver(ta, ed) {
    const antes = ta.value.slice(0, ta.selectionStart); let m, ops = [];
    if (m = antes.match(/\[\[([^\]\n|]*)$/) || antes.match(/(?:^|[\s(])@([^\s@\]\[|]{0,30})$/)) {
      const q = norm(m[1]), arroba = m[0].includes('@') && !m[0].startsWith('[['), ini = antes.length - m[1].length - (arroba ? 1 : 0), poe = t => this.por(ta, ini, (arroba ? '[[' : '') + t + ']]', !arroba);
      ops = todos().filter(n => norm(n.titulo).includes(q)).sort((a, b) => norm(b.titulo).startsWith(q) - norm(a.titulo).startsWith(q) || (q ? a.titulo.length - b.titulo.length : b.editado - a.editado)).slice(0, 8).map(n => ({ h: glifoDe(n) + `<span>${esc(n.titulo)}</span><small>${esc(nomeTipo(n))}</small>`, f: () => poe(n.titulo) }));
      const novo = m[1].trim(); if (novo && !alvoDe(novo)) { const pai = ed?.dono && !ehQuadro(ed.dono) ? ed.dono : ''; ops.push({ h: `${ic('mais')}<span>Criar a página “${esc(novo)}”</span>`, f: () => { criar('paginas', { titulo: novo, pai }); poe(novo) } }, { h: `${ic('mais')}<span>Criar a ficha “${esc(novo)}”</span>`, f: () => { criar('notas', { titulo: novo, tipo: 'personagem' }); poe(novo) } }) }
    } else if (ed?.bloco && (m = antes.match(/(?:^|\s)\/([^\s\/]{0,14})$/))) {
      const q = norm(m[1]), ini = antes.length - m[1].length - 1; ops = BLOCOS.filter(b => norm(b.t).includes(q)).map(b => ({ h: `<span>${b.t}</span>${b.d ? `<small>${esc(b.d)}</small>` : ''}`, f: () => { this.por(ta, ini, ''); ed.bloco(b) } }));
    }
    this.fechar(); if (!ops.length) return; this.ta = ta; this.ops = ops; this.on = 0;
    const el = this.el = document.createElement('ul'); el.className = 'menu sug'; el.innerHTML = ops.map((o, i) => `<li data-s="${i}" class="${i ? '' : 'on'}">${o.h}</li>`).join(''); document.body.append(el);
    const p = posCursor(ta), r = ta.getBoundingClientRect(), z = r.width / (ta.offsetWidth || 1), x = r.left + p.x * z, y = r.top + p.y * z;
    el.style.left = Math.max(8, Math.min(x, innerWidth - el.offsetWidth - 8)) + 'px'; el.style.top = (y + el.offsetHeight + 10 > innerHeight ? Math.max(8, y - el.offsetHeight - 30 * z) : y + 4) + 'px';
    el.onmousedown = e => { e.preventDefault(); const li = e.target.closest('[data-s]'); if (li) this.usar(+li.dataset.s) };
  },
  por(ta, ini, t, come) { const fim = ta.selectionStart; trocar(ta, ini, fim + (come && ta.value.slice(fim, fim + 2) === ']]' ? 2 : 0), t) },
  usar(i) { const o = this.ops[i]; this.fechar(); o?.f(); this.fechar() },
  tecla(e) {
    if (!this.el) return false; const d = e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0;
    if (d) { this.on = (this.on + d + this.ops.length) % this.ops.length; [...this.el.children].forEach((x, i) => x.classList.toggle('on', i === this.on)); this.el.children[this.on].scrollIntoView({ block: 'nearest' }) }
    else if (e.key === 'Enter' || e.key === 'Tab') this.usar(this.on); else if (e.key === 'Escape') this.fechar(); else return false;
    e.preventDefault(); e.stopPropagation(); return true;
  }
};
// barrinha que aparece quando um trecho é selecionado
const Fmt = {
  el: null, fechar() { this.el?.remove(); this.el = null },
  ver(ta) {
    this.fechar(); if (!ta || ta.selectionStart === ta.selectionEnd || document.activeElement !== ta) return; const el = this.el = document.createElement('div'); el.className = 'menu fmt';
    el.innerHTML = [['**', '<b>N</b>', 'Negrito (Ctrl+B)'], ['*', '<i>I</i>', 'Itálico (Ctrl+I)'], ['~~', '<s>R</s>', 'Riscado'], ['==', '<mark>M</mark>', 'Marcar'], ['[[', ic('elo'), 'Ligar']].map(([k, h, t]) => `<button data-x="${k}" title="${t}" aria-label="${t}">${h}</button>`).join(''); document.body.append(el);
    const p = posCursor(ta), r = ta.getBoundingClientRect(), z = r.width / (ta.offsetWidth || 1); el.style.left = Math.max(8, Math.min(r.left + p.x * z - 40, innerWidth - el.offsetWidth - 8)) + 'px'; el.style.top = Math.max(8, r.top + p.y * z - 68 * z) + 'px';
    el.onmousedown = e => { e.preventDefault(); const b = e.target.closest('[data-x]'); if (b) envolver(ta, b.dataset.x) };
  }
};
function envolver(ta, x) {
  const a = ta.selectionStart, z = ta.selectionEnd, s = ta.value.slice(a, z), y = x === '[[' ? ']]' : x, v = ta.value;
  if (v.slice(a - x.length, a) === x && v.slice(z, z + y.length) === y) { trocar(ta, a - x.length, z + y.length, s); ta.setSelectionRange(a - x.length, z - x.length) } else { trocar(ta, a, z, x + s + y); ta.setSelectionRange(a + x.length, a + x.length + s.length) }
}
document.addEventListener('selectionchange', () => { const a = document.activeElement; if (a?.classList?.contains('ed')) { clearTimeout(Fmt.t); Fmt.t = setTimeout(() => Fmt.ver(a), 180) } else Fmt.fechar() });

// ---------- blocos ----------
const PREF = /^(\s*(?:[-*]|\d+[.)])\s+(?:\[[ xX]\]\s?)?|#{1,3}\s+|>\s?)/, ehItem = r => ITEM.test(r) && !LINHA.test(r);
const tipoBloco = r => /^\s*```/.test(r) ? 'codigo' : /^\s*\|/.test(r) ? 'tabela' : /^#\s/.test(r) ? 't1' : /^##\s/.test(r) ? 't2' : /^###\s/.test(r) ? 't3' : LINHA.test(r) ? 'linha' : TAREFA.test(r) && !/^>/.test(r) ? 'tarefa' : ITEM.test(r) ? 'item' : /^>\s?\[!/.test(r) ? 'destaque' : /^>/.test(r) ? 'citacao' : /^!\[/.test(r) ? 'imagem' : 'texto';
function partir(src) { // markdown → blocos; salto = quantas quebras de linha há até o próximo
  const L = src.replace(/\r/g, '').split('\n'), B = []; let i = 0;
  while (i < L.length) {
    if (!L[i].trim()) { if (B.length) B.at(-1).salto++; i++; continue }
    const a = [L[i]], enquanto = f => { while (++i < L.length && f(L[i])) a.push(L[i]) };
    if (/^\s*```/.test(L[i])) { enquanto(l => !/^\s*```\s*$/.test(l)); if (i < L.length) a.push(L[i++]) }
    else if (/^\s*\|/.test(L[i])) enquanto(l => /^\s*\|/.test(l)); else if (/^>/.test(L[i])) enquanto(l => /^>/.test(l));
    else if (ESPECIAL(L[i])) i++; else enquanto(l => !ESPECIAL(l));
    B.push({ raw: a.join('\n'), salto: 1 });
  }
  return B;
}
const salto = (a, b) => ehItem(a) && ehItem(b) ? 1 : 2;
const celulas = l => l.trim().replace(/^\||\|$/g, '').split(/\|(?![^\[]*\]\])/).map(c => c.trim());
class Editor {
  constructor(el, { valor, guardar, dono = '', dica = '' }) {
    Object.assign(this, { el, guardar, dono, dica, foco: -1, marcados: new Set(), hist: [valor], hi: 0, quando: 0 }); el._ed = this; el.classList.add('blocos'); el.tabIndex = -1; this.b = partir(valor); this.pintar();
    el.addEventListener('click', e => this.clique(e)); el.addEventListener('pointerdown', e => this.pega(e)); el.addEventListener('pointerup', () => setTimeout(() => this.varios())); el.addEventListener('keydown', e => this.tecla(e));
    el.addEventListener('input', e => this.digitou(e)); el.addEventListener('focusin', e => this.entrouCelula(e)); el.addEventListener('focusout', e => this.saiu(e)); el.addEventListener('paste', e => this.colou(e)); el.addEventListener('copy', e => this.copiou(e)); el.addEventListener('cut', e => { if (this.copiou(e)) this.apagarMarcados() });
    el.addEventListener('change', e => { if (e.target.matches('input[data-ln]')) { e.stopPropagation(); const i = this.de(e.target); this.b[i].raw = marcar(this.b[i].raw, +e.target.dataset.ln, e.target.checked); e.target.nextElementSibling?.classList.toggle('feito', e.target.checked); this.salvar() } });
    el.addEventListener('dragover', e => { if (e.dataTransfer.types.includes('Files')) e.preventDefault() }); el.addEventListener('drop', async e => { const f = [...e.dataTransfer.files].filter(x => /^image\//.test(x.type)); if (!f.length) return; e.preventDefault(); const i = this.de(e.target); await this.imagens(f, i < 0 ? this.b.length - 1 : i) });
  }
  get ta() { return $('textarea.ed', this.el) }
  de(alvo) { const x = alvo.closest?.('.bl'); return x && this.el.contains(x) ? +x.dataset.i : -1 }
  texto() { const c = this.b.filter(b => b.raw.trim()); return c.map((b, i) => i < c.length - 1 ? b.raw + '\n'.repeat(Math.max(b.salto, tipoBloco(b.raw) === tipoBloco(c[i + 1].raw) && !ehItem(b.raw) && !/^t\d|linha|imagem/.test(tipoBloco(b.raw)) ? 2 : 1)) : b.raw).join('') }
  salvar(junto) {
    const t = this.texto(), agora = Date.now(); if (t === this.hist[this.hi]) return; this.hist.length = this.hi + 1;
    if (junto && agora - this.quando < 800 && this.hi) this.hist[this.hi] = t; else { this.hist.push(t); if (this.hist.length > 200) this.hist.shift(); this.hi = this.hist.length - 1 } this.quando = agora; this.guardar(t);
  }
  voltar(d) { const h = this.hi + d; if (h < 0 || h >= this.hist.length) return; const i = this.foco; this.hi = h; this.quando = 0; this.b = partir(this.hist[h]); this.foco = -1; this.pintar(); this.guardar(this.hist[h]); if (i >= 0) this.focar(Math.min(i, this.b.length - 1)) }
  html(b) {
    const t = tipoBloco(b.raw); if (t === 'tabela') return this.tabela(b.raw);
    if (!b.raw.trim()) return `<p class="oco">${this.b.length === 1 ? esc(this.dica) : ''}</p>`; return md(ehItem(b.raw) ? b.raw.trimStart() : b.raw);
  }
  caixa(b, i) {
    const t = tipoBloco(b.raw), ind = ehItem(b.raw) ? Math.floor(b.raw.match(/^\s*/)[0].replace(/\t/g, '  ').length / 2) : 0;
    return `<div class="bl b-${t}${this.marcados.has(i) ? ' marcado' : ''}" data-i="${i}" style="--ind:${ind}"><span class="alca" contenteditable="false"><button data-mais title="Novo bloco abaixo" aria-label="Novo bloco abaixo" tabindex="-1">${ic('mais')}</button><button data-alca title="Arraste para mover, clique para o menu" aria-label="Menu do bloco" tabindex="-1">${ic('alca')}</button></span><div class="cx">${this.html(b)}</div></div>`;
  }
  pintar() { if (!this.b.length) this.b = [{ raw: '', salto: 1 }]; this.mexendo = true; this.el.innerHTML = this.b.map((b, i) => this.caixa(b, i)).join('') + '<div class="fim"></div>'; this.mexendo = false }
  pintarUm(i) { const x = this.el.children[i]; if (!x || !this.b[i]) return; this.mexendo = true; const d = document.createElement('div'); d.innerHTML = this.caixa(this.b[i], i); x.replaceWith(d.firstChild); this.mexendo = false }
  marca(l) { this.marcados = new Set(l); $$(':scope > .bl', this.el).forEach((x, i) => x.classList.toggle('marcado', this.marcados.has(i))) }
  soltar() { const i = this.foco; if (i < 0) return; this.foco = -1; Sug.fechar(); Fmt.fechar(); if (this.b[i]) { const p = partir(this.b[i].raw); if (p.length > 1) { p.at(-1).salto = this.b[i].salto; this.b.splice(i, 1, ...p); this.pintar() } else this.pintarUm(i) } }
  focar(i, pos = 1e9) {
    if (i < 0 || i >= this.b.length) return; if (this.foco !== i) this.soltar(); this.marca([]);
    if (tipoBloco(this.b[i].raw) === 'tabela') { $('td,th', this.el.children[i])?.focus(); return } if (tipoBloco(this.b[i].raw) === 'linha') { this.marca([i]); this.el.focus({ preventScroll: true }); return }
    const x = this.el.children[i], ta = document.createElement('textarea'); ta.className = 'ed'; ta.rows = 1; ta.value = this.b[i].raw; ta.spellcheck = true; ta.setAttribute('aria-label', 'Bloco de texto'); if (this.b.length === 1) ta.placeholder = this.dica;
    this.mexendo = true; x.classList.add('foco'); $('.cx', x).replaceChildren(ta); this.mexendo = false; this.foco = i; altura(ta); ta.focus({ preventScroll: true }); pos = Math.min(pos, ta.value.length); ta.setSelectionRange(pos, pos); x.scrollIntoView({ block: 'nearest' });
  }
  novo(i, raw = '', pos = 1e9) { const ant = this.b[i]; if (ant) ant.salto = salto(ant.raw, raw); this.b.splice(i + 1, 0, { raw, salto: this.b[i + 1] ? salto(raw, this.b[i + 1].raw) : 1 }); this.foco = -1; this.pintar(); this.salvar(); this.focar(i + 1, pos) }
  clique(e) {
    const t = e.target; if (t.closest('.alca')) { const i = this.de(t); if (t.closest('[data-mais]')) { this.soltar(); this.novo(i, '/'); Sug.ver(this.ta, this) } return }
    const tb = t.closest('[data-tb]'); if (tb) { this.mexerTabela(this.de(tb), tb.dataset.tb); return }
    if (t.closest('a,button,input,textarea,summary,td,th,.embutida')) return; if (!getSelection().isCollapsed) return;
    if (t.closest('.fim') || t === this.el) { const u = this.b.length - 1; if (!this.b[u].raw.trim()) this.focar(u); else this.novo(u); return }
    const i = this.de(t); if (i < 0) return; if (e.shiftKey && this.ultimo != null) { const a = Math.min(this.ultimo, i), z = Math.max(this.ultimo, i); this.soltar(); this.marca(Array.from({ length: z - a + 1 }, (_, k) => a + k)); this.el.focus({ preventScroll: true }); return }
    this.ultimo = i; this.focar(i, this.pontoNoTexto(e, i));
  }
  pontoNoTexto(e, i) { // onde o clique caiu, contado no texto com as marcas
    const raw = this.b[i].raw, cx = $('.cx', this.el.children[i]); let no, off; if (document.caretPositionFromPoint) { const p = document.caretPositionFromPoint(e.clientX, e.clientY); no = p?.offsetNode; off = p?.offset } else { const r = document.caretRangeFromPoint?.(e.clientX, e.clientY); no = r?.startContainer; off = r?.startOffset }
    if (!no || !cx.contains(no)) return 1e9; const r = document.createRange(); r.setStart(cx, 0); r.setEnd(no, off); let k = raw.match(PREF)?.[0].length || 0; for (const c of r.toString()) { let j = k; while (j < raw.length && raw[j] !== c) j++; if (j < raw.length) k = j + 1 } return k;
  }
  varios() { // arrastou o mouse por vários blocos: seleciona os blocos inteiros
    const s = getSelection(); if (s.isCollapsed || !this.el.contains(s.anchorNode) || !this.el.contains(s.focusNode)) return; const no = n => this.de(n.nodeType === 1 ? n : n.parentElement); let a = no(s.anchorNode), z = no(s.focusNode); if (a < 0 || z < 0 || a === z) return;
    if (a > z) [a, z] = [z, a]; s.removeAllRanges(); this.soltar(); this.marca(Array.from({ length: z - a + 1 }, (_, k) => a + k)); this.el.focus({ preventScroll: true });
  }
  pega(e) {
    if (this.marcados.size && !e.target.closest('.alca')) this.marca([]);
    const h = e.target.closest('[data-alca]'); if (!h || e.button) return; e.preventDefault(); const i = this.de(h), y0 = e.clientY; let alvo = null, guia = null, andou = false; this.soltar();
    const move = ev => {
      if (!andou && Math.abs(ev.clientY - y0) < 5) return; if (!andou) { andou = true; guia = document.createElement('div'); guia.className = 'guia'; document.body.append(guia); if (!this.marcados.has(i)) this.marca([i]) }
      const c = $$(':scope > .bl', this.el); alvo = c.length; for (let k = 0; k < c.length; k++) { const r = c[k].getBoundingClientRect(); if (ev.clientY < r.top + r.height / 2) { alvo = k; break } }
      const r = (c[alvo] || c.at(-1)).getBoundingClientRect(); Object.assign(guia.style, { left: r.left + 'px', width: r.width + 'px', top: (c[alvo] ? r.top : r.bottom) - 1 + 'px' });
    }, fim = () => {
      removeEventListener('pointermove', move); removeEventListener('pointerup', fim); removeEventListener('pointercancel', fim); guia?.remove(); if (!andou) { this.menuBloco(i, h); return } if (alvo === null) return;
      const ids = [...this.marcados].sort((a, b) => a - b), leva = ids.map(k => this.b[k]), ref = this.b.slice(alvo).find(x => !leva.includes(x)); this.b = this.b.filter(x => !leva.includes(x)); const p = ref ? this.b.indexOf(ref) : this.b.length; this.b.splice(p, 0, ...leva);
      this.b.forEach((x, k) => { if (this.b[k + 1]) x.salto = salto(x.raw, this.b[k + 1].raw) }); this.marcados = new Set(leva.map((_, k) => p + k)); this.pintar(); this.salvar(); this.el.focus({ preventScroll: true });
    };
    addEventListener('pointermove', move); addEventListener('pointerup', fim); addEventListener('pointercancel', fim);
  }
  menuBloco(i, onde) {
    const ids = this.marcados.has(i) ? [...this.marcados].sort((a, b) => a - b) : [i], t = tipoBloco(this.b[i].raw); if (!this.marcados.has(i)) this.marca([i]); this.el.focus({ preventScroll: true });
    menu(onde, [t !== 'tabela' && t !== 'linha' && { t: 'Editar o texto', i: ic('lapis'), f: () => this.focar(i) }, { t: 'Duplicar', d: 'Ctrl+D', i: ic('copia'), f: () => this.duplicar(ids) }, { t: 'Copiar', d: 'Ctrl+C', i: ic('texto'), f: () => navigator.clipboard?.writeText(ids.map(k => this.b[k].raw).join('\n')).catch(() => { }) }, { t: 'Virar uma página', i: glifo('pagina'), f: () => this.viraPagina(ids) }, { t: 'Apagar', d: 'Del', i: ic('lixo'), perigo: true, f: () => this.apagarMarcados(ids) },
    ...(['tabela', 'linha', 'imagem'].includes(t) ? [] : [{ sep: 1, t: 'Transformar em' }, ...VIRA.map(b => ({ t: b.t, on: b.v === t, f: () => { this.virar(ids, b.v) } }))])], { busca: 'O que fazer com este bloco' });
  }
  duplicar(ids) { const c = ids.map(k => ({ ...this.b[k] })); this.b[ids.at(-1)].salto = salto(this.b[ids.at(-1)].raw, c[0].raw); this.b.splice(ids.at(-1) + 1, 0, ...c); this.foco = -1; this.pintar(); this.salvar() }
  apagarMarcados(ids = [...this.marcados]) { const p = Math.min(...ids), s = new Set(ids); this.b = this.b.filter((_, k) => !s.has(k)); this.foco = -1; this.marcados = new Set(); this.pintar(); this.salvar(); this.focar(Math.max(0, p - 1)) }
  viraPagina(ids) { const t = ids.map(k => this.b[k].raw).join('\n'), [l, ...r] = t.split('\n'), titulo = nomeLivre(semMarcas(l).slice(0, 80) || 'Página nova'); criar('paginas', { titulo, corpo: r.join('\n').trim() || (semMarcas(l).length > 80 ? t : ''), pai: ehQuadro(this.dono) ? '' : this.dono }); this.b.splice(ids[0], ids.length, { raw: `[[${titulo}]]`, salto: 2 }); this.marcados = new Set(); this.pintar(); this.salvar() }
  puro(raw) { const t = tipoBloco(raw); if (t === 'codigo') return raw.replace(/^\s*```.*\n?/, '').replace(/\n?\s*```\s*$/, ''); if (t === 'destaque') return raw.replace(/^>\s?\[![\w-]+\][+-]?\s*/, '').replace(/^>\s?/gm, '').trim(); if (t === 'citacao') return raw.replace(/^>\s?/gm, ''); return raw.replace(PREF, '') }
  virar(ids, v) {
    const n = []; for (const k of ids) {
      const c = this.puro(this.b[k].raw), L = c.split('\n'), um = L.join(' '), cita = c.replace(/^/gm, '> '), add = r => n.push({ raw: r, salto: 1 });
      if (v === 'texto') add(c); else if (/^t\d/.test(v)) add('#'.repeat(+v[1]) + ' ' + um); else if (v === 'lista') L.forEach(l => add('- ' + l)); else if (v === 'numerada') L.forEach((l, j) => add(`${n.length + 1}. ` + l)); else if (v === 'tarefa') L.forEach(l => add('- [ ] ' + l)); else if (v === 'citacao') add(cita); else if (v === 'codigo') add('```\n' + c + '\n```'); else if (v === 'dobra') add(`> [!nota]- ${L[0] || 'Abra para ver'}\n> ${L.slice(1).join('\n> ')}`); else add(`> [!${v}]\n${cita}`);
    }
    const p = ids[0]; this.b.splice(p, ids.length, ...n); for (let k = Math.max(0, p - 1); k < p + n.length; k++) if (this.b[k + 1]) this.b[k].salto = salto(this.b[k].raw, this.b[k + 1].raw); this.foco = -1; this.marcados = new Set(); this.pintar(); this.salvar(); this.focar(p + n.length - 1, v === 'codigo' ? 4 + n.at(-1).raw.length - 8 : 1e9);
  }
  bloco(b) { // escolha do menu da barra
    const i = this.foco; if (i < 0) return; const vazio = !this.b[i].raw.trim();
    if (b.v) return this.virar([i], b.v);
    if (b.txt) { const ta = this.ta, p = ta.selectionStart; trocar(ta, p, p, typeof b.txt === 'function' ? b.txt() : b.txt); return }
    const poe = (raw, depois) => { const k = vazio ? i : i + 1; this.b.splice(k, vazio ? 1 : 0, { raw, salto: 2 }); if (!vazio) this.b[i].salto = 2; this.foco = -1; if (!this.b[k + 1]) this.b.push({ raw: '', salto: 1 }); this.pintar(); this.salvar(); depois ? depois(k) : this.focar(k + 1) };
    if (b.poe) return poe(b.poe, b.poe === TABELA ? k => this.focar(k) : null);
    const r = this.ta.getBoundingClientRect(), aqui = { x: r.left, y: r.top + 24 };
    if (b.f === 'pagina' || b.f === 'quadro') { const col = b.f === 'pagina' ? 'paginas' : 'quadros', titulo = nomeLivre(b.f === 'pagina' ? 'Página nova' : 'Quadro novo'), pai = this.dono; const id = criar(col, { titulo, pai }); poe(`[[${titulo}]]`, () => { gravarTudo(); novoAberto = id; location.hash = id }) }
    else if (b.f === 'imagem') menu(aqui, q => [/^https?:\/\/\S+$/.test(q) && { t: 'Usar este endereço', i: ic('elo'), f: () => poe(`![](${q})`) }, { t: 'Escolher do computador', i: ic('imagem'), f: async () => { const f = await pedirArquivo('image/*', true); if (f.length) await this.imagens(f, i, vazio) } }].filter(Boolean), { busca: 'Cole o endereço de uma imagem' });
    else if (b.f === 'fichas') menu(aqui, [...Object.keys(TIPOS), 'pagina'].map(t => ({ t: t === 'pagina' ? 'Páginas' : PLURAL[t], i: glifo(t), f: () => poe('```fichas\ntipo: ' + t + '\nver: tabela\n```') })), { busca: 'Fichas de que tipo' });
    else if (b.f === 'embutir') menuCoisas(aqui, n => poe(`![[${n.titulo}]]`));
  }
  async imagens(arqs, i, troca) { let k = i; for (const f of arqs) { const r = await IMG.deArquivo(f); if (!r) continue; const raw = `![${f.name?.replace(/\.\w+$/, '').replace(/[\[\]|]/g, '') || ''}](${r.ref})`; if (troca && this.b[k] && !this.b[k].raw.trim()) { this.b[k].raw = raw; troca = false } else { if (this.b[k]) this.b[k].salto = 2; this.b.splice(++k, 0, { raw, salto: 2 }) } } this.foco = -1; if (!this.b[k + 1]) this.b.push({ raw: '', salto: 1 }); this.pintar(); this.salvar() }
  digitou(e) {
    const t = e.target; if (t.matches('td,th')) { this.guardaCelula(t); return } if (!t.classList.contains('ed') || this.foco < 0) return; const i = this.foco, x = this.el.children[i];
    if (/^\[\]\s$/.test(t.value)) { t.value = '- [ ] ' }
    this.b[i].raw = t.value; const p = partir(t.value);
    if (p.length > 1) { // colou ou formou mais de um bloco: separa e mantém o cursor no lugar
      let cur = t.selectionStart, k = 0; while (k < p.length - 1 && cur > p[k].raw.length) { cur -= p[k].raw.length + p[k].salto; k++ } p.at(-1).salto = this.b[i].salto; this.b.splice(i, 1, ...p); this.foco = -1; this.pintar(); this.salvar(true); this.focar(i + k, Math.max(0, cur)); return;
    }
    const cl = 'bl b-' + tipoBloco(t.value) + ' foco'; if (x.className !== cl) x.className = cl; altura(t); this.salvar(true); Sug.ver(t, this);
  }
  saiu(e) { if (this.mexendo) return; if (e.target.matches?.('td,th')) { const c = this.cel; if (c) { const r = this.b[c.i] && celulas(this.linhas(c.i)[c.r] || ''); this.mexendo = true; e.target.innerHTML = inline(r?.[c.c] || ''); this.mexendo = false } return } if (e.target.classList.contains('ed') && e.target === this.ta) setTimeout(() => { if (this.foco >= 0 && document.activeElement !== this.ta && document.hasFocus()) this.soltar() }) }
  colou(e) {
    const t = e.target, f = [...(e.clipboardData?.files || [])].filter(x => /^image\//.test(x.type)); if (f.length) { e.preventDefault(); const i = this.foco >= 0 ? this.foco : this.b.length - 1; this.imagens(f, i, true); return }
    if (t.classList.contains('ed')) { const u = e.clipboardData.getData('text/plain').trim(); if (/^https?:\/\/\S+$/.test(u) && t.selectionStart !== t.selectionEnd) { e.preventDefault(); trocar(t, t.selectionStart, t.selectionEnd, `[${t.value.slice(t.selectionStart, t.selectionEnd)}](${u})`) } }
    else if (this.marcados.size) { e.preventDefault(); const p = partir(e.clipboardData.getData('text/plain')), k = Math.max(...this.marcados); if (!p.length) return; this.b[k].salto = salto(this.b[k].raw, p[0].raw); this.b.splice(k + 1, 0, ...p); this.marcados = new Set(p.map((_, j) => k + 1 + j)); this.pintar(); this.salvar(); this.el.focus({ preventScroll: true }) }
  }
  copiou(e) { if (!this.marcados.size || e.target.classList?.contains('ed')) return false; e.preventDefault(); const l = [...this.marcados].sort((a, b) => a - b).map(k => this.b[k]); e.clipboardData.setData('text/plain', l.map((b, i) => i < l.length - 1 ? b.raw + '\n'.repeat(b.salto) : b.raw).join('')); return true }
  tecla(e) {
    if (e.isComposing) return; const t = e.target, ctrl = e.ctrlKey || e.metaKey, k = e.key;
    if (ctrl && !e.altKey && (k.toLowerCase() === 'z' || k.toLowerCase() === 'y')) { e.preventDefault(); this.voltar(k.toLowerCase() === 'y' || e.shiftKey ? 1 : -1); return }
    if (t.matches('td,th')) return this.teclaCelula(e);
    if (t === this.el && this.marcados.size) {
      const l = [...this.marcados].sort((a, b) => a - b); if (k === 'Delete' || k === 'Backspace') { e.preventDefault(); this.apagarMarcados() } else if (k === 'Escape') this.marca([]); else if (k === 'Enter') { e.preventDefault(); this.focar(l[0]) } else if (ctrl && k.toLowerCase() === 'd') { e.preventDefault(); this.duplicar(l) } else if (ctrl && k.toLowerCase() === 'a') { e.preventDefault(); this.marca(this.b.map((_, i) => i)) }
      else if (k === 'ArrowUp' || k === 'ArrowDown') { e.preventDefault(); const d = k === 'ArrowUp' ? -1 : 1, x = d < 0 ? l[0] - 1 : l.at(-1) + 1; if (this.b[x]) { this.marca(e.shiftKey ? [...l, x] : []); if (!e.shiftKey) this.focar(x) } } return;
    }
    if (!t.classList.contains('ed') || this.foco < 0 || Sug.tecla(e)) return;
    const i = this.foco, v = t.value, a = t.selectionStart, z = t.selectionEnd, tp = tipoBloco(v), pre = v.match(PREF)?.[0] || '';
    if (ctrl && !e.altKey && 'bi'.includes(k.toLowerCase())) { e.preventDefault(); envolver(t, k.toLowerCase() === 'b' ? '**' : '*'); return }
    if (ctrl && k.toLowerCase() === 'd') { e.preventDefault(); this.soltar(); this.duplicar([i]); this.focar(i + 1); return }
    if (ctrl && k.toLowerCase() === 'a' && a === 0 && z === v.length) { e.preventDefault(); this.soltar(); this.marca(this.b.map((_, j) => j)); this.el.focus({ preventScroll: true }); return }
    if (ctrl && k === 'Enter' && tp === 'tarefa') { e.preventDefault(); trocar(t, 0, v.length, marcar(v, 0, v.match(TAREFA)[2] === ' ')); return }
    if (e.altKey && (k === 'ArrowUp' || k === 'ArrowDown')) { e.preventDefault(); const j = i + (k === 'ArrowUp' ? -1 : 1); if (!this.b[j]) return; [this.b[i], this.b[j]] = [this.b[j], this.b[i]]; this.foco = -1; this.pintar(); this.salvar(); this.focar(j, a); return }
    if (k === 'Escape') { e.preventDefault(); this.soltar(); this.marca([i]); this.el.focus({ preventScroll: true }); return }
    if (k === 'Enter') {
      if (e.shiftKey && !ehItem(v) && !/^t\d/.test(tp)) return; if (tp === 'codigo' && !ctrl) { if (a === v.length && /\n\s*```\s*$/.test(v)) { e.preventDefault(); this.novo(i) } return } e.preventDefault();
      if ((tp === 'citacao' || tp === 'destaque') && !ctrl) { const l = v.slice(v.lastIndexOf('\n', a - 1) + 1, a); if (/^>\s*$/.test(l) && a === v.length) { trocar(t, Math.max(0, a - l.length - 1), a, ''); this.novo(i); return } trocar(t, a, z, '\n> '); return }
      if (ehItem(v) && !v.slice(pre.length).trim()) { if (/^\s{2}/.test(v)) trocar(t, 0, v.length, v.replace(/^\s{1,2}/, '')); else trocar(t, 0, v.length, ''); return }
      const depois = v.slice(z), n = v.match(/^(\s*)(\d+)([.)])/), p2 = ehItem(v) ? (n ? `${n[1]}${+n[2] + 1}${n[3]} ` : pre.replace(/\[[xX]\]/, '[ ]')) : '';
      if (a <= pre.length && a === z && v.length > pre.length) { this.b.splice(i, 0, { raw: ehItem(v) ? pre : '', salto: ehItem(v) ? 1 : 2 }); this.foco = -1; this.pintar(); this.salvar(); this.focar(i + 1, pre.length); return }
      this.b[i].raw = v.slice(0, a); this.novo(i, p2 + depois, p2.length); return;
    }
    if (k === 'Tab' && ehItem(v)) { e.preventDefault(); const nv = e.shiftKey ? v.replace(/^( {1,2}|\t)/, '') : '  ' + v; if (nv === v || (!e.shiftKey && !ehItem(this.b[i - 1]?.raw || ''))) return; this.b[i].raw = nv; this.foco = -1; this.pintarUm(i); this.salvar(); this.focar(i, Math.max(0, a + nv.length - v.length)); return }
    if (k === 'Tab' && tp === 'codigo') { e.preventDefault(); trocar(t, a, z, '  '); return }
    if (k === 'Backspace' && a === z && a <= pre.length && (a === pre.length || a === 0) && (pre || a === 0)) {
      if (pre && a === pre.length && tp !== 'destaque') { e.preventDefault(); const r = /^\s{2}/.test(v) ? v.replace(/^\s{2}/, '') : tp === 'citacao' ? v.replace(/^>\s?/gm, '') : v.slice(pre.length); trocar(t, 0, v.length, r); const p = Math.max(0, a - (v.length - r.length)); t.setSelectionRange(p, p); return }
      if (a) return; e.preventDefault(); if (!i) return; const ant = this.b[i - 1], ta = tipoBloco(ant.raw); if (!v.trim()) { this.b.splice(i, 1); this.foco = -1; this.pintar(); this.salvar(); this.focar(i - 1); return }
      if (ta === 'linha' || !ant.raw.trim()) { this.b.splice(i - 1, 1); this.foco = -1; this.pintar(); this.salvar(); this.focar(i - 1, 0); return } if (/tabela|codigo|imagem/.test(ta)) { this.focar(i - 1); return }
      const p = ant.raw.length; ant.raw += v; ant.salto = this.b[i].salto; this.b.splice(i, 1); this.foco = -1; this.pintar(); this.salvar(); this.focar(i - 1, p); return;
    }
    if (k === 'Delete' && a === z && a === v.length && this.b[i + 1] && !/tabela|codigo|imagem|linha|destaque/.test(tipoBloco(this.b[i + 1].raw))) { e.preventDefault(); this.b[i].raw = v + this.puro(this.b[i + 1].raw); this.b[i].salto = this.b[i + 1].salto; this.b.splice(i + 1, 1); this.foco = -1; this.pintar(); this.salvar(); this.focar(i, a); return }
    if (e.shiftKey || ctrl || e.altKey || a !== z) return;
    if (k === 'ArrowLeft' && !a && i) { e.preventDefault(); this.focar(i - 1) } else if (k === 'ArrowRight' && a === v.length && this.b[i + 1]) { e.preventDefault(); this.focar(i + 1, 0) }
    else if (k === 'ArrowUp' || k === 'ArrowDown') { const alt = parseFloat(getComputedStyle(t).lineHeight) || 24, y = posCursor(t).y; if (k === 'ArrowUp' && y <= alt * 1.6 && i) { e.preventDefault(); this.focar(i - 1) } else if (k === 'ArrowDown' && y >= t.scrollHeight - alt * .6 && this.b[i + 1]) { e.preventDefault(); this.focar(i + 1, a) } }
  }
  // ---------- tabelas: cada célula se edita no lugar ----------
  linhas(i) { return this.b[i].raw.split('\n').filter((l, k) => !/^\s*\|?\s*:?-{2,}/.test(l)) }
  tabela(raw) {
    const R = raw.split('\n').filter(l => !/^\s*\|?\s*:?-{2,}/.test(l)).map(celulas), n = Math.max(...R.map(r => r.length)), cel = (r, c, t) => `<${t} contenteditable="plaintext-only" data-r="${r}" data-c="${c}">${inline(R[r][c] || '')}</${t}>`;
    return `<div class="scroll"><table><thead><tr>${Array.from({ length: n }, (_, c) => cel(0, c, 'th')).join('')}</tr></thead><tbody>${R.slice(1).map((_, r) => `<tr>${Array.from({ length: n }, (_, c) => cel(r + 1, c, 'td')).join('')}</tr>`).join('')}</tbody></table></div><div class="tbb">${[['l+', '+ linha'], ['c+', '+ coluna'], ['l-', 'tirar linha'], ['c-', 'tirar coluna']].map(([k, t]) => `<button class="mini" data-tb="${k}">${t}</button>`).join('')}</div>`;
  }
  entrouCelula(e) { const t = e.target; if (!t.matches?.('td,th') || this.mexendo) return; const i = this.de(t); if (i < 0 || !t.dataset.r) return; if (this.foco >= 0) { this.soltar() } this.cel = { i, r: +t.dataset.r, c: +t.dataset.c }; const v = celulas(this.linhas(i)[this.cel.r] || '')[this.cel.c] || ''; if (t.textContent !== v) t.textContent = v; const r = document.createRange(); r.selectNodeContents(t); r.collapse(false); const s = getSelection(); s.removeAllRanges(); s.addRange(r) }
  porTabela(i, R) { const n = Math.max(1, ...R.map(r => r.length)), l = r => '| ' + Array.from({ length: n }, (_, c) => r[c] || '').join(' | ') + ' |'; this.b[i].raw = [l(R[0]), '|' + '---|'.repeat(n), ...R.slice(1).map(l)].join('\n') }
  guardaCelula(t) { const c = this.cel; if (!c) return; const R = this.linhas(c.i).map(celulas); (R[c.r] ||= [])[c.c] = t.textContent.replace(/\n/g, ' ').replace(/\|(?![^\[]*\]\])/g, '/').trim(); this.porTabela(c.i, R.map(r => Array.from(r, x => x || ''))); this.salvar(true) }
  mexerTabela(i, q) { const R = this.linhas(i).map(celulas), c = this.cel?.i === i ? this.cel : { r: R.length - 1, c: R[0].length - 1 }; let { r, c: k } = c; if (q === 'l+') { R.splice(r + 1, 0, []); r++ } if (q === 'c+') { R.forEach(x => x.splice(k + 1, 0, '')); k++ } if (q === 'l-' && R.length > 2 && r) { R.splice(r, 1); r-- } if (q === 'c-' && R[0].length > 1) { R.forEach(x => x.splice(k, 1)); k = Math.max(0, k - 1) } this.porTabela(i, R); this.pintarUm(i); this.salvar(); $(`[data-r="${Math.min(r, R.length - 1)}"][data-c="${k}"]`, this.el.children[i])?.focus() }
  teclaCelula(e) {
    const c = this.cel; if (!c) return; const vai = (r, k) => { const x = $(`[data-r="${r}"][data-c="${k}"]`, this.el.children[c.i]); if (x) x.focus(); return x }, n = celulas(this.linhas(c.i)[0]).length, l = this.linhas(c.i).length;
    if (e.key === 'Tab') { e.preventDefault(); const p = c.r * n + c.c + (e.shiftKey ? -1 : 1); if (p >= l * n) { this.mexerTabela(c.i, 'l+'); vai(l, 0) } else if (p >= 0) vai(Math.floor(p / n), p % n) }
    else if (e.key === 'Enter') { e.preventDefault(); if (!vai(c.r + 1, c.c)) this.mexerTabela(c.i, 'l+') } else if (e.key === 'ArrowUp' && !vai(c.r - 1, c.c)) this.focar(c.i - 1); else if (e.key === 'ArrowDown' && !vai(c.r + 1, c.c)) { if (this.b[c.i + 1]) this.focar(c.i + 1, 0); else this.novo(c.i) } else if (e.key === 'Escape') { e.target.blur(); this.marca([c.i]); this.el.focus({ preventScroll: true }) }
  }
}
const altura = ta => { ta.style.height = '0'; ta.style.height = ta.scrollHeight + 'px' };
// escolher uma ficha, página ou quadro
const menuCoisas = (onde, f, o = {}) => menu(onde, q => {
  const n = norm(q), l = todos().filter(x => (!o.so || o.so(x)) && norm(x.titulo).includes(n)).sort((a, b) => (norm(b.titulo).startsWith(n) - norm(a.titulo).startsWith(n)) || (n ? porNome(a, b) : b.editado - a.editado)).slice(0, 30).map(x => ({ t: x.titulo, d: nomeTipo(x), i: glifoDe(x), f: () => f(x) }));
  if (o.topo) l.unshift(...o.topo); if (o.criar && q && !alvoDe(q)) l.push(...o.criar(q)); return l;
}, { busca: o.busca || 'Procurar pelo nome', largo: true });
