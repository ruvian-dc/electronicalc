/* chart.js — gráficos XY/linha/barra em <canvas>, com escala log, 2 eixos Y e leitura por toque */
'use strict';
(function (G) {
const PALETTE = ['4472C4', 'ED7D31', 'A5A5A5', 'FFC000', '5B9BD5', '70AD47', '264478', '9E480E', '636363', '997300'];

function niceNum(range, round) {
  const exp = Math.floor(Math.log10(range)), f = range / Math.pow(10, exp);
  let nf;
  if (round) nf = f < 1.5 ? 1 : f < 3 ? 2 : f < 7 ? 5 : 10;
  else nf = f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10;
  return nf * Math.pow(10, exp);
}
function linTicks(lo, hi, n) {
  if (!(hi > lo)) { const d = Math.abs(lo) || 1; lo -= d * 0.5; hi += d * 0.5; }
  const step = niceNum(niceNum(hi - lo, false) / (n - 1), true);
  const a = Math.floor(lo / step) * step, b = Math.ceil(hi / step) * step;
  const t = [];
  for (let v = a; v <= b + step * 0.5; v += step) t.push(Math.abs(v) < step * 1e-9 ? 0 : v);
  return { lo: a, hi: b, ticks: t, step };
}
function logTicks(lo, hi) {
  const a = Math.floor(Math.log10(lo)), b = Math.ceil(Math.log10(hi));
  const t = []; for (let e = a; e <= b; e++) t.push(Math.pow(10, e));
  return { lo: Math.pow(10, a), hi: Math.pow(10, b), ticks: t };
}
const SI = [[1e12, 'T'], [1e9, 'G'], [1e6, 'M'], [1e3, 'k'], [1, ''], [1e-3, 'm'], [1e-6, 'µ'], [1e-9, 'n'], [1e-12, 'p'], [1e-15, 'f']];
function engSI(v) {
  if (v === 0) return '0';
  const a = Math.abs(v);
  for (const [m, p] of SI) if (a >= m * 0.9999999) return (+(v / m).toPrecision(4)).toString() + (p ? ' ' + p : '');
  return v.toExponential(3);
}
function eng(v, dec) {
  if (v === 0) return '0';
  const a = Math.abs(v);
  if (a >= 1e-3 && a < 1e4) {
    let s = (+v.toPrecision(dec || 4)).toString();
    return s;
  }
  for (const [m, p] of SI) if (a >= m * 0.9999999) { return (+(v / m).toPrecision(dec || 3)).toString() + p; }
  return v.toExponential(2);
}

let reading = null;   // the chart whose reading is on screen
document.addEventListener('pointerdown', e => { if (reading && !reading.el.contains(e.target)) reading.clear(); }, { passive: true });
// a line with many points, in the order of the axis
const long = s => { if (s.long === undefined) s.long = !s.noline && s.pts.length > 60 && s.pts.every((p, k) => typeof p[0] === 'number' && (!k || p[0] >= s.pts[k - 1][0])); return s.long; };
class Chart {
  constructor(el, spec, opts) {
    this.el = el; this.spec = spec; this.opts = opts || {};
    this.cv = document.createElement('canvas');
    this.tip = document.createElement('div'); this.tip.className = 'ch-tip';
    el.appendChild(this.cv); el.appendChild(this.tip);
    this.legend = document.createElement('div'); this.legend.className = 'ch-leg';
    el.appendChild(this.legend);
    this.hidden = new Set();
    this.bindRead();
  }
  // reading the points: the mouse reads as it passes; a finger that holds (or starts sideways) takes the chart, so the page
  // no longer scrolls under it, and slides from point to point. The reading stays after the finger leaves; a touch elsewhere clears it
  bindRead() {
    const cv = this.cv, at = e => { const r = cv.getBoundingClientRect(); this.hover(e.clientX - r.left, e.clientY - r.top); };
    let x0 = 0, y0 = 0, timer = 0, down = false, last = null;
    this.scrub = false;
    const grab = e => { clearTimeout(timer); this.scrub = true; at(e); };
    const end = () => { clearTimeout(timer); down = false; this.scrub = false; };
    cv.addEventListener('pointerdown', e => {
      if (reading && reading !== this) reading.clear();
      reading = this;
      if (e.pointerType === 'mouse' || (this.data && this.data.kind === 'hbar')) return at(e);
      down = true; x0 = e.clientX; y0 = e.clientY; last = e;
      clearTimeout(timer); timer = setTimeout(() => { if (down) grab(last); }, 170);
    });
    cv.addEventListener('pointermove', e => {
      if (e.pointerType === 'mouse') return at(e);
      if (!down) return;
      last = e;
      if (this.scrub) return at(e);
      const dx = Math.abs(e.clientX - x0), dy = Math.abs(e.clientY - y0);
      if (dx > 6 && dx > dy) grab(e); else if (dy > 10) end();   // up or down first: the page scrolls
    });
    cv.addEventListener('touchmove', e => { if (this.scrub && e.cancelable) e.preventDefault(); }, { passive: false });
    cv.addEventListener('contextmenu', e => { if (down || this.scrub) e.preventDefault(); });
    cv.addEventListener('pointerup', e => { if (e.pointerType !== 'mouse' && down) at(e); end(); });
    cv.addEventListener('pointercancel', end);
    cv.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') this.clear(); });
  }
  clear() { this.over = null; const box = this.el.closest('.sec'); if (box) box.classList.remove('reading'); this.cross = null; this.tip.style.display = 'none'; if (reading === this) reading = null; if (this.cv.isConnected) this.draw(); }
  setData(data) { this.data = data; this.cross = null; this.tip.style.display = 'none'; this.cv.style.touchAction = data.kind === 'hbar' ? '' : 'pan-y'; this.buildLegend(); this.draw(); }
  loc(s) { return this.data && this.data.dec === ',' ? String(s).replace('.', ',') : String(s); }
  buildLegend() {
    this.legend.innerHTML = '';
    this.data.series.forEach((s, i) => {
      if (!s.name) return;
      const b = document.createElement('span');
      b.className = 'ch-li' + (this.hidden.has(i) ? ' off' : '');
      b.innerHTML = `<i style="background:#${s.color}"></i>${escapeHtml(s.name).replace(/θJA\b/g, 'θ<sub>JA</sub>')}`;
      b.onclick = () => { this.hidden.has(i) ? this.hidden.delete(i) : this.hidden.add(i); this.cross = null; this.tip.style.display = 'none'; this.buildLegend(); this.draw(); };
      this.legend.appendChild(b);
    });
  }
  draw() {
    const d = this.data; if (!d) return;
    if (d.kind === 'hbar') return this.drawH();
    const dpr = window.devicePixelRatio || 1;
    const W = this.el.clientWidth || 320, H = this.opts.height || Math.round(Math.min(320, Math.max(220, W * 0.62)));
    this.cv.width = W * dpr; this.cv.height = H * dpr; this.cv.style.width = W + 'px'; this.cv.style.height = H + 'px';
    const g = this.cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const css = getComputedStyle(document.documentElement);
    const fg = css.getPropertyValue('--fg').trim() || '#222', grid = css.getPropertyValue('--grid').trim() || '#ddd', mute = css.getPropertyValue('--mute').trim() || '#777';
    g.clearRect(0, 0, W, H);
    g.font = '11px system-ui, sans-serif';
    const vis = d.series.filter((s, i) => !this.hidden.has(i));
    const isBar = d.kind === 'bar';
    // ranges
    const ax = { x: d.xaxis, y: d.yaxis, y2: d.y2axis };
    const rng = (k, sel) => {
      let lo = Infinity, hi = -Infinity;
      for (const s of vis) { if ((s.y2 ? 'y2' : 'y') !== k && k !== 'x') continue; for (const p of s.pts) { const v = sel(p); if (v === null || !isFinite(v)) continue; if (ax[k] && ax[k].log && v <= 0) continue; lo = Math.min(lo, v); hi = Math.max(hi, v); } }
      if (ax[k] && ax[k].min !== null && ax[k].min !== undefined) lo = ax[k].min;
      if (ax[k] && ax[k].max !== null && ax[k].max !== undefined) hi = ax[k].max;
      if (lo === Infinity) { lo = 0; hi = 1; }
      return [lo, hi];
    };
    const scale = (k, [lo, hi]) => {
      const a = ax[k] || {};
      if (a.log && lo > 0) { const t = logTicks(lo, hi); if (a.min != null) t.lo = a.min; if (a.max != null) t.hi = a.max; t.log = true; return t; }
      const t = linTicks(lo, hi, k === 'x' ? 6 : 6);
      if (a.min != null) t.lo = a.min; if (a.max != null) t.hi = a.max;
      t.ticks = t.ticks.filter(v => v >= t.lo - 1e-12 * Math.abs(t.hi - t.lo) && v <= t.hi + 1e-12 * Math.abs(t.hi - t.lo));
      return t;
    };
    let sx;
    if (isBar || d.categorical) {
      const n = Math.max(...vis.map(s => s.pts.length), 1);
      sx = { lo: -0.5, hi: n - 0.5, ticks: [], cats: d.cats || [] };
    } else sx = scale('x', rng('x', p => p[0]));
    const sy = scale('y', rng('y', p => p[1]));
    const hasY2 = vis.some(s => s.y2);
    const sy2 = hasY2 ? scale('y2', rng('y2', p => p[1])) : null;
    const digits = new Map();   // as many digits as the ticks need to be told apart ("12,9 12,9 13" → "12,85 12,9 12,95")
    const nDig = sc => { if (sc.log || !sc.ticks || sc.ticks.length < 2) return 3; let n = 3; const st = Math.abs(sc.ticks[1] - sc.ticks[0]); while (n < 9 && sc.ticks.some(t => Math.abs(+t.toPrecision(n) - t) > st * 0.02)) n++; return n; };
    for (const sc of [sx, sy, sy2]) if (sc) digits.set(sc, nDig(sc));
    const fmtT = (v, sc) => this.loc(eng(v, digits.get(sc) || 3));
    let wl = 0; for (const t of sy.ticks) wl = Math.max(wl, g.measureText(fmtT(t, sy)).width);
    let wr = 0; if (sy2) for (const t of sy2.ticks) wr = Math.max(wr, g.measureText(fmtT(t, sy2)).width);
    const padL = Math.ceil(wl) + 10 + (ax.y && ax.y.title ? 14 : 0), padR = sy2 ? Math.ceil(wr) + 10 + (ax.y2 && ax.y2.title ? 14 : 0) : 12;
    const padT = 8, padB = 22 + (ax.x && ax.x.title ? 14 : 0);
    const pw = W - padL - padR, ph = H - padT - padB;
    const X = v => {
      if (sx.log) return padL + (Math.log10(v) - Math.log10(sx.lo)) / (Math.log10(sx.hi) - Math.log10(sx.lo)) * pw;
      const t = (v - sx.lo) / (sx.hi - sx.lo); return padL + ((ax.x && ax.x.rev) ? 1 - t : t) * pw;
    };
    const Yf = s => v => {
      const r = s.log ? (Math.log10(v) - Math.log10(s.lo)) / (Math.log10(s.hi) - Math.log10(s.lo)) : (v - s.lo) / (s.hi - s.lo);
      return padT + (1 - r) * ph;
    };
    const Y = Yf(sy), Y2 = sy2 ? Yf(sy2) : null;
    this.geo = { X, Y, Y2, padL, padT, pw, ph, sx, sy, sy2 };
    // grid
    g.strokeStyle = grid; g.lineWidth = 1; g.fillStyle = mute;
    g.textAlign = 'right'; g.textBaseline = 'middle';
    for (const t of sy.ticks) { const y = Math.round(Y(t)) + 0.5; g.beginPath(); g.moveTo(padL, y); g.lineTo(padL + pw, y); g.stroke(); g.fillText(fmtT(t, sy), padL - 5, y); }
    if (sy.log) { g.globalAlpha = 0.45; for (let e = Math.log10(sy.lo); e < Math.log10(sy.hi); e++) for (let k = 2; k < 10; k++) { const y = Math.round(Y(k * Math.pow(10, e))) + 0.5; g.beginPath(); g.moveTo(padL, y); g.lineTo(padL + pw, y); g.stroke(); } g.globalAlpha = 1; }
    if (sy2) { g.textAlign = 'left'; for (const t of sy2.ticks) g.fillText(fmtT(t, sy2), padL + pw + 5, Y2(t)); }
    g.textAlign = 'center'; g.textBaseline = 'top';
    if (!isBar && !d.categorical) {
      let lastX = -1e9;
      for (const t of sx.ticks) { const x = Math.round(X(t)) + 0.5; g.beginPath(); g.moveTo(x, padT); g.lineTo(x, padT + ph); g.stroke(); const lab = fmtT(t, sx), w = g.measureText(lab).width; if (x - w / 2 > lastX + 4) { g.fillText(lab, x, padT + ph + 5); lastX = x + w / 2; } }
      if (sx.log) { g.globalAlpha = 0.45; for (let e = Math.log10(sx.lo); e < Math.log10(sx.hi); e++) for (let k = 2; k < 10; k++) { const x = Math.round(X(k * Math.pow(10, e))) + 0.5; g.beginPath(); g.moveTo(x, padT); g.lineTo(x, padT + ph); g.stroke(); } g.globalAlpha = 1; }
    } else {
      const n = Math.round(sx.hi + 0.5); const step = Math.max(1, Math.ceil(n * 40 / pw));
      for (let i = 0; i < n; i += step) { const lab = String(sx.cats[i] ?? i + 1); g.fillText(lab.length > 10 ? lab.slice(0, 9) + '…' : lab, X(i), padT + ph + 5); }
    }
    // zero line
    if (!sy.log && sy.lo < 0 && sy.hi > 0) { g.strokeStyle = mute; g.beginPath(); g.moveTo(padL, Math.round(Y(0)) + 0.5); g.lineTo(padL + pw, Math.round(Y(0)) + 0.5); g.stroke(); }
    g.strokeStyle = mute; g.strokeRect(padL + 0.5, padT + 0.5, pw, ph);
    // axis titles
    g.fillStyle = mute; g.font = '11px system-ui, sans-serif';
    if (ax.x && ax.x.title) { g.textAlign = 'center'; g.textBaseline = 'bottom'; g.fillText(ax.x.title, padL + pw / 2, H - 1); }
    if (ax.y && ax.y.title) { g.save(); g.translate(10, padT + ph / 2); g.rotate(-Math.PI / 2); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(ax.y.title, 0, 0); g.restore(); }
    if (sy2 && ax.y2 && ax.y2.title) { g.save(); g.translate(W - 8, padT + ph / 2); g.rotate(Math.PI / 2); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(ax.y2.title, 0, 0); g.restore(); }
    // series
    g.save(); g.beginPath(); g.rect(padL, padT, pw, ph); g.clip();
    const nb = vis.length;
    vis.forEach((s, si) => {
      const yf = s.y2 ? Y2 : Y;
      const col = '#' + s.color;
      g.strokeStyle = col; g.fillStyle = col; g.lineWidth = 2;
      g.setLineDash(s.dash && s.dash !== 'solid' ? [6, 4] : []);
      if (isBar) {
        const bw = Math.max(2, pw / (sx.hi - sx.lo) * 0.8 / nb);
        const y0 = yf(sy.log ? sy.lo : Math.max(sy.lo, Math.min(0, sy.hi)));
        s.pts.forEach((p, i) => { if (p[1] === null) return; const x = X(i) - bw * nb / 2 + bw * si; const y = yf(p[1]); g.fillRect(x, Math.min(y, y0), bw - 1, Math.abs(y0 - y)); });
        return;
      }
      if (!s.noline) {
        g.beginPath(); let pen = false;
        for (const p of s.pts) {
          const xv = d.categorical ? p[2] : p[0];
          if (p[1] === null || xv === null || !isFinite(p[1]) || (sy.log && p[1] <= 0) || (sx.log && xv <= 0)) { pen = false; continue; }
          const x = X(xv), y = yf(p[1]);
          if (!pen) { g.moveTo(x, y); pen = true; } else g.lineTo(x, y);
        }
        g.stroke();
      }
      g.setLineDash([]);
    });
    g.restore();
    // markers on top of every line: bigger, with a ring in the card colour so they stand out
    const ring = document.documentElement.classList.contains('dark') ? '#e7ebf0' : '#fff';
    vis.forEach(s => {
      if (isBar) return;
      const mk = s.marker && s.marker !== 'none' ? s.marker : (s.noline ? 'circle' : null);
      if (!mk || s.pts.length > 400) return;
      const many = s.pts.length > 40;   // dense series get smaller dots so the curve under them stays visible
      const yf = s.y2 ? Y2 : Y, rad = many ? (s.noline ? 3.6 : 2.8) : (s.noline ? 5.5 : 4);
      g.fillStyle = '#' + s.color; g.strokeStyle = ring; g.lineWidth = many ? 1 : 2;
      for (const p of s.pts) {
        const xv = d.categorical ? p[2] : p[0];
        if (p[1] === null || xv === null || !isFinite(p[1]) || (sy.log && p[1] <= 0) || (sx.log && xv <= 0)) continue;
        const x = X(xv), y = yf(p[1]);
        if (x < padL - rad || x > padL + pw + rad || y < padT - rad || y > padT + ph + rad) continue;
        g.beginPath();
        if (mk === 'square') g.rect(x - rad, y - rad, rad * 2, rad * 2);
        else if (mk === 'diamond') { g.moveTo(x, y - rad - 1); g.lineTo(x + rad + 1, y); g.lineTo(x, y + rad + 1); g.lineTo(x - rad - 1, y); g.closePath(); }
        else if (mk === 'triangle') { g.moveTo(x, y - rad - 1); g.lineTo(x + rad + 1, y + rad); g.lineTo(x - rad - 1, y + rad); g.closePath(); }
        else g.arc(x, y, rad, 0, 7);
        g.fill(); g.stroke();
      }
    });
    // the reading is drawn over the curves; with many points the finished drawing is kept, so the finger does not redraw them all
    const cross = () => {
      if (this.cross) {
        const { x, hits, xlab } = this.cross, card = css.getPropertyValue('--card').trim() || '#fff';
        if (isBar) { const bw = pw / (sx.hi - sx.lo); g.fillStyle = fg; g.globalAlpha = 0.09; g.fillRect(x - bw / 2, padT, bw, ph); g.globalAlpha = 1; }
        else {
          g.strokeStyle = fg; g.lineWidth = 1.5; g.globalAlpha = 0.75; g.beginPath(); g.moveTo(x, padT); g.lineTo(x, padT + ph); g.stroke();
          // with few curves, a line from each point to its axis
          g.lineWidth = 1; g.setLineDash([4, 3]); if (hits.length <= 3) for (const h of hits) { g.strokeStyle = '#' + h.s.color; g.beginPath(); g.moveTo(h.px, h.py); g.lineTo(h.s.y2 ? padL + pw : padL, h.py); g.stroke(); }
          g.setLineDash([]); g.globalAlpha = 1;
          for (const h of hits) if (h.py >= padT - 1 && h.py <= padT + ph + 1) {
            g.fillStyle = '#' + h.s.color; g.globalAlpha = 0.28; g.beginPath(); g.arc(h.px, h.py, 13, 0, 7); g.fill(); g.globalAlpha = 1;
            g.beginPath(); g.arc(h.px, h.py, 7, 0, 7); g.fill(); g.strokeStyle = card; g.lineWidth = 2.5; g.stroke();
          }
        }
        // the x value on the axis itself
        g.font = '700 12px system-ui, sans-serif'; const w = g.measureText(xlab).width + 12, bx = Math.max(0, Math.min(W - w, x - w / 2));
        g.fillStyle = fg; g.fillRect(bx, padT + ph + 2, w, 18); g.fillStyle = card; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(xlab, bx + w / 2, padT + ph + 11.5);
      }
    };
    this.over = null;
    if (this.cross && vis.reduce((a, s) => a + s.pts.length, 0) > 5000) {
      const b = document.createElement('canvas'); b.width = this.cv.width; b.height = this.cv.height; b.getContext('2d').drawImage(this.cv, 0, 0);
      this.over = () => { g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, b.width, b.height); g.drawImage(b, 0, 0); g.restore(); cross(); };
    }
    cross();
  }
  drawH() {
    const d = this.data, dpr = window.devicePixelRatio || 1;
    const css = getComputedStyle(document.documentElement);
    const fg = css.getPropertyValue('--fg').trim() || '#222', grid = css.getPropertyValue('--grid').trim() || '#ddd', mute = css.getPropertyValue('--mute').trim() || '#777';
    const vis = d.series.filter((s, i) => !this.hidden.has(i));
    const rows = [];
    vis.forEach(s => { if (vis.length > 1 && s.name) rows.push({ head: s.name }); s.pts.forEach(p => { if (p[1] !== null && isFinite(p[1])) rows.push({ s, p }); }); });
    const W = this.el.clientWidth || 320, HH = 24;
    const mg = this.cv.getContext('2d'); mg.font = '12px system-ui, sans-serif';
    let lw0 = 0; for (const r of rows) if (r.p) lw0 = Math.max(lw0, mg.measureText(r.p[3] || '').width);
    const stack = lw0 + 8 > W * 0.42;          // long labels: label line above its bar
    const RH = stack ? 34 : 28;
    const H = 4 + rows.reduce((a, r) => a + (r.head ? HH : RH), 0);
    this.cv.width = W * dpr; this.cv.height = H * dpr; this.cv.style.width = W + 'px'; this.cv.style.height = H + 'px';
    const g = this.cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
    let lo = 0, hi = 0, tot = 0; for (const r of rows) if (r.p) { lo = Math.min(lo, r.p[1]); hi = Math.max(hi, r.p[1]); tot += Math.abs(r.p[1]); }
    if (hi === lo) hi = lo + 1;
    const t = (d.title || '').toLowerCase();
    const unit = d.unit !== undefined ? d.unit : /pot[eê]ncia|power|perda|loss|dissipa/.test(t) ? 'W' : /corrente|current/.test(t) ? 'A' : /tens[aã]o|voltage/.test(t) ? 'V' : '';
    const dec = d.dec || '.';
    const valTxt = v => { let s = engSI(v).replace('.', dec); s = /[a-zµ]$/i.test(s) || !unit ? s + unit : s + ' ' + unit; if (d.pie && tot > 0) s += ' · ' + (+(100 * Math.abs(v) / tot).toPrecision(2)).toString().replace('.', dec) + '%'; return s; };
    g.font = '600 12px system-ui, sans-serif';
    let vw = 0; for (const r of rows) if (r.p) vw = Math.max(vw, g.measureText(valTxt(r.p[1])).width);
    g.font = '12px system-ui, sans-serif';
    let lw = 0; for (const r of rows) if (r.p) lw = Math.max(lw, g.measureText(r.p[3] || '').width);
    const labW = stack ? W - 4 : Math.min(lw + 8, W * 0.42);
    const bx0 = stack ? 2 : labW + 4, bw = Math.max(40, W - bx0 - vw - 12);
    const Xv = v => bx0 + (v - lo) / (hi - lo) * bw;
    let y = 2; this.hrows = [];
    for (const r of rows) {
      if (r.head) { g.fillStyle = fg; g.font = '600 12px system-ui, sans-serif'; g.textBaseline = 'middle'; g.textAlign = 'left'; g.fillText(r.head, 2, y + HH / 2); y += HH; continue; }
      const cy = stack ? y + 24 : y + RH / 2;
      g.fillStyle = mute; g.font = '12px system-ui, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'middle';
      const full = r.p[3] || ''; let lab = full;
      while (lab.length > 3 && g.measureText(lab + '…').width > labW - 6) lab = lab.slice(0, -1);
      g.fillText(lab === full ? lab : lab + '…', 2, stack ? y + 9 : cy);
      const a = Xv(Math.max(lo, Math.min(0, hi))), b = Xv(r.p[1]);
      const bh = stack ? 10 : 12;
      g.fillStyle = grid; g.fillRect(bx0, cy - bh / 2, bw, bh);
      g.fillStyle = '#' + r.s.color; g.fillRect(Math.min(a, b), cy - bh / 2, Math.max(2, Math.abs(b - a)), bh);
      g.fillStyle = fg; g.font = '600 12px system-ui, sans-serif';
      g.fillText(valTxt(r.p[1]), bx0 + bw + 8, cy);
      this.hrows.push({ y0: y, y1: y + RH, lab: full, val: valTxt(r.p[1]), color: r.s.color });
      y += RH;
    }
    this.geo = null;
  }
  hoverH(px, py) {
    const r = (this.hrows || []).find(h => py >= h.y0 && py < h.y1); if (!r) return;
    this.tip.innerHTML = `<div><i style="background:#${r.color}"></i>${escapeHtml(r.lab)}: <b>${escapeHtml(r.val)}</b></div>`;
    this.tip.style.display = 'block';
    this.place();
  }
  hover(px, py) {
    if (this.data && this.data.kind === 'hbar') return this.hoverH(px, py);
    const geo = this.geo; if (!geo || !this.data) return;
    px = Math.max(geo.padL, Math.min(geo.padL + geo.pw, px));   // past the edge the last point keeps
    const hits = [];
    const near = [];
    this.data.series.forEach((s, i) => {
      if (this.hidden.has(i)) return;
      const yf = s.y2 ? geo.Y2 : geo.Y;
      let best = null, bd = Infinity;
      const see = (p, k) => {
        const xv = (this.data.kind === 'bar') ? k : (this.data.categorical ? p[2] : p[0]);
        if (p[1] === null || xv === null || !isFinite(p[1])) return;
        const x = geo.X(xv), y = yf(p[1]);
        if (!isFinite(x) || !isFinite(y) || x < geo.padL - 1 || x > geo.padL + geo.pw + 1) return;
        const dd = Math.abs(x - px) + (s.noline ? 0.2 * Math.abs(y - py) : 0);   // loose points one above the other: the height decides
        if (dd < bd) { bd = dd; best = [p, x, y, k]; }
        return true;
      };
      // a long curve is searched by halves: the nearest point on each side of the finger
      if (long(s) && this.data.kind === 'xy' && !this.data.categorical && !(this.data.xaxis && this.data.xaxis.rev)) {
        let a = 0, b = s.pts.length; while (a < b) { const m = (a + b) >> 1; if (geo.X(s.pts[m][0]) < px) a = m + 1; else b = m; }
        for (let k = a - 1; k >= 0 && !see(s.pts[k], k); k--); for (let k = a; k < s.pts.length && !see(s.pts[k], k); k++);
      } else s.pts.forEach(see);
      if (best) near.push({ s, p: best[0], px: best[1], py: best[2], k: best[3], d: bd });
    });
    if (!near.length) return;
    // always the nearest point, however far the finger is; the other curves join when they have one at (nearly) the same x
    const main = near.reduce((a, b) => b.d < a.d - 1e-6 ? b : a);
    for (const h of near) if (Math.abs(h.px - main.px) <= 6) hits.push(h);
    // dozens of curves: the reading takes the ones closest to the finger, in the order they appear
    let more = 0; if (hits.length > 14) { more = hits.length - 8; hits.sort((a, b) => Math.abs(a.py - py) - Math.abs(b.py - py)); hits.length = 8; hits.sort((a, b) => a.py - b.py); }
    const key = hits.map(h => h.px.toFixed(1) + ',' + h.py.toFixed(1)).join(';');
    if (this.cross && this.cross.key === key) return;
    const xlab = this.data.kind === 'bar' || this.data.categorical ? (this.data.cats[main.k] ?? '') : eng(main.p[0], 5);
    const lab = this.loc(xlab);
    this.cross = { x: main.px, hits, key, xlab: lab.length > 22 ? lab.slice(0, 21) + '…' : lab };
    if (this.over) this.over(); else this.draw();
    const ttl = this.data.xaxis && this.data.xaxis.title ? this.data.xaxis.title : '';
    this.tip.innerHTML = `<b>${ttl ? escapeHtml(ttl) + ': ' : ''}${escapeHtml(lab)}</b>` + hits.map(h => `<div><i style="background:#${h.s.color}"></i>${escapeHtml(h.s.name || '')}: <b>${this.loc(eng(h.p[1], 5))}</b></div>`).join('') + (more ? `<div>+ ${more}</div>` : '');
    this.tip.style.display = 'block';
    this.place();
  }
  // the reading sits right above the chart, the whole width of it, so neither the hand nor the box covers a curve;
  // without room there (chart at the top of the screen) it goes right below
  place() {
    const box = this.el.closest('.sec'); if (box) box.classList.add('reading');
    const bar = Math.max(0, ...[...document.querySelectorAll('header, #tabs, #keys')].map(e => e.getBoundingClientRect().bottom).filter(b => b < innerHeight / 2));
    const h = this.tip.offsetHeight, up = this.cv.getBoundingClientRect().top - h - 4 >= bar;
    this.tip.style.left = '0px'; this.tip.style.top = (up ? -h - 4 : this.cv.offsetHeight + 4) + 'px';
  }
}
function escapeHtml(s) { return String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }

// Build plot data from a chart spec of xl2js + a Book
function chartData(spec, book, lang) {
  const XL = G.XL;
  const flat = v => { if (!Array.isArray(v)) return [v]; const o = []; for (const r of v) for (const x of r) o.push(x); return o; };
  const num = v => { if (typeof v === 'number' && isFinite(v)) return v; if (typeof v === 'string' && v.trim() !== '' && !isNaN(+v)) return +v; return null; };
  const series = []; let kind = 'xy', cats = null, categorical = false;
  const axes = spec.axes || {};
  let xaxis = null, yaxis = null, y2axis = null;
  let ci = 0;
  let pie = false;
  for (const grp of spec.groups) {
    const t = grp.type;
    if (/^(pie|pie3D|doughnut|ofPie)Chart$/.test(t)) pie = true;
    const isBar = t === 'barChart' || t === 'bar3DChart';
    if (isBar) kind = 'bar';
    const isLine = t === 'lineChart' || t === 'areaChart' || t === 'line3DChart';
    const axs = grp.axes.map(id => axes[id]).filter(Boolean);
    const xa = axs.find(a => a.pos === 'b' || a.pos === 't') || axs[0];
    const ya = axs.find(a => a !== xa) || axs[1];
    const secondary = yaxis && ya && (ya.pos === 'r') && grp !== spec.groups[0];
    if (!xaxis && xa) xaxis = { ...xa, title: xa.title };
    if (!secondary && !yaxis && ya) yaxis = { ...ya };
    if (secondary && !y2axis) y2axis = { ...ya };
    for (const s of grp.series) {
      const ys = flat(book.eval(s.y)).map(num);
      let xs = s.x ? flat(book.eval(s.x)) : ys.map((_, i) => i + 1);
      if (isBar || isLine) {
        cats = xs.map(v => v === null ? '' : (typeof v === 'number' ? eng(v, 4) : String(v)));
        if (isLine) { categorical = true; }
      }
      let nm = s.name;
      if (nm && typeof nm === 'object') { const v = book.eval(nm.expr); nm = flat(v).filter(x => x !== null).map(String).join(' '); }
      let pts = ys.map((y, i) => [num(xs[i]), y, i]);
      // XY: a blank row (both x and y empty, e.g. an unfilled point of a table) is skipped, so the line runs on to the points after it
      if (!isBar && !isLine) pts = pts.filter(p => p[0] !== null || p[1] !== null);
      series.push({ name: nm || '', pts, color: s.color || PALETTE[ci % PALETTE.length], dash: s.dash, noline: s.noline, marker: s.marker, y2: secondary });
      ci++;
    }
  }
  // line charts keep Excel's evenly spaced categories (x = index, labels = category values)
  if (categorical && xaxis && xaxis.kind === 'valAx') categorical = false;
  // scatter whose X values are text labels (Excel plots them at 1..n): show as labelled horizontal bars
  if (pie || (kind === 'xy' && series.length && series.every(s => s.pts.every(p => p[0] === null)) &&
      series.some(s => s.pts.some(p => p[1] !== null)))) {
    kind = 'hbar';
    let k = 0;
    for (const grp of spec.groups) for (const s0 of grp.series) {
      const xs = s0.x ? flat(book.eval(s0.x)) : [];
      series[k].pts.forEach(p => { const x = xs[p[2]]; p[3] = x === null || x === undefined ? '' : String(x); });   // p[2]: the point's place before blanks were dropped
      k++;
    }
  }
  let title = spec.title;
  if (title && typeof title === 'object') { const v = book.eval(title.expr); title = flat(v).filter(x => x !== null).join(' '); }
  return { kind, series, cats, categorical, xaxis, yaxis, y2axis, title, pie };
}

G.XChart = { Chart, chartData, eng };
})(window);
