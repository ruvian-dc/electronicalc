/* sweep.js — aba "Varreduras": varia um ou mais campos de entrada e mostra como os resultados escolhidos respondem.
   Os valores do projeto não mudam: cada ponto troca as entradas, lê os resultados e devolve tudo antes de seguir. */
'use strict';
window.SWEEP = (function () {
let A = null, runId = 0, dead = null, note = null;   // dead: the calculator whose sweep was still running when the page last closed
const TX = {
  pt: {
    tab: 'Varreduras', intro: 'Escolha o que variar e o que observar. Os valores do seu projeto não mudam.',
    par: 'O que variar', addP: 'Escolher parâmetros', pickP: 'Parâmetros para varrer', out: 'O que observar', addO: 'Escolher resultados', pickO: 'Resultados para observar',
    none: 'Nenhum parâmetro escolhido ainda.', noneO: 'Nenhum resultado escolhido ainda.', find: 'Buscar pelo nome', nofind: 'Nada encontrado com esse nome.', done: 'Concluir',
    from: 'De', to: 'Até', pts: 'Pontos', cur: 'Curvas', lin: 'Linear', log: 'Logarítmico', now: v => 'no projeto: ' + v, rm: 'Remover', toX: 'Usar no eixo X', axis: 'eixo X', fam: 'curvas',
    comb: 'Combinados', one: 'Um de cada vez', combH: 'O primeiro parâmetro fica no eixo X. Cada combinação dos outros vira uma curva.', oneH: 'Cada parâmetro ganha o seu gráfico. Os outros ficam no valor do projeto.',
    comp: 'Componentes', fix: 'Fixos', redo: 'Refazer o projeto', fixH: 'O circuito já está montado: os componentes escolhidos não mudam durante a varredura.', redoH: 'Em cada ponto, os componentes escolhidos são trocados pelos calculados, como se o projeto fosse refeito. O ponto “Projeto atual” também é refeito, para comparar igual com igual.',
    ser: 'Valores dos componentes', ideal: 'Ideais', calc: p => `Calculando… ${p}%`, proj: 'Projeto atual', projR: s => 'Projeto atual, refeito com ' + (s || 'valores ideais'), real: (s, a, b) => `No projeto atual: ${b} com os componentes que você escolheu; ${a} refeito com ${s || 'valores ideais'}.`,
    exp: 'Exportar dados', expH: 'Todos os pontos vão para o Excel, com as conclusões na primeira aba. O PDF leva os gráficos, as conclusões e uma tabela resumida.', xls: 'Excel', pdf: 'PDF', mk: 'Preparando o arquivo', mkP: 'Gravando os dados…', saved: 'Arquivo salvo', noSave: 'Não foi possível salvar o arquivo', rdy: 'O arquivo está pronto.', sv: 'Salvar', sum: 'Resumo', data: 'Dados', res: 'Resultado', pdfing: 'Preparando o PDF…',
    con: 'Conclusão', set: (a, b, n, lg) => `de ${a} a ${b}, ${n} ${n === 1 ? 'valor' : 'valores'}${lg ? ', escala logarítmica' : ''}`, set0: v => `${v} (valor do projeto)`,
    pp: (n, one) => `${n} ${one ? 'ponto percentual' : 'pontos percentuais'}`, per: u => `a cada ${u}`, unit: '1 unidade', dbl: 'a cada vez que o valor dobra', dec: 'a cada vez que o valor é multiplicado por 10', mod: 'em módulo, ',
    rate: (up, a, per) => `${up ? 'aumenta' : 'diminui'}, em média, ${a} ${per}`, span: (a, b) => `, de ${a} a ${b} na faixa`, vary: (a, b) => ` (de ${a} a ${b}, conforme os outros parâmetros)`, turn: (up, a, per, v, x, b) => `${up ? 'aumenta' : 'diminui'}, em média, ${a} ${per} até chegar a ${v} em ${x}; depois ${up ? 'diminui' : 'aumenta'}, em média, ${b} ${per}`,
    both: (a, xa, b, xb) => `não segue uma direção só: o menor valor é ${a}, em ${xa}, e o maior é ${b}, em ${xb}`, mix: (a, b, per) => `depende dos outros parâmetros: em algumas curvas diminui até ${a} e em outras aumenta até ${b} ${per}`, same9: 'não muda este resultado', bend: (ini, a, b, per) => `. A mudança é mais forte no ${ini ? 'início' : 'fim'} da faixa: ${a} ${per}, contra ${b} no ${ini ? 'fim' : 'início'}`, best: (x, a, y, b) => `o maior valor é com “${x}” (${a}) e o menor com “${y}” (${b})`, bestM: ', em média', seg: (v, a, b) => a === b ? `“${v}” em ${a}` : `“${v}” de ${a} a ${b}`, cnt: (v, n, m) => `“${v}” em ${n} de ${m} pontos`,
    bad: (n, m, r, l) => `O circuito não passa nas verificações em ${n} de ${m} pontos${r}: ${l}.`, rng: (l, a, b) => a === b ? ` (${l} em ${a})` : ` (${l} de ${a} a ${b})`, more: n => ` e mais ${n}`,
    flat: 'Não muda nesta varredura.', gap: (n, m) => n === m ? 'Sem resultado em nenhum ponto desta faixa.' : `Sem resultado em ${n} de ${m} pontos: o cálculo não fecha com esses valores.`,
    many: (n, m, l, cut) => `Seriam ${n} curvas por gráfico, e o limite é ${m}. Para caber, cada parâmetro usa menos valores, sempre do início ao fim da faixa: ${l}.` + (cut ? ` Mesmo assim sobram combinações: aparecem ${m}, distribuídas entre todas.` : ''), same0: l => `Este resultado não muda com: ${l}. As curvas que coincidem aparecem uma vez só.`, same1: (n, m) => `Das ${n} curvas, só ${m} são diferentes: as que coincidem aparecem uma vez, com o nome da primeira.`, weak: l => `Quase não muda com: ${l}. As curvas ficam praticamente juntas; toque no gráfico para ler cada uma.`, noTab: 'São curvas demais para a tabela caber no relatório: use “Exportar dados” → Excel na aba Varreduras.',
    fast: 'Usar vários núcleos', off: 'Desligado', on: 'Ligado', fastH: n => `Calcula em ${n} núcleos do aparelho ao mesmo tempo: fica mais rápido nas varreduras grandes, mas gasta mais bateria e memória.`,
    slow: 'Está demorando. Use vários núcleos do aparelho para calcular mais rápido.', slowE: s => `Esta varredura levou ${s} s. Com vários núcleos do aparelho ela fica mais rápida.`, turnOn: 'Usar vários núcleos', noFast: 'Este aparelho não aceitou usar vários núcleos. O cálculo seguiu do modo normal.',
    phS: 'Está demorando. Lembre-se de ligar o Processamento aprimorado do celular.', phSE: s => `Esta varredura levou ${s} s. Lembre-se de ligar o Processamento aprimorado do celular.`, phH: 'Fica em Bateria › Mais configurações da bateria. Alguns modelos não têm essa opção.',
    poS: 'Está demorando. Lembre-se de ligar o modo de alto desempenho do celular, se ele tiver.', poSE: s => `Esta varredura levou ${s} s. Lembre-se de ligar o modo de alto desempenho do celular, se ele tiver.`, phOpen: 'Abrir ajustes de bateria', phOk: 'Já está ligado', cores: n => `${n} núcleos`,
    mem: 'Memória para a varredura', memU: (a, b) => `Esta varredura usa cerca de ${a} MB de ${b} MB.`, memT: (a, b) => ` Para caber, o eixo X passa de ${a} para ${b} pontos.`, memN: 'Os valores são uma estimativa.',
    noLeg: n => `${n} curvas: a lista com o nome de cada uma está na exportação para o Excel.`,
    lim: 'Limite da varredura', lv: ['Normal', 'Ampliado', 'Máximo', 'Ajuste fino'], limH: (k, m, c, n) => `Até ${k} pontos no eixo X, ${m} valores por parâmetro e ${c} curvas por gráfico.` + (n ? ' Usa mais memória e pode demorar. Aumente os pontos ou as curvas nos campos acima. Se o aparelho não aguentar, a última varredura que deu certo volta sozinha.' : ''),
    ld: 'Calculando a varredura', ldP: (a, b) => `${a} de ${b} cálculos`, ldT: s => s < 60 ? `faltam cerca de ${s} s` : `faltam cerca de ${Math.round(s / 60)} min`, ldD: 'Montando os gráficos…',
    back: n => `A varredura maior não coube na memória. Voltei para a anterior, que tinha dado certo (${n} cálculos).`, backD: n => `A última varredura não chegou ao fim: o app foi fechado ou ficou sem memória. Voltei para a anterior, que tinha dado certo (${n} cálculos).`, noMem: 'Esta varredura não coube na memória. Diminua os pontos ou as curvas.', retry: 'Tentar de novo', prev: 'Voltar à anterior',
    wait: 'Escolha tudo o que quiser. O cálculo só começa quando você rolar até aqui.', stop: 'Parar', go: 'Calcular', stopped: 'Varredura parada. Para ficar mais rápida, diminua os pontos ou as curvas.', died: 'A última varredura desta calculadora não chegou ao fim, por isso não recomeçou sozinha. Se foi pesada demais, diminua os pontos ou as curvas antes de calcular.',
    same: 'O início e o fim da faixa precisam ser diferentes.', logPos: 'A escala logarítmica precisa de início e fim maiores que zero.', int: 'Use um número inteiro', opt: 'Marque ao menos uma opção.', empty: 'Este campo não pode ficar vazio.', by: 'em função de: ', curves: 'Uma curva para cada valor de: ', all: 'Opções', yes: 'sim', no: 'não',
  },
  en: {
    tab: 'Sweeps', intro: 'Choose what to vary and what to watch. The values of your design do not change.',
    par: 'What to vary', addP: 'Choose parameters', pickP: 'Parameters to sweep', out: 'What to watch', addO: 'Choose results', pickO: 'Results to watch',
    none: 'No parameter chosen yet.', noneO: 'No result chosen yet.', find: 'Search by name', nofind: 'Nothing found with that name.', done: 'Done',
    from: 'From', to: 'To', pts: 'Points', cur: 'Curves', lin: 'Linear', log: 'Logarithmic', now: v => 'in the design: ' + v, rm: 'Remove', toX: 'Use on the X axis', axis: 'X axis', fam: 'curves',
    comb: 'Combined', one: 'One at a time', combH: 'The first parameter goes on the X axis. Each combination of the others becomes a curve.', oneH: 'Each parameter gets its own chart. The others stay at the design value.',
    comp: 'Components', fix: 'Fixed', redo: 'Redo the design', fixH: 'The circuit is already built: the chosen components do not change during the sweep.', redoH: 'At each point the chosen components are replaced by the calculated ones, as if the design were redone. The “Current design” point is redone too, so that like is compared with like.',
    ser: 'Component values', ideal: 'Ideal', calc: p => `Calculating… ${p}%`, proj: 'Current design', projR: s => 'Current design, redone with ' + (s || 'ideal values'), real: (s, a, b) => `In the current design: ${b} with the components you chose; ${a} redone with ${s || 'ideal values'}.`,
    exp: 'Export data', expH: 'Every point goes to Excel, with the conclusions on the first sheet. The PDF has the charts, the conclusions and a shortened table.', xls: 'Excel', pdf: 'PDF', mk: 'Preparing the file', mkP: 'Writing the data…', saved: 'File saved', noSave: 'Could not save the file', rdy: 'The file is ready.', sv: 'Save', sum: 'Summary', data: 'Data', res: 'Result', pdfing: 'Preparing the PDF…',
    con: 'Conclusion', set: (a, b, n, lg) => `from ${a} to ${b}, ${n} ${n === 1 ? 'value' : 'values'}${lg ? ', logarithmic scale' : ''}`, set0: v => `${v} (design value)`,
    pp: (n, one) => `${n} ${one ? 'percentage point' : 'percentage points'}`, per: u => `for each ${u}`, unit: '1 unit', dbl: 'each time the value doubles', dec: 'each time the value is multiplied by 10', mod: 'in magnitude, ',
    rate: (up, a, per) => `${up ? 'increases' : 'decreases'} by ${a} on average ${per}`, span: (a, b) => `, from ${a} to ${b} over the range`, vary: (a, b) => ` (from ${a} to ${b}, depending on the other parameters)`, turn: (up, a, per, v, x, b) => `${up ? 'increases' : 'decreases'} by ${a} on average ${per} until it reaches ${v} at ${x}; then it ${up ? 'decreases' : 'increases'} by ${b} on average ${per}`,
    both: (a, xa, b, xb) => `it does not follow a single direction: the lowest value is ${a}, at ${xa}, and the highest is ${b}, at ${xb}`, mix: (a, b, per) => `it depends on the other parameters: in some curves it decreases by up to ${a} and in others it increases by up to ${b} ${per}`, same9: 'it does not change this result', bend: (ini, a, b, per) => `. The change is stronger at the ${ini ? 'start' : 'end'} of the range: ${a} ${per}, against ${b} at the ${ini ? 'end' : 'start'}`, best: (x, a, y, b) => `the highest value is with “${x}” (${a}) and the lowest with “${y}” (${b})`, bestM: ', on average', seg: (v, a, b) => a === b ? `“${v}” at ${a}` : `“${v}” from ${a} to ${b}`, cnt: (v, n, m) => `“${v}” at ${n} of ${m} points`,
    bad: (n, m, r, l) => `The circuit does not pass the checks at ${n} of ${m} points${r}: ${l}.`, rng: (l, a, b) => a === b ? ` (${l} at ${a})` : ` (${l} from ${a} to ${b})`, more: n => ` and ${n} more`,
    flat: 'Does not change in this sweep.', gap: (n, m) => n === m ? 'No result at any point of this range.' : `No result at ${n} of ${m} points: the calculation has no solution with those values.`,
    many: (n, m, l, cut) => `That would be ${n} curves per chart, and the limit is ${m}. To fit, each parameter uses fewer values, always from the start to the end of its range: ${l}.` + (cut ? ` There are still too many combinations: ${m} are shown, spread among all of them.` : ''), same0: l => `This result does not change with: ${l}. Curves that coincide are shown only once.`, same1: (n, m) => `Of the ${n} curves, only ${m} are different: the ones that coincide are shown once, with the name of the first.`, weak: l => `It hardly changes with: ${l}. The curves are practically together; touch the chart to read each one.`, noTab: 'There are too many curves for the table to fit in the report: use “Export data” → Excel in the Sweeps tab.',
    fast: 'Use several cores', off: 'Off', on: 'On', fastH: n => `Calculates on ${n} cores of the device at the same time: large sweeps finish sooner, but it uses more battery and memory.`,
    slow: 'This is taking a while. Use several cores of the device to calculate faster.', slowE: s => `This sweep took ${s} s. With several cores of the device it finishes sooner.`, turnOn: 'Use several cores', noFast: 'This device did not accept using several cores. The calculation went on in the normal way.',
    phS: "This is taking a while. Remember to turn on the phone's Enhanced processing.", phSE: s => `This sweep took ${s} s. Remember to turn on the phone's Enhanced processing.`, phH: 'It is under Battery › More battery settings. Some models do not have this option.',
    poS: "This is taking a while. Remember to turn on the phone's high performance mode, if it has one.", poSE: s => `This sweep took ${s} s. Remember to turn on the phone's high performance mode, if it has one.`, phOpen: 'Open battery settings', phOk: 'Already on', cores: n => `${n} cores`,
    mem: 'Memory for the sweep', memU: (a, b) => `This sweep uses about ${a} MB of ${b} MB.`, memT: (a, b) => ` To fit, the X axis goes from ${a} to ${b} points.`, memN: 'The values are an estimate.',
    noLeg: n => `${n} curves: the list with the name of each one is in the Excel export.`,
    lim: 'Sweep limit', lv: ['Normal', 'Extended', 'Maximum', 'Fine tuning'], limH: (k, m, c, n) => `Up to ${k} points on the X axis, ${m} values per parameter and ${c} curves per chart.` + (n ? ' Uses more memory and may take longer. Raise the points or the curves in the fields above. If the device cannot handle it, the last sweep that worked comes back by itself.' : ''),
    ld: 'Calculating the sweep', ldP: (a, b) => `${a} of ${b} calculations`, ldT: s => s < 60 ? `about ${s} s left` : `about ${Math.round(s / 60)} min left`, ldD: 'Building the charts…',
    back: n => `The larger sweep did not fit in memory. I went back to the previous one, which had worked (${n} calculations).`, backD: n => `The last sweep did not finish: the app was closed or ran out of memory. I went back to the previous one, which had worked (${n} calculations).`, noMem: 'This sweep did not fit in memory. Lower the number of points or curves.', retry: 'Try again', prev: 'Back to the previous one',
    wait: 'Choose everything you want. The calculation only starts when you scroll down to here.', stop: 'Stop', go: 'Calculate', stopped: 'Sweep stopped. To make it faster, lower the number of points or curves.', died: 'The last sweep of this calculator did not finish, so it did not start again by itself. If it was too heavy, lower the number of points or curves before calculating.',
    same: 'The start and the end of the range must be different.', logPos: 'The logarithmic scale needs a start and an end greater than zero.', int: 'Use a whole number', opt: 'Keep at least one option.', empty: 'This field cannot be empty.', by: 'versus: ', curves: 'One curve for each value of: ', all: 'Options', yes: 'yes', no: 'no',
  },
};
const t = () => TX[A.lang()];
const COL = ['4472C4', 'ED7D31', '70AD47', 'E0B000', '9E6BD0', 'E0518A', '2BA7A7', '8C8C8C', 'A0662B', '5B9BD5', 'C0392B', '6B8E23'], MAXV = COL.length;
// the limits the user can choose: points on the X axis, values of one parameter, curves of one chart (a power of two)
const LV = [{ k: 201, m: MAXV, c: 64 }, { k: 1001, m: 24, c: 128 }, { k: 5001, m: 1000, c: 1000 }, { k: 20001, m: 1000, c: 1000 }], lvl = C => LV[C.lv] || LV[0];
// ---- fine tuning: the memory the user gives to the sweep, in MB. Chrome and the Android app tell the limit of the page
const memMax = () => { const m = performance.memory, d = navigator.deviceMemory; return Math.round(Math.max(100, Math.min(2000, m && m.jsHeapSizeLimit ? 0.7 * m.jsHeapSizeLimit / 1048576 : d ? 128 * d : 500)) / 10) * 10; };
const memOf = C => Math.max(10, Math.min(memMax(), num(C.mem) ? C.mem : Math.min(150, memMax())));
// what a sweep takes: the results of each point (BPP measured in Chrome) in every curve
function need(B, C) {
  const live = C.par.filter(p => p.o.k === 'list' || p.a !== p.b), pts = p => p.o.k === 'list' ? points(B, p).length : p.k; if (!live.length) return { mb: 0, f: 1, k: 0 };
  const cv = C.mode === 'one' ? 1 : Math.min(lvl(C).c, live.slice(1).reduce((a, p) => a * (p.o.k === 'list' ? points(B, p).length : Math.max(1, p.m)), 1));
  const n = C.mode === 'one' ? live.reduce((a, p) => a + pts(p), 0) : pts(live[0]) * cv, mb = n * (BPP + 16 * C.out.length) / 1048576, k = C.mode === 'one' ? Math.max(...live.map(p => p.k || 0)) : live[0].k || 0;
  return { mb, k, f: C.lv === 3 ? Math.min(1, memOf(C) / (mb || 1)) : 1 };
}
const BPP = 70, fewer = (k, f) => f < 1 ? Math.max(Math.min(k, 11), Math.floor(k * f)) : k;
// a parameter with more values than the palette goes through the colour wheel, from blue to red
const hue = (h, n) => { if (n <= MAXV) return COL[h]; const H = 225 - 225 * h / (n - 1), L = (H > 40 && H < 190 ? 0.4 : 0.52) + (n > 256 ? (h % 4 - 1.5) * 0.03 : 0), f = k => { const q = (k + H / 30) % 12; return Math.round(255 * (L - 0.75 * Math.min(L, 1 - L) * Math.max(-1, Math.min(q - 3, 9 - q, 1)))).toString(16).padStart(2, '0'); }; return f(0) + f(8) + f(4); };
const big = n => String(n).replace(/\B(?=(\d{3})+$)/g, A.lang() === 'pt' ? '.' : ',');   // 1.280.256
// smallest and largest of a long list (Math.max(...list) fails with hundreds of thousands of values)
const ends = l => { let a = Infinity, b = -Infinity; for (const v of l) { if (v < a) a = v; if (v > b) b = v; } return [a, b]; };
// many combinations: every curve has its own colour. The hue jumps by the golden angle, so that neighbours never look alike, in three
// tones (OKLCH) that can be read on the dark screen and on paper; the same combination has the same colour in every chart
const many = j => {
  const L = [0.66, 0.76, 0.56][j % 3] + (j >> 8) * 0.012, H = (j * 137.508 + 255) % 360 * Math.PI / 180;
  for (let C = 0.17; ; C -= 0.01) {
    const a = C * Math.cos(H), b = C * Math.sin(H), l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3, m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3, q = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
    const v = [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * q, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * q, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * q];
    if (C < 0.02 || v.every(x => x >= 0 && x <= 1)) return v.map(x => { x = Math.min(1, Math.max(0, x)); return Math.round(255 * (x <= 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055)).toString(16).padStart(2, '0'); }).join('').toUpperCase();
  }
};
const PRE = { '-15': 'f', '-12': 'p', '-9': 'n', '-6': 'µ', '-3': 'm', 0: '', 3: 'k', 6: 'M', 9: 'G', 12: 'T' };
const key = B => 'sweep_' + B.id, num = v => typeof v === 'number' && isFinite(v), sig = (v, n) => +(+v).toPrecision(n);
const virt = (B, s) => B.meta.sheets[s].virt;

const UN = /^(%|dB|°C?|K|[mc]m[²³]?|m[²³]?(?:\/h|\/s)?|cfm|rpm|mW\/cm³)$/, isUn = u => UN.test(u) || !!A.NUM.siOf(u);
// the unit the number format prints, for the raw value: '0.00," kΩ"' shows thousands, so the cell itself is in Ω
function fmtUnit(B, nf) {
  const c = (B.meta.fmts[nf] || '').split(';').map(x => x.match(/[0#?](,*)\s*(%?)(?:\\\s|_.)?\s*"\s*([^"]{1,12}?)\s*"\s*$/)).filter(Boolean), m = c.find(x => !x[1]) || c[0]; if (!m) return '';
  if (m[2]) return '%' + m[3].trim(); if (!m[1]) return A.fmtLit(B, nf) || m[3].trim();
  const si = A.NUM.siOf(m[3]); return si && si.exp === 3 * m[1].length ? si.base + (si.den || '') : '';
}
// a part already picked by the user ("Escolha o valor real", "R_f usado", "adotado (0 = automático)") is not a parameter to sweep, and the
// calculated value rounded to a series is not a result to watch
const PICKED = /^(escolha o valor|choose the actual)|\b[RC]_f (usado|used)|(adotad|adopted).*\(0 =|^R_E used \(0 =/i;
const ROUNDED = /→\s*E\d\d|\b(comercial|commercial)\b|\b(valor|série|arredondado|value|series|rounded to)\b.*\bE(12|24|96)\b|\bE(12|24|96) (value|series)\b/i;
// ---- everything that can be varied or watched, in the order of the tabs
function collect(B) {
  const T = [], I = new Map(), O = new Map(), g = A.guideOf(B), prs = new Set(pairsOf(B).map(p => p.inp.id));
  B.meta.sheets.forEach((sh, s) => {
    if (sh.state !== 'visible' || sh.virt || !A.tabShown(B, s) || (g && g.s === s)) return;
    let sec = { tab: sh.name, sec: '', it: [] }; T.push(sec);
    const add = (c, lab, u) => {
      lab = A.fixTxt(B, String(lab || '')).replace(/^[►▶▸→]\s*/, '').replace(/\s+/g, ' ').replace(/\s*[:=]\s*$/, '').trim(); if (!lab) return;
      const o = { id: c.id, lab, nf: c.nf, u: '', c, where: [sec.tab, sec.sec].filter(Boolean).join(' · ') };
      if (c.inp) {
        if (prs.has(c.id) || PICKED.test(lab) || A.isVarSel(B, c) || !A.STO.nameAt(B.id, c.id)) return;
        o.k = c.dv ? 'list' : A.isNumCell(B, c) ? 'num' : ''; if (!o.k) return;
        const f = A.STO.field(B.id, c.id); o.r = f && f.r; o.u = f && f.u && f.u !== '%%' ? f.u : String(u || '').trim() || fmtUnit(B, c.nf);
        I.set(c.id, o);
      } else {
        if (!c.f || ROUNDED.test(lab)) return;
        const v = B.v(c.id); if (v && typeof v === 'object' && 're' in v) return;   // complex numbers: helper cells of Laplace
        o.k = typeof v === 'string' ? 'txt' : 'num'; if (o.k === 'txt' && (!v.trim() || v.length > 40)) return;
        o.u = String(u || '').trim() || fmtUnit(B, c.nf); O.set(c.id, o);
      }
      if (A.isPct(B, c)) { o.pct = true; o.u = (fmtUnit(B, c.nf).match(/^%.+/) || ['%'])[0]; }
      // the unit written at the end of the name leaves it: charts and tables may use another submultiple
      const e = o.lab.match(/^(.+?)[,\s]*[([]\s*([^()[\]]{1,9})\s*[)\]]$/); if (e && isUn(e[2].trim()) && (!o.u || A.NUM.normUnit(o.u) === A.NUM.normUnit(e[2]))) { o.lab = e[1]; if (o.k === 'num') o.u = e[2].trim(); }
      sec.it.push(o);
    };
    for (const b of A.analyze(B, s)) {
      if (b.type === 'text' && b.isHdr) { sec = { tab: sh.name, sec: A.fixTxt(B, b.txt).trim(), it: [] }; T.push(sec); continue; }
      if (b.type === 'item' && b.seg.vals.length) {
        const v = b.seg.vals[0], su = A.segUnit(B, b.seg);
        add(v, su.lab, su.unit);
      }
      if (b.type !== 'table' || b.aux) continue;
      const hd = {}, all = sg => [sg.label, ...sg.vals, ...sg.units, ...sg.notes, ...sg.texts].filter(Boolean);
      for (const h of b.hdr) for (const c of all(h)) hd[c.c] = ((hd[c.c] || '') + ' ' + A.textOf(B, c)).trim();
      for (const sg of b.rows) {
        if (sg.textOnly || !A.rowShown(B, s, sg.r)) continue;
        const rl = sg.label ? String(A.textOf(B, sg.label)).trim() : '', ru = sg.units.length ? A.textOf(B, sg.units[0]) : '';
        for (const c of sg.vals) {
          if (b.hideCols && b.hideCols.has(c.c)) continue;
          const hu = ((hd[c.c] || '').match(/[([]\s*([^()[\]]{1,6}?)\s*[)\]]\s*i?$/) || rl.match(/[([]\s*([^()[\]]{1,6}?)\s*[)\]]\s*i?$/) || [])[1] || '';
          add(c, [rl, hd[c.c]].filter(Boolean).join(', '), ru || (isUn(hu) ? hu : ''));
        }
      }
    }
  });
  return { groups: T.filter(x => x.it.length), I, O };
}

// ---- units: every series of numbers gets one submultiple, the same in the chart, the table and the axis
function scale(o, vals) {
  if (o.pct) return { k: 100, u: o.u };
  const si = A.NUM.siOf(o.u), ab = vals.filter(num).map(Math.abs).filter(v => v > 0), [lo, mx] = ends(ab); let m = Math.max(0, mx); if (!si) return { k: 1, u: o.u || '' };
  if (!m) return { k: 1, u: A.NUM.normUnit(o.u) };
  if (m / lo >= 1000) m = Math.sqrt(m * lo);   // many decades: the submultiple of the middle
  const e = Math.max(-15, Math.min(12, Math.floor(Math.log10(m * 10 ** si.exp) / 3 + 1e-9) * 3));
  return { k: 10 ** (si.exp - e), u: PRE[e] + si.base + (si.den || '') };
}
const withU = (n, u) => A.NUM.show(n) + (u ? (u === '°' ? '' : ' ') + u : '');
function valTxt(o, v) { if (typeof v === 'boolean') return v ? t().yes : t().no; if (!num(v)) return v === null || v === undefined || typeof v === 'object' ? '—' : String(v); const s = scale(o, [v]); return withU(sig(v * s.k, 4), s.u); }
const axis = (l, u) => { const s = A.plainLab(l), m = 46 - u.length; return (s.length > m ? s.slice(0, m - 1) + '…' : s) + (u ? ` (${u})` : ''); };

// ---- what the user set, by field name, so it is the same in both languages
function load(B, D) {
  const s = A.LS.get(key(B), {}) || {}, par = [];
  for (const p of s.par || []) { const c = A.STO.cellOf(B.id, p.n), o = c !== null && D.I.get(c); if (o && !par.some(x => x.o === o)) par.push({ ...fresh(B, o), ...p, o }); }
  let out = null; if (Array.isArray(s.out)) out = s.out.map(c => D.O.get(c)).filter(Boolean);
  if (!out) out = heads(B, D);
  return fit({ lv: LV[s.lv] ? s.lv : 0, mem: s.mem, mode: s.mode === 'one' ? 'one' : 'comb', redo: !!s.redo, ser: /^E(12|24)$/.test(s.ser) ? s.ser : '', par, out });
}
function heads(B, D) {
  const g = A.guideOf(B), s = B.meta.sheets.findIndex((x, i) => !x.virt && x.state === 'visible' && A.tabShown(B, i) && !(g && g.s === i) && x.cells.some(c => c[5] === 1)); let l = [];
  try { l = A.autoKeysWide(B, A.analyze(B, s), s).map(k => D.O.get(k.n || k.id)).filter(o => o && o.k === 'num'); } catch (e) { /* the user picks */ }
  return l.length ? l : [...D.O.values()].filter(o => o.k === 'num').slice(0, 2);
}
const pack = C => ({ lv: C.lv || 0, ...(C.lv === 3 ? { mem: memOf(C) } : {}), mode: C.mode, redo: C.redo, ser: C.ser, out: C.out.map(o => o.id), par: C.par.map(({ o, ...p }) => p) });
const save = (B, C) => A.LS.set(key(B), pack(C)), okKey = B => 'sweepok_' + B.id;
// the last sweep that reached the end, when it is not the one of now
const before = (B, C) => { const o = A.LS.get(okKey(B), null); return o && Array.isArray(o.par) && o.par.length && JSON.stringify(o) !== JSON.stringify(pack(C)) ? o : null; };
const fit = C => { const L = lvl(C); for (const p of C.par) { p.k = Math.min(p.k, L.k); p.m = Math.min(p.m, L.m); } return C; };
const lim = r => { const m = String(r || '').match(/^(i?)([[\]]?)(-?[\d.]*),(-?[\d.]*)([[\]]?)$/); return m ? { i: !!m[1], lo: m[3] === '' ? -Infinity : +m[3], hi: m[4] === '' ? Infinity : +m[4], xl: m[2] === ']', xh: m[5] === '[' } : { lo: -Infinity, hi: Infinity }; };
// half to twice the value of the design, inside what the field accepts
function fresh(B, o) {
  const p = { n: A.STO.nameAt(B.id, o.id), k: 41, m: 4, log: false };
  if (o.k === 'list') { p.on = null; return p; }
  const v = B.consts.get(o.id), L = lim(o.r), x = num(v) ? v : 0; let a = x > 0 ? x / 2 : x * 2, b = x > 0 ? x * 2 : x / 2;
  if (!x) { a = L.lo > -Infinity ? L.lo : 0; b = L.hi < Infinity ? L.hi : a + (o.pct ? 0.1 : 10); }
  a = sig(a, 3); b = sig(b, 3); if (L.i) { a = Math.floor(a); b = Math.max(a + 1, Math.ceil(b)); }
  if (b > L.hi) b = L.hi; if (a < L.lo) a = L.lo; const w = b - a || Math.abs(b) || 1;
  if (L.xl && a <= L.lo) a = L.lo + w / 100; if (L.xh && b >= L.hi) b = L.hi - w / 100;
  if (a === b) { if (b + w <= L.hi) b += w; else a -= w; }
  p.a = a; p.b = b; return p;
}
const opts = (B, o) => A.dvOpts(B, o.c.dv);
function points(B, p, n) {
  if (n === 1 && p.o.k !== 'list') return [B.consts.get(p.o.id)];   // a single curve: the value of the design
  if (p.o.k === 'list') { const l = opts(B, p.o); return l.filter((_, i) => !p.on || p.on.includes(i)); }
  const lg = p.log && p.a > 0 && p.b > 0, v = Array.from({ length: n }, (_, i) => i === 0 ? p.a : i === n - 1 ? p.b : +(lg ? p.a * (p.b / p.a) ** (i / (n - 1)) : p.a + (p.b - p.a) * i / (n - 1)).toPrecision(12));
  return lim(p.o.r).i ? [...new Set(v.map(Math.round))] : v;
}

// ---- one point: entries in, results out, entries back
const pairsOf = B => { const l = []; B.meta.sheets.forEach((sh, s) => { if (sh.state === 'visible' && !sh.virt && A.tabShown(B, s)) for (const p of A.devPairs(B, s)) l.push(p); }); return l; };
function settle(B, put, prs, ser) {
  const T0 = ser ? [...A.ESER[ser].map(Number).filter(m => m >= 1 && m < 10), 10] : null, good = v => num(v) && v > 0;
  const round = (v, up) => { if (!T0) return v; const d = 10 ** Math.floor(Math.log10(v) + 1e-9), m = v / d; return +((up ? T0.find(x => x >= m * (1 - 1e-6)) || 10 : T0.reduce((a, x) => Math.abs(Math.log(x / m)) < Math.abs(Math.log(a / m)) ? x : a)) * d).toPrecision(6); };
  const R = prs.filter(p => !p.cap), now = () => R.map(p => B.consts.get(p.inp.id));
  const err = () => R.reduce((a, p) => a + (good(B.v(p.th.id)) ? Math.abs(Math.log(B.consts.get(p.inp.id) / B.v(p.th.id))) : 9), 0);
  const tol = ser ? 1e-9 : 1e-7, seen = new Set(); let best = { e: err(), v: now() };
  for (let n = 0; n < 60; n++) {
    let ch = false;
    for (const p of R) { const v = B.v(p.th.id); if (!good(v)) continue; const w = round(v); if (Math.abs(w / B.consts.get(p.inp.id) - 1) > tol) { put(p.inp.id, w); B.gen++; ch = true; } }
    const e = err(); if (e < best.e || best.e >= 9) best = { e, v: now() };
    if (!ch) { if (e < 9) best = null; break; }
    const k = now().map(x => x.toPrecision(9)).join(); if (seen.has(k)) break; seen.add(k);
  }
  if (best) { R.forEach((p, i) => put(p.inp.id, best.v[i])); B.gen++; }
  for (const p of prs) if (p.cap) { const v = B.v(p.th.id); if (good(v)) { put(p.inp.id, round(v, true)); B.gen++; } }
}
function evalAt(B, sets, outs, prs, ser, chk) {
  const old = new Map(), put = (c, v) => { if (!old.has(c)) old.set(c, B.consts.get(c)); B.consts.set(c, v); };
  try {
    for (const [c, v] of sets) put(c, v); B.gen++;
    if (prs) settle(B, put, prs, ser);
    if (chk) chk();
    return outs.map(o => { const v = B.v(o.id); return typeof v === 'number' ? (isFinite(v) ? v : null) : typeof v === 'string' || typeof v === 'boolean' ? v : null; });
  } finally { for (const [c, v] of old) v === undefined ? B.consts.delete(c) : B.consts.set(c, v); B.gen++; }
}
// the jobs of a sweep: one group of charts for each parameter on the X axis
// f < 1 thins the points (the report has a time limit)
function plan(B, C, f = 1) {
  const MAXC = lvl(C).c, bits = Math.floor(Math.log2(MAXC)), live = C.par.filter(p => p.o.k === 'list' ? true : p.a !== p.b && num(p.a) && num(p.b)), G = [];
  if (!live.length || !C.out.length) return null; f = Math.min(f, need(B, C).f);
  const xs = C.mode === 'one' ? live : live.slice(0, 1);
  for (const p of xs) {
    // only the combinations that are drawn are built: with 8 parameters of 12 values there would be millions of them
    const V = C.mode === 'comb' ? live.slice(1).map(q => [q, points(B, q, Math.max(1, q.m))]) : [], prod = () => V.reduce((a, [, v]) => a * v.length, 1), n = prod();
    // too many: the parameter with more values loses one at a time, and each one still goes from end to end of its range
    while (prod() > MAXC) {
      let k = 0; V.forEach(([, v], i) => { if (v.length >= V[k][1].length) k = i; }); const [q, v] = V[k], m = v.length - 1; if (m < 2) break;
      const w = q.o.k === 'list' ? [] : points(B, q, m); V[k][1] = w.length === m ? w : Array.from({ length: m }, (_, i) => v[Math.round(i * m / (m - 1))]);
    }
    // more than 6 parameters with two values each (7 or 8 with a higher limit): the first ones are combined and the others follow a balanced pattern
    const cut = prod() > MAXC, two = V.map((_, k) => k).filter(k => V[k][1].length > 1), odd = x => { let r = 0; for (; x; x >>= 1) r ^= x & 1; return r; }, extra = [63, 7, 56, 25, 42, 52, 11, 22, 45, 38, 19];
    const idx = Array.from({ length: cut ? 2 ** bits : prod() }, (_, i) => {
      if (cut) return V.map((_, k) => { const z = two.indexOf(k); return z < 0 ? 0 : z < bits ? i >> (bits - 1 - z) & 1 : odd(i & (extra[(z - bits) % extra.length] | (z & 1 && bits > 6 ? 64 : 0) | (z & 2 && bits > 7 ? 128 : 0) | (z & 1 && bits > 8 ? 256 : 0))); });
      const c = []; for (let k = V.length - 1; k >= 0; k--) { const m = V[k][1].length; c.unshift(i % m); i = Math.floor(i / m); } return c;
    }), fam = idx.map(c => c.map((j, k) => [V[k][0], V[k][1][j]]));
    G.push({ max: cut ? 2 ** bits : MAXC, p, x: points(B, p, fewer(p.k, f)), n, fam, idx, cut, len: V.map(v => v[1].length) });
  }
  const ids = new Set(C.par.map(p => p.o.id)), prs = C.redo ? pairsOf(B).filter(q => !ids.has(q.inp.id) && B.consts.get(q.inp.id) > 0) : null;
  // checks that the design passes today: a point where one of them fails is reported
  // (more power out than in is not possible either: the range left what the formulas describe)
  const fails = o => { const v = B.v(o.id); return o.k === 'txt' ? A.stat(B, o.c, v) === 'bad' : num(v) && v > 1 + 1e-9; };
  const chk = [...collect(B).O.values()].filter(o => (o.k === 'txt' || (o.pct && /^(efici[eê]ncia|rendimento|efficiency)/i.test(o.lab))) && !fails(o));
  // one calculation per point of each curve; a function for each one would take more memory than the results
  const none = []; let n = 0; for (const g of G) { g.y = g.fam.map(() => []); g.bad = g.fam.map(() => []); g.at = n; n += g.fam.length * g.x.length; }
  // when only part of the combinations is calculated, no two curves differ in one parameter alone. For the conclusions, some
  // points are calculated again with only that parameter changed
  const main = n, duo = [];
  for (const g of G) if (g.cut) {
    g.duo = g.len.map(() => []); const J = [...new Set([0, 1, 2, 3, 4, 5].map(a => Math.floor((a + 0.5) * g.fam.length / 6)))], X2 = [...new Set([0.25, 0.75].map(a => Math.round(a * (g.x.length - 1))))];
    g.len.forEach((m, k) => { if (m === 2) for (const j of J) for (const i of X2) duo.push([g, k, j, i]); });
  }
  n += duo.length;
  const job = k => {
    if (k >= main) {
      const [g, q, j, i] = duo[k - main], a = g.idx[j][q], o = g.fam.find((_, z) => g.idx[z][q] !== a)[q], y = evalAt(B, [[g.p.o.id, g.x[i]], ...g.fam[j].map(([p, v], z) => [p.o.id, z === q ? o[1] : v])], C.out, prs, C.ser);
      g.duo[q].push(a ? [y, g.y[j][i]] : [g.y[j][i], y]); return;
    }
    let a = G.length - 1; while (G[a].at > k) a--; const g = G[a], i = (k - g.at) % g.x.length, j = (k - g.at - i) / g.x.length;
    g.y[j][i] = evalAt(B, [[g.p.o.id, g.x[i]], ...g.fam[j].map(([q, v]) => [q.o.id, v])], C.out, prs, C.ser, () => { const f = chk.filter(fails); g.bad[j][i] = f.length ? f : none; });
  };
  // the marker follows the same rule as the curves: with the components redone, it is the design of today redone too
  const real = C.out.map(o => B.v(o.id)); // what the other cores need to calculate the same points, and where their answers go
  const spec = () => ({ G: G.map(g => ({ at: g.at, p: g.p.o.id, x: g.x, fam: g.fam.map(c => c.map(([q, v]) => [q.o.id, v])) })), outs: C.out.map(o => ({ id: o.id })), chk: chk.map(o => ({ id: o.id, txt: o.k === 'txt' })), prs: prs && prs.map(q => ({ cap: q.cap, inp: { id: q.inp.id }, th: { id: q.th.id } })), ser: C.ser });
  const put = (k, y, bad) => { let a = G.length - 1; while (G[a].at > k) a--; const g = G[a], i = (k - g.at) % g.x.length, j = (k - g.at - i) / g.x.length; g.y[j][i] = y; g.bad[j][i] = bad; };
  const badOf = l => { const f = chk.filter((o, i) => o.k === 'txt' ? A.stat(B, o.c, l[i]) === 'bad' : l[i]); return f.length ? f : none; };
  return { G, n, main, spec, put, badOf, job, all: () => { for (let k = 0; k < n; k++) job(k); }, real, base: prs ? evalAt(B, [], C.out, prs, C.ser) : real, redo: !!prs };
}

// ---- from numbers to charts
function curveName(B, f, full) {
  return f.map(([q, v]) => { const n = full ? A.plainLab(q.o.lab) + ' = ' : ''; if (q.o.k === 'list') return n + A.fixTxt(B, v); const s = scale(q.o, [v]); return n + withU(sig(v * s.k, 4), s.u); }).join(' · ');
}
// a long curve has several points for each dot of the screen: of each group, the chart keeps the first, the lowest, the highest
// and the last, so no peak is lost. The exported data keep them all
function thin(g, j, i) {
  const Y = g.y[j], n = g.x.length, w = Math.ceil(n / 400), out = [];
  for (let a = 0; a < n; a += w) {
    const b = Math.min(n, a + w) - 1; let lo = -1, hi = -1, gap = -1; for (let k = a; k <= b; k++) { const v = Y[k][i]; if (!num(v)) { if (gap < 0) gap = k; continue; } if (lo < 0 || v < Y[lo][i]) lo = k; if (hi < 0 || v > Y[hi][i]) hi = k; }
    out.push(...[...new Set([a, lo, hi, gap, b])].filter(k => k >= 0).sort((x, y) => x - y));
  }
  return out;
}
function charts(B, C, R) {
  const res = [];
  for (const g of R.G) {
    const list = g.p.o.k === 'list', sx = list ? { k: 1, u: '' } : scale(g.p.o, g.x), xt = axis(g.p.o.lab, sx.u), x0 = B.consts.get(g.p.o.id);
    const G = { g, xt, sx, list, ch: [], share: R.G.length }; res.push(G);
    C.out.forEach((o, i) => {
      const all = g.y.flatMap(c => c.map(p => p[i])), n = all.filter(num), sy = scale(o, n), [lo, hi] = ends(n), miss = all.filter(v => v === null).length;
      const flat = n.length > 1 && n.length === all.length && hi - lo <= 1e-6 * Math.max(Math.abs(hi), Math.abs(lo)), text = all.some(v => typeof v === 'string' || typeof v === 'boolean'), fixed = text && all.every(v => v === all[0]);
      // parameters that do not change this result: their curves would lie one on top of the other
      const near = (a, b) => g.x.every((_, k) => { const p = g.y[a][k][i], q = g.y[b][k][i]; return p === q || (num(p) && num(q) && Math.abs(p - q) <= 1e-7 * Math.max(Math.abs(p), Math.abs(q))); });
      const drop = g.cut ? [] : g.len.map((_, k) => k).filter(k => { if (g.len[k] < 2) return false; const first = new Map(); return g.idx.every((c, j) => { const s = c.filter((_, q) => q !== k).join(); if (!first.has(s)) { first.set(s, j); return true; } return near(first.get(s), j); }); });
      let cur = g.fam.map((f, j) => j).filter(j => drop.every(k => !g.idx[j][k])); const all0 = cur.length; cur = cur.reduce((a, j) => { if (!a.some(q => near(q, j))) a.push(j); return a; }, []);
      const part = f => f.filter((_, k) => !drop.includes(k));
      // how far each parameter alone moves the curves: the strongest one takes the colours
      const lg = lo > 0 && hi / lo > 1000, sc = v => lg ? Math.log(v) : v, span = sc(hi) - sc(lo);
      const force = g.len.map((m, k) => { if (m < 2 || g.cut || drop.includes(k)) return 0; const first = new Map(); let d = 0; for (const j of cur) { const s = g.idx[j].filter((_, q) => q !== k).join(); if (!first.has(s)) { first.set(s, j); continue; } const a = g.y[first.get(s)], b = g.y[j]; for (let x = 0; x < g.x.length; x++) if (num(a[x][i]) && num(b[x][i])) d = Math.max(d, Math.abs(sc(a[x][i]) - sc(b[x][i]))); } return d; }), few = g.x.length > 1201 && !list ? j => thin(g, j, i) : () => null;
      const weak = flat || !(span > 0) ? [] : force.map((d, k) => k).filter(k => force[k] > 0 && force[k] < 0.02 * span);
      const lead = cur.length > MAXV ? (g.cut ? g.len.findIndex(m => m > 1) : force.indexOf(Math.max(...force))) : -1, alone = lead >= 0 && new Set(cur.map(j => g.idx[j][lead])).size === cur.length;
      const color = (j, a) => lead < 0 ? COL[a] : alone ? hue(g.idx[j][lead], g.len[lead]) : many(j);
      const series = cur.map((j, a) => ({ name: part(g.fam[j]).length ? curveName(B, part(g.fam[j])) : '', color: color(j, a), noline: list, marker: list ? 'circle' : 'none', pts: (few(j) || g.x.map((_, k) => k)).map(k => { const x = g.x[k]; const v = g.y[j][k][i]; return [list ? k : sig(x * sx.k, 10), num(v) ? sig((flat ? n[0] : v) * sy.k, 10) : null, k]; }) }));
      const b0 = R.base[i], y0 = flat && num(b0) && Math.abs(b0 - n[0]) <= 1e-6 * Math.abs(b0) ? n[0] : b0, in0 = !list && num(x0) && num(y0) && x0 >= Math.min(g.p.a, g.p.b) && x0 <= Math.max(g.p.a, g.p.b);
      const at0 = in0 && [sig(x0 * sx.k, 10), sig(y0 * sy.k, 10), 0];
      // a single curve also goes through the design: between two points of the sweep it could pass beside the marker
      if (in0 && series.length === 1 && !series[0].name && !g.x.includes(x0)) { const P = series[0].pts, k = P.findIndex(p => p[0] > at0[0]); if (k > 0) P.splice(k, 0, at0); }
      const say = v => withU(sig(v * sy.k, 5), sy.u), r0 = R.real[i], dif = R.redo && num(r0) && num(b0) && say(r0) !== say(b0) ? t().real(C.ser, say(b0), say(r0)) : '';
      if (in0) series.push({ name: R.redo ? t().projR(C.ser) : t().proj, color: A.dark() ? 'F2F5F8' : '1D232B', noline: true, marker: 'diamond', pts: [at0] });
      G.ch.push({ o, i, sy, flat, span: hi - lo, n: n.length, drop, fixed, notes: [flat || fixed ? t().flat : drop.length ? t().same0(drop.map(k => A.plainLab(g.fam[0][k][0].o.lab)).join(' · ')) : '', !flat && cur.length < all0 ? t().same1(all0, cur.length) : '', weak.length ? t().weak(weak.map(k => A.plainLab(g.fam[0][k][0].o.lab)).join(' · ')) : '', dif, miss && !text ? t().gap(miss, all.length) : ''].filter(Boolean),
        data: n.length ? { kind: 'xy', series, categorical: list, cats: list ? g.x.map(v => A.fixTxt(B, v)) : undefined, xaxis: { title: xt, log: !list && g.p.log && g.x[0] > 0 && g.x[g.x.length - 1] > 0, min: null, max: null }, yaxis: { title: sy.u, log: lg, min: null, max: null }, y2axis: null, title: '', dec: A.lang() === 'pt' ? ',' : '.' } : null });
      const xa = n.length && G.ch[G.ch.length - 1].data.xaxis; if (xa && !list && !xa.log) { const v = g.x.map(x => x * sx.k); xa.min = sig(Math.min(...v), 10); xa.max = sig(Math.max(...v), 10); }
    });
  }
  return res;
}
const cell = (v, k) => num(v) ? A.NUM.show(sig(v * k, 5)) : v === null || v === undefined ? '—' : typeof v === 'boolean' ? (v ? t().yes : t().no) : String(v);
function table(B, G, step, full) {
  const g = G.g, multi = g.fam.length > 1 || g.fam[0].length > 0, H = [G.xt], R = [];
  for (const c of G.ch) g.fam.forEach(f => H.push(A.plainLab(outLab(G, c)) + (c.sy.u ? ` (${c.sy.u})` : '') + (multi ? ' · ' + curveName(B, f, full) : '')));
  g.x.forEach((x, k) => { if (k % step && k !== g.x.length - 1) return; R.push([G.list ? A.fixTxt(B, x) : cell(x, G.sx.k), ...G.ch.flatMap(c => g.fam.map((f, j) => cell(g.y[j][k][c.i], c.sy.k)))]); });
  return { H, R, top: multi ? G.ch.map(c => A.plainLab(outLab(G, c)) + (c.sy.u ? ` (${c.sy.u})` : '')) : null, sub: multi ? g.fam.map(f => curveName(B, f)) : null };
}
const tableHtml = T => `<div class="tblw"><table class="t swt">${T.top ? `<tr><th rowspan="2">${A.mathLab(T.H[0])}</th>${T.top.map(h => `<th class="tp" colspan="${T.sub.length}"><span>${A.mathLab(h)}</span></th>`).join('')}</tr><tr>${T.top.map(() => T.sub.map(h => `<th class="sb">${A.mathLab(h)}</th>`).join('')).join('')}</tr>` : `<tr>${T.H.map(h => `<th>${A.mathLab(h)}</th>`).join('')}</tr>`}${T.R.map(r => `<tr>${r.map(v => `<td>${A.esc(v)}</td>`).join('')}</tr>`).join('')}</table></div>`;
// ---- the conclusion of a chart: how much the result moves, on average, for one unit of each parameter that really moves it
// vs: values of the parameter; U: for each curve (or group of curves) the result at those values
function effect(o, q, vs, sx, U, one, noBend) {
  const X = t(); U = U.filter(u => u.every(num)); if (!U.length || vs.length < 2) return '';
  const neg = U.every(u => u.every(v => v <= 0)) && U.some(u => u.some(v => v < 0)); if (neg) U = U.map(u => u.map(v => -v));
  const n = vs.length, P = vs.map((_, l) => U.reduce((a, u) => a + u[l], 0) / U.length), top = Math.max(...U.map(u => Math.max(...u.map(Math.abs)))), same = U.every(u => { const [a, b] = ends(u); return b - a <= 1e-6 * top; });
  if (same) return null;
  const say = v => valTxt(o, neg ? -v : v), at = v => q.o.k === 'list' ? v : withU(sig(v * sx.k, 4), sx.u);
  if (q.o.k === 'list') { const a = P.indexOf(Math.max(...P)), b = P.indexOf(Math.min(...P)); return (neg ? X.mod : '') + X.best(at(vs[a]), say(P[a]), at(vs[b]), say(P[b])) + (one ? '' : X.bestM); }
  if (say(Math.max(...P)) === say(Math.min(...P)) && U.every(u => say(Math.max(...u)) === say(Math.min(...u)))) return null;   // nothing that shows in the digits
  const lg = q.log && vs.every(v => v > 0), mul = lg && Math.max(vs[0], vs[n - 1]) / Math.min(vs[0], vs[n - 1]) >= 9.999 ? 10 : 2, w = Math.abs(vs[n - 1] - vs[0]) * sx.k, st = w >= 1 - 1e-9 ? 1 : 10 ** Math.floor(Math.log10(w) + 1e-9);
  const D = (a, b) => lg ? Math.log(vs[b] / vs[a]) / Math.log(mul) : (vs[b] - vs[a]) * sx.k / st, sl = (Y, a, b) => (Y[b] - Y[a]) / D(a, b);
  const per = lg ? mul === 10 ? X.dec : X.dbl : X.per(q.o.pct ? X.pp(A.NUM.show(sig(st, 1)), st === 1) : sx.u ? withU(sig(st, 1), sx.u) : st === 1 ? X.unit : A.NUM.show(sig(st, 1)));
  const amt = r => { r = Math.abs(r); if (o.pct || o.u === '%') { const v = sig(r * (o.pct ? 100 : 1), 3); return X.pp(A.NUM.show(v), v === 1); } const s = /^([^/]+)\/\1$/.test(o.u || '') ? { k: 1, u: o.u } : scale(o, [r]); return withU(sig(r * s.k, 3), s.u); };
  const hi = Math.max(...P), lo = Math.min(...P), ih = P.indexOf(hi), il = P.indexOf(lo), e0 = P[0], e1 = P[n - 1], tol = (noBend ? 0.15 : 0.03) * (hi - lo), pk = hi > Math.max(e0, e1) + tol, vl = lo < Math.min(e0, e1) - tol, m = neg ? X.mod : '';
  const S = U.map(u => sl(u, 0, n - 1)), [s0, s1] = ends(S), big = Math.max(Math.abs(s0), Math.abs(s1)), fwd = D(0, n - 1) > 0;
  if (!one && s0 < -0.05 * big && s1 > 0.05 * big && !(pk || vl)) return m + X.mix(amt(s0), amt(s1), per);
  if (pk && vl) return X.both(...(neg ? [say(hi), at(vs[ih]), say(lo), at(vs[il])] : [say(lo), at(vs[il]), say(hi), at(vs[ih])]));
  if (pk || vl) { const k = pk ? ih : il; return m + X.turn(pk, amt(sl(P, 0, k)), per, say(P[k]), at(vs[k]), amt(sl(P, k, n - 1))); }
  let r = m + X.rate((e1 > e0) === fwd, amt(sl(P, 0, n - 1)), per);
  if (one) r += X.span(say(e0), say(e1)); else { const a = Math.min(Math.abs(s0), Math.abs(s1)); if (big > 1.15 * a && s0 * s1 >= 0) r += X.vary(amt(a), amt(big)); }
  if (n >= 5 && !noBend) { const k = Math.max(1, Math.round((n - 1) / 4)), a = Math.abs(sl(P, 0, k)), b = Math.abs(sl(P, n - 1 - k, n - 1)); if (Math.max(a, b) > 2 * Math.min(a, b)) r += X.bend(a > b, amt(Math.max(a, b)), amt(Math.min(a, b)), per); }
  return r;
}
function concl(B, C, G, c) {
  const g = G.g, i = c.i, o = c.o, X = t(), out = [], K = g.x.map((_, k) => k), Y = (j, k) => g.y[j][k][i], rough = C.redo && !!C.ser, name = v => G.list ? A.fixTxt(B, v) : withU(sig(v * G.sx.k, 4), G.sx.u), put = (p, txt) => { if (txt) out.push({ lab: p.o.lab, txt: txt + '.' }); };
  if (c.fixed) return out;
  const words = () => {   // a text result: where each answer appears
    const say = v => typeof v === 'boolean' ? v ? X.yes : X.no : String(A.fixTxt(B, v)).replace(/\s+/g, ' ').trim(), txt = v => typeof v === 'string' || typeof v === 'boolean', runs = [];
    for (const k of K) { const v = Y(0, k); if (!runs.length || runs[runs.length - 1].v !== v) runs.push({ v, a: k, b: k }); else runs[runs.length - 1].b = k; }
    if (g.fam.length === 1 && runs.length <= 5) put(g.p, runs.filter(r => txt(r.v)).map(r => X.seg(say(r.v), name(g.x[r.a]), name(g.x[r.b]))).join('; '));
    else { const q = new Map(); let m = 0; for (const y of g.y) for (const p of y) { m++; if (txt(p[i])) q.set(p[i], (q.get(p[i]) || 0) + 1); } put(g.p, [...q].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([v, n]) => X.cnt(say(v), big(n), big(m))).join('; ')); }
    return out;
  };
  if (!c.n) return words(); if (c.flat) return out;
  // the parameter of the X axis, where every curve has a result (or the most complete curve alone)
  let J = g.fam.map((_, j) => j).filter(j => K.filter(k => num(Y(j, k))).length > 1), ks = K.filter(k => J.every(j => num(Y(j, k))));
  if (J.length && ks.length < 2) { const cnt = j => K.filter(k => num(Y(j, k))).length; J = [J.reduce((a, j) => cnt(j) > cnt(a) ? j : a)]; ks = K.filter(k => num(Y(J[0], k))); }
  // the longest curves do not need all their points for an average
  if (ks.length > 401) { const q = ks; ks = Array.from({ length: 401 }, (_, n) => q[Math.round(n * (q.length - 1) / 400)]); }
  if (J.length) { const e = effect(o, g.p, ks.map(k => G.list ? A.fixTxt(B, g.x[k]) : g.x[k]), G.sx, J.map(j => ks.map(k => Y(j, k))), g.fam.length === 1, rough); put(g.p, e === null ? X.same9 : e); }
  // the parameters that make the curves: the same point with only that parameter changed
  const at = K.length > 21 ? Array.from({ length: 21 }, (_, n) => Math.round(n * (K.length - 1) / 20)) : K;
  g.len.forEach((m, k) => {
    if (m < 2 || c.drop.includes(k)) return;
    const q = g.fam[0][k][0], vs = Array(m), by = new Map(); let U = [];
    g.idx.forEach((ix, j) => { vs[ix[k]] = g.fam[j][k][1]; const s = ix.filter((_, a) => a !== k).join(); if (!by.has(s)) by.set(s, Array(m)); by.get(s)[ix[k]] = j; });
    if (g.cut) {   // not every combination was calculated: the pairs of points where only this parameter changes
      U = g.duo[k].map(([a, b]) => [a[i], b[i]]);
    } else for (const js of by.values()) { if (js.includes(undefined)) continue; for (const x of at) U.push(js.map(j => Y(j, x))); }
    put(q, effect(o, q, q.o.k === 'list' ? vs.map(v => A.fixTxt(B, v)) : vs, scale(q.o, q.o.k === 'list' ? [] : vs), U, false, rough));
  });
  // (almost) no number to compare: the text in the place of the numbers says more
  return out.length || c.drop.length ? out : words();
}
const conHtml = l => l.length ? `<div class="swc2"><b>${A.esc(t().con)}</b><ul>${l.map(x => `<li><b>${A.mathLab(x.lab)}</b>: ${A.esc(x.txt)}</li>`).join('')}</ul></div>` : '';
// which parameters the names of the curves stand for
const famNote = (G, c) => {
  const l = G.g.fam[0].map(([q], k) => [q.o.lab, k]).filter(([, k]) => !c || !c.drop.includes(k)); if (!l.length) return '';
  return t().curves + l.map(x => x[0]).join(' · ');
};
const manyNote = G => G.g.n > G.g.fam.length ? t().many(A.NUM.show(G.g.n), G.g.max, G.g.fam[0].map(([q], k) => `${q.o.lab}: ${G.g.len[k]}`).join('; '), G.g.cut) : '';
// "the circuit does not pass the checks at 6 of 41 points (from 2.5 V to 3.6 V): …"
function badNote(G) {
  const g = G.g, all = g.bad.flat(), n = all.filter(b => b.length).length; if (!n) return '';
  const q = new Map(); for (const b of all) for (const o of b) { const l = o.lab.replace(/\s*\?$/, ''); q.set(l, (q.get(l) || 0) + 1); }
  const l = [...q].sort((a, b) => b[1] - a[1]).map(x => x[0]), at = g.x.map((x, k) => k).filter(k => g.bad[0][k].length), a = at[0], b = at[at.length - 1];
  const r = !G.list && g.fam.length === 1 && b - a === at.length - 1 && at.length < g.x.length ? t().rng(A.mathLab(g.p.o.lab), withU(sig(g.x[a] * G.sx.k, 4), G.sx.u), withU(sig(g.x[b] * G.sx.k, 4), G.sx.u)) : '';
  return t().bad(big(n), big(all.length), r, l.slice(0, 3).map(x => A.mathLab(x)).join('; ') + (l.length > 3 ? t().more(l.length - 3) : ''));
}
// two results with the same name: the place where each one is tells them apart
const outLab = (G, c) => c.o.lab + (c.o.where && G.ch.some(q => q !== c && q.o.lab === c.o.lab) ? ` (${c.o.where})` : '');
const title = (c, G) => A.mathLab(outLab(G, c)) + `<small>${A.esc(t().by)}${A.mathLab(G.g.p.o.lab)}</small>`;

// ---- the tab
function render(B, body, user, msg, now) {
  runId++;
  const D = collect(B), C = load(B, D), X = t(), e = A.esc, ic = A.icon, IC = A.IC, two = C.par.length > 1, prs = pairsOf(B).length > 0;
  const seg = (id, l, cur) => `<div class="seg sws" data-sg="${id}">${l.map(([v, n]) => `<button type="button" data-v="${v}" class="${String(v) === String(cur) ? 'on' : ''}" aria-pressed="${String(v) === String(cur)}">${e(n)}</button>`).join('')}</div>`;
  const parCard = (p, i) => {
    const o = p.o, fam = C.mode === 'comb' && i > 0, tag = C.mode === 'comb' && two ? `<span class="swtag">${e(fam ? X.fam : X.axis)}</span>` : '', cur = B.consts.get(o.id);
    const head = `<div class="swh"><div><b>${A.mathLab(o.lab)}</b>${tag}<small>${A.mathLab(o.where)} · ${A.mathLab(X.now(o.k === 'list' ? A.fixTxt(B, String(cur)) : valTxt(o, cur)))}</small></div><button type="button" class="ic" data-rm="${i}" aria-label="${e(X.rm)}: ${e(A.plainLab(o.lab))}">${ic(IC.close)}</button></div>`;
    let f;
    if (o.k === 'list') f = `<div class="swo" role="group" aria-label="${e(X.all)}">${opts(B, o).map((x, k) => { const on = !p.on || p.on.includes(k); return `<button type="button" class="btn${on ? ' pri' : ''}" data-op="${i},${k}" aria-pressed="${on}">${e(A.fixTxt(B, x))}</button>`; }).join('')}</div>`;
    else f = `<div class="swf"><label>${e(X.from)}<span><input class="inp" inputmode="decimal" autocomplete="off" enterkeyhint="done" data-f="${i},a"><i data-u="${i}"></i></span></label><label>${e(X.to)}<span><input class="inp" inputmode="decimal" autocomplete="off" enterkeyhint="done" data-f="${i},b"><i data-u="${i}"></i></span></label><label>${e(fam ? X.cur : X.pts)}<span><input class="inp" inputmode="numeric" autocomplete="off" enterkeyhint="done" data-f="${i},${fam ? 'm' : 'k'}"></span></label></div>${seg('log,' + i, [[false, X.lin], [true, X.log]], !!p.log)}`;
    return `<div class="swp">${head}${f}${fam ? `<button type="button" class="btn swx" data-x="${i}">${e(X.toX)}</button>` : ''}</div>`;
  };
  body.innerHTML = `<div class="note loose">${e(X.intro)}</div>
  <div class="sec"><div class="sh">${e(X.par)}</div>${C.par.map(parCard).join('') || `<div class="note">${e(X.none)}</div>`}<div class="swb"><button type="button" class="btn${C.par.length ? '' : ' pri'}" data-a="par">${e(X.addP)}</button></div></div>
  <div class="sec"><div class="sh">${e(X.out)}</div>${C.out.map((o, i) => `<div class="it"><div class="lb">${A.mathLab(o.lab)}<small>${A.mathLab(o.where)}</small></div><div class="vv"><span class="v">${A.mathLab(valTxt(o, B.v(o.id)))}</span></div><button type="button" class="ic" data-ro="${i}" aria-label="${e(X.rm)}: ${e(A.plainLab(o.lab))}">${ic(IC.close)}</button></div>`).join('') || `<div class="note">${e(X.noneO)}</div>`}<div class="swb"><button type="button" class="btn" data-a="out">${e(X.addO)}</button></div></div>
  ${C.par.some(p => p.o.k !== 'list') ? `<div class="swl">${e(X.lim)}</div>` + seg('lv', X.lv.map((n, i) => [i, n]), C.lv) + `<div class="note loose swn">${e(X.limH(big(lvl(C).k), lvl(C).m, lvl(C).c, C.lv))}</div>` + (C.lv === 3 ? `<div class="swm"><label for="swmem">${e(X.mem)} <b></b></label><div><button type="button" class="btn" data-mm="-10" aria-label="−10 MB">−</button><input type="range" id="swmem" min="10" max="${memMax()}" step="10" value="${memOf(C)}"><button type="button" class="btn" data-mm="10" aria-label="+10 MB">+</button></div><p></p></div>` : '') : ''}
  ${C.par.length && CORES ? `<div class="swl">${e(X.fast)}</div>` + seg('fast', [[false, X.off], [true, X.on]], isFast()) + `<div class="note loose swn">${e(X.fastH(CORES))}</div>` : ''}
  ${two ? seg('mode', [['comb', X.comb], ['one', X.one]], C.mode) + `<div class="note loose swn">${e(C.mode === 'one' ? X.oneH : X.combH)}</div>` : ''}
  ${prs ? `<div class="swl">${e(X.comp)}</div>` + seg('redo', [[false, X.fix], [true, X.redo]], C.redo) + `<div class="note loose swn">${e(C.redo ? X.redoH : X.fixH)}</div>` + (C.redo ? `<div class="swl">${e(X.ser)}</div>` + seg('ser', [['', X.ideal], ['E24', 'E24'], ['E12', 'E12']], C.ser) : '') : ''}
  <div id="swmsg" class="note loose" role="status" hidden></div><div id="swst" class="note loose" role="status" hidden></div><div id="swres"></div>`;
  const again = () => { save(B, C); const y = window.scrollY; render(B, body, true); window.scrollTo(0, y); };
  const go = () => { save(B, C); memo(); arm(B, C, body); };
  const memo = () => {
    const d = body.querySelector('.swm'); if (!d) return; const q = need(B, C), m = memOf(C), s = v => v < 1 ? '< 1' : big(Math.round(v));
    d.querySelector('b').textContent = big(m) + ' MB'; d.querySelector('p').textContent = X.memU(s(q.mb * q.f), big(m)) + (fewer(q.k, q.f) < q.k ? X.memT(big(q.k), big(fewer(q.k, q.f))) : '') + ' ' + X.memN;
  };
  const mr = body.querySelector('#swmem');
  if (mr) { mr.oninput = () => { C.mem = +mr.value; memo(); }; mr.onchange = () => { C.mem = +mr.value; go(); }; body.querySelectorAll('[data-mm]').forEach(b => b.onclick = () => { mr.value = +mr.value + +b.dataset.mm; mr.onchange(); }); memo(); }
  // the two ends of a range share the submultiple that suits the larger one
  const show = i => { const p = C.par[i], s = scale(p.o, [p.a, p.b]); body.querySelectorAll(`[data-u="${i}"]`).forEach(x => x.textContent = s.u); body.querySelectorAll(`[data-f^="${i},"]`).forEach(x => { const f = x.dataset.f.split(',')[1]; x.value = f === 'a' || f === 'b' ? A.NUM.show(sig(p[f] * s.k, 6)) : p[f]; }); };
  const read = (p, raw) => {
    const s = scale(p.o, [p.a, p.b]), q = A.NUM.parse(raw, { unit: p.o.pct ? '' : s.u, pct: !!p.o.pct }); if (q.empty) return { err: X.empty }; if (q.err) return q;
    const si = A.NUM.siOf(p.o.u), k = p.o.pct ? 1 : q.abs && si ? 10 ** -si.exp : 1 / s.k, v = +(q.v * k).toPrecision(12), no = A.NUM.outside(v, p.o.r, '', p.o.pct); return no ? { err: no } : { v };
  };
  body.querySelectorAll('[data-f]').forEach(el => {
    const [i, f] = el.dataset.f.split(','), p = C.par[i], end = f === 'a' || f === 'b';
    if (end) el.numPreview = raw => { if (!String(raw).trim()) return null; const q = read(p, raw); return q.err ? { t: q.err, bad: 1 } : { t: '= ' + valTxt(p.o, q.v) }; };
    el.onfocus = () => el.select(); el.onkeydown = ev => { if (ev.key === 'Enter') { ev.preventDefault(); el.blur(); } };
    let was = ''; el.addEventListener('focus', () => { was = el.value; });
    // the charts on the screen no longer match what is being typed
    el.addEventListener('input', () => { if (body.querySelector('#swres').firstChild && !body.querySelector('.swwait')) arm(B, C, body); });
    el.onblur = () => {
      if (el.value === was) return;
      if (end) {
        const q = read(p, el.value), o = p[f === 'a' ? 'b' : 'a'], bad = q.err || (q.v === o ? X.same : p.log && !(q.v > 0) ? X.logPos : '');
        if (bad) { A.NUM.notice(bad); show(i); return; } p[f] = q.v;
      } else { const n = Math.round(+String(el.value).replace(',', '.')), [a, b] = f === 'm' ? [1, lvl(C).m] : [2, lvl(C).k]; if (!num(n) || n < a || n > b) { A.NUM.notice(X.int + ' ' + A.NUM.t.btw(a, b) + '.'); show(i); return; } p[f] = n; }
      show(i); go();
    };
  });
  C.par.forEach((p, i) => { if (p.o.k !== 'list') show(i); });
  body.querySelectorAll('[data-sg] button').forEach(b => b.onclick = () => {
    const [k, i] = b.parentNode.dataset.sg.split(','), v = b.dataset.v;
    if (k === 'fast') { A.LS.set('sweepfast', v === 'true'); noFast = false; }
    else if (k === 'log') { const p = C.par[i]; if (v === 'true' && !(p.a > 0 && p.b > 0)) { A.NUM.notice(X.logPos); return; } p.log = v === 'true'; } else if (k === 'redo') C.redo = v === 'true'; else if (k === 'lv') { C.lv = +v; fit(C); } else C[k] = v;
    again();
  });
  body.querySelectorAll('[data-rm]').forEach(b => b.onclick = () => { C.par.splice(+b.dataset.rm, 1); again(); });
  body.querySelectorAll('[data-ro]').forEach(b => b.onclick = () => { C.out.splice(+b.dataset.ro, 1); again(); });
  body.querySelectorAll('[data-x]').forEach(b => b.onclick = () => { C.par.unshift(...C.par.splice(+b.dataset.x, 1)); again(); });
  body.querySelectorAll('[data-op]').forEach(b => b.onclick = () => {
    const [i, k] = b.dataset.op.split(',').map(Number), p = C.par[i], n = opts(B, p.o).length, on = new Set(p.on || Array.from({ length: n }, (_, j) => j));
    on.has(k) ? on.delete(k) : on.add(k); if (!on.size) { A.NUM.notice(X.opt); return; } p.on = on.size === n ? null : [...on].sort((a, b) => a - b); again();
  });
  const pick = k => picker(B, D, k, k === 'par' ? C.par.map(p => p.o) : C.out, (o, on) => {
    if (k === 'par') { if (on) { const p = { ...fresh(B, o), o }, w = C.par.slice(1).reduce((n, q) => n * (q.o.k === 'list' ? points(B, q).length : q.m), 1); p.m = Math.max(2, Math.min(4, Math.floor(lvl(C).c / 2 / w))); C.par.push(p); } else C.par = C.par.filter(p => p.o !== o); } else if (on) C.out.push(o); else C.out = C.out.filter(x => x !== o);
    save(B, C); clearTimeout(pick.h); pick.h = setTimeout(() => { if (body.isConnected && body.querySelector('#swres')) render(B, body, true); }, 60);
  });
  body.querySelectorAll('[data-a]').forEach(b => b.onclick = () => pick(b.dataset.a));
  // a sweep that brought the page down would do it again at every start: it waits for the button
  // unless another one had worked before: then that one comes back
  if (!user && dead === B.id && plan(B, C)) { if (!goBack(B, C, body, X.backD)) hold(B, C, body, X.died); return; }
  // the notice stays (the page may draw the tab again by itself) until something is changed here
  if (msg) note = { id: B.id, L: A.lang(), txt: msg.txt, cfg: msg.cfg }; else if (user || (note && (note.id !== B.id || note.L !== A.lang()))) note = null;
  if (note) { const m = body.querySelector('#swmsg'), f = note.cfg; m.hidden = false; m.innerHTML = '<span></span><button type="button" class="btn"></button>'; m.firstChild.textContent = note.txt; m.lastChild.textContent = X.retry; m.lastChild.onclick = () => { A.LS.set(key(B), f); render(B, body, true, null, true); }; }
  now || (msg && msg.now) ? run(B, C, body) : arm(B, C, body);
}
// the sweep did not work out: the last one that did takes its place
function goBack(B, C, body, txt, now) {
  const o = before(B, C); if (!o) return false;
  const cfg = pack(C); dead = null; A.LS.set(key(B), o); ended(B);
  const R = plan(B, load(B, collect(B))); render(B, body, true, { txt: txt(big(R ? R.n : 0)), cfg, now }); return true;
}
const plainKey = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
function picker(B, D, k, sel, set) {
  const X = t(), e = A.esc, on = new Set(sel), S = k === 'par' ? D.I : D.O, val = o => o.k === 'list' ? A.fixTxt(B, String(B.consts.get(o.id))) : valTxt(o, k === 'par' ? B.consts.get(o.id) : B.v(o.id));
  // the big calculators have thousands of results: a group writes its rows only when it opens
  const G = D.groups.map(g => ({ t: [g.tab, g.sec].filter(Boolean).join(' · '), it: g.it.filter(o => S.has(o.id)) })).filter(g => g.it.length), few = G.reduce((n, g) => n + g.it.length, 0) <= 60;
  G.forEach((g, i) => { g.open = few || (i < 2 && g.it.length < 40) || g.it.some(o => on.has(o)); });
  const row = (g, o) => `<button type="button" class="mi pk" data-i="${G.indexOf(g)},${g.it.indexOf(o)}" aria-pressed="${on.has(o)}"><span>${A.mathLab(o.lab)}<small>${A.mathLab(val(o))}</small></span><span class="chk">${on.has(o) ? '✓' : ''}</span></button>`;
  A.openSheet(`<div class="pkt"><h4>${e(k === 'par' ? X.pickP : X.pickO)}</h4><button type="button" class="btn pri" data-ok>${e(X.done)}</button></div><div class="search pks">${A.icon(A.IC.search)}<input type="search" placeholder="${e(X.find)}" aria-label="${e(X.find)}" autocomplete="off"></div><div class="pkl"></div>`, s => {
    const box = s.querySelector('.pkl'); let q = [];
    const draw = () => {
      const h = G.map((g, i) => { const l = q.length ? g.it.filter(o => q.every(w => plainKey(A.plainLab(o.lab) + ' ' + g.t).includes(w))) : g.it; if (!l.length) return ''; const op = q.length > 0 || g.open, n = g.it.filter(o => on.has(o)).length; return `<button type="button" class="pkh${op ? '' : ' shut'}" data-g="${i}" aria-expanded="${op}"><span>${A.mathLab(g.t)}</span><em>${n ? '✓ ' + n + ' / ' : ''}${l.length}</em><i class="chev">${A.icon(A.IC.chev)}</i></button>${op ? l.map(o => row(g, o)).join('') : ''}`; }).join('');
      box.innerHTML = h || `<div class="note">${e(X.nofind)}</div>`;
    };
    draw();
    box.onclick = ev => {
      const h = ev.target.closest('[data-g]'), b = ev.target.closest('.pk');
      if (h) { if (!q.length) { const g = G[+h.dataset.g]; g.open = !g.open; draw(); } return; } if (!b) return;
      const [i, j] = b.dataset.i.split(',').map(Number), o = G[i].it[j], v = !on.has(o); v ? on.add(o) : on.delete(o); b.setAttribute('aria-pressed', v); b.querySelector('.chk').textContent = v ? '✓' : ''; set(o, v);
    };
    s.querySelector('[data-ok]').onclick = () => A.closeSheet();
    s.querySelector('.pks input').oninput = ev => { const w = plainKey(ev.target.value.trim()); q = w.length > 1 ? w.split(/\s+/) : []; draw(); };
  });
}
const RUN = 'sweep_run', ended = B => { if (A.LS.get(RUN, null) === B.id) A.LS.set(RUN, null); };
// what to remember in a slow sweep: the phone's own setting (Android) and the cores of the app
let phOk = false; const phone = () => { try { const [m, v] = AndroidApp.perfInfo().split('|'); return v === '1' || phOk && v !== '0' ? null : { sam: m === 'samsung' }; } catch (e) { return null; } };
function remind(s, cores, draw) {
  const X = t(), P = phone(), go = f => () => { f(); remind(s, cores, draw); }, b = [];
  if (P) b.push([X.phOpen, () => AndroidApp.openPerf()], [X.phOk, go(() => { phOk = true; })]);
  if (cores()) b.push([X.turnOn, go(cores(true))]);
  draw(!b.length ? '' : P ? (P.sam ? s ? X.phSE(s) : X.phS : s ? X.poSE(s) : X.poS) + (P.sam ? '\n' + X.phH : '') : s ? X.slowE(s) : X.slow, b);
}
const btns = (el, b) => b.forEach(([l, f], i) => { const x = document.createElement('button'); x.type = 'button'; x.className = 'btn' + (i ? '' : ' pri'); x.textContent = l; x.onclick = f; el.append(x); });
function say(body, txt, btn, fn) { const st = body.querySelector('#swst'); st.hidden = false; st.innerHTML = `<span></span><button type="button" class="btn">${A.esc(btn)}</button>`; st.firstChild.textContent = txt; st.lastChild.onclick = fn; return st; }
function hold(B, C, body, txt) {
  runId++; if (disarm) disarm(); loading(null); body.querySelector('#swres').innerHTML = ''; A.calc().charts = []; const st = say(body, txt, t().go, () => run(B, C, body)), o = before(B, C);
  if (o) { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn'; b.textContent = t().prev; b.onclick = () => { A.LS.set(key(B), o); ended(B); render(B, body, true, null, true); }; st.appendChild(b); }
}
// ---- the screen shown while the sweep is calculated: how much is done, how long it still takes and the button to stop
let stopNow = null;
function loading(stop, ttl) {
  const old = document.getElementById('swload'); if (old) old.remove(); stopNow = stop; if (!stop) return null;
  const X = t(), d = document.createElement('div'); ttl = ttl || X.ld; d.id = 'swload'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-label', ttl);
  d.innerHTML = `<div class="swlb"><i class="swsp"></i><b>${A.esc(ttl)}</b><div class="swpb" role="progressbar" aria-valuemin="0" aria-valuemax="100"><i></i></div><div class="swpt"><strong></strong><span></span></div><div class="swrm" role="status"></div><button type="button" class="btn">${A.esc(X.stop)}</button></div>`;
  d.lastChild.lastChild.onclick = () => stop(); document.body.appendChild(d);
  return { tip(txt, b) { const r = d.querySelector('.swrm'); r.innerHTML = ''; if (!txt) return; for (const l of txt.split('\n')) { const p = document.createElement('p'); p.textContent = l; r.append(p); } btns(r, b); }, set(f, txt) { const p = Math.floor(100 * f); d.querySelector('.swpb').setAttribute('aria-valuenow', p); d.querySelector('.swpb i').style.width = 100 * f + '%'; d.querySelector('strong').textContent = p + '%'; d.querySelector('.swpt span').textContent = txt; } };
}
// ---- enhanced processing: a copy of the calculator in each core, and each one calculates some of the points
const SLOW = 3000, CORES = typeof Worker === 'undefined' || typeof Blob === 'undefined' ? 0 : Math.max(2, Math.min(8, (navigator.hardwareConcurrency || 4) - 1));
let noFast = false; const isFast = () => A.LS.get('sweepfast', false) === true, canFast = () => CORES > 0 && !noFast;
function turnOn(body) { A.LS.set('sweepfast', true); body.querySelectorAll('[data-sg="fast"] button').forEach(x => { const on = x.dataset.v === 'true'; x.classList.toggle('on', on); x.setAttribute('aria-pressed', on); }); }
// runs inside each core, from its text: it only sees XL, num, settle and evalAt
function core() {
  let B, S, seen;
  self.onmessage = ev => {
    const d = ev.data;
    if (d.meta) {
      B = new XL.Book(d.meta, (0, eval)('(' + d.mk + ')'), d.order, d.cached); for (const t of B.growTables()) { const w = d.grow.find(x => x[0] === t.s && x[1] === t.L); if (w) B.setRows(t, w[2]); }
      B.consts = new Map(d.consts); B.calc(); S = d.spec; seen = new Map(); self.postMessage({ ready: 1 }); return;
    }
    const [a, b] = d.job, O = S.outs.length, y = new Float64Array((b - a) * O), at = new Uint32Array(b - a), add = [], odd = [];
    for (let k = a; k < b; k++) {
      let z = S.G.length - 1; while (S.G[z].at > k) z--; const g = S.G[z], i = (k - g.at) % g.x.length, j = (k - g.at - i) / g.x.length;
      evalAt(B, [[g.p, g.x[i]], ...g.fam[j]], S.outs, S.prs, S.ser, () => {
        const l = S.chk.map(o => { const v = B.v(o.id); return o.txt ? (typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean' ? v : null) : num(v) && v > 1 + 1e-9; }), s = JSON.stringify(l);
        if (!seen.has(s)) { seen.set(s, seen.size); add.push(l); } at[k - a] = seen.get(s);
      }).forEach((v, n) => { const p = (k - a) * O + n; if (typeof v === 'number') y[p] = v; else { y[p] = NaN; if (v !== null) odd.push([p, v]); } });
    }
    self.postMessage({ job: d.job, y, at, add, odd }, [y.buffer, at.buffer]);
  };
}
function team(B, R, todo, step, end, back) {
  const src = A.srcOf(B), spec = R.spec(), O = spec.outs.length, url = URL.createObjectURL(new Blob(["'use strict';const XLCORE=" + XLCORE + ';XLCORE(self);const XL=self.XL,A={ESER:' + JSON.stringify(A.ESER) + '},num=' + num + ';' + settle + evalAt + '(' + core + ')();'], { type: 'text/javascript' }));
  const Q = todo.map(x => x.slice()), W = [], total = Q.reduce((a, [x, y]) => a + y - x, 0); let size = 16, left = total, dead = false;
  const first = { meta: { ...B.meta, images: [] }, mk: String(src.mk), order: src.order, cached: src.cached, grow: B.growTables().map(x => [x.s, x.L, x.n]), consts: [...B.consts], spec };
  const stop = () => { dead = true; clearTimeout(h); W.forEach(w => w.terminate()); URL.revokeObjectURL(url); };
  const lost = () => { if (dead) return; stop(); back([...W.flatMap(w => w.on), ...Q].sort((a, b) => a[0] - b[0])); };
  const next = w => { if (!Q.length) return; const r = Q[0], n = Math.min(size, r[1] - r[0]), j = [r[0], r[0] + n]; r[0] += n; if (r[0] >= r[1]) Q.shift(); w.on.push(j); j.t = performance.now(); w.postMessage({ job: [j[0], j[1]] }); };
  const h = setTimeout(() => { if (!W.some(w => w.ok)) lost(); }, 15000);
  const n = Math.min(CORES, Math.max(1, Math.ceil(total / 32)));
  for (let i = 0; i < n; i++) {
    const w = new Worker(url); w.on = []; w.bad = []; W.push(w); w.onerror = ev => { ev.preventDefault && ev.preventDefault(); lost(); }; w.onmessageerror = lost;
    w.onmessage = ev => {
      if (dead) return; const d = ev.data; if (d.ready) { w.ok = true; next(w); next(w); return; }
      const [a, b] = d.job, j = w.on.shift(); for (const l of d.add) w.bad.push(R.badOf(l)); const odd = new Map(d.odd);
      for (let k = a; k < b; k++) { const y = new Array(O); for (let o = 0; o < O; o++) { const p = (k - a) * O + o, v = d.y[p]; y[o] = v === v ? v : odd.has(p) ? odd.get(p) : null; } R.put(k, y, w.bad[d.at[k - a]]); }
      // stretches of about a tenth of a second (each core has two waiting)
      const ms = (performance.now() - j.t) / 2; size = Math.max(8, Math.min(2000, Math.round((b - a) * Math.min(4, 100 / Math.max(1, ms))))); left -= b - a; next(w);
      step(b - a); if (!dead && !left) { stop(); end(); }
    };
    w.postMessage(first);
  }
  return { n, stop };
}
// Chrome and the Android app tell how much memory the page uses: it stops before the system closes the page
const full = () => { const m = performance.memory; return !!m && m.jsHeapSizeLimit > 0 && m.usedJSHeapSize > 0.85 * m.jsHeapSizeLimit; };
// nothing is calculated while the choices are being made: it waits for the page to be scrolled down to the charts
let disarm = null;
function arm(B, C, body) {
  runId++; loading(null); if (disarm) disarm();
  const box = body.querySelector('#swres'), st = body.querySelector('#swst'); A.calc().charts = []; st.hidden = true; st.innerHTML = '';
  if (!C.par.length || !C.out.length) { box.innerHTML = ''; return; }
  box.innerHTML = `<div class="swwait"><p>${A.esc(t().wait)}</p><button type="button" class="btn">${A.esc(t().go)}</button></div>`;
  let y0 = null;
  // the page puts its own position back after a redraw: only what moves after that is the user scrolling
  const h = setTimeout(() => { y0 = window.scrollY; }, 150);
  const fire = () => { const f = document.activeElement; if (f && body.contains(f) && f.matches('input')) f.blur(); if (body.isConnected && box.isConnected) run(B, C, body); };
  const on = () => {
    if (!box.isConnected) { off(); return; } if (y0 === null) return; if (A.sheetOpen()) { y0 = window.scrollY; return; }
    y0 = Math.min(y0, window.scrollY); if (window.scrollY - y0 > 20 && box.getBoundingClientRect().top < 0.6 * window.innerHeight) fire();
  };
  const off = () => { clearTimeout(h); window.removeEventListener('scroll', on); if (disarm === off) disarm = null; };
  disarm = off; window.addEventListener('scroll', on, { passive: true }); box.querySelector('button').onclick = fire;
}
function run(B, C, body) {
  if (disarm) disarm(); const wt = body.querySelector('.swwait'); if (wt) wt.querySelector('button').disabled = true;
  const id = ++runId, st = body.querySelector('#swst'); loading(null); let R, box = null, t1 = performance.now();
  const fail = () => { if (id !== runId) return; runId++; R = null; loading(null); body.querySelector('#swres').innerHTML = ''; A.calc().charts = []; B.calc(); ended(B); if (!goBack(B, C, body, t().back, true)) hold(B, C, body, t().noMem); };
  try { R = plan(B, C); } catch (e) { fail(); return; }
  if (!R) { st.hidden = true; body.querySelector('#swres').innerHTML = ''; A.calc().charts = []; ended(B); return; }
  if (dead === B.id) dead = null; A.LS.set(RUN, B.id); st.hidden = true; st.innerHTML = '';
  const away = () => !body.isConnected || !st.isConnected;
  const end = () => {
    if (id !== runId) return; if (away()) { loading(null); ended(B); return; }
    try { paint(B, C, R, body); } catch (e) { fail(); return; }
    loading(null);
    // it only counts as good after the charts are on the screen for a while
    setTimeout(() => { if (id !== runId) return; if (full()) { fail(); return; } if (!away()) A.LS.set(okKey(B), pack(C)); ended(B); }, C.lv ? 1500 : 400);
  };
  // the points still to calculate, in stretches: this page takes them, or the other cores when the enhanced processing is on
  let q = [[0, R.main]], done = 0, pool = null, tip = false;
  const show = el => {
    if (!box && (done < R.n ? el > 250 : R.n > 20000)) box = loading(() => { if (pool) pool.stop(); ended(B); hold(B, C, body, t().stopped); });
    if (box) box.set(done / R.n, t().ldP(big(done), big(R.n)) + (pool ? ' · ' + t().cores(pool.n) : '') + (el > 1500 && done < R.n ? ' · ' + t().ldT(Math.max(1, Math.ceil((performance.now() - t2) * (R.n - done) / Math.max(1, done - d2) / 1000))) : ''));
    if (box && !tip && el > SLOW) { tip = true; remind(0, on => on ? () => { turnOn(body); if (id === runId && !pool) share(); } : !pool && canFast() && !isFast(), box.tip); }
  };
  let t2 = t1, d2 = 0;   // the time left follows the pace since the way of calculating changed
  const gone = () => { if (id === runId && !away()) return false; if (pool) { pool.stop(); pool = null; } if (id === runId) { loading(null); ended(B); } return true; };
  const last = () => {
    try { for (let k = R.main; k < R.n; k++) R.job(k); } catch (e) { fail(); return; } finally { B.calc(); }
    done = R.n; const el = performance.now() - t1; show(el); const fin = () => { end(); if (id === runId && !away() && el > SLOW) remind(big(Math.round(el / 1000)), on => on ? () => turnOn(body) : canFast() && !isFast(), (txt, b) => { st.hidden = !txt; st.innerHTML = ''; if (txt) { const p = document.createElement('span'); p.textContent = txt.replace('\n', ' '); st.append(p); btns(st, b); } }); };
    if (box) { box.set(1, t().ldD); setTimeout(fin, 60); } else fin();   // the time for the screen to show the message
  };
  const step = () => {
    if (pool || gone()) return;
    const t0 = performance.now(); try { while (q.length && performance.now() - t0 < 40) { R.job(q[0][0]++); done++; if (q[0][0] >= q[0][1]) q.shift(); } if (full()) throw new RangeError('memory'); } catch (e) { fail(); return; } finally { B.calc(); }
    if (!q.length) { last(); return; }
    show(performance.now() - t1); setTimeout(step, 0);
  };
  const share = () => {
    t2 = performance.now(); d2 = done;
    const back = rest => { pool = null; if (gone()) return; noFast = true; q = rest; t2 = performance.now(); d2 = done; A.toast(t().noFast); step(); };
    try {
      pool = team(B, R, q, n => { if (gone()) return; done += n; if (full()) { pool.stop(); pool = null; fail(); return; } show(performance.now() - t1); }, () => { pool = null; if (!gone()) last(); }, back);
    } catch (e) { const r = q; pool = null; back(r); }
  };
  // a short sweep ends before the other cores are ready: they only come in when there is work left
  if (isFast() && canFast()) { const t0 = performance.now(); try { while (q.length && performance.now() - t0 < 60) { R.job(q[0][0]++); done++; if (q[0][0] >= q[0][1]) q.shift(); } } catch (e) { fail(); return; } finally { B.calc(); } if (q.length) { share(); return; } }
  step();
}
// a chart takes memory only while it is near the screen: dozens of them at once bring a phone down
function lazy(el, data) {
  let ch = null, near = false;
  const w = { draw() { if (!near) return; if (ch) ch.draw(); else { ch = new XChart.Chart(el, null, {}); ch.setData(data); el.style.minHeight = ''; } }, free() { if (ch) ch.cv.width = ch.cv.height = 0; } };
  el.style.minHeight = '250px';
  new IntersectionObserver(es => { const n = es[es.length - 1].isIntersecting; if (n === near) return; near = n; if (n) w.draw(); else w.free(); }, { rootMargin: '900px 0px' }).observe(el);
  return w;
}
function paint(B, C, R, body) {
  const X = t(), e = A.esc, res = body.querySelector('#swres'), GG = charts(B, C, R), chev = `<i class="chev">${A.icon(A.IC.chev)}</i>`, coll = A.collSet(), cl = k => coll.has(k) ? ' coll' : '';
  const y = window.scrollY;
  res.innerHTML = GG.map((G, a) => (manyNote(G) ? `<div class="note loose">${A.mathLab(manyNote(G))}</div>` : '') + (badNote(G) ? `<div class="note loose swbad">${badNote(G)}</div>` : '') + G.ch.map((c, b) => { const ck = `sw_${c.o.id}_${G.g.p.n}`; return `<div class="sec cl${cl(ck)}" data-ck="${e(ck)}"><div class="sh"><span>${title(c, G)}</span>${chev}</div>${c.data && famNote(G, c) ? `<div class="note swn">${A.mathLab(famNote(G, c))}</div>` : ''}${c.data ? `<div class="chart"><div class="cb" data-c="${a},${b}"></div></div>` : ''}${conHtml(concl(B, C, G, c))}${c.notes.map(n => `<div class="note">${e(n)}</div>`).join('')}</div>`; }).join('')).join('')
    + `<div class="sec swexp"><div class="sh">${e(X.exp)}</div><div class="note">${e(X.expH)}</div><div class="swb"><button type="button" class="btn pri" data-ex="xls">${A.icon(A.IC.grid)}${e(X.xls)}</button><button type="button" class="btn" data-ex="pdf">${A.icon(A.IC.doc)}${e(X.pdf)}</button></div></div>`;
  const calc = A.calc(); calc.charts = [];
  res.querySelectorAll('[data-c]').forEach(el => { const [a, b] = el.dataset.c.split(',').map(Number); calc.charts.push({ el, ch: lazy(el, GG[a].ch[b].data), sweep: true }); });
  res.querySelectorAll('.cl[data-ck] > .sh').forEach(h => h.onclick = () => A.toggleColl(h.parentNode));
  res.querySelector('[data-ex="xls"]').onclick = () => toExcel(B, C, R, GG);
  res.querySelector('[data-ex="pdf"]').onclick = () => { A.toast(X.pdfing); setTimeout(() => A.printSweep(B, X.tab, sheets(B, C, R)), 60); };
  window.scrollTo(0, y);
}
// ---- the report: the same charts and a table with up to 21 rows
function report(B) {
  const C = load(B, collect(B)); let R = plan(B, C); if (!R) return '';
  try {
    // about 4 s at most: a heavy sweep goes to the report with fewer points
    const t0 = performance.now(), n = Math.min(4, R.n); for (let i = 0; i < n; i++) R.job(i);
    const f = 4000 / ((performance.now() - t0) / n * R.n || 1); if (f < 1) R = plan(B, C, f);
    R.all();
  } finally { B.calc(); }
  return sheets(B, C, R);
}
// on paper and in Excel there is no chart to touch
const still = n => n.replace(/; (toque no gráfico|touch the chart)[^.]*/, '');
// what was varied, one line for each parameter
function setup(B, G) {
  const g = G.g, X = t(), line = (p, l) => ({ lab: p.o.lab, txt: p.o.k === 'list' ? l.map(v => A.fixTxt(B, v)).join(', ') : l.length < 2 ? X.set0(valTxt(p.o, l[0])) : (s => X.set(withU(sig(l[0] * s.k, 4), s.u), withU(sig(l[l.length - 1] * s.k, 4), s.u), l.length, p.log))(scale(p.o, [l[0], l[l.length - 1]])) });
  return [line(g.p, g.x), ...g.fam[0].map(([q], k) => line(q, [...new Set(g.fam.map(f => f[k][1]))].sort((a, b) => q.o.k === 'list' ? 0 : q.a < q.b ? a - b : b - a)))];
}
// the pages of the PDF, always on the light theme
function sheets(B, C, R) {
  const root = document.documentElement, dk = root.classList.contains('dark'); if (dk) root.classList.remove('dark');
  try {
    const X = t(), e = A.esc;
    return `<p>${e(pairsOf(B).length ? X.comp + ': ' + (C.redo ? X.redoH : X.fixH) : '')}</p>` + charts(B, C, R).map(G => `<ul>${setup(B, G).map(x => `<li><b>${A.mathLab(x.lab)}</b>: ${e(x.txt)}</li>`).join('')}</ul>` + (manyNote(G) ? `<p>${A.mathLab(manyNote(G))}</p>` : '') + (badNote(G) ? `<p>${badNote(G)}</p>` : '') + G.ch.map(c => `<figure class="rch"><figcaption>${title(c, G)}${famNote(G, c) ? `<small>${A.mathLab(famNote(G, c))}</small>` : ''}</figcaption>${c.data ? img(c.data) : ''}${conHtml(concl(B, C, G, c))}${c.notes.map(n => `<p>${e(still(n))}</p>`).join('')}</figure>`).join('') + (G.g.fam.length > 16 ? `<p>${e(X.noTab)}</p>` : repTable(table(B, G, Math.max(1, Math.ceil((G.g.x.length - 1) / 20)))))).join('');
  } finally { if (dk) root.classList.add('dark'); }
}
// ---- Excel: a summary with the conclusions and every calculated point, in the units of the charts
function book(B, C, GG) {
  const X = t(), pl = A.plainLab, strip = h => { const d = document.createElement('div'); d.innerHTML = h; return d.textContent; }, S = [], it = A.nameOf(B), two = (l, v, s = 4) => S.push([{ v: l, s }, { v, s: 3 }]);
  S.push([{ v: it + ' — ' + X.tab, s: 2 }], [new Date().toLocaleString(A.lang() === 'pt' ? 'pt-BR' : 'en')]); if (pairsOf(B).length) two(X.comp, C.redo ? X.redoH : X.fixH);
  for (const G of GG) {
    S.push([], [{ v: X.par, s: 1 }, { v: '', s: 1 }]); setup(B, G).forEach(x => two(pl(x.lab), x.txt)); if (manyNote(G)) two('', pl(manyNote(G))); if (badNote(G)) two('', strip(badNote(G)));
    for (const c of G.ch) { S.push([], [{ v: pl(outLab(G, c)) + (c.sy.u ? ` (${c.sy.u})` : ''), s: 1 }, { v: X.con, s: 1 }]); concl(B, C, G, c).forEach(x => two(pl(x.lab), x.txt)); c.notes.forEach(n => two('', still(n))); }
  }
  const out = [{ name: X.sum, plain: true, widths: [44, 110], n: S.length, row: i => S[i] }];
  for (const G of GG) {
    const g = G.g, multi = g.fam[0].length > 0, F = multi ? g.fam[0].map(([q], k) => { const s = q.o.k === 'list' ? null : scale(q.o, g.fam.map(f => f[k][1])); return [pl(q.o.lab) + (s && s.u ? ` (${s.u})` : ''), g.fam.map(f => s ? sig(f[k][1] * s.k, 12) : A.fixTxt(B, f[k][1]))]; }) : [], solo = F.length === 1, head = solo ? 2 : multi ? F.length + 2 : 1;
    const val = (v, k) => num(v) ? sig(v * k, 12) : typeof v === 'boolean' ? v ? X.yes : X.no : v === null || v === undefined || typeof v === 'object' ? null : A.fixTxt(B, v), per = Math.max(1, Math.floor(16383 / g.fam.length));
    for (let a = 0; a < G.ch.length; a += per) {
      const ch = G.ch.slice(a, a + per), tt = ch.map(c => pl(outLab(G, c)) + (c.sy.u ? ` (${c.sy.u})` : ''));
      out.push({ name: (GG.length > 1 || G.ch.length > per ? '' : X.data + ' - ') + pl(g.p.o.lab).split(' — ')[0], head, widths: [26, 20], n: head + g.x.length, row: i => {
        if (!multi && !i) return [G.xt, ...tt]; if (multi && !i) return [X.res, ...tt.flatMap(h => g.fam.map(() => h))]; if (i < head - 1) return [F[i - 1][0], ...ch.flatMap(() => F[i - 1][1])]; if (i === head - 1) return [G.xt, ...ch.flatMap(() => g.fam.map(f => (solo ? F[0][0].replace(/ \([^()]*\)$/, '') + ': ' : '') + curveName(B, f)))];
        const k = i - head; return [G.list ? A.fixTxt(B, g.x[k]) : sig(g.x[k] * G.sx.k, 12), ...ch.flatMap(c => g.fam.map((_, j) => val(g.y[j][k][c.i], c.sy.k)))];
      } });
    }
  }
  return out;
}
async function toExcel(B, C, R, GG) {
  const X = t(); let on = true; const box = loading(() => { on = false; loading(null); }, X.mk); box.set(0, X.mkP);
  const d = new Date(), p2 = n => String(n).padStart(2, '0'), name = `${A.nameOf(B)} - ${X.tab} ${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}.xlsx`.replace(/[\\/:*?"<>|]+/g, ' ').replace(/\s+/g, ' ');
  const close = () => { if (on) loading(null); on = false; };
  try {
    await new Promise(r => setTimeout(r, 30)); const f = await XLSXOUT.build(book(B, C, GG), p => { if (on) box.set(p, X.mkP); return on; }); if (!on) return;
    const send = async () => { const r = await XLSXOUT.give(f, name, { ok: X.saved, no: X.noSave }); close(); if (r === 'tap') A.openSheet(`<h4>${A.esc(X.rdy)}</h4><button type="button" class="btn pri" data-sv>${A.icon(A.IC.cpd)}${A.esc(X.sv)}</button>`, s => { s.querySelector('[data-sv]').onclick = () => { send().catch(() => A.toast(X.noSave)); A.closeSheet(); }; }); };
    await send();
  } catch (e) { const was = on; close(); if (was) A.toast(X.noSave); }
}
// a page is not scrolled sideways: a wide table goes in slices of 5 columns, each with the first one
function repTable(T) {
  const n = T.H.length, out = []; for (let a = 1; a < n; a += 5) { const c = [0, ...Array.from({ length: Math.min(5, n - a) }, (_, i) => a + i)]; out.push(tableHtml({ H: c.map(i => T.H[i]), R: T.R.map(r => c.map(i => r[i])) })); } return out.join('');
}
function img(d) {
  const host = document.createElement('div'); host.style.cssText = 'position:fixed;left:-10000px;top:0;width:640px'; document.body.appendChild(host);
  try {
    const ch = new XChart.Chart(host, null, { height: 300 }); ch.setData(d); const N = d.series.filter(s => s.name), l = N.length > 257 ? `<span>${A.esc(t().noLeg(big(N.length - 1)))}</span>` : N.map(s => `<span><i style="background:#${s.color}"></i>${A.esc(s.name)}</span>`).join('');
    return `<img src="${ch.cv.toDataURL('image/png')}" alt="">${l ? `<div class="rleg">${l}</div>` : ''}`;
  } finally { host.remove(); }
}
return { img, team, need, init(a) { A = a; dead = A.LS.get(RUN, null); }, render, report, collect, load, plan, charts, concl, book, table, evalAt, pairsOf, fresh, name: L => TX[L].tab, virt, cancel: () => { if (!stopNow) return false; stopNow(); return true; } };
})();
