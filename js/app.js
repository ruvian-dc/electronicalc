/* app.js — navegação, renderização das abas como formulário de celular, entradas, gráficos e derivações */
'use strict';
(function () {
const $ = (s, el) => (el || document).querySelector(s);
const XL = window.XL, F = XL.F;
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const LS = {
  get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } if (KEEP.has(k) || k.startsWith('proj_')) try { window.AndroidApp.kvSet(k, JSON.stringify(v)); } catch (e) { } },
};
// preferences also kept by the Android app itself; restored if the WebView storage lost them
const KEEP = new Set(['theme', 'pal', 'tint', 'dfs', 'lang', 'grpClosed', 'catClosed', 'favShut', 'fav', 'qHist', 'pnp', 'norl', 'nosrc', 'projIds']);
try { if (window.AndroidApp && AndroidApp.kvGet) for (const k of KEEP) if (localStorage.getItem(k) === null) { const v = AndroidApp.kvGet(k); if (v) localStorage.setItem(k, v); } } catch (e) { }
// the named projects too (one entry per calculator, listed in projIds)
try { if (window.AndroidApp && AndroidApp.kvGet) for (const id of LS.get('projIds', [])) if (localStorage.getItem('proj_' + id) === null) { const v = AndroidApp.kvGet('proj_' + id); if (v) localStorage.setItem('proj_' + id, v); } } catch (e) { }

// ------------------------------------------------------------------ i18n
const STR = {
  pt: {
    saveFail: 'Não deu para guardar este valor: a memória do app está cheia.', expl: 'Explicação', guide: 'Qual calculadora usar?', guideSub: 'Responda e chegue na calculadora certa',
    gdBtn: 'Guiar o projeto', gdSub: 'Diga o que você quer e a calculadora é preenchida', gdFill: 'Preencher a calculadora', gdFillSub: 'Leva os valores deste projeto para a aba Principal',
    gdIntro: 'Responda às perguntas e confira se o pedido pode ser atendido. Depois toque em “Preencher a calculadora”, no topo, para ver o projeto pronto na aba Principal. Os resistores são ajustados até o valor escolhido concordar com o calculado, com os valores E12, E24 ou ideais que você escolher.',
    gdDone: 'Preenchida pelo guia', gdDoneSub: 'Toque para voltar aos valores de antes', gdBack: 'Valores de antes restaurados', gdGain: (a, b) => `Ganho pedido na carga: ${a}. Ganho total obtido: ${b}.`, gdGainF: v => `O campo “Ganho desejado” recebeu ${v} porque ali o ganho é sem carga, antes das perdas na fonte de sinal e na carga.`, gdBad: 'Confira os valores digitados nas perguntas',
    gdFar: 'O pedido não pode ser atendido por completo. Preencher mesmo assim com o projeto mais próximo?',
    app: 'ElectroniCalc', search: 'Buscar calculadora…', deriv: 'Derivação', derivs: 'Derivações', reset: 'Restaurar',
    resetQ: 'Restaurar todos os valores de entrada desta calculadora para os padrões da planilha?', grid: 'Planilha', form: 'Formulário',
    lang: 'Idioma', theme: 'Tema', light: 'Claro', dark: 'Escuro', auto: 'Automático', black: 'Preto', about: 'Sobre', accent: 'Cor do tema', tint: 'Onde aplicar a cor', tintAcc: 'Só destaques', tintAll: 'App inteiro',
    palN: { blue: 'Azul', indigo: 'Índigo', cyan: 'Ciano', teal: 'Petróleo', green: 'Verde', olive: 'Oliva', amber: 'Âmbar', orange: 'Laranja', brown: 'Marrom', red: 'Vinho', pink: 'Rosa', magenta: 'Magenta', purple: 'Roxo', gray: 'Grafite' },
    sgRecent: 'Buscas recentes', sgTry: 'Sugestões', sgMaybe: 'Talvez você procure', sgClear: 'Limpar buscas recentes',
    collFav: 'Favoritos',
    showAll: n => `Mostrar todas as ${n} linhas`, addPt: 'Adicionar ponto', rmPt: 'Remover último ponto', showLess: 'Mostrar menos', aux: n => `Dados auxiliares (${n} blocos)`,
    loading: 'Carregando…', nothing: 'Nada encontrado.', contents: 'Sumário', font: 'Tamanho do texto',
    repSave: 'Salvar relatório (PDF)', repOpen: 'Abrir relatório salvo', repName: 'Nome do projeto', repNotes: 'Observações (opcional)', repNotesH: 'Observações', repGo: 'Gerar PDF', repSaveHint: 'Na tela seguinte, escolha “Salvar como PDF” como impressora.', repPrinting: 'Preparando o relatório…', repTitle: 'Relatório de projeto', repCalc: 'Calculadora', repFile: 'Planilha', repDate: 'Data', repApp: 'Gerado por', repStatus: 'Situação do projeto', repOk: 'Sem avisos: todos os resultados foram calculados e os valores escolhidos estão próximos dos calculados.', repNos: 'Sem solução', repDev: p => `Escolhido ${p} do calculado`, repLegend: 'Valores com fundo amarelo são os escolhidos (entradas); os demais foram calculados a partir deles.', repReopen: 'Reabrir este projeto', repReopenTxt: 'No ElectroniCalc, abra o menu ⋮ de qualquer calculadora, toque em “Abrir relatório salvo” e escolha este PDF.', repLink: 'Abrir este projeto no ElectroniCalc', repBad: 'Este PDF não é um relatório do ElectroniCalc, ou foi regravado por outro programa e perdeu os dados do projeto.', repAsk: (n, c, d) => `Abrir o projeto “${n}” (${c}, salvo em ${d})?\n\nOs valores atuais desta calculadora serão substituídos pelos do relatório.`, repLoaded: 'Projeto aberto', repFilter: 'Filtro aplicado:', repPickIc: 'Abra um CI da lista para gerar o relatório dele', sheets: n => `${n} abas`, restored: 'Valores restaurados', invalid: 'Valor inválido', noEmpty: 'Este campo não pode ficar vazio', divZero: 'divisão por 0', undef: 'indefinido', devFar: p => `${p} do calculado`, useCalc: 'Usar este valor no campo “Escolha o valor real” abaixo', usedCalc: 'Valor calculado copiado para o campo abaixo', devBar: n => n > 1 ? `${n} valores escolhidos fora do calculado` : '1 valor escolhido fora do calculado', devMax: p => `até ${p} fora do calculado`, devTab: 'Há valores escolhidos fora do calculado nesta aba', errBar: n => n > 1 ? `${n} resultados indefinidos` : '1 resultado indefinido', errLast: l => `último campo alterado: ${l}`, errSee: 'tocar para ver', errTab: 'Há resultados indefinidos nesta aba', nosBar: n => n > 1 ? `${n} resultados sem solução` : '1 resultado sem solução', nosHint: 'Leia o ⓘ do campo ou a aba “Como usar” e mude os parâmetros conforme as dicas', nosTab: 'Há resultados sem solução nesta aba', lastTag: 'último alterado', recent: 'Recentes', chooseDoc: 'Escolha o documento',
    aboutTxt: 'Calculadoras geradas a partir das planilhas do Excel: as mesmas fórmulas, recalculadas no aparelho. Toque nos campos amarelos para editar. Aceita sufixos p, n, µ/u, m, k, M, G (ex.: 4,7k). Nos capacitores, indutores e resistores, toque na unidade (µF, mH, kΩ…) para trocar o submúltiplo em que o número é mostrado e digitado. As ferramentas rápidas, pinagens e tabelas de referência funcionam sem internet; toque num resultado para copiá-lo.',
    autoOpt: v => v ? 'Automático: ' + v : 'Automático (sugerido)', tipEdit: 'Campos amarelos são editáveis', pfxTip: 'Toque para trocar o submúltiplo',
    home: 'Início', favs: 'Favoritos', settings: 'Ajustes', more: 'Mais opções', open: 'Abrir', fav: 'Favoritar', unfav: 'Remover dos favoritos',
    favAdded: 'Adicionado aos favoritos', favRemoved: 'Removido dos favoritos', pinHome: 'Adicionar à tela inicial', pinNo: 'Disponível no app Android 8+',
    continue: 'Continuar', now: 'agora', minAgo: n => `há ${n} min`, hAgo: n => `há ${n} h`, dAgo: n => `há ${n} d`,
    noFav: 'Nenhum favorito ainda', favHint: 'Toque na ★ dentro de uma calculadora ou segure o ícone dela na tela inicial.', favHint2: 'Segure um ícone para mais opções.',
    noRec: 'Nada aberto ainda', clearHist: 'Limpar histórico', clearHistQ: 'Apagar o histórico de calculadoras e derivações abertas?',
    resetAll: 'Restaurar entradas de todas as calculadoras', resetAllQ: 'Restaurar todas as entradas de todas as calculadoras para os padrões das planilhas?',
    fontPrev: 'Tamanho do texto nas derivações: V = I·R', done: 'Feito', viewGrid: 'Ver como planilha', viewForm: 'Ver como formulário',
    keysReset: 'Destaques automáticos', pinKey: 'Fixar nos destaques', unpinKey: 'Remover dos destaques', keyAdded: 'Fixado nos destaques', keyRemoved: 'Removido dos destaques',
    copy: 'Copiar valor', copied: 'Copiado', keyHint: 'Toque num resultado para fixá-lo aqui', inputs: 'Entradas', results: 'Resultados',
    keysEdit: 'Editar destaques', keysClear: 'Remover todos os destaques', keysAuto: 'Restaurar destaques automáticos', keysEmpty: 'Nenhum destaque fixado.',
    keysCleared: 'Destaques removidos', goTo: 'Ir para o resultado', collapseAll: 'Recolher todas as seções', expandAll: 'Expandir todas as seções',
    series: 'Série dos valores comerciais', seriesSet: s => `Série ${s} aplicada`, step: 'Passo', tip: 'Dica',
  },
  en: {
    saveFail: 'This value could not be saved: the app storage is full.', expl: 'Explanation', guide: 'Which calculator should I use?', guideSub: 'Answer and get to the right calculator',
    gdBtn: 'Guide the design', gdSub: 'Say what you want and the calculator is filled in', gdFill: 'Fill in the calculator', gdFillSub: 'Takes the values of this design to the Main tab',
    gdIntro: 'Answer the questions and check whether the request can be met. Then tap “Fill in the calculator”, at the top, to see the finished design in the Main tab. The resistors are adjusted until the chosen value agrees with the calculated one, with the E12, E24 or ideal values you choose.',
    gdDone: 'Filled in by the guide', gdDoneSub: 'Tap to go back to the previous values', gdBack: 'Previous values restored', gdGain: (a, b) => `Gain requested at the load: ${a}. Total gain obtained: ${b}.`, gdGainF: v => `The “Desired gain” field received ${v} because there the gain is without a load, before the losses in the signal source and in the load.`, gdBad: 'Check the values typed in the questions',
    gdFar: 'The request cannot be fully met. Fill in anyway with the closest design?',
    app: 'ElectroniCalc', search: 'Search calculators…', deriv: 'Derivation', derivs: 'Derivations', reset: 'Reset',
    resetQ: 'Reset every input of this calculator to the spreadsheet defaults?', grid: 'Sheet', form: 'Form',
    lang: 'Language', theme: 'Theme', light: 'Light', dark: 'Dark', auto: 'Automatic', black: 'Black', about: 'About', accent: 'Theme colour', tint: 'Where to apply the colour', tintAcc: 'Accents only', tintAll: 'Whole app',
    palN: { blue: 'Blue', indigo: 'Indigo', cyan: 'Cyan', teal: 'Teal', green: 'Green', olive: 'Olive', amber: 'Amber', orange: 'Orange', brown: 'Brown', red: 'Wine', pink: 'Pink', magenta: 'Magenta', purple: 'Purple', gray: 'Graphite' },
    sgRecent: 'Recent searches', sgTry: 'Suggestions', sgMaybe: 'Maybe you mean', sgClear: 'Clear recent searches',
    collFav: 'Favourites',
    showAll: n => `Show all ${n} rows`, addPt: 'Add point', rmPt: 'Remove last point', showLess: 'Show less', aux: n => `Helper data (${n} blocks)`,
    loading: 'Loading…', nothing: 'Nothing found.', contents: 'Contents', font: 'Text size',
    repSave: 'Save report (PDF)', repOpen: 'Open saved report', repName: 'Project name', repNotes: 'Notes (optional)', repNotesH: 'Notes', repGo: 'Create PDF', repSaveHint: 'On the next screen, choose “Save as PDF” as the printer.', repPrinting: 'Preparing the report…', repTitle: 'Design report', repCalc: 'Calculator', repFile: 'Spreadsheet', repDate: 'Date', repApp: 'Made with', repStatus: 'Design status', repOk: 'No warnings: every result was calculated and the chosen values are close to the calculated ones.', repNos: 'No solution', repDev: p => `Chosen ${p} from calculated`, repLegend: 'Values on a yellow background are the chosen ones (inputs); the rest were calculated from them.', repReopen: 'Reopen this project', repReopenTxt: 'In ElectroniCalc, open the ⋮ menu of any calculator, tap “Open saved report” and pick this PDF.', repLink: 'Open this project in ElectroniCalc', repBad: 'This PDF is not an ElectroniCalc report, or another program re-saved it and the project data was lost.', repAsk: (n, c, d) => `Open the project “${n}” (${c}, saved on ${d})?\n\nThe current values of this calculator will be replaced by the report’s.`, repLoaded: 'Project opened', repFilter: 'Filter applied:', repPickIc: 'Open an IC from the list to make its report', sheets: n => `${n} tabs`, restored: 'Values reset', invalid: 'Invalid value', noEmpty: 'This field cannot be left empty', divZero: 'division by 0', undef: 'undefined', devFar: p => `${p} from calculated`, useCalc: 'Use this value in the “Choose the actual value” field below', usedCalc: 'Calculated value copied to the field below', devBar: n => n > 1 ? `${n} chosen values far from calculated` : '1 chosen value far from calculated', devMax: p => `up to ${p} off calculated`, devTab: 'This tab has chosen values far from calculated', errBar: n => n > 1 ? `${n} undefined results` : '1 undefined result', errLast: l => `last field changed: ${l}`, errSee: 'tap to see', errTab: 'This tab has undefined results', nosBar: n => n > 1 ? `${n} results with no solution` : '1 result with no solution', nosHint: 'Read the field’s ⓘ or the “How to use” tab and change the parameters as the tips say', nosTab: 'This tab has results with no solution', lastTag: 'last changed', recent: 'Recent', chooseDoc: 'Choose the document',
    aboutTxt: 'Calculators generated from the Excel workbooks: the same formulas, recalculated on the device. Tap the yellow fields to edit. Accepts the suffixes p, n, µ/u, m, k, M, G (e.g. 4.7k). On capacitors, inductors and resistors, tap the unit (µF, mH, kΩ…) to change the submultiple the number is shown and typed in. The quick tools, pinouts and reference tables work offline; tap a result to copy it.',
    autoOpt: v => v ? 'Automatic: ' + v : 'Automatic (suggested)', tipEdit: 'Yellow fields are editable', pfxTip: 'Tap to change the submultiple',
    home: 'Home', favs: 'Favorites', settings: 'Settings', more: 'More options', open: 'Open', fav: 'Add to favorites', unfav: 'Remove from favorites',
    favAdded: 'Added to favorites', favRemoved: 'Removed from favorites', pinHome: 'Add to home screen', pinNo: 'Available in the Android 8+ app',
    continue: 'Continue', now: 'now', minAgo: n => `${n} min ago`, hAgo: n => `${n} h ago`, dAgo: n => `${n} d ago`,
    noFav: 'No favorites yet', favHint: 'Tap the ★ inside a calculator, or long-press its icon on the home screen.', favHint2: 'Long-press an icon for more options.',
    noRec: 'Nothing opened yet', clearHist: 'Clear history', clearHistQ: 'Clear the history of opened calculators and derivations?',
    resetAll: 'Reset inputs of every calculator', resetAllQ: 'Reset every input of every calculator to the spreadsheet defaults?',
    fontPrev: 'Derivation text size: V = I·R', done: 'Done', viewGrid: 'View as sheet', viewForm: 'View as form',
    keysReset: 'Automatic highlights', pinKey: 'Pin to highlights', unpinKey: 'Remove from highlights', keyAdded: 'Pinned to highlights', keyRemoved: 'Removed from highlights',
    copy: 'Copy value', copied: 'Copied', keyHint: 'Tap a result to pin it here', inputs: 'Inputs', results: 'Results',
    keysEdit: 'Edit highlights', keysClear: 'Remove all highlights', keysAuto: 'Restore automatic highlights', keysEmpty: 'No highlights pinned.',
    keysCleared: 'Highlights removed', goTo: 'Go to result', collapseAll: 'Collapse all sections', expandAll: 'Expand all sections',
    series: 'Commercial value series', seriesSet: s => `${s} series applied`, step: 'Step', tip: 'Tip',
  },
};
// quick tools (tools.js): their categories and items join the catalogue; the spreadsheets keep their own categories
const TL = window.TOOLS || null;
const SHEET_CATS = Object.keys(window.CATALOG.cats);
if (TL) { Object.assign(window.CATALOG.cats, TL.CATS); window.CATALOG.items.push(...TL.ITEMS); ICONS.extend(TL); }
let lang = LS.get('lang', (navigator.language || 'pt').toLowerCase().startsWith('pt') ? 'pt' : 'en');
const T = k => STR[lang][k];
NUM.setLang(lang);

// ------------------------------------------------------------------ theme
const PALS = ['blue', 'indigo', 'cyan', 'teal', 'green', 'olive', 'amber', 'orange', 'brown', 'red', 'pink', 'magenta', 'purple', 'gray'];
// "whole app" option: backgrounds, cards, lines, text and icon tiles all take the theme's hue
const PAL_ACC = { blue: '#2F5597', indigo: '#3949AB', cyan: '#0288D1', teal: '#12808E', green: '#2E7D46', olive: '#66802A', amber: '#B07800', orange: '#C2571A', brown: '#795548', red: '#A8324A', pink: '#D81B60', magenta: '#9C27B0', purple: '#5E35B1', gray: '#4A5260' };
const TINT_VARS = ['--bg', '--card', '--line', '--grid', '--chip', '--mute', '--fg'];
function hexHsl(hx) {
  const n = parseInt(hx.slice(1), 16), r = (n >> 16 & 255) / 255, g = (n >> 8 & 255) / 255, b = (n & 255) / 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
  if (!d) return [0, 0, l * 100];
  const s = d / (1 - Math.abs(2 * l - 1));
  const h = mx === r ? ((g - b) / d + 6) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, s * 100, l * 100];
}
function hslHex(h, s, l) {
  s /= 100; l /= 100;
  const f = k => { const a = s * Math.min(l, 1 - l), x = (k + h / 30) % 12; return Math.round(255 * (l - a * Math.max(-1, Math.min(x - 3, 9 - x, 1)))); };
  return '#' + [f(0), f(8), f(4)].map(v => v.toString(16).padStart(2, '0')).join('');
}
function tintApp(de, dark, black) {
  const on = LS.get('tint', 'acc') === 'all';
  de.classList.toggle('mono', on);
  if (!on) { TINT_VARS.forEach(v => de.style.removeProperty(v)); return; }
  const [h, s0] = hexHsl(PAL_ACC[de.dataset.pal] || PAL_ACC.blue), S = Math.min(s0, 90) / 100;
  const c = (k, l) => hslHex(h, S * k * 100, l);
  const v = dark
    ? { '--bg': black ? '#000000' : c(.35, 8), '--card': black ? c(.35, 6) : c(.32, 12.5), '--line': black ? c(.25, 13) : c(.25, 20), '--grid': black ? c(.22, 15) : c(.22, 22), '--chip': black ? c(.35, 13) : c(.35, 19), '--mute': c(.18, 66), '--fg': c(.2, 92) }
    : { '--bg': c(.45, 94), '--card': c(.5, 98.5), '--line': c(.3, 86), '--grid': c(.3, 88), '--chip': c(.55, 89), '--mute': c(.2, 42), '--fg': c(.35, 13) };
  for (const k in v) de.style.setProperty(k, v[k]);
}
function applyTheme() {
  const t = LS.get('theme', 'auto'), de = document.documentElement;
  const dark = t === 'dark' || t === 'black' || (t === 'auto' && window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches);
  de.classList.toggle('dark', dark);
  de.classList.toggle('black', t === 'black');
  const pal = LS.get('pal', 'blue');
  de.dataset.pal = PALS.includes(pal) ? pal : 'blue';
  de.style.setProperty('--dfs', LS.get('dfs', 17) + 'px');
  tintApp(de, dark, t === 'black');
  // system bars (Android) and the browser/PWA chrome follow the bar colour
  const bar = getComputedStyle(de).getPropertyValue('--bar').trim();
  if (bar) {
    const m = document.querySelector('meta[name=theme-color]'); if (m) m.content = bar;
    try { window.AndroidApp.setBarColor(bar, getComputedStyle(de).getPropertyValue('--bg').trim()); } catch (e) { }
  }
}
applyTheme();
if (window.matchMedia) matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', applyTheme);

// ------------------------------------------------------------------ script loading
const loaded = {};
function loadScript(src) {
  if (loaded[src]) return loaded[src];
  return loaded[src] = new Promise((res, rej) => {
    const s = document.createElement('script'); s.src = src; s.onload = res;
    s.onerror = () => { delete loaded[src]; rej(new Error('load ' + src)); };
    document.head.appendChild(s);
  });
}
const regs = {};
window.APP = { register(meta, mk, order, cached) { regs[meta.id + '_' + meta.lang] = { meta, mk, order, cached }; } };
const docs = {};
window.DERIV = { register(key, title, toc, body) { docs[key] = { title, toc, body }; } };
const books = {};
async function getBook(id, L) {
  const key = id + '_' + L;
  if (books[key]) return books[key];
  await loadScript('data/' + key + '.js');
  const r = regs[key];
  const B = new XL.Book(r.meta, r.mk, r.order, r.cached);
  B.key = key; B.id = id; B.lang = L; B.file = r.file || '';
  // the pictures of the workbook (circuit diagrams) get a tab of their own
  if ((r.meta.images || []).length && !B.meta.sheets.some(x => x.virt))
    B.meta.sheets.push({ name: L === 'pt' ? 'Circuito' : 'Circuit', state: 'visible', virt: 'img', nr: 0, nc: 0, cells: [], merges: [], hc: [], hr: [], cw: {}, dv: [], cf: [], cm: {} });
  // quantization error: a live drawing of how each sample becomes a code
  if (id === 'quant' && window.QuantViz && !B.meta.sheets.some(x => x.virt === 'viz'))
    B.meta.sheets.push({ name: L === 'pt' ? 'Visualização' : 'Visual', state: 'visible', virt: 'viz', nr: 0, nc: 0, cells: [], merges: [], hc: [], hr: [], cw: {}, dv: [], cf: [], cm: {} });
  // the last tab varies the inputs and shows how the results answer (js/sweep.js)
  B.meta.sheets.push({ name: SWEEP.name(L), state: 'visible', virt: 'sweep', nr: 0, nc: 0, cells: [], merges: [], hc: [], hr: [], cw: {}, dv: [], cf: [], cm: {} });
  // transistor amplifiers: the circuit with the transistor replaced by its model (js/model.js); pushed last so the saved index of the other tabs stays valid
  if (MODEL.has(id) && !B.meta.sheets.some(x => x.virt === 'model'))
    B.meta.sheets.push({ name: L === 'pt' ? 'Modelo' : 'Model', state: 'visible', virt: 'model', nr: 0, nc: 0, cells: [], merges: [], hc: [], hr: [], cw: {}, dv: [], cf: [], cm: {} });
  // circuits that amplify: what a sine wave looks like at the output (js/wave.js); after the others for the same reason
  if (WAVE.has(id) && !B.meta.sheets.some(x => x.virt === 'wave'))
    B.meta.sheets.push({ name: WAVE.name(L), state: 'visible', virt: 'wave', nr: 0, nc: 0, cells: [], merges: [], hc: [], hr: [], cw: {}, dv: [], cf: [], cm: {} });
  // circuits with an explanation in video (js/video.js and web/video/)
  if (VIDEO.has(id) && !B.meta.sheets.some(x => x.virt === 'video'))
    B.meta.sheets.push({ name: VIDEO.name(L), state: 'visible', virt: 'video', nr: 0, nc: 0, cells: [], merges: [], hc: [], hr: [], cw: {}, dv: [], cf: [], cm: {} });
  // current mirrors: the Constants tab keeps the E24/E96 tables the formulas read, but they are not worth showing
  if (id === 'mirror') for (const sh of B.meta.sheets) {
    const h = sh.cells.find(c => typeof c[4] === 'string' && /^(Séries comerciais|Commercial series)/.test(c[4]));
    if (h) sh.hr = [...new Set([...sh.hr, ...Array.from({ length: sh.nr - h[0] + 2 }, (_, i) => h[0] - 1 + i)])];
  }
  // restore saved inputs
  STO.migrate(id, L);
  for (const t of B.growTables()) { const n = STO.rowsOf(B, t); if (n) B.setRows(t, n); }
  const saved = STO.vals(key);
  for (const n in saved) { const c = STO.cellOf(id, n), v = saved[n]; if (c !== null && B.base.has(c) && !((v === null || v === '') && B.base.get(c) != null)) B.set(c, v); }
  applySeries(B);
  B.calc();
  books[key] = B;
  return B;
}

