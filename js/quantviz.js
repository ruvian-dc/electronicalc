/* quantviz.js — "Visualização" tab of the quantization-error calculator: how a sample becomes a code, drawn live.
   Reads the inputs of tab 01 from the book, draws the sampled sine, a magnifier on one sample, the staircase transfer
   curve with its saw-tooth error, the error of every sample and the worked numbers. Sliders write back to the inputs. */
'use strict';
(function (G) {
  const N = 64;                                   // samples in the window (same as the table of tab 05)
  // inputs on '01 Entradas' (sheet 1), column B
  const ROW = { n: 5, vmin: 6, vmax: 7, mode: 8, fs: 9, fin: 11, A: 12, off: 13, bw: 14, k: 15 };
  const C = {
    ln: 'var(--k-ln,#2b3644)', note: 'var(--k-note,#5b6675)', grid: 'var(--k-grid,#dfe5ee)', bg: 'var(--k-bg,#fcfdfe)',
    x: 'var(--k-val,#1a62c4)', smp: 'var(--k-idc,#2e7d32)', q: 'var(--k-vdc,#c62828)', e: 'var(--k-vac,#c76a00)', band: 'var(--k-iac,#6a3fc1)',
    lvl: 'var(--k-m1,#a9bad8)', fill: 'var(--k-fill,#edf2f9)',
  };

  function read(B, cid, over) {
    const g = k => (over && over[k] !== undefined) ? over[k] : B.v(cid(1, ROW[k], 2));
    const num = (k, d) => { const v = +g(k); return isFinite(v) ? v : d; };
    const s = { n: Math.max(1, Math.min(24, Math.round(num('n', 4)))), vmin: num('vmin', 0), vmax: num('vmax', 3.3), fs: num('fs', 1000), fin: num('fin', 50),
      A: num('A', 1), off: num('off', 1.65), k: Math.max(0, Math.min(N - 1, Math.round(num('k', 3)))) };
    s.trunc = /^trunc/i.test(String(g('mode') || ''));
    if (!(s.vmax > s.vmin)) s.vmax = s.vmin + 1;
    if (!(s.fs > 0)) s.fs = 1;
    s.L = Math.pow(2, s.n); s.FSR = s.vmax - s.vmin; s.D = s.FSR / s.L;
    s.emax = s.trunc ? s.D : s.D / 2; s.sig = s.D / Math.sqrt(12); s.Ts = 1 / s.fs;
    s.x = t => s.off + s.A * Math.sin(2 * Math.PI * s.fin * t);
    s.code = x => { const p = (x - s.vmin) / s.D; return Math.max(0, Math.min(s.L - 1, s.trunc ? Math.floor(p) : Math.round(p))); };
    s.qv = x => s.vmin + s.code(x) * s.D;
    s.smp = [];
    for (let k = 0; k < N; k++) { const t = k * s.Ts, x = s.x(t), q = s.qv(x); s.smp.push({ k, t, x, p: (x - s.vmin) / s.D, N: s.code(x), q, e: q - x }); }
    return s;
  }

  // ---------- numbers
  function num(v, d, L) { return String(+v.toFixed(d)).replace('.', L === 'pt' ? ',' : '.').replace('-', '\u2212'); }
  function eng(v, u, L, d = 4) {
    if (!isFinite(v)) return '—';
    const P = [[1e9, 'G'], [1e6, 'M'], [1e3, 'k'], [1, ''], [1e-3, 'm'], [1e-6, 'µ'], [1e-9, 'n'], [1e-12, 'p']];
    let k = v === 0 ? 3 : P.findIndex(([m]) => Math.abs(v) >= m * 0.99995); if (k < 0) k = P.length - 1;
    let n = +(v / P[k][0]).toPrecision(d);
    if (Math.abs(n) >= 1000 && k > 0) { k--; n = +(v / P[k][0]).toPrecision(d); }
    return String(n).replace('.', L === 'pt' ? ',' : '.').replace('-', '\u2212') + '\u2009' + P[k][1] + u;
  }
  const sgn = (v, u, L) => (v >= 0 ? '+' : '') + eng(v, u, L);

  // ---------- svg helpers
  const f1 = v => (Math.round(v * 10) / 10).toString();
  const pl = pts => pts.map(p => f1(p[0]) + ',' + f1(p[1])).join(' ');
  const txt = (x, y, t, o = {}) => `<text x="${f1(x)}" y="${f1(y)}" font-size="${o.s || 12}" text-anchor="${o.a || 'start'}" style="fill:${o.c || C.note}"${o.b ? ' font-weight="700"' : ''}${o.i ? ' font-style="italic"' : ''}>${t}</text>`;
  const ln = (x1, y1, x2, y2, c, w = 1, dash) => `<line x1="${f1(x1)}" y1="${f1(y1)}" x2="${f1(x2)}" y2="${f1(y2)}" style="stroke:${c}" stroke-width="${w}"${dash ? ` stroke-dasharray="${dash}"` : ''}/>`;
  const svgOpen = (w, h, cls = '') => `<svg class="kc-fig qv ${cls}" viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg" font-family="Arial,Helvetica,Roboto,sans-serif"><rect width="${w}" height="${h}" rx="10" style="fill:${C.bg}"/>`;
  function ticks(a, b, n) {
    const span = b - a, st = Math.pow(10, Math.floor(Math.log10(span / n))), m = [1, 2, 2.5, 5, 10].find(m => span / (st * m) <= n) * st;
    const out = []; for (let v = Math.ceil(a / m) * m; v <= b + m * 1e-9; v += m) out.push(+v.toPrecision(12)); return out;
  }
  function frame(x0, y0, w, h, xa, xb, ya, yb, L, xu, yu, o = {}) {
    const X = v => x0 + (v - xa) / (xb - xa) * w, Y = v => y0 + h - (v - ya) / (yb - ya) * h;
    let g = '';
    if (!o.noy) for (const v of ticks(ya, yb, o.ny || 5)) { g += ln(x0, Y(v), x0 + w, Y(v), C.grid, 1); g += txt(x0 - 6, Y(v) + 4, o.yf ? o.yf(v) : eng(v, yu, L, 3), { a: 'end', s: 11 }); }
    if (!o.nox) for (const v of (o.xt || ticks(xa, xb, o.nx || 8))) { g += ln(X(v), y0 + h, X(v), y0 + h + 4, C.note, 1); g += txt(X(v), y0 + h + 16, o.xf ? o.xf(v) : eng(v, xu, L, 3), { a: 'middle', s: 11 }); }
    g += `<rect x="${x0}" y="${y0}" width="${w}" height="${h}" fill="none" style="stroke:${C.note}" stroke-width="1"/>`;
    return { X, Y, g };
  }
  const clip = (id, x, y, w, h) => `<clipPath id="${id}"><rect x="${x}" y="${y}" width="${w}" height="${h}"/></clipPath>`;

  // ---------- 1: the sampled sine over the whole window
  function mainPlot(s, L, pt) {
    const W = 560, H = 320, x0 = 58, y0 = 34, w = W - x0 - 16, h = H - y0 - 40;
    const tb = N * s.Ts, pad = s.FSR * 0.04;
    const F = frame(x0, y0, w, h, 0, tb, s.vmin - pad, s.vmax + pad, L, 's', 'V');
    let g = svgOpen(W, H) + `<defs>${clip('qvc1', x0, y0, w, h)}</defs>` + F.g;
    g += `<g clip-path="url(#qvc1)">`;
    if (s.L <= 64) for (let j = 0; j < s.L; j++) g += ln(x0, F.Y(s.vmin + j * s.D), x0 + w, F.Y(s.vmin + j * s.D), C.lvl, 0.8, '3 3');
    const cur = []; for (let i = 0; i <= 600; i++) { const t = tb * i / 600; cur.push([F.X(t), F.Y(s.x(t))]); }
    g += `<polyline points="${pl(cur)}" fill="none" style="stroke:${C.x}" stroke-width="2"/>`;
    let d = ''; s.smp.forEach((p, i) => { d += (i ? ` V${f1(F.Y(p.q))}` : `M${f1(F.X(0))},${f1(F.Y(p.q))}`) + ` H${f1(F.X(p.t + s.Ts))}`; });
    g += `<path d="${d}" fill="none" style="stroke:${C.q}" stroke-width="2.2"/>`;
    for (const p of s.smp) g += ln(F.X(p.t), F.Y(p.x), F.X(p.t), F.Y(p.q), C.e, 2);
    for (const p of s.smp) g += `<circle cx="${f1(F.X(p.t))}" cy="${f1(F.Y(p.x))}" r="2.8" style="fill:${C.smp}"/>`;
    const sk = s.smp[s.k];
    g += ln(F.X(sk.t), y0, F.X(sk.t), y0 + h, C.ln, 1, '4 3') + `<circle cx="${f1(F.X(sk.t))}" cy="${f1(F.Y(sk.x))}" r="6" fill="none" style="stroke:${C.ln}" stroke-width="1.6"/>`;
    g += '</g>';
    const leg = [[C.x, pt ? 'x(t) analógico' : 'analog x(t)'], [C.smp, pt ? 'amostras x_k' : 'samples x_k'], [C.q, pt ? 'saída quantizada q' : 'quantized output q'], [C.e, pt ? 'erro e_k' : 'error e_k']];
    let lx = 16; for (const [c, t] of leg) { g += `<rect x="${lx}" y="12" width="14" height="4" rx="2" style="fill:${c}"/>` + txt(lx + 19, 18, t, { s: 12, c: C.ln }); lx += 26 + t.length * 6.6; }
    g += txt(W - 16, 18, (pt ? 'k = ' : 'k = ') + s.k, { a: 'end', s: 12, c: C.ln, b: 1 });
    if (s.L > 64) g += txt(x0 + 6, y0 + 14, pt ? `${s.L} níveis: os degraus só aparecem na lupa abaixo` : `${s.L} levels: the steps only show in the magnifier below`, { s: 11 });
    return g + '</svg>';
  }

  // ---------- 2: magnifier on sample k — which level the sample is rounded to, and the error
  function zoomPlot(s, L, pt) {
    const W = 372, H = 270, x0 = 54, y0 = 30, w = W - x0 - 64, h = H - y0 - 34;
    const sk = s.smp[s.k], cy = (sk.x + sk.q) / 2, half = 2.6 * s.D;
    // time span: ±1.6 samples, narrower when the sine crosses many steps between samples
    const slope = Math.abs(2 * Math.PI * s.fin * s.A * Math.cos(2 * Math.PI * s.fin * sk.t)), dt = Math.min(1.6 * s.Ts, slope > 0 ? 2.2 * s.D / slope : 1e9);
    const ta = sk.t - dt, tb = sk.t + dt;
    const F = frame(x0, y0, w, h, ta, tb, cy - half, cy + half, L, 's', 'V', { noy: 1, xt: [sk.t - s.Ts, sk.t, sk.t + s.Ts].filter(t => t >= ta - 1e-12 && t <= tb + 1e-12), xf: v => 't' + ((r => r === 0 ? '_k' : r > 0 ? '_k+' + r : '_k−' + -r)(Math.round((v - sk.t) / s.Ts))) });
    let g = svgOpen(W, H) + `<defs>${clip('qvc2', x0, y0, w, h)}</defs>` + F.g;
    g += txt(W / 2, 18, pt ? 'Lupa na amostra k' : 'Magnifier on sample k', { a: 'middle', s: 13, c: C.ln, b: 1 });
    g += `<g clip-path="url(#qvc2)">`;
    // band of inputs that give code N
    const lo = s.trunc ? sk.q : sk.q - s.D / 2, hi = s.trunc ? sk.q + s.D : sk.q + s.D / 2;
    g += `<rect x="${x0}" y="${f1(F.Y(hi))}" width="${w}" height="${f1(F.Y(lo) - F.Y(hi))}" style="fill:${C.band}" fill-opacity=".13"/>`;
    const j0 = Math.floor((cy - half - s.vmin) / s.D) - 1, j1 = Math.ceil((cy + half - s.vmin) / s.D) + 1;
    for (let j = j0; j <= j1; j++) {
      if (j < 0 || j > s.L - 1) continue;
      const v = s.vmin + j * s.D, on = j === sk.N;
      g += ln(x0, F.Y(v), x0 + w, F.Y(v), on ? C.q : C.lvl, on ? 1.8 : 1, on ? '' : '4 3');
      if (!s.trunc) g += ln(x0, F.Y(v + s.D / 2), x0 + w, F.Y(v + s.D / 2), C.grid, 1, '1 3');
    }
    const cur = []; for (let i = 0; i <= 200; i++) { const t = ta + (tb - ta) * i / 200; cur.push([F.X(t), F.Y(s.x(t))]); }
    g += `<polyline points="${pl(cur)}" fill="none" style="stroke:${C.x}" stroke-width="2"/>`;
    for (const k of [s.k - 1, s.k, s.k + 1]) {
      if (k < 0 || k >= N) continue;
      const p = s.smp[k];
      g += ln(F.X(p.t), F.Y(p.q), F.X(p.t + s.Ts), F.Y(p.q), C.q, 2.4);
      if (k > 0 && k > s.k - 1) g += ln(F.X(p.t), F.Y(s.smp[k - 1].q), F.X(p.t), F.Y(p.q), C.q, 2.4);
      g += `<circle cx="${f1(F.X(p.t))}" cy="${f1(F.Y(p.x))}" r="${k === s.k ? 5 : 3.5}" style="fill:${C.smp}"/>`;
    }
    // the error arrow
    const ex = F.X(sk.t) + 10, ya = F.Y(sk.x), yb = F.Y(sk.q);
    if (Math.abs(yb - ya) > 6) {
      const dir = yb > ya ? 1 : -1;
      g += ln(ex, ya, ex, yb - dir * 6, C.e, 2) + `<polygon points="${f1(ex - 4)},${f1(yb - dir * 7)} ${f1(ex + 4)},${f1(yb - dir * 7)} ${f1(ex)},${f1(yb)}" style="fill:${C.e}"/>`;
    }
    { const ty = Math.abs(yb - ya) > 22 ? (ya + yb) / 2 + 4 : Math.min(ya, yb) - 8, lab = 'e = ' + sgn(sk.e, 'V', L), tw = lab.length * 6.8;
      g += `<rect x="${f1(ex + 4)}" y="${f1(ty - 12)}" width="${f1(tw + 6)}" height="16" rx="4" style="fill:${C.bg}" fill-opacity=".85"/>` + txt(ex + 7, ty, lab, { s: 12, c: C.e, b: 1 }); }
    g += '</g>';
    // code labels on the right, Δ marker
    for (let j = j0; j <= j1; j++) {
      if (j < 0 || j > s.L - 1) continue;
      const v = s.vmin + j * s.D, y = F.Y(v);
      if (y < y0 - 1 || y > y0 + h + 1) continue;
      g += txt(x0 + w + 6, y + 4, 'N=' + j, { s: 11, c: j === sk.N ? C.q : C.note, b: j === sk.N });
    }
    const vA = s.vmin + sk.N * s.D, vB = vA + s.D;
    if (sk.N < s.L - 1 && F.Y(vB) > y0) {
      const xm = x0 + 14;
      g += ln(xm, F.Y(vA), xm, F.Y(vB), C.ln, 1.2) + ln(xm - 4, F.Y(vA), xm + 4, F.Y(vA), C.ln, 1.2) + ln(xm - 4, F.Y(vB), xm + 4, F.Y(vB), C.ln, 1.2);
      g += txt(xm + 6, (F.Y(vA) + F.Y(vB)) / 2 + 4, 'Δ', { s: 13, c: C.ln, b: 1 });
    }
    g += txt(x0 - 6, F.Y(sk.q) + 4, eng(sk.q, 'V', L, 4), { a: 'end', s: 10.5, c: C.q });
    g += txt(x0 + 4, y0 + h - 6, pt ? (s.trunc ? 'faixa que trunca para N' : 'faixa que arredonda para N') : (s.trunc ? 'band truncated to N' : 'band rounded to N'), { s: 10.5, c: C.band });
    return g + '</svg>';
  }

  // ---------- 3: transfer curve (staircase) around x_k, with its saw-tooth error
  function transferPlot(s, L, pt) {
    const W = 372, H = 270, x0 = 54, y0 = 30, w = W - x0 - 16, h1 = 140, gap = 22, h2 = H - y0 - h1 - gap - 30;
    const sk = s.smp[s.k];
    const xa = sk.x - 4 * s.D, xb = sk.x + 4 * s.D;
    const F = frame(x0, y0, w, h1, xa, xb, xa - 0.5 * s.D, xb + 0.5 * s.D, L, 'V', 'V', { nox: 1, ny: 4, yf: v => eng(v, 'V', L, 3) });
    let g = svgOpen(W, H) + `<defs>${clip('qvc3', x0, y0, w, h1)}${clip('qvc4', x0, y0 + h1 + gap, w, h2)}</defs>` + F.g;
    g += txt(W / 2, 18, pt ? 'Curva de transferência q(x) e erro' : 'Transfer curve q(x) and error', { a: 'middle', s: 13, c: C.ln, b: 1 });
    g += `<g clip-path="url(#qvc3)">` + ln(F.X(xa), F.Y(xa), F.X(xb), F.Y(xb), C.x, 1.4, '5 4');
    const st = [], sw = [];
    for (let i = 0; i <= 800; i++) { const x = xa + (xb - xa) * i / 800, q = s.qv(x); st.push([F.X(x), F.Y(q)]); sw.push([x, q - x]); }
    let d = '', prev = null;
    for (const [X, Y] of st) { d += prev === null ? `M${f1(X)},${f1(Y)}` : (Math.abs(Y - prev) > 0.5 ? ` V${f1(Y)} H${f1(X)}` : ` H${f1(X)}`); prev = Y; }
    g += `<path d="${d}" fill="none" style="stroke:${C.q}" stroke-width="2.2"/>`;
    g += ln(F.X(sk.x), y0, F.X(sk.x), y0 + h1, C.ln, 1, '4 3') + `<circle cx="${f1(F.X(sk.x))}" cy="${f1(F.Y(sk.q))}" r="4.5" style="fill:${C.q}"/>`;
    g += `</g>`;
    g += txt(x0 + 4, y0 + 13, 'q = x', { s: 11, c: C.x, i: 1 });
    // saw-tooth
    const y2 = y0 + h1 + gap, lo = s.trunc ? -1.15 * s.D : -0.65 * s.D, hi = s.trunc ? 0.15 * s.D : 0.65 * s.D;
    const E = frame(x0, y2, w, h2, xa, xb, lo, hi, L, 'V', 'V', { noy: 1, nx: 4, xf: v => eng(v, 'V', L, 3) });
    g += E.g + `<g clip-path="url(#qvc4)">`;
    const b1 = s.trunc ? 0 : s.D / 2, b2 = s.trunc ? -s.D : -s.D / 2;
    g += ln(x0, E.Y(b1), x0 + w, E.Y(b1), C.band, 1.2, '5 4') + ln(x0, E.Y(b2), x0 + w, E.Y(b2), C.band, 1.2, '5 4') + ln(x0, E.Y(0), x0 + w, E.Y(0), C.grid, 1);
    let ds = '', py = null;
    for (const [x, e] of sw) { const X = E.X(x), Y = E.Y(e); ds += py === null ? `M${f1(X)},${f1(Y)}` : (Math.abs(Y - py) > h2 * 0.3 ? ` M${f1(X)},${f1(Y)}` : ` L${f1(X)},${f1(Y)}`); py = Y; }
    g += `<path d="${ds}" fill="none" style="stroke:${C.e}" stroke-width="2"/>`;
    g += `<circle cx="${f1(E.X(sk.x))}" cy="${f1(E.Y(sk.e))}" r="4" style="fill:${C.e}"/></g>`;
    g += txt(x0 - 6, E.Y(b1) + 4, s.trunc ? '0' : '+Δ/2', { a: 'end', s: 11, c: C.band }) + txt(x0 - 6, E.Y(b2) + 4, s.trunc ? '−Δ' : '−Δ/2', { a: 'end', s: 11, c: C.band });
    g += txt(x0 + w - 4, y2 - 5, 'e(x) = q(x) − x', { a: 'end', s: 11, c: C.e, i: 1 });
    return g + '</svg>';
  }

  // ---------- 4: error of every sample, in LSB
  function errPlot(s, L, pt) {
    const W = 560, H = 220, x0 = 46, y0 = 44, w = W - x0 - 66, h = H - y0 - 36;
    const lo = s.trunc ? -1.2 : -0.7, hi = s.trunc ? 0.2 : 0.7;
    const F = frame(x0, y0, w, h, -0.5, N - 0.5, lo, hi, L, '', '', { ny: 4, yf: v => num(v, 2, L), nx: 8, xf: v => 'k=' + v });
    let g = svgOpen(W, H) + F.g;
    g += txt(16, 20, pt ? 'Erro de cada amostra, em LSB (e_k/Δ)' : 'Error of each sample, in LSB (e_k/Δ)', { s: 13, c: C.ln, b: 1 });
    const b1 = s.trunc ? 0 : 0.5, b2 = s.trunc ? -1 : -0.5;
    g += ln(x0, F.Y(b1), x0 + w, F.Y(b1), C.band, 1.4, '6 4') + ln(x0, F.Y(b2), x0 + w, F.Y(b2), C.band, 1.4, '6 4') + ln(x0, F.Y(0), x0 + w, F.Y(0), C.note, 1);
    g += txt(x0 + w + 6, F.Y(b1) + 4, (b1 >= 0 ? '+' : '') + eng(b1 * s.D, 'V', L, 3), { s: 11, c: C.band }) + txt(x0 + w + 6, F.Y(b2) + 4, eng(b2 * s.D, 'V', L, 3), { s: 11, c: C.band });
    for (const p of s.smp) {
      const X = F.X(p.k), v = Math.max(lo, Math.min(hi, p.e / s.D)), on = p.k === s.k;
      g += ln(X, F.Y(0), X, F.Y(v), on ? C.ln : C.e, on ? 2.4 : 1.6) + `<circle cx="${f1(X)}" cy="${f1(F.Y(v))}" r="${on ? 4.5 : 2.8}" style="fill:${on ? C.ln : C.e}"/>`;
    }
    const mx = Math.max(...s.smp.map(p => Math.abs(p.e)));
    g += txt(x0 + w, 36, (pt ? 'maior |e| na janela: ' : 'largest |e| in the window: ') + eng(mx, 'V', L, 3) + ' = ' + num(mx / s.D, 3, L) + ' LSB', { a: 'end', s: 12, c: C.ln });
    return g + '</svg>';
  }

  // ---------- worked numbers
  function steps(s, L, pt) {
    const sk = s.smp[s.k], V = v => eng(v, 'V', L), n4 = v => num(v, 4, L);
    const rnd = s.trunc ? (pt ? 'trunc' : 'trunc') : (pt ? 'arred' : 'round');
    const okE = Math.abs(sk.e) <= s.emax * 1.000001;
    const row = (a, b, c) => `<div class="qvr"><span class="qa">${a}</span><span class="qb">${b}</span>${c ? `<span class="qc">${c}</span>` : ''}</div>`;
    const snr = 6.02 * s.n + 1.76;
    return `<div class="qvs">`
      + `<h4>${pt ? 'O degrau e o erro máximo' : 'The step and the maximum error'}</h4>`
      + row('Δ = (V<sub>max</sub> − V<sub>min</sub>) / 2<sup>n</sup>', `= ${num(s.FSR, 4, L)} V / ${s.L.toLocaleString(pt ? 'pt-BR' : 'en-US')}`, `= <b>${V(s.D)}</b>`)
      + row('|e|<sub>máx</sub>'.replace('máx', pt ? 'máx' : 'max'), s.trunc ? '= Δ' : '= Δ / 2', `= <b>${V(s.emax)}</b>`)
      + row('σ<sub>q</sub> = Δ / √12', '', `= <b>${V(s.sig)}</b>`)
      + row('SNR = 6,02·n + 1,76'.replace('6,02', pt ? '6,02' : '6.02').replace('1,76', pt ? '1,76' : '1.76'), `= 6${pt ? ',' : '.'}02·${s.n} + 1${pt ? ',' : '.'}76`, `= <b>${num(snr, 2, L)} dB</b>`)
      + `<h4>${pt ? 'A amostra k = ' : 'Sample k = '}${s.k}</h4>`
      + row('t<sub>k</sub> = k / f<sub>s</sub>', `= ${s.k} / ${eng(s.fs, 'Hz', L)}`, `= ${eng(sk.t, 's', L)}`)
      + row('x<sub>k</sub> = offset + A·sin(2π·f<sub>in</sub>·t<sub>k</sub>)', '', `= <b style="color:${C.smp}">${V(sk.x)}</b>`)
      + row('(x<sub>k</sub> − V<sub>min</sub>) / Δ', `= ${n4(sk.p)} LSB`, `N<sub>k</sub> = ${rnd}(${n4(sk.p)}) = <b>${sk.N}</b>`)
      + row('q<sub>k</sub> = V<sub>min</sub> + N<sub>k</sub>·Δ', `= ${num(s.vmin, 4, L)} + ${sk.N}·${V(s.D)}`, `= <b style="color:${C.q}">${V(sk.q)}</b>`)
      + row('e<sub>k</sub> = q<sub>k</sub> − x<sub>k</sub>', `= ${sgn(sk.e, 'V', L)} = ${(sk.e >= 0 ? '+' : '') + num(sk.e / s.D, 3, L)} LSB`,
        `<b class="${okE ? 'ok' : 'bad'}">${okE ? (pt ? '|e| ≤ ' : '|e| ≤ ') + V(s.emax) : (pt ? 'saturou: |e| > ' : 'clipped: |e| > ') + V(s.emax)}</b>`)
      + `</div>`;
  }

  function controls(s, pt) {
    const seg = (on, a, b) => `<div class="seg qvm"><button type="button" data-qm="0" class="${on ? '' : 'on'}">${a}</button><button type="button" data-qm="1" class="${on ? 'on' : ''}">${b}</button></div>`;
    return `<div class="qvctl">`
      + `<label>${pt ? 'Bits' : 'Bits'} n <b data-qo="n">${s.n}</b><input type="range" min="1" max="16" step="1" value="${Math.min(16, s.n)}" data-qr="n"></label>`
      + `<label>${pt ? 'Amostra' : 'Sample'} k <b data-qo="k">${s.k}</b><input type="range" min="0" max="${N - 1}" step="1" value="${s.k}" data-qr="k"></label>`
      + seg(s.trunc, pt ? 'Arredondar' : 'Round', pt ? 'Truncar' : 'Truncate')
      + `</div>`;
  }

  function figs(s, L) {
    const pt = L === 'pt';
    return `<figure class="qvf">${mainPlot(s, L, pt)}</figure><div class="qv2"><figure class="qvf">${zoomPlot(s, L, pt)}</figure><figure class="qvf">${transferPlot(s, L, pt)}</figure></div>`
      + `<figure class="qvf">${errPlot(s, L, pt)}</figure>${steps(s, L, pt)}`;
  }

  G.QuantViz = {
    N, ROW,
    html(B, cid) {
      const s = read(B, cid), pt = B.lang === 'pt';
      return `<div class="qviz">${controls(s, pt)}<div class="qvbody">${figs(s, B.lang)}</div>`
        + `<p class="qvnote">${pt ? 'f<sub>s</sub>, f<sub>in</sub>, amplitude, offset e faixa ficam na aba 01. A janela mostra as mesmas 64 amostras da tabela da aba 05.'
          : 'f<sub>s</sub>, f<sub>in</sub>, amplitude, offset and range are on tab 01. The window shows the same 64 samples as the table of tab 05.'}</p></div>`;
    },
    // sliders redraw at once while dragged; the value goes into the calculator when released
    bind(root, B, cid, set) {
      const body = root.querySelector('.qvbody'), over = {};
      const redraw = () => { body.innerHTML = figs(read(B, cid, over), B.lang); };
      root.querySelectorAll('[data-qr]').forEach(r => {
        const k = r.dataset.qr, out = root.querySelector(`[data-qo="${k}"]`);
        r.oninput = () => { over[k] = +r.value; out.textContent = r.value; redraw(); };
        r.onchange = () => { set(cid(1, ROW[k], 2), +r.value); delete over[k]; redraw(); };
      });
      root.querySelectorAll('[data-qm]').forEach(b => b.onclick = () => {
        const tr = b.dataset.qm === '1', pt = B.lang === 'pt';
        set(cid(1, ROW.mode, 2), tr ? (pt ? 'Truncamento' : 'Truncation') : (pt ? 'Arredondamento' : 'Rounding'));
        root.querySelectorAll('[data-qm]').forEach(x => x.classList.toggle('on', x === b));
        redraw();
      });
    },
    svgs(B, cid) { const s = read(B, cid); return figs(s, B.lang); },
  };
})(window);
