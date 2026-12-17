/* tools-plug.js — plugins: busca de peças (PartSeeker) e bancos de microcontroladores PIC e AVR/SAM (carregado só quando um deles é aberto) */
'use strict';
(function (G) {
const EXT = G.TOOLS_EXT = G.TOOLS_EXT || {};
const LSg = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } };
const LSs = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } };
const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[\s\-_.]/g, '');
const ext = (u, label, cls) => `<a class="plk${cls ? ' ' + cls : ''}" href="${u}" target="_blank" rel="noopener">${label}</a>`;

/* ------------------------------------------------------------------ PartSeeker */
const SITES = [
  ['Octopart', q => 'https://octopart.com/search?q=' + encodeURIComponent(q), ['Preços e estoque de vários distribuidores', 'Prices and stock from many distributors']],
  ['DigiKey', (q, L) => (L ? 'https://www.digikey.com/en/products/result?keywords=' : 'https://www.digikey.com.br/pt/products/result?keywords=') + encodeURIComponent(q), ['Busca paramétrica e datasheets', 'Parametric search and datasheets']],
  ['Mouser', (q, L) => (L ? 'https://www.mouser.com/c/?q=' : 'https://br.mouser.com/c/?q=') + encodeURIComponent(q), ['Busca paramétrica e datasheets', 'Parametric search and datasheets']],
  ['LCSC', q => 'https://www.lcsc.com/search?q=' + encodeURIComponent(q), ['Peças baratas, padrão da JLCPCB', 'Low-cost parts, JLCPCB’s library']],
  ['AliExpress', q => 'https://www.aliexpress.com/wholesale?SearchText=' + encodeURIComponent(q), ['Módulos e peças avulsas', 'Modules and loose parts']],
  ['Mercado Livre', q => 'https://lista.mercadolivre.com.br/' + encodeURIComponent(q.trim().replace(/\s+/g, '-')), ['Compra no Brasil', 'Buying in Brazil']],
  ['Alldatasheet', q => 'https://www.alldatasheet.com/view.jsp?Searchword=' + encodeURIComponent(q), ['Datasheets', 'Datasheets']],
  ['Datasheet (PDF)', q => 'https://www.google.com/search?q=' + encodeURIComponent(q + ' datasheet filetype:pdf'), ['Busca o PDF do fabricante', 'Finds the maker’s PDF']],
];
// categories, as in the big distributors' trees; each item becomes a search
const CATS = [
  [['Semicondutores e ativos', 'Semiconductors & actives'], [['Transistor BJT', 'BJT transistor'], 'MOSFET', 'IGBT', ['Diodo', 'Diode'], ['Diodo Zener', 'Zener diode'], ['Diodo Schottky', 'Schottky diode'], 'TRIAC', ['Tiristor (SCR)', 'Thyristor (SCR)'], ['Amplificador operacional', 'Operational amplifier'], ['Microcontrolador', 'Microcontroller'], 'EEPROM', ['Porta lógica', 'Logic gate']]],
  [['Conectores e adaptadores', 'Connectors & adapters'], [['Barra de pinos', 'Pin header'], 'JST', ['Borne (terminal block)', 'Terminal block'], 'USB-C', ['Conector RJ45', 'RJ45 connector'], ['Conector DC (P4)', 'DC barrel jack'], ['Soquete de CI', 'IC socket']]],
  [['Componentes passivos', 'Passive components'], [['Resistor', 'Resistor'], ['Capacitor cerâmico', 'Ceramic capacitor'], ['Capacitor eletrolítico', 'Electrolytic capacitor'], ['Indutor', 'Inductor'], ['Ferrite', 'Ferrite bead'], ['Cristal', 'Crystal'], ['Trimpot', 'Trimmer potentiometer'], ['Potenciômetro', 'Potentiometer'], ['Varistor', 'Varistor'], ['Termistor NTC', 'NTC thermistor']]],
  [['Ferramentas e suprimentos', 'Tools & supplies'], [['Ferro de solda', 'Soldering iron'], ['Estanho para solda', 'Solder wire'], ['Fluxo de solda', 'Solder flux'], ['Malha dessoldadora', 'Desoldering braid'], ['Protoboard', 'Breadboard']]],
  [['Optoeletrônicos', 'Optoelectronics'], ['LED', ['LED RGB', 'RGB LED'], ['Optoacoplador', 'Optocoupler'], ['Fotodiodo', 'Photodiode'], ['Fototransistor', 'Phototransistor'], 'LDR', ['Sensor infravermelho', 'IR receiver']]],
  [['Produtos de energia', 'Power products'], [['Regulador linear', 'Linear regulator'], ['Regulador LDO', 'LDO regulator'], ['Conversor buck', 'Buck converter'], ['Conversor boost', 'Boost converter'], ['Fonte chaveada', 'AC-DC power supply'], ['Carregador de bateria Li-ion', 'Li-ion charger IC'], ['Fusível', 'Fuse']]],
  [['Cabos e fios', 'Cables & wire'], [['Fio flexível', 'Hook-up wire'], ['Cabo flat', 'Ribbon cable'], ['Cabo blindado', 'Shielded cable'], ['Cabo jumper', 'Jumper wire']]],
  [['Equipamentos de teste', 'Test equipment'], [['Multímetro', 'Multimeter'], ['Osciloscópio', 'Oscilloscope'], ['Gerador de funções', 'Function generator'], ['Fonte de bancada', 'Bench power supply'], ['Analisador lógico', 'Logic analyzer']]],
  [['Som (entrada e saída)', 'Sound input/output'], [['Buzzer', 'Buzzer'], ['Alto-falante', 'Speaker'], ['Microfone de eletreto', 'Electret microphone'], ['Amplificador de áudio', 'Audio amplifier IC']]],
  [['Caixas', 'Enclosures'], [['Caixa plástica', 'Plastic enclosure'], ['Caixa de alumínio', 'Aluminium enclosure'], ['Caixa IP65', 'IP65 enclosure']]],
  [['Indicadores e displays', 'Indicators & displays'], [['Display LCD 16x2', '16x2 LCD display'], ['Display OLED', 'OLED display'], ['Display de 7 segmentos', '7-segment display'], ['Display TFT', 'TFT display']]],
  [['Filtragem de corrente', 'Current filtering'], [['Filtro EMI', 'EMI filter'], ['Choke de modo comum', 'Common mode choke'], ['Supressor TVS', 'TVS diode']]],
  [['Controle industrial', 'Industrial control'], [['Relé', 'Relay'], ['Relé de estado sólido', 'Solid state relay'], ['Contator', 'Contactor'], ['Fim de curso', 'Limit switch'], ['Sensor indutivo', 'Inductive proximity sensor']]],
];
// parametric builder: the chosen values become a search text the distributors understand
const PARAM = [
  { k: 'res', n: ['Resistor', 'Resistor'], f: [['v', ['Valor', 'Value'], ['10k', '1k', '4.7k', '100', '1M']], ['pk', ['Encapsulamento', 'Package'], ['0603', '0805', '1206', '0402', 'THT 1/4W']], ['tol', ['Tolerância', 'Tolerance'], ['1%', '5%', '0.1%']], ['pw', ['Potência', 'Power'], ['', '1/8W', '1/4W', '1/2W', '1W']]], q: o => `resistor ${o.v}${/k|M/.test(o.v) ? '' : ''} ohm ${o.pk} ${o.tol} ${o.pw}` },
  { k: 'cap', n: ['Capacitor', 'Capacitor'], f: [['v', ['Valor', 'Value'], ['100nF', '10uF', '1uF', '22pF', '100uF']], ['t', ['Tipo', 'Type'], ['ceramic', 'electrolytic', 'tantalum', 'film']], ['volt', ['Tensão', 'Voltage'], ['16V', '25V', '50V', '6.3V', '100V', '400V']], ['d', ['Dielétrico', 'Dielectric'], ['', 'X7R', 'C0G', 'X5R']], ['pk', ['Encapsulamento', 'Package'], ['', '0603', '0805', '1206', 'radial', 'THT']]], q: o => `capacitor ${o.t} ${o.v} ${o.volt} ${o.d} ${o.pk}` },
  { k: 'ind', n: ['Indutor', 'Inductor'], f: [['v', ['Valor', 'Value'], ['10uH', '4.7uH', '22uH', '100uH', '1mH']], ['i', ['Corrente', 'Current'], ['', '1A', '2A', '3A', '5A']], ['t', ['Tipo', 'Type'], ['', 'shielded power', 'SMD', 'radial']]], q: o => `inductor ${o.v} ${o.i} ${o.t}` },
  { k: 'mos', n: ['MOSFET', 'MOSFET'], f: [['t', ['Canal', 'Channel'], ['N-channel', 'P-channel']], ['v', ['Vds', 'Vds'], ['30V', '60V', '100V', '20V', '200V', '600V']], ['i', ['Id', 'Id'], ['', '5A', '10A', '30A', '50A']], ['g', ['Acionamento', 'Gate drive'], ['', 'logic level']], ['pk', ['Encapsulamento', 'Package'], ['', 'SOT-23', 'SO-8', 'TO-220', 'DPAK', 'TO-247']]], q: o => `MOSFET ${o.t} ${o.v} ${o.i} ${o.g} ${o.pk}` },
  { k: 'dio', n: ['Diodo', 'Diode'], f: [['t', ['Tipo', 'Type'], ['rectifier', 'Schottky', 'Zener', 'fast recovery', 'TVS']], ['v', ['Tensão', 'Voltage'], ['', '40V', '100V', '600V', '1000V', '5.1V', '12V']], ['i', ['Corrente', 'Current'], ['', '1A', '3A', '5A']], ['pk', ['Encapsulamento', 'Package'], ['', 'SOD-123', 'SMA', 'SMB', 'DO-41', 'DO-201']]], q: o => `diode ${o.t} ${o.v} ${o.i} ${o.pk}` },
  { k: 'reg', n: ['Regulador', 'Regulator'], f: [['t', ['Tipo', 'Type'], ['LDO', 'linear', 'buck', 'boost']], ['vo', ['Saída', 'Output'], ['3.3V', '5V', '1.8V', '12V', 'adjustable']], ['i', ['Corrente', 'Current'], ['', '150mA', '500mA', '1A', '3A']], ['pk', ['Encapsulamento', 'Package'], ['', 'SOT-23-5', 'SOT-223', 'TO-220', 'DPAK']]], q: o => `${o.t} regulator ${o.vo} ${o.i} ${o.pk}` },
];

