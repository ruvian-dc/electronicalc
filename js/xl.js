/* xl.js — motor de cálculo compatível com Excel para as planilhas convertidas.
   Valores: number | string | boolean | null (vazio) | XErr | Cx (complexo) | Array 2D | Ref */
'use strict';
// kept by name: the sweeps send its text to the other cores (js/sweep.js)
const XLCORE = function (G) {

class XErr { constructor(c) { this.c = c; } toString() { return this.c; } }
const ERRS = {};
['#N/A', '#DIV/0!', '#VALUE!', '#REF!', '#NAME?', '#NUM!', '#NULL!', '#CALC!', '#SPILL!', '#CIRC!'].forEach(c => ERRS[c] = new XErr(c));
const isErr = x => x instanceof XErr;

class Cx { constructor(re, im) { this.re = re; this.im = im; } }

class Ref {
  constructor(b, s, r1, c1, r2, c2) { this.b = b; this.s = s; this.r1 = r1; this.c1 = c1; this.r2 = r2; this.c2 = c2; }
  get h() { return this.r2 - this.r1 + 1; }
  get w() { return this.c2 - this.c1 + 1; }
  single() { return this.r1 === this.r2 && this.c1 === this.c2; }
  val() { return this.single() ? this.b.v(cid(this.s, this.r1, this.c1)) : this.b.arr(this); }
}
const cid = (s, r, c) => s * 10000000 + r * 1000 + c;

// ---------- helpers
const D = x => (x instanceof Ref) ? x.val() : x;                // deref (range -> 2D array)
const isArr = x => Array.isArray(x);
function scal(x) {          // implicit intersection / first element
  x = D(x);
  while (isArr(x)) x = x.length ? x[0][0] : null;
  return x;
}
function toNum(x) {
  if (typeof x === 'number') return x;
  if (x === null || x === undefined) return 0;
  if (typeof x === 'boolean') return x ? 1 : 0;
  if (isErr(x)) return x;
  if (typeof x === 'string') {
    const t = x.trim();
    if (t === '') return ERRS['#VALUE!'];
    let n = Number(t.replace(/,/g, ''));
    if (!isNaN(n)) return n;
    if (/%$/.test(t)) { n = Number(t.slice(0, -1)); if (!isNaN(n)) return n / 100; }
    return ERRS['#VALUE!'];
  }
  if (x instanceof Cx) return x.im === 0 ? x.re : ERRS['#VALUE!'];
  return ERRS['#VALUE!'];
}
function chk(n) { return (typeof n === 'number' && !isFinite(n)) ? ERRS['#NUM!'] : n; }

// broadcast a scalar function over arrays
function map2(a, b, f) {
  const A = isArr(a), Bb = isArr(b);
  if (!A && !Bb) return f(a, b);
  const ha = A ? a.length : 1, wa = A ? a[0].length : 1, hb = Bb ? b.length : 1, wb = Bb ? b[0].length : 1;
  const h = Math.max(ha, hb), w = Math.max(wa, wb), out = [];
  for (let i = 0; i < h; i++) {
    const row = [];
    for (let j = 0; j < w; j++) {
      const ai = A ? (ha === 1 ? a[0] : a[i]) : null, bi = Bb ? (hb === 1 ? b[0] : b[i]) : null;
      const x = A ? (ai === undefined ? ERRS['#N/A'] : (wa === 1 ? ai[0] : ai[j])) : a;
      const y = Bb ? (bi === undefined ? ERRS['#N/A'] : (wb === 1 ? bi[0] : bi[j])) : b;
      row.push((x === undefined || y === undefined) ? ERRS['#N/A'] : f(x, y));
    }
    out.push(row);
  }
  return out;
}
function map1(a, f) {
  if (!isArr(a)) return f(a);
  return a.map(r => r.map(f));
}
function arith(f) {
  return (a, b) => map2(D(a), D(b), (x, y) => {
    if (isErr(x)) return x; if (isErr(y)) return y;
    const p = toNum(x); if (isErr(p)) return p;
    const q = toNum(y); if (isErr(q)) return q;
    return f(p, q);
  });
}
function lift1(f) {     // numeric unary function lifted over arrays
  return a => map1(D(a), x => {
    if (isErr(x)) return x; const n = toNum(x); if (isErr(n)) return n; return chk(f(n));
  });
}
function lift2(f) {
  return (a, b) => map2(D(a), D(b), (x, y) => {
    if (isErr(x)) return x; if (isErr(y)) return y;
    const p = toNum(x); if (isErr(p)) return p; const q = toNum(y); if (isErr(q)) return q;
    return chk(f(p, q));
  });
}
function typeRank(x) { return typeof x === 'number' ? 0 : typeof x === 'string' ? 1 : typeof x === 'boolean' ? 2 : 3; }
function cmp(x, y) {   // Excel comparison
  if (x === null || x === undefined) x = (typeof y === 'string') ? '' : (typeof y === 'boolean' ? false : 0);
  if (y === null || y === undefined) y = (typeof x === 'string') ? '' : (typeof x === 'boolean' ? false : 0);
  if (x instanceof Cx) x = fmtCx(x);
  if (y instanceof Cx) y = fmtCx(y);
  const tx = typeRank(x), ty = typeRank(y);
  if (tx !== ty) return tx < ty ? -1 : 1;
  if (tx === 1) { x = x.toLowerCase(); y = y.toLowerCase(); }
  if (tx === 0) { if (Math.abs(x - y) <= 1e-15 * Math.max(Math.abs(x), Math.abs(y))) return 0; }
  return x < y ? -1 : x > y ? 1 : 0;
}
function comparer(test) {
  return (a, b) => map2(D(a), D(b), (x, y) => {
    if (isErr(x)) return x; if (isErr(y)) return y;
    return test(cmp(x, y));
  });
}
function flat(args, keepAll) {     // flatten arguments of SUM/MAX/etc
  const out = [];
  for (let a of args) {
    if (a === F.MISSING) continue;
    const isRef = a instanceof Ref;
    a = D(a);
    if (isArr(a)) { for (const r of a) for (const v of r) out.push([v, true]); }
    else out.push([a, isRef]);
  }
  return out;
}
function nums(args) {        // numbers per Excel rules (refs: only numbers; direct args: coerced)
  const out = [];
  for (const [v, fromRef] of flat(args)) {
    if (isErr(v)) return v;
    if (typeof v === 'number') out.push(v);
    else if (!fromRef && v !== null) { const n = toNum(v); if (isErr(n)) return n; out.push(n); }
  }
  return out;
}
function truthy(x) {
  x = scal(x);
  if (isErr(x)) return x;
  if (typeof x === 'boolean') return x;
  if (typeof x === 'number') return x !== 0;
  if (x === null) return false;
  if (typeof x === 'string') { const u = x.toUpperCase(); if (u === 'TRUE') return true; if (u === 'FALSE') return false; return ERRS['#VALUE!']; }
  return ERRS['#VALUE!'];
}
function str(x, loc) {     // value -> text (as & does)
  if (x === null || x === undefined) return '';
  if (typeof x === 'string') return x;
  if (typeof x === 'boolean') return x ? 'TRUE' : 'FALSE';
  if (typeof x === 'number') return genNum(x, loc || F.locale);
  if (x instanceof Cx) return fmtCx(x);
  return String(x);
}
function genNum(x, loc) {   // Excel "General" (15 significant digits)
  if (x === 0) return '0';
  let s;
  const ax = Math.abs(x);
  if (ax >= 1e21 || ax < 1e-9) {
    s = x.toExponential(14).replace(/\.?0+e/, 'e');
    const m = s.match(/^(-?[\d.]+)e([+-])(\d+)$/);
    s = m[1] + 'E' + m[2] + (m[3].length < 2 ? '0' + m[3] : m[3]);
  } else {
    s = Number(x.toPrecision(15)).toString();
    if (/e/.test(s)) {
      const m = s.match(/^(-?[\d.]+)e([+-])(\d+)$/);
      s = m[1] + 'E' + m[2] + (m[3].length < 2 ? '0' + m[3] : m[3]);
    }
  }
  if (loc === 'pt') s = s.replace('.', ',');
  return s;
}

// ---------- complex numbers (Excel IM* functions use text "a+bi")
function fmtCx(z) {
  const f = v => { const s = Number(v.toPrecision(15)).toString(); return s.replace(/e\+?/, 'E+').replace('E+-', 'E-'); };
  const re = z.re, im = z.im;
  if (im === 0) return f(re);
  let ims = (im === 1) ? '' : (im === -1) ? '-' : f(im);
  if (re === 0) return ims + 'i';
  return f(re) + (im > 0 ? '+' : '') + ims + 'i';
}
function toCx(x) {
  x = scal(x);
  if (x instanceof Cx) return x;
  if (isErr(x)) return x;
  if (typeof x === 'number') return new Cx(x, 0);
  if (x === null || x === '') return new Cx(0, 0);
  if (typeof x === 'boolean') return ERRS['#VALUE!'];
  const s = String(x).trim().replace(/E\+/gi, 'e+').replace(/E-/gi, 'e-');
  let m = s.match(/^([+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)?(?:([+-])((?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)?([ij]))?$/i);
  if (m && (m[1] !== undefined || m[4])) {
    const re = m[1] !== undefined ? Number(m[1]) : 0;
    if (!m[4]) return new Cx(re, 0);
    const mag = m[3] !== undefined ? Number(m[3]) : 1;
    return new Cx(re, m[2] === '-' ? -mag : mag);
  }
  m = s.match(/^([+-]?)((?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)?([ij])$/i);
  if (m) { const mag = m[2] !== undefined ? Number(m[2]) : 1; return new Cx(0, m[1] === '-' ? -mag : mag); }
  return ERRS['#NUM!'];
}
function cxLift(f, n) {
  return (...args) => {
    const vals = args.map(a => D(a));
    if (vals.some(isArr)) {   // broadcast
      let shape = vals.find(isArr);
      return shape.map((row, i) => row.map((_, j) => {
        const sub = vals.map(v => isArr(v) ? (v[i] ? v[i][j] : ERRS['#N/A']) : v);
        return f(...sub.map(toCx).map((z, k) => (k < n ? z : sub[k])));
      }));
    }
    const zs = [];
    for (let k = 0; k < vals.length; k++) {
      if (k < n) { const z = toCx(vals[k]); if (isErr(z)) return z; zs.push(z); }
      else zs.push(vals[k]);
    }
    return f(...zs);
  };
}
const cmul = (a, b) => new Cx(a.re * b.re - a.im * b.im, a.re * b.im + a.im * b.re);
const cdiv = (a, b) => { const d = b.re * b.re + b.im * b.im; if (d === 0) return ERRS['#NUM!']; return new Cx((a.re * b.re + a.im * b.im) / d, (a.im * b.re - a.re * b.im) / d); };
function cpow(z, n) {
  if (z.re === 0 && z.im === 0) return n > 0 ? new Cx(0, 0) : ERRS['#NUM!'];
  if (Number.isInteger(n) && Math.abs(n) <= 64) {
    let r = new Cx(1, 0), b = z, k = Math.abs(n);
    while (k) { if (k & 1) r = cmul(r, b); b = cmul(b, b); k >>= 1; }
    return n < 0 ? cdiv(new Cx(1, 0), r) : r;
  }
  const m = Math.pow(Math.hypot(z.re, z.im), n), a = Math.atan2(z.im, z.re) * n;
  return new Cx(m * Math.cos(a), m * Math.sin(a));
}

// ---------- wildcard / criteria
function wildRe(p) {
  let s = '';
  for (let i = 0; i < p.length; i++) {
    const ch = p[i];
    if (ch === '~' && i + 1 < p.length) { s += p[++i].replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
    else if (ch === '*') s += '.*'; else if (ch === '?') s += '.';
    else s += ch.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }
  return new RegExp('^' + s + '$', 'i');
}
function criteria(c) {
  c = scal(c);
  if (typeof c === 'number' || typeof c === 'boolean') return v => cmp(v, c) === 0 && typeRank(v) === typeRank(c);
  c = c === null ? '' : String(c);
  const m = c.match(/^(<=|>=|<>|<|>|=)?(.*)$/);
  const op = m[1] || '=', rhsS = m[2];
  let rhsN = rhsS;
  if (F.locale === 'pt' && /^-?[\d.]*,\d+(E[+-]?\d+)?$/i.test(rhsS.trim())) rhsN = rhsS.replace(/\./g, '').replace(',', '.');
  const rn = rhsN.trim() !== '' && !isNaN(Number(rhsN)) ? Number(rhsN) : null;
  if (rn !== null) {
    return v => {
      if (typeof v !== 'number') return op === '<>';
      const d = v - rn;
      return op === '=' ? d === 0 : op === '<>' ? d !== 0 : op === '<' ? d < 0 : op === '>' ? d > 0 : op === '<=' ? d <= 0 : d >= 0;
    };
  }
  if (op === '=' || op === '<>') {
    const re = wildRe(rhsS);
    const empty = rhsS === '';
    return v => {
      let hit = empty ? (v === null || v === '') : (typeof v === 'string' && re.test(v));
      return op === '=' ? hit : !hit;
    };
  }
  return v => { if (typeof v !== 'string') return false; const k = cmp(v, rhsS); return op === '<' ? k < 0 : op === '>' ? k > 0 : op === '<=' ? k <= 0 : k >= 0; };
}
function vec(x) { x = D(x); if (!isArr(x)) return [x]; const o = []; for (const r of x) for (const v of r) o.push(v); return o; }

// ---------- number formatting (Excel codes)
const fmtCache = new Map();
function splitSections(code) {
  const out = []; let cur = '', q = false;
  for (let i = 0; i < code.length; i++) {
    const ch = code[i];
    if (ch === '"') q = !q;
    if (ch === '\\' && !q) { cur += ch + (code[i + 1] || ''); i++; continue; }
    if (ch === ';' && !q) { out.push(cur); cur = ''; continue; }
    cur += ch;
  }
  out.push(cur);
  return out;
}
function parseSection(sec) {
  // returns {pre, post, intPh, dec, decOpt, pct, sci, expDigits, expSign, thou, scale, text, cond}
  let cond = null;
  sec = sec.replace(/\[(>=|<=|<>|<|>|=)(-?[\d.]+)\]/, (m, o, v) => { cond = [o, Number(v)]; return ''; });
  sec = sec.replace(/\[[^\]]*\]/g, '');
  const toks = [];
  for (let i = 0; i < sec.length; i++) {
    const ch = sec[i];
    if (ch === '"') { let j = sec.indexOf('"', i + 1); if (j < 0) j = sec.length; toks.push({ lit: sec.slice(i + 1, j) }); i = j; continue; }
    if (ch === '\\') { toks.push({ lit: sec[i + 1] || '' }); i++; continue; }
    if (ch === '_') { toks.push({ lit: ' ' }); i++; continue; }
    if (ch === '*') { i++; continue; }
    if ((ch === 'E' || ch === 'e') && (sec[i + 1] === '+' || sec[i + 1] === '-')) { toks.push({ e: sec[i + 1] }); i++; continue; }
    if ('0#?.,%@'.includes(ch)) { toks.push({ p: ch }); continue; }
    toks.push({ lit: ch });
  }
  const f = { pre: '', post: '', intPh: '', decPh: '', expPh: '', pct: 0, sci: false, expSign: '+', thou: false, scale: 0, text: false, cond };
  let stage = 0; // 0 before number, 1 int, 2 dec, 3 exp, 4 after
  let seenNum = false;
  for (let k = 0; k < toks.length; k++) {
    const t = toks[k];
    if (t.lit !== undefined) {
      if (stage === 0) f.pre += t.lit; else { f.post += t.lit; if (stage < 4) stage = 4; }
      continue;
    }
    if (t.p === '@') { f.text = true; if (stage === 0) { stage = 4; } continue; }
    if (t.p === '%') { f.pct++; if (stage === 0) f.pre += '%'; else { f.post += '%'; } continue; }
    if (t.e) { f.sci = true; f.expSign = t.e; stage = 3; continue; }
    if (t.p === '.') { if (stage <= 1) stage = 2; else if (stage === 4) f.post += '.'; continue; }
    if (t.p === ',') {
      if (stage === 1) {
        // thousands sep or scaling: scaling if followed by no more digit placeholders in int part
        let more = false;
        for (let m = k + 1; m < toks.length; m++) { if (toks[m].p && '0#?'.includes(toks[m].p)) { more = true; break; } if (toks[m].p === '.' || toks[m].lit !== undefined) break; }
        if (more) f.thou = true; else f.scale++;
      } else if (stage === 2) { f.scale++; } else if (stage === 4) f.post += ','; else f.pre += ',';
      continue;
    }
    if ('0#?'.includes(t.p)) {
      if (stage === 4) { f.post += t.p === '0' ? '0' : ''; continue; }
      if (stage === 0) stage = 1;
      seenNum = true;
      if (stage === 1) f.intPh += t.p; else if (stage === 2) f.decPh += t.p; else if (stage === 3) f.expPh += t.p;
    }
  }
  f.hasNum = seenNum;
  return f;
}
function getFmt(code) {
  let r = fmtCache.get(code);
  if (!r) {
    const secs = splitSections(code);
    r = secs.map(parseSection);
    r.general = /^general$/i.test(code.trim()) || code === '';
    fmtCache.set(code, r);
  }
  return r;
}
// Excel rounds the 15-digit decimal half away from zero (4.925 → 4.93); toFixed alone rounds the binary value (4.92). x ≥ 0
function fixed(x, nd) {
  if (x && x < 1e15 && nd < 15) {
    const [m, e] = x.toExponential(14).split('e'), y = Math.round(+(m + 'e' + (+e + nd)));
    if (y <= Number.MAX_SAFE_INTEGER) x = +(y + 'e-' + nd);
  }
  return x.toFixed(Math.min(nd, 20));
}
function groupThou(s, sep) { return s.replace(/\B(?=(\d{3})+(?!\d))/g, sep); }
const condOk = ([o, b], x) => o === '>' ? x > b : o === '<' ? x < b : o === '>=' ? x >= b : o === '<=' ? x <= b : o === '=' ? x === b : x !== b;
function fmtNumber(x, code, loc) {
  const dsep = loc === 'pt' ? ',' : '.', tsep = loc === 'pt' ? '.' : ',';
  if (code === undefined || code === null) code = 'General';
  const secs = getFmt(code);
  if (secs.general || !secs[0]) return genDisp(x, loc);
  let sec = secs[0], neg = false;
  if (secs.some(s => s.cond)) {
    // as in Excel: the conditions are tried in order, the section without one takes the rest,
    // and the minus sign is left out only where the condition admits no positive number
    const S = secs.slice(0, 3), C = S.map((s, k) => s.cond || (k ? null : ['>', 0]));
    let k = C.findIndex(c => c && condOk(c, x));
    if (k < 0) k = C.findIndex(c => !c);
    if (k < 0) return genDisp(x, loc);
    sec = S[k];
    if (x < 0) {
      const c = C[k], o = S.length === 2 && C[0];
      neg = c ? (c[0] === '<' && c[1] <= 0) || (c[0] === '<=' && c[1] < 0) : !!o && ((/^>/.test(o[0]) && o[1] <= 0) || (o[0] === '<' && o[1] < 0));
      if (neg) x = -x;
    }
  } else if (secs.length >= 2) {
    if (x < 0) { sec = secs[1]; neg = true; x = -x; }
    else if (x === 0 && secs.length >= 3) sec = secs[2];
  }
  if (/general/i.test(sec.pre + sec.post) && !sec.hasNum) return genDisp(x, loc);
  if (!sec.hasNum) return sec.pre + sec.post;
  let sign = '';
  if (x < 0) { sign = '-'; x = -x; }
  x = x * Math.pow(100, sec.pct) / Math.pow(1000, sec.scale);
  let body;
  const nd = sec.decPh.length;
  if (sec.sci) {
    const nInt = Math.max(1, sec.intPh.length);
    const eng = sec.intPh.length > 1 && sec.intPh.includes('#');
    let e = 0, m = 0;
    if (x !== 0) {
      e = Math.floor(Math.log10(x));
      if (eng) e = Math.floor(e / nInt) * nInt;
      else e = e - (Math.max(1, sec.intPh.replace(/[#?]/g, '').length || 1) - 1);
      m = x / Math.pow(10, e);
      // rounding overflow
      let mr = Number(fixed(m, nd));
      const lim = eng ? Math.pow(10, nInt) : Math.pow(10, Math.max(1, sec.intPh.replace(/[#?]/g, '').length || 1));
      if (mr >= lim) { e += eng ? nInt : 1; m = x / Math.pow(10, e); }
    }
    let ms = fixed(m, nd);
    if (sec.decPh.includes('#')) ms = trimOpt(ms, sec.decPh);
    let [ip, dp] = ms.split('.');
    if (sec.intPh.replace(/[#?]/g, '').length === 0 && ip === '0' && x !== 0) ip = '0';
    body = ip + (dp !== undefined && dp !== '' ? dsep + dp : (nd > 0 && !sec.decPh.includes('#') ? dsep : (sec.decPh.length && dp === '' ? dsep : '')));
    const ae = Math.abs(e);
    let es = String(ae);
    while (es.length < sec.expPh.length) es = '0' + es;
    body += 'E' + (e < 0 ? '-' : (sec.expSign === '+' ? '+' : '')) + es;
  } else {
    let s = fixed(x, nd);
    if (Math.abs(x) >= 1e21) s = x.toLocaleString('en-US', { useGrouping: false, maximumFractionDigits: nd });
    if (sec.decPh.includes('#') || sec.decPh.includes('?')) s = trimOpt(s, sec.decPh);
    let [ip, dp] = s.split('.');
    const minInt = (sec.intPh.match(/0/g) || []).length;
    if (ip === '0' && minInt === 0) ip = '';
    while (ip.length < minInt) ip = '0' + ip;
    if (sec.thou) ip = groupThou(ip, tsep);
    // Excel prints "24," for 0.## when no decimal is left; the app drops the lone separator
    body = ip + (nd > 0 && dp ? dsep + dp : '');
  }
  if (sign && Number(body.replace(/[^\d]/g, '')) === 0 && !sec.sci) sign = '';
  return (neg ? '' : sign) + sec.pre + body + sec.post;
}
function trimOpt(s, decPh) {
  if (!s.includes('.')) return s;
  const mand = (decPh.match(/0/g) || []).length;
  let [ip, dp] = s.split('.');
  while (dp.length > mand && dp.endsWith('0')) dp = dp.slice(0, -1);
  return ip + '.' + dp;
}
function genDisp(x, loc) {   // General display in a cell (~11 chars)
  if (x === 0) return '0';
  const ax = Math.abs(x);
  let s;
  if (ax >= 1e11 || ax < 1e-5) {
    s = x.toExponential(5).replace(/\.?0+e/, 'e');
    const m = s.match(/^(-?[\d.]+)e([+-])(\d+)$/);
    s = m[1] + 'E' + m[2] + (m[3].length < 2 ? '0' + m[3] : m[3]);
  } else {
    const ip = Math.floor(Math.log10(ax)) + 1;
    const decs = Math.max(0, Math.min(9, 10 - Math.max(ip, 1)));
    s = x.toFixed(decs);
    if (s.includes('.')) s = s.replace(/0+$/, '').replace(/\.$/, '');
  }
  return loc === 'pt' ? s.replace('.', ',') : s;
}
function fmtValue(v, code, loc) {
  if (v === null || v === undefined) return '';
  if (isErr(v)) return v.c;
  if (typeof v === 'boolean') return loc === 'pt' ? (v ? 'VERDADEIRO' : 'FALSO') : (v ? 'TRUE' : 'FALSE');
  if (v instanceof Cx) { const s = fmtCx(v); return loc === 'pt' ? s.replace(/\./g, ',') : s; }
  if (typeof v === 'string') {
    const secs = code ? getFmt(code) : null;
    if (secs && secs.length >= 4) { const s4 = secs[3]; return s4.pre.replace('@', '') + v + s4.post; }
    return v;
  }
  if (isArr(v)) return fmtValue(scal(v), code, loc);
  return fmtNumber(v, code, loc);
}

// ---------- the function library
const F = {
  locale: 'en',
  MISSING: { missing: true },
  E: c => ERRS[c] || new XErr(c),
  isErr, Cx, Ref, XErr, ERRS, D, scal, toNum, str, fmtValue, fmtNumber, fmtCx, genNum,
  add: arith((a, b) => a + b), sub: arith((a, b) => a - b), mul: arith((a, b) => a * b),
  div: arith((a, b) => b === 0 ? ERRS['#DIV/0!'] : a / b),
  pow: arith((a, b) => { if (a === 0 && b === 0) return ERRS['#NUM!']; if (a === 0 && b < 0) return ERRS['#DIV/0!']; const r = Math.pow(a, b); return isNaN(r) ? ERRS['#NUM!'] : chk(r); }),
  neg: a => map1(D(a), x => { if (isErr(x)) return x; const n = toNum(x); return isErr(n) ? n : -n; }),
  pct: a => map1(D(a), x => { if (isErr(x)) return x; const n = toNum(x); return isErr(n) ? n : n / 100; }),
  cat: (a, b) => map2(D(a), D(b), (x, y) => { if (isErr(x)) return x; if (isErr(y)) return y; return str(x) + str(y); }),
  eq: comparer(k => k === 0), ne: comparer(k => k !== 0), lt: comparer(k => k < 0), gt: comparer(k => k > 0),
  le: comparer(k => k <= 0), ge: comparer(k => k >= 0),
  span: (a, b) => {
    if (!(a instanceof Ref) || !(b instanceof Ref) || a.s !== b.s) return ERRS['#REF!'];
    return new Ref(a.b, a.s, Math.min(a.r1, b.r1), Math.min(a.c1, b.c1), Math.max(a.r2, b.r2), Math.max(a.c2, b.c2));
  },
  UNION: (...xs) => { const o = []; for (const x of xs) for (const v of vec(x)) o.push([v]); return o; },
  ARR: x => D(x),
  SINGLE: x => scal(x),

  // ---- logic
  IF: (c, a, b) => {
    c = D(c);
    if (isArr(c)) {
      let A = null, Bv = null;
      return c.map((row, i) => row.map((cv, j) => {
        const t = truthy(cv); if (isErr(t)) return t;
        if (t) { if (A === null) A = a ? D(a()) : true; return isArr(A) ? (A[i] || A[0])[j] ?? (A[i] || A[0])[0] : A; }
        if (Bv === null) Bv = b ? D(b()) : false; return isArr(Bv) ? (Bv[i] || Bv[0])[j] ?? (Bv[i] || Bv[0])[0] : Bv;
      }));
    }
    const t = truthy(c); if (isErr(t)) return t;
    if (t) return a ? (a === F.MISSING ? 0 : a()) : true;
    return b ? b() : false;
  },
  IFERROR: (v, alt) => {
    v = D(v);
    if (isArr(v)) { let A = null; return v.map(r => r.map(x => isErr(x) ? (A === null ? (A = scal(alt())) : A) : x)); }
    return isErr(v) ? alt() : v;
  },
  IFNA: (v, alt) => { v = D(v); return (isErr(v) && v.c === '#N/A') ? alt() : v; },
  IFS: (...th) => { for (let i = 0; i + 1 < th.length; i += 2) { const t = truthy(th[i]()); if (isErr(t)) return t; if (t) return th[i + 1](); } return ERRS['#N/A']; },
  AND: (...a) => { let r = true, any = false; for (const [v] of flat(a)) { if (isErr(v)) return v; if (v === null || typeof v === 'string') continue; any = true; if (!(typeof v === 'boolean' ? v : toNum(v) !== 0)) r = false; } return any ? r : ERRS['#VALUE!']; },
  OR: (...a) => { let r = false, any = false; for (const [v] of flat(a)) { if (isErr(v)) return v; if (v === null || typeof v === 'string') continue; any = true; if (typeof v === 'boolean' ? v : toNum(v) !== 0) r = true; } return any ? r : ERRS['#VALUE!']; },
  NOT: a => map1(D(a), x => { const t = truthy(x); return isErr(t) ? t : !t; }),
  TRUE: () => true, FALSE: () => false,
  CHOOSE: (i, ...opts) => {
    const ia = D(i);
    if (isArr(ia)) { const cache = {}; return ia.map(r => r.map(k => { k = Math.floor(toNum(k)); if (!(k >= 1 && k <= opts.length)) return ERRS['#VALUE!']; if (!(k in cache)) cache[k] = scal(opts[k - 1]()); return cache[k]; })); }
    i = toNum(scal(i)); if (isErr(i)) return i; i = Math.floor(i); if (i < 1 || i > opts.length) return ERRS['#VALUE!']; return opts[i - 1](); },
  SWITCH: (...th) => { const v = scal(th[0]()); for (let i = 1; i + 1 < th.length; i += 2) if (cmp(v, scal(th[i]())) === 0) return th[i + 1](); return th.length % 2 === 0 ? th[th.length - 1]() : ERRS['#N/A']; },

  // ---- info
  ISNUMBER: a => map1(D(a), x => typeof x === 'number'),
  ISTEXT: a => map1(D(a), x => typeof x === 'string' || x instanceof Cx),
  ISBLANK: a => map1(D(a), x => x === null),
  ISERROR: a => map1(D(a), x => isErr(x)),
  ISERR: a => map1(D(a), x => isErr(x) && x.c !== '#N/A'),
  ISNA: a => map1(D(a), x => isErr(x) && x.c === '#N/A'),
  ISLOGICAL: a => map1(D(a), x => typeof x === 'boolean'),
  ISREF: a => a instanceof Ref,
  ISODD: a => map1(D(a), x => { const n = toNum(x); return isErr(n) ? n : Math.abs(Math.trunc(n)) % 2 === 1; }),
  ISEVEN: a => map1(D(a), x => { const n = toNum(x); return isErr(n) ? n : Math.abs(Math.trunc(n)) % 2 === 0; }),
  NA: () => ERRS['#N/A'],
  N: a => { const x = scal(a); return typeof x === 'number' ? x : typeof x === 'boolean' ? (x ? 1 : 0) : isErr(x) ? x : 0; },
  T: a => { const x = scal(a); return typeof x === 'string' ? x : ''; },

  // ---- math
  PI: () => Math.PI,
  SQRT: lift1(x => x < 0 ? ERRS['#NUM!'] : Math.sqrt(x)),
  ABS: lift1(Math.abs), EXP: lift1(Math.exp),
  LN: lift1(x => x <= 0 ? ERRS['#NUM!'] : Math.log(x)),
  LOG10: lift1(x => x <= 0 ? ERRS['#NUM!'] : Math.log10(x)),
  LOG: (x, b) => lift2((p, q) => (p <= 0 || q <= 0 || q === 1) ? ERRS['#NUM!'] : Math.log(p) / Math.log(q))(x, b === undefined || b === F.MISSING ? 10 : b),
  SIN: lift1(Math.sin), COS: lift1(Math.cos), TAN: lift1(Math.tan),
  ASIN: lift1(x => Math.abs(x) > 1 ? ERRS['#NUM!'] : Math.asin(x)), ACOS: lift1(x => Math.abs(x) > 1 ? ERRS['#NUM!'] : Math.acos(x)),
  ATAN: lift1(Math.atan), SINH: lift1(Math.sinh), COSH: lift1(Math.cosh), TANH: lift1(Math.tanh),
  ATANH: lift1(x => Math.abs(x) >= 1 ? ERRS['#NUM!'] : Math.atanh(x)), ASINH: lift1(Math.asinh), ACOSH: lift1(x => x < 1 ? ERRS['#NUM!'] : Math.acosh(x)),
  ATAN2: lift2((x, y) => (x === 0 && y === 0) ? ERRS['#DIV/0!'] : Math.atan2(y, x)),
  DEGREES: lift1(x => x * 180 / Math.PI), RADIANS: lift1(x => x * Math.PI / 180),
  INT: lift1(Math.floor), SIGN: lift1(Math.sign),
  MOD: lift2((a, b) => b === 0 ? ERRS['#DIV/0!'] : a - b * Math.floor(a / b)),
  POWER: (a, b) => F.pow(a, b),
  ROUND: (x, d) => lift2((v, n) => xround(v, n, 0))(x, d === undefined ? 0 : d),
  ROUNDUP: (x, d) => lift2((v, n) => xround(v, n, 1))(x, d === undefined ? 0 : d),
  ROUNDDOWN: (x, d) => lift2((v, n) => xround(v, n, -1))(x, d === undefined ? 0 : d),
  TRUNC: (x, d) => lift2((v, n) => xround(v, n, -1))(x, d === undefined || d === F.MISSING ? 0 : d),
  CEILING: (x, s) => lift2((v, g) => { if (g === 0) return 0; if (v > 0 && g < 0) return ERRS['#NUM!']; const q = v / g; return Math.ceil(Number(q.toPrecision(15))) * g; })(x, s === undefined ? 1 : s),
  FLOOR: (x, s) => lift2((v, g) => { if (g === 0) return v === 0 ? 0 : ERRS['#DIV/0!']; if (v > 0 && g < 0) return ERRS['#NUM!']; const q = v / g; return Math.floor(Number(q.toPrecision(15))) * g; })(x, s === undefined ? 1 : s),
  'CEILING_MATH': (x, s) => F.CEILING(x, s === undefined ? 1 : s),
  'FLOOR_MATH': (x, s) => F.FLOOR(x, s === undefined ? 1 : s),
  EVEN: lift1(x => { const c = Math.ceil(Math.abs(x) / 2) * 2; return x < 0 ? -c : c; }),
  ODD: lift1(x => { let c = Math.ceil(Math.abs(x)); if (c % 2 === 0) c++; return x < 0 ? -c : c; }),
  FACT: lift1(x => { x = Math.floor(x); if (x < 0) return ERRS['#NUM!']; let r = 1; for (let i = 2; i <= x; i++) r *= i; return r; }),

  // ---- aggregates
  SUM: (...a) => { const n = nums(a); if (isErr(n)) return n; let s = 0; for (const v of n) s += v; return s; },
  SUMSQ: (...a) => { const n = nums(a); if (isErr(n)) return n; let s = 0; for (const v of n) s += v * v; return s; },
  AVERAGE: (...a) => { const n = nums(a); if (isErr(n)) return n; if (!n.length) return ERRS['#DIV/0!']; let s = 0; for (const v of n) s += v; return s / n.length; },
  MAX: (...a) => { const n = nums(a); if (isErr(n)) return n; return n.length ? n.reduce((p, q) => q > p ? q : p, -Infinity) : 0; },
  MIN: (...a) => { const n = nums(a); if (isErr(n)) return n; return n.length ? n.reduce((p, q) => q < p ? q : p, Infinity) : 0; },
  COUNT: (...a) => { let k = 0; for (const [v, r] of flat(a)) { if (typeof v === 'number') k++; else if (!r && v !== null && !isErr(v) && !isErr(toNum(v))) k++; } return k; },
  COUNTA: (...a) => { let k = 0; for (const [v] of flat(a)) if (v !== null) k++; return k; },
  COUNTBLANK: a => vec(a).filter(v => v === null || v === '').length,
  PRODUCT: (...a) => { const n = nums(a); if (isErr(n)) return n; let s = 1; for (const v of n) s *= v; return s; },
  SUMPRODUCT: (...a) => {
    const arrs = a.map(x => { x = D(x); return isArr(x) ? x : [[x]]; });
    const h = arrs[0].length, w = arrs[0][0].length;
    for (const x of arrs) if (x.length !== h || x[0].length !== w) return ERRS['#VALUE!'];
    let s = 0;
    for (let i = 0; i < h; i++) for (let j = 0; j < w; j++) {
      let p = 1;
      for (const x of arrs) { const v = x[i][j]; if (isErr(v)) return v; p *= (typeof v === 'number') ? v : 0; }
      s += p;
    }
    return s;
  },
  LARGE: (a, k) => { const n = nums([a]); if (isErr(n)) return n; k = toNum(scal(k)); n.sort((x, y) => y - x); return (k < 1 || k > n.length) ? ERRS['#NUM!'] : n[Math.ceil(k) - 1]; },
  SMALL: (a, k) => { const n = nums([a]); if (isErr(n)) return n; k = toNum(scal(k)); n.sort((x, y) => x - y); return (k < 1 || k > n.length) ? ERRS['#NUM!'] : n[Math.ceil(k) - 1]; },
  RANK: (x, ref, ord) => { x = toNum(scal(x)); const n = nums([ref]); if (isErr(n)) return n; const asc = ord !== undefined && ord !== F.MISSING && toNum(scal(ord)) !== 0; if (!n.includes(x)) return ERRS['#N/A']; return 1 + n.filter(v => asc ? v < x : v > x).length; },
  COUNTIF: (r, c) => { const t = criteria(c); return vec(r).filter(t).length; },
  COUNTIFS: (...a) => { const vs = []; for (let i = 0; i < a.length; i += 2) vs.push([vec(a[i]), criteria(a[i + 1])]); let k = 0; for (let j = 0; j < vs[0][0].length; j++) if (vs.every(([v, t]) => t(v[j]))) k++; return k; },
  SUMIF: (r, c, s) => { const t = criteria(c), rv = vec(r), sv = s === undefined ? rv : vec(s); let tot = 0; rv.forEach((v, i) => { if (t(v) && typeof sv[i] === 'number') tot += sv[i]; }); return tot; },
  SUMIFS: (s, ...a) => { const sv = vec(s); const vs = []; for (let i = 0; i < a.length; i += 2) vs.push([vec(a[i]), criteria(a[i + 1])]); let tot = 0; sv.forEach((v, j) => { if (typeof v === 'number' && vs.every(([vv, t]) => t(vv[j]))) tot += v; }); return tot; },
  MINIFS: (s, ...a) => ifsAgg(s, a, (x, y) => Math.min(x, y)),
  MAXIFS: (s, ...a) => ifsAgg(s, a, (x, y) => Math.max(x, y)),
  AVERAGEIF: (r, c, s) => { const t = criteria(c), rv = vec(r), sv = s === undefined ? rv : vec(s); let tot = 0, k = 0; rv.forEach((v, i) => { if (t(v) && typeof sv[i] === 'number') { tot += sv[i]; k++; } }); return k ? tot / k : ERRS['#DIV/0!']; },
  SLOPE: (y, x) => regress(y, x).m, INTERCEPT: (y, x) => regress(y, x).b, RSQ: (y, x) => regress(y, x).r2,
  STDEV: (...a) => { const n = nums(a); if (isErr(n)) return n; if (n.length < 2) return ERRS['#DIV/0!']; const m = n.reduce((p, q) => p + q, 0) / n.length; return Math.sqrt(n.reduce((p, q) => p + (q - m) * (q - m), 0) / (n.length - 1)); },

  // ---- lookup
  ROW: r => r instanceof Ref ? (r.single() ? r.r1 : Array.from({ length: r.h }, (_, i) => [r.r1 + i])) : ERRS['#VALUE!'],
  COLUMN: r => r instanceof Ref ? (r.single() ? r.c1 : [Array.from({ length: r.w }, (_, i) => r.c1 + i)]) : ERRS['#VALUE!'],
  ROWS: r => r instanceof Ref ? r.h : (isArr(D(r)) ? D(r).length : 1),
  COLUMNS: r => r instanceof Ref ? r.w : (isArr(D(r)) ? D(r)[0].length : 1),
  INDEX: (a, r, c) => {
    r = (r === undefined || r === F.MISSING) ? 0 : toNum(scal(r));
    c = (c === undefined || c === F.MISSING) ? 0 : toNum(scal(c));
    if (isErr(r)) return r; if (isErr(c)) return c;
    r = Math.trunc(r); c = Math.trunc(c);
    if (a instanceof Ref) {
      const h = a.h, w = a.w;
      if (h === 1 && c === 0 && r > 0 && w > 1) { c = r; r = 0; }
      else if (w === 1 && c === 0) { /* column vector */ }
      if (r < 0 || c < 0 || r > h || c > w) return ERRS['#REF!'];
      if (w === 1 && c === 0 && r > 0) c = 1;
      if (h === 1 && r === 0 && c > 0) r = 1;
      const R1 = r === 0 ? a.r1 : a.r1 + r - 1, R2 = r === 0 ? a.r2 : R1;
      const C1 = c === 0 ? a.c1 : a.c1 + c - 1, C2 = c === 0 ? a.c2 : C1;
      return new Ref(a.b, a.s, R1, C1, R2, C2);
    }
    a = D(a);
    if (isErr(a)) return a;
    if (!isArr(a)) return (r <= 1 && c <= 1) ? a : ERRS['#REF!'];
    const h = a.length, w = a[0].length;
    if (h === 1 && c === 0 && r > 0 && w > 1) { c = r; r = 1; }
    if (w === 1 && c === 0) c = 1;
    if (r > h || c > w || r < 0 || c < 0) return ERRS['#REF!'];
    if (r === 0) return a.map(row => [row[c - 1]]);
    if (c === 0) return [a[r - 1].slice()];
    return a[r - 1][c - 1];
  },
  MATCH: (x, a, t) => {
    x = scal(x); if (isErr(x)) return x;
    t = (t === undefined || t === F.MISSING) ? 1 : toNum(scal(t));
    const v = vec(a);
    if (t === 0) {
      if (typeof x === 'string' && /[*?~]/.test(x)) { const re = wildRe(x); for (let i = 0; i < v.length; i++) if (typeof v[i] === 'string' && re.test(v[i])) return i + 1; return ERRS['#N/A']; }
      for (let i = 0; i < v.length; i++) { const y = v[i]; if (y === null || isErr(y)) continue; if (typeRank(y) === typeRank(x) && cmp(y, x) === 0) return i + 1; }
      return ERRS['#N/A'];
    }
    return approx(x, v, t > 0 ? 1 : -1);
  },
  LOOKUP: (x, lv, rv) => {
    x = scal(x); if (isErr(x)) return x;
    let L = D(lv);
    if (rv === undefined) { if (!isArr(L)) L = [[L]]; const h = L.length, w = L[0].length; if (w > h) { rv = [L[h - 1]]; L = [L[0]]; } else { rv = L.map(r => [r[w - 1]]); L = L.map(r => [r[0]]); } }
    const v = vec(L), R = vec(rv);
    const i = approx(x, v, 1);
    if (isErr(i)) return i;
    return R[i - 1] === undefined ? ERRS['#N/A'] : R[i - 1];
  },
  VLOOKUP: (x, tbl, col, mode) => {
    x = scal(x); const T = D(tbl); col = toNum(scal(col));
    const exact = mode !== undefined && mode !== F.MISSING && !truthy(mode);
    const first = T.map(r => r[0]);
    const i = exact ? F.MATCH(x, [first].map(r => r.map(v => v)).length ? first.map(v => [v]) : [], 0) : approx(x, first, 1);
    if (isErr(i)) return i; if (col < 1 || col > T[0].length) return ERRS['#REF!'];
    return T[i - 1][col - 1];
  },
  HLOOKUP: (x, tbl, row, mode) => {
    x = scal(x); const T = D(tbl); row = toNum(scal(row));
    const exact = mode !== undefined && mode !== F.MISSING && !truthy(mode);
    const i = exact ? F.MATCH(x, [T[0]], 0) : approx(x, T[0], 1);
    if (isErr(i)) return i; return T[row - 1][i - 1];
  },
  INDIRECT: function (txt) { return this.__book ? ERRS['#REF!'] : ERRS['#REF!']; },   // replaced per book
  OFFSET: (r, dr, dc, h, w) => {
    if (!(r instanceof Ref)) return ERRS['#VALUE!'];
    dr = toNum(scal(dr)); dc = toNum(scal(dc));
    h = (h === undefined || h === F.MISSING) ? r.h : toNum(scal(h)); w = (w === undefined || w === F.MISSING) ? r.w : toNum(scal(w));
    const r1 = r.r1 + dr, c1 = r.c1 + dc;
    if (r1 < 1 || c1 < 1 || h < 1 || w < 1) return ERRS['#REF!'];
    return new Ref(r.b, r.s, r1, c1, r1 + h - 1, c1 + w - 1);
  },
  TRANSPOSE: a => { a = D(a); if (!isArr(a)) return a; return a[0].map((_, j) => a.map(r => r[j])); },

  // ---- text
  LEN: a => map1(D(a), x => isErr(x) ? x : str(x).length),
  LEFT: (a, n) => map2(D(a), n === undefined ? 1 : D(n), (x, k) => isErr(x) ? x : str(x).slice(0, toNum(k))),
  RIGHT: (a, n) => map2(D(a), n === undefined ? 1 : D(n), (x, k) => { if (isErr(x)) return x; const s = str(x); k = toNum(k); return k ? s.slice(-k) : ''; }),
  MID: (a, st, n) => { const s = str(scal(a)); st = toNum(scal(st)); n = toNum(scal(n)); return s.substr(st - 1, n); },
  TRIM: a => map1(D(a), x => isErr(x) ? x : str(x).trim().replace(/ +/g, ' ')),
  LOWER: a => map1(D(a), x => isErr(x) ? x : str(x).toLowerCase()),
  UPPER: a => map1(D(a), x => isErr(x) ? x : str(x).toUpperCase()),
  PROPER: a => map1(D(a), x => isErr(x) ? x : str(x).toLowerCase().replace(/(^|[^a-zà-ú])([a-zà-ú])/g, (m, p, c) => p + c.toUpperCase())),
  CONCATENATE: (...a) => { let s = ''; for (let x of a) { x = scal(x); if (isErr(x)) return x; s += str(x); } return s; },
  CONCAT: (...a) => { let s = ''; for (const [x] of flat(a)) { if (isErr(x)) return x; s += str(x); } return s; },
  TEXTJOIN: (d, ig, ...a) => { d = str(scal(d)); ig = truthy(ig); const p = []; for (const [x] of flat(a)) { if (isErr(x)) return x; const s = str(x); if (ig && s === '') continue; p.push(s); } return p.join(d); },
  REPT: (a, n) => str(scal(a)).repeat(Math.max(0, Math.floor(toNum(scal(n))))),
  SEARCH: (f, w, st) => map2(D(f), D(w), (ff, ww) => {
    if (isErr(ff)) return ff; if (isErr(ww)) return ww;
    const s = str(ww), p = str(ff); const start = (st === undefined ? 1 : toNum(scal(st))) - 1;
    if (/[*?]/.test(p)) { const re = new RegExp(wildRe(p).source.slice(1, -1), 'i'); const m = re.exec(s.slice(start)); return m ? m.index + start + 1 : ERRS['#VALUE!']; }
    const i = s.toLowerCase().indexOf(p.toLowerCase(), start); return i < 0 ? ERRS['#VALUE!'] : i + 1;
  }),
  FIND: (f, w, st) => map2(D(f), D(w), (ff, ww) => { if (isErr(ff)) return ff; if (isErr(ww)) return ww; const i = str(ww).indexOf(str(ff), (st === undefined ? 1 : toNum(scal(st))) - 1); return i < 0 ? ERRS['#VALUE!'] : i + 1; }),
  SUBSTITUTE: (t, o, n, k) => { t = str(scal(t)); o = str(scal(o)); n = str(scal(n)); if (!o) return t; if (k === undefined) return t.split(o).join(n); k = toNum(scal(k)); let c = 0; return t.replace(new RegExp(o.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g'), m => (++c === k ? n : m)); },
  VALUE: a => { const x = scal(a); const n = toNum(typeof x === 'string' && F.locale === 'pt' ? x.replace(/\./g, '').replace(',', '.') : x); return n; },
  TEXT: (v, f) => map2(D(v), D(f), (x, code) => { if (isErr(x)) return x; if (typeof x !== 'number') { const n = toNum(x); if (isErr(n)) return str(x); x = n; } return fmtNumber(x, str(code), F.locale); }),
  FIXED: (v, d, nc) => {
    let x = toNum(scal(v)); if (isErr(x)) return x;
    d = (d === undefined || d === F.MISSING) ? 2 : toNum(scal(d));
    const noComma = nc !== undefined && nc !== F.MISSING && truthy(nc) === true;
    x = xround(x, d, 0);
    const code = (noComma ? '0' : '#,##0') + (d > 0 ? '.' + '0'.repeat(d) : '');
    return fmtNumber(x, code, F.locale);
  },
  CHAR: a => String.fromCharCode(toNum(scal(a))),
  UNICHAR: a => String.fromCodePoint(toNum(scal(a))),
  CODE: a => str(scal(a)).charCodeAt(0),
  EXACT: (a, b) => str(scal(a)) === str(scal(b)),

  // ---- complex
  COMPLEX: (re, im, suf) => map2(D(re), D(im), (a, b) => { if (isErr(a)) return a; if (isErr(b)) return b; const p = toNum(a), q = toNum(b); if (isErr(p)) return p; if (isErr(q)) return q; return new Cx(p, q); }),
  IMREAL: cxLift(z => z.re, 1), IMAGINARY: cxLift(z => z.im, 1),
  IMABS: cxLift(z => Math.hypot(z.re, z.im), 1),
  IMARGUMENT: cxLift(z => (z.re === 0 && z.im === 0) ? ERRS['#DIV/0!'] : Math.atan2(z.im, z.re), 1),
  IMCONJUGATE: cxLift(z => new Cx(z.re, -z.im), 1),
  IMSUB: cxLift((a, b) => new Cx(a.re - b.re, a.im - b.im), 2),
  IMDIV: cxLift((a, b) => cdiv(a, b), 2),
  IMPOWER: cxLift((z, n) => { n = toNum(scal(n)); return isErr(n) ? n : cpow(z, n); }, 1),
  IMSQRT: cxLift(z => cpow(z, 0.5), 1),
  IMEXP: cxLift(z => { const e = Math.exp(z.re); return new Cx(e * Math.cos(z.im), e * Math.sin(z.im)); }, 1),
  IMLN: cxLift(z => (z.re === 0 && z.im === 0) ? ERRS['#NUM!'] : new Cx(Math.log(Math.hypot(z.re, z.im)), Math.atan2(z.im, z.re)), 1),
  IMLOG10: cxLift(z => new Cx(Math.log(Math.hypot(z.re, z.im)) / Math.LN10, Math.atan2(z.im, z.re) / Math.LN10), 1),
  IMSIN: cxLift(z => new Cx(Math.sin(z.re) * Math.cosh(z.im), Math.cos(z.re) * Math.sinh(z.im)), 1),
  IMCOS: cxLift(z => new Cx(Math.cos(z.re) * Math.cosh(z.im), -Math.sin(z.re) * Math.sinh(z.im)), 1),
  IMSUM: (...a) => { let re = 0, im = 0; for (const [v] of flat(a)) { if (v === null) continue; const z = toCx(v); if (isErr(z)) return z; re += z.re; im += z.im; } return new Cx(re, im); },
  IMPRODUCT: (...a) => {
    const vals = a.map(x => D(x));
    if (vals.length === 2 && (isArr(vals[0]) || isArr(vals[1])) && !(vals[0] instanceof Ref)) {
      // broadcast element-wise (dynamic array behaviour with two arrays of same shape)
      return map2(vals[0], vals[1], (x, y) => { const p = toCx(x), q = toCx(y); if (isErr(p)) return p; if (isErr(q)) return q; return cmul(p, q); });
    }
    let r = new Cx(1, 0);
    for (const [v] of flat(a)) { if (v === null) continue; const z = toCx(v); if (isErr(z)) return z; r = cmul(r, z); }
    return r;
  },
};
function ifsAgg(s, a, f) {
  const sv = vec(s); const vs = [];
  for (let i = 0; i < a.length; i += 2) vs.push([vec(a[i]), criteria(a[i + 1])]);
  let r = null;
  sv.forEach((v, j) => { if (typeof v === 'number' && vs.every(([vv, t]) => t(vv[j]))) r = r === null ? v : f(r, v); });
  return r === null ? 0 : r;
}
function regress(y, x) {
  const Y = vec(y), X = vec(x); const px = [], py = [];
  for (let i = 0; i < Y.length; i++) { if (isErr(Y[i])) return { m: Y[i], b: Y[i], r2: Y[i] }; if (isErr(X[i])) return { m: X[i], b: X[i], r2: X[i] }; if (typeof Y[i] === 'number' && typeof X[i] === 'number') { px.push(X[i]); py.push(Y[i]); } }
  const n = px.length; if (n < 2) { const e = ERRS['#DIV/0!']; return { m: e, b: e, r2: e }; }
  const mx = px.reduce((p, q) => p + q, 0) / n, my = py.reduce((p, q) => p + q, 0) / n;
  let sxy = 0, sxx = 0, syy = 0;
  for (let i = 0; i < n; i++) { sxy += (px[i] - mx) * (py[i] - my); sxx += (px[i] - mx) ** 2; syy += (py[i] - my) ** 2; }
  if (sxx === 0) { const e = ERRS['#DIV/0!']; return { m: e, b: e, r2: e }; }
  const m = sxy / sxx;
  return { m, b: my - m * mx, r2: syy === 0 ? ERRS['#DIV/0!'] : (sxy * sxy) / (sxx * syy) };
}
function approx(x, v, dir) {   // MATCH type 1 / -1 and LOOKUP (binary search like Excel)
  const tr = typeRank(x);
  if (dir > 0) {
    let lo = 0, hi = v.length - 1, best = -1;
    // Excel binary search over same-type values (skips errors/blank)
    while (lo <= hi) {
      let mid = (lo + hi) >> 1, m = mid;
      while (m >= lo && (v[m] === null || isErr(v[m]) || typeRank(v[m]) !== tr)) m--;
      if (m < lo) { lo = mid + 1; continue; }
      const k = cmp(v[m], x);
      if (k <= 0) { best = m; lo = mid + 1; } else hi = m - 1;
    }
    return best < 0 ? ERRS['#N/A'] : best + 1;
  }
  let best = -1;
  for (let i = 0; i < v.length; i++) { const y = v[i]; if (y === null || isErr(y) || typeRank(y) !== tr) continue; if (cmp(y, x) >= 0) best = i; else break; }
  return best < 0 ? ERRS['#N/A'] : best + 1;
}
function xround(v, n, mode) {
  n = Math.trunc(n);
  const p = Math.pow(10, n);
  const sgn = v < 0 ? -1 : 1, a = Math.abs(v);
  const scaled = Number((a * p).toPrecision(15));
  let r = mode === 0 ? Math.floor(scaled + 0.5) : mode > 0 ? Math.ceil(scaled) : Math.floor(scaled);
  return sgn * r / p;
}

// ---------- Book (one loaded workbook)
class Book {
  constructor(meta, mk, order, cached) {
    if (order && order.d) { let x = 0; order = order.d.map(d => (x += d)); }   // stored as steps between ids
    this.meta = meta; this.order = order; this.cached = cached;
    const book = this;
    this.F = Object.create(F);
    this.F.INDIRECT = (t, a1) => book.indirect(scal(t));
    const made = mk(this.F);
    if (made && made.T) { this.f = made.f; this.T = made.T; this.K = made.K; this.P = made.P; }   // compact form: templates + cells using them
    else { this.f = made; this._mksrc = String(mk); }
    this.consts = new Map();
    this.base = new Map();
    this.vals = new Map(); this.stamp = new Map(); this.gen = 1; this.busy = new Set();
    this.rcache = new Map();
    this.sidx = {};
    meta.sheets.forEach((s, i) => {
      this.sidx[s.name.toLowerCase()] = i;
      for (const c of s.cells) {
        if (c[4] !== 'f' && c[4] !== undefined && c[4] !== null) { const id = cid(i, c[0], c[1]); const v = c[4] === '\u0001f' ? 'f' : c[4]; this.consts.set(id, v); this.base.set(id, v); }
        else if (c[5] === 1 && c[4] == null) this.base.set(cid(i, c[0], c[1]), null);   // empty input cell
      }
    });
    // a chosen cell with a formula of its own (c[5] === 2): the calculated value holds until the user picks another
    meta.sheets.forEach((s, i) => { for (const c of s.cells) if (c[5] === 2) {
      const id = cid(i, c[0], c[1]), fn = this.f[id]; this.base.set(id, null);
      this.f[id] = B => { const o = B.consts.get(id); return o === null || o === undefined || o === '' ? fn(B) : o; };
    } });
    this.arrMember = new Map();    // cell -> [anchor, i, j]
    for (const [anc, r1, c1, r2, c2] of meta.arrays || []) {
      const s = Math.floor(anc / 10000000);
      for (let r = r1; r <= r2; r++) for (let c = c1; c <= c2; c++) {
        const id = cid(s, r, c);
        if (id !== anc) this.arrMember.set(id, [anc, r - r1, c - c1]);
      }
    }
  }
  R(s, r1, c1, r2, c2) { return new Ref(this, s, r1, c1, r2, c2); }
  // ---- growable point tables: a block of input rows (some still empty) that a multi-row range ends on.
  // Extra rows live at virtual row numbers; any range that ends on the table's last row also reads them,
  // and their formulas are the last row's, shifted down.
  growTables() {
    if (this._grow) return this._grow;
    const src = this._mksrc !== undefined ? this._mksrc : this.rangeSrc();
    const rng = new Map();   // "s,L" -> { top, cols }
    const re = /B\.R\((\d+),(\d+),(\d+),(\d+),(\d+)\)/g;
    let m;
    const scan = t => { re.lastIndex = 0; while ((m = re.exec(t))) { const [s, r1, c1, r2] = [+m[1], +m[2], +m[3], +m[4]]; if (r2 > r1) { const k = s + ',' + r2; const e = rng.get(k) || { top: 1e9, cols: new Set() }; e.top = Math.min(e.top, r1); e.cols.add(c1); rng.set(k, e); } } };
    scan(src); scan(JSON.stringify(this.meta.charts || []));
    const out = [];
    this.meta.sheets.forEach((sh, s) => {
      const byRow = new Map();
      for (const c of sh.cells) { if (!byRow.has(c[0])) byRow.set(c[0], new Map()); byRow.get(c[0]).set(c[1], c); }
      let j = 0;
      for (const [k, e] of rng) {
        const [ks, L] = k.split(',').map(Number);
        if (ks !== s || !byRow.has(L) || out.some(t => t.s === s && t.L === L)) continue;
        const rowL = byRow.get(L), top = e.top;
        // the table's columns: the run of occupied cells in the last row around a column the ranges read
        const anchor = [...e.cols].find(c => rowL.has(c));
        if (anchor === undefined) continue;
        let c1 = anchor, c2 = anchor;
        while (rowL.has(c1 - 1)) c1--;
        while (rowL.has(c2 + 1)) c2++;
        const ins = r => [...(byRow.get(r) || new Map()).values()].filter(c => c[5] === 1 && c[1] >= c1 && c[1] <= c2);
        const ic = ins(L).map(c => c[1]).join(',');
        if (!ic) continue;
        let ok = true, anyEmpty = false;
        for (let r = top; r <= L; r++) {
          const x = ins(r);
          if (x.map(c => c[1]).join(',') !== ic) { ok = false; break; }
          if (x.every(c => c[4] == null)) anyEmpty = true;
        }
        if (!ok || !anyEmpty || L - 1 < top) continue;
        // only when every row holds the same formulas, shifted: the next row is then the last one shifted again
        const g = { s, top: top, L: L - 1, c1, c2, base: L - 1 };
        const fl = (r, c) => this.f[cid(s, r, c)];
        if (![...rowL.values()].every(c => c[4] !== 'f' || c[1] < c1 || c[1] > c2 || (fl(L - 1, c[1]) && this.shiftCode(g, this.code(cid(s, L - 1, c[1])), 1) === this.code(cid(s, L, c[1]))))) continue;
        out.push({ s, top, L, c1, c2, base: 8000 + 200 * j++, n: 0, cells: [...rowL.values()].filter(c => c[1] >= c1 && c[1] <= c2) });
      }
    });
    return (this._grow = out);
  }
  // the code of one cell's formula, "B=>…", as xl2js compiled it (rebuilt from its template)
  code(id) {
    const k = this.K && this.K.get(id), fn = this.f[id];
    if (k === undefined) return fn ? String(fn) : '';
    const src = this.tsrc(k), r = Math.floor(id / 1000) % 10000, c = id % 1000;
    const P = this.P && this.P.get(id);
    return 'B=>' + src.replace(/\$p\[(\d+)\]/g, (a, n) => String(P[+n])).replace(/\$([irc])([+-]\d+)?/g, (a, v, d) => String((v === 'i' ? id : v === 'r' ? r : c) + (d ? +d : 0)));
  }
  tsrc(k) {
    const T = this._ts || (this._ts = []);
    if (T[k] === undefined) { const s = String(this.T[k]); T[k] = s.slice(s.indexOf('=>') + 2); }
    return T[k];
  }
  // the code of every formula holding a multi-cell range (what growTables looks for)
  rangeSrc() {
    const out = [];
    for (const [id, k] of this.K) if (this.tsrc(k).includes('B.R(')) out.push(this.code(id));
    for (const id in this.f) if (!this.K.has(+id)) out.push(String(this.f[id]));
    return out.join('\n');
  }
  growAt(s, r) { return this.growTables().find(t => t.s === s && t.L === r); }
  vrow(t, k) { return t.base + k; }        // virtual row number of extra point k (1-based)
  // row ρ of the table seen from extra point k: shifted down by k, past L into the virtual rows
  shiftRow(t, r, k) { const x = r + k; return x <= t.L ? x : t.base + (x - t.L); }
  shiftCode(t, code, k) {
    return code.replace(/B\.v\((\d+)\)/g, (all, x) => {
      x = +x; const s = Math.floor(x / 1e7), r = Math.floor(x / 1000) % 10000, cc = x % 1000;
      if (s !== t.s || r < t.top || r > t.L || cc < t.c1 || cc > t.c2) return all;
      return 'B.v(' + cid(s, this.shiftRow(t, r, k), cc) + ')';
    }).replace(/B\.R\((\d+),(\d+),(\d+),(\d+),(\d+)\)/g, (all, s, r1, c1, r2, c2) => {
      s = +s; r1 = +r1; r2 = +r2;
      if (s !== t.s || r1 !== r2 || r1 < t.top || r1 > t.L) return all;
      const r = this.shiftRow(t, r1, k); return `B.R(${s},${r},${c1},${r},${c2})`;
    });
  }
  setRows(t, n) {
    n = Math.max(0, Math.min(199, n | 0));
    while (t.n < n) {
      const k = ++t.n, vr = this.vrow(t, k);
      for (const c of t.cells) {
        const id = cid(t.s, vr, c[1]), lid = cid(t.s, t.L, c[1]);
        if (c[4] === 'f') {
          const fn = this.f[lid];
          if (!fn) continue;
          const code = this.shiftCode(t, this.code(lid), k);
          try { this.f[id] = new Function('F', 'return ' + code)(this.F); } catch (e) { }
        } else if (c[5] === 1) { this.consts.set(id, null); this.base.set(id, null); }
        else if (c[4] != null) {
          // a running number (#) keeps counting; anything else is copied
          const prev = this.consts.get(cid(t.s, t.L - 1, c[1])), v = this.consts.get(lid);
          let nv = typeof v === 'number' && typeof prev === 'number' ? v + (v - prev) * k : v;
          const mv = typeof v === 'string' && v.match(/^(.*?)(\d+)$/), mp = typeof prev === 'string' && prev.match(/^(.*?)(\d+)$/);
          if (mv && mp && mv[1] === mp[1]) nv = mv[1] + (+mv[2] + (mv[2] - mp[2]) * k);   // 'Point 8' -> 'Point 9'
          this.consts.set(id, nv); this.base.set(id, nv);
        }
      }
    }
    while (t.n > n) {
      const vr = this.vrow(t, t.n--);
      for (const c of t.cells) { const id = cid(t.s, vr, c[1]); delete this.f[id]; this.consts.delete(id); this.base.delete(id); this.vals.delete(id); this.stamp.delete(id); }
    }
    this.rcache.clear();
  }
  arr(ref) {
    const key = ref.s + ',' + ref.r1 + ',' + ref.c1 + ',' + ref.r2 + ',' + ref.c2;
    const hit = this.rcache.get(key);
    if (hit && hit.g === this.gen) return hit.a;
    const out = [];
    for (let r = ref.r1; r <= ref.r2; r++) {
      const row = [];
      for (let c = ref.c1; c <= ref.c2; c++) row.push(this.v(cid(ref.s, r, c)));
      out.push(row);
    }
    if (this._grow && ref.r2 > ref.r1) for (const t of this._grow) {
      if (!t.n || t.s !== ref.s || t.L !== ref.r2 || ref.r1 < t.top || ref.c1 < t.c1 || ref.c2 > t.c2) continue;
      for (let k = 1; k <= t.n; k++) {
        const row = [], r = this.vrow(t, k);
        for (let c = ref.c1; c <= ref.c2; c++) row.push(this.v(cid(ref.s, r, c)));
        out.push(row);
      }
    }
    this.rcache.set(key, { g: this.gen, a: out });
    return out;
  }
  v(id) {
    const fn = this.f[id];
    if (fn === undefined) {
      const am = this.arrMember.get(id);
      if (am) { const a = this.v(am[0]); const full = this.vals.get(am[0] + 0.5); if (full && isArr(full)) { const row = full[am[1]]; return row && row[am[2]] !== undefined ? row[am[2]] : ERRS['#N/A']; } return null; }
      const c = this.consts.get(id);
      return c === undefined ? null : c;
    }
    if (this.stamp.get(id) === this.gen) return this.vals.get(id);
    if (this.busy.has(id)) return ERRS['#CIRC!'];
    this.busy.add(id);
    let x;
    try { x = fn(this); } catch (e) { x = ERRS['#VALUE!']; if (G.XL_DEBUG) console.warn(id, e); }
    if (x instanceof Ref) x = x.val();
    if (isArr(x)) {
      this.vals.set(id + 0.5, x);
      x = x.length && x[0].length ? x[0][0] : null;
      if (x instanceof Ref) x = x.val();
    }
    if (x === undefined) x = null;
    if (typeof x === 'number' && !isFinite(x)) x = ERRS['#NUM!'];
    if (x === F.MISSING) x = 0;
    this.busy.delete(id);
    this.vals.set(id, x); this.stamp.set(id, this.gen);
    return x;
  }
  calc() {
    this.gen++;
    F.locale = this.meta.lang;
    const fns = this.f;
    for (const id of this.order) { if (fns[id] !== undefined) this.v(id); }
  }
  set(id, val) { this.consts.set(id, val); }
  reset(id) { if (this.base.has(id)) this.consts.set(id, this.base.get(id)); }
  get(id) { const fn = this.f[id]; if (fn !== undefined && this.stamp.get(id) !== this.gen) return this.v(id); return this.v(id); }
  eval(code) {   // evaluate an expression compiled by xl2js (charts / DV)
    if (!code) return null;
    let fn = this._ecache && this._ecache.get(code);
    if (!fn) { fn = new Function('F', 'return B=>' + code)(this.F); (this._ecache || (this._ecache = new Map())).set(code, fn); }
    try { return D(fn(this)); } catch (e) { return ERRS['#VALUE!']; }
  }
  indirect(t) {
    if (typeof t !== 'string') return ERRS['#REF!'];
    const m = t.trim().match(/^(?:(?:'((?:[^']|'')+)'|([^!']+))!)?\$?([A-Za-z]{1,3})\$?(\d+)(?::\$?([A-Za-z]{1,3})\$?(\d+))?$/);
    if (!m) {
      const nm = this.meta.names && this.meta.names[t.trim().toLowerCase()];
      if (nm) return this.indirect(nm.replace(/^=/, ''));
      return ERRS['#REF!'];
    }
    const sheet = (m[1] || '').replace(/''/g, "'") || m[2];
    let s = 0;
    if (sheet) { s = this.sidx[sheet.toLowerCase()]; if (s === undefined) return ERRS['#REF!']; }
    else s = this._curSheet || 0;
    const col = x => { let n = 0; for (const ch of x.toUpperCase()) n = n * 26 + ch.charCodeAt(0) - 64; return n; };
    const r1 = +m[4], c1 = col(m[3]), r2 = m[6] ? +m[6] : r1, c2 = m[5] ? col(m[5]) : c1;
    return new Ref(this, s, Math.min(r1, r2), Math.min(c1, c2), Math.max(r1, r2), Math.max(c1, c2));
  }
}

G.XL = { F, Book, Ref, Cx, XErr, ERRS, cid, isErr, fmtValue, fmtNumber, fmtCx, toNum, scal, D, getFmt };
};
XLCORE(typeof window !== 'undefined' ? window : globalThis);
