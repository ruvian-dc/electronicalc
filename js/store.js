/* store.js — valores digitados, guardados pelo NOME do campo (data/fields.js) e não pela posição da célula.
   Lê também o que versões até a 1.11.0 guardaram por posição, no aparelho e nos PDFs. */
'use strict';
window.STO = (function () {
const F = window.FIELDS || {}, G = window.FIELD_TABLES || {};
const get = (k, d) => { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } };
const put = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } };
const cid = (s, r, c) => s * 10000000 + r * 1000 + c;
const maps = {};
// fields that became a list. LDO, discrete path: the reference was free text with its voltage and current typed below (up to 1.13.9)
const GONE = { ldo: { 40006004: 'tensao_da_referencia_adotada', 40007004: 'corrente_minima_de_operacao_da_referencia' } };
function fix(id, L, f) {
  if (id !== 'ldo' || !f) return f;
  const V = GONE.ldo[40006004], I = GONE.ldo[40007004], T = 'fonte_de_referencia', NV = 'tensao_da_outra_referencia', NI = 'corrente_minima_da_outra_referencia';
  const free = typeof f[T] === 'string' && !/^(TL431 \(|TLV431 \(|LM404[01]-\d\.\d \(|Zener de 5,1 V|5\.1 V zener|Outra \(|Other \()/.test(f[T]);
  if (!(V in f) && !(I in f) && !free) return f;
  const o = { ...f }, v = typeof f[V] === 'number' ? f[V] : 2.495, i = typeof f[I] === 'number' ? f[I] : 0.001;
  delete o[V]; delete o[I];
  if (free || v !== 2.495 || i !== 0.001) { o[NV] = v; o[NI] = i; o[T] = L === 'en' ? 'Other (enter the values)' : 'Outra (informar os valores)'; }
  return o;
}
function M(id) {
  if (maps[id]) return maps[id];
  const m = { name: new Map(), cell: new Map(), old: new Map() };
  for (const [n, c, u, r, a] of F[id] || []) { m.name.set(n, { n, c, u, r }); m.cell.set(c, n); if (a === undefined) m.old.set(c, n); else if (a) m.old.set(a, n); }
  return maps[id] = m;
}
// points added to a growable table live at virtual rows (base + k): "<name of the last row's field>+k"
function nameAt(id, c, old) {
  const m = M(id), by = old ? m.old : m.cell; if (old && GONE[id] && GONE[id][c]) return GONE[id][c]; if (by.has(c)) return by.get(c);
  const s = Math.floor(c / 1e7), r = Math.floor(c / 1000) % 10000, col = c % 1000;
  if (r >= 8000) for (const t of G[id] || []) {
    const [ts, L, base] = old ? t.old || [] : t.now; if (ts !== s || r <= base || r > base + 199) continue;
    const n = by.get(cid(s, L, col)); if (n) return n + '+' + (r - base);
  }
  return null;
}
function cellOf(id, n) {
  const m = M(id), f = m.name.get(n); if (f) return f.c;
  const x = /^(.*)\+(\d+)$/.exec(n), b = x && m.name.get(x[1]); if (!b) return null;
  const s = Math.floor(b.c / 1e7), r = Math.floor(b.c / 1000) % 10000, t = (G[id] || []).find(t => t.now[0] === s && t.now[1] === r);
  return t ? cid(s, t.now[2] + +x[2], b.c % 1000) : null;
}
const tkey = (id, s, L, old) => { const t = (G[id] || []).find(t => { const p = old ? t.old : t.now; return p && p[0] === s && p[1] === L; }); return t ? t.k : null; };
// what an older version saved by position → by name
function fromCells(id, o) { const out = {}; for (const c in o || {}) { const n = nameAt(id, +c, true); if (n) out[n] = o[c]; } return out; }
function fromRows(id, o) { const out = {}; for (const k in o || {}) { const [s, L] = k.split(':').map(Number), n = tkey(id, s, L, true); if (n && o[k]) out[n] = o[k]; } return out; }
function migrate(id, L) {
  const k = id + '_' + L;
  for (const [a, b, f] of [['in_', 'f_', fromCells], ['rows_', 'fr_', fromRows], ['pfx_', 'fp_', fromCells]]) {
    const o = get(a + k, null); if (o === null) continue;
    if (get(b + k, null) === null && !put(b + k, f(id, o))) continue;   // storage full: the old copy stays
    localStorage.removeItem(a + k);
  }
  localStorage.removeItem('last_' + k);
  const f = get('f_' + k, null), g = fix(id, L, f); if (g !== f) put('f_' + k, g);
}
const field = (id, c) => { let n = M(id).cell.get(c); if (!n) { n = nameAt(id, c); if (n) n = n.replace(/\+\d+$/, ''); } return n ? M(id).name.get(n) : null; };
return {
  migrate, fix, field, cellOf, fromCells, fromRows, nameAt: (id, c) => nameAt(id, c),
  vals: k => get('f_' + k, {}), rows: k => get('fr_' + k, {}),
  setAll(k, f, rows) { return put('f_' + k, f || {}) & put('fr_' + k, rows || {}); },
  set(B, c, v) { const o = get('f_' + B.key, {}), n = nameAt(B.id, c); if (!n) return false; o[n] = v; return put('f_' + B.key, o); },
  drop(B, cs) { const o = get('f_' + B.key, {}); for (const c of cs) delete o[nameAt(B.id, c)]; put('f_' + B.key, o); },
  setRows(B, t, n) { const o = get('fr_' + B.key, {}), k = tkey(B.id, t.s, t.L); if (!k) return; if (n) o[k] = n; else delete o[k]; put('fr_' + B.key, o); },
  rowsOf(B, t) { return get('fr_' + B.key, {})[tkey(B.id, t.s, t.L)] || 0; },
  pfx(B, c) { return get('fp_' + B.key, {})[nameAt(B.id, c)]; },
  setPfx(B, c, e) { const o = get('fp_' + B.key, {}), n = nameAt(B.id, c); if (e === undefined) delete o[n]; else o[n] = e; put('fp_' + B.key, o); },
};
})();
