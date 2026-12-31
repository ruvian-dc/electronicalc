/* num.js — leitura dos números digitados (sufixos, unidades, separador de milhar), faixas válidas,
   aviso com botão e a barrinha de teclas sobre o teclado do celular */
'use strict';
window.NUM = (function () {
const EXP = { f: -15, p: -12, n: -9, u: -6, 'µ': -6, 'μ': -6, m: -3, '': 0, k: 3, K: 3, M: 6, G: 9, T: 12 };
const PRE = { '-15': 'f', '-12': 'p', '-9': 'n', '-6': 'µ', '-3': 'm', '0': '', '3': 'k', '6': 'M', '9': 'G', '12': 'T' };
const BASE = 'Vrms|Vpp|Vp|VA|Wb|Hz|V|A|W|Ω|F|H|s|S|T|C|Pa';
const UNIT = new RegExp('^([fpnuµμmkKMGT]?)(' + BASE + ')$');
const X = {
  pt: {
    fmt: 'Não entendi esse número. Exemplos: 4,7k · 4k7 · 10u · 2,2e-6', unit: (t, u) => `“${t}” não combina com este campo${u ? ', que está em ' + u : ''}.`,
    int: 'um número inteiro', gt: v => 'maior que ' + v, ge: v => v + ' ou mais', lt: v => 'menor que ' + v, le: v => 'no máximo ' + v, btw: (a, b) => `entre ${a} e ${b}`,
    neg: 'negativo', pos: 'maior que zero', nn: 'zero ou positivo', and: ' e ', must: (l, r) => (l ? l + ': ' : '') + 'precisa ser ' + r + '.',
    read: (t, v) => `${t} foi lido como ${v}.`, use: v => `Usar ${v}`, or: ' ou ', minus: 'trocar o sinal', bar: 'Teclas de sinal e múltiplos',
    keys: { p: 'pico', n: 'nano', 'µ': 'micro', m: 'mili', k: 'quilo', M: 'mega' },
  },
  en: {
    fmt: 'That number was not understood. Examples: 4.7k · 4k7 · 10u · 2.2e-6', unit: (t, u) => `“${t}” does not match this field${u ? ', which is in ' + u : ''}.`,
    int: 'a whole number', gt: v => 'greater than ' + v, ge: v => v + ' or more', lt: v => 'less than ' + v, le: v => 'at most ' + v, btw: (a, b) => `between ${a} and ${b}`,
    neg: 'negative', pos: 'greater than zero', nn: 'zero or positive', and: ' and ', must: (l, r) => (l ? l + ': ' : '') + 'must be ' + r + '.',
    read: (t, v) => `${t} was read as ${v}.`, use: v => `Use ${v}`, or: ' or ', minus: 'change the sign', bar: 'Sign and multiple keys',
    keys: { p: 'pico', n: 'nano', 'µ': 'micro', m: 'milli', k: 'kilo', M: 'mega' },
  },
};
let lang = 'pt';
const show = v => { let s = String(+(+v).toPrecision(10)); return lang === 'pt' ? s.replace('.', ',') : s; };
const normUnit = u => String(u || '').trim().replace(/^ohms?$/i, 'Ω').replace(/ohm/g, 'Ω').replace(/[uμ](?=[A-Za-zΩ])/g, 'µ').replace(/º/g, '°');
const root = b => /^V(p|pp|rms)$/.test(b) ? 'V' : b;
// a field's unit → { base, exp } when it is an SI unit; a compound one ("nV/√Hz") counts by its numerator
function siOf(u) {
  u = normUnit(u); let m = u.match(UNIT); if (m) return { base: root(m[2]), exp: EXP[m[1]] };
  const k = u.indexOf('/'); if (k > 0 && (m = u.slice(0, k).match(UNIT))) return { base: root(m[2]), exp: EXP[m[1]], den: u.slice(k) };
  return null;
}
// the digits: which of "," and "." is the decimal mark. Answers { v } or { v, alt } when both readings make sense
function digits(t) {
  const sg = /^-/.test(t) ? -1 : 1; let s = t.replace(/^[+-]/, ''), ex = 0, m;
  if ((m = s.match(/^(.*?)[eE]([+-]?\d+)$/))) { s = m[1]; ex = +m[2]; }
  if (!/\d/.test(s) || /[^\d.,]/.test(s)) return null;
  const f = x => sg * parseFloat(x + 'e' + ex), dm = lang === 'pt' ? ',' : '.', gm = dm === ',' ? '.' : ',';
  const nD = s.split(dm).length - 1, nG = s.split(gm).length - 1, grp = (x, g) => new RegExp('^\\d{1,3}(\\' + g + '\\d{3})+$').test(x);
  if (nD && nG) {   // both: the last one is the decimal mark
    const d = s.lastIndexOf(dm) > s.lastIndexOf(gm) ? dm : gm, g = d === dm ? gm : dm, [a, b, c] = s.split(d);
    if (c !== undefined || !grp(a, g) || b.includes(g)) return null;
    return { v: f(a.split(g).join('') + '.' + b) };
  }
  if (nD > 1) return grp(s, dm) ? { v: f(s.split(dm).join('')) } : null;
  if (nG > 1) return grp(s, gm) ? { v: f(s.split(gm).join('')) } : null;
  if (nD) return { v: f(s.replace(dm, '.')) };
  if (nG) {
    const dec = f(s.replace(gm, '.'));
    // "1.200" typed in Portuguese: a thousands separator by the language's rule, a decimal point on many keypads
    if (/^[1-9]\d{0,2}$/.test(s.split(gm)[0]) && /^\d{3}$/.test(s.split(gm)[1])) return { v: f(s.replace(gm, '')), alt: dec };
    return { v: dec };
  }
  return { v: f(s) };
}
// o: { unit, pct }. Answers { v, abs, alt } — abs: v is in the SI base unit (a suffix or a unit was typed), otherwise v is the number as typed;
// { cell: true }: typed with the field's own (non-SI) unit; { empty } or { err }
function parse(raw, o) {
  o = o || {};
  let s = String(raw == null ? '' : raw).trim().replace(/[−–]/g, '-').replace(/\s+/g, '')
    .replace(/[×x*]10\^?([⁻-]?)([⁰¹²³⁴⁵⁶⁷⁸⁹]+|\d+)/, (w, n, d) => 'e' + (n ? '-' : '') + d.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]/g, c => '⁰¹²³⁴⁵⁶⁷⁸⁹'.indexOf(c)));
  if (!s) return { empty: true };
  const u = normUnit(o.unit), si = siOf(u), bad = { err: X[lang].fmt };
  // 4k7, 2n2F, 4R7, 3V3: the letter stands where the decimal mark would be
  let m = s.match(/^([+-]?\d+)(Meg|meg|MEG|[RrVpnuµμmkKMGT])(\d+)([A-Za-zΩ]*)$/);
  let num, rest;
  if (m) {
    const L = m[2], b = /^[Rr]$/.test(L) ? 'Ω' : L === 'V' ? 'V' : '';
    num = { v: parseFloat(m[1] + '.' + m[3]) }; if (/^-/.test(m[1]) && num.v > 0) num.v = -num.v;
    if (b && m[4]) return bad;
    rest = b || (/meg/i.test(L) ? 'M' : L) + m[4];
  } else {
    m = s.match(/^([+-]?[\d.,]+(?:[eE][+-]?\d+)?)(.*)$/); if (!m) return bad;
    num = digits(m[1]); if (!num) return bad;
    rest = m[2];
  }
  const out = (k, x) => ({ v: num.v * k, ...(num.alt !== undefined ? { alt: num.alt * k } : {}), ...x });
  const p10 = e => Math.pow(10, e);
  const fin = r => { r.v = +r.v.toPrecision(15); if (r.alt !== undefined) r.alt = +r.alt.toPrecision(15); return r; };
  if (!rest) return fin(out(o.pct ? .01 : 1, o.pct ? { cell: true } : {}));
  rest = normUnit(rest.replace(/^meg/i, 'M').replace(/ohms?$/i, 'Ω').replace(/^R$/, 'Ω'));
  if (rest === '%') return o.pct ? fin(out(.01, { cell: true })) : u === '%' ? fin(out(1, { cell: true })) : u ? { err: X[lang].unit('%', u) } : fin(out(.01, { cell: true }));
  if (o.pct) return { err: X[lang].unit(rest, '%') };
  if (!si && u && (rest === u || rest.toLowerCase() === u.toLowerCase() || '°' + rest === u)) return fin(out(1, { cell: true }));
  if (si && si.den && (rest === u)) return fin(out(1, { cell: true }));
  if (si && (rest === u || rest === si.base)) return fin(out(p10(rest === u ? si.exp : 0), { abs: true }));   // before the multiples: "T" in a field in tesla is the unit
  if (rest in EXP) {   // a multiple alone
    if (si) return fin(out(p10(EXP[rest]), { abs: true }));
    return /^(mm|cm|m|µm|kg|g|°C|K|°)/.test(u) ? { err: X[lang].unit(rest, u) } : fin(out(p10(EXP[rest]), { cell: true }));
  }
  m = rest.match(UNIT) || rest.replace(/^([fpnuµmkKMGT]?)(hz|v|a|w|f|h)$/i, (w, a, b) => a + (b.toLowerCase() === 'hz' ? 'Hz' : b.toUpperCase())).match(UNIT);
  if (!m) return bad;
  if (!si || si.den || root(m[2]) !== si.base) return si || u ? { err: X[lang].unit(rest, u) } : fin(out(p10(EXP[m[1]]), { cell: true }));
  return fin(out(p10(EXP[m[1]]), { abs: true }));
}
// "[0,1]" includes the ends, "]0," is above zero, "i[1,32]" asks for a whole number. Answers the message, or '' when v fits
function outside(v, r, label, pct) {
  if (!r || typeof v !== 'number') return '';
  const m = r.match(/^(i?)([[\]]?)(-?[\d.]*),(-?[\d.]*)([[\]]?)$/); if (!m) return '';
  const lo = m[3] === '' ? null : +m[3], hi = m[4] === '' ? null : +m[4], exLo = m[2] === ']', exHi = m[5] === '[';
  if (!((lo !== null && (v < lo || (exLo && v === lo))) || (hi !== null && (v > hi || (exHi && v === hi))) || (m[1] && !Number.isInteger(v)))) return '';
  const t = X[lang], q = x => pct ? show(x * 100) + ' %' : show(x), w = [];
  if (m[1]) w.push(t.int);
  if (lo !== null && hi !== null) w.push(exLo && !exHi ? t.gt(q(lo)) + t.and + t.le(q(hi)) : t.btw(q(lo), q(hi)) + (exLo && exHi ? (lang === 'pt' ? ', sem incluir os extremos' : ', ends excluded') : ''));
  else if (lo !== null) w.push(lo === 0 ? (exLo ? t.pos : t.nn) : exLo ? t.gt(q(lo)) : t.ge(q(lo)));
  else w.push(hi === 0 && exHi ? t.neg : exHi ? t.lt(q(hi)) : t.le(q(hi)));
  return t.must(label, w.join(', '));
}
// value + unit as people write it: 4700 'Ω' → "4,7 kΩ"
// at: takes the submultiple that suits this other value (the two readings of "1.200" side by side: 1200 V or 1,2 V)
function nice(v, u, at) {
  const si = siOf(u);
  if (!si || si.den || !v) return (show(v) + ' ' + normUnit(u)).trim();
  const a = v * Math.pow(10, si.exp), ref = at ? at * Math.pow(10, si.exp) : a, e = Math.max(-15, Math.min(12, Math.floor(Math.log10(Math.abs(ref)) / 3 + 1e-9) * 3));
  return show(+(a / Math.pow(10, e)).toPrecision(6)) + ' ' + PRE[e] + si.base;
}

