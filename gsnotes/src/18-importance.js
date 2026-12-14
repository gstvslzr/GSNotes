/* ============================================================
   Importance: an editable colour scale for every note.
   The list's first level is the most important. The line under the
   note's title is drawn in the level's colour, thicker for higher levels.
   ============================================================ */
const IMP_DEFAULT = [
  { id: 'critical', name: 'Critical', color: '#d92d20' },
  { id: 'high', name: 'High', color: '#f97316' },
  { id: 'medium', name: 'Medium', color: '#eab308' },
  { id: 'low', name: 'Low', color: '#2e90fa' },
];
const IMP_SWATCHES = ['#d92d20', '#f97316', '#eab308', '#16a34a', '#0d9488', '#2e90fa', '#6366f1', '#a855f7', '#db2777', '#64748b'];
const IMP_MAX = 8;
function impCfg() {
  if (!S.settings.importance || !Array.isArray(S.settings.importance.levels)) S.settings.importance = { levels: structuredClone(IMP_DEFAULT), def: '', updatedAt: 0 };
  return S.settings.importance;
}
const impLevels = () => impCfg().levels;
const impById = (id) => (id ? impLevels().find((l) => l.id === id) || null : null);
const impOf = (n) => impById(n?.importance);
function impRank(id) { const i = impLevels().findIndex((l) => l.id === id); return i < 0 ? 99 : i; }
/** Line weight in px for a level: the top level is 6 px, the last 2 px, no importance 1 px. */
function impWeight(id) {
  const L = impLevels(); const i = L.findIndex((l) => l.id === id);
  if (i < 0) return 1;
  return L.length === 1 ? 6 : Math.round(6 - (i * 4) / (L.length - 1));
}
const impStyle = (n) => { const l = impOf(n); return l ? `--imp:${l.color};--imp-w:${impWeight(l.id)}px` : ''; };
const impDot = (l, big = false) => `<span class="imp-dot${big ? ' big' : ''}" style="background:${esc(l.color)}" aria-hidden="true"></span>`;
const impDefault = () => (impById(impCfg().def) ? impCfg().def : '');
/** Find a level from a front-matter value (its name or id). */
function impFromText(v) { v = String(v || '').trim().toLowerCase(); if (!v) return ''; const l = impLevels().find((x) => x.id === v || x.name.toLowerCase() === v); return l ? l.id : ''; }

async function setImportance(ids, levelId) {
  const notes = ids.map((id) => S.notes.get(id)).filter((n) => n && !n.locked);
  if (!notes.length) return;
  const before = notes.map((n) => [n, n.importance || '']);
  for (const n of notes) { n.importance = levelId; await saveNote(n, { snapshot: false }); }
  render();
  const l = impById(levelId);
  toastUndo(`${notes.length > 1 ? notes.length + ' notes' : '“' + (notes[0].title || 'Untitled').slice(0, 40) + '”'}: ${l ? l.name + ' importance' : 'no importance'}`, async () => {
    for (const [n, v] of before) { n.importance = v; await saveNote(n, { snapshot: false }); } render();
  });
}
function impMenu(ids, at, focusEl = null) {
  const notes = ids.map((id) => S.notes.get(id)).filter(Boolean);
  const curId = notes.length === 1 ? notes[0].importance || '' : null;
  const items = impLevels().map((l, i) => ({ icon: impDot(l), label: l.name + (curId === l.id ? '  ✓' : ''), kbd: i < 9 ? String(i + 1) : '', act: () => setImportance(ids, l.id) }));
  items.push({ icon: '<span class="imp-dot none" aria-hidden="true"></span>', label: 'No importance' + (curId === '' ? '  ✓' : ''), kbd: '0', act: () => setImportance(ids, '') });
  items.push('-', { icon: '✎', label: 'Edit importance levels…', act: () => importanceDialog() });
  showCtxMenu(items, at, { title: notes.length > 1 ? `Importance for ${notes.length} notes` : 'Importance', returnFocus: focusEl });
  // number keys pick a level, like the New note chooser
  ctxMenuEl?.addEventListener('keydown', (e) => {
    if (!/^[0-9]$/.test(e.key)) return;
    const k = +e.key; const l = k === 0 ? null : impLevels()[k - 1];
    if (k && !l) return;
    e.preventDefault(); e.stopPropagation(); closeCtxMenu(); setImportance(ids, l ? l.id : ''); focusEl?.focus();
  }, true);
}