EXT.x_part = (host, U) => {
  const L = U.lang === 'en' ? 1 : 0, T = x => Array.isArray(x) ? x[L] : x, esc = U.esc;
  const st = { q: LSg('ps_q', ''), tab: LSg('ps_tab', 'q'), cat: null, par: LSg('ps_par', 'res'), pv: LSg('ps_pv', {}) };
  const hist = () => LSg('ps_hist', []), favs = () => LSg('ps_fav', []);
  const remember = q => { q = q.trim(); if (!q) return; LSs('ps_hist', [q, ...hist().filter(x => x.toLowerCase() !== q.toLowerCase())].slice(0, 25)); };
  const results = q => {
    q = q.trim(); if (!q) return '';
    const isFav = favs().some(x => x.toLowerCase() === q.toLowerCase());
    let h = `<div class="sec"><div class="cap">${esc(T(['Buscar', 'Search']))} “${esc(q)}”<button class="psfav${isFav ? ' on' : ''}" data-q="${esc(q)}" title="${esc(T(['Favorito', 'Favourite']))}">${isFav ? '★' : '☆'}</button></div><div class="pslinks">`;
    h += SITES.map(([n, u, d]) => `<a class="psl" href="${esc(u(q, L))}" target="_blank" rel="noopener" data-rq="${esc(q)}"><b>${esc(n)}</b><small>${esc(T(d))}</small></a>`).join('');
    h += '</div>';
    // the app's own databases: a part number that is a microcontroller or a catalogued IC opens there too
    const hits = [];
    for (const kind of ['pic', 'avr']) {
      const D = G.MCUDB && G.MCUDB[kind]; if (!D) continue;
      const nq = norm(q);
      for (const d of D.devs) if (norm(d.n) === nq || (nq.length >= 5 && norm(d.n).startsWith(nq))) { hits.push([kind, d.n]); if (hits.length > 5) break; }
    }
    if (G.ICDB) { const cq = G.ICDB.canon(q); G.ICDB.ICS.forEach((ic, i) => { if (ic.names.some(n => G.ICDB.canon(n) === cq)) hits.push(['ic', ic.names[0], i]); }); }
    if (hits.length) h += `<div class="sub">${esc(T(['Também neste app', 'Also in this app']))}</div><div class="pslinks">` + hits.slice(0, 6).map(x => `<button class="psl psin" data-in="${x[0]}" data-n="${esc(x[1])}" data-i="${x[2] == null ? '' : x[2]}"><b>${esc(x[1])}</b><small>${esc(x[0] === 'ic' ? T(['Banco de pinagens de CIs', 'IC pinout database']) : x[0] === 'pic' ? 'PICmicro' : 'ATmicro')}</small></button>`).join('') + '</div>';
    return h + '</div>';
  };
  const render = () => {
    let h = `<div class="sec"><form class="icsrch pssrch"><input type="search" id="psq" placeholder="${esc(T(['Código da peça ou descrição: BC547, 10k 0603, LM7805…', 'Part number or description: BC547, 10k 0603, LM7805…']))}" value="${esc(st.q)}" autocomplete="off" enterkeyhint="search"><button class="btn">${esc(T(['Buscar', 'Search']))}</button></form>`;
    h += `<div class="pvtabs pstabs">${[['q', ['Busca', 'Search']], ['c', ['Categorias', 'Categories']], ['p', ['Paramétrica', 'Parametric']], ['f', ['Favoritos', 'Favourites']], ['h', ['Histórico', 'History']]].map(([k, n]) => `<button data-t="${k}" class="${st.tab === k ? 'on' : ''}">${esc(T(n))}</button>`).join('')}</div></div>`;
    if (st.tab === 'q') h += results(st.q) || `<div class="sec"><div class="note">${esc(T(['Digite o código da peça (ou uma descrição) e toque em Buscar. Os resultados abrem nos sites dos distribuidores com preço, estoque, especificações e datasheet; nada é enviado sem você tocar num link.', 'Type the part number (or a description) and tap Search. Results open on the distributors’ sites with price, stock, specifications and datasheet; nothing is sent until you tap a link.']))}</div></div>`;
    if (st.tab === 'c') {
      h += '<div class="sec">' + CATS.map(([cn, items], i) => `<div class="pscat${st.cat === i ? ' open' : ''}"><button class="pscath" data-c="${i}"><span>${esc(T(cn))}</span><small>${items.length}</small></button>${st.cat === i ? `<div class="pschips">${items.map(x => `<button data-s="${esc(T(x))}">${esc(T(x))}</button>`).join('')}</div>` : ''}</div>`).join('') + '</div>';
    }
    if (st.tab === 'p') {
      const P = PARAM.find(p => p.k === st.par) || PARAM[0], o = st.pv[P.k] || {};
      h += `<div class="sec"><div class="pvtabs psp">${PARAM.map(p => `<button data-p="${p.k}" class="${p.k === P.k ? 'on' : ''}">${esc(T(p.n))}</button>`).join('')}</div>`;
      h += P.f.map(([k, n, opts]) => `<div class="it"><div class="lb">${esc(T(n))}</div><div class="vv"><input class="inp psv" data-k="${k}" list="psl_${k}" value="${esc(o[k] != null ? o[k] : opts[0])}"><datalist id="psl_${k}">${opts.filter(Boolean).map(x => `<option value="${esc(x)}">`).join('')}</datalist></div></div>`).join('');
      h += `<div class="it"><button class="btn psgo">${esc(T(['Buscar com estes parâmetros', 'Search with these parameters']))}</button></div></div>`;
    }
    if (st.tab === 'f' || st.tab === 'h') {
      const l = st.tab === 'f' ? favs() : hist();
      h += `<div class="sec">${l.length ? `<div class="pschips list">${l.map(x => `<button data-s="${esc(x)}">${esc(x)}</button>`).join('')}</div>` + (st.tab === 'h' ? `<button class="more psclr">${esc(T(['Limpar histórico', 'Clear history']))}</button>` : '') : `<div class="note">${esc(T(st.tab === 'f' ? ['Nenhum favorito. Toque na estrela ☆ de uma busca para guardá-la aqui.', 'No favourites. Tap the star ☆ of a search to keep it here.'] : ['Nenhuma busca ainda.', 'No searches yet.']))}</div>`}</div>`;
    }
    h += `<div class="sec"><div class="note">${esc(T(['Funciona como um atalho de busca: o app monta a pesquisa e abre o site escolhido no navegador. Preços e estoque são os do site, na hora da consulta.', 'Works as a search shortcut: the app builds the query and opens the chosen site in the browser. Prices and stock are the site’s, at the time you look.']))}</div></div>`;
    host.innerHTML = h;
    bind();
  };
  const go = q => { st.q = q; st.tab = 'q'; LSs('ps_q', q); LSs('ps_tab', 'q'); remember(q); render(); window.scrollTo(0, 0); };
  const bind = () => {
    const f = host.querySelector('.pssrch');
    f.onsubmit = e => { e.preventDefault(); const v = host.querySelector('#psq').value; go(v); host.querySelector('#psq').blur(); };
    host.querySelectorAll('.pstabs button').forEach(b => b.onclick = () => { st.tab = b.dataset.t; LSs('ps_tab', st.tab); render(); });
    host.querySelectorAll('[data-s]').forEach(b => b.onclick = () => go(b.dataset.s));
    host.querySelectorAll('.pscath').forEach(b => b.onclick = () => { const i = +b.dataset.c; st.cat = st.cat === i ? null : i; render(); });
    host.querySelectorAll('.psp button').forEach(b => b.onclick = () => { st.par = b.dataset.p; LSs('ps_par', st.par); render(); });
    host.querySelectorAll('.psv').forEach(i => i.onchange = () => { (st.pv[st.par] = st.pv[st.par] || {})[i.dataset.k] = i.value; LSs('ps_pv', st.pv); });
    const pg = host.querySelector('.psgo');
    if (pg) pg.onclick = () => { const P = PARAM.find(p => p.k === st.par) || PARAM[0], o = {}; host.querySelectorAll('.psv').forEach(i => o[i.dataset.k] = i.value.trim()); st.pv[P.k] = o; LSs('ps_pv', st.pv); go(P.q(o).replace(/\s+/g, ' ').trim()); };
    const fv = host.querySelector('.psfav');
    if (fv) fv.onclick = () => { const q = fv.dataset.q, l = favs(), has = l.some(x => x.toLowerCase() === q.toLowerCase()); LSs('ps_fav', has ? l.filter(x => x.toLowerCase() !== q.toLowerCase()) : [q, ...l]); U.toast(T(has ? ['Removido dos favoritos', 'Removed from favourites'] : ['Guardado nos favoritos', 'Saved to favourites'])); render(); };
    const cl = host.querySelector('.psclr');
    if (cl) cl.onclick = () => { LSs('ps_hist', []); render(); };
    host.querySelectorAll('.psin').forEach(b => b.onclick = () => {
      if (b.dataset.in === 'ic') { localStorage.setItem('icdb_sel', b.dataset.i); location.hash = '#/c/p_icdb'; return; }
      LSs('mcu_sel_' + b.dataset.in, b.dataset.n); location.hash = '#/c/x_' + b.dataset.in;
    });
  };
  render();
  // the in-app databases join the results once loaded (in the background, they are only an extra)
  const extra = async () => { try { await U.load('js/tools-ic.js'); } catch (e) { } for (const k of ['pic', 'avr']) { try { await U.load('data/mcu_' + k + '.js'); } catch (e) { } } if (document.contains(host) && st.tab === 'q' && st.q) render(); };
  extra();
};

