// Typesets the equations written as plain text inside the workbooks ("I_lim = [V_BE + V_out·(1 − a)] / (a·R_sc)",
// "Id = Kn.Vov^2", "SRF = 1/(2*pi*raiz(L*Cpar))") as MathML, the way LaTeX would: italic single letters,
// subscripts, superscripts, fractions and roots. Prose around the equation is left alone.
(function (G) {
  'use strict';
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const GREEK = { alpha: 'α', beta: 'β', gamma: 'γ', delta: 'δ', Delta: 'Δ', epsilon: 'ε', eta: 'η', theta: 'θ', lambda: 'λ', mu: 'μ', pi: 'π',
    rho: 'ρ', sigma: 'σ', Sigma: 'Σ', tau: 'τ', phi: 'φ', Phi: 'Φ', psi: 'ψ', omega: 'ω', Omega: 'Ω' };
  const FUNCS = new Set(['sin', 'cos', 'tan', 'atan', 'arctan', 'asin', 'acos', 'sinh', 'cosh', 'tanh', 'exp', 'ln', 'log', 'log10', 'max', 'min',
    'sen', 'tg', 'Re', 'Im', 'arg', 'abs', 'MAX', 'MIN', 'LN', 'EXP', 'LOG', 'LOG10', 'ABS', 'ATAN', 'SIN', 'COS', 'TAN']);
  const ROOTS = new Set(['sqrt', 'raiz', 'SQRT', 'RAIZ', 'RAIZQ']);
  // short prose words that end an equation run
  const STOP = new Set(['de', 'da', 'do', 'das', 'dos', 'e', 'em', 'no', 'na', 'com', 'para', 'por', 'que', 'se', 'ou', 'um', 'uma', 'o', 'os', 'as', 'ao',
    'the', 'and', 'of', 'in', 'on', 'for', 'at', 'to', 'with', 'or', 'is', 'if', 'by', 'an', 'when', 'where', 'onde', 'quando', 'como', 'mas', 'but']);
  const SUPD = { '²': '2', '³': '3', '¹': '1', '⁴': '4', '⁻': '−', '⁰': '0', '⁵': '5', '⁶': '6', '⁷': '7', '⁸': '8', '⁹': '9' };
  const SUBD = { '₀': '0', '₁': '1', '₂': '2', '₃': '3', '₄': '4', '₅': '5', '₆': '6', '₇': '7', '₈': '8', '₉': '9' };
  const UNIT = /^[pnµμumkMG]?(Hz|V|A|W|T|Ω|F|H|s|m|K|Wb|VA|ohm)$|^(mm|cm|kg|dB|ppm|rad)$/;
  const REL = new Set(['=', '≈', '≤', '≥', '<', '>', '→', '≠', '∝', '≡', '~']);

  // ---------- tokenizer: every token keeps its source span so a run can be cut back out of the text
  const ID = /[A-Za-zÀ-ÖØ-öø-ÿΑ-Ωα-ωµμΔ][A-Za-z0-9À-ÖØ-öø-ÿΑ-Ωα-ωµμ_₀-₉′'\u0300-\u036f]*/y;
  const NUM = /\d+(?:[.,]\d+)?(?:[eE][+-]?\d+)?/y;
  function tokenize(s) {
    const t = []; let i = 0;
    while (i < s.length) {
      const ch = s[i];
      if (/\s/.test(ch)) { i++; continue; }
      NUM.lastIndex = i; let m = NUM.exec(s);
      if (m) {
        // "0,664" is a number, but "f(a, b)" and "1, 2" separate
        const v = m[0];
        t.push({ k: 'num', v, a: i, b: i + v.length }); i += v.length; continue;
      }
      ID.lastIndex = i; m = ID.exec(s);
      if (m && ch !== '∑' && ch !== 'Σ') { let v = m[0]; const ext = /_/.test(v) && s.slice(i + v.length).match(/^,[A-Za-zÀ-ÿ][A-Za-z0-9À-ÿ]*(?=$|[\s)·*\/+=−-])/); if (ext) v += ext[0]; t.push({ k: 'id', v, a: i, b: i + v.length }); i += v.length; continue; }
      if (ch === '∥') { t.push({ k: 'op', v: '‖', a: i, b: i + 1 }); i++; continue; }
      if (s.startsWith('||', i)) { t.push({ k: 'op', v: '‖', a: i, b: i + 2 }); i += 2; continue; }
      if (s.startsWith('->', i)) { t.push({ k: 'op', v: '→', a: i, b: i + 2 }); i += 2; continue; }
      if (s.startsWith('<=', i)) { t.push({ k: 'op', v: '≤', a: i, b: i + 2 }); i += 2; continue; }
      if (s.startsWith('>=', i)) { t.push({ k: 'op', v: '≥', a: i, b: i + 2 }); i += 2; continue; }
      if ('+-−*·×/^=≈≤≥<>→≠∝≡~()[]{}|‖√∑Σ,.:²³¹⁴⁰⁵⁶⁷⁸⁹⁻'.includes(ch)) { t.push({ k: 'op', v: ch, a: i, b: i + 1 }); i++; continue; }
      t.push({ k: 'x', v: ch, a: i, b: i + 1 }); i++;
    }
    return t;
  }
  const isProse = (tk, nx, pv) => (tk.k === 'op' && tk.v === '|' && pv && pv.b < tk.a && nx && nx.a > tk.b) || (tk.k === 'op' && tk.v === '.' && !(nx && nx.a === tk.b && (nx.k !== 'op' || nx.v === '('))) || tk.k === 'x' || (tk.k === 'id' && (STOP.has(tk.v) || (/^[a-zà-ÿ]{4,}$/i.test(tk.v) && !FUNCS.has(tk.v) && !ROOTS.has(tk.v) && !GREEK[tk.v] && !/_/.test(tk.v) && !/^[A-Z][a-z]{0,4}\d*$/.test(tk.v)))) || (tk.k === 'op' && tk.v === ':');

  // ---------- parser → MathML
  function P(toks) { this.t = toks; this.i = 0; }
  P.prototype.peek = function (o) { return this.t[this.i + (o || 0)]; };
  P.prototype.eat = function (v) { const tk = this.t[this.i]; if (tk && tk.v === v) { this.i++; return true; } return false; };
  P.prototype.need = function (v) { if (!this.eat(v)) throw 0; };
  P.prototype.rel = function () {
    const t0 = this.peek();
    let h = t0 && t0.k === 'op' && REL.has(t0.v) ? '' : this.sum();
    for (let tk; (tk = this.peek()) && tk.k === 'op' && REL.has(tk.v);) { this.i++; h += `<mo>${esc(tk.v === '~' ? '∼' : tk.v)}</mo>` + this.sum(); }
    return h;
  };
  P.prototype.sum = function () {
    let h = '', first = true;
    for (;;) {
      const tk = this.peek();
      if (tk && tk.k === 'op' && (tk.v === '+' || tk.v === '-' || tk.v === '−')) { this.i++; h += `<mo>${tk.v === '+' ? '+' : '−'}</mo>`; }
      else if (!first) break;
      h += this.prod(); first = false;
      const nx = this.peek(); if (!nx || nx.k !== 'op' || !(nx.v === '+' || nx.v === '-' || nx.v === '−')) break;
    }
    return h;
  };
  const MUL = new Set(['*', '·', '×', '.', '‖']);
  P.prototype.startsFactor = function () {
    const tk = this.peek(); if (!tk) return false;
    if (tk.k === 'num' || tk.k === 'id') return true;
    return tk.k === 'op' && '([{|√∑Σ'.includes(tk.v);
  };
  P.prototype.prod = function () {
    let acc = this.pow();
    for (;;) {
      const tk = this.peek();
      if (tk && tk.k === 'op' && MUL.has(tk.v)) {
        if (tk.v === '.' && !(this.peek(1) && (this.peek(1).k !== 'op' || this.peek(1).v === '('))) break;
        this.i++;
        if (tk.v === '‖') { acc = `<mrow>${acc}<mo>‖</mo>${this.prod()}</mrow>`; continue; }
        acc = `<mrow>${acc}<mo>${tk.v === '×' ? '×' : '·'}</mo>${this.pow()}</mrow>`; continue;
      }
      if (tk && tk.k === 'op' && tk.v === '/') { this.i++; const den = this.pow(true); acc = `<mfrac>${strip(acc)}${den}</mfrac>`; continue; }
      if (this.startsFactor() && !(tk.k === 'op' && tk.v === '|')) { acc = `<mrow>${acc}<mo>&#x2062;</mo>${this.pow()}</mrow>`; continue; }
      break;
    }
    return acc;
  };
  P.prototype.pow = function (bare) {
    let b = this.unary(bare);
    for (;;) {
      const tk = this.peek();
      if (tk && tk.k === 'op' && tk.v === '^') { this.i++; const e = this.unary(true); b = `<msup>${b}${e}</msup>`; continue; }
      if (tk && tk.k === 'op' && SUPD[tk.v]) { let e = ''; while (this.peek() && SUPD[this.peek().v]) { e += SUPD[this.peek().v]; this.i++; } b = `<msup>${b}<mn>${esc(e.replace('−', '−'))}</mn></msup>`; continue; }
      break;
    }
    return b;
  };
  P.prototype.unary = function (bare) {
    const tk = this.peek();
    if (tk && tk.k === 'op' && (tk.v === '-' || tk.v === '−' || tk.v === '+')) { this.i++; return `<mrow><mo>${tk.v === '+' ? '+' : '−'}</mo>${this.unary(bare)}</mrow>`; }
    return this.atom(bare);
  };
  // a group used as numerator / denominator / exponent loses its parentheses, as in LaTeX
  function strip(h) { const m = h.match(/^<mrow><mo>\(<\/mo>([\s\S]*)<mo>\)<\/mo><\/mrow>$/); return m && balanced(m[1]) ? `<mrow>${m[1]}</mrow>` : h; }
  function balanced(h) { let d = 0; for (const m of h.matchAll(/<mo>([()])<\/mo>/g)) { d += m[1] === '(' ? 1 : -1; if (d < 0) return false; } return d === 0; }
  P.prototype.group = function (o, c) {
    this.need(o); const inner = this.list(); this.need(c);
    return `<mrow><mo>${o}</mo>${inner}<mo>${c}</mo></mrow>`;
  };
  P.prototype.list = function () {
    let h = this.rel();
    while (this.peek() && this.peek().v === ',') { this.i++; h += '<mo separator="true">,</mo>' + this.rel(); }
    return `<mrow>${h}</mrow>`;
  };
  P.prototype.atom = function (bare) {
    const tk = this.peek(); if (!tk) throw 0;
    if (tk.k === 'num') {
      this.i++;
      const u = this.peek();
      const e = tk.v.match(/^(.+?)[eE]([+-]?)(\d+)$/);
      const n = e ? `<mrow><mn>${esc(e[1])}</mn><mo>×</mo><msup><mn>10</mn><mn>${e[2] === '-' ? '−' : ''}${+e[3]}</mn></msup></mrow>` : `<mn>${esc(tk.v)}</mn>`;
      if (u && u.k === 'id' && UNIT.test(u.v)) { this.i++; return `<mrow>${n}<mspace width="0.17em"/><mi mathvariant="normal">${esc(u.v)}</mi></mrow>`; }
      return n;
    }
    if (tk.k === 'op') {
      if (tk.v === '(') { const g = this.group('(', ')'); return bare ? strip(g) : g; }
      if (tk.v === '[') return this.group('[', ']');
      if (tk.v === '{') return this.group('{', '}');
      if (tk.v === '|') { this.i++; const inner = this.sum(); this.need('|'); return `<mrow><mo>|</mo>${inner}<mo>|</mo></mrow>`; }
      if (tk.v === '√') { this.i++; const a = this.peek() && this.peek().v === '(' ? strip(this.group('(', ')')) : this.pow(); return `<msqrt>${a}</msqrt>`; }
      if (tk.v === '∑' || tk.v === 'Σ') { this.i++; return '<mo>∑</mo>'; }
      throw 0;
    }
    if (tk.k === 'id') {
      this.i++;
      const nx = this.peek(), call = nx && nx.v === '(' && nx.a === tk.b;
      if (ROOTS.has(tk.v) && call) return `<msqrt>${strip(this.group('(', ')'))}</msqrt>`;
      if (FUNCS.has(tk.v)) {
        const f = `<mi mathvariant="normal">${esc(tk.v.toLowerCase())}</mi>`;
        if (call) return `<mrow>${f}<mo>&#x2061;</mo>${this.group('(', ')')}</mrow>`;
        if (nx && (nx.v === '[')) return `<mrow>${f}<mo>&#x2061;</mo>${this.group('[', ']')}</mrow>`;
        return `<mrow>${f}<mo>&#x2061;</mo>${this.pow()}</mrow>`;
      }
      const fg = tk.v.match(/^(sin|cos|sen|tan|tg)([α-ωΑ-Ω])$/);
      if (fg) return `<mrow><mi mathvariant="normal">${fg[1]}</mi><mo>&#x2061;</mo><mi>${fg[2]}</mi></mrow>`;
      let h = ident(tk.v);
      if (call) h = `<mrow>${h}${this.group('(', ')')}</mrow>`;          // V_BE(on), ρ(T), H(s)
      else if (nx && nx.v === '[' && nx.a === tk.b) {   // y[n], f[Hz]: the bracket keeps its text upright
        let k = this.i + 1, txt = ''; while (k < this.t.length && this.t[k].v !== ']' && k - this.i < 8) { txt += (txt && this.t[k].a > this.t[k - 1].b ? ' ' : '') + this.t[k].v; k++; }
        if (k < this.t.length && this.t[k].v === ']') { this.i = k + 1; h = `<mrow>${h}<mo>[</mo><mtext>${esc(txt)}</mtext><mo>]</mo></mrow>`; }
      }
      return h;
    }
    throw 0;
  };
  function word(w) {
    if (GREEK[w]) return GREEK[w];
    return w.replace(/[₀-₉]/g, c => SUBD[c]);
  }
  function mi(w) {
    w = word(w);
    if (/^\d+$/.test(w)) return `<mn>${w}</mn>`;
    return [...w].length === 1 ? `<mi>${esc(w)}</mi>` : `<mi mathvariant="normal">${esc(w)}</mi>`;
  }
  // V_BE → V with subscript BE; Vout / Rsc / gm → same, by the engineering habit of writing the index inline
  function ident(v) {
    let prime = ''; const pm = v.match(/['′*]+$/); if (pm) { prime = pm[0].replace(/'/g, '′'); v = v.slice(0, -pm[0].length); }
    let base, sub = '';
    const k = v.indexOf('_');
    if (k > 0) {
      base = v.slice(0, k); sub = v.slice(k + 1).replace(/_/g, ',');
      if (/^[A-Z][a-z0-9]{1,2}$/.test(base) && !/^(Re|Pr|Nu|Gr|Ra|Bi)$/.test(base)) { sub = base.slice(1) + ',' + sub; base = base[0]; }
    }
    else {
      const sd = v.match(/^(.*?)([₀-₉]+)$/), gd = v.match(/^([a-zA-Z]+)(\d+)$/), gl = v.match(/^([Α-Ωα-ω])([a-z0-9]{1,3})$/);
      if (sd && sd[1]) { base = sd[1]; sub = sd[2]; }
      else if (gd && GREEK[gd[1]]) { base = gd[1]; sub = gd[2]; }
      else if (gl) { base = gl[1]; sub = gl[2]; }
      else if (!GREEK[v] && /^[A-Z][a-z0-9]{1,4}$/.test(v) && !/^(Re|Pr|Nu|Gr|Ra|Bi|Am|Np|Ns|Ap|Is)$/.test(v)) { base = v[0]; sub = v.slice(1); }
      else if (/^[gr][a-z]\d?$/.test(v) || /^f[A-Z]{1,2}$/.test(v)) { base = v[0]; sub = v.slice(1); }
      else base = v;
    }
    let b = mi(base);
    if (prime) b = `<msup>${b}<mo>${prime}</mo></msup>`;
    if (!sub) return b;
    const s = sub.split(',').map(x => GREEK[x] ? `<mi>${GREEK[x]}</mi>` : /^\d+$/.test(word(x)) ? `<mn>${word(x)}</mn>` : `<mi mathvariant="normal">${esc(word(x))}</mi>`).join('<mo>,</mo>');
    return `<msub>${b}<mrow>${s}</mrow></msub>`;
  }

  // ---------- find equation runs in a line of prose
  function runs(s) {
    const t = tokenize(s), out = [];
    let i = 0;
    while (i < t.length) {
      if (isProse(t[i], t[i + 1], t[i - 1])) { i++; continue; }
      let j = i;
      while (j < t.length && !isProse(t[j], t[j + 1], t[j - 1])) {
        // a comma followed by a new "x = …" ends this equation
        if (t[j].v === ',' && t[j + 1] && t[j + 2] && t[j + 1].k === 'id' && t[j + 2].k === 'op' && REL.has(t[j + 2].v)) break;
        if (j > i && t[j].a > t[j - 1].b && (t[j].k === 'id' || t[j].k === 'num' || '([√'.includes(t[j].v)) && (t[j - 1].k === 'id' || ')]}'.includes(t[j - 1].v) || SUPD[t[j - 1].v])) break;
        j++;
      }
      let seg = t.slice(i, j);
      // an opening bracket never closed (prose resumes inside it) ends the equation there; a stray closer starts it after
      { let d = 0, from = 0, to = seg.length; seg.forEach((x, k) => { if ('([{'.includes(x.v)) d++; else if (')]}'.includes(x.v)) { if (d) d--; else if (k >= seg.length / 2) to = Math.min(to, k); else from = k + 1; } }); seg = seg.slice(from, to);
        const st = []; seg.forEach((x, k) => { if ('([{'.includes(x.v)) st.push(k); else if (')]}'.includes(x.v)) st.pop(); }); if (st.length) seg = seg.slice(0, st[0]); }
      for (;;) { let d = 0, last = -1; seg.forEach((x, k) => { if ('([{'.includes(x.v)) d++; else if (')]}'.includes(x.v)) d--; else if (x.v === ',' && !d) last = k; });
        if (last < 0 || seg.slice(last + 1).some(x => x.k === 'op' && REL.has(x.v))) break; seg = seg.slice(0, last); }
      // "Use f ≤ SRF/3", "Ganho DC = 1": a word followed, after a space, by another term with no operator is prose
      while (seg.length > 2 && seg[0].k === 'id' && seg[0].v.length >= 3 && !GREEK[seg[0].v] && !FUNCS.has(seg[0].v) && !ROOTS.has(seg[0].v) && seg[1].a > seg[0].b && (seg[1].k === 'id' || seg[1].k === 'num')) seg = seg.slice(1);
      // trim dangling separators / unmatched closers at the edges
      while (seg.length && /^[,;)\]}]$/.test(seg[seg.length - 1].v) && !balancedTok(seg)) seg.pop();
      while (seg.length && /^[,;]$/.test(seg[seg.length - 1].v)) seg.pop();
      while (seg.length && /^[,;)\]}(]$/.test(seg[0].v) && !balancedTok(seg)) seg.shift();
      const hasRel = seg.some((x, k) => x.k === 'op' && REL.has(x.v) && k < seg.length - 1);
      // "Cgs ( = Ciss − Crss )": an equation explained inside parentheses is math even with only + and −
      const mathy = (seg.length > 1 && seg[0].v === '(' && seg[1] && seg[1].v === '=') || seg.some(x => x.k === 'op' && '/^*·×√²³_'.includes(x.v)) || seg.some(x => x.k === 'id' && (/_/.test(x.v) || ROOTS.has(x.v)));
      if (seg.length >= 3 && hasRel && mathy && balancedTok(seg)) {
        try {
          const p = new P(seg), html = p.list();
          if (p.i === seg.length) out.push({ a: seg[0].a, b: seg[seg.length - 1].b, html });
        } catch (e) { /* not an equation after all */ }
      }
      i = j > i && j < t.length && !isProse(t[j], t[j + 1], t[j - 1]) ? j : j + 1;
    }
    return out;
  }
  function balancedTok(seg) {
    let d = 0;
    for (const x of seg) { if ('([{'.includes(x.v)) d++; else if (')]}'.includes(x.v)) { d--; if (d < 0) return false; } }
    return d === 0;
  }

  // plain-prose identifiers still get their subscript: "V_BE" → V<sub>BE</sub>
  // powers typed with a caret in running text: "ΔT^0.25", "e^(−t/τ)", "z = e^{sT}" → real superscripts (on escaped html)
  const SUP_T = /\^(?:\{([^{}<>]{1,40})\}|\(((?:[^()<>]|\((?:[^()<>]|\([^()<>]*\))*\)){1,60})\)|(⌊[^⌊⌋<>]{1,30}⌋|[-−]?(?:\d+(?:[.,]\d+)?|[A-Za-zα-ωΑ-Ω][A-Za-z0-9α-ω]{0,9}))(?![A-Za-z0-9(]))/g;
  function sup(h) { return h.includes('^') ? h.replace(SUP_T, (m, a, b, c) => `<sup>${(a || b || c).replace(/^-/, '−')}</sup>`) : h; }
  function subs(h) {
    h = sup(h);
    return h.replace(/(^|[^\w&#;])([A-Za-zΑ-Ωα-ωµμ]{1,4})_([A-Za-z0-9Α-Ωα-ω]{1,8}(?:,[A-Za-z0-9]{1,6})?)(?![\w])/g, (m, p, a, b) => `${p}${a}<sub>${b}</sub>`);
  }

  // text → html: equations as MathML, the rest through `plain` (escaping, quote chips…)
  function mathify(s, plain, display) {
    s = String(s);
    if (/\n/.test(s)) return s.split(/\n/).map(l => mathify(l, plain, display)).join('<br>');
    if (!/[=≈≤≥→]|->/.test(s)) return subs(plain(s));
    const rs = runs(s);
    if (!rs.length) return subs(plain(s));
    // the whole line is one equation (an optional "Label:" before it) → display style
    const pre = s.slice(0, rs[0].a), post = s.slice(rs[rs.length - 1].b);
    if (display !== false && rs.length === 1 && /^\s*([^=]{0,40}:)?\s*$/.test(pre) && /^[\s.;,]*$/.test(post)) {
      return (pre.trim() ? `<span class="eql">${subs(plain(pre.trim()))}</span>` : '') + `<math display="block" class="eq">${rs[0].html}</math>`;
    }
    let h = '', k = 0;
    for (const r of rs) { h += subs(plain(s.slice(k, r.a))) + `<math class="eq">${r.html}</math>`; k = r.b; }
    return h + subs(plain(s.slice(k)));
  }
  G.MathText = { mathify, runs, tokenize, sup };
})(window);
