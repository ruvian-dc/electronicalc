/* guide.js — "Qual calculadora usar?": perguntas curtas que levam à calculadora certa.
   Cada nó: q (pergunta) e o (opções). Uma opção leva a outro nó (go) ou a respostas (r): [id, por quê]. */
'use strict';
window.GUIDE = (function () {
const o = (pt, en, x, hpt, hen) => ({ t: [pt, en], h: hpt ? [hpt, hen] : null, ...(typeof x === 'string' ? { go: x } : { r: x }) });
const N = {
  '': { q: ['O que você quer projetar ou calcular?', 'What do you want to design or calculate?'], o: [
    o('Amplificar um sinal', 'Amplify a signal', 'amp', 'Transistor, amp. op. ou sensor', 'Transistor, op amp or sensor'),
    o('Fazer uma corrente constante', 'Make a constant current', 'cur', 'Fonte de corrente, espelho, LED, carga ativa', 'Current source, mirror, LED, active load'),
    o('Alimentar um circuito', 'Power a circuit', 'pwr', 'Reguladores, conversor chaveado, bateria', 'Regulators, switching converter, battery'),
    o('Fazer um indutor ou transformador', 'Make an inductor or transformer', 'mag'),
    o('Filtrar ou analisar um sinal', 'Filter or analyse a signal', 'sig', 'Filtros, resposta em frequência, ruído, A/D', 'Filters, frequency response, noise, ADC'),
    o('Dissipar calor, dimensionar trilha ou fio', 'Remove heat, size a trace or a wire', 'thm'),
    o('Ler um componente ou converter unidade', 'Read a component or convert units', 'cod') ] },
  amp: { q: ['O que o amplificador precisa fazer?', 'What must the amplifier do?'], o: [
    o('Dar ganho de tensão', 'Give voltage gain', 'gain'),
    o('Acionar uma carga pesada', 'Drive a heavy load', 'buf', 'Ganho de tensão perto de 1, muita corrente', 'Voltage gain near 1, plenty of current'),
    o('Ler a corrente de um sensor', 'Read the current of a sensor', [['tia', 'Converte a corrente de fotodiodo ou outro sensor em tensão.', 'Turns the current of a photodiode or other sensor into a voltage.'], ['noise', 'Para saber o menor sinal que ainda se distingue do ruído.', 'To find the smallest signal still above the noise.']]),
    o('Ganho simples com amp. op.', 'Simple gain with an op amp', [['t_opamp', 'Ganho e resistores das montagens inversora, não inversora e diferencial.', 'Gain and resistors of the inverting, non-inverting and differential circuits.'], ['lm741', 'Se quiser ver como um amp. op. funciona por dentro.', 'If you want to see how an op amp works inside.']]),
    o('Amplificar com núcleo magnético', 'Amplify with a magnetic core', [['magaudio', 'Amplificador magnético para áudio.', 'Magnetic amplifier for audio.'], ['magreg', 'Regulação de uma saída de fonte chaveada.', 'Post-regulation of a switching supply output.']]) ] },
  gain: { q: ['Qual transistor?', 'Which transistor?'], o: [
    o('BJT', 'BJT', 'gbjt', 'Mais ganho por estágio, entrada em torno de kΩ', 'More gain per stage, input around kΩ'),
    o('MOSFET', 'MOSFET', 'gmos', 'Entrada de resistência muito alta', 'Very high input resistance'),
    o('JFET', 'JFET', 'gjf', 'Entrada muito alta e pouco ruído com fontes de alta impedância', 'Very high input and low noise with high-impedance sources'),
    o('Ainda não sei', 'I don’t know yet', [['ce', 'O ponto de partida mais comum: BJT, bom ganho e poucos componentes.', 'The most common starting point: BJT, good gain and few parts.'], ['jcs', 'Se a fonte de sinal tem impedância alta (captador, sensor).', 'If the signal source has a high impedance (pickup, sensor).']]) ] },
  gbjt: { q: ['O que mais importa?', 'What matters most?'], o: [
    o('Bom ganho com poucos componentes', 'Good gain with few parts', [['ce', 'Emissor comum, a escolha padrão.', 'Common emitter, the standard choice.']]),
    o('Ganho definido por resistores e menos distorção', 'Gain set by resistors and less distortion', [['ceb', 'Um resistor de emissor sem bypass lineariza o estágio e fixa o ganho.', 'An unbypassed emitter resistor linearises the stage and sets the gain.']]),
    o('Resposta em alta frequência', 'High-frequency response', [['casc', 'Ganho de emissor comum quase sem efeito Miller.', 'Common-emitter gain with almost no Miller effect.'], ['cb', 'Entrada de baixa impedância, sem inverter o sinal.', 'Low-impedance input, no signal inversion.']]),
    o('Fonte de sinal fraca (não pode ser carregada)', 'Weak signal source (must not be loaded)', [['dce', 'O Darlington eleva a resistência de entrada.', 'The Darlington raises the input resistance.'], ['dceb', 'O mesmo, com ganho definido por resistores.', 'The same, with the gain set by resistors.']]),
    o('O maior ganho possível em um estágio', 'The highest gain from a single stage', [['aload', 'Uma fonte de corrente no lugar do resistor de coletor.', 'A current source in place of the collector resistor.']]) ] },
  gmos: { q: ['O que mais importa?', 'What matters most?'], o: [
    o('Bom ganho com poucos componentes', 'Good gain with few parts', [['cs', 'Fonte comum, a escolha padrão.', 'Common source, the standard choice.']]),
    o('Ganho definido por resistores e menos distorção', 'Gain set by resistors and less distortion', [['csb', 'Um resistor de fonte sem bypass lineariza o estágio.', 'An unbypassed source resistor linearises the stage.']]),
    o('Resposta em alta frequência', 'High-frequency response', [['cascm', 'Quase sem efeito Miller.', 'Almost no Miller effect.'], ['cg', 'Entrada de baixa impedância, sem inverter o sinal.', 'Low-impedance input, no signal inversion.']]) ] },
  gjf: { q: ['O que mais importa?', 'What matters most?'], o: [
    o('Bom ganho com poucos componentes', 'Good gain with few parts', [['jcs', 'Fonte comum, a escolha padrão.', 'Common source, the standard choice.']]),
    o('Ganho definido por resistores e menos distorção', 'Gain set by resistors and less distortion', [['jcsb', 'Um resistor de fonte sem bypass lineariza o estágio.', 'An unbypassed source resistor linearises the stage.']]),
    o('Resposta em alta frequência', 'High-frequency response', [['jcasc', 'Quase sem efeito Miller.', 'Almost no Miller effect.'], ['jcg', 'Entrada de baixa impedância, sem inverter o sinal.', 'Low-impedance input, no signal inversion.']]) ] },
  buf: { q: ['Como é a carga e a fonte de sinal?', 'What are the load and the source like?'], o: [
    o('Carga moderada, BJT', 'Moderate load, BJT', [['cc', 'Seguidor de emissor: simples e com saída de baixa resistência.', 'Emitter follower: simple, with a low output resistance.']]),
    o('Carga pesada ou fonte fraca, BJT', 'Heavy load or weak source, BJT', [['dcc', 'Darlington: ganho de corrente muito maior.', 'Darlington: much higher current gain.'], ['szk', 'Sziklai: ganho parecido, com a queda de uma só junção base-emissor.', 'Sziklai: similar gain with a single base-emitter drop.']]),
    o('Fonte de impedância muito alta', 'Very high-impedance source', [['cd', 'Seguidor com MOSFET.', 'MOSFET follower.'], ['jcd', 'Seguidor com JFET, comum em captadores e microfones.', 'JFET follower, common with pickups and microphones.']]),
    o('Melhor excursão e linearidade', 'Best swing and linearity', [['aload', 'Seguidor com fonte de corrente no emissor (aba Seguidor).', 'Follower with a current source at the emitter (Follower tab).']]),
    o('Dividir a corrente entre vários transistores', 'Share the current among several transistors', [['par', 'Resistores que igualam as correntes de BJTs ou MOSFETs em paralelo.', 'Resistors that even out the currents of parallel BJTs or MOSFETs.']]) ] },
  cur: { q: ['Para que serve a corrente?', 'What is the current for?'], o: [
    o('Alimentar uma carga (LED, sensor, bateria)', 'Feed a load (LED, sensor, battery)', [['isrc', 'Seis montagens: transistor com referência, dois transistores, amp. op., Howland, LM317 e JFET.', 'Six circuits: transistor with reference, two transistors, op amp, Howland, LM317 and JFET.'], ['t_led', 'Se for só um LED comum com resistor.', 'If it is just an ordinary LED with a resistor.']]),
    o('Copiar uma corrente dentro do circuito', 'Copy a current inside the circuit', [['mirror', 'Espelhos simples (BJT ou NMOS), Widlar, cascode e Wilson.', 'Simple (BJT or NMOS), Widlar, cascode and Wilson mirrors.']]),
    o('Servir de carga para um amplificador', 'Act as the load of an amplifier', [['aload', 'Emissor comum, cascode e seguidor com carga ativa.', 'Common emitter, cascode and follower with an active load.']]) ] },
  pwr: { q: ['Que tipo de alimentação?', 'What kind of supply?'], o: [
    o('Baixar a tensão com regulador linear', 'Step down with a linear regulator', [['ldo', 'Queda de tensão, estabilidade, ruído e calor de um LDO.', 'Dropout, stability, noise and heat of an LDO.'], ['t_vreg', 'Resistores do LM317 e outros reguladores ajustáveis.', 'Resistors for the LM317 and other adjustable regulators.'], ['lm7805', 'Um regulador de 5 V montado com transistores.', 'A 5 V regulator built from transistors.'], ['t_zener', 'Para cargas pequenas: zener e resistor.', 'For small loads: zener and resistor.']]),
    o('Conversor chaveado', 'Switching converter', [['smpsopt', 'Frequência, indutor e MOSFET com a menor perda.', 'Frequency, inductor and MOSFET with the lowest loss.'], ['lchoice', 'Para comparar indutores prontos.', 'To compare off-the-shelf inductors.'], ['ind', 'Para enrolar o indutor.', 'To wind the inductor.']]),
    o('Saber quanto dura a bateria', 'Find how long the battery lasts', [['batt', 'Tipos comuns de bateria, carga sempre ligada ou ligando e desligando, e o que mudar para atingir uma meta.', 'Common battery types, load always on or turning on and off, and what to change to reach a target.'], ['t_batt', 'Autonomia a partir da capacidade e do consumo.', 'Running time from capacity and consumption.']]),
    o('Dividir a corrente entre transistores', 'Share the current among transistors', [['par', 'BJTs ou MOSFETs em paralelo.', 'Parallel BJTs or MOSFETs.']]) ] },
  mag: { q: ['Qual peça?', 'Which part?'], o: [
    o('Indutor com núcleo ou toroide', 'Inductor with a core or toroid', [['ind', 'Espiras, entreferro, fio e temperatura.', 'Turns, gap, wire and temperature.']]),
    o('Indutor em bastão de ferrite', 'Inductor on a ferrite rod', [['rod', 'Permeabilidade efetiva do bastão, espiras e saturação.', 'Effective permeability of the rod, turns and saturation.']]),
    o('Bobina sem núcleo', 'Coil without a core', [['t_coil', 'Espiras e dimensões pela fórmula de Wheeler.', 'Turns and dimensions from Wheeler’s formula.']]),
    o('Transformador', 'Transformer', [['xfmr', 'De rede e flyback: espiras, fio e núcleo.', 'Mains and flyback: turns, wire and core.']]),
    o('Escolher um indutor pronto', 'Choose an off-the-shelf inductor', [['lchoice', 'Compara até seis pela perda, saturação e preço.', 'Compares up to six by loss, saturation and price.']]) ] },
  sig: { q: ['O que você precisa?', 'What do you need?'], o: [
    o('Projetar um filtro', 'Design a filter', [['filters', 'Passa-baixa, passa-alta e passa-banda, ativos e LC, de várias ordens.', 'Low-pass, high-pass and band-pass, active and LC, several orders.'], ['t_filt', 'Se um RC, RL ou LC simples resolve.', 'If a simple RC, RL or LC is enough.']]),
    o('Passar um filtro para um microcontrolador', 'Move a filter to a microcontroller', [['discr', 'Converte H(s) em H(z) e nos coeficientes do programa.', 'Turns H(s) into H(z) and the code coefficients.']]),
    o('Ver a resposta de uma função de transferência', 'See the response of a transfer function', [['laplace', 'Bode, degrau, polos e zeros.', 'Bode, step, poles and zeros.']]),
    o('Saber o ruído de um sistema', 'Find the noise of a system', [['noise', 'Figura de ruído, cascata de estágios e SNR.', 'Noise figure, cascaded stages and SNR.']]),
    o('Saber o erro de um conversor A/D', 'Find the error of an ADC', [['quant', 'Erro de quantização, com desenho amostra por amostra.', 'Quantization error, drawn sample by sample.'], ['t_adc', 'Só o valor do LSB e o código.', 'Just the LSB value and the code.']]) ] },
  thm: { q: ['O que vai dimensionar?', 'What are you sizing?'], o: [
    o('Dissipador de calor', 'Heatsink', [['heatsink', 'Resistência térmica pela geometria e pela medida.', 'Thermal resistance from geometry and from a test.']]),
    o('Trilha de placa', 'PCB trace', [['pcb', 'Resistência, queda de tensão e aquecimento.', 'Resistance, voltage drop and heating.'], ['t_trace', 'Largura mínima para uma corrente (IPC-2221).', 'Minimum width for a current (IPC-2221).'], ['t_micro', 'Trilha com impedância controlada.', 'Controlled-impedance trace.']]),
    o('Fio de instalação elétrica', 'Building wiring', [['nbr5410', 'Seção e queda de tensão pela NBR 5410.', 'Cross-section and voltage drop to NBR 5410.']]),
    o('Cabo em baixa tensão', 'Low-voltage cable', [['t_vdrop', 'Queda de tensão pela bitola e pelo comprimento.', 'Voltage drop from gauge and length.'], ['t_awg', 'Conversão entre AWG e mm².', 'Conversion between AWG and mm².']]) ] },
  cod: { q: ['O que você tem em mãos?', 'What do you have at hand?'], o: [
    o('Resistor', 'Resistor', [['t_rcolor', 'Faixas de cores.', 'Colour bands.'], ['t_smd', 'Código impresso no SMD.', 'Code printed on an SMD part.']]),
    o('Capacitor', 'Capacitor', [['t_ccode', 'Códigos como 104 e 2A473J.', 'Codes such as 104 and 2A473J.']]),
    o('Indutor', 'Inductor', [['t_lcolor', 'Faixas de cores.', 'Colour bands.']]),
    o('Um valor para converter', 'A value to convert', [['t_unit', 'Unidades em geral.', 'General units.'], ['t_db', 'Decibéis, dBm e dBV.', 'Decibels, dBm and dBV.'], ['t_rms', 'RMS, pico e média.', 'RMS, peak and average.'], ['t_freq', 'Frequência, período e comprimento de onda.', 'Frequency, period and wavelength.']]) ] },
};
// route: #/guia/<node> or #/guia/<node>/<option> (answers)
function render(view, h, a) {
  const L = a.lang === 'pt' ? 0 : 1, x = s => a.esc(s[L]), key = N[h[0] || ''] ? h[0] || '' : '', n = N[key], op = h[1] !== undefined ? n.o[+h[1]] : null;
  a.setBar(a.T('guide'), '', true, []);
  if (op && op.r) {
    const rs = op.r.filter(([id]) => a.itemOf(id));
    view.innerHTML = `<div class="guide"><h2>${x(op.t)}</h2>${rs.map(([id, pt, en]) => a.rowCard(a.itemOf(id), [pt, en][L])).join('')}</div>`;
    a.bindTiles(view); return;
  }
  view.innerHTML = `<div class="guide"><h2>${x(n.q)}</h2>${n.o.map((p, i) => `<button class="gopt" data-i="${i}"><span><b>${x(p.t)}</b>${p.h ? `<small>${x(p.h)}</small>` : ''}</span><i>›</i></button>`).join('')}</div>`;
  view.querySelectorAll('.gopt').forEach(b => b.onclick = () => { const p = n.o[+b.dataset.i]; a.go(p.go ? '#/guia/' + p.go : `#/guia/${key || '_'}/${b.dataset.i}`); });
}
return { render, N };
})();
