// Video of the common-emitter calculator. Every number comes from the calculator's initial example: 12 V, gain 10, 0.5 mA,
// R_C 10 kΩ, R_E 910 Ω, R_1 160 kΩ, R_2 16 kΩ. In each part, a() draws the circuit and b() the panel beside or below it.
// Texts: <written|spoken>, and ^ where something appears on the screen. Both languages need the same number of ^ in each sentence.
VIDEO.register('ce', K => {
'use strict';
const { INK, MUT, LIN, BLU, GRN, ORG, CUR, BG, RED, PAN, cl, tw, mix, _, fx, line, rect, dot, ring, txt, al, eq, arrow, arrowH, resV, gnd, capH, capV, flow, scope } = K;
const RC = 10, RE = .91, RT = .962, I0 = .5, W = 6.283 / 3.2, SLATE = '#47597A', BOX = '#3A4C69';   // kΩ, mA; one cycle every 3.2 s
const sin = Math.sin, cos = Math.cos, min = Math.min;
// what the circuit does with a signal at the base, from cut-off to saturation
function st(sig, load) { const i = cl(I0 + sig / RT, 0, 1.063); return { vb: 1.083 + sig, i, ve: .458 + RE * (i - I0), vc: 7 - (load ? 5 : RC) * (i - I0) }; }
const fr = (n, d, cn, cd) => ({ n, d, cn, cd });
// the end of an equation, which appears later than its beginning
const late = (a, ...t) => t.map(x => typeof x === 'string' ? [x, INK, a] : Array.isArray(x) ? [x[0], x[1], a] : { ...x, a });
const fade = p => tw(0, .4, p);

// ------------------------------------------------------------------ the circuit, 480 x 400
function bjt(x, y, k, co) {
  const c = K.c; c.save(); c.translate(x, y); c.scale(k, k);
  line([[0, -25], [0, 25]], INK, 4.5); line([[0, -11], [42, -37]]); line([[0, 11], [42, 37]]);
  c.beginPath(); c.moveTo(36, 33.5); c.lineTo(22, 32); c.lineTo(28, 21.5); c.fillStyle = INK; c.fill();
  ring(16, 0, 37, co, 1.6); c.restore();
}
function circ(o = {}) {
  const q = o.q || st(0), hi = o.hi, A = k => hi && !hi.includes(k) ? .28 : 1, col = (k, d) => hi && hi.includes(k) ? d : INK, rb = o.rb || 0, bias = o.bias ?? 1;
  K.move(q.i * 2);
  const part = (x, y, n, v, how = 'l') => { txt(x, y, n, { al: how }); txt(x, y + 19, v, { al: how, z: 14, col: MUT }); };
  al(A('V'), () => { line([[140, 30], [310, 30]]); txt(225, 21, '+12 V', { al: 'c', w: 600 }); });
  al(A('IN'), () => { line([[30, 215], [76, 215]]); capH(80, 215, col('CAP', BLU)); line([[84, 215], [140, 215]]); dot(30, 215, 4, BLU); txt(14, 196, _('entrada', 'input'), { z: 15, col: BLU }); });
  al(A('B'), () => line([[140, 215], [268, 215]]));
  al(A('DIV') * bias * cl(1 - 2 * rb), () => {
    line([[140, 30], [140, 70]]); resV(140, 70, 150, col('DIV', BLU)); line([[140, 150], [140, 262]]); resV(140, 262, 342, col('DIV', BLU)); line([[140, 342], [140, 372]]); gnd(140, 372); dot(140, 215, 4, INK);
    part(122, 106, 'R_1', '160 kΩ', 'r'); part(122, 298, 'R_2', '16 kΩ', 'r');
  });
  al(A('DIV') * cl(2 * rb - 1), () => { line([[140, 30], [140, 70]]); resV(140, 70, 150, col('DIV', BLU)); line([[140, 150], [140, 215]]); dot(140, 215, 4, INK); part(122, 106, 'R_B', '2,2 MΩ', 'r'); });
  al(A('Q'), () => bjt(268, 215, 1, hi && hi.includes('Q') ? CUR : '#5B6E8C'));
  al(A('RC'), () => { line([[310, 30], [310, 58]]); resV(310, 58, 138, col('RC', ORG)); line([[310, 138], [310, 178]]); part(330, 92, 'R_C', '10 kΩ'); });
  al(A('RE'), () => { line([[310, 252], [310, 280]]); resV(310, 280, 350, col('RE', GRN)); line([[310, 350], [310, 372]]); gnd(310, 372); part(330, 312, 'R_E', '910 Ω'); });
  al(A('OUT'), () => { line([[310, 160], [386, 160]]); capH(390, 160, col('CAP', ORG)); line([[394, 160], [440, 160]]); dot(310, 160, 4, INK); dot(440, 160, 4, ORG); txt(462, 148, _('saída', 'output'), { z: 15, col: ORG, al: 'r' }); });
  al(o.load || 0, () => { line([[440, 160], [440, 210]]); resV(440, 210, 290, ORG); line([[440, 290], [440, 372]]); gnd(440, 372); part(422, 245, 'R_L', '10 kΩ', 'r'); });
  al(o.src || 0, () => {   // a signal source with its own resistance
    line([[30, 215], [30, 228]]); resV(30, 228, 284, BLU); line([[30, 284], [30, 296]]); ring(30, 314, 18, BLU); line([[30, 332], [30, 372]]); gnd(30, 372); part(48, 252, 'R_S', '600 Ω');
    const w = []; for (let x = -11; x <= 11; x++) w.push([30 + x, 314 - 7 * sin(x / 11 * 3.14)]); line(w, BLU);
  });
  al(o.cbc || 0, () => { line([[240, 215], [240, 176]]); capV(240, 172, CUR, 12); line([[240, 168], [240, 148], [310, 148]]); dot(240, 215, 4, INK); dot(310, 148, 4, INK); txt(220, 176, '5 pF', { al: 'r', col: CUR, w: 600, z: 16 }); });
  al(o.be || 0, () => { line([[268, 226], [310, 252]], CUR, 5); txt(330, 240, _('diodo', 'diode'), { col: CUR, w: 600, z: 16 }); });
  if (o.cur !== 0) al(o.cur ?? 1, () => { flow([[310, 30], [310, 178], [268, 204]], q.i, 70); flow([[268, 226], [310, 252], [310, 372]], q.i, 70); if (o.ib) flow([[140, 215], [268, 215]], q.i, 26, BLU, 2.6); });
  const tag = (x, y, s, co, how, a) => al(a, () => txt(x, y, s, { col: co, z: 16, w: 600, al: how, bg: BG }));
  tag(204, 244, fx(q.vb) + ' V', BLU, 'c', o.B || 0); tag(300, 275, fx(q.ve) + ' V', GRN, 'r', o.E || 0); tag(330, 182, fx(q.vc, 1) + ' V', ORG, 'l', o.C || 0); tag(330, 64, fx(q.i) + ' mA', CUR, 'l', o.I || 0);
  for (const [x, y, s, co, how = 'l', a = 1] of o.tags || []) tag(x, y, s, co, how, a);
}

// ------------------------------------------------------------------ pieces used by more than one panel
// a lever: b = long arm in kΩ, s = input signal, from −1 to 1
function lever(b, s, y = 150) {
  const c = K.c, k = 33, px = 96, L = b * k, l = RT * k, sl = .205 * s, yl = y - l * sl, yr = y + L * sl;
  c.beginPath(); c.moveTo(px, y + 5); c.lineTo(px - 17, y + 44); c.lineTo(px + 17, y + 44); c.closePath(); c.fillStyle = SLATE; c.fill();
  line([[px + L, y], [px, y], [px - l, y]], LIN, 1.5, [4, 5]);
  line([[px - l, yl], [px, y]], GRN, 8); line([[px, y], [px + L, yr]], ORG, 8); dot(px, y, 6, INK); dot(px - l, yl, 7, BLU); dot(px + L, yr, 7, ORG);
}
// the 12 V of the supply as a column: what R_C takes (a) and what is left for the collector (b)
function col12(q, a, b) {
  const y = 40, h = 20, x = 60, w = 80, d = (12 - q.vc) * h * a;
  rect(x, y, w, 240, BOX); rect(x, y, w, d, ORG); if (d > 24) txt(x + w / 2, y + d / 2 + 6, fx((12 - q.vc) * a, 1) + ' V', { al: 'c', col: '#1b1b1b', w: 600 });
  txt(x - 8, y + 6, '12', { al: 'r', z: 15, col: MUT }); txt(x - 8, y + 246, '0', { al: 'r', z: 15, col: MUT }); txt(x + w / 2, y + 264, 'volts', { al: 'c', z: 15, col: MUT });
  al(b, () => { line([[x - 4, y + 5 * h], [x + w + 70, y + 5 * h]], ORG, 2, [5, 5]); txt(x + w + 12, y + 5 * h - 8, 'V_C = 7 V', { col: ORG, w: 600, z: 15 }); });
  al((1 - b) * a, () => txt(x + w + 14, y + 30, _('queda em R_C', 'drop across R_C'), { col: ORG }));
}
// something that goes up (d = 1) or down (d = −1)
function row(y, n, co, u, d, s) { al(u * 3, () => { txt(30, y + 6, n, { col: co, w: 600 }); arrow(200, y + 16 * d, y + 16 * d - 32 * d * u, co, 4); txt(232, y + 6, s); }); }
function bar(y, n, len, v, co, u, z = 16) { al(u * 3, () => { txt(20, y, n, { col: MUT, z }); rect(20, y + 10, len * u, 28, co); txt(30 + len * u, y + 31, v, { w: 600 }); }); }
// the test bench: push the voltage of one side of the circuit and count the current it takes
function bench(v, n, co, r, u0, u1) {
  line([[80, 140], [80, 84], [186, 84]]); line([[234, 84], [330, 84]]); line([[80, 192], [80, 236], [385, 236], [385, 204]]); gnd(230, 236);
  ring(80, 166, 26, co); txt(80, 163, '+', { al: 'c', z: 19 }); txt(80, 185, '−', { al: 'c', z: 19 });
  ring(210, 84, 24, CUR); txt(210, 90, 'A', { al: 'c', col: CUR, w: 600 });
  rect(330, 56, 110, 148, '#2A3B57', 8); txt(385, 118, n, { al: 'c', w: 600 }); txt(385, 156, '?', { al: 'c', z: 26, col: MUT });
  al(u0, () => txt(116, 173, v, { col: co, w: 600, z: 20 }));
  al(u1, () => { flow([[80, 140], [80, 84], [186, 84]], 1, 60); flow([[234, 84], [330, 84]], 1, 60); txt(210, 44, _('quantos µA?', 'how many µA?'), { al: 'c', col: CUR, w: 600 }); });
  eq(240, 300, 21, [r, '=', fr(v.slice(1), _('corrente', 'current'), co, CUR)], u1);
}
// exponential of the base-emitter diode, in mA, and its slope resistance in kΩ
const diode = v => I0 * Math.exp((v - .625) / .02586);
const pct = (x, n = 0) => fx(x * 100, n) + ' %';

const scenes = [

// ================================================================== the question
{ g: ['A pergunta', 'The question'], t: ['De onde vem o ganho?', 'Where the gain comes from'], x: [
  ['Entra um sinal de ^0,2 V. Sai outro, de ^2 V, e ^de cabeça para baixo.', 'A ^0.2 V signal goes in. A ^2 V signal comes out, ^upside down.'],
  ['De onde vem essa multiplicação por 10? E por que a onda sai invertida?', 'Where does this multiplication by 10 come from? And why does the wave come out inverted?'],
  ['Vamos montar a resposta sem decorar fórmula, uma ideia por vez.', 'Let’s build the answer one idea at a time, without memorizing formulas.']],
  a(k, p, s) { circ({ q: st(.2 * sin(W * s)) }); },
  b(k, p, s, on) {
    const n = j => k ? 1 : cl((p - on.t(j)) / 2.5), fi = t => .2 * sin(6.283 * t), fo = t => -2.08 * sin(6.283 * t), t = W * s / 6.283 % 2, x = 20 + 220 * t;
    const Y = scope(20, 20, 440, 120, fi, BLU, { lo: -2.5, hi: 4.2, now: n(0), lab: _('entrada: 0,2 V de pico', 'input: 0,2 V peak') }), Z = scope(20, 165, 440, 120, fo, ORG, { lo: -2.5, hi: 4.2, now: n(1), lab: _('saída: 2 V de pico', 'output: 2 V peak') });
    al(on(0, 2), () => { line([[x, 50], [x, 140]], LIN, 1.5, [4, 5]); line([[x, 195], [x, 285]], LIN, 1.5, [4, 5]); dot(x, Y(fi(t)), 5.5, BLU); dot(x, Z(fo(t)), 5.5, ORG); });
    txt(240, 312, _('mesma escala nos dois quadros', 'same scale in both frames'), { al: 'c', z: 15, col: MUT });
  } },

// ================================================================== the quiescent point
{ g: ['Ponto de repouso', 'Quiescent point'], t: ['O transistor é uma torneira', 'The transistor is a faucet'], x: [
  ['O transistor funciona como uma torneira: uma corrente ^pequena na base comanda uma corrente ^grande no coletor.', 'The transistor works like a faucet: a ^small base current controls a ^large collector current.'],
  ['Com β igual a 100, cada ^1 µA na base deixa passar ^100 µA no coletor.', 'With β equal to 100, every ^1 µA into the base lets ^100 µA through the collector.'],
  ['As duas ^se juntam no emissor. Como a da base é muito pequena, ^a do emissor é quase igual à do coletor.', 'The two ^join at the emitter. Since the base part is tiny, ^the emitter current is almost equal to the collector current.']],
  a() { circ({ hi: ['Q', 'B', 'RC', 'RE', 'V'], ib: 1 }); },
  b(k, p, s, on) {
    const m = on(2, 0, 2), n = k ? 100 : Math.round(on(0, 1, 2.5) * 100);
    al(1 - m, () => txt(70, 50, 'base', { al: 'c', col: BLU })); al(1 - 2 * m, () => txt(270, 50, _('coletor', 'collector'), { al: 'c', col: CUR })); al(2 * m - 1, () => txt(270, 50, _('emissor', 'emitter'), { al: 'c', col: CUR }));
    for (let i = 0; i < n; i++) dot(180 + i % 10 * 20, 76 + (i / 10 | 0) * 16, 5, CUR);
    al(on(0, 0), () => dot(mix(70, 160, m), mix(148, 220, m), 5, BLU));
    al(on(1, 0) * (1 - m), () => txt(70, 180, '1 µA', { al: 'c' })); al(on(1, 1), () => txt(270, 262, m < .9 ? '100 µA' : '101 µA', { al: 'c' }));
    eq(240, 304, 21, k < 2 ? ['I_C', '=', 'β', '·', 'I_B'] : ['I_E', '=', 'I_C', '+', 'I_B', '≈', 'I_C'], k < 2 ? on(1, 1) : on(2, 1));
  } },

{ t: ['Por que levantar a base', 'Why lift the base'], x: [
  ['Entre base e emissor existe um diodo. Ele só conduz a partir de uns ^0,6 V, e em um sentido só.', 'Between base and emitter there is a diode. It only conducts above about ^0.6 V, and in one direction only.'],
  ['Sozinho, um sinal de ^0,2 V nunca chega lá. O transistor fica ^desligado e nada passa.', 'On its own, a ^0.2 V signal never gets there. The transistor stays ^off and nothing passes.'],
  ['O divisor <R_1 e R_2|de érre um e érre dois> ^levanta a base para 1,08 V. O sinal balança em volta desse ponto, e o transistor fica ^sempre ligado.', 'The divider <R_1 and R_2|of R one and R two> ^lifts the base to 1.08 V. The signal swings around that point, and the transistor ^stays on all the time.']],
  a(k, p, s, on) {
    const u = on(2, 0, 2.5), vb = 1.083 * u + .2 * sin(W * s) * on(1, 0), i = Math.max(0, (vb - .6) / RT);
    circ({ q: { vb, i, ve: 0, vc: 12 - 10 * i }, hi: k < 1 ? ['Q', 'B'] : k < 2 ? ['Q', 'B', 'IN', 'RE'] : ['Q', 'B', 'IN', 'DIV', 'V', 'RE', 'RC'], bias: mix(.15, 1, u), B: on(1, 0), be: k ? 0 : tw(.3, 1, p) });
  },
  b(k, p, s, on) {
    if (!k) {
      const X = v => 50 + (v + .3) / 1.2 * 410, Y = i => 250 - i * 200, t = on.t(0), v = p < t ? mix(-.25, .585, tw(.5, t, p)) : mix(.585, .64, tw(t, t + 1.2, p)), C = [];
      rect(50, 20, 410, 260, PAN, 6); line([[X(0), 20], [X(0), 280]], LIN, 1.5); line([[50, 250], [460, 250]], LIN, 1.5);
      for (let x = -.3; x < .646; x += .004) C.push([X(x), Y(diode(x))]); line(C, CUR, 3); dot(X(v), Y(diode(v)), 6.5, INK);
      txt(62, 44, _('corrente', 'current'), { z: 15, col: CUR }); txt(460, 302, _('tensão base-emissor', 'base-emitter voltage'), { z: 15, col: MUT, al: 'r' }); txt(X(0) + 6, 270, '0 V', { z: 14, col: MUT });
      al(on(0, 0), () => { line([[X(.6), 30], [X(.6), 250]], RED, 2, [7, 6]); txt(X(.6) - 8, 56, '0,6 V', { al: 'r', col: RED, w: 600 }); txt(X(.3), 228, _('não conduz', 'no current'), { al: 'c', z: 16, col: MUT }); txt(384, 150, _('conduz', 'conducts'), { z: 16, col: GRN }); });
      return;
    }
    const u = on(2, 0, 2.5), am = on(1, 0), Y = scope(20, 20, 440, 260, t => 1.083 * u + .2 * am * sin(6.283 * t + W * s), BLU, { lo: -.35, hi: 1.8, lab: _('tensão da base', 'base voltage') });
    line([[20, Y(.6)], [460, Y(.6)]], RED, 2, [7, 6]); txt(452, Y(.6) - 8, _('0,6 V: começa a conduzir', '0,6 V: starts to conduct'), { al: 'r', z: 15, col: RED, bg: PAN }); line([[20, Y(0)], [460, Y(0)]], LIN, 1.5); txt(30, Y(0) - 7, '0 V', { z: 14, col: MUT, bg: PAN });
    al(on(1, 1) * (1 - on(2, 0)), () => txt(240, 312, _('transistor desligado', 'transistor off'), { al: 'c', col: RED, w: 600 })); al(on(2, 1), () => txt(240, 312, _('transistor ligado o tempo todo', 'transistor on all the time'), { al: 'c', col: GRN, w: 600 }));
  } },

{ t: ['R_E define a corrente', 'R_E sets the current'], x: [
  ['O emissor segue a base, sempre uns ^0,63 V abaixo. Com ^1,08 V na base, sobram ^0,46 V no emissor.', 'The emitter follows the base, always about ^0.63 V below it. With ^1.08 V at the base, the emitter is left with ^0.46 V.'],
  ['Esses 0,46 V estão sobre <R_E|o resistor do emissor>. A lei de Ohm faz o resto: 0,46 V ^em 910 Ω dá ^0,5 mA.', 'That 0.46 V sits across <R_E|the emitter resistor>. Ohm’s law does the rest: 0.46 V ^across 910 Ω gives ^0.5 mA.'],
  ['E a corrente se corrige sozinha: se ela tenta subir, ^o emissor sobe, sobra ^menos tensão entre base e emissor, e ela ^volta.', 'And the current corrects itself: if it tries to rise, ^the emitter rises, there is ^less voltage between base and emitter, and it ^comes back.']],
  nudge(k, p, on) { return k < 2 ? 0 : .12 * (tw(on.t(0) - .8, on.t(0) + .6, p) - tw(on.t(2), Math.min(on.t(2) + 1.5, on.d - .15), p)); },
  a(k, p, s, on) { const d = this.nudge(k, p, on), q = st(0); q.i += d; q.ve += RE * d; circ({ q, hi: ['Q', 'B', 'RE', 'DIV', 'V'], B: on(0, 1), E: on(0, 2), I: on(1, 1) }); },
  b(k, p, s, on) {
    const d = this.nudge(k, p, on), H = 180, y0 = 222, e = (.458 + RE * d) * H / 1.083, m = y0 - H + (H - e) / 2 + 6;
    rect(70, y0 - H, 70, H, BLU); txt(105, y0 + 24, 'base', { al: 'c', col: BLU }); txt(235, y0 + 24, _('emissor', 'emitter'), { al: 'c', col: GRN }); al(on(0, 1), () => txt(105, y0 - H - 10, '1,08 V', { al: 'c', w: 600 }));
    al(on(0, 0), () => { rect(200, y0 - H, 70, H - e - 3, BOX); txt(284, m, (d > .004 ? fx(.625 - RE * d) : '0,63') + ' V', { w: 600 }); txt(348, m, _('no diodo', 'in the diode'), { col: MUT, z: 15 }); });
    al(on(0, 2), () => { rect(200, y0 - e, 70, e, GRN); txt(284, y0 - e / 2 + 6, fx(.458 + RE * d) + ' V', { w: 600 }); txt(348, y0 - e / 2 + 6, _('sobre R_E', 'across R_E'), { col: MUT, z: 15 }); });
    if (k === 1) eq(240, 302, 20, ['I_E', '=', fr('0,46 V', '910 Ω', GRN), ...late(on(1, 1), '=', ['0,5 mA', CUR])], on(1, 0));
    if (k === 2) [_('a corrente sobe, e o emissor sobe junto', 'the current rises, and so does the emitter'), _('sobra menos tensão no diodo', 'less voltage is left in the diode'), _('a corrente volta para 0,5 mA', 'the current goes back to 0,5 mA')].forEach((t, j) => al(on(2, j) * (j < 2 ? 1 - on(2, j + 1, .4) : 1), () => txt(240, 300, t, { al: 'c', w: 600, col: j < 2 ? RED : GRN })));
  } },

{ t: ['E se trocar o transistor?', 'Swapping the transistor'], x: [
  ['Dois transistores do mesmo modelo podem ter β bem diferente: um com ^100, outro com ^200. O circuito precisa funcionar com os dois.', 'Two transistors of the same model can have very different <β|betas>: one with ^100, another with ^200. The circuit has to work with both.'],
  ['Com um único resistor alimentando a base, o dobro de β daria quase o ^dobro da corrente. O coletor ^despencaria de 7 para 2,4 V.', 'With a single resistor feeding the base, twice the β would give almost ^twice the current. The collector would ^plunge from 7 to 2.4 V.'],
  ['O divisor firma a ^tensão da base, e <R_E|o resistor do emissor> transforma essa tensão em corrente. Ela passa de 0,50 para ^0,54 mA: só 8 % a mais.', 'The divider holds the ^base voltage steady, and <R_E|the emitter resistor> turns it into current. It goes from 0.50 to ^0.54 mA: only 8 % more.']],
  a(k, p, s, on) {
    const u = k === 1 ? on(1, 0, 1.5) : on(2, 1, 1.2), i = k === 1 ? mix(.5, .96, u) : k ? mix(.5, .54, u) : .5, q = { vb: 1.083 + (k === 1 ? .42 * u : .04 * u), i, ve: .91 * i, vc: 12 - 10 * i };
    circ({ q, rb: k === 1 ? tw(0, .6, p) : k ? 1 - tw(0, .6, p) : 0, hi: k ? ['Q', 'B', 'RE', 'RC', 'V', 'DIV'] : ['Q', 'B'], C: k ? 1 : 0, I: k ? 1 : 0, B: on(2, 0), ib: 1, tags: [[330, 226, 'β = ' + ((k ? u : on(0, 1)) > .5 ? 200 : 100), CUR]] });
  },
  b(k, p, s, on) {
    if (!k) {
      txt(240, 40, _('mesma corrente na base: 1 µA', 'same base current: 1 µA'), { al: 'c', col: MUT, z: 16 });
      [[90, 100, on(0, 0, 1)], [195, 200, on(0, 1, 1)]].forEach(([y, b, u]) => al(u * 3, () => { txt(30, y, 'β = ' + b, { w: 600, z: 19 }); dot(40, y + 33, 5.5, BLU); rect(66, y + 18, b * 1.5 * u, 30, CUR); txt(78 + b * 1.5 * u, y + 39, b + ' µA', { w: 600 }); }));
      return;
    }
    const r = (y, b, i, u, co) => al(u * 3, () => { txt(30, y, 'β = ' + b, { w: 600 }); rect(30, y + 12, i * 300 * u, 30, co); txt(42 + i * 300 * u, y + 33, fx(i) + ' mA', { w: 600 }); });
    al(fade(p), () => {
      txt(240, 34, k === 1 ? _('um resistor só na base', 'a single resistor at the base') : _('divisor na base e R_E no emissor', 'divider at the base, R_E at the emitter'), { al: 'c', col: MUT, z: 16 }); r(78, 100, .5, 1, SLATE);
      if (k === 1) { r(158, 200, .96, on(1, 0, 1.5), RED); al(on(1, 1), () => txt(240, 262, _('coletor: de 7 V para 2,4 V', 'collector: from 7 V to 2,4 V'), { al: 'c', col: ORG, w: 600, z: 19 })); al(on(1, 0), () => txt(240, 300, '+92 %', { al: 'c', col: RED, w: 600, z: 19 })); }
      else { r(158, 200, .54, on(2, 1, 1), GRN); al(on(2, 0), () => txt(240, 262, _('a tensão da base quase não muda', 'the base voltage barely changes'), { al: 'c', col: BLU, w: 600 })); al(on(2, 1), () => txt(240, 300, _('+8 %, em vez de +92 %', '+8 %, instead of +92 %'), { al: 'c', col: GRN, w: 600, z: 19 })); }
    });
  } },

{ t: ['R_C: corrente vira tensão', 'R_C: current to voltage'], x: [
  ['A mesma corrente de 0,5 mA desce <por R_C|pelo resistor do coletor>. Em 10 kΩ, ela deixa uma queda de ^5 V.', 'The same 0.5 mA flows down through <R_C|the collector resistor>. In 10 kΩ, it leaves a drop of ^5 V.'],
  ['O coletor fica com o que sobra da alimentação: ^12 V menos 5 V, ^7 V.', 'The collector gets what is left of the supply: ^12 V minus 5 V, ^7 V.'],
  ['Assim ele tem espaço para ^subir e para ^descer quando o sinal chegar. Este é o ponto de repouso.', 'That gives it room to go ^up and to go ^down when the signal arrives. This is the quiescent point.']],
  a(k, p, s, on) { circ({ hi: ['V', 'RC', 'Q', 'RE', 'OUT'], I: 1, C: on(1, 1), E: k > 1 ? 1 : 0 }); },
  b(k, p, s, on) {
    col12(st(0), on(0, 0, 1.5), on(1, 0));
    if (!k) eq(330, 170, 20, ['0,5 mA', '·', '10 kΩ', '=', ['5 V', ORG]], on(0, 0)); if (k === 1) eq(330, 170, 20, ['V_C', '=', '12', '−', '5', ...late(on(1, 1), '=', ['7 V', ORG])], on(1, 0));
    al(on(2, 0), () => { arrow(240, 136, 44, ORG); txt(256, 95, _('pode subir 5 V', 'can rise 5 V')); }); al(on(2, 1), () => { arrow(240, 144, 252, ORG); txt(256, 205, _('pode descer 5,6 V', 'can drop 5,6 V')); });
  } },

// ================================================================== signal and gain
{ g: ['Sinal e ganho', 'Signal and gain'], t: ['O sinal entra', 'The signal arrives'], x: [
  ['Agora o sinal chega. Primeiro, ele levanta a ^base um pouquinho: 0,2 V.', 'Now the signal arrives. First, it lifts the ^base a little: 0.2 V.'],
  ['O ^emissor vai junto e sobe quase o mesmo. Mais tensão <em R_E|no resistor do emissor> pede ^mais corrente: 0,21 mA a mais.', 'The ^emitter goes along and rises almost as much. More voltage across <R_E|its resistor> calls for ^more current: 0.21 mA more.'],
  ['Mais corrente <em R_C|no resistor do coletor>, mais queda. O coletor ^desce 2,1 V.', 'More current through <R_C|the collector resistor>, more drop. The collector ^goes down 2.1 V.'],
  ['Base para cima, coletor para baixo: está aí a inversão. No ciclo inteiro, fica assim.', 'Base up, collector down: that is the inversion. Over a full cycle, it looks like this.']],
  a(k, p, s, on) {
    const q = k > 2 ? st(.2 * cos(W * p)) : { vb: 1.083 + .2 * on(0, 0, 1.2), ve: .458 + .189 * on(1, 0, 1.2), i: .5 + .208 * on(1, 1, 1.2), vc: 7 - 2.08 * on(2, 0, 1.5) };
    circ({ q, B: 1, E: 1, I: 1, C: 1, hi: [['IN', 'B', 'Q'], ['B', 'Q', 'RE'], ['V', 'RC', 'Q', 'OUT'], null][k] });
  },
  b(k, p, s, on) {
    if (k < 3) {
      row(60, 'base', BLU, on(0, 0, 1.2), 1, _('sobe 0,20 V', 'rises 0,20 V')); row(125, _('emissor', 'emitter'), GRN, on(1, 0, 1.2), 1, _('sobe 0,19 V', 'rises 0,19 V'));
      row(190, _('corrente', 'current'), CUR, on(1, 1, 1.2), 1, _('sobe 0,21 mA', 'rises 0,21 mA')); row(255, _('coletor', 'collector'), ORG, on(2, 0, 1.5), -1, _('desce 2,1 V', 'drops 2,1 V')); return;
    }
    const n = min(1, p / 6.4), f = t => cos(6.283 * t), t = p / 3.2 % 2, x = 20 + 220 * t;
    const q = [[14, .2, BLU, _('base: 0,2 V', 'base: 0,2 V'), -.25, .5], [114, .21, CUR, _('corrente: 0,21 mA', 'current: 0,21 mA'), -.25, .5], [214, -2.08, ORG, _('coletor: 2,1 V, invertido', 'collector: 2,1 V, inverted'), -2.5, 5]];
    for (const [y, a, co, lab, lo, hi] of q) { const Y = scope(20, y, 440, 88, t => a * f(t), co, { lo, hi, now: n, lab }); if (n === 1) { line([[x, y + 26], [x, y + 88]], LIN, 1.5, [4, 5]); dot(x, Y(a * f(t)), 5, co); } }
  } },

{ t: ['O ganho é uma alavanca', 'Gain is a lever'], x: [
  ['A mesma variação de corrente passa embaixo e em cima. ^Embaixo ela encontra pouca resistência; ^em cima, muita.', 'The same change in current flows at the bottom and at the top. ^At the bottom it meets little resistance; ^at the top, a lot.'],
  ['Funciona como uma alavanca: o braço ^curto é <R_E mais r\'_e, a resistência interna do transistor|o resistor do emissor mais a resistência interna do transistor, chamada érre linha é>. O ^longo é <R_C|o resistor do coletor>.', 'It works like a lever: the ^short arm is <R_E plus r\'_e, the transistor’s internal resistance|the emitter resistor plus the transistor’s internal resistance, called r e prime>. The ^long one is <R_C|the collector resistor>.'],
  ['O ganho é a razão entre os braços: ^10 kΩ sobre 962 Ω, cerca de ^10,4. O sinal de menos é a inversão.', 'The gain is the ratio between the arms: ^10 kΩ over 962 Ω, about ^10.4. The minus sign is the inversion.']],
  a(k, p, s) { circ({ q: st(.2 * sin(W * s)), hi: ['V', 'RC', 'Q', 'RE', 'B', 'OUT', 'IN'], I: 1, B: 1, C: 1 }); },
  b(k, p, s, on) {
    if (!k) {
      const g = .208 * sin(W * s), u = on(0, 0), v = on(0, 1, 1.2);
      txt(195, 140, _('mesma variação', 'same change'), { al: 'c', col: CUR, w: 600, z: 16 }); txt(195, 164, fx(g) + ' mA', { al: 'c', col: CUR });
      al(u, () => { txt(75, 42, "R_E + r'_e", { al: 'c', col: GRN }); rect(55, 60, 40, 18, GRN); txt(75, 104, '962 Ω', { al: 'c' }); txt(75, 312, fx(g * .962) + ' V', { al: 'c', col: GRN, w: 600, z: 19 }); });
      al(v * 3, () => { txt(330, 42, 'R_C', { al: 'c', col: ORG }); rect(310, 60, 40, 187 * v, ORG); txt(330, 272, '10 kΩ', { al: 'c' }); txt(330, 312, fx(-g * 10, 1) + ' V', { al: 'c', col: ORG, w: 600, z: 19 }); });
      return;
    }
    lever(10, sin(W * s)); txt(64, 80, '0,2 V', { al: 'c', col: BLU, w: 600 }); txt(452, 50, '2,1 V', { al: 'r', col: ORG, w: 600 });
    al(on(1, 0), () => txt(28, 222, "R_E + r'_e", { col: GRN, w: 600 })); al(on(1, 1), () => txt(260, 222, 'R_C', { col: ORG, w: 600, al: 'c' }));
    eq(240, 288, 22, [_('ganho', 'gain'), '=', '−', fr('R_C', "R_E + r'_e", ORG, GRN), '=', '−', fr('10 000', '962'), ...late(on(2, 1), '≈', ['−10,4', CUR])], on(2, 0));
  } },

{ t: ["Quem é r'_e", "What is r'_e"], x: [
  ['<r\'_e é a resistência|A resistência interna do transistor é a> do diodo base-emissor: quanto a tensão dele precisa crescer para a corrente crescer.', '<r\'_e is the resistance|The transistor’s internal resistance is that> of the base-emitter diode: how much its voltage has to grow for the current to grow.'],
  ['No gráfico, ela sai da ^inclinação da curva: 26 mV divididos pela corrente. Com 0,5 mA, cerca de ^52 Ω.', 'On the graph, it comes from the ^slope of the curve: 26 mV divided by the current. With 0.5 mA, about ^52 Ω.'],
  ['Só que a corrente muda com o sinal, e <r\'_e|essa resistência> muda junto, de ^37 a 89 Ω. Sem <R_E|o resistor do emissor>, o ganho pularia entre ^113 e 274: distorção.', 'But the current changes with the signal, and <r\'_e|this resistance> changes with it, from ^37 to 89 Ω. Without <R_E|the emitter resistor>, the gain would jump between ^113 and 274: distortion.'],
  ['Com <R_E|ele> na soma, essa variação quase some. O ganho fica entre ^10,0 e 10,6.', 'With <R_E|it> in the sum, that variation almost disappears. The gain stays between ^10.0 and 10.6.']],
  a(k, p, s) { circ({ q: st(k === 2 ? .2 * sin(W * p) : 0), hi: k < 3 ? ['Q', 'B', 'RE'] : ['Q', 'B', 'RE', 'RC', 'V'], I: 1 }); },
  b(k, p, s, on) {
    if (k > 2) {
      txt(20, 60, _('sem R_E', 'without R_E'), { w: 600 }); rect(20, 74, 113 * 1.5, 34, '#8A4A52'); rect(20 + 113 * 1.5, 74, 161 * 1.5, 34, RED, 0); txt(20 + 113 * 1.5, 132, '113', { al: 'c', col: MUT }); txt(430, 132, '274', { al: 'r', col: MUT });
      al(on(3, 0), () => { txt(20, 200, _('com R_E', 'with R_E'), { w: 600 }); rect(20, 214, 15, 34, GRN, 2); rect(35, 214, 2, 34, INK, 0); txt(20, 272, _('10,0 a 10,6', '10,0 to 10,6'), { col: MUT }); txt(56, 238, _('estável, em troca de um ganho menor', 'stable, in exchange for a lower gain'), { z: 16, col: GRN }); }); return;
    }
    const c = K.c, i = k === 2 ? .5 + .208 * sin(W * p) : .5, X = v => 50 + (v - .52) / .13 * 390, Y = i => 280 - i * 250, v = .625 + .02586 * Math.log(i / .5), r = .02586 / i, C = [];
    rect(50, 20, 410, 260, PAN, 6); for (let n = 0; n <= 120; n++) { const v = .52 + .13 * n / 120; C.push([X(v), Y(diode(v))]); }
    c.save(); c.beginPath(); c.rect(50, 20, 410, 260); c.clip(); line(C, CUR, 3); al(on(1, 0), () => line([[X(v - .03), Y(i - .03 / r)], [X(v + .03), Y(i + .03 / r)]], GRN, 2.4)); c.restore(); dot(X(v), Y(i), 6, INK);
    txt(62, 44, _('corrente', 'current'), { z: 15, col: CUR }); txt(460, 302, _('tensão base-emissor', 'base-emitter voltage'), { z: 15, col: MUT, al: 'r' });
    eq(170, 104, 20, ["r'_e", '=', fr('26 mV', fx(i) + ' mA', INK, CUR), ...late(on(1, 1), '=', [Math.round(r * 1000) + ' Ω', GRN])], on(1, 0));
    al(on(2, 0), () => txt(170, 148, _('de 37 a 89 Ω', 'from 37 to 89 Ω'), { al: 'c', z: 16, col: MUT })); al(on(2, 1), () => { eq(170, 196, 19, [_('sem R_E: ganho', 'without R_E: gain'), [String(Math.round(10 / r)), RED]]); txt(170, 220, _('de 113 a 274', 'from 113 to 274'), { al: 'c', z: 16, col: MUT }); });
  } },

// ================================================================== resistances and load
{ g: ['Resistências e carga', 'Resistances and load'], t: ['Resistência de entrada', 'Input resistance'], x: [
  ['Quanto o circuito pesa para a fonte de sinal? O teste é simples: empurre a entrada ^0,1 V e conte a ^corrente que ela pede.', 'How heavy is the circuit for the signal source? The test is simple: push the input up ^0.1 V and count the ^current it asks for.'],
  ['O emissor acompanha a base, e 0,1 V aparece sobre ^<r\'_e + R_E, 962 Ω|a resistência interna mais o resistor do emissor, 962 Ω>. São ^104 µA a mais passando por ali.', 'The emitter follows the base, so 0.1 V shows up across ^<r\'_e + R_E, 962 Ω|the internal resistance plus the emitter resistor, 962 Ω>. That is ^104 µA more flowing there.'],
  ['Mas a base só fornece ^1 de cada 101 partes: 1 µA. O resto vem do ^coletor, direto da alimentação.', 'But the base supplies only ^1 part in 101: 1 µA. The rest comes from the ^collector, straight from the supply.'],
  ['Então, para quem empurra, 0,1 V custa só ^1 µA. É como se 962 Ω valessem 101 vezes mais: ^97 kΩ.', 'So, for whoever is pushing, 0.1 V costs only ^1 µA. It is as if 962 Ω were worth 101 times more: ^97 kΩ.'],
  ['Falta o divisor. A alimentação não se move com o sinal, então vale como terra: <R_1|érre um> ^dobra para baixo e fica em paralelo com <R_2|érre dois>: ^14,5 kΩ.', 'Now the divider. The supply does not move with the signal, so it acts as ground: <R_1|R one> ^folds down, in parallel with <R_2|R two>: ^14.5 kΩ.'],
  ['Os mesmos 0,1 V puxam ^6,9 µA no divisor e ^1 µA na base. Juntos, 7,9 µA: a entrada vale ^12,7 kΩ.', 'The same 0.1 V draws ^6.9 µA in the divider and ^1 µA in the base. Together, 7.9 µA: the input is worth ^12.7 kΩ.'],
  ['Quem manda é o ^divisor. Aumentar <R_1 e R_2|os resistores dele> deixa a entrada mais leve, mas o ponto de repouso fica ^menos firme.', 'The ^divider is in charge. Larger <R_1 and R_2|resistors there> make the input lighter, but the quiescent point gets ^less firm.']],
  a(k, p, s, on) {
    const u = on(0, 0), q = st(.1 * u), T = [[16, 244, '+0,1 V', BLU, 'l', u]];
    if (!k) T.push([112, 190, '? µA', CUR, 'c', on(0, 1)]);
    if (k === 1 || k === 2) T.push([298, 275, '+0,1 V', GRN, 'r', on(1, 0)], [322, 274, '+104 µA', CUR, 'l', on(1, 1)]);
    if (k === 2) T.push([204, 244, '+1 µA', BLU, 'c', on(2, 0)], [322, 184, '+103 µA', CUR, 'l', on(2, 1)]);
    if (k === 3) T.push([204, 244, '+1 µA', BLU, 'c', 1], [330, 222, '97 kΩ', BLU, 'l', on(3, 1)]);
    if (k === 4) T.push([158, 250, '14,5 kΩ', GRN, 'l', on(4, 1)]);
    if (k === 5) T.push([158, 250, '+6,9 µA', CUR, 'l', on(5, 0)], [204, 204, '+1 µA', CUR, 'c', on(5, 1)], [130, 174, '7,9 µA', CUR, 'r', on(5, 2)]);
    if (k === 6) T.push([16, 264, '12,7 kΩ', GRN, 'l', 1]);
    circ({ q, hi: [['IN', 'B', 'Q', 'DIV', 'RE', 'RC', 'V', 'OUT'], ['B', 'Q', 'RE', 'IN'], ['V', 'RC', 'B', 'Q', 'RE', 'IN'], ['IN', 'B', 'Q', 'RE'], ['IN', 'DIV', 'V'], ['IN', 'DIV', 'B', 'Q'], ['IN', 'DIV', 'V', 'B', 'Q', 'RE']][k], ib: 1, tags: T });
  },
  b(k, p, s, on) {
    const c = K.c, f = fade(p);
    if (!k) bench('+0,1 V', _('entrada', 'input'), BLU, 'r_{in}', on(0, 0), on(0, 1));
    if (k === 1) al(f, () => {
      const x = 190, u = on(1, 0); dot(x, 36, 5.5, BLU); txt(x - 18, 42, 'base: +0,1 V', { al: 'r', col: BLU, w: 600 });
      line([[x, 36], [x, 56]]); resV(x, 56, 104, GRN); line([[x, 104], [x, 118]]); resV(x, 118, 202, GRN); line([[x, 202], [x, 224]]); gnd(x, 224); txt(x - 24, 86, "r'_e: 52 Ω", { al: 'r' }); txt(x - 24, 166, 'R_E: 910 Ω', { al: 'r' });
      al(u, () => { line([[x + 34, 56], [x + 42, 56], [x + 42, 202], [x + 34, 202]], MUT, 2); txt(x + 56, 136, '962 Ω', { col: GRN, w: 600, z: 20 }); }); al(on(1, 1), () => flow([[x, 36], [x, 224]], 1, 50));
      eq(240, 296, 21, [fr('0,1 V', '962 Ω', BLU, GRN), '=', ['104 µA', CUR]], on(1, 1));
    });
    if (k === 2) al(f, () => {   // widths in proportion to the currents
      const w = 62, x = 210, u = on(2, 0, 1), v = on(2, 1, 1), D = '#8A6B12';
      rect(x, 150, w + 2, 112, CUR, 0); flow([[x + w / 2, 156], [x + w / 2, 262]], 1, 50, D, 5); txt(x + w + 18, 222, _('emissor: 104 µA', 'emitter: 104 µA'), { w: 600, col: CUR });
      al(u * 3, () => { rect(x - 150 * u, 150, 150 * u, 2.5, BLU, 0); txt(x - 150, 138, _('base: 1 µA', 'base: 1 µA'), { col: BLU, w: 600 }); });
      al(v * 3, () => { rect(x + 2, 150 - 112 * v, w, 112 * v, CUR, 0); flow([[x + w / 2, 44], [x + w / 2, 150]], v, 50, D, 5); txt(x + w + 18, 88, _('coletor: 103 µA', 'collector: 103 µA'), { w: 600, col: CUR }); });
      txt(240, 304, _('larguras na proporção das correntes', 'widths in proportion to the currents'), { al: 'c', z: 15, col: MUT });
    });
    if (k === 3) al(f, () => {
      const n = 1 + Math.round(on(3, 1, 1.6) * 100); eq(240, 56, 21, [fr('0,1 V', '1 µA', BLU, CUR), ...late(on(3, 1), '≈', ['97 kΩ', BLU])], on(3, 0));
      for (let i = 0; i < n; i++) rect(54 + i % 17 * 22, 110 + (i / 17 | 0) * 22, 18, 18, i ? '#3F6FA8' : GRN, 3);
      al(1 - on(3, 1), () => txt(82, 125, '962 Ω', { col: GRN, w: 600 })); al(on(3, 1), () => eq(240, 282, 21, ['101', '·', ['962 Ω', GRN], '≈', ['97 kΩ', BLU]]));
    });
    if (k === 4) al(f, () => {   // R_1 swings from the supply to the ground, beside R_2
      const u = on(4, 0, 2), x = 190, y = 150, px = x + 100 * u, g = -Math.PI * (1 - u), ex = px - 110 * sin(g), ey = y + 110 * cos(g);
      line([[70, y], [px, y]]); dot(70, y, 5, BLU); txt(70, y - 14, 'base', { al: 'c', col: BLU, z: 16 }); dot(x, y, 4.5, INK);
      line([[x, y], [x, y + 18]]); resV(x, y + 18, y + 88, BLU); line([[x, y + 88], [x, y + 106]]); gnd(x, y + 106); txt(x - 20, y + 48, 'R_2', { al: 'r' }); txt(x - 20, y + 67, '16 kΩ', { al: 'r', z: 14, col: MUT });
      c.save(); c.translate(px, y); c.rotate(g); line([[0, 0], [0, 18]]); resV(0, 18, 88, BLU); line([[0, 88], [0, 106]]); c.restore();
      const lx = mix(x + 22, px + 22, u), ly = mix(y - 62, y + 48, u); al(Math.abs(u - .5) * 2, () => { txt(lx, ly, 'R_1'); txt(lx, ly + 19, '160 kΩ', { z: 14, col: MUT }); });
      al(1 - u * 2, () => { line([[x - 24, y - 106], [x + 24, y - 106]]); txt(x + 34, y - 101, '+12 V', { w: 600 }); txt(x + 92, y - 101, _('parada para o sinal', 'still for the signal'), { z: 15, col: MUT }); }); al(u * 2 - 1, () => gnd(ex, ey - 4));
      eq(240, 302, 20, [fr('160 · 16', '160 + 16'), '=', ['14,5 kΩ', GRN]], on(4, 1));
    });
    if (k === 5) al(f, () => {
      const u = on(5, 0, 1), v = on(5, 1, 1), a = 41.2 * u, b = 6.2 * v, x = 190, y = 84, D = '#8A6B12';
      al(u * 3, () => { rect(x, y + b, a, a + 86 * u, CUR, 0); rect(40, y + b, x - 40, a, CUR, 0); flow([[40, y + b + a / 2], [x + a / 2, y + b + a / 2], [x + a / 2, y + 126]], 1, 50, D, 4); txt(x + 56, y + 108, _('divisor: 6,9 µA', 'divider: 6,9 µA'), { w: 600, col: CUR }); });
      al(v * 3, () => { rect(40, y, x - 40 + 41.2 + 140 * v, b, '#FFF0B8', 0); txt(x + 56, y - 12, _('base: 1 µA', 'base: 1 µA'), { w: 600, col: '#FFF0B8' }); });
      al(on(5, 2), () => txt(40, y - 12, _('entrada: 7,9 µA', 'input: 7,9 µA'), { w: 600, col: CUR })); eq(240, 286, 21, ['r_{in}', '=', fr('0,1 V', '7,9 µA', BLU, CUR), '=', ['12,7 kΩ', GRN]], on(5, 2));
    });
    if (k === 6) al(f, () => {
      const u = on(6, 0), dim = mix(1, .45, u); al(dim, () => bar(28, _('transistor, visto da base', 'transistor, seen from the base'), 97 * 3.5, '97 kΩ', BLU, 1)); bar(104, _('divisor: R_1 em paralelo com R_2', 'divider: R_1 in parallel with R_2'), 14.5 * 3.5, '14,5 kΩ', u > .5 ? CUR : SLATE, 1);
      bar(180, _('os dois em paralelo: a entrada', 'both in parallel: the input'), 12.7 * 3.5, '12,7 kΩ', GRN, 1); txt(190, 211, _('na calculadora: 12,9 kΩ', 'in the calculator: 12,9 kΩ'), { z: 15, col: MUT });
      al(on(6, 1), () => { txt(240, 274, _('R_1 e R_2 maiores', 'larger R_1 and R_2'), { al: 'c', w: 600 }); txt(240, 300, _('entrada mais leve, repouso menos firme', 'lighter input, less firm quiescent point'), { al: 'c', col: RED, w: 600 }); });
    });
  } },

{ t: ['Resistência de saída', 'Output resistance'], x: [
  ['Agora o mesmo teste do outro lado: entrada ^quieta, empurre a saída ^1 V para cima e conte a corrente.', 'Now the same test on the other side: input ^quiet, push the output up ^1 V and count the current.'],
  ['O primeiro caminho é <R_C|o resistor do coletor>. A outra ponta dele está na alimentação, que ^não se move: 1 V em 10 kΩ puxa ^100 µA.', 'The first path is <R_C|the collector resistor>. Its other end is at the supply, which ^does not move: 1 V across 10 kΩ draws ^100 µA.'],
  ['O outro caminho é o transistor. Pelo efeito Early, quando o ^coletor sobe, a corrente dele cresce um pouco: sozinho, ^31 µA.', 'The other path is the transistor. Because of the Early effect, when the ^collector rises, its current grows a little: on its own, ^31 µA.'],
  ['Mas <R_E|o resistor do emissor> reage: essa corrente a mais ^levanta o emissor, ^diminui a tensão entre base e emissor, e a torneira ^fecha um pouco.', 'But <R_E|the emitter resistor> reacts: that extra current ^lifts the emitter, ^shrinks the base-emitter voltage, and the faucet ^closes a little.'],
  ['Dos 31 µA sobram só ^1,9 µA. Visto do coletor, o transistor parece ter ^536 kΩ, 17 vezes mais que sozinho.', 'Of those 31 µA, only ^1.9 µA remain. Seen from the collector, the transistor looks like ^536 kΩ, 17 times more than on its own.'],
  ['Somando, 102 µA para 1 V: ^9,8 kΩ. A resistência de saída é praticamente ^<R_C|o resistor do coletor>.', 'Adding up, 102 µA for 1 V: ^9.8 kΩ. The output resistance is practically ^<R_C|the collector resistor>.']],
  a(k, p, s, on) {
    const u = on(0, 1), q = st(0); q.vc += u; const T = [[462, 190, '+1 V', ORG, 'r', u]];
    if (!k) T.push([16, 244, _('parada', 'quiet'), BLU, 'l', on(0, 0)]);
    if (k === 1 || k === 5) T.push([290, 92, '100 µA', CUR, 'r', k > 1 ? 1 : on(1, 1)]);
    if (k === 2 || k === 3) T.push([330, 190, '+31 µA', CUR, 'l', on(2, 1)]);
    if (k === 3) T.push([298, 275, _('sobe', 'rises'), GRN, 'r', on(3, 0)], [204, 244, _('V_{BE} menor', 'smaller V_{BE}'), RED, 'c', on(3, 1)]);
    if (k > 3) T.push([330, 190, '+1,9 µA', CUR, 'l', on(4, 0)]);
    circ({ q, hi: [['IN', 'B', 'Q', 'DIV', 'RE', 'RC', 'V', 'OUT'], ['V', 'RC', 'OUT'], ['OUT', 'Q', 'RE'], ['OUT', 'Q', 'RE', 'B'], ['OUT', 'Q', 'RE'], ['OUT', 'Q', 'RC', 'RE', 'V']][k], tags: T });
  },
  b(k, p, s, on) {
    const f = fade(p);
    if (!k) { bench('+1 V', _('saída', 'output'), ORG, 'r_{out}', on(0, 1), on(0, 1)); al(on(0, 0), () => txt(385, 190, _('entrada quieta', 'quiet input'), { al: 'c', z: 14, col: BLU })); }
    if (k === 1) al(f, () => {
      const x = 190, y = 46; line([[x - 70, y], [x + 70, y]], INK, 3); for (let i = 0; i < 7; i++) line([[x - 64 + i * 21, y], [x - 54 + i * 21, y - 10]], MUT, 1.6); txt(x + 84, y + 2, '+12 V', { w: 600 }); al(on(1, 0), () => txt(x + 84, y + 24, _('não se move', 'does not move'), { z: 16, col: MUT }));
      line([[x, y], [x, 70]]); resV(x, 70, 160, ORG); line([[x, 160], [x, 196]]); dot(x, 196, 6, ORG); txt(x - 22, 112, 'R_C', { al: 'r' }); txt(x - 22, 131, '10 kΩ', { al: 'r', z: 14, col: MUT });
      arrow(x - 26, 214, 180, ORG, 4); txt(x + 18, 202, _('saída: +1 V', 'output: +1 V'), { col: ORG, w: 600 }); al(on(1, 1), () => { flow([[x, 196], [x, y]], 1, 60); txt(x + 22, 122, '100 µA', { col: CUR, w: 600, z: 19 }); });
      eq(240, 284, 21, [fr('1 V', '10 kΩ', ORG), '=', ['100 µA', CUR]], on(1, 1));
    });
    if (k === 2) al(f, () => {   // the transistor's current against its collector-emitter voltage
      const X = v => 50 + v * 34, Y = i => 270 - i * 345, I = v => .3141 * (1 + (v - .625) / 10) * Math.tanh(v / .13), u = on(2, 0, 1.4), v = 6.54 + u, C = []; rect(50, 20, 410, 250, PAN, 6);
      for (let v = 0; v <= 11.4; v += .1) C.push([X(v), Y(I(v))]); line(C, CUR, 3); const y0 = Y(I(6.54)), y1 = Y(I(v)); line([[X(6.54), y0], [X(6.54), 270]], LIN, 1.5, [4, 5]);
      al(u, () => { line([[X(6.54), y0], [X(7.54), y0]], ORG, 2.5); txt(X(7.04), y0 + 24, '+1 V', { al: 'c', col: ORG, w: 600, bg: PAN }); }); al(on(2, 1), () => { line([[X(7.54), y0], [X(7.54), y1]], GRN, 3.5); txt(X(7.54) + 12, y0 + 2, '+31 µA', { col: GRN, w: 600, bg: PAN }); });
      dot(X(v), y1, 6, INK); txt(62, 44, _('corrente do coletor', 'collector current'), { z: 15, col: CUR }); txt(460, 292, _('tensão coletor-emissor', 'collector-emitter voltage'), { z: 15, col: MUT, al: 'r' });
      txt(66, 246, _('efeito Early: a curva é inclinada', 'Early effect: the curve is tilted'), { z: 15, col: MUT });
    });
    if (k === 3) al(f, () => {
      row(36, _('coletor', 'collector'), ORG, 1, 1, _('sobe 1 V', 'rises 1 V')); row(98, _('corrente', 'current'), CUR, 1, 1, _('tenta subir 31 µA', 'tries to rise 31 µA')); row(160, _('emissor', 'emitter'), GRN, on(3, 0, 1), 1, _('sobe junto', 'rises with it'));
      row(222, 'V_{BE}', BLU, on(3, 1, 1), -1, _('diminui', 'shrinks')); row(284, _('corrente', 'current'), CUR, on(3, 2, 1), -1, _('quase toda volta', 'almost all goes back'));
    });
    if (k === 4) al(f, () => {
      const u = on(4, 0, 1), v = on(4, 1); bar(44, _('transistor sozinho', 'transistor on its own'), 31.4 * 9.6, '31 µA', SLATE, 1); bar(148, _('com R_E reagindo', 'with R_E reacting'), 1.9 * 9.6, '1,9 µA', GRN, u);
      al(v, () => { txt(20, 106, _('1 V custa 31 µA: 32 kΩ', '1 V costs 31 µA: 32 kΩ'), { z: 16, col: INK }); txt(20, 210, _('1 V custa 1,9 µA: 536 kΩ', '1 V costs 1,9 µA: 536 kΩ'), { z: 16, col: GRN, w: 600 }); txt(240, 284, _('17 vezes mais', '17 times more'), { al: 'c', z: 22, w: 600, col: CUR }); });
    });
    if (k === 5) al(f, () => {
      const a = 46, x = 180, y = 150, D = '#8A6B12'; rect(40, y, x - 40 + a, a + 2, CUR, 0); rect(x, 50, a, y - 50 + 4, CUR, 0); rect(x + a, y + a - .5, 130, 2.5, '#FFF0B8', 0); flow([[40, y + a / 2], [x + a / 2, y + a / 2], [x + a / 2, 50]], 1, 50, D, 4.5);
      txt(x + a + 16, 84, 'R_C: 100 µA', { w: 600, col: CUR }); txt(x + a + 16, y + a - 12, 'transistor: 1,9 µA', { w: 600, col: '#FFF0B8' }); txt(40, y - 12, _('saída: 102 µA', 'output: 102 µA'), { w: 600, col: ORG });
      eq(on(5, 1) > 0 ? 240 : 240, 274, 21, ['r_{out}', '=', fr('1 V', '102 µA', ORG, CUR), '=', ['9,8 kΩ', GRN], ...late(on(5, 1), '≈', ['R_C', ORG])], on(5, 0));
    });
  } },

{ t: ['A carga divide a corrente', 'The load splits the current'], x: [
  ['Para o sinal, a alimentação fica parada: vale como um terra. Então <R_C e a carga R_L|o resistor do coletor e a carga> trabalham ^em paralelo.', 'For the signal, the supply stands still: it acts as ground. So <R_C and the load R_L|the collector resistor and the load> work ^in parallel.'],
  ['A variação de corrente se reparte entre os dois. Com 10 kΩ de cada lado, ^metade para cada um.', 'The change in current splits between the two. With 10 kΩ on each side, ^half goes to each one.'],
  ['O braço longo da alavanca ^encurta de 10 kΩ para 5 kΩ, e o ganho cai para cerca de ^5,2.', 'The long arm of the lever ^shrinks from 10 kΩ to 5 kΩ, and the gain drops to about ^5.2.']],
  a(k, p, s) { circ({ q: st(.2 * sin(W * s), 1), load: k ? 1 : tw(.3, 1.5, p), hi: ['V', 'RC', 'Q', 'RE', 'OUT'] }); },
  b(k, p, s, on) {
    if (k < 2) {
      const y0 = 60, y1 = 250, g = sin(W * s), u = on(0, 0); txt(240, 48, _('não se move para o sinal', 'does not move for the signal'), { al: 'c', z: 16, col: MUT });
      line([[90, y0], [390, y0]]); line([[150, y0], [150, 110]]); resV(150, 110, 200, ORG); line([[150, 200], [150, y1]]); txt(132, 160, 'R_C', { al: 'r' }); line([[90, y1], [240, y1], [240, 272]]);
      al(u, () => { line([[240, y1], [390, y1]]); line([[330, y0], [330, 110]]); resV(330, 110, 200, ORG); line([[330, 200], [330, y1]]); txt(352, 160, 'R_L'); }); txt(240, 296, _('variação da corrente do coletor', 'change in the collector current'), { al: 'c', z: 16, col: CUR });
      al(on(1, 0), () => { for (const x of [178, 302]) arrow(x, 155 - 36 * g, 155 + 36 * g, CUR, 4); txt(240, 150, _('metade', 'half'), { al: 'c', col: CUR, w: 600 }); txt(240, 172, _('cada um', 'each'), { al: 'c', col: CUR, z: 15 }); }); return;
    }
    const b = mix(10, 5, on(2, 0, 2)); lever(b, sin(W * s)); txt(28, 222, "R_E + r'_e", { col: GRN }); al(1 - 2 * on(2, 0), () => txt(260, 222, 'R_C: 10 kΩ', { col: ORG, al: 'c' })); al(2 * on(2, 0) - 1, () => txt(150, 222, _('R_C em paralelo com R_L: 5 kΩ', 'R_C in parallel with R_L: 5 kΩ'), { col: ORG }));
    eq(240, 288, 22, [_('ganho', 'gain'), '≈', '−', fr('5 000', '962', ORG, GRN), '≈', ['−5,2', CUR]], on(2, 1));
  } },

{ t: ['Da fonte até a carga', 'From source to load'], x: [
  ['Toda fonte de sinal tem a sua resistência. Uma de ^600 Ω forma um divisor com os 12,9 kΩ da entrada, e ^96 % do sinal chega à base.', 'Every signal source has its own resistance. One of ^600 Ω forms a divider with the 12.9 kΩ input, and ^96 % of the signal reaches the base.'],
  ['O transistor ^multiplica por 10,1. Depois, os 9,8 kΩ da saída dividem com a carga de 10 kΩ, e ^sobra metade.', 'The transistor ^multiplies by 10.1. Then the 9.8 kΩ output divides with the 10 kΩ load, and ^half is left.'],
  ['Os três fatores se multiplicam: 0,96 × 10,1 × 0,50. No total, ^4,9. De 0,20 V da fonte, chega ^0,98 V à carga.', 'The three factors multiply: 0.96 × 10.1 × 0.50. In total, ^4.9. From 0.20 V at the source, ^0.98 V reaches the load.'],
  ['Daí a regra: entrada bem ^maior que a fonte, saída bem ^menor que a carga. Se a carga for pesada, um seguidor de emissor resolve.', 'Hence the rule: input much ^larger than the source, output much ^smaller than the load. If the load is heavy, an emitter follower solves it.']],
  a(k, p, s, on) { circ({ q: st(.191 * sin(W * s), 1), src: k ? 1 : tw(.3, 1.2, p), load: 1, hi: [['IN', 'B', 'DIV'], ['B', 'Q', 'RC', 'RE', 'V', 'OUT'], null, null][k], tags: k ? [] : [[204, 244, '12,9 kΩ', GRN, 'c', on(0, 0)]] }); },
  b(k, p, s, on) {
    if (k < 3) {
      const B = (x, v, u, n, co) => al(u * 3, () => { rect(x, 240 - v * 98 * u, 56, v * 98 * u, co); txt(x + 28, 231 - v * 98 * u, fx(v) + ' V', { al: 'c', w: 600 }); txt(x + 28, 260, n, { al: 'c', z: 15, col: MUT }); }), F = (x, t, u) => al(u, () => txt(x, 294, t, { al: 'c', col: CUR, w: 600, z: 18 }));
      line([[16, 240], [466, 240]], LIN, 1.5); B(24, .2, 1, _('fonte', 'source'), BLU); B(150, .19, on(0, 1, 1), 'base', BLU); B(276, 1.94, on(1, 0, 1.4), _('sem carga', 'no load'), ORG); B(402, .98, on(1, 1, 1.4), _('na carga', 'at the load'), ORG);
      F(115, '× 0,96', on(0, 1)); F(241, '× 10,1', on(1, 0)); F(367, '× 0,50', on(1, 1));
      al(1 - 2 * on(2, 0), () => eq(130, 100, 20, [fr('12,9', '12,9 + 0,6'), '=', ['0,96', CUR]], on(0, 1))); al(2 * on(2, 0) - 1, () => { eq(130, 78, 19, ['0,96', '·', '10,1', '·', '0,50']); txt(130, 118, '= 4,9', { al: 'c', w: 600, z: 26, col: CUR }); }); al(on(2, 1), () => txt(130, 156, _('0,20 V vira 0,98 V', '0,20 V becomes 0,98 V'), { al: 'c', z: 16 })); return;
    }
    al(fade(p), () => {
      const h = (y, n, r, v, co, u) => al(u * 3, () => { txt(20, y, n, { z: 16, col: MUT }); rect(20, y + 8, r * 24 * u, 24, co); txt(30 + r * 24 * u, y + 26, v, { w: 600 }); });
      h(28, _('resistência da fonte', 'source resistance'), .6, '600 Ω', SLATE, 1); h(86, _('resistência de entrada', 'input resistance'), 12.9, '12,9 kΩ', GRN, on(3, 0, 1)); al(on(3, 0), () => txt(150, 54, _('chegam 96 %', '96 % gets in'), { col: GRN, w: 600, z: 16 }));
      h(160, _('resistência de saída', 'output resistance'), 9.8, '9,8 kΩ', ORG, on(3, 1, 1)); h(218, _('resistência da carga', 'load resistance'), 10, '10 kΩ', SLATE, on(3, 1, 1)); al(on(3, 1), () => txt(346, 186, _('só metade', 'only half'), { col: RED, w: 600, z: 16 }));
      al(tw(on.t(1) + 1.6, on.t(1) + 2.4, p), () => txt(240, 300, _('carga pesada: use um seguidor de emissor', 'heavy load: use an emitter follower'), { al: 'c', col: CUR, w: 600, z: 16 }));
    });
  } },

// ================================================================== frequency and limits
{ g: ['Frequência e limites', 'Frequency and limits'], t: ['Os capacitores', 'The capacitors'], x: [
  ['E os capacitores? Em repouso, um lado está a ^0 V e o outro a ^1,08 V. O capacitor segura essa diferença e barra a corrente contínua.', 'What about the capacitors? At rest, one side sits at ^0 V and the other at ^1.08 V. The capacitor holds that difference and blocks direct current.'],
  ['Quando a entrada ^sobe 0,2 V, ele não tem tempo de se carregar. Os dois lados sobem juntos, como uma ^barra rígida.', 'When the input ^rises 0.2 V, it has no time to charge. Both sides rise together, like a ^rigid bar.'],
  ['Com um sinal ^lento demais, dá tempo de carregar, e parte dele se perde. Com 6,8 µF e 12,9 kΩ, o corte fica em ^1,8 Hz.', 'With a signal that is ^too slow, it has time to charge, and part of the signal is lost. With 6.8 µF and 12.9 kΩ, the cutoff is at ^1.8 Hz.'],
  ['A ^20 Hz, passam 99,6 %. O da saída segue a mesma conta: 4,7 µF, com <R_C|o resistor do coletor> mais a carga, corta em ^1,7 Hz.', 'At ^20 Hz, 99.6 % gets through. The output one follows the same math: 4.7 µF, with <R_C|the collector resistor> plus the load, cuts off at ^1.7 Hz.']],
  sig(k, p, on) { if (!k) return 0; if (k > 1) return .2 * sin(W * p); const t = on.t(1) + 1.2; return .2 * (p < t ? on(1, 0, .8) : cos(W * (p - t))); },
  a(k, p, s, on) { const g = this.sig(k, p, on), a = k === 2 ? mix(1, .35, on(2, 0, 2)) : 1; circ({ q: st(g * a), hi: ['IN', 'B', 'DIV', 'CAP', ...(k > 2 ? ['OUT', 'RC', 'V'] : [])], load: k > 2 ? on(3, 1) : 0, B: on(0, 1), tags: k > 1 ? [[80, 247, '6,8 µF', BLU, 'c'], ...(k > 2 ? [[390, 192, '4,7 µF', ORG, 'c', on(3, 1)]] : [])] : [[16, 244, fx(g) + ' V', BLU, 'l', on(0, 0)]] }); },
  b(k, p, s, on) {
    const c = K.c;
    if (k < 2) {
      const g = this.sig(k, p, on), z = 232, V = 150, x0 = 110, x1 = 370, yl = z - g * V, yr = z - (1.083 + g) * V, mx = (x0 + x1) / 2, my = (yl + yr) / 2;
      line([[60, z], [420, z]], LIN, 1.5, [4, 5]); txt(x0, 292, _('entrada', 'input'), { al: 'c', col: BLU, w: 600 }); txt(x1, 292, 'base', { al: 'c', col: BLU, w: 600 }); txt(430, z + 5, '0 V', { z: 14, col: MUT });
      if (k) line([[x0, z], [x1, z - 1.083 * V]], LIN, 3, [6, 7]);
      al(on(0, 1), () => { line([[x1, z], [x1, yr]], LIN, 1.5, [4, 5]); line([[x0, yl], [x1, yr]], INK, 6); c.save(); c.translate(mx, my); c.rotate(Math.atan2(yr - yl, x1 - x0)); rect(-7, -5, 14, 10, BG, 0); line([[-7, -18], [-7, 18]], CUR, 4); line([[7, -18], [7, 18]], CUR, 4); c.restore(); dot(x1, yr, 8, BLU); txt(x1, yr - 18, fx(1.083 + g) + ' V', { al: 'c', w: 600 }); });
      al(on(0, 0), () => { dot(x0, yl, 8, BLU); txt(x0, yl + 32, fx(g, k ? 2 : 0) + ' V', { al: 'c', w: 600 }); });
      al(k ? on(1, 1) : on(0, 1), () => { txt(60, 60, k ? _('a diferença continua', 'the difference stays at') : _('diferença guardada:', 'stored difference:'), { z: 16, col: CUR }); txt(60, 84, '1,08 V', { z: 19, col: CUR, w: 600 }); }); return;
    }
    al(k === 2 ? fade(p) : 1, () => {
      const X = f => 50 + (Math.log10(f) + 1) * 100, Y = h => 250 - h * 190, H = (f, fc) => 1 / Math.hypot(1, fc / f), g = k === 2 ? mix(2, -.3, on(2, 0, 2.2)) : mix(-.3, 1.301, on(3, 0, 1.4)), f = 10 ** g, curve = fc => { const P = []; for (let i = 0; i <= 80; i++) P.push([X(10 ** (i / 20 - 1)), Y(H(10 ** (i / 20 - 1), fc))]); return P; };
      rect(50, 30, 400, 220, PAN, 6); for (const [d, n] of [[.1, '0,1'], [1, '1'], [10, '10'], [100, '100'], [1000, '1 000']]) { line([[X(d), 30], [X(d), 250]], LIN, 1); txt(X(d), 270, n, { al: 'c', z: 14, col: MUT }); }
      txt(450, 294, _('frequência, em Hz', 'frequency, in Hz'), { al: 'r', z: 15, col: MUT }); txt(50, 20, _('quanto do sinal passa', 'how much of the signal gets through'), { z: 15, col: MUT }); txt(44, 66, '100 %', { al: 'r', z: 13, col: MUT }); txt(44, 254, '0', { al: 'r', z: 13, col: MUT });
      line(curve(1.809), BLU, 3); al(on(2, 1), () => { line([[X(1.809), 44], [X(1.809), 250]], RED, 2, [6, 6]); txt(X(1.809) + 10, 236, _('corte da entrada: 1,8 Hz', 'input cutoff: 1,8 Hz'), { z: 15, col: RED, bg: PAN }); });
      al(on(3, 1), () => { line(curve(1.709), ORG, 2, [5, 6]); txt(X(1.809) + 10, 210, _('corte da saída: 1,7 Hz', 'output cutoff: 1,7 Hz'), { z: 15, col: ORG, bg: PAN }); });
      const h = H(f, 1.809), x = X(f), q = cl((.9 - g) / .7); dot(x, Y(h), 7, INK); txt(cl(x + 14 - q * 74, 54, 330), cl(Y(h) + 30 - q * 42, 60, 190), (k > 2 && on(3, 0) > .99 ? '20 Hz: 99,6 %' : pct(h)), { w: 600, z: 18, bg: PAN });
    });
  } },

{ t: ['O efeito Miller', 'The Miller effect'], x: [
  ['E em frequência alta? Dentro do transistor há um capacitor minúsculo ^entre a base e o coletor: ^5 pF.', 'And at high frequency? Inside the transistor there is a tiny capacitor ^between base and collector: ^5 pF.'],
  ['Quando a base ^sobe 1, o coletor ^desce 10. O capacitor sente uma diferença de ^11 e puxa 11 vezes mais corrente.', 'When the base ^goes up by 1, the collector ^goes down by 10. The capacitor feels a difference of ^11 and draws 11 times more current.'],
  ['Para a base, ele parece ter ^56 pF. É o efeito Miller: quanto ^maior o ganho, mais pesada a entrada em frequência alta.', 'To the base, it looks like ^56 pF. This is the Miller effect: the ^higher the gain, the heavier the input at high frequency.']],
  a(k, p, s, on) { circ({ q: k === 1 ? { ...st(0), i: .5 + .2 * on(1, 0, 1) } : st(k ? .2 * sin(W * p) : 0), cbc: on(0, 0), hi: ['Q', 'B', 'RC', 'V', 'OUT'], tags: k === 1 ? [[204, 244, '+1', BLU, 'c', on(1, 0)], [330, 186, '−10', ORG, 'l', on(1, 1)]] : [] }); },
  b(k, p, s, on) {
    const f = fade(p);
    if (!k) {
      const x = 200, y = 172; line([[80, y], [x, y]]); bjt(x, y, 2.2, '#5B6E8C'); line([[x + 92.4, y - 81.4], [x + 92.4, 34]]); line([[x + 92.4, y + 81.4], [x + 92.4, 300]]);
      txt(74, y + 6, 'base', { al: 'r', col: BLU, w: 600 }); txt(x + 104, 44, _('coletor', 'collector'), { col: ORG, w: 600 }); txt(x + 104, 298, _('emissor', 'emitter'), { col: GRN, w: 600 });
      al(on(0, 0), () => { line([[120, y], [120, 110]], CUR, 3); capV(120, 106, CUR, 20); line([[120, 102], [120, 62], [x + 92.4, 62]], CUR, 3); dot(120, y, 5, CUR); dot(x + 92.4, 62, 5, CUR); }); al(on(0, 1), () => txt(92, 112, '5 pF', { al: 'r', col: CUR, w: 600, z: 22 }));
    }
    if (k === 1) al(f, () => {
      const u = on(1, 0, 1), v = on(1, 1, 1.4), w = on(1, 2), y = 76, yb = y - 19 * u, yc = y + 190 * v; line([[60, y], [370, y]], LIN, 1.5, [4, 5]);
      al(w, () => { line([[110, yb], [205, yb], [205, 164]], CUR, 2.4); capV(205, 168, CUR, 22); line([[205, 172], [205, yc], [300, yc]], CUR, 2.4); flow([[110, yb], [205, yb], [205, 164]], 1, 90); flow([[205, 172], [205, yc], [300, yc]], 1, 90); });
      al(u * 3, () => { arrow(110, y, yb, BLU, 5); txt(110, y + 28, 'base', { al: 'c', col: BLU, w: 600 }); txt(110, yb - 12, '+1', { al: 'c', w: 600, z: 19 }); }); al(v * 3, () => { arrow(300, y, yc, ORG, 5); txt(300, y - 12, _('coletor', 'collector'), { al: 'c', col: ORG, w: 600 }); txt(300, yc + 24, '−10', { al: 'c', w: 600, z: 19 }); });
      al(w, () => { line([[362, yb], [374, yb], [374, yc], [362, yc]], INK, 2); txt(388, (yb + yc) / 2 + 12, '11', { z: 34, w: 600, col: CUR }); });
    });
    if (k === 2) al(f, () => {
      const u = on(2, 0, 1.4); capV(90, 120, INK, 9); line([[90, 116], [90, 66]]); line([[90, 124], [90, 174]]); txt(90, 204, _('de verdade', 'in reality'), { al: 'c', z: 16, col: MUT }); txt(90, 50, '5 pF', { al: 'c', w: 600, z: 19 });
      al(u * 3, () => { const h = mix(9, 100, u); capV(310, 120, CUR, h); line([[310, 116], [310, 66]]); line([[310, 124], [310, 174]]); txt(310, 204, _('visto pela base', 'seen by the base'), { al: 'c', z: 16, col: MUT }); txt(310, 50, '56 pF', { al: 'c', w: 600, z: 22, col: CUR }); });
      eq(240, 254, 21, ['5 pF', '·', _('(1 + ganho)', '(1 + gain)'), '=', ['56 pF', CUR]], on(2, 0)); al(on(2, 1), () => txt(240, 300, _('ganho maior, entrada mais pesada', 'higher gain, heavier input'), { al: 'c', w: 600, col: RED }));
    });
  } },

{ t: ['Até onde dá para ir', 'How far it can go'], x: [
  ['Sem a carga de novo. Aumente a ^entrada, e a saída cresce junto, até ^bater nos limites.', 'Without the load again. Increase the ^input and the output grows with it, until it ^hits the limits.'],
  ['^Em cima, a corrente chega a zero: sem queda <em R_C|no resistor do coletor>, o coletor para em ^12 V.', '^At the top, the current reaches zero: with no drop across <R_C|the collector resistor>, the collector stops at ^12 V.'],
  ['^Embaixo, o transistor satura: sobram só 0,4 V entre coletor e emissor, e o coletor para perto de ^1,4 V.', '^At the bottom, the transistor saturates: only 0.4 V is left between collector and emitter, and the collector stops near ^1.4 V.'],
  ['Por isso o repouso fica ^perto do meio: com 7 V, sobra espaço parecido dos dois lados.', 'That is why the quiescent point sits ^near the middle: at 7 V, there is similar room on both sides.']],
  amp(k, p, on) { return k > 2 ? mix(.75, .42, tw(on.t(0) - .6, on.t(0) + 1, p)) : k ? .75 : mix(.2, .75, tw(on.t(0), on.t(1) + 1, p)); },
  a(k, p, s, on) { circ({ q: st(this.amp(k, p, on) * sin(W * s)), I: 1, C: 1, hi: ['V', 'RC', 'Q', 'RE', 'OUT', 'IN', 'B'] }); },
  b(k, p, s, on) {
    const A = this.amp(k, p, on), Y = scope(20, 16, 440, 284, t => st(A * sin(6.283 * t + W * s)).vc, ORG, { lo: -.6, hi: 13.6 }), a = k === 1 ? 1 : .55, b = k === 2 ? 1 : .55;
    al(a, () => { line([[20, Y(12)], [460, Y(12)]], RED, k === 1 ? 3 : 1.6, [7, 6]); txt(30, Y(12) - 7, _('12 V: corrente zero', '12 V: zero current'), { z: 15, col: RED, w: k === 1 ? 600 : 500 }); }); al(b, () => { line([[20, Y(1.37)], [460, Y(1.37)]], RED, k === 2 ? 3 : 1.6, [7, 6]); txt(30, Y(1.37) + 20, _('1,4 V: saturação', '1,4 V: saturation'), { z: 15, col: RED, w: k === 2 ? 600 : 500 }); });
    line([[20, Y(7)], [460, Y(7)]], MUT, 1.3, [3, 6]); al(k > 2 ? 1 : .7, () => txt(452, Y(1.37) + 20, _('linha do meio: repouso, 7 V', 'middle line: at rest, 7 V'), { z: 15, al: 'r', col: INK })); txt(240, 324, _('entrada: ', 'input: ') + fx(A) + _(' V de pico', ' V peak'), { al: 'c', z: 16, col: BLU });
  } },

// ================================================================== summary
{ g: ['Resumo', 'Summary'], t: ['Tudo junto', 'All together'], x: [
  ['A ^base comanda o emissor. ^<R_E|O resistor do emissor> define a corrente. ^<R_C|O do coletor> devolve essa corrente como tensão, maior e invertida.', 'The ^base drives the emitter. ^<R_E|The emitter resistor> sets the current. ^<R_C|The collector resistor> gives that current back as voltage, larger and inverted.'],
  ['E dá para estimar quase tudo de cabeça: o ^ganho é <R_C sobre r\'_e + R_E|o resistor do coletor sobre a soma do lado do emissor>, a ^entrada é quase o divisor, a ^saída é quase <R_C|o resistor do coletor>.', 'And you can estimate almost everything in your head: the ^gain is <R_C over r\'_e + R_E|the collector resistor over the sum on the emitter side>, the ^input is almost the divider, the ^output is almost <R_C|the collector resistor>.'],
  ['A calculadora inclui o efeito Early e a corrente da base, e chega quase aos ^mesmos valores.', 'The calculator includes the Early effect and the base current, and gets almost the ^same values.']],
  a(k, p, s) { circ({ q: st(.2 * sin(W * s)), B: 1, E: 1, C: 1, I: 1 }); },
  b(k, p, s, on) {
    if (!k) {
      const r = (y, a, t, co, u) => al(u, () => { txt(30, y, a, { col: co, w: 600, z: 20 }); txt(120, y, t, { z: 18 }); });
      r(64, 'base', _('comanda o emissor', 'drives the emitter'), BLU, on(0, 0)); r(128, 'R_E', _('define a corrente', 'sets the current'), GRN, on(0, 1)); r(192, 'R_C', _('devolve tensão, maior e invertida', 'gives back voltage, inverted'), ORG, on(0, 2));
      eq(240, 272, 22, [_('ganho', 'gain'), '≈', '−', fr('R_C', "R_E + r'_e", ORG, GRN)], tw(on.t(2) + 1.5, on.t(2) + 2.5, p)); return;
    }
    al(fade(p), () => {
      if (k === 1) {
        const r = (y, n, u, T) => al(u, () => { txt(30, y, n, { w: 600, z: 20, col: CUR }); eq(290, y, 20, T); });
        r(70, _('ganho', 'gain'), on(1, 0), ['≈', '−', fr('R_C', "R_E + r'_e", ORG, GRN)]); r(165, _('entrada', 'input'), on(1, 1), ['≈', _('R_1 em paralelo com R_2', 'R_1 in parallel with R_2')]); r(250, _('saída', 'output'), on(1, 2), ['≈', ['R_C', ORG]]); return;
      }
      const u = on(2, 0); txt(270, 50, _('de cabeça', 'by head'), { al: 'c', z: 16, col: MUT }); al(u, () => txt(400, 50, _('calculadora', 'calculator'), { al: 'c', z: 16, col: MUT })); line([[30, 66], [460, 66]], LIN, 1.5);
      [[_('ganho', 'gain'), '−10,4', '−10,1'], [_('entrada', 'input'), '12,7 kΩ', '12,9 kΩ'], [_('saída', 'output'), '10 kΩ', '9,8 kΩ']].forEach(([n, a, b], i) => { const y = 108 + i * 64; txt(30, y, n, { w: 600, z: 19 }); txt(270, y, a, { al: 'c', z: 19 }); al(u, () => txt(400, y, b, { al: 'c', z: 19, w: 600, col: CUR })); line([[30, y + 22], [460, y + 22]], LIN, 1); });
    });
  } },
];
return {
  about: ['Animação do circuito emissor comum', 'Animation of the common-emitter circuit'],
  note: ['Os números são os do exemplo inicial desta calculadora. Mudar os campos não muda o vídeo.', 'The numbers are those of this calculator’s initial example. Changing the fields does not change the video.'],
  scenes,
};
});