// ------------------------------------------------------------------ chrome
const view = $('#view'), tabs = $('#tabs'), nav = $('#nav');
// "whole app" tint: the spreadsheets' own blue fills, borders and text take the theme's hue too
function tintRgb(str) {
  const m = /rgba?\((\d+),\s*(\d+),\s*(\d+)/.exec(str || ''); if (!m) return null;
  const hx = '#' + [m[1], m[2], m[3]].map(v => (+v).toString(16).padStart(2, '0')).join('');
  const [h, s, l] = hexHsl(hx);
  if (s < 12 || h < 190 || h > 265) return null;   // only the blues
  const [ph, ps] = hexHsl(PAL_ACC[document.documentElement.dataset.pal] || PAL_ACC.blue);
  return hslHex(ph, Math.min(100, s * Math.min(ps, 90) / 52), l);
}
function tintTree(root) {
  if (!document.documentElement.classList.contains('mono') || document.documentElement.dataset.pal === 'blue') return;
  const els = root.querySelectorAll ? [root, ...root.querySelectorAll('[style]')] : [];
  for (const el of els) {
    if (!el.style || !el.getAttribute || !el.getAttribute('style')) continue;
    if (!el.closest('#sheetbody') || el.closest('.ti, svg, .swc, .pc')) continue;   // spreadsheet content only; icons and colour codes keep their colours
    for (const pr of ['backgroundColor', 'color', 'borderColor']) { const v = tintRgb(el.style[pr]); if (v) el.style[pr] = v; }
  }
}
new MutationObserver(ms => { for (const m of ms) for (const n of m.addedNodes) if (n.nodeType === 1) tintTree(n); }).observe(view, { childList: true, subtree: true });
function setBar(t1, t2, back, acts) {
  $('#t1').textContent = t1; $('#t2').textContent = t2 || '';
  $('#back').hidden = !back;
  const a = $('#acts'); a.innerHTML = '';
  for (const x of acts || []) a.appendChild(x);
}
$('#back').onclick = () => appBack();
function icon(path) { return `<svg viewBox="0 0 24 24"><path d="${path}"/></svg>`; }
const IC = {
  cpd: 'M11 4h2v10.2l3.6-3.6 1.4 1.4-6 6-6-6 1.4-1.4 3.6 3.6zM5 20h14v2H5z',
  book: 'M18 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2zM6 4h5v8l-2.5-1.5L6 12V4z',
  reset: 'M12 5V1L7 6l5 5V7a6 6 0 1 1-6 6H4a8 8 0 1 0 8-8z',
  grid: 'M3 3h8v8H3zm10 0h8v8h-8zM3 13h8v8H3zm10 0h8v8h-8z',
  form: 'M4 6h16v2H4zm0 5h16v2H4zm0 5h10v2H4z',
  search: 'M15.5 14h-.8l-.3-.3A6.5 6.5 0 1 0 14 15.5l.3.3v.8l5 5 1.5-1.5-5-5zm-6 0a4.5 4.5 0 1 1 0-9 4.5 4.5 0 0 1 0 9z',
  toc: 'M3 5h18v2H3zm0 6h12v2H3zm0 6h18v2H3z',
  textup: 'M9 4v3h5v12h3V7h5V4zM3 12h3v7h3v-7h3V9H3z',
  home: 'M12 3 2 12h3v8h5v-6h4v6h5v-8h3z',
  star: 'M12 17.3 18.2 21l-1.6-7L22 9.2l-7.2-.6L12 2 9.2 8.6 2 9.2 7.5 14l-1.7 7z',
  starO: 'M22 9.2l-7.2-.6L12 2 9.2 8.6 2 9.2 7.5 14l-1.7 7L12 17.3 18.2 21l-1.6-7L22 9.2zM12 15.4l-3.8 2.3 1-4.3-3.3-2.9 4.4-.4L12 6.1l1.7 4 4.4.4-3.3 2.9 1 4.3z',
  hist: 'M13 3a9 9 0 0 0-9 9H1l3.9 3.9L9 12H6a7 7 0 1 1 2.1 5l-1.4 1.4A9 9 0 1 0 13 3zm-1 5v5l4.3 2.5.7-1.2-3.5-2.1V8z',
  gear: 'M19.4 13a7.5 7.5 0 0 0 0-2l2.1-1.6-2-3.5-2.5 1a7.4 7.4 0 0 0-1.7-1L14.9 3h-4l-.4 2.7a7.4 7.4 0 0 0-1.7 1l-2.5-1-2 3.5L6.4 11a7.5 7.5 0 0 0 0 2l-2.1 1.6 2 3.5 2.5-1c.5.4 1.1.7 1.7 1l.4 2.7h4l.4-2.7c.6-.3 1.2-.6 1.7-1l2.5 1 2-3.5zM12.9 15.5a3.5 3.5 0 1 1 0-7 3.5 3.5 0 0 1 0 7z',
  more: 'M12 8a2 2 0 1 0 0-4 2 2 0 0 0 0 4zm0 2a2 2 0 1 0 0 4 2 2 0 0 0 0-4zm0 6a2 2 0 1 0 0 4 2 2 0 0 0 0-4z',
  pin: 'M16 3v2h-1v6l2 3v2h-4v5l-1 1-1-1v-5H7v-2l2-3V5H8V3z',
  addHome: 'M17 1H7a2 2 0 0 0-2 2v18a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V3a2 2 0 0 0-2-2zm0 18H7V5h10zm-4-11h-2v3H8v2h3v3h2v-3h3v-2h-3z',
  open: 'M19 19H5V5h7V3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7h-2zM14 3v2h3.6l-9.8 9.8 1.4 1.4L19 6.4V10h2V3z',
  lang: 'M12.9 15.1 10.3 12.6v-.1A17.5 17.5 0 0 0 14 6h3V4h-7V2H8v2H1v2h11.2A15.7 15.7 0 0 1 9 11.4 15.6 15.6 0 0 1 6.7 8h-2a17.6 17.6 0 0 0 3 4.5L2.6 17.6 4 19l5-5 3.1 3.1zM18.5 10h-2L12 22h2l1.1-3h4.8l1.1 3h2zm-2.6 7 1.6-4.3 1.6 4.3z',
  moon: 'M12 3a9 9 0 1 0 9 9 7 7 0 0 1-9-9z',
  pal: 'M12 3a9 9 0 0 0 0 18c.8 0 1.5-.7 1.5-1.5 0-.4-.1-.7-.4-1-.2-.3-.4-.6-.4-1 0-.8.7-1.5 1.5-1.5H16a5 5 0 0 0 5-5c0-4.4-4-8-9-8zm-5.5 9a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3zm3-4a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3zm5 0a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3zm3 4a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3z',
  info: 'M11 7h2v2h-2zm0 4h2v6h-2zm1-9a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm0 18a8 8 0 1 1 0-16 8 8 0 0 1 0 16z',
  trash: 'M6 19a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V7H6zM19 4h-3.5l-1-1h-5l-1 1H5v2h14z',
  edit: 'M3 17.3V21h3.8L17.8 9.9l-3.7-3.7zM20.7 7a1 1 0 0 0 0-1.4l-2.3-2.3a1 1 0 0 0-1.4 0l-1.8 1.8 3.7 3.7z',
  close: 'M19 6.4 17.6 5 12 10.6 6.4 5 5 6.4 10.6 12 5 17.6 6.4 19 12 13.4 17.6 19 19 17.6 13.4 12z',
  chev: 'M7.4 8.6 12 13.2l4.6-4.6L18 10l-6 6-6-6z',
  bulb: 'M9 21h6v-1H9zm3-19a7 7 0 0 0-4 12.7V17a1 1 0 0 0 1 1h6a1 1 0 0 0 1-1v-2.3A7 7 0 0 0 12 2zm2.9 11.1-.9.6V16h-4v-2.3l-.9-.6a5 5 0 1 1 5.8 0z',
  doc: 'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zm2 18H6V4h7v5h5zM8 12h8v2H8zm0 4h8v2H8z',
  save: 'M17 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V7zm-5 16a3 3 0 1 1 0-6 3 3 0 0 1 0 6zm3-10H5V5h10z',
  guide: 'M9 21h6v-1H9zm3-19a7 7 0 0 0-7 7h2a5 5 0 1 1 6.5 4.8L11 14.7V18h2v-2.1a7 7 0 0 0-1-13.9z',
  folder: 'M10 4H4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-8z',
  copy: 'M16 1H4a2 2 0 0 0-2 2v14h2V3h12zm3 4H8a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2zm0 16H8V7h11z',
};
function iconBtn(path, label, fn, cls) { const b = document.createElement('button'); b.className = 'ic' + (cls ? ' ' + cls : ''); b.innerHTML = icon(path); b.setAttribute('aria-label', label); b.title = label; b.onclick = fn; return b; }
function toast(msg) { const t = $('#toast'); clearTimeout(NUM.notice.h); t.classList.remove('long'); t.textContent = msg; t.hidden = false; clearTimeout(toast.h); toast.h = setTimeout(() => t.hidden = true, 1900); }
function openSheet(html, bind) {
  const s = $('#sheet'), bg = $('#sheet-bg'); { const t = $('#toast'); if (t.classList.contains('long')) t.hidden = true; }
  if (openSheet.open) { s.innerHTML = html; if (bind) bind(s); return; }
  s.innerHTML = '<div class="grab"></div>' + html; s.hidden = false; bg.hidden = false;
  requestAnimationFrame(() => { s.classList.add('up'); bg.classList.add('up'); });
  bg.onclick = () => closeSheet();
  if (bind) bind(s);
  history.pushState({ sheet: 1, d: depth() }, '');
  openSheet.open = true;
}
function hideSheet() { const s = $('#sheet'), bg = $('#sheet-bg'); s.classList.remove('up'); bg.classList.remove('up'); s.hidden = true; bg.hidden = true; openSheet.open = false; }
function closeSheet(fromPop) {
  if (!openSheet.open) return;
  hideSheet();
  if (fromPop !== true) history.back();
}
// runs fn after the sheet's history entry is gone (so a navigation doesn't land on top of it)
function afterSheet(fn) { if (!openSheet.open) return fn(); hideSheet(); closeSheet.after = fn; history.back(); }

// ------------------------------------------------------------------ store: favourites, history
const STORE = {
  fav() { return LS.get('fav', []); },
  isFav(id) { return STORE.fav().includes(id); },
  toggleFav(id) { let f = STORE.fav(); const on = !f.includes(id); f = on ? [...f, id] : f.filter(x => x !== id); LS.set('fav', f); syncShortcuts(); return on; },
  hist() {
    let h = LS.get('hist', null);
    if (!h) { h = LS.get('recent', []).map((id, i) => ({ k: 'c', id, ts: Date.now() - i * 60000 })); LS.set('hist', h); }
    return h.filter(x => CATALOG.items.some(i => i.id === x.id));
  },
  touch(e) { const h = STORE.hist().filter(x => !(x.k === e.k && x.id === e.id && (x.n || 0) === (e.n || 0))); h.unshift({ ...e, ts: Date.now() }); LS.set('hist', h.slice(0, 30)); syncShortcuts(); },
};

// ------------------------------------------------------------------ Android bridge (launcher shortcuts)
const AND = window.AndroidApp || null;
function syncShortcuts() {
  if (!AND || !AND.setShortcuts) return;
  clearTimeout(syncShortcuts.h);
  syncShortcuts.h = setTimeout(() => {
    const ids = [];
    for (const id of STORE.fav()) if (!ids.includes(id)) ids.push(id);
    for (const e of STORE.hist()) if (e.k === 'c' && !ids.includes(e.id)) ids.push(e.id);
    const list = ids.slice(0, 4).map(id => { const it = itemOf(id); return { id, short: shortName(it), long: it[lang], png: ICONS.png(id, ICONS.CAT_COLORS[it.cat]) }; });
    try { AND.setShortcuts(JSON.stringify(list)); } catch (e) { }
  }, 400);
}
function shortName(it) { const n = it[lang]; return n.length <= 24 ? n : (ICONS.ABBR[it.id] + ' · ' + n).slice(0, 24); }
function pinToHome(id) {
  const it = itemOf(id);
  if (AND && AND.pinShortcut) { const ok = AND.pinShortcut(id, shortName(it), it[lang], ICONS.png(id, ICONS.CAT_COLORS[it.cat])); if (!ok) toast(T('pinNo')); }
  else toast(T('pinNo'));
}

// ------------------------------------------------------------------ router (history.state.d = depth)
const TOP = { '': 0, fav: 1, rec: 2, set: 3 };
function depth() { return (history.state && history.state.d) || 0; }
let lastDepth = 0, lastTop = 0, swipeDir = 0;
const scrollMem = {};
// scroll position of every tab of every calculator, kept across launches
const SCROLL = LS.get('scrollPos', {});
function scrollKey() {
  const h = location.hash;
  if (h === '' || h === '#' || h === '#/') return showHome.q ? null : 'home';   // home screen (not while searching)
  const m = h.match(/^#\/c\/([^/]+)\/(\d+)(\/g)?/); if (m) return m[1] + '/' + m[2] + (m[3] || '');
  const t = h.match(/^#\/c\/([^/]+)$/); return t && TL && TL.MAP[t[1]] ? 'tool/' + t[1] : null;   // quick tools, pinouts, tables
}
let scrollSaveT = 0, scrollHold = 0, scrollTok = 0;
window.addEventListener('scroll', () => {
  if (scrollHold) return;   // a page is being drawn or restored: its scroll events are not the user's
  const k = scrollKey(); if (!k) return;
  SCROLL[k] = Math.round(window.scrollY);
  clearTimeout(scrollSaveT); scrollSaveT = setTimeout(() => LS.set('scrollPos', SCROLL), 300);
}, { passive: true });
// the page may still grow (images, charts): retry until the position is reachable, and give up if the user scrolls
function restoreScroll(y) {
  const tok = ++scrollTok; let n = 0;
  const done = () => { if (tok === scrollTok) scrollHold = 0; };
  const step = () => {
    if (tok !== scrollTok) return;
    window.scrollTo(0, y);
    if (Math.abs(window.scrollY - y) > 2 && n++ < 15) setTimeout(step, 80); else setTimeout(done, 60);
  };
  step();
}
['touchstart', 'wheel', 'keydown'].forEach(e => window.addEventListener(e, () => { if (scrollHold) { scrollTok++; scrollHold = 0; } }, { passive: true }));
function go(h) { scrollMem[location.hash] = window.scrollY; history.pushState({ d: depth() + 1 }, '', h); route(); }
function replaceRoute(h, dir) { scrollMem[location.hash] = window.scrollY; swipeDir = dir || 0; history.replaceState({ d: depth() }, '', h); route(); }
function appBack() {
  if (closeZoom() || VIDEO.back() || SWEEP.cancel()) return true;
  if (openSheet.open) { closeSheet(); return true; }
  if (depth() > 0) { history.back(); return true; }
  const h = location.hash.replace(/^#\/?/, '');
  if (h !== '') { replaceRoute('#/', -1); return true; }
  return false;
}
window.appBack = appBack;
window.appOpen = h => { if (openSheet.open) hideSheet(); if (location.hash !== h) go(h); };
window.addEventListener('popstate', () => {
  closeZoom();
  if (openSheet.open) { hideSheet(); if (closeSheet.after) { const f = closeSheet.after; closeSheet.after = null; f(); } return; }
  if (closeSheet.after) { const f = closeSheet.after; closeSheet.after = null; f(); return; }
  route();
});
window.addEventListener('hashchange', () => { if (!history.state) history.replaceState({ d: 0 }, ''); route(); });
// web links in the texts (e.g. the simulator in "Como usar"): in the APK they open in the phone's browser
document.addEventListener('click', e => {
  const a = e.target.closest && e.target.closest('a[href^="http"]'); if (!a) return;
  if (window.AndroidApp && AndroidApp.openUrl) { e.preventDefault(); AndroidApp.openUrl(a.href); }
});
let current = null;
function animate(dir) {
  view.classList.remove('in-f', 'in-b', 'in-l', 'in-r', 'in-z');
  void view.offsetWidth;
  view.classList.add(dir);
}
function route() {
  VIDEO.stop();
  if (openSheet.open) hideSheet();
  const raw = location.hash.replace(/^#\/?/, '');
  const h = raw.split('/');
  const fab = $('#fab'); if (fab) fab.remove();
  tabs.hidden = true; $('#keys').hidden = true; $('#devbar').hidden = true;
  const d = depth();
  let anim = d > lastDepth ? 'in-f' : d < lastDepth ? 'in-b' : 'in-z';
  if (swipeDir) anim = swipeDir > 0 ? 'in-r' : 'in-l';
  const isTop = TOP[raw] !== undefined || !raw;
  if (isTop && d === lastDepth && lastTop !== null) { const t = TOP[raw] || 0; if (t !== lastTop) anim = t > lastTop ? 'in-r' : 'in-l'; }
  lastDepth = d; swipeDir = 0;
  const restore = anim === 'in-b' ? scrollMem[location.hash] : 0;
  const jump = pendingCid !== null;   // going to a searched cell: that scroll wins
  scrollTok++; scrollHold = 1;
  nav.hidden = !isTop;
  document.body.classList.toggle('hasnav', isTop);
  lastTop = isTop ? (TOP[raw] || 0) : null;
  let p;
  if (h[0] === 'imp' && h[1]) { history.replaceState({ d: depth() }, '', '#/'); importCode(h[1]).then(to => { if (to) history.replaceState({ d: depth() }, '', to); route(); }); return; }
  if (h[0] === 'c' && h[1]) p = showCalc(h[1], h[2] !== undefined && h[2] !== '' ? +h[2] : null, h[3] === 'g');
  else if (h[0] === 'd' && h[1]) p = showDoc(h[1], +(h[2] || 0), h[3]);
  else if (h[0] === 'guia') p = GUIDE.render(view, h.slice(1), { lang, T, esc, icon, IC, setBar, itemOf, rowCard, bindTiles, go, catName });
  else if (raw === 'fav') p = showFav();
  else if (raw === 'rec') p = showRec();
  else if (raw === 'set') p = showSet();
  else p = showHome();
  nav.querySelectorAll('button').forEach(b => b.classList.toggle('on', isTop && b.dataset.go === raw));
  animate(anim);
  Promise.resolve(p).then(() => {
    const k = scrollKey();
    if (k && jump) { scrollHold = 0; return; }
    restoreScroll(k ? (SCROLL[k] || 0) : (restore || 0));
  });
}
nav.innerHTML = [['', IC.home, 'home'], ['fav', IC.star, 'favs'], ['rec', IC.hist, 'recent'], ['set', IC.gear, 'settings']]
  .map(([k, ic, s]) => `<button data-go="${k}"><span class="pill">${icon(ic)}</span><b data-s="${s}"></b></button>`).join('');
nav.querySelectorAll('button').forEach(b => b.onclick = () => { const k = b.dataset.go; if (location.hash.replace(/^#\/?/, '') !== k) replaceRoute('#/' + k); else window.scrollTo({ top: 0, behavior: 'smooth' }); });
function navLabels() { nav.querySelectorAll('b[data-s]').forEach(b => b.textContent = T(b.dataset.s)); }

// ------------------------------------------------------------------ home / favourites / recents / settings
const itemOf = id => window.CATALOG.items.find(i => i.id === id);
const catName = c => window.CATALOG.cats[c][lang === 'pt' ? 0 : 1];
function tile(it) {
  const fav = STORE.isFav(it.id);
  return `<button class="tile" data-id="${it.id}"><span class="ti" style="background:${ICONS.CAT_COLORS[it.cat]}">${ICONS.svg(it.id)}<em>${esc(ICONS.ABBR[it.id])}</em>${fav ? `<i class="fs">${icon(IC.star)}</i>` : ''}</span><span class="tn">${esc(it[lang])}</span></button>`;
}
function rowCard(it, sub, extra) {
  return `<button class="rowc" data-id="${it.id}"${extra || ''}><span class="ti sm" style="background:${ICONS.CAT_COLORS[it.cat]}">${ICONS.svg(it.id)}</span><span class="tx"><span class="nm">${esc(it[lang])}</span><span class="sb">${esc(sub)}</span></span>${icon(IC.more).replace('<svg', '<svg class="mo"')}</button>`;
}
function bindTiles(root) {
  root.querySelectorAll('[data-id]').forEach(el => {
    const id = el.dataset.id;
    let timer = null, long = false, sx = 0, sy = 0;
    el.addEventListener('pointerdown', e => { long = false; sx = e.clientX; sy = e.clientY; el.classList.add('press'); timer = setTimeout(() => { long = true; el.classList.remove('press'); if (navigator.vibrate) try { navigator.vibrate(15); } catch (_) { } itemMenu(id); }, 480); });
    const cancel = () => { clearTimeout(timer); el.classList.remove('press'); };
    el.addEventListener('pointermove', e => { if (Math.abs(e.clientX - sx) + Math.abs(e.clientY - sy) > 10) cancel(); });
    el.addEventListener('pointerup', cancel); el.addEventListener('pointercancel', cancel); el.addEventListener('pointerleave', cancel);
    el.addEventListener('contextmenu', e => e.preventDefault());
    el.onclick = e => {
      if (long) { e.preventDefault(); return; }
      if (e.target.closest('.mo')) { itemMenu(id); return; }
      const ex = el.dataset.go; go(ex || '#/c/' + id);
    };
  });
}
function itemMenu(id) {
  const it = itemOf(id), fav = STORE.isFav(id);
  openSheet(`<div class="sh-hd"><span class="ti sm" style="background:${ICONS.CAT_COLORS[it.cat]}">${ICONS.svg(id)}</span><div><b>${esc(it[lang])}</b><small>${esc(catName(it.cat))}</small></div></div>
    <button class="mi" data-a="open">${icon(IC.open)}${esc(T('open'))}</button>
    ${it.docs[lang].length ? `<button class="mi" data-a="doc">${icon(IC.book)}${esc(T('deriv'))}</button>` : ''}
    <button class="mi" data-a="fav">${icon(fav ? IC.star : IC.starO)}${esc(fav ? T('unfav') : T('fav'))}</button>
    <button class="mi" data-a="pin">${icon(IC.addHome)}${esc(T('pinHome'))}</button>`, s => {
    s.querySelector('[data-a=open]').onclick = () => afterSheet(() => go('#/c/' + id));
    const db = s.querySelector('[data-a=doc]'); if (db) db.onclick = () => afterSheet(() => openDocFor(id));
    s.querySelector('[data-a=fav]').onclick = () => { const on = STORE.toggleFav(id); toast(on ? T('favAdded') : T('favRemoved')); afterSheet(() => route()); };
    s.querySelector('[data-a=pin]').onclick = () => { afterSheet(() => { }); pinToHome(id); };
  });
}
function ago(ts) {
  const m = Math.round((Date.now() - ts) / 60000);
  if (m < 1) return T('now');
  if (m < 60) return T('minAgo')(m);
  const h = Math.round(m / 60); if (h < 24) return T('hAgo')(h);
  const d = Math.round(h / 24); return T('dAgo')(d);
}
const normQ = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
// text a search looks into for each item
function hayOf(it) { const C = window.CATALOG; return normQ(it.pt + ' ' + it.en + ' ' + ICONS.ABBR[it.id] + ' ' + (C.cats[it.cat] || []).join(' ') + ' ' + (it.kw || '')); }
function saveQ(q) {
  q = String(q || '').trim(); if (q.length < 2) return;
  const h = LS.get('qHist', []).filter(x => normQ(x) !== normQ(q)); h.unshift(q); LS.set('qHist', h.slice(0, 8));
}
// suggested searches: only the ones that find something
const SG_TRY = { pt: ['Transformador', 'LDO', 'Resistor', 'Filtro', '555', 'Indutor', 'Op-amp', 'PIC', 'Cabo', 'Dissipador', 'USB', 'Bateria'],
  en: ['Transformer', 'LDO', 'Resistor', 'Filter', '555', 'Inductor', 'Op-amp', 'PIC', 'Cable', 'Heatsink', 'USB', 'Battery'] };
function lev(a, b) {
  if (Math.abs(a.length - b.length) > 3) return 9;
  let p = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) { const c = [i]; for (let j = 1; j <= b.length; j++) c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); p = c; }
  return p[b.length];
}
// "maybe you mean": catalogue words close to the typed one (typos)
function didYouMean(q) {
  const nq = normQ(q).trim(); if (nq.length < 3) return [];
  const seen = new Map();
  for (const it of window.CATALOG.items) for (const w of (it[lang] + ' ' + (it.kw || '')).split(/[^\p{L}\p{N}+-]+/u)) {
    const nw = normQ(w); if (nw.length < 3 || seen.has(nw)) continue;
    const d = Math.min(lev(nq, nw), nw.length > nq.length ? lev(nq, nw.slice(0, nq.length)) + 0.5 : 9);
    if (d <= Math.max(1, Math.floor(nq.length / 4))) seen.set(nw, { w, d });
  }
  return [...seen.values()].sort((x, y) => x.d - y.d).slice(0, 6).map(x => x.w);
}
function hiQ(txt, q) {
  const n = normQ(txt), k = n.indexOf(normQ(q).trim());
  if (!q.trim() || k < 0) return esc(txt);
  const L = q.trim().length; return esc(txt.slice(0, k)) + '<b>' + esc(txt.slice(k, k + L)) + '</b>' + esc(txt.slice(k + L));
}
function suggHtml(q) {
  const C = window.CATALOG;
  if (!q.trim()) {
    const rec = LS.get('qHist', []);
    const tryq = SG_TRY[lang].filter(t => C.items.some(i => hayOf(i).includes(normQ(t))));
    let h = '';
    if (rec.length) h += `<div class="sgh"><span>${esc(T('sgRecent'))}</span><button class="sgx" data-a="clr" aria-label="${esc(T('sgClear'))}">${icon(IC.trash)}</button></div><div class="chips">${rec.map(r => `<button class="chip" data-q="${esc(r)}">${icon(IC.hist)}${esc(r)}</button>`).join('')}</div>`;
    h += `<div class="sgh"><span>${esc(T('sgTry'))}</span></div><div class="chips">${tryq.map(r => `<button class="chip" data-q="${esc(r)}">${esc(r)}</button>`).join('')}</div>`;
    return h;
  }
  const nq = normQ(q).trim();
  const sc = it => { const n = normQ(it[lang]); return n.startsWith(nq) ? 0 : new RegExp('(^|[^a-z0-9])' + nq.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).test(n) ? 1 : n.includes(nq) ? 2 : normQ(ICONS.ABBR[it.id]).includes(nq) ? 3 : hayOf(it).includes(nq) ? 4 : 9; };
  const hits = C.items.map(it => [sc(it), it]).filter(x => x[0] < 9).sort((x, y) => x[0] - y[0] || x[1][lang].localeCompare(y[1][lang])).slice(0, 6);
  if (!hits.length) return '';
  return `<div class="sgl">${hits.map(([, it]) => `<button class="sgi" data-id="${it.id}"><span class="ti sm" style="background:${ICONS.CAT_COLORS[it.cat]}">${ICONS.svg(it.id)}</span><span class="tx"><span class="nm">${hiQ(it[lang], q)}</span><span class="sb">${esc(catName(it.cat))}</span></span></button>`).join('')}</div>`;
}
function showHome() {
  current = null; calc = null;
  setBar(T('app'), '', false, []);
  const C = window.CATALOG;
  const q = (showHome.q || '').trim();
  const chev = icon(IC.chev);
  let html = `<div class="search">${icon(IC.search)}<input id="q" type="search" enterkeyhint="search" placeholder="${esc(T('search'))}" value="${esc(showHome.q || '')}" autocomplete="off"></div><div class="sugg" id="sugg" hidden></div>`;
  if (!q) {
    const last = STORE.hist().find(e => e.k === 'c');
    if (last) {
      const it = itemOf(last.id);
      const B = books[last.id + '_' + lang];
      const sn = last.s != null && B && B.meta.sheets[last.s] ? B.meta.sheets[last.s].name : '';
      html += `<button class="cont" data-id="${it.id}"><span class="ti" style="background:${ICONS.CAT_COLORS[it.cat]}">${ICONS.svg(it.id)}</span><span class="tx"><small>${esc(T('continue'))}</small><b>${esc(it[lang])}</b><span>${esc(sn || catName(it.cat))} · ${esc(ago(last.ts))}</span></span><span class="go">›</span></button>`;
    }
    html += `<button class="gcard" id="goguide">${icon(IC.guide)}<span><b>${esc(T('guide'))}</b><small>${esc(T('guideSub'))}</small></span><i>›</i></button>`;
    const favs = STORE.fav().map(itemOf).filter(Boolean);
    const fshut = LS.get('favShut', false);
    if (favs.length) html += `<button class="cat tg fav${fshut ? ' shut' : ''}" data-f="1"><span>${esc(T('favs'))}</span><small>${favs.length}</small>${chev}</button><div class="strip"${fshut ? ' hidden' : ''}>${favs.map(tile).join('')}</div>`;
  }
  let n = 0;
  const groups = TL ? TL.GROUPS.map(g => ({ ...g, cats: g.cats || SHEET_CATS })) : [{ k: 'calc', cats: Object.keys(C.cats) }];
  const closed = new Set(LS.get('grpClosed', [])), cclosed = new Set(LS.get('catClosed', []));
  const nq = normQ(q);
  for (const g of groups) {
    let gh = '', gn = 0;
    for (const cat of g.cats) {
      const items = C.items.filter(i => i.cat === cat && (!q || hayOf(i).includes(nq)));
      if (!items.length) continue;
      gn += items.length;
      const cs = !q && cclosed.has(cat);
      gh += `<button class="cat tg${cs ? ' shut' : ''}" data-c="${esc(cat)}"><span>${esc(catName(cat))}</span><small>${items.length}</small>${chev}</button><div class="tiles"${cs ? ' hidden' : ''}>${items.map(tile).join('')}</div>`;
    }
    if (!gn) continue;
    n += gn;
    const shut = !q && closed.has(g.k);
    html += groups.length > 1 ? `<section class="grp${shut ? ' shut' : ''}" data-g="${g.k}"><button class="grph"><span>${esc(g[lang])}</span><small>${gn}</small>${chev}</button><div class="grpb">${gh}</div></section>` : gh;
  }
  if (!n) {
    const dm = didYouMean(q);
    html += `<div class="empty">${esc(T('nothing'))}</div>` + (dm.length ? `<div class="sgh c"><span>${esc(T('sgMaybe'))}</span></div><div class="chips c">${dm.map(w => `<button class="chip" data-q="${esc(w)}">${esc(w)}</button>`).join('')}</div>` : '');
  }
  view.innerHTML = html;
  { const g = $('#goguide'); if (g) g.onclick = () => go('#/guia'); }
  // open/closed state of the groups, the categories and the favourites, kept across launches
  view.querySelectorAll('.grph').forEach(b => b.onclick = () => {
    const sec = b.parentElement, k = sec.dataset.g, c = new Set(LS.get('grpClosed', []));
    const shut = !sec.classList.contains('shut'); sec.classList.toggle('shut', shut);
    if (shut) c.add(k); else c.delete(k); LS.set('grpClosed', [...c]);
  });
  view.querySelectorAll('.cat.tg').forEach(b => b.onclick = () => {
    if (q && !b.dataset.f) return;   // search results are always open
    const shut = !b.classList.contains('shut'); b.classList.toggle('shut', shut);
    const body = b.nextElementSibling; if (body) body.hidden = shut;
    if (b.dataset.f) { LS.set('favShut', shut); return; }
    const c = new Set(LS.get('catClosed', [])); if (shut) c.add(b.dataset.c); else c.delete(b.dataset.c); LS.set('catClosed', [...c]);
  });
  const qi = $('#q'), sg = $('#sugg');
  const setQ = v => { showHome.q = v; showHome(); const q2 = $('#q'); q2.focus(); q2.setSelectionRange(v.length, v.length); };
  const fillSugg = () => {
    sg.innerHTML = suggHtml(showHome.q || ''); sg.hidden = !sg.innerHTML;
    sg.querySelectorAll('[data-q]').forEach(c => c.onclick = () => { saveQ(c.dataset.q); setQ(c.dataset.q); });
    const x = sg.querySelector('[data-a=clr]'); if (x) x.onclick = () => { LS.set('qHist', []); fillSugg(); qi.focus(); };
    bindTiles(sg); sg.querySelectorAll('[data-id]').forEach(el => el.addEventListener('click', () => saveQ(showHome.q)));
  };
  let hideT = 0;
  qi.onfocus = () => { clearTimeout(hideT); fillSugg(); };
  qi.onblur = () => { hideT = setTimeout(() => { if (document.activeElement !== qi && sg.isConnected) sg.hidden = true; }, 250); };
  sg.addEventListener('pointerdown', () => clearTimeout(hideT));
  qi.oninput = () => { showHome.q = qi.value; const pos = qi.selectionStart; showHome(); const q2 = $('#q'); q2.focus(); q2.setSelectionRange(pos, pos); };
  qi.onkeydown = e => { if (e.key === 'Enter') { saveQ(qi.value); qi.blur(); } };
  view.querySelectorAll('.chips.c [data-q]').forEach(c => c.onclick = () => setQ(c.dataset.q));
  bindTiles(view);
  if (q) view.querySelectorAll('.grpb [data-id]').forEach(el => el.addEventListener('click', () => saveQ(q)));
}
function showFav() {
  calc = null;
  setBar(T('favs'), '', false, []);
  const favs = STORE.fav().map(itemOf).filter(Boolean);
  view.innerHTML = favs.length ? `<div class="tiles big">${favs.map(tile).join('')}</div><div class="hint">${esc(T('favHint2'))}</div>`
    : `<div class="emptyb">${icon(IC.starO)}<b>${esc(T('noFav'))}</b><span>${esc(T('favHint'))}</span></div>`;
  bindTiles(view);
}
function showRec() {
  calc = null;
  const h = STORE.hist();
  setBar(T('recent'), '', false, h.length ? [iconBtn(IC.trash, T('clearHist'), () => { if (confirm(T('clearHistQ'))) { LS.set('hist', []); syncShortcuts(); route(); } })] : []);
  if (!h.length) { view.innerHTML = `<div class="emptyb">${icon(IC.hist)}<b>${esc(T('noRec'))}</b></div>`; return; }
  view.innerHTML = '<div class="list">' + h.map(e => {
    const it = itemOf(e.id);
    if (e.k === 'd') return rowCard(it, `${T('deriv')} · ${ago(e.ts)}`, ` data-go="#/d/${e.id}/${e.n || 0}"`).replace('class="rowc"', 'class="rowc doc"');
    const B = books[e.id + '_' + lang];
    const sn = e.s != null && B && B.meta.sheets[e.s] ? B.meta.sheets[e.s].name + ' · ' : '';
    return rowCard(it, sn + ago(e.ts));
  }).join('') + '</div>';
  bindTiles(view);
}
function showSet() {
  calc = null;
  setBar(T('settings'), '', false, []);
  const th = LS.get('theme', 'auto');
  const seg = (name, opts, cur) => `<div class="seg" data-n="${name}">${opts.map(([k, l]) => `<button data-v="${k}" class="${k === cur ? 'on' : ''}">${esc(l)}</button>`).join('')}</div>`;
  view.innerHTML = `
    <div class="sec set"><div class="srow">${icon(IC.lang)}<span>${esc(T('lang'))}</span></div>${seg('lang', [['pt', 'Português'], ['en', 'English']], lang)}</div>
    <div class="sec set"><div class="srow">${icon(IC.moon)}<span>${esc(T('theme'))}</span></div>${seg('theme', [['auto', T('auto')], ['light', T('light')], ['dark', T('dark')], ['black', T('black')]], th)}</div>
    <div class="sec set"><div class="srow">${icon(IC.pal)}<span>${esc(T('accent'))}</span><b>${esc(T('palN')[LS.get('pal', 'blue')] || '')}</b></div>
      <div class="pals">${PALS.map(k => `<button data-p="${k}" class="pal${k === LS.get('pal', 'blue') ? ' on' : ''}" aria-label="${esc(T('palN')[k])}"><i data-pal="${k}"></i><span>${esc(T('palN')[k])}</span></button>`).join('')}</div>
      <div class="srow sub"><span>${esc(T('tint'))}</span></div>${seg('tint', [['acc', T('tintAcc')], ['all', T('tintAll')]], LS.get('tint', 'acc'))}</div>
    <div class="sec set"><div class="srow">${icon(IC.textup)}<span>${esc(T('font'))}</span><b id="fsv">${LS.get('dfs', 17)}</b></div>
      <div class="fsr"><span style="font-size:13px">A</span><input type="range" min="13" max="26" id="fs" value="${LS.get('dfs', 17)}"><span style="font-size:22px">A</span></div>
      <div class="fsp" id="fsp">${esc(T('fontPrev'))}</div></div>
    <div class="sec set"><button class="srow act" id="clr">${icon(IC.reset)}<span>${esc(T('resetAll'))}</span></button>
      <button class="srow act" id="clh">${icon(IC.trash)}<span>${esc(T('clearHist'))}</span></button></div>
    <div class="sec set"><div class="srow">${icon(IC.info)}<span>${esc(T('about'))}</span><b>v${esc(APPVER)}</b></div><div class="note">${esc(T('aboutTxt'))}</div></div>`;
  view.querySelectorAll('.seg button').forEach(b => b.onclick = () => {
    const n = b.parentElement.dataset.n, v = b.dataset.v;
    if (n === 'lang') { lang = v; LS.set('lang', lang); NUM.setLang(lang); document.documentElement.lang = lang === 'pt' ? 'pt-BR' : 'en'; navLabels(); syncShortcuts(); }
    else { LS.set('theme', v); applyTheme(); }
    showSet();
  });
  view.querySelectorAll('.seg[data-n=tint] button').forEach(b => b.onclick = e => { e.stopPropagation(); LS.set('tint', b.dataset.v); applyTheme(); showSet(); });
  view.querySelectorAll('.pals button').forEach(b => b.onclick = () => { LS.set('pal', b.dataset.p); applyTheme(); showSet(); });
  const r = $('#fs');
  const setFs = v => { LS.set('dfs', v); document.documentElement.style.setProperty('--dfs', v + 'px'); $('#fsv').textContent = v; };
  r.oninput = () => setFs(+r.value);
  $('#clr').onclick = () => {
    if (!confirm(T('resetAllQ'))) return;
    for (const k of Object.keys(localStorage)) if (/^(in_|rows_|f_|fr_|tl_|pcur_)/.test(k)) localStorage.removeItem(k);
    for (const k in books) delete books[k];
    toast(T('restored'));
  };
  $('#clh').onclick = () => { if (confirm(T('clearHistQ'))) { LS.set('hist', []); syncShortcuts(); toast(T('done')); } };
}
function openDocFor(id) {
  const it = itemOf(id);
  const ds = it.docs[lang];
  if (ds.length === 1) { go(`#/d/${id}/0`); return; }
  openSheet(`<h4>${esc(T('chooseDoc'))}</h4>` + ds.map((d, i) => `<button class="mi" data-i="${i}">${icon(IC.book)}${esc(d)}</button>`).join(''), s => {
    s.querySelectorAll('[data-i]').forEach(b => b.onclick = () => afterSheet(() => go(`#/d/${id}/${b.dataset.i}`)));
  });
}

// ------------------------------------------------------------------ value formatting / parsing
function fmt(B, v, nf) { const r = fmtSI(B, v, nf); return r.pre ? r.num + ' ' + r.pre : r.num; }
const PRE = { '-15': 'f', '-12': 'p', '-9': 'n', '-6': 'µ', '-3': 'm', '0': '', '3': 'k', '6': 'M', '9': 'G', '12': 'T' };
// unit shown in its own column so values line up: a unit that the number format already prints
// ("0.000 \" mA\"") moves out of the value text; an SI prefix joins the unit
const litCache = new Map();
function fmtLit(B, nf) {
  const code = B.meta.fmts[nf] || '';
  if (litCache.has(code)) return litCache.get(code);
  const m = code.split(';')[0].replace(/\[[^\]]*\]/g, '').match(/[0#?]\s*(?:\\\s|_.)?\s*"\s*([^"]{1,12}?)\s*"\s*$/);
  const r = m ? supUnit(m[1]) : ''; litCache.set(code, r); return r;
}
function splitUnit(B, nf, si, un) {
  if (si.u) return [si.num, si.u];
  const lit = fmtLit(B, nf);
  // "1/s" can't take a prefix letter ("m1/s"): write the power of ten out
  if (si.pre && /^\d/.test(un || lit)) { const e = +Object.keys(PRE).find(k => PRE[k] === si.pre); return [si.num, '×10' + (e < 0 ? '⁻' : '') + String(Math.abs(e)).replace(/\d/g, d => '⁰¹²³⁴⁵⁶⁷⁸⁹'[d]) + ' ' + (un || lit)]; }
  if (si.pre) return [si.num, si.pre + (un || lit)];
  const t = String(si.num).trim(); let tail = un || lit;
  if (!un) { const f = XL.getFmt(B.meta.fmts[nf] || 'General'), p = Array.isArray(f) && f.some(x => x.cond) && f.map(x => supUnit(x.post.trim())).find(x => x && t.endsWith(' ' + x)); if (p) tail = p; }   // the unit changes with the value (Ω, kΩ, MΩ)
  if (tail && t.endsWith(tail) && /\d/.test(t.slice(0, -tail.length))) return [t.slice(0, -tail.length).trim(), tail];
  return [t, un];
}
// within each section, give every unit column the width of the widest one so the values end at the same x
function alignUnits(root) {
  for (const box of root.querySelectorAll('.sec, .grp')) {
    const us = [...box.querySelectorAll(':scope > .it:not(.wide):not(.solo) > .vv > .u')];
    if (us.length < 2) continue;
    us.forEach(u => u.style.minWidth = '');
    const w = Math.max(...us.map(u => u.getBoundingClientRect().width));
    if (w > 0) us.forEach(u => u.style.minWidth = Math.ceil(w) + 'px');
  }
}
// "1,60E-19" → "1,6×10⁻¹⁹"; a complex number's parts with at most 6 digits
const SUPD = e => (e < 0 ? '⁻' : '') + String(Math.abs(e)).replace(/\d/g, d => '⁰¹²³⁴⁵⁶⁷⁸⁹'[d]);
function sciTxt(B, v, dig) {
  const [m, e] = v.toExponential(Math.min(dig, 12)).split('e'), s = String(+m);
  return (B.lang === 'pt' ? s.replace('.', ',') : s) + '×10' + SUPD(+e);
}
const CPLX = /^([+-]?\d+(?:[.,]\d+)?(?:E[+-]?\d+)?)([+-]\d+(?:[.,]\d+)?(?:E[+-]?\d+)?)([ij])$/i;
function cplxTxt(B, s) {
  const m = CPLX.exec(s.trim()); if (!m || s.length < 16) return s;
  const [a, b] = [m[1], m[2]].map(x => +x.replace(',', '.')), one = x => { const y = +x.toPrecision(6), z = Math.abs(y); return z !== 0 && (z < 1e-4 || z >= 1e7) ? sciTxt(B, y, 5) : B.lang === 'pt' ? String(y).replace('.', ',') : String(y); };
  return one(a) + (b < 0 ? '−' : '+') + one(Math.abs(b)) + m[3];
}
function fmtSI(B, v, nf) {
  const r = fmtRaw(B, v, nf);
  if (typeof v === 'number' && isFinite(v) && /\dE[+-]?\d/i.test(r.num)) {
    const sec = XL.getFmt(B.meta.fmts[nf])[0], lit = fmtLit(B, nf);
    r.num = (v === 0 ? '0' : sciTxt(B, v, sec && sec.sci ? Math.max(2, sec.decPh.length) : 4)) + (lit ? ' ' + lit : '');
  } else if (typeof r.num === 'string' && /[ij]$/.test(r.num)) r.num = cplxTxt(B, r.num);
  return r;
}
function fmtRaw(B, v, nf) {
  const code = B.meta.fmts[nf];
  if (typeof v === 'number' && code && /E[+-]/i.test(code) && isFinite(v) && v !== 0) {
    const sec = XL.getFmt(code)[0];
    if (sec && sec.sci && !sec.pct) {
      let e = Math.floor(Math.log10(Math.abs(v)) / 3) * 3;
      if (PRE[e] !== undefined) {
        const sig = Math.max(3, (sec.intPh.match(/0/g) || []).length + sec.decPh.length);
        let m = v / Math.pow(10, e);
        let ms = (+m.toPrecision(Math.min(sig + 1, 7))).toString();
        if (Math.abs(+ms) >= 1000 && PRE[e + 3] !== undefined) { e += 3; m = v / Math.pow(10, e); ms = (+m.toPrecision(Math.min(sig + 1, 7))).toString(); }
        if (/e/.test(ms)) return { num: XL.fmtValue(v, code, B.lang), pre: '' };
        if (B.lang === 'pt') ms = ms.replace('.', ',');
        return { num: ms, pre: PRE[e] };
      }
    }
  }
  if (typeof v === 'number' && isFinite(v) && (!code || code === 'General')) {
    const a = Math.abs(v);
    if (a !== 0 && (a < 1e-3 || a >= 1e6)) {
      let e = Math.floor(Math.log10(a) / 3) * 3;
      if (PRE[e] !== undefined) { let ms = (+(v / Math.pow(10, e)).toPrecision(5)).toString(); if (B.lang === 'pt') ms = ms.replace('.', ','); return { num: ms, pre: PRE[e] }; }
    }
    if (!Number.isInteger(v)) { let ms = (+v.toPrecision(6)).toString(); if (!/e/.test(ms)) { if (B.lang === 'pt') ms = ms.replace('.', ','); return { num: ms, pre: '' }; } }
  }
  return { num: supUnit(XL.fmtValue(v, code, B.lang)), pre: '' };
}
// calculated values in an SI unit read best with the prefix that keeps the number between 1 and 1000:
// 0.01347 Ω → 13.47 mΩ, 4700 Ω → 4.7 kΩ. A unit that already has a prefix (mA) is re-prefixed from its base.
const SI_UNIT = /^([fpnuµμmkKMGT]?)(Ω|ohm|V|A|W|VA|F|H|Hz|s|Wb|T|S)$/;
const PEXP = { f: -15, p: -12, n: -9, u: -6, 'µ': -6, 'μ': -6, m: -3, '': 0, k: 3, K: 3, M: 6, G: 9, T: 12 };
function engSI(B, v, nf, un) {
  const si = fmtSI(B, v, nf);
  if (typeof v !== 'number' || !isFinite(v) || v === 0) return si;
  const unit = String(un || fmtLit(B, nf) || '').trim(), m = unit.match(SI_UNIT);
  if (!m) return si;
  const code = (B.meta.fmts[nf] || '').replace(/"[^"]*"|\[[^\]]*\]/g, '');
  if (/%/.test(code)) return si;
  const base = m[2] === 'ohm' ? 'Ω' : m[2], own = PEXP[m[1]], a = Math.abs(v) * Math.pow(10, own);
  if (si.pre && own === 0) return { ...si, u: si.pre + base };   // a scientific format already chose the prefix
  if (a >= 1 && a < 1000) return si;   // already in a good range: keep the workbook's own format
  let e = Math.floor(Math.log10(a) / 3) * 3;
  if (e < -15 || e > 12) return si;
  // as many significant digits as the workbook's format showed (3 to 6), trailing zeros dropped
  const dg = String(si.num).replace(/[eE][+-]?\d+|×10.*/, '').replace(/\D/g, '').replace(/^0+/, '').length;
  const sig = Math.max(3, Math.min(6, dg || 3));
  let ms = +(v * Math.pow(10, own - e)).toPrecision(sig);
  if (Math.abs(ms) >= 1000 && e < 12) { e += 3; ms = +(v * Math.pow(10, own - e)).toPrecision(sig); }
  let t = String(ms); if (/e/.test(t)) return si;
  if (B.lang === 'pt') t = t.replace('.', ',');
  return { num: t, pre: PRE[e], u: PRE[e] + base, own: own };
}
// what was typed in an input → { v: the cell's value, alt: the other reading of "1.200", pfx: submultiple to keep } or { err }
const isPct = (B, c) => /%/.test((B.meta.fmts[c.nf] || '').replace(/"[^"]*"/g, ''));
const fieldUnit = (B, ref) => { const f = STO.field(B.id, ref.c.id); return f && f.u !== '%%' ? f.u : ref.pfx ? (PRE[ref.pfx.own] || '') + ref.pfx.base : ''; };
function readNum(B, ref, raw) {
  const u = fieldUnit(B, ref), p = NUM.parse(raw, { unit: u, pct: isPct(B, ref.c) });
  if (p.empty) return { v: null }; if (p.err) return p;
  let k = 1, pfx;
  if (ref.pfx) { if (p.abs) k = Math.pow(10, -ref.pfx.own); else { pfx = pfxCur(B, ref); k = 1 / pfxScale(ref, pfx); } }   // typed with a suffix: an absolute value, and the shown submultiple goes back to automatic
  else if (p.abs) k = Math.pow(10, -NUM.siOf(u).exp);
  const fix = x => +(x * k).toPrecision(15);
  return { v: fix(p.v), alt: p.alt === undefined ? undefined : fix(p.alt), pfx };
}
const readTxt = (B, ref, v, p) => isPct(B, ref.c) ? NUM.show(v * 100) + ' %' : NUM.nice(v, fieldUnit(B, ref), p && p.alt !== undefined ? Math.min(Math.abs(p.v), Math.abs(p.alt)) : 0);
function editText(v, nfCode) {
  if (typeof v !== 'number') return v == null ? '' : String(v);
  let x = v;
  if (nfCode && /%/.test(nfCode.replace(/"[^"]*"/g, ''))) x = v * 100;
  let s = String(+x.toPrecision(12));
  if (/e/.test(s)) s = (+x.toPrecision(12)).toExponential().replace(/\.?0+e/, 'e');
  return lang === 'pt' ? s.replace('.', ',') : s;
}
// a yes/no answer to a question about something going wrong ("Vai grampear a saída?") is red on "Sim"
const BAD_IF_YES = /grampe|clip|clamp|satur|instáv|instav|unstable|exced|exceed|ultrapass/i;
function statusClass(s, lab) {
  if (typeof s !== 'string') return null;
  const u = s.trim().toUpperCase();
  if (!u || u.length > 60) return null;
  const yes = /^(SIM|YES)$/.test(u), no = /^(NÃO|NAO|NO)$/.test(u);
  if ((yes || no) && lab && BAD_IF_YES.test(lab)) return yes ? 'bad' : 'ok';
  if (yes) return 'ok';
  if (/^(NÃO|NAO|NO)(\s*[-—–:]|$)/.test(u)) return 'bad';
  if (/^(✔|✓)|^(OK|PASS|PASSA|APROVAD|ATENDE|ADEQUAD|DENTRO|WITHIN|VOLTAGES OK|OUTPUT OK|TENSÕES OK|SAÍDA OK|SEGURO|SAFE|MEETS|CONFORME)(?![-\wÀ-ÿ])|^PROJETO FECHA|^DESIGN CLOSES/.test(u)) return 'ok';
  if (/^(NÃO SATURA|NAO SATURA|DOES NOT SATURATE)/.test(u)) return null;
  if (/^(✖|✗|❌)|FALHA|FAIL|REPROV|NÃO ATENDE|DOES NOT|EXCEDE|EXCEEDS|CLAMPED|GRAMPEAD|CHECK VALUES|VERIFIQUE|\bERRO\b|\bERROR|INSUFICIENTE|INSUFFICIENT|^SATURA|INSTÁVEL|UNSTABLE|^REVISAR|^REVIEW|ACIMA DA SRF|ABOVE THE SRF|NENHUM APROVADO|NONE APPROVED|ABAIXO DO PISO|BELOW THE FLOOR|DISTORÇÃO FORTE|HARD DISTORTION|MUDE DE PERFIL|CHANGE PROFILE|^REVISE AS LINHAS|^REVIEW THE ROWS/.test(u)) return 'bad';
  if (/^(⚠)|AVISO|WARN|ATENÇÃO|ATENCAO|CAUTION|LIMITE|MARGINAL|BORDERLINE|^FOLGA GRANDE|^LARGE HEADROOM|^CONFERIR$|^CHECK$/.test(u)) return 'warn';
  return null;
}
// text label nearest to the left of a cell in its row (the question a yes/no answers)
function cellLabel(B, c) {
  const s = Math.floor(c.id / 10000000), sh = B.meta.sheets[s];
  if (!sh) return '';
  if (!sh._rowLab) {
    sh._rowLab = new Map();
    for (const x of sh.cells) {
      const [r, col, , , v0] = x;
      if (typeof v0 !== 'string' || v0 === 'f' || !v0.trim()) continue;
      (sh._rowLab.get(r) || sh._rowLab.set(r, []).get(r)).push([col, v0]);
    }
  }
  let best = '', bc = 0;
  for (const [col, t] of sh._rowLab.get(c.r) || []) if (col < c.c && col > bc) { bc = col; best = t; }
  return best;
}

// ------------------------------------------------------------------ sheet layout analysis
// sheets whose layout the reader cannot guess (the same cells in PT and EN). hide: helper cells of the formulas, with no name
// beside them; tables: [header row or 0, first row, last row, first column, last column, column of long notes],
// read as one table, blank columns and all; units: every row has its own unit, carried by the number format of its cells
const LAYOUT = {
  ldo: { 9: { units: true, tables: [[5, 6, 9, 2, 7, 7], [12, 13, 15, 2, 7, 7], [18, 19, 26, 2, 7, 7], [29, 30, 32, 2, 7, 7], [35, 36, 39, 2, 7, 7], [42, 43, 47, 2, 7, 7], [50, 51, 57, 2, 7, 7], [0, 60, 62, 2, 4]] },
    10: { hide: [[3, 11, 100, 11]], tables: [[5, 6, 25, 2, 8, 8], [28, 29, 39, 2, 7], [43, 44, 48, 2, 6], [52, 53, 60, 2, 10], [63, 64, 72, 2, 5, 5]] } },
  filters: { 1: { hide: [[5, 10, 18, 10]], tables: [[15, 16, 17, 2, 6]] }, 6: { hide: [[5, 6, 11, 6]], tables: [[0, 5, 6, 2, 5]] } },
  noise: { 3: { tables: [[15, 16, 21, 2, 6]] }, 6: { tables: [[14, 15, 20, 2, 3]] } },
  mirror: { 6: { tables: [[40, 41, 44, 2, 7]] } },
  lm7805: { 6: { tables: [[24, 25, 33, 1, 4]] } },
  nbr5410: { 3: { hide: [[16, 7, 16, 7]], tables: [[10, 11, 15, 4, 7], [0, 20, 20, 4, 7]] } },
  lm741: { 2: { tables: [[197, 198, 217, 1, 4]] }, 16: { tables: [[7, 8, 16, 1, 5], [22, 23, 42, 1, 5]] } },
  magreg: { 9: { tables: [[5, 6, 90, 1, 16, 16]] } },
  magaudio: { 9: { tables: [[5, 6, 90, 1, 16, 16]] } },
  tia: { 5: { tables: [[5, 6, 12, 2, 9]] } },
  heatsink: { 12: { tables: [[24, 25, 29, 1, 4]] } },
  discr: { 2: { tables: [[17, 18, 21, 2, 5]] }, 3: { tables: [[10, 11, 16, 2, 7], [20, 21, 26, 2, 7]] }, 4: { tables: [[14, 15, 20, 2, 7]] } },
};
const layoutOf = (B, s) => (LAYOUT[B.id] || {})[s] || {};
// fields left blank on purpose: the sentence of the sheet that says why stands out above them. rows: [first, last] blank fields;
// msg: [row, col] of the sentence; it takes the place of its own row while the fields are blank
const WHY_BLANK = { ldo: { 8: { rows: [18, 20], col: 4, msg: [21, 4] } } };
const whyOf = (B, s) => (WHY_BLANK[B.id] || {})[s] || null;
const whyOn = (B, s, W) => B.v(XL.cid(s, W.rows[0], W.col)) === '';
function whyHtml(B, s, sg) {   // goes right before the first of the blank fields
  const W = whyOf(B, s), v = sg.vals[0];
  return W && v && v.r === W.rows[0] ? `<div class="why" role="note" hidden>${icon(IC.info)}<span></span></div>` : '';
}
function whyFill(B, root) {
  const W = whyOf(B, calc.s), el = W && root.querySelector('.why');
  if (!el) return;
  const on = whyOn(B, calc.s, W), row = (r, c) => { const x = root.querySelector(`[data-cid="${XL.cid(calc.s, r, c)}"]`); return x && x.closest('.it'); };
  el.hidden = !on;
  el.querySelector('span').textContent = on ? fixTxt(B, String(B.v(XL.cid(calc.s, W.msg[0], W.msg[1])))) : '';
  const m = row(W.msg[0], W.msg[1]); if (m) m.hidden = on;
  for (let r = W.rows[0]; r <= W.rows[1]; r++) {
    const it = row(r, W.col); if (!it) continue;
    it.classList.toggle('na', on);
    if (on) { it.querySelector('.v').textContent = '—'; const u = it.querySelector('.u'); if (u) u.textContent = ''; }
  }
}
// fields that only count for one item of a list: hidden while another one is chosen. sel: [row, col] of the list; rows: [first, last]
// of the fields, which count for the list's last item ("Outra") and for a value that is not in the list
const ONLY_LAST = { ldo: { 4: { sel: [4, 4], rows: [5, 6] } } };
function onlyLast(B, root) {
  const W = (ONLY_LAST[B.id] || {})[calc.s]; if (!W) return;
  const o = dvOpts(B, (B.meta.sheets[calc.s].dv || []).find(d => d.r[0] === W.sel[0] && d.r[1] === W.sel[1])), i = o.indexOf(String(B.consts.get(XL.cid(calc.s, ...W.sel))));
  for (let r = W.rows[0]; r <= W.rows[1]; r++) { const x = root.querySelector(`[data-cid="${XL.cid(calc.s, r, W.sel[1])}"]`), it = x && x.closest('.it'); if (it) it.hidden = i >= 0 && i < o.length - 1; }
}
// the options of a list: typed in the validation, or read from cells of the workbook
function dvOpts(B, dv) {
  if (!dv) return [];
  if (!dv.expr) return dv.list || [];
  const a = B.eval(dv.expr); return (Array.isArray(a) ? a.flat() : [a]).filter(x => x !== null && x !== '').map(x => String(x));
}
// the amplifiers' tab that asks what the designer wants and answers with the values of the Principal/Main tab.
// L: rows of its sections (verdict, values, last value, step-by-step calculation, which stays out of the form)
function guideOf(B) {
  if (B._guide !== undefined) return B._guide;
  const s = B.meta.sheets.findIndex(x => /^(Guia|Guide)$/.test(x.name)), main = B.meta.sheets.findIndex(x => /^(Principal|Main)$/.test(x.name));
  if (s < 0 || main < 0) return B._guide = null;
  const at = re => { const c = B.meta.sheets[s].cells.find(c => c[1] === 1 && typeof c[4] === 'string' && re.test(c[4])); return c ? c[0] : 0; };
  const g = { s, main, ask: at(/^(O que você quer\?|What do you want\?)$/), ver: at(/^(O pedido pode ser atendido\?|Can the request be met\?)$/), q: at(/^(Ponto quiescente proposto|Proposed quiescent point)$/), val: at(/^(Valores para a aba Principal|Values for the Main tab)$/), calc: at(/^(Cálculo passo a passo|Step-by-step calculation)$/) };
  g.fill = B.meta.sheets[s].cells.filter(c => c[1] === 4 && c[0] > g.val && c[0] < g.calc && /^[A-Z]\d+$/.test(c[4])).map(c => ({ from: XL.cid(s, c[0], 2), to: XL.cid(main, +c[4].slice(1), c[4].charCodeAt(0) - 64), r: c[0] }));
  g.end = Math.max(...g.fill.map(x => x.r));
  return B._guide = g;
}
const guideHide = g => [[1, 1, 2, 9], ...[g.ask, g.ver, g.q, g.val].map(r => [r, 2, r, 9]), [g.val, 4, g.end, 4], [g.end + 1, 1, 9999, 99]];
// was any of its questions answered? (an untouched guide has nothing to do with the design on the other tabs)
const guideUsed = B => { const g = guideOf(B); return !!g && Object.keys(STO.vals(B.key)).some(n => Math.floor((STO.cellOf(B.id, n) || 0) / 1e7) === g.s); };
const guideCard = (id, ic, a, b) => `<button type="button" class="gcard gd" id="${id}">${icon(ic)}<span><b>${esc(T(a))}</b><small>${esc(T(b))}</small></span><i>›</i></button>`;
function guideFill() {
  const B = calc.B, g = guideOf(B), vals = g.fill.map(x => B.v(x.from));
  if (vals.some(v => typeof v !== 'number' || !isFinite(v))) { toast(T('gdBad')); return; }
  if (statusClass(B.v(XL.cid(g.s, g.ver + 1, 2)), '') === 'bad' && !confirm(T('gdFar'))) return;
  const q = guideAsk(B, g), ser = /^E(12|24)$/.test(q.ser) ? q.ser : '';
  B._undo = g.fill.map(x => [x.to, B.consts.get(x.to)]); B._undoSer = LS.get('eser_' + B.id, null);
  if (ser) guideSer(B, ser);
  g.fill.forEach((x, i) => B.set(x.to, +vals[i].toPrecision(ser ? 12 : 6))); B.calc();
  guideSettle(B, g, vals, ser);
  guidePut(B, g.fill.map(x => [x.to, B.consts.get(x.to)]));
  B._gdMsg = guideMsg(B, g, q.gain);
  replaceRoute(`#/c/${calc.id}/${g.main}`, 1); window.scrollTo(0, 0);
}
// the answers that the filling needs: series of the components and gain at the load (followers have no gain question)
function guideAsk(B, g) {
  const at = re => { const c = B.meta.sheets[g.s].cells.find(c => c[1] === 1 && c[0] > g.ask && c[0] < g.ver && typeof c[4] === 'string' && re.test(c[4])); return c ? B.v(XL.cid(g.s, c[0], 2)) : null; };
  return { ser: at(/^(Valores dos componentes|Component values)$/), gain: at(/^(Ganho desejado|Desired gain)/) };
}
function guideSer(B, ser) {
  if (ser) LS.set('eser_' + B.id, ser); else localStorage.removeItem('eser_' + B.id);
  for (const L of ['pt', 'en']) { const o = books[B.id + '_' + L]; if (o) { applySeries(o); o.calc(); o._wide = null; } }
}
// chosen value ← value the Principal/Main tab calculates for it, again and again until nothing changes: each chosen resistor
// moves the quiescent point and, with it, the value calculated for the others. ser: 'E12', 'E24' or '' (exact values)
function guideSettle(B, g, vals, ser) {
  const cells = B.meta.sheets[g.main].cells, lab = r => { const c = cells.find(c => c[0] === r && c[1] === 1); return c ? String(c[4]) : ''; };
  const pairs = [], caps = devPairs(B, g.main).filter(p => p.cap).map(p => [p.inp.id, p.th.id]).filter(p => g.fill.some(x => x.to === p[0]));
  g.fill.forEach((x, i) => {
    const r = Math.floor(x.to / 1000) % 10000, l = lab(r);
    if (x.to % 1000 !== 2 || r < 21 || !(vals[i] > 0)) return;   // 0: resistor left out (self-bias, no R_BE)
    if (/^(Escolha|Choose)/.test(l) && cells.some(k => k[0] === r - 1 && k[1] === 2 && k[4] === 'f')) pairs.push([x.to, XL.cid(g.main, r - 1, 2)]);
    else if (/^(Resistor de (dreno|fonte)|(Drain|Source) resistor)$/.test(l)) { const t = cells.find(k => k[1] === 1 && String(k[4]).startsWith(l + ' (t')); if (t) pairs.push([x.to, XL.cid(g.main, t[0], 2)]); }
  });
  const T0 = ser ? [...ESER[ser].map(Number).filter(m => m >= 1 && m < 10), 10] : null;
  const round = (v, up) => {
    if (!T0) return +v.toPrecision(6);
    const d = 10 ** Math.floor(Math.log10(v) + 1e-9), m = v / d;
    const b = up ? T0.find(x => x >= m * (1 - 1e-6)) || 10 : T0.reduce((a, x) => Math.abs(Math.log(x / m)) < Math.abs(Math.log(a / m)) ? x : a);
    return +(b * d).toPrecision(6);
  };
  const good = t => typeof t === 'number' && isFinite(t) && t > 0, now = () => pairs.map(p => B.consts.get(p[0]));
  const err = () => pairs.reduce((a, p) => a + (good(B.v(p[1])) ? Math.abs(Math.log(B.consts.get(p[0]) / B.v(p[1]))) : 9), 0);
  const seen = []; let best = { e: err(), v: now() };
  for (let n = 0; n < 60; n++) {
    let ch = false;
    for (const [c, t] of pairs) {
      const v = B.v(t); if (!good(v)) continue;
      const w = round(v); if (Math.abs(w / B.consts.get(c) - 1) > 1e-9) { B.set(c, w); B.calc(); ch = true; }
    }
    if (!ch) { if (err() < 9 || best.e >= 9) best = null; break; }   // settled; rounding that left a resistor without a solution goes back to the best set
    const k = now().join(), e = err();
    if (e < best.e || best.e >= 9) best = { e, v: now() };
    if (seen.includes(k)) break;   // two neighbouring values taking turns: the closest set stays
    seen.push(k);
  }
  if (best) { pairs.forEach((p, i) => B.set(p[0], best.v[i])); B.calc(); }
  for (const [c, t] of caps) { const v = B.v(t); if (good(v) && (!ser || B.consts.get(c) < v * 0.999)) B.set(c, round(v, true)); }
  B.calc();
}
// what became of the gain that was asked for: the field of the Principal/Main tab is the gain without a load
function guideMsg(B, g, ask) {
  if (typeof ask !== 'number') return '';
  const cells = B.meta.sheets[g.main].cells, f = v => fmtG(v, B.lang);
  const tot = cells.find(c => c[1] === 4 && /^(Ganho de tensão total|Overall voltage gain)$/.test(c[4])), got = tot && B.v(XL.cid(g.main, tot[0], 5));
  if (typeof got !== 'number' || !isFinite(got)) return '';
  const fld = cells.find(c => c[1] === 1 && /^(Ganho desejado|Desired gain)/.test(c[4])), v = fld && B.v(XL.cid(g.main, fld[0], 2));
  return T('gdGain')(f(ask), f(Math.abs(got))) + (typeof v === 'number' ? ' ' + T('gdGainF')(f(v)) : '');
}
const fmtG = (v, l) => { const t = String(+v.toPrecision(3)); return l === 'pt' ? t.replace('.', ',') : t; };
function guidePut(B, list) {
  let ok = true;
  for (const [c, v] of list) { B.set(c, v); ok = STO.set(B, c, v) && ok; }
  if (!ok) toast(T('saveFail'));
  B._last = null; LS.set('lf_' + B.key, null); B.calc();
}
function bindGuide(body, B) {
  const on = (id, f) => { const b = body.querySelector('#' + id); if (b) b.onclick = f; };
  on('gdgo', () => replaceRoute(`#/c/${calc.id}/${guideOf(B).s}`, -1));
  on('gdfill', guideFill);
  on('gdundo', () => { guidePut(B, B._undo); guideSer(B, B._undoSer); B._undo = null; B._gdMsg = ''; renderSheet(); toast(T('gdBack')); });
}
function sheetModel(B, s) {
  const sh = B.meta.sheets[s];
  if (sh._model) return sh._model;
  const hc = new Set(sh.hc), hr = new Set(sh.hr);
  const gd = guideOf(B), hidden = gd && gd.s === s ? guideHide(gd) : layoutOf(B, s).hide || [];
  const merges = {};
  for (const m of sh.merges) merges[m[0] + ',' + m[1]] = m;
  const rows = new Map();
  for (const c of sh.cells) {
    const [r, col, st, nf, v0, inp] = c;
    const v = v0 === '\u0001f' ? 'f' : v0;   // a literal text "f" (escaped: 'f' marks a formula)
    if (hr.has(r) || hc.has(col) || hidden.some(h => r >= h[0] && col >= h[1] && r <= h[2] && col <= h[3])) continue;
    // the Principal/Main tab opens with the name of the workbook in A1: the app title already says it
    if (r === 1 && col === 1 && typeof v0 === 'string' && !inp && /^(Principal|Main)$/.test(sh.name)) continue;
    const isF = v0 === 'f';
    if (!isF && !inp && (v === null || v === undefined || v === '')) continue;   // an empty input cell stays (blank point of a table)
    const cell = { r, c: col, st, nf, f: isF, inp: !!inp, auto: inp === 2, id: XL.cid(s, r, col), m: merges[r + ',' + col] };
    if (!rows.has(r)) rows.set(r, []);
    rows.get(r).push(cell);
  }
  for (const a of rows.values()) a.sort((x, y) => x.c - y.c);
  // DV lookup
  const dvs = sh.dv || [];
  for (const a of rows.values()) for (const c of a) {
    for (const d of dvs) if (c.r >= d.r[0] && c.r <= d.r[2] && c.c >= d.r[1] && c.c <= d.r[3]) { c.dv = d; if (!c.f) c.inp = true; }
  }
  const cm = {};
  for (const k in (sh.cm || {})) { const m = k.match(/^([A-Z]+)(\d+)$/); let n = 0; for (const ch of m[1]) n = n * 26 + ch.charCodeAt(0) - 64; cm[XL.cid(s, +m[2], n)] = sh.cm[k]; }
  sh._model = { rows: [...rows.keys()].sort((a, b) => a - b).map(r => rows.get(r)), cm };
  return sh._model;
}
const INFILL = new Set(['FFF2CC', 'FFF6D9', 'FFF9E6', 'FFFF99', 'FFEB9C', 'FFFFCC', 'FFF4CC']);
function kindOf(B, c, next, sty) {
  if (c.inp) return 'in';
  const st = B.meta.styles[c.st];
  if (!c.f) {
    const v = B.consts.get(c.id);
    return (typeof v === 'string') ? 'txt' : 'out';
  }
  const v = B.v(c.id);
  if (typeof v === 'string' && v !== '' && !st.bg && next && next.k !== 'txt') return 'txt';
  if (typeof v === 'string' && v.length > 50 && !next) return 'txt';
  return 'out';
}
function textOf(B, c) { const v = c.f ? B.v(c.id) : B.consts.get(c.id); return c.f ? fixTxt(B, fmt(B, v, c.nf)) : (typeof v === 'string' ? fixTxt(B, v) : fmt(B, v, c.nf)); }

// ---- display fixes for the PT workbooks (missing accents, a few translation slips) — formulas are untouched
const PT_PHRASES = [
  [/Existem vários compromissos neste circuito, como em/g, 'Existem várias trocas neste circuito, como em'],
  [/\bBom projeto!/g, 'Bons projetos!'],
  [/\bo EC e inversor/g, 'o EC é inversor'], [/a linha cheia e a reta/g, 'a linha cheia é a reta'], [/a tracejada e a reta/g, 'a tracejada é a reta'],
  [/^Total collector current$/, 'Corrente total de coletor'], [/^Maximum values$/, 'Valores máximos'],
  [/^Percentage of source signal into amplifier$/, 'Porcentagem do sinal da fonte que entra no amplificador'],
];
const PT_WORDS = {
  analise: 'análise', automatico: 'automático', avanco: 'avanço', calibracao: 'calibração', capacitancia: 'capacitância', catodo: 'cátodo',
  celulas: 'células', conveccao: 'convecção', decomposicao: 'decomposição', eficiencia: 'eficiência', forcada: 'forçada', formulas: 'fórmulas',
  frequencia: 'frequência', indutancia: 'indutância', maxima: 'máxima', maximo: 'máximo', medicao: 'medição', minimo: 'mínimo', minima: 'mínima',
  nucleo: 'núcleo', operacao: 'operação', otimizacao: 'otimização', polarizacao: 'polarização', possivel: 'possível', potencia: 'potência',
  proximo: 'próximo', proxima: 'próxima', referencias: 'referências', residuo: 'resíduo', resistencia: 'resistência', saida: 'saída', saidas: 'saídas',
  saturacao: 'saturação', tensao: 'tensão', transicao: 'transição', validacao: 'validação', nao: 'não', sao: 'são', tambem: 'também', voce: 'você',
};
const PT_WRE = new RegExp('\\b(' + Object.keys(PT_WORDS).join('|') + ')\\b', 'gi');
const fixCache = new Map();
function fixPT(s) {
  if (typeof s !== 'string' || s.length < 2) return s;
  let r = fixCache.get(s); if (r !== undefined) return r;
  r = s;
  for (const [re, to] of PT_PHRASES) r = r.replace(re, to);
  r = r.replace(PT_WRE, w => { const a = PT_WORDS[w.toLowerCase()]; return w === w.toUpperCase() ? a.toUpperCase() : w[0] === w[0].toUpperCase() ? a[0].toUpperCase() + a.slice(1) : a; });
  if (fixCache.size > 20000) fixCache.clear();
  fixCache.set(s, r); return r;
}
// the app presents each workbook as a calculator: "planilha"/"spreadsheet" reads "calculadora"/"calculator" (xlsx unchanged)
const caseAs = (w, a) => w === w.toUpperCase() ? a.toUpperCase() : w[0] === w[0].toUpperCase() ? a[0].toUpperCase() + a.slice(1) : a;
function appWord(B, s) {
  if (B.lang === 'pt') return /planilh/i.test(s) ? s.replace(/\bplanilha(s?)\b/gi, (w, pl) => caseAs(w, 'calculadora' + pl)) : s;
  return /spreadsheet|workbook/i.test(s) ? s.replace(/\b(?:spreadsheet|workbook)(s?)\b/gi, (w, pl) => caseAs(w, 'calculator' + pl)) : s;
}
function fixTxt(B, s) {
  if (typeof s !== 'string') return s;
  if (B.lang === 'pt') s = fixPT(s);
  s = appWord(B, s);
  s = s.replace('mostra os valores prontos para copiar para a aba Principal', 'preenche a aba Principal com o projeto').replace('shows the values ready to copy to the Main tab', 'fills in the Main tab with the design');   // here a button copies them
  if (s === 'E24' || /\bE12\b.*\bE24\b/s.test(s) && !/^\s*(Valor comercial|Nearest standard)/m.test(s)) return supUnit(s.replace(/ -> /g, ' → '));   // the guide's own choice of series
  if (B._ser && B._ser !== 'E24') s = s.replace(/\bE24\b/g, B._ser);
  // the how-to text explains the choice instead of naming one series (the workbooks only have E24)
  if (B._ser && /E(12|24)/.test(s)) s = s.replace(/Valor comercial(?: mais próximo)? \(E\d+\): a \S+ sugere o valor (?:comercial )?E\d+ mais próximo para ([^.]+)\./, 'Valor comercial mais próximo: a calculadora sugere o valor mais próximo da série escolhida, E12 ou E24, para $1. Para trocar de série, use os botões E12 e E24 no título dessa seção ou o menu ⋮.')
    .replace(/Nearest standard value \(E\d+\): the \S+ suggests the closest E\d+ commercial value for ([^.]+)\./, 'Nearest standard value: the calculator suggests the closest value of the chosen series, E12 or E24, for $1. To change the series, use the E12 and E24 buttons in the title of that section or the ⋮ menu.');
  s = s.replace(/(abaixo de|below) 1E(\d+)\b/g, (w, q, e) => q + ' 10' + SUPD(+e));
  return supUnit(s.replace(/ -> /g, ' → '));
}
// area / volume units typed as mm2, cm3, in2 … in the workbooks read mm², cm³, in² in the app
const SUP_RE = /(^|[^A-Za-z0-9_À-ÿ\u0370-\u03ff]|Ae_|_(?=[cm]m))(mm|cm|dm|km|m|µm|μm|um|in|ft)([234])(?![\w.,]?\d)\b|(H\/)(N)(2)\b/g;
// integer powers typed with a caret: Vov^2 → Vov², z^-1 → z⁻¹ (the other exponents become <sup> in MathText.sup)
const CAR_RE = /\^([-−]?)(\d)(?![\d.,]?\d|[A-Za-z(])/g;
function supUnit(s) {
  if (typeof s !== 'string') return s;
  if (/[A-Za-z][234]/.test(s)) s = s.replace(SUP_RE, (w, p, u, d, p2, u2, d2) => (u ? p + u : p2 + u2) + '²³⁴'[(d || d2) - 2]);
  return s.includes('^') ? s.replace(CAR_RE, (w, g, d) => (g ? '⁻' : '') + '⁰¹²³⁴⁵⁶⁷⁸⁹'[d]) : s;
}
const escSup = s => window.MathText ? MathText.sup(esc(supUnit(s))) : esc(s);

// ---- commercial series (amplifier workbooks keep an E24 lookup table in _e24lb/_e24m; the app can swap in E12)
const ESER = {
  E12: [1, 1.2, 1.5, 1.8, 2.2, 2.7, 3.3, 3.9, 4.7, 5.6, 6.8, 8.2],
  E24: [1, 1.1, 1.2, 1.3, 1.5, 1.6, 1.8, 2, 2.2, 2.4, 2.7, 3, 3.3, 3.6, 3.9, 4.3, 4.7, 5.1, 5.6, 6.2, 6.8, 7.5, 8.2, 9.1],
};
function seriesRange(B, nm) {
  const t = B.meta.names && B.meta.names[nm]; if (!t) return null;
  const m = t.replace(/^=/, '').match(/^'?(.+?)'?!\$([A-Z]+)\$(\d+):\$([A-Z]+)\$(\d+)$/); if (!m) return null;
  const s = B.sidx[m[1].toLowerCase()]; if (s === undefined) return null;
  let c = 0; for (const ch of m[2]) c = c * 26 + ch.charCodeAt(0) - 64;
  return { s, c, r1: +m[3], r2: +m[5] };
}
function hasSeries(B) { return !!(seriesRange(B, '_e24lb') && seriesRange(B, '_e24m')); }
function applySeries(B) {
  if (!hasSeries(B)) return;
  const ser = LS.get('eser_' + B.id, 'E24');
  const lb = seriesRange(B, '_e24lb'), mm = seriesRange(B, '_e24m');
  const n = lb.r2 - lb.r1 + 1;
  const V = ESER[ser] || ESER.E24;
  const rows = V.map((v, i) => [i ? Math.sqrt(V[i - 1] * v) : 1, v]);
  rows.push([Math.sqrt(V[V.length - 1] * 10), 10]);
  if (rows.length > n) return;   // table too short for this series: keep the workbook's own
  while (rows.length < n) rows.push(rows[rows.length - 1]);
  rows.forEach(([b, v], i) => { B.set(XL.cid(lb.s, lb.r1 + i, lb.c), b); B.set(XL.cid(mm.s, mm.r1 + i, mm.c), v); });
  B._ser = ser;
}

// ---- units: take "[V]" / "(dB)" out of the label, or infer the SI unit from the quantity name
const UNIT_TOK = /^(?:[pnµumkMG]?(?:V|A|W|Ω|F|H|Hz|s|VA|Wb|T)|[pnµumk]?[VA] RMS|V\/µA|dB|dBm|dBm\/Hz|dBc|°C|K|%|ppm|V\/V|A\/V|A\/W|V\/A|rad\/s|°|°C\/W|K\/W|W\/K|mm²|mm|cm|m|kg|g|Ω\/m|Ω·m|nV\/√Hz|pA\/√Hz|fA\/√Hz|V\/°C|V\/µs|V\/s|A\/m|T|mT|µH|nH|kHz|MHz|GHz)$/;
// a short text right after a value is its unit only if it looks like one ("Tab 07." is a note)
// a formula is not one either ("√(2q·I·B_n)", "Vce_q/Ic_q")
function looksUnit(t) { t = String(t).trim(); return UNIT_TOK.test(t) || /^V (DC|CC|CA|AC)$/.test(t) || (t.length <= 12 && !/\s|_|^[√(]/.test(t) && !/[.:;!?]$/.test(t)) || /^[a-zA-Zµ°Ω%\/·²³^-]{1,6}\s?[\/·]\s?[a-zA-Zµ°Ω√²³]{1,6}$/.test(t); }
// a value whose workbook gives no unit anywhere: tools/unidades.json declares it by label (no guessing from the text)
const unitGuess = (lab, isTxt) => isTxt ? '' : (window.UNITS || {})[lab.trim()] || '';
function segUnit(B, sg) {
  let lab = sg.label ? textOf(B, sg.label) : '';
  if (sg.units.length) { const u = textOf(B, sg.units[0]); return { lab, unit: u === 'menu' ? '' : u }; }   // "menu" beside a list is not a unit
  const v = sg.vals[0];
  if (!v) return { lab, unit: '' };
  const code = B.meta.fmts[v.nf] || '';
  const val = v.f ? B.v(v.id) : B.consts.get(v.id);
  const isTxt = v.inp ? (!isNumCell(B, v) || v.dv) : typeof val === 'string';
  if (isTxt || /"[^"]+"|%/.test(code.replace(/\[[^\]]*\]/g, ''))) return { lab, unit: '' };
  const m = lab.match(/\s*[[(]\s*([^\])]{1,9}?)\s*[\])]\s*(?=$|\s{2}|\s*\()/);
  if (m && UNIT_TOK.test(m[1])) return { lab: (lab.slice(0, m.index) + lab.slice(m.index + m[0].length)).replace(/\s{2,}/g, '  ').trim(), unit: m[1] };
  return { lab, unit: unitGuess(lab, isTxt) };
}

const NUM_TITLE = /^\d+ · /;
// a title typed between the rows of a table ("2) NÚCLEO", "B · SATURAÇÃO"): bold or filled, short, not a sentence nor a list entry
function isSecTitle(B, sg) {
  if (!sg.textOnly || sg.texts.length !== 1) return false;
  const c = sg.texts[0], st = B.meta.styles[c.st], t = String(textOf(B, c)).trim();
  const fill = st.bg && st.bg !== 'FFFFFF' && !INFILL.has(st.bg);
  if (NUM_TITLE.test(t)) return (st.b || fill) && t.length <= 400;
  if (t.length > 60 && /[.:] [A-ZÀ-Ý]/.test(t)) return false;
  return (st.b || fill) && !st.i && t.length > 1 && t.length <= 130 && !/^[•▸▶►→*\-–—\[]/.test(t) && !/[.;:]$/.test(t);
}
// such a table becomes one section per title, each with its own table, so every title opens and closes
function splitTable(B, t) {
  const at = t.rows.map((sg, i) => i).filter(i => isSecTitle(B, t.rows[i]));
  if (!at.length) return [t];
  const out = [], cuts = [...new Set([0, ...at, t.rows.length])];
  const text = sg => ({ type: 'text', seg: sg, r: sg.r, c1: t.c1, role: 'note' });
  const title = sg => {   // "4 · TABELA — D a I: perda. A cada carga…": the sentences after the title read as a note under it
    const x = String(textOf(B, sg.texts[0])).trim(), k = NUM_TITLE.test(x) && x.length > 60 ? x.search(/[.] /) : -1, b = { ...text(sg), role: 'title' };
    return k < 0 ? [b] : [{ ...b, own: x.slice(0, k) }, { ...text(sg), own: x.slice(k + 1).trim() }];
  };
  const note = sg => sg.textOnly && sg.texts.length === 1;
  const cols = sg => sg.vals.map(v => v.c);
  for (let k = 0; k + 1 < cuts.length; k++) {
    let rows = t.rows.slice(cuts[k], cuts[k + 1]);
    if (at.includes(cuts[k])) out.push(...title(rows.shift()));
    const post = [];
    while (rows.length && note(rows[0]) && !(k === 0 && t.hdr.length)) out.push(text(rows.shift()));
    while (rows.length && note(rows[rows.length - 1])) post.unshift(text(rows.pop()));
    if (rows.length) {
      let hdr = [];
      if (k === 0) hdr = t.hdr;
      else if (rows.length > 1 && rows[0].textOnly && rows[0].texts.length > 1) hdr = [rows.shift()];
      else if (t.hdr.length) {   // the columns of the first header still hold here (one per candidate): say them again
        const hc = t.hdr.flatMap(h => [h.label, ...h.vals, ...h.texts].filter(Boolean).map(c => c.c)).filter(c => c > t.labelCol), has = new Set(rows.flatMap(cols));
        const n = hc.filter(c => has.has(c)).length;
        if (n > 1 && n >= hc.length - 2 && !rows.some(sg => sg.textOnly && sg.texts.length > 1) && rows.some(sg => cols(sg).length > 1)) hdr = t.hdr;
      }
      out.push({ type: 'table', split: true, rows, hdr, c1: t.c1, c2: t.c2, r: k === 0 ? t.r : rows[0].r, labelCol: t.labelCol });
    }
    out.push(...post);
  }
  return out;
}
function analyze(B, s) {
  const M = sheetModel(B, s);
  const styles = B.meta.styles;
  const segsByRow = [];
  const end = x => x.m ? x.m[3] : x.c;
  // kinds (right to left so 'next' is known)
  for (const row of M.rows) for (let i = row.length - 1; i >= 0; i--) { const nx = row[i + 1]; row[i].k = kindOf(B, row[i], nx && nx.c - end(row[i]) <= 1 ? nx : null); }
  // the tables declared in LAYOUT leave the rows before anything is guessed
  const forced = (layoutOf(B, s).tables || []).map(([h, r1, r2, c1, c2, nc]) => {
    const t = { type: 'table', forced: true, hdr: [], rows: [], h, r1, r2, c1, c2, labelCol: c1 };
    for (const row of M.rows) {
      const r = row[0].r; if (r !== h && (r < r1 || r > r2)) continue;
      const cs = row.filter(c => c.c >= c1 && c.c <= c2 && (c.inp || c.f || String(textOf(B, c)).trim())); if (!cs.length) continue;
      const sg = { label: null, vals: [], units: [], notes: [], texts: [], c1, c2, r };
      if (r === h) { sg.textOnly = true; sg.texts = cs; t.hdr.push(sg); } else { sg.label = cs[0].c === c1 ? cs[0] : null; sg.vals = cs.filter(c => c !== sg.label && c.c !== nc); sg.notes = cs.filter(c => c.c === nc); t.rows.push(sg); }
    }
    return t;
  });
  const inForced = c => forced.some(t => c.c >= t.c1 && c.c <= t.c2 && (c.r === t.h || (c.r >= t.r1 && c.r <= t.r2)));
  let srcRows = forced.length ? M.rows.map(a => a.filter(c => !inForced(c))).filter(a => a.length) : M.rows;
  // highlight cards: a filled row of names over a filled row with one result under each ("INDUTÂNCIA L | ESPIRAS N"): name and value
  const cards = [], bgOf = c => { const x = styles[c.st].bg; return x && x !== 'FFFFFF' ? x : null; };
  for (let i = 0; i + 1 < srcRows.length; i++) {
    const a = srcRows[i], v = srcRows[i + 1];
    if (a.length < 2 || a.length !== v.length || v[0].r !== a[0].r + 1 || !a.every((c, k) => c.c === v[k].c && !c.f && !c.inp && c.k === 'txt' && v[k].f && bgOf(c) && bgOf(c) === bgOf(v[k]) && end(c) === end(v[k])) || !a.some(c => c.m)) continue;
    a.forEach((c, k) => cards.push({ type: 'item', seg: { label: c, vals: [v[k]], units: [], notes: [], texts: [], c1: c.c, c2: end(c), r: c.r }, r: c.r + k * 0.01, c1: a[0].c }));
    srcRows = srcRows.filter(x => x !== a && x !== v); i--;
  }
  // a column of symbols between the name and the value ("Tensão de saída | Vout | 3,3 | V"): the symbol belongs to the name,
  // it is not a unit in front of the value. Recognised when the column repeats the pattern and units sit after the values.
  const symCols = new Set();
  {
    const cand = new Map(), withUnit = new Map();
    for (const row of srcRows) for (let i = 1; i + 1 < row.length; i++) {
      const a = row[i - 1], c = row[i], v = row[i + 1], u = row[i + 2];
      if (a.k !== 'txt' || c.k !== 'txt' || v.k === 'txt' || c.m || c.c - end(a) !== 1 || v.c - c.c !== 1) continue;
      const t = String(textOf(B, c)).trim();
      if (!t || t.length > 10 || /\s/.test(t)) continue;
      cand.set(c.c, (cand.get(c.c) || 0) + 1);
      if (u && u.k === 'txt' && u.c - end(v) === 1 && looksUnit(textOf(B, u))) withUnit.set(c.c, (withUnit.get(c.c) || 0) + 1);
    }
    for (const [col, n] of cand) if (n >= 4 && (withUnit.get(col) || 0) >= 2) symCols.add(col);
  }
  // a form whose names and values have an empty spacer column between them ("Queda fixa | (vazio) | 0,05 | V | nota"):
  // the value still belongs to the name on its left. Recognised per name column, when the sheet repeats it.
  const gapCols = new Set();
  {
    const cand = new Map();
    for (const row of srcRows) if (row.length >= 2) {
      const a = row[0], v = row[1];   // only the first cell of a row is a name; a note further right is not
      const w = row[2];   // a single value per row (a unit or note may follow); a row of several values is a table
      if (a.k === 'txt' && v.k !== 'txt' && !a.m && v.c - end(a) === 2 && !(w && w.k !== 'txt' && w.c - end(v) === 1) && String(textOf(B, a)).trim()) cand.set(a.c, (cand.get(a.c) || 0) + 1);
    }
    for (const [col, n] of cand) if (n >= 4) gapCols.add(col);
  }
  for (const row of srcRows) {
    const segs = []; let cur = null;
    for (let i = 0; i < row.length; i++) {
      const c = row[i], nx = row[i + 1], nx2 = row[i + 2];
      if (c.k === 'txt') {
        const txt = textOf(B, c);
        if (!String(txt).trim()) continue;   // a cell holding only spaces
        const gapVal = nx && nx.k !== 'txt' && nx.c - end(c) === 2 && i === 0 && gapCols.has(c.c) && !c.m && !(nx2 && nx2.k !== 'txt' && nx2.c - end(nx) === 1);
        const nextVal = nx && nx.k !== 'txt' && (nx.c - end(c) <= 1 || gapVal);
        const unitThenVal = nx && nx.k === 'txt' && nx.c - end(c) === 1 && textOf(B, nx).length <= 10 && (!c.m || looksUnit(textOf(B, nx))) && nx2 && nx2.k !== 'txt' && nx2.c - nx.c === 1;
        const asUnit = cur && !cur.textOnly && cur.vals.length && !cur.units.length && c.c - cur.c2 === 1 && txt.length <= 14 && !B.meta.styles[c.st].b && looksUnit(txt);
        if (asUnit) { cur.units.push(c); cur.c2 = c.c; continue; }
        if (nextVal || unitThenVal) {
          cur = { label: c, vals: [], units: [], notes: [], texts: [], c1: c.c, c2: end(c) + (gapVal && !unitThenVal ? 1 : 0), r: c.r };
          segs.push(cur);
          if (unitThenVal && symCols.has(nx.c)) { const t = String(textOf(B, nx)).trim(); if (t !== '-') cur.sym = nx; cur.c2 = end(nx); i++; }
          else if (unitThenVal) { cur.units.push(nx); i++; cur.preUnit = true; cur.c2 = end(nx); }
          continue;
        }
        const cst = B.meta.styles[c.st];
        const hdrLike = (cst.b || (cst.bg && cst.bg !== 'FFFFFF' && !INFILL.has(cst.bg))) && !(cur && cur.label && cst.bg === B.meta.styles[cur.label.st].bg && !cst.b);
        // a note belongs to the item beside it, not to one several empty columns away (F13:P13 under a table)
        if (cur && cur.vals.length && !cur.textOnly && !hdrLike && c.c - cur.c2 <= 2) {
          if (txt.length <= 14 && looksUnit(txt) && cur.units.length < 1 && c.c - cur.c2 <= 2) cur.units.push(c); else cur.notes.push(c);
          cur.c2 = c.c; continue;
        }
        if (cur && cur.textOnly && c.c - cur.c2 <= 1 && !c.m && !cur.texts[cur.texts.length - 1].m) { cur.texts.push(c); cur.c2 = end(c); continue; }
        cur = { textOnly: true, texts: [c], c1: c.c, c2: end(c), r: c.r, vals: [], units: [], notes: [] };
        segs.push(cur); continue;
      }
      if (cur && !cur.textOnly && !cur.notes.length && c.c - cur.c2 <= 1 && !(cur.units.length && !cur.preUnit)) { cur.vals.push(c); cur.c2 = end(c); continue; }
      if (cur && !cur.textOnly && !cur.label && c.c - cur.c2 <= 1) { cur.vals.push(c); cur.c2 = end(c); continue; }
      cur = { label: null, vals: [c], units: [], notes: [], texts: [], c1: c.c, c2: end(c), r: c.r };
      segs.push(cur);
    }
    const segs2 = [];
    for (const sg of segs) {
      const allStr = !sg.textOnly && sg.vals.length >= 2 && sg.vals.every(v => !v.inp && typeof (v.f ? B.v(v.id) : B.consts.get(v.id)) === 'string');
      const bg0 = c => styles[c.st].bg || '', verdicts = allStr && sg.vals.length > 3 && sg.label && bg0(sg.label) !== bg0(sg.vals[0]);   // "Situação | APROVADO | REPROVADO…": a row of results
      if (verdicts) segs2.push(sg);
      else if (allStr && sg.vals.length > 3) {
        // a row of computed captions (e.g. candidate names) behaves like a header row
        segs2.push({ textOnly: true, texts: [...(sg.label ? [sg.label] : []), ...sg.vals, ...sg.units, ...sg.notes].sort((a, b) => a.c - b.c), c1: sg.c1, c2: sg.c2, r: sg.r, vals: [], units: [], notes: [], capRow: true });
      } else if (allStr) {
        if (sg.label) segs2.push({ textOnly: true, texts: [sg.label], c1: sg.label.c, c2: sg.label.c, r: sg.r, vals: [], units: [], notes: [] });
        for (const v of sg.vals) segs2.push({ label: null, vals: [v], units: [], notes: [], texts: [], c1: v.c, c2: v.c, r: v.r });
      } else segs2.push(sg);
    }
    // "Critério | Unid. | <six computed names>": the typed captions and the computed ones are one header row
    for (let i = segs2.length - 1; i > 0; i--) {
      const a = segs2[i - 1], b = segs2[i];
      if (b.capRow && a.textOnly && b.c1 - a.c2 <= 1 && styles[a.texts[0].st].bg === styles[b.texts[0].st].bg && !a.texts.some(x => x.m)) { a.texts.push(...b.texts); a.c2 = b.c2; a.capRow = true; segs2.splice(i, 1); }
    }
    segsByRow.push(segs2);
  }
  // ---------- tables
  const blocks = [];
  let open = [];
  let pendingHdr = [];   // text-only multi segments from the previous row
  for (const segs of segsByRow) {
    const touched = new Set();
    const newPending = [];
    for (const sg of segs) {
      const span = [sg.c1, sg.c2];
      const ov = open.find(t => !(span[1] < t.c1 || span[0] > t.c2));
      const multiVal = sg.vals.length >= 2;
      const multiTxt = sg.textOnly && sg.texts.length >= 2;
      const absorb = (t, g) => {
        const last = t.rows[t.rows.length - 1];
        if (last && last.r === g.r && !(g.textOnly && g.texts.length === 1 && g.texts[0].m)) {
          if (!last.label && g.label && g.label.c < last.c1) last.label = g.label; else if (g.label) last.vals.push(g.label);
          last.vals.push(...g.vals); last.units.push(...g.units); last.notes.push(...g.notes);
          if (g.textOnly) { if (last.textOnly) last.texts.push(...g.texts); else last.notes.push(...g.texts); }
          else if (last.textOnly) { last.textOnly = false; if (!last.label && last.texts.length) { last.label = last.texts.shift(); last.units.push(...last.texts); last.texts = []; } }
          last.c1 = Math.min(last.c1, g.c1); last.c2 = Math.max(last.c2, g.c2);
        } else t.rows.push(g);
        t.c1 = Math.min(t.c1, g.c1); t.c2 = Math.max(t.c2, g.c2); touched.add(t); g.used = true;
      };
      if (ov) { absorb(ov, sg); continue; }
      if (multiVal) {
        // a header row may come split in pieces (different fills/borders): join every piece over the table
        let hs = pendingHdr.filter(h => !h.used && (h.soft ? h.c1 >= span[0] && h.c2 <= span[1] : !(span[1] < h.c1 || span[0] > h.c2))).sort((a, b) => a.c1 - b.c1);
        // a short caption like "Re_Dh" or "f" can be taken for a unit: such a text-only piece of the same row joins a real header
        if (hs.some(h => !h.soft)) hs = hs.map(h => h.soft ? { ...h, block: h.block, texts: [h.label, ...h.vals, ...h.units, ...h.notes, ...h.texts].filter(Boolean).sort((x, y) => x.c - y.c), textOnly: true, _src: h } : h);
        else hs = [];
        let hdr = hs[0];
        if (hs.length > 1) {
          for (const h of hs) { const hb = blocks.indexOf(h.block); if (hb >= 0) blocks.splice(hb, 1); h.used = true; if (h._src) h._src.used = true; }
          hdr = { textOnly: true, texts: hs.flatMap(h => h.texts), c1: hs[0].c1, c2: hs[hs.length - 1].c2, r: hs[0].r, vals: [], units: [], notes: [] };
        }
        // the names of the first row may be cut from its numbers ("EE 20/10/6 | Ferrite EE" · "N87 | 2000 | …"): same row, same header
        const pv = segs[segs.indexOf(sg) - 1];
        if (hdr && pv && pv.textOnly && !pv.used && pv.block && sg.c1 - pv.c2 <= 1 && hdr.c1 <= pv.c1) {
          const hb = blocks.indexOf(pv.block); if (hb >= 0) blocks.splice(hb, 1);
          if (sg.label) sg.units.unshift(sg.label);
          sg.label = pv.texts[0]; sg.units.unshift(...pv.texts.slice(1)); sg.c1 = pv.c1; pv.used = true;
          const np = newPending.indexOf(pv); if (np >= 0) newPending.splice(np, 1);
        }
        const t ={ type: 'table', rows: [], hdr: hdr ? [hdr] : [], c1: Math.min(sg.c1, hdr ? hdr.c1 : 99999), c2: Math.max(sg.c2, hdr ? hdr.c2 : 0), r: hdr ? hdr.r : sg.r, labelCol: sg.label ? sg.label.c : (hdr ? hdr.c1 : sg.c1) };
        if (hdr) { hdr.used = true; const hb = blocks.indexOf(hdr.block); if (hb >= 0) blocks.splice(hb, 1); }
        t.rows.push(sg); sg.used = true; open.push(t); touched.add(t); blocks.push(t); continue;
      }
      if (multiTxt) { newPending.push(sg); }
      else if ([sg.label, ...sg.vals, ...sg.units, ...sg.notes, ...(sg.texts || [])].filter(Boolean).every(x => !x.f && !x.inp && typeof B.consts.get(x.id) === 'string')) { sg.soft = true; newPending.push(sg); }
      const kind = sg.textOnly ? 'text' : 'item';
      const b = { type: kind, seg: sg, r: sg.r, c1: sg.c1 };
      sg.block = b;
      blocks.push(b);
    }
    open = open.filter(t => touched.has(t));
    pendingHdr = newPending;
  }
  // header row of a table can't stay as text block too
  const bl = blocks.filter(b => !(b.seg && b.seg.used)).flatMap(b => b.type === 'table' ? splitTable(B, b) : [b]);
  for (const b of bl) if (b.type === 'table' && b.split) { if (!b.hdr.length || b.hdr[0].r > b.r - 2) b.r = Math.min(b.r, b.rows[0].r); } else if (b.type === 'table') { b.r = Math.min(b.r, ...b.rows.map(x => x.r)); b.c1 = Math.min(b.c1, ...b.rows.map(x => x.c1)); }
  bl.push(...cards);
  for (const t of forced) { t.r = t.r1 + 0.5; bl.push(t); }   // after what the sheet has beside its first row
  // charts
  (B.meta.charts || []).forEach((ch, i) => { if (ch.s === s) bl.push({ type: 'chart', ch, idx: i, r: ch.row, c1: ch.col }); });
  // ---------- classify text blocks into headers / notes
  for (const b of bl) {
    if (b.type !== 'text') continue;
    const c = b.seg.texts[0], st = styles[c.st];
    const txt = b.own || b.seg.texts.map(x => textOf(B, x)).join('  ');
    const fill = st.bg && st.bg !== 'FFFFFF' && !INFILL.has(st.bg);
    b.txt = txt;
    b.isHdr = b.role ? b.role === 'title' : (st.b || fill) && txt.length <= 140 && b.seg.texts.length <= 2 && !(!st.b && st.bg === 'F2F2F2' && b.r > 3);   // plain text on pale grey: an explanation
    b.st = st;
  }
  // titles side by side, each over its own table: every title goes right before its table
  for (const b of bl) if (b.type === 'text' && b.isHdr && bl.some(x => x !== b && x.type === 'text' && x.isHdr && x.r === b.r)) b.side = bl.find(t => t.type === 'table' && t.c1 === b.c1 && t.r > b.r && t.r <= b.r + 2);
  for (const b of bl) if (b.side) { b.r += b.c1 * 1e-4; b.side.r = b.r + 5e-5; }
  // ---------- bands (side-by-side column blocks)
  const colCount = {};
  for (const b of bl) if (b.type === 'item' && b.seg.label) colCount[b.c1] = (colCount[b.c1] || 0) + 1;
  let bands = Object.keys(colCount).map(Number).filter(c => colCount[c] >= 3).sort((a, b) => a - b);
  for (const b of bl) if (((b.type === 'table' && !b.forced) || (b.type === 'text' && b.isHdr)) && !bands.includes(b.c1)) {
    // tables / headers far to the right of every band start their own band
    if (bands.length && b.c1 > Math.max(...bands) + 2) bands.push(b.c1);
  }
  bands.sort((a, b) => a - b);
  const bandOf = c => { let k = 0; for (let i = 0; i < bands.length; i++) if (c >= bands[i] - 0) k = i; return k; };
  for (const b of bl) b.band = bands.length > 1 ? bandOf(b.c1) : 0;
  // a chart goes right after the block that holds its data (Excel places them side by side, far from it)
  const at = new Map();
  for (const b of bl) {
    const cells = b.type === 'item' ? [b.seg.label, ...b.seg.vals, ...b.seg.units] : b.type === 'table' ? b.rows.flatMap(sg => [sg.label, ...sg.vals, ...sg.units, ...sg.texts]) : [];
    for (const c of cells) if (c) at.set(c.r * 1000 + c.c, b);
  }
  const lastRow = b => b.type === 'table' ? Math.max(b.r, ...b.rows.map(x => x.r)) : b.r;
  for (const b of bl) if (b.type === 'chart') {
    const hits = new Map();
    const code = b.ch.groups.flatMap(g => g.series.map(x => x.y || '')).join(' ');
    const hit = (r, c) => { const t = at.get(r * 1000 + c); if (t) hits.set(t, (hits.get(t) || 0) + 1); };
    for (const m of code.matchAll(/B\.v\((\d+)\)/g)) { const id = +m[1]; if (Math.floor(id / 10000000) === s) hit(Math.floor(id % 10000000 / 1000), id % 1000); }
    for (const m of code.matchAll(/B\.R\((\d+),(\d+),(\d+),(\d+),(\d+)\)/g)) {
      if (+m[1] !== s) continue;
      let n = 0; for (let r = +m[2]; r <= +m[4] && n < 400; r++) for (let c = +m[3]; c <= +m[5]; c++, n++) hit(r, c);
    }
    // the biggest cluster of referenced blocks (rows close together) wins; anchor after its last block
    const hb = [...hits.keys()].sort((x, y) => x.r - y.r);
    let cl = [], bestCl = [];
    for (const t of hb) { if (cl.length && t.r - lastRow(cl[cl.length - 1]) > 3) cl = []; cl.push(t); if (cl.length > bestCl.length || (cl.length === bestCl.length && cl === bestCl)) bestCl = cl; }
    const best = bestCl.length ? bestCl.reduce((a, t) => lastRow(t) >= lastRow(a) ? t : a) : null;
    if (best) { b.anch = true; b.band = best.band; b.r = lastRow(best) + 0.01 + b.ch.col * 1e-5; b.c1 = best.c1; }
  }
  bl.sort((a, b) => a.band - b.band || a.r - b.r || a.c1 - b.c1);
  // ---------- unlabeled helper tables -> aux
  for (const b of bl) if (b.type === 'table') {
    const anyText = b.hdr.length || b.rows.some(r => r.label || r.textOnly || r.units.length || r.notes.length);
    b.aux = !b.split && !anyText && !b.rows.some(r => r.vals.some(v => v.inp));
  }
  return varFilter(B, s, bl);
}

// ------------------------------------------------------------------ calculator view
let calc = null;   // { B, s, refs: [], charts: [] }
async function showTool(it) {
  const id = it.id;
  STORE.touch({ k: 'c', id });
  const favBtn = iconBtn(STORE.isFav(id) ? IC.star : IC.starO, T('fav'), () => {
    const on = STORE.toggleFav(id); favBtn.innerHTML = icon(on ? IC.star : IC.starO); favBtn.classList.toggle('lit', on); toast(on ? T('favAdded') : T('favRemoved'));
  }, STORE.isFav(id) ? 'lit' : '');
  setBar(it[lang], [catName(it.cat), PROJ.current(id)].filter(Boolean).join(' · '), true, [favBtn, ...(TOOL_REP.has(it.cat) ? [iconBtn(IC.more, T('more'), () => toolMenu(it))] : [])]);
  view.innerHTML = '<div id="toolbody" class="toolbody"></div>';
  try { await TL.render(id, $('#toolbody'), { lang, toast, loadScript }); }
  catch (e) { view.innerHTML = `<div class="empty">${esc(e.message)}</div>`; }
}
async function showCalc(id, s, gridMode) {
  const it = itemOf(id);
  if (!it) { replaceRoute('#/'); return; }
  if (it.tool) { current = null; calc = null; return showTool(it); }
  setBar(it[lang], '', true, []);
  if (!books[id + '_' + lang]) view.innerHTML = `<div class="loading"><div class="spin"></div>${esc(T('loading'))}</div>`;
  let B;
  try { B = await getBook(id, lang); } catch (e) { view.innerHTML = `<div class="empty">${esc(e.message)}</div>`; return; }
  const visible = B.meta.sheets.map((x, i) => [x, i]).filter(([x, i]) => x.state === 'visible' && tabShown(B, i));
  { // the circuit tab goes right before the first tab with inputs
    const k = visible.findIndex(([x]) => x.virt && x.virt !== 'sweep' && x.virt !== 'model' && x.virt !== 'wave' && x.virt !== 'video');
    if (k >= 0) { const [v] = visible.splice(k, 1); const at = visible.findIndex(([x]) => x.cells.some(c => c[5] === 1)); visible.splice(at < 0 ? visible.length : at, 0, v); }
    const mk = visible.findIndex(([x]) => x.virt === 'model');   // the model right after the circuit
    if (mk >= 0) { const [v] = visible.splice(mk, 1); visible.splice(visible.findIndex(([x]) => x.virt === 'img') + 1, 0, v); }
    const wk = visible.findIndex(([x]) => x.virt === 'wave');   // the waveform after the model, or after the circuit, or after the first tab with inputs
    if (wk >= 0) {
      const [v] = visible.splice(wk, 1), f = k => visible.findIndex(([x]) => x.virt === k), at = Math.max(f('model'), f('img'));
      visible.splice((at >= 0 ? at : visible.findIndex(([x]) => x.cells.some(c => c[5] === 1))) + 1, 0, v);
    }
    const dk = visible.findIndex(([x]) => x.virt === 'video');   // the video after the waveform
    if (dk >= 0) { const [v] = visible.splice(dk, 1); visible.splice(visible.findIndex(([x]) => x.virt === 'wave') + 1, 0, v); }
    const g = guideOf(B), gk = g ? visible.findIndex(([, i]) => i === g.s) : -1;   // and the guide right before the tab it fills in
    if (gk >= 0) { const [v] = visible.splice(gk, 1); visible.splice(visible.findIndex(([, i]) => i === g.main), 0, v); }
  }
  if (s === null || !B.meta.sheets[s] || B.meta.sheets[s].state !== 'visible' || !tabShown(B, s)) {
    s = LS.get('sheet_' + id, null);
    if (s === null || !B.meta.sheets[s] || B.meta.sheets[s].state !== 'visible' || !tabShown(B, s)) {
      const g = guideOf(B), firstIn = visible.find(([x, i]) => !(g && g.s === i) && x.cells.some(c => c[5] === 1));
      s = firstIn ? firstIn[1] : visible[0][1];
    }
    history.replaceState({ d: depth() }, '', `#/c/${id}/${s}${gridMode ? '/g' : ''}`);
  }
  LS.set('sheet_' + id, s);
  STORE.touch({ k: 'c', id, s });
  const sh = B.meta.sheets[s];
  const favBtn = iconBtn(STORE.isFav(id) ? IC.star : IC.starO, T('fav'), () => {
    const on = STORE.toggleFav(id); favBtn.innerHTML = icon(on ? IC.star : IC.starO); favBtn.classList.toggle('lit', on); toast(on ? T('favAdded') : T('favRemoved'));
  }, STORE.isFav(id) ? 'lit' : '');
  setBar(it[lang], [sh.name, PROJ.current(id)].filter(Boolean).join(' · '), true, [favBtn, ...(it.docs[lang].length ? [iconBtn(IC.book, T('deriv'), () => openDocFor(id))] : []), iconBtn(IC.more, T('more'), () => calcMenu(id, s, gridMode))]);
  // tabs
  tabs.hidden = false;
  const vi = visible.map(([, i]) => i);
  tabs.innerHTML = visible.map(([x, i]) => `<button data-s="${i}" class="${i === s ? 'on' : ''}">${esc(x.name)}</button>`).join('');
  tabs.querySelectorAll('button').forEach(b => b.onclick = () => { const ns = +b.dataset.s; if (ns !== s) replaceRoute(`#/c/${id}/${ns}${gridMode ? '/g' : ''}`, vi.indexOf(ns) > vi.indexOf(s) ? 1 : -1); });
  const on = tabs.querySelector('.on'); if (on) on.scrollIntoView({ inline: 'center', block: 'nearest' });
  calc = { B, s, id, refs: [], charts: [], grid: gridMode, vi }; devIdx = 0; errIdx = 0;
  if (B._last === undefined) { const n = LS.get('lf_' + B.key, null); B._last = n ? STO.cellOf(id, n) : null; }
  view.innerHTML = '<div id="sheetbody"></div>';
  renderSheet();
}
// quick tools, pinouts and reference tables (not the part search) save a PDF report too
const TOOL_REP = new Set(['tcod', 'tbas', 'tcir', 'tcnv', 'pinpc', 'pinav', 'pinemb', 'ref']);
function toolMenu(it) {
  const list = $('#toolbody .iclist');   // the IC database's list: the report is of one opened chip
  openSheet(`<h4>${esc(it[lang])}</h4>
    <button class="mi" data-a="psave">${icon(IC.save)}${esc(PROJ.t.save)}</button>
    <button class="mi" data-a="plist">${icon(IC.folder)}${esc(PROJ.t.mine)}<span class="chk">${PROJ.count(it.id) || ''}</span></button>
    <button class="mi" data-a="rep">${icon(IC.doc)}${esc(T('repSave'))}</button>
    <button class="mi" data-a="ropen">${icon(IC.folder)}${esc(T('repOpen'))}</button>`, sh => {
    PROJ.bindMenu(sh, it.id);
    sh.querySelector('[data-a=rep]').onclick = () => list ? afterSheet(() => toast(T('repPickIc'))) : reportDialog(null, it);
    sh.querySelector('[data-a=ropen]').onclick = () => afterSheet(() => pickReport());
  });
}
function calcMenu(id, s, gridMode) {
  const B = calc.B;
  openSheet(`<h4>${esc(itemOf(id)[lang])}</h4>
    <button class="mi" data-a="psave">${icon(IC.save)}${esc(PROJ.t.save)}</button>
    <button class="mi" data-a="plist">${icon(IC.folder)}${esc(PROJ.t.mine)}<span class="chk">${PROJ.count(id) || ''}</span></button>
    <button class="mi" data-a="grid">${icon(gridMode ? IC.form : IC.grid)}${esc(gridMode ? T('viewForm') : T('viewGrid'))}</button>
    <button class="mi" data-a="reset">${icon(IC.reset)}${esc(T('reset'))}</button>
    <button class="mi" data-a="keys">${icon(IC.pin)}${esc(T('keysEdit'))}</button>
    <button class="mi" data-a="coll">${icon(IC.toc)}${esc(T('collapseAll'))}</button>
    <button class="mi" data-a="exp">${icon(IC.form)}${esc(T('expandAll'))}</button>
    ${hasSeries(B) ? `<div class="mi ser"><span>${esc(T('series'))}</span>${seriesSeg(B)}</div>` : ''}
    <button class="mi" data-a="rep">${icon(IC.doc)}${esc(T('repSave'))}</button>
    <button class="mi" data-a="ropen">${icon(IC.folder)}${esc(T('repOpen'))}</button>
    <button class="mi" data-a="pin">${icon(IC.addHome)}${esc(T('pinHome'))}</button>`, sh => {
    PROJ.bindMenu(sh, id);
    sh.querySelector('[data-a=rep]').onclick = () => reportDialog(B);
    sh.querySelector('[data-a=ropen]').onclick = () => afterSheet(() => pickReport());
    sh.querySelector('[data-a=coll]').onclick = () => afterSheet(() => setAllCollapsed(true));
    sh.querySelector('[data-a=exp]').onclick = () => afterSheet(() => setAllCollapsed(false));
    bindSeries(sh, true);
    sh.querySelector('[data-a=grid]').onclick = () => afterSheet(() => replaceRoute(`#/c/${id}/${s}${gridMode ? '' : '/g'}`));
    sh.querySelector('[data-a=reset]').onclick = () => afterSheet(() => {
      if (!confirm(T('resetQ'))) return;
      for (const t of B.growTables()) B.setRows(t, 0);
      for (const k of B.base.keys()) B.reset(k);
      STO.setAll(B.key, {}, {}); LS.set('pcur_' + id, null);
      applySeries(B);
      B.calc(); renderSheet(); toast(T('restored'));
    });
    sh.querySelector('[data-a=keys]').onclick = () => keysManage();
    sh.querySelector('[data-a=pin]').onclick = () => { afterSheet(() => { }); pinToHome(id); };
  });
}
function switchSheet(dir) {
  if (!calc || !calc.vi) return;
  const k = calc.vi.indexOf(calc.s) + dir;
  if (k < 0 || k >= calc.vi.length) return;
  replaceRoute(`#/c/${calc.id}/${calc.vi[k]}${calc.grid ? '/g' : ''}`, dir);
}
// swipe left/right on a calculator to change tab: over the content and, with no hurry, over the empty background around and below it
(function () {
  let sx = 0, sy = 0, st = 0, ok = false, bg = false;
  const root = document.documentElement;
  document.addEventListener('touchstart', e => {
    const x = e.target; bg = x === root || x === document.body || x === view || x.id === 'sheetbody';
    const wide = !bg && x.closest('.tblw,.gridw');   // a table wider than the screen scrolls sideways itself
    ok = !!calc && e.touches.length === 1 && (bg || view.contains(x)) && !x.closest('.chart,input,select,textarea,.vd-tl,.vd.full') && !(wide && wide.scrollWidth > wide.clientWidth + 1);
    if (!ok) return; sx = e.touches[0].clientX; sy = e.touches[0].clientY; st = Date.now();
  }, { passive: true });
  document.addEventListener('touchcancel', () => { ok = false; }, { passive: true });
  document.addEventListener('touchend', e => {
    if (!ok || !calc) return; ok = false;
    const t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy;
    if (Math.abs(dx) > (bg ? 45 : 70) && Math.abs(dx) > (bg ? 1.5 : 2.2) * Math.abs(dy) && (bg || Date.now() - st < 700)) switchSheet(dx < 0 ? 1 : -1);
  }, { passive: true });
})();

// ---- key results (pinned by the user, or picked automatically)
function keysOf(B) { return LS.get('keys_' + B.key, null); }
const KEYW = [
  [4, /overall voltage gain|ganho (de tens[aã]o )?total|ganho global/],
  [3, /actual voltage gain|ganho (de tens[aã]o )?real|closed.loop gain|ganho em malha fechada/],
  [2.5, /voltage gain|ganho de tens[aã]o|^gain\b|^ganho\b/],
  [3, /-3 ?db|bandwidth|largura de banda|\bbanda\b|cut.?off|frequ[eê]ncia de corte|\bfc\b|f_?c\b|polo dominante|dominant/],
  [3, /actual input resistance|resist[eê]ncia de entrada real|input impedance|imped[aâ]ncia de entrada/],
  [2, /^ac output resistance|resist[eê]ncia de sa[ií]da ca|^output resistance|^resist[eê]ncia de sa[ií]da|output impedance|imped[aâ]ncia de sa[ií]da/],
  [2.5, /efficiency|efici[eê]ncia|^η/],
  [2, /total power|pot[eê]ncia total|dissipated power|pot[eê]ncia dissipada|power dissipat|perdas totais|total loss/],
  [3, /thermal resistance|resist[eê]ncia t[eé]rmica|^r[θϑ]|^(estimated )?junction temperature|^temperatura (da|de) jun[cç][aã]o|junction temperature \(est|temperatura de jun[cç][aã]o estimada/],
  [3, /noise figure|figura de ru[ií]do|\bnf\b|snr/],
  [2, /dropout|ripple|ondula[cç][aã]o|voltage drop|queda de tens[aã]o|output voltage|tens[aã]o de sa[ií]da/],
  [2, /inductance|indut[aâ]ncia|\bq\b|fator de qualidade|quality factor|turns|espiras|cross.?section|se[cç][aã]o|bitola|ampacity|capacidade de condu[cç][aã]o/],
  [1.5, /^resistance|^resist[eê]ncia|current\b|corrente/],
  [-3, /constant|carga do el[eé]tron|electron charge|boltzmann|kelvin|compar|check|checar|verificar|variation|varia[cç][aã]o|minimum|maximum|m[ií]nim|m[aá]xim|feedback|realimenta|without|sem os|approx|aprox/],
];
function autoKeys(B, blocks, sIdx) {
  const pick = []; for (const c of autoCands(B, blocks, sIdx).sort((a, b) => b.sc - a.sc || a.i - b.i)) { if (pick.length >= 4) break; if (!pick.some(p => p.ll === c.ll)) pick.push(c); }
  return pick.sort((a, b) => a.i - b.i).map(x => x.k);
}
// headline results chosen by hand: [sheet, row, label pt, label en, row of the same result as a number, for the sweeps]
const HEAD = { batt: [[3, 23, 'Com liga e desliga', 'With on and off', 22], [2, 23, 'Sempre ligada', 'Always on', 21], [3, 25, 'Número de ciclos', 'Number of cycles'], [0, 23, 'Veredito geral', 'Overall verdict']] };
function headKey(B, s, r, l, alt) {
  const c = B.meta.sheets[s].cells.find(x => x[0] === r && x[1] === 2); if (!c) return null;
  return { id: XL.cid(s, r, 2), r, c: 2, nf: c[3], st: c[2], l, u: '', n: alt ? XL.cid(s, alt, 2) : 0 };
}
// on an input-heavy tab, look for the calculator's headline results across every tab (summary tabs first)
function autoKeysWide(B, blocks, sIdx) {
  const nIn = blocks.filter(b => b.type === 'item' && b.seg.vals.some(v => v.inp)).length;
  if (nIn < 3) return autoKeys(B, blocks, sIdx);
  if (B._wide) return B._wide;
  if (HEAD[B.id]) return B._wide = HEAD[B.id].map(([s, r, pt, en, alt]) => headKey(B, s, r, B.lang === 'pt' ? pt : en, alt)).filter(Boolean);
  let all = [];
  B.meta.sheets.forEach((sh, s) => {
    if (sh.state !== 'visible' || !tabShown(B, s) || (guideOf(B) || {}).s === s) return;
    const bonus = /leia|read ?me|painel|panel|resumo|summary|dashboard|mini.?datasheet|memorial|valida/i.test(sh.name) ? 1.5 : 0;
    const bl = s === sIdx ? blocks : analyze(B, s);
    for (const c of autoCands(B, bl, s)) { c.sc += bonus + (s === sIdx ? 0.5 : 0); c.i += s * 100000; all.push(c); }
  });
  const pick = []; for (const c of all.sort((a, b) => b.sc - a.sc || a.i - b.i)) { if (pick.length >= 4) break; if (!pick.some(p => p.ll === c.ll)) pick.push(c); }
  return B._wide = pick.sort((a, b) => a.i - b.i).map(x => x.k);
}
function autoCands(B, blocks, sIdx) {
  const cands = []; let hdr = '';
  blocks.forEach((b, i) => {
    if (b.type === 'text' && b.isHdr) { hdr = b.txt.toLowerCase(); return; }
    if (b.type !== 'item' || !b.seg.label || !b.seg.vals.length) return;
    const v = b.seg.vals[0]; if (v.inp) return;
    const lab = textOf(B, b.seg.label); if (!lab) return;
    const st = B.meta.styles[v.st] || {}, lst = B.meta.styles[b.seg.label.st] || {};
    const val = B.v(v.id), ll = lab.toLowerCase().trim();
    const status = statusClass(typeof val === 'string' ? val : null, lab) || cfStyle(B, v, sIdx);
    let sc = 0;
    if (st.bg && /^(EFF7EF|E2EFDA|C6EFCE|D9EAD3|EAF6EC|E8F4EE|DFF0D8)$/.test(st.bg)) sc += 2;
    if (st.b) sc += 1.5; if (lst.b) sc += 1;
    if (/^[►▶▸→]/.test(lab)) sc += 3;
    if (status) sc += /veredito|verdict|situa[cç][aã]o|status|overall|geral|resultado|will it clip|grampear|satura/.test(ll) ? 4 : 1.5;
    let kw = 0; for (const [w, re] of KEYW) if (re.test(ll)) { if (w < 0) sc += w; else kw = Math.max(kw, w); }
    sc += kw;
    if (/minimum|maximum|m[ií]nim|m[aá]xim|iter|auxiliar|helper/.test(hdr)) sc -= 3;
    if (typeof val !== 'number' && !status) sc -= 3;
    if (typeof val === 'number' && !isFinite(val)) sc -= 3;
    if (sc >= 2) cands.push({ sc, i, k: keyOfSeg(B, b.seg), ll });
  });
  return cands;
}
function keyOfSeg(B, sg) {
  const v = sg.vals[0];
  const su = segUnit(B, sg);
  return { id: v.id, r: v.r, c: v.c, nf: v.nf, st: v.st, l: su.lab.replace(/^[►▶▸→]\s*/, ''), u: su.unit };
}
let pendingCid = null;
function keysList(B, blocks) {
  const user = keysOf(B);
  return user !== null ? user : (blocks ? autoKeysWide(B, blocks, calc.s) : (calc.keys || []));
}
function renderKeys(B, blocks) {
  const kb = $('#keys');
  const ks = keysList(B, blocks);
  calc.keys = ks;
  if (!ks.length || calc.grid) { kb.hidden = true; kb.innerHTML = ''; return; }
  kb.hidden = false;
  kb.innerHTML = ks.map((k, i) => `<button class="kc" data-i="${i}"><small>${mathLab(k.l)}</small><span><b class="kv"></b><i class="ku"></i></span></button>`).join('') + `<button class="kc add" aria-label="${esc(T('keysEdit'))}">${icon(IC.edit)}</button>`;
  kb.querySelector('.add').onclick = () => keysManage();
  kb.querySelectorAll('.kc:not(.add)').forEach(b => {
    let timer = null, long = false;
    b.addEventListener('pointerdown', () => { long = false; timer = setTimeout(() => { long = true; if (navigator.vibrate) try { navigator.vibrate(15); } catch (_) { } keyMenu(+b.dataset.i); }, 480); });
    const cancel = () => clearTimeout(timer);
    b.addEventListener('pointerup', cancel); b.addEventListener('pointercancel', cancel); b.addEventListener('pointerleave', cancel);
    b.addEventListener('contextmenu', e => e.preventDefault());
    b.onclick = () => { if (long) { long = false; return; } gotoKey(calc.keys[+b.dataset.i]); };
  });
}
function gotoKey(k) {
  const ks = Math.floor(k.id / 10000000);
  const el = document.querySelector(`#sheetbody [data-cid="${k.id}"]`);
  if (ks !== calc.s) { pendingCid = k.id; replaceRoute(`#/c/${calc.id}/${ks}`, 1); return; }
  if (!el) return;
  for (let sec; (sec = el.closest('.coll'));) toggleColl(sec, false);
  const row = el.closest('.it') || el; row.scrollIntoView({ block: 'center', behavior: 'smooth' }); row.classList.remove('flash'); void row.offsetWidth; row.classList.add('flash'); pulseHint(row);
}
function keyValText(B, k) { const v = B.v(k.id), un = (k.u || '').trim(), si = engSI(B, v, k.nf, un); return (si.num + ' ' + (si.u ? si.u : si.pre ? si.pre + un : (un && si.num.trim().endsWith(un) ? '' : un))).trim(); }
function setKeys(B, list) { LS.set('keys_' + B.key, list); calc.keys = list; renderKeys(B, null); refreshKeys(B); }
function keyMenu(i) {
  const B = calc.B, k = calc.keys[i]; if (!k) return;
  openSheet(`<div class="sh-hd"><div><b>${esc(k.l || '—')}</b><small>${esc(keyValText(B, k))}</small></div></div>
    <button class="mi" data-a="go">${icon(IC.open)}${esc(T('goTo'))}</button>
    <button class="mi" data-a="rm">${icon(IC.close)}${esc(T('unpinKey'))}</button>
    <button class="mi" data-a="clr">${icon(IC.trash)}${esc(T('keysClear'))}</button>`, s => {
    s.querySelector('[data-a=go]').onclick = () => afterSheet(() => gotoKey(k));
    s.querySelector('[data-a=rm]').onclick = () => afterSheet(() => { setKeys(B, calc.keys.filter((_, j) => j !== i)); toast(T('keyRemoved')); });
    s.querySelector('[data-a=clr]').onclick = () => afterSheet(() => { setKeys(B, []); toast(T('keysCleared')); });
  });
}
function keysManage() {
  const B = calc.B, ks = calc.keys || [];
  openSheet(`<h4>${esc(T('keysEdit'))}</h4>
    ${ks.length ? ks.map((k, i) => `<div class="krow"><span><b>${esc(k.l || '—')}</b><small>${esc(keyValText(B, k))}</small></span><button class="ic" data-rm="${i}" aria-label="${esc(T('unpinKey'))}">${icon(IC.close)}</button></div>`).join('') : `<div class="hint">${esc(T('keysEmpty'))}</div>`}
    <div class="hint">${icon(IC.pin)}${esc(T('keyHint'))}</div>
    ${ks.length ? `<button class="mi" data-a="clr">${icon(IC.trash)}${esc(T('keysClear'))}</button>` : ''}
    ${keysOf(B) !== null ? `<button class="mi" data-a="auto">${icon(IC.reset)}${esc(T('keysAuto'))}</button>` : ''}`, s => {
    s.querySelectorAll('[data-rm]').forEach(b => b.onclick = () => { setKeys(B, ks.filter((_, j) => j !== +b.dataset.rm)); keysManage(); });
    const c = s.querySelector('[data-a=clr]'); if (c) c.onclick = () => afterSheet(() => { setKeys(B, []); toast(T('keysCleared')); });
    const a = s.querySelector('[data-a=auto]'); if (a) a.onclick = () => afterSheet(() => { localStorage.removeItem('keys_' + B.key); B._wide = null; renderSheet(); toast(T('done')); });
  });
}
function refreshKeys(B) {
  if (!calc.keys || !calc.keys.length) return;
  $('#keys').querySelectorAll('.kc:not(.add)').forEach(b => {
    const k = calc.keys[+b.dataset.i]; if (!k) return;
    const v = B.v(k.id), un = (k.u || '').trim(), si = engSI(B, v, k.nf, un);
    const kc = { r: k.r, c: k.c };
    const cf = cfStyle(B, kc, Math.floor(k.id / 10000000));
    const err = XL.isErr(v) && v.c !== '#N/A';
    const sc = err ? 'warn' : statusClass(typeof v === 'string' ? v : null, k.l);
    b.className = 'kc' + (!cf && sc ? ' ' + sc : '');
    b.style.background = cf && cf.bg ? '#' + cf.bg : ''; b.style.borderColor = cf && cf.bg ? '#' + cf.bg : '';
    b.style.color = cf ? (cf.fg ? '#' + cf.fg : (cf.bg && isDark(cf.bg) ? '#fff' : '#1d232b')) : '';
    b.querySelector('small').style.color = cf ? 'inherit' : '';
    b.querySelector('small').textContent = fixTxt(B, k.l);
    b.querySelector('.kv').textContent = err ? (v.c === '#DIV/0!' ? T('divZero') : T('undef')) : fixTxt(B, si.num);
    const ut = err ? '' : si.u ? si.u : si.pre ? si.pre + un : (un && si.num.trim().endsWith(un) ? '' : un);
    b.querySelector('.ku').textContent = ut;
  });
}
function resultMenu(row) {
  const B = calc.B;
  const vEl = row.querySelector('.v[data-k]'); if (!vEl) return;
  const c = calc.refs[+vEl.dataset.k].c;
  const lab = (row.querySelector('.lb') ? row.querySelector('.lb').childNodes[0].textContent : '').trim();
  const unitEl = row.querySelector('.u');
  const ks = (calc.keys || []).slice();
  const pinned = ks.some(k => k.id === c.id);
  const valTxt = (vEl.textContent + ' ' + (unitEl && !unitEl.hidden ? unitEl.textContent : '')).trim();
  openSheet(`<div class="sh-hd"><div><b>${esc(lab || '—')}</b><small>${esc(valTxt)}</small></div></div>
    <button class="mi" data-a="pin">${icon(pinned ? IC.close : IC.pin)}${esc(pinned ? T('unpinKey') : T('pinKey'))}</button>
    <button class="mi" data-a="copy">${icon(IC.copy)}${esc(T('copy'))}</button>`, s => {
    s.querySelector('[data-a=pin]').onclick = () => {
      let list = ks.filter(k => k.id !== c.id);
      if (!pinned) list.push({ id: c.id, r: c.r, c: c.c, nf: c.nf, st: c.st, l: lab, u: unitEl ? unitEl.dataset.unit || '' : '' });
      afterSheet(() => { setKeys(B, list); toast(pinned ? T('keyRemoved') : T('keyAdded')); });
    };
    s.querySelector('[data-a=copy]').onclick = () => {
      const done = () => toast(T('copied'));
      if (navigator.clipboard) navigator.clipboard.writeText(valTxt).then(done, done); else done();
      afterSheet(() => { });
    };
  });
}

// ---- collapsible sections (state per calculator tab)
function collKey() { return 'coll_' + calc.B.key + '_' + calc.s; }
// section key must not change when the E12/E24 choice rewrites the header text
function ckOf(t) { return String(t).replace(/\bE(12|24)\b/g, 'E*'); }
function collSet() { return new Set(LS.get(collKey(), [])); }
function toggleColl(el, force) {
  const on = force === undefined ? !el.classList.contains('coll') : force;
  el.classList.toggle('coll', on);
  const st = collSet(); if (on) st.add(el.dataset.ck); else st.delete(el.dataset.ck);
  LS.set(collKey(), [...st]);
  if (!on) { alignUnits(el.parentElement || el); for (const x of calc.charts) if (el.contains(x.el)) x.ch.draw(); }
}
function setAllCollapsed(on) {
  const els = [...document.querySelectorAll('#sheetbody [data-ck]')];
  els.forEach(el => el.classList.toggle('coll', on));
  LS.set(collKey(), on ? els.map(e => e.dataset.ck) : []);
  if (!on) { alignUnits($('#sheetbody')); for (const x of calc.charts) x.ch.draw(); }
}

// ---- series selector (E12 / E24)
function seriesSeg(B) {
  const cur = B._ser || 'E24';
  return `<span class="seg mini" onclick="event.stopPropagation()">${['E12', 'E24'].map(s => `<button data-ser="${s}" class="${s === cur ? 'on' : ''}">${s}</button>`).join('')}</span>`;
}
function bindSeries(root, inSheet) {
  root.querySelectorAll('[data-ser]').forEach(b => b.onclick = e => {
    e.stopPropagation();
    const B = calc.B, v = b.dataset.ser;
    if ((B._ser || 'E24') === v) return;
    LS.set('eser_' + B.id, v);
    for (const L of ['pt', 'en']) { const o = books[B.id + '_' + L]; if (o) { applySeries(o); o.calc(); o._wide = null; } }
    const go = () => { renderSheet(); toast(T('seriesSet')(v)); };
    if (inSheet) afterSheet(go); else go();
  });
}

// ---- long texts (how-to tabs, notes): steps, bullets, short headings and paragraphs instead of one big cell
// prose with its equations typeset (js/math.js); display = false keeps a whole-line equation inline (labels)
// names the sheets type without a subscript, in the formulas shown as text: Tj = Ta + Pd × θJA → T_j = T_a + P_d × θ_JA
const SUBS = [[/\bTj = Ta \+ Pd × θJA, (com|with maximum) Vin\b/g, 'T_j = T_a + P_d × θ_JA\n$1 V_in'], [/\bPd = \(Vin - Vout\) x Iout\b/g, 'P_d = (V_in − V_out) × I_out'],
  [/\bVfix \+ Iout x Req\b/g, 'V_fix + I_out × R_eq'], [/θJA\b/g, 'θ_JA']];
const subIdx = s => typeof s === 'string' ? SUBS.reduce((t, [re, to]) => t.replace(re, to), s) : s;
const cellTxt = s => { const t = subIdx(s); return t === s ? escSup(s) : mathLab(t); };   // table text: typeset only where a subscript was missing
function inl(s, display) { s = subIdx(s); return window.MathText ? MathText.mathify(s, inlPlain, display) : inlPlain(s); }
const mathLab = s => { s = subIdx(s); return window.MathText ? MathText.mathify(s, esc, false) : esc(s); };
function inlPlain(s) {
  return esc(s).replace(/&quot;([^&]{2,110}?)&quot;/g, '<q>$1</q>').replace(/“([^”]{2,110}?)”/g, '<q>$1</q>')
    .replace(/(https?:\/\/[^\s)<]*[^\s)<.,;:!?])/g, '<a class="url" href="$1" target="_blank" rel="noopener">$1</a>');
}
// the workbooks wrap long paragraphs by hand at ~100 columns: join those soft breaks back, keep real ones
function unwrap(txt) {
  const raw = String(txt).split(/\n/), out = [];
  const isItem = l => /^(\d{1,2}\s*[-–—.)]\s|[-•·*▪►]\s)/.test(l);
  let prevBlank = true;
  for (const r of raw) {
    const l = r.trim();
    if (!l) { prevBlank = true; continue; }
    const last = out[out.length - 1];
    const caps = x => x.length <= 70 && x === x.toUpperCase() && /[A-ZÀ-Ý]{3}/.test(x);
    const soft = last !== undefined && !prevBlank && !isItem(l) && !caps(l) && !caps(last) && (!/[.:;!?…]["”’)]?$/.test(last) || (/^\s{2,}\S/.test(r) && (isItem(last) || /^[a-zà-ÿ]/.test(l))));
    if (soft) out[out.length - 1] = last + ' ' + l; else out.push(l);
    prevBlank = false;
  }
  return out;
}
function richText(txt) {
  const lines = unwrap(txt);
  let h = '', list = null;
  const closeList = () => { if (list) { h += `</${list}>`; list = null; } };
  for (const l of lines) {
    let m;
    if ((m = l.match(/^(\d{1,2})\s*[-–—.)]\s+(.+)$/))) {
      if (list !== 'ol') { closeList(); h += '<ol class="steps">'; list = 'ol'; }
      const t = m[2].match(/^([^.:!?"]{3,80}?):\s+(.+)$/);
      h += `<li><span class="n">${m[1]}</span><div>${t ? `<b>${inl(t[1])}</b> ${inl(t[2])}` : inl(m[2])}</div></li>`;
      continue;
    }
    if ((m = l.match(/^[-•·*▪►]\s+(.+)$/))) { if (list !== 'ul') { closeList(); h += '<ul class="bul">'; list = 'ul'; } h += `<li>${inl(m[1])}</li>`; continue; }
    closeList();
    if (l.length <= 70 && (/:$/.test(l) || (l === l.toUpperCase() && /[A-ZÀ-Ý]{3}/.test(l)))) { h += `<h5>${inl(l.replace(/:$/, ''))}</h5>`; continue; }
    h += `<p>${inl(l)}</p>`;
  }
  closeList();
  return h;
}
const isLongTxt = t => /\n/.test(t) || t.length > 180;

// ---- read-me / how-to / notes tabs: the whole text in sheet order, divided into cards (not form sections)
const DOC_NAME = /^\s*\d*\s*[-–.]?\s*(leia[- ]?me|read[- ]?me|como usar|how to use|instru[cç]|instructions|sobre|about|notas?|notes|observa[cç]|teoria|theory|refer[eê]ncias|references|in[ií]cio|home)\b/i;
function docMode(B, s, blocks) {
  const infoOnly = !blocks.some(b => b.type === 'item' || b.type === 'table' || b.type === 'chart');
  if (infoOnly) return true;
  if (!DOC_NAME.test(B.meta.sheets[s].name)) return false;
  // a named read-me still counts only if it has nothing to type (computed summaries are fine)
  const M = sheetModel(B, s);
  for (const row of M.rows) for (const c of row) { if (!c.inp) continue; const v = c.f ? B.v(c.id) : B.consts.get(c.id); if (typeof v === 'number') return false; }
  return true;
}
function nameOnly(t, name) {
  const n = x => x.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/^\d+\s*[-–.]?\s*/, '').replace(/[:.\s]+$/, '').trim();
  return t.length <= 40 && n(t) === n(name);
}
function renderDoc(B, s) {
  const M = sheetModel(B, s), styles = B.meta.styles;
  const out = ['<div class="info rdoc">'];
  const sheetIdx = ttl => {
    const norm = x => x.toLowerCase().replace(/^\d+\s*[-–.]?\s*/, '').trim();
    return B.meta.sheets.findIndex((sh, k) => k !== s && sh.state === 'visible' && (norm(sh.name) === norm(ttl) || sh.name.toLowerCase() === ttl.toLowerCase().trim()));
  };
  const val = c => { const v = c.f ? B.v(c.id) : B.consts.get(c.id); return typeof v === 'string' ? fixTxt(B, v) : fmt(B, v, c.nf); };
  let card = null, cardKind = '', hero = false, subOk = false;
  const flush = () => { if (card) { out.push(`<div class="sec ${cardKind}">${card.join('')}</div>`); card = null; cardKind = ''; } };
  const put = (kind, html) => { if (cardKind !== kind) { flush(); card = []; cardKind = kind; } card.push(html); };
  const isHeadSt = st => st.b || (st.bg && st.bg !== 'FFFFFF' && isDark(st.bg)) || (st.sz && st.sz >= 13);
  let paras = 0, pairs = 0;
  const V = VARIANT[B.id];
  for (const row of M.rows) {
    if (V && row.length && !inRanges(B, V.rows[s], row[0].r)) continue;   // the other transistor type's line
    const cells = row.map(c => ({ c, t: String(val(c) ?? '').trim(), st: styles[c.st] || {} })).filter(x => x.t);
    if (!cells.length) continue;
    const num = cells.find(x => { const v = x.c.f ? B.v(x.c.id) : B.consts.get(x.c.id); return typeof v === 'number'; });
    if (num) {
      // a computed summary line: label · live value · unit
      subOk = false;
      const lab = cells.find(x => x !== num && x.c.c < num.c.c), after = cells.find(x => x.c.c > num.c.c);
      const un = after && after.t.length <= 12 && looksUnit(after.t) ? after.t : '';
      const k = cellRef(B, num.c, 'out');
      put('its', `<div class="it tap"><div class="lb">${esc(lab ? lab.t : '')}</div><div class="vv"><span class="v" data-k="${k}" data-cid="${num.c.id}"></span><span class="u" data-unit="${esc(un)}">${escSup(un)}</span></div></div>`);
      continue;
    }
    if (cells.length === 1) {
      const { t, st } = cells[0];
      const long = isLongTxt(t) || t.length > 110;
      // a first line that only repeats the tab's name ("Notas" on the Notas tab) is redundant
      if (out.length === 1 && !card && nameOnly(t, B.meta.sheets[s].name)) continue;
      if (subOk && hero && !long && t.length > 40 && st.bg && isDark(st.bg)) { subOk = false; out.push(`<p class="hsub">${escSup(t)}</p>`); continue; }
      if (!long && isHeadSt(st)) {
        if (!hero) { flush(); hero = true; subOk = true; out.push(`<h3 class="ih">${icon(IC.info)}<span>${esc(t)}</span></h3>`); continue; }
        flush(); subOk = false; out.push(`<h4 class="ih2">${mathLab(t)}</h4>`); continue;
      }
      if (subOk && hero && !long && st.bg && isDark(st.bg)) { subOk = false; out.push(`<p class="hsub">${escSup(t)}</p>`); continue; }
      subOk = false;
      // "TITLE IN CAPS\n\nbody" → its own heading + card
      const m = t.match(/^([^\n]{3,90})\n\s*\n([\s\S]+)$/);
      if (m && (m[1] === m[1].toUpperCase() && /[A-ZÀ-Ý]/.test(m[1]) || /:$/.test(m[1]))) {
        flush(); out.push(`<h4 class="ih2">${esc(m[1].replace(/:$/, '').charAt(0) + m[1].replace(/:$/, '').slice(1).toLowerCase())}</h4>`);
        put('rtc', richText(m[2])); flush(); paras++; continue;
      }
      put('rtc', long ? richText(t) : `<p>${inl(t)}</p>`); paras++; continue;
    }
    subOk = false;
    // two or more cells: title + description (or legend swatch + meaning)
    const [a, ...rest] = cells;
    const desc = rest.map(x => inl(x.t)).join('<br>');
    if (a.st.bg && a.st.bg !== 'FFFFFF' && a.t.length <= 14) {
      const fg = isDark(a.st.bg) ? '#fff' : '#1d232b';
      put('dl', `<div class="dli lg"><b class="sw" style="background:#${a.st.bg};color:${fg}">${esc(a.t)}</b><span>${desc}</span></div>`); pairs++; continue;
    }
    const tgt = a.t.length <= 60 ? sheetIdx(a.t) : -1;
    put('dl', `<div class="dli${tgt >= 0 ? ' go' : ''}"${tgt >= 0 ? ` data-go="${tgt}"` : ''}><b>${esc(a.t)}</b><span>${desc}</span>${tgt >= 0 ? `<i class="chev">${icon(IC.chev)}</i>` : ''}</div>`); pairs++;
  }
  flush();
  out.push('</div>');
  let html = out.join('');
  // a single short note (Observações / Notes) reads better as a callout
  if (paras === 1 && !pairs) { const m = html.match(/<div class="sec rtc">([\s\S]*)<\/div><\/div>$/); if (m && m[1].length < 1400 && !/class="steps"/.test(m[1])) html = html.replace(m[0], `<div class="callout">${icon(IC.bulb)}<div>${m[1]}</div></div></div>`); }
  return html;
}
// ---- circuit tab: the workbook's pictures, grouped by the tab they sit on
function renderImages(B) {
  const ims = B.meta.images || [], groups = [];
  for (const im of ims) { let g = groups[groups.length - 1]; if (!g || g.s !== im.s) groups.push(g = { s: im.s, ims: [] }); g.ims.push(im); }
  const many = groups.length > 1;
  return '<div class="circ">' + groups.map(g => {
    const sh = B.meta.sheets[g.s], vis = sh && sh.state === 'visible';
    const head = many ? `<h4 class="ih2${vis ? ' go' : ''}"${vis ? ` data-go="${g.s}"` : ''}>${esc(sh ? sh.name : '')}${vis ? `<i class="chev">${icon(IC.chev)}</i>` : ''}</h4>` : '';
    return head + g.ims.map(im => {
      const m = /^img\/circ\/(.+)\.svg$/.exec(im.src);
      if (!m) return `<figure><img src="${esc(im.src)}" width="${im.w}" height="${im.h}" loading="lazy" alt=""></figure>`;
      if (!window.CIRC) { loadCirc().then(() => { if (calc && calc.B === B && document.contains($('#sheetbody'))) renderSheet(); }); return `<figure class="svgf" style="aspect-ratio:${im.w}/${im.h}"></figure>`; }
      const mk = m[1].replace(/_(pt|en)$/, '_p_$1');
      // a drawn figure in place of a workbook picture: no wider than drawn, so a small RC filter does not fill the screen
      if (!CIRC[mk]) return `<figure class="svgf"${im.s >= 0 ? ` style="max-width:${im.w}px;margin-left:auto;margin-right:auto"` : ''}>${CIRC[m[1]] || ''}</figure>`;
      // amplifiers: switch between the NPN (N-channel) drawing and its mirror with a PNP (P-channel) part and a negative supply,
      // and take the load or the signal source out (they are hidden in place: nothing else in the drawing moves)
      const pnp = LS.get('pnp', false), fet = /^amp_(c[sdg]|csb|cascm|j\w+)_/.test(m[1]), pt = B.lang === 'pt';
      const [ln, lp] = fet ? (pt ? ['Canal N', 'Canal P'] : ['N-channel', 'P-channel']) : ['NPN', 'PNP'];
      const [no, yes] = pt ? ['sem', 'com'] : ['off', 'on'];
      const sw = (key, lab, a, b, on) => `<span class="swg"><span>${lab}</span><button type="button" role="switch" aria-checked="${on}" class="tsw${on ? ' on' : ''}" data-sw="${key}">`
        + `<b class="${on ? '' : 'sel'}">${a}</b><i></i><b class="${on ? 'sel' : ''}">${b}</b></button></span>`;
      const cls = (LS.get('norl', false) ? ' norl' : '') + (LS.get('nosrc', false) ? ' nosrc' : '');
      return `<div class="pnpsw">${sw('pnp', 'Transistor', ln, lp, pnp)}${sw('norl', pt ? 'Carga' : 'Load', no, yes, !LS.get('norl', false))}`
        + `${sw('nosrc', pt ? 'Fonte de sinal' : 'Signal source', no, yes, !LS.get('nosrc', false))}</div>`
        + `<figure class="svgf${cls}">${CIRC[pnp ? mk : m[1]] || ''}</figure>`;
    }).join('');
  }).join('') + '</div>';
}
// drawn circuits: one script with every SVG, inlined so they follow the theme and show live component values
let circLoading = null;
function loadCirc() {
  return window.CIRC ? Promise.resolve() : circLoading || (circLoading = new Promise((ok, no) => { const sc = document.createElement('script'); sc.src = 'img/circ/circ.js'; sc.onload = ok; sc.onerror = () => { circLoading = null; no(); }; document.head.appendChild(sc); }));
}
function engVal(B, v, u, d = 3) {
  if (typeof v !== 'number' || !isFinite(v)) return '—';
  const P = [[1e9, 'G'], [1e6, 'M'], [1e3, 'k'], [1, ''], [1e-3, 'm'], [1e-6, 'µ'], [1e-9, 'n'], [1e-12, 'p']];
  let k = v === 0 ? 3 : P.findIndex(([m]) => Math.abs(v) >= m * 0.9995); if (k < 0) k = P.length - 1;
  let n = +(v / P[k][0]).toPrecision(d);
  if (Math.abs(n) >= 1000 && k > 0) { k--; n = +(v / P[k][0]).toPrecision(d); }
  return String(n).replace('.', B.lang === 'pt' ? ',' : '.').replace('-', '\u2212') + '\u2009' + P[k][1] + u;
}
function fillCirc(B, root) {
  root.querySelectorAll('text[data-cell]').forEach(t => { const [s, r, c] = t.dataset.cell.split(':').map(Number); const v = B.v(XL.cid(s, r, c)); t.textContent = engVal(B, t.dataset.neg && typeof v === 'number' ? -v : v, t.dataset.u); });
  root.querySelectorAll('text[data-fx]').forEach(t => { t.textContent = MODEL.val(B, t.dataset.fx, t.dataset.u); });
  root.querySelectorAll('svg[data-net]').forEach(sv => {
    let op = null;
    const fg = sv.closest('figure'), noRL = !!(fg && fg.classList.contains('norl')), noS = !!(fg && fg.classList.contains('nosrc'));
    try { const nt = JSON.parse(sv.dataset.net); if (noRL || noS) nt.e = nt.e.filter(x => !(noRL && x.k === 'RL') && !(noS && (x.k === 'vs' || x.k === 'RS'))); op = circOp(B, nt); } catch (e) { op = null; }
    sv.querySelectorAll('text[data-m]').forEach(t => {
      const r = op && op.res[t.dataset.m] && op.res[t.dataset.m][t.dataset.k];
      t.querySelectorAll('[data-q]').forEach(q => { q.textContent = engVal(B, r ? r[q.dataset.q] : NaN, { v: 'V', i: 'A', p: 'W' }[q.dataset.q], q.dataset.q === 'v' && Math.abs(r ? r.v : 0) >= 10 ? 4 : 3); });   // 10 mV steps from 10 V up, so the drops along a path add up to the supply
    });
    sv.querySelectorAll('[data-fq]').forEach(t => { if (op) t.textContent = engVal(B, op.f, 'Hz'); });
    const fig = sv.closest('figure');
    if (fig && !sv.dataset.noq) { let box = fig.nextElementSibling; if (!box || !box.classList.contains('qpn')) { box = document.createElement('div'); box.className = 'qpn'; fig.after(box); } box.innerHTML = qpnHtml(B, sv.dataset.net, op, LS.get('pnp', false)); if (!box.innerHTML) box.remove(); }
  });
}
// ---- a well-known transistor whose ratings cover the drawn amplifier: [part, package, V max, I max, P max (W), needs a heatsink]
const QPN = {
  Q: [['BC547B', 'TO-92', 45, .1, .5], ['2N3904', 'TO-92', 40, .2, .625], ['2N2222A', 'TO-92', 40, .6, .625], ['BC337-40', 'TO-92', 45, .8, .625],
      ['2N5551', 'TO-92', 160, .6, .625], ['MPSA42', 'TO-92', 300, .5, .625], ['BD139', 'TO-126', 80, 1.5, 12.5, 1], ['TIP31C', 'TO-220', 100, 3, 40, 1],
      ['MJE340', 'TO-126', 300, .5, 20, 1], ['TIP41C', 'TO-220', 100, 6, 65, 1], ['2N3055', 'TO-3', 60, 15, 115, 1], ['MJL3281A', 'TO-264', 260, 15, 200, 1]],
  M: [['2N7000', 'TO-92', 60, .2, .4], ['BS170', 'TO-92', 60, .5, .83], ['IRF510', 'TO-220', 100, 5.6, 43, 1], ['IRF540N', 'TO-220', 100, 33, 130, 1],
      ['IRF740', 'TO-220', 400, 10, 125, 1], ['IRF840', 'TO-220', 500, 8, 125, 1], ['IRFP250N', 'TO-247', 200, 30, 214, 1]],
  // complementary parts, for the mirrored version of the circuit (supply reversed)
  P: [['BC557B', 'TO-92', 45, .1, .5], ['2N3906', 'TO-92', 40, .2, .625], ['2N2907A', 'TO-92', 60, .6, .625], ['BC327-40', 'TO-92', 45, .8, .625],
      ['2N5401', 'TO-92', 150, .6, .625], ['MPSA92', 'TO-92', 300, .5, .625], ['BD140', 'TO-126', 80, 1.5, 12.5, 1], ['TIP32C', 'TO-220', 100, 3, 40, 1],
      ['MJE350', 'TO-126', 300, .5, 20, 1], ['TIP42C', 'TO-220', 100, 6, 65, 1], ['MJ2955', 'TO-3', 60, 15, 115, 1], ['MJL1302A', 'TO-264', 260, 15, 200, 1]],
  N: [['BS250', 'TO-92', 45, .23, .83], ['IRF9510', 'TO-220', 100, 4, 43, 1], ['IRF9540N', 'TO-220', 100, 23, 140, 1],
      ['IRF9640', 'TO-220', 200, 11, 125, 1], ['FQP3P50', 'TO-220', 500, 2.7, 85, 1]],
  // integrated Darlingtons (hFE ≥ 750–1000 guaranteed): NPN and PNP
  QD: [['MPSA14', 'TO-92', 30, .5, .625], ['BC517', 'TO-92', 30, 1, .625], ['BD679', 'TO-126', 80, 4, 40, 1], ['TIP120', 'TO-220', 60, 5, 65, 1],
       ['TIP122', 'TO-220', 100, 5, 65, 1], ['TIP142', 'TO-247', 100, 10, 125, 1], ['MJ11016', 'TO-3', 120, 30, 200, 1]],
  PD: [['MPSA64', 'TO-92', 30, .5, .625], ['BC516', 'TO-92', 30, 1, .625], ['BD680', 'TO-126', 80, 4, 40, 1], ['TIP125', 'TO-220', 60, 5, 65, 1],
       ['TIP127', 'TO-220', 100, 5, 65, 1], ['TIP147', 'TO-247', 100, 10, 125, 1], ['MJ11015', 'TO-3', 120, 30, 200, 1]],
  // JFETs: [part, package, V_DS max, I_DSS max, P max, heatsink, I_DSS min] (I_DSS spread from the datasheets)
  J: [['2N5457', 'TO-92', 25, .005, .31, 0, .001], ['2N5458', 'TO-92', 25, .009, .31, 0, .002], ['2N5459', 'TO-92', 25, .016, .31, 0, .004],
      ['MPF102', 'TO-92', 25, .02, .35, 0, .002], ['BF245C', 'TO-92', 30, .025, .3, 0, .012], ['J309', 'TO-92', 25, .03, .35, 0, .012],
      ['J310', 'TO-92', 25, .06, .35, 0, .024]],
  JP: [['2N5460', 'TO-92', 40, .005, .31, 0, .001], ['2N5462', 'TO-92', 40, .016, .31, 0, .004], ['J176', 'TO-92', 30, .025, .35, 0, .002],
      ['J175', 'TO-92', 30, .06, .35, 0, .007]]
};
// minimum DC current gain (hFE) against collector current, [I_C (A), hFE min]: the datasheets' guaranteed minima at their test currents
// (ON Semiconductor / Fairchild / ST); points marked ~ are read off the typical curves, scaled to the minimum. Between points: linear in log I_C.
const HFE = {
  BC547B: [[1e-5, 90], [1e-4, 150], [2e-3, 200], [2e-2, 200], [.1, 120]],          // 2 mA guaranteed; others ~
  BC557B: [[1e-5, 90], [1e-4, 150], [2e-3, 200], [2e-2, 200], [.1, 120]],
  '2N3904': [[1e-4, 40], [1e-3, 70], [1e-2, 100], [5e-2, 60], [.1, 30]],
  '2N3906': [[1e-4, 60], [1e-3, 80], [1e-2, 100], [5e-2, 60], [.1, 30]],
  '2N2222A': [[1e-4, 35], [1e-3, 50], [1e-2, 75], [.15, 100], [.5, 40]],
  '2N2907A': [[1e-4, 75], [1e-3, 100], [1e-2, 100], [.15, 100], [.5, 50]],
  'BC337-40': [[1e-3, 200], [.1, 250], [.3, 60]],                                  // 1 mA ~
  'BC327-40': [[1e-3, 200], [.1, 250], [.3, 40]],
  '2N5551': [[1e-3, 80], [1e-2, 80], [5e-2, 30]],
  '2N5401': [[1e-3, 50], [1e-2, 60], [5e-2, 50]],
  MPSA42: [[1e-3, 25], [1e-2, 40], [3e-2, 40]],
  MPSA92: [[1e-3, 25], [1e-2, 40], [3e-2, 25]],
  BD139: [[5e-3, 25], [.15, 40], [.5, 25]],
  BD140: [[5e-3, 25], [.15, 40], [.5, 25]],
  TIP31C: [[3e-2, 20], [1, 25], [3, 10]],                                          // 30 mA ~
  TIP32C: [[3e-2, 20], [1, 25], [3, 10]],
  MJE340: [[1e-2, 25], [5e-2, 30], [.3, 25]],                                      // 10 mA and 300 mA ~
  MJE350: [[1e-2, 25], [5e-2, 30], [.3, 25]],
  TIP41C: [[3e-2, 20], [.3, 30], [3, 15]],                                         // 30 mA ~
  TIP42C: [[3e-2, 20], [.3, 30], [3, 15]],
  '2N3055': [[.1, 15], [4, 20], [10, 5]],                                          // 100 mA ~
  MJ2955: [[.1, 15], [4, 20], [10, 5]],
  MJL3281A: [[.1, 75], [3, 75], [5, 60], [8, 45]],
  MJL1302A: [[.1, 75], [3, 75], [5, 60], [8, 45]],
};
function hfeAt(part, ic) {
  const t = HFE[part]; if (!t) return NaN;
  if (ic <= t[0][0]) return t[0][1];
  for (let i = 1; i < t.length; i++) if (ic <= t[i][0]) {
    const [x0, y0] = t[i - 1], [x1, y1] = t[i], f = Math.log(ic / x0) / Math.log(x1 / x0);
    return y0 + f * (y1 - y0);
  }
  return t[t.length - 1][1];
}
function qpnHtml(B, netJson, op, pnp) {
  let net; try { net = JSON.parse(netJson); } catch (e) { return ''; }
  const qs = net.e.filter(x => x.t === 'Q' || x.t === 'M'), dc = k => op && op.res[k] && op.res[k].dc;
  if (!qs.length || !dc('Vcc') || !qs.every(q => dc(q.k))) return '';
  const pt = B.lang === 'pt', fet = qs[0].t === 'M', vcc = dc('Vcc').v;
  const jf = !!net.j, idss = jf ? B.v(XL.cid(2, net.j[0], net.j[1])) : NaN, hasI = typeof idss === 'number' && isFinite(idss) && idss > 0;
  const sumV = qs.reduce((a, q) => a + dc(q.k).v, 0), iq = Math.max(...qs.map(q => dc(q.k).i)), pq = Math.max(...qs.map(q => dc(q.k).v * dc(q.k).i));
  const rdc = (vcc - sumV) / iq, isat = rdc > 0 ? vcc / rdc : iq;   // DC load line: cut off at Vcc, saturated at Vcc / (resistance in series)
  if (![vcc, iq, pq, isat].every(v => isFinite(v) && v > 0)) return '';
  // a JFET never carries more than its I_DSS: the part's I_DSS range must hold the sheet's I_DSS (and the quiescent current, with margin)
  const need = [vcc * 1.25, jf ? Math.max(iq * 1.25, hasI ? idss : 0) : isat * 1.25, pq * 2];
  // BJT: the part must also reach the sheet's beta at each transistor's own quiescent collector current (hFE falls at low and at high I_C)
  const dl = net.d === 'd', sz = net.d === 's';
  const bref = !fet && !dl && qs[0].p && qs[0].p.beta, beta = bref ? B.v(XL.cid(2, bref[0], bref[1])) : NaN, hasB = typeof beta === 'number' && isFinite(beta) && beta > 0;
  const ics = qs.map(q => dc(q.k).i), icq = Math.min(...ics);
  const hmin = p => Math.min(...ics.map(i => hfeAt(p[0], i)));
  const ok = p => p[2] >= need[0] && p[3] >= need[1] && p[4] >= need[2] && (!hasB || hmin(p) >= beta) && (!jf || !hasI || !(p[6] > idss));
  const fit = QPN[jf ? 'J' : fet ? 'M' : dl ? 'QD' : 'Q'].filter(ok), fitP = QPN[jf ? 'JP' : fet ? 'N' : dl ? 'PD' : 'P'].filter(ok);
  const ev = (v, u) => engVal(B, v, u), [nV, nI] = fet ? ['V<sub>DS</sub>', jf ? 'I<sub>DSS</sub>' : 'I<sub>D</sub>'] : ['V<sub>CEO</sub>', 'I<sub>C</sub>'];
  const fmtN = v => String(Math.round(v));
  const req = `${nV} ≥ ${ev(need[0], 'V')} · ${jf && hasI ? `${pt ? 'faixa de' : 'range of'} ${nI} ${pt ? 'que inclua' : 'that includes'} ${ev(idss, 'A')}${need[1] > idss ? (pt ? ' e chegue a ' : ' and reaches ') + ev(need[1], 'A') : ''}` : `${nI} ≥ ${ev(need[1], 'A')}`} · P ≥ ${ev(need[2], 'W')}` + (hasB ? ` · h<sub>FE</sub> ≥ ${fmtN(beta)} ${pt ? 'com' : 'at'} I<sub>C</sub> = ${ev(icq, 'A')}` : '');
  const why = pt
    ? `Tensão: V<sub>${fet ? 'DD' : 'cc'}</sub> (transistor cortado) + 25 %. ${jf ? `Corrente: um JFET nunca conduz mais que o seu I<sub>DSS</sub> (V<sub>GS</sub> = 0), e o I<sub>DSS</sub> varia muito de uma peça para outra; a faixa do modelo precisa conter o I<sub>DSS</sub> da planilha, ${hasI ? ev(idss, 'A') : '—'}, e o máximo precisa passar a corrente quiescente + 25 %.` : `Corrente: a de saturação na reta de carga DC, ${ev(isat, 'A')}, + 25 %.`} Potência: ${fet ? 'V<sub>DS</sub>·I<sub>D</sub>' : 'V<sub>CE</sub>·I<sub>C</sub>'} no ponto quiescente, ${ev(pq, 'W')}, × 2 (em classe A é a maior dissipação: o sinal só a reduz).`
    + (hasB ? ` Ganho: o h<sub>FE</sub> mínimo garantido do modelo na corrente de coletor quiescente (${ev(icq, 'A')}) precisa alcançar o β da planilha, ${fmtN(beta)}; o h<sub>FE</sub> cai em correntes muito baixas e nas altas, então um modelo que atinge o β na corrente de teste do datasheet pode não atingir aqui. h<sub>FE</sub> mínimo tirado das tabelas dos datasheets; onde elas não dão valor, das curvas típicas, aproximado.` : '')
    : `Voltage: V<sub>${fet ? 'DD' : 'cc'}</sub> (transistor cut off) + 25 %. ${jf ? `Current: a JFET never carries more than its I<sub>DSS</sub> (V<sub>GS</sub> = 0), and I<sub>DSS</sub> varies a lot from part to part; the part's range must include the sheet's I<sub>DSS</sub>, ${hasI ? ev(idss, 'A') : '—'}, and its maximum must exceed the quiescent current + 25 %.` : `Current: the saturation current on the DC load line, ${ev(isat, 'A')}, + 25 %.`} Power: ${fet ? 'V<sub>DS</sub>·I<sub>D</sub>' : 'V<sub>CE</sub>·I<sub>C</sub>'} at the quiescent point, ${ev(pq, 'W')}, × 2 (in class A this is the highest dissipation: the signal only lowers it).`
    + (hasB ? ` Gain: the part’s guaranteed minimum h<sub>FE</sub> at the quiescent collector current (${ev(icq, 'A')}) must reach the sheet’s β = ${fmtN(beta)}; h<sub>FE</sub> drops at very low and at high currents, so a part that meets β at its datasheet test current can fall short here. Minimum h<sub>FE</sub> from the datasheet tables; where they give no figure, from the typical curves, approximate.` : '');
  const pick = (list, kind) => {
    if (!list.length) return `<div class="qpn-pn"><span>${kind}</span></div><div class="qpn-r">${pt ? 'Nenhum transistor comum da lista atende; procure um com' : 'No common transistor on the list fits; look for one with'} ${req}.</div>`;
    const p = list[0], alt = list.slice(1, 3).map(a => a[0]).join(', ');
    return `<div class="qpn-pn"><b>${p[0]}</b><span>${kind} · ${p[1]}</span></div>`
      + `<div class="qpn-r">${pt ? 'Suporta' : 'Rated'}: ${nV} ${ev(p[2], 'V')} · ${nI} ${jf && p[6] ? ev(p[6], 'A') + ' – ' : ''}${ev(p[3], 'A')} · P ${ev(p[4], 'W')}${p[5] ? (pt ? ' (com dissipador)' : ' (with heatsink)') : ''}${hasB && HFE[p[0]] ? ` · h<sub>FE</sub> ≥ ${fmtN(hmin(p))} ${pt ? 'com' : 'at'} ${ev(icq, 'A')}` : ''}</div>`
      + (alt ? `<div class="qpn-r">${pt ? 'Também servem' : 'Also suitable'}: ${alt}</div>` : '');
  };
  // the part for the drawing on screen first; its complement for the mirrored circuit below
  const dev = jf ? 'JFET' : 'MOSFET', kN = fet ? (pt ? dev + ' canal N' : 'N-channel ' + dev) : 'NPN', kP = fet ? (pt ? dev + ' canal P' : 'P-channel ' + dev) : 'PNP';
  const sN = fet ? (pt ? 'Canal N' : 'N-channel') : 'NPN', sP = fet ? (pt ? 'Canal P' : 'P-channel') : 'PNP';
  const mir = pt ? `para a versão espelhada do circuito, com a fonte ${pnp ? 'positiva' : 'negativa'}` : `for the mirrored version of the circuit, with a ${pnp ? 'positive' : 'negative'} supply`;
  const body = pnp
    ? pick(fitP, kP) + `<div class="qpn-c">${sN} — ${mir}</div>` + pick(fit, kN)
    : pick(fit, kN) + `<div class="qpn-c">${sP} — ${mir}</div>` + pick(fitP, kP);
  const note = jf
    ? (pt ? 'Confira também se a tensão de estrangulamento V<sub>P</sub> do modelo escolhido bate com a da planilha; meça I<sub>DSS</sub> e V<sub>P</sub> da peça antes de fixar os resistores.' : 'Also check that the chosen part’s pinch-off voltage V<sub>P</sub> matches the sheet’s; measure the part’s I<sub>DSS</sub> and V<sub>P</sub> before fixing the resistors.')
    : fet
    ? (pt ? 'Confira também se a tensão de limiar e o K<sub>n</sub> do modelo escolhido batem com os da planilha.' : 'Also check that the chosen part’s threshold voltage and K<sub>n</sub> match the sheet’s.')
    : dl ? (pt ? `Darlington integrado (os dois transistores e o R<sub>BE</sub> no mesmo encapsulamento, h<sub>FE</sub> ≥ 750–1000 garantido). O β equivalente da planilha é ${fmtN(B.v(XL.cid(2, qs[0].p.beta[0], qs[0].p.beta[1])))}; para usar o β e o R<sub>BE</sub> da planilha, monte o par com dois transistores discretos (ex.: BC547B dirigindo um BD139, ou BC557B + BD140 na versão espelhada).` : `Integrated Darlington (both transistors and R<sub>BE</sub> in one package, h<sub>FE</sub> ≥ 750–1000 guaranteed). The sheet’s equivalent β is ${fmtN(B.v(XL.cid(2, qs[0].p.beta[0], qs[0].p.beta[1])))}; to use the sheet’s β and R<sub>BE</sub>, build the pair from two discrete transistors (e.g. a BC547B driving a BD139, or BC557B + BD140 in the mirrored version).`)
    : sz ? (pt ? 'No Sziklai os dois tipos vão juntos: o de cima é o Q<sub>1</sub> (driver, conduz só I/β<sub>2</sub>; um BC547B ou BC557B costuma bastar) e o de baixo é o Q<sub>2</sub>, complementar, que leva quase toda a corrente — é para ele que valem as exigências e o β<sub>2</sub> acima.' : 'In a Sziklai both types go together: the first is Q<sub>1</sub> (driver, carries only I/β<sub>2</sub>; a BC547B or BC557B is usually enough) and the second is Q<sub>2</sub>, the complement, which carries nearly all the current — the requirements and β<sub>2</sub> above apply to it.')
    : hasB ? '' : (pt ? 'Confira também se o β do modelo escolhido bate com o da planilha.' : 'Also check that the chosen part’s β matches the sheet’s.');
  return `<div class="qpn-h">${pt ? 'Transistores sugeridos' : 'Suggested transistors'}</div>${body}`
    + `<div class="qpn-r">${pt ? 'Exigido (com margem)' : 'Required (with margin)'}: ${req}</div><div class="qpn-n">${why} ${note}</div>`;
}
// ---- voltage and current on every part of a drawn amplifier: nodal analysis of its netlist
// DC: the sheet's quiescent currents drive the bias network (capacitors open); AC: small-signal model (gm, rπ, ro) at a mid-band frequency, peak values
function cSolve(A, z) {
  const n = z.length;
  const mul = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]];
  const div = (a, b) => { const d = b[0] * b[0] + b[1] * b[1]; return [(a[0] * b[0] + a[1] * b[1]) / d, (a[1] * b[0] - a[0] * b[1]) / d]; };
  const ab = a => Math.hypot(a[0], a[1]);
  for (let k = 0; k < n; k++) {
    let p = k; for (let i = k + 1; i < n; i++) if (ab(A[i][k]) > ab(A[p][k])) p = i;
    if (!(ab(A[p][k]) > 1e-300)) return null;
    [A[k], A[p]] = [A[p], A[k]]; [z[k], z[p]] = [z[p], z[k]];
    for (let i = k + 1; i < n; i++) {
      const f = div(A[i][k], A[k][k]); if (!f[0] && !f[1]) continue;
      for (let j = k; j < n; j++) { const t = mul(f, A[k][j]); A[i][j] = [A[i][j][0] - t[0], A[i][j][1] - t[1]]; }
      const t = mul(f, z[k]); z[i] = [z[i][0] - t[0], z[i][1] - t[1]];
    }
  }
  const x = new Array(n);
  for (let i = n - 1; i >= 0; i--) {
    let s = z[i];
    for (let j = i + 1; j < n; j++) { const t = mul(A[i][j], x[j]); s = [s[0] - t[0], s[1] - t[1]]; }
    x[i] = div(s, A[i][i]);
  }
  return x.every(v => isFinite(v[0]) && isFinite(v[1])) ? x : null;
}
function circOp(B, net) {
  const g = rc => { if (typeof rc === 'string') return MODEL.fx(B, rc); const v = B.v(XL.cid(2, rc[0], rc[1])); return typeof v === 'number' && isFinite(v) ? v : NaN; };
  const nodes = {}; let nn = 0;
  const ni = n => n === '0' ? -1 : n in nodes ? nodes[n] : (nodes[n] = nn++);
  const E = net.e.map(x => ({ ...x, ix: x.n.map(ni), val: x.v ? g(x.v) : NaN, P: Object.fromEntries(Object.entries(x.p || {}).map(([k, rc]) => [k, g(rc)])) }));
  const fmin = g(net.f), f = Math.max(1000, isFinite(fmin) ? 10 * fmin : 0), w = 2 * Math.PI * f;
  const res = {}, mod = [];
  const put = (k, ac, v, i) => { (res[k] || (res[k] = {}))[ac ? 'ac' : 'dc'] = { v, i }; };
  for (const ac of [false, true]) {
    let nb = 0;
    for (const x of E) x.br = x.t === 'V' || x.t === 'S' || (!ac && ((x.t === 'Q' && x.dc === 'beta') || (x.t === 'M' && x.dc === 'vgs'))) ? nn + nb++ : -1;
    const N = nn + nb, A = Array.from({ length: N }, () => Array.from({ length: N }, () => [0, 0])), z = Array.from({ length: N }, () => [0, 0]);
    let ok = true;
    const add = (i, j, re, im = 0) => { if (!isFinite(re) || !isFinite(im)) ok = false; else if (i >= 0 && j >= 0) { A[i][j][0] += re; A[i][j][1] += im; } };
    const Y = (a, b, re, im = 0) => { add(a, a, re, im); add(b, b, re, im); add(a, b, -re, -im); add(b, a, -re, -im); };
    const inj = (i, I) => { if (!isFinite(I)) ok = false; else if (i >= 0) z[i][0] += I; };   // current pushed into node i
    const vsrc = (p, n, k, V) => { add(p, k, 1); add(n, k, -1); add(k, p, 1); add(k, n, -1); if (!isFinite(V)) ok = false; z[k][0] = V; };
    const vccs = (a, b, cp, cn, G) => { add(a, cp, G); add(a, cn, -G); add(b, cp, -G); add(b, cn, G); };   // G·(v_cp − v_cn) flowing a → b inside the part
    for (let i = 0; i < nn; i++) add(i, i, 1e-12);   // gmin: a node left on a capacitor alone (load or source taken out) still solves in DC
    for (const x of E) {
      const [a, b, c] = x.ix, P = x.P;
      if (x.t === 'R') Y(a, b, 1 / x.val);
      else if (x.t === 'C') { if (ac) Y(a, b, 0, w * x.val); }
      else if (x.t === 'V') vsrc(a, b, x.br, ac ? 0 : x.val);
      else if (x.t === 'S') vsrc(a, b, x.br, ac ? x.val : 0);
      else if (x.t === 'Q') {          // n = collector, base, emitter
        if (ac) { Y(b, c, 1 / P.rpi); Y(a, c, 1 / P.ro); vccs(a, c, b, c, P.gm); }
        else if (x.dc === 'beta') { vsrc(b, c, x.br, P.vbe); add(a, x.br, P.beta); add(c, x.br, -P.beta); }
        else { inj(a, -P.ic); inj(c, P.ic); inj(b, -P.ib); inj(c, P.ib); }
      } else if (x.t === 'M') {        // n = drain, gate, source
        if (ac) { Y(a, c, 1 / P.ro); vccs(a, c, b, c, P.gm); }
        else { inj(a, -P.id); inj(c, P.id); if (x.dc === 'vgs') vsrc(b, c, x.br, P.vgs); }   // stacked FET: its source sits V_GS below its gate
      }
    }
    const X = ok && cSolve(A, z); if (!X) continue;
    const V = i => i < 0 ? [0, 0] : X[i], sub = (p, q) => [p[0] - q[0], p[1] - q[1]], mag = p => Math.hypot(p[0], p[1]);
    for (const x of E) {
      const [a, b, c] = x.ix, P = x.P;
      if (x.t === 'R') { const v = sub(V(a), V(b)); put(x.k, ac, mag(v), mag(v) / x.val); }
      else if (x.t === 'C') { const v = sub(V(a), V(b)); put(x.k, ac, mag(v), ac ? mag(v) * w * x.val : 0); }
      else if (x.t === 'V' || x.t === 'S') put(x.k, ac, mag(sub(V(a), V(b))), mag(X[x.br]));
      else {
        const vo = sub(V(a), V(c)), vin = sub(V(b), V(c));
        let i;
        if (ac) i = mag([P.gm * vin[0] + vo[0] / P.ro, P.gm * vin[1] + vo[1] / P.ro]);
        else i = x.t === 'M' ? P.id : x.dc === 'beta' ? Math.abs(P.beta * X[x.br][0]) : P.ic;
        put(x.k, ac, mag(vo), i);
        // the parts of the small-signal model, signed against v_be (v_gs): its two currents add up to the collector's
        if (ac) { const m = mag(vin) || 1, re = p => (p[0] * vin[0] + p[1] * vin[1]) / m, vbe = mag(vin), vce = re(vo); mod.push([x.k, { be: { v: vbe, i: P.rpi ? vbe / P.rpi : 0 }, dep: { v: vbe, i: P.gm * vbe }, ro: { v: vce, i: vce / P.ro }, c: { v: vce, i: P.gm * vbe + vce / P.ro } }]); }
      }
    }
    // round-off residue (an AC-grounded node shows "0,0001 pV"): zero below a billionth of the largest value
    const mx = q => Math.max(...Object.values(res).map(r => r[ac ? 'ac' : 'dc'] ? r[ac ? 'ac' : 'dc'][q] : 0));
    const lim = { v: mx('v') * 1e-9, i: mx('i') * 1e-9 };
    for (const r of Object.values(res)) { const o = r[ac ? 'ac' : 'dc']; if (o) for (const q of ['v', 'i']) if (o[q] < lim[q]) o[q] = 0; }
  }
  // average power: V·I in DC (what the supply delivers, for Vcc); a resistor also heats with the AC peak values, Vp·Ip / 2
  for (const x of E) { const r = res[x.k], d = r && r.dc; if (!d) continue; d.p = x.t === 'C' || x.t === 'S' ? 0 : d.v * d.i + (x.t === 'R' && r.ac ? r.ac.v * r.ac.i / 2 : 0); }
  for (const [k, o] of mod) for (const q in o) res[k + '.' + q] = { ac: o[q] };
  return { f, res };
}
function bindImages(body) {
  fillCirc(calc.B, body);
  body.querySelectorAll('figure.svgf svg').forEach(sv => sv.onclick = () => { const c = sv.cloneNode(true); ['norl', 'nosrc'].forEach(k => { if (sv.closest('figure').classList.contains(k)) c.classList.add(k); }); zoomView(c, true); });
  body.querySelectorAll('[data-sw]').forEach(bt => bt.onclick = () => { const k = bt.dataset.sw; LS.set(k, !LS.get(k, false)); renderSheet(); });
  body.querySelectorAll('[data-go]').forEach(h => h.onclick = () => replaceRoute(`#/c/${calc.id}/${h.dataset.go}`, 1));
  body.querySelectorAll('figure img').forEach(img => img.onclick = () => {
    const im = new Image(); im.alt = ''; im.src = img.getAttribute('src'); zoomView(im, false);
  });
}
// full-screen view of a drawing: two fingers pinch the zoom (ctrl + wheel on a desktop), one finger pans, a tap or Back closes it
function zoomView(el, svg) {
  const ov = document.createElement('div'); ov.className = 'imgzoom' + (svg ? ' svgz' : '');
  ov.appendChild(el); document.body.appendChild(ov); zoomView.ov = ov;
  const vb = svg && el.viewBox && el.viewBox.baseVal;
  const ratio = () => vb && vb.width ? vb.height / vb.width : (el.naturalWidth ? el.naturalHeight / el.naturalWidth : 0.6);
  let W = 0, lo = 0, hi = 0, pin = null, quiet = 0;
  const setW = (w, px, py) => {
    const r = el.getBoundingClientRect(), fx = r.width ? (px - r.left) / r.width : .5, fy = r.height ? (py - r.top) / r.height : .5;
    W = Math.min(hi, Math.max(lo, w)); el.style.width = W + 'px';
    const r2 = el.getBoundingClientRect();
    ov.scrollLeft += r2.left + fx * r2.width - px; ov.scrollTop += r2.top + fy * r2.height - py;
  };
  const init = () => {
    const vw = ov.clientWidth, vh = ov.clientHeight, k = ratio();
    lo = Math.min(vw, vh / k);                       // whole drawing on screen
    const start = svg ? Math.max(vw, Math.min(1150, 2.6 * vw)) : Math.max(vw, el.naturalWidth || vw);
    hi = Math.max(start * 4, vw * 6);
    W = start; el.style.width = W + 'px';
  };
  if (svg || el.complete) init(); else el.onload = init;
  const dist = t => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
  const mid = t => [(t[0].clientX + t[1].clientX) / 2, (t[0].clientY + t[1].clientY) / 2];
  ov.addEventListener('touchstart', e => {
    if (e.touches.length !== 2) return;
    const [x, y] = mid(e.touches), r = el.getBoundingClientRect();
    pin = { d: dist(e.touches) || 1, w: W, fx: (x - r.left) / r.width, fy: (y - r.top) / r.height };
  }, { passive: true });
  ov.addEventListener('touchmove', e => {
    if (!pin || e.touches.length !== 2) return;
    e.preventDefault();
    const [x, y] = mid(e.touches);
    W = Math.min(hi, Math.max(lo, pin.w * dist(e.touches) / pin.d)); el.style.width = W + 'px';
    const r = el.getBoundingClientRect();           // keep the point under the fingers where it was
    ov.scrollLeft += r.left + pin.fx * r.width - x; ov.scrollTop += r.top + pin.fy * r.height - y;
  }, { passive: false });
  const end = e => { if (pin && e.touches.length < 2) { pin = null; quiet = Date.now(); } };
  ov.addEventListener('touchend', end); ov.addEventListener('touchcancel', end);
  ov.addEventListener('wheel', e => { if (!e.ctrlKey) return; e.preventDefault(); setW(W * Math.exp(-e.deltaY / 300), e.clientX, e.clientY); }, { passive: false });
  ov.onclick = () => { if (Date.now() - quiet > 450) closeZoom(); };
}
function closeZoom() { const ov = zoomView.ov; if (!ov || !ov.isConnected) return false; ov.remove(); zoomView.ov = null; return true; }
// the title strip of a tab is not shown, on the screen or in the report: the bar and the tab name already say it.
// The subtitle strip(s) under it read as plain text
function dropTitle(groups) {
  const banner = groups.find(x => x.hdr);
  if (!banner || !banner.hdr.st.bg || !isDark(banner.hdr.st.bg)) return null;
  const isStrip = (gr, k) => gr && gr.hdr && (k === 0 || (gr.items.every(b => b.type === 'text') && /[.!?]$/.test(gr.hdr.txt.trim()) && gr.hdr.txt.length >= 30));
  for (let k = 0, i = groups.indexOf(banner) + 1; !(k === 0 && banner.items.some(b => b.type !== 'text')) && isStrip(groups[i], k); k++, i++) { const gr = groups[i]; gr.items.unshift(gr.hdr); gr.hdr = null; }
  return banner;
}
function renderSheet() {
  const { B, s } = calc;
  const body = $('#sheetbody');
  const y = window.scrollY;
  calc.refs = []; calc.charts = [];
  if (B.meta.sheets[s].virt === 'viz') {
    $('#keys').hidden = true;
    body.innerHTML = QuantViz.html(B, XL.cid);
    QuantViz.bind(body, B, XL.cid, (id, v) => setVal({ id }, v));
    return;
  }
  if (B.meta.sheets[s].virt === 'img') { $('#keys').hidden = true; body.innerHTML = renderImages(B); bindImages(body); refreshDev(B); return; }
  if (B.meta.sheets[s].virt === 'model') {
    $('#keys').hidden = true;
    if (window.CIRC) { body.innerHTML = MODEL.html(B); bindImages(body); }
    else { body.innerHTML = ''; loadCirc().then(() => { if (calc && calc.B === B && calc.s === s && document.contains(body)) renderSheet(); }, () => {}); }
    refreshDev(B); return;
  }
  if (B.meta.sheets[s].virt === 'wave') { $('#keys').hidden = true; WAVE.render(B, body); refreshDev(B); return; }
  if (B.meta.sheets[s].virt === 'sweep') { $('#keys').hidden = true; SWEEP.render(B, body); refreshDev(B); return; }
  if (B.meta.sheets[s].virt === 'video') { $('#keys').hidden = true; VIDEO.render(B, body); refreshDev(B); return; }
  if (calc.grid) { $('#keys').hidden = true; body.innerHTML = renderGrid(B, s); bindInputs(body); refresh(); return; }
  const blocks = analyze(B, s);
  if ((guideOf(B) || {}).s === s) $('#keys').hidden = true; else renderKeys(B, blocks);   // the results of the current design would pass for the answer to the questions
  const coll = collSet();
  const out = [];
  const aux = [];
  // group blocks under their section header
  const groups = []; let g = { hdr: null, items: [] }; groups.push(g);
  for (const b of blocks) {
    if (b.type === 'table' && b.aux) { aux.push(b); continue; }
    if (b.type === 'text' && b.isHdr) { g = { hdr: b, items: [] }; groups.push(g); continue; }
    g.items.push(b);
  }
  // anchored charts close their section, after every row of it
  for (const gr of groups) { const ch = gr.items.filter(b => b.type === 'chart' && b.anch); if (ch.length) gr.items = [...gr.items.filter(b => !ch.includes(b)), ...ch]; }
  const hdrStyle = st => {
    const bg = st.bg && st.bg !== 'FFFFFF' ? '#' + st.bg : null;
    let fg = st.fg && st.fg !== '000000' ? '#' + st.fg : (bg && isDark(st.bg) ? '#fff' : null);
    // the workbook's grey-on-pale headers fail contrast (and on the dark card even more): fall back to black/white
    if (fg && st.fg && cRatio(st.fg, st.bg && st.bg !== 'FFFFFF' ? st.bg : (document.documentElement.classList.contains('dark') ? '18202B' : 'FFFFFF')) < 4.5) fg = bg ? (isDark(st.bg) ? '#fff' : '#1d232b') : null;
    return (bg ? `background:${bg};` : '') + (fg ? `color:${fg};` : (bg ? 'color:#1d232b;' : ''));
  };
  const chev = `<i class="chev">${icon(IC.chev)}</i>`;
  const infoOnly = !blocks.some(b => b.type === 'item' || b.type === 'table' || b.type === 'chart');
  const isDoc = docMode(B, s, blocks);
  const banner = infoOnly || isDoc ? null : dropTitle(groups);
  const isInp = b => b.type === 'item' && b.seg.vals.some(v => v.inp);
  const nIn = blocks.filter(isInp).length;
  const nOut = blocks.filter(b => (b.type === 'item' && !isInp(b)) || (b.type === 'table' && !b.aux) || b.type === 'chart').length;
  // inputs stay where the sheet puts them (no "Inputs first" regrouping)
  const split = false;
  const serHdr = gr => hasSeries(B) && gr.hdr && /\bE(12|24)\b/.test(gr.hdr.txt);
  const noteHtml = t => /\d\/\d = /.test(t) ? `<div class="note">${escSup(t)}</div>` : isLongTxt(t) ? `<div class="note rt">${richText(t)}</div>` : `<div class="note">${inl(t)}</div>`;
  const emit = (list, hdr, ck) => {
    let open = false;
    const openSec = () => { if (!open) { out.push(`<div class="sec${hdr ? ' cl' : ''}${hdr && coll.has(ck) ? ' coll' : ''}"${hdr ? ` data-ck="${esc(ck)}"` : ''}>`); if (hdr) out.push(hdr); hdr = null; open = true; } };
    const close = () => { if (open) { out.push('</div>'); open = false; } };
    for (const b of list) {
      if (b.type === 'text') { if (open || hdr) { openSec(); out.push(noteHtml(b.txt)); } else out.push(isLongTxt(b.txt) ? `<div class="sec rtc">${richText(b.txt)}</div>` : `<div class="note loose">${inl(b.txt)}</div>`); continue; }
      if (b.type === 'item') { openSec(); out.push(whyHtml(B, s, b.seg) + renderItem(B, b.seg)); continue; }
      if (b.type === 'table') { openSec(); out.push(renderTable(B, b)); continue; }
      if (b.type === 'chart') { openSec(); out.push(`<div class="chart" data-ch="${b.idx}"><div class="ct"></div><div class="cb"></div></div>`); }
    }
    close();
  };
  const hdrHtml = gr => gr.hdr && gr !== banner ? `<div class="sh" style="${hdrStyle(gr.hdr.st)}"><span>${mathLab(gr.hdr.txt)}</span>${serHdr(gr) ? seriesSeg(B) : ''}${chev}</div>` : null;
  if (isDoc) {
    out.push(renderDoc(B, s));
  } else if (infoOnly) {
    // how-to / readme tabs: one title, light sub-titles, short entries gathered in a list card, long texts as readable cards
    out.push('<div class="info">');
    const txtOf = gr => gr.items.filter(b => b.type === 'text').map(b => b.txt);
    const hasSteps = t => /(^|\n)\s*\d{1,2}\s*[-–—.)]\s/.test(t);
    const compact = gr => { const t = txtOf(gr); const all = t.join('\n'); return gr.hdr && gr.hdr.txt.length <= 48 && t.length >= 1 && t.length <= 2 && all.length <= 280 && !hasSteps(all); };
    const textGroups = groups.filter(gr => txtOf(gr).length).length;
    let i = 0, heroDone = false, dl = [];
    const flushDl = () => { if (dl.length) { out.push(`<div class="sec dl">${dl.join('')}</div>`); dl = []; } };
    while (i < groups.length) {
      const gr = groups[i], t = txtOf(gr);
      if (gr.hdr && !heroDone) {
        heroDone = true;
        out.push(`<h3 class="ih">${icon(IC.info)}<span>${esc(gr.hdr.txt)}</span></h3>`);
        const nx = groups[i + 1];
        if (!t.length && nx && nx.hdr && !txtOf(nx).length && nx.hdr.txt.length > 30) { out.push(`<p class="hsub">${escSup(nx.hdr.txt)}</p>`); i += 2; continue; }
      } else if (compact(gr)) {
        const ttl = gr.hdr.txt.replace(/^[►▶▸→•]\s*/, '');
        const norm = x => x.toLowerCase().replace(/^\d+\s*[-–.]?\s*/, '').trim();
        const tgt = B.meta.sheets.findIndex((sh, k) => k !== s && sh.state === 'visible' && (norm(sh.name) === norm(ttl) || sh.name.toLowerCase() === ttl.toLowerCase()));
        dl.push(`<div class="dli${tgt >= 0 ? ' go' : ''}"${tgt >= 0 ? ` data-go="${tgt}"` : ''}><b>${esc(ttl)}</b><span>${t.map(x => inl(x)).join('<br>')}</span>${tgt >= 0 ? `<i class="chev">${icon(IC.chev)}</i>` : ''}</div>`);
        i++; continue;
      } else {
        flushDl();
        if (gr.hdr) out.push(`<h4 class="ih2">${esc(gr.hdr.txt)}</h4>`);
      }
      if (t.length) {
        flushDl();
        const all = t.join('\n');
        if (textGroups === 1 && !hasSteps(all) && all.length < 900) out.push(`<div class="callout">${icon(IC.bulb)}<div>${richText(all)}</div></div>`);
        else out.push(`<div class="sec rtc">${t.map(x => richText(x)).join('')}</div>`);
      }
      i++;
    }
    flushDl();
    out.push('</div>');
  } else if (split) {
    out.push(`<div class="sec ins cl${coll.has('in*') ? ' coll' : ''}" data-ck="in*"><div class="cap">${icon('M3 17.3V21h3.8L17.8 9.9l-3.7-3.7zM20.7 7a1 1 0 0 0 0-1.4l-2.3-2.3a1 1 0 0 0-1.4 0l-1.8 1.8 3.7 3.7z')}<span>${esc(T('inputs'))}</span><small>${nIn}</small>${chev}</div>`);
    let grpOpen = false;
    for (const gr of groups) {
      const ins = gr.items.filter(isInp);
      if (!ins.length) continue;
      const hasOut = gr.items.some(b => !isInp(b) && b.type !== 'text');
      if (grpOpen) { out.push('</div>'); grpOpen = false; }
      if (gr.hdr && gr !== banner) {
        const ck = 'in:' + ckOf(gr.hdr.txt);
        out.push(`<div class="grp cl${coll.has(ck) ? ' coll' : ''}" data-ck="${esc(ck)}"><div class="sub"><span>${mathLab(gr.hdr.txt)}</span><small>${ins.length}</small>${chev}</div>`); grpOpen = true;
      }
      for (const b of gr.items) {
        if (isInp(b)) out.push(renderItem(B, b.seg));
        else if (b.type === 'text' && !hasOut) { out.push(noteHtml(b.txt)); b.moved = true; }
      }
    }
    if (grpOpen) out.push('</div>');
    out.push('</div>');
    out.push(`<div class="cap out">${icon('M3 3v18h18v-2H5V3zm4 12h2v-5H7zm4 0h2V7h-2zm4 0h2v-8h-2z')}<span>${esc(T('results'))}</span></div>`);
    for (const gr of groups) {
      const rest = gr.items.filter(b => !isInp(b) && !b.moved);
      if (!rest.length || rest.every(b => b.type === 'text') && gr.items.some(isInp)) continue;
      emit(rest, hdrHtml(gr), gr.hdr ? ckOf(gr.hdr.txt) : '');
    }
  } else {
    const gd = guideOf(B);
    if (gd && gd.main === s) out.push(B._undo ? guideCard('gdundo', IC.reset, 'gdDone', 'gdDoneSub') + (B._gdMsg ? `<div class="note loose" id="gdmsg">${esc(B._gdMsg)}</div>` : '') : '', guideCard('gdgo', IC.guide, 'gdBtn', 'gdSub'));
    if (gd && gd.s === s) out.push(guideCard('gdfill', IC.guide, 'gdFill', 'gdFillSub'), `<div class="note loose">${esc(T('gdIntro'))}</div>`);
    for (const gr of groups) {
      if (!gr.items.length && gr.hdr && gr !== banner && /:( |$)/.test(gr.hdr.txt)) { out.push(`<div class="note loose">${inl(gr.hdr.txt)}</div>`); continue; }   // "Total: 24 transistores…" is a line of text
      if (!gr.items.length && gr.hdr && gr !== banner) { out.push(`<div class="sec">${hdrHtml(gr).replace(chev, '')}</div>`); continue; }
      emit(gr.items, hdrHtml(gr), gr.hdr ? ckOf(gr.hdr.txt) : '');
    }
  }
  if (aux.length) out.push(`<details class="sec aux"><summary>${esc(T('aux')(aux.length))}</summary>${aux.map(b => renderTable(B, b)).join('')}</details>`);
  if (!out.length) out.push(`<div class="empty">—</div>`);
  body.innerHTML = out.join('');
  // charts
  body.querySelectorAll('.chart').forEach(el => {
    const spec = B.meta.charts[+el.dataset.ch];
    const ch = new XChart.Chart(el.querySelector('.cb'), spec);
    calc.charts.push({ el, spec, ch });
  });
  body.querySelectorAll('button.addpt').forEach(btn => btn.onclick = () => {
    const g = B.growTables().find(x => x.s + ':' + x.L === btn.dataset.gt); if (!g) return;
    const op = +btn.dataset.op;
    if (op < 0 && g.n) {   // forget the inputs of the removed point
      const vr = B.vrow(g, g.n);
      STO.drop(B, g.cells.map(c => XL.cid(g.s, vr, c[1])));
    }
    B.setRows(g, g.n + op);
    STO.setRows(B, g, g.n);
    B.calc(); renderSheet();
    if (op > 0) { const ins = document.querySelectorAll(`#sheetbody button.addpt[data-gt="${btn.dataset.gt}"]`)[0]; const tr = ins && ins.closest('tr').previousElementSibling; const f = tr && tr.querySelector('input'); if (f) f.focus(); }
  });

  body.querySelectorAll('.cl[data-ck]').forEach(el => { const h = el.querySelector(':scope > .sh, :scope > .cap, :scope > .sub'); if (h) h.onclick = e => { if (e.target.closest('.seg, button, input, a')) return; toggleColl(el); }; });
  bindSeries(body, false);
  body.querySelectorAll('.dli[data-go]').forEach(el => el.onclick = () => { const ns = +el.dataset.go; replaceRoute(`#/c/${calc.id}/${ns}`, calc.vi.indexOf(ns) > calc.vi.indexOf(s) ? 1 : -1); });
  body.querySelectorAll('.cmt').forEach(c => c.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); c.click(); } });
  body.querySelectorAll('.cmt').forEach(c => c.onclick = (e) => { e.stopPropagation(); openSheet(`<div class="note rt" style="padding:18px 16px;font-size:14px;color:var(--fg)">${richText(c.dataset.t)}</div>`); });
  body.querySelectorAll('.it').forEach(row => { if (!row.querySelector('input,select') && row.querySelector('.v[data-k]')) { row.classList.add('tap'); row.onclick = () => resultMenu(row); } });
  // a calculated value right above its "Escolha o valor real" field: a button copies it there unrounded (theoretical design)
  calc.refs.forEach((r, i) => {
    if (!r.dev) return;
    const sp = body.querySelector(`.v[data-cid="${r.dev.id}"]`), it = sp && sp.closest('.it');
    if (it && !it.querySelector('.cpd')) it.querySelector('.vv').insertAdjacentHTML('beforebegin', `<button type="button" class="cpd" data-ri="${i}" title="${esc(T('useCalc'))}" aria-label="${esc(T('useCalc'))}">${icon(IC.cpd)}</button>`);
  });
  body.querySelectorAll('.cpd').forEach(b => b.onclick = e => { e.stopPropagation(); useCalc(calc.refs[+b.dataset.ri]); });
  bindGuide(body, B);
  bindInputs(body);
  refresh();
  if (y) window.scrollTo(0, y);
  if (pendingCid) {
    const cid = pendingCid; pendingCid = null;
    setTimeout(() => { const el = document.querySelector(`#sheetbody [data-cid="${cid}"]`); if (!el) return; for (let sec; (sec = el.closest('.coll'));) toggleColl(sec, false); const row = el.closest('.it') || el; row.scrollIntoView({ block: 'center' }); row.classList.add('flash'); pulseHint(row); }, 120);
  }
}
function lumi(h) { const c = [0, 2, 4].map(i => { const v = parseInt(h.substr(i, 2), 16) / 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; }
function cRatio(a, b) { const x = lumi(a), y = lumi(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); }
function isDark(hex) { const r = parseInt(hex.slice(0, 2), 16), g = parseInt(hex.slice(2, 4), 16), b = parseInt(hex.slice(4, 6), 16); return (r * 299 + g * 587 + b * 114) / 1000 < 140; }

function cellRef(B, c, mode) {   // registers a live value element
  const k = calc.refs.length;
  calc.refs.push({ c, mode });
  return k;
}
// a name for the screen reader (and for messages): "V_CC — Tensão…" without the typesetting marks
const plainLab = s => String(s || '').replace(/_\{([^}]*)\}/g, ' $1').replace(/[_^{}]/g, ' ').replace(/\s+/g, ' ').replace(/\s*[:=]\s*$/, '').trim();
function inputHtml(B, c, cls, lab) {
  const k = cellRef(B, c, 'in'), ref = calc.refs[k]; ref.lab = plainLab(lab || cellLabel(B, c));
  const al = ` aria-label="${esc(ref.lab || T('inputs'))}"`;
  if (c.dv) return PARTS.wrapSel(B, c.id, `<select class="${cls || 'inp'}" data-k="${k}"${al}></select>`);
  return `<input class="${cls || 'inp'}" data-k="${k}"${al} inputmode="${isNumCell(B, c) ? 'decimal' : 'text'}" enterkeyhint="done" autocomplete="off">`;
}
function isNumCell(B, c) { const v = B.consts.get(c.id); return typeof v === 'number' || v === null || v === undefined; }
// capacitance, inductance and resistance inputs: a tap on the unit cycles the submultiple the number is shown and typed in
// (the cell keeps its own unit; only the display and the reading of what is typed change)
const PFX_OPT = { F: [-3, -6, -9, -12], H: [0, -3, -6, -9], 'Ω': [0, 3, 6] };
const PFX_EXP = { p: -12, n: -9, u: -6, 'µ': -6, 'μ': -6, m: -3, '': 0, k: 3, K: 3, M: 6 };
// resistances that are often a few milliohms also offer mΩ: signal-source resistance, RDS(on), ESR, DCR, sense / ballast / path resistors
const SRC_R = /resist[êe]ncia de sa[íi]da da fonte|source output resistance/i;
const LOW_R = /R_?\{?DS\}?\s*\(on\)|\bESR\b|\bDCR\b|^R_?\{?sc\}?\b|^R_?\{?s\}? — |^R_?\{?[ES]\}? (adotado|used)/i;
const LOW_R_ROW = /R_?\{?DS\}?\s*\(on\)|\bESR\b|resist[êe]ncia equivalente em condu[çc][ãa]o|equivalent on-resistance/i;   // table rows in Ω without a unit column
function pfxInfo(B, c, unit, lab) {
  if (!c || !c.inp || c.dv || !isNumCell(B, c)) return null;
  const code = (B.meta.fmts[c.nf] || '').replace(/\[[^\]]*\]/g, '');
  if (/%/.test(code.replace(/"[^"]*"/g, ''))) return null;
  let m = String(unit || '').trim().match(/^([pnuµμmkKM]?)(F|H|Ω|ohm)$/);
  if (!m && !String(unit || '').trim()) { if (/"[^"]*Ω[^"]*"/.test(code)) m = [0, '', 'Ω']; else m = String(fmtLit(B, c.nf)).trim().match(/^([pnuµμm]?)(F|H)$/); }
  if (!m) return null;
  const base = m[2] === 'ohm' ? 'Ω' : m[2], own = PFX_EXP[m[1]];
  const l = lab || '', opts = base === 'Ω' && (LOW_R.test(l) || LOW_R_ROW.test(l)) ? [-3, 0] : PFX_OPT[base].slice();
  if (base === 'Ω' && SRC_R.test(l)) opts.push(-3);
  if (!opts.includes(own) && !(base === 'F' && own === 0)) opts.push(own);
  opts.sort((a, b) => base === 'Ω' ? a - b : b - a);
  return { base, own, opts };
}
// the submultiple in use: the one the user picked, else the largest that keeps the number ≥ 1
function pfxCur(B, ref) {
  const p = ref.pfx, saved = STO.pfx(B, ref.c.id);
  if (p.opts.includes(saved)) return saved;
  const v = B.consts.get(ref.c.id), a = typeof v === 'number' ? Math.abs(v) * Math.pow(10, p.own) : 0;
  if (!a) return p.opts.includes(p.own) ? p.own : p.opts[Math.floor(p.opts.length / 2)];
  const down = p.opts.slice().sort((x, y) => y - x);
  return down.find(e => a / Math.pow(10, e) >= 1 - 1e-9) ?? down[down.length - 1];
}
const pfxScale = (ref, e) => Math.pow(10, ref.pfx.own - e);   // cell value × scale = number shown
const pfxLabel = (ref, e) => (PRE[e] || '') + ref.pfx.base;
function pfxText(v, k) {
  if (typeof v !== 'number') return v == null ? '' : String(v);
  let s = String(+(v * k).toPrecision(6));
  return lang === 'pt' ? s.replace('.', ',') : s;
}
function pfxButton(B, c, unit, lab) {
  const ref = calc.refs[calc.refs.length - 1], pf = pfxInfo(B, c, unit, lab);
  if (!pf) return '';
  ref.pfx = pf;
  return `<button type="button" class="pfx" data-pk="${calc.refs.length - 1}" title="${esc(T('pfxTip'))}"></button>`;
}
function comment(B, c) { const M = sheetModel(B, calc.s); const t = c && M.cm[c.id]; return t ? `<span class="cmt" role="button" tabindex="0" aria-label="${esc(T('expl'))}" data-t="${esc(supUnit(t))}">i</span>` : ''; }

// "Escolha o valor real" right under a calculated value: flag a chosen value far from the calculated one
const CHOSEN = /^(escolha o valor real|choose the actual value)( \((ignorado|ignored)[^)]*\))?$/i;
// also "Resistor de dreno" right under "Resistor de dreno (teórico, …)"
const chosenOf = (lab, calcLab) => CHOSEN.test(lab.trim()) || !!lab.trim() && String(calcLab).startsWith(lab.trim() + ' (t');
const DEV_WARN = 0.10, DEV_BAD = 0.30;   // E12 rounding stays within ~10 %; beyond 30 % the design targets drift visibly
let lastCalcOut = null, lastCalcCap = false, lastCalcLab = '';
function renderItem(B, sg) {
  if (!sg.vals.length) return `<div class="note">${escSup([sg.label, ...sg.units, ...sg.notes].filter(Boolean).map(c => textOf(B, c)).join(' '))}</div>`;
  const st = sg.vals[0] ? B.meta.styles[sg.vals[0].st] : {};
  const { lab, unit } = segUnit(B, sg);
  const notes = sg.notes.map(n => textOf(B, n)).filter(Boolean).join(' · ');
  const isRes = !sg.vals.some(v => v.inp) && ((st.bg && /^(EFF7EF|E2EFDA|C6EFCE|D9EAD3|EAF6EC|E8F4EE|DFF0D8)$/.test(st.bg) && st.b) || /^[►▶▸→]/.test(lab) || (st.b && st.sz >= 12));
  const v = sg.vals[0];
  const isText = v && (v.inp ? !isNumCell(B, v) || v.dv : typeof (v.f ? B.v(v.id) : B.consts.get(v.id)) === 'string');
  const longText = v && !v.inp && isText && String(v.f ? B.v(v.id) : B.consts.get(v.id)).length > 28;
  let cls = 'it' + (isRes ? ' res' : '') + (!sg.label ? ' solo' : '') + ((longText || (v && v.inp && isText && !v.dv && lab.length > 24)) ? ' wide' : '');
  if (v.inp && isVarSel(B, v)) return varSwitch(B, v, lab);
  let vh;
  let devh = '', pfxh = '';
  if (v.inp) {
    vh = inputHtml(B, v, '', CHOSEN.test(lab.trim()) && lastCalcLab ? lastCalcLab + ' — ' + lab : lab).replace('<', `<span hidden data-cid="${v.id}"></span><`);
    pfxh = pfxButton(B, v, unit, lab);
    if (lastCalcOut && chosenOf(lab, lastCalcLab) && isNumCell(B, v)) { Object.assign(calc.refs[calc.refs.length - 1], { dev: lastCalcOut, cap: lastCalcCap || isCapUnit(unit) }); devh = ' <span class="dev badge" hidden></span>'; }
    lastCalcOut = null;
  } else { const k = cellRef(B, v, 'out'); vh = `<span class="v" data-k="${k}" data-cid="${v.id}"></span>`; lastCalcOut = v.f ? v : null; lastCalcCap = isCapUnit(unit); lastCalcLab = lab; }
  const uh = pfxh ? `<span class="u up">${pfxh}</span>` : unit || !(cls.includes('wide') || cls.includes('solo')) ? `<span class="u" data-unit="${esc(unit)}">${escSup(unit)}</span>` : '';
  const nh = notes ? `<small>${mathLab(notes)}</small>` : '';
  return (v.inp ? PARTS.pickHtml(B, v.id) : '') + `<div class="${cls}">${sg.label || nh ? `<div class="lb">${mathLab(lab)}${v.inp ? PARTS.iconHtml(B, v.id) : ''}${sg.sym ? ` <span class="sym">${mathLab(textOf(B, sg.sym))}</span>` : ''}${devh}${comment(B, sg.label) || comment(B, v)}${nh}</div>` : ''}<div class="vv">${vh}${uh}</div></div>`;
}

// calculators with a type choice (BJT or MOSFET): only the chosen type's tabs, fields, table columns and chart series show.
// sel: the choice cell [sheet, row, col]; A: its value for variant A (anything else is B); rows/cols per sheet: [from, to, variant]
const VARIANT = { par: { sel: [1, 5, 2], A: 'BJT', tabs: { 2: 'A', 3: 'B' },
  rows: { 0: [[8, 8, 'A'], [9, 9, 'B']], 1: [[15, 19, 'A'], [20, 27, 'B'], [29, 29, 'A'], [30, 30, 'B']], 6: [[10, 10, 'B']] },
  cols: { 4: [[2, 2, 'A'], [3, 3, 'B']], 5: [[4, 6, 'A'], [7, 9, 'B']] }, ser: { 5: ['A', 'B'] } } };
function varOf(B) { const V = VARIANT[B.id]; return V ? (B.consts.get(XL.cid(V.sel[0], V.sel[1], V.sel[2])) === V.A ? 'A' : 'B') : null; }
const isVarSel = (B, c) => { const V = VARIANT[B.id]; return !!V && c.id === XL.cid(V.sel[0], V.sel[1], V.sel[2]); };
function tabShown(B, s) { const V = VARIANT[B.id]; return !V || !V.tabs[s] || V.tabs[s] === varOf(B); }
const inRanges = (B, list, x) => { const w = (list || []).find(([a, b]) => x >= a && x <= b); return !w || w[2] === varOf(B); };
function colShown(B, s, c) { const V = VARIANT[B.id]; return !V || inRanges(B, V.cols[s], c); }
// the sheet's blocks without the other type's rows; its tables learn which columns to leave out
function varFilter(B, s, bl) {
  const V = VARIANT[B.id]; if (!V) return bl;
  const out = bl.filter(b => b.type === 'chart' || b.type === 'table' || inRanges(B, V.rows[s], b.seg ? b.seg.r : b.r));
  if (V.cols[s]) for (const b of out) if (b.type === 'table') { b.hideCols = new Set(); for (let c = b.c1; c <= b.c2; c++) if (!colShown(B, s, c)) b.hideCols.add(c); }
  return out;
}
// the type choice as a large two-button switch on top of its tab
function varSwitch(B, v, lab) {
  const V = VARIANT[B.id], cur = B.consts.get(v.id), opts = v.dv && v.dv.list ? v.dv.list : [V.A, cur];
  return `<div class="it vsel"><div class="lb">${mathLab(lab)}</div><div class="seg vs" data-cur="${esc(cur)}">${opts.map(o => `<button data-vs="${esc(o)}" data-cid="${v.id}" class="${o === cur ? 'on' : ''}">${esc(o)}</button>`).join('')}</div></div>`;
}

// tables sized by the inputs: a row past the N the user chose (04 One by one) or where a resistor came out zero
// (05 Trade-off: no resistor needed for that imbalance on one of the types) is hidden, here, in its chart and in the report
const ROW_LIM = { par: [{ s: 4, r0: 13, r1: 24, n: [1, 6, 2] }, { s: 5, r0: 6, r1: 24, nz: [4, 7] }] };
function rowLim(B, s, r) { return (ROW_LIM[B.id] || []).find(L => L.s === s && r >= L.r0 && r <= L.r1) || null; }
function rowShown(B, s, r) {
  const L = rowLim(B, s, r); if (!L) return true;
  if (L.n) { const n = B.v(XL.cid(L.n[0], L.n[1], L.n[2])); return !(typeof n === 'number' && isFinite(n)) || r - L.r0 + 1 <= Math.max(1, Math.floor(n)); }
  return L.nz.filter(c => colShown(B, s, c)).every(c => { const v = B.v(XL.cid(s, r, c)); return typeof v !== 'number' || v !== 0; });
}
// the chart points of hidden rows go too (a series over one of these ranges)
function limChart(B, spec, d) {
  const V = VARIANT[B.id], vs = V && V.ser[spec.s];
  if (vs) { const k = varOf(B); d.series = d.series.filter((_, i) => !vs[i] || vs[i] === k); }
  const ls = (ROW_LIM[B.id] || []).filter(L => L.s === spec.s); if (!ls.length) return;
  const R = (spec.groups[0].series[0] || {}).y || '', m = R.match(/B\.R\((\d+),(\d+),\d+,(\d+),\d+\)/); if (!m) return;
  const s = +m[1], r0 = +m[2]; if (!ls.some(L => L.s === s && r0 === L.r0)) return;
  const keep = i => rowShown(B, s, r0 + i);
  for (const sr of d.series) sr.pts = sr.pts.filter(p => keep(p[2]));
  if (d.cats) { d.cats = d.cats.filter((_, i) => keep(i)); for (const sr of d.series) sr.pts = sr.pts.map((p, j) => d.kind === 'bar' ? [p[0], p[1], j] : p); }
}
function renderTable(B, t) {
  const c1 = t.c1, c2 = t.c2;
  const cols = [];
  const used = new Set();
  for (const sg of [...t.hdr, ...t.rows]) for (const c of [sg.label, ...sg.vals, ...sg.units, ...sg.notes, ...sg.texts]) if (c) used.add(c.c);
  // long explanation columns become an (i) on the row label instead of a tall column
  const noteCols = new Set();
  for (const sg of t.rows) for (const n of sg.notes) noteCols.add(n.c);
  for (const sg of t.rows) for (const v of [...sg.vals, ...(sg.label ? [sg.label] : [])]) noteCols.delete(v.c);
  for (let c = c1; c <= c2; c++) if (used.has(c) && !noteCols.has(c) && !(t.hideCols && t.hideCols.has(c))) cols.push(c);
  const rowNote = sg => sg.notes.filter(n => noteCols.has(n.c)).map(n => textOf(B, n)).join(' ');
  const colHdr = {};
  for (const h of t.hdr) for (const c of [h.label, ...h.vals, ...h.units, ...h.notes, ...h.texts]) if (c) colHdr[c.c] = (colHdr[c.c] || '') + ' ' + textOf(B, c);
  const rowHtml = (sg, isHdr) => {
    const cells = {};
    for (const c of [sg.label, ...sg.vals, ...sg.units, ...sg.notes, ...sg.texts]) if (c) cells[c.c] = c;
    if (!isHdr && sg.textOnly && sg.texts.length === 1) {
      const st = B.meta.styles[sg.texts[0].st];
      const sty = st.bg ? `background:#${st.bg};color:${isDark(st.bg) ? '#fff' : '#1d232b'}` : '';
      return `<tr class="grp"><td colspan="${cols.length}" style="${sty}">${escSup(textOf(B, sg.texts[0]))}</td></tr>`;
    }
    const rowLab = sg.label && !isHdr ? String(textOf(B, sg.label)) : '', lowRow = LOW_R_ROW.test(rowLab) && !sg.units.length && !Object.values(cells).some(c => /^\s*(mΩ|mohm)\s*$/i.test(textOf(B, c) || ''));
    let h = !isHdr && rowLim(B, calc.s, sg.r) ? `<tr data-lr="${sg.r}">` : '<tr>';
    for (const col of cols) {
      const c = cells[col];
      const tag = isHdr || (sg.textOnly) ? 'th' : 'td';
      if (!c) { h += `<${tag}></${tag}>`; continue; }
      const st = B.meta.styles[c.st];
      if (isHdr || sg.textOnly) {
        const sty = st.bg && st.bg !== 'FFFFFF' ? ` style="background:#${st.bg};color:${isDark(st.bg) ? '#fff' : '#1d232b'}"` : '';
        h += `<th${sty}>${cellTxt(textOf(B, c))}</th>`; continue;
      }
      if (c.inp) { const ih = inputHtml(B, c, 'ti', [rowLab, colHdr[col]].map(x => String(x || '').trim()).filter(Boolean).join(', ')) + PARTS.iconHtml(B, c.id, true), pb = pfxButton(B, c, lowRow ? 'Ω' : '', rowLab); h += `<td class="in${isNumCell(B, c) && !c.dv ? '' : ' tx'}${pb ? ' hp' : ''}">${pb ? `<div class="pw">${ih}${pb}</div>` : ih}</td>`; continue; }
      if (c === sg.label) { const nt = rowNote(sg); h += `<td class="txt">${cellTxt(textOf(B, c))}${nt ? `<span class="cmt" role="button" tabindex="0" aria-label="${esc(T('expl'))}" data-t="${esc(nt)}">i</span>` : comment(B, c)}</td>`; continue; }
      if (c.k === 'txt' || (!c.f && typeof B.consts.get(c.id) === 'string')) { h += `<td class="txt">${cellTxt(textOf(B, c))}${comment(B, c)}</td>`; continue; }
      const k = cellRef(B, c, 'out');
      h += `<td data-k="${k}"${colHdr[col] ? ` data-hu="${esc(colHdr[col].trim())}"` : ''}></td>`;
    }
    return h + '</tr>';
  };
  // a growable point table: the extra points the user added go after its last row, then the add/remove buttons
  const vrows = sg => {
    const g = B.growAt(calc.s, sg.r);
    if (!g) return '';
    let h = '';
    for (let k = 1; k <= g.n; k++) {
      const vr = B.vrow(g, k);
      const m = c => c && c.c >= g.c1 && c.c <= g.c2 ? { ...c, r: vr, id: XL.cid(g.s, vr, c.c) } : null;
      const v = { ...sg, r: vr, label: m(sg.label), vals: sg.vals.map(m).filter(Boolean), units: sg.units.map(m).filter(Boolean), notes: sg.notes.map(m).filter(Boolean), texts: (sg.texts || []).map(m).filter(Boolean) };
      h += rowHtml(v, false);
    }
    return h + `<tr class="addpt"><td colspan="${cols.length}"><button class="addpt" data-gt="${g.s}:${g.L}" data-op="1">+ ${esc(T('addPt'))}</button>${g.n ? `<button class="addpt rm" data-gt="${g.s}:${g.L}" data-op="-1">− ${esc(T('rmPt'))}</button>` : ''}</td></tr>`;
  };
  const body = t.rows.map(sg => rowHtml(sg, false) + vrows(sg)).join('');
  const head = t.hdr.map(h => rowHtml(h, true)).join('');
  // every table is shown whole: no "show all" folding
  return `<div class="tblw"><table class="t fit">${head}${body}</table></div>`;
}
// sheet tables: each column takes the width of its widest entry instead of fixed minimums. Input boxes size to the
// longest value of their column; long texts still wrap, but not below the shorter of their one-line width and a floor
const fitCv = document.createElement('canvas').getContext('2d');
// the computed `font` shorthand can come back empty (then the canvas measures in 10px sans): build it from its parts
const fitW = (el, s) => { const cs = getComputedStyle(el); fitCv.font = cs.font || `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`; return fitCv.measureText(s).width; };
function fitInput(el, w) { el.style.width = Math.ceil(Math.max(w, fitW(el, el.value || '00'), 30) + 6) + 'px'; }
function fitText(tb) {
  if (tb.dataset.fit) return;
  tb.dataset.fit = 1;
  for (const r of tb.rows) for (const c of r.cells) {
    const floor = c.colSpan > 1 || c.tagName !== 'TD' ? 0 : c.cellIndex === 0 ? 110 : c.classList.contains('txt') ? 120 : 0;
    c.style.minWidth = floor ? Math.min(floor, Math.ceil(fitW(c, c.textContent) + 16 + (c.querySelector('.cmt') ? 22 : 0))) + 'px' : '0';
  }
}
function fitTables(root) {
  root.querySelectorAll('table.t').forEach(tb => {
    const inW = {}, ins = [...tb.querySelectorAll('td.in input')];
    for (const el of ins) { const ci = el.closest('td').cellIndex; inW[ci] = Math.max(inW[ci] || 0, fitW(el, el.value || '00')); }
    for (const el of ins) fitInput(el, inW[el.closest('td').cellIndex]);
    fitText(tb);
  });
}
// the quick tools and pinouts build their own tables: size those as they appear
let fitPend = 0;
// inputs drawn by the quick tools: the screen reader takes the name from the row's label, the heading or the placeholder
function nameInputs() {
  for (const el of document.querySelectorAll('#view input:not([aria-label]):not([aria-labelledby]), #view select:not([aria-label]):not([aria-labelledby])')) {
    if (el.labels && el.labels.length) continue;
    const it = el.closest('.it'), lb = it && it.querySelector('.lb'), prev = el.closest('.bandrow, label'), cap = el.closest('.sec') && el.closest('.sec').querySelector('.cap');
    const t = lb ? (lb.firstChild && lb.firstChild.nodeType === 3 ? lb.firstChild.textContent : lb.textContent) : prev ? prev.textContent : el.placeholder || el.title || (cap && cap.textContent);
    if (t && t.trim()) el.setAttribute('aria-label', plainLab(t).slice(0, 120));
  }
}
new MutationObserver(() => {
  if (fitPend) return;
  fitPend = requestAnimationFrame(() => { fitPend = 0; document.querySelectorAll('table.t:not([data-fit])').forEach(fitText); nameInputs(); });
}).observe(document.body, { childList: true, subtree: true });

function renderGrid(B, s) {
  const sh = B.meta.sheets[s];
  const M = sheetModel(B, s);
  const hc = new Set(sh.hc), hr = new Set(sh.hr);
  const maxR = Math.min(sh.nr, 400), maxC = Math.min(sh.nc, 80);
  const byPos = new Map();
  for (const c of sh.cells) byPos.set(c[0] * 1000 + c[1], c);
  const covered = new Set(); const spans = {};
  for (const m of sh.merges) { spans[m[0] * 1000 + m[1]] = m; for (let r = m[0]; r <= m[2]; r++) for (let c = m[1]; c <= m[3]; c++) if (r !== m[0] || c !== m[1]) covered.add(r * 1000 + c); }
  const colName = n => { let s = ''; while (n) { const m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = Math.floor((n - 1) / 26); } return s; };
  let h = '<div class="gridw"><table class="g"><tr><th></th>';
  const cols = []; for (let c = 1; c <= maxC; c++) if (!hc.has(c)) { cols.push(c); h += `<th>${colName(c)}</th>`; }
  h += '</tr>';
  const dvs = sh.dv || [];
  for (let r = 1; r <= maxR; r++) {
    if (hr.has(r)) continue;
    h += `<tr><td class="rh">${r}</td>`;
    for (const c of cols) {
      const key = r * 1000 + c;
      if (covered.has(key)) continue;
      const m = spans[key];
      const span = m ? ` colspan="${cols.filter(x => x >= m[1] && x <= m[3]).length}" rowspan="${m[2] - m[0] + 1}"` : '';
      const e = byPos.get(key);
      if (!e) { h += `<td${span}></td>`; continue; }
      const st = B.meta.styles[e[2]];
      const sty = (st.bg ? `background:#${st.bg};` : '') + (st.fg && st.fg !== '000000' && (st.bg || !isDark(st.fg)) ? `color:#${st.fg};` : (st.bg ? 'color:#1d232b;' : '')) + (st.b ? 'font-weight:700;' : '') + (st.i ? 'font-style:italic;' : '') + (st.h === 'center' ? 'text-align:center;' : '') + (st.h === 'right' ? 'text-align:right;' : '');
      const cell = { r, c, st: e[2], nf: e[3], f: e[4] === 'f', inp: e[5] === 1, id: XL.cid(s, r, c) };
      for (const d of dvs) if (r >= d.r[0] && r <= d.r[2] && c >= d.r[1] && c <= d.r[3]) { cell.dv = d; if (!cell.f) cell.inp = true; }
      const wr = st.w ? ' wr' : '';
      if (cell.inp) { h += `<td class="in${wr}"${span} style="${sty}">${inputHtml(B, cell, 'gi')}</td>`; continue; }
      if (!cell.f) { const v = e[4] === '\u0001f' ? 'f' : e[4]; const num = typeof v === 'number'; h += `<td class="${wr}"${span} style="${sty}${num && !st.h ? 'text-align:right;' : ''}">${num ? esc(fmt(B, v, e[3])) : v === null ? '' : escSup(String(v))}</td>`; continue; }
      const k = cellRef(B, cell, 'grid');
      h += `<td class="${wr}"${span} data-k="${k}" style="${sty}"></td>`;
    }
    h += '</tr>';
  }
  return h + '</table></div>';
}

function bindInputs(root) {
  PARTS.bind(root);
  root.querySelectorAll('.pfx').forEach(b => b.onclick = () => {
    const ref = calc.refs[+b.dataset.pk], B = calc.B, o = ref.pfx.opts;
    STO.setPfx(B, ref.c.id, o[(o.indexOf(pfxCur(B, ref)) + 1) % o.length]);
    refresh();
  });
  root.querySelectorAll('[data-vs]').forEach(b => b.onclick = () => {
    if (b.classList.contains('on')) return;
    const B = calc.B, y = window.scrollY;
    setVal({ id: +b.dataset.cid }, b.dataset.vs);
    B._wide = null;   // the highlights came from the other type's tab
    showCalc(calc.id, calc.s, calc.grid).then(() => window.scrollTo(0, y));
  });
  root.querySelectorAll('input[data-k], select[data-k]').forEach(el => {
    const ref = calc.refs[+el.dataset.k];
    if (el.tagName === 'SELECT') {
      el.onchange = () => commit(ref, el.value, el);
      return;
    }
    if (el.inputMode === 'decimal') el.numPreview = raw => {
      const B = calc && calc.B; if (!B) return null; const p = readNum(B, ref, raw); if (p.v === null) return null; if (p.err) return { t: p.err, bad: 1 };
      const f = STO.field(B.id, ref.c.id), no = f && NUM.outside(p.v, f.r, '', isPct(B, ref.c)); if (no && p.alt === undefined) return { t: no, bad: 1 };
      return { t: '= ' + readTxt(B, ref, p.v, p) + (p.alt !== undefined ? NUM.t.or + readTxt(B, ref, p.alt, p) : '') };
    };
    el.onfocus = () => {
      const v = calc.B.consts.get(ref.c.id);
      el.value = ref.pfx ? editText(typeof v === 'number' ? +(v * pfxScale(ref, pfxCur(calc.B, ref))).toPrecision(12) : v, '') : editText(v, calc.B.meta.fmts[ref.c.nf]);
      el.select();
      if (el.closest('table.t.fit')) fitInput(el, 0);
    };
    if (el.closest('table.t.fit')) el.oninput = () => fitInput(el, parseFloat(el.style.width) - 6 || 0);
    el.onblur = () => { commit(ref, el.value, el); const w = el.closest('.tblw'); if (w && w.querySelector('table.t.fit')) fitTables(w); };
    el.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); el.blur(); } };
  });
}
function commit(ref, raw, el) {
  const B = calc.B, c = ref.c, old = B.consts.get(c.id);
  if (c.dv || !isNumCell(B, c)) {
    if (!String(raw).trim() && B.base.get(c.id) != null) return refuse(T('noEmpty'), el);
    if (raw === old) { refresh(); return; }
    setVal(c, c.auto && raw === '' ? null : raw); return;
  }
  const p = readNum(B, ref, raw);
  if (p.err) return refuse(p.err, el);
  if (p.v === null && B.base.get(c.id) != null) return refuse(T('noEmpty'), el);
  const f = STO.field(B.id, c.id), why = v => v === null || !f ? '' : NUM.outside(v, f.r, ref.lab || '', isPct(B, c));
  // of the two readings of "1.200", one outside the field's range is not a candidate
  if (p.alt !== undefined && why(p.v) && !why(p.alt)) { p.v = p.alt; p.alt = undefined; }
  if (p.alt !== undefined && why(p.alt)) p.alt = undefined;
  const no = why(p.v); if (no) return refuse(no, el);
  if (ref.pfx) STO.setPfx(B, c.id, p.pfx);   // keeps the submultiple it was typed in
  if (p.v === old || (p.v === null && old == null)) refresh(); else setVal(c, p.v);
  if (p.alt !== undefined) NUM.notice(NUM.t.read(String(raw).trim(), readTxt(B, ref, p.v, p)), NUM.t.use(readTxt(B, ref, p.alt, p)), () => { if (calc && calc.B === B) setVal(c, p.alt); });
}
// a value the field cannot take: says why and puts the previous one back
function refuse(msg, el) { NUM.notice(msg); if (el) el.dataset.force = 1; refresh(); if (el) delete el.dataset.force; }
function useCalc(ref) {
  const B = calc.B, v = B.v(ref.dev.id);
  if (typeof v !== 'number' || !isFinite(v)) { toast(T('invalid')); return; }
  setVal(ref.c, +v.toPrecision(12));
  toast(T('usedCalc'));
}
function setVal(c, v) {
  const B = calc.B;
  B.set(c.id, v);
  B._last = c.id; LS.set('lf_' + B.key, STO.nameAt(B.id, c.id));
  if (!STO.set(B, c.id, v)) toast(T('saveFail'));
  const t0 = performance.now();
  B.calc();
  refresh();
  if (window.XL_DEBUG) console.log('recalc', (performance.now() - t0).toFixed(1), 'ms');
}
function cfStyle(B, c, sIdx) {
  const sh = B.meta.sheets[sIdx === undefined ? calc.s : sIdx];
  if (!sh.cf || !sh.cf.length) return null;
  if (!sh._cfIdx) { sh._cfIdx = new Map(); for (const r of sh.cf) { const k = r[0] * 1000 + r[1]; if (!sh._cfIdx.has(k)) sh._cfIdx.set(k, []); sh._cfIdx.get(k).push(r); } for (const a of sh._cfIdx.values()) a.sort((x, y) => x[2] - y[2]); }
  const rules = sh._cfIdx.get(c.r * 1000 + c.c);
  if (!rules) return null;
  for (const r of rules) {
    const v = XL.scal(B.eval(r[3]));
    if (v === true || (typeof v === 'number' && v !== 0)) return { bg: r[4], fg: r[5] };
  }
  return null;
}
// deviation of a chosen value from the calculated one (NaN when not comparable)
function devOf(B, inp, th) {
  const t = B.v(th.id), ch = B.consts.get(inp.id);
  return typeof t === 'number' && typeof ch === 'number' && isFinite(t) && t !== 0 ? ch / t - 1 : NaN;
}
// a capacitor larger than calculated only lowers the cut-off: fine up to 30 %
const devLvl = (d, cap) => cap && d > 0 ? (d > DEV_BAD ? 'bad' : '') : Math.abs(d) > DEV_BAD ? 'bad' : Math.abs(d) > DEV_WARN ? 'warn' : '';
const isCapUnit = u => /F$/.test((u || '').trim());
// the same "calculated value -> Escolha o valor real" pairs renderItem makes, for any sheet (tab dots)
function devPairs(B, s) {
  const cache = B._devPairs || (B._devPairs = {});
  if (cache[s]) return cache[s];
  const out = []; let last = null, lastCap = false, lastLab = '';
  const sh = B.meta.sheets[s];
  if (sh.state === 'visible' && !sh.virt && sh.cells.some(c => c[5] === 1)) {
    for (const b of analyze(B, s)) {
      if (b.type !== 'item' || !b.seg.vals.length) continue;
      const v = b.seg.vals[0];
      const su = segUnit(B, b.seg);
      if (v.inp) { if (last && chosenOf(su.lab, lastLab) && isNumCell(B, v)) out.push({ inp: v, th: last, cap: lastCap || isCapUnit(su.unit) }); last = null; }
      else { last = v.f ? v : null; lastCap = isCapUnit(su.unit); lastLab = su.lab; }
    }
  }
  return (cache[s] = out);
}
function devBadge(B, ref, el) {
  const d = devOf(B, ref.c, ref.dev), lv = devLvl(d, ref.cap);
  el.classList.toggle('dwarn', lv === 'warn'); el.classList.toggle('dbad', lv === 'bad');
  const b = el.closest('.it') && el.closest('.it').querySelector('.dev'); if (!b) return;
  if (!lv) { b.hidden = true; return; }
  const p = (d > 0 ? '+' : '−') + Math.round(Math.abs(d) * 100) + '%';
  b.textContent = T('devFar')(p); b.className = 'dev badge ' + lv; b.hidden = false;
}
// formula cells the form shows on a sheet (cached), and those of them now holding an error ("indefinido")
function shownFormulas(B, s) {
  const cache = B._fcells || (B._fcells = {});
  if (cache[s]) return cache[s];
  const sh = B.meta.sheets[s], out = [];
  if (sh.state === 'visible' && !sh.virt) for (const row of sheetModel(B, s).rows) for (const c of row) if (c.f) out.push(c);
  return (cache[s] = out);
}
// results the sheet itself declares impossible ("Sem solução"): the field's note says what to change
const NOSOL = /^\s*(sem solu[cç][aã]o|no solution)\s*$/i;
const isNoSol = v => typeof v === 'string' && NOSOL.test(v);
const nosNow = (B, s) => shownFormulas(B, s).filter(c => isNoSol(B.v(c.id)));
let hintCmt = false;
// after a jump: make the row's ⓘ pulse, when the jump came from the no-solution bar
function pulseHint(row) {
  if (!hintCmt) return; hintCmt = false;
  const i = row.querySelector('.cmt'); if (!i) return;
  i.classList.remove('pulse'); void i.offsetWidth; i.classList.add('pulse');
}
const errNow = (B, s) => shownFormulas(B, s).filter(c => { const v = B.v(c.id); return XL.isErr(v) && v.c !== '#N/A'; });
function goCell(B, cid) {
  const s = Math.floor(cid / 10000000);
  if (s !== calc.s) { pendingCid = cid; replaceRoute(`#/c/${calc.id}/${s}`, calc.vi.indexOf(s) > calc.vi.indexOf(calc.s) ? 1 : -1); return; }
  const el = document.querySelector(`#sheetbody [data-cid="${cid}"]`); if (!el) return;
  for (let sec; (sec = el.closest('.coll'));) toggleColl(sec, false);
  const row = el.closest('.it') || el; row.scrollIntoView({ block: 'center', behavior: 'smooth' }); row.classList.remove('flash'); void row.offsetWidth; row.classList.add('flash'); pulseHint(row);
}
function inpLabel(B, cid) {
  const s = Math.floor(cid / 10000000), r = Math.floor(cid / 1000) % 10000, c = cid % 1000;
  let l = fixTxt(B, String(cellLabel(B, { id: cid, r, c }) || '')).replace(/\s+/g, ' ').replace(/[:=]\s*$/, '').trim();
  return l.length > 38 ? l.slice(0, 36) + '…' : l;
}
// sticky bar over the current tab + dot on every tab holding a chosen value out of range or an undefined result
let devIdx = 0, errIdx = 0, nosIdx = 0;
function refreshDev(B) {
  const bar = $('#devbar');
  // on the circuit tab (no fields of its own) the bar sums up every tab
  const virt = !!B.meta.sheets[calc.s].virt;
  let here = [], errs = [], nos = [];
  tabs.querySelectorAll('button[data-s]').forEach(btn => {
    const s = +btn.dataset.s;
    const bad = devPairs(B, s).map(p => ({ ...p, d: devOf(B, p.inp, p.th) })).filter(p => devLvl(p.d, p.cap));
    const er = errNow(B, s); errs.push(...er);
    const ns = nosNow(B, s); nos.push(...ns);
    if (s === calc.s || virt) here.push(...bad);
    const lv = ns.length || bad.some(p => devLvl(p.d, p.cap) === 'bad') ? 'bad' : bad.length || er.length ? 'warn' : '';
    let dot = btn.querySelector('.ddot');
    if (!lv) { if (dot) dot.remove(); btn.removeAttribute('title'); return; }
    if (!dot) { dot = document.createElement('i'); btn.appendChild(dot); }
    dot.className = 'ddot ' + lv; btn.title = ns.length ? T('nosTab') : er.length ? T('errTab') : T('devTab');
  });
  // the field changed last, when something is undefined: that is most likely the culprit
  const last = (errs.length || nos.length) && B._last != null && B.consts.has(B._last) ? B._last : null;
  document.querySelectorAll('#sheetbody .inp.dlast').forEach(el => { if (+(el.closest('[data-cid]') || el).dataset.cid !== last) el.classList.remove('dlast'); });
  document.querySelectorAll('#sheetbody .lch').forEach(t => { if (+t.dataset.cid !== last) t.remove(); });
  if (last != null) {
    const mark = document.querySelector(`#sheetbody [data-cid="${last}"]`);
    const row = mark && mark.closest('.it');
    const inp = row ? row.querySelector('input,select') : mark && mark.tagName === 'INPUT' ? mark : null;
    if (inp) inp.classList.add('dlast');
    const lb = row && row.querySelector('.lb');
    if (lb && !lb.querySelector('.lch')) lb.insertAdjacentHTML('beforeend', `<span class="lch warn" data-cid="${last}">${esc(T('lastTag'))}</span>`);
  }
  if (!bar) return;
  const showDev = here.length && !calc.grid, showErr = errs.length && !calc.grid, showNos = nos.length && !calc.grid;
  if (!showDev && !showErr && !showNos) { bar.hidden = true; bar._h = ''; return; }
  let html = '';
  if (showNos) html += `<div class="dr bad" data-a="nos"><span class="dt">⛔ ${esc(T('nosBar')(nos.length))}<small>${esc(T('nosHint'))}</small></span>${icon(IC.chev)}</div>`;
  if (showErr) html += `<div class="dr warn" data-a="err"><span class="dt">⚠ ${esc(T('errBar')(errs.length))}</span><span class="dm">${esc(last != null ? T('errLast')(inpLabel(B, last) || '—') : T('errSee'))}</span>${icon(IC.chev)}</div>`;
  if (showDev) {
    const lv = here.some(p => devLvl(p.d, p.cap) === 'bad') ? 'bad' : 'warn';
    const worst = Math.max(...here.map(p => Math.abs(p.d)));
    html += `<div class="dr ${lv}" data-a="dev"><span class="dt">⚠ ${esc(T('devBar')(here.length))}</span><span class="dm">${esc(T('devMax')(Math.round(worst * 100) + '%'))}</span>${icon(IC.chev)}</div>`;
  }
  bar.className = ''; bar.hidden = false;
  if (bar._h !== html) { bar.innerHTML = html; bar._h = html; }
  bar.onclick = e => {
    const r = e.target.closest('.dr'); if (!r) return;
    if (r.dataset.a === 'dev') return goCell(B, here[devIdx++ % here.length].inp.id);
    if (r.dataset.a === 'nos') { hintCmt = true; return goCell(B, nos[nosIdx++ % nos.length].id); }
    // the last changed field; with none known, step through the undefined results
    goCell(B, last != null ? last : errs[errIdx++ % errs.length].id);
  };
}
// writes the live values into every registered element under root (the open tab, or a report being built)
function fillRefs(B, root) {
  PARTS.fill(B, root);
  root.querySelectorAll('tr[data-lr]').forEach(tr => { tr.hidden = !rowShown(B, calc.s, +tr.dataset.lr); });
  root.querySelectorAll('[data-k]').forEach(el => {
    const ref = calc.refs[+el.dataset.k]; if (!ref) return;
    const c = ref.c;
    if (ref.mode === 'in') {
      const v = B.consts.get(c.id);
      if (el.tagName === 'SELECT') {
        let opts = dvOpts(B, c.dv);
        const cur = v == null ? '' : String(v);
        if (!opts.includes(cur) && !(c.auto && cur === '')) opts = [cur, ...opts];
        el.innerHTML = (c.auto ? `<option value=""${cur === '' ? ' selected' : ''}>${esc(T('autoOpt')(cur === '' ? String(B.v(c.id)) : ''))}</option>` : '') + opts.map(o => `<option${o === cur ? ' selected' : ''}>${esc(o)}</option>`).join('');
      } else if (ref.pfx) {
        const e = pfxCur(B, ref), b = el.parentElement.querySelector('.pfx');
        if (document.activeElement !== el || el.dataset.force) el.value = pfxText(v, pfxScale(ref, e));
        if (b) b.textContent = pfxLabel(ref, e);
      } else if (document.activeElement !== el || el.dataset.force) {
        const si = fmtSI(B, v, c.nf);
        const u = el.parentElement && el.parentElement.querySelector('.u');
        if (u) { const [t, ut] = splitUnit(B, c.nf, si, u.dataset.unit.trim()); el.value = t; u.innerHTML = escSup(ut); u.hidden = false; }
        else el.value = si.pre ? si.num + ' ' + si.pre : si.num;
      }
      if (ref.dev) devBadge(B, ref, el);
      return;
    }
    const v = B.v(c.id);
    const u = ref.mode === 'out' && el.parentElement && el.parentElement.querySelector('.u');
    // the unit a table cell is in: its column header or row label ending in "(Ω)" / "[V]"; only an unprefixed one, as the cell shows the prefix letter alone
    let tu = '';
    if (ref.mode === 'out' && el.tagName === 'TD') { const tr = el.closest('tr'), hm = s => (String(s || '').trim().match(/[(\[]\s*([^()\[\]]{1,4}?)\s*[)\]]\s*i?$/) || [])[1]; tu = hm(el.dataset.hu) || (tr && tr.cells[0] !== el ? hm(tr.cells[0].textContent) : '') || ''; const mm = tu.match(SI_UNIT); if (!mm || mm[1]) tu = ''; }
    const own = ref.mode === 'out' && el.tagName === 'TD' && layoutOf(B, calc.s).units ? fmtLit(B, c.nf) : '';
    if (SI_UNIT.test(own)) tu = own;
    const si = ref.mode === 'out' && (u || tu) ? engSI(B, v, c.nf, u ? u.dataset.unit.trim() : tu) : fmtSI(B, v, c.nf);
    let txt = si.pre ? si.num + ' ' + si.pre : si.num;
    // avoid "12.3 mV mV" when the number format already carries the unit; SI prefix joins the unit
    if (u) { const [t, ut] = splitUnit(B, c.nf, si, u.dataset.unit.trim()); txt = t; u.innerHTML = escSup(ut); u.hidden = false; }
    if (ref.mode !== 'grid' && el.tagName === 'TD' && (si.pre || own && si.u)) txt = si.num + ' ' + (own && si.u || si.pre);
    // a formula error reads as words, not "#DIV/0!" (NA() stays a chart gap)
    const errSc = XL.isErr(v) && v.c !== '#N/A' ? 'warn' : null;
    if (errSc) { txt = v.c === '#DIV/0!' ? T('divZero') : T('undef'); if (u) u.textContent = ''; }
    if (isNoSol(v) && u) u.textContent = '';
    if (el.tagName === 'TD') {
      // the column header already names the unit ("UA (W/K)"): don't repeat it in every cell
      const lit = fmtLit(B, c.nf), hu = el.dataset.hu;
      if (lit && hu && !own && !si.pre && hu.includes(lit) && txt.endsWith(lit)) txt = txt.slice(0, -lit.length).trim();
      // NA() only leaves a gap in a chart series
      if (v && v.c === '#N/A') txt = '—';
      if (v === 0 && el.closest('tr[data-lr]')) txt = '0';   // "no resistor needed" reads as a plain zero, not 0,0000
    }
    const cf = cfStyle(B, c);
    const sc = errSc || (isNoSol(v) ? 'bad' : null) || statusClass(typeof v === 'string' ? v : null, typeof v === 'string' ? cellLabel(B, c) : '');
    if (ref.mode === 'grid') {
      if (txt.includes('^')) el.innerHTML = escSup(txt); else el.textContent = txt;
      el.style.background = cf && cf.bg ? '#' + cf.bg : (B.meta.styles[c.st].bg ? '#' + B.meta.styles[c.st].bg : '');
      if (typeof v === 'number' && !B.meta.styles[c.st].h) el.style.textAlign = 'right';
      return;
    }
    // a sentence as a result (a verdict) wraps instead of widening its whole column
    if (el.tagName === 'TD') el.classList.toggle('sent', typeof v === 'string' && txt.length > 36 && /[a-zà-ú]{4}/i.test(txt));
    if (cf && (cf.bg || cf.fg)) {
      el.innerHTML = `<span class="badge" style="${cf.bg ? 'background:#' + cf.bg + ';' : ''}color:${cf.fg ? '#' + cf.fg : (cf.bg && isDark(cf.bg) ? '#fff' : '#1d232b')}">${esc(txt)}</span>`;
    } else if (sc) {
      el.innerHTML = `<span class="badge ${sc}">${esc(txt)}</span>`;
    } else if (String(txt).includes('^')) el.innerHTML = escSup(txt); else el.textContent = txt;
  });
  whyFill(B, root); onlyLast(B, root);
}
function refresh() {
  const B = calc.B;
  fillRefs(B, $('#sheetbody'));
  fitTables($('#sheetbody'));
  alignUnits($('#sheetbody'));
  refreshKeys(B);
  refreshDev(B);
  for (const x of calc.charts) {
    if (x.sweep) continue;   // drawn by js/sweep.js
    const d = XChart.chartData(x.spec, B, B.lang); limChart(B, x.spec, d);
    d.title = fixTxt(B, d.title);
    for (const sr of d.series) { sr.name = fixTxt(B, sr.name); for (const p of sr.pts) if (typeof p[3] === 'string') p[3] = fixTxt(B, p[3]); }
    for (const a of [d.xaxis, d.yaxis, d.y2axis]) if (a && a.title) a.title = fixTxt(B, a.title);
    if (d.cats) d.cats = d.cats.map(c => fixTxt(B, c));
    d.dec = B.lang === 'pt' ? ',' : '.';
    x.el.querySelector('.ct').textContent = d.title || '';
    x.ch.setData(d);
  }
}
window.addEventListener('resize', () => { if (calc && document.contains($('#sheetbody'))) for (const x of calc.charts) x.ch.draw(); });

// ------------------------------------------------------------------ derivation reader
// ------------------------------------------------------------------ project report (PDF)
// a readable record of the design; the inputs ride along in an invisible 1-px link inside the PDF (read back by
// "Abrir relatório salvo"; the visible link was dropped because PDF viewers don't open custom schemes)
const REP_URL = 'electronicalc://abrir?d=';
const REP_RE = /electronicalc:\/\/abrir\?d=([A-Za-z0-9_-]+)/;
function b64uEnc(str) { let s = ''; for (const x of new TextEncoder().encode(str)) s += String.fromCharCode(x); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
function b64uDec(code) { const s = atob(code.replace(/-/g, '+').replace(/_/g, '/')); return new TextDecoder().decode(Uint8Array.from(s, c => c.charCodeAt(0))); }
function toolCode(it, name) {
  return b64uEnc(JSON.stringify({ a: 'ElectroniCalc', v: 1, t: 1, id: it.id, lang, name, ts: Date.now(), tl: LS.get('tl_' + it.id, {}) }));
}
// everything typed in a calculator, by field name (a project, or what a PDF carries)
function stateOf(B) { return { l: B.lang, f: STO.vals(B.key), rows: STO.rows(B.key), eser: LS.get('eser_' + B.id, null) }; }
function projectCode(B, name) { return b64uEnc(JSON.stringify({ a: 'ElectroniCalc', v: 2, id: B.id, name, ts: Date.now(), ...stateOf(B) })); }
// puts a saved state back; the other language's copy has the same fields, and a list choice goes over by its place in the list
async function applyState(id, st) {
  st = { ...st, f: STO.fix(id, st.l, st.f) };
  const L = st.l === 'en' ? 'en' : 'pt', ls = L === lang ? [L] : [L, lang];
  STO.setAll(id + '_' + L, st.f, st.rows);
  if (L !== lang) {
    const lists = {};
    try {
      for (const x of ls) { await loadScript('data/' + id + '_' + x + '.js'); lists[x] = regs[id + '_' + x].meta.sheets.map(s => s.dv || []); }
    } catch (e) { }
    const f = {};
    for (const n in st.f || {}) {
      const v = st.f[n]; if (typeof v === 'number' || v === null) { f[n] = v; continue; }
      const c = STO.cellOf(id, n); if (c === null || !lists[lang]) continue;
      const s = Math.floor(c / 1e7), r = Math.floor(c / 1000) % 10000, col = c % 1000, at = x => { const d = lists[x][s].find(d => r >= d.r[0] && r <= d.r[2] && col >= d.r[1] && col <= d.r[3]); return d && (d.list || d.d0) || []; }, ex = lists[L][s].some(d => d.expr && r >= d.r[0] && r <= d.r[2] && col >= d.r[1] && col <= d.r[3]);
      const i = at(L).indexOf(v); if (i >= 0 && at(lang)[i] !== undefined) f[n] = at(lang)[i]; else if (ex || (!at(L).length && !at(lang).length)) f[n] = v;
    }
    STO.setAll(id + '_' + lang, f, st.rows);
  }
  if (st.eser) LS.set('eser_' + id, st.eser); else localStorage.removeItem('eser_' + id);
  for (const x of ls) { delete books[id + '_' + x]; LS.set('lf_' + id + '_' + x, null); }
}
// a report's code → its inputs saved for that calculator; answers the route to open (null: not opened)
async function importCode(code) {
  let st = null; try { st = JSON.parse(b64uDec(code)); } catch (e) { st = null; }
  const it = st && st.a === 'ElectroniCalc' ? itemOf(st.id) : null;
  if (!it) { alert(T('repBad')); return null; }
  const when = new Date(st.ts || Date.now()).toLocaleString(lang === 'pt' ? 'pt-BR' : 'en');
  if (!confirm(T('repAsk')(st.name || it[lang], it[lang], when))) return null;
  if (st.t) {   // a quick tool: its saved fields
    if (st.tl && Object.keys(st.tl).length) LS.set('tl_' + st.id, st.tl); else localStorage.removeItem('tl_' + st.id);   // empty: the tool's defaults
  } else await applyState(st.id, st.v >= 2 ? st : { l: st.lang, f: STO.fromCells(st.id, st.in), rows: STO.fromRows(st.id, st.rows), eser: st.eser });   // up to 1.11.0: by cell position
  LS.set('rname_' + st.id, st.name || ''); LS.set('pcur_' + st.id, null);
  toast(T('repLoaded'));
  return '#/c/' + st.id;
}
// the code inside a saved PDF: the link's URI, written as a literal or as a hex string
function codeInPdf(u8) {
  const s = new TextDecoder('latin1').decode(u8);
  let m = REP_RE.exec(s); if (m) return m[1];
  const re = /\/URI\s*<([0-9A-Fa-f\s]+)>/g; let h;
  while ((h = re.exec(s))) {
    const hex = h[1].replace(/\s/g, ''); let t = '';
    for (let i = 0; i + 1 < hex.length; i += 2) t += String.fromCharCode(parseInt(hex.substr(i, 2), 16));
    if ((m = REP_RE.exec(t))) return m[1];
  }
  return null;
}
function openRoute(to) { if (location.hash === to) replaceRoute(to); else go(to); }
function pickReport() {
  const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'application/pdf,.pdf';
  inp.onchange = async () => {
    const f = inp.files && inp.files[0]; if (!f) return;
    const code = codeInPdf(new Uint8Array(await f.arrayBuffer()));
    if (!code) { alert(T('repBad')); return; }
    const to = await importCode(code); if (to) openRoute(to);
  };
  inp.click();
}
function reportDialog(B, tool) {
  const it = tool || itemOf(B.id);
  openSheet(`<h4>${esc(T('repSave'))}</h4><div class="repf">
    <label>${esc(T('repName'))}<input id="rn" value="${esc(LS.get('rname_' + it.id, '') || '')}" placeholder="${esc(it[lang])}" autocomplete="off"></label>
    <label>${esc(T('repNotes'))}<textarea id="rnt" rows="3"></textarea></label>
    <p class="note">${esc(T('repSaveHint'))}</p>
    <button class="btn pri" id="rgo">${icon(IC.doc)}${esc(T('repGo'))}</button></div>`, sh => {
    sh.querySelector('#rgo').onclick = () => {
      const name = sh.querySelector('#rn').value.trim(), notes = sh.querySelector('#rnt').value.trim();
      LS.set('rname_' + it.id, name);
      afterSheet(() => tool ? saveToolReport(tool, name || it[lang], notes) : saveReport(B, name || it[lang], notes));
    };
  });
}
async function saveReport(B, name, notes) {
  toast(T('repPrinting'));
  try { await loadCirc(); } catch (e) { }
  printHtml(reportHtml(B, name, notes), name);
}
function saveToolReport(it, name, notes) {
  toast(T('repPrinting'));
  printHtml(toolReportHtml(it, name, notes), name);
}
function printHtml(html, name) {
  const d = new Date(), p2 = n => String(n).padStart(2, '0');
  const job = (name + ' ' + d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate())).replace(/[\\/:*?"<>|]+/g, ' ').replace(/\s+/g, ' ').trim();
  if (AND && AND.printReport) { AND.printReport(job, html); return; }
  // browser: print a hidden frame (its print dialog saves the PDF)
  const fr = document.createElement('iframe');
  fr.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0';
  fr.onload = () => { fr.contentWindow.focus(); fr.contentWindow.print(); setTimeout(() => fr.remove(), 60000); };
  fr.srcdoc = html; document.body.appendChild(fr);
}
// only the sweeps, with the same look as the full report
function printSweep(B, tab, body) {
  const it = itemOf(B.id), name = (LS.get('rname_' + B.id, '') || '').trim() || it[lang], now = new Date().toLocaleString(lang === 'pt' ? 'pt-BR' : 'en');
  printHtml(`<!DOCTYPE html><html lang="${lang === 'pt' ? 'pt-BR' : 'en'}"><head><meta charset="utf-8"><title>${esc(name)}</title><style>${REP_CSS}</style></head><body>
<div class="top"><div class="brand">ElectroniCalc · ${esc(tab)}</div><h1>${esc(name)}</h1>${name !== it[lang] ? `<p class="sub">${esc(it[lang])}</p>` : ''}
<div class="meta">${[[T('repCalc'), it[lang]], [T('repDate'), now], [T('repApp'), 'ElectroniCalc ' + APPVER]].map(([k, v]) => `<span>${esc(k)}</span><b>${esc(v)}</b>`).join('')}</div></div>
${body}</body></html>`, name + ' - ' + tab);
}
// a chart drawn on the light theme, as a picture
function chartImg(B, spec) {
  const host = document.createElement('div');
  host.style.cssText = 'position:fixed;left:-10000px;top:0;width:640px';
  document.body.appendChild(host);
  const root = document.documentElement, dark = root.classList.contains('dark');
  if (dark) root.classList.remove('dark');
  try {
    const ch = new XChart.Chart(host, spec, { height: 300 });
    const d = XChart.chartData(spec, B, B.lang); limChart(B, spec, d);
    d.title = fixTxt(B, d.title);
    for (const sr of d.series) { sr.name = fixTxt(B, sr.name); for (const p of sr.pts) if (typeof p[3] === 'string') p[3] = fixTxt(B, p[3]); }
    for (const a of [d.xaxis, d.yaxis, d.y2axis]) if (a && a.title) a.title = fixTxt(B, a.title);
    if (d.cats) d.cats = d.cats.map(c => fixTxt(B, c));
    d.dec = B.lang === 'pt' ? ',' : '.';
    ch.setData(d);
    const leg = d.series.filter(s => s.name).map(s => `<span><i style="background:#${s.color}"></i>${esc(s.name)}</span>`).join('');
    return `<figure class="rch">${d.title ? `<figcaption>${esc(d.title)}</figcaption>` : ''}<img src="${ch.cv.toDataURL('image/png')}" alt="">${leg ? `<div class="rleg">${leg}</div>` : ''}</figure>`;
  } catch (e) { return ''; }
  finally { if (dark) root.classList.add('dark'); host.remove(); }
}
// one tab of the form, values filled in, inputs as plain marked values
function reportSheet(B, s) {
  const keep = { s: calc.s, refs: calc.refs }, keepLast = lastCalcOut;
  calc.s = s; calc.refs = [];
  try {
    const blocks = analyze(B, s);
    if (!blocks.some(b => b.type === 'item' || b.type === 'table') || docMode(B, s, blocks)) return '';
    const out = []; let open = false;
    const close = () => { if (open) { out.push('</section>'); open = false; } };
    const groups = [{ hdr: null, items: [] }];
    for (const b of blocks) if (b.type === 'text' && b.isHdr) groups.push({ hdr: b, items: [] }); else groups[groups.length - 1].items.push(b);
    const banner = dropTitle(groups);
    for (const b of groups.flatMap(g => g.hdr && g !== banner ? [g.hdr, ...g.items] : g.items)) {
      if (b.type === 'text' && b.isHdr && groups.some(g => g.hdr === b)) {
        close();
        const st = b.st || {}, bg = st.bg && st.bg !== 'FFFFFF' ? '#' + st.bg : '';
        out.push(`<section><h3${bg ? ` style="background:${bg};color:${isDark(st.bg) ? '#fff' : '#1d232b'}"` : ''}>${mathLab(b.txt)}</h3>`); open = true; continue;
      }
      if (b.type === 'text') { if (b.txt.length <= 260) out.push(`<p class="rn">${inl(b.txt)}</p>`); continue; }
      if (b.type === 'item') { out.push(whyHtml(B, s, b.seg) + renderItem(B, b.seg)); continue; }
      if (b.type === 'table' && !b.aux) { out.push(renderTable(B, b)); continue; }
      if (b.type === 'chart') out.push(chartImg(B, B.meta.charts[b.idx]));
    }
    close();
    const div = document.createElement('div'); div.innerHTML = out.join('');
    fillRefs(B, div);
    div.querySelectorAll('select[data-k]').forEach(el => { const b = document.createElement('b'); b.className = 'iv'; b.textContent = el.selectedIndex >= 0 ? el.options[el.selectedIndex].text : el.value; el.replaceWith(b); });
    div.querySelectorAll('input[data-k]').forEach(el => { const b = document.createElement('b'); b.className = 'iv'; b.textContent = el.selectedIndex >= 0 ? el.options[el.selectedIndex].text : el.value; el.replaceWith(b); });
    div.querySelectorAll('.catsel').forEach(el => el.replaceWith(...el.childNodes));
    div.querySelectorAll('.pfx').forEach(el => { const u = document.createElement('span'); u.className = 'u'; u.textContent = el.textContent; el.replaceWith(u); });   // the submultiple chip prints as a plain unit
    div.querySelectorAll('.seg.vs').forEach(e => { const b = document.createElement('b'); b.className = 'iv'; b.textContent = e.dataset.cur; e.replaceWith(b); });
    div.querySelectorAll('tr[data-lr][hidden], .why[hidden], .it[hidden]').forEach(e => e.remove());
    div.querySelectorAll('tr.x').forEach(tr => { tr.hidden = false; tr.classList.remove('x'); });
    div.querySelectorAll('.cmt, button, tr.addpt, .more, .lch, .dev[hidden], span[hidden]').forEach(e => e.remove());
    div.querySelectorAll('small.clip').forEach(e => e.classList.remove('clip'));
    return div.innerHTML;
  } finally { calc.s = keep.s; calc.refs = keep.refs; lastCalcOut = keepLast; }
}
// the quantization visual tab: its drawings and worked numbers, without the sliders
function reportViz(B) {
  if (!window.QuantViz) return '';
  const div = document.createElement('div'); div.innerHTML = QuantViz.html(B, XL.cid);
  div.querySelectorAll('.qvctl').forEach(e => e.remove());
  return div.innerHTML;
}
// a quick tool's report: its screen as it is now, fields turned into marked values
function toolReportHtml(it, name, notes) {
  const src = $('#toolbody'), div = document.createElement('div');
  const tabs = src ? [...src.querySelectorAll('.pvtabs:not(.icf) button')] : [];
  if (tabs.length > 1) {   // a pinout with several views: every view goes in, one after the other
    const cur = tabs.findIndex(b => b.classList.contains('on'));
    let h = '';
    for (let i = 0; i < tabs.length; i++) {
      const b = src.querySelectorAll('.pvtabs:not(.icf) button')[i], nm = b.textContent; b.click();
      const v = document.createElement('div'); v.innerHTML = src.innerHTML; v.querySelectorAll('.pvtabs').forEach(e => e.remove());
      h += `<div class="pvh">${esc(nm)}</div>${v.innerHTML}`;
    }
    const b = src.querySelectorAll('.pvtabs:not(.icf) button')[cur < 0 ? 0 : cur]; if (b) b.click();
    div.innerHTML = h;
  } else {
    div.innerHTML = src ? src.innerHTML : '';
    if (src) { const a = src.querySelectorAll('input,select'), b = div.querySelectorAll('input,select'); b.forEach((el, i) => { if (a[i]) el.value = a[i].value; }); }
  }
  div.querySelectorAll('.search.rs').forEach(el => { const q = el.querySelector('input'); if (q && q.value.trim()) { const p = document.createElement('p'); p.className = 'segv'; p.append(T('repFilter') + ' ', Object.assign(document.createElement('b'), { className: 'iv', textContent: q.value.trim() })); el.replaceWith(p); } else el.remove(); });
  div.querySelectorAll('[hidden]').forEach(e => e.remove());
  const iv = t => { const e = document.createElement('b'); e.className = 'iv'; e.textContent = t; return e; };
  div.querySelectorAll('select').forEach(el => el.replaceWith(iv(el.selectedIndex >= 0 ? el.options[el.selectedIndex].text : el.value)));
  div.querySelectorAll('input').forEach(el => { if (el.type === 'range' || el.type === 'checkbox') el.remove(); else el.replaceWith(iv(el.value || '—')); });
  div.querySelectorAll('.pfx').forEach(el => { const u = document.createElement('span'); u.className = 'u'; u.textContent = el.textContent; el.replaceWith(u); });
  div.querySelectorAll('.seg').forEach(el => { const on = el.querySelector('button.on'); const p = document.createElement('p'); p.className = 'segv'; if (on) p.appendChild(iv(on.textContent)); el.replaceWith(p); });
  div.querySelectorAll('.sw').forEach(el => el.remove());
  div.querySelectorAll('button, .loading, .spin').forEach(e => e.remove());
  div.querySelectorAll('details').forEach(d => d.open = true);
  const now = new Date().toLocaleString(lang === 'pt' ? 'pt-BR' : 'en', { dateStyle: 'long', timeStyle: 'short' });
  const meta = [[T('repCalc'), it[lang]], [T('repDate'), now], [T('repApp'), 'ElectroniCalc ' + APPVER]];
  return `<!DOCTYPE html><html lang="${lang === 'pt' ? 'pt-BR' : 'en'}"><head><meta charset="utf-8"><title>${esc(name)}</title><style>${REP_CSS}</style></head><body>
<div class="top"><div class="brand">ElectroniCalc · ${esc(T('repTitle'))}</div><h1>${esc(name)}</h1>${name !== it[lang] ? `<p class="sub">${esc(it[lang])}</p>` : ''}
<div class="meta">${meta.map(([k, v]) => `<span>${esc(k)}</span><b>${esc(v)}</b>`).join('')}</div></div>
${notes ? `<div class="box"><h2>${esc(T('repNotesH'))}</h2><p>${esc(notes).replace(/\n/g, '<br>')}</p></div>` : ''}
${div.querySelector('b.iv') ? `<p class="legend">${esc(T('repLegend'))}</p>` : ''}
<div class="tool">${div.innerHTML}</div>
<div class="reopen"><h2>${esc(T('repReopen'))}</h2><p>${esc(T('repReopenTxt'))}</p><a class="rc" href="${REP_URL + toolCode(it, name)}">&nbsp;</a></div>
</body></html>`;
}
function reportCirc(B, model) {
  const div = document.createElement('div'); div.innerHTML = model ? MODEL.html(B) : renderImages(B);
  fillCirc(B, div);
  div.querySelectorAll('.chev').forEach(e => e.remove());
  return div.innerHTML;
}
const REP_CSS = `@page{size:A4;margin:14mm 13mm 16mm}
*{box-sizing:border-box}html{-webkit-print-color-adjust:exact;print-color-adjust:exact}
body{margin:0;font:10pt/1.35 system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif;color:#1d232b;background:#fff}
.top{border-bottom:3px solid #1F3864;padding-bottom:8px;margin-bottom:10px}
.brand{font-size:8.5pt;letter-spacing:.08em;text-transform:uppercase;color:#2F5597;font-weight:700}
h1{font-size:19pt;margin:3px 0 2px;color:#1F3864}.sub{font-size:11.5pt;color:#44505e;margin:0 0 6px}
.meta{display:grid;grid-template-columns:auto 1fr;gap:1px 10px;font-size:8.5pt;color:#555}.meta b{color:#1d232b;font-weight:600}
.box{border:1px solid #d7dde6;border-radius:6px;padding:7px 10px;margin:8px 0;break-inside:avoid}
.box h2{font-size:10.5pt;margin:0 0 4px;color:#1F3864;border:0;padding:0}
.box.okb{background:#EAF6EC;border-color:#bfe0c6}.box p{margin:2px 0}
.st{display:flex;gap:6px;align-items:baseline;margin:2px 0;font-size:9.5pt}.st i{font-style:normal;color:#666;font-size:8.5pt}
.keys{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin:8px 0}
.kc{border:1px solid #d7dde6;border-radius:6px;padding:5px 7px;break-inside:avoid}.kc small{display:block;font-size:7.5pt;color:#5b6573}.kc b{font-size:11.5pt}
h2{font-size:13pt;color:#1F3864;border-bottom:1.5px solid #1F3864;padding-bottom:2px;margin:16px 0 6px;break-after:avoid}
section{margin:0 0 8px}
h3{font-size:10pt;margin:8px 0 2px;padding:3px 7px;border-radius:4px;background:#E8EEF8;color:#1d232b;break-after:avoid}
.it{display:flex;justify-content:space-between;align-items:baseline;gap:12px;padding:2.5px 7px;border-bottom:1px solid #edf0f4;break-inside:avoid}
.it .lb{flex:1;min-width:0}.it .lb small{display:block;font-size:8pt;color:#6b7480}
.it .vv{white-space:nowrap;text-align:right;font-variant-numeric:tabular-nums}
.it.res{background:#EAF6EC;font-weight:600}.it.wide{flex-wrap:wrap}.it.wide .vv{white-space:normal}
.why{display:flex;align-items:center;gap:7px;margin:5px 7px;padding:5px 9px;border-left:3px solid #2e8b45;border-radius:4px;background:#d9f2de;color:#17552a;font-weight:700;break-inside:avoid}.why svg{width:14px;height:14px;flex:none;fill:currentColor}
.u{color:#5b6573;margin-left:3px}
.pw{display:inline}
b.iv{background:#FFF6D9;border:1px solid #E8C55A;border-radius:3px;padding:0 5px;font-weight:600}
.note,.rn{font-size:8.5pt;color:#5b6573;margin:3px 7px}
.badge{display:inline-block;border-radius:9px;padding:0 7px;font-size:9pt;font-weight:600}
.ok{background:#E2F3E6;color:#1e6b34}.warn{background:#FFF0C2;color:#5c4a00}.bad{background:#FBD9D9;color:#7a1c1c}
.dev.badge{margin-left:5px;font-size:8pt}
.swc2{margin:5px 7px 12px;padding:6px 10px;border-left:3px solid #2F5597;background:#f1f4f8;text-align:left;font-size:9pt;break-inside:avoid}.swc2>b{color:#1F3864}.swc2 ul{list-style:none;margin:2px 0 0;padding:0}.swc2 li{margin:2px 0}ul.set{margin:4px 0 8px;padding-left:18px;font-size:9pt}
table.t{border-collapse:collapse;width:100%;font-size:8.5pt;margin:4px 0 8px}
table.t th,table.t td{border:1px solid #dfe3ea;padding:2px 5px;text-align:right}table.t th{background:#f1f4f8}
table.t td.txt,table.t th:first-child{text-align:left}table.t td.in{background:#FFF6D9}
tr{break-inside:avoid}
.circ figure{margin:6px 0 12px;text-align:center;break-inside:avoid}.qpn{border:1px solid #d5dbe5;border-radius:6px;padding:6px 8px;margin:-4px 0 12px;font-size:8.5pt;break-inside:avoid}.mdl{break-inside:avoid;font-size:9pt;margin:0 0 12px}.mdl h5{margin:6px 0 2px;font-size:9.5pt}.mdl .eq{margin:2px 0;text-align:center}.mdl .s{font-size:8.5pt}.mdl .d{color:#2e7d32}.mdl .r{color:#6a3fc1}.mdl ul{margin:6px 0;padding-left:16px}.qpn-h{font-weight:700;text-transform:uppercase;color:#6b7480;font-size:7.5pt}.qpn-pn b{font-size:12pt;color:#1F3864;margin-right:6px}.qpn-pn span,.qpn-n{color:#6b7480}.qpn-n{font-size:7.5pt}.qpn-c{border-top:1px solid #d5dbe5;margin-top:4px;padding-top:3px;color:#6b7480;font-size:7.5pt}.circ svg,.circ img{width:100%;height:auto}
.circ h4{font-size:10pt;margin:8px 0 2px}
figure.rch{margin:6px 0 10px;break-inside:avoid;text-align:center}figure.rch img{width:100%;max-width:640px}
figure.rch figcaption{font-weight:600;font-size:9.5pt}.rleg{font-size:8pt;display:flex;flex-wrap:wrap;gap:4px 12px;justify-content:center}
.rleg i{display:inline-block;width:10px;height:10px;border-radius:2px;margin-right:4px;vertical-align:-1px}
.legend{font-size:8.5pt;color:#5b6573;margin:4px 0 0}
.reopen{margin-top:16px;border:1.5px dashed #2F5597;border-radius:6px;padding:8px 11px;break-inside:avoid;font-size:9pt}
.reopen h2{border:0;margin:0 0 3px;font-size:10.5pt}.reopen .rc{display:block;width:1px;height:1px;overflow:hidden;color:transparent;text-decoration:none;font-size:1px;line-height:1px}
.tool .sec{margin:0 0 8px;break-inside:avoid-page}.tool .cap{font-size:10.5pt;font-weight:700;color:#1F3864;margin:10px 0 3px;padding:3px 7px;background:#E8EEF8;border-radius:4px;break-after:avoid}
.tool .sub{font-size:9.5pt;font-weight:600;color:#1d232b;margin:6px 7px 2px}.tool .it.tw{justify-content:flex-start;gap:8px}.tool .segv{margin:3px 7px}
.tool svg{max-width:100%;height:auto}.tool .rsvg{display:block;width:300px;margin:4px auto}.tool .bandrow{display:flex;justify-content:space-between;padding:2px 7px;border-bottom:1px solid #edf0f4}
.tool .pdraw svg{display:block;max-width:420px;margin:4px auto}
:root{--bg:#fff;--card:#f1f4f8;--fg:#1d232b;--mute:#666;--line:#d7dde6;--acc:#2F5597;--chip:#E8EEF8}
.tool .ichd{display:flex;flex-direction:column;margin:4px 7px}.tool .ichd b{font-size:14pt;color:#1F3864}.tool .ichd small{color:#666}
.tool .pvh{font-size:12pt;font-weight:700;color:#1F3864;border-bottom:1.5px solid #1F3864;margin:14px 0 6px;padding-bottom:2px;break-after:avoid}.tool .pvh:first-child{margin-top:4px}
.tool .psvg .cb{fill:#fff;stroke:#1d232b;stroke-width:1.6}.tool .psvg .ck,.tool .psvg .ck2{fill:#f1f4f8;stroke:#1d232b;stroke-width:1.2}
.tool .psvg text{font:700 9px system-ui,sans-serif;text-anchor:middle;fill:#1d232b}.tool .psvg text.lt{fill:#fff}.tool .psvg text.pl{font-size:9.5px;font-weight:600}.tool .psvg text.pt2{font-size:13px;fill:#666}
.tool .pview{text-align:center;color:#666;font-size:8.5pt;margin:0 0 4px}.tool .pc{display:inline-block;width:8px;height:8px;border-radius:50%;margin-right:4px;border:1px solid rgba(0,0,0,.35)}
.tool table.t.pt td,.tool table.t.rt td,.tool table.t.pt th,.tool table.t.rt th{text-align:left;vertical-align:top}.tool table.t.pt td:first-child{font-weight:700;white-space:nowrap}.tool table.t.egrid td{text-align:center}
.tool .note{color:#44505e;font-size:8.5pt;padding:2px 7px;white-space:pre-wrap}
.tool .symg{display:grid;grid-template-columns:repeat(6,1fr);gap:2px}.tool .symc{display:flex;flex-direction:column;align-items:center;gap:2px;font-size:7.5pt;color:#555;text-align:center;break-inside:avoid}.tool .sym{width:60px;height:40px;color:#1d232b}
.tool .gates{display:grid;grid-template-columns:repeat(4,1fr);gap:0 8px}.tool .gate{break-inside:avoid}.tool .gate .gr{display:flex;align-items:center;justify-content:space-around;gap:4px}
.qviz,.qvbody{display:block}.qvf{margin:6px 0;break-inside:avoid;text-align:center}.qvf svg{width:100%;max-width:640px;height:auto}
.qv2{display:grid;grid-template-columns:1fr 1fr;gap:8px}.qvs{border:1px solid #d7dde6;border-radius:6px;padding:6px 9px;margin:6px 0}
.qvs h4{margin:6px 0 3px;font-size:10pt;color:#1F3864}.qvr{display:grid;grid-template-columns:1.3fr 1.2fr 1fr;gap:2px 8px;padding:2px 0;border-top:1px solid #edf0f4;font-size:8.5pt;break-inside:avoid}
.qvr .qa{font-style:italic}.qvr .qc{text-align:right}.qvr .ok{color:#2e7d32}.qvr .bad{color:#c62828}.qvnote{font-size:8.5pt;color:#5b6573}
.rch figcaption small{display:block;font-weight:400}
math{font-size:1em}`;
function reportHtml(B, name, notes) {
  const it = itemOf(B.id);
  const now = new Date().toLocaleString(lang === 'pt' ? 'pt-BR' : 'en', { dateStyle: 'long', timeStyle: 'short' });
  const sheets = (calc && calc.B === B && calc.vi ? calc.vi : B.meta.sheets.map((x, i) => i).filter(i => B.meta.sheets[i].state === 'visible' && tabShown(B, i))).filter(i => B.meta.sheets[i].virt !== 'video' && ((guideOf(B) || {}).s !== i || guideUsed(B)));
  // what needs attention, on every tab
  const st = [];
  for (const s of sheets) {
    const sn = B.meta.sheets[s].name;
    for (const c of nosNow(B, s)) st.push(['bad', T('repNos'), inpLabel(B, c.id), sn]);
    for (const c of errNow(B, s)) st.push(['warn', B.v(c.id).c === '#DIV/0!' ? T('divZero') : T('undef'), inpLabel(B, c.id), sn]);
    for (const p of devPairs(B, s)) { const d = devOf(B, p.inp, p.th), lv = devLvl(d, p.cap); if (lv) st.push([lv, T('repDev')((d > 0 ? '+' : '−') + Math.round(Math.abs(d) * 100) + '%'), inpLabel(B, p.th.id), sn]); }
  }
  const stHtml = st.length
    ? `<div class="box"><h2>${esc(T('repStatus'))}</h2>${st.map(([lv, what, lab, sn]) => `<div class="st"><span class="badge ${lv}">${esc(what)}</span><span>${esc(lab)}</span><i>${esc(sn)}</i></div>`).join('')}</div>`
    : `<div class="box okb"><h2>${esc(T('repStatus'))}</h2><p>${esc(T('repOk'))}</p></div>`;
  const ks = (calc && calc.B === B && calc.keys) || [];
  const kHtml = ks.length ? `<div class="keys">${ks.map(k => { const v = B.v(k.id), err = XL.isErr(v) && v.c !== '#N/A'; return `<div class="kc"><small>${esc(fixTxt(B, k.l))}</small><b>${esc(err ? (v.c === '#DIV/0!' ? T('divZero') : T('undef')) : keyValText(B, k))}</b></div>`; }).join('')}</div>` : '';
  let body = '';
  for (const s of sheets) {
    const sh = B.meta.sheets[s];
    const h = sh.virt === 'img' ? reportCirc(B) : sh.virt === 'model' ? reportCirc(B, true) : sh.virt === 'viz' ? reportViz(B) : sh.virt === 'sweep' ? SWEEP.report(B) : sh.virt === 'wave' ? WAVE.report(B) : reportSheet(B, s);
    if (h) body += `<h2>${esc(sh.name)}</h2>${h}`;
  }
  const url = REP_URL + projectCode(B, name);
  const meta = [[T('repCalc'), it[lang]], [T('repFile'), B.file], [T('repDate'), now], [T('repApp'), 'ElectroniCalc ' + APPVER]].filter(x => x[1]);
  return `<!DOCTYPE html><html lang="${lang === 'pt' ? 'pt-BR' : 'en'}"><head><meta charset="utf-8"><title>${esc(name)}</title><style>${REP_CSS}</style></head><body>
<div class="top"><div class="brand">ElectroniCalc · ${esc(T('repTitle'))}</div><h1>${esc(name)}</h1>${name !== it[lang] ? `<p class="sub">${esc(it[lang])}</p>` : ''}
<div class="meta">${meta.map(([k, v]) => `<span>${esc(k)}</span><b>${esc(v)}</b>`).join('')}</div></div>
${notes ? `<div class="box"><h2>${esc(T('repNotesH'))}</h2><p>${esc(notes).replace(/\n/g, '<br>')}</p></div>` : ''}
${stHtml}${kHtml}<p class="legend">${esc(T('repLegend'))}</p>
${body}
<div class="reopen"><h2>${esc(T('repReopen'))}</h2><p>${esc(T('repReopenTxt'))}</p><a class="rc" href="${url}">&nbsp;</a></div>
</body></html>`;
}
// an equation inside a sentence that is wider than the page scrolls by itself, not the whole page
function wideMath() {
  const art = view.querySelector('.doc'); if (!art) return;
  const edge = art.getBoundingClientRect().right - 12;
  art.querySelectorAll('math').forEach(m => {
    if (m.closest('.eq,.tbl,.mx')) return;   // these already scroll
    const ks = [...m.querySelectorAll('*')].map(e => e.getBoundingClientRect().right);
    if (Math.max(m.getBoundingClientRect().right, ...ks) <= edge) return;
    const w = document.createElement('span'); w.className = 'mx'; m.replaceWith(w); w.appendChild(m);
  });
}
async function showDoc(id, n, anchor) {
  const it = window.CATALOG.items.find(i => i.id === id);
  if (!it) { replaceRoute('#/'); return; }
  calc = null;
  const key = `${id}_${lang}_${n}`;
  STORE.touch({ k: 'd', id, n });
  setBar(T('deriv'), it[lang], true, []);
  if (!docs[key]) view.innerHTML = `<div class="loading"><div class="spin"></div>${esc(T('loading'))}</div>`;
  try { await loadScript('deriv/' + key + '.js'); } catch (e) { replaceRoute(`#/d/${id}/0`); return; }
  const d = docs[key];
  setBar(T('deriv'), it[lang], true, [
    iconBtn(IC.textup, T('font'), () => {
      const cur = LS.get('dfs', 17);
      openSheet(`<h4>${esc(T('font'))}</h4><div style="display:flex;gap:10px;padding:8px 16px 22px;align-items:center">
        <button class="btn" data-d="-1" style="font-size:18px">A−</button><input type="range" min="13" max="26" value="${cur}" style="flex:1" id="fs"><button class="btn" data-d="1" style="font-size:18px">A+</button></div>`, s => {
        const r = s.querySelector('#fs');
        const set = v => { v = Math.max(13, Math.min(26, v)); r.value = v; LS.set('dfs', v); document.documentElement.style.setProperty('--dfs', v + 'px'); wideMath(); };
        r.oninput = () => set(+r.value);
        s.querySelectorAll('[data-d]').forEach(b => b.onclick = () => set(+r.value + +b.dataset.d));
      });
    }),
    iconBtn(IC.toc, T('contents'), () => showToc(d)),
  ]);
  view.innerHTML = `<article class="doc">${d.body}</article>`;
  docPowers(view.firstElementChild); wideMath();
  window.scrollTo(0, 0);
  const fab = document.createElement('button'); fab.id = 'fab'; fab.innerHTML = icon(IC.toc); fab.onclick = () => showToc(d); fab.setAttribute('aria-label', T('contents'));
  document.body.appendChild(fab);
}
// "ΔT^0.44" in the text of a derivation → real superscript; Excel formulas (code) keep their ^
function docPowers(root) {
  if (!window.MathText) return;
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), hits = [];
  while (w.nextNode()) { const n = w.currentNode; if (n.data.includes('^') && !n.parentElement.closest('code, pre, math, svg')) hits.push(n); }
  for (const n of hits) { const t = document.createElement('template'); t.innerHTML = MathText.sup(esc(n.data)); n.replaceWith(t.content); }
}
function showToc(d) {
  openSheet(`<h4>${esc(T('contents'))}</h4><nav class="toc">${d.toc.map(([l, id, t]) => `<a href="#" data-h="${id}" class="l${l}">${esc(t)}</a>`).join('')}</nav>`, s => {
    s.querySelectorAll('[data-h]').forEach(a => a.onclick = e => {
      e.preventDefault(); closeSheet();
      setTimeout(() => { const el = document.getElementById(a.dataset.h); if (el) el.scrollIntoView({ block: 'start' }); }, 60);
    });
  });
}

window.__dbg = { analyze, books, sheetModel, getBook, autoKeys, autoKeysWide, devPairs, devOf, devLvl, errNow, circOp };
// ------------------------------------------------------------------ go
document.documentElement.lang = lang === 'pt' ? 'pt-BR' : 'en';
const APPVER = (AND && AND.version) ? AND.version() : (window.ELC_VER || '1.8.3');
if (!history.state) history.replaceState({ d: 0 }, '');
PROJ.init({ LS, STO, $, esc, icon, IC, itemOf, openSheet, closeSheet, afterSheet, toast, replaceRoute, applyState, stateOf, T, lang: () => lang, calc: () => calc });
MODEL.init({ LS, engVal, circOp, cell: (B, r, c) => B.v(XL.cid(2, r, c)), num: (v, l) => String(+v.toPrecision(3)).replace('.', l === 'pt' ? ',' : '.') });
WAVE.init({ LS, NUM, engVal, esc, toast, num: (v, l) => String(+v.toPrecision(3)).replace('.', l === 'pt' ? ',' : '.') });
VIDEO.init({ LS, toast, loadScript, alive: (B, body) => !!calc && calc.B === B && document.contains(body) && (B.meta.sheets[calc.s] || {}).virt === 'video' });
SWEEP.init({ printSweep, nameOf: B => itemOf(B.id)[lang], stat: (B, c, v) => typeof v === 'string' ? statusClass(fixTxt(B, v), cellLabel(B, c)) : null, LS, STO, NUM, ESER, esc, icon, IC, toast, openSheet, closeSheet, sheetOpen: () => !!openSheet.open, srcOf: B => regs[B.key], analyze, segUnit, textOf, fixTxt, fmtLit, isPct, isNumCell, isVarSel, dvOpts, rowShown, tabShown, guideOf, devPairs, autoKeysWide, plainLab, mathLab, collSet, toggleColl,
  dark: () => document.documentElement.classList.contains('dark'), lang: () => lang, calc: () => calc });
PARTS.init({ XL, NUM, LS, icon, esc, mathLab, plainLab, openSheet, afterSheet, toast, refresh, dvOpts, varOf, guideOf, guideUsed, put: guidePut, autoOpt: v => T('autoOpt')(v), get lang() { return lang; }, get calc() { return calc; } });
lastDepth = depth();
navLabels();
route();
syncShortcuts();
})();
