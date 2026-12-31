/* parts.js — catálogo de componentes: transistores, diodos, amplificadores operacionais, núcleos… para preencher os campos de entrada.
   Valores típicos de folha de dados e de modelos SPICE públicos; os limites e a tolerância são sempre os da folha de dados do fabricante. */
'use strict';
window.PARTS = (function () {
let A = null;
const TX = {
  pt: { cat: 'Catálogo', pick: 'Escolher do catálogo', find: 'Buscar pelo nome', none: 'Nada encontrado com esse nome.', typ: 'Valores típicos. Confira a folha de dados do fabricante antes de fechar o projeto.',
    limits: 'Os limites de tensão, corrente e potência são os máximos do componente.', sim: s => s + ' ou similar', set: s => s + ' escolhido', undo: 'Desfazer', back: 'Valores anteriores de volta', open: s => 'Abrir o catálogo: ' + s, cur: 'em uso', own: 'Valores digitados', mine: s => s + ' foi para a aba Principal' },
  en: { cat: 'Catalog', pick: 'Choose from the catalog', find: 'Search by name', none: 'Nothing found with that name.', typ: 'Typical values. Check the manufacturer’s datasheet before closing the design.',
    limits: 'Voltage, current and power limits are the maximum ratings of the part.', sim: s => s + ' or similar', set: s => s + ' chosen', undo: 'Undo', back: 'Previous values restored', open: s => 'Open the catalog: ' + s, cur: 'in use', own: 'Typed values', mine: s => s + ' went to the Main tab' },
};
const t = k => TX[A.lang][k], L = a => Array.isArray(a) ? a[A.lang === 'pt' ? 0 : 1] : a;
const MUL = { f: 1e-15, p: 1e-12, n: 1e-9, u: 1e-6, m: 1e-3, k: 1e3, M: 1e6, G: 1e9 };
const num = s => { s = s.trim(); if (!s) return null; const m = s.match(/^(-?[\d.]+(?:e-?\d+)?)([fpnumkMG]?)$/); if (!m) throw new Error('parts: ' + s); return m[2] ? +(m[1] * MUL[m[2]]).toPrecision(12) : +m[1]; };

/* one table per kind. ks: keys of the numeric columns; cols: what the list shows beside the name [label, key, unit]; sub: small line; one = same value for every part
   rows: "name|v|v|…|note pt|note en"; "# pt|en" opens a group */
const PD = ['P_{máx}', 'P_{max}'], VC = ['V_{CE} máx.', 'V_{CE} max'], IC = ['I_C máx.', 'I_C max'], VD = ['V_{DS} máx.', 'V_{DS} max'], ID = ['I_D máx.', 'I_D max'];
const BJT = { ks: 'Is beta VA sat Cob fT V I P', cols: [['β', 'beta', ''], [VC, 'V', 'V'], [IC, 'I', 'A'], [PD, 'P', 'W']], sub: [['f_T', 'fT', 'Hz'], ['V_A', 'VA', 'V']], one: { n: 1 }, fix: { T: 27 } };
const DAR = { ks: 'Is b1 b2 VA sat Cob fT V I P', cols: [['β_1·β_2', p => p.b1 * p.b2, ''], [VC, 'V', 'V'], [IC, 'I', 'A'], [PD, 'P', 'W']], sub: [['β_1', 'b1', ''], ['β_2', 'b2', ''], ['f_T', 'fT', 'Hz']], one: { n: 1 }, fix: { T: 27 } };
const KIND = {
npn: { ...BJT, t: ['Transistor', 'Transistor'], rows: `
# NPN de uso geral|General-purpose NPN
BC547B|1.8e-14|290|80|.2|3.5p|300M|45|.1|.5|TO-92|TO-92
BC547C|4.68e-14|460|52.6|.2|3.5p|300M|45|.1|.5|TO-92, β alto|TO-92, high β
BC548B|1.8e-14|290|80|.2|3.5p|300M|30|.1|.5|TO-92|TO-92
2N3904|6.73e-15|150|74|.2|4p|300M|40|.2|.625|TO-92|TO-92
2N2222A|1.43e-14|180|74|.3|8p|300M|40|.6|.625|TO-92|TO-92
2N4401|2.6e-14|200|90.7|.2|6.5p|250M|40|.6|.625|TO-92|TO-92
BC337-25|4.13e-14|240|145|.2|8p|200M|45|.8|.625|TO-92|TO-92
BC337-40|4.13e-14|350|145|.2|8p|200M|45|.8|.625|TO-92, β alto|TO-92, high β
# NPN de baixo ruído|Low-noise NPN
BC549C|4.68e-14|500|52.6|.2|2.5p|250M|30|.1|.5|TO-92|TO-92
BC550C|4.68e-14|500|52.6|.2|2.5p|250M|45|.1|.5|TO-92|TO-92
2N5210|5.9e-15|350|62.4|.2|4p|30M|50|.05|.625|TO-92|TO-92
# NPN SMD|SMD NPN
BC847B|1.82e-14|290|82|.2|3.5p|300M|45|.1|.25|SOT-23|SOT-23
MMBT3904|6.73e-15|150|74|.2|4p|300M|40|.2|.35|SOT-23|SOT-23
# NPN de tensão alta|High-voltage NPN
2N5550|2.5e-15|100|100|.15|6p|100M|140|.6|.625|TO-92|TO-92
2N5551|2.5e-15|150|100|.15|6p|100M|160|.6|.625|TO-92|TO-92
2N3019|1.4e-14|150|100|.2|12p|100M|80|1|.8|TO-39|TO-39
# NPN de média e alta potência (P sem dissipador)|Medium and high-power NPN (P without heatsink)
BD135|2.4e-13|100|98.5|.2|15p|190M|45|1.5|1.25|TO-126|TO-126
BD139|2.4e-13|100|98.5|.2|15p|190M|80|1.5|1.25|TO-126|TO-126
TIP31C|4.7e-13|50|100|.3|100p|3M|100|3|2|TO-220|TO-220
TIP41C|8e-13|60|100|.3|100p|3M|100|6|2|TO-220|TO-220
D44H11|1.7e-12|100|100|.2|130p|50M|80|10|2|TO-220|TO-220
FZT849|5.86e-13|230|90|.05|75p|100M|30|7|3|SOT-223|SOT-223
2N3055|5e-12|70|100|.3|300p|2.5M|60|15||TO-3, só com dissipador|TO-3, heatsink required` },
pnp: { ...BJT, t: ['Transistor PNP', 'PNP transistor'], rows: `
# PNP: inverta as polaridades|PNP: reverse the polarities
BC557B|3.83e-14|290|60|.2|4.5p|200M|45|.1|.5|TO-92|TO-92
BC557C|3.83e-14|500|35|.2|4.5p|200M|45|.1|.5|TO-92, β alto|TO-92, high β
BC560C|3.83e-14|500|35|.2|3p|250M|45|.1|.5|TO-92, baixo ruído|TO-92, low noise
BC857B|3.83e-14|290|60|.2|4.5p|200M|45|.1|.25|SOT-23|SOT-23
2N3906|1e-14|180|100|.25|4.5p|250M|40|.2|.625|TO-92|TO-92
2N4403|6.5e-16|180|115|.2|8.5p|200M|40|.6|.625|TO-92|TO-92
2N2907A|1e-14|200|120|.3|8p|200M|60|.6|.4|TO-18|TO-18
BC327-25|1.08e-13|240|31|.3|10p|100M|45|.8|.625|TO-92|TO-92
BC327-40|2.08e-13|380|29|.3|10p|100M|45|.8|.625|TO-92, β alto|TO-92, high β
2N5401|2.15e-14|120|100|.2|6p|100M|150|.6|.625|TO-92|TO-92
BD140|2.4e-13|100|100|.25|15p|160M|80|1.5|1.25|TO-126|TO-126
TIP32C|4.7e-13|50|100|.3|100p|3M|100|3|2|TO-220|TO-220
TIP42C|8e-13|60|100|.3|100p|3M|100|6|2|TO-220|TO-220
D45H11|1.7e-12|100|100|.2|230p|40M|80|10|2|TO-220|TO-220` },
npnm: { ...BJT, t: ['Transistor', 'Transistor'], rows: `
# NPN casados no mesmo encapsulamento|Matched NPN in one package
BCM847BS|1.8e-14|290|80|.2|3.5p|300M|45|.1|.3|SOT-363, par casado|SOT-363, matched pair
THAT300||100|35||3p|350M|36|.03||DIP/SO-14, 4 transistores|DIP/SO-14, 4 transistors` },
pnpm: { ...BJT, t: ['Transistor PNP', 'PNP transistor'], rows: `
# PNP casados no mesmo encapsulamento|Matched PNP in one package
BCM857BS|3.83e-14|290|60|.2|4.5p|200M|45|.1|.3|SOT-363, par casado|SOT-363, matched pair
THAT320||75|25||3p|325M|36|.03||DIP/SO-14, 4 transistores|DIP/SO-14, 4 transistors` },
dar: { ...DAR, t: ['Par Darlington', 'Darlington pair'], rows: `
# Pares montados com dois transistores|Pairs made of two transistors
2×BC547B|1.8e-14|290|290|80|.9|3.5p|300M|45|.1|.5||
2×2N3904|6.73e-15|150|150|74|.9|4p|300M|40|.2|.625||
2×2N5551|2.5e-15|150|150|100|.9|6p|100M|160|.6|.625|tensão alta|high voltage
2N3904+BD139|2.4e-14|150|100|80|.9|15p|190M|40|1.5|1.25||
BC547B+BD139|2.4e-14|290|100|80|.9|15p|190M|45|1.5|1.25||
BC547B+TIP31C|5e-14|290|50|80|1|100p|3M|45|3|2||
# Darlington pronto|Ready-made Darlington
MPSA14|5e-14|150|150|80|.9|8p|125M|30|.5|.625|TO-92|TO-92
BC517|5e-14|175|175|80|.9|8p|220M|30|.5|.625|TO-92|TO-92` },
szk: { ...DAR, t: ['Par Sziklai', 'Sziklai pair'], rows: `
# Pares NPN + PNP|NPN + PNP pairs
2N3904+2N3906|6.73e-15|150|150|50|.9|4.5p|250M|40|.2|.625||
BC547B+BC557B|1.8e-14|290|290|60|.9|4p|200M|45|.1|.5||
2N5551+2N5401|2.5e-15|150|120|100|.9|6p|100M|150|.6|.625|tensão alta|high voltage
2N3904+BD140|2.4e-14|150|100|60|.9|15p|160M|40|1.5|1.25||
BC547B+BD140|2.4e-14|290|100|60|.9|15p|160M|45|1.5|1.25||
2N3904+TIP32C|5e-14|150|50|60|1|100p|3M|40|3|2||` },
mos: { t: ['MOSFET', 'MOSFET'], ks: 'KP Vth lam TC Crss Ciss V I P', cols: [['V_{th}', 'Vth', 'V'], [VD, 'V', 'V'], [ID, 'I', 'A'], [PD, 'P', 'W']], sub: [['K', 'KP', 'A/V²'], ['C_{iss}', 'Ciss', 'F']], one: { WL: 1 }, fix: { T: 27 }, rows: `
# Sinal e baixa corrente|Signal and low current
2N7000|.2|2.1|.01|-.003|4p|20p|60|.2|.4|TO-92|TO-92
BS170|.25|2.1|.01|-.003|7p|24p|60|.5|.83|TO-92|TO-92
2N7002|.17|1.6|.01|-.003|4p|20p|60|.115|.2|SOT-23|SOT-23
BSS138|.57|1.3|.01|-.003|6p|27p|50|.22|.36|SOT-23|SOT-23
BSS123|1|1.6|.01|-.003|6p|25p|100|.17|.36|SOT-23|SOT-23
# Potência (P sem dissipador)|Power (P without heatsink)
IRF510|1.5|3.5|.005|-.005|15p|180p|100|5.6|2|TO-220|TO-220
IRF530|5|3.5|.01|-.005|60p|670p|100|14|2|TO-220|TO-220
IRF540N|14|3|.005|-.006|40p|1.96n|100|33|2|TO-220|TO-220
IRF640|6|4|.003|-.006|130p|1.3n|200|18|2|TO-220|TO-220
IRFP240|6|4|.003|-.006|130p|1.3n|200|20|3|TO-247|TO-247` },
mosm: { t: ['MOSFET', 'MOSFET'], ks: 'KP Vth lam V I', cols: [['V_{th}', 'Vth', 'V'], ['K', 'KP', 'A/V²'], [VD, 'V', 'V'], [ID, 'I', 'A']], sub: [['λ', 'lam', 'V⁻¹']], rows: `
# Casados no mesmo encapsulamento|Matched in one package
ALD1106|.52m|.7|.04|10.6|.01|4 transistores|4 transistors
# Avulsos: escolha unidades com V_th próximo|Single parts: pick units with close V_th
2N7000|.2|2.1|.01|60|.2|TO-92|TO-92
BS170|.25|2.1|.01|60|.5|TO-92|TO-92
2N7002|.17|1.6|.01|60|.115|SOT-23|SOT-23
BSS138|.57|1.3|.01|50|.22|SOT-23|SOT-23
IRF510|1.5|3.5|.005|100|5.6|TO-220|TO-220
IRF540N|14|3|.005|100|33|TO-220|TO-220` },
mosvg: { t: ['MOSFET em série', 'Series MOSFET'], ks: 'Vgs Vds V I P', cols: [['V_{GS} a 0,1 A', 'V_{GS} at 0.1 A'], [VD], [ID], [PD]].map((c, i) => [c.length > 1 ? c : c[0], ['Vgs', 'V', 'I', 'P'][i], ['V', 'V', 'A', 'W'][i]]), sub: [], rows: `
# V_GS estimado para cerca de 0,1 A|V_GS estimated at about 0.1 A
2N7000|3.1|1|60|.2|.4|TO-92|TO-92
BS170|3|.9|60|.5|.83|TO-92|TO-92
BSS138|1.9|.6|50|.22|.36|SOT-23|SOT-23
IRF510|3.9|.5|100|5.6|2|TO-220|TO-220
IRF540N|3.1|.3|100|33|2|TO-220|TO-220
IRLZ44N|1.7|.3|55|47|2|TO-220, nível lógico|TO-220, logic level` },
jfet: { t: ['JFET', 'JFET'], ks: 'Idss Vp lam TC Crss Ciss V Im IM Pm PM', cols: [['I_{DSS}', 'Idss', 'A'], ['V_P', 'Vp', 'V'], [VD, 'V', 'V'], ['C_{iss}', 'Ciss', 'F']], sub: [], one: { fwd: null }, fix: { T: 27 }, rows: `
# Corrente baixa|Low current
J201|.6m|-.8|.008|-.002|1p|4p|40|.2|1|.3|1.5|TO-92|TO-92
2N5457|3m|-1.8|.008|-.002|1.5p|4.5p|25|1|5|.5|6|TO-92|TO-92
2N5484|3m|-1.5|.008|-.002|1p|5p|25|1|5|.3|3|TO-92, RF|TO-92, RF
BF245A|4m|-1.5|.008|-.002|1.1p|4p|30|2|6.5|.4|2.2|TO-92|TO-92
# Corrente média|Medium current
2N5458|6m|-3.5|.008|-.002|1.5p|4.5p|25|2|9|1|7|TO-92|TO-92
2N5485|7m|-2.2|.008|-.002|1p|5p|25|4|10|.5|4|TO-92, RF|TO-92, RF
MPF102|8m|-2.8|.008|-.002|1.6p|4.5p|25|2|20|.5|8|TO-92|TO-92
BF245B|9m|-2.8|.008|-.002|1.1p|4p|30|6|15|1.6|3.8|TO-92|TO-92
2SK170BL|9m|-.6|.008|-.002|6p|30p|40|6|12|.2|1.5|TO-92, baixo ruído|TO-92, low noise
2N5459|9m|-4.5|.008|-.002|1.5p|4.5p|25|4|16|2|8|TO-92|TO-92
2N4416|10m|-3|.008|-.002|.8p|4p|30|5|15|2.5|6|TO-72, RF|TO-72, RF
2N3819|11m|-3|.008|-.002|2p|4p|25|2|20|.5|8|TO-92|TO-92
# Corrente alta|High current
2N5486|14m|-4|.008|-.002|1p|5p|25|8|20|2|6|TO-92, RF|TO-92, RF
BF245C|18m|-5|.008|-.002|1.1p|4p|30|12|25|3.2|7.5|TO-92|TO-92
J309|20m|-2|.01|-.002|2.5p|5p|25|12|30|1|4|TO-92, RF|TO-92, RF
J310|36m|-3.5|.01|-.002|2.5p|5p|25|24|60|2|6.5|TO-92, RF|TO-92, RF` },
opa: { t: ['Amplificador operacional', 'Op amp'], ks: 'GBW Cin en in Ib Vos drift Aol Iq', cols: [['GBW', 'GBW', 'Hz'], ['I_B', 'Ib', 'A'], ['V_{OS}', 'Vos', 'V'], ['e_n (nV/√Hz)', 'en', '']], sub: [['A_{OL}', 'Aol', 'dB'], [['consumo', 'supply'], 'Iq', 'A']], rows: `
# Entrada JFET ou CMOS (I_B muito baixa)|JFET or CMOS input (very low I_B)
LTC6268|500M|.55p|4.3|5.5|3f|.2m|4u|108|16.5m|para TIA|for TIAs
OPA380|90M|4.1p|5.8|10|3p|4u|.03u||7.5m|para TIA|for TIAs
OPA657|1.6G|5.2p|4.8|1.3|2p|.1m|2u|70|14m|estável com ganho ≥ 7|stable at gain ≥ 7
OPA656|230M|3.5p|7|1.3|2p|.1m|2u|65|14m||
ADA4817|410M|1.4p|4|2.5|2p|.4m|7u|65|19m||
AD8065|145M|6.6p|7|.6|2p|.4m|1u|113|6.4m||
OPA627|16M|15p|4.5|1.6|1p|40u|.4u|120|7m|precisão|precision
OPA140|11M|17p|5.1|.8|.5p|30u|.35u|126|1.8m|precisão|precision
OPA134|8M|7p|8|3|5p|.5m|2u|120|4m|áudio|audio
LF356|5M|3p|12|10|30p|3m|5u|106|5m||
TL072|3M|6p|18|10|65p|3m|18u|106|1.4m||
LMC6482|1.5M|3p|37|30|.02p|.11m|1u|130|.65m|trilho a trilho|rail-to-rail
MCP6002|1M|6p|28|.6|1p|1m|2u|112|.1m|trilho a trilho, até 6 V|rail-to-rail, up to 6 V
OPA333|.35M||55||70p|2u|.02u|130|17u|deriva quase zero|near-zero drift
# Entrada bipolar|Bipolar input
LM358|1M||40||20n|2m|7u|100|.35m|uso geral|general purpose
NE5532|10M||5||200n|.5m|5u|100|4m|áudio|audio
OP07|.6M||9.6||1.2n|30u|.3u|112|2.5m|precisão|precision
OPA2277|1M||8||.5n|10u|.1u|134|.79m|precisão|precision` },
pd: { t: ['Fotodiodo', 'Photodiode'], ks: 'R Id Cd', cols: [['R_λ', 'R', 'A/W'], [['I escuro', 'dark I'], 'Id', 'A'], ['C_D', 'Cd', 'F']], sub: [], rows: `
# Silício|Silicon
BPW34 (0 V)|.62|2n|70p|7,5 mm², sem tensão reversa|7.5 mm², no reverse bias
BPW34 (3 V)|.62|2n|25p|7,5 mm², 3 V reversos|7.5 mm², 3 V reverse
FDS100|.65|1n|24p|13 mm², 20 V reversos|13 mm², 20 V reverse
SFH203|.62|1n|11p|1 mm², rápido|1 mm², fast
S1223|.6|.1n|10p|6,6 mm², 20 V reversos|6.6 mm², 20 V reverse
S5971|.64|.07n|3p|1,1 mm², rápido|1.1 mm², fast
FDS010|.44|.3n|6p|0,8 mm², ultravioleta e visível|0.8 mm², UV and visible` },
ref: { t: ['Referência de tensão', 'Voltage reference'], ks: 'V TC rz Imin', cols: [[['Tensão', 'Voltage'], 'V', 'V'], [['Deriva (mV/°C)', 'Drift (mV/°C)'], 'TC', ''], ['r_z', 'rz', 'Ω'], ['I_{mín}', p => p.Imin / 1000, 'A']], sub: [], rows: `
# Referências integradas|Integrated references
LM4041-1.2|1.225|.12|.5|.06||
LM385-1.2|1.235|.025|1|.015||
TLV431|1.24|.05|.25|.1|ajustável até 6 V|adjustable up to 6 V
LM336-2.5|2.49|.03|.27|.4||
TL431|2.495|.05|.2|1|ajustável até 36 V|adjustable up to 36 V
LM385-2.5|2.5|.05|1|.02||
LM4040-2.5|2.5|.04|.3|.06||
# Diodos comuns|Ordinary diodes
2×1N4148|1.3|-4.2|10|2|dois diodos em série|two diodes in series
LED vermelho,Red LED|1.9|-1.9|10|1||
# Zener BZX79 (0,5 W)|BZX79 zener (0.5 W)
BZX79-3V3|3.3|-2.4|85|5||
BZX79-3V9|3.9|-2.5|85|5||
BZX79-4V7|4.7|-1.4|50|5||
BZX79-5V1|5.1|-.8|40|5||
BZX79-5V6|5.6|1.2|15|5|menor deriva|lowest drift
BZX79-6V2|6.2|2.3|6|5||
BZX79-6V8|6.8|3|6|5||
BZX79-7V5|7.5|4|6|5||
BZX79-8V2|8.2|4.6|6|5||
BZX79-9V1|9.1|5.5|6|5||
BZX79-10|10|6.4|8|5||
BZX79-12|12|8.4|10|5||` },
reg: { t: ['Regulador ajustável', 'Adjustable regulator'], ks: 'V Vm VM Iadj drop Imin line I', cols: [['V_{REF}', 'V', 'V'], [['I máx.', 'I max'], 'I', 'A'], ['dropout', 'drop', 'V'], ['I_{ADJ}', p => p.Iadj * 1e-6, 'A']], sub: [['I_{mín}', p => p.Imin / 1000, 'A']], rows: `
# Reguladores de três terminais|Three-terminal regulators
LM317|1.25|1.2|1.3|50|2|10|.0001|1.5||
LM317L|1.25|1.2|1.3|50|2|5|.0001|.1|TO-92|TO-92
LM350|1.25|1.2|1.3|50|2.5|10|.0001|3||
LM338|1.25|1.19|1.29|45|2.7|10|.0001|5||
LM1117|1.25|1.225|1.27|60|1.2|5|.00035|.8|queda baixa|low dropout
LT1086|1.25|1.225|1.27|55|1.3|10|.00015|1.5|queda baixa|low dropout
TL783|1.27|1.2|1.34|83|10|15|.0001|.7|até 125 V|up to 125 V` },
sw: { t: ['MOSFET', 'MOSFET'], ks: 'Rds Qg Qgd Qgs Co Vpl V I', cols: [[VD, 'V', 'V'], ['R_{DS(on)}', 'Rds', 'Ω'], ['Q_g', 'Qg', 'C'], [ID, 'I', 'A']], sub: [['Q_{gd}', 'Qgd', 'C'], [['platô', 'plateau'], 'Vpl', 'V']], one: { nm: 0 }, rows: `
# Até 60 V|Up to 60 V
IRF3205|8m|146n|54n|35n|780p|5|55|110|TO-220|TO-220
IRFZ44N|17.5m|63n|23n|14n|360p|5.5|55|49|TO-220|TO-220
IRLZ44N|22m|48n|25n|8.6n|400p|3.3|55|47|TO-220, nível lógico|TO-220, logic level
# 100 a 200 V|100 to 200 V
IPP041N12N3|4.1m|158n|37n|52n|1.8n|5.5|120|120|TO-220|TO-220
IRFB4110|4.5m|150n|43n|35n|820p|5|100|120|TO-220|TO-220
IRF540N|44m|71n|21n|11n|190p|5|100|33|TO-220|TO-220
IRF530|160m|26n|11n|5.5n|190p|5.5|100|14|TO-220|TO-220
IRFB4227|24m|70n|21n|23n|240p|6|200|65|TO-220|TO-220
IRF640|180m|70n|39n|13n|230p|5.5|200|18|TO-220|TO-220
# 400 a 650 V|400 to 650 V
IRF740|550m|63n|32n|9n|110p|5.5|400|10|TO-220|TO-220
IRF840|850m|63n|32n|9.3n|100p|5.5|500|8|TO-220|TO-220
IRFP460|270m|210n|110n|29n|290p|5.5|500|20|TO-247|TO-247
SPP20N60C3|190m|87n|33n|11n|83p|5.5|650|20.7|TO-220|TO-220
SPP11N60C3|380m|45n|22n|5.5n|45p|5.5|650|11|TO-220|TO-220` },
dio: { t: ['Diodo', 'Diode'], ks: 'Vf Qrr V I', cols: [[['V_R máx.', 'V_R max'], 'V', 'V'], ['I_F', 'I', 'A'], ['V_F', 'Vf', 'V'], ['Q_{rr}', 'Qrr', 'C']], sub: [], rows: `
# Schottky|Schottky
1N5819|.5|0|40|1|DO-41|DO-41
1N5822|.525|0|40|3|DO-201|DO-201
SS34|.5|0|40|3|SMD|SMD
MBR360|.65|0|60|3|DO-201|DO-201
MBR1045|.57|0|45|10|TO-220|TO-220
MBR20100|.75|0|100|20|TO-220, duplo|TO-220, dual
# Rápidos|Fast recovery
1N4148|.7|4n|100|.2|sinal|signal
UF4007|1.7|50n|1000|1|DO-41|DO-41
MUR460|1.05|100n|600|4|DO-201|DO-201
MUR860|1.2|100n|600|8|TO-220|TO-220
# Carbeto de silício (SiC)|Silicon carbide (SiC)
C3D04060|1.5|10n|600|4|TO-220|TO-220
C3D10060A|1.5|24n|600|10|TO-220|TO-220
# Retificador de rede (não use em alta frequência)|Mains rectifier (not for high frequency)
1N4007|.9||1000|1|DO-41|DO-41` },
pbjt: { t: ['Transistor de potência', 'Power transistor'], ks: 'beta I Rjc V', cols: [['β_{mín}', 'beta', ''], [IC, 'I', 'A'], [VC, 'V', 'V'], ['Rθ_{jc}', 'Rjc', '°C/W']], sub: [], rows: `
# NPN de potência|Power NPN
2N3055|20|15|1.52|60|TO-3|TO-3
TIP3055|20|15|1.39|60|TO-247|TO-247
MJE3055T|20|10|1.67|60|TO-220|TO-220
TIP35C|15|25|1|100|TO-247|TO-247
TIP41C|15|6|1.92|100|TO-220|TO-220
2SC5200|35|15|.83|230|TO-264, áudio|TO-264, audio
MJL4281A|80|15|.54|350|TO-264, áudio|TO-264, audio
MJL21194|25|16|.7|250|TO-264, áudio|TO-264, audio
MJ15003|25|20|.7|140|TO-3|TO-3
BD139|25|1.5|10|80|TO-126|TO-126` },
pmos: { t: ['MOSFET de potência', 'Power MOSFET'], ks: 'gfs Ig I Rlo Rhi Rjc V', cols: [['R_{DS(on)}', 'Rhi', 'Ω'], [ID, 'I', 'A'], [VD, 'V', 'V'], ['Rθ_{jc}', 'Rjc', '°C/W']], sub: [['g_{fs}', 'gfs', 'S']], rows: `
# Até 100 V|Up to 100 V
IRF3205|44|62|75|6.24m|8m|.75|55|TO-220|TO-220
IRFZ44N|19|25|35|13.65m|17.5m|1.5|55|TO-220|TO-220
IRFB4110|160|75|120|3.51m|4.5m|.4|100|TO-220|TO-220
IRF540N|21|16|23|34.3m|44m|1.15|100|TO-220|TO-220
IRF530|5.1|8.4|10|.125|.16|1.7|100|TO-220|TO-220
# 200 V ou mais|200 V and above
IRFP240|6.9|12|12|.14|.18|.83|200|TO-247|TO-247
IRF640|6.7|11|11|.14|.18|1|200|TO-220|TO-220
IRFP250|12|18|19|66.3m|85m|.65|200|TO-247|TO-247
IRFP460|13|12|13|.21|.27|.45|500|TO-247|TO-247` },
pass: { t: ['Transistor de passagem', 'Pass transistor'], ks: 'beta I P Rjc V', cols: [['β', 'beta', ''], [IC, 'I', 'A'], [['P (25 °C)', 'P (25 °C)'], 'P', 'W'], ['Rθ_{jc}', 'Rjc', '°C/W']], sub: [[VC, 'V', 'V']], rows: `
# NPN de potência|Power NPN
BD139|100|1.5|12.5|10|80|TO-126|TO-126
TIP31C|50|3|40|3.125|100|TO-220|TO-220
TIP41C|60|6|65|1.92|100|TO-220|TO-220
D44H11|100|10|70|1.8|80|TO-220|TO-220
MJE3055T|40|10|75|1.67|60|TO-220|TO-220
2N3055|70|15|115|1.52|60|TO-3|TO-3` },
pnpv: { t: ['Transistor PNP', 'PNP transistor'], ks: 'sat Veb V I P', cols: [['V_{CE,sat}', 'sat', 'V'], [VC, 'V', 'V'], [IC, 'I', 'A'], [PD, 'P', 'W']], sub: [], rows: `
# PNP|PNP
2N3906|.25|.65|40|.2|.625|TO-92|TO-92
2N4403|.2|.7|40|.6|.625|TO-92|TO-92
2N2907A|.3|.7|60|.6|.4|TO-18|TO-18
BC327-25|.3|.7|45|.8|.625|TO-92|TO-92
2N5401|.2|.7|150|.6|.625|TO-92|TO-92
BD140|.25|.7|80|1.5|1.25|TO-126|TO-126
TIP32C|.3|.75|100|3|2|TO-220|TO-220
D45H11|.2|.75|80|10|2|TO-220|TO-220` },
shunt: { t: ['Referência ajustável', 'Adjustable reference'], ks: 'V Vka Vmax I', cols: [['V_{REF}', 'V', 'V'], [['V_{KA} mín.', 'V_{KA} min'], 'Vka', 'V'], [['V_{KA} máx.', 'V_{KA} max'], 'Vmax', 'V'], [['I máx.', 'I max'], 'I', 'A']], sub: [], rows: `
# Referências paralelas|Shunt references
TL431|2.495|2.5|36|.1||
TLV431|1.24|1.24|6|.015||
TLVH431|1.24|1.24|18|.08||` },
al: { t: ['Material do dissipador', 'Heatsink material'], ks: 'k c', cols: [[['Condut. térmica', 'Thermal cond.'], 'k', 'W/m·K'], [['Calor específico', 'Specific heat'], 'c', 'J/kg·K']], sub: [], rows: `
# Ligas e metais|Alloys and metals
Alumínio 6063,Aluminium 6063|205|900|perfis extrudados|extruded profiles
Alumínio 6061,Aluminium 6061|167|896|peças usinadas|machined parts
Alumínio 1050,Aluminium 1050|229|900|chapas|sheet
Cobre,Copper|391|385||` },
eps: { t: ['Acabamento da superfície', 'Surface finish'], ks: 'e', cols: [[['Emissividade', 'Emissivity'], 'e', '']], sub: [], rows: `
# Acabamentos|Finishes
Tinta preta fosca,Matt black paint|.95||
Alumínio anodizado,Anodized aluminium|.85||
Alumínio oxidado,Oxidized aluminium|.2||
Alumínio natural,Bare aluminium|.05||
Alumínio polido,Polished aluminium|.04||` },
pkg: { t: ['Encapsulamento', 'Package'], ks: 'jc cs', cols: [['Rθ_{jc}', 'jc', '°C/W'], ['Rθ_{cs}', 'cs', '°C/W']], sub: [], rows: `
# Com pasta térmica; confira o R_{θjc} do seu componente|With thermal grease; check the R_{θjc} of your part
TO-126|10|1|BD139 e similares|BD139 and similar
TO-220|1.5|.5|transistores de potência|power transistors
TO-220 (LM7805)|5|.5|reguladores 78xx|78xx regulators
TO-247|.6|.25||
TO-3|1.5|.2|2N3055 e similares|2N3055 and similar` },
fer: { t: ['Ferrite do bastão', 'Rod ferrite'], ks: 'mu B', cols: [['µ_i', 'mu', ''], ['B_{sat}', 'B', 'T']], sub: [], rows: `
# Manganês-zinco|Manganese-zinc
3B1|900|.4|Ferroxcube, até 1 MHz|Ferroxcube, up to 1 MHz
Fair-Rite 33|600|.31|até 1 MHz|up to 1 MHz
Fair-Rite 77|2000|.49|até 1 MHz|up to 1 MHz
# Níquel-zinco|Nickel-zinc
4B1|250|.35|Ferroxcube, até 5 MHz|Ferroxcube, up to 5 MHz
Fair-Rite 43|800|.29|supressão de ruído|noise suppression
Fair-Rite 61|125|.235|até 25 MHz|up to 25 MHz` },
};

/* where each part goes: [kinds, sheet, "key row.col[*scale] …", options]. The first cell is where the button shows.
   v: the variant of the calculator it belongs to; g: the Guia/Guide tab also has a choice of transistor */
const amp = (kinds, m) => [[kinds, 2, m, { g: 1 }]];
const Q = ['npn', 'pnp'], QM = ['npn', 'npnm', 'pnp', 'pnpm'];
const MAP = {
  ce: amp(Q, 'beta 5.2 sat 7.2 VA 13.2 n 14.2 T 16.2 Is 17.2 Cob 62.8 fT 63.8'),
  ceb: amp(Q, 'beta 5.2 sat 8.2 VA 14.2 n 15.2 T 17.2 Is 18.2 Cob 62.8 fT 63.8'),
  cb: amp(Q, 'beta 5.2 sat 7.2 VA 14.2 n 15.2 T 17.2 Is 18.2 Cob 62.8 fT 63.8'),
  cc: amp(Q, 'beta 5.2 sat 7.2 VA 13.2 n 14.2 T 16.2 Is 17.2 Cob 62.8 fT 63.8'),
  casc: amp(Q, 'beta 5.2 sat 8.2 VA 14.2 n 15.2 T 17.2 Is 18.2 Cob 64.8 fT 65.8'),
  dce: amp(['dar'], 'b1 5.2 b2 6.2 sat 9.2 VA 15.2 n 16.2 T 18.2 Is 19.2 Cob 62.8 fT 63.8'),
  dceb: amp(['dar'], 'b1 5.2 b2 6.2 sat 10.2 VA 16.2 n 17.2 T 19.2 Is 20.2 Cob 62.8 fT 63.8'),
  dcc: amp(['dar'], 'b1 5.2 b2 6.2 sat 9.2 VA 15.2 n 16.2 T 18.2 Is 19.2 Cob 62.8 fT 63.8'),
  szk: amp(['szk'], 'b1 5.2 b2 6.2 sat 9.2 VA 15.2 n 16.2 T 18.2 Is 19.2 Cob 62.8 fT 63.8'),
  cs: amp(['mos'], 'KP 6.2 WL 7.2 Vth 8.2 lam 9.2 TC 10.2 T 12.2 Crss 62.8 Ciss 63.8'),
  csb: amp(['mos'], 'KP 7.2 WL 8.2 Vth 9.2 lam 10.2 TC 11.2 T 13.2 Crss 62.8 Ciss 63.8'),
  cascm: amp(['mos'], 'KP 8.2 WL 9.2 Vth 10.2 lam 11.2 TC 12.2 T 14.2 Crss 62.8 Ciss 63.8'),
  jcs: amp(['jfet'], 'Idss 6.2 Vp 7.2 lam 9.2 TC 10.2 T 12.2 Crss 62.8 Ciss 63.8'),
  jcsb: amp(['jfet'], 'Idss 7.2 Vp 8.2 lam 10.2 TC 11.2 T 13.2 Crss 62.8 Ciss 63.8'),
  jcasc: amp(['jfet'], 'Idss 8.2 Vp 9.2 lam 11.2 TC 12.2 T 14.2 Crss 62.8 Ciss 63.8'),
  mirror: [
    [QM, 2, 'beta 6.3 VA 7.3 sat 10.3'], [['mosm'], 2, 'KP 43.3 lam 45.3 Vth 46.3'], [QM, 3, 'beta 7.3 VA 8.3 sat 9.3'],
    [QM, 4, 'beta 6.3 VA 7.3 sat 9.3', { t: ['Espelho com BJT', 'BJT mirror'] }], [['mosm'], 4, 'KP 6.7 lam 7.7 Vth 8.7', { t: ['Espelho com MOSFET', 'MOSFET mirror'] }],
    [QM, 5, 'beta 6.3 VA 7.3 sat 9.3', { t: ['Espelho com BJT', 'BJT mirror'] }], [['mosm'], 5, 'KP 6.7 lam 7.7 Vth 8.7', { t: ['Espelho com MOSFET', 'MOSFET mirror'] }]],
  isrc: [
    [['ref'], 1, 'V 7.3 TC 8.3 rz 9.3 Imin 10.3'], [['npn', 'pnp'], 1, 'beta 11.3 Is 12.3 n 13.3 VA 14.3 sat 16.3'],
    [Q, 2, 'beta 8.3 Is 10.3 n 11.3 VA 12.3 sat 14.3', { t: ['Q1 (passagem)', 'Q1 (pass)'] }], [Q, 2, 'beta 9.3', { t: ['Q2 (sensor)', 'Q2 (sense)'] }],
    [['ref'], 3, 'V 7.3'], [['opa'], 3, 'Vos 10.3*1e3 Ib 11.3*1e9 Aol 12.3 drift 15.3*1e6'], [['mosvg'], 3, 'Vgs 16.3 Vds 17.3'],
    [['reg'], 5, 'V 7.3 Vm 8.3 VM 9.3 Iadj 10.3 drop 11.3 Imin 12.3 line 13.3'],
    [['jfet'], 6, 'Idss 6.3*1e3 Vp 7.3*-1 Im 8.3 Pm 9.3 IM 10.3 PM 11.3 lam 12.3 V 13.3']],
  aload: [
    [['npn', 'npnm'], 1, 'beta 12.3 VA 13.3 Is 16.3 n 17.3 sat 18.3', { t: ['Q1 (NPN)', 'Q1 (NPN)'] }], [['pnp', 'pnpm'], 1, 'beta 14.3 VA 15.3', { t: ['Q2 (PNP)', 'Q2 (PNP)'] }],
    [['npn', 'npnm'], 2, 'beta 14.3 VA 15.3 Is 18.3 n 19.3 sat 20.3', { t: ['NPN', 'NPN'] }], [['pnp', 'pnpm'], 2, 'beta 16.3 VA 17.3', { t: ['PNP', 'PNP'] }],
    [Q, 3, 'beta 11.3 VA 13.3 Is 14.3 n 15.3 sat 16.3', { t: ['Q1 (seguidor)', 'Q1 (follower)'] }], [Q, 3, 'beta 12.3', { t: ['Q2 (fonte)', 'Q2 (source)'] }]],
  tia: [[['pd'], 2, 'R 6.3 Id 7.3 Cd 8.3'], [['opa'], 2, 'GBW 11.3 Cin 12.3 en 36.3 in 37.3 Ib 3:6.3 Vos 3:7.3 drift 3:8.3']],
  smpsopt: [[['sw'], 2, 'Rds 7.3 Qg 9.3 Qgd 10.3 Qgs 11.3 Co 12.3 Vpl 21.3', { t: ['MOSFET principal', 'Main MOSFET'] }], [['sw'], 2, 'Rds 15.3', { t: ['MOSFET de baixo', 'Lower MOSFET'] }], [['dio'], 2, 'Vf 25.3 Qrr 26.3'],
    [['sw'], 7, 'nm 6.4 Rds 7.4 Qg 8.4 Qgd 9.4 Qgs 10.4 Co 11.4', { t: ['Candidato B', 'Candidate B'] }], [['sw'], 7, 'nm 6.5 Rds 7.5 Qg 8.5 Qgd 9.5 Qgs 10.5 Co 11.5', { t: ['Candidato C', 'Candidate C'] }]],
  par: [[['pbjt'], 1, 'Rjc 13.2 beta 18.2 I 19.2', { v: 'A' }], [['pmos'], 1, 'Rjc 13.2 gfs 23.2 Ig 24.2 I 25.2 Rlo 26.2 Rhi 27.2', { v: 'B' }]],
  lm7805: [[['pass'], 2, 'beta 26.2 I 9:88.2 P 9:89.2 Rjc 10:74.2']],
  heatsink: [[['al'], 1, 'k 12.2 c 8:8.2'], [['eps'], 1, 'e 13.2'], [['pkg'], 1, 'jc 22.2 cs 23.2']],
  rod: [[['fer'], 1, 'mu 7.2 B 8.2']],
  xfmr: [[['dio'], 5, 'Vf 17.3'], [['LIB'], 4, 'Ae 18.3 Aw 19.3'], [['LIB'], 5, 'Ae 25.3 Aw 26.3 AL 27.3'], [['LIB'], 7, 'Ve 12.3']],
  ind: [[['LIB'], 4, 'Ae 34.3 Aw 35.3 AL 38.3', { r: [6, 14] }], [['LIB'], 5, 'AL 15.3 le 16.3 Ae 17.3 Aw 18.3', { r: [15, 19] }], [['LIB'], 6, 'Ae 19.3 Aw 20.3 AL 23.3'], [['LIB'], 9, 'Ae 13.3 Ve 20.3']],
  ldo: [[['opa'], 4, 'Aol 9.4 GBW 10.4 Iq 12.4']],
  magreg: [[['dio'], 1, 'Vf 15.2', { t: ['Diodo retificador', 'Rectifier diode'] }], [['dio'], 1, 'Vf 16.2', { t: ['Diodo de roda-livre', 'Freewheeling diode'] }], [['pnpv'], 1, 'sat 31.2 Veb 33.2'], [['shunt'], 1, 'V 34.2 Vka 35.2']],
  magaudio: [[['dio'], 1, 'Vf 18.2']],
};
MAP.cd = MAP.cg = MAP.cs; MAP.jcd = MAP.jcg = MAP.jcs;

/* component libraries of the workbook itself (read from its cells, so an edited library is the one shown) */
const LIBS = {
  xfmr: { s: 2, r: [6, 20], sub: [3, 4, 12], keys: { Ae: 5, Aw: 6, Ve: 8, le: 9, AL: 10 }, cols: [['A_e (cm²)', 5], ['A_w (cm²)', 6], ['A_L (nH)', 10], ['B_{sat} (T)', 11]] },
  ind: { s: 2, r: [6, 20], sub: [3, 4, 13], keys: { Ae: 6, Aw: 7, Ve: 9, le: 10, AL: 11 }, cols: [['A_e (cm²)', 6], ['A_w (cm²)', 7], ['A_L (nH)', 11], ['B_{sat} (T)', 12]] },
};
/* lists that choose a component: s/r/c of the choice; tb: [sheet, name column, first row, last row, columns, small line]; by: 'col' when each option is a column of the table */
const CORE = { tb: [9, 1, 6, 90, [['A_e (cm²)', 9], ['l_e (cm)', 8], ['W_a (cm²)', 10], ['Φ_{tot} (µWb)', 11]], [2, 4]], g: 3, t: ['Núcleo', 'Core'] };
const MATM = { tb: [10, 1, 6, 11, [['B_s (T)', 4], ['B_r (T)', 5], ['k (W/kg)', 11], ['T_{máx} (°C)', 17]], [3]], t: ['Material do núcleo', 'Core material'] };
const FE = [['N87 / 3C90', '2200', '0,39', '25–500'], ['N97', '2300', '0,41', '25–500'], ['3F3', '2000', '0,37', '100–500'], [/^(MnZn gen|Generic MnZn)/, '2000', '0,35', '25–300'], [/^(Ferro-pó|Iron powder)/, '75', '1,2', '< 100'], ['Kool Mu / Sendust', '26–125', '1,0', '< 300']];
const FEC = ['µ', 'B_{sat} (T)', 'f (kHz)'];
const SEL = {
  batt: [{ at: '1:5.2', t: ['Bateria', 'Battery'], g: 2, tb: [6, 1, 6, 44, [[['Tensão (V)', 'Voltage (V)'], 3], [['Capac. (mAh)', 'Capacity (mAh)'], 5], [['I máx. (mA)', 'I max (mA)'], 10], [['Autodesc. (%/mês)', 'Self-disch. (%/mo)'], 9]], []] }],
  magreg: [{ at: '1:22.2', ...MATM }, { at: '3:17.2', ...CORE }], magaudio: [{ at: '1:20.2', ...MATM }, { at: '3:16.2', ...CORE }],
  ldo: [{ at: '1:24.4', t: ['Elemento de passagem', 'Pass element'], by: 'col', tb: [10, 5, 3, 6, [[['Queda', 'Drop'], 6, 'V'], ['R', 7, 'Ω'], ['I_q', 8, 'A'], ['β', 9, '-']], []], parts: 1 },
    { at: '1:31.4', t: ['Dielétrico do capacitor', 'Capacitor dielectric'], by: 'col', tb: [10, 28, 3, 7, [[['com 30% de V_{nom}', 'at 30% of V_{nom}'], 32], [['com 50%', 'at 50%'], 34], [['com 80%', 'at 80%'], 37]], []], pct: 1 },
    { at: '4:4.4', t: ['Fonte de referência', 'Reference source'], tb: [10, 2, 64, 72, [[['Tensão (V)', 'Voltage (V)'], 3], [['I mín. (mA)', 'I min (mA)'], 4]], [5]] }],
  xfmr: [{ at: '6:33.3', t: ['Material do núcleo', 'Core material'], cols: FEC, sp: [['Ferrite MnZn', '2000', '0,39', '25–500'], ['Ferrite NiZn', '125–800', '0,3', '> 1000'], [/^(Ferro-pó|Iron powder)/, '75', '1,2', '< 100'], [/^Fe-Si/, '4000', '1,3', '0,05–0,4'], ['Sendust/Kool', '26–125', '1,0', '< 300']] }, { at: '7:9.3', t: ['Material do núcleo', 'Core material'], cols: FEC, sp: FE }],
  ind: [{ at: '5:23.3', t: ['Material do núcleo', 'Core material'], cols: FEC, sp: [['Kool Mu 60', '60', '1,0', '< 300'], ['MPP 60', '60', '0,75', '< 500'], ['High Flux 60', '60', '1,5', '< 200'], [/^(Ferro-pó|Iron powder)/, '75', '1,2', '< 100'], ['Sendust 26', '26', '1,0', '< 300']] },
    { at: '7:9.3', t: ['Material do núcleo', 'Core material'], cols: ['µ_i', 'B_{sat} (T)', 'f (MHz)'], sp: [['MnZn 5k', '5000', '0,39', '0,5–5'], ['MnZn 10k', '10000', '0,38', '0,15–2'], ['NiZn 1k', '1000', '0,3', '> 5'], [/^Nanocr/, '30000', '1,2', '< 0,5']] },
    { at: '9:18.3', t: ['Material do núcleo', 'Core material'], cols: FEC, sp: FE }],
};

const cache = {};
function kind(k) {
  if (cache[k]) return cache[k];
  const K = KIND[k], ks = K.ks.split(' '), out = []; let g = null;
  for (const ln of K.rows.trim().split('\n')) {
    if (ln[0] === '#') { g = ln.slice(1).trim().split('|'); continue; }
    const f = ln.split('|'), p = { g, K, k, name: f[0].includes(',') ? f[0].split(',') : f[0], note: [f[ks.length + 1] || '', f[ks.length + 2] || ''] };
    if (f.length !== ks.length + 3) throw new Error('parts ' + k + ': ' + f[0] + ' ' + f.length);
    ks.forEach((x, i) => { p[x] = num(f[i + 1]); });
    for (const x in K.one || {}) if (K.one[x] !== null) p[x] = K.one[x];
    out.push(p);
  }
  return cache[k] = out;
}
const cidAt = (B, s, w) => { const m = w.match(/^(?:(\d+):)?(\d+)\.(\d+)$/); return A.XL.cid(m[1] ? +m[1] : s, +m[2], +m[3]); };
// the pickers of a calculator, with the cells each one fills
function groups(B) {
  if (B._pg) return B._pg;
  return B._pg = (MAP[B.id] || []).map(([kinds, s, m, o], i) => {
    const w = m.split(' '), f = [];
    for (let j = 0; j < w.length; j += 2) { const [at, k] = w[j + 1].split('*'); f.push({ key: w[j], cid: cidAt(B, s, at), k: k ? +k : 1 }); }
    const lib = kinds[0] === 'LIB' ? LIBS[B.id] : null;
    return { i, kinds, s, f, lib, o: o || {}, at: f[0].cid, t: (o && o.t) || (lib ? ['Núcleo', 'Core'] : KIND[kinds[0]].t) };
  });
}
const shown = (B, g) => !g.o.v || g.o.v === A.varOf(B);
const groupOf = (B, cid) => groups(B).find(g => shown(B, g) && g.f.some(f => f.cid === cid));
const anchorsAt = (B, cid) => groups(B).filter(g => g.at === cid && shown(B, g));
function selOf(B, cid) {
  const o = (SEL[B.id] || []).find(x => cidAt(B, 0, x.at) === cid); if (o) return o;
  const gd = A.guideOf(B), g = groups(B).find(x => x.o.g);
  return g && gd && cid === A.XL.cid(gd.s, 6, 2) ? { guide: g, t: g.t } : null;
}
// the parts a picker offers
function partsOf(B, g) {
  if (!g.lib) return g.kinds.flatMap(kind);
  const l = g.lib, out = [], v = (r, c) => B.v(A.XL.cid(l.s, r, c)), [a, b] = g.o.r || l.r;
  for (let r = a; r <= b; r++) {
    const name = v(r, 2); if (typeof name !== 'string' || !name) continue;
    const p = { name, note: l.sub.map(c => v(r, c)).filter(x => x).join(' · '), lib: l, spec: l.cols.map(c => v(r, c[1])) };
    for (const k in l.keys) { const x = v(r, l.keys[k]); p[k] = typeof x === 'number' && isFinite(x) ? +x.toPrecision(12) : null; }
    // a core without the value the tab needs (a laminated one has no A_L) still fills the others
    if (g.f.some(f => p[f.key] != null)) out.push(p);
  }
  return out;
}
// V_{CE} and f_T with real subscripts
const en = x => A.lang === 'pt' ? String(x) : String(x).replace(/mín/g, 'min').replace(/máx/g, 'max');
const sub = x => A.esc(en(x)).replace(/_\{([^}]*)\}|_([A-Za-z0-9λ])/g, (m, a, b) => `<sub>${a || b}</sub>`), plain = x => en(x).replace(/_\{([^}]*)\}/g, ' $1').replace(/_/g, ' ');
const nameOf = p => L(p.name);
const val = (p, f) => f.key === 'nm' ? nameOf(p) : p[f.key] == null ? null : +(p[f.key] * f.k).toPrecision(12);
const same = (a, b) => a === b || typeof a === 'number' && typeof b === 'number' && Math.abs(a - b) <= 1e-6 * Math.max(Math.abs(a), Math.abs(b));
const LSK = (B, g) => 'part_' + B.key + '_' + g.i;
// which part the values on the fields belong to; several may share them (the ratings are not fields), so the last one chosen wins
function current(B, g) {
  const hit = partsOf(B, g).filter(p => { const f = g.f.filter(f => val(p, f) !== null && f.key !== 'nm'); return f.length && f.every(f => same(B.consts.get(f.cid), val(p, f))); });
  if (!hit.length) return null;
  const last = A.LS.get(LSK(B, g), null), p = hit.find(p => [].concat(p.name).includes(last));
  return { p: p || hit[0], sim: !p && hit.length > 1 };
}
function fmt(v, u) {
  if (v == null || v === '') return '—';
  if (typeof v !== 'number') return String(v);
  if (/^(A|V|W|F|C|Hz|Ω|V\/°C)$/.test(u) && v) {
    const e = Math.min(9, Math.max(-15, Math.floor(Math.log10(Math.abs(v)) / 3 + 1e-9) * 3)), P = { '-15': 'f', '-12': 'p', '-9': 'n', '-6': 'µ', '-3': 'm', 0: '', 3: 'k', 6: 'M', 9: 'G' };
    return dec(+(v / Math.pow(10, e)).toPrecision(3)) + ' ' + P[e] + u;
  }
  return dec(+v.toPrecision(3)) + (u ? ' ' + u : '');
}
const dec = x => { let s = String(x).replace('-', '−'); if (/^−?\d{5,}$/.test(s)) s = s.replace(/\B(?=(\d{3})+$)/g, A.lang === 'pt' ? '.' : ','); else if (A.lang === 'pt') s = s.replace('.', ','); return s; };
const specV = (p, c) => typeof c[1] === 'function' ? c[1](p) : p[c[1]];
const colsOf = p => p.lib ? p.lib.cols.map((c, i) => [L(c[0]), fmt(p.spec[i], '')]) : p.K.cols.map(c => [L(c[0]), fmt(specV(p, c), c[2])]);
const subOf = p => p.lib ? p.note : [L(p.note), ...p.K.sub.filter(c => specV(p, c) != null).map(c => L(c[0]) + ' ' + fmt(specV(p, c), c[2]))].filter(Boolean).join(' · ');

