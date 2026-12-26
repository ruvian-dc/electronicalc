/* tools.js — ferramentas rápidas: códigos de componentes, calculadoras, conversores; pinagens e referências ficam em tools-pin.js / tools-ref.js */
'use strict';
(function (G) {
let lang = 'pt';
const tx = x => Array.isArray(x) ? x[lang === 'pt' ? 0 : 1] : (x == null ? '' : String(x));
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const LS = {
  get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } },
};
const PI = Math.PI, LN10 = Math.LN10;

// ------------------------------------------------------------------ numbers
const PRE = { '-15': 'f', '-12': 'p', '-9': 'n', '-6': 'µ', '-3': 'm', '0': '', '3': 'k', '6': 'M', '9': 'G', '12': 'T' };
const SUF = { f: -15, p: -12, n: -9, u: -6, 'µ': -6, 'μ': -6, m: -3, k: 3, K: 3, M: 6, G: 9, T: 12 };
const SI_UNITS = new Set(['Ω', 'F', 'H', 'V', 'A', 'W', 'Hz', 's', 'J', 'C', 'S', 'Wh', 'VA', 'Ah', 'b/s', 'B/s', 'T', 'Vrms', 'Vpp', 'Vp']);
function dec(s) { return lang === 'pt' ? s.replace('.', ',') : s; }
function num(v, sig) {
  if (typeof v !== 'number' || !isFinite(v)) return '—';
  sig = sig || 4;
  if (v === 0) return '0';
  const a = Math.abs(v);
  if (a >= 1e9 || a < 1e-4) { const [m, e] = v.toExponential(sig - 1).split('e'); return dec(String(+m)) + 'e' + e.replace('+', ''); }
  let s = String(+v.toPrecision(sig));
  if (/e/.test(s)) s = v.toFixed(0);
  return dec(s);
}
// engineering notation: 4700, 'Ω' → ['4,7', 'kΩ']
function engp(v, u, sig) {
  if (typeof v !== 'number' || !isFinite(v)) return ['—', u || ''];
  if (!SI_UNITS.has(u)) return [num(v, sig), u || ''];
  if (v === 0) return ['0', u];
  let e = Math.floor(Math.log10(Math.abs(v)) / 3) * 3;
  e = Math.max(-15, Math.min(12, e));
  let m = +(v / Math.pow(10, e)).toPrecision(sig || 4);
  if (Math.abs(m) >= 1000 && e < 12) { e += 3; m = +(m / 1000).toPrecision(sig || 4); }
  return [dec(String(m)), PRE[e] + u];
}
const eng = (v, u, sig) => engp(v, u, sig).join(' ').trim();
// "4k7", "4,7k", "100n", "4R7", "10 µF" → the value in base units (NaN when it is not a number)
function parseNum(s, unit) { if (typeof s === 'number') return s; const p = NUM.parse(s, { unit }); return p.v === undefined ? NaN : p.v; }

// ------------------------------------------------------------------ E series
const E24 = [1.0, 1.1, 1.2, 1.3, 1.5, 1.6, 1.8, 2.0, 2.2, 2.4, 2.7, 3.0, 3.3, 3.6, 3.9, 4.3, 4.7, 5.1, 5.6, 6.2, 6.8, 7.5, 8.2, 9.1];
function eGen(n) { const a = []; for (let i = 0; i < n; i++) a.push(+Math.pow(10, i / n).toFixed(2)); if (n === 192) a[185] = 9.20; return a; }
const ESER = { E3: [1.0, 2.2, 4.7], E6: [1.0, 1.5, 2.2, 3.3, 4.7, 6.8], E12: E24.filter((_, i) => i % 2 === 0), E24, E48: eGen(48), E96: eGen(96), E192: eGen(192) };
const SER_OPT = ['E6', 'E12', 'E24', 'E48', 'E96'].map(s => [s, s, s]);
// nearest value of the series; mode 'up' / 'down' picks the next one above / below
function nearE(v, ser, mode) {
  if (!(v > 0) || !isFinite(v)) return NaN;
  const s = ESER[ser] || ESER.E24;
  const d = Math.floor(Math.log10(v) + 1e-12);
  const cand = [];
  for (const k of [d - 1, d, d + 1]) for (const b of s) cand.push(+(b * Math.pow(10, k)).toPrecision(4));
  if (mode === 'up') return Math.min(...cand.filter(c => c >= v * (1 - 1e-9)));
  if (mode === 'down') return Math.max(...cand.filter(c => c <= v * (1 + 1e-9)));
  let best = cand[0];
  for (const c of cand) if (Math.abs(Math.log(c / v)) < Math.abs(Math.log(best / v))) best = c;
  return best;
}
function inSeries(v) {
  if (!(v > 0)) return [];
  const m = +(v / Math.pow(10, Math.floor(Math.log10(v) + 1e-12))).toPrecision(3);
  return Object.keys(ESER).filter(k => ESER[k].some(b => Math.abs(b - m) < 1e-6));
}
const pct = x => (x >= 0 ? '+' : '') + num(x * 100, 3) + ' %';
const par = (...r) => 1 / r.reduce((s, x) => s + 1 / x, 0);

// ------------------------------------------------------------------ colours (resistor / inductor code)
// [key, pt, en, css, digit, multiplier exponent, tolerance %, tempco ppm/K]
const COL = [
  ['bk', 'Preto', 'Black', '#000000', 0, 0, null, 250],
  ['bn', 'Marrom', 'Brown', '#8B4513', 1, 1, 1, 100],
  ['rd', 'Vermelho', 'Red', '#E00000', 2, 2, 2, 50],
  ['or', 'Laranja', 'Orange', '#FF8C00', 3, 3, 0.05, 15],
  ['ye', 'Amarelo', 'Yellow', '#FFD700', 4, 4, 0.02, 25],
  ['gn', 'Verde', 'Green', '#1E9E3A', 5, 5, 0.5, 20],
  ['bu', 'Azul', 'Blue', '#1E5BD8', 6, 6, 0.25, 10],
  ['vt', 'Violeta', 'Violet', '#8A2BE2', 7, 7, 0.1, 5],
  ['gy', 'Cinza', 'Grey', '#8C8C8C', 8, 8, 0.01, 1],
  ['wh', 'Branco', 'White', '#FFFFFF', 9, 9, null, null],
  ['gd', 'Dourado', 'Gold', '#C9A227', null, -1, 5, null],
  ['sv', 'Prateado', 'Silver', '#C0C0C0', null, -2, 10, null],
  ['no', 'Nenhuma', 'None', 'transparent', null, null, 20, null],
];
const colBy = k => COL.find(c => c[0] === k);
const LTOL = { bk: 20, bn: 1, rd: 2, or: 3, ye: 4, gd: 5, sv: 10, no: 20 };   // inductors use their own tolerance colours
const tolOf = (c, ind) => ind ? LTOL[c[0]] ?? null : c[6];

