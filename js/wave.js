// "Waveform" tab: what a sine wave looks like at the output, drawn point by point with the transistor's own equation, so it shows
// the curvature before clipping and the flattened tops when the transistor saturates or cuts off. The same equations are written as
// formulas in the workbooks (tools/mk_onda.py); which cells each circuit reads comes from js/wavep.js (tools/onda_par.py).
window.WAVE = (() => {
'use strict';
let A = null;
const EXTRA = new Set(['lm741', 'tia']);
const has = id => !!(window.WAVEP && WAVEP[id]) || EXTRA.has(id);
// ------------------------------------------------------------------ reading the sheet
const nm = (B, n) => {
  const m = /^=?(?:'((?:[^']|'')+)'|([^!']+))!\$?([A-Z]+)\$?(\d+)$/.exec((B.meta.names || {})[n.toLowerCase()] || ''); if (!m) return NaN;
  const s = B.meta.sheets.findIndex(x => x.name === (m[1] || m[2]).replace(/''/g, "'")), v = B.v(XL.cid(s, +m[4], [...m[3]].reduce((a, c) => a * 26 + c.charCodeAt(0) - 64, 0)));
  return typeof v === 'number' ? v : NaN;
};
// reverse Polish: 'r,c' = cell of Principal, 's!r,c' = cell of sheet s, numbers, + - * / and | (in parallel)
function rpn(B, s) {
  const st = [];
  for (const k of s.split(' ')) {
    const m = /^(?:(\d+)!)?(\d+),(\d+)$/.exec(k);
    if (m) { const v = B.v(XL.cid(+(m[1] || 2), +m[2], +m[3])); st.push(typeof v === 'number' ? v : v == null || v === '' ? 0 : NaN); continue; }
    if (!/^[-+*/|]$/.test(k)) { st.push(+k); continue; }
    const b = st.pop(), a = st.pop();
    st.push(k === '+' ? a + b : k === '-' ? a - b : k === '*' ? a * b : k === '/' ? a / b : a * b / (a + b));
  }
  return st[0];
}
// the quiescent point and the networks seen by the signal. Every device constant comes from the sheet's own small-signal values,
// so a tiny signal gets exactly the sheet's gain
function load(B, w) {
  const c = {}; for (const k in w.p) if (k !== 'clip') c[k] = rpn(B, w.p[k]);
  const P = { t: w.t, f: w.f, j: w.j, o: w.o, d: w.n ? 0 : 1, A0: Math.abs(c.A0), Av: Math.abs(c.Av) * (w.t === 'B' || w.o ? 1 : -1), RS: c.RS, RB: c.RB, Rp: c.Rp || 0, Rx: c.Rx || 0, Vsat: c.Vsat, top: c.top, bot: c.bot, Q: [] };
  for (const n of w.t === 'K' ? ['1', '2'] : ['']) {
    const Ic = c['Ic' + n], dep = c['dep' + n], ro = c['ro' + n], gm = c['gm' + n], q = { Ic, Vce: c['Vce' + n] };
    if (w.f) { q.Vov = 2 * Ic / gm; q.K = dep / (q.Vov * q.Vov); q.la = ro < 1e11 ? 1 / (ro * dep) : 0; }
    else { q.dep = dep; q.iva = ro < 1e11 ? 1 / (ro * dep) : 0; q.ph = Ic / (gm + P.d * dep * q.iva); q.ka = Ic / dep; q.ib = q.ph / c['rpi' + n]; }
    P.Q.push(q);
  }
  if (w.j) P.pmax = c.Vfwd - c.Vgs;
  P.ok = [P.A0, P.Av, P.RS, P.Rp, P.Rx, ...P.Q.flatMap(q => Object.values(q))].every(Number.isFinite) && !('RB' in w.p && !(c.RB > 0)) && P.Q.every(q => q.Ic > 0 && q.Vce > 0 && (w.f ? q.Vov > 0 : q.ph > 0 && q.Vce > P.Vsat));
  return P;
}
// ------------------------------------------------------------------ one transistor
// collector (drain) current change for a base-emitter (gate-source) change p, with v_ce = Vce − R·Δic − r·Δib + s; returns [Δic, Δib, region]
function dev(q, P, p, R, r, s) {
  if (P.f) {
    const ov = Math.max(0, q.Vov + p), VT = q.Vce + R * q.Ic + s, K = q.K * ov * ov;
    if (ov <= 0) return [-q.Ic, 0, 2];
    const id = K * (1 + q.la * VT) / (1 + K * q.la * R), vd = VT - R * id;
    if (vd >= ov) return [id - q.Ic, 0, ov <= 1e-4 * q.Vov ? 2 : 0];
    const k = R * q.K * (1 + q.la * ov), b = 1 + 2 * k * ov, v = Math.max(0, 2 * VT / (b + Math.sqrt(Math.max(0, b * b - 4 * k * VT))));
    return [q.K * (1 + q.la * ov) * (2 * ov - v) * v - q.Ic, 0, 1];
  }
  const e = Math.exp(p / q.ph), ib = q.ib * (e - 1), a = q.dep * e * q.iva;
  const ic = (q.dep * e * q.ka - q.Ic - a * (r * ib + P.d * p - s)) / (1 + a * R);
  if (q.Vce - R * ic - r * ib + s < P.Vsat) return [(q.Vce - P.Vsat + s - r * ib) / R, ib, 1];
  return [ic, ib, q.Ic + ic < .01 * q.Ic ? 2 : 0];
}
// source voltage needed for the parameter p, and the output it gives: {x, y, r: region}
function at(P, p, sat) {
  const q = P.Q[0], g = P.RB ? 1 + P.RS / P.RB : 1, Rx = P.Rx;
  if (P.t === 'E') {
    const [ic, ib, r] = dev(q, P, p, P.Rp + Rx, Rx, 0), ve = Rx * (ic + ib);
    return { x: (ve + p) * g + P.RS * ib, y: P.o ? ve : -P.Rp * ic, r };
  }
  if (P.t === 'B') {   // the base (gate) is grounded for the signal: p = −v_e
    const [ic, ib, r] = dev(q, P, p, P.Rp, 0, p);
    return { x: -p - P.RS * (p / Rx + ic + ib), y: -P.Rp * ic, r };
  }
  // cascode: p belongs to the upper transistor, whose current is the lower one's
  const q2 = P.Q[1], [i2, b2, r2] = dev(q2, P, p, P.Rp, 0, p), i1 = i2 + b2, y = -P.Rp * i2;
  if (P.f) {
    const I = Math.max(0, q.Ic + i1), v = q.Vce - p - Rx * i1;
    if (v <= 0) return { x: 1e99, y, r: 1 };
    let ov = Math.sqrt(I / (q.K * (1 + q.la * v))), r = r2;
    if (ov > v) { const a = 2 * v * q.la, b = 2 * v - q.la * v * v, c = v * v + I / q.K; ov = a ? (Math.sqrt(b * b + 4 * a * c) - b) / (2 * a) : c / b; r = r || 1; }
    return { x: (ov - q.Vov + Rx * i1) * g, y, r };
  }
  if (sat) {   // lower transistor saturated: its emitter follows the node between the two
    const ve = q.Vce - P.Vsat - p, ib = ve / Rx - i1, p1 = q.ph * Math.log(Math.max(1e-30, 1 + ib / q.ib));
    return { x: (ve + p1) * g + P.RS * ib, y, r: r2 || 1 };
  }
  let p1 = 0, ib = 0, I = Math.max(1e-30, q.Ic + i1);
  for (let k = 0; k < 4; k++) { p1 = q.ph * Math.log(I / (q.dep * Math.max(1e-9, q.ka + (-p - Rx * (i1 + ib) - P.d * p1) * q.iva))); ib = q.ib * (Math.exp(p1 / q.ph) - 1); }
  const ve = Rx * (i1 + ib);
  return { x: (ve + p1) * g + P.RS * ib, y, r: r2, dv: q.Vce - p - ve };
}
// limits of the search: [lo, hi] of p
function prep(P) {
  const q = P.Q[P.Q.length - 1];
  if (P.t !== 'K') return;
  if (P.f) { P.lo = -q.Vov; P.hi = P.Q[0].Vce; return; }
  P.lo = -60 * q.ph; P.hi = 60 * q.ph;
  let a = 0, b = Math.min(P.hi, P.Q[0].Vce - P.Vsat);   // where the lower transistor saturates
  for (let k = 0; k < N; k++) { const m = (a + b) / 2; if (at(P, m).dv > P.Vsat) a = m; else b = m; }
  P.hi = a; P.xs = at(P, a).x;
}
const N = 46;
function solve(P, x) {
  if (x === 0) return { x, y: 0, r: 0, p: 0 };
  let a, b, s = false, up = true;
  if (P.t === 'K') { a = P.lo; b = P.hi; if (!P.f && x > P.xs) { if (P.Rx > 0) { s = true; up = false; } else a = b; } }
  else {
    const m = P.f ? Math.abs(x) : Math.min(Math.abs(x), 60 * P.Q[0].ph);
    up = P.t !== 'B'; [a, b] = (x > 0) === up ? [0, m] : [-m, 0];
    if (P.pmax !== undefined) b = Math.min(b, Math.max(0, P.pmax));
  }
  const b0 = b;
  for (let k = 0; k < N; k++) { const m = (a + b) / 2; if ((at(P, m, s).x < x) === up) a = m; else b = m; }
  const p = (a + b) / 2, o = at(P, p, s); let y = o.y, r = o.r;
  if (P.pmax !== undefined && p >= P.pmax * (1 - 1e-9) && b0 === P.pmax) r = r || 3;
  if (s) r = 1;
  if (P.top !== undefined && y > P.top) { y = P.top; r = 4; }
  if (P.bot !== undefined && y < P.bot) { y = P.bot; r = 4; }
  return { x, y, r, p };
}
// input (V, positive) at which the output stops following, going up (sg = 1) or down (−1); Infinity when it does not happen below 100 V
function limit(P, sg) {
  let a = 0, b = 100; const hit = v => solve(P, sg * v).r;
  if (!hit(b)) return { v: Infinity, r: 0 };
  let lo = 1e-7; while (lo < b && !hit(lo)) { a = lo; lo *= 2; } b = Math.min(b, lo);
  for (let k = 0; k < 40; k++) { const m = (a + b) / 2; if (hit(m)) b = m; else a = m; }
  return { v: b, r: hit(b), y: solve(P, sg * b).y };
}
// ------------------------------------------------------------------ the curves
const SMP = 240;   // points per cycle
const shape = (f, n = SMP) => Array.from({ length: n }, (_, i) => f(Math.sin(2 * Math.PI * i / n)));
// total harmonic distortion of one cycle: everything that is neither the mean nor the fundamental
function thd(y) {
  const n = y.length, m = y.reduce((a, b) => a + b, 0) / n; let c = 0, s = 0, q = 0;
  y.forEach((v, i) => { const w = 2 * Math.PI * i / n; c += v * Math.cos(w); s += v * Math.sin(w); q += (v - m) ** 2; });
  const f = 2 * (c * c + s * s) / n / n; return f > 0 ? Math.sqrt(Math.max(0, q / n - f) / f) : 0;
}
const round125 = v => { const e = Math.pow(10, Math.floor(Math.log10(v) + 1e-9)), m = v / e; return (m < 1.5 ? 1 : m < 3.5 ? 2 : m < 7.5 ? 5 : 10) * e; };
// amplifier with transistors: k = ±1 mirrors the wave for the PNP (P-channel) version
function amp(B, w, A1, pnp) {
  const P = load(B, w); if (!P.ok || !P.Av) return null; prep(P);
  const k = pnp ? -1 : 1, f = x => { const o = solve(P, k * x); return { y: k * o.y, r: o.r }; }, a = A1 > 0 ? A1 : P.A0;
  const up = limit(P, k), dn = limit(P, -k), inv = P.Av < 0;   // limits for the positive and the negative half of the input
  if (!(Math.min(up.v, dn.v) > 1e-9)) return { off: 1 };   // at rest the transistor is already out of the active region
  const pts = a > 0 ? shape(s => f(a * s)) : shape(() => ({ y: 0, r: 0 })), y = pts.map(p => p.y);
  const top = inv ? dn : up, bot = inv ? up : dn;   // which one flattens the top of the output
  return { P, a, a0: P.A0, y, in: shape(s => a * s), id: shape(s => P.Av * a * s), hi: Math.max(...y), lo: Math.min(...y), ideal: Math.abs(P.Av) * a, top, bot, lim: Math.min(top.v, bot.v), thd: a > 0 ? thd(y) : 0, u: 'V', f };
}
// operational amplifier: gain, bandwidth, slew rate and output swing of the 741's sheets
function opamp(B, A1, F1) {
  const sw = nm(B, 'Vswing'), g = nm(B, 'AclCfg'), sr = nm(B, 'SlewR'), gb = nm(B, 'Gbw'), a0 = sw / g / 2, a = A1 > 0 ? A1 : a0, fr = F1 > 0 ? F1 : 1000;
  if (![sw, g, sr, gb].every(v => Number.isFinite(v) && v > 0)) return null;
  const H = SMP / 2, dt = 1 / fr / SMP, k = 1 - Math.exp(-dt * 2 * Math.PI * gb / g), m = sr * dt, clip = x => Math.max(-sw, Math.min(sw, x));
  // steady state: the second half of the cycle is the first one upside down, so the start must be minus the end of the half
  let v0 = 0, half, slew;
  for (let j = 0; j < 24; j++) {
    half = [v0]; slew = false; let v = v0;
    for (let i = 0; i < H; i++) { const d = (clip(g * a * Math.sin(2 * Math.PI * (i + .5) / SMP)) - v) * k; if (Math.abs(d) > m) slew = true; v = clip(v + Math.max(-m, Math.min(m, d))); half.push(v); }
    v0 = (v0 - v) / 2;
  }
  half.pop(); const y = [...half, ...half.map(v => -v)], lim = sw / g;
  return { a, a0, fr, y, in: shape(s => a * s), id: shape(s => g * a * s), hi: Math.max(...y), lo: Math.min(...y), ideal: g * a, top: { v: lim, r: 5, y: sw }, bot: { v: lim, r: 5, y: -sw }, lim, thd: thd(y), u: 'V', slew, sr, sw, g, gb, bw: gb / g, fsr: sr / (2 * Math.PI * Math.min(sw, g * a)) };
}
// transimpedance amplifier: the input current is a sine between its lowest and its highest value
function tia(B, c, A1) {
  const g = c === 1, lo = g ? nm(B, 'IgMin') : nm(B, 'Idark'), a0 = g ? nm(B, 'IgMax') : rpn(B, '2!16,3'), R = nm(B, g ? 'RfG' : 'RfP');
  const t = g ? nm(B, 'VsP') - nm(B, 'HdG') : nm(B, 'Vfs'), b = g ? nm(B, 'VsN') + nm(B, 'HdG') : 0, a = A1 > 0 ? A1 : a0;
  if (![lo, a0, R, t, b].every(Number.isFinite) || !(R > 0) || !(t > b)) return null;
  const inp = shape(s => (a + lo) / 2 + (a - lo) / 2 * s), id = inp.map(i => i * R), y = id.map(v => Math.max(b, Math.min(t, v)));
  return { a, a0, y, in: inp, id, hi: Math.max(...y), lo: Math.min(...y), ideal: a * R, top: { v: t / R, r: 5, y: t }, bot: { v: lo * R < b ? 0 : Infinity, r: 5, y: b }, lim: t / R, thd: thd(y), u: 'A', R, t, b, iLo: lo, tia: 1 };
}
const st = {};
const state = B => st[B.id] || (st[B.id] = { c: 0, ...(A.LS.get('wave', {})[B.id] || {}) });
function save(B) { const o = A.LS.get('wave', {}); o[B.id] = st[B.id]; A.LS.set('wave', o); }
function calc(B) {
  const s = state(B), a = s.a && s.a[s.c];
  if (B.id === 'lm741') return opamp(B, a, s.f);
  if (B.id === 'tia') return tia(B, s.c, a);
  return amp(B, WAVEP[B.id][s.c] || WAVEP[B.id][0], a, B.id !== 'aload' && A.LS.get('pnp', false));
}
// ------------------------------------------------------------------ the tab
const TX = {
  pt: {
    tab: 'Forma de onda', h: 'Forma de onda na saída', sigs: ['Emissor comum', 'Cascode', 'Seguidor'], tias: ['Fotodiodo', 'Genérico I→V'],
    pk: 'Pico do sinal de entrada', pkI: 'Corrente máxima de entrada', fr: 'Frequência do sinal', proj: 'Valor do projeto', lim: 'Início do grampeamento', dbl: 'Dobro do limite', ex: 'Valor de exemplo',
    keep: 'Mudar o sinal aqui não altera o projeto.', sl: 'Ajuste deslizante do pico de entrada',
    out: 'Saída', ide: 'Saída se não grampeasse', inp: 'Entrada', ampl: k => `Entrada (ampliada ${k}×)`, redu: k => `Entrada (reduzida ${k}×)`, x: 'Ciclos da senoide', y: 'Tensão na carga (V)', iy: 'Corrente (A)', yo: 'Tensão na saída (V)',
    ok: 'A saída não grampeia com este sinal.', bad: 'A saída grampeia.', shp: 'A onda já sai deformada.',
    top: 'Parte de cima achatada', bot: 'Parte de baixo achatada', from: (v, why) => `a partir de ${v} de pico na entrada, porque ${why}`, fromI: (v, why) => `a partir de ${v} na entrada, porque ${why}`,
    why: { B1: 'o transistor satura', B2: 'o transistor entra em corte', F1: 'o transistor entra na região de triodo', F2: 'o transistor entra em corte', F3: 'a junção da porta passa a conduzir', 4: 'a fonte de corrente satura', 5: 'o amplificador operacional chega ao limite da saída', k1: 'um dos transistores satura', kF1: 'um dos transistores entra na região de triodo' },
    next: 'Começa a grampear', never: 'sem limite até 100 V', sheet: 'Ganho total da planilha',
    t: { hi: 'Pico positivo na saída', lo: 'Pico negativo na saída', hiI: 'Maior tensão na saída', loI: 'Menor tensão na saída', id: 'Pico se não grampeasse', idI: 'Maior tensão se não grampeasse', up: 'Topo começa a achatar', dn: 'Base começa a achatar', thd: 'Distorção harmônica total', g: 'Ganho total usado', bw: 'Banda com esse ganho', fsr: 'Maior frequência sem deformar pela taxa de subida' },
    at: (i, o) => `entrada de ${i}, saída em ${o}`, notes: 'O que entra no desenho',
    n: {
      amp: ['Cada ponto é calculado com a equação do transistor, a partir do ponto quiescente da aba Principal. Por isso a curva entorta um pouco antes de achatar.',
        'A saída é a da carga, depois do capacitor de saída: oscila em torno de 0 V.', 'Vale no meio da faixa de frequências, com os capacitores funcionando como curto para o sinal.',
        'Com a onda muito achatada, os capacitores de acoplamento mudam um pouco de carga e o ponto quiescente se desloca. Esse efeito não entra no desenho.'],
      sat: 'Com muito sinal a onda pode voltar depois de achatar: com o transistor saturado, a base continua empurrando o emissor e leva o coletor junto.',
      pnp: 'Com PNP ou canal P a onda é a mesma virada: o lado que satura e o lado que corta trocam de lugar.',
      op: ['Amplificador não inversor com o ganho de malha fechada da planilha.', 'O desenho junta os limites da saída, a taxa de subida e a banda. Aumente a frequência para ver a senoide virar triângulo.'],
      tia: ['A corrente de entrada é uma senoide entre o menor e o maior valor da planilha.', 'A saída é a corrente vezes R_f, até bater nos limites de tensão.'],
    },
    slew: f => `A taxa de subida não acompanha a senoide: a onda vira triângulo. Para este tamanho de saída, o limite é ${f}.`,
    dif: (a, b) => `A aba Principal responde “${a}” para este sinal e o desenho mostra que ${b}. A Principal compara o pico com a menor folga sem contar a curvatura; o desenho acompanha o transistor ponto a ponto.`, difY: 'grampeia', difN: 'não grampeia',
    off: 'Em repouso o transistor já está fora da região ativa (em saturação, em triodo ou em corte). Assim ele não amplifica e não há onda para desenhar. Ajuste a polarização na aba Principal.',
    none: 'A forma de onda aparece quando o projeto tiver um ponto quiescente válido. Confira as entradas da aba Principal.', none2: 'A forma de onda aparece quando as entradas da planilha forem válidas.', bad0: 'Digite um valor maior que zero.',
  },
  en: {
    tab: 'Waveform', h: 'Output waveform', sigs: ['Common emitter', 'Cascode', 'Follower'], tias: ['Photodiode', 'Generic I→V'],
    pk: 'Input signal peak', pkI: 'Highest input current', fr: 'Signal frequency', proj: 'Design value', lim: 'Onset of clipping', dbl: 'Twice the limit', ex: 'Example value',
    keep: 'Changing the signal here does not change the design.', sl: 'Input peak slider',
    out: 'Output', ide: 'Output without clipping', inp: 'Input', ampl: k => `Input (magnified ${k}×)`, redu: k => `Input (reduced ${k}×)`, x: 'Cycles of the sine wave', y: 'Voltage at the load (V)', iy: 'Current (A)', yo: 'Output voltage (V)',
    ok: 'The output does not clip with this signal.', bad: 'The output clips.', shp: 'The wave already comes out distorted.',
    top: 'Top flattened', bot: 'Bottom flattened', from: (v, why) => `from ${v} of input peak on, because ${why}`, fromI: (v, why) => `from ${v} at the input on, because ${why}`,
    why: { B1: 'the transistor saturates', B2: 'the transistor cuts off', F1: 'the transistor enters the triode region', F2: 'the transistor cuts off', F3: 'the gate junction starts conducting', 4: 'the current source saturates', 5: 'the op amp reaches its output limit', k1: 'one of the transistors saturates', kF1: 'one of the transistors enters the triode region' },
    next: 'Starts to clip', never: 'no limit up to 100 V', sheet: 'Total gain of the workbook',
    t: { hi: 'Positive peak at the output', lo: 'Negative peak at the output', hiI: 'Highest output voltage', loI: 'Lowest output voltage', id: 'Peak without clipping', idI: 'Highest voltage without clipping', up: 'Top starts to flatten', dn: 'Bottom starts to flatten', thd: 'Total harmonic distortion', g: 'Total gain used', bw: 'Bandwidth at this gain', fsr: 'Highest frequency before slew-rate distortion' },
    at: (i, o) => `input of ${i}, output at ${o}`, notes: 'What the drawing includes',
    n: {
      amp: ['Each point is computed with the transistor equation, starting at the quiescent point of the Main tab. That is why the curve bends a little before it flattens.',
        'The output is the one at the load, after the output capacitor: it swings around 0 V.', 'It holds at mid-band, where the capacitors are short circuits for the signal.',
        'When the wave is heavily flattened, the coupling capacitors change their charge a little and the quiescent point shifts. That effect is not included.'],
      sat: 'With a large signal the wave may come back after flattening: once the transistor is saturated, the base keeps pushing the emitter and takes the collector along.',
      pnp: 'With a PNP or P-channel device the wave is the same one upside down: the saturating side and the cutoff side trade places.',
      op: ['Non-inverting amplifier with the closed-loop gain of the workbook.', 'The drawing combines the output limits, the slew rate and the bandwidth. Raise the frequency to see the sine turn into a triangle.'],
      tia: ['The input current is a sine wave between the lowest and the highest value of the workbook.', 'The output is the current times R_f, until it hits the voltage limits.'],
    },
    slew: f => `The slew rate cannot follow the sine: the wave becomes a triangle. For this output size the limit is ${f}.`,
    dif: (a, b) => `The Main tab answers “${a}” for this signal and the drawing shows that it ${b}. The Main tab compares the peak with the smaller headroom without the curvature; the drawing follows the transistor point by point.`, difY: 'clips', difN: 'does not clip',
    off: 'At rest the transistor is already out of the active region (saturated, in triode or cut off). It does not amplify, so there is no wave to draw. Adjust the bias on the Main tab.',
    none: 'The waveform appears once the design has a valid quiescent point. Check the inputs of the Main tab.', none2: 'The waveform appears once the inputs of the workbook are valid.', bad0: 'Enter a value greater than zero.',
  },
};
const CO = { out: '4472C4', ide: 'ED7D31', inp: '70AD47' };
const E = (B, v, u, d = 3) => A.engVal(B, v, u, d).replace(' ', ' ');
// the reason a half of the wave flattens
const why = (B, w, r, t) => r >= 4 ? t.why[r] : w.t === 'K' && r === 1 ? t.why[w.f ? 'kF1' : 'k1'] : t.why[(w.f ? 'F' : 'B') + r];
// the chart: two cycles, the input magnified by a round number so that it can be compared with the output
function chart(B, R) {
  const t = TX[B.lang], twice = a => { const p = [], n = a.length; for (let i = 0; i <= 2 * n; i++) p.push([+(i / n).toFixed(5), a[i % n]]); return p; };
  const pk = Math.max(R.hi, -R.lo) || 1; let k = 1, name = t.inp;
  if (!R.tia && R.a > 0) { const q = .6 * pk / R.a; if (q > 1.5 || q < .3) k = round125(q); name = k > 1 ? t.ampl(k) : k < 1 ? t.redu(Math.round(1 / k)) : t.inp; }
  const S = [{ name, color: CO.inp, pts: twice(R.in.map(v => v * k)), y2: !!R.tia }, { name: t.ide, color: CO.ide, dash: 'dash', pts: twice(R.id) }, { name: t.out, color: CO.out, pts: twice(R.y) }];   // the output on top
  return { kind: 'xy', series: S, xaxis: { title: t.x, min: 0, max: 2 }, yaxis: { title: R.tia || R.sw ? t.yo : t.y, min: null, max: null }, y2axis: R.tia ? { title: t.iy, min: null, max: null } : null, title: '', dec: B.lang === 'pt' ? ',' : '.' };
}
const OVER = 1 + 1e-6;   // exactly at the limit nothing is flat yet
const clipped = R => R.tia ? R.a > R.lim * OVER || R.bot.v === 0 : R.a > R.lim * OVER;
// the active-load workbook has one tab per circuit and no Main tab
const own = (B, s) => B.id !== 'aload' ? s : s.replace(/aba Principal/g, 'aba do circuito').replace(/A Principal compara/g, 'Ela compara').replace(/Main tab/g, 'circuit tab');
function verdict(B, R, w) {
  const t = TX[B.lang], e = A.esc, L = [], u = R.u, hit = s => R.tia ? (s === R.top ? R.a > s.v * OVER : s.v === 0) : R.a > s.v * OVER;
  const txt = s => (R.tia ? t.fromI : t.from)(E(B, s.v, u), w ? why(B, w, s.r, t) : t.why[5]);
  if (hit(R.top)) L.push(`<b>${t.top}</b>: ${e(R.tia && !Number.isFinite(R.top.v) ? '' : txt(R.top))}.`);
  if (hit(R.bot)) L.push(`<b>${t.bot}</b>${R.tia ? '' : ': ' + e(txt(R.bot))}.`);
  if (R.slew) L.push(e(t.slew(E(B, R.fsr, 'Hz'))));
  if (!clipped(R) && !R.slew && Number.isFinite(R.lim)) { const s = R.top.v <= R.bot.v ? R.top : R.bot; L.push(`${t.next} ${e(txt(s))}.`); }
  if (w && !(state(B).a || {})[state(B).c]) {   // the Main tab's own answer, when it says otherwise for the design's signal
    const q = w.p.clip.split('!'), [r, c] = q[q.length - 1].split(',').map(Number), v = B.v(XL.cid(q.length > 1 ? +q[0] : 2, r, c)), yes = /^(sim|yes)/i.test(v);
    if (typeof v === 'string' && /^(sim|yes|n[ãa]?o)/i.test(v) && yes !== clipped(R)) L.push(e(own(B, t.dif(v, clipped(R) ? t.difY : t.difN))));
  }
  const bad = clipped(R) || R.slew;
  return `<div class="wvv ${bad ? 'bad' : 'ok'}" role="status"><b>${clipped(R) ? t.bad : R.slew ? t.shp : t.ok}</b>${L.map(x => `<p>${x}</p>`).join('')}</div>`;
}
function rows(B, R) {
  const t = TX[B.lang], f = s => Number.isFinite(s.v) && s.v > 0 ? t.at(E(B, s.v, R.u), E(B, s.y, 'V')) : R.tia ? (s.v === 0 ? '≤ ' + E(B, s.y, 'V') : '—') : t.never, l = [];
  l.push([R.tia ? t.t.hiI : t.t.hi, E(B, R.hi, 'V')], [R.tia ? t.t.loI : t.t.lo, E(B, R.lo, 'V')], [R.tia ? t.t.idI : t.t.id, E(B, R.ideal, 'V')]);
  l.push([t.t.up, f(R.top)], [t.t.dn, f(R.bot)]);
  const p = R.thd * 100; l.push([t.t.thd, `${A.num(p < 1e-3 ? 0 : p, B.lang)} %`]);
  if (R.P) l.push([t.t.g, `${A.num(R.P.Av, B.lang).replace('-', '−')} V/V`]);
  if (R.sw) l.push([t.t.g, `${A.num(R.g, B.lang)} V/V`], [t.t.bw, E(B, R.bw, 'Hz')], [t.t.fsr, E(B, R.fsr, 'Hz')]);
  return `<table class="wvt"><tbody>${l.map(([a, b]) => `<tr><th scope="row">${A.esc(a)}</th><td>${A.esc(b)}</td></tr>`).join('')}</tbody></table>`;
}
function notes(B, R) {
  const t = TX[B.lang], n = R.tia ? t.n.tia : R.sw ? t.n.op : [...t.n.amp, ...(R.P.f ? [] : [t.n.sat]), ...(B.id === 'aload' ? [] : [t.n.pnp])];
  return `<h4 class="ih2">${t.notes}</h4><ul class="wvn">${n.map(x => `<li>${A.esc(own(B, x)).replace('R_f', 'R<sub>f</sub>')}</li>`).join('')}</ul>`;
}
const wOf = B => WAVEP[B.id] && (WAVEP[B.id][state(B).c] || WAVEP[B.id][0]);
const num = (B, v) => String(+(+v).toPrecision(4)).replace('.', B.lang === 'pt' ? ',' : '.');
// value shown in the field, in a unit that keeps the number readable
const unit = (v, u) => { for (const [m, p] of [[1, ''], [1e-3, 'm'], [1e-6, 'µ'], [1e-9, 'n'], [1e-12, 'p']]) if (v >= m * .9995) return [m, p + u]; return [1e-12, 'p' + u]; };
const unitF = v => v >= 999.5e3 ? [1e6, 'MHz'] : v >= 999.5 ? [1e3, 'kHz'] : [1, 'Hz'];
let ch = null;
function render(B, body) {
  const s = state(B), t = TX[B.lang], L = B.id === 'aload' ? t.sigs : B.id === 'tia' ? t.tias : null, R0 = calc(B);
  const sw = (id, l, c) => `<div class="seg wvs" data-wv="${id}">${l.map((n, i) => `<button type="button" data-v="${i}" class="${i === c ? 'on' : ''}" aria-pressed="${i === c}">${A.esc(n)}</button>`).join('')}</div>`;
  const pnp = A.LS.get('pnp', false), m = window.WAVEP[B.id] && B.id !== 'aload' ? sw('pnp', WAVEP[B.id][0].f ? (B.lang === 'pt' ? ['Canal N', 'Canal P'] : ['N-channel', 'P-channel']) : ['NPN', 'PNP'], pnp ? 1 : 0) : '';
  const top = (L ? sw('c', L, s.c) : '') + m;
  if (!R0 || R0.off) { body.innerHTML = `<div class="wv">${top}<p class="wvv bad">${own(B, R0 ? t.off : WAVEP[B.id] ? t.none : t.none2)}</p></div>`; bind(); return; }
  const tia = B.id === 'tia', op = B.id === 'lm741';
  body.innerHTML = `<div class="wv">${top}<div class="wvc"><div class="wvf"><label><span>${tia ? t.pkI : t.pk}</span><em><input class="inp" type="text" inputmode="text" data-wf="a" aria-label="${tia ? t.pkI : t.pk}"><i data-wu="a"></i></em></label>`
    + (op ? `<label><span>${t.fr}</span><em><input class="inp" type="text" inputmode="text" data-wf="f" aria-label="${t.fr}"><i data-wu="f"></i></em></label>` : '') + `</div>`
    + `<input type="range" min="0" max="1000" step="1" class="wvr" aria-label="${t.sl}">`
    + `<div class="wvq"><button type="button" data-q="p">${op ? t.ex : t.proj}</button><button type="button" data-q="l">${t.lim}</button><button type="button" data-q="d">${t.dbl}</button></div><small>${t.keep}</small></div>`
    + `<div class="wvg"></div><div class="wvx"></div>${notes(B, R0)}</div>`;
  const $ = q => body.querySelector(q), host = $('.wvg'), rg = $('.wvr'), lo = Math.min(R0.a0, Number.isFinite(R0.lim) ? R0.lim : R0.a0) / 10, hi = Math.max(R0.a0, Number.isFinite(R0.lim) ? R0.lim : 0) * 5;
  ch = new XChart.Chart(host, null, { height: Math.max(260, Math.min(360, innerHeight * .42)) });
  const paint = (slider, live) => {
    const R = calc(B); if (!R) return;
    const d = chart(B, R); ch.setData(d); $('.wvx').innerHTML = verdict(B, R, wOf(B)) + rows(B, R);
    const [m1, u1] = unit(R.a, R.u), fa = $('[data-wf="a"]'); if (document.activeElement !== fa || live) fa.value = num(B, R.a / m1); $('[data-wu="a"]').textContent = u1;
    if (op) { const [m2, u2] = unitF(R.fr), ff = $('[data-wf="f"]'); if (document.activeElement !== ff) ff.value = num(B, R.fr / m2); $('[data-wu="f"]').textContent = u2; }
    if (!slider) rg.value = Math.round(1000 * Math.log(Math.max(lo, Math.min(hi, R.a)) / lo) / Math.log(hi / lo));
    rg.setAttribute('aria-valuetext', E(B, R.a, R.u));
    body.querySelectorAll('.wvq button').forEach(b => { const v = b.dataset.q === 'p' ? R.a0 : b.dataset.q === 'l' ? R.lim : 2 * R.lim; b.disabled = !Number.isFinite(v); b.classList.toggle('on', Number.isFinite(v) && Math.abs(R.a / v - 1) < 1e-6); });
  };
  const set = (v, slider) => { const a = s.a || (s.a = {}); if (v === null) delete a[s.c]; else a[s.c] = v; save(B); paint(slider, true); };
  rg.oninput = () => set(+(lo * Math.pow(hi / lo, rg.value / 1000)).toPrecision(3), true);
  body.querySelectorAll('.wvq button').forEach(b => b.onclick = () => { const R = calc(B); set(b.dataset.q === 'p' ? null : b.dataset.q === 'l' ? R.lim : 2 * R.lim); });
  body.querySelectorAll('[data-wf]').forEach(f => {
    f.onfocus = () => f.select(); f.onkeydown = e => { if (e.key === 'Enter') f.blur(); };
    f.onchange = () => {
      const a = f.dataset.wf === 'a', R = calc(B), [m1, u1] = a ? unit(R.a, R.u) : unitF(R.fr), r = A.NUM.parse(f.value, { unit: u1 });
      if (r.empty) { if (a) set(null); else { delete s.f; save(B); } }
      else if (r.err || !(r.v > 0)) A.toast(r.err || t.bad0);
      else if (a) set(r.abs ? r.v : r.v * m1); else { s.f = r.abs ? r.v : r.v * m1; save(B); }
      f.blur(); paint();
    };
  });
  paint(); bind();
  function bind() {
    body.querySelectorAll('[data-wv] button').forEach(b => b.onclick = () => {
      if (b.parentNode.dataset.wv === 'pnp') A.LS.set('pnp', b.dataset.v === '1'); else { s.c = +b.dataset.v; save(B); }
      render(B, body);
    });
  }
}
function report(B) {
  const R = calc(B), t = TX[B.lang]; if (!R) return ''; if (R.off) return `<p>${own(B, t.off)}</p>`;
  const s = state(B), L = B.id === 'aload' ? t.sigs : B.id === 'tia' ? t.tias : null, d = chart(B, R);
  return `${L ? `<h3>${A.esc(L[s.c])}</h3>` : ''}<p>${R.tia ? t.pkI : t.pk}: ${A.esc(E(B, R.a, R.u))}${R.fr ? ` · ${t.fr}: ${A.esc(E(B, R.fr, 'Hz'))}` : ''}</p>${SWEEP.img(d)}${verdict(B, R, wOf(B))}${rows(B, R)}`;
}
return { init(a) { A = a; }, has, name: L => TX[L].tab, render, report, load, prep, solve, limit, amp, calc, opamp, tia, thd, chart, state, TX };
})();