/* ------------------------------------------------------------------ microcontroller databases */
const FAMS = {
  pic: [['PIC10/12', /^PIC1[02]/i], ['PIC16', /^PIC16/i], ['PIC18', /^PIC18/i], ['PIC24', /^PIC24/i], ['dsPIC30', /^DSPIC30/i], ['dsPIC33', /^DSPIC33/i], ['PIC32', /^PIC32/i]],
  avr: [['ATtiny', /^ATTINY/i], ['ATmega', /^ATMEGA/i], ['AT90', /^AT90/i], ['AVR Dx/Ex', /^AVR\d/i], ['XMEGA', /^ATXMEGA/i], ['Automotivo', /^ATA\d/i], ['SAM (ARM)', /^ATSAM|^SAM/i]],
};
const PER = [['uart', ['UART/USART', 'UART/USART']], ['sercom', ['SERCOM (UART/SPI/I²C)', 'SERCOM (UART/SPI/I²C)']], ['spi', ['SPI', 'SPI']], ['i2c', ['I²C', 'I²C']], ['usb', ['USB', 'USB']], ['can', ['CAN', 'CAN']], ['eth', ['Ethernet', 'Ethernet']],
  ['adc', ['ADC', 'ADC']], ['dac', ['DAC / ref. de tensão', 'DAC / voltage ref.']], ['cmp', ['Comparadores', 'Comparators']], ['opa', ['Amp. op.', 'Op amps']], ['tmr', ['Timers', 'Timers']], ['ccp', ['CCP/ECCP', 'CCP/ECCP']], ['pwm', ['PWM', 'PWM']], ['oc', ['Output compare', 'Output compare']], ['ic', ['Input capture', 'Input capture']],
  ['clc', ['Lógica configurável (CLC)', 'Configurable logic (CLC)']], ['ccl', ['Lógica configurável (CCL)', 'Configurable logic (CCL)']], ['rtc', ['RTC', 'RTC']], ['touch', ['Touch (PTC)', 'Touch (PTC)']], ['crypt', ['Criptografia', 'Crypto']]];