// ---- a notice that stays a few seconds, with one optional button
function notice(msg, act, fn) {
  const t = document.getElementById('toast'); if (!t) return;
  t.textContent = msg; t.hidden = false; t.classList.add('long'); t.setAttribute('role', 'status');
  if (act) { const b = document.createElement('button'); b.type = 'button'; b.textContent = act; b.onclick = () => { t.hidden = true; fn(); }; t.appendChild(b); }
  clearTimeout(notice.h); notice.h = setTimeout(() => { t.hidden = true; }, act ? 9000 : 5000);
}

// ---- the key strip above the phone's keyboard: sign and multiples, which a decimal keypad does not have
let bar = null, cur = null;
const KEYS = ['−', 'p', 'n', 'µ', 'm', 'k', 'M'];
const isNum = el => el && el.tagName === 'INPUT' && el.inputMode === 'decimal';
const touch = () => window.NUM_BAR || (window.matchMedia && matchMedia('(pointer: coarse)').matches);
function build() {
  bar = document.createElement('div'); bar.id = 'kbar'; bar.hidden = true; bar.setAttribute('role', 'toolbar');
  bar.innerHTML = `<div class="kv" aria-live="polite"></div><div class="kk">${KEYS.map(k => `<button type="button" tabindex="-1" data-k="${k}">${k}</button>`).join('')}</div><button type="button" class="kcat" tabindex="-1" hidden></button>`;
  document.body.appendChild(bar);
  for (const ev of ['pointerdown', 'mousedown', 'touchstart']) bar.addEventListener(ev, e => { if (ev !== 'touchstart') e.preventDefault(); }, { passive: ev === 'touchstart' });   // keeps the field focused
  bar.addEventListener('click', e => { const b = e.target.closest('button'); if (!b || !cur) return; if (b.classList.contains('kcat')) { const c = window.PARTS && PARTS.forInput(cur); if (c) c.open(); return; } press(cur, b.dataset.k); });
}
function press(el, k) {
  const n = el.value.length; let a = el.selectionStart, b = el.selectionEnd;
  if (k === '−') {
    const neg = /^\s*[-−]/.test(el.value), all = a === 0 && b === n && n > 0;
    el.value = neg ? el.value.replace(/^\s*[-−]/, '') : '-' + el.value;
    const d = neg ? -1 : 1; if (all) el.setSelectionRange(el.value.length, el.value.length); else el.setSelectionRange(Math.max(0, a + d), Math.max(0, b + d));
  } else {
    if (a === 0 && b === n) a = b = n;   // the field was just entered and everything is selected: the letter goes after the number
    el.setRangeText(k, a, b, 'end');
  }
  el.dispatchEvent(new Event('input', { bubbles: true }));
}
function place() {
  if (!bar || bar.hidden) return;
  const vv = window.visualViewport, up = vv ? Math.max(0, window.innerHeight - vv.height - vv.offsetTop) : 0;
  bar.style.transform = up > 1 ? `translateY(${-Math.round(up)}px)` : '';
  bar.classList.toggle('kbup', up > 1);
  const r = cur && cur.getBoundingClientRect(), top = bar.getBoundingClientRect().top;
  if (r && r.bottom > top - 6 && r.top > 0) window.scrollBy(0, r.bottom - top + 24);
}
function preview() {
  if (!bar || bar.hidden || !cur) return;
  const f = cur.numPreview, r = f ? f(cur.value) : null, v = bar.querySelector('.kv');
  v.textContent = r ? r.t : ''; v.classList.toggle('bad', !!(r && r.bad));
}
document.addEventListener('focusin', e => {
  if (!isNum(e.target) || !touch()) return;
  if (!bar) build();
  cur = e.target; const t = X[lang]; bar.setAttribute('aria-label', t.bar);
  bar.querySelectorAll('.kk button').forEach(b => b.setAttribute('aria-label', b.dataset.k === '−' ? t.minus : t.keys[b.dataset.k]));
  { const c = window.PARTS && PARTS.forInput(cur), b = bar.querySelector('.kcat'); b.hidden = !c; b.textContent = c ? c.label : ''; }
  bar.hidden = false; document.body.classList.add('haskbar');
  setTimeout(() => { place(); preview(); }, 0); setTimeout(place, 350);
});
document.addEventListener('focusout', () => setTimeout(() => {
  if (!bar || bar.hidden || isNum(document.activeElement)) return;
  bar.hidden = true; cur = null; document.body.classList.remove('haskbar');
}, 60));
document.addEventListener('input', e => { if (e.target === cur) preview(); });
if (window.visualViewport) for (const ev of ['resize', 'scroll']) visualViewport.addEventListener(ev, place);

return { parse, outside, nice, show, notice, siOf, normUnit, setLang: l => { lang = l; }, get t() { return X[lang]; } };
})();
