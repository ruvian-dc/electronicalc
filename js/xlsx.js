/* xlsx.js — grava uma pasta do Excel (.xlsx) no próprio aparelho, sem enviar nada para fora, e entrega o arquivo à pessoa. */
'use strict';
window.XLSXOUT = (function () {
const enc = new TextEncoder(), TBL = Uint32Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xEDB88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
const crc = (c, u) => { for (let i = 0; i < u.length; i++) c = TBL[(c ^ u[i]) & 255] ^ (c >>> 8); return c; };
const esc = s => String(s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const col = n => { let s = ''; for (n++; n; n = Math.floor((n - 1) / 26)) s = String.fromCharCode(65 + (n - 1) % 26) + s; return s; };
const pause = () => new Promise(r => setTimeout(r, 0)), HEAD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n', NS = 'http://schemas.openxmlformats.org/', T = 'application/vnd.openxmlformats-officedocument.spreadsheetml.';
// one file of the package, compressed when the device knows how (older ones store it as it is)
async function pack(name, chunks) {
  let c = 0xFFFFFFFF, size = 0, z = null, parts = [], out = null;
  if (window.CompressionStream) try { z = new CompressionStream('deflate-raw'); } catch (e) { z = null; }
  const w = z && z.writable.getWriter(); if (z) out = new Response(z.readable).blob();
  for await (const s of chunks) { const u = enc.encode(s); c = crc(c, u); size += u.length; if (w) await w.write(u); else parts.push(new Blob([u])); }
  if (w) await w.close(); const data = z ? await out : new Blob(parts);
  return { name: enc.encode(name), crc: (c ^ 0xFFFFFFFF) >>> 0, size, data, m: z ? 8 : 0 };
}
function zip(files) {
  const out = [], dir = []; let at = 0, dl = 0;
  for (const f of files) {
    const h = (sig, n, more) => { const b = new DataView(new ArrayBuffer(n)); b.setUint32(0, sig, true); let p = 4; if (more) { b.setUint16(p, 20, true); p += 2; } [20, 0x800, f.m, 0, 0x21].forEach(v => { b.setUint16(p, v, true); p += 2; }); [f.crc, f.data.size, f.size].forEach(v => { b.setUint32(p, v, true); p += 4; }); b.setUint16(p, f.name.length, true); return b; };
    const c = h(0x02014b50, 46, true); c.setUint32(42, at, true); dir.push(c, f.name); dl += 46 + f.name.length;
    out.push(h(0x04034b50, 30), f.name, f.data); at += 30 + f.name.length + f.data.size;
  }
  const e = new DataView(new ArrayBuffer(22)); e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, dl, true); e.setUint32(16, at, true);
  return new Blob([...out, ...dir, e], { type: T + 'sheet' });
}
// sheets: [{ name, head: rows on top that stay on the screen, widths: [..], n: rows, row(i) → values (or { v, s } with a style) }]
// styles: 1 heading, 2 title, 3 text that wraps, 4 bold
async function build(sheets, step) {
  const files = [], used = new Set(), total = sheets.reduce((a, s) => a + s.n, 0); let done = 0;
  const names = sheets.map(s => { const b = s.name.replace(/[\\/?*[\]:]/g, ' ').replace(/^'+|'+$/g, '').replace(/\s+/g, ' ').trim() || 'Dados'; let n = b.slice(0, 31).trim(), k = 2; while (used.has(n.toLowerCase())) { const x = ' ' + k++; n = b.slice(0, 31 - x.length).trim() + x; } used.add(n.toLowerCase()); return n; });
  const cell = (v, r, c, st) => { let s = st; if (v && typeof v === 'object') { s = v.s; v = v.v; } if (v === null || v === undefined || v === '') return ''; const a = `<c r="${col(c)}${r}"${s ? ` s="${s}"` : ''}`; return typeof v === 'number' ? (isFinite(v) ? `${a}><v>${v}</v></c>` : '') : `${a} t="inlineStr"><is><t xml:space="preserve">${esc(v).slice(0, 32000)}</t></is></c>`; };
  async function* body(s) {
    yield HEAD + `<worksheet xmlns="${NS}spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"${s.plain ? ' showGridLines="0"' : ''}>${s.head ? `<pane xSplit="1" ySplit="${s.head}" topLeftCell="B${s.head + 1}" activePane="bottomRight" state="frozen"/>` : ''}</sheetView></sheetViews><sheetFormatPr defaultRowHeight="15"/><cols>${s.widths.map((w, i) => `<col min="${i + 1}" max="${i === s.widths.length - 1 && !s.plain ? 16384 : i + 1}" width="${w}" customWidth="1"/>`).join('')}</cols><sheetData>`;
    let b = [], len = 0, t = performance.now();
    for (let i = 0; i < s.n; i++) {
      const x = `<row r="${i + 1}">${s.row(i).map((v, c) => cell(v, i + 1, c, i < (s.head || 0) ? 1 : 0)).join('')}</row>`; b.push(x); len += x.length; done++;
      if (len > 300000) { yield b.join(''); b = []; len = 0; }
      if (performance.now() - t > 40) { if (step && step(done / total) === false) throw new Error('stop'); await pause(); t = performance.now(); }
    }
    yield b.join('') + '</sheetData></worksheet>';
  }
  const add = async (n, s) => files.push(await pack(n, [HEAD + s]));
  await add('[Content_Types].xml', `<Types xmlns="${NS}package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="${T}sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="${T}styles+xml"/>${names.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="${T}worksheet+xml"/>`).join('')}</Types>`);
  await add('_rels/.rels', `<Relationships xmlns="${NS}package/2006/relationships"><Relationship Id="rId1" Type="${NS}officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`);
  await add('xl/workbook.xml', `<workbook xmlns="${NS}spreadsheetml/2006/main" xmlns:r="${NS}officeDocument/2006/relationships"><sheets>${names.map((n, i) => `<sheet name="${esc(n)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets></workbook>`);
  await add('xl/_rels/workbook.xml.rels', `<Relationships xmlns="${NS}package/2006/relationships">${names.map((_, i) => `<Relationship Id="rId${i + 1}" Type="${NS}officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId${names.length + 1}" Type="${NS}officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`);
  const f = (sz, x) => `<font>${x}<sz val="${sz}"/>${x.includes('color') ? '' : '<color rgb="FF1D232B"/>'}<name val="Calibri"/><family val="2"/></font>`.replace(/<b\/><color([^>]*)\/><sz([^>]*)\/>/, '<b/><sz$2/><color$1/>');
  await add('xl/styles.xml', `<styleSheet xmlns="${NS}spreadsheetml/2006/main"><fonts count="4">${f(11, '')}${f(11, '<b/><color rgb="FFFFFFFF"/>')}${f(15, '<b/>')}${f(11, '<b/>')}</fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF1F3864"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="5"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf><xf numFmtId="0" fontId="2" fillId="0" borderId="0" xfId="0" applyFont="1"/><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf><xf numFmtId="0" fontId="3" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`);
  for (let i = 0; i < sheets.length; i++) files.push(await pack(`xl/worksheets/sheet${i + 1}.xml`, body(sheets[i])));
  return zip(files);
}
// Android: the system asks where to save. iPhone: the share sheet ("Save to Files"). Browser: a normal download.
// answers 'tap' when the iPhone wants a new touch before it opens the share sheet
async function give(blob, name, msg) {
  const And = window.AndroidApp;
  if (And && And.saveBegin) {
    if (!And.saveBegin()) throw new Error('save');
    for (let a = 0; a < blob.size; a += 600000) {
      const u = new Uint8Array(await blob.slice(a, a + 600000).arrayBuffer()); let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode.apply(null, u.subarray(i, i + 8192));
      if (!And.saveChunk(btoa(s))) throw new Error('save');
    }
    And.saveEnd(name, T + 'sheet', msg.ok, msg.no); return 'done';
  }
  if (/iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Macintosh/.test(navigator.userAgent))) {
    const f = new File([blob], name, { type: T + 'sheet' });
    if (navigator.canShare && navigator.canShare({ files: [f] })) try { await navigator.share({ files: [f] }); return 'done'; } catch (e) { if (e.name === 'AbortError') return 'done'; if (e.name === 'NotAllowedError') return 'tap'; }
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); return 'done';
}
return { build, give };
})();