const NEEDS = [['uart', 'UART'], ['spi', 'SPI'], ['i2c', 'I²C'], ['usb', 'USB'], ['can', 'CAN'], ['eth', 'Ethernet'], ['dac', 'DAC'], ['ee', 'EEPROM'], ['opa', ['Amp. op.', 'Op amp']], ['v5', '5 V']];
const has = (d, k) => k === 'ee' ? !!d.e : k === 'v5' ? !!(d.v && d.v[1] >= 5) : (k === 'uart' || k === 'spi' || k === 'i2c') ? !!(d.p[k] || d.p.sercom) : !!d.p[k];
const KB = [0, 1, 2, 4, 8, 16, 32, 64, 128, 256, 512, 1024, 2048];
const PINS = [0, 8, 14, 20, 28, 44, 64, 100, 999];
function bytes(n) {
  if (!n) return '—';
  if (n >= 1048576) return +(n / 1048576).toFixed(n % 1048576 ? 2 : 0) + ' MB';
  if (n >= 1024) return +(n / 1024).toFixed(n % 1024 ? 1 : 0) + ' KB';
  return n + ' B';
}
const ARCH = { '16c5x': ['PIC baseline (instruções de 12 bits)', 'PIC baseline (12-bit instructions)'], '16xxxx': ['PIC mid-range (instruções de 14 bits)', 'PIC mid-range (14-bit instructions)'], '16Exxx': ['PIC mid-range avançado (14 bits)', 'Enhanced mid-range PIC (14-bit)'], '18xxxx': ['PIC18 (instruções de 16 bits)', 'PIC18 (16-bit instructions)'], '24xxxx': ['PIC24, 16 bits', 'PIC24, 16-bit'], '30xxxx': ['dsPIC, 16 bits com DSP', 'dsPIC, 16-bit with DSP'], '33xxxx': ['dsPIC33, 16 bits com DSP', 'dsPIC33, 16-bit with DSP'], '33Axxx': ['dsPIC33A, 32 bits com DSP', 'dsPIC33A, 32-bit with DSP'], '32xxxx': ['PIC32, MIPS32 de 32 bits', 'PIC32, 32-bit MIPS32'], AVR8: ['AVR de 8 bits', '8-bit AVR'], AVR8L: ['AVR de 8 bits (núcleo reduzido)', '8-bit AVR (reduced core)'], AVR8X: ['AVR de 8 bits (série nova, AVRxt)', '8-bit AVR (new series, AVRxt)'], AVR8_XMEGA: ['AVR XMEGA de 8 bits', '8-bit AVR XMEGA'] };
const dec = (L, x) => L ? String(x) : String(x).replace('.', ',');
const mhz = (L, hz) => dec(L, +(hz / 1e6).toFixed(hz % 1e6 ? 2 : 0)) + ' MHz';

