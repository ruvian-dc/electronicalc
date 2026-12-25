/* projects.js — projetos com nome: vários conjuntos de valores por calculadora, guardados no aparelho */
'use strict';
window.PROJ = (function () {
let A = null;
const TX = {
  pt: {
    save: 'Salvar projeto', mine: 'Meus projetos', name: 'Nome do projeto', go: 'Salvar', saved: n => `Projeto “${n}” salvo`, updated: n => `Projeto “${n}” atualizado`,
    hint: 'Com o nome de um projeto que já existe, ele é atualizado. Os projetos ficam só neste aparelho; para levar a outro, salve o relatório em PDF.',
    over: n => `Já existe um projeto chamado “${n}”. Substituir os valores dele pelos atuais?`, none: 'Nenhum projeto salvo nesta calculadora.',
    lose: 'Os valores atuais não estão salvos em nenhum projeto e serão substituídos. Abrir mesmo assim?', opened: n => `Projeto “${n}” aberto`,
    ren: 'Renomear', dup: 'Duplicar', del: 'Apagar', delQ: n => `Apagar o projeto “${n}”? Não dá para desfazer.`, copy: n => n + ' (cópia)', deleted: 'Projeto apagado', def: 'Projeto', act: n => `Opções de ${n}`,
    open: 'aberto', full: 'Não deu para salvar: a memória do app está cheia. Apague projetos que não usa mais.', dupName: 'Já existe um projeto com esse nome.', back: 'Voltar à lista',
  },
  en: {
    save: 'Save project', mine: 'My projects', name: 'Project name', go: 'Save', saved: n => `Project “${n}” saved`, updated: n => `Project “${n}” updated`,
    hint: 'Using the name of an existing project updates it. Projects stay on this device only; to move one to another device, save the PDF report.',
    over: n => `A project named “${n}” already exists. Replace its values with the current ones?`, none: 'No project saved in this calculator.',
    lose: 'The current values are not saved in any project and will be replaced. Open anyway?', opened: n => `Project “${n}” opened`,
    ren: 'Rename', dup: 'Duplicate', del: 'Delete', delQ: n => `Delete the project “${n}”? This cannot be undone.`, copy: n => n + ' (copy)', deleted: 'Project deleted', def: 'Project', act: n => `Options for ${n}`,
    open: 'open', full: 'Could not save: the app storage is full. Delete projects you no longer use.', dupName: 'A project with that name already exists.', back: 'Back to the list',
  },
};
const t = () => TX[A.lang()];
const list = id => A.LS.get('proj_' + id, []);
function store(id, l) {
  const s = JSON.stringify(l);
  try { localStorage.setItem('proj_' + id, s); } catch (e) { NUM.notice(t().full); return false; }
  const ids = new Set(A.LS.get('projIds', [])); ids.add(id); A.LS.set('projIds', [...ids]);
  A.LS.set('proj_' + id, l);   // also mirrored by the Android app
  return true;
}
const same = (a, b) => a.trim().toLowerCase() === b.trim().toLowerCase();
const isTool = id => !!A.itemOf(id).tool;
function now(id) { return isTool(id) ? { tl: A.LS.get('tl_' + id, {}) } : A.stateOf(A.calc().B); }
const canon = o => JSON.stringify(o && typeof o === 'object' && !Array.isArray(o) ? Object.keys(o).sort().map(k => [k, canon(o[k])]) : o === undefined ? null : o);
function clean(id, s) {   // without the values that equal the calculator's own defaults
  if (isTool(id)) return canon(s.tl);
  const B = A.calc().B, f = {};
  s = { ...s, f: A.STO.fix(id, s.l, s.f) };
  for (const n in s.f || {}) { const c = A.STO.cellOf(id, n); if (c === null || (s.l === B.lang ? B.base.get(c) !== s.f[n] : true)) f[n] = s.f[n]; }
  return canon({ f, r: s.rows || {}, e: s.eser || 'E24' });
}
function unsaved(id) {
  const c = clean(id, now(id)); if (c === (isTool(id) ? canon({}) : canon({ f: {}, r: {}, e: 'E24' }))) return false;
  return !list(id).some(p => clean(id, p) === c);
}
const when = ts => new Date(ts).toLocaleDateString(A.lang() === 'pt' ? 'pt-BR' : 'en', { day: '2-digit', month: '2-digit', year: '2-digit' });
const setCur = (id, n) => { A.LS.set('pcur_' + id, n); A.LS.set('rname_' + id, n || ''); };
const redraw = () => A.replaceRoute(location.hash);

function form(title, val, btn, fn, hint) {
  A.openSheet(`<h4>${A.esc(title)}</h4><div class="repf"><label>${A.esc(t().name)}<input id="pn" value="${A.esc(val)}" maxlength="60" autocomplete="off" enterkeyhint="done"></label>
    ${hint ? `<p class="note">${A.esc(hint)}</p>` : ''}<button class="btn pri" id="pgo">${A.icon(A.IC.save)}${A.esc(btn)}</button></div>`, sh => {
    const i = sh.querySelector('#pn'), go = () => { const n = i.value.trim(); if (n) fn(n); else i.focus(); };
    sh.querySelector('#pgo').onclick = go; i.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); go(); } };
    setTimeout(() => { i.focus(); i.select(); }, 60);
  });
}
function saveDlg(id) {
  const l = list(id), cur = A.LS.get('pcur_' + id, null); let k = l.length + 1; while (l.some(p => same(p.n, t().def + ' ' + k))) k++;
  form(t().save, cur || A.LS.get('rname_' + id, '') || t().def + ' ' + k, t().go, n => {
    const l = list(id), i = l.findIndex(p => same(p.n, n));
    if (i >= 0 && !(cur && same(cur, n)) && !confirm(t().over(l[i].n))) return;
    const p = { n, t: Date.now(), ...now(id) };
    if (i >= 0) l.splice(i, 1);
    l.unshift(p); if (!store(id, l)) return;
    setCur(id, n); A.afterSheet(() => { redraw(); A.toast(i >= 0 ? t().updated(n) : t().saved(n)); });
  }, t().hint);
}
function openP(id, p) {
  if (unsaved(id) && !confirm(t().lose)) return;
  A.afterSheet(async () => {
    if (isTool(id)) { if (p.tl && Object.keys(p.tl).length) A.LS.set('tl_' + id, p.tl); else localStorage.removeItem('tl_' + id); }
    else await A.applyState(id, p);
    setCur(id, p.n); redraw(); A.toast(t().opened(p.n));
  });
}
function listDlg(id) {
  const l = list(id), cur = A.LS.get('pcur_' + id, null);
  A.openSheet(`<h4>${A.esc(t().mine)}</h4>` + (l.length ? l.map((p, i) => `<div class="prow"><button class="mi" data-o="${i}">${A.icon(A.IC.folder)}<span class="pn"><b>${A.esc(p.n)}</b><small>${A.esc(when(p.t))}${cur && same(cur, p.n) ? ' · ' + A.esc(t().open) : ''}</small></span></button><button class="ic" data-m="${i}" aria-label="${A.esc(t().act(p.n))}">${A.icon(A.IC.more)}</button></div>`).join('') : `<p class="note pad">${A.esc(t().none)}</p>`)
    + `<button class="mi" data-new="1">${A.icon(A.IC.save)}${A.esc(t().save)}</button>`, sh => {
    sh.querySelectorAll('[data-o]').forEach(b => b.onclick = () => openP(id, l[+b.dataset.o]));
    sh.querySelectorAll('[data-m]').forEach(b => b.onclick = () => one(id, +b.dataset.m));
    sh.querySelector('[data-new]').onclick = () => saveDlg(id);
  });
}
function one(id, i) {
  const l = list(id), p = l[i], cur = A.LS.get('pcur_' + id, null);
  A.openSheet(`<h4>${A.esc(p.n)}</h4><button class="mi" data-a="ren">${A.icon(A.IC.edit)}${A.esc(t().ren)}</button><button class="mi" data-a="dup">${A.icon(A.IC.copy)}${A.esc(t().dup)}</button>
    <button class="mi" data-a="del">${A.icon(A.IC.trash)}${A.esc(t().del)}</button><button class="mi" data-a="back">${A.icon(A.IC.reset)}${A.esc(t().back)}</button>`, sh => {
    sh.querySelector('[data-a=ren]').onclick = () => form(t().ren, p.n, t().go, n => {
      if (l.some((x, j) => j !== i && same(x.n, n))) { NUM.notice(t().dupName); return; }
      const was = p.n; p.n = n; if (!store(id, l)) return;
      if (cur && same(cur, was)) { setCur(id, n); A.afterSheet(redraw); } else listDlg(id);
    });
    sh.querySelector('[data-a=dup]').onclick = () => { let n = t().copy(p.n), k = 2; while (l.some(x => same(x.n, n))) n = t().copy(p.n) + ' ' + k++; l.splice(i, 0, { ...p, n, t: Date.now() }); if (store(id, l)) listDlg(id); };
    sh.querySelector('[data-a=del]').onclick = () => { if (!confirm(t().delQ(p.n))) return; l.splice(i, 1); store(id, l); if (cur && same(cur, p.n)) { A.LS.set('pcur_' + id, null); A.afterSheet(redraw); A.toast(t().deleted); } else listDlg(id); };
    sh.querySelector('[data-a=back]').onclick = () => listDlg(id);
  });
}
return {
  init(a) { A = a; }, get t() { return t(); }, count: id => list(id).length,
  current(id) { const c = A.LS.get('pcur_' + id, null); return c && list(id).some(p => same(p.n, c)) ? c : ''; },
  bindMenu(sh, id) { sh.querySelector('[data-a=psave]').onclick = () => saveDlg(id); sh.querySelector('[data-a=plist]').onclick = () => listDlg(id); },
};
})();
