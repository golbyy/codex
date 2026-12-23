{
    // ---------- tipos e laços ----------
    const TIPOS = { personagem: 'Personagem', reino: 'Reino', grupo: 'Grupo', lugar: 'Lugar', item: 'Item', evento: 'Evento', criatura: 'Criatura', nota: 'Nota' };
    const PLURAL = { personagem: 'Personagens', reino: 'Reinos', grupo: 'Grupos', lugar: 'Lugares', item: 'Itens', evento: 'Eventos', criatura: 'Criaturas', nota: 'Notas' };
    // O tipo de cada ficha é uma forma em tinta, no lugar de uma cor: o mesmo desenho na lista, no índice e no grafo.
    const FORMAS = { personagem: '<circle r="5"/>', evento: '<circle r="4.2" fill="none" stroke-width="1.6"/>', reino: '<rect x="-4.5" y="-4.5" width="9" height="9"/>', nota: '<rect x="-4" y="-4" width="8" height="8" fill="none" stroke-width="1.6"/>', item: '<path d="M0-5.5 5.5 0 0 5.5-5.5 0Z"/>', lugar: '<path d="M0-5.5 5.5 4.5H-5.5Z"/>', criatura: '<path d="M0 5.5 5.5-4.5H-5.5Z"/>', grupo: '<path d="M5.2 0 2.6 4.5H-2.6L-5.2 0-2.6-4.5H2.6Z"/>', pagina: '<path d="M-3.6-5H1.4L3.8-2.6V5H-3.6Z M-1.4 0H1.6 M-1.4 2.4H1.6" fill="none" stroke-width="1.3"/>' };
    // Laços: c:'rel' = entre personagens; c:'afi' = pertencer/estar ligado a algo. inv = como o laço aparece do outro lado.
    const LACOS = {
      aliado: { n: 'Aliado de', inv: 'Aliado de', c: 'rel' }, amizade: { n: 'Amigo de', inv: 'Amigo de', c: 'rel' }, familia: { n: 'Família de', inv: 'Família de', c: 'rel' },
      romance: { n: 'Romance com', inv: 'Romance com', c: 'rel' }, rival: { n: 'Rival de', inv: 'Rival de', c: 'rel' }, inimigo: { n: 'Inimigo de', inv: 'Inimigo de', c: 'rel' },
      mentor: { n: 'Mentor de', inv: 'Aprendiz de', c: 'rel' }, serve: { n: 'Serve a', inv: 'Servido por', c: 'rel' }, deve: { n: 'Deve favor a', inv: 'Credor de', c: 'rel' },
      membro: { n: 'Membro de', inv: 'Tem como membro', c: 'afi', alvo: 'grupo' }, lidera: { n: 'Lidera', inv: 'Liderado por', c: 'afi', alvo: 'grupo' },
      governa: { n: 'Governa', inv: 'Governado por', c: 'afi', alvo: 'reino' }, nasceu: { n: 'Nasceu em', inv: 'Terra natal de', c: 'afi', alvo: 'reino' },
      vive: { n: 'Vive em', inv: 'Lar de', c: 'afi', alvo: 'lugar' }, fica: { n: 'Fica em', inv: 'Contém', c: 'afi', alvo: 'lugar' },
      possui: { n: 'Possui', inv: 'Pertence a', c: 'afi', alvo: 'item' }, participou: { n: 'Participou de', inv: 'Teve a participação de', c: 'afi', alvo: 'evento' },
      outro: { n: 'Ligado a', inv: 'Ligado a', c: 'rel' }
    };

    // ---------- estado ----------
    // notas = fichas; paginas = o caderno de anotações; margens = a anotação de cada ficha (mesmo id da ficha)
    const COLS = ['notas', 'lacos', 'paginas', 'margens'];
    const S = Object.fromEntries(COLS.map(c => [c, new Map()])), pronto = Object.fromEntries(COLS.map(c => [c, false]));
    let gaveta = 'fichas', escrevendo = false, margemAberta = false;
    let db = null, local = false, view = 'inicio', atual = null, editando = false, filtroTipo = '', conds = [], prefTitulo = '', rasc = null, destaque = '', ultimaFicha = null, desfazer = null, avisoTipo = '', importando = false, planoImport = null, G = null;
    const $ = s => document.querySelector(s);
    const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const tipoDe = t => TIPOS[t] ? t : 'nota';
    const glifo = t => `<svg class="g" viewBox="-6 -6 12 12" aria-hidden="true" fill="currentColor" stroke="currentColor" stroke-width="0">${FORMAS[t] || FORMAS.nota}</svg>`;
    const novoId = (pre = 'n') => pre + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    const notas = () => [...S.notas.values()].sort((a, b) => a.titulo.localeCompare(b.titulo, 'pt'));
    const porTitulo = t => { t = String(t).trim().toLowerCase(); for (const n of S.notas.values()) if (n.titulo.toLowerCase() === t) return n };
    const ehPagina = id => /^pg-/.test(id || '');
    const cmp = (a, b) => (b.fixada - a.fixada) || a.titulo.localeCompare(b.titulo, 'pt', { numeric: true }); // Sessão 2 vem antes de Sessão 10
    const paginas = () => [...S.paginas.values()].sort(cmp);
    const paginaPorTitulo = t => { t = String(t).trim().toLowerCase(); for (const n of S.paginas.values()) if (n.titulo.toLowerCase() === t) return n };
    const alvoDe = t => porTitulo(t) || paginaPorTitulo(t); // [[Nome]] procura primeiro nas fichas, depois nas anotações
    const glifoDe = n => glifo(ehPagina(n.id) ? 'pagina' : n.tipo);
    const margem = id => S.margens.get(id)?.texto || '';
    const dataHoje = () => new Date().toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' });
    const quandoFoi = ms => ms ? new Date(ms).toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' }).replace('.', '') : '';
    const escRe = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    // casa [[Título]] e [[Título|texto]] exatos (não confunde "Rei" com "Reino")
    const linkRe = (t, f = 'i') => new RegExp('\\[\\[\\s*' + escRe(t) + '\\s*(\\]\\]|\\|)', f);
    const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;
    const semId = ({ id, ...r }) => r;
    const linkNota = n => `<a class="wl" href="#${esc(n.id)}">${esc(n.titulo)}</a>`;
    function aviso(m, o = {}) {
      const a = $('#aviso'); avisoTipo = m ? (o.tipo || '') : ''; desfazer = m && o.fn || null;
      a.innerHTML = m ? `<span>${esc(m)}</span>${o.acao ? `<button id="avisoAcao">${esc(o.acao)}</button>` : ''}<button class="mini" id="avisoX" aria-label="Fechar aviso">fechar</button>` : '';
      a.classList.toggle('on', !!m);
    }

    // ---------- armazenamento ----------
    async function put(col, id, data, quieto) {
      if (local) { S[col].set(id, { ...data, id }); salvarLocal(); if (!quieto) render(true); return true }
      try { await db.collection(col).doc(id).set(data); return true }
      catch (e) { aviso(e?.code === 'quota_exceeded' ? 'O códex está cheio: apague fichas antigas para criar novas.' : 'Não consegui salvar agora. Tente de novo em instantes.', { tipo: 'erro' }); return false }
    }
    async function del(col, id, quieto) {
      S[col].delete(id); const k = col + '/' + id; clearTimeout(pend.get(k)?.t); pend.delete(k);
      if (local) { salvarLocal(); if (!quieto) render(true); return true }
      try { await db.collection(col).doc(id).delete(); return true } catch (e) { aviso('Não consegui apagar agora.', { tipo: 'erro' }); return false }
    }
    // Sem o banco do Claude (página aberta direto do computador), tudo fica guardado neste navegador.
    let tLocal = 0;
    function gravarLocal() {
      clearTimeout(tLocal); tLocal = 0;
      try { localStorage.setItem('codex-local', JSON.stringify(Object.fromEntries(COLS.map(c => [c, [...S[c].values()]])))) }
      catch (e) { aviso('Este navegador não deixou salvar. Guarde uma cópia de segurança antes de fechar.', { tipo: 'erro' }) }
    }
    const salvarLocal = () => { if (!tLocal) tLocal = setTimeout(gravarLocal, 250) };
    function lerLocal() {
      try { const d = JSON.parse(localStorage.getItem('codex-local') || '{}'); for (const c of COLS) S[c] = new Map((Array.isArray(d[c]) ? d[c] : []).map(x => [x.id, normal(c, x, x.id)])) } catch (e) { }
    }
    // Anotações se salvam sozinhas: guarda na hora na memória e grava pouco depois da última tecla, uma escrita por vez.
    const pend = new Map(); let filaGrava = Promise.resolve();
    const estado = m => document.querySelectorAll('.estado').forEach(e => { e.textContent = m });
    function guardarDepois(col, id, dados, espera = 700) {
      const k = col + '/' + id; clearTimeout(pend.get(k)?.t); S[col].set(id, { ...dados, id });
      pend.set(k, { col, id, dados, t: setTimeout(() => gravarPend(k), espera) }); estado('Salvando…');
    }
    function gravarPend(k) {
      const p = pend.get(k); if (!p) return filaGrava; clearTimeout(p.t); p.t = 0;
      return filaGrava = filaGrava.then(async () => {
        if (pend.get(k) !== p) return;
        const ok = await put(p.col, p.id, semId(p.dados), true);
        if (pend.get(k) !== p) return; // já tem texto mais novo na fila
        if (ok) { pend.delete(k); if (!pend.size) estado('Salvo') }
        else { estado('Não salvou. Tento de novo em instantes.'); p.t = setTimeout(() => gravarPend(k), 10000) }
      });
    }
    const gravarTudo = () => { for (const k of [...pend.keys()]) gravarPend(k); if (tLocal) gravarLocal() };
    function mudarPagina(id, parte, texto) {
      const p = S.paginas.get(id); if (p) guardarDepois('paginas', id, { ...p, ...parte, editado: texto ? Date.now() : p.editado });
    }
    function mudarMargem(id, texto) {
      if (texto.trim()) guardarDepois('margens', id, { texto, editado: Date.now() });
      else if (S.margens.has(id)) { del('margens', id, true); estado('Salvo') }
    }
    // O banco é texto de fora: normaliza cada documento antes de usar.
    function normal(col, d, id) {
      if (col === 'notas') return { id, titulo: String(d.titulo || '(sem nome)'), tipo: tipoDe(d.tipo), resumo: String(d.resumo || ''), tags: Array.isArray(d.tags) ? d.tags.map(String) : [], corpo: String(d.corpo || ''), criado: +d.criado || 0, editado: +d.editado || 0 };
      if (col === 'paginas') return { id, titulo: String(d.titulo || 'Sem título'), corpo: String(d.corpo || ''), pai: String(d.pai || ''), fixada: !!d.fixada, criado: +d.criado || 0, editado: +d.editado || 0 };
      if (col === 'margens') return { id, texto: String(d.texto || ''), editado: +d.editado || 0 };
      return { id, de: String(d.de || ''), para: String(d.para || ''), tipo: LACOS[d.tipo] ? d.tipo : 'outro', detalhe: String(d.detalhe || ''), quando: String(d.quando || ''), criado: +d.criado || 0 };
    }
    function ouvir(col) {
      const t = setTimeout(() => aviso('O códex está demorando para responder. Os dados podem estar desatualizados.', { tipo: 'conexao' }), 10000);
      db.collection(col).onSnapshot(snap => {
        if (!snap.metadata?.fromCache) { clearTimeout(t); if (avisoTipo === 'conexao') aviso('') }
        S[col] = new Map(snap.docs.map(d => [d.id, normal(col, d.data() || {}, d.id)]));
        for (const p of pend.values()) if (p.col === col) S[col].set(p.id, { ...p.dados, id: p.id }); // o que ainda está sendo salvo vale mais
        pronto[col] = true; render();
      }, () => { clearTimeout(t); aviso('A conexão com o códex caiu. Recarregue a página para continuar editando.', { tipo: 'conexao' }) });
    }

    // ---------- markdown simples com [[links]] ----------
    const fmt = s => esc(s).replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>').replace(/\*([^*\s][^*]*)\*/g, '<i>$1</i>')
      .replace(/~~([^~]+)~~/g, '<s>$1</s>').replace(/==([^=]+)==/g, '<mark>$1</mark>')
      .replace(/\[([^\]\[]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>')
      .replace(/(^|[\s(])(https?:\/\/[^\s<)]+)/g, '$1<a href="$2" target="_blank" rel="noopener">$2</a>');
    function inline(raw) {
      // o link é resolvido no texto cru e só depois escapado: nomes com & ou ' continuam achando a ficha
      const links = [];
      const semLinks = String(raw).replace(/\u0001/g, '').replace(/\[\[([^\]|\n]+)(?:\|([^\]\n]+))?\]\]/g, (_, a, b) => {
        const t = a.trim(), n = alvoDe(t);
        links.push(`<a class="wl${n ? '' : ' novo'}" href="${n ? '#' + esc(n.id) : '#nova'}" data-t="${esc(t)}">${esc((b || a).trim())}</a>`); return `\u0001${links.length - 1}\u0001`;
      });
      return fmt(semLinks).replace(/\u0001(\d+)\u0001/g, (_, i) => links[i]);
    }
    const ITEM = /^(\s*)([-*]|\d+[.)])\s+(.*)$/, TAREFA = /^(\s*(?:[-*]|\d+[.)])\s+\[)([ xX])(\]\s?)(.*)$/;
    const LINHA = /^\s*(-{3,}|\*{3,})\s*$/, ESPECIAL = l => !l.trim() || /^\s*(\||```)/.test(l) || /^(#{1,3}\s|>)/.test(l) || ITEM.test(l) || LINHA.test(l);
    function listas(itens) {
      let out = ''; const pilha = [], fim = () => { out += `</li></${pilha.pop().t}>` };
      for (const x of itens) {
        const abre = `<${x.t}${x.t === 'ol' && x.num > 1 ? ` start="${x.num}"` : ''}>`;
        while (pilha.length && x.ind < pilha.at(-1).ind) fim();
        if (!pilha.length || x.ind > pilha.at(-1).ind) { pilha.push({ ...x }); out += abre }
        else if (pilha.at(-1).t !== x.t) { fim(); pilha.push({ ...x }); out += abre }
        else out += '</li>';
        const m = x.l.match(TAREFA);
        out += m ? `<li class="tarefa"><input type="checkbox" data-ln="${x.ln}"${m[2] === ' ' ? '' : ' checked'} aria-label="${esc(m[4])}"><span${m[2] === ' ' ? '' : ' class="feito"'}>${inline(m[4])}</span>` : '<li>' + inline(x.txt);
      }
      while (pilha.length) fim(); return out;
    }
    function md(src) {
      const L = String(src).split('\n'); let out = '', i = 0, m;
      const junta = ok => { const a = []; while (i < L.length && ok(L[i])) a.push(L[i++]); return a };
      const cel = l => l.trim().replace(/^\||\|$/g, '').split(/\|(?![^\[]*\]\])/).map(c => c.trim());
      while (i < L.length) {
        const l = L[i];
        if (!l.trim()) i++;
        else if (/^\s*```/.test(l)) { i++; const c = junta(x => !/^\s*```/.test(x)); i++; out += `<pre><code>${esc(c.join('\n'))}</code></pre>` }
        else if (/^\s*\|/.test(l)) {
          const rows = junta(x => /^\s*\|/.test(x)).filter(x => !/^\s*\|?\s*:?-{2,}/.test(x)).map(cel); if (!rows.length) continue; const [h, ...b] = rows;
          out += `<div class="scroll"><table><thead><tr>${h.map(c => `<th>${inline(c)}</th>`).join('')}</tr></thead><tbody>${b.map(r => `<tr>${r.map(c => `<td>${inline(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
        }
        else if (m = l.match(/^(#{1,3})\s+(.*)/)) { const h = m[1].length + 2; out += `<h${h} data-h="${i}">${inline(m[2])}</h${h}>`; i++ }
        else if (LINHA.test(l)) { out += '<hr>'; i++ }
        else if (ITEM.test(l)) { const ini = i; out += listas(junta(x => ITEM.test(x) && !LINHA.test(x)).map((x, k) => { const q = x.match(ITEM); return { l: x, ln: ini + k, ind: q[1].replace(/\t/g, '  ').length, t: /\d/.test(q[2]) ? 'ol' : 'ul', num: parseInt(q[2]) || 1, txt: q[3] } })) }
        else if (/^>/.test(l)) out += '<blockquote>' + junta(x => /^>/.test(x)).map(x => inline(x.replace(/^>\s?/, ''))).join('<br>') + '</blockquote>';
        else { const a = [L[i++]]; a.push(...junta(x => !ESPECIAL(x))); out += '<p>' + a.map(inline).join('<br>') + '</p>' }
      }
      return out;
    }
    const marcar = (src, ln, feito) => { const L = src.split('\n'); L[ln] = (L[ln] || '').replace(TAREFA, (_, a, x, b, c) => a + (feito ? 'x' : ' ') + b + c); return L.join('\n') };

    // ---------- lista lateral ----------
    function contagem() { const c = {}; for (const n of S.notas.values()) c[n.tipo] = (c[n.tipo] || 0) + 1; return c }
    const filhas = id => paginas().filter(p => (S.paginas.has(p.pai) ? p.pai : '') === (id || ''));
    function ramo(id, vistas = new Set()) { // a página e tudo que está dentro dela
      if (vistas.has(id)) return vistas; vistas.add(id); for (const f of filhas(id)) ramo(f.id, vistas); return vistas;
    }
    const fechadas = new Set();
    function arvore(id, nivel = 0, vistas = new Set()) {
      return filhas(id).filter(p => !vistas.has(p.id)).map(p => {
        vistas.add(p.id); const tem = filhas(p.id).length, aberta = !fechadas.has(p.id);
        return `<li><div class="no" style="padding-inline-start:${Math.min(nivel, 6) * 16}px">${tem ? `<button class="mini dobra" data-dobra="${esc(p.id)}" aria-expanded="${aberta}" aria-label="${aberta ? 'Fechar' : 'Abrir'} ${esc(p.titulo)}">${aberta ? '−' : '+'}</button>` : '<span class="dobra"></span>'}<a href="#${esc(p.id)}" class="${atual === p.id ? 'on' : ''}">${glifo('pagina')}<span>${esc(p.titulo)}</span>${p.fixada ? '<small>fixada</small>' : ''}</a></div></li>${tem && aberta ? arvore(p.id, nivel + 1, vistas) : ''}`;
      }).join('');
    }
    function renderLista() {
      const q = $('#busca').value.trim().toLowerCase(), cont = contagem(), sel = $('#ftipo'), pg = gaveta === 'paginas';
      for (const b of document.querySelectorAll('[data-g]')) { const on = b.dataset.g === gaveta; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on) }
      $('#novaficha').hidden = pg; $('#novapagina').hidden = !pg; sel.hidden = pg;
      if (filtroTipo && !cont[filtroTipo]) filtroTipo = '';
      const k = JSON.stringify(cont) + S.notas.size;
      if (sel.dataset.k !== k) { sel.dataset.k = k; sel.innerHTML = `<option value="">Todos os tipos (${S.notas.size})</option>` + Object.keys(TIPOS).filter(t => cont[t]).map(t => `<option value="${t}">${PLURAL[t]} (${cont[t]})</option>`).join('') }
      sel.value = filtroTipo;
      const vazio = (carregou, tem, nada) => `<li class="vazio" style="padding:8px">${!carregou ? 'Carregando…' : tem ? 'Nada encontrado.' : nada}</li>`;
      if (pg) {
        const l = q ? paginas().filter(p => (p.titulo + ' ' + p.corpo).toLowerCase().includes(q)) : null;
        $('#lista').innerHTML = (l ? l.map(p => `<li><a href="#${esc(p.id)}" class="${atual === p.id ? 'on' : ''}">${glifo('pagina')}<span>${esc(p.titulo)}</span></a></li>`).join('') : arvore('')) || vazio(pronto.paginas, S.paginas.size, 'Nenhuma anotação ainda.');
      } else {
        const l = notas().filter(n => (!filtroTipo || n.tipo === filtroTipo) && (!q || (n.titulo + ' ' + n.tags.join(' ') + ' ' + n.resumo + ' ' + n.corpo + ' ' + margem(n.id)).toLowerCase().includes(q)));
        $('#lista').innerHTML = l.map(n => `<li><a href="#${esc(n.id)}" class="${atual === n.id && view === 'ficha' ? 'on' : ''}">${glifo(n.tipo)}<span>${esc(n.titulo)}</span><small>${esc(TIPOS[n.tipo])}</small></a></li>`).join('') || vazio(pronto.notas, S.notas.size, 'Nenhuma ficha ainda.');
      }
      $('#titulos').innerHTML = notas().map(n => `<option value="${esc(n.titulo)}">`).join('');
    }

    // ---------- campo de escrever: barra, menu da barra / e menu dos [[links]] ----------
    const TABELA = '| Coluna | Coluna |\n|---|---|\n|  |  |\n';
    const BLOCOS = [['Título', '# '], ['Subtítulo', '## '], ['Tarefa', '- [ ] '], ['Lista', '- '], ['Lista numerada', '1. '], ['Citação', '> '], ['Tabela', TABELA], ['Linha', '---\n'], ['Data de hoje', dataHoje], ['Ligar a uma ficha', '[[']];
    const BARRA = [['Título', 'l', '# '], ['Subtítulo', 'l', '## '], ['Negrito', 'e', '**'], ['Itálico', 'e', '*'], ['Marcar', 'e', '=='], ['Lista', 'l', '- '], ['Tarefa', 'l', '- [ ] '], ['Citação', 'l', '> '], ['Tabela', 'i', TABELA], ['Ligar ficha', 'i', '[[']];
    const campo = (id, valor, dica) => `<div class="campo"><div class="barra" role="toolbar" aria-label="Formatar o texto">${BARRA.map((b, i) => `<button type="button" class="mini" data-b="${i}">${b[0]}</button>`).join('')}</div><textarea id="${id}" class="ed" placeholder="${esc(dica || '')}" aria-label="Texto">${esc(valor)}</textarea><ul class="sug" hidden></ul></div>`;
    // insertText mantém o Ctrl+Z do navegador funcionando
    function trocar(ta, ini, fim, txt) {
      ta.focus(); ta.setSelectionRange(ini, fim);
      if (ini === fim && !txt) return; let ok = false; try { ok = document.execCommand(txt ? 'insertText' : 'delete', false, txt) } catch (e) { }
      if (!ok) { ta.setRangeText(txt, ini, fim, 'end'); ta.dispatchEvent(new Event('input', { bubbles: true })) }
    }
    function formatar(ta, [, modo, x]) {
      let a = ta.selectionStart, z = ta.selectionEnd; const v = ta.value;
      if (modo === 'e') { const s = v.slice(a, z); trocar(ta, a, z, x + s + x); ta.setSelectionRange(a + x.length, a + x.length + s.length); return }
      if (modo === 'i') { const pula = x !== '[[' && a && v[a - 1] !== '\n' ? '\n' : ''; trocar(ta, a, z, pula + x); return }
      a = v.lastIndexOf('\n', a - 1) + 1; z = v.indexOf('\n', Math.max(a, z - (z > a && v[z - 1] === '\n' ? 1 : 0))); if (z < 0) z = v.length;
      const limpa = l => l.replace(/^(#{1,3}\s|>\s?|\s*[-*]\s+\[[ xX]\]\s?|\s*[-*]\s+)/, ''), L = v.slice(a, z).split('\n'), tira = L.every(l => l.startsWith(x) && limpa(l) === l.slice(x.length));
      trocar(ta, a, z, L.map(l => tira ? limpa(l) : x + limpa(l)).join('\n'));
    }
    function posCursor(ta) {
      const d = document.createElement('div'), c = getComputedStyle(ta), s = document.createElement('span');
      for (const p of ['fontFamily', 'fontSize', 'fontWeight', 'lineHeight', 'letterSpacing', 'padding', 'border', 'boxSizing']) d.style[p] = c[p];
      Object.assign(d.style, { position: 'absolute', visibility: 'hidden', whiteSpace: 'pre-wrap', overflowWrap: 'break-word', width: ta.offsetWidth + 'px' });
      d.textContent = ta.value.slice(0, ta.selectionStart); s.textContent = '.'; d.append(s); document.body.append(d);
      const r = { x: s.offsetLeft, y: s.offsetTop + s.offsetHeight - ta.scrollTop }; d.remove(); return r;
    }
    let opcoes = [];
    const sugDe = ta => ta.closest('.campo')?.querySelector('.sug');
    function menuEd(ta) {
      const ul = sugDe(ta), antes = ta.value.slice(0, ta.selectionStart); let m; opcoes = [];
      if (!ul) return;
      if (m = antes.match(/\[\[([^\]\n|]*)$/)) {
        const q = m[1].toLowerCase(), ini = antes.length - m[1].length;
        opcoes = [...notas(), ...paginas()].filter(n => n.id !== atual && n.titulo.toLowerCase().includes(q)).sort((a, b) => b.titulo.toLowerCase().startsWith(q) - a.titulo.toLowerCase().startsWith(q)).slice(0, 8)
          .map(n => ({ h: glifoDe(n) + esc(n.titulo), ini, txt: n.titulo + ']]', fecha: true }));
      } else if (m = antes.match(/(?:^|\n)[ \t]*\/([^\s\/]{0,12})$/)) {
        const q = m[1].toLowerCase(), ini = antes.length - m[1].length - 1;
        opcoes = BLOCOS.filter(b => b[0].toLowerCase().includes(q)).map(b => ({ h: esc(b[0]), ini, txt: typeof b[1] === 'function' ? b[1]() : b[1] }));
      }
      if (!opcoes.length) { ul.hidden = true; return }
      ul.innerHTML = opcoes.map((o, i) => `<li data-i="${i}" class="${i ? '' : 'on'}">${o.h}</li>`).join(''); ul.hidden = false;
      const p = posCursor(ta); ul.style.top = ta.offsetTop + Math.min(p.y, ta.clientHeight) + 4 + 'px'; ul.style.left = Math.max(0, Math.min(p.x, ta.clientWidth - 240)) + 'px'; ul.scrollIntoView({ block: 'nearest' });
    }
    function escolher(ta, i) {
      const o = opcoes[i], fim = ta.selectionStart; if (!o) return; sugDe(ta).hidden = true;
      trocar(ta, o.ini, fim + (o.fecha && ta.value.slice(fim, fim + 2) === ']]' ? 2 : 0), o.txt);
    }
    // Enter continua a lista; Enter num item vazio sai dela
    function enterLista(ta) {
      const p = ta.selectionStart; if (p !== ta.selectionEnd) return false;
      const ini = ta.value.lastIndexOf('\n', p - 1) + 1, m = ta.value.slice(ini, p).match(/^(\s*)([-*]|\d+[.)])(\s+)(\[[ xX]\]\s?)?(.*)$/); if (!m) return false;
      if (!m[5].trim()) { trocar(ta, ini, p, ''); return true }
      const n = parseInt(m[2]); trocar(ta, p, p, '\n' + m[1] + (n ? (n + 1) + m[2].slice(-1) : m[2]) + ' ' + (m[4] ? '[ ] ' : '')); return true;
    }
    function recuar(ta, volta) {
      const p = ta.selectionStart, ini = ta.value.lastIndexOf('\n', p - 1) + 1; let fim = ta.value.indexOf('\n', p); if (fim < 0) fim = ta.value.length;
      const l = ta.value.slice(ini, fim); if (!ITEM.test(l)) return false; const nova = volta ? l.replace(/^( {1,2}|\t)/, '') : '  ' + l;
      if (nova !== l) { trocar(ta, ini, fim, nova); const q = Math.max(ini, p + nova.length - l.length); ta.setSelectionRange(q, q) } return true;
    }

    // ---------- telas ----------
    const COMO = `<p>Escreva <b>[[Nome]]</b> no texto de uma ficha para ligá-la a outra. Se ela ainda não existir, o link fica tracejado e abre uma ficha nova com esse nome. Para o link mostrar outro texto, use <b>[[Nome|texto]]</b>.</p><p>Use os <b>laços</b> para dizer como duas fichas se relacionam: aliados, família, membro de um grupo, nascido num reino. Depois cruze tudo na <b>Consulta</b> e veja a teia no <b>Grafo</b>.</p><p class="det">O texto aceita # para títulos, - para listas, 1. para listas numeradas, &gt; para citações, **negrito**, *itálico*, ==marcado==, - [ ] para tarefas e tabelas com |. Digite / no começo de uma linha para ver a lista.</p><p class="det">Ctrl+K abre qualquer ficha ou anotação pelo nome.</p>`;
    function lacosDe(id) {
      return [...S.lacos.values()].filter(l => l.de === id || l.para === id).map(l => {
        const t = LACOS[l.tipo] || LACOS.outro, ida = l.de === id;
        return { l, c: t.c, rot: ida ? t.n : t.inv, outro: S.notas.get(ida ? l.para : l.de) };
      }).filter(x => x.outro).sort((a, b) => a.rot.localeCompare(b.rot, 'pt') || a.outro.titulo.localeCompare(b.outro.titulo, 'pt'));
    }
    function telaInicio() {
      const ns = notas();
      if (!pronto.notas) return '<p class="vazio">Abrindo o códex…</p>';
      if (!ns.length) return `<h2 class="t">Índice</h2><p class="resumo">O códex está vazio.</p>
  <div class="box" style="max-width:68ch"><div class="bar" style="margin-top:0"><a class="btn pri" href="#nova">Nova ficha</a><a class="btn" href="#backup">Carregar uma cópia</a></div>${COMO}</div>`;
      const por = {}; for (const n of ns) (por[n.tipo] ??= []).push(n);
      const rec = [...ns].sort((a, b) => (b.editado || 0) - (a.editado || 0)).slice(0, 8);
      return `<h2 class="t">Índice</h2><p class="resumo">${plural(ns.length, 'ficha', 'fichas')} e ${plural(S.lacos.size, 'laço', 'laços')}.</p>
<div class="inicio"><div class="idx">${Object.keys(TIPOS).filter(t => por[t]).map(t => `<section class="grp"><h3>${glifo(t)}${PLURAL[t]} <span class="n">${por[t].length}</span></h3><ul>${por[t].map(n => `<li>${linkNota(n)}</li>`).join('')}</ul></section>`).join('')}</div>
<div><div class="box"><h3>Editadas por último</h3>${rec.map(n => `<div class="laco">${glifo(n.tipo)}${linkNota(n)}${n.resumo ? `<span class="det">${esc(n.resumo)}</span>` : ''}</div>`).join('')}</div>
<details class="box"><summary>Como ligar fichas</summary>${COMO}</details>
<p><a class="btn" href="#backup">Guardar ou carregar uma cópia</a></p></div></div>`;
    }
    // quem cita este nome: no texto da ficha, na anotação da ficha ou numa página do caderno
    function citam(titulo, id) {
      const re = linkRe(titulo); return [...notas().filter(o => o.id !== id && (re.test(o.corpo) || re.test(margem(o.id)))), ...paginas().filter(p => p.id !== id && re.test(p.corpo))];
    }
    const linhaDe = n => `<div class="laco">${glifoDe(n)}${linkNota(n)}</div>`;

    // ---------- anotações ----------
    const MODELOS = {
      branco: ['Em branco', () => ['Sem título', '']],
      sessao: ['Sessão', () => ['Sessão ' + (paginas().reduce((m, p) => Math.max(m, +(p.titulo.match(/^Sessão (\d+)/i)?.[1] || 0)), 0) + 1), `*${dataHoje()}*\n\n## O que aconteceu\n\n- \n\n## Quem apareceu\n\n- \n\n## O que o grupo ganhou\n\n- \n\n## Para a próxima\n\n- [ ] \n`]],
      ideia: ['Ideia de história', () => ['Ideia nova', '## A ideia em uma frase\n\n\n\n## O que está em jogo\n\n\n\n## Quem quer o quê\n\n| Quem | O que quer | O que esconde |\n|---|---|---|\n|  |  |  |\n\n## Perguntas em aberto\n\n- [ ] \n']],
      tarefas: ['Lista de tarefas', () => ['Tarefas', '- [ ] \n']]
    };
    async function novaPagina(titulo, corpo, pai = '') {
      const base = titulo; let n = 2; while (alvoDe(titulo) && titulo !== 'Sem título') titulo = `${base} (${n++})`;
      const id = novoId('pg-'), d = { titulo, corpo, pai, fixada: false, criado: Date.now(), editado: Date.now() };
      S.paginas.set(id, { ...d, id }); abrirEscrevendo = id; location.hash = id; await put('paginas', id, d, true); return id;
    }
    const tarefasAbertas = () => paginas().flatMap(p => p.corpo.split('\n').map((l, ln) => ({ p, ln, m: l.match(TAREFA) })).filter(x => x.m && x.m[2] === ' ' && x.m[4].trim()));
    function telaAnotacoes() {
      if (!pronto.paginas) return '<p class="vazio">Abrindo as anotações…</p>';
      const ps = paginas(), rec = [...ps].sort((a, b) => (b.fixada - a.fixada) || b.editado - a.editado).slice(0, 12), tar = tarefasAbertas(), mar = notas().filter(n => margem(n.id));
      return `<h2 class="t">Anotações</h2><p class="resumo">O seu caderno: ideias, sessões, listas, o que quiser. Fica separado das fichas, mas <b>[[Nome]]</b> liga uma coisa à outra.</p>
<div class="bar">${Object.entries(MODELOS).map(([k, m], i) => `<button data-modelo="${k}"${i ? '' : ' class="pri"'}>${i ? m[0] : 'Nova anotação'}</button>`).join('')}</div>
<form id="frapido" class="rapido"><input id="rapido" autocomplete="off" placeholder="Anotar rápido, sem abrir nada" aria-label="Anotar rápido"><button>Guardar</button></form>
<div class="inicio"><div>${rec.length ? `<ul class="folhas">${rec.map(p => { const t = p.corpo.replace(/^[ \t]*([-*]|\d+[.)])[ \t]+(\[.\])?|-{3,}/gm, ' ').replace(/[[\]*=`~]/g, '').replace(/[#>|\s]+/g, ' ').trim(); return `<li><a href="#${esc(p.id)}"><b>${esc(p.titulo)}</b><span>${esc(t.length > 150 ? t.slice(0, 150).replace(/\s\S*$/, '') + '…' : t) || 'Vazia'}</span><small>${p.fixada ? 'fixada, ' : ''}${esc(quandoFoi(p.editado))}</small></a></li>` }).join('')}</ul>${ps.length > rec.length ? `<p class="det">E mais ${ps.length - rec.length} na lista ao lado.</p>` : ''}` : '<p class="vazio">Nada escrito ainda. Comece uma anotação em branco ou use um dos modelos.</p>'}</div>
<div>${tar.length ? `<div class="box"><h3>Tarefas abertas</h3>${tar.slice(0, 20).map(({ p, ln, m }) => `<div class="laco tarefa"><input type="checkbox" data-pg="${esc(p.id)}" data-ln="${ln}" aria-label="${esc(m[4])}"><span>${inline(m[4])} <a class="det" href="#${esc(p.id)}">${esc(p.titulo)}</a></span></div>`).join('')}</div>` : ''}
${mar.length ? `<div class="box"><h3>Fichas com anotação sua</h3>${mar.map(linhaDe).join('')}</div>` : ''}
<details class="box"><summary>Como escrever</summary>${COMO}</details></div></div>`;
    }
    function telaPagina(p) {
      const trilha = []; for (let x = S.paginas.get(p.pai), v = new Set([p.id]); x && !v.has(x.id); x = S.paginas.get(x.pai)) { v.add(x.id); trilha.unshift(x) }
      const dentro = filhas(p.id), cit = citam(p.titulo, p.id), ram = ramo(p.id), tits = p.corpo.split('\n').map((l, i) => ({ i, m: l.match(/^(#{1,3})\s+(.*)/) })).filter(x => x.m);
      return `<article class="pagina"><p class="trilha"><a href="#anotacoes">Anotações</a>${trilha.map(x => ` / <a href="#${esc(x.id)}">${esc(x.titulo)}</a>`).join('')}</p>
<input id="ptitulo" class="t" maxlength="200" value="${esc(p.titulo)}" aria-label="Título da anotação" autocomplete="off">
<div class="bar"><span class="abas"><button id="pler" class="${escrevendo ? '' : 'on'}" aria-pressed="${!escrevendo}">Ler</button><button id="pescrever" class="${escrevendo ? 'on' : ''}" aria-pressed="${escrevendo}">Escrever</button></span><span class="det estado" role="status">${pend.size ? 'Salvando…' : 'Salvo'}</span><span class="sp"></span><button id="pdentro">Nova página aqui dentro</button><button id="pfixar" aria-pressed="${p.fixada}">${p.fixada ? 'Desafixar' : 'Fixar'}</button><button class="ghost" id="papagar">Apagar</button></div>
<div class="grid2 larga"><div>${escrevendo ? campo('pcorpo', p.corpo, 'Escreva aqui. Digite / para escolher um bloco ou [[ para ligar uma ficha.') : `<div class="corpo" data-src="pagina">${p.corpo.trim() ? md(p.corpo) : '<p class="vazio">Página em branco.</p>'}</div>`}</div>
<div>${!escrevendo && tits.length > 2 ? `<nav class="box" aria-label="Nesta página"><h3>Nesta página</h3>${tits.map(x => `<button class="mini tit" data-ir="${x.i}" style="padding-inline-start:${(x.m[1].length - 1) * 14}px">${esc(x.m[2].replace(/[*=~`]|\[\[|\]\]/g, ''))}</button>`).join('')}</nav>` : ''}
${dentro.length ? `<div class="box"><h3>Aqui dentro</h3>${dentro.map(linhaDe).join('')}</div>` : ''}
${cit.length ? `<div class="box"><h3>Mencionada em</h3>${cit.map(linhaDe).join('')}</div>` : ''}
<div class="box"><label for="ppai" style="margin-top:0">Fica dentro de</label><select id="ppai"><option value="">Nenhuma página</option>${paginas().filter(x => !ram.has(x.id)).map(x => `<option value="${esc(x.id)}"${x.id === p.pai ? ' selected' : ''}>${esc(x.titulo)}</option>`).join('')}</select><div class="bar" style="margin-bottom:0"><button id="pficha">Criar ficha com este texto</button></div></div></div></div></article>`;
    }
    function caixaMargem(n) {
      const t = margem(n.id);
      return `<section class="margem" aria-label="Minhas anotações"><div class="bar"><h3>Minhas anotações</h3><span class="det estado" role="status"></span><span class="sp"></span><button class="mini" id="mabrir">${margemAberta ? 'Pronto' : 'Escrever'}</button></div>
${margemAberta ? campo('mtexto', t, 'Só seu: ideias, segredos, o que mudou na sua mesa…') : t.trim() ? `<div class="corpo" data-src="margem">${md(t)}</div>` : '<p class="vazio">Espaço seu nesta ficha. Carregar uma cópia do mundo não mexe no que você escrever aqui.</p>'}</section>`;
    }
    // Trocar o nome de uma ficha ou página atualiza os [[links]] em todo lugar
    async function renomearLinks(antigo, novo, menos) {
      let k = 0; const re = linkRe(antigo), sub = t => t.replace(linkRe(antigo, 'gi'), (m, fim) => '[[' + novo + fim);
      for (const [col, c] of [['notas', 'corpo'], ['paginas', 'corpo'], ['margens', 'texto']]) for (const id of [...S[col].keys()]) {
        const o = S[col].get(id); // relê cada uma na hora: não desfaz uma edição feita no meio do caminho
        if (!o || (id === menos && col !== 'margens') || !re.test(o[c])) continue;
        if (col === 'notas') { const d = { ...o, [c]: sub(o[c]) }; S.notas.set(id, d); await put(col, id, semId(d), true) } else guardarDepois(col, id, { ...o, [c]: sub(o[c]) }, 0);
        k++;
      }
      return k;
    }
    async function sairTitulo(el) {
      const p = S.paginas.get(atual); if (!p) return;
      const novo = el.value.replace(/[\[\]|]/g, '').trim() || 'Sem título', velho = p.titulo; el.value = novo; if (novo === velho) return;
      const unico = alvoDe(velho)?.id === p.id && ![...S.paginas.values()].some(x => x.id !== p.id && x.titulo.toLowerCase() === velho.toLowerCase()), outro = alvoDe(novo);
      mudarPagina(p.id, { titulo: novo }, true); renderLista();
      if (outro && outro.id !== p.id && novo !== 'Sem título') { aviso(`Já existe ${ehPagina(outro.id) ? 'outra anotação' : 'uma ficha'} com esse nome: os links [[${novo}]] abrem ela.`); return }
      if (unico && velho !== 'Sem título') { const k = await renomearLinks(velho, novo, p.id); if (k) aviso(`Links atualizados em ${plural(k, 'lugar', 'lugares')}.`) }
    }
    async function anotarRapido(txt) {
      const nome = 'Anotações rápidas', p = paginaPorTitulo(nome), linha = `- ${txt} *(${new Date().toLocaleDateString('pt-BR')})*`;
      if (p) { mudarPagina(p.id, { corpo: linha + '\n' + p.corpo }, true); gravarTudo(); }
      else { const id = novoId('pg-'), d = { titulo: nome, corpo: linha + '\n', pai: '', fixada: true, criado: Date.now(), editado: Date.now() }; S.paginas.set(id, { ...d, id }); await put('paginas', id, d, true) }
      render(true); $('#rapido')?.focus(); aviso(`Guardado em “${nome}”.`);
    }

    // ---------- abrir pelo nome (Ctrl+K) ----------
    let achados = [];
    function abrirRapido() { modal('<h3 id="mtit">Abrir ou criar</h3><input id="qk" autocomplete="off" placeholder="Nome da ficha ou da anotação" aria-label="Nome"><ul id="qkl"></ul>'); $('#qk').focus(); listarRapido() }
    function listarRapido() {
      const v = $('#qk').value.trim(), q = v.toLowerCase(), rec = n => n.editado || 0;
      achados = [...S.notas.values(), ...S.paginas.values()].filter(n => n.titulo.toLowerCase().includes(q)).sort((a, b) => (q && b.titulo.toLowerCase().startsWith(q) - a.titulo.toLowerCase().startsWith(q)) || rec(b) - rec(a)).slice(0, 8)
        .map(n => ({ h: glifoDe(n) + `<span>${esc(n.titulo)}</span><small>${ehPagina(n.id) ? 'Anotação' : TIPOS[n.tipo]}</small>`, f: () => { location.hash = n.id } }));
      if (v && !/[\[\]|]/.test(v) && !alvoDe(v)) achados.push({ h: `<span>Criar a anotação “${esc(v)}”</span>`, f: () => novaPagina(v, '') }, { h: `<span>Criar a ficha “${esc(v)}”</span>`, f: () => { prefTitulo = v; location.hash === '#nova' ? rota() : location.hash = 'nova' } });
      $('#qkl').innerHTML = achados.map((a, i) => `<li data-q="${i}" class="${i ? '' : 'on'}">${a.h}</li>`).join('') || '<li class="vazio">Nada com esse nome.</li>';
    }
    function telaFicha(n) {
      const ls = lacosDe(n.id), afi = ls.filter(x => x.c === 'afi'), rel = ls.filter(x => x.c === 'rel');
      const back = citam(n.titulo, n.id);
      const item = x => { const d = [x.l.detalhe, x.l.quando].filter(Boolean).join(', '); return `<div class="laco"><span class="rt">${esc(x.rot)}</span>${glifo(x.outro.tipo)}${linkNota(x.outro)}${d ? `<span class="det">${esc(d)}</span>` : ''}<button class="mini" data-dl="${esc(x.l.id)}" aria-label="Remover o laço com ${esc(x.outro.titulo)}">remover</button></div>` };
      return `<article class="ficha"><h2 class="t">${esc(n.titulo)}</h2>${n.resumo ? `<p class="resumo">${esc(n.resumo)}</p>` : ''}
<div class="bar"><span class="tipo">${glifo(n.tipo)}${esc(TIPOS[n.tipo])}</span>${n.tags.map(t => `<button class="tag" data-tag="${esc(t)}" title="Ver as fichas com esta tag">${esc(t)}</button>`).join('')}<span class="sp"></span><button id="editar">Editar</button><button class="ghost" id="apagar">Apagar</button></div>
<div class="grid2"><div><div class="corpo" data-src="ficha">${n.corpo.trim() ? md(n.corpo) : '<p class="vazio">Sem texto ainda. Clique em Editar para escrever.</p>'}</div>
${caixaMargem(n)}</div>
<div><div class="box"><h3>Afiliações</h3>${afi.length ? afi.map(item).join('') : '<p class="vazio">Nenhuma afiliação.</p>'}</div>
<div class="box"><h3>Relações</h3>${rel.length ? rel.map(item).join('') : '<p class="vazio">Nenhuma relação.</p>'}</div>
<div class="box"><h3>Novo laço</h3><form id="flaco">
 <label for="lt">Tipo</label><select id="lt">${Object.entries(LACOS).map(([k, v]) => `<option value="${k}">${v.n}</option>`).join('')}</select>
 <label for="la">Com quem ou o quê</label><input id="la" list="titulos" required placeholder="Nome da ficha" autocomplete="off">
 <div class="f2"><div><label for="ld">Detalhe</label><input id="ld" placeholder="irmã mais velha, general…"></div><div><label for="lq">Quando</label><input id="lq" placeholder="desde o Ano 312…"></div></div>
 <div class="bar"><button class="pri">Adicionar laço</button></div></form></div>
${back.length ? `<div class="box"><h3>Mencionada em</h3>${back.map(linhaDe).join('')}</div>` : ''}</div></div></article>`;
    }
    function telaEditar(n) {
      const r = rasc; rasc = null;
      const v = r || { titulo: n.titulo, tipo: n.tipo, resumo: n.resumo || '', tags: (n.tags || []).join(', '), corpo: n.corpo || '' };
      return `<form id="fed" class="ficha"><h2 class="t">${n.id ? 'Editar ficha' : 'Nova ficha'}</h2>
<div class="f2"><div><label for="et">Nome</label><input id="et" required maxlength="200" value="${esc(v.titulo)}"></div>
<div><label for="ey">Tipo</label><select id="ey">${Object.entries(TIPOS).map(([k, t]) => `<option value="${k}"${v.tipo === k ? ' selected' : ''}>${t}</option>`).join('')}</select></div></div>
<label for="er">Resumo em uma linha</label><input id="er" maxlength="300" value="${esc(v.resumo)}">
<label for="eg">Tags, separadas por vírgula</label><input id="eg" value="${esc(v.tags)}" placeholder="campanha 1, vilão">
<label for="ec">Texto: use [[Nome]] para ligar outra ficha</label>
${campo('ec', v.corpo)}
<div class="bar"><button class="pri">Salvar</button><button type="button" id="cancelar">Cancelar</button></div></form>`;
    }
    // Na consulta o sentido importa: "Serve a" e "Servido por" são opções diferentes (valor tipo|ida ou tipo|volta).
    const OPCOES_LACO = Object.entries(LACOS).flatMap(([k, v]) => v.n === v.inv ? [[k + '|ida', v.n]] : [[k + '|ida', v.n], [k + '|volta', v.inv]]);
    let qtipo = '';
    function telaConsulta() {
      const opT = `<option value="">qualquer tipo</option>` + Object.entries(TIPOS).map(([k, v]) => `<option value="${k}"${qtipo === k ? ' selected' : ''}>${v}</option>`).join('');
      const opL = `<option value="">qualquer laço</option>` + OPCOES_LACO.map(([k, v]) => `<option value="${k}">${v}</option>`).join('');
      return `<h2 class="t">Consulta</h2>
<p class="resumo">Cruze fichas como num banco de dados: por exemplo, personagens que são <i>membro de</i> um grupo <b>e</b> <i>aliados de</i> alguém.</p>
<div class="box"><label for="qt">Mostrar</label><select id="qt">${opT}</select>
<div id="conds" style="margin-top:12px"></div>
<div class="bar"><button id="addc">Adicionar condição</button></div>
<datalist id="qtags">${[...new Set(notas().flatMap(n => n.tags))].map(t => `<option value="${esc(t)}">`).join('')}</datalist></div>
<div id="res"></div>
<template id="tc"><div class="cond"><select data-k="m" aria-label="Condição"><option value="com">tem laço</option><option value="sem">não tem laço</option><option value="tag">tem a tag</option></select><select data-k="l" aria-label="Tipo de laço">${opL}</select><input data-k="a" list="titulos" placeholder="com quem (vazio = qualquer)" aria-label="Com quem"><button data-rc aria-label="Remover condição">×</button></div></template>`;
    }
    function rodarConsulta() {
      const tipo = qtipo = $('#qt').value;
      conds = [...document.querySelectorAll('#conds .cond')].map(c => ({ m: c.querySelector('[data-k=m]').value, l: c.querySelector('[data-k=l]').value, a: c.querySelector('[data-k=a]').value.trim() }));
      document.querySelectorAll('#conds .cond').forEach((c, i) => { const tag = conds[i].m === 'tag', a = c.querySelector('[data-k=a]'); c.querySelector('[data-k=l]').style.display = tag ? 'none' : ''; a.placeholder = tag ? 'nome da tag' : 'com quem (vazio = qualquer)'; a.setAttribute('list', tag ? 'qtags' : 'titulos') });
      const alvos = conds.map(c => c.m !== 'tag' && c.a ? porTitulo(c.a) || null : null); // procura cada nome uma vez só
      const casa = (x, id, l) => { if (!l) return true; const [k, dir] = l.split('|'); if (x.l.tipo !== k) return false; const v = LACOS[k]; return v.n === v.inv || (dir === 'ida' ? x.l.de === id : x.l.para === id) };
      const ok = n => conds.every((c, i) => {
        if (c.m === 'tag') return !c.a || n.tags.some(t => t.toLowerCase() === c.a.toLowerCase());
        const alvo = alvos[i]; if (c.a && !alvo) return c.m === 'sem';
        const tem = lacosDe(n.id).some(x => casa(x, n.id, c.l) && (!alvo || x.outro.id === alvo.id));
        return c.m === 'com' ? tem : !tem;
      });
      const r = notas().filter(n => (!tipo || n.tipo === tipo) && ok(n));
      $('#res').innerHTML = `<div class="box"><h3>${plural(r.length, 'resultado', 'resultados')}</h3>${r.map(n => `<div class="laco">${glifo(n.tipo)}${linkNota(n)}<span class="det">${esc(n.resumo)}</span></div>`).join('') || '<p class="vazio">Nenhuma ficha bate com essas condições.</p>'}</div>`;
    }
    function addCond(c) { const f = $('#tc').content.firstElementChild.cloneNode(true); if (c) { f.querySelector('[data-k=m]').value = c.m; f.querySelector('[data-k=l]').value = c.l; f.querySelector('[data-k=a]').value = c.a } $('#conds').append(f) }

    // ---------- cópia de segurança ----------
    function telaBackup() {
      return `<h2 class="t">Cópia de segurança</h2>
<p class="resumo">${local ? 'Aqui o códex fica salvo só neste navegador.' : 'O códex fica salvo na sua conta do Claude.'} Para guardar uma cópia fora dele, copie o texto e cole num arquivo .json. Para trazer uma cópia de volta, escolha o arquivo ou cole o texto.</p>
<div class="dois"><section class="box"><h3>Guardar</h3><p class="det">${plural(S.notas.size, 'ficha', 'fichas')}, ${plural(S.lacos.size, 'laço', 'laços')}, ${plural(S.paginas.size, 'anotação', 'anotações')} e ${plural(S.margens.size, 'ficha anotada', 'fichas anotadas')}.</p>
 <textarea id="bout" readonly aria-label="Cópia do códex em JSON"></textarea><div class="bar"><button class="pri" id="bcopiar">Copiar</button>${local ? '<button id="bbaixar">Baixar arquivo</button>' : ''}<span class="det" id="bmsg" role="status"></span></div></section>
<section class="box"><h3>Carregar</h3><label for="barq">Arquivo .json</label><input id="barq" type="file" accept=".json,application/json">
 <label for="bin">Ou cole o texto aqui</label><textarea id="bin" spellcheck="false"></textarea>
 <p id="bprev" class="det" role="status"></p><div class="bar"><button class="pri" id="bimport" disabled>Carregar no códex</button></div>
 <p class="det">Fichas com o mesmo código são atualizadas; carregar a mesma cópia duas vezes não repete nada. Uma anotação sua só é trocada se a da cópia for mais nova.</p></section></div>`;
    }
    function backupJSON() {
      const d = new Date(), dia = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      return JSON.stringify({
        formato: 'codex-rpg', versao: 2, exportado: dia,
        notas: notas().map(({ id, titulo, tipo, resumo, tags, corpo, criado, editado }) => ({ id, titulo, tipo, resumo, tags, corpo, criado, editado })),
        lacos: [...S.lacos.values()].map(({ id, de, para, tipo, detalhe, quando, criado }) => ({ id, de, para, tipo, detalhe, quando, criado })),
        paginas: paginas().map(({ id, titulo, corpo, pai, fixada, criado, editado }) => ({ id, titulo, corpo, pai, fixada, criado, editado })),
        margens: [...S.margens.values()].map(({ id, texto, editado }) => ({ id, texto, editado }))
      }, null, 1);
    }
    function lerBackup(txt) {
      let d; try { d = JSON.parse(txt) } catch (e) { return { erro: 'Esse texto não é um JSON válido.' } }
      if (d && !d.notas && Array.isArray(d.paginas)) d.notas = [];
      if (!Array.isArray(d?.notas)) return { erro: 'Não achei a lista "notas" nesse texto.' };
      const idOk = v => typeof v === 'string' && /^[A-Za-z0-9_-]{1,80}$/.test(v), agora = Date.now();
      const mapa = new Map(), p = { novas: [], atualizadas: [], puladas: [], lacos: [], lacosPulados: 0, paginas: [], margens: [], velhas: 0 }, nomes = new Set();
      for (const n of d.notas) {
        const titulo = typeof n?.titulo === 'string' ? n.titulo.trim().slice(0, 200) : '';
        if (!idOk(n?.id) || !titulo || /[\[\]|]/.test(titulo)) { p.puladas.push(titulo || '(sem nome)'); continue }
        const dados = { titulo, tipo: tipoDe(n.tipo), resumo: String(n.resumo ?? '').slice(0, 300), tags: Array.isArray(n.tags) ? [...new Set(n.tags.map(t => String(t).trim()).filter(Boolean))].slice(0, 20) : [], corpo: String(n.corpo ?? ''), criado: +n.criado || agora, editado: +n.editado || agora };
        const igual = porTitulo(titulo), chave = titulo.toLowerCase();
        if (nomes.has(chave)) { p.puladas.push(titulo); continue }
        nomes.add(chave);
        if (S.notas.has(n.id) && (!igual || igual.id === n.id)) { mapa.set(n.id, n.id); p.atualizadas.push({ id: n.id, dados }) }
        else if (igual) { mapa.set(n.id, igual.id); p.puladas.push(titulo) }// já existe com outro código: fica a sua, e os laços apontam para ela
        else { mapa.set(n.id, n.id); p.novas.push({ id: n.id, dados }) }
      }
      const ja = new Set([...S.lacos.values()].map(l => l.de + '>' + l.para + '>' + l.tipo));
      for (const l of Array.isArray(d.lacos) ? d.lacos : []) {
        const de = mapa.get(l?.de) || (S.notas.has(l?.de) ? l.de : null), para = mapa.get(l?.para) || (S.notas.has(l?.para) ? l.para : null), tipo = LACOS[l?.tipo] ? l.tipo : 'outro';
        if (!idOk(l?.id) || !de || !para || de === para || (!S.lacos.has(l.id) && ja.has(de + '>' + para + '>' + tipo))) { p.lacosPulados++; continue }
        ja.add(de + '>' + para + '>' + tipo);
        p.lacos.push({ id: l.id, novo: !S.lacos.has(l.id), dados: { de, para, tipo, detalhe: String(l.detalhe ?? '').slice(0, 200), quando: String(l.quando ?? '').slice(0, 100), criado: +l.criado || agora } });
      }
      for (const x of Array.isArray(d.paginas) ? d.paginas : []) {
        const titulo = typeof x?.titulo === 'string' ? x.titulo.replace(/[\[\]|]/g, '').trim().slice(0, 200) : ''; if (!idOk(x?.id) || !ehPagina(x.id) || !titulo) continue;
        const cá = S.paginas.get(x.id); if (cá && cá.editado >= (+x.editado || 0)) { p.velhas++; continue }
        p.paginas.push({ id: x.id, novo: !cá, dados: { titulo, corpo: String(x.corpo ?? ''), pai: idOk(x.pai) ? x.pai : '', fixada: !!x.fixada, criado: +x.criado || agora, editado: +x.editado || agora } });
      }
      for (const x of Array.isArray(d.margens) ? d.margens : []) {
        const id = mapa.get(x?.id) || (S.notas.has(x?.id) ? x.id : null), texto = String(x?.texto ?? ''); if (!id || !texto.trim()) continue;
        const cá = S.margens.get(id); if (cá && cá.editado >= (+x.editado || 0)) { p.velhas++; continue }
        p.margens.push({ id, dados: { texto, editado: +x.editado || agora } });
      }
      return { plano: p };
    }
    function previa(txt) {
      const box = $('#bprev'), b = $('#bimport'); planoImport = null; b.disabled = true;
      if (!txt.trim()) { box.textContent = ''; return }
      const r = lerBackup(txt); if (r.erro) { box.textContent = r.erro; return }
      const p = r.plano, partes = []; planoImport = p;
      if (p.novas.length) partes.push('criar ' + plural(p.novas.length, 'ficha nova', 'fichas novas'));
      const ln = p.lacos.filter(x => x.novo).length, la = p.lacos.length - ln;
      if (p.atualizadas.length || la) partes.push('atualizar ' + [p.atualizadas.length && plural(p.atualizadas.length, 'ficha', 'fichas'), la && plural(la, 'laço', 'laços')].filter(Boolean).join(' e '));
      if (ln) partes.push('ligar ' + plural(ln, 'laço novo', 'laços novos'));
      if (p.paginas.length) partes.push('trazer ' + plural(p.paginas.length, 'anotação', 'anotações'));
      if (p.margens.length) partes.push('trazer a sua anotação em ' + plural(p.margens.length, 'ficha', 'fichas'));
      let s = partes.length ? `Isso vai ${partes.join(', ').replace(/, ([^,]*)$/, ' e $1')}.` : 'Nada novo para carregar.';
      if (p.puladas.length) s += ` ${plural(p.puladas.length, 'ficha fica', 'fichas ficam')} de fora porque o nome já existe ou não serve: ${p.puladas.slice(0, 5).join(', ')}${p.puladas.length > 5 ? '…' : ''}.`;
      if (p.lacosPulados) s += ` ${plural(p.lacosPulados, 'laço fica', 'laços ficam')} de fora (repetido ou sem as duas fichas).`;
      if (p.velhas) s += ` ${plural(p.velhas, 'anotação fica como está', 'anotações ficam como estão')}: a daqui é igual ou mais nova.`;
      box.textContent = s; b.disabled = !(p.novas.length || p.atualizadas.length || p.lacos.length || p.paginas.length || p.margens.length);
    }
    async function importar() {
      const p = planoImport; if (!p) return; importando = true; planoImport = null;
      const fila = [...p.novas.map(x => ['notas', x]), ...p.atualizadas.map(x => ['notas', x]), ...p.lacos.map(x => ['lacos', x]), ...p.paginas.map(x => ['paginas', x]), ...p.margens.map(x => ['margens', x])]; let i = 0, falhas = 0;
      $('#bimport').disabled = true;
      for (const [col, x] of fila) { S[col].set(x.id, { ...x.dados, id: x.id }); if (!await put(col, x.id, x.dados, true)) falhas++; $('#bprev').textContent = `Carregando ${++i} de ${fila.length}…` }
      importando = false;
      aviso(falhas ? `Carreguei ${fila.length - falhas} de ${fila.length} itens; ${falhas} falharam. Carregue a mesma cópia de novo: o que já entrou não se repete.` : `Pronto: ${plural(p.novas.length + p.atualizadas.length, 'ficha', 'fichas')} e ${plural(p.lacos.length, 'laço', 'laços')} carregados${p.paginas.length + p.margens.length ? `, com ${plural(p.paginas.length + p.margens.length, 'anotação', 'anotações')}` : ''}.`);
      location.hash = 'inicio';
    }
    async function copiar() {
      const ta = $('#bout'), msg = $('#bmsg');
      try { await navigator.clipboard.writeText(ta.value); msg.textContent = 'Copiado. Cole num arquivo .json para guardar.' }
      catch (e) { ta.focus(); ta.select(); msg.textContent = 'Não consegui copiar sozinho: o texto está selecionado, use Ctrl+C.' }
    }

    // ---------- grafo ----------
    function telaGrafo() {
      const cont = contagem();
      return `<div class="gtop"><h2 class="t">Grafo</h2><p class="dica">Arraste para mover, role ou pince para dar zoom, clique numa ficha para abrir.</p></div>
<div class="chave" role="group" aria-label="Destacar um tipo">${Object.keys(TIPOS).filter(t => cont[t]).map(t => `<button data-k="${t}" class="${destaque === t ? 'on' : ''}" aria-pressed="${destaque === t}">${glifo(t)}${PLURAL[t]} <span class="n">${cont[t]}</span></button>`).join('')}${S.paginas.size ? `<button data-k="pagina" class="${destaque === 'pagina' ? 'on' : ''}" aria-pressed="${destaque === 'pagina'}">${glifo('pagina')}Anotações <span class="n">${S.paginas.size}</span></button>` : ''}</div>
<div class="fig" id="gfig"><canvas id="gc" role="img" aria-label="Grafo com ${plural(S.notas.size, 'ficha', 'fichas')} e ${plural(S.lacos.size, 'laço', 'laços')}"></canvas></div>`;
    }
    // O canvas não lê var(): resolve as cores do tema atual por um elemento de prova.
    function cores() { const p = document.createElement('span'); p.style.display = 'none'; document.body.append(p); const r = {}; for (const k of ['ink', 'mute', 'line', 'fio', 'bg']) { p.style.color = `var(--${k})`; r[k] = getComputedStyle(p).color } p.remove(); return r }
    function forma(ctx, t, x, y, r, cor, fundo) {
      if (t === 'pagina') { ctx.beginPath(); ctx.rect(x - r * .75, y - r, r * 1.5, r * 2); for (const k of [-.3, .2]) { ctx.moveTo(x - r * .35, y + r * k); ctx.lineTo(x + r * .35, y + r * k) } ctx.fillStyle = fundo; ctx.fill(); ctx.lineWidth = Math.max(1.3, r * .2); ctx.strokeStyle = cor; ctx.stroke(); return }
      t = tipoDe(t); ctx.beginPath();
      if (t === 'personagem' || t === 'evento') ctx.arc(x, y, r, 0, Math.PI * 2);
      else if (t === 'reino' || t === 'nota') ctx.rect(x - r * .88, y - r * .88, r * 1.76, r * 1.76);
      else if (t === 'item') { ctx.moveTo(x, y - r * 1.15); ctx.lineTo(x + r * 1.15, y); ctx.lineTo(x, y + r * 1.15); ctx.lineTo(x - r * 1.15, y); ctx.closePath() }
      else if (t === 'lugar') { ctx.moveTo(x, y - r * 1.15); ctx.lineTo(x + r * 1.1, y + r * .85); ctx.lineTo(x - r * 1.1, y + r * .85); ctx.closePath() }
      else if (t === 'criatura') { ctx.moveTo(x, y + r * 1.15); ctx.lineTo(x + r * 1.1, y - r * .85); ctx.lineTo(x - r * 1.1, y - r * .85); ctx.closePath() }
      else { for (let i = 0; i < 6; i++) { const a = Math.PI / 3 * i; ctx[i ? 'lineTo' : 'moveTo'](x + r * Math.cos(a), y + r * Math.sin(a)) } ctx.closePath() }
      if (t === 'evento' || t === 'nota') { ctx.fillStyle = fundo; ctx.fill(); ctx.lineWidth = Math.max(1.6, r * .32); ctx.strokeStyle = cor; ctx.stroke() }
      else { ctx.fillStyle = cor; ctx.fill() }
    }
    function montarGrafo() {
      const cv = $('#gc'), fig = $('#gfig'); if (!cv) return; const ctx = cv.getContext('2d');
      const velho = G; if (velho) { velho.stop = true; velho.ro?.disconnect() }
      // posições e câmera sobrevivem a cada atualização do banco: a teia não pula
      const pos = velho?.pos || new Map(), cam = velho?.cam || { x: 0, y: 0, k: 1 }; let mexeu = velho?.mexeu || false;
      const N = [...notas().map(n => margem(n.id) ? { ...n, corpo: n.corpo + '\n' + margem(n.id) } : n), ...paginas().map(p => ({ ...p, tipo: 'pagina' }))].map(n => { const p = pos.get(n.id); return { n, x: p ? p.x : (Math.random() - .5) * 400, y: p ? p.y : (Math.random() - .5) * 400, vx: 0, vy: 0, d: 0 } });
      const idx = new Map(N.map((o, i) => [o.n.id, i])), E = [], visto = new Set();
      for (const l of S.lacos.values()) if (idx.has(l.de) && idx.has(l.para) && l.de !== l.para) E.push({ a: idx.get(l.de), b: idx.get(l.para), w: false });
      N.forEach((o, i) => { const re = /\[\[([^\]|\n]+)/g; let m; while (m = re.exec(o.n.corpo)) { const t = alvoDe(m[1]); if (!t || t.id === o.n.id || !idx.has(t.id)) continue; const j = idx.get(t.id), k = Math.min(i, j) + '-' + Math.max(i, j); if (visto.has(k)) continue; visto.add(k); E.push({ a: i, b: j, w: true }) } });
      for (const e of E) { N[e.a].d++; N[e.b].d++ }
      let alpha = !velho || N.some(o => !pos.has(o.n.id)) ? 1 : .12, drag = null, hover = null, ptrs = new Map(), pinch = 0, moved = false, rodando = false, C = cores();
      const g = { pos: new Map(N.map(o => [o.n.id, o])), cam, stop: false, get mexeu() { return mexeu } }; G = g;
      const forca = 900 * Math.max(1, N.length / 30); // teia grande precisa de mais espaço
      const raio = o => 6 + Math.min(o.d, 12) * 1.2;
      function enquadrar() {
        if (mexeu || !N.length) return; const W = fig.clientWidth, H = fig.clientHeight; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const o of N) { x0 = Math.min(x0, o.x); y0 = Math.min(y0, o.y); x1 = Math.max(x1, o.x); y1 = Math.max(y1, o.y) }
        cam.k = Math.min(1.6, Math.max(.2, Math.min((W - 140) / (x1 - x0 || 1), (H - 100) / (y1 - y0 || 1)))); cam.x = -(x0 + x1) / 2 * cam.k; cam.y = -(y0 + y1) / 2 * cam.k
      }
      function step() {
        for (let i = 0; i < N.length; i++)for (let j = i + 1; j < N.length; j++) { const a = N[i], b = N[j], dx = a.x - b.x, dy = a.y - b.y, d2 = dx * dx + dy * dy + .01; if (d2 > 250000) continue; const f = Math.min(forca / d2, .5) * alpha; a.vx += dx * f; a.vy += dy * f; b.vx -= dx * f; b.vy -= dy * f }
        for (const e of E) { const a = N[e.a], b = N[e.b], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, f = (d - (e.w ? 140 : 100)) * .02 * alpha; a.vx += dx / d * f; a.vy += dy / d * f; b.vx -= dx / d * f; b.vy -= dy / d * f }
        for (const o of N) { o.vx -= o.x * .004 * alpha; o.vy -= o.y * .004 * alpha; if (o !== drag) { o.x += o.vx; o.y += o.vy } o.vx *= .6; o.vy *= .6 }
        alpha *= .985;
      }
      function draw() {
        const W = fig.clientWidth, H = fig.clientHeight; ctx.clearRect(0, 0, W, H);
        if (!N.length) { ctx.fillStyle = C.mute; ctx.font = '16px "Source Sans 3",sans-serif'; ctx.textAlign = 'center'; ctx.fillText('Crie fichas e laços para ver a teia aqui.', W / 2, H / 2); return }
        // em foco: a ficha sob o cursor, ou a última aberta; ela e os fios dela ficam em vermelho
        const foco = hover || (ultimaFicha && idx.has(ultimaFicha) ? N[idx.get(ultimaFicha)] : null), viz = new Set();
        if (foco) for (const e of E) { if (N[e.a] === foco) viz.add(N[e.b]); if (N[e.b] === foco) viz.add(N[e.a]) }
        const fraco = o => destaque && o.n.tipo !== destaque && o !== foco;
        ctx.save(); ctx.translate(W / 2 + cam.x, H / 2 + cam.y); ctx.scale(cam.k, cam.k);
        for (const e of E) {
          const a = N[e.a], b = N[e.b], liga = foco && (a === foco || b === foco);
          ctx.globalAlpha = !liga && fraco(a) && fraco(b) ? .15 : 1; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y);
          ctx.setLineDash(e.w ? [4 / cam.k, 4 / cam.k] : []); ctx.strokeStyle = liga ? C.fio : e.w ? C.line : C.mute; ctx.lineWidth = (liga ? 2.2 : e.w ? 1 : 1.2) / cam.k; ctx.stroke()
        }
        ctx.setLineDash([]);
        for (const o of N) { ctx.globalAlpha = fraco(o) ? .2 : 1; forma(ctx, o.n.tipo, o.x, o.y, raio(o), o === foco ? C.fio : C.ink, C.bg) }
        ctx.globalAlpha = 1; ctx.font = `${14 / cam.k}px "Source Sans 3",sans-serif`; ctx.textAlign = 'center'; ctx.lineJoin = 'round';
        // os nomes mais ligados entram primeiro; o que cairia em cima de outro espera o zoom
        const caixas = [], peso = o => o === foco ? 1e6 : viz.has(o) ? 1e3 + o.d : o.d;
        for (const o of [...N].sort((a, b) => peso(b) - peso(a))) {
          if (fraco(o)) continue; const y = o.y + raio(o) + 15 / cam.k, w = (o.lw ??= ctx.measureText(o.n.titulo).width * cam.k) / cam.k / 2 + 3 / cam.k, h = 15 / cam.k;
          if (o !== foco && caixas.some(c => Math.abs(c.x - o.x) < c.w + w && Math.abs(c.y - y) < h)) continue; caixas.push({ x: o.x, y, w });
          ctx.lineWidth = 4 / cam.k; ctx.strokeStyle = C.bg; ctx.strokeText(o.n.titulo, o.x, y); ctx.fillStyle = o === foco ? C.fio : C.ink; ctx.fillText(o.n.titulo, o.x, y)
        }
        ctx.restore();
      }
      // a simulação só roda enquanto a teia se ajeita ou uma ficha é arrastada; parada, o grafo não gasta nada
      function loop() { if (g.stop) { rodando = false; return } step(); enquadrar(); draw(); if (alpha > .01 || (drag && drag !== 'pan')) requestAnimationFrame(loop); else rodando = false }
      function kick(a) { alpha = Math.max(alpha, a); if (!rodando && !g.stop) { rodando = true; requestAnimationFrame(loop) } }
      function size() { const r = fig.getBoundingClientRect(), dpr = devicePixelRatio || 1; cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); enquadrar(); draw() }
      const ro = new ResizeObserver(size); ro.observe(fig); g.ro = ro; g.draw = draw; g.recolor = () => { C = cores(); draw() };
      const mundo = (cx, cy) => { const r = cv.getBoundingClientRect(); return { x: (cx - r.left - r.width / 2 - cam.x) / cam.k, y: (cy - r.top - r.height / 2 - cam.y) / cam.k } };
      const acha = p => { let best = null, bd = 1e9; for (const o of N) { const d = Math.hypot(o.x - p.x, o.y - p.y); if (d < raio(o) + 6 / cam.k && d < bd) { bd = d; best = o } } return best };
      const zoom = (f, cx, cy) => { const r = cv.getBoundingClientRect(), mx = cx - r.left - r.width / 2, my = cy - r.top - r.height / 2, k = Math.min(4, Math.max(.2, cam.k * f)); cam.x = mx - (mx - cam.x) * k / cam.k; cam.y = my - (my - cam.y) * k / cam.k; cam.k = k; draw() };
      let ini = { x: 0, y: 0 }; // ponto do toque: arrastar devagar também conta como arrastar
      cv.addEventListener('pointerdown', e => {
        mexeu = true; cv.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY }); moved = false; ini = { x: e.clientX, y: e.clientY };
        if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; pinch = Math.hypot(a.x - b.x, a.y - b.y); drag = null; return }
        const o = acha(mundo(e.clientX, e.clientY)); drag = o || 'pan'; if (o) kick(.3)
      });
      cv.addEventListener('pointermove', e => {
        const p = ptrs.get(e.pointerId);
        if (!p) { const o = acha(mundo(e.clientX, e.clientY)); if (o !== hover) { hover = o; cv.style.cursor = o ? 'pointer' : 'grab'; draw() } return }
        const dx = e.clientX - p.x, dy = e.clientY - p.y; if (Math.hypot(e.clientX - ini.x, e.clientY - ini.y) > 4) moved = true; ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (ptrs.size === 2) { const [a, b] = [...ptrs.values()], d = Math.hypot(a.x - b.x, a.y - b.y); if (pinch) zoom(d / pinch, (a.x + b.x) / 2, (a.y + b.y) / 2); pinch = d; return }
        if (drag === 'pan') { cam.x += dx; cam.y += dy; draw() } else if (drag) { const w = mundo(e.clientX, e.clientY); drag.x = w.x; drag.y = w.y; drag.vx = drag.vy = 0; kick(.3) }
      });
      cv.addEventListener('pointerup', e => { ptrs.delete(e.pointerId); if (drag && drag !== 'pan' && !moved) location.hash = drag.n.id; drag = null; if (ptrs.size < 2) pinch = 0 });
      cv.addEventListener('pointercancel', e => { ptrs.delete(e.pointerId); drag = null; pinch = 0 });
      cv.addEventListener('pointerleave', () => { if (hover && !ptrs.size) { hover = null; draw() } });
      cv.addEventListener('wheel', e => { e.preventDefault(); mexeu = true; zoom(e.deltaY < 0 ? 1.12 : .89, e.clientX, e.clientY) }, { passive: false });
      size(); kick(alpha);
    }
    const reTema = () => { if (G && !G.stop) G.recolor?.() };
    matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', reTema);
    new MutationObserver(reTema).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

    // ---------- render ----------
    function render(forcar) {
      renderLista();
      document.querySelectorAll('header nav a').forEach(a => a.classList.toggle('on', a.dataset.v === (view === 'pagina' ? 'anotacoes' : view)));
      const m = $('#main'), chave = view + '|' + (atual || '') + '|' + editando;
      if (!forcar) {
        if ($('#pcorpo') || $('#mtexto')) return; // escrevendo uma anotação: o banco não redesenha por cima
        if (importando || ((view === 'nova' || editando) && $('#fed'))) return; // formulário aberto: nunca apagar
        const a = document.activeElement; if (m.dataset.v === chave && a && m.contains(a) && a.matches('input,textarea,select')) return; // não apagar o que está sendo digitado
      }
      m.dataset.v = chave;
      if (view !== 'grafo' && G && !G.stop) { G.stop = true; G.ro?.disconnect() }
      if (view === 'ficha') { const n = S.notas.get(atual); m.innerHTML = !n ? `<p class="vazio">${pronto.notas ? 'Essa ficha não existe mais.' : 'Carregando…'}</p>` : editando ? telaEditar(n) : telaFicha(n) }
      else if (view === 'anotacoes') m.innerHTML = telaAnotacoes();
      else if (view === 'pagina') { const p = S.paginas.get(atual); m.innerHTML = p ? telaPagina(p) : `<p class="vazio">${pronto.paginas ? 'Essa anotação não existe mais.' : 'Carregando…'}</p>` }
      else if (view === 'nova') { m.innerHTML = telaEditar({ titulo: prefTitulo, tipo: filtroTipo || 'personagem' }); prefTitulo = '' }
      else if (view === 'grafo') { m.innerHTML = telaGrafo(); montarGrafo() }
      else if (view === 'consulta') { m.innerHTML = telaConsulta(); (conds.length ? conds : [{ m: 'com', l: '', a: '' }]).forEach(addCond); rodarConsulta() }
      else if (view === 'backup') { m.innerHTML = telaBackup(); $('#bout').value = backupJSON() }
      else m.innerHTML = telaInicio();
    }
    let abrirEscrevendo = '';
    function rota() {
      gravarTudo();
      let h = 'inicio'; try { h = decodeURIComponent(location.hash.slice(1)) || 'inicio' } catch (e) { }
      editando = margemAberta = escrevendo = false; fechar(); // trocar de tela fecha qualquer diálogo: confirmar nunca age sobre outra ficha
      if (['inicio', 'anotacoes', 'grafo', 'consulta', 'backup'].includes(h)) { view = h; atual = null }
      else if (ehPagina(h)) { view = 'pagina'; atual = ultimaFicha = h; escrevendo = abrirEscrevendo === h }
      else if (h === 'nova') { view = 'nova'; atual = null }
      else { view = 'ficha'; atual = h; ultimaFicha = h }
      gaveta = view === 'pagina' || view === 'anotacoes' ? 'paginas' : 'fichas';
      $('#side').classList.remove('open'); $('#menu').setAttribute('aria-expanded', 'false');
      render(true); window.scrollTo(0, 0);
      if (view === 'pagina' && abrirEscrevendo === h) { abrirEscrevendo = ''; const t = $('#ptitulo'); t?.focus(); t?.select() }
    }
    function modal(html) { $('#mbox').innerHTML = html; $('#modal').style.display = 'flex'; $('#mbox button')?.focus() }
    const fechar = () => { $('#modal').style.display = 'none' };

    async function salvarFicha() {
      const titulo = $('#et').value.trim(); if (!titulo) return;
      if (/[\[\]|]/.test(titulo)) { modal(`<h3 id="mtit">Tire [ ] e | do nome</h3><p>Esses sinais quebram os links [[ ]].</p><div class="bar"><button class="pri" data-x>Entendi</button></div>`); return }
      const id = view === 'nova' ? novoId() : atual, dup = porTitulo(titulo);
      if (dup && dup.id !== id) { modal(`<h3 id="mtit">Já existe uma ficha com esse nome</h3><p>Escolha outro nome para não confundir os links [[${esc(titulo)}]].</p><div class="bar"><button class="pri" data-x>Entendi</button></div>`); return }
      const antes = S.notas.get(id), rascunho = lerForm(), eraNova = view === 'nova';
      const data = { titulo, tipo: $('#ey').value, resumo: $('#er').value.trim(), tags: [...new Set($('#eg').value.split(',').map(t => t.trim()).filter(Boolean))], corpo: $('#ec').value, criado: antes?.criado || Date.now(), editado: Date.now() };
      editando = false; S.notas.set(id, { ...data, id });
      if (location.hash === '#' + id) render(true); else location.hash = id;
      if (!await put('notas', id, data, true)) { // não salvou: devolve o texto ao editor em vez de perdê-lo
        if (antes) S.notas.set(id, antes); else S.notas.delete(id);
        rasc = rascunho;
        if (eraNova) { location.hash = 'nova' } else { editando = true; render(true) }
        return;
      }
      if (antes && antes.titulo !== titulo) { // renomear: atualiza os [[links]] nas outras fichas
        const k = await renomearLinks(antes.titulo, titulo, id);
        if (k) aviso(`Links atualizados em ${plural(k, 'lugar', 'lugares')}.`);
        render(true);
      }
    }
    async function criarPorTitulo(t, tipo) {
      const id = novoId(), data = { titulo: t.trim(), tipo: tipoDe(tipo), resumo: '', tags: [], corpo: '', criado: Date.now(), editado: Date.now() };
      S.notas.set(id, { ...data, id }); await put('notas', id, data, true); return id;
    }
    // ---------- eventos ----------
    document.addEventListener('click', async e => {
      const t = e.target;
      if (t.closest('[data-x]') || t.id === 'modal') { fechar(); return }
      if (t.closest('#avisoX')) { aviso(''); return }
      if (t.closest('#avisoAcao')) { const f = desfazer; aviso(''); if (f) await f(); return }
      if (t.closest('#abrir')) { abrirRapido(); return }
      const aba = t.closest('[data-g]'); if (aba) { gaveta = aba.dataset.g; $('#busca').value = ''; renderLista(); return }
      const dob = t.closest('[data-dobra]'); if (dob) { const id = dob.dataset.dobra; fechadas.has(id) ? fechadas.delete(id) : fechadas.add(id); renderLista(); $(`[data-dobra="${CSS.escape(id)}"]`)?.focus(); return }
      const qi = t.closest('[data-q]'); if (qi) { fechar(); achados[+qi.dataset.q]?.f(); return }
      const tg = t.closest('[data-tag]'); if (tg) { gaveta = 'fichas'; filtroTipo = ''; $('#busca').value = tg.dataset.tag; renderLista(); $('#side').classList.add('open'); $('#menu').setAttribute('aria-expanded', 'true'); return }
      const bb = t.closest('[data-b]'); if (bb) { formatar(bb.closest('.campo').querySelector('textarea'), BARRA[+bb.dataset.b]); return }
      const ir = t.closest('[data-ir]'); if (ir) { $(`[data-h="${ir.dataset.ir}"]`)?.scrollIntoView({ block: 'start' }); return }
      const mo = t.closest('[data-modelo]'); if (mo) { novaPagina(...MODELOS[mo.dataset.modelo][1]()); return }
      if (t.id === 'novapagina') { novaPagina('Sem título', ''); return }
      if (t.id === 'pdentro') { fechadas.delete(atual); novaPagina('Sem título', '', atual); return }
      if (t.id === 'pler' || t.id === 'pescrever') { escrevendo = t.id === 'pescrever'; gravarTudo(); render(true); $('#pcorpo')?.focus(); return }
      if (t.id === 'pfixar') { mudarPagina(atual, { fixada: !S.paginas.get(atual)?.fixada }); render(true); return }
      if (t.id === 'pficha') { const p = S.paginas.get(atual); if (!p) return; rasc = { titulo: p.titulo, tipo: 'nota', resumo: '', tags: '', corpo: p.corpo }; location.hash = 'nova'; return }
      if (t.id === 'papagar') {
        const p = S.paginas.get(atual); if (!p) return; const q = filhas(p.id).length;
        modal(`<h3 id="mtit">Apagar “${esc(p.titulo)}”?</h3><p>${q ? `${plural(q, 'página que está', 'páginas que estão')} dentro dela ${q > 1 ? 'continuam' : 'continua'} no caderno. ` : ''}Dá para desfazer logo em seguida.</p><div class="bar"><button class="pri" id="simpagina" data-id="${esc(p.id)}">Apagar</button><button data-x>Cancelar</button></div>`); return;
      }
      if (t.id === 'simpagina') {
        fechar(); const p = S.paginas.get(t.dataset.id); if (!p) return; const fs = filhas(p.id).map(f => f.id); escrevendo = false; location.hash = 'anotacoes';
        for (const f of fs) mudarPagina(f, { pai: p.pai }); gravarTudo(); await del('paginas', p.id, true); render(true);
        aviso(`“${p.titulo}” foi apagada.`, { acao: 'Desfazer', fn: async () => { S.paginas.set(p.id, p); await put('paginas', p.id, semId(p), true); for (const f of fs) mudarPagina(f, { pai: p.id }); gravarTudo(); location.hash = p.id } }); return;
      }
      if (t.id === 'mabrir') { margemAberta = !margemAberta; gravarTudo(); render(true); $('#mtexto')?.focus(); return }
      if (t.id === 'bbaixar') { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([$('#bout').value], { type: 'application/json' })); a.download = 'codex-copia.json'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); return }
      if (t.id === 'criaanot') { fechar(); novaPagina(t.dataset.t, '', atual); return }
      if (t.id === 'criaficha') { fechar(); prefTitulo = t.dataset.t; location.hash = 'nova'; return }
      const novo = t.closest('a.wl.novo'); if (novo && view === 'pagina') {
        e.preventDefault(); const nt = novo.dataset.t || ''; modal(`<h3 id="mtit">“${esc(nt)}” ainda não existe</h3><p>O que você quer criar?</p><div class="bar"><button class="pri" id="criaanot" data-t="${esc(nt)}">Anotação</button><button id="criaficha" data-t="${esc(nt)}">Ficha</button><button data-x>Cancelar</button></div>`); return;
      }
      if (novo) { e.preventDefault(); prefTitulo = novo.dataset.t || ''; if (location.hash === '#nova') rota(); else location.hash = 'nova'; return }
      if (t.closest('#menu')) { const s = $('#side').classList.toggle('open'); $('#menu').setAttribute('aria-expanded', s); return }
      if (t.id === 'editar') { editando = true; render(true); $('#ec')?.focus(); return }
      if (t.id === 'cancelar') { if (view === 'nova') location.hash = ultimaFicha && S.notas.has(ultimaFicha) ? ultimaFicha : 'inicio'; else { editando = false; render(true) } return }
      if (t.id === 'apagar') {
        const n = S.notas.get(atual); if (!n) return; const q = lacosDe(n.id).length;
        modal(`<h3 id="mtit">Apagar “${esc(n.titulo)}”?</h3><p>A ficha${q ? ` e ${plural(q, 'laço', 'laços')} dela` : ''}${margem(n.id) ? ', com a sua anotação,' : ''} saem do códex. Dá para desfazer logo em seguida. Links [[ ]] em outras fichas ficam tracejados.</p><div class="bar"><button class="pri" id="simapagar" data-id="${esc(n.id)}">Apagar</button><button data-x>Cancelar</button></div>`); return
      }
      if (t.id === 'simapagar') {
        fechar(); const id = t.dataset.id, n = S.notas.get(id); if (!n) return; const ls = lacosDe(id).map(x => x.l), mg = S.margens.get(id); location.hash = 'inicio';
        for (const l of ls) await del('lacos', l.id, true); if (mg) await del('margens', id, true); await del('notas', id, true); render(true);
        aviso(`“${n.titulo}” foi apagada.`, { acao: 'Desfazer', fn: async () => { S.notas.set(id, n); await put('notas', id, semId(n), true); if (mg) { S.margens.set(id, mg); await put('margens', id, semId(mg), true) } for (const l of ls) { S.lacos.set(l.id, l); await put('lacos', l.id, semId(l), true) } location.hash = id } }); return
      }
      const dl = t.closest('[data-dl]'); if (dl) {
        const l = S.lacos.get(dl.dataset.dl); if (!l) return; await del('lacos', l.id, true); render(true);
        aviso('Laço removido.', { acao: 'Desfazer', fn: async () => { S.lacos.set(l.id, l); await put('lacos', l.id, semId(l), true); render(true) } }); return
      }
      const k = t.closest('[data-k]'); if (k) { destaque = destaque === k.dataset.k ? '' : k.dataset.k; document.querySelectorAll('.chave button').forEach(b => { b.classList.toggle('on', b.dataset.k === destaque); b.setAttribute('aria-pressed', b.dataset.k === destaque) }); G?.draw?.(); return }
      if (t.id === 'addc') { addCond(); rodarConsulta(); return }
      if (t.closest('[data-rc]')) { t.closest('.cond').remove(); rodarConsulta(); return }
      const s = t.closest('.sug li'); if (s) { escolher(s.closest('.campo').querySelector('textarea'), +s.dataset.i); return }
      if (t.id === 'bcopiar') { copiar(); return }
      if (t.id === 'bimport') { importar(); return }
    });
    document.addEventListener('submit', async e => {
      e.preventDefault();
      if (e.target.id === 'fed') { await salvarFicha(); return }
      if (e.target.id === 'frapido') { const v = $('#rapido').value.trim(); if (v) await anotarRapido(v); return }
      if (e.target.id === 'flaco') {
        // lê tudo antes de qualquer espera: o formulário pode ser redesenhado enquanto o banco grava
        const de = atual, tipo = $('#lt').value, nome = $('#la').value.trim(), detalhe = $('#ld').value.trim(), quando = $('#lq').value.trim();
        if (!nome || !S.notas.has(de)) return;
        const alvo = porTitulo(nome);
        if (alvo && alvo.id === de) { aviso('Uma ficha não pode ter laço com ela mesma.', { tipo: 'erro' }); return }
        const sim = LACOS[tipo].n === LACOS[tipo].inv;
        if (alvo && [...S.lacos.values()].some(l => l.tipo === tipo && ((l.de === de && l.para === alvo.id) || (sim && l.de === alvo.id && l.para === de)))) { aviso('Esse laço já existe.', { tipo: 'erro' }); return }
        if (/[\[\]|]/.test(nome)) { aviso('Tire [ ] e | do nome.', { tipo: 'erro' }); return }
        const idAlvo = alvo ? alvo.id : await criarPorTitulo(nome, LACOS[tipo].alvo || 'personagem');
        const id = novoId(), data = { de, para: idAlvo, tipo, detalhe, quando, criado: Date.now() };
        S.lacos.set(id, { ...data, id }); render(true); await put('lacos', id, data, true); if (atual === de) $('#la')?.focus();
      }
    });
    document.addEventListener('input', e => {
      const t = e.target;
      if (t.id === 'busca') { renderLista(); return }
      if (t.closest('#conds') || t.id === 'qt') { rodarConsulta(); return }
      if (t.id === 'bin') { previa(t.value); return }
      if (t.id === 'qk') { listarRapido(); return }
      if (t.id === 'ptitulo') { const v = t.value.replace(/[\[\]|]/g, '').trim(), a = $('#lista a.on span'); if (a) a.textContent = v || 'Sem título'; return }
      if (t.id === 'pcorpo') mudarPagina(atual, { corpo: t.value }, true);
      if (t.id === 'mtexto') mudarMargem(atual, t.value);
      if (t.classList.contains('ed')) menuEd(t);
    });
    document.addEventListener('change', async e => {
      const t = e.target;
      if (t.id === 'ptitulo') { await sairTitulo(t); return }
      if (t.id === 'ppai') { mudarPagina(atual, { pai: t.value }); render(true); return }
      if (t.matches('input[data-ln]')) {
        const ln = +t.dataset.ln, src = t.closest('[data-src]')?.dataset.src, pg = t.dataset.pg || (src === 'pagina' ? atual : '');
        if (pg) mudarPagina(pg, { corpo: marcar(S.paginas.get(pg)?.corpo || '', ln, t.checked) }, true);
        else if (src === 'margem') mudarMargem(atual, marcar(margem(atual), ln, t.checked));
        else if (src === 'ficha') { const n = S.notas.get(atual); if (!n) return; const d = { ...n, corpo: marcar(n.corpo, ln, t.checked), editado: Date.now() }; S.notas.set(atual, d); await put('notas', d.id, semId(d), true) }
        t.nextElementSibling?.classList.toggle('feito', t.checked); return;
      }
      if (t.id === 'ftipo') { filtroTipo = t.value; renderLista(); return }
      if (t.closest('#conds') || t.id === 'qt') { rodarConsulta(); return }
      if (t.id === 'barq' && t.files[0]) { const txt = await t.files[0].text(); $('#bin').value = txt; previa(txt) }
    });
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape') { fechar(); if ($('#side').classList.contains('open')) { $('#side').classList.remove('open'); $('#menu').setAttribute('aria-expanded', 'false') } }
      const t = e.target, ctrl = e.ctrlKey || e.metaKey;
      if (ctrl && !e.shiftKey && !e.altKey && e.key.toLowerCase() === 'k') { e.preventDefault(); abrirRapido(); return }
      const anda = (it, d) => { const i = it.findIndex(x => x.classList.contains('on')), j = (i + d + it.length) % it.length; it.forEach((x, k) => x.classList.toggle('on', k === j)); it[j]?.scrollIntoView({ block: 'nearest' }) };
      const dir = e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0;
      if (t.id === 'qk') { const it = [...document.querySelectorAll('#qkl [data-q]')]; if (dir && it.length) { e.preventDefault(); anda(it, dir) } else if (e.key === 'Enter') { e.preventDefault(); it.find(x => x.classList.contains('on'))?.click() } return }
      if (t.id === 'ptitulo' && e.key === 'Enter') { e.preventDefault(); if (!escrevendo) { escrevendo = true; sairTitulo(t); render(true) } $('#pcorpo')?.focus(); return }
      if (!t.classList?.contains('ed') || e.isComposing) return;
      const ul = sugDe(t);
      if (!ul.hidden) {
        const it = [...ul.children];
        if (dir) { e.preventDefault(); anda(it, dir); return }
        if (e.key === 'Enter' || e.key === 'Tab') { e.preventDefault(); escolher(t, Math.max(0, it.findIndex(x => x.classList.contains('on')))); return }
        if (e.key === 'Escape') { ul.hidden = true; return }
      }
      if (ctrl && !e.altKey && 'bi'.includes(e.key.toLowerCase())) { e.preventDefault(); formatar(t, e.key.toLowerCase() === 'b' ? BARRA[2] : BARRA[3]) }
      else if (e.key === 'Enter' && !e.shiftKey && !ctrl) { if (enterLista(t)) e.preventDefault() }
      else if (e.key === 'Tab' && recuar(t, e.shiftKey)) e.preventDefault();
    });
    document.addEventListener('mousedown', e => { if (e.target.closest('.barra button, .sug li')) e.preventDefault() }); // o cursor continua no texto
    document.addEventListener('focusout', e => { if (e.target.classList?.contains('ed')) { const u = sugDe(e.target); if (u) u.hidden = true } });
    document.addEventListener('dblclick', e => { if (e.target.closest('[data-src=pagina]') && !e.target.closest('a,input')) { escrevendo = true; render(true); $('#pcorpo')?.focus() } });
    addEventListener('pagehide', gravarTudo); document.addEventListener('visibilitychange', () => { if (document.hidden) gravarTudo() });
    window.addEventListener('hashchange', rota);

    // ---------- início ----------
    // Se a página for republicada com uma ficha aberta no editor, o rascunho volta sozinho.
    const lerForm = () => $('#fed') ? { titulo: $('#et').value, tipo: $('#ey').value, resumo: $('#er').value, tags: $('#eg').value, corpo: $('#ec').value } : null;
    window.claude?.hot?.snapshot?.(() => { gravarTudo(); return { hash: location.hash, rascunho: lerForm(), escrevendo, margemAberta } });
    async function conectar() {
      let d = null; try { d = window.claude?.use ? await window.claude.use('db') : null } catch (e) { d = null }
      if (!d) { local = true; lerLocal(); for (const c of COLS) pronto[c] = true; aviso('O banco do Claude não está disponível aqui: o que você escrever fica salvo só neste navegador.', { tipo: 'teste' }); render(); return }
      db = d; COLS.forEach(ouvir);
    }
    function iniciar(d) {
      if (d?.rascunho && d.hash === location.hash) rasc = d.rascunho;
      rota();
      if (rasc && view === 'ficha') { editando = true; render(true) }
      else if (d?.hash === location.hash && (d.escrevendo || d.margemAberta)) { escrevendo = !!d.escrevendo; margemAberta = !!d.margemAberta; render(true) }
      conectar();
    }
    window.claude?.hot?.ready ? window.claude.hot.ready(iniciar) : iniciar(window.claude?.hot?.data ?? {});
  }