// ---------------------------------------------------------------- on the form
const ICO = 'M4 6h2v2H4zm4 0h12v2H8zM4 11h2v2H4zm4 0h12v2H8zM4 16h2v2H4zm4 0h12v2H8z';
function pickHtml(B, cid) {   // the row right above the first field of a part
  return anchorsAt(B, cid).map(g => `<button type="button" class="ppick" data-pg="${g.i}">${A.icon(ICO)}<span><small>${A.esc(L(g.t))}</small><b></b><em></em></span><i>›</i></button>`).join('');
}
function iconHtml(B, cid, any) {   // the small button beside each of its fields
  const g = groupOf(B, cid); if (!g || any && g.at !== cid) return '';
  return `<button type="button" class="pcat" data-pg="${g.i}" aria-label="${A.esc(t('open')(L(g.t)))}" title="${A.esc(t('open')(L(g.t)))}">${A.icon(ICO)}</button>`;
}
function wrapSel(B, cid, html) {   // a list of components opens the catalog instead of the phone's plain list
  const o = selOf(B, cid); if (!o) return html;
  return `<span class="catsel" role="button" tabindex="0" data-cs="${cid}" aria-label="${A.esc(t('open')(L(o.t)))}">${html.replace('<select', '<select tabindex="-1"')}</span>`;
}
function fill(B, root) {
  const done = {};
  root.querySelectorAll('.ppick').forEach(b => {
    const g = groups(B)[+b.dataset.pg], c = done[g.i] = done[g.i] || { v: current(B, g) }, p = c.v && c.v.p;
    b.querySelector('b').textContent = p ? c.v.sim ? t('sim')(nameOf(p)) : nameOf(p) : t('pick');
    b.querySelector('em').innerHTML = p ? colsOf(p).filter(x => x[1] !== '—').map(x => `<span>${sub(x[0])} ${A.esc(x[1])}</span>`).join('') : '';
  });
}
function bind(root) {
  root.querySelectorAll('[data-pg]').forEach(b => b.onclick = e => { e.preventDefault(); openGroup(groups(A.calc.B)[+b.dataset.pg]); });
  root.querySelectorAll('.catsel').forEach(b => {
    const go = () => openSel(+b.dataset.cs);
    b.onclick = go; b.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } };
  });
}
// ---------------------------------------------------------------- the list
const norm = s => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f\s\-]/g, '');
// secs: [{ h, cols, items: [{ name, sub, v: [text…], on, pick }] }]
function sheet(title, secs, note) {
  const n = secs.reduce((a, s) => a + s.items.length, 0); let i = 0; const all = secs.flatMap(s => s.items);
  const nc = Math.max(1, ...secs.map(s => s.cols.length)), head = s => s.cols.map(c => `<span>${sub(c)}</span>`).join('');
  let last = '';
  const body = secs.map(s => {
    const hd = head(s), hh = s.cols.length && hd !== last ? `<div class="pc-r pc-h"><b></b>${hd}</div>` : ''; if (s.cols.length) last = hd;
    return `<section>${hh}${s.h ? `<h5>${sub(s.h)}</h5>` : ''}${s.items.map(x => `<button type="button" class="pc-r${x.on ? ' on' : ''}" data-i="${i++}" data-q="${A.esc(norm(x.name))}"${x.on ? ' aria-current="true"' : ''}><b>${A.esc(x.name)}${x.on ? ' <i>✓</i>' : ''}</b>${x.v.map((v, j) => `<span aria-label="${A.esc(plain(s.cols[j]) + ' ' + v)}">${A.esc(v)}</span>`).join('')}${x.sub ? `<small>${sub(x.sub)}</small>` : ''}</button>`).join('')}</section>`;
  }).join('');
  A.openSheet(`<div class="pcw"><div class="sh-hd"><div><b>${A.esc(title)}</b><small>${A.esc(t('cat'))}</small></div></div>${n > 12 ? `<div class="pc-f"><input type="search" id="pcq" placeholder="${A.esc(t('find'))}" aria-label="${A.esc(t('find'))}" autocomplete="off"></div>` : ''}<div class="pcat-l" style="--nc:${nc}">${body}<p class="pc-0" hidden>${A.esc(t('none'))}</p><p class="pc-n">${A.esc(note)}</p></div></div>`, s => {
    s.querySelectorAll('.pc-r[data-i]').forEach(b => b.onclick = () => { const x = all[+b.dataset.i]; A.afterSheet(x.pick); });
    const q = s.querySelector('#pcq');
    if (q) q.oninput = () => {
      const w = norm(q.value); let k = 0;
      s.querySelectorAll('.pcat-l section').forEach(c => { let m = 0; c.querySelectorAll('.pc-r[data-i]').forEach(b => { b.hidden = !b.dataset.q.includes(w); if (!b.hidden) m++; }); const h = c.querySelector('h5'); if (h) h.hidden = !m; k += m; });
      s.querySelector('.pc-0').hidden = k > 0; s.querySelector('.pcat-l').scrollTop = 0;
    };
    const on = s.querySelector('.pc-r.on'); if (on) requestAnimationFrame(() => { const l = s.querySelector('.pcat-l'); l.scrollTop = Math.max(0, on.getBoundingClientRect().top - l.getBoundingClientRect().top - l.clientHeight / 2); }); s.scrollTop = 0;
  });
}
function secsOf(parts, on, pick) {
  const out = []; let g = null;
  for (const p of parts) {
    const h = p.lib ? '' : L(p.g), c = colsOf(p);
    if (!g || g.h !== h) out.push(g = { h, cols: c.map(x => x[0]), items: [] });
    g.items.push({ name: nameOf(p), sub: subOf(p), v: c.map(x => x[1]), on: p === on, pick: () => pick(p) });
  }
  return out;
}
const active = () => { const e = document.activeElement; if (e && e.blur && e !== document.body) e.blur(); };
// writes the values, keeps the old ones for "Desfazer/Undo"
function put(B, list, msg, after) {
  const old = list.map(([c]) => [c, B.consts.get(c) === undefined ? null : B.consts.get(c)]);
  A.put(B, list); if (after) after(1); A.refresh();
  A.NUM.notice(msg, t('undo'), () => { if (!A.calc || A.calc.B !== B) return; A.put(B, old); if (after) after(0); A.refresh(); A.toast(t('back')); });
}
function valuesOf(p, g) {
  const list = [];
  for (const f of g.f) { let v = val(p, f); if (v === null && p.K && p.K.fix && p.K.fix[f.key] != null) v = p.K.fix[f.key]; if (v !== null) list.push([f.cid, v]); }
  return list;
}
// on the amplifiers, the choice of the Guia/Guide tab follows the part when that tab is in use
function guideSel(B, p, force) {
  const gd = A.guideOf(B); if (!gd || !force && !A.guideUsed(B)) return [];
  const c = A.XL.cid(gd.s, 6, 2), o = optsAt(B, c); if (!o.length) return [];
  return [[c, o.includes(nameOf(p)) ? nameOf(p) : o[o.length - 1]]];
}
function optsAt(B, cid) { const s = Math.floor(cid / 1e7), r = Math.floor(cid % 1e7 / 1000), c = cid % 1000, d = (B.meta.sheets[s].dv || []).find(d => r >= d.r[0] && r <= d.r[2] && c >= d.r[1] && c <= d.r[3]); return A.dvOpts(B, d); }
function choose(B, g, p) {
  const k = LSK(B, g), was = A.LS.get(k, null);
  put(B, [...valuesOf(p, g), ...(g.o.g ? guideSel(B, p) : [])], t('set')(nameOf(p)), now => A.LS.set(k, now ? nameOf(p) : was));
}
function openGroup(g) {
  active(); const B = A.calc.B, c = current(B, g);
  sheet(L(g.t), secsOf(partsOf(B, g), c && c.p, p => choose(B, g, p)), t('typ'));
}
function openSel(cid) {
  active(); const B = A.calc.B, o = selOf(B, cid); if (!o) return;
  const s = Math.floor(cid / 1e7), r = Math.floor(cid % 1e7 / 1000), col = cid % 1000, cell = B.meta.sheets[s].cells.find(c => c[0] === r && c[1] === col), cur = B.consts.get(cid);
  const opts = optsAt(B, cid), set = v => put(B, [[cid, v]], t('set')(v)), secs = [], num = v => dec(+v.toPrecision(4));
  if (o.guide) {
    const g = o.guide, mine = opts[opts.length - 1], now = current(B, g), k = LSK(B, g);
    secs.push({ h: '', cols: [], items: [{ name: mine, sub: now ? nameOf(now.p) : t('own'), v: [], on: cur === mine && !now, pick: () => set(mine) }] });
    const ps = partsOf(B, g), on = cur === mine ? now && now.p : ps.find(p => nameOf(p) === cur);
    secs.push(...secsOf(ps, on, p => {
      if (opts.includes(nameOf(p))) return set(nameOf(p));
      const was = A.LS.get(k, null);   // not one of the tab's own list: its values go to the Principal/Main tab, which the "my transistor" choice reads
      put(B, [...valuesOf(p, g), ...guideSel(B, p, 1)], t('mine')(nameOf(p)), n => A.LS.set(k, n ? nameOf(p) : was));
    }));
    return sheet(L(o.t), secs, t('typ') + ' ' + t('limits'));
  }
  if (cell && cell[5] === 2) secs.push({ h: '', cols: [], items: [{ name: A.autoOpt(cur == null ? String(B.v(cid)) : ''), sub: '', v: [], on: cur == null || cur === '', pick: () => { put(B, [[cid, null]], A.autoOpt('')); } }] });
  const item = (n, sub, v) => ({ name: n, sub, v, on: n === cur, pick: () => set(n) });
  if (o.tb) {
    const [ts, a, r0, r1, cols, subs] = o.tb, at = (x, y) => B.v(A.XL.cid(ts, x, y)), show = (v, u) => u && typeof v === 'number' ? u === '-' ? v ? num(v) : '—' : fmt(v, u) : typeof v === 'number' ? o.pct ? num(v * 100) + ' %' : num(v) : v == null || v === '' ? '—' : String(v);
    let g = null;
    for (let i = r0; i <= r1; i++) {
      const n = o.by === 'col' ? at(a, i) : at(i, a); if (!opts.includes(String(n))) continue;
      const h = o.g ? String(at(i, o.g) || '') : '';
      if (!g || g.h !== h) secs.push(g = { h, cols: cols.map(c => L(c[0])), items: [] });
      g.items.push(item(String(n), subs.map(c => at(i, c)).filter(x => x).join(' · '), cols.map(c => show(o.by === 'col' ? at(c[1], i) : at(i, c[1]), c[2]))));
    }
    if (o.parts) secs.push(ldoParts(B, cid));
  } else {
    secs.push({ h: '', cols: o.cols, items: opts.map(n => { const w = o.sp.find(x => x[0] instanceof RegExp ? x[0].test(n) : n.startsWith(x[0])); return item(n, '', w ? w.slice(1).map(x => A.lang === 'pt' ? x : x.replace(/,/g, '.')) : o.cols.map(() => '—')); }) });
  }
  sheet(L(o.t), secs, t('typ'));
}
// ready-made regulators of the workbook's library: each fills its pass element and its absolute maximum input voltage
const LDO_ABS = { TPS7A20: 6.5, NCP163: 6, RT9080: 6.5, ADP151: 6.5, TPS7A85: 7, LT3045: 22, TPS7A47: 36, LM317: 40 };
function ldoParts(B, cid) {
  const at = (r, c) => B.v(A.XL.cid(10, r, c)), items = [], ab = A.XL.cid(1, 8, 4), opts = optsAt(B, cid);
  const pt = A.lang === 'pt', f = v => typeof v === 'number' ? dec(+v.toPrecision(3)) : v == null ? '—' : String(v);
  for (let r = 53; r <= 60; r++) {
    const n = at(r, 2), k = Object.keys(LDO_ABS).find(k => String(n).startsWith(k)); if (!k) continue;
    const tech = opts.includes(at(r, 3)) ? at(r, 3) : opts.find(o => String(at(r, 3)).startsWith(o)) || (k === 'LM317' ? opts[3] : k === 'LT3045' || k === 'TPS7A47' ? opts.find(o => o === 'PNP') : opts.find(o => o.startsWith(String(at(r, 3)).split(' ')[0]))); if (!tech) continue;
    items.push({ name: String(n), sub: tech + ' · V_{in} ' + at(r, 4) + ' V', v: [f(at(r, 6)), f(at(r, 7)), f(at(r, 9)), f(at(r, 10))], on: false, pick: () => put(B, [[cid, tech], [ab, LDO_ABS[k]]], t('set')(String(n))) });
  }
  return { h: pt ? 'Reguladores prontos (preenchem também a V_{in} máxima)' : 'Ready-made regulators (also fill the maximum V_{in})', cols: pt ? ['I (A)', 'Dropout (V)', 'Ruído (µV)', 'PSRR (dB)'] : ['I (A)', 'Dropout (V)', 'Noise (µV)', 'PSRR (dB)'], items };
}
// the button of the strip above the keyboard: which part does the focused field belong to?
function forInput(el) {
  const B = A && A.calc && A.calc.B, ref = B && el.dataset && el.dataset.k !== undefined && A.calc.refs[+el.dataset.k];
  const g = ref && ref.mode === 'in' && groupOf(B, ref.c.id); return g ? { label: t('cat'), open: () => openGroup(g) } : null;
}
return { init: d => { A = d; }, pickHtml, iconHtml, wrapSel, fill, bind, forInput, KIND, MAP, SEL, kind, groups, partsOf, valuesOf, optsAt, current, cidAt, selOf };
})();
