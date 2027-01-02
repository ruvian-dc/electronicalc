// "Video" tab: an explanation drawn by code, frame by frame, with recorded narration. This file is the player and the drawing kit;
// the scenes of each circuit are in video/<id>.js and the recorded voice, with the start of every sentence, in
// video/<id>_<language>.js (written by tools/video/narrar.py). Both load only when the tab is opened.
window.VIDEO = (() => {
'use strict';
let A = null;
const IDS = new Set(['ce']);
const has = id => IDS.has(id);
const name = L => L === 'pt' ? 'Vídeo' : 'Video';
const defs = {}, voice = {}, pos = {};   // scenes, recorded voice, and where each video was left
let L = 'pt';
// ------------------------------------------------------------------ drawing kit
let c = null, ph = 0, dt = 0;   // canvas, phase of the moving charges, seconds of this frame
const INK = '#E9EEF5', MUT = '#9DACBF', LIN = '#33445E', BLU = '#6FB1FF', GRN = '#5FD3A2', ORG = '#FF9E64', CUR = '#FFD54F', BG = '#101826', RED = '#FF7B7B', PAN = '#172236';
const FONT = 'system-ui,-apple-system,"Segoe UI",Roboto,sans-serif';
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ez = x => { x = cl(x); return x * x * (3 - 2 * x); };
const tw = (a, b, x) => ez((x - a) / (b - a));
const mix = (a, b, u) => a + (b - a) * u;
const _ = (pt, en) => L === 'pt' ? pt : en;
const fx = (x, n = 2) => x.toFixed(n).replace('.', ',').replace('-', '−');   // every drawn number is written with a comma; loc() turns it into a point in English
const loc = s => L === 'pt' ? s : s.replace(/(\d),(\d)/g, '$1.$2').replace(/(\d) (\d{3})(?!\d)/g, '$1,$2');
function line(p, col = INK, w = 2.2, dash) {
  c.beginPath(); p.forEach((q, i) => i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]));
  c.strokeStyle = col; c.lineWidth = w; c.lineJoin = c.lineCap = 'round'; c.setLineDash(dash || []); c.stroke(); c.setLineDash([]);
}
function rect(x, y, w, h, col, r = 4) {
  if (h < 0) { y += h; h = -h; }
  r = Math.min(r, w / 2, h / 2); c.fillStyle = col; c.beginPath();
  c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); c.fill();
}
function dot(x, y, r, col) { c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = col; c.fill(); }
function ring(x, y, r, col = INK, w = 2.2) { c.beginPath(); c.arc(x, y, r, 0, 7); c.strokeStyle = col; c.lineWidth = w; c.stroke(); }
// text with subscripts: R_E, r_{in}
const runs = s => { const o = []; loc(s).replace(/_\{([^}]*)\}|_(\w)|([^_]+)/g, (m, a, b, t) => { o.push(t !== undefined ? [t, 0] : [a || b, 1]); }); return o; };
const font = (z, w, sub) => { c.font = `${w} ${sub ? z * .7 : z}px ${FONT}`; };
function wid(s, z, w = 500) { let n = 0; for (const [t, u] of runs(s)) { font(z, w, u); n += c.measureText(t).width; } return n; }
const FS = 1.2;    // everything is written a little larger than drawn: on a phone the stage is small
let LOG = null;     // the tests fill this to look for texts on top of each other
const txt = (x, y, s, o = {}) => txt0(x, y, s, { ...o, z: (o.z || 17) * FS });
const eq = (x, y, z, T, a) => eq0(x, y, z * FS, T, a);
function txt0(x, y, s, { z, col = INK, al: how = 'l', w = 500, bg }) {
  const n = wid(s, z, w); if (how === 'c') x -= n / 2; if (how === 'r') x -= n;
  if (bg) rect(x - 5, y - z * .95, n + 10, z * 1.4, bg, 5);
  if (LOG && c.globalAlpha > .25) { const m = c.getTransform(); LOG.push([s, m.e + m.a * x, m.f + m.d * (y - z * .74), m.e + m.a * (x + n), m.f + m.d * (y + z * .2), m.a]); }
  c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.fillStyle = col;
  for (const [t, u] of runs(s)) { font(z, w, u); c.fillText(t, x, y + (u ? z * .22 : 0)); x += c.measureText(t).width; }
  return n;
}
function al(a, f) { if (a <= .003) return; c.save(); c.globalAlpha *= cl(a); f(); c.restore(); }
// centred equation: texts, [text, colour] and fractions {n, d, cn, cd}
function eq0(x, y, z, T, a = 1) {
  al(a, () => {
    const g = z * .28, W = T.map(t => t.n ? Math.max(wid(t.n, z * .92), wid(t.d, z * .92)) + 8 : wid(Array.isArray(t) ? t[0] : t, z));
    const all = W.reduce((p, q) => p + q, 0) + g * (T.length - 1); if (all > 460) { eq0(x, y, z * 459 / all, T); return; }
    x -= all / 2;
    T.forEach((t, i) => {
      if (t.n) { txt0(x + W[i] / 2, y - z * .62, t.n, { z: z * .92, al: 'c', col: t.cn || INK }); txt0(x + W[i] / 2, y + z * .72, t.d, { z: z * .92, al: 'c', col: t.cd || INK }); line([[x, y - z * .3], [x + W[i], y - z * .3]], INK, 1.6); }
      else txt0(x, y, Array.isArray(t) ? t[0] : t, { z, col: Array.isArray(t) ? t[1] : INK });
      x += W[i] + g;
    });
  });
}
function arrow(x, y0, y1, col, w = 3) {   // vertical
  if (Math.abs(y1 - y0) < 3) return;
  const s = Math.sign(y1 - y0), h = Math.min(9, Math.abs(y1 - y0)); line([[x, y0], [x, y1 - s * h * .6]], col, w);
  c.beginPath(); c.moveTo(x, y1); c.lineTo(x - 6, y1 - s * h); c.lineTo(x + 6, y1 - s * h); c.fillStyle = col; c.fill();
}
function arrowH(y, x0, x1, col, w = 3) {
  if (Math.abs(x1 - x0) < 3) return;
  const s = Math.sign(x1 - x0), h = Math.min(9, Math.abs(x1 - x0)); line([[x0, y], [x1 - s * h * .6, y]], col, w);
  c.beginPath(); c.moveTo(x1, y); c.lineTo(x1 - s * h, y - 6); c.lineTo(x1 - s * h, y + 6); c.fillStyle = col; c.fill();
}
// parts of a circuit
function resV(x, a, b, col, w = 2.4) { const n = 6, h = (b - a) / n, p = [[x, a]]; for (let i = 0; i < n; i++) p.push([x + (i % 2 ? -9 : 9), a + h * (i + .5)]); p.push([x, b]); line(p, col, w); }
function gnd(x, y, col = INK) { line([[x - 12, y], [x + 12, y]], col); line([[x - 7, y + 5], [x + 7, y + 5]], col); line([[x - 3, y + 10], [x + 3, y + 10]], col); }
function capH(x, y, col, h = 13) { line([[x - 4, y - h], [x - 4, y + h]], col, 3); line([[x + 4, y - h], [x + 4, y + h]], col, 3); }
function capV(x, y, col, h = 13) { line([[x - h, y - 4], [x + h, y - 4]], col, 3); line([[x - h, y + 4], [x + h, y + 4]], col, 3); }
// charges moving along a path: i is how much current, k how fast they go
function flow(P, i, k, col = CUR, r = 3.4) {
  if (i < .004) return;
  const D = [0]; for (let j = 1; j < P.length; j++) D.push(D[j - 1] + Math.hypot(P[j][0] - P[j - 1][0], P[j][1] - P[j - 1][1]));
  const T = D[D.length - 1], g = 26;
  for (let d = (ph * k) % g; d < T; d += g) { let j = 1; while (D[j] < d) j++; const u = (d - D[j - 1]) / (D[j] - D[j - 1]); dot(mix(P[j - 1][0], P[j][0], u), mix(P[j - 1][1], P[j][1], u), r, col); }
}
// a wave in a frame: f(time) in volts. Returns the function that places a voltage in it
function scope(x, y, w, h, f, col, { lo, hi, now = 1, lab, T = 2, z = 16 } = {}) {
  rect(x, y, w, h, PAN, 6);
  const Y = v => y + h - (v - lo) / (hi - lo) * h, p = [];
  c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip();
  for (let i = 0; i <= 160 * now; i++) p.push([x + w * i / 160, Y(f(i / 160 * T))]);
  if (p.length > 1) line(p, col, 2.6);
  c.restore();
  if (p.length && now > 0 && now < 1) dot(...p[p.length - 1], 4.5, col);
  if (lab) txt(x + 9, y + 20, lab, { z, col, bg: PAN });
  return Y;
}
const K = {
  INK, MUT, LIN, BLU, GRN, ORG, CUR, BG, RED, PAN, cl, ez, tw, mix, _, fx, line, rect, dot, ring, wid, txt, al, eq, arrow, arrowH, resV, gnd, capH, capV, flow, scope,
  get c() { return c; }, move(d) { ph += dt * d; },
};
// ------------------------------------------------------------------ texts: <what is written|what is said>, and ^ where something appears on the screen
const shown = s => s.replace(/<([^|>]*)\|[^>]*>/g, '$1').replace(/\^/g, '');
const said = s => s.replace(/<[^|>]*\|([^>]*)>/g, '$1');
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const html = s => esc(s).replace(/(\d) (?=(?:[mµ]?[AV]|[kM]?Ω|[mk]?S|[µp]F|[kM]?Hz|%)(?![\wà-ú]))/g, '$1\u00a0').replace(/ ([×≈=]) /g, '\u00a0$1\u00a0').replace(/_\{([^}]*)\}|_(\w)/g, (m, a, b) => `<sub>${a || b}</sub>`);
const plain = s => s.replace(/_\{?(\w+)\}?/g, '$1');
const register = (id, make) => { defs[id] = make(K); };
const audio = (id, l, v) => { voice[id + '_' + l] = v; };
const texts = (id, l) => defs[id].scenes.flatMap((q, i) => q.x.map((x, k) => ({ i, k, cap: shown(x[l === 'pt' ? 0 : 1]), say: said(x[l === 'pt' ? 0 : 1]) })));
// the timetable: start and length of every sentence and the moment of every mark, from the recording or, without one, from the length of the text
function timetable(id, l) {
  const v = voice[id + '_' + l], ST = [], SC = []; let t = 0;
  texts(id, l).forEach((e, j) => {
    const words = e.say.split(' ').length, n = v ? v.n[j] : Math.max(4, 1 + .38 * words), d = v ? (j + 1 < v.t.length ? v.t[j + 1] : v.d) - v.t[j] : n + .8;
    const parts = e.say.split('^'), tot = e.say.length - parts.length + 1; let m = 0;
    if (!SC[e.i]) SC[e.i] = { t0: t, d: 0 };
    ST.push({ ...e, t0: t, o: SC[e.i].d, d, n, c: v ? v.c[j] : parts.slice(0, -1).map(s => (m += s.length) / tot * n) });
    t += d; SC[e.i].d += d;
  });
  return { ST, SC, tot: t };
}
// ------------------------------------------------------------------ player
const SVG = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
const I = {
  prev: SVG('M6 5h2v14H6zM20 5v14L9 12z'), next: SVG('M16 5h2v14h-2zM4 5v14l11-7z'), play: SVG('M7 4v16l13-8z'), pause: SVG('M6 5h4v14H6zM14 5h4v14h-4z'),
  full: SVG('M4 4h6v2H6v4H4zM14 4h6v6h-2V6h-4zM4 14h2v4h4v2H4zM18 14h2v6h-6v-2h4z'), exit: SVG('M8 4h2v6H4V8h4zM14 4h2v4h4v2h-6zM4 14h6v6H8v-4H4zM14 14h6v2h-4v4h-2z'),
  on: SVG('M3 9v6h4l5 5V4L7 9zM14 8.5v7a4 4 0 0 0 0-7zM14 4.2v2.1a6 6 0 0 1 0 11.4v2.1a8 8 0 0 0 0-15.6z'), off: SVG('M3 9v6h4l5 5V4L7 9zM15.4 8.6 14 10l2 2-2 2 1.4 1.4 2-2 2 2L20.800 14l-2-2 2-2-1.400-1.400-2 2z'),
  list: SVG('M4 6h2v2H4zM8 6h12v2H8zM4 11h2v2H4zM8 11h12v2H8zM4 16h2v2H4zM8 16h12v2H8z'),
};
const mmss = t => (t / 60 | 0) + ':' + String(Math.floor(t % 60)).padStart(2, '0');
const SPEEDS = [1, 1.25, 1.5, .75];
let P = null;   // the player on the screen
// the recording as a single <audio>: one file for the whole video, so pausing, seeking and changing the speed are the browser's own
function sound(key) {
  const v = voice[key]; if (!v) return null;
  if (!v.el) {
    const s = atob(v.a), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i);
    v.a = ''; v.el = new Audio(); v.el.preload = 'auto'; v.el.src = URL.createObjectURL(new Blob([u], { type: 'audio/mp4' }));
  }
  return v.el;
}
async function render(B, body) {
  const id = B.id, l = B.lang, key = id + '_' + l;
  stop();
  if (!defs[id] || !voice[key]) {
    body.innerHTML = `<div class="loading"><div class="spin"></div>${l === 'pt' ? 'Carregando…' : 'Loading…'}</div>`;
    try { await A.loadScript('video/' + id + '.js'); } catch (e) { if (A.alive(B, body)) body.innerHTML = `<div class="empty">${l === 'pt' ? 'Não foi possível abrir o vídeo.' : 'The video could not be opened.'}</div>`; return; }
    try { await A.loadScript('video/' + key + '.js'); } catch (e) { /* goes on with the captions only */ }
    if (!A.alive(B, body)) return;
  }
  mount(body, id, l);
}
function mount(body, id, l) {
  L = l;
  const D = defs[id], S = D.scenes, TT = timetable(id, l), snd = sound(id + '_' + l), min = Math.round(TT.tot / 60);
  const was = pos[id], groups = [];
  S.forEach((q, i) => { if (q.g) groups.push({ h: q.g[l === 'pt' ? 0 : 1], it: [] }); groups[groups.length - 1].it.push(i); });
  const title = i => S[i].t[l === 'pt' ? 0 : 1];
  const btn = (k, ic, lab) => `<button type="button" data-k="${k}" aria-label="${lab}" title="${lab}">${ic}</button>`;
  body.innerHTML = `<div class="vid"><div class="vd-hold"><div class="vd">
<div class="vd-hd"><b></b><button type="button" data-k="list">${I.list}<span>${_('Partes', 'Parts')}</span></button></div>
<div class="vd-st"><canvas role="img" aria-label="${esc(D.about[l === 'pt' ? 0 : 1])}"></canvas>
<div class="vd-go"${was ? ' hidden' : ''}>${snd ? `<button type="button" data-k="g1">${_('Assistir com voz', 'Watch with voice')}</button>` : ''}<button type="button" data-k="g0">${_('Assistir sem voz', 'Watch without voice')}</button><span>${S.length} ${_('partes', 'parts')} · ${min} min</span></div></div>
<div class="vd-cap"><span></span></div>
<div class="vd-tl" role="slider" tabindex="0" aria-label="${_('Posição no vídeo', 'Position in the video')}" aria-valuemin="0" aria-valuemax="${Math.round(TT.tot)}">${S.map((q, i) => `<i style="flex:${TT.SC[i].d.toFixed(2)}" title="${esc(plain(title(i)))}"><b></b></i>`).join('')}</div>
<div class="vd-ct">${btn('prev', I.prev, _('Parte anterior', 'Previous part'))}${btn('play', I.play, _('Reproduzir', 'Play'))}${btn('next', I.next, _('Próxima parte', 'Next part'))}<span class="vd-tm"></span>${btn('rate', '1×', _('Velocidade', 'Speed'))}${snd ? btn('voice', I.on, _('Voz', 'Voice')) : ''}${btn('full', I.full, _('Tela cheia', 'Full screen'))}</div>
</div></div>
<div class="vd-ch">${groups.map(g => `<h3>${esc(g.h)}</h3>${g.it.map(i => `<button type="button" data-i="${i}"><i>${mmss(TT.SC[i].t0)}</i><span>${html(title(i))}</span></button>`).join('')}`).join('')}
<p>${esc(D.note[l === 'pt' ? 0 : 1])}</p></div></div>`;
  const $ = q => box.querySelector(q), box = body.querySelector('.vd'), hold = body.querySelector('.vd-hold'), list = body.querySelector('.vd-ch');
  const cv = $('canvas');
  P = {
    id, l, S, ...TT, snd, box, hold, list, cv, ctx: cv.getContext('2d'), title,
    T: 0, j: 0, playing: false, began: !!was, voiceOn: !!snd && A.LS.get('vidVoice', true), rate: A.LS.get('vidRate', 1), wait: 0, last: 0, raf: 0, drag: false, off: [],
    cap: $('.vd-cap span'), h: $('.vd-hd b'), tm: $('.vd-tm'), tl: $('.vd-tl'), go: $('.vd-go'), bt: k => box.querySelector(`[data-k=${k}]`),
  };
  if (!SPEEDS.includes(P.rate)) P.rate = 1;
  if (was && P.ST[was.j]) { const e = P.ST[was.j]; P.j = was.j; P.T = e.t0 + was.f * e.d; }   // back to where it was left
  const on = (el, ev, f, o) => { el.addEventListener(ev, f, o); P.off.push(() => el.removeEventListener(ev, f, o)); };
  on(box, 'click', e => {
    const b = e.target.closest('[data-k]'), k = b && b.dataset.k;
    if (!b) { if (e.target === cv && P.began) setPlay(!P.playing); return; }
    if (k === 'g1' || k === 'g0') { setVoice(k === 'g1'); setPlay(true); }
    else if (k === 'play') setPlay(!P.playing);
    else if (k === 'prev') part(-1);
    else if (k === 'next') part(1);
    else if (k === 'voice') setVoice(!P.voiceOn);
    else if (k === 'rate') { P.rate = SPEEDS[(SPEEDS.indexOf(P.rate) + 1) % SPEEDS.length]; A.LS.set('vidRate', P.rate); if (P.snd) P.snd.playbackRate = P.rate; label(); }
    else if (k === 'full') full(!box.classList.contains('full'));
    else if (k === 'list') { full(false); window.scrollTo({ top: list.getBoundingClientRect().top + window.scrollY - top(), behavior: 'smooth' }); }
  });
  on(list, 'click', e => { const b = e.target.closest('[data-i]'); if (!b) return; seek(P.SC[+b.dataset.i].t0); setPlay(true); window.scrollTo({ top: 0, behavior: 'smooth' }); });
  const at = e => { const r = P.tl.getBoundingClientRect(); seek(cl((e.clientX - r.left - 14) / (r.width - 28)) * P.tot); };
  on(P.tl, 'pointerdown', e => { P.drag = true; P.began = true; P.go.hidden = true; try { P.tl.setPointerCapture(e.pointerId); } catch (_e) { /* synthetic event */ } at(e); });
  on(P.tl, 'pointermove', e => { if (P.drag) at(e); });
  for (const ev of ['pointerup', 'pointercancel']) on(P.tl, ev, () => { if (P.drag) { P.drag = false; sync(); } });
  on(document, 'keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
    if (e.key === ' ' && e.target.tagName !== 'BUTTON') { e.preventDefault(); setPlay(!P.playing); }
    else if (e.key === 'ArrowRight') seek(P.T + 5); else if (e.key === 'ArrowLeft') seek(P.T - 5);
    else if (e.key === 'Escape') full(false);
  });
  on(document, 'visibilitychange', () => { if (document.hidden && P.playing) setPlay(false); });
  if (snd) {   // another app took the sound, or the headphones were unplugged
    on(snd, 'pause', () => { if (P.playing && P.voiceOn && !P.drag && !snd.ended && !P.own) setPlay(false); });
    snd.playbackRate = P.rate;
  }
  const size = () => { if (!P.box.classList.contains('full')) { const y = hold.getBoundingClientRect().top + window.scrollY, w = hold.clientWidth; hold.style.height = Math.round(Math.max(400, Math.min(window.innerHeight - y, w * 1.9))) + 'px'; } draw(); };
  on(window, 'resize', size); size();
  P.ro = new ResizeObserver(() => P && draw()); P.ro.observe($('.vd-st'));
  label(); draw(); P.raf = requestAnimationFrame(frame);
}
const top = () => (P ? P.hold.getBoundingClientRect().top + window.scrollY : 0);
// called whenever another screen is about to be drawn
function stop() {
  if (!P) return;
  cancelAnimationFrame(P.raf); P.playing = false; if (P.snd) P.snd.pause();
  const e = P.ST[P.j]; if (P.began) pos[P.id] = { j: P.j, f: cl((P.T - e.t0) / e.d, 0, .999) };
  P.off.forEach(f => f()); P.ro.disconnect(); if (P.box.classList.contains('full')) { P.box.remove(); document.body.classList.remove('vd-lock'); }
  P = null;
}
// the whole screen: the player leaves the page for a moment, so nothing around it gets in the way
function full(v) {
  if (!P || v === P.box.classList.contains('full')) return false;
  P.box.classList.toggle('full', v); document.body.classList.toggle('vd-lock', v); (v ? document.body : P.hold).appendChild(P.box);
  label(); draw(); return true;
}
const back = () => full(false);
function label() {
  const e = P.ST[P.j], b = P.bt('play'), f = P.bt('full'), v = P.bt('voice'), big = P.box.classList.contains('full');
  P.cap.innerHTML = html(e.cap); P.h.innerHTML = `<i>${e.i + 1}</i> ${html(P.title(e.i))}`;
  const set = (x, ic, lab) => { x.innerHTML = ic; x.title = lab; x.setAttribute('aria-label', lab); };
  set(b, P.playing ? I.pause : I.play, P.playing ? _('Pausar', 'Pause') : _('Reproduzir', 'Play'));
  set(f, big ? I.exit : I.full, big ? _('Sair da tela cheia', 'Leave full screen') : _('Tela cheia', 'Full screen'));
  if (v) { set(v, P.voiceOn ? I.on : I.off, P.voiceOn ? _('Voz ligada', 'Voice on') : _('Voz desligada', 'Voice off')); }
  P.bt('rate').textContent = loc(String(P.rate).replace('.', ',')) + '×';
  P.list.querySelectorAll('[data-i]').forEach(x => x.classList.toggle('on', +x.dataset.i === e.i && P.began));
}
// puts the recording where the drawing is
function sync() {
  const s = P.snd; if (!s) return;
  if (!P.voiceOn || !P.playing || P.drag) { P.own = true; s.pause(); setTimeout(() => { if (P) P.own = false; }, 0); return; }
  P.wait = 0; P.own = false; if (Math.abs(s.currentTime - P.T) > .05) s.currentTime = P.T; s.playbackRate = P.rate;
  const r = s.play(); if (r && r.catch) r.catch(e => { if (P && P.playing && P.voiceOn && e.name !== 'AbortError') noVoice(); });
}
function noVoice() { P.voiceOn = false; P.snd.pause(); label(); A.toast(_('A voz não tocou neste aparelho. O vídeo segue com as legendas.', 'The voice did not play on this device. The video goes on with the captions.')); }
function setVoice(v) { P.voiceOn = !!P.snd && v; A.LS.set('vidVoice', v); label(); sync(); }
function setPlay(v) {
  if (v && P.T >= P.tot - .05) seek(0);
  P.playing = v; if (v) { P.began = true; P.go.hidden = true; P.last = 0; } label(); sync();
}
function seek(t) {
  P.T = cl(t, 0, P.tot - .02); const j = P.ST.findIndex(e => P.T < e.t0 + e.d); P.j = j < 0 ? P.ST.length - 1 : j;
  if (P.snd && P.voiceOn && P.playing && !P.drag) sync();
  label(); draw();
}
function part(d) { const i = P.ST[P.j].i, j = d < 0 && P.T - P.SC[i].t0 > 2 ? i : i + d; if (j >= P.S.length) return; P.began = true; P.go.hidden = true; seek(P.SC[Math.max(0, j)].t0); }
function draw() {
  const { cv, ctx, ST, SC, T } = P, w = cv.clientWidth, h = cv.clientHeight, r = Math.min(3, window.devicePixelRatio || 1); if (!w || !h) return;
  if (cv.width !== Math.round(w * r) || cv.height !== Math.round(h * r)) { cv.width = Math.round(w * r); cv.height = Math.round(h * r); }
  const side = w / h > 1, W = side ? 980 : 480, H = side ? 400 : 740, k = Math.min(w / W, h / H), ox = (w - W * k) / 2, oy = (h - H * k) / 2;
  const e = ST[P.j], q = P.S[e.i], p = T - e.t0, s = e.o + p;
  // on(k, j): how far something that appears at mark j of sentence k has appeared, and it stays there in the next sentences
  const on = (kk, j = 0, len = .7) => e.k > kk ? 1 : e.k < kk ? 0 : ez((p - on.t(j)) / Math.min(len, Math.max(.35, e.d - on.t(j) - .25))); on.t = j => e.c[j] ?? 0; on.d = e.d;   // what starts late still ends within its step
  c = ctx; L = P.l; c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.clearRect(0, 0, cv.width, cv.height);
  c.setTransform(r * k, 0, 0, r * k, r * ox, r * oy); q.a(e.k, p, s, on);
  c.setTransform(r * k, 0, 0, r * k, r * (ox + (side ? 500 * k : 0)), r * (oy + (side ? 35 : 404) * k)); q.b(e.k, p, s, on);
  [...P.tl.children].forEach((x, i) => { x.firstChild.style.width = cl((T - SC[i].t0) / SC[i].d) * 100 + '%'; });
  P.tm.textContent = mmss(T) + ' / ' + mmss(P.tot);
  P.tl.setAttribute('aria-valuenow', Math.round(T)); P.tl.setAttribute('aria-valuetext', plain(P.title(e.i)) + ', ' + mmss(T));
}
function frame(now) {
  if (!P) return;
  const d = P.last ? Math.min(.1, (now - P.last) / 1000) : 0; P.last = now;
  if (P.playing && !P.drag) {
    let go = d * P.rate; const s = P.snd;
    if (s && P.voiceOn) {   // the drawing follows the recording; while it has not started yet, the drawing waits
      if (s.ended) go = P.tot;
      else if (s.paused || s.seeking || s.readyState < 3) { go = 0; if ((P.wait += d) > 6) noVoice(); }
      else { P.wait = 0; const e = s.currentTime - P.T - go; go = Math.abs(e) > .3 ? s.currentTime - P.T : Math.max(0, go + e * .12); }
    }
    dt = cl(go, 0, .2); P.T += go;
    if (P.T >= P.tot - .01) { P.T = P.tot - .001; P.j = P.ST.length - 1; setPlay(false); }
    else { let j = P.j; while (j < P.ST.length - 1 && P.T >= P.ST[j].t0 + P.ST[j].d) j++; while (j > 0 && P.T < P.ST[j].t0) j--; if (j !== P.j) { P.j = j; label(); } }
    draw(); dt = 0;
  }
  P.raf = requestAnimationFrame(frame);
}
// for the tests and for the narration tool
const probe = () => P && { T: P.T, j: P.j, tot: P.tot, playing: P.playing, voiceOn: P.voiceOn, rate: P.rate, ST: P.ST, SC: P.SC, snd: P.snd, full: P.box.classList.contains('full'), seek, see(j, f) { const e = P.ST[j]; P.go.hidden = true; LOG = []; seek(e.t0 + e.d * f); const r = LOG; LOG = null; return r; } };
return { has, name, render, stop, back, register, audio, texts, probe, init(a) { A = a; } };
})();