// ------------------------------------------------------------------ registry
const CATS = {
  tcod: ['Códigos de componentes', 'Component codes'],
  tbas: ['Calculadoras básicas', 'Basic calculators'],
  tcir: ['Circuitos e projeto', 'Circuits & design'],
  tcnv: ['Conversores', 'Converters'],
  pinpc: ['Pinagens · computador e vídeo', 'Pinouts · computer & video'],
  pinav: ['Pinagens · áudio, energia e automotivo', 'Pinouts · audio, power & automotive'],
  pinemb: ['Pinagens · embarcados e CIs', 'Pinouts · embedded & ICs'],
  ref: ['Tabelas de referência', 'Reference tables'],
  plug: ['Bancos de dados e busca de peças', 'Databases & part search'],
};
const GROUPS = [
  { k: 'calc', pt: 'Planilhas de projeto', en: 'Design spreadsheets' },
  { k: 'tool', pt: 'Ferramentas rápidas', en: 'Quick tools', cats: ['tcod', 'tbas', 'tcir', 'tcnv'] },
  { k: 'pin', pt: 'Pinagens e referências', en: 'Pinouts & references', cats: ['pinpc', 'pinav', 'pinemb', 'ref'] },
  { k: 'plug', pt: 'Plugins', en: 'Plugins', cats: ['plug'] },
];
const COLORS = { tcod: '#AD1457', tbas: '#00838F', tcir: '#2E7D32', tcnv: '#4527A0', pinpc: '#37474F', pinav: '#455A64', pinemb: '#546E7A', ref: '#8D6E63', plug: '#E65100' };
const circ = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`;
const GLYPHS = {
  t_res: { s: ['M1.5 12H5l1.5-4 3 8 3-8 3 8 1.5-4h4'], f: [] },
  t_band: { s: ['M1.5 12H4.5M19.5 12H22.5M4.5 7.5H19.5V16.5H4.5Z'], f: ['M7.5 7.5h1.8v9H7.5zM11 7.5h1.8v9H11zM14.5 7.5h1.8v9h-1.8z'] },
  t_smd: { s: ['M3 7H21V17H3ZM7 7V17M17 7V17'], f: [] },
  t_cap: { s: ['M1.5 12H10M14 12H22.5M10 5V19M14 5V19'], f: [] },
  t_ind: { s: ['M1 14H3a3 3 0 0 1 6 0a3 3 0 0 1 6 0a3 3 0 0 1 6 0H23M3 8.5H21'], f: [] },
  t_ohm: { s: ['M12 3 21.5 20H2.5ZM6.5 13.5H17.5M12 13.5V20'], f: [] },
  t_ser: { s: ['M1.5 7H4l1-2.5 2 5 2-5 2 5 1-2.5h11M1.5 17H4l1-2.5 2 5 2-5 2 5 1-2.5h11M4 7V17M20 7V17'], f: [] },
  t_div: { s: ['M12 1.5V4l2.5 1-5 2 5 2-5 2 2.5 1V15l2.5 1-5 2 5 2-5 2 2.5 1M12 12H22'], f: [] },
  t_ratio: { s: ['M4 20 20 4'], f: [circ(6, 6, 2.6), circ(18, 18, 2.6)] },
  t_rc: { s: ['M2 21C6 7 11 4 22 3M2 21H22M2 21V3'], f: [] },
  t_x: { s: ['M2 12C4.5 4 7 4 9.5 12S14.5 20 17 12 21.5 4 22.5 8'], f: [] },
  t_filt: { s: ['M3 2.5V21H22.5M3 7H10.5C14.5 7 15.5 13.5 21.5 18.5'], f: [] },
  t_led: { s: ['M1.5 13H7.5M16.5 13H22.5M7.5 7V19L16.5 13ZM16.5 7V19M14 5 17.5 1.5M18 7 21.5 3.5'], f: ['M18.6 .4 17.3 3.4 15.6 1.7ZM22.6 2.4 21.3 5.4 19.6 3.7Z'] },
  t_zen: { s: ['M1.5 12H7.5M16.5 12H22.5M7.5 6V18L16.5 12ZM14 5.5H16.5V18.5H19'], f: [] },
  t_ic: { s: ['M7 3H17V21H7ZM3.5 6.5H7M3.5 10.5H7M3.5 14.5H7M3.5 18.5H7M17 6.5H20.5M17 10.5H20.5M17 14.5H20.5M17 18.5H20.5'], f: [] },
  t_opa: { s: ['M5 3V21L21 12ZM1.5 8H5M1.5 16H5M21 12H23M7 8H10M7 16H10M8.5 14.5V17.5'], f: [] },
  t_reg: { s: ['M6 5H18V15H6ZM1.5 9H6M18 9H22.5M12 15V20.5M8.5 20.5H15.5'], f: [] },
  t_bat: { s: ['M2.5 7H18.5V17H2.5ZM18.5 10H21.5V14H18.5'], f: ['M5 9.5h3v5H5zM9.5 9.5h3v5h-3z'] },
  t_adc: { s: ['M2 21H6V17H10V13H14V9H18V5H22M2 21 22 3'], f: [] },
  t_ntc: { s: ['M10 3.5a2 2 0 0 1 4 0V14a4 4 0 1 1-4 0ZM12 8V16'], f: [circ(12, 17, 2)] },
  t_coil: { s: ['M4 6a2 6 0 0 1 0 12M8 6a2 6 0 0 1 0 12M12 6a2 6 0 0 1 0 12M16 6a2 6 0 0 1 0 12M4 6H18M4 18H18M1.5 12H4M18 12H22.5'], f: [] },
  t_pcb: { s: ['M4 6H10L14 10H20M4 18H14M14 18V14'], f: [circ(4, 6, 2.3), circ(20, 10, 2.3), circ(4, 18, 2.3), circ(14, 13, 2.3)] },
  t_ms: { s: ['M1.5 19H22.5M1.5 15H22.5M8 11H16V15H8Z'], f: [] },
  t_wire: { s: [circ(12, 12, 9), circ(12, 12, 4.5)], f: [] },
  t_yd: { s: ['M12 2.5 21.5 19.5H2.5ZM12 13V7.5M12 13 7 16M12 13 17 16'], f: [] },
  t_db: { s: ['M3 18A9 9 0 0 1 21 18M12 18 16.5 9.5M5.5 11.5 7 13M18.5 11.5 17 13M12 9V11'], f: [] },
  t_rms: { s: ['M1.5 12C4 3 7 3 9.5 12S15 21 17.5 12 21 5 22.5 6M1.5 7.5H22.5'], f: [] },
  t_rng: { s: ['M3 6H21M3 18H21M7 6V3M17 6V3M5 18V21M19 18V21M7 6 5 18M17 6 19 18'], f: [] },
  t_freq: { s: ['M1.5 12C3 5 5 5 6.5 12S10 19 11.5 12 15 5 16.5 12 20 19 22.5 12'], f: [] },
  t_num: { s: ['M9.5 3 7.5 21M16.5 3 14.5 21M4 8.5H20.5M3.5 15.5H20'], f: [] },
  t_unit: { s: ['M4 8H20M16 4 20 8 16 12M20 16H4M8 12 4 16 8 20'], f: [] },
  t_temp: { s: ['M10 3.5a2 2 0 0 1 4 0V14a4 4 0 1 1-4 0ZM15.5 6H18M15.5 9H18M15.5 12H18'], f: [] },
  p_usb: { s: ['M12 3.5V18M12 14.5 17.5 11V9M12 11.5 6.5 8.5V7.5'], f: [circ(12, 19.5, 2.3), 'M12 .8 14.4 4.8H9.6Z', 'M16 6.5h3v3h-3z', circ(6.5, 6, 1.7)] },
  p_plug: { s: ['M8 2V7M16 2V7M4.5 7H19.5V11a7.5 7.5 0 0 1-15 0ZM12 18.5V22.5'], f: [] },
  p_dsub: { s: ['M2 6H22L19.5 18H4.5Z'], f: [circ(6.5, 10, 1.2), circ(10, 10, 1.2), circ(13.5, 10, 1.2), circ(17, 10, 1.2), circ(8.3, 14, 1.2), circ(11.7, 14, 1.2), circ(15.3, 14, 1.2)] },
  p_rj: { s: ['M3 4H21V16H16V20H8V16H3ZM6.5 4V8.5M9 4V8.5M11.5 4V8.5M14 4V8.5M16.5 4V8.5'], f: [] },
  p_din: { s: [circ(12, 12, 9.5), 'M10.5 2.5V5.5H13.5V2.5'], f: [circ(7, 11, 1.4), circ(17, 11, 1.4), circ(8.5, 16, 1.4), circ(15.5, 16, 1.4), circ(12, 17.5, 1.4)] },
  p_jack: { s: ['M9 2H15V8H9ZM10 8V17.5a2 2 0 0 0 4 0V8M10 12H14M10 15H14'], f: [] },
  p_pwr: { s: ['M3 5H21V19H3ZM7.5 5V3M16.5 5V3'], f: [circ(7.5, 10, 1.6), circ(12, 10, 1.6), circ(16.5, 10, 1.6), circ(7.5, 15, 1.6), circ(12, 15, 1.6), circ(16.5, 15, 1.6)] },
  p_car: { s: ['M2 7H22L19 17H5Z'], f: [circ(5.5, 10, 1), circ(8.5, 10, 1), circ(11.5, 10, 1), circ(14.5, 10, 1), circ(17.5, 10, 1), circ(7, 14, 1), circ(10, 14, 1), circ(13, 14, 1), circ(16, 14, 1)] },
  p_hdr: { s: ['M2 6H22V18H2Z'], f: [circ(5, 9.5, 1.3), circ(9.3, 9.5, 1.3), circ(13.6, 9.5, 1.3), circ(18, 9.5, 1.3), circ(5, 14.5, 1.3), circ(9.3, 14.5, 1.3), circ(13.6, 14.5, 1.3), circ(18, 14.5, 1.3)] },
  p_card: { s: ['M5 2H15L19 6V22H5Z'], f: ['M8 4h1.6v4H8zM11 4h1.6v4H11zM14 5h1.6v3H14z'] },
  p_board: { s: ['M2 5H22V19H2ZM6 15H12V19H6Z'], f: [circ(5, 8, 1), circ(8, 8, 1), circ(11, 8, 1), circ(14, 8, 1), circ(17, 8, 1), circ(20, 8, 1)] },
  r_tab: { s: ['M3 4H21V20H3ZM3 9H21M3 14H21M9.5 4V20'], f: [] },
  r_gate: { s: ['M4.5 5H11a7 7 0 0 1 0 14H4.5ZM1.5 9H4.5M1.5 15H4.5M18 12H22.5'], f: [] },
  r_sym: { s: ['M1.5 8H5l1-2.5 2 5 2-5 2 5 1-2.5h3.5M1.5 17H9M13 17H22.5M9 13.5V20.5M13 13.5V20.5'], f: [] },
  r_band: { s: ['M2 19 6 5 10 19 14 5 18 19 22 5'], f: [] },
  r_bat: { s: ['M7 4H17V21H7ZM10 2H14V4'], f: ['M9.5 13h5v5.5h-5z'] },
};

// ------------------------------------------------------------------ helper rows
// a result row: R(label, value, unit, {m: main, s: digits, h: hint, t: text})
function R(l, v, u, o) { return Object.assign({ l, v, u: u || '' }, o || {}); }
const M = (l, v, u, o) => R(l, v, u, Object.assign({ m: 1 }, o || {}));
const H = (l) => ({ hd: l });   // sub-heading inside the results
const W = (pt, en) => ({ w: [pt, en] });
const OK = (pt, en) => ({ ok: [pt, en] });

// ------------------------------------------------------------------ calculators
const TOOLS = [];
function T(def) { TOOLS.push(def); return def; }

// field shorthands
const fN = (k, l, u, d, o) => Object.assign({ k, l, u, d }, o || {});
const fS = (k, l, opts, d, o) => Object.assign({ k, l, sel: opts, d }, o || {});

/* ---------- component codes ---------- */
T({ id: 't_rcolor', cat: 'tcod', gl: 't_band', ab: 'R ▮▮▮', pt: 'Código de cores de resistor', en: 'Resistor colour code', kw: 'faixas bands cor color',
  custom: 'rcolor' });
T({ id: 't_smd', cat: 'tcod', gl: 't_smd', ab: '472', pt: 'Código SMD de resistor', en: 'SMD resistor code', kw: 'eia-96 eia96 smd',
  f: [fS('m', ['Converter', 'Convert'], [['dec', 'Código → valor', 'Code → value'], ['enc', 'Valor → código', 'Value → code']], 'dec'),
    fN('c', ['Código impresso', 'Printed code'], '', '4R7', { txt: 1, show: v => v.m === 'dec', h: ['Ex.: 472, 4R7, 1002, R047, 01C (EIA-96)', 'E.g. 472, 4R7, 1002, R047, 01C (EIA-96)'] }),
    fN('v', ['Resistência', 'Resistance'], 'Ω', 4700, { show: v => v.m === 'enc' })],
  calc(v) {
    const out = [];
    if (v.m === 'dec') {
      const r = smdDecode(v.c);
      if (!r) return [W('Código não reconhecido. Use 3 dígitos (472), 4 dígitos (4702), R como vírgula (4R7) ou EIA-96 (01C).', 'Code not recognised. Use 3 digits (472), 4 digits (4702), R as the decimal point (4R7) or EIA-96 (01C).')];
      out.push(M(['Resistência', 'Resistance'], r.v, 'Ω', { s: 4 }), R(['Formato', 'Format'], tx(r.fmt), '', { t: 1 }));
      if (r.tol) out.push(R(['Tolerância típica', 'Typical tolerance'], r.tol, '', { t: 1 }));
      const sr = inSeries(r.v); if (sr.length) out.push(R(['Pertence às séries', 'Belongs to series'], sr.join(', '), '', { t: 1 }));
      return out;
    }
    const x = v.v; if (!(x >= 0)) return [];
    out.push(M(['3 dígitos (±5 %)', '3 digits (±5 %)'], smd3(x), '', { t: 1 }), M(['4 dígitos (±1 %)', '4 digits (±1 %)'], smd4(x), '', { t: 1 }));
    const e = eia96(x); out.push(R('EIA-96 (±1 %)', e || tx(['não é valor E96', 'not an E96 value']), '', { t: 1 }));
    return out;
  },
  note: ['3 dígitos: dois algarismos e o expoente (472 = 47 × 10² = 4,7 kΩ). 4 dígitos: três algarismos e o expoente (4702 = 47,0 kΩ). R marca a vírgula (4R7 = 4,7 Ω; R047 = 47 mΩ). EIA-96: dois dígitos são o índice do valor na série E96 (01 = 100 … 96 = 976) e a letra é o multiplicador (Z 0,001 · Y/R 0,01 · X/S 0,1 · A 1 · B/H 10 · C 100 · D 1 k · E 10 k · F 100 k). 0, 00 ou 000 = jumper de 0 Ω.',
    '3 digits: two significant digits and the exponent (472 = 47 × 10² = 4.7 kΩ). 4 digits: three significant digits and the exponent (4702 = 47.0 kΩ). R marks the decimal point (4R7 = 4.7 Ω; R047 = 47 mΩ). EIA-96: two digits index the E96 value (01 = 100 … 96 = 976) and the letter is the multiplier (Z 0.001 · Y/R 0.01 · X/S 0.1 · A 1 · B/H 10 · C 100 · D 1 k · E 10 k · F 100 k). 0, 00 or 000 = 0 Ω jumper.'] });
const EIA_MUL = { Z: 0.001, Y: 0.01, R: 0.01, X: 0.1, S: 0.1, A: 1, B: 10, H: 10, C: 100, D: 1e3, E: 1e4, F: 1e5 };
function smdDecode(c) {
  c = String(c || '').trim().toUpperCase().replace(',', '.');
  if (!c) return null;
  if (/^0+$/.test(c)) return { v: 0, fmt: ['Jumper (0 Ω)', 'Jumper (0 Ω)'] };
  let m;
  if ((m = c.match(/^(\d{2})([ZYRXSABHCDEF])$/))) { const i = +m[1]; if (i < 1 || i > 96) return null; return { v: +(ESER.E96[i - 1] * 100 * EIA_MUL[m[2]]).toPrecision(4), fmt: 'EIA-96', tol: '±1 %' }; }
  if ((m = c.match(/^(\d*)R(\d+)$/)) || (m = c.match(/^(\d+)R(\d*)$/))) return { v: parseFloat((m[1] || '0') + '.' + (m[2] || '0')), fmt: ['R = vírgula decimal', 'R = decimal point'], tol: c.replace('R', '').length >= 3 ? '±1 %' : '±5 %' };
  if ((m = c.match(/^(\d*)M(\d+)$/))) return { v: parseFloat((m[1] || '0') + '.' + m[2]) * 1e-3, fmt: ['M = vírgula em mΩ', 'M = decimal point in mΩ'] };
  if ((m = c.match(/^(\d{2})(\d)$/))) return { v: +m[1] * Math.pow(10, +m[2]), fmt: ['3 dígitos', '3 digits'], tol: '±5 %' };
  if ((m = c.match(/^(\d{3})(\d)$/))) return { v: +m[1] * Math.pow(10, +m[2]), fmt: ['4 dígitos', '4 digits'], tol: '±1 %' };
  return null;
}
function smd3(x) {
  if (x === 0) return '000';
  if (x < 10) { let s = String(+x.toPrecision(2)); if (!s.includes('.')) s += '.0'; return s.startsWith('0.') ? 'R' + s.slice(2) : s.replace('.', 'R'); }
  const e = Math.floor(Math.log10(x)) - 1, m = Math.round(x / Math.pow(10, e));
  return m >= 100 ? smd3(+(m / 10).toFixed(0) * Math.pow(10, e + 1)) : String(m) + e;
}
function smd4(x) {
  if (x === 0) return '0000';
  if (x < 100) { let s = (+x.toPrecision(3)).toString(); if (!s.includes('.')) s += '.'; s = s.replace(/^0\./, '.'); while (s.replace('.', '').length < 3) s += '0'; return s.replace('.', 'R'); }
  const e = Math.floor(Math.log10(x)) - 2, m = Math.round(x / Math.pow(10, e));
  return m >= 1000 ? smd4(Math.round(m / 10) * Math.pow(10, e + 1)) : String(m) + e;
}
function eia96(x) {
  if (!(x > 0)) return '';
  const e = Math.floor(Math.log10(x)) - 2, m = +(x / Math.pow(10, e)).toPrecision(3);
  const i = ESER.E96.findIndex(b => Math.abs(b * 100 - m) < 0.01);
  if (i < 0) return '';
  const L = { '-3': 'Z', '-2': 'Y', '-1': 'X', '0': 'A', '1': 'B', '2': 'C', '3': 'D', '4': 'E', '5': 'F' }[e];
  return L ? String(i + 1).padStart(2, '0') + L : '';
}
T({ id: 't_lcolor', cat: 'tcod', gl: 't_ind', ab: 'L ▮▮▮', pt: 'Código de cores de indutor', en: 'Inductor colour code', kw: 'faixas bands cor color', custom: 'lcolor' });
T({ id: 't_ccode', cat: 'tcod', gl: 't_cap', ab: '104', pt: 'Código de capacitor', en: 'Capacitor code', kw: 'cerâmico ceramic poliester 104 tolerância tensão voltage',
  f: [fS('m', ['Converter', 'Convert'], [['dec', 'Código → valor', 'Code → value'], ['enc', 'Valor → código', 'Value → code']], 'dec'),
    fN('c', ['Código impresso', 'Printed code'], '', '104K', { txt: 1, show: v => v.m === 'dec', h: ['Ex.: 104, 104K, 2A473J, 4n7, p47, 1u0', 'E.g. 104, 104K, 2A473J, 4n7, p47, 1u0'] }),
    fN('v', ['Capacitância', 'Capacitance'], 'F', 100e-9, { show: v => v.m === 'enc', e: -9 })],
  calc(v) {
    if (v.m === 'enc') {
      const x = v.v; if (!(x > 0)) return [];
      const pf = x * 1e12; const out = [];
      if (pf < 10) out.push(M(['Código', 'Code'], dec((+pf.toPrecision(2)).toString()).replace(/[.,]/, 'R'), '', { t: 1 }));
      else { const e = Math.floor(Math.log10(pf)) - 1, m = Math.round(pf / Math.pow(10, e)); out.push(M(['Código de 3 dígitos', '3-digit code'], e <= 6 ? String(m) + e : '—', '', { t: 1 })); }
      out.push(R(['Em picofarads', 'In picofarads'], pf, 'pF'), R(['Em nanofarads', 'In nanofarads'], pf / 1e3, 'nF'), R(['Em microfarads', 'In microfarads'], pf / 1e6, 'µF'));
      const e = Math.floor(Math.log10(pf) + 1e-9), mm = +(pf / Math.pow(10, e)).toPrecision(2);
      const pre = e >= 6 ? ['u', 6] : e >= 3 ? ['n', 3] : ['p', 0];
      const val = +(pf / Math.pow(10, pre[1])).toPrecision(3); let s = String(val);
      s = s.includes('.') ? s.replace('.', pre[0]) : s + pre[0];
      if (s.startsWith('0' + pre[0])) s = s.slice(1);
      out.push(R(['Notação IEC 60062', 'IEC 60062 notation'], s, '', { t: 1 }));
      void mm;
      return out;
    }
    const r = capDecode(v.c);
    if (!r) return [W('Código não reconhecido.', 'Code not recognised.')];
    const out = [M(['Capacitância', 'Capacitance'], r.f, 'F', { s: 4 }), R(['Em picofarads', 'In picofarads'], r.f * 1e12, 'pF'), R(['Em nanofarads', 'In nanofarads'], r.f * 1e9, 'nF'), R(['Em microfarads', 'In microfarads'], r.f * 1e6, 'µF')];
    if (r.tol) out.push(R(['Tolerância', 'Tolerance'], r.tol, '', { t: 1 }));
    if (r.volt) out.push(R(['Tensão nominal', 'Rated voltage'], r.volt, 'V'));
    return out;
  },
  note: ['3 dígitos em pF: dois algarismos e o número de zeros (104 = 10 × 10⁴ pF = 100 nF). O terceiro dígito 8 vale ×0,01 e 9 vale ×0,1. A letra depois é a tolerância (B ±0,1 pF · C ±0,25 pF · D ±0,5 pF · F ±1 % · G ±2 % · J ±5 % · K ±10 % · M ±20 % · Z +80/−20 %). Um prefixo de 2 caracteres como 2A é o código EIA de tensão (0J 6,3 V · 1A 10 V · 1C 16 V · 1E 25 V · 1V 35 V · 1H 50 V · 1J 63 V · 2A 100 V · 2D 200 V · 2E 250 V · 2G 400 V · 2J 630 V · 3A 1 kV). Na notação IEC a letra marca a vírgula: 4n7 = 4,7 nF, p47 = 0,47 pF.',
    '3 digits in pF: two significant digits and the number of zeros (104 = 10 × 10⁴ pF = 100 nF). A third digit of 8 means ×0.01 and 9 means ×0.1. The letter after it is the tolerance (B ±0.1 pF · C ±0.25 pF · D ±0.5 pF · F ±1 % · G ±2 % · J ±5 % · K ±10 % · M ±20 % · Z +80/−20 %). A 2-character prefix such as 2A is the EIA voltage code (0J 6.3 V · 1A 10 V · 1C 16 V · 1E 25 V · 1V 35 V · 1H 50 V · 1J 63 V · 2A 100 V · 2D 200 V · 2E 250 V · 2G 400 V · 2J 630 V · 3A 1 kV). In IEC notation the letter marks the decimal point: 4n7 = 4.7 nF, p47 = 0.47 pF.'] });
const CAP_TOL = { B: '±0,1 pF', C: '±0,25 pF', D: '±0,5 pF', F: '±1 %', G: '±2 %', J: '±5 %', K: '±10 %', M: '±20 %', Z: '+80 / −20 %' };
const CAP_V = { '0G': 4, '0L': 5.5, '0J': 6.3, '1A': 10, '1C': 16, '1D': 20, '1E': 25, '1V': 35, '1G': 40, '1H': 50, '1J': 63, '1K': 80, '2A': 100, '2Q': 110, '2B': 125, '2C': 160, '2Z': 180, '2D': 200, '2P': 220, '2E': 250, '2F': 315, '2V': 350, '2G': 400, '2W': 450, '2H': 500, '2J': 630, '3A': 1000 };
function capDecode(c) {
  c = String(c || '').trim().toUpperCase().replace(/\s+/g, '').replace(',', '.');
  if (!c) return null;
  let volt = null, tol = null, m;
  const iec = /^\d*[PNU]\d{0,2}[BCDFGJKMZ]?$/.test(c);   // 2p2, 4n7K: here the P is the decimal point, not the 2P = 220 V code
  if (!iec && (m = c.match(/^(\d[A-Z])(.+)$/)) && CAP_V[m[1]]) { volt = CAP_V[m[1]]; c = m[2]; }
  if ((m = c.match(/^(.+?)([BCDFGJKMZ])$/)) && !/[PNU]$/.test(c)) { tol = CAP_TOL[m[2]]; c = m[1]; }
  const fixTol = t => t && lang !== 'pt' ? t.replace(',', '.') : t;
  if ((m = c.match(/^(\d*)([PNU])(\d*)$/)) && (m[1] || m[3])) {
    const e = { P: -12, N: -9, U: -6 }[m[2]];
    return { f: parseFloat((m[1] || '0') + '.' + (m[3] || '0')) * Math.pow(10, e), tol: fixTol(tol), volt };
  }
  if ((m = c.match(/^(\d{1,2})(\d)$/)) && c.length === 3) { const k = +m[2]; const mul = k === 8 ? 0.01 : k === 9 ? 0.1 : Math.pow(10, k); return { f: +m[1] * mul * 1e-12, tol: fixTol(tol), volt }; }
  if ((m = c.match(/^\d{1,2}$/))) return { f: +c * 1e-12, tol: fixTol(tol), volt };
  if ((m = c.match(/^(\d*\.\d+|\d+)$/))) return { f: +c * 1e-6, tol: fixTol(tol), volt };
  return null;
}

/* ---------- basic calculators ---------- */
T({ id: 't_ohm', cat: 'tbas', gl: 't_ohm', ab: 'V=IR', pt: 'Lei de Ohm e potência', en: "Ohm's law & power", kw: 'ohm potencia power watt',
  f: [fS('m', ['Valores conhecidos', 'Known values'], [['VI', 'V e I', 'V & I'], ['VR', 'V e R', 'V & R'], ['VP', 'V e P', 'V & P'], ['IR', 'I e R', 'I & R'], ['IP', 'I e P', 'I & P'], ['RP', 'R e P', 'R & P']], 'VR'),
    fN('V', ['Tensão V', 'Voltage V'], 'V', 12, { show: v => v.m.includes('V') }),
    fN('I', ['Corrente I', 'Current I'], 'A', 0.01, { show: v => v.m.includes('I'), e: -3 }),
    fN('R', ['Resistência R', 'Resistance R'], 'Ω', 1000, { show: v => v.m.includes('R') }),
    fN('P', ['Potência P', 'Power P'], 'W', 0.25, { show: v => v.m.includes('P') })],
  calc(v) {
    let { V, I, R: r, P } = v;
    switch (v.m) {
      case 'VI': r = V / I; P = V * I; break;
      case 'VR': I = V / r; P = V * V / r; break;
      case 'VP': I = P / V; r = V * V / P; break;
      case 'IR': V = I * r; P = I * I * r; break;
      case 'IP': V = P / I; r = P / (I * I); break;
      case 'RP': V = Math.sqrt(P * r); I = Math.sqrt(P / r); break;
    }
    return [M(['Tensão', 'Voltage'], V, 'V'), M(['Corrente', 'Current'], I, 'A'), M(['Resistência', 'Resistance'], r, 'Ω'), M(['Potência', 'Power'], P, 'W'),
      R(['Condutância', 'Conductance'], 1 / r, 'S')];
  },
  note: ['V = I·R e P = V·I = I²·R = V²/R. Escolha os dois valores que você conhece; os outros dois saem dessas relações.', 'V = I·R and P = V·I = I²·R = V²/R. Pick the two values you know; the other two follow from these relations.'] });
T({ id: 't_serpar', cat: 'tbas', gl: 't_ser', ab: 'R∥R', pt: 'Série e paralelo (R, C, L)', en: 'Series & parallel (R, C, L)', kw: 'serie paralelo associação combinação',
  f: [fS('t', ['Componente', 'Component'], [['R', 'Resistores', 'Resistors'], ['C', 'Capacitores', 'Capacitors'], ['L', 'Indutores', 'Inductors']], 'R'),
    fN('list', ['Valores', 'Values'], '', '1k 2k2 4k7', { txt: 1, wide: 1, h: ['Separe por espaço ou ponto e vírgula. Use sufixos: 4k7, 100n, 10u, 2m2.', 'Separate with spaces or semicolons. Use suffixes: 4k7, 100n, 10u, 2m2.'] }),
    fN('tgt', ['Alvo com 2 resistores (opcional)', 'Target with 2 resistors (optional)'], 'Ω', null, { show: v => v.t === 'R', opt: 1 }),
    fS('ser', ['Série comercial', 'Commercial series'], SER_OPT, 'E24', { show: v => v.t === 'R' && v.tgt > 0 })],
  calc(v) {
    const u = { R: 'Ω', C: 'F', L: 'H' }[v.t];
    const xs = String(v.list || '').split(/[\s;+]+/).filter(Boolean).map(x => parseNum(x, u));
    if (!xs.length) return [];
    if (xs.some(x => !(x > 0))) return [W('Há um valor inválido na lista.', 'There is an invalid value in the list.')];
    const sum = xs.reduce((a, b) => a + b, 0), rec = par(...xs);
    const out = [R(['Quantidade', 'Count'], xs.length, '')];
    if (v.t === 'C') out.push(M(['Em paralelo', 'In parallel'], sum, u), M(['Em série', 'In series'], rec, u));
    else out.push(M(['Em série', 'In series'], sum, u), M(['Em paralelo', 'In parallel'], rec, u));
    if (v.t === 'R' && v.tgt > 0) {
      const b = best2(v.tgt, v.ser);
      out.push(H(['Melhor par para o alvo', 'Best pair for the target']));
      out.push(R(['Em série', 'In series'], `${eng(b.s[1], 'Ω')} + ${eng(b.s[2], 'Ω')} = ${eng(b.s[0], 'Ω')}`, '', { t: 1, h: pct(b.s[0] / v.tgt - 1) }));
      out.push(R(['Em paralelo', 'In parallel'], `${eng(b.p[1], 'Ω')} ∥ ${eng(b.p[2], 'Ω')} = ${eng(b.p[0], 'Ω')}`, '', { t: 1, h: pct(b.p[0] / v.tgt - 1) }));
    }
    return out;
  },
  note: ['Resistores e indutores somam em série e somam os inversos em paralelo; capacitores fazem o contrário. O alvo procura, na série escolhida, o par em série e o par em paralelo que chegam mais perto do valor pedido.', 'Resistors and inductors add in series and add reciprocally in parallel; capacitors do the opposite. The target searches the chosen series for the series pair and the parallel pair closest to the value asked.'] });
function best2(t, ser) {
  const vals = [];
  const s = ESER[ser] || ESER.E24, d = Math.floor(Math.log10(t));
  for (let k = d - 3; k <= d + 1; k++) for (const b of s) vals.push(+(b * Math.pow(10, k)).toPrecision(4));
  let bs = [Infinity, 0, 0], bp = [Infinity, 0, 0], es = Infinity, ep = Infinity;
  for (const a of vals) for (const b of vals) {
    if (b < a) continue;
    const s1 = a + b, p1 = a * b / (a + b);
    const e1 = Math.abs(s1 / t - 1), e2 = Math.abs(p1 / t - 1);
    if (e1 < es - 1e-12) { es = e1; bs = [s1, b, a]; }
    if (e2 < ep - 1e-12) { ep = e2; bp = [p1, a, b]; }
  }
  return { s: bs, p: bp };
}
T({ id: 't_vdiv', cat: 'tbas', gl: 't_div', ab: 'Vdiv', pt: 'Divisor de tensão', en: 'Voltage divider', kw: 'divisor resistivo',
  f: [fS('m', ['Calcular', 'Find'], [['out', 'Tensão de saída', 'Output voltage'], ['r2', 'R2 (inferior)', 'R2 (bottom)'], ['r1', 'R1 (superior)', 'R1 (top)']], 'out'),
    fN('Vin', ['Tensão de entrada', 'Input voltage'], 'V', 12),
    fN('Vout', ['Tensão de saída desejada', 'Desired output voltage'], 'V', 5, { show: v => v.m !== 'out' }),
    fN('R1', ['R1 (entrada → saída)', 'R1 (input → output)'], 'Ω', 10000, { show: v => v.m !== 'r1' }),
    fN('R2', ['R2 (saída → terra)', 'R2 (output → ground)'], 'Ω', 4700, { show: v => v.m !== 'r2' }),
    fN('RL', ['Carga na saída (opcional)', 'Load on the output (optional)'], 'Ω', null, { opt: 1, h: ['Vazio = sem carga', 'Empty = no load'] }),
    fS('ser', ['Série comercial', 'Commercial series'], SER_OPT, 'E24', { show: v => v.m !== 'out' })],
  calc(v) {
    const RL = v.RL > 0 ? v.RL : Infinity, eff = r2 => RL === Infinity ? r2 : par(r2, RL);
    let R1 = v.R1, R2 = v.R2; const out = [];
    if (v.m !== 'out') {
      if (!(v.Vout > 0 && v.Vout < v.Vin)) return [W('A saída precisa ficar entre 0 e a tensão de entrada.', 'The output must be between 0 and the input voltage.')];
      if (v.m === 'r2') { const r2e = R1 * v.Vout / (v.Vin - v.Vout); const r2 = RL === Infinity ? r2e : 1 / (1 / r2e - 1 / RL); if (!(r2 > 0)) return [W('Com essa carga não há R2 que chegue a essa saída.', 'With this load no R2 reaches this output.')]; out.push(M(['R2 calculado', 'Calculated R2'], r2, 'Ω')); R2 = nearE(r2, v.ser); out.push(M(['R2 comercial (' + v.ser + ')', 'Commercial R2 (' + v.ser + ')'], R2, 'Ω')); }
      else { const r1 = eff(R2) * (v.Vin - v.Vout) / v.Vout; out.push(M(['R1 calculado', 'Calculated R1'], r1, 'Ω')); R1 = nearE(r1, v.ser); out.push(M(['R1 comercial (' + v.ser + ')', 'Commercial R1 (' + v.ser + ')'], R1, 'Ω')); }
    }
    const R2e = eff(R2), Vo = v.Vin * R2e / (R1 + R2e), I = v.Vin / (R1 + R2e);
    out.push(H(v.m === 'out' ? ['Resultado', 'Result'] : ['Com os valores comerciais', 'With the commercial values']));
    out.push(M(['Tensão de saída', 'Output voltage'], Vo, 'V'));
    if (RL !== Infinity) out.push(R(['Saída sem carga', 'Unloaded output'], v.Vin * R2 / (R1 + R2), 'V'));
    if (v.m !== 'out') out.push(R(['Erro', 'Error'], pct(Vo / v.Vout - 1), '', { t: 1 }));
    out.push(R(['Razão Vout/Vin', 'Ratio Vout/Vin'], Vo / v.Vin, ''), R(['Corrente em R1', 'Current in R1'], I, 'A'), R(['Potência em R1', 'Power in R1'], I * I * R1, 'W'), R(['Potência em R2', 'Power in R2'], Vo * Vo / R2, 'W'), R(['Resistência de Thévenin da saída', 'Thévenin output resistance'], par(R1, R2), 'Ω'));
    return out;
  },
  note: ['Vout = Vin·R2/(R1 + R2). Com carga RL, R2 é trocado por R2∥RL. A resistência de Thévenin R1∥R2 diz o quanto a saída cai quando se puxa corrente dela.', 'Vout = Vin·R2/(R1 + R2). With a load RL, R2 is replaced by R2∥RL. The Thévenin resistance R1∥R2 tells how much the output sags when current is drawn from it.'] });
T({ id: 't_ratio', cat: 'tbas', gl: 't_ratio', ab: 'R1:R2', pt: 'Razão de resistores', en: 'Resistor ratio', kw: 'razão ratio par pair divisor',
  f: [fS('m', ['Objetivo', 'Goal'], [['div', 'Divisor: Vout/Vin', 'Divider: Vout/Vin'], ['rat', 'Razão R1/R2', 'Ratio R1/R2']], 'div'),
    fN('Vin', ['Tensão de entrada', 'Input voltage'], 'V', 5, { show: v => v.m === 'div' }),
    fN('Vout', ['Tensão de saída', 'Output voltage'], 'V', 3.3, { show: v => v.m === 'div' }),
    fN('k', ['Razão R1/R2', 'Ratio R1/R2'], '', 2.5, { show: v => v.m === 'rat' }),
    fS('ser', ['Série comercial', 'Commercial series'], SER_OPT, 'E24'),
    fS('dec', ['Ordem de grandeza de R2', 'Magnitude of R2'], [['1e2', '100 Ω – 1 kΩ', '100 Ω – 1 kΩ'], ['1e3', '1 kΩ – 10 kΩ', '1 kΩ – 10 kΩ'], ['1e4', '10 kΩ – 100 kΩ', '10 kΩ – 100 kΩ'], ['1e5', '100 kΩ – 1 MΩ', '100 kΩ – 1 MΩ']], '1e4')],
  calc(v) {
    const k = v.m === 'div' ? (v.Vin - v.Vout) / v.Vout : v.k;
    if (!(k > 0)) return [W('Razão inválida: a saída precisa ser menor que a entrada.', 'Invalid ratio: the output must be lower than the input.')];
    const s = ESER[v.ser], d = +v.dec, list = [];
    for (const b of s) for (let e = -2; e <= 3; e++) for (const a of s) {
      const R2 = +(b * d).toPrecision(4), R1 = +(a * d * Math.pow(10, e)).toPrecision(4);
      list.push([Math.abs(R1 / R2 / k - 1), R1, R2]);
    }
    list.sort((x, y) => x[0] - y[0]);
    const seen = new Set(), top = [];
    for (const x of list) { const key = (x[1] / x[2]).toPrecision(6); if (seen.has(key)) continue; seen.add(key); top.push(x); if (top.length >= 8) break; }
    const rows = top.map(([e, R1, R2]) => {
      const r = R1 / R2, vo = v.m === 'div' ? v.Vin / (1 + r) : null;
      return [eng(R1, 'Ω'), eng(R2, 'Ω'), num(r, 5), vo != null ? eng(vo, 'V', 5) : pct(r / k - 1)];
    });
    const hdr = v.m === 'div' ? [['R1', 'R1'], ['R2', 'R2'], ['R1/R2', 'R1/R2'], ['Vout', 'Vout']] : [['R1', 'R1'], ['R2', 'R2'], ['R1/R2', 'R1/R2'], ['Erro', 'Error']];
    return [M(['Razão ideal R1/R2', 'Ideal ratio R1/R2'], k, '', { s: 6 }), M(['Melhor par', 'Best pair'], `${rows[0][0]} / ${rows[0][1]}`, '', { t: 1, h: pct(top[0][1] / top[0][2] / k - 1) }),
      { tbl: { h: hdr, rows, cap: ['Os 8 pares mais próximos', 'The 8 closest pairs'] } }];
  },
  note: ['No divisor, Vout/Vin = R2/(R1 + R2), logo R1/R2 = Vin/Vout − 1. O cálculo testa todas as combinações da série dentro de seis décadas e mostra as que têm a menor diferença relativa da razão ideal.', 'In a divider, Vout/Vin = R2/(R1 + R2), so R1/R2 = Vin/Vout − 1. The search tries every combination of the series over six decades and lists the ones with the smallest relative difference from the ideal ratio.'] });
T({ id: 't_rc', cat: 'tbas', gl: 't_rc', ab: 'τ=RC', pt: 'Carga e descarga de capacitor', en: 'Capacitor charge & discharge', kw: 'rc constante de tempo time constant energia energy',
  f: [fS('m', ['Processo', 'Process'], [['c', 'Carga', 'Charge'], ['d', 'Descarga', 'Discharge']], 'c'),
    fN('R', ['Resistência', 'Resistance'], 'Ω', 10000), fN('C', ['Capacitância', 'Capacitance'], 'F', 100e-6, { e: -6 }),
    fN('Vs', ['Tensão da fonte', 'Supply voltage'], 'V', 12, { show: v => v.m === 'c' }),
    fN('V0', ['Tensão inicial no capacitor', 'Initial capacitor voltage'], 'V', 0, { dc: v => v.m === 'd' ? 12 : 0 }),
    fN('t', ['Instante t', 'Time t'], 's', 1),
    fN('Vx', ['Tempo até chegar a (opcional)', 'Time to reach (optional)'], 'V', null, { opt: 1 })],
  calc(v) {
    const tau = v.R * v.C, Vs = v.m === 'c' ? v.Vs : 0, V0 = v.V0;
    const Vc = Vs + (V0 - Vs) * Math.exp(-v.t / tau), I = (Vs - Vc) / v.R;
    const out = [M(['Constante de tempo τ = R·C', 'Time constant τ = R·C'], tau, 's'), M(['Tensão no capacitor em t', 'Capacitor voltage at t'], Vc, 'V'),
      R(['Corrente em t', 'Current at t'], Math.abs(I), 'A'), R(['Corrente inicial', 'Initial current'], Math.abs(Vs - V0) / v.R, 'A'),
      R(['Energia armazenada em t', 'Stored energy at t'], 0.5 * v.C * Vc * Vc, 'J'), R(['Carga armazenada em t', 'Stored charge at t'], v.C * Vc, 'C'), R(['5τ (≈ 99,3 %)', '5τ (≈ 99.3 %)'], 5 * tau, 's')];
    if (v.Vx != null && isFinite(v.Vx)) {
      const r = (Vs - V0) / (Vs - v.Vx);
      out.push(r > 1 ? M(['Tempo até ' + eng(v.Vx, 'V'), 'Time to ' + eng(v.Vx, 'V')], tau * Math.log(r), 's') : W('A tensão pedida não é alcançada nesse processo.', 'The requested voltage is never reached in this process.'));
    }
    out.push({ tbl: { h: [['t', 't'], ['% do caminho', '% of the way']], rows: [1, 2, 3, 4, 5].map(n => [n + 'τ = ' + eng(n * tau, 's'), num((1 - Math.exp(-n)) * 100, 4) + ' %']) } });
    return out;
  },
  note: ['Vc(t) = Vfinal + (Vinicial − Vfinal)·e^(−t/τ), com τ = R·C. Na carga Vfinal é a fonte; na descarga é 0. O tempo para chegar a Vx é t = τ·ln[(Vfinal − Vinicial)/(Vfinal − Vx)]. Energia: E = ½·C·V².', 'Vc(t) = Vfinal + (Vinitial − Vfinal)·e^(−t/τ), with τ = R·C. When charging Vfinal is the supply; when discharging it is 0. The time to reach Vx is t = τ·ln[(Vfinal − Vinitial)/(Vfinal − Vx)]. Energy: E = ½·C·V².'] });
T({ id: 't_react', cat: 'tbas', gl: 't_x', ab: 'X', pt: 'Reatância e ressonância', en: 'Reactance & resonance', kw: 'reatância reactance ressonância resonance lc impedância',
  f: [fN('f', ['Frequência', 'Frequency'], 'Hz', 1000, { e: 3 }), fN('C', ['Capacitância', 'Capacitance'], 'F', 100e-9, { e: -9 }), fN('L', ['Indutância', 'Inductance'], 'H', 10e-3, { e: -3 })],
  calc(v) {
    const w = 2 * PI * v.f, XC = 1 / (w * v.C), XL = w * v.L, f0 = 1 / (2 * PI * Math.sqrt(v.L * v.C));
    return [M(['Reatância capacitiva XC', 'Capacitive reactance XC'], XC, 'Ω'), M(['Reatância indutiva XL', 'Inductive reactance XL'], XL, 'Ω'),
      M(['Frequência de ressonância LC', 'LC resonant frequency'], f0, 'Hz'), R(['Impedância característica √(L/C)', 'Characteristic impedance √(L/C)'], Math.sqrt(v.L / v.C), 'Ω'),
      R(['C que ressoa com L nessa frequência', 'C that resonates with L at this frequency'], 1 / (w * w * v.L), 'F'), R(['L que ressoa com C nessa frequência', 'L that resonates with C at this frequency'], 1 / (w * w * v.C), 'H'),
      R(['Frequência angular ω', 'Angular frequency ω'], w, 'rad/s')];
  },
  note: ['XC = 1/(2π·f·C), XL = 2π·f·L e f₀ = 1/(2π·√(L·C)), onde XL = XC.', 'XC = 1/(2π·f·C), XL = 2π·f·L and f₀ = 1/(2π·√(L·C)), where XL = XC.'] });
T({ id: 't_filt', cat: 'tbas', gl: 't_filt', ab: 'fc', pt: 'Filtros passivos RC, RL e LC', en: 'Passive RC, RL & LC filters', kw: 'filtro filter corte cutoff passa-baixa lowpass passa-alta highpass',
  f: [fS('t', ['Tipo', 'Type'], [['rc', 'RC (1ª ordem)', 'RC (1st order)'], ['rl', 'RL (1ª ordem)', 'RL (1st order)'], ['lc', 'RLC (2ª ordem)', 'RLC (2nd order)']], 'rc'),
    fS('m', ['Calcular', 'Find'], [['an', 'Frequência de corte', 'Cutoff frequency'], ['pr', 'Componente para um corte', 'Component for a cutoff']], 'an'),
    fN('fc', ['Frequência de corte desejada', 'Desired cutoff frequency'], 'Hz', 1000, { show: v => v.m === 'pr', e: 3 }),
    fN('R', ['Resistência', 'Resistance'], 'Ω', 1000, { show: v => v.t !== 'lc' || v.m === 'an' }),
    fN('C', ['Capacitância', 'Capacitance'], 'F', 100e-9, { show: v => v.t === 'rc' && v.m === 'an' || v.t === 'lc', e: -9 }),
    fN('L', ['Indutância', 'Inductance'], 'H', 10e-3, { show: v => v.t === 'rl' && v.m === 'an' || (v.t === 'lc' && v.m === 'an'), e: -3 }),
    fN('f', ['Frequência para analisar', 'Frequency to analyse'], 'Hz', 10000, { e: 3 }),
    fS('ser', ['Série comercial', 'Commercial series'], SER_OPT, 'E12', { show: v => v.m === 'pr' })],
  calc(v) {
    const out = []; let fc, Rr = v.R, C = v.C, L = v.L;
    if (v.m === 'pr') {
      if (v.t === 'rc') { const c = 1 / (2 * PI * Rr * v.fc); C = nearE(c, v.ser); out.push(M(['C calculado', 'Calculated C'], c, 'F'), M(['C comercial', 'Commercial C'], C, 'F')); }
      else if (v.t === 'rl') { const l = Rr / (2 * PI * v.fc); L = nearE(l, v.ser); out.push(M(['L calculado', 'Calculated L'], l, 'H'), M(['L comercial', 'Commercial L'], L, 'H')); }
      else { const l = 1 / (Math.pow(2 * PI * v.fc, 2) * C); L = nearE(l, v.ser); out.push(M(['L calculado', 'Calculated L'], l, 'H'), M(['L comercial', 'Commercial L'], L, 'H')); }
    }
    const x = f => f / fc;
    if (v.t === 'lc') {
      fc = 1 / (2 * PI * Math.sqrt(L * C)); const Z0 = Math.sqrt(L / C), Q = Rr > 0 ? Z0 / Rr : Infinity;
      out.push(M(['Frequência de ressonância f₀', 'Resonant frequency f₀'], fc, 'Hz'), R(['Impedância característica', 'Characteristic impedance'], Z0, 'Ω'));
      if (v.m === 'an') out.push(R(['Fator de qualidade Q (R em série)', 'Quality factor Q (series R)'], Q, ''), R(['Banda de passagem f₀/Q', 'Bandwidth f₀/Q'], fc / Q, 'Hz'));
      if (v.m === 'an' && isFinite(Q)) {
        const r = x(v.f), lp = 1 / Math.hypot(1 - r * r, r / Q), hp = r * r * lp, bp = (r / Q) * lp;
        out.push(H(['Em ' + eng(v.f, 'Hz'), 'At ' + eng(v.f, 'Hz')]), R(['Passa-baixa (saída no C)', 'Low-pass (output across C)'], 20 * Math.log10(lp), 'dB'), R(['Passa-alta (saída no L)', 'High-pass (output across L)'], 20 * Math.log10(hp), 'dB'), R(['Passa-faixa (saída no Rr)', 'Band-pass (output across Rr)'], 20 * Math.log10(bp), 'dB'));
      }
      return out;
    }
    fc = v.t === 'rc' ? 1 / (2 * PI * Rr * C) : Rr / (2 * PI * L);
    const tau = v.t === 'rc' ? Rr * C : L / Rr, r = x(v.f);
    out.push(M(['Frequência de corte (−3 dB)', 'Cutoff frequency (−3 dB)'], fc, 'Hz'), R(['Constante de tempo', 'Time constant'], tau, 's'),
      H(['Em ' + eng(v.f, 'Hz'), 'At ' + eng(v.f, 'Hz')]),
      R(['Passa-baixa: ganho', 'Low-pass: gain'], -10 * Math.log10(1 + r * r), 'dB'), R(['Passa-baixa: fase', 'Low-pass: phase'], -Math.atan(r) * 180 / PI, '°'),
      R(['Passa-alta: ganho', 'High-pass: gain'], 20 * Math.log10(r / Math.sqrt(1 + r * r)), 'dB'), R(['Passa-alta: fase', 'High-pass: phase'], 90 - Math.atan(r) * 180 / PI, '°'));
    return out;
  },
  note: ['RC: fc = 1/(2π·R·C). RL: fc = R/(2π·L). Passa-baixa de 1ª ordem: |H| = 1/√(1 + (f/fc)²). RLC série: f₀ = 1/(2π·√(LC)), Q = √(L/C)/R; passa-baixa |H| = 1/√((1 − x²)² + (x/Q)²), com x = f/f₀.', 'RC: fc = 1/(2π·R·C). RL: fc = R/(2π·L). 1st-order low-pass: |H| = 1/√(1 + (f/fc)²). Series RLC: f₀ = 1/(2π·√(LC)), Q = √(L/C)/R; low-pass |H| = 1/√((1 − x²)² + (x/Q)²), with x = f/f₀.'] });
T({ id: 't_ydelta', cat: 'tbas', gl: 't_yd', ab: 'Y-Δ', pt: 'Transformação Y-Δ (estrela-triângulo)', en: 'Y-Δ transformation (star-delta)', kw: 'estrela triangulo star delta wye kennelly',
  f: [fS('m', ['Converter', 'Convert'], [['dy', 'Δ → Y', 'Δ → Y'], ['yd', 'Y → Δ', 'Y → Δ']], 'dy'),
    fN('a', [v => v.m === 'dy' ? 'Rab (entre A e B)' : 'Ra (do nó A ao centro)', v => v.m === 'dy' ? 'Rab (between A and B)' : 'Ra (node A to centre)'], 'Ω', 100),
    fN('b', [v => v.m === 'dy' ? 'Rbc (entre B e C)' : 'Rb (do nó B ao centro)', v => v.m === 'dy' ? 'Rbc (between B and C)' : 'Rb (node B to centre)'], 'Ω', 220),
    fN('c', [v => v.m === 'dy' ? 'Rca (entre C e A)' : 'Rc (do nó C ao centro)', v => v.m === 'dy' ? 'Rca (between C and A)' : 'Rc (node C to centre)'], 'Ω', 470)],
  calc(v) {
    const { a, b, c } = v;
    if (v.m === 'dy') { const s = a + b + c; return [M('Ra', a * c / s, 'Ω'), M('Rb', a * b / s, 'Ω'), M('Rc', b * c / s, 'Ω')]; }
    const p = a * b + b * c + c * a; return [M('Rab', p / c, 'Ω'), M('Rbc', p / a, 'Ω'), M('Rca', p / b, 'Ω')];
  },
  note: ['Δ → Y: Ra = Rab·Rca/ΣΔ, Rb = Rab·Rbc/ΣΔ, Rc = Rbc·Rca/ΣΔ. Y → Δ: Rab = P/Rc, Rbc = P/Ra, Rca = P/Rb, com P = Ra·Rb + Rb·Rc + Rc·Ra. Vale também para impedâncias.', 'Δ → Y: Ra = Rab·Rca/ΣΔ, Rb = Rab·Rbc/ΣΔ, Rc = Rbc·Rca/ΣΔ. Y → Δ: Rab = P/Rc, Rbc = P/Ra, Rca = P/Rb, with P = Ra·Rb + Rb·Rc + Rc·Ra. Also valid for impedances.'] });
T({ id: 't_led', cat: 'tbas', gl: 't_led', ab: 'LED', pt: 'Resistor para LED', en: 'LED resistor', kw: 'led resistor série limitador',
  f: [fN('Vs', ['Tensão da fonte', 'Supply voltage'], 'V', 12),
    fS('col', ['LED', 'LED'], [['2.0', 'Vermelho (≈ 2,0 V)', 'Red (≈ 2.0 V)'], ['2.1', 'Laranja / amarelo (≈ 2,1 V)', 'Orange / yellow (≈ 2.1 V)'], ['2.2', 'Verde comum (≈ 2,2 V)', 'Standard green (≈ 2.2 V)'], ['3.0', 'Verde puro InGaN (≈ 3,0 V)', 'True green InGaN (≈ 3.0 V)'], ['3.2', 'Azul / branco (≈ 3,2 V)', 'Blue / white (≈ 3.2 V)'], ['1.3', 'Infravermelho (≈ 1,3 V)', 'Infrared (≈ 1.3 V)'], ['3.4', 'Ultravioleta (≈ 3,4 V)', 'Ultraviolet (≈ 3.4 V)'], ['x', 'Outro: informar Vf', 'Other: enter Vf']], '2.0'),
    fN('Vf', ['Tensão direta Vf', 'Forward voltage Vf'], 'V', 2.0, { show: v => v.col === 'x' }),
    fN('If', ['Corrente desejada', 'Desired current'], 'A', 0.02, { e: -3 }),
    fN('n', ['LEDs em série', 'LEDs in series'], '', 1, { int: 1 }),
    fS('ser', ['Série comercial', 'Commercial series'], SER_OPT, 'E12')],
  calc(v) {
    const Vf = v.col === 'x' ? v.Vf : +v.col, n = Math.max(1, Math.round(v.n)), Vr = v.Vs - n * Vf;
    if (!(Vr > 0)) return [W(`A fonte (${num(v.Vs)} V) não passa da soma das tensões dos LEDs (${num(n * Vf)} V). Diminua o número de LEDs em série.`, `The supply (${num(v.Vs)} V) does not exceed the sum of the LED voltages (${num(n * Vf)} V). Reduce the number of LEDs in series.`)];
    const Rc = Vr / v.If, Re = nearE(Rc, v.ser, 'up'), I = Vr / Re, PR = I * I * Re;
    const rat = [0.125, 0.25, 0.5, 1, 2, 3, 5].find(p => p >= 2 * PR);
    return [M(['Resistor calculado', 'Calculated resistor'], Rc, 'Ω'), M(['Resistor comercial (' + v.ser + ', acima)', 'Commercial resistor (' + v.ser + ', above)'], Re, 'Ω'),
      R(['Corrente real', 'Actual current'], I, 'A'), R(['Potência no resistor', 'Resistor power'], PR, 'W'),
      R(['Potência nominal sugerida (2×)', 'Suggested rating (2×)'], rat ? eng(rat, 'W') : '> 5 W', '', { t: 1 }),
      R(['Potência nos LEDs', 'Power in the LEDs'], n * Vf * I, 'W'), R(['Eficiência (LEDs / total)', 'Efficiency (LEDs / total)'], n * Vf / v.Vs * 100, '%')];
  },
  note: ['R = (Vfonte − n·Vf)/I. O valor comercial é arredondado para cima, para a corrente não passar da desejada. O resistor deve aguentar pelo menos o dobro da potência que dissipa.', 'R = (Vsupply − n·Vf)/I. The commercial value is rounded up so the current does not exceed the target. The resistor should be rated for at least twice the power it dissipates.'] });

/* ---------- circuits & design ---------- */
T({ id: 't_555', cat: 'tcir', gl: 't_ic', ab: '555', pt: 'Temporizador 555', en: '555 timer', kw: 'ne555 astavel astable monoestavel monostable oscilador',
  f: [fS('m', ['Modo', 'Mode'], [['a', 'Astável: calcular frequência', 'Astable: find frequency'], ['ad', 'Astável: projetar R1 e R2', 'Astable: design R1 and R2'], ['mo', 'Monoestável', 'Monostable']], 'a'),
    fN('R1', ['R1 (VCC → pino 7)', 'R1 (VCC → pin 7)'], 'Ω', 1000, { show: v => v.m === 'a' }),
    fN('R2', ['R2 (pino 7 → pinos 6/2)', 'R2 (pin 7 → pins 6/2)'], 'Ω', 10000, { show: v => v.m === 'a' }),
    fN('R', ['R (VCC → pinos 6/7)', 'R (VCC → pins 6/7)'], 'Ω', 100000, { show: v => v.m === 'mo' }),
    fN('f', ['Frequência desejada', 'Desired frequency'], 'Hz', 1000, { show: v => v.m === 'ad', e: 3 }),
    fN('D', ['Ciclo de trabalho desejado', 'Desired duty cycle'], '%', 60, { show: v => v.m === 'ad', h: ['Precisa ser maior que 50 %', 'Must be above 50 %'] }),
    fN('C', ['C (pinos 6/2 → terra)', 'C (pins 6/2 → ground)'], 'F', 100e-9, { e: -9 }),
    fS('ser', ['Série comercial', 'Commercial series'], SER_OPT, 'E12', { show: v => v.m === 'ad' })],
  calc(v) {
    const k = Math.LN2;
    if (v.m === 'mo') { const T = 1.1 * v.R * v.C; return [M(['Largura do pulso', 'Pulse width'], T, 's'), R(['Fórmula', 'Formula'], 'T = 1,1·R·C', '', { t: 1 })]; }
    let R1 = v.R1, R2 = v.R2; const out = [];
    if (v.m === 'ad') {
      const D = v.D / 100; if (!(D > 0.5 && D < 1)) return [W('No circuito básico o ciclo de trabalho é sempre maior que 50 %. Para menos de 50 %, use um diodo em paralelo com R2.', 'In the basic circuit the duty cycle is always above 50 %. For less than 50 %, add a diode across R2.')];
      const T = 1 / v.f, tL = (1 - D) * T, tH = D * T, r2 = tL / (k * v.C), r1 = tH / (k * v.C) - r2;
      R2 = nearE(r2, v.ser); R1 = nearE(r1, v.ser);
      out.push(M(['R1 calculado', 'Calculated R1'], r1, 'Ω'), M(['R2 calculado', 'Calculated R2'], r2, 'Ω'), R(['R1 comercial', 'Commercial R1'], R1, 'Ω'), R(['R2 comercial', 'Commercial R2'], R2, 'Ω'), H(['Com os valores comerciais', 'With the commercial values']));
      if (r1 < 1000) out.push(W('R1 abaixo de 1 kΩ sobrecarrega o pino de descarga; aumente C.', 'R1 below 1 kΩ overloads the discharge pin; increase C.'));
    }
    const tH = k * (R1 + R2) * v.C, tL = k * R2 * v.C, T = tH + tL;
    out.push(M(['Frequência', 'Frequency'], 1 / T, 'Hz'), R(['Período', 'Period'], T, 's'), R(['Tempo em nível alto', 'High time'], tH, 's'), R(['Tempo em nível baixo', 'Low time'], tL, 's'), M(['Ciclo de trabalho', 'Duty cycle'], tH / T * 100, '%'));
    return out;
  },
  note: ['Astável: t_alto = ln2·(R1 + R2)·C, t_baixo = ln2·R2·C, f = 1,44/((R1 + 2R2)·C). Monoestável: T = 1,1·R·C (o capacitor carrega até 2/3 de VCC).', 'Astable: t_high = ln2·(R1 + R2)·C, t_low = ln2·R2·C, f = 1.44/((R1 + 2R2)·C). Monostable: T = 1.1·R·C (the capacitor charges to 2/3 of VCC).'] });
T({ id: 't_opamp', cat: 'tcir', gl: 't_opa', ab: 'AV', pt: 'Ganho de amplificador operacional', en: 'Op-amp gain', kw: 'amp op opamp inversor não inversor diferencial ganho gain',
  f: [fS('t', ['Configuração', 'Configuration'], [['inv', 'Inversor', 'Inverting'], ['non', 'Não inversor', 'Non-inverting'], ['dif', 'Diferencial (R1 = R3, R2 = R4)', 'Differential (R1 = R3, R2 = R4)']], 'non'),
    fN('Ri', [v => v.t === 'non' ? 'Rg (entrada − → terra)' : 'R1 (entrada)', v => v.t === 'non' ? 'Rg (− input → ground)' : 'R1 (input)'], 'Ω', 10000),
    fN('Rf', [v => v.t === 'dif' ? 'R2 (realimentação)' : 'Rf (realimentação)', v => v.t === 'dif' ? 'R2 (feedback)' : 'Rf (feedback)'], 'Ω', 100000),
    fN('Vin', [v => v.t === 'dif' ? 'Tensão diferencial V+ − V−' : 'Tensão de entrada', v => v.t === 'dif' ? 'Differential voltage V+ − V−' : 'Input voltage'], 'V', 0.1),
    fN('Vcc', ['Alimentação ± (opcional)', 'Supply ± (optional)'], 'V', 12, { opt: 1, h: ['Avisa se a saída passar dessa tensão', 'Warns if the output exceeds this voltage'] })],
  calc(v) {
    const G = v.t === 'inv' ? -v.Rf / v.Ri : v.t === 'non' ? 1 + v.Rf / v.Ri : v.Rf / v.Ri, Vo = G * v.Vin;
    const out = [M(['Ganho', 'Gain'], G, 'V/V'), R(['Ganho em dB', 'Gain in dB'], 20 * Math.log10(Math.abs(G)), 'dB'), M(['Tensão de saída', 'Output voltage'], Vo, 'V'),
      R(['Impedância de entrada', 'Input impedance'], v.t === 'inv' ? eng(v.Ri, 'Ω') : v.t === 'dif' ? eng(2 * v.Ri, 'Ω') + ' ' + tx(['(diferencial)', '(differential)']) : tx(['muito alta (a do amp. op.)', 'very high (the op-amp’s)']), '', { t: 1 })];
    if (v.Vcc > 0 && Math.abs(Vo) > v.Vcc) out.push(W('A saída passa da alimentação: o amplificador vai grampear.', 'The output exceeds the supply: the amplifier will clip.'));
    return out;
  },
  note: ['Inversor: G = −Rf/R1. Não inversor: G = 1 + Rf/Rg. Diferencial com R1 = R3 e R2 = R4: Vout = (R2/R1)·(V+ − V−). Na prática a saída não chega à alimentação; em amp. ops. comuns ela fica 1–2 V abaixo.', 'Inverting: G = −Rf/R1. Non-inverting: G = 1 + Rf/Rg. Differential with R1 = R3 and R2 = R4: Vout = (R2/R1)·(V+ − V−). In practice the output does not reach the supply; on common op-amps it stays 1–2 V below.'] });
const REGS = { lm317: ['LM317', 1.25, 50e-6, 1, 1.5, 2.5], lm338: ['LM338', 1.25, 50e-6, 1, 5, 2.5], lm350: ['LM350', 1.25, 50e-6, 1, 3, 2.5], lm337: ['LM337 (negativo)', 1.25, 65e-6, 1, 1.5, 2.5],
  lm1117: ['LM1117 / AMS1117-ADJ', 1.25, 60e-6, 1, 0.8, 1.2], lm2596: ['LM2596-ADJ (buck)', 1.23, 0, 0, 3, 0], lm2576: ['LM2576-ADJ (buck)', 1.23, 0, 0, 3, 0], mc34063: ['MC34063', 1.25, 0, 0, 1.5, 0], xl4015: ['XL4015 (buck)', 1.25, 0, 0, 5, 0], tl431: ['TL431', 2.495, 2e-6, 0, 0.1, 0] };
T({ id: 't_vreg', cat: 'tcir', gl: 't_reg', ab: '317', pt: 'Regulador de tensão ajustável', en: 'Adjustable voltage regulator', kw: 'lm317 lm338 lm350 lm337 lm1117 ams1117 lm2596 tl431 mc34063 regulador regulator',
  f: [fS('r', ['Regulador', 'Regulator'], Object.keys(REGS).map(k => [k, REGS[k][0], REGS[k][0].replace('negativo', 'negative')]), 'lm317'),
    fS('m', ['Calcular', 'Find'], [['out', 'Tensão de saída', 'Output voltage'], ['res', 'Resistor para uma saída', 'Resistor for an output']], 'out'),
    fN('Vo', ['Tensão de saída desejada', 'Desired output voltage'], 'V', 5, { show: v => v.m === 'res' }),
    fN('Rt', ['R superior (saída → ADJ/FB)', 'Top R (output → ADJ/FB)'], 'Ω', 240, { show: v => v.m === 'out' || REGS[v.r][3] }),
    fN('Rb', ['R inferior (ADJ/FB → terra)', 'Bottom R (ADJ/FB → ground)'], 'Ω', 720, { show: v => v.m === 'out' || !REGS[v.r][3] }),
    fN('Vin', ['Tensão de entrada (opcional)', 'Input voltage (optional)'], 'V', 12, { opt: 1 }),
    fN('Io', ['Corrente de carga (opcional)', 'Load current (optional)'], 'A', 0.5, { opt: 1 }),
    fS('ser', ['Série comercial', 'Commercial series'], SER_OPT, 'E24', { show: v => v.m === 'res' })],
  calc(v) {
    const [nm, Vr, Ia, refTop, Imax, drop] = REGS[v.r];
    let Rt = v.Rt, Rb = v.Rb; const out = [];
    const vout = (rt, rb) => refTop ? Vr * (1 + rb / rt) + Ia * rb : Vr * (1 + rt / rb) + Ia * rt;
    if (v.m === 'res') {
      const Vo = Math.abs(v.Vo);
      if (!(Vo > Vr)) return [W(`A saída precisa ser maior que a referência (${num(Vr)} V).`, `The output must be above the reference (${num(Vr)} V).`)];
      if (refTop) { const rb = (Vo - Vr) / (Vr / Rt + Ia); Rb = nearE(rb, v.ser); out.push(M(['R inferior calculado', 'Calculated bottom R'], rb, 'Ω'), M(['R inferior comercial', 'Commercial bottom R'], Rb, 'Ω')); }
      else { const rt = (Vo - Vr) / (Vr / Rb + Ia); Rt = nearE(rt, v.ser); out.push(M(['R superior calculado', 'Calculated top R'], rt, 'Ω'), M(['R superior comercial', 'Commercial top R'], Rt, 'Ω')); }
      out.push(H(['Com o valor comercial', 'With the commercial value']));
    }
    const Vo = vout(Rt, Rb), neg = v.r === 'lm337';
    out.push(M(['Tensão de saída', 'Output voltage'], neg ? -Vo : Vo, 'V'), R(['Referência interna', 'Internal reference'], (neg ? -Vr : Vr), 'V'), R(['Corrente no divisor', 'Divider current'], Vr / (refTop ? Rt : Rb), 'A'));
    if (v.m === 'res') out.push(R(['Erro', 'Error'], pct(Vo / Math.abs(v.Vo) - 1), '', { t: 1 }));
    if (v.Io > 0 && v.Io > Imax) out.push(W(`${nm} fornece até ${num(Imax)} A.`, `${nm} supplies up to ${num(Imax)} A.`));
    if (drop && v.Vin > 0) {
      const Vi = Math.abs(v.Vin);
      if (Vi - Vo < drop) out.push(W(`Entrada baixa demais: este regulador precisa de cerca de ${num(drop)} V acima da saída.`, `Input too low: this regulator needs about ${num(drop)} V above the output.`));
      if (v.Io > 0) out.push(R(['Potência dissipada no regulador', 'Power dissipated in the regulator'], (Vi - Vo) * v.Io, 'W'));
    }
    if (refTop && Vr / Rt < 5e-3) out.push(W('Corrente no divisor abaixo de 5 mA: sem carga, a saída pode subir. Use R superior de no máximo 240 Ω.', 'Divider current below 5 mA: with no load the output may rise. Keep the top R at 240 Ω or less.'));
    return out;
  },
  note: ['Família LM317 (referência entre a saída e ADJ): Vout = Vref·(1 + Rinf/Rsup) + Iadj·Rinf. Reguladores com pino FB referenciado à terra (LM2596, TL431, MC34063): Vout = Vref·(1 + Rsup/Rinf). A potência num regulador linear é (Vin − Vout)·I.', 'LM317 family (reference between output and ADJ): Vout = Vref·(1 + Rbottom/Rtop) + Iadj·Rbottom. Regulators with a ground-referenced FB pin (LM2596, TL431, MC34063): Vout = Vref·(1 + Rtop/Rbottom). The power in a linear regulator is (Vin − Vout)·I.'] });
T({ id: 't_zener', cat: 'tcir', gl: 't_zen', ab: 'Vz', pt: 'Regulador com diodo zener', en: 'Zener diode regulator', kw: 'zener diodo resistor série',
  f: [fN('Vmin', ['Tensão de entrada mínima', 'Minimum input voltage'], 'V', 11), fN('Vmax', ['Tensão de entrada máxima', 'Maximum input voltage'], 'V', 14),
    fN('Vz', ['Tensão do zener', 'Zener voltage'], 'V', 5.1), fN('ILmax', ['Corrente de carga máxima', 'Maximum load current'], 'A', 0.02, { e: -3 }),
    fN('ILmin', ['Corrente de carga mínima', 'Minimum load current'], 'A', 0, { e: -3 }), fN('Izmin', ['Corrente mínima no zener', 'Minimum zener current'], 'A', 0.005, { e: -3 }),
    fN('Pz', ['Potência nominal do zener', 'Zener power rating'], 'W', 0.5), fS('ser', ['Série comercial', 'Commercial series'], SER_OPT, 'E12')],
  calc(v) {
    if (!(v.Vmin > v.Vz)) return [W('A entrada mínima precisa ser maior que a tensão do zener.', 'The minimum input must be above the zener voltage.')];
    const Rmax = (v.Vmin - v.Vz) / (v.ILmax + v.Izmin), Rs = nearE(Rmax, v.ser, 'down');
    const Izmax = (v.Vmax - v.Vz) / Rs - v.ILmin, Pzr = v.Vz * Izmax, PR = Math.pow(v.Vmax - v.Vz, 2) / Rs;
    const out = [M(['Resistor série máximo', 'Maximum series resistor'], Rmax, 'Ω'), M(['Resistor comercial (abaixo)', 'Commercial resistor (below)'], Rs, 'Ω'),
      R(['Corrente máxima no zener', 'Maximum zener current'], Izmax, 'A'), M(['Potência máxima no zener', 'Maximum zener power'], Pzr, 'W'), R(['Potência máxima no resistor', 'Maximum resistor power'], PR, 'W'),
      R(['Corrente no zener com entrada mínima e carga máxima', 'Zener current at minimum input and full load'], (v.Vmin - v.Vz) / Rs - v.ILmax, 'A')];
    out.push(Pzr > v.Pz ? W(`O zener dissiparia ${eng(Pzr, 'W')}, acima dos ${eng(v.Pz, 'W')} dele. Use um zener maior ou um regulador com transistor.`, `The zener would dissipate ${eng(Pzr, 'W')}, above its ${eng(v.Pz, 'W')}. Use a bigger zener or a transistor regulator.`)
      : Pzr > 0.7 * v.Pz ? W('O zener fica acima de 70 % da potência nominal; considere um maior.', 'The zener runs above 70 % of its rating; consider a bigger one.') : OK('Potência do zener dentro do limite.', 'Zener power within the limit.'));
    return out;
  },
  note: ['Rs ≤ (Vin,mín − Vz)/(IL,máx + Iz,mín) garante que o zener continue conduzindo no pior caso. A maior corrente no zener acontece com entrada máxima e carga mínima: Iz,máx = (Vin,máx − Vz)/Rs − IL,mín.', 'Rs ≤ (Vin,min − Vz)/(IL,max + Iz,min) keeps the zener conducting in the worst case. The largest zener current happens at maximum input and minimum load: Iz,max = (Vin,max − Vz)/Rs − IL,min.'] });
T({ id: 't_batt', cat: 'tcir', gl: 't_bat', ab: 'mAh', pt: 'Duração de bateria', en: 'Battery life', kw: 'bateria battery autonomia mah consumo sleep',
  f: [fN('cap', ['Capacidade', 'Capacity'], 'mAh', 2000), fS('m', ['Consumo', 'Load'], [['c', 'Constante', 'Constant'], ['d', 'Ativo / repouso (ciclo)', 'Active / sleep (duty cycle)']], 'c'),
    fN('I', [v => v.m === 'c' ? 'Corrente de consumo' : 'Corrente ativa', v => v.m === 'c' ? 'Load current' : 'Active current'], 'A', 0.05, { e: -3 }),
    fN('Is', ['Corrente em repouso', 'Sleep current'], 'A', 50e-6, { show: v => v.m === 'd', e: -6 }),
    fN('D', ['Tempo ativo', 'Active time'], '%', 5, { show: v => v.m === 'd' }),
    fN('k', ['Capacidade aproveitável', 'Usable capacity'], '%', 80, { h: ['Desconta temperatura, corrente alta, envelhecimento e corte de tensão', 'Accounts for temperature, high current, ageing and cutoff voltage'] })],
  calc(v) {
    const I = v.m === 'c' ? v.I : v.I * v.D / 100 + v.Is * (1 - v.D / 100), h = v.cap / 1000 * v.k / 100 / I;
    return [R(['Corrente média', 'Average current'], I, 'A'), M(['Duração', 'Life'], h, 'h'), M(['Em dias', 'In days'], h / 24, tx(['dias', 'days'])), R(['Em meses', 'In months'], h / 24 / 30.44, tx(['meses', 'months'])), R(['Taxa de descarga', 'Discharge rate'], I / (v.cap / 1000), 'C')];
  },
  note: ['Duração = capacidade × fator aproveitável / corrente média. No ciclo, a média é Iativa·D + Irepouso·(1 − D). Baterias entregam menos que o nominal com corrente alta (acima de ~0,2 C) e no frio.', 'Life = capacity × usable factor / average current. In duty-cycle mode the average is Iactive·D + Isleep·(1 − D). Batteries deliver less than rated at high current (above ~0.2 C) and in the cold.'] });
T({ id: 't_adc', cat: 'tcir', gl: 't_adc', ab: 'ADC', pt: 'Conversor A/D e D/A', en: 'ADC & DAC', kw: 'adc dac lsb resolução resolution bits quantização',
  f: [fN('n', ['Resolução', 'Resolution'], 'bits', 10, { int: 1 }), fN('Vr', ['Tensão de referência', 'Reference voltage'], 'V', 5),
    fS('m', ['Converter', 'Convert'], [['v', 'Tensão → código', 'Voltage → code'], ['c', 'Código → tensão', 'Code → voltage']], 'v'),
    fN('V', ['Tensão de entrada', 'Input voltage'], 'V', 3.3, { show: v => v.m === 'v' }),
    fN('c', ['Código (decimal, 0x… ou 0b…)', 'Code (decimal, 0x… or 0b…)'], '', '512', { txt: 1, show: v => v.m === 'c' })],
  calc(v) {
    const n = Math.round(v.n); if (!(n >= 1 && n <= 32)) return [W('Use de 1 a 32 bits.', 'Use 1 to 32 bits.')];
    const N = Math.pow(2, n), lsb = v.Vr / N; let code;
    if (v.m === 'v') code = Math.max(0, Math.min(N - 1, Math.floor(v.V / lsb)));
    else { const s = String(v.c).trim().toLowerCase(); code = /^0x/.test(s) ? parseInt(s, 16) : /^0b/.test(s) ? parseInt(s.slice(2), 2) : parseInt(s, 10); if (!(code >= 0 && code < N)) return [W('Código fora da faixa.', 'Code out of range.')]; }
    const out = [M(['Tamanho do degrau (1 LSB)', 'Step size (1 LSB)'], lsb, 'V'), R(['Número de níveis', 'Number of levels'], N, '')];
    out.push(M(['Código', 'Code'], `${code} · 0x${code.toString(16).toUpperCase()}`, '', { t: 1 }), R(['Binário', 'Binary'], code.toString(2).padStart(n, '0').replace(/(?=(\d{4})+$)/g, ' ').trim(), '', { t: 1 }));
    out.push(M(['Tensão do código', 'Code voltage'], code * lsb, 'V'), R(['Erro de quantização máximo (1 LSB)', 'Maximum quantisation error (1 LSB)'], lsb, 'V'), R(['Fundo de escala (código máximo)', 'Full scale (top code)'], (N - 1) * lsb, 'V'), R(['SNR ideal (6,02·n + 1,76)', 'Ideal SNR (6.02·n + 1.76)'], 6.02 * n + 1.76, 'dB'));
    return out;
  },
  note: ['1 LSB = Vref/2ⁿ. Código = ⌊Vin/LSB⌋, limitado a 2ⁿ − 1. A tensão de um código é código × LSB; como o conversor arredonda para baixo, a leitura fica até 1 LSB abaixo da entrada (±½ LSB se somar meio degrau). A SNR ideal de um conversor de n bits com seno de fundo de escala é 6,02·n + 1,76 dB.', '1 LSB = Vref/2ⁿ. Code = ⌊Vin/LSB⌋, limited to 2ⁿ − 1. The voltage of a code is code × LSB; since the converter rounds down, the reading is up to 1 LSB below the input (±½ LSB if you add half a step). The ideal SNR of an n-bit converter with a full-scale sine is 6.02·n + 1.76 dB.'] });
T({ id: 't_ntc', cat: 'tcir', gl: 't_ntc', ab: 'NTC', pt: 'Termistor NTC', en: 'NTC thermistor', kw: 'ntc termistor thermistor beta temperatura',
  f: [fN('R25', ['Resistência a 25 °C', 'Resistance at 25 °C'], 'Ω', 10000), fN('B', ['Constante β (25/85 °C)', 'β constant (25/85 °C)'], 'K', 3950),
    fS('m', ['Converter', 'Convert'], [['t', 'Temperatura → resistência', 'Temperature → resistance'], ['r', 'Resistência → temperatura', 'Resistance → temperature']], 't'),
    fN('T', ['Temperatura', 'Temperature'], '°C', 50, { show: v => v.m === 't' }), fN('R', ['Resistência medida', 'Measured resistance'], 'Ω', 3600, { show: v => v.m === 'r' }),
    fN('Rf', ['Resistor fixo do divisor (opcional)', 'Divider fixed resistor (optional)'], 'Ω', 10000, { opt: 1, h: ['NTC entre a saída e a terra', 'NTC between the output and ground'] }),
    fN('Vcc', ['Alimentação do divisor', 'Divider supply'], 'V', 3.3, { show: v => v.Rf > 0 })],
  calc(v) {
    const T0 = 298.15; let Rt, Tk;
    if (v.m === 't') { Tk = v.T + 273.15; Rt = v.R25 * Math.exp(v.B * (1 / Tk - 1 / T0)); }
    else { Rt = v.R; Tk = 1 / (1 / T0 + Math.log(Rt / v.R25) / v.B); }
    const out = [M(['Resistência', 'Resistance'], Rt, 'Ω'), M(['Temperatura', 'Temperature'], Tk - 273.15, '°C'), R(['Temperatura em kelvin', 'Temperature in kelvin'], Tk, 'K'),
      R(['Coeficiente α nessa temperatura', 'α coefficient at this temperature'], -v.B / (Tk * Tk) * 100, '%/K')];
    if (v.Rf > 0) out.push(R(['Tensão no divisor', 'Divider voltage'], v.Vcc * Rt / (Rt + v.Rf), 'V'));
    return out;
  },
  note: ['Modelo β: R(T) = R25·e^(β·(1/T − 1/T25)), com T em kelvin e T25 = 298,15 K. Inverso: 1/T = 1/T25 + ln(R/R25)/β. Para precisão melhor que ~1 °C em faixa larga, use os coeficientes de Steinhart–Hart do fabricante.', 'β model: R(T) = R25·e^(β·(1/T − 1/T25)), with T in kelvin and T25 = 298.15 K. Inverse: 1/T = 1/T25 + ln(R/R25)/β. For better than ~1 °C over a wide range, use the maker’s Steinhart–Hart coefficients.'] });
T({ id: 't_coil', cat: 'tcir', gl: 't_coil', ab: 'Lar', pt: 'Bobina com núcleo de ar', en: 'Air-core coil', kw: 'indutor inductor bobina coil wheeler espiras turns',
  f: [fS('m', ['Calcular', 'Find'], [['L', 'Indutância', 'Inductance'], ['n', 'Número de espiras', 'Number of turns']], 'L'),
    fN('L', ['Indutância desejada', 'Desired inductance'], 'H', 1e-6, { show: v => v.m === 'n', e: -6 }), fN('n', ['Espiras', 'Turns'], '', 10, { show: v => v.m === 'L' }),
    fN('d', ['Diâmetro da forma', 'Former diameter'], 'mm', 10), fN('w', ['Diâmetro do fio (com esmalte)', 'Wire diameter (with enamel)'], 'mm', 0.8),
    fN('p', ['Passo entre espiras (0 = encostadas)', 'Turn pitch (0 = close-wound)'], 'mm', 0)],
  calc(v) {
    const D = v.d + v.w, p = v.p > v.w ? v.p : v.w; let n = v.n, L;
    if (v.m === 'n') { const Lu = v.L * 1e6, a = D * D, b = -1016 * Lu * p, c = -457.2 * Lu * D; n = (-b + Math.sqrt(b * b - 4 * a * c)) / (2 * a); }
    const l = n * p; L = D * D * n * n / (457.2 * D + 1016 * l) * 1e-6;
    const wl = n * PI * D / 1000, Ac = PI * Math.pow(v.w * 0.92 / 2, 2);
    const out = [];
    if (v.m === 'n') out.push(M(['Espiras', 'Turns'], n, '', { s: 3 }), R(['Espiras arredondadas', 'Rounded turns'], Math.round(n * 2) / 2, ''));
    out.push(M(['Indutância', 'Inductance'], L, 'H'), R(['Comprimento da bobina', 'Coil length'], l, 'mm'), R(['Diâmetro médio', 'Mean diameter'], D, 'mm'), R(['Relação comprimento/diâmetro', 'Length/diameter ratio'], l / D, ''),
      R(['Comprimento de fio', 'Wire length'], wl, 'm'), R(['Resistência CC aproximada', 'Approximate DC resistance'], 1.72e-8 * wl / (Ac * 1e-6), 'Ω'));
    if (l / D < 0.4) out.push(W('Bobina curta (comprimento < 0,4 × diâmetro): a fórmula de Wheeler perde precisão.', 'Short coil (length < 0.4 × diameter): Wheeler’s formula loses accuracy.'));
    return out;
  },
  note: ['Fórmula de Wheeler para solenoide de uma camada: L[µH] = D²·n²/(457,2·D + 1016·ℓ), com D (diâmetro médio, forma + fio) e ℓ (comprimento) em mm. Precisão de ~1 % para ℓ > 0,4·D. A resistência usa o cobre sem o esmalte (≈ 92 % do diâmetro).', 'Wheeler’s single-layer solenoid formula: L[µH] = D²·n²/(457.2·D + 1016·ℓ), with D (mean diameter, former + wire) and ℓ (length) in mm. About 1 % accurate for ℓ > 0.4·D. The resistance uses the bare copper (≈ 92 % of the diameter).'] });
const OZ_UM = 34.79;
T({ id: 't_trace', cat: 'tcir', gl: 't_pcb', ab: 'IPC', pt: 'Largura de trilha (IPC-2221)', en: 'PCB trace width (IPC-2221)', kw: 'trilha trace pcb largura width corrente current ipc',
  f: [fN('I', ['Corrente', 'Current'], 'A', 2), fN('dT', ['Elevação de temperatura', 'Temperature rise'], '°C', 10),
    fS('oz', ['Espessura do cobre', 'Copper thickness'], [['0.5', '½ oz (17,5 µm)', '½ oz (17.5 µm)'], ['1', '1 oz (35 µm)', '1 oz (35 µm)'], ['2', '2 oz (70 µm)', '2 oz (70 µm)'], ['3', '3 oz (105 µm)', '3 oz (105 µm)']], '1'),
    fN('len', ['Comprimento da trilha', 'Trace length'], 'mm', 50), fN('Ta', ['Temperatura ambiente', 'Ambient temperature'], '°C', 25)],
  calc(v) {
    const t_um = +v.oz * OZ_UM, t_mil = t_um / 25.4, out = [];
    for (const [k, lab] of [[0.048, ['Camada externa', 'External layer']], [0.024, ['Camada interna', 'Internal layer']]]) {
      const A = Math.pow(v.I / (k * Math.pow(v.dT, 0.44)), 1 / 0.725), w_mil = A / t_mil, w_mm = w_mil * 0.0254;
      out.push(H(lab), M(['Largura mínima', 'Minimum width'], w_mm, 'mm'), R(['Em mils', 'In mils'], w_mil, 'mil'), R(['Seção', 'Cross-section'], A, 'mil²'));
      if (k === 0.048) {
        const T = v.Ta + v.dT, Rr = 1.724e-8 * (1 + 0.00393 * (T - 20)) * (v.len / 1000) / (w_mm / 1000 * t_um * 1e-6);
        out.push(R(['Resistência (aquecida)', 'Resistance (at temperature)'], Rr, 'Ω'), R(['Queda de tensão', 'Voltage drop'], Rr * v.I, 'V'), R(['Potência dissipada', 'Power dissipated'], Rr * v.I * v.I, 'W'));
      }
    }
    if (v.I > 35 || v.dT > 100 || v.dT < 10) out.push(W('Fora da faixa em que a curva do IPC-2221 foi levantada (até 35 A, ΔT de 10 a 100 °C).', 'Outside the range the IPC-2221 curve was fitted for (up to 35 A, ΔT 10 to 100 °C).'));
    return out;
  },
  note: ['IPC-2221: I = k·ΔT^0,44·A^0,725, com A em mil² e k = 0,048 (externa) ou 0,024 (interna). Largura = A/espessura. 1 oz/ft² ≈ 34,8 µm. É uma regra conservadora; o IPC-2152 dá larguras menores para trilhas internas.', 'IPC-2221: I = k·ΔT^0.44·A^0.725, with A in mil² and k = 0.048 (external) or 0.024 (internal). Width = A/thickness. 1 oz/ft² ≈ 34.8 µm. It is a conservative rule; IPC-2152 gives narrower internal traces.'] });
T({ id: 't_micro', cat: 'tcir', gl: 't_ms', ab: 'Z₀', pt: 'Impedância de microfita e stripline', en: 'Microstrip & stripline impedance', kw: 'microstrip microfita stripline impedância impedance z0 rf pcb',
  f: [fS('t', ['Estrutura', 'Structure'], [['ms', 'Microfita (trilha externa)', 'Microstrip (outer trace)'], ['sl', 'Stripline simétrica (interna)', 'Symmetric stripline (inner)']], 'ms'),
    fS('m', ['Calcular', 'Find'], [['z', 'Impedância', 'Impedance'], ['w', 'Largura para uma impedância', 'Width for an impedance']], 'z'),
    fN('Z', ['Impedância desejada', 'Desired impedance'], 'Ω', 50, { show: v => v.m === 'w' }),
    fN('w', ['Largura da trilha', 'Trace width'], 'mm', 3, { show: v => v.m === 'z' }),
    fN('h', [v => v.t === 'ms' ? 'Espessura do dielétrico até o plano' : 'Distância entre os dois planos', v => v.t === 'ms' ? 'Dielectric height to the plane' : 'Plane-to-plane spacing'], 'mm', 1.6),
    fN('th', ['Espessura do cobre', 'Copper thickness'], 'µm', 35), fN('er', ['Constante dielétrica εr', 'Dielectric constant εr'], '', 4.4, { h: ['FR-4 ≈ 4,2–4,6', 'FR-4 ≈ 4.2–4.6'] })],
  calc(v) {
    const t = v.th / 1000;
    const z = w => v.t === 'ms' ? msZ(w, v.h, t, v.er) : [60 / Math.sqrt(v.er) * Math.log(1.9 * v.h / (0.8 * w + t)), v.er];
    let w = v.w; const out = [];
    if (v.m === 'w') {
      let lo = 1e-3, hi = 100;
      for (let i = 0; i < 80; i++) { const mid = Math.sqrt(lo * hi); if (z(mid)[0] > v.Z) lo = mid; else hi = mid; }
      w = Math.sqrt(lo * hi); out.push(M(['Largura', 'Width'], w, 'mm'), R(['Em mils', 'In mils'], w / 0.0254, 'mil'));
    }
    const [Z0, ee] = z(w);
    out.push(M(['Impedância característica', 'Characteristic impedance'], Z0, 'Ω'), R(['εr efetivo', 'Effective εr'], ee, ''), R(['Atraso de propagação', 'Propagation delay'], Math.sqrt(ee) / 0.299792458, 'ps/mm'), R(['Velocidade (fração de c)', 'Velocity (fraction of c)'], 1 / Math.sqrt(ee), ''));
    if (v.t === 'sl' && w / v.h > 0.35) out.push(W('Fórmula da stripline vale para largura < 0,35 × distância entre planos.', 'The stripline formula holds for width < 0.35 × plane spacing.'));
    return out;
  },
  note: ['Microfita: fórmulas de Hammerstad–Wheeler com correção de espessura (erro típico < 2 %). Stripline simétrica (IPC-2141): Z₀ = 60/√εr · ln(1,9·b/(0,8·w + t)), com b a distância entre os planos.', 'Microstrip: Hammerstad–Wheeler formulas with thickness correction (typical error < 2 %). Symmetric stripline (IPC-2141): Z₀ = 60/√εr · ln(1.9·b/(0.8·w + t)), with b the plane spacing.'] });
function msZ(w, h, t, er) {
  if (t > 0) { const dw = (t / PI) * (1 + Math.log(w / h <= 1 / (2 * PI) ? 4 * PI * w / t : 2 * h / t)); w = w + dw; }
  const u = w / h;
  let ee, Z;
  if (u <= 1) { ee = (er + 1) / 2 + (er - 1) / 2 * (Math.pow(1 + 12 / u, -0.5) + 0.04 * Math.pow(1 - u, 2)); Z = 60 / Math.sqrt(ee) * Math.log(8 / u + u / 4); }
  else { ee = (er + 1) / 2 + (er - 1) / 2 * Math.pow(1 + 12 / u, -0.5); Z = 120 * PI / (Math.sqrt(ee) * (u + 1.393 + 0.667 * Math.log(u + 1.444))); }
  return [Z, ee];
}
const MAT = { cu: ['Cobre', 'Copper', 0.017241, 0.00393], al: ['Alumínio', 'Aluminium', 0.028264, 0.00403] };
const awg2mm = n => 0.127 * Math.pow(92, (36 - n) / 39);
function parseAwg(s) { s = String(s).trim(); if (/^0+$/.test(s)) return 1 - s.length; const m = s.match(/^(\d)\/0$/); if (m) return 1 - +m[1]; return parseFloat(s.replace(',', '.')); }
const awgName = n => n <= 0 ? (1 - n) + '/0' : String(n);
T({ id: 't_vdrop', cat: 'tcir', gl: 't_wire', ab: 'ΔV', pt: 'Queda de tensão em cabos', en: 'Cable voltage drop', kw: 'queda tensão voltage drop cabo fio wire awg mm2 bitola',
  f: [fS('mat', ['Condutor', 'Conductor'], Object.keys(MAT).map(k => [k, MAT[k][0], MAT[k][1]]), 'cu'),
    fS('su', ['Bitola em', 'Size in'], [['mm2', 'mm²', 'mm²'], ['awg', 'AWG', 'AWG']], 'mm2'),
    fN('S', ['Seção', 'Cross-section'], 'mm²', 2.5, { show: v => v.su === 'mm2' }), fN('A', ['Bitola AWG', 'AWG size'], '', '14', { txt: 1, show: v => v.su === 'awg', h: ['Aceita 1/0, 2/0… ou 0, 00…', 'Accepts 1/0, 2/0… or 0, 00…'] }),
    fN('len', ['Comprimento (só ida)', 'Length (one way)'], 'm', 20), fN('I', ['Corrente', 'Current'], 'A', 10), fN('V', ['Tensão da fonte', 'Source voltage'], 'V', 127),
    fS('sys', ['Sistema', 'System'], [['2', 'CC ou monofásico (2 condutores)', 'DC or single-phase (2 conductors)'], ['3', 'Trifásico equilibrado', 'Balanced three-phase']], '2'),
    fN('T', ['Temperatura do condutor', 'Conductor temperature'], '°C', 20, { h: ['20 °C = frio; cabos de PVC a plena carga chegam a 70 °C', '20 °C = cold; PVC cables at full load reach 70 °C'] })],
  calc(v) {
    const [, , rho20, al] = MAT[v.mat];
    const S = v.su === 'mm2' ? v.S : PI * Math.pow(awg2mm(parseAwg(v.A)), 2) / 4;
    if (!(S > 0)) return [W('Bitola inválida.', 'Invalid size.')];
    const rho = rho20 * (1 + al * (v.T - 20)), Rc = rho * v.len / S, k = v.sys === '3' ? Math.sqrt(3) : 2, dV = k * Rc * v.I;
    return [R(['Seção', 'Cross-section'], S, 'mm²'), R(['Resistência de um condutor', 'Resistance of one conductor'], Rc, 'Ω'), M(['Queda de tensão', 'Voltage drop'], dV, 'V'), M(['Queda percentual', 'Percentage drop'], dV / v.V * 100, '%'),
      R(['Tensão na carga', 'Voltage at the load'], v.V - dV, 'V'), R(['Perda nos cabos', 'Cable loss'], (v.sys === '3' ? 3 : 2) * Rc * v.I * v.I, 'W')];
  },
  note: ['R = ρ·L/S, com ρ(T) = ρ20·(1 + α·(T − 20)). Queda = 2·R·I em CC e monofásico (ida e volta) e √3·R·I no trifásico. Considera só a resistência; em cabos grossos de CA a reatância aumenta a queda. A NBR 5410 limita a queda a 4 % nos circuitos terminais e, no total, a 5 % quando a energia já chega em baixa tensão (o caso das casas) ou 7 % com transformador próprio.', 'R = ρ·L/S, with ρ(T) = ρ20·(1 + α·(T − 20)). Drop = 2·R·I for DC and single-phase (out and back) and √3·R·I for three-phase. Resistance only; in thick AC cables the reactance adds to the drop. Typical limits are 3–5 %.'] });

/* ---------- converters ---------- */
T({ id: 't_db', cat: 'tcnv', gl: 't_db', ab: 'dB', pt: 'Conversor de decibéis', en: 'Decibel converter', kw: 'db dbm dbw dbv dbu dbuv decibel ganho potência',
  f: [fS('g', ['Grandeza', 'Quantity'], [['rel', 'Relativa (ganho)', 'Relative (gain)'], ['abs', 'Absoluta (nível)', 'Absolute (level)']], 'abs'),
    fS('ur', ['Entrada em', 'Input in'], [['db', 'dB', 'dB'], ['pr', 'Razão de potência', 'Power ratio'], ['vr', 'Razão de tensão', 'Voltage ratio']], 'db', { show: v => v.g === 'rel' }),
    fS('ua', ['Entrada em', 'Input in'], [['dbm', 'dBm', 'dBm'], ['dbw', 'dBW', 'dBW'], ['w', 'Watts', 'Watts'], ['vrms', 'Volts RMS', 'Volts RMS'], ['vpp', 'Volts pico a pico', 'Volts peak-to-peak'], ['dbv', 'dBV', 'dBV'], ['dbu', 'dBu', 'dBu'], ['dbuv', 'dBµV', 'dBµV']], 'dbm', { show: v => v.g === 'abs' }),
    fN('x', ['Valor', 'Value'], '', 0), fN('Z', ['Impedância', 'Impedance'], 'Ω', 50, { show: v => v.g === 'abs' })],
  calc(v) {
    const x = v.x;
    if (v.g === 'rel') {
      const dB = v.ur === 'db' ? x : v.ur === 'pr' ? 10 * Math.log10(x) : 20 * Math.log10(x);
      return [M('dB', dB, 'dB'), R(['Razão de potência', 'Power ratio'], Math.pow(10, dB / 10), '×', { s: 5 }), R(['Razão de tensão ou corrente', 'Voltage or current ratio'], Math.pow(10, dB / 20), '×', { s: 5 })];
    }
    const Z = v.Z; let P;
    switch (v.ua) {
      case 'dbm': P = 1e-3 * Math.pow(10, x / 10); break;
      case 'dbw': P = Math.pow(10, x / 10); break;
      case 'w': P = x; break;
      case 'vrms': P = x * x / Z; break;
      case 'vpp': P = Math.pow(x / (2 * Math.SQRT2), 2) / Z; break;
      case 'dbv': P = Math.pow(Math.pow(10, x / 20), 2) / Z; break;
      case 'dbu': P = Math.pow(0.7746 * Math.pow(10, x / 20), 2) / Z; break;
      case 'dbuv': P = Math.pow(1e-6 * Math.pow(10, x / 20), 2) / Z; break;
    }
    const Vr = Math.sqrt(P * Z);
    return [M('dBm', 10 * Math.log10(P / 1e-3), 'dBm'), R('dBW', 10 * Math.log10(P), 'dBW'), M(['Potência', 'Power'], P, 'W'), M(['Tensão RMS', 'RMS voltage'], Vr, 'V'), R(['Tensão de pico (seno)', 'Peak voltage (sine)'], Vr * Math.SQRT2, 'V'), R(['Tensão pico a pico (seno)', 'Peak-to-peak voltage (sine)'], Vr * 2 * Math.SQRT2, 'V'),
      R('dBV', 20 * Math.log10(Vr), 'dBV'), R(['dBu (0,775 V)', 'dBu (0.775 V)'], 20 * Math.log10(Vr / 0.7746), 'dBu'), R('dBµV', 20 * Math.log10(Vr / 1e-6), 'dBµV'), R(['Corrente', 'Current'], Vr / Z, 'A')];
  },
  note: ['Potência: dB = 10·log(P2/P1). Tensão: dB = 20·log(V2/V1). dBm é relativo a 1 mW; dBW a 1 W; dBV a 1 V; dBu a 0,775 V (1 mW em 600 Ω); dBµV a 1 µV. Tensão e potência se relacionam por P = V²/Z.', 'Power: dB = 10·log(P2/P1). Voltage: dB = 20·log(V2/V1). dBm is relative to 1 mW; dBW to 1 W; dBV to 1 V; dBu to 0.775 V (1 mW into 600 Ω); dBµV to 1 µV. Voltage and power relate by P = V²/Z.'] });
const WAVES = { sin: ['Senoidal', 'Sine', 1 / Math.SQRT2, 2 / PI, 2], sq: ['Quadrada simétrica', 'Symmetric square', 1, 1, 2], tri: ['Triangular ou dente de serra', 'Triangle or sawtooth', 1 / Math.sqrt(3), 0.5, 2],
  hw: ['Seno retificado em meia onda', 'Half-wave rectified sine', 0.5, 1 / PI, 1], fw: ['Seno retificado em onda completa', 'Full-wave rectified sine', 1 / Math.SQRT2, 2 / PI, 1], pwm: ['Pulsos (PWM, 0 a pico)', 'Pulses (PWM, 0 to peak)', null, null, 1] };
T({ id: 't_rms', cat: 'tcnv', gl: 't_rms', ab: 'RMS', pt: 'Conversor RMS, pico e média', en: 'RMS, peak & average converter', kw: 'rms pico peak média average fator de crista crest',
  f: [fS('w', ['Forma de onda', 'Waveform'], Object.keys(WAVES).map(k => [k, WAVES[k][0], WAVES[k][1]]), 'sin'),
    fN('D', ['Ciclo de trabalho', 'Duty cycle'], '%', 50, { show: v => v.w === 'pwm' }),
    fS('in', ['Valor informado', 'Given value'], [['pk', 'Pico', 'Peak'], ['pp', 'Pico a pico', 'Peak-to-peak'], ['rms', 'RMS', 'RMS'], ['avg', 'Média (retificada)', 'Average (rectified)']], 'rms'),
    fN('x', ['Valor', 'Value'], 'V', 127)],
  calc(v) {
    let [, , kr, ka, kp] = WAVES[v.w];
    if (v.w === 'pwm') { const D = v.D / 100; kr = Math.sqrt(D); ka = D; }
    const Vp = { pk: v.x, pp: v.x / kp, rms: v.x / kr, avg: v.x / ka }[v.in];
    return [M(['Pico', 'Peak'], Vp, 'V'), R(['Pico a pico', 'Peak-to-peak'], Vp * kp, 'V'), M('RMS', Vp * kr, 'V'), M(['Média (retificada)', 'Average (rectified)'], Vp * ka, 'V'),
      R(['Fator de crista (pico/RMS)', 'Crest factor (peak/RMS)'], 1 / kr, ''), R(['Fator de forma (RMS/média)', 'Form factor (RMS/average)'], kr / ka, '')];
  },
  note: ['Seno: RMS = pico/√2, média retificada = 2·pico/π. Quadrada: RMS = média = pico. Triangular: RMS = pico/√3, média = pico/2. Pulsos de 0 ao pico com ciclo D: RMS = pico·√D, média = pico·D. Multímetros comuns medem a média e multiplicam por 1,11; só acertam com seno.', 'Sine: RMS = peak/√2, rectified average = 2·peak/π. Square: RMS = average = peak. Triangle: RMS = peak/√3, average = peak/2. Pulses from 0 to peak with duty D: RMS = peak·√D, average = peak·D. Ordinary meters measure the average and multiply by 1.11; they are right only for a sine.'] });
const RANGES = { '4-20': [4, 20, 'mA'], '0-20': [0, 20, 'mA'], '0-10': [0, 10, 'V'], '0-5': [0, 5, 'V'], '1-5': [1, 5, 'V'], '0.5-4.5': [0.5, 4.5, 'V'], 'x': null };
T({ id: 't_range', cat: 'tcnv', gl: 't_rng', ab: '4–20', pt: 'Conversor de faixas (4–20 mA, 0–10 V)', en: 'Range converter (4–20 mA, 0–10 V)', kw: 'faixa range escala scale 4-20ma 0-10v sensor interpolação linear',
  f: [fS('pr', ['Faixa do sinal', 'Signal range'], Object.keys(RANGES).map(k => [k, RANGES[k] ? k.replace('.', lang === 'pt' ? ',' : '.') + ' ' + RANGES[k][2] : 'Personalizada', RANGES[k] ? k + ' ' + RANGES[k][2] : 'Custom']), '4-20'),
    fN('x1', ['Sinal mínimo', 'Signal minimum'], '', 4, { show: v => v.pr === 'x' }), fN('x2', ['Sinal máximo', 'Signal maximum'], '', 20, { show: v => v.pr === 'x' }),
    fN('y1', ['Grandeza no mínimo', 'Quantity at minimum'], '', 0), fN('y2', ['Grandeza no máximo', 'Quantity at maximum'], '', 100),
    fS('d', ['Converter', 'Convert'], [['xy', 'Sinal → grandeza', 'Signal → quantity'], ['yx', 'Grandeza → sinal', 'Quantity → signal']], 'xy'),
    fN('val', ['Valor', 'Value'], '', 12)],
  calc(v) {
    const r = RANGES[v.pr], x1 = r ? r[0] : v.x1, x2 = r ? r[1] : v.x2, u = r ? r[2] : '';
    if (x2 === x1 || v.y2 === v.y1) return [W('Faixa com início igual ao fim.', 'Range with equal start and end.')];
    const fr = v.d === 'xy' ? (v.val - x1) / (x2 - x1) : (v.val - v.y1) / (v.y2 - v.y1);
    const x = x1 + fr * (x2 - x1), y = v.y1 + fr * (v.y2 - v.y1);
    const out = [M(v.d === 'xy' ? ['Grandeza', 'Quantity'] : ['Sinal', 'Signal'], v.d === 'xy' ? y : x, v.d === 'xy' ? '' : u, { s: 5 }), R(['Porcentagem da faixa', 'Percentage of span'], fr * 100, '%'),
      R(['Inclinação', 'Slope'], (v.y2 - v.y1) / (x2 - x1), u ? '/' + u : '', { s: 5 })];
    if (fr < -0.0001 || fr > 1.0001) out.push(W(u === 'mA' && x1 === 4 && x < 3.8 ? 'Abaixo de 3,8 mA costuma indicar fio partido ou sensor em falha (NAMUR NE43).' : 'Valor fora da faixa.', u === 'mA' && x1 === 4 && x < 3.8 ? 'Below 3.8 mA usually means a broken wire or a failed sensor (NAMUR NE43).' : 'Value out of range.'));
    return out;
  },
  note: ['Interpolação linear: y = y1 + (x − x1)·(y2 − y1)/(x2 − x1). No laço 4–20 mA, 4 mA é o zero vivo: abaixo disso o laço está aberto ou em falha.', 'Linear interpolation: y = y1 + (x − x1)·(y2 − y1)/(x2 − x1). In a 4–20 mA loop, 4 mA is the live zero: below it the loop is open or faulty.'] });
T({ id: 't_freq', cat: 'tcnv', gl: 't_freq', ab: 'λ', pt: 'Frequência, período e comprimento de onda', en: 'Frequency, period & wavelength', kw: 'frequencia frequency periodo period comprimento de onda wavelength antena antenna dipolo',
  f: [fS('in', ['Informar', 'Enter'], [['f', 'Frequência', 'Frequency'], ['T', 'Período', 'Period'], ['l', 'Comprimento de onda', 'Wavelength']], 'f'),
    fN('f', ['Frequência', 'Frequency'], 'Hz', 100e6, { show: v => v.in === 'f', e: 6 }), fN('T', ['Período', 'Period'], 's', 1e-3, { show: v => v.in === 'T', e: -3 }),
    fN('l', ['Comprimento de onda', 'Wavelength'], 'm', 3, { show: v => v.in === 'l' }),
    fN('vf', ['Fator de velocidade', 'Velocity factor'], '', 1, { h: ['1 no ar; coaxial PE ≈ 0,66; espuma ≈ 0,8', '1 in air; PE coax ≈ 0.66; foam ≈ 0.8'] })],
  calc(v) {
    const c = 299792458 * v.vf, f = v.in === 'f' ? v.f : v.in === 'T' ? 1 / v.T : c / v.l, l = c / f;
    return [M(['Frequência', 'Frequency'], f, 'Hz'), M(['Período', 'Period'], 1 / f, 's'), R(['Frequência angular ω', 'Angular frequency ω'], 2 * PI * f, 'rad/s'), M(['Comprimento de onda λ', 'Wavelength λ'], l, 'm'),
      R('λ/2', l / 2, 'm'), R('λ/4', l / 4, 'm'), R(['Dipolo de meia onda prático (0,95·λ/2)', 'Practical half-wave dipole (0.95·λ/2)'], 0.95 * l / 2, 'm')];
  },
  note: ['f = 1/T e λ = v/f, com v = c·VF (c = 299 792 458 m/s). Antenas reais ficam ~5 % mais curtas que λ/2 por causa do efeito de ponta.', 'f = 1/T and λ = v/f, with v = c·VF (c = 299 792 458 m/s). Real antennas are ~5 % shorter than λ/2 because of the end effect.'] });
T({ id: 't_num', cat: 'tcnv', gl: 't_num', ab: '0x', pt: 'Conversor de bases numéricas', en: 'Number base converter', kw: 'hexadecimal binário binary octal decimal complemento de dois two complement',
  f: [fS('b', ['Base do valor', 'Base of the value'], [['10', 'Decimal', 'Decimal'], ['16', 'Hexadecimal', 'Hexadecimal'], ['2', 'Binário', 'Binary'], ['8', 'Octal', 'Octal']], '10'),
    fN('x', ['Valor', 'Value'], '', '255', { txt: 1 }), fS('bits', ['Largura', 'Width'], [['8', '8 bits', '8 bits'], ['16', '16 bits', '16 bits'], ['32', '32 bits', '32 bits'], ['64', '64 bits', '64 bits']], '16')],
  calc(v) {
    let s = String(v.x || '').trim().replace(/[\s_]/g, '').toLowerCase(), neg = false;
    if (s.startsWith('-')) { neg = true; s = s.slice(1); }
    s = s.replace(/^(0x|0b|0o)/, '');
    const b = +v.b, dig = '0123456789abcdef'.slice(0, b);
    if (!s || [...s].some(c => !dig.includes(c))) return [W('Valor inválido para essa base.', 'Invalid value for this base.')];
    let n = 0n; for (const c of s) n = n * BigInt(b) + BigInt(dig.indexOf(c));
    const bits = BigInt(v.bits), mod = 1n << bits;
    if (neg) n = -n;
    const u = ((n % mod) + mod) % mod, sg = u >= mod >> 1n ? u - mod : u;
    const grp = (str, k) => str.replace(new RegExp(`(?=(\\w{${k}})+$)`, 'g'), ' ').trim();
    const out = [M(['Decimal (sem sinal)', 'Decimal (unsigned)'], u.toString(), '', { t: 1 }), R(['Decimal (com sinal, complemento de 2)', 'Decimal (signed, two’s complement)'], sg.toString(), '', { t: 1 }),
      M('Hexadecimal', '0x' + grp(u.toString(16).toUpperCase().padStart(Number(bits) / 4, '0'), 4), '', { t: 1 }), M(['Binário', 'Binary'], grp(u.toString(2).padStart(Number(bits), '0'), 4), '', { t: 1 }), R('Octal', '0o' + u.toString(8), '', { t: 1 })];
    if (n >= mod || n < -(mod >> 1n)) out.push(W('O valor não cabe nessa largura; foi truncado.', 'The value does not fit this width; it was truncated.'));
    if (u >= 32n && u < 127n) out.push(R(['Caractere ASCII', 'ASCII character'], '“' + String.fromCharCode(Number(u)) + '”', '', { t: 1 }));
    return out;
  },
  note: ['Números negativos usam complemento de dois: na largura de n bits, −x vira 2ⁿ − x. Aceita os prefixos 0x, 0b e 0o.', 'Negative numbers use two’s complement: in an n-bit width, −x becomes 2ⁿ − x. Accepts the 0x, 0b and 0o prefixes.'] });
T({ id: 't_awg', cat: 'tcnv', gl: 't_wire', ab: 'AWG', pt: 'Conversor de bitolas AWG ↔ mm²', en: 'Wire gauge AWG ↔ mm²', kw: 'awg mm2 bitola gauge fio wire diâmetro',
  f: [fS('in', ['Informar', 'Enter'], [['awg', 'AWG', 'AWG'], ['d', 'Diâmetro (mm)', 'Diameter (mm)'], ['s', 'Seção (mm²)', 'Cross-section (mm²)']], 'awg'),
    fN('a', ['AWG', 'AWG'], '', '18', { txt: 1, show: v => v.in === 'awg' }), fN('d', ['Diâmetro', 'Diameter'], 'mm', 1, { show: v => v.in === 'd' }), fN('s', ['Seção', 'Cross-section'], 'mm²', 1.5, { show: v => v.in === 's' })],
  calc(v) {
    let d = v.in === 'awg' ? awg2mm(parseAwg(v.a)) : v.in === 'd' ? v.d : Math.sqrt(4 * v.s / PI);
    if (!(d > 0)) return [W('Valor inválido.', 'Invalid value.')];
    const S = PI * d * d / 4, n = 36 - 39 * Math.log(d / 0.127) / Math.log(92), na = Math.round(n);
    const MET = [0.5, 0.75, 1, 1.5, 2.5, 4, 6, 10, 16, 25, 35, 50, 70, 95, 120, 150, 185, 240, 300];
    const mUp = MET.find(x => x >= S * 0.98);
    return [M(['Diâmetro', 'Diameter'], d, 'mm'), M(['Seção', 'Cross-section'], S, 'mm²'), M('AWG', v.in === 'awg' ? awgName(parseAwg(v.a)) : `${awgName(na)} (${num(n, 3)})`, '', { t: 1 }),
      R(['Em polegadas', 'In inches'], d / 25.4, 'in'), R(['Mils circulares', 'Circular mils'], Math.pow(d / 0.0254, 2), 'cmil'),
      R(['Resistência do cobre (20 °C)', 'Copper resistance (20 °C)'], 17.241 / S, 'Ω/km'), R(['Resistência do alumínio (20 °C)', 'Aluminium resistance (20 °C)'], 28.264 / S, 'Ω/km'),
      R(['Seção métrica comercial igual ou acima', 'Commercial metric size at or above'], mUp ? dec(String(mUp)) + ' mm²' : '—', '', { t: 1 }),
      { tbl: { cap: ['Tabela AWG', 'AWG table'], h: [['AWG', 'AWG'], ['mm', 'mm'], ['mm²', 'mm²'], ['Ω/km Cu', 'Ω/km Cu']], rows: [-3, -2, -1, 0, ...Array.from({ length: 40 }, (_, i) => i + 1)].map(k => [awgName(k), num(awg2mm(k), 3), num(PI * Math.pow(awg2mm(k), 2) / 4, 3), num(17.241 / (PI * Math.pow(awg2mm(k), 2) / 4), 3)]), coll: 1 } }];
  },
  note: ['AWG: d = 0,127 mm × 92^((36 − n)/39). Cada 6 números a menos dobram o diâmetro; cada 3, dobram a seção. 0000 = 4/0 = −3.', 'AWG: d = 0.127 mm × 92^((36 − n)/39). Every 6 gauges down doubles the diameter; every 3, doubles the cross-section. 0000 = 4/0 = −3.'] });
const UNITS = {
  temp: [['Temperatura', 'Temperature'], [['C', '°C'], ['F', '°F'], ['K', 'K'], ['R', '°R']]],
  len: [['Comprimento', 'Length'], [['mm', 'mm', 1e-3], ['cm', 'cm', 1e-2], ['m', 'm', 1], ['km', 'km', 1e3], ['um', 'µm', 1e-6], ['in', 'in', 0.0254], ['mil', 'mil', 2.54e-5], ['ft', 'ft', 0.3048], ['yd', 'yd', 0.9144], ['mi', 'mi', 1609.344]]],
  pow: [['Potência', 'Power'], [['W', 'W', 1], ['kW', 'kW', 1e3], ['hp', 'hp (mecânico)', 745.69987], ['cv', 'cv', 735.49875], ['btuh', 'BTU/h', 0.29307107], ['kcalh', 'kcal/h', 1.163]]],
  en: [['Energia', 'Energy'], [['J', 'J', 1], ['Wh', 'Wh', 3600], ['kWh', 'kWh', 3.6e6], ['cal', 'cal', 4.184], ['kcal', 'kcal', 4184], ['eV', 'eV', 1.602176634e-19], ['btu', 'BTU', 1055.05585]]],
  area: [['Área', 'Area'], [['mm2', 'mm²', 1e-6], ['cm2', 'cm²', 1e-4], ['m2', 'm²', 1], ['in2', 'in²', 6.4516e-4], ['cmil', 'cmil', 5.067075e-10]]],
  mag: [['Campo magnético', 'Magnetic field'], [['T', 'T', 1], ['mT', 'mT', 1e-3], ['G', 'G (gauss)', 1e-4], ['Am', 'A/m (no ar)', 4e-7 * PI], ['Oe', 'Oe (no ar)', 1e-4]]],
};
T({ id: 't_unit', cat: 'tcnv', gl: 't_unit', ab: '°C↔°F', pt: 'Conversor de unidades', en: 'Unit converter', kw: 'unidades units temperatura comprimento potência energia polegada inch hp btu gauss',
  f: [fS('g', ['Grandeza', 'Quantity'], Object.keys(UNITS).map(k => [k, UNITS[k][0][0], UNITS[k][0][1]]), 'temp'),
    fS('u', ['Unidade', 'Unit'], v => UNITS[v.g][1].map(x => [x[0], x[1], x[1]]), 'C'), fN('x', ['Valor', 'Value'], '', 25)],
  calc(v) {
    const g = UNITS[v.g], us = g[1];
    if (!us.some(x => x[0] === v.u)) return [];
    if (v.g === 'temp') {
      const K = { C: v.x + 273.15, F: (v.x - 32) * 5 / 9 + 273.15, K: v.x, R: v.x * 5 / 9 }[v.u];
      if (K < 0) return [W('Abaixo do zero absoluto.', 'Below absolute zero.')];
      return [M('°C', K - 273.15, '°C', { s: 6 }), M('°F', (K - 273.15) * 9 / 5 + 32, '°F', { s: 6 }), R('K', K, 'K', { s: 6 }), R(['°R (Rankine)', '°R (Rankine)'], K * 9 / 5, '°R', { s: 6 })];
    }
    const base = v.x * us.find(x => x[0] === v.u)[2];
    return us.map(x => (x[0] === v.u ? M : R)(x[1], base / x[2], '', { s: 6 }));
  },
  note: ['Converte pela unidade base do SI. Em A/m e Oe, a conversão para tesla vale no ar (B = µ₀·H).', 'Converts through the SI base unit. For A/m and Oe, the conversion to tesla holds in air (B = µ₀·H).'] });

// ------------------------------------------------------------------ rendering
const CHIP = { 'Ω': [0, 3, 6], F: [-3, -6, -9, -12], H: [0, -3, -6, -9], A: [0, -3, -6], Hz: [0, 3, 6, 9], s: [0, -3, -6, -9] };
let ctx = null;   // { def, host, st, api }
function lbl(f, v) { const l = f.l; if (Array.isArray(l) && typeof l[0] === 'function') return l[lang === 'pt' ? 0 : 1](v); return tx(l); }
function stateOf(def) {
  const st = LS.get('tl_' + def.id, {});
  for (const f of def.f) if (!(f.k in st)) st[f.k] = { v: f.d === undefined ? null : f.d };
  return st;
}
function values(def, st) {
  const v = {};
  for (const f of def.f) {
    const x = st[f.k].v;
    if (f.sel || f.txt) v[f.k] = x == null ? '' : String(x);
    else v[f.k] = x == null || x === '' ? (f.opt ? null : NaN) : +x;
  }
  for (const f of def.f) if (f.sel && typeof f.sel === 'function') { const o = f.sel(v); if (!o.some(x => x[0] === v[f.k])) { v[f.k] = o[0][0]; st[f.k].v = o[0][0]; } }
  return v;
}
function chipE(f, st) { const o = CHIP[f.u]; if (!o) return null; const e = st[f.k].e; if (o.includes(e)) return e; if (o.includes(f.e)) return f.e; const x = Math.abs(+st[f.k].v || 0); if (!x) return o.includes(0) ? 0 : o[0]; const down = o.slice().sort((a, b) => b - a); return down.find(e2 => x / Math.pow(10, e2) >= 1 - 1e-9) ?? down[down.length - 1]; }
function showVal(f, st) {
  const x = st[f.k].v;
  if (x == null || x === '') return '';
  if (f.sel || f.txt) return String(x);
  const e = chipE(f, st), k = e == null ? 1 : Math.pow(10, -e);
  return dec(String(+(+x * k).toPrecision(7)));
}
function fieldHtml(f, v, st) {
  const h = f.h ? `<small>${esc(tx(f.h))}</small>` : '';
  let ctl;
  if (f.sel) {
    const opts = typeof f.sel === 'function' ? f.sel(v) : f.sel;
    ctl = `<select class="inp" data-f="${f.k}">${opts.map(o => `<option value="${esc(o[0])}"${String(o[0]) === String(v[f.k]) ? ' selected' : ''}>${esc(tx([o[1], o[2]]))}</option>`).join('')}</select>`;
  } else {
    ctl = `<input class="inp" data-f="${f.k}" value="${esc(showVal(f, st))}" inputmode="${f.txt ? 'text' : 'decimal'}" enterkeyhint="done" autocomplete="off" autocapitalize="off" spellcheck="false"${f.opt ? ` placeholder="—"` : ''}>`;
  }
  const e = !f.sel && !f.txt ? chipE(f, st) : null;
  const uh = e != null ? `<span class="u up"><button type="button" class="pfx" data-pf="${f.k}">${esc(PRE[e] + f.u)}</button></span>` : f.u ? `<span class="u">${esc(f.u)}</span>` : '';
  const wide = f.wide || (f.sel && lbl(f, v).length > 26);
  return `<div class="it${wide ? ' wide' : ''}"><div class="lb">${esc(lbl(f, v))}${h}</div><div class="vv">${ctl}${uh}</div></div>`;
}
function resHtml(rows) {
  let h = '';
  for (const r of rows) {
    if (!r) continue;
    if (r.hd) { h += `<div class="sub">${esc(tx(r.hd))}</div>`; continue; }
    if (r.w) { h += `<div class="it tw"><span class="badge warn">!</span><div class="lb">${esc(tx(r.w))}</div></div>`; continue; }
    if (r.ok) { h += `<div class="it tw"><span class="badge ok">✓</span><div class="lb">${esc(tx(r.ok))}</div></div>`; continue; }
    if (r.tbl) { h += tblHtml(r.tbl); continue; }
    let vv, uu;
    if (r.t || typeof r.v === 'string') { vv = String(r.v); uu = r.u; }
    else[vv, uu] = engp(r.v, r.u, r.s);
    const hint = r.h ? `<small>${esc(r.h)}</small>` : '';
    h += `<div class="it${r.m ? ' res' : ''} tap" data-copy="${esc(vv + (uu ? ' ' + uu : ''))}"><div class="lb">${esc(tx(r.l))}${hint}</div><div class="vv"><span class="v">${esc(vv)}</span>${uu ? `<span class="u">${esc(uu)}</span>` : ''}</div></div>`;
  }
  return h;
}
function tblHtml(t) {
  const body = `<div class="tblw"><table class="t tt"><thead><tr>${t.h.map(c => `<th>${esc(tx(c))}</th>`).join('')}</tr></thead><tbody>${t.rows.map(r => `<tr>${r.map(c => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  return (t.cap ? `<div class="sub">${esc(tx(t.cap))}</div>` : '') + body;
}
function renderForm(def, host) {
  const st = stateOf(def), v = values(def, st);
  const fs = def.f.filter(f => !f.show || f.show(v));
  host.innerHTML = `<div class="sec ins"><div class="cap">${esc(tx(['Entradas', 'Inputs']))}</div>${fs.map(f => fieldHtml(f, v, st)).join('')}</div>
    <div class="sec" id="tres"><div class="cap">${esc(tx(['Resultados', 'Results']))}</div><div id="trows"></div></div>
    ${def.note ? `<div class="sec"><div class="cap">${esc(tx(['Como é calculado', 'How it is calculated']))}</div><div class="note">${(window.MathText ? MathText.sup : String)(esc(tx(def.note)))}</div></div>` : ''}`;
  const recalc = () => {
    const v2 = values(def, st);
    let rows;
    try {
      const need = def.f.filter(f => (!f.show || f.show(v2)) && !f.sel && !f.txt && !f.opt);
      rows = need.some(f => !isFinite(v2[f.k])) ? [W('Preencha todos os campos com números válidos.', 'Fill every field with a valid number.')] : def.calc(v2);
    } catch (e) { rows = [W('Não foi possível calcular com esses valores.', 'Could not calculate with these values.')]; }
    host.querySelector('#trows').innerHTML = resHtml(rows || []);
  };
  const save = () => LS.set('tl_' + def.id, st);
  host.querySelectorAll('[data-f]').forEach(el => {
    const f = def.f.find(x => x.k === el.dataset.f);
    if (el.tagName === 'SELECT') { el.onchange = () => { st[f.k].v = el.value; save(); const y = window.scrollY; renderForm(def, host); window.scrollTo(0, y); }; return; }
    const commit = (final) => {
      const s = el.value.trim();
      if (f.txt) { st[f.k].v = s; save(); recalc(); return; }
      if (!s) { st[f.k].v = f.opt ? null : ''; el.classList.remove('bad'); save(); recalc(); if (final && f.show) rerenderIfDeps(); return; }
      const p = read(s);
      if (p.err) { el.classList.add('bad'); if (final) { NUM.notice(p.err); el.classList.remove('bad'); el.value = showVal(f, st); } return; }
      el.classList.remove('bad');
      const e = chipE(f, st);
      const put = x => { st[f.k].v = p.abs || p.cell || e == null ? x : +(x * Math.pow(10, e)).toPrecision(15); if (f.int) st[f.k].v = Math.round(st[f.k].v); };
      put(p.v); save(); recalc();
      if (final) {
        el.value = showVal(f, st); rerenderIfDeps();
        if (p.alt !== undefined) { const a = say(p, p.v), b = say(p, p.alt); NUM.notice(NUM.t.read(s, a), NUM.t.use(b), () => { if (!host.isConnected) return; put(p.alt); save(); renderForm(def, host); }); }
      }
    };
    // the number as typed; with a suffix or a unit, already in the field's own unit
    const read = x => { const p = NUM.parse(x, { unit: f.u }); if (p.abs) { const k = Math.pow(10, -NUM.siOf(f.u).exp); p.v = +(p.v * k).toPrecision(15); if (p.alt !== undefined) p.alt = +(p.alt * k).toPrecision(15); } return p; };
    const say = (p, x) => { const e = chipE(f, st); const k = p.abs || p.cell || e == null ? 1 : Math.pow(10, e); return NUM.nice(x * k, f.u, p.alt !== undefined ? Math.min(Math.abs(p.v), Math.abs(p.alt)) * k : 0); };
    if (!f.txt) el.numPreview = x => { const p = read(x); return p.empty ? null : p.err ? { t: p.err, bad: 1 } : { t: '= ' + say(p, p.v) + (p.alt !== undefined ? NUM.t.or + say(p, p.alt) : '') }; };
    el.oninput = () => commit(false);
    el.onchange = () => commit(true);
    el.onkeydown = ev => { if (ev.key === 'Enter') el.blur(); };
  });
  // fields whose visibility depends on a numeric field (e.g. NTC divider) re-render on change
  function rerenderIfDeps() { const v2 = values(def, st); const vis = def.f.filter(f => !f.show || f.show(v2)).map(f => f.k).join(); if (vis !== fs.map(f => f.k).join()) { const y = window.scrollY; renderForm(def, host); window.scrollTo(0, y); } }
  host.querySelectorAll('[data-pf]').forEach(b => b.onclick = () => {
    const f = def.f.find(x => x.k === b.dataset.pf), o = CHIP[f.u], e = chipE(f, st);
    st[f.k].e = o[(o.indexOf(e) + 1) % o.length]; save();
    b.textContent = PRE[st[f.k].e] + f.u;
    const inp = host.querySelector(`input[data-f="${f.k}"]`); if (inp) inp.value = showVal(f, st);
  });
  recalc();
}

// ------------------------------------------------------------------ colour code tools
const BAND_ROLE = {
  3: ['d', 'd', 'm'], 4: ['d', 'd', 'm', 't'], 5: ['d', 'd', 'd', 'm', 't'], 6: ['d', 'd', 'd', 'm', 't', 'c'],
};
function allowed(role, ind) {
  if (role === 'd') return COL.filter(c => c[4] !== null);
  if (role === 'm') return COL.filter(c => c[5] !== null && (ind ? c[5] <= 4 : true));
  if (role === 't') return COL.filter(c => ind ? LTOL[c[0]] != null : c[6] !== null && c[0] !== 'bk');
  return COL.filter(c => c[7] !== null);
}
function resistorSvg(bands, ind) {
  const n = bands.length, body = ind ? '#5DA9A0' : '#D9BF8C', x0 = 60, w = 180;
  const gap = w / (n + 2);
  let b = '';
  bands.forEach((k, i) => {
    const c = colBy(k); let x = x0 + gap * (i + 0.8);
    if (i === n - 1 && n >= 4) x = x0 + w - gap * 1.25;
    if (n === 6 && i === n - 2) x = x0 + w - gap * 2.15;
    b += `<rect x="${x}" y="14" width="${gap * 0.55}" height="52" fill="${c[3] === 'transparent' ? body : c[3]}" stroke="${c[0] === 'wh' || c[0] === 'no' ? '#999' : 'none'}" stroke-dasharray="${c[0] === 'no' ? '3 3' : ''}"/>`;
  });
  return `<svg class="rsvg" viewBox="0 0 300 80"><line x1="0" y1="40" x2="300" y2="40" stroke="#8a8a8a" stroke-width="4"/><rect x="${x0}" y="10" width="${w}" height="60" rx="22" fill="${body}" stroke="rgba(0,0,0,.25)"/>${b}</svg>`;
}
function renderColor(def, host, ind) {
  const key = 'tl_' + def.id;
  const st = LS.get(key, { mode: 'dec', n: 4, b: ['ye', 'vt', 'rd', 'gd', 'bn', 'bn'], v: ind ? 10e-6 : 4700, tol: '5' });
  const save = () => LS.set(key, st);
  const unit = ind ? 'H' : 'Ω';
  const draw = () => {
    const ns = ind ? [4] : [3, 4, 5, 6];
    let h = `<div class="seg tseg" data-n="mode"><button data-v="dec" class="${st.mode === 'dec' ? 'on' : ''}">${esc(tx(['Cores → valor', 'Colours → value']))}</button><button data-v="enc" class="${st.mode === 'enc' ? 'on' : ''}">${esc(tx(['Valor → cores', 'Value → colours']))}</button></div>`;
    if (st.mode === 'dec') {
      if (!ns.includes(st.n)) st.n = ns[0];
      const roles = BAND_ROLE[st.n];
      const bands = roles.map((r, i) => { const ok = allowed(r, ind).some(c => c[0] === st.b[i]); return ok ? st.b[i] : allowed(r, ind)[r === 't' ? allowed(r, ind).length - 3 : 1][0]; });
      bands.forEach((k, i) => st.b[i] = k);
      const res = decodeBands(bands, roles, ind);
      h += `<div class="sec tcolor">${resistorSvg(bands, ind)}`;
      if (!ind) h += `<div class="seg tseg sm" data-n="n">${ns.map(n => `<button data-v="${n}" class="${n === st.n ? 'on' : ''}">${n} ${esc(tx(['faixas', 'bands']))}</button>`).join('')}</div>`;
      roles.forEach((r, i) => {
        const nm = { d: tx(['Algarismo', 'Digit']), m: tx(['Multiplicador', 'Multiplier']), t: tx(['Tolerância', 'Tolerance']), c: tx(['Coef. de temperatura', 'Temp. coefficient']) }[r];
        h += `<div class="bandrow"><div class="bl">${i + 1}ª · ${esc(nm)}</div><div class="sw">${allowed(r, ind).map(c => `<button class="swc${c[0] === bands[i] ? ' on' : ''}" data-i="${i}" data-c="${c[0]}" style="background:${c[3] === 'transparent' ? 'var(--card)' : c[3]}" title="${esc(tx([c[1], c[2]]))}">${c[0] === 'no' ? '∅' : ''}</button>`).join('')}</div><div class="bc">${esc(tx([colBy(bands[i])[1], colBy(bands[i])[2]]))}</div></div>`;
      });
      h += `</div><div class="sec"><div class="cap">${esc(tx(['Resultado', 'Result']))}</div>${resHtml(res)}</div>`;
    } else {
      h += `<div class="sec ins"><div class="cap">${esc(tx(['Entradas', 'Inputs']))}</div>
        <div class="it"><div class="lb">${esc(ind ? tx(['Indutância', 'Inductance']) : tx(['Resistência', 'Resistance']))}<small>${esc(tx(['Aceita sufixos: 4k7, 10u…', 'Accepts suffixes: 4k7, 10u…']))}</small></div><div class="vv"><input class="inp" id="cv" inputmode="decimal" value="${esc(dec(String(+(st.v / (ind ? 1e-6 : 1)).toPrecision(6))))}"><span class="u">${ind ? 'µH' : 'Ω'}</span></div></div>
        <div class="it"><div class="lb">${esc(tx(['Tolerância', 'Tolerance']))}</div><div class="vv"><select class="inp" id="ct">${(ind ? ['1', '2', '3', '4', '5', '10', '20'] : ['1', '2', '5', '10', '0.5', '0.25', '0.1', '0.05']).map(t => `<option value="${t}"${t === st.tol ? ' selected' : ''}>±${dec(t)} %</option>`).join('')}</select></div></div></div>
        <div id="cres"></div>`;
    }
    host.innerHTML = h + `<div class="sec"><div class="cap">${esc(tx(['Como ler', 'How to read']))}</div><div class="note">${esc(tx(ind ? ['As duas primeiras faixas são algarismos, a terceira é o multiplicador e o resultado sai em µH; a quarta é a tolerância. Dourado como multiplicador vale ×0,1 e prateado ×0,01. Tolerância: marrom ±1 %, vermelho ±2 %, laranja ±3 %, amarelo ±4 %, dourado ±5 %, prateado ±10 %, preto ou sem faixa ±20 %. Alguns indutores militares têm uma faixa prateada larga antes das demais, que só identifica o tipo.', 'The first two bands are digits, the third is the multiplier and the result is in µH; the fourth is the tolerance. Gold as a multiplier means ×0.1 and silver ×0.01. Tolerance: brown ±1 %, red ±2 %, orange ±3 %, yellow ±4 %, gold ±5 %, silver ±10 %, black or no band ±20 %. Some military inductors have a wide silver band before the others, which only marks the type.'] : ['Leia a partir da faixa mais perto da ponta; a de tolerância costuma ser mais afastada. 4 faixas: 2 algarismos, multiplicador e tolerância. 5 faixas: 3 algarismos, multiplicador e tolerância. 6 faixas: igual a 5, mais o coeficiente de temperatura. Com 3 faixas, a tolerância é ±20 %.', 'Read from the band nearest an end; the tolerance band is usually set apart. 4 bands: 2 digits, multiplier and tolerance. 5 bands: 3 digits, multiplier and tolerance. 6 bands: as 5, plus the temperature coefficient. With 3 bands, the tolerance is ±20 %.']))}</div></div>`;
    host.querySelectorAll('.seg button').forEach(b => b.onclick = () => { const n = b.parentElement.dataset.n; st[n] = n === 'n' ? +b.dataset.v : b.dataset.v; save(); draw(); });
    host.querySelectorAll('.swc').forEach(b => b.onclick = () => { st.b[+b.dataset.i] = b.dataset.c; save(); draw(); });
    if (st.mode === 'enc') {
      const cv = host.querySelector('#cv'), ct = host.querySelector('#ct');
      const upd = () => { const p = NUM.parse(cv.value, { unit: ind ? 'µH' : 'Ω' }), n = p.v; if (n > 0) { st.v = p.abs ? n : n * (ind ? 1e-6 : 1); cv.classList.remove('bad'); } else cv.classList.add('bad'); st.tol = ct.value; save(); host.querySelector('#cres').innerHTML = encodeHtml(st.v, st.tol, ind); bindCopy(host); };
      cv.oninput = upd; ct.onchange = upd; upd();
    }
    bindCopy(host);
  };
  draw();
  void unit;
}
function decodeBands(bands, roles, ind) {
  let d = '', m = 0, tol = 20, tc = null;
  roles.forEach((r, i) => { const c = colBy(bands[i]); if (r === 'd') d += c[4]; else if (r === 'm') m = c[5]; else if (r === 't') tol = tolOf(c, ind); else tc = c[7]; });
  if (roles.length === 3) tol = 20;
  let v = +d * Math.pow(10, m);
  if (ind) v *= 1e-6;
  v = +v.toPrecision(6);
  const u = ind ? 'H' : 'Ω', out = [M(ind ? ['Indutância', 'Inductance'] : ['Resistência', 'Resistance'], v, u, { s: 5 }), M(['Tolerância', 'Tolerance'], '±' + dec(String(tol)) + ' %', '', { t: 1 }),
    R(['Faixa de valores', 'Value range'], `${eng(v * (1 - tol / 100), u)} … ${eng(v * (1 + tol / 100), u)}`, '', { t: 1 })];
  if (tc != null) out.push(R(['Coeficiente de temperatura', 'Temperature coefficient'], tc, 'ppm/K'));
  if (!ind) { const s = inSeries(v); out.push(R(['Pertence às séries', 'Belongs to series'], s.length ? s.join(', ') : tx(['nenhuma série E', 'no E series']), '', { t: 1 })); }
  return out;
}
function encodeHtml(v, tol, ind) {
  const base = ind ? v * 1e6 : v;
  const tolKey = COL.find(c => tolOf(c, ind) === +tol && c[0] !== 'bk');
  const mk = digits => {
    if (!(base > 0)) return null;
    let e = Math.floor(Math.log10(base) + 1e-9) - (digits - 1);
    let m = Math.round(base / Math.pow(10, e));
    if (m >= Math.pow(10, digits)) { m = Math.round(m / 10); e++; }
    const mc = COL.find(c => c[5] === e);
    if (!mc || (ind && e > 4)) return null;
    const ds = String(m).padStart(digits, '0').split('').map(x => COL.find(c => c[4] === +x)[0]);
    return { bands: [...ds, mc[0], tolKey ? tolKey[0] : 'gd'], val: m * Math.pow(10, e) };
  };
  let h = '';
  for (const [digits, nm] of ind ? [[2, ['4 faixas', '4 bands']]] : [[2, ['4 faixas', '4 bands']], [3, ['5 faixas', '5 bands']]]) {
    const r = mk(digits);
    h += `<div class="sec tcolor"><div class="cap">${esc(tx(nm))}</div>`;
    if (!r) { h += `<div class="note">${esc(tx(['Valor fora do que o código de cores representa.', 'Value outside what the colour code represents.']))}</div></div>`; continue; }
    const vv = ind ? r.val * 1e-6 : r.val;
    h += resistorSvg(r.bands, ind) + `<div class="note cnames">${r.bands.map(k => esc(tx([colBy(k)[1], colBy(k)[2]]))).join(' · ')}</div>`;
    h += resHtml([R(['Valor representado', 'Value represented'], vv, ind ? 'H' : 'Ω', { s: 5, h: Math.abs(vv / v - 1) > 1e-6 ? pct(vv / v - 1) : '' })]) + '</div>';
  }
  if (!ind) { const s = inSeries(v); h += `<div class="sec">${resHtml([R(['Pertence às séries', 'Belongs to series'], s.length ? s.join(', ') : tx(['nenhuma — valor mais próximo E24: ', 'none — nearest E24 value: ']) + eng(nearE(v, 'E24'), 'Ω'), '', { t: 1 })])}</div>`; }
  return h;
}
function bindCopy(root) {
  root.querySelectorAll('[data-copy]').forEach(el => el.onclick = () => {
    const t = el.dataset.copy; if (!t || t === '—') return;
    try { navigator.clipboard.writeText(t).then(() => ctx.api.toast(tx(['Copiado: ', 'Copied: ']) + t)); } catch (e) { }
  });
}

// ------------------------------------------------------------------ public API
async function render(id, host, api) {
  lang = api.lang;
  const def = TOOLS.find(t => t.id === id) || EXTRA.find(t => t.id === id);
  if (!def) { host.innerHTML = ''; return; }
  ctx = { def, host, api };
  if (def.src) {
    host.innerHTML = `<div class="loading"><div class="spin"></div>${esc(tx(['Carregando…', 'Loading…']))}</div>`;
    await api.loadScript(def.src);
    const fn = G.TOOLS_EXT && G.TOOLS_EXT[def.id];
    if (!fn) { host.innerHTML = ''; return; }
    const tx2 = x => Array.isArray(x) ? tx(x) : (lang === 'en' ? String(x == null ? '' : x).replace(/(\d),(\d)/g, '$1.$2') : (x == null ? '' : String(x)));
    fn(host, { lang, tx: tx2, esc, num, eng, dec, toast: api.toast, ESER, COL, bindCopy, load: api.loadScript });
    bindCopy(host);
    return;
  }
  if (def.custom === 'rcolor') return renderColor(def, host, false);
  if (def.custom === 'lcolor') return renderColor(def, host, true);
  renderForm(def, host);
  host.addEventListener('click', e => { const el = e.target.closest('[data-copy]'); if (!el || !host.contains(el)) return; const t = el.dataset.copy; if (!t || /^—/.test(t)) return; try { navigator.clipboard.writeText(t).then(() => api.toast(tx(['Copiado: ', 'Copied: ']) + t)); } catch (_) { } });
}
// pinouts and reference tables: their data lives in tools-pin.js / tools-ref.js, loaded on first open
const EXTRA = [];
const X = (id, cat, gl, ab, pt, en, kw, src) => EXTRA.push({ id, cat, gl, ab, pt, en, kw, src });
const PS = 'js/tools-pin.js', RS = 'js/tools-ref.js';
X('p_usb', 'pinpc', 'p_usb', 'USB', 'USB (A, B, mini, micro, C)', 'USB (A, B, mini, micro, C)', 'usb type-c tipo c otg', PS);
X('p_rj45', 'pinpc', 'p_rj', 'RJ45', 'Ethernet RJ45 (T568A/B)', 'Ethernet RJ45 (T568A/B)', 'rj45 ethernet rede network cat5 cat6 t568', PS);
X('p_poe', 'pinpc', 'p_rj', 'PoE', 'Power over Ethernet (PoE)', 'Power over Ethernet (PoE)', 'poe 802.3af 802.3at 802.3bt', PS);
X('p_rj11', 'pinpc', 'p_rj', 'RJ11', 'Telefone RJ11 / RJ12', 'Telephone RJ11 / RJ12', 'rj11 rj12 rj14 telefone phone', PS);
X('p_rs232', 'pinpc', 'p_dsub', 'RS232', 'Serial RS-232 (DB9 e DB25)', 'RS-232 serial (DB9 & DB25)', 'serial rs232 db9 de9 db25 com', PS);
X('p_lpt', 'pinpc', 'p_dsub', 'LPT', 'Paralela (LPT, DB25)', 'Parallel port (LPT, DB25)', 'paralela parallel lpt centronics db25 impressora printer', PS);
X('p_vga', 'pinpc', 'p_dsub', 'VGA', 'VGA (HD15)', 'VGA (HD15)', 'vga hd15 de15 vídeo video monitor', PS);
X('p_dvi', 'pinpc', 'p_plug', 'DVI', 'DVI', 'DVI', 'dvi vídeo video monitor', PS);
X('p_hdmi', 'pinpc', 'p_plug', 'HDMI', 'HDMI (tipo A)', 'HDMI (type A)', 'hdmi vídeo video', PS);
X('p_dp', 'pinpc', 'p_plug', 'DP', 'DisplayPort', 'DisplayPort', 'displayport dp vídeo video', PS);
X('p_ps2', 'pinpc', 'p_din', 'PS/2', 'PS/2 (teclado e mouse)', 'PS/2 (keyboard & mouse)', 'ps2 teclado keyboard mouse mini-din', PS);
X('p_sata', 'pinpc', 'p_pwr', 'SATA', 'SATA (dados e energia)', 'SATA (data & power)', 'sata hd ssd disco disk', PS);
X('p_atx', 'pinpc', 'p_pwr', 'ATX', 'Fonte ATX (24, EPS, PCIe, Molex)', 'ATX PSU (24-pin, EPS, PCIe, Molex)', 'atx fonte psu eps pcie molex berg floppy 24 pinos', PS);
X('p_fw', 'pinpc', 'p_plug', '1394', 'FireWire (IEEE 1394)', 'FireWire (IEEE 1394)', 'firewire ieee1394 ilink', PS);
X('p_mobo', 'pinpc', 'p_hdr', 'MOBO', 'Placa-mãe: painel, USB, áudio, fan', 'Motherboard: panel, USB, audio, fan', 'placa-mãe motherboard painel frontal front panel usb 3.0 header hd audio ventoinha fan rgb argb com', PS);
X('p_light', 'pinpc', 'p_usb', 'LTNG', 'Apple Lightning', 'Apple Lightning', 'lightning apple iphone ipad', PS);
X('p_m2', 'pinpc', 'p_card', 'M.2', 'M.2 (chaves e tamanhos)', 'M.2 (keys & sizes)', 'm.2 m2 nvme ssd ngff chave key 2280', PS);
X('p_game', 'pinpc', 'p_plug', 'GAME', 'Controles de videogame', 'Game controllers', 'videogame controle controller snes nes playstation psx ps2 mega drive genesis atari n64 nintendo', PS);
X('p_jack', 'pinav', 'p_jack', 'TRS', 'Plugue P2/P10 (TRS, TRRS)', 'Audio jack (TRS, TRRS)', 'jack p2 p10 3.5mm trs trrs fone headphone microfone', PS);
X('p_xlr', 'pinav', 'p_din', 'XLR', 'XLR (áudio balanceado)', 'XLR (balanced audio)', 'xlr canon áudio audio microfone', PS);
X('p_midi', 'pinav', 'p_din', 'MIDI', 'MIDI (DIN 5)', 'MIDI (DIN 5)', 'midi din5 música music', PS);
X('p_scart', 'pinav', 'p_plug', 'SCART', 'SCART (Euroconector)', 'SCART (Euroconnector)', 'scart euroconector peritel', PS);
X('p_svid', 'pinav', 'p_din', 'S-V', 'S-Vídeo (mini-DIN 4)', 'S-Video (mini-DIN 4)', 's-video svideo mini-din y/c', PS);
X('p_obd', 'pinav', 'p_car', 'OBD', 'OBD-II (diagnóstico automotivo)', 'OBD-II (vehicle diagnostics)', 'obd obd2 obdii carro car can automotivo', PS);
X('p_iso', 'pinav', 'p_pwr', 'ISO', 'Rádio automotivo ISO 10487', 'ISO 10487 car radio', 'iso 10487 rádio car radio som automotivo chicote', PS);
X('p_bus', 'pinav', 'p_dsub', 'CAN', 'CAN, DMX512 e RS-485', 'CAN, DMX512 & RS-485', 'can bus dmx dmx512 rs485 rs-485 modbus industrial', PS);
X('p_mains', 'pinav', 'p_pwr', 'AC', 'Tomadas, IEC, relé e fusíveis automotivos', 'Outlets, IEC, car relay & fuses', 'tomada outlet nbr 14136 nema iec c13 c14 c7 fio cor wire colour relé relay 30 85 86 87 fusível fuse', PS);
X('p_avconn', 'pinav', 'p_jack', 'RCA', 'RCA e Speakon', 'RCA & Speakon', 'rca cinch speakon nl4 componente composto spdif', PS);
X('p_ard', 'pinemb', 'p_board', 'UNO', 'Arduino Uno R3', 'Arduino Uno R3', 'arduino uno atmega328 nano', PS);
X('p_rpi', 'pinemb', 'p_board', 'RPi', 'Raspberry Pi (GPIO de 40 pinos)', 'Raspberry Pi (40-pin GPIO)', 'raspberry pi gpio', PS);
X('p_jtag', 'pinemb', 'p_hdr', 'JTAG', 'JTAG e SWD (ARM)', 'JTAG & SWD (ARM)', 'jtag swd arm cortex debug depuração', PS);
X('p_isp', 'pinemb', 'p_hdr', 'ISP', 'AVR ISP e PIC ICSP', 'AVR ISP & PIC ICSP', 'isp icsp avr pic programador programmer usbasp pickit', PS);
X('p_sim', 'pinemb', 'p_card', 'SIM', 'Cartão SIM', 'SIM card', 'sim chip celular iso7816', PS);
X('p_sd', 'pinemb', 'p_card', 'SD', 'Cartão SD e microSD', 'SD & microSD card', 'sd microsd cartão card spi', PS);
X('p_lcd', 'pinemb', 'p_hdr', 'LCD', 'Display LCD HD44780', 'HD44780 LCD display', 'lcd hd44780 16x2 20x4 display', PS);
X('p_7seg', 'pinemb', 'p_ic', '7SEG', 'Display de 7 segmentos', '7-segment display', '7 segmentos seven segment display anodo catodo', PS);
X('p_icdb', 'pinemb', 'p_ic', 'CIs', 'Banco de pinagens de CIs', 'IC pinout database', 'ci ic chip pinagem pinout 74hc 4000 cd40 lm amp op atmega pic 8051 max232 uln2003 l293 eeprom optoacoplador', 'js/tools-ic.js');
X('p_esp32', 'pinemb', 'p_board', 'ESP32', 'ESP32 (DevKitC e DevKit V1)', 'ESP32 (DevKitC & DevKit V1)', 'esp32 esp wroom devkit doit wifi bluetooth', PS);
X('p_esp8266', 'pinemb', 'p_board', '8266', 'ESP8266 (NodeMCU, D1 mini, ESP-01)', 'ESP8266 (NodeMCU, D1 mini, ESP-01)', 'esp8266 nodemcu wemos d1 mini esp-01 esp01 wifi', PS);
X('p_boards', 'pinemb', 'p_board', 'NANO', 'Nano, Pico, Blue Pill, Mega', 'Nano, Pico, Blue Pill, Mega', 'arduino nano mega 2560 raspberry pi pico rp2040 stm32 blue pill stm32f103', PS);
X('p_hobby', 'pinemb', 'p_hdr', 'SERVO', 'Servo, Qwiic/Grove, LiPo, plugue DC', 'Servo, Qwiic/Grove, LiPo, DC plug', 'servo rc qwiic stemma grove jst lipo balanceamento balance plugue p4 barrel jack', PS);
X('p_ics', 'pinemb', 'p_ic', 'DIP', 'CIs comuns (555, 741, LM358, reguladores)', 'Common ICs (555, 741, LM358, regulators)', '555 741 lm358 lm317 7805 7905 to-220 dip', PS);
X('p_tr', 'pinemb', 'p_ic', 'TO-92', 'Transistores e encapsulamentos', 'Transistors & packages', 'transistor bc547 bc557 2n2222 2n3904 tip120 irf540 to-92 to-220 pinagem', PS);
X('r_eser', 'ref', 'r_tab', 'E24', 'Valores comerciais (séries E)', 'Standard values (E series)', 'série e e12 e24 e96 valores comerciais standard values', RS);
X('r_capt', 'ref', 'r_tab', 'X7R', 'Capacitores: dielétricos e códigos', 'Capacitors: dielectrics & codes', 'x7r c0g np0 y5v dielétrico tolerância código tensão', RS);
X('r_smdpk', 'ref', 'r_tab', '0805', 'Encapsulamentos SMD', 'SMD packages', 'smd 0402 0603 0805 1206 sot-23 soic qfn encapsulamento package', RS);
X('r_bat', 'ref', 'r_bat', 'Li-ion', 'Baterias e pilhas', 'Batteries & cells', 'bateria battery pilha cell li-ion lifepo4 nimh aa 18650 cr2032', RS);
X('r_rho', 'ref', 'r_tab', 'ρ', 'Resistividade de materiais', 'Material resistivity', 'resistividade resistivity cobre copper alumínio nicromo', RS);
X('r_er', 'ref', 'r_tab', 'εr', 'Constantes dielétricas', 'Dielectric constants', 'constante dielétrica permissividade fr4 teflon', RS);
X('r_sym', 'ref', 'r_sym', '⏚', 'Símbolos eletrônicos', 'Electronic symbols', 'símbolos symbols esquemático schematic', RS);
X('r_logic', 'ref', 'r_gate', 'AND', 'Portas lógicas', 'Logic gates', 'portas lógicas logic gates and or nand nor xor tabela verdade truth table', RS);
X('r_ic74', 'ref', 'r_tab', '74xx', 'CIs lógicos 74xx e 4000', '74xx & 4000 logic ICs', '74hc 74ls 4000 cmos ttl 7400 4017 4511', RS);
X('r_ascii', 'ref', 'r_tab', 'ASCII', 'Tabela ASCII', 'ASCII table', 'ascii caracteres characters hex', RS);
X('r_si', 'ref', 'r_tab', 'k·M', 'Prefixos e unidades SI', 'SI prefixes & units', 'prefixos prefixes si unidades units', RS);
X('r_form', 'ref', 'r_tab', 'f(x)', 'Fórmulas de eletricidade', 'Electrical formulas', 'fórmulas formulas ohm potência reatância', RS);
X('r_band', 'ref', 'r_band', 'RF', 'Faixas de frequência', 'Frequency bands', 'faixas bandas bands rf vhf uhf ism radioamador ham wifi gps', RS);
X('r_ip', 'ref', 'r_tab', 'IP67', 'Grau de proteção IP', 'IP protection ratings', 'ip67 ip65 ip grau proteção ingress', RS);
X('r_pcie', 'ref', 'r_tab', 'PCIe', 'Barramentos PCI e PCI Express', 'PCI & PCI Express buses', 'pci pcie pci express barramento bus lanes', RS);
X('r_rpis', 'ref', 'r_board', 'RPi', 'Raspberry Pi: modelos', 'Raspberry Pi: models', 'raspberry pi modelos models pico zero specs', RS);
X('r_ards', 'ref', 'r_board', 'ARD', 'Arduino: placas', 'Arduino: boards', 'arduino placas boards uno mega nano specs', RS);
X('r_vesa', 'ref', 'r_tab', 'VESA', 'Furação VESA de monitores', 'VESA monitor mounts', 'vesa suporte mount monitor tv', RS);
const PL = 'js/tools-plug.js';
X('x_part', 'plug', 'pl_find', 'PART', 'PartSeeker: busca de peças', 'PartSeeker: part search', 'partseeker peça peças part parts componente component busca search preço price estoque stock distribuidor distributor octopart mouser digikey lcsc aliexpress mercado livre datasheet', PL);
X('x_pic', 'plug', 'pl_mcu', 'PIC', 'PICmicro: banco de PIC e dsPIC', 'PICmicro: PIC & dsPIC database', 'picmicro pic dspic pic10 pic12 pic16 pic18 pic24 pic32 microchip microcontrolador microcontroller mcu', PL);
X('x_avr', 'plug', 'pl_mcu', 'AVR', 'ATmicro: banco de AVR e SAM (Atmel)', 'ATmicro: AVR & SAM database (Atmel)', 'atmicro atmel avr attiny atmega xmega avr128da sam samd21 arm cortex microcontrolador microcontroller mcu', PL);
GLYPHS.pl_find = { s: ['M15.5 15.5 21.5 21.5', circ(10, 10, 6.5).replace(/a/g, 'a')], f: [] };
GLYPHS.pl_mcu = { s: ['M6 6H18V18H6ZM9 3V6M12 3V6M15 3V6M9 18V21M12 18V21M15 18V21M3 9H6M3 12H6M3 15H6M18 9H21M18 12H21M18 15H21'], f: [] };
GLYPHS.r_board = GLYPHS.p_board; GLYPHS.p_ic = GLYPHS.t_ic;

const ITEMS = [...TOOLS, ...EXTRA].map(t => ({ id: t.id, cat: t.cat, pt: t.pt, en: t.en, kw: t.kw || '', tool: 1, docs: { pt: [], en: [] } }));
G.TOOLS = { CATS, GROUPS, COLORS, GLYPHS, ITEMS, MAP: Object.fromEntries([...TOOLS, ...EXTRA].map(t => [t.id, t.gl])), ABBR: Object.fromEntries([...TOOLS, ...EXTRA].map(t => [t.id, t.ab])), render,
  _test: { parseNum, eng, nearE, smdDecode, smd3, smd4, eia96, capDecode, msZ, ESER, TOOLS, best2 } };
})(window);
