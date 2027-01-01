// "Modelo" tab of the transistor amplifiers: the circuit with the transistor replaced by its equivalent (drawn by tools/modfigs.py)
// and, under each drawing, the currents that add up at the collector (drain) written out with the sheet's values.
window.MODEL = (() => {
'use strict';
const IDS = new Set(['ce', 'ceb', 'cb', 'cc', 'casc', 'dce', 'dceb', 'dcc', 'szk', 'cs', 'csb', 'cg', 'cd', 'cascm', 'jcs', 'jcsb', 'jcg', 'jcd', 'jcasc']);
let A = null;   // helpers of app.js: LS, engVal, circOp, cell
// value of cells of the Principal sheet in reverse Polish: '28,2 34,2 36,2 / -' (1-based row,column; | = in parallel)
function fx(B, s) {
  const st = [];
  for (const k of s.split(' ')) {
    if (k.includes(',')) { const [r, c] = k.split(',').map(Number), v = A.cell(B, r, c); st.push(typeof v === 'number' ? v : NaN); continue; }
    const b = st.pop(), a = st.pop();
    st.push(k === '+' ? a + b : k === '-' ? a - b : k === '*' ? a * b : k === '/' ? a / b : a * b / (a + b));
  }
  return st[0];
}
// value written with its unit; an ideal transistor (no Early effect) has an infinite R_o and nothing flowing in it
const val = (B, s, u) => { const v = fx(B, s); return u === 'Ω' && v > 1e11 ? '∞' : A.engVal(B, u === 'A' && Math.abs(v) < 2e-11 ? 0 : v, u); };
const ids = k => k === '' ? '' : `<sub>${k}</sub>`;
function dcNote(B, M, pnp) {
  const pt = B.lang === 'pt', f = M.fet, E = (x, u) => val(B, x, u);
  const ce = f ? (pnp ? 'SD' : 'DS') : pnp ? 'EC' : 'CE', gs = pnp ? 'SG' : 'GS', vt = M.jf ? 'V<sub>P</sub>' : pnp ? '|V<sub>th</sub>|' : 'V<sub>th</sub>', vov = pnp && M.jf ? `V<sub>ov</sub> = |V<sub>P</sub>| − |V<sub>GS</sub>|` : `V<sub>ov</sub> = V<sub>${gs}</sub> − ${vt}`;
  const rows = M.q.slice().reverse().map(q => {
    const n = q.n.slice(1), I = `I<sub>${f ? 'D' : 'C'}${n}</sub>`, dep = f ? `K<sub>n</sub>·V<sub>ov${n}</sub>²` : `β·I<sub>B${n}</sub>`, ir = `I<sub>Ro${n}</sub>`;
    const ic = fx(B, q.ic), io = fx(B, q.iro), pc = io / ic * 100;
    return `${M.q.length > 1 ? `<h5>Q${ids(n)}</h5>` : ''}<p class="eq"><b class="c">${I}</b> = <b class="d">${dep}</b> + <b class="r">${ir}</b></p>`
      + `<p class="eq"><b class="c">${E(q.ic, 'A')}</b> = <b class="d">${E(q.dep, 'A')}</b> + <b class="r">${E(q.iro, 'A')}</b></p>`
      + `<p class="eq s">${ir} = V<sub>${ce}${n}</sub> / R<sub>o${n}</sub> = ${E(q.vce, 'V')} / ${E(q.ro, 'Ω')}${isFinite(pc) ? ` · ${A.num(pc, B.lang)} % ${pt ? 'de' : 'of'} ${I}` : ''}</p>`;
  }).join('');
  const it = f
    ? (pt ? [`<b class="d">K<sub>n</sub>·V<sub>ov</sub>²</b>: fonte dependente, comandada pela tensão porta-fonte (${vov})${M.jf ? '. É o mesmo que I<sub>DSS</sub>·(1 − V<sub>GS</sub>/V<sub>P</sub>)²' : ''}.`,
        `<b class="r">I<sub>Ro</sub></b>: corrente a mais causada pela modulação do comprimento do canal, que é o efeito Early do transistor de efeito de campo. Cresce com V<sub>${ce}</sub>, como em um resistor R<sub>o</sub> entre dreno e fonte.`,
        '<b class="c">I<sub>D</sub></b>: a soma das duas, que é a corrente que passa no dreno.', 'A porta não conduz em CC, por isso aparece aberta.']
      : [`<b class="d">K<sub>n</sub>·V<sub>ov</sub>²</b>: dependent source, controlled by the gate-source voltage (${vov})${M.jf ? '. Same as I<sub>DSS</sub>·(1 − V<sub>GS</sub>/V<sub>P</sub>)²' : ''}.`,
        `<b class="r">I<sub>Ro</sub></b>: extra current caused by channel-length modulation, the field-effect transistor’s Early effect. It grows with V<sub>${ce}</sub>, like a resistor R<sub>o</sub> between drain and source.`,
        '<b class="c">I<sub>D</sub></b>: the sum of the two, the current through the drain.', 'The gate carries no DC current, so it is drawn open.'])
    : (pt ? ['<b class="d">β·I<sub>B</sub></b>: fonte dependente, comandada pela corrente de base.',
        `<b class="r">I<sub>Ro</sub></b>: corrente a mais causada pelo efeito Early. Cresce com V<sub>${ce}</sub>, como em um resistor R<sub>o</sub> entre coletor e emissor.`,
        '<b class="c">I<sub>C</sub></b>: a soma das duas, que é a corrente que passa no coletor.', `R<sub>o</sub> aqui é V<sub>${ce}</sub> / I<sub>Ro</sub> no ponto quiescente; para sinal vale o r<sub>o</sub> do desenho de baixo, que é outro valor.`]
      : ['<b class="d">β·I<sub>B</sub></b>: dependent source, controlled by the base current.',
        `<b class="r">I<sub>Ro</sub></b>: extra current caused by the Early effect. It grows with V<sub>${ce}</sub>, like a resistor R<sub>o</sub> between collector and emitter.`,
        '<b class="c">I<sub>C</sub></b>: the sum of the two, the current through the collector.', `R<sub>o</sub> here is V<sub>${ce}</sub> / I<sub>Ro</sub> at the quiescent point; signals see the r<sub>o</sub> of the drawing below, a different value.`]);
  it.push(f ? (pt ? 'O modelo vale na região de saturação, que é onde o amplificador trabalha.' : 'The model holds in the saturation region, where the amplifier works.')
    : (pt ? 'O modelo vale na região ativa, que é onde o amplificador trabalha.' : 'The model holds in the active region, where the amplifier works.'));
  if (M.dar) it.push(pt ? 'O par aparece como um transistor só, com o β, o V<sub>BE</sub> e o efeito Early equivalentes calculados na planilha.' : 'The pair is shown as a single transistor, with the equivalent β, V<sub>BE</sub> and Early effect worked out in the sheet.');
  return `<div class="mdl">${rows}<ul>${it.map(x => `<li>${x}</li>`).join('')}</ul></div>`;
}
function acNote(B, M, op) {
  const pt = B.lang === 'pt', f = M.fet, v = (k, w) => A.engVal(B, op && op.res[k] && op.res[k].ac ? op.res[k].ac[w] : NaN, 'A');
  const rows = M.q.slice().reverse().map(q => {
    const n = q.n.slice(1);
    return `${M.q.length > 1 ? `<h5>Q${ids(n)}</h5>` : ''}<p class="eq"><b class="c">i<sub>${f ? 'd' : 'c'}${n}</sub></b> = <b class="d">g<sub>m${n}</sub>·v<sub>${f ? 'gs' : 'be'}${n}</sub></b> + <b class="r">i<sub>ro${n}</sub></b></p>`
      + `<p class="eq"><b class="c">${v(q.n + '.c', 'i')}</b> = <b class="d">${v(q.n + '.dep', 'i')}</b> + <b class="r">(${v(q.n + '.ro', 'i')})</b></p>`
      + `<p class="eq s">g<sub>m${n}</sub> = ${val(B, q.gm, 'S')} · r<sub>o${n}</sub> = ${val(B, q.ros, 'Ω')}${f ? '' : ` · r<sub>π${n}</sub> = ${val(B, q.rpi, 'Ω')}`}</p>`;
  }).join('');
  const it = pt ? ['Sinal negativo: a corrente vai no sentido contrário ao da seta, em oposição de fase com a tensão de entrada do modelo.', 'O modelo é o mesmo para os dois tipos de transistor.']
    : ['A minus sign: the current flows against the arrow, in antiphase with the model’s input voltage.', 'The model is the same for both transistor types.'];
  return `<div class="mdl">${rows}<ul>${it.map(x => `<li>${x}</li>`).join('')}</ul></div>`;
}
function html(B) {
  const M = window.CIRCM && CIRCM[B.id], pt = B.lang === 'pt'; if (!M) return '<div class="circ"></div>';
  const pnp = A.LS.get('pnp', false), [a, b] = M.fet ? (pt ? ['Canal N', 'Canal P'] : ['N-channel', 'P-channel']) : ['NPN', 'PNP'];
  const dc = CIRC[`mod_${B.id}_dc_${pnp ? 'p_' : ''}${B.lang}`], ac = CIRC[`mod_${B.id}_ac_${B.lang}`];
  let op = null; try { op = A.circOp(B, JSON.parse(/data-net="([^"]*)"/.exec(ac)[1].replace(/&quot;/g, '"').replace(/&amp;/g, '&'))); } catch (e) { op = null; }
  return `<div class="circ"><h4 class="ih2">${pt ? 'Ponto quiescente (CC)' : 'Quiescent point (DC)'}</h4>`
    + `<div class="pnpsw"><span class="swg"><span>Transistor</span><button type="button" role="switch" aria-checked="${pnp}" class="tsw${pnp ? ' on' : ''}" data-sw="pnp"><b class="${pnp ? '' : 'sel'}">${a}</b><i></i><b class="${pnp ? 'sel' : ''}">${b}</b></button></span></div>`
    + `<figure class="svgf">${dc}</figure>${dcNote(B, M, pnp)}`
    + `<h4 class="ih2">${pt ? 'Pequenos sinais (CA)' : 'Small signal (AC)'}</h4><figure class="svgf">${ac}</figure>${acNote(B, M, op)}</div>`;
}
return { init(a) { A = a; }, has: id => IDS.has(id), html, fx, val };
})();
