// O grafo: a teia inteira, e uma versão pequena no painel de cada ficha.
'use strict';
// O canvas não lê var(): resolve as cores do tema atual por um elemento de prova.
function cores() {
  const p = document.createElement('span');
  p.style.display = 'none';
  document.body.append(p);
  const r = {};
  for (const k of ['ink', 'mute', 'line', 'fio', 'bg']) {
    p.style.color = `var(--${k})`;
    r[k] = getComputedStyle(p).color;
  }
  p.remove();
  return r;
}
function forma(ctx, t, x, y, r, cor, fundo) {
  if (t === 'quadro') {
    ctx.beginPath();
    ctx.rect(x - r, y - r * .9, r * .95, r * .8);
    ctx.rect(x + r * .1, y + r * .1, r * .95, r * .8);
    ctx.fillStyle = fundo;
    ctx.fill();
    ctx.lineWidth = Math.max(1.3, r * .2);
    ctx.strokeStyle = cor;
    ctx.stroke();
    return;
  }
  if (t === 'pagina') {
    ctx.beginPath();
    ctx.rect(x - r * .75, y - r, r * 1.5, r * 2);
    for (const k of [-.3, .2]) {
      ctx.moveTo(x - r * .35, y + r * k);
      ctx.lineTo(x + r * .35, y + r * k);
    }
    ctx.fillStyle = fundo;
    ctx.fill();
    ctx.lineWidth = Math.max(1.3, r * .2);
    ctx.strokeStyle = cor;
    ctx.stroke();
    return;
  }
  t = tipoDe(t);
  const desenho = desenhoDaCategoria(t); // categoria criada pela pessoa: usa o mesmo traço da lista
  if (desenho) {
    const linha = new Path2D(desenho.traco);
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(r / 4.8, r / 4.8);
    ctx.fillStyle = desenho.vazada ? fundo : cor;
    ctx.fill(linha);
    if (desenho.vazada) {
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = cor;
      ctx.stroke(linha);
    }
    ctx.restore();
    return;
  }
  t = tipoDeFabrica(t) || t;
  ctx.beginPath();
  if (t === 'personagem' || t === 'evento') {
    ctx.arc(x, y, r, 0, Math.PI * 2);
  } else if (t === 'reino' || t === 'nota') {
    ctx.rect(x - r * .88, y - r * .88, r * 1.76, r * 1.76);
  } else if (t === 'item') {
    ctx.moveTo(x, y - r * 1.15);
    ctx.lineTo(x + r * 1.15, y);
    ctx.lineTo(x, y + r * 1.15);
    ctx.lineTo(x - r * 1.15, y);
    ctx.closePath();
  } else if (t === 'lugar') {
    ctx.moveTo(x, y - r * 1.15);
    ctx.lineTo(x + r * 1.1, y + r * .85);
    ctx.lineTo(x - r * 1.1, y + r * .85);
    ctx.closePath();
  } else if (t === 'criatura') {
    ctx.moveTo(x, y + r * 1.15);
    ctx.lineTo(x + r * 1.1, y - r * .85);
    ctx.lineTo(x - r * 1.1, y - r * .85);
    ctx.closePath();
  } else {
    for (let i = 0; i < 6; i++) {
      const a = Math.PI / 3 * i;
      ctx[i ? 'lineTo' : 'moveTo'](x + r * Math.cos(a), y + r * Math.sin(a));
    }
    ctx.closePath();
  }
  if (t === 'evento' || t === 'nota') {
    ctx.fillStyle = fundo;
    ctx.fill();
    ctx.lineWidth = Math.max(1.6, r * .32);
    ctx.strokeStyle = cor;
    ctx.stroke();
  } else {
    ctx.fillStyle = cor;
    ctx.fill();
  }
}
// centro: o id de quem fica em foco; so: mostra apenas estes ids (o grafo pequeno do painel)
function criarGrafo(fig, { centro = '', so = null, velho = null } = {}) {
  const cv = document.createElement('canvas');
  const ctx = cv.getContext('2d');
  fig.replaceChildren(cv);
  let cinza = null;
  if (velho) {
    velho.stop = true;
    velho.ro?.disconnect();
  }
  // posições e câmera sobrevivem a cada atualização do banco: a teia não pula
  const pos = velho?.pos || new Map();
  const cam = velho?.cam || { x: 0, y: 0, k: 1 };
  let mexeu = velho?.mexeu || false;
  const N = todos().filter(n => !so || so.has(n.id))
    .map(n => {
      const p = pos.get(n.id);
      return {
        n: {
          id: n.id,
          titulo: n.titulo,
          tipo: tipoItem(n),
          corpo: textoDe(n),
          arq: ehQuadro(n.id) ? n.nodes.map(x => x.file).filter(Boolean) : []
        },
        x: p ? p.x : (Math.random() - .5) * 400,
        y: p ? p.y : (Math.random() - .5) * 400,
        vx: 0,
        vy: 0,
        d: 0
      };
    });
  const idx = new Map(N.map((o, i) => [o.n.id, i])), E = [], visto = new Set();
  for (const l of guardados.lacos.values()) {
    if (idx.has(l.de) && idx.has(l.para) && l.de !== l.para) {
      E.push({ a: idx.get(l.de), b: idx.get(l.para), w: false });
    }
  }
  N.forEach((o, i) => {
    const re = /\[\[([^\]|\n]+)/g;
    let m;
    while (m = re.exec(o.n.corpo)) {
      const t = alvoDe(m[1]);
      if (!t || t.id === o.n.id || !idx.has(t.id)) {
        continue;
      }
      const j = idx.get(t.id);
      const k = Math.min(i, j) + '-' + Math.max(i, j);
      if (visto.has(k)) {
        continue;
      }
      visto.add(k);
      E.push({ a: i, b: j, w: true });
    }
  });
  N.forEach((o, i) => { for (const f of o.n.arq) if (idx.has(f)) E.push({ a: i, b: idx.get(f), w: true }); });
  if (!so) {
    for (const o of N) {
      const p = item(o.n.id)?.pai;
      if (idx.has(p)) {
        E.push({ a: idx.get(p), b: idx.get(o.n.id), w: true });
      }
    };
  }// página dentro de página também é ligação
  for (const e of E) {
    N[e.a].d++;
    N[e.b].d++;
  }
  let alpha = !velho || N.some(o => !pos.has(o.n.id)) ? 1 : .12;
  let drag = null;
  let hover = null;
  let ptrs = new Map();
  let pinch = 0;
  let moved = false;
  let rodando = false;
  let C = cores();
  const g = { pos: new Map(N.map(o => [o.n.id, o])), cam, stop: false, get mexeu() { return mexeu; } };
  const forca = 900 * Math.max(1, N.length / 30); // teia grande precisa de mais espaço
  // no grafo pequeno as formas têm sempre o mesmo tamanho na tela, por mais longe que a câmera esteja
  const raio = o => so ? (4.5 + Math.min(o.d, 12) * .3) / cam.k : 6 + Math.min(o.d, 12) * 1.2;
  function enquadrar() {
    if (mexeu || !N.length) {
      return;
    }
    const W = fig.clientWidth;
    const H = fig.clientHeight;
    let x0 = 1e9;
    let y0 = 1e9;
    let x1 = -1e9;
    let y1 = -1e9;
    for (const o of N) {
      x0 = Math.min(x0, o.x);
      y0 = Math.min(y0, o.y);
      x1 = Math.max(x1, o.x);
      y1 = Math.max(y1, o.y);
    }
    cam.k = Math.min(1.6, Math.max(.2, Math.min((W - 140) / (x1 - x0 || 1), (H - 100) / (y1 - y0 || 1))));
    cam.x = -(x0 + x1) / 2 * cam.k;
    cam.y = -(y0 + y1) / 2 * cam.k;
  }
  function step() {
    for (let i = 0; i < N.length; i++) {
      for (let j = i + 1; j < N.length; j++) {
        const a = N[i];
        const b = N[j];
        const dx = a.x - b.x;
        const dy = a.y - b.y;
        const d2 = dx * dx + dy * dy + .01;
        if (d2 > 250000) {
          continue;
        }
        const f = Math.min(forca / d2, .5) * alpha;
        a.vx += dx * f;
        a.vy += dy * f;
        b.vx -= dx * f;
        b.vy -= dy * f;
      };
    }
    for (const e of E) {
      const a = N[e.a];
      const b = N[e.b];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const d = Math.hypot(dx, dy) || 1;
      const f = (d - (e.w ? 140 : 100)) * .02 * alpha;
      a.vx += dx / d * f;
      a.vy += dy / d * f;
      b.vx -= dx / d * f;
      b.vy -= dy / d * f;
    }
    for (const o of N) {
      o.vx -= o.x * .004 * alpha;
      o.vy -= o.y * .004 * alpha;
      if (o !== drag) {
        o.x += o.vx;
        o.y += o.vy;
      }
      o.vx *= .6;
      o.vy *= .6;
    }
    alpha *= .985;
  }
  function draw() {
    const W = fig.clientWidth, H = fig.clientHeight;
    ctx.clearRect(0, 0, W, H);
    if (!N.length) {
      ctx.fillStyle = C.mute;
      ctx.font = '16px "Source Sans 3",sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Crie fichas e laços para ver a teia aqui.', W / 2, H / 2);
      return;
    }
    // em foco: a ficha sob o cursor, ou a última aberta; ela e os fios dela ficam em vermelho
    const foco = hover || (centro && idx.has(centro) ? N[idx.get(centro)] : null), viz = new Set();
    if (foco) {
      for (const e of E) {
        if (N[e.a] === foco) viz.add(N[e.b]);
        if (N[e.b] === foco) viz.add(N[e.a]);
      };
    }
    const fraco = o => cinza && !cinza(o.n) && o !== foco;
    ctx.save();
    ctx.translate(W / 2 + cam.x, H / 2 + cam.y);
    ctx.scale(cam.k, cam.k);
    for (const e of E) {
      const a = N[e.a], b = N[e.b], liga = foco && (a === foco || b === foco);
      ctx.globalAlpha = !liga && fraco(a) && fraco(b) ? .15 : 1;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.setLineDash(e.w ? [4 / cam.k, 4 / cam.k] : []);
      ctx.strokeStyle = liga ? C.fio : e.w ? C.line : C.mute;
      ctx.lineWidth = (liga ? 2.2 : e.w ? 1 : 1.2) / cam.k;
      ctx.stroke();
    }
    ctx.setLineDash([]);
    for (const o of N) {
      ctx.globalAlpha = fraco(o) ? .2 : 1;
      forma(ctx, o.n.tipo, o.x, o.y, raio(o), o === foco ? C.fio : C.ink, C.bg);
    }
    ctx.globalAlpha = 1;
    ctx.font = `${14 / cam.k}px "Source Sans 3",sans-serif`;
    ctx.textAlign = 'center';
    ctx.lineJoin = 'round';
    // os nomes mais ligados entram primeiro; o que cairia em cima de outro espera o zoom
    const caixas = [], peso = o => o === foco ? 1e6 : viz.has(o) ? 1e3 + o.d : o.d;
    for (const o of [...N].sort((a, b) => peso(b) - peso(a))) {
      if (fraco(o)) {
        continue;
      }
      const y = o.y + raio(o) + 15 / cam.k;
      const w = (o.lw ??= ctx.measureText(o.n.titulo).width * cam.k) / cam.k / 2 + 3 / cam.k;
      const h = 15 / cam.k;
      if (o !== foco && caixas.some(c => Math.abs(c.x - o.x) < c.w + w && Math.abs(c.y - y) < h)) {
        continue;
      }
      // no grafo pequeno, um nome que sairia pela borda encosta nela
      const borda = W / 2 / cam.k - w;
      const meio = -cam.x / cam.k;
      const x = so && borda > 0 ? Math.min(Math.max(o.x, meio - borda), meio + borda) : o.x;
      caixas.push({ x, y, w });
      ctx.lineWidth = 4 / cam.k;
      ctx.strokeStyle = C.bg;
      ctx.strokeText(o.n.titulo, x, y);
      ctx.fillStyle = o === foco ? C.fio : C.ink;
      ctx.fillText(o.n.titulo, x, y);
    }
    ctx.restore();
  }
  // a simulação só roda enquanto a teia se ajeita ou uma ficha é arrastada; parada, o grafo não gasta nada
  function loop() {
    if (g.stop) {
      rodando = false;
      return;
    }
    step();
    enquadrar();
    draw();
    if (alpha > .01 || (drag && drag !== 'pan')) {
      requestAnimationFrame(loop);
    } else rodando = false;
  }
  function kick(a) {
    alpha = Math.max(alpha, a);
    if (!rodando && !g.stop) {
      rodando = true;
      requestAnimationFrame(loop);
    }
  }
  function size() {
    const dpr = devicePixelRatio || 1; // clientWidth, e não a caixa inteira: com a borda junto o desenho fica borrado
    cv.width = Math.round(fig.clientWidth * dpr);
    cv.height = Math.round(fig.clientHeight * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    enquadrar();
    draw();
  }
  const ro = new ResizeObserver(size);
  ro.observe(fig);
  g.ro = ro;
  g.draw = draw;
  g.recolor = () => {
    C = cores();
    draw();
  };
  g.destacar = f => {
    cinza = f;
    draw();
  };
  g.fim = () => {
    g.stop = true;
    ro.disconnect();
  };
  const mundo = (cx, cy) => {
    const r = cv.getBoundingClientRect();
    return {
      x: (cx - r.left - r.width / 2 - cam.x) / cam.k,
      y: (cy - r.top - r.height / 2 - cam.y) / cam.k
    };
  };
  const acha = p => {
    let best = null;
    let bd = 1e9;
    for (const o of N) {
      const d = Math.hypot(o.x - p.x, o.y - p.y);
      if (d < raio(o) + 6 / cam.k && d < bd) {
        bd = d;
        best = o;
      }
    }
    return best;
  };
  const zoom = (f, cx, cy) => {
    const r = cv.getBoundingClientRect();
    const mx = cx - r.left - r.width / 2;
    const my = cy - r.top - r.height / 2;
    const k = Math.min(4, Math.max(.2, cam.k * f));
    cam.x = mx - (mx - cam.x) * k / cam.k;
    cam.y = my - (my - cam.y) * k / cam.k;
    cam.k = k;
    draw();
  };
  let ini = { x: 0, y: 0 }; // ponto do toque: arrastar devagar também conta como arrastar
  cv.addEventListener('pointerdown', e => {
    mexeu = true;
    cv.setPointerCapture(e.pointerId);
    ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    moved = false;
    ini = { x: e.clientX, y: e.clientY };
    if (ptrs.size === 2) {
      const [a, b] = [...ptrs.values()];
      pinch = Math.hypot(a.x - b.x, a.y - b.y);
      drag = null;
      return;
    }
    const o = acha(mundo(e.clientX, e.clientY));
    drag = o || 'pan';
    if (o) kick(.3);
  });
  cv.addEventListener('pointermove', e => {
    const p = ptrs.get(e.pointerId);
    if (!p) {
      const o = acha(mundo(e.clientX, e.clientY));
      if (o !== hover) {
        hover = o;
        cv.style.cursor = o ? 'pointer' : 'grab';
        draw();
      }
      return;
    }
    const dx = e.clientX - p.x;
    const dy = e.clientY - p.y;
    if (Math.hypot(e.clientX - ini.x, e.clientY - ini.y) > 4) {
      moved = true;
    }
    ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (ptrs.size === 2) {
      const [a, b] = [...ptrs.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      if (pinch) {
        zoom(d / pinch, (a.x + b.x) / 2, (a.y + b.y) / 2);
      }
      pinch = d;
      return;
    }
    if (drag === 'pan') {
      cam.x += dx;
      cam.y += dy;
      draw();
    } else if (drag) {
      const w = mundo(e.clientX, e.clientY);
      drag.x = w.x;
      drag.y = w.y;
      drag.vx = drag.vy = 0;
      kick(.3);
    }
  });
  cv.addEventListener('pointerup', e => {
    ptrs.delete(e.pointerId);
    if (drag && drag !== 'pan' && !moved) {
      irPara(drag.n.id, e);
    }
    drag = null;
    if (ptrs.size < 2) {
      pinch = 0;
    }
  });
  cv.addEventListener('pointercancel', e => {
    ptrs.delete(e.pointerId);
    drag = null;
    pinch = 0;
  });
  cv.addEventListener('pointerleave', () => {
    if (hover && !ptrs.size) {
      hover = null;
      draw();
    }
  });
  cv.addEventListener('wheel', e => {
    e.preventDefault();
    mexeu = true;
    zoom(e.deltaY < 0 ? 1.12 : .89, e.clientX, e.clientY);
  }, { passive: false });
  size();
  kick(alpha);
  return g;
}