/* ---------- edit the levels (the "template") ---------- */
function importanceDialog() {
  const cfg = impCfg();
  let rows = cfg.levels.map((l) => ({ ...l }));
  let def = impDefault();
  const used = (id) => [...S.notes.values()].filter((n) => !n.deleted && n.importance === id).length;
  const d = openDialog(`${dlgHead('Importance levels')}
    <div class="dialog-b imp-dlg">
      <p class="small muted" style="margin:0">The first level is the most important. Each note's title line takes the level's colour and gets thicker the higher the level. These levels are used by every note.</p>
      <div class="imp-rows" id="imp-rows" role="list"></div>
      <div class="row" style="gap:8px;flex-wrap:wrap">
        <button class="btn sm" id="imp-add">+ Add level</button>
        <button class="btn sm ghost" id="imp-reset">Reset to defaults</button>
        <label class="row small" style="gap:6px;margin-left:auto">New notes start as <select class="select" id="imp-def" style="width:auto"></select></label>
      </div>
      <datalist id="imp-swatches">${IMP_SWATCHES.map((c) => `<option value="${c}">`).join('')}</datalist>
    </div>
    <div class="dialog-f"><span class="small muted" id="imp-msg" style="margin-right:auto"></span><button class="btn" data-close>Cancel</button><button class="btn primary" id="imp-save">Save</button></div>`, { wide: true, cls: 'imp-dialog' });
  const el = d.el;
  const weightFor = (i) => (rows.length === 1 ? 6 : Math.round(6 - (i * 4) / (rows.length - 1)));
  const draw = (focusSel) => {
    $('#imp-rows', el).innerHTML = rows.map((l, i) => {
      const u = cfg.levels.some((x) => x.id === l.id) ? used(l.id) : 0;
      return `<div class="imp-row" role="listitem" data-i="${i}">
        <span class="imp-n" aria-hidden="true">${i + 1}</span>
        <input type="color" class="imp-color" value="${esc(l.color)}" list="imp-swatches" aria-label="Colour for ${esc(l.name || 'level ' + (i + 1))}">
        <input class="input imp-name" value="${esc(l.name)}" maxlength="24" placeholder="Name" aria-label="Name of level ${i + 1}">
        <span class="imp-sample" title="Title line: ${weightFor(i)} px" aria-hidden="true"><i style="background:${esc(l.color)};height:${weightFor(i)}px"></i></span>
        <span class="small muted imp-used">${u ? `${u} note${u === 1 ? '' : 's'}` : ''}</span>
        <button class="btn ghost sm" data-up="${i}" ${i === 0 ? 'disabled' : ''} aria-label="Move ${esc(l.name)} up" title="More important">↑</button>
        <button class="btn ghost sm" data-down="${i}" ${i === rows.length - 1 ? 'disabled' : ''} aria-label="Move ${esc(l.name)} down" title="Less important">↓</button>
        <button class="btn ghost sm danger" data-rm="${i}" ${rows.length === 1 ? 'disabled' : ''} aria-label="Remove ${esc(l.name)}" title="Remove level">✕</button>
      </div>`;
    }).join('');
    $('#imp-def', el).innerHTML = `<option value="">No importance</option>${rows.map((l) => `<option value="${esc(l.id)}"${def === l.id ? ' selected' : ''}>${esc(l.name || 'Untitled level')}</option>`).join('')}`;
    $('#imp-add', el).disabled = rows.length >= IMP_MAX;
    if (focusSel) $(focusSel, el)?.focus();
  };
  draw();
  el.addEventListener('input', (e) => {
    const r = e.target.closest('.imp-row'); if (!r) return; const l = rows[+r.dataset.i];
    if (e.target.matches('.imp-color')) { l.color = e.target.value; $('.imp-sample i', r).style.background = l.color; }
    if (e.target.matches('.imp-name')) l.name = e.target.value;
  });
  el.addEventListener('change', (e) => { if (e.target.id === 'imp-def') def = e.target.value; });
  el.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b || b.disabled) return;
    if (b.dataset.up) { const i = +b.dataset.up; [rows[i - 1], rows[i]] = [rows[i], rows[i - 1]]; return draw(`[data-up="${i - 1}"]:not([disabled])`) || draw(`[data-down="${i - 1}"]`); }
    if (b.dataset.down) { const i = +b.dataset.down; [rows[i + 1], rows[i]] = [rows[i], rows[i + 1]]; return draw(`[data-down="${i + 1}"]:not([disabled]), [data-up="${i + 1}"]`); }
    if (b.dataset.rm) { const [x] = rows.splice(+b.dataset.rm, 1); if (def === x.id) def = ''; return draw(); }
    if (b.id === 'imp-add') { const c = IMP_SWATCHES.find((s) => !rows.some((r) => r.color.toLowerCase() === s)) || IMP_SWATCHES[0]; rows.push({ id: 'i' + uid().slice(0, 8), name: '', color: c }); return draw('.imp-row:last-child .imp-name'); }
    if (b.id === 'imp-reset') { rows = structuredClone(IMP_DEFAULT); def = ''; $('#imp-msg', el).textContent = 'Defaults restored. Save to keep them.'; return draw(); }
    if (b.id === 'imp-save') return save();
  });
  const save = async () => {
    rows.forEach((l, i) => { l.name = l.name.trim() || `Level ${i + 1}`; });
    const names = rows.map((l) => l.name.toLowerCase());
    if (new Set(names).size !== names.length) { $('#imp-msg', el).textContent = 'Two levels have the same name.'; return; }
    const gone = cfg.levels.filter((l) => !rows.some((r) => r.id === l.id));
    const affected = [...S.notes.values()].filter((n) => !n.locked && gone.some((g) => g.id === n.importance));
    const apply = async () => {
      cfg.levels = rows; cfg.def = def; cfg.updatedAt = now(); await saveSettings();
      for (const n of affected) { n.importance = ''; await saveNote(n, { snapshot: false, touch: false }); }
      d.close(); render(); toast(affected.length ? `Importance levels saved. ${affected.length} note${affected.length === 1 ? '' : 's'} now have no importance.` : 'Importance levels saved.');
    };
    if (affected.length) return confirmDialog('Remove levels in use?', `${affected.length} note${affected.length === 1 ? '' : 's'} use ${gone.map((g) => g.name).join(', ')}. They will have no importance.`, 'Remove and save', apply);
    return apply();
  };
}