function mcuDb(kind, host, U) {
  const L = U.lang === 'en' ? 1 : 0, T = x => Array.isArray(x) ? x[L] : x, esc = U.esc;
  const key = 'mcu_' + kind;
  const st = Object.assign({ q: '', f: '', fl: 0, ram: 0, pins: 0, need: [], sort: 'n', fav: false, open: false }, LSg(key, {}));
  st.sel = LSg('mcu_sel_' + kind, null); st.pk = null;
  const save = () => { const { sel, pk, ...rest } = st; LSs(key, rest); LSs('mcu_sel_' + kind, st.sel); };
  const favs = () => LSg('mcu_fav_' + kind, []);
  let D = null, lim = 80;
  const famOf = d => (FAMS[kind].find(f => f[1].test(d.n)) || ['—'])[0];
  const match = d => {
    if (st.f && famOf(d) !== st.f) return false;
    if (st.fav && !favs().includes(d.n)) return false;
    if (st.fl && (d.f || 0) < st.fl * 1024) return false;
    if (st.ram && (d.r || 0) < st.ram * 1024) return false;
    if (st.pins && (!d.np || d.np > st.pins || (st.pins === 999 && d.np <= 100))) return false;
    for (const k of st.need) if (!has(d, k)) return false;
    const q = norm(st.q); if (!q) return true;
    return norm(d.n).includes(q) || norm(d.desc || '').includes(q);
  };
  const line = d => [bytes(d.f) + ' Flash', bytes(d.r) + ' RAM', d.e ? bytes(d.e) + ' EEPROM' : '', d.np ? d.np + T([' pinos', ' pins']) : '', d.v ? dec(L, d.v[0]) + '–' + dec(L, d.v[1]) + ' V' : ''].filter(Boolean).join(' · ');
  const list = () => {
    let h = `<div class="sec"><div class="icsrch"><input type="search" id="mq" placeholder="${esc(T(kind === 'pic' ? ['Buscar: PIC16F877A, 18F4550, dsPIC33…', 'Search: PIC16F877A, 18F4550, dsPIC33…'] : ['Buscar: ATmega328P, ATtiny85, SAMD21…', 'Search: ATmega328P, ATtiny85, SAMD21…']))}" value="${esc(st.q)}" autocomplete="off"></div>`;
    h += `<div class="pvtabs icf mf"><button data-f="" class="${st.f ? '' : 'on'}">${esc(T(['Todos', 'All']))}</button>${FAMS[kind].map(([f]) => `<button data-f="${esc(f)}" class="${st.f === f ? 'on' : ''}">${esc(f === 'Automotivo' && L ? 'Automotive' : f)}</button>`).join('')}<button data-fav="1" class="${st.fav ? 'on' : ''}">★</button></div>`;
    const nf = (st.fl ? 1 : 0) + (st.ram ? 1 : 0) + (st.pins ? 1 : 0) + st.need.length;
    h += `<button class="mfilt${st.open ? ' open' : ''}">${esc(T(['Filtros', 'Filters']))}${nf ? ` <small>${nf}</small>` : ''}</button>`;
    if (st.open) {
      const sel = (id, arr, cur, fmt) => `<select class="inp" id="${id}">${arr.map(v => `<option value="${v}"${v === cur ? ' selected' : ''}>${esc(fmt(v))}</option>`).join('')}</select>`;
      const any = T(['qualquer', 'any']);
      h += `<div class="mfbox"><div class="it"><div class="lb">${esc(T(['Flash mínima', 'Min. Flash']))}</div><div class="vv">${sel('mfl', KB, st.fl, v => v ? bytes(v * 1024) : any)}</div></div>`;
      h += `<div class="it"><div class="lb">${esc(T(['RAM mínima', 'Min. RAM']))}</div><div class="vv">${sel('mram', KB.slice(0, 10), st.ram, v => v ? bytes(v * 1024) : any)}</div></div>`;
      h += `<div class="it"><div class="lb">${esc(T(['Pinos', 'Pins']))}</div><div class="vv">${sel('mpins', PINS, st.pins, v => !v ? any : v === 999 ? T(['mais de 100', 'over 100']) : T(['até ', 'up to ']) + v)}</div></div>`;
      h += `<div class="it"><div class="lb">${esc(T(['Precisa ter', 'Must have']))}</div></div><div class="pschips mneed">${NEEDS.map(([k, n]) => `<button data-n="${k}" class="${st.need.includes(k) ? 'on' : ''}">${esc(T(n))}</button>`).join('')}</div>`;
      h += `<div class="it"><div class="lb">${esc(T(['Ordenar por', 'Sort by']))}</div><div class="vv">${sel('msort', ['n', 'f', 'r', 'np'], st.sort, v => T({ n: ['nome', 'name'], f: ['Flash', 'Flash'], r: ['RAM', 'RAM'], np: ['pinos', 'pins'] }[v]))}</div></div>`;
      h += nf ? `<button class="more mclr">${esc(T(['Limpar filtros', 'Clear filters']))}</button>` : '';
      h += '</div>';
    }
    let res = D.devs.filter(match);
    if (st.sort !== 'n') res = res.slice().sort((a, b) => (a[st.sort] || 0) - (b[st.sort] || 0) || a.n.localeCompare(b.n));
    const F = new Set(favs());
    h += `<div class="icn">${res.length} ${esc(T(['microcontroladores', 'microcontrollers']))}</div><div class="iclist">`;
    h += res.slice(0, lim).map(d => `<button class="icr" data-n="${esc(d.n)}"><span class="icnm"><b>${esc(d.n)}${F.has(d.n) ? ' ★' : ''}</b><small>${esc(famOf(d))}</small></span><span class="icd">${esc(line(d))}</span><i>${d.np || '?'}</i></button>`).join('');
    h += '</div>' + (res.length > lim ? `<button class="more mmore">${esc(T(['Mostrar mais', 'Show more']))} (${res.length - lim})</button>` : '') + (res.length ? '' : `<div class="empty">${esc(T(['Nada encontrado.', 'Nothing found.']))}</div>`) + '</div>';
    h += `<div class="sec"><div class="note">${esc(T([`Dados de ${D.devs.length} dispositivos extraídos dos pacotes oficiais de suporte a dispositivos da Microchip (versão ${D.ver}). A contagem de periféricos vem dos registradores de cada chip: confirme no datasheet antes de projetar.`, `Data for ${D.devs.length} devices taken from Microchip’s official device family packs (version ${D.ver}). Peripheral counts come from each chip’s registers: confirm in the datasheet before designing.`]))}</div></div>`;
    host.innerHTML = h;
    const qi = host.querySelector('#mq');
    qi.oninput = () => { st.q = qi.value; lim = 80; save(); const pos = qi.selectionStart; list(); const q2 = host.querySelector('#mq'); q2.focus(); q2.setSelectionRange(pos, pos); };
    host.querySelectorAll('.mf button').forEach(b => b.onclick = () => { if (b.dataset.fav) st.fav = !st.fav; else st.f = b.dataset.f; lim = 80; save(); list(); });
    host.querySelector('.mfilt').onclick = () => { st.open = !st.open; save(); list(); };
    const on = (id, k) => { const e = host.querySelector('#' + id); if (e) e.onchange = () => { st[k] = k === 'sort' ? e.value : +e.value; lim = 80; save(); list(); }; };
    on('mfl', 'fl'); on('mram', 'ram'); on('mpins', 'pins'); on('msort', 'sort');
    host.querySelectorAll('.mneed button').forEach(b => b.onclick = () => { const k = b.dataset.n; st.need = st.need.includes(k) ? st.need.filter(x => x !== k) : [...st.need, k]; lim = 80; save(); list(); });
    const cl = host.querySelector('.mclr'); if (cl) cl.onclick = () => { st.fl = st.ram = st.pins = 0; st.need = []; save(); list(); };
    const mm = host.querySelector('.mmore'); if (mm) mm.onclick = () => { lim += 120; list(); };
    host.querySelectorAll('.icr').forEach(b => b.onclick = () => { st.sel = b.dataset.n; st.pk = null; save(); detail(); window.scrollTo(0, 0); });
  };
  const detail = async () => {
    const d = D.devs.find(x => x.n === st.sel);
    if (!d) { st.sel = null; save(); return list(); }
    host.innerHTML = `<div class="loading"><div class="spin"></div>${esc(T(['Carregando…', 'Loading…']))}</div>`;
    let P = {};
    if (d.np) try { await U.load('data/mcu/' + d.pack + '.js'); P = (G.MCUDB.pins[d.pack] || {})[d.n] || {}; } catch (e) { }
    try { await U.load('js/tools-ic.js'); } catch (e) { }
    if (st.sel !== d.n) return;
    const fav = favs().includes(d.n);
    const page = d.page || 'https://www.microchip.com/en-us/product/' + d.n;
    const ds = d.ds || page + '#Documentation';
    let h = `<div class="sec"><button class="icback">‹ ${esc(T(['Todos', 'All']))}</button><div class="ichd"><b>${esc(d.n)} <button class="mstar${fav ? ' on' : ''}">${fav ? '★' : '☆'}</button></b>${d.desc ? `<span>${esc(d.desc)}</span>` : ''}<small>${esc(famOf(d))}</small></div>`;
    h += `<div class="plinks">${ext(esc(ds), esc(T(['Datasheet', 'Datasheet'])), 'pri')}${ext(esc(page), esc(T(['Página do produto', 'Product page'])))}<button class="plk mps">${esc(T(['Preço e estoque', 'Price & stock']))}</button></div>`;
    const row = (a, b) => b ? `<tr><td>${esc(a)}</td><td>${esc(b)}</td></tr>` : '';
    const fl = d.fw ? `${bytes(d.f)} (${dec(L, +(d.fw / 1024).toFixed(d.fw % 1024 ? 1 : 0))} K ${T(['palavras', 'words'])})` : bytes(d.f);
    h += `<div class="sub">${esc(T(['Características', 'Features']))}</div><div class="tblw"><table class="t rt"><tbody>` +
      row(T(['Núcleo', 'Core']), ARCH[d.a] ? T(ARCH[d.a]) : (d.a || '').replace(/^CORTEX-M(\d+)(PLUS)?$/i, (m, a, b) => 'ARM Cortex-M' + a + (b ? '+' : ''))) + row(T(['Memória de programa', 'Program memory']), fl) + row('RAM', bytes(d.r)) + row('EEPROM', d.e ? bytes(d.e) : T(['não tem', 'none'])) +
      row(T(['Tensão de alimentação', 'Supply voltage']), d.v ? dec(L, d.v[0]) + ' – ' + dec(L, d.v[1]) + ' V' : '') + row(T(['Clock máximo', 'Max. clock']), d.clk ? mhz(L, d.clk) : '') +
      row(T(['Temperatura', 'Temperature']), d.t ? dec(L, d.t[0]) + ' … ' + dec(L, d.t[1]) + ' °C' : '') + row(T(['Pinos', 'Pins']), d.np ? String(d.np) : '') +
      row(T(['Encapsulamentos', 'Packages']), (d.pks || []).join(', ') || (d.pk ? d.pk.replace(/^\S+\s*/, '') : '')) + '</tbody></table></div>';
    const pr = PER.filter(([k]) => d.p[k]).map(([k, n]) => [T(n), k === 'adc' ? (d.p.adc[0] ? d.p.adc[0] + T([' canais', ' channels']) : '✓') + (d.p.adc[1] ? ', ' + d.p.adc[1] + ' bits' : '') : (d.p[k] === 1 && (k === 'usb' || k === 'eth' || k === 'rtc' || k === 'touch' || k === 'crypt') ? '✓' : String(d.p[k]))]);
    if (pr.length) h += `<div class="sub">${esc(T(['Periféricos', 'Peripherals']))}</div><div class="tblw"><table class="t rt"><tbody>${pr.map(([a, b]) => row(a, b)).join('')}</tbody></table></div>`;
    h += '</div>';
    // pinout: the package tabs, the drawing and the pin table
    const pks = Object.keys(P);
    if (pks.length) {
      const pk = st.pk && P[st.pk] ? st.pk : pks[0];
      const pins = P[pk];
      const quad = /QFN|QFP|MLF|PLCC|VQFN|UQFN/i.test(pk) && !/DIP|SOIC|SSOP|SOP/i.test(pk) && pins.length % 4 === 0 || (!/DIP|SO/i.test(pk) && pins.length >= 44 && pins.length % 4 === 0);
      const prim = s => { const a = s.split('/'); const i = a.findIndex(x => /^(R[A-L]\d{1,2}|GP\d|P[A-L]\d{1,2})$/.test(x)); return i > 0 ? [a[i], ...a.slice(0, i), ...a.slice(i + 1)] : a; };
      const short = s => { const a = prim(s); let t = a[0]; if (/^(VDD|VSS|VCC|GND|AVCC|AVDD|AVSS|AGND|VDDANA|GNDANA|VDDIO|VDDCORE)$/i.test(t)) return t; return t.length > 9 ? t.slice(0, 9) : t; };
      h += `<div class="sec pinsec">${pks.length > 1 ? `<div class="pvtabs mpk">${pks.map(k => `<button data-k="${esc(k)}" class="${k === pk ? 'on' : ''}">${esc(k)}</button>`).join('')}</div>` : `<div class="sub">${esc(pk.replace(/^\S+\s*/, '') || T(['Pinagem', 'Pinout']))}</div>`}`;
      if (G.ICDB && G.ICDB.chipSvg && pins.length >= 4 && pins.length % 2 === 0 && pins.length <= 144) {
        const tt = d.n.length > 12 ? d.n.replace(/^AT(mega|tiny|xmega|SAM)/i, m => m.slice(2)) : d.n;
        h += `<div class="pdraw">${G.ICDB.chipSvg({ pins: pins.map(short), quad, pkg: pk }, tt.length > 12 ? tt.slice(0, 12) : tt)}</div><div class="pview">${esc(T(['Vista de cima; toque num pino para ver suas funções', 'Top view; tap a pin to see its functions']))}</div>`;
      }
      h += `<div class="tblw"><table class="t pt"><thead><tr><th>${esc(T(['Pino', 'Pin']))}</th><th>${esc(T(['Nome', 'Name']))}</th><th>${esc(T(['Funções', 'Functions']))}</th></tr></thead><tbody>` +
        pins.map((p, i) => { const a = prim(p); return `<tr data-pin="${i + 1}"><td>${i + 1}</td><td><b>${esc(a[0])}</b></td><td class="txt">${esc(a.slice(1).join(', '))}</td></tr>`; }).join('') + '</tbody></table></div></div>';
      st.pk = pk;
    }
    host.innerHTML = h;
    host.querySelector('.icback').onclick = () => { st.sel = null; save(); list(); };
    host.querySelector('.mstar').onclick = () => { const l = favs(); LSs('mcu_fav_' + kind, l.includes(d.n) ? l.filter(x => x !== d.n) : [d.n, ...l]); U.toast(T(l.includes(d.n) ? ['Removido dos favoritos', 'Removed from favourites'] : ['Guardado nos favoritos', 'Saved to favourites'])); detail(); };
    host.querySelector('.mps').onclick = () => { LSs('ps_q', d.n); LSs('ps_tab', 'q'); const h2 = LSg('ps_hist', []); LSs('ps_hist', [d.n, ...h2.filter(x => x !== d.n)].slice(0, 25)); location.hash = '#/c/x_part'; };
    host.querySelectorAll('.mpk button').forEach(b => b.onclick = () => { st.pk = b.dataset.k; detail(); });
    const rows = [...host.querySelectorAll('tr[data-pin]')], gs = [...host.querySelectorAll('g.pn')];
    const hi = k => { rows.forEach(r => r.classList.toggle('hl', r.dataset.pin === k)); gs.forEach(g => g.classList.toggle('hl', g.dataset.pin === k)); };
    gs.forEach(g => g.onclick = () => { hi(g.dataset.pin); const tr = rows.find(r => r.dataset.pin === g.dataset.pin); if (tr) tr.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); });
    rows.forEach(tr => tr.onclick = () => hi(tr.dataset.pin));
  };
  (async () => {
    host.innerHTML = `<div class="loading"><div class="spin"></div>${esc(T(['Carregando…', 'Loading…']))}</div>`;
    await U.load('data/mcu_' + kind + '.js');
    D = G.MCUDB[kind];
    if (st.sel && D.devs.some(x => x.n === st.sel)) detail(); else { st.sel = null; list(); }
  })();
}
EXT.x_pic = (host, U) => mcuDb('pic', host, U);
EXT.x_avr = (host, U) => mcuDb('avr', host, U);
})(window);
