/* icons.js — um símbolo (SVG 24×24) para cada calculadora; também desenha PNG para os atalhos do Android */
'use strict';
(function (G) {
const circ = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`;
// s: stroked paths, f: filled paths
const GL = {
  bjt: { s: [circ(12, 12, 8.5), 'M1.5 12H8.5M8.5 7.5V16.5M8.5 10L15 6.3V1.5M8.5 14L15 17.7V22.5'], f: ['M15.4 18 11.6 17.9 13.4 14.8Z'] },
  jfet: { s: ['M1.5 15H9M9 5.5V18.5M9 8H15V1.5M9 16H15V22.5'], f: ['M8.6 15 5.4 13.3V16.7Z'] },
  mos: { s: ['M1.5 15H6.5M6.5 7V17M9 6V9M9 10.5V13.5M9 15V18M9 7.5H15V1.5M9 16.5H15V22.5M9 12H15V16.5'], f: ['M9.6 12 12.6 10.3V13.7Z'] },
  mirror: { s: ['M7 2V16M17 2V16M7 9H17'], f: ['M4 15.5 7 21.5 10 15.5ZM14 15.5 17 21.5 20 15.5Z'] },
  opamp: { s: ['M5 3V21L21 12ZM1.5 8H5M1.5 16H5M21 12H23M7 8H10M7 16H10M8.5 14.5V17.5'], f: [] },
  tia: { s: ['M6 7V21L19 14ZM2 11H6M2 18H6M19 14H23M8 11H10.5M8 18H10.5M9.25 16.8V19.2M4 11V3H21V14'], f: [] },
  noise: { s: ['M1.5 12 3.5 8 5 15.5 6.5 5 8.5 17.5 10 9 11.5 14 13 4 14.8 19.5 16.3 10 17.8 13.5 19.3 7 21 16 22.5 12'], f: [] },
  reg: { s: ['M6 5H18V15H6ZM1.5 9H6M18 9H22.5M12 15V20.5M8.5 20.5H15.5M9 9H10.5M13.5 9H15'], f: [] },
  smps: { s: ['M1.5 18H5V6H9V18H13V6H17V18H22.5'], f: [] },
  ind: { s: ['M1 14H3a3 3 0 0 1 6 0a3 3 0 0 1 6 0a3 3 0 0 1 6 0H23'], f: [] },
  lq: { s: ['M1 11H3a3 3 0 0 1 6 0a3 3 0 0 1 6 0a3 3 0 0 1 6 0H23M3 19H21'], f: ['M13 16.5 16 19 13 21.5Z'] },
  rod: { s: ['M1 12H3a3 3 0 0 1 6 0a3 3 0 0 1 6 0a3 3 0 0 1 6 0H23M2 16H22M2 19H22'], f: [] },
  xfmr: { s: ['M4.5 2V4.5a2.5 2.5 0 0 1 0 5a2.5 2.5 0 0 1 0 5a2.5 2.5 0 0 1 0 5V22M19.5 2V4.5a2.5 2.5 0 0 0 0 5a2.5 2.5 0 0 0 0 5a2.5 2.5 0 0 0 0 5V22M11 3V21M13 3V21'], f: [] },
  magamp: { s: [circ(12, 12, 8.5), circ(12, 12, 4), 'M2.5 8.5 7 10M2.5 12H7.5M2.5 15.5 7 14M21.5 8.5 17 10M21.5 12H16.5M21.5 15.5 17 14'], f: [] },
  magaudio: { s: [circ(10, 12, 7.5), circ(10, 12, 3.5), 'M1.5 9 5.5 10.5M1.5 12H6M1.5 15 5.5 13.5M19 4V15'], f: [circ(17, 16.5, 2.4)] },
  filter: { s: ['M3 2.5V21H22.5M3 7H10.5C14.5 7 15.5 13.5 21.5 18.5'], f: [] },
  discr: { s: ['M2 20.5H22.5M5 20.5V12M9 20.5V8M13 20.5V7M17 20.5V10M21 20.5V14'], f: [circ(5, 12, 1.6), circ(9, 8, 1.6), circ(13, 7, 1.6), circ(17, 10, 1.6), circ(21, 14, 1.6)] },
  laplace: { s: ['M1.5 12H22.5M12 1.5V22.5M4.5 4.5 8.5 8.5M8.5 4.5 4.5 8.5M4.5 15.5 8.5 19.5M8.5 15.5 4.5 19.5', circ(17.5, 12, 2.6)], f: [] },
  heatsink: { s: ['M2.5 17H21.5V21H2.5ZM4.5 17V4M8.25 17V4M12 17V4M15.75 17V4M19.5 17V4'], f: [] },
  pcb: { s: ['M4 6H10L14 10H20M4 18H14M14 18V14'], f: [circ(4, 6, 2.3), circ(20, 10, 2.3), circ(4, 18, 2.3), circ(14, 13, 2.3)] },
  nbr: { s: [], f: ['M13.5 1.5 4.5 13.5H11L9 22.5 19.5 9.5H13Z'] },
  batt: { s: ['M3 7H19V17H3ZM19 10H21.5V14H19M6 10V14M9 10V14M12 10V14'], f: [] },
  par: { s: ['M2 2.5H22M7 2.5V6.5L4 8.5M4 6.5V12.5M4 10.5L7 12.5V14M17 2.5V6.5L14 8.5M14 6.5V12.5M14 10.5L17 12.5V14M1.5 9.5H4M11.5 9.5H14M7 14L8.5 15 5.5 16.5 8.5 18 7 19V21.5M17 14L18.5 15 15.5 16.5 18.5 18 17 19V21.5M2 21.5H22'], f: [] },
  isrc: { s: [circ(12, 12, 8), 'M12 1.5V4M12 20V22.5M12 16.5V7.5'], f: ['M8.8 9.5 12 5.5 15.2 9.5Z'] },
  quant: { s: ['M2 21.5H22.5M2 21.5V2', 'M3 17H6V14H9V10H12V7H15V5H18V7H21', 'M3 19C8 18 9 6 14 5.5S19 8 21 9'], f: [] },
};
const MAP = { ce: 'bjt', ceb: 'bjt', cb: 'bjt', cc: 'bjt', casc: 'bjt', cs: 'mos', cd: 'mos', cg: 'mos', csb: 'mos', cascm: 'mos', jcs: 'jfet', jcsb: 'jfet', jcd: 'jfet', jcg: 'jfet', jcasc: 'jfet', dce: 'bjt', dceb: 'bjt', dcc: 'bjt', szk: 'bjt', mirror: 'mirror', isrc: 'isrc', aload: 'mirror', lm741: 'opamp', tia: 'tia',
  noise: 'noise', ldo: 'reg', lm7805: 'reg', smpsopt: 'smps', lchoice: 'lq', ind: 'ind', xfmr: 'xfmr', rod: 'rod', magaudio: 'magaudio', magreg: 'magamp',
  filters: 'filter', discr: 'discr', laplace: 'laplace', heatsink: 'heatsink', pcb: 'pcb', nbr5410: 'nbr', quant: 'quant', par: 'par', batt: 'batt' };
const ABBR = { ce: 'CE', ceb: 'CE+', cb: 'CB', cc: 'CC', casc: 'CAS', cs: 'CS', cd: 'CD', cg: 'CG', csb: 'CS+', cascm: 'CAS', jcs: 'CS', jcsb: 'CS+', jcd: 'CD', jcg: 'CG', jcasc: 'CAS', dce: 'CE²', dceb: 'CE²+', dcc: 'CC²', szk: 'SZK', mirror: 'IM', isrc: 'I=', aload: 'AL', lm741: '741', tia: 'TIA', noise: 'NF',
  ldo: 'LDO', lm7805: '7805', smpsopt: 'SMPS', lchoice: 'L/Q', ind: 'L', xfmr: 'TR', rod: 'ROD', magaudio: 'MA♪', magreg: 'MA', filters: 'LPF',
  discr: 's→z', laplace: 'H(s)', heatsink: 'Rθ', pcb: 'PCB', nbr5410: 'NBR', quant: 'LSB', par: 'Q∥Q', batt: 'BAT' };
const CAT_COLORS = { bjt: '#2F5597', mos: '#6A1B9A', jfet: '#AD1457', ana: '#00796B', pwr: '#C62828', mag: '#E65100', sig: '#1565C0', thm: '#5D4037' };

function glyph(id) { return GL[MAP[id]] || GL.bjt; }
function svg(id, cls) {
  const g = glyph(id);
  return `<svg class="${cls || 'gl'}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">` +
    g.s.map(d => `<path d="${d}"/>`).join('') + g.f.map(d => `<path d="${d}" fill="currentColor" stroke="none"/>`).join('') + '</svg>';
}
// PNG for launcher shortcuts (adaptive: full-bleed background, glyph in the central safe zone)
function png(id, color, px) {
  px = px || 216;
  const cv = document.createElement('canvas'); cv.width = cv.height = px;
  const g = cv.getContext('2d');
  g.fillStyle = color; g.fillRect(0, 0, px, px);
  const k = px * 0.30 / 24, off = (px - 24 * k) / 2, gl = glyph(id);
  g.save(); g.translate(off, off - px * 0.045); g.scale(k, k);
  g.strokeStyle = '#fff'; g.fillStyle = '#fff'; g.lineWidth = 1.9; g.lineCap = 'round'; g.lineJoin = 'round';
  for (const d of gl.s) g.stroke(new Path2D(d));
  for (const d of gl.f) g.fill(new Path2D(d));
  g.restore();
  g.fillStyle = '#fff'; g.font = `700 ${Math.round(px * 0.085)}px system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(ABBR[id] || '', px / 2, px * 0.70);
  return cv.toDataURL('image/png').split(',')[1];
}
// quick tools / pinouts / references register their glyphs, abbreviations and category colours here
function extend(T) { Object.assign(GL, T.GLYPHS); Object.assign(MAP, T.MAP); Object.assign(ABBR, T.ABBR); Object.assign(CAT_COLORS, T.COLORS); }
G.ICONS = { svg, png, ABBR, CAT_COLORS, extend };
})(window);
