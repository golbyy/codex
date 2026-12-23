// Markdown com [[links]], destaques, imagens e fichas embutidas.
'use strict';
// ---------- markdown simples com [[links]] ----------
const fmt = s =>
  esc(s).replace(/!\[([^\]\[]*)\]\(((?:https?:\/\/|img:)[^\s)]+)\)/g, (_, a, u) => { const [alt, w] = a.split('|'); return imgTag(u.replace(/&amp;/g, '&'), alt, +w ? ` style="width:${+w}px"` : ''); }).replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>').replace(/\*([^*\s][^*]*)\*/g, '<i>$1</i>')
    .replace(/~~([^~]+)~~/g, '<s>$1</s>').replace(/==([^=]+)==/g, '<mark>$1</mark>')
    .replace(/\[([^\]\[]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>')
    .replace(
      /(^|[\s(])(https?:\/\/[^\s<)]+)/g,
      '$1<a href="$2" target="_blank" rel="noopener">$2</a>'
    );
function inline(raw) {
  // o link é resolvido no texto cru e só depois escapado: nomes com & ou ' continuam achando a ficha
  const links = [];
  const semLinks = String(raw).replace(/\u0001/g, '')
    .replace(/\[\[([^\]|\n]+)(?:\|([^\]\n]+))?\]\]/g, (_, a, b) => {
      const t = a.trim(), n = alvoDe(t);
      links.push(`<a class="wl${n ? '' : ' novo'}" href="${n ? '#' + esc(n.id) : '#nova'}" data-t="${esc(t)}">${esc((b || a).trim())}</a>`);
      return `\u0001${links.length - 1}\u0001`;
    });
  return fmt(semLinks).replace(/\u0001(\d+)\u0001/g, (_, i) => links[i]);
}
const ITEM = /^(\s*)([-*]|\d+[.)])\s+(.*)$/;
const TAREFA = /^((?:>\s?)*\s*(?:[-*]|\d+[.)])\s+\[)([ xX])(\]\s?)(.*)$/;
const LINHA = /^\s*(-{3,}|\*{3,})\s*$/;
const ESPECIAL = l =>
  !l.trim() || /^\s*(\||```)/.test(l) || /^(#{1,3}\s|>|!\[)/.test(l) || ITEM.test(l) || LINHA.test(l);
function listas(itens) {
  let out = '';
  const pilha = [], fim = () => { out += `</li></${pilha.pop().t}>`; };
  for (const x of itens) {
    const abre = `<${x.t}${x.t === 'ol' && x.num > 1 ? ` start="${x.num}"` : ''}>`;
    while (pilha.length && x.ind < pilha.at(-1).ind) fim();
    if (!pilha.length || x.ind > pilha.at(-1).ind) {
      pilha.push({ ...x });
      out += abre;
    } else if (pilha.at(-1).t !== x.t) {
      fim();
      pilha.push({ ...x });
      out += abre;
    } else out += '</li>';
    const m = x.l.match(TAREFA);
    out += m
      ? `<li class="tarefa"><input type="checkbox" data-ln="${x.ln}"${m[2] === ' ' ? '' : ' checked'} aria-label="${esc(m[4])}"><span${m[2] === ' ' ? '' : ' class="feito"'}>${inline(m[4])}</span>`
      : '<li>' + inline(x.txt);
  }
  while (pilha.length) fim();
  return out;
}
function md(src, base = 0) {
  const L = String(src).split('\n');
  let out = '', i = 0, m;
  const junta = ok => {
    const a = [];
    while (i < L.length && ok(L[i])) a.push(L[i++]);
    return a;
  };
  const cel = l => l.trim().replace(/^\||\|$/g, '').split(/\|(?![^\[]*\]\])/).map(c => c.trim());
  while (i < L.length) {
    const l = L[i];
    if (!l.trim()) {
      i++;
    } else if (/^\s*```/.test(l)) {
      i++;
      const c = junta(x => !/^\s*```/.test(x));
      i++;
      out += /^\s*```\s*fichas\s*$/.test(l)
        ? visaoEmbutida(c)
        : `<pre><code>${esc(c.join('\n'))}</code></pre>`;
    } else if (m = l.match(/^!\[\[([^\]|\n]+)(?:\|[^\]]*)?\]\]\s*$/)) {
      out += embutir(m[1]);
      i++;
    } else if (/^!\[/.test(l)) {
      out += `<figure>${inline(l)}</figure>`;
      i++;
    } else if (/^\s*\|/.test(l)) {
      const rows = junta(x => /^\s*\|/.test(x)).filter(x => !/^\s*\|?\s*:?-{2,}/.test(x)).map(cel);
      if (!rows.length) {
        continue;
      }
      const [h, ...b] = rows;
      out += `<div class="scroll"><table><thead><tr>${h.map(c => `<th>${inline(c)}</th>`).join('')}</tr></thead><tbody>${b.map(r => `<tr>${r.map(c => `<td>${inline(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
    } else if (m = l.match(/^(#{1,3})\s+(.*)/)) {
      const h = m[1].length + 2;
      out += `<h${h} data-h="${i}">${inline(m[2])}</h${h}>`;
      i++;
    } else if (LINHA.test(l)) {
      out += '<hr>';
      i++;
    } else if (ITEM.test(l)) {
      const ini = i;
      out += listas(junta(x => ITEM.test(x) && !LINHA.test(x))
        .map((x, k) => {
          const q = x.match(ITEM);
          return {
            l: x,
            ln: base + ini + k,
            ind: q[1].replace(/\t/g, '  ').length,
            t: /\d/.test(q[2]) ? 'ol' : 'ul',
            num: parseInt(q[2]) || 1,
            txt: q[3]
          };
        }));
    } else if (/^>/.test(l)) {
      const ini = i;
      out += destaque(junta(x => /^>/.test(x)), base + ini);
    } else {
      const a = [L[i++]];
      a.push(...junta(x => !ESPECIAL(x)));
      out += '<p>' + a.map(inline).join('<br>') + '</p>';
    }
  }
  return out;
}
const marcar = (src, ln, feito) => {
  const L = src.split('\n');
  L[ln] = (L[ln] || '').replace(TAREFA, (_, a, x, b, c) => a + (feito ? 'x' : ' ') + b + c);
  return L.join('\n');
};
// Destaques no formato dos callouts do Obsidian: > [!tipo]- Título. O traço deixa recolhível.
const DESTAQUES = {
  nota: 'Nota',
  segredo: 'Segredo do mestre',
  voz: 'Ler em voz alta',
  aviso: 'Cuidado',
  ideia: 'Ideia',
  pergunta: 'Pergunta'
};
const APELIDOS = {
  note: 'nota',
  info: 'nota',
  abstract: 'nota',
  summary: 'nota',
  todo: 'nota',
  tip: 'ideia',
  hint: 'ideia',
  important: 'aviso',
  warning: 'aviso',
  caution: 'aviso',
  danger: 'aviso',
  error: 'aviso',
  bug: 'aviso',
  failure: 'aviso',
  question: 'pergunta',
  help: 'pergunta',
  faq: 'pergunta',
  quote: 'voz',
  cite: 'voz',
  secret: 'segredo'
};
function destaque(L, base) {
  const dentro = L.map(x => x.replace(/^>\s?/, '')), m = dentro[0].match(/^\[!([\w-]+)\]([+-]?)\s*(.*)$/);
  if (!m) return `<blockquote>${md(dentro.join('\n'), base)}</blockquote>`;
  const t = m[1].toLowerCase();
  const k = DESTAQUES[t] ? t : APELIDOS[t] || 'nota';
  const tit = inline(m[3] || DESTAQUES[k]);
  const corpo = md(dentro.slice(1).join('\n'), base + 1);
  return m[2]
    ? `<details class="dest" data-d="${k}"${m[2] === '+' ? ' open' : ''}><summary>${tit}</summary>${corpo}</details>`
    : `<div class="dest" data-d="${k}"><b class="dt">${tit}</b>${corpo}</div>`;
}
let fundo = 0; // uma ficha que mostra outra que mostra a primeira não pode girar para sempre
function embutir(t) {
  const n = alvoDe(t);
  if (!n || !visivel(n)) {
    return `<p>${inline(`[[${t}]]`)}</p>`;
  }
  if (fundo > 1 || ehQuadro(n.id)) {
    return `<div class="embed">${glifoDe(n)}${linkNota(n)}</div>`;
  }
  fundo++;
  try {
    return `<div class="embed"><div class="cab">${glifoDe(n)}${linkNota(n)}</div>${n.resumo ? `<p class="det">${esc(n.resumo)}</p>` : ''}${md(n.corpo.slice(0, 3000))}</div>`;
  } finally {
    fundo--;
  }
}
const semMarcas = s =>
  s.replace(/^[ \t]*([-*]|\d+[.)])[ \t]+(\[.\])?|-{3,}|```\w*|^>\s?(\[![\w-]+\][+-]?)?|!\[[^\]]*\]\([^)]*\)/gm, ' ').replace(/\[\[[^\]|]+\|/g, '').replace(/[[\]*=`~]/g, '').replace(
    /[#|\s]+/g,
    ' '
  )
    .trim();
const trecho = (s, n = 150) => {
  const t = semMarcas(s);
  return t.length > n ? t.slice(0, n).replace(/\s\S*$/, '') + '…' : t;
};
const titulosDe = src => {
  let cod = false;
  return src.split('\n')
    .map((l, i) => {
      if (/^\s*```/.test(l)) {
        cod = !cod;
      }
      return { i, m: !cod && l.match(/^(#{1,3})\s+(.*)/) };
    })
    .filter(x => x.m)
    .map(x => ({ i: x.i, n: x.m[1].length, t: semMarcas(x.m[2]) }));
};
// insertText mantém o Ctrl+Z do navegador funcionando
function trocar(ta, ini, fim, txt) {
  ta.focus();
  ta.setSelectionRange(ini, fim);
  if (ini === fim && !txt) {
    return;
  }
  let ok = false;
  try {
    ok = document.execCommand(txt ? 'insertText' : 'delete', false, txt);
  } catch (e) { }
  if (!ok) {
    ta.setRangeText(txt, ini, fim, 'end');
    ta.dispatchEvent(new Event('input', { bubbles: true }));
  }
}
function posCursor(ta) {
  const d = document.createElement('div'), c = getComputedStyle(ta), s = document.createElement('span');
  for (const p of [
    'fontFamily',
    'fontSize',
    'fontWeight',
    'lineHeight',
    'letterSpacing',
    'padding',
    'border',
    'boxSizing'
  ]) {
    d.style[p] = c[p];
  }
  Object.assign(
    d.style,
    {
      position: 'absolute',
      visibility: 'hidden',
      whiteSpace: 'pre-wrap',
      overflowWrap: 'break-word',
      width: ta.offsetWidth + 'px'
    }
  );
  d.textContent = ta.value.slice(0, ta.selectionStart);
  s.textContent = '.';
  d.append(s);
  document.body.append(d);
  const r = { x: s.offsetLeft, y: s.offsetTop + s.offsetHeight - ta.scrollTop };
  d.remove();
  return r;
}
