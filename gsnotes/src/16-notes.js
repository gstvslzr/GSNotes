/* ============================================================
   Organizing notes: right-click menu, new note / subpage, duplicate,
   move to notebook, promote/demote (OneNote-style subpages),
   custom order, multi-select, delete — from the list, the editor,
   the keyboard and the command palette.
   A subpage stores parentId (a note in the same notebook).
   ============================================================ */
const MAX_NOTE_DEPTH = 2; // levels 0, 1, 2 — three levels, like OneNote
const LIST_SORTS = [['updated', 'Last updated'], ['created', 'Date created'], ['title', 'Title A–Z'], ['importance', 'Importance'], ['custom', 'Custom order']];
const listSort = () => S.settings?.listSort || 'updated';
const treeOn = () => !S.ui.query.trim() && ['all', 'folder'].includes(S.ui.filter.type);

/* ---------- hierarchy helpers ---------- */
function parentOf(n) { // a parent only counts if it is alive and in the same notebook
  if (!n?.parentId) return null;
  const p = S.notes.get(n.parentId);
  return p && !p.deleted && (p.folderId || null) === (n.folderId || null) && p.id !== n.id ? p : null;
}
function kidsOf(n) { return liveNotes().filter((x) => x.parentId === n.id && parentOf(x) === n); }
function descendantsOf(n, out = []) { for (const k of kidsOf(n)) { out.push(k); descendantsOf(k, out); } return out; }
function depthOf(n) { let d = 0, p = parentOf(n); const seen = new Set([n.id]); while (p && !seen.has(p.id)) { seen.add(p.id); d++; p = parentOf(p); } return d; }
function heightOf(n) { const k = kidsOf(n); return k.length ? 1 + Math.max(...k.map(heightOf)) : 0; }
const orderKey = (n) => (typeof n.listOrder === 'number' ? n.listOrder : -(n.createdAt || 0));
function sortSiblings(arr) {
  const s = listSort();
  const by = { updated: (a, b) => b.updatedAt - a.updatedAt, created: (a, b) => b.createdAt - a.createdAt, title: (a, b) => (a.title || '').localeCompare(b.title || '', undefined, { sensitivity: 'base' }), custom: (a, b) => orderKey(a) - orderKey(b) || b.createdAt - a.createdAt, importance: (a, b) => impRank(a.importance) - impRank(b.importance) || b.updatedAt - a.updatedAt }[s];
  return arr.sort(by);
}
/** Turn a flat list into display rows with depth. Children follow their parent; a child whose parent is not in the list shows at the top level. */
function treeRows(arr, { all = false } = {}) {
  if (!treeOn()) return arr.map((n) => ({ n, depth: 0, kids: 0 }));
  const inList = new Set(arr.map((n) => n.id));
  const kids = new Map(); const roots = [];
  for (const n of arr) { const p = parentOf(n); if (p && inList.has(p.id)) { if (!kids.has(p.id)) kids.set(p.id, []); kids.get(p.id).push(n); } else roots.push(n); }
  const collapsed = new Set(S.settings.collapsedNotes || []);
  const out = [];
  const walk = (list, depth, hidden) => { for (const n of sortSiblings(list)) { const k = kids.get(n.id) || []; if (!hidden || all) out.push({ n, depth, kids: k.length, collapsed: collapsed.has(n.id), hidden }); walk(k, depth + 1, hidden || collapsed.has(n.id)); } };
  walk(roots, 0, false);
  return out;
}
function siblingsOf(n) { const p = parentOf(n); return sortSiblings(liveNotes().filter((x) => (x.folderId || null) === (n.folderId || null) && parentOf(x) === p && !(isProjectItem(x) && !x.folderId))); }

/* ---------- toasts with Undo ---------- */
function toastUndo(msg, undo, ms = 6000) {
  const el = document.createElement('div'); el.className = 'toast has-action';
  el.innerHTML = `<span>${esc(msg)}</span><button class="toast-act">Undo</button>`;
  $('#toasts').appendChild(el);
  const t = setTimeout(() => el.remove(), ms);
  el.querySelector('button').onclick = async () => { clearTimeout(t); el.remove(); await undo(); };
}

/* ---------- actions ---------- */
async function setCustomOrderFromView() { // when switching to Custom, keep what the user currently sees
  const rows = treeRows(listedNotes(), { all: true }); let i = 0;
  for (const r of rows) { if (typeof r.n.listOrder !== 'number' && !r.n.locked) { r.n.listOrder = (i + 1) * 1000; await saveNote(r.n, { snapshot: false, touch: false }); } i++; }
}
function placeAfter(n, ref) { // a listOrder just after ref among its siblings
  const sib = siblingsOf(ref).filter((x) => x.id !== n.id); const i = sib.findIndex((x) => x.id === ref.id);
  const a = orderKey(ref), b = sib[i + 1] ? orderKey(sib[i + 1]) : a + 2000; n.listOrder = (a + b) / 2;
}
function canWriteFolder(fid) { return !(fid && isVaultFolder(fid) && !vaultUnlocked(fid)); }

async function newNoteNear(ref, { sub = false } = {}) {
  if (ref && !canWriteFolder(ref.folderId)) return toast('Unlock that vault first.', true);
  if (sub && depthOf(ref) >= MAX_NOTE_DEPTH) return toast(`Subpages go ${MAX_NOTE_DEPTH + 1} levels deep at most. Add it under a higher page.`, true, 4500);
  const over = ref ? { folderId: ref.folderId || null, parentId: sub ? ref.id : (parentOf(ref)?.id || null) } : {};
  if (ref && !sub) { const tmp = { id: '_' }; placeAfter(tmp, ref); over.listOrder = tmp.listOrder; }
  if (ref && sub) { const k = kidsOf(ref); over.listOrder = k.length ? Math.max(...k.map(orderKey)) + 1000 : orderKey(ref) + 1; if (S.settings.collapsedNotes?.includes(ref.id)) { S.settings.collapsedNotes = S.settings.collapsedNotes.filter((x) => x !== ref.id); saveSettings(); } }
  if (ref && S.ui.filter.type !== 'folder' && S.ui.filter.type !== 'all') S.ui.filter = { type: 'folder', id: ref.folderId || null };
  return createNote(over);
}

async function copyResources(from, to) { // attachments get their own copies so deleting one note never breaks the other
  let body = to.body;
  for (const r of [...S.resources.values()].filter((r) => r.noteId === from.id)) {
    const nr = { id: uid(), noteId: to.id, name: r.name, mime: r.mime, data: r.data };
    await addResourceWithId(nr); body = body.split(`gsres://${r.id}`).join(`gsres://${nr.id}`);
  }
  if (body !== to.body) { to.body = body; await saveNote(to, { snapshot: false, touch: false }); }
}
async function duplicateNotes(ids, { withKids = false, open = true } = {}) {
  const made = [];
  const dupOne = async (src, parentId, after) => {
    const c = newNote({ folderId: src.folderId || null });
    Object.assign(c, structuredClone({ title: src.title, body: src.body, tags: src.tags || [], isTodo: src.isTodo, done: src.done, status: src.status, due: src.due, priority: src.priority || '', importance: src.importance || '', props: src.props || {}, projectId: src.projectId || null }));
    c.title = (src.title || 'Untitled') + (parentId === undefined ? ' (copy)' : ''); c.parentId = parentId === undefined ? (parentOf(src)?.id || null) : parentId;
    c.remindAt = ''; c.reminded = false; c.eventRef = null; c.calLink = null; c.doneAt = src.done ? now() : 0;
    if (after) placeAfter(c, after); else c.listOrder = orderKey(src);
    await saveNote(c, { snapshot: false }); await copyResources(src, c); made.push(c);
    if (withKids) for (const k of sortSiblings(kidsOf(src))) await dupOne(k, c.id, null);
    return c;
  };
  const roots = ids.map((id) => S.notes.get(id)).filter((n) => n && !n.locked && canWriteFolder(n.folderId));
  const top = roots.filter((n) => !(withKids && roots.some((o) => o !== n && descendantsOf(o).includes(n))));
  const firsts = []; for (const n of top) firsts.push(await dupOne(n, undefined, n));
  if (!made.length) return toast('Nothing to duplicate (locked notes are skipped).', true);
  S.ui.sel = new Set(); renderRail();
  if (open && firsts.length === 1) openNote(firsts[0].id); else render();
  toastUndo(made.length === 1 ? 'Duplicated' : `Duplicated ${made.length} notes`, async () => { const t = now(); for (const c of made) { c.deleted = t; await saveNote(c, { snapshot: false, touch: false }); } if (made.some((c) => c.id === S.ui.noteId)) S.ui.noteId = top[0]?.id || null; render(); renderRail(); });
}

async function moveNotesTo(ids, folderId) {
  folderId = folderId || null;
  if (!canWriteFolder(folderId)) return toast('Unlock that vault first.', true);
  const picked = ids.map((id) => S.notes.get(id)).filter((n) => n && !n.locked);
  const skipped = ids.length - picked.length;
  const moving = new Set(); for (const n of picked) { moving.add(n.id); for (const d of descendantsOf(n)) moving.add(d.id); } // subpages travel with their page
  const list = [...moving].map((id) => S.notes.get(id)).filter((n) => (n.folderId || null) !== folderId);
  if (!list.length) return toast('Already in that notebook.');
  const before = list.map((n) => ({ n, folderId: n.folderId || null, parentId: n.parentId || null }));
  let toVault = 0, outOfVault = 0;
  for (const n of list) {
    const was = isVaultFolder(n.folderId);
    if (n.parentId && !moving.has(n.parentId)) n.parentId = null; // its parent stays behind, so it becomes a top-level page
    n.folderId = folderId; await saveNote(n, { snapshot: false });
    if (was !== isVaultFolder(folderId)) { // re-store attachments encrypted or in plain form to match the new notebook
      for (const r of [...S.resources.values()].filter((r) => r.noteId === n.id)) await addResourceWithId(r);
      if (isVaultFolder(folderId)) toVault++; else outOfVault++;
    }
  }
  S.ui.sel = new Set(); render(); renderRail();
  const name = folderId ? S.folders.get(folderId)?.name : 'No notebook';
  let msg = `Moved ${list.length === 1 ? `“${list[0].title || 'Untitled'}”` : list.length + ' notes'} to ${name}`;
  if (toVault) msg += ' · encrypted'; if (outOfVault) msg += ' · no longer encrypted'; if (skipped) msg += ` · ${skipped} locked skipped`;
  toastUndo(msg, async () => { for (const b of before) { if (!canWriteFolder(b.folderId)) continue; const wv = isVaultFolder(b.n.folderId); b.n.folderId = b.folderId; b.n.parentId = b.parentId; await saveNote(b.n, { snapshot: false }); if (wv !== isVaultFolder(b.folderId)) for (const r of [...S.resources.values()].filter((r) => r.noteId === b.n.id)) await addResourceWithId(r); } render(); renderRail(); });
}
function moveDialog(ids) {
  const notes = ids.map((id) => S.notes.get(id)).filter((n) => n && !n.locked);
  if (!notes.length) return;
  const curF = notes.every((n) => (n.folderId || null) === (notes[0].folderId || null)) ? (notes[0].folderId || null) : undefined;
  const kids = notes.reduce((a, n) => a + descendantsOf(n).length, 0);
  const rows = []; const walk = (pid, d) => { for (const f of childFolders(pid)) { rows.push({ f, d }); walk(f.id, d + 1); } }; walk(null, 0);
  const d = openDialog(`${dlgHead(notes.length === 1 ? `Move “${esc(notes[0].title || 'Untitled')}”` : `Move ${notes.length} notes`)}
    <div class="dialog-b">
      <input class="input" id="mv-q" type="search" placeholder="Find a notebook…" aria-label="Find a notebook" autofocus>
      ${kids ? `<p class="small muted" style="margin:0">Its ${kids} subpage${kids === 1 ? '' : 's'} move${kids === 1 ? 's' : ''} too.</p>` : ''}
      <div class="mv-list" id="mv-list" role="listbox" aria-label="Notebooks">
        <button class="mv-row" role="option" data-mv="" ${curF === null ? 'aria-current="true"' : ''}><span class="mv-ic">⌀</span>No notebook${curF === null ? '<span class="mv-cur">current</span>' : ''}</button>
        ${rows.map(({ f, d }) => { const locked = f.vault && !vaultUnlocked(f.id); return `<button class="mv-row" role="option" data-mv="${f.id}" data-name="${esc(folderPath(f.id).toLowerCase())}" style="--d:${d}"${locked ? ' disabled title="Unlock this vault first"' : ''}${curF === f.id ? ' aria-current="true"' : ''}><span class="mv-ic">${f.vault ? (locked ? '🔒' : '🔓') : '▤'}</span>${esc(f.name)}${f.vault ? '<span class="mv-tag">vault</span>' : ''}${curF === f.id ? '<span class="mv-cur">current</span>' : ''}</button>`; }).join('')}
      </div>
      <button class="btn sm ghost" id="mv-new" style="justify-self:start">+ New notebook…</button>
    </div>
    <div class="dialog-f"><button class="btn" data-close>Cancel</button></div>`);
  const el = d.el;
  $('#mv-q', el).addEventListener('input', (e) => { const q = e.target.value.trim().toLowerCase(); $$('.mv-row[data-name]', el).forEach((r) => { r.hidden = q && !r.dataset.name.includes(q); }); });
  $('#mv-q', el).addEventListener('keydown', (e) => { if (e.key === 'ArrowDown') { e.preventDefault(); $('.mv-row:not([hidden]):not([disabled])', el)?.focus(); } if (e.key === 'Enter') { e.preventDefault(); const r = $$('.mv-row[data-name]:not([hidden]):not([disabled])', el)[0]; r?.click(); } });
  $('#mv-list', el).addEventListener('keydown', (e) => { if (!['ArrowDown', 'ArrowUp'].includes(e.key)) return; e.preventDefault(); const rs = $$('.mv-row:not([hidden]):not([disabled])', el); const i = rs.indexOf(document.activeElement); rs[Math.max(0, Math.min(rs.length - 1, i + (e.key === 'ArrowDown' ? 1 : -1)))]?.focus(); });
  $('#mv-list', el).addEventListener('click', (e) => { const r = e.target.closest('.mv-row'); if (!r || r.disabled) return; d.close(); moveNotesTo(notes.map((n) => n.id), r.dataset.mv || null); });
  $('#mv-new', el).onclick = () => { d.close(); folderDialog(null, null, (f) => f && moveNotesTo(notes.map((n) => n.id), f.id)); };
}

async function demoteNote(n) {
  if (!n || n.locked) return;
  if (!canWriteFolder(n.folderId)) return toast('Unlock that vault first.', true);
  const sib = siblingsOf(n); const i = sib.findIndex((x) => x.id === n.id);
  const above = sib[i - 1];
  if (!above) return toast('Demote needs a page above it at the same level to go under.', true, 4000);
  if (depthOf(above) + 1 + heightOf(n) > MAX_NOTE_DEPTH) return toast(`Subpages go ${MAX_NOTE_DEPTH + 1} levels deep at most.`, true, 4000);
  const was = n.parentId || null; n.parentId = above.id;
  const k = kidsOf(above).filter((x) => x.id !== n.id); n.listOrder = k.length ? Math.max(...k.map(orderKey)) + 1000 : orderKey(above) + 1;
  if (S.settings.collapsedNotes?.includes(above.id)) { S.settings.collapsedNotes = S.settings.collapsedNotes.filter((x) => x !== above.id); saveSettings(); }
  await saveNote(n, { snapshot: false, touch: false }); S.ui.focusRow = n.id; renderList(); if (n.id === S.ui.noteId) renderEditor();
  toastUndo(`“${n.title || 'Untitled'}” is now a subpage of “${above.title || 'Untitled'}”`, async () => { n.parentId = was; await saveNote(n, { snapshot: false, touch: false }); renderList(); renderEditor(); }, 4000);
}
async function promoteNote(n) {
  if (!n || n.locked) return;
  if (!canWriteFolder(n.folderId)) return toast('Unlock that vault first.', true);
  const p = parentOf(n); if (!p) return toast('Already a top-level page.', true, 3000);
  const was = n.parentId, wasOrder = n.listOrder;
  n.parentId = parentOf(p)?.id || null; placeAfter(n, p); // lands right after its old parent
  await saveNote(n, { snapshot: false, touch: false }); S.ui.focusRow = n.id; renderList(); if (n.id === S.ui.noteId) renderEditor();
  toastUndo(`Promoted “${n.title || 'Untitled'}”`, async () => { n.parentId = was; n.listOrder = wasOrder; await saveNote(n, { snapshot: false, touch: false }); renderList(); renderEditor(); }, 4000);
}
async function moveNoteStep(n, dir) {
  if (!n || n.locked) return;
  if (listSort() !== 'custom') { S.settings.listSort = 'custom'; await setCustomOrderFromView(); await saveSettings(); toast('Sort switched to Custom order so you can arrange notes.'); }
  const sib = siblingsOf(n); const i = sib.findIndex((x) => x.id === n.id); const j = i + dir;
  if (j < 0 || j >= sib.length) return renderList();
  const o = sib[j]; [n.listOrder, o.listOrder] = [orderKey(o), orderKey(n)];
  if (n.listOrder === o.listOrder) n.listOrder += dir;
  await saveNote(n, { snapshot: false, touch: false }); await saveNote(o, { snapshot: false, touch: false });
  S.ui.focusRow = n.id; renderList();
}
async function deleteNotes(ids, { withKids = false } = {}) {
  const notes = ids.map((id) => S.notes.get(id)).filter((n) => n && !n.locked && !n.deleted);
  if (!notes.length) return;
  const t = now(); const changed = [];
  for (const n of notes) {
    if (withKids) {
      for (const d of descendantsOf(n)) if (!d.deleted) { changed.push({ n: d, parentId: d.parentId }); d.deleted = t; await saveNote(d, { snapshot: false, touch: false }); }
    } else {
      for (const k of kidsOf(n)) if (!ids.includes(k.id)) { changed.push({ n: k, parentId: k.parentId }); k.parentId = n.parentId || null; await saveNote(k, { snapshot: false, touch: false }); } // its subpages move up a level
    }
    changed.push({ n, parentId: n.parentId }); n.deleted = t; await saveNote(n, { snapshot: false, touch: false });
  }
  if (notes.some((n) => n.id === S.ui.noteId) || (withKids && changed.some((c) => c.n.id === S.ui.noteId))) S.ui.noteId = null;
  S.ui.sel = new Set(); render(); renderRail();
  const nTrash = changed.filter((c) => c.n.deleted === t).length;
  toastUndo(nTrash === 1 ? `Moved “${notes[0].title || 'Untitled'}” to the trash` : `Moved ${nTrash} notes to the trash`, async () => { for (const c of changed) { if (c.n.deleted === t) c.n.deleted = 0; c.n.parentId = c.parentId; await saveNote(c.n, { snapshot: false, touch: false }); } render(); renderRail(); }, 7000);
}
async function restoreNotes(ids) { for (const id of ids) { const n = S.notes.get(id); if (n) { n.deleted = 0; await saveNote(n, { snapshot: false }); } } S.ui.sel = new Set(); toast(ids.length === 1 ? 'Restored' : `Restored ${ids.length} notes`); render(); renderRail(); }
function purgeDialog(ids) { const ns = ids.map((id) => S.notes.get(id)).filter(Boolean); confirmDialog('Delete forever?', ns.length === 1 ? `“${ns[0].title || 'Untitled'}” and its history will be permanently deleted.` : `${ns.length} notes and their history will be permanently deleted.`, 'Delete forever', async () => { await purgeNotes(ns); S.ui.sel = new Set(); if (ids.includes(S.ui.noteId)) S.ui.noteId = null; render(); renderRail(); }); }

/* ---------- context menu (shared, keyboard-friendly) ---------- */
let ctxMenuEl = null;
function closeCtxMenu() { ctxMenuEl?.remove(); ctxMenuEl = null; document.removeEventListener('pointerdown', ctxOutside, true); }
function ctxOutside(e) { if (ctxMenuEl && !ctxMenuEl.contains(e.target)) closeCtxMenu(); }
let lastMenuAt = null;
function showCtxMenu(items, at, { title = '', returnFocus = null } = {}) {
  closeCtxMenu(); closeCardMenu?.();
  const m = document.createElement('div'); m.className = 'ctxmenu'; m.setAttribute('role', 'menu');
  m.innerHTML = (title ? `<div class="cm-h">${esc(title)}</div>` : '') + items.map((it, i) => it === '-' ? '<div class="cm-sep" role="separator"></div>'
    : `<button role="menuitem" data-i="${i}" class="cm-item${it.danger ? ' bad' : ''}"${it.disabled ? ' disabled' : ''}${it.hint ? ` title="${esc(it.hint)}"` : ''}><span class="cm-ic" aria-hidden="true">${it.icon || ''}</span><span class="cm-l">${esc(it.label)}</span>${it.kbd ? `<kbd>${esc(it.kbd)}</kbd>` : ''}</button>`).join('');
  document.body.appendChild(m); ctxMenuEl = m;
  const w = m.offsetWidth, h = m.offsetHeight;
  let x, y; if (at instanceof Element) { const r = at.getBoundingClientRect(); x = r.left + 8; y = r.bottom; } else ({ x, y } = at);
  lastMenuAt = { x, y };
  m.style.left = Math.max(6, Math.min(innerWidth - w - 6, x)) + 'px'; m.style.top = Math.max(6, y + h > innerHeight - 6 ? y - h : y) + 'px';
  const btns = () => $$('.cm-item:not([disabled])', m);
  btns()[0]?.focus();
  m.addEventListener('click', async (e) => { const b = e.target.closest('.cm-item'); if (!b || b.disabled) return; const it = items[+b.dataset.i]; closeCtxMenu(); await it.act(); });
  m.addEventListener('keydown', (e) => {
    const bs = btns(); const i = bs.indexOf(document.activeElement);
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); bs[(i + (e.key === 'ArrowDown' ? 1 : -1) + bs.length) % bs.length]?.focus(); }
    else if (e.key === 'Home' || e.key === 'End') { e.preventDefault(); (e.key === 'Home' ? bs[0] : bs[bs.length - 1])?.focus(); }
    else if (e.key === 'Escape' || e.key === 'Tab') { e.preventDefault(); e.stopPropagation(); closeCtxMenu(); returnFocus?.focus(); }
    else if (e.key.length === 1 && /\w/.test(e.key)) { const k = e.key.toLowerCase(); const next = [...bs.slice(i + 1), ...bs.slice(0, i + 1)].find((b) => b.querySelector('.cm-l').textContent.trim().toLowerCase().startsWith(k)); next?.focus(); }
  });
  setTimeout(() => document.addEventListener('pointerdown', ctxOutside, true), 0);
}
const KEYS = { dup: 'Ctrl+D', del: 'Del', demote: 'Alt+Shift+→', promote: 'Alt+Shift+←', up: 'Alt+Shift+↑', down: 'Alt+Shift+↓', menu: 'Shift+F10' };
function noteMenuItems(ids) {
  const notes = ids.map((id) => S.notes.get(id)).filter(Boolean);
  if (!notes.length) return [];
  const one = notes.length === 1 ? notes[0] : null;
  if (notes.every((n) => n.deleted)) return [
    { icon: '↺', label: one ? 'Restore' : `Restore ${notes.length} notes`, act: () => restoreNotes(ids) },
    '-', { icon: '✕', label: one ? 'Delete forever…' : `Delete ${notes.length} forever…`, danger: true, act: () => purgeDialog(ids) }];
  if (one?.locked) return [{ icon: '🔓', label: 'Unlock vault…', act: () => unlockDialog(one.folderId) }];
  const live = notes.filter((n) => !n.locked);
  const kids = one ? kidsOf(one).length : live.reduce((a, n) => a + kidsOf(n).length, 0);
  const custom = listSort() === 'custom';
  const items = [];
  if (one) items.push({ icon: '↗', label: 'Open', kbd: 'Enter', act: () => openNote(one.id) });
  items.push({ icon: '+', label: 'New note', act: () => newNoteNear(one || live[0]) });
  if (one) items.push({ icon: '↳', label: 'New subpage', disabled: depthOf(one) >= MAX_NOTE_DEPTH, hint: depthOf(one) >= MAX_NOTE_DEPTH ? 'Already at the deepest level' : '', act: () => newNoteNear(one, { sub: true }) });
  items.push('-');
  items.push({ icon: '⧉', label: one ? 'Duplicate' : `Duplicate ${live.length} notes`, kbd: KEYS.dup, act: () => duplicateNotes(ids) });
  if (kids) items.push({ icon: '⧉', label: one ? `Duplicate with subpages (${kids})` : 'Duplicate with subpages', act: () => duplicateNotes(ids, { withKids: true }) });
  items.push({ icon: '→', label: one ? 'Move to notebook…' : `Move ${live.length} notes…`, kbd: 'M', act: () => moveDialog(ids) });
  items.push({ icon: one && impOf(one) ? impDot(impOf(one)) : '⚑', label: one ? `Importance${impOf(one) ? ': ' + impOf(one).name : ''}…` : `Importance for ${live.length} notes…`, kbd: 'I', act: () => impMenu(live.map((n) => n.id), lastMenuAt || { x: innerWidth / 2 - 120, y: 160 }) });
  if (one) {
    items.push('-');
    const sib = siblingsOf(one); const i = sib.findIndex((x) => x.id === one.id);
    const canDemote = i > 0 && depthOf(sib[i - 1]) + 1 + heightOf(one) <= MAX_NOTE_DEPTH;
    items.push({ icon: '⇥', label: 'Demote (make subpage)', kbd: KEYS.demote, disabled: !canDemote, hint: !canDemote ? (i <= 0 ? 'Needs a page above it at the same level' : 'Already at the deepest level') : 'Put it under the page above', act: () => demoteNote(one) });
    items.push({ icon: '⇤', label: 'Promote', kbd: KEYS.promote, disabled: !parentOf(one), hint: !parentOf(one) ? 'Already a top-level page' : 'Move it up one level', act: () => promoteNote(one) });
    items.push({ icon: '↑', label: 'Move up', kbd: KEYS.up, disabled: i <= 0, hint: custom ? '' : 'Switches the list to Custom order', act: () => moveNoteStep(one, -1) });
    items.push({ icon: '↓', label: 'Move down', kbd: KEYS.down, disabled: i < 0 || i >= sib.length - 1, hint: custom ? '' : 'Switches the list to Custom order', act: () => moveNoteStep(one, 1) });
    items.push('-');
    items.push({ icon: one.isTodo ? '▭' : '☐', label: one.isTodo ? 'Make a regular note' : 'Make a task', act: async () => { one.isTodo = !one.isTodo; if (one.isTodo && !colById(one.status)) applyTaskCol(one, newTaskStatus()); await saveNote(one, { snapshot: false }); render(); renderRail(); } });
    items.push({ icon: '[[', label: 'Copy link', hint: 'Copies [[Title]] to paste in another note', act: async () => { try { await navigator.clipboard.writeText(`[[${one.title || 'Untitled'}]]`); toast('Link copied'); } catch { toast('Could not copy. Your browser blocked the clipboard.', true); } } });
    items.push({ icon: '⎙', label: 'Print…', act: () => { openNote(one.id); setTimeout(() => openPrint({ target: 'note' }), 50); } });
    items.push({ icon: '⇩', label: 'Export as Markdown', act: () => download(safeName(one.title) + '.md', noteToMd(one), 'text/markdown') });
  }
  items.push('-');
  items.push({ icon: '🗑', label: one ? 'Delete' : `Delete ${live.length} notes`, kbd: KEYS.del, danger: true, hint: kids ? 'Its subpages move up a level' : '', act: () => deleteNotes(ids) });
  if (kids) items.push({ icon: '🗑', label: one ? `Delete with subpages (${kids})` : 'Delete with subpages', danger: true, act: () => deleteNotes(ids, { withKids: true }) });
  return items;
}
function openNoteMenu(ids, at, focusEl) { const items = noteMenuItems(ids); if (!items.length) return; const one = ids.length === 1 ? S.notes.get(ids[0]) : null; showCtxMenu(items, at, { title: one ? (one.locked ? 'Locked note' : one.title || 'Untitled') : `${ids.length} notes selected`, returnFocus: focusEl }); }

/* ---------- list wiring: selection, menu, keys, drag to notebooks / reorder ---------- */
function selIds(id) { const s = S.ui.sel || new Set(); return id && !s.has(id) ? [id] : s.size ? [...s] : id ? [id] : []; }
function listRowsVisible() { return $$('#notes .note-row'); }
function notesEvents() {
  const L = $('#list');
  S.ui.sel = new Set();
  L.addEventListener('contextmenu', (e) => {
    const row = e.target.closest('.note-row'); if (!row) return; e.preventDefault();
    const ids = selIds(row.dataset.id); if (!S.ui.sel.has(row.dataset.id)) { S.ui.sel = new Set(); markSel(); }
    openNoteMenu(ids, { x: e.clientX, y: e.clientY }, row);
  });
  L.addEventListener('click', (e) => {
    const more = e.target.closest('[data-nmore]'); if (more) { e.stopPropagation(); const id = more.dataset.nmore; return openNoteMenu(selIds(id), more, more.closest('.note-row')); }
    const tw = e.target.closest('[data-twist]'); if (tw) { e.stopPropagation(); const id = tw.dataset.twist; const c = new Set(S.settings.collapsedNotes || []); c.has(id) ? c.delete(id) : c.add(id); S.settings.collapsedNotes = [...c]; saveSettings(); S.ui.focusRow = id; return renderList(); }
    const sb = e.target.closest('[data-selact]');
    if (sb) { const ids = [...S.ui.sel]; const a = sb.dataset.selact; if (a === 'clear') { S.ui.sel = new Set(); return renderList(); } if (a === 'move') return moveDialog(ids); if (a === 'dup') return duplicateNotes(ids, { open: false }); if (a === 'del') return deleteNotes(ids); if (a === 'restore') return restoreNotes(ids); if (a === 'purge') return purgeDialog(ids); }
  }, true);
  // multi-select with Ctrl/⌘ and Shift (runs before the list's own click handler)
  L.addEventListener('click', (e) => {
    const row = e.target.closest('.note-row'); if (!row || e.target.closest('button')) return;
    const id = row.dataset.id;
    if (e.ctrlKey || e.metaKey || e.shiftKey) {
      e.preventDefault(); e.stopImmediatePropagation();
      if (!S.ui.sel.size && S.ui.noteId && S.ui.noteId !== id && $(`.note-row[data-id="${S.ui.noteId}"]`, L)) S.ui.sel.add(S.ui.noteId);
      if (e.shiftKey) { const rows = listRowsVisible().map((r) => r.dataset.id); const a = rows.indexOf(S.ui.selAnchor || S.ui.noteId || id), b = rows.indexOf(id); if (a >= 0 && b >= 0) { if (!e.ctrlKey && !e.metaKey) S.ui.sel = new Set(); rows.slice(Math.min(a, b), Math.max(a, b) + 1).forEach((x) => S.ui.sel.add(x)); } }
      else { S.ui.sel.has(id) ? S.ui.sel.delete(id) : S.ui.sel.add(id); S.ui.selAnchor = id; }
      return renderList();
    }
    S.ui.selAnchor = id; if (S.ui.sel.size) { S.ui.sel = new Set(); }
  }, true);
  L.addEventListener('keydown', async (e) => {
    const row = e.target.closest?.('.note-row'); if (!row || e.target !== row) return;
    const id = row.dataset.id; const n = S.notes.get(id); const ids = selIds(id);
    const mod = e.ctrlKey || e.metaKey;
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); return row.click(); }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      if (e.altKey && e.shiftKey) { e.preventDefault(); return moveNoteStep(n, e.key === 'ArrowDown' ? 1 : -1); }
      e.preventDefault(); const rows = listRowsVisible(); const i = rows.indexOf(row); const nx = rows[i + (e.key === 'ArrowDown' ? 1 : -1)];
      if (nx) { nx.focus(); if (e.shiftKey) { S.ui.sel.add(id); S.ui.sel.add(nx.dataset.id); markSel(); } }
      return;
    }
    if ((e.altKey && e.shiftKey && e.key === 'ArrowRight') || (mod && e.altKey && e.key === ']')) { e.preventDefault(); return demoteNote(n); }
    if ((e.altKey && e.shiftKey && e.key === 'ArrowLeft') || (mod && e.altKey && e.key === '[')) { e.preventDefault(); return promoteNote(n); }
    if (!e.altKey && !mod && (e.key === 'ArrowRight' || e.key === 'ArrowLeft') && treeOn()) { // open/close subpages
      const c = new Set(S.settings.collapsedNotes || []); const has = kidsOf(n).length;
      if (e.key === 'ArrowLeft' && has && !c.has(id)) { e.preventDefault(); c.add(id); }
      else if (e.key === 'ArrowRight' && has && c.has(id)) { e.preventDefault(); c.delete(id); }
      else if (e.key === 'ArrowLeft' && parentOf(n)) { e.preventDefault(); $(`.note-row[data-id="${parentOf(n).id}"]`, L)?.focus(); return; }
      else return;
      S.settings.collapsedNotes = [...c]; saveSettings(); S.ui.focusRow = id; return renderList();
    }
    if (e.key === 'Delete' || (e.key === 'Backspace' && mod)) { e.preventDefault(); return S.ui.filter.type === 'trash' ? purgeDialog(ids) : deleteNotes(ids); }
    if (mod && e.key.toLowerCase() === 'd') { e.preventDefault(); return duplicateNotes(ids, { open: ids.length === 1 }); }
    if (mod && e.key.toLowerCase() === 'a') { e.preventDefault(); S.ui.sel = new Set(listRowsVisible().map((r) => r.dataset.id)); return markSel(); }
    if (!mod && !e.altKey && e.key.toLowerCase() === 'm') { e.preventDefault(); return moveDialog(ids); }
    if (!mod && !e.altKey && e.key.toLowerCase() === 'i') { e.preventDefault(); return impMenu(ids, e.target.closest('.note-row') || { x: innerWidth / 2 - 120, y: 160 }, e.target.closest('.note-row')); }
    if (e.key === 'F2') { e.preventDefault(); openNote(id); return setTimeout(() => $('#ed-title')?.focus(), 30); }
    if (e.key === 'Escape' && S.ui.sel.size) { e.preventDefault(); S.ui.sel = new Set(); return renderList(); }
    if (e.key === 'ContextMenu' || (e.shiftKey && e.key === 'F10')) { e.preventDefault(); return openNoteMenu(ids, row, row); }
  });
  // drag rows: onto a notebook in the sidebar to move; within the list (Custom order) to reorder
  let dragIds = null; const line = document.createElement('div'); line.className = 'nl-drop';
  L.addEventListener('dragstart', (e) => { const row = e.target.closest?.('.note-row'); if (!row || S.notes.get(row.dataset.id)?.locked) return; dragIds = selIds(row.dataset.id); e.dataTransfer.setData('text/plain', 'notes:' + dragIds.join(',')); e.dataTransfer.effectAllowed = 'move'; $$('.note-row', L).forEach((r) => dragIds.includes(r.dataset.id) && r.classList.add('dragging')); document.body.classList.add('dragging-notes'); });
  const endDrag = () => { dragIds = null; line.remove(); $$('.note-row.dragging', L).forEach((r) => r.classList.remove('dragging')); $$('.drop-target').forEach((x) => x.classList.remove('drop-target')); document.body.classList.remove('dragging-notes'); };
  L.addEventListener('dragend', endDrag);
  L.addEventListener('dragover', (e) => {
    if (!dragIds) return; const row = e.target.closest?.('.note-row'); if (!row || dragIds.includes(row.dataset.id)) return;
    const tn = S.notes.get(row.dataset.id); const n0 = S.notes.get(dragIds[0]);
    if (dragIds.length !== 1 || !treeOn() || parentOf(tn) !== parentOf(n0) || (tn.folderId || null) !== (n0.folderId || null)) { line.remove(); return; } // reorder among siblings only
    e.preventDefault(); const r = row.getBoundingClientRect(); const before = e.clientY < r.top + r.height / 2;
    row.parentNode.insertBefore(line, before ? row : row.nextSibling); line.dataset.ref = row.dataset.id; line.dataset.before = before ? '1' : '';
  });
  L.addEventListener('drop', async (e) => {
    if (!dragIds || !line.parentNode) return; e.preventDefault();
    const n = S.notes.get(dragIds[0]); const ref = S.notes.get(line.dataset.ref); const before = !!line.dataset.before; endDrag();
    if (listSort() !== 'custom') { S.settings.listSort = 'custom'; await setCustomOrderFromView(); await saveSettings(); toast('Sort switched to Custom order.'); }
    const sib = siblingsOf(ref).filter((x) => x.id !== n.id); const i = sib.findIndex((x) => x.id === ref.id);
    const a = before ? sib[i - 1] : ref, b = before ? ref : sib[i + 1];
    n.listOrder = a && b ? (orderKey(a) + orderKey(b)) / 2 : a ? orderKey(a) + 1000 : orderKey(b) - 1000;
    await saveNote(n, { snapshot: false, touch: false }); S.ui.focusRow = n.id; renderList();
  });
  const R = $('#rail');
  R.addEventListener('dragover', (e) => { if (!dragIds) return; const f = e.target.closest('[data-folder]'); $$('.drop-target', R).forEach((x) => x !== f && x.classList.remove('drop-target')); if (!f) return; const fid = f.dataset.folder === '__none' ? null : f.dataset.folder; if (!canWriteFolder(fid)) return; e.preventDefault(); e.dataTransfer.dropEffect = 'move'; f.classList.add('drop-target'); });
  R.addEventListener('dragleave', (e) => { if (!e.relatedTarget?.closest?.('[data-folder]')) $$('.drop-target', R).forEach((x) => x.classList.remove('drop-target')); });
  R.addEventListener('drop', async (e) => { if (!dragIds) return; const f = e.target.closest('[data-folder]'); if (!f) return; e.preventDefault(); const ids = dragIds; endDrag(); await moveNotesTo(ids, f.dataset.folder === '__none' ? null : f.dataset.folder); });
  // sort menu in the list header
  L.addEventListener('change', async (e) => { if (e.target.id !== 'l-sort') return; S.settings.listSort = e.target.value; if (e.target.value === 'custom') await setCustomOrderFromView(); await saveSettings(); renderList(); });
}
function markSel() { $$('#notes .note-row').forEach((r) => { const on = S.ui.sel.has(r.dataset.id); r.classList.toggle('selected', on); r.setAttribute('aria-selected', on); }); renderSelBar(); refreshListTools(); }
function renderSelBar() {
  const bar = $('#sel-bar'); if (!bar) return; const k = S.ui.sel.size;
  bar.hidden = k < 2; if (k < 2) return;
  const trash = S.ui.filter.type === 'trash';
  bar.innerHTML = `<b>${k} selected</b>${trash ? '<button class="btn sm" data-selact="restore">Restore</button><button class="btn sm danger" data-selact="purge">Delete forever</button>' : '<button class="btn sm" data-selact="move">Move…</button><button class="btn sm" data-selact="dup">Duplicate</button><button class="btn sm danger" data-selact="del">Delete</button>'}<button class="btn sm ghost" data-selact="clear" aria-label="Clear selection" title="Clear selection (Esc)">✕</button>`;
}
function editorBreadcrumb(n) {
  if (!n || n.locked) return '';
  const chain = []; let p = parentOf(n); while (p && chain.length < 5) { chain.unshift(p); p = parentOf(p); }
  const kids = sortSiblings(kidsOf(n));
  if (!chain.length && !kids.length) return '';
  return `<div class="ed-crumbs">${chain.length ? `<span class="crumb-sub" aria-hidden="true">${ICONS.subpage}</span><span class="muted">Subpage of</span> ${chain.map((c) => `<button class="linkbtn" data-open="${c.id}">${esc(c.title || 'Untitled')}</button>`).join(' <span class="muted">›</span> ')}` : ''}
    ${kids.length ? `<span class="ed-kids"><span class="muted">${chain.length ? ' · ' : ''}Subpages:</span> ${kids.slice(0, 6).map((c) => `<button class="linkbtn" data-open="${c.id}">${esc(c.title || 'Untitled')}</button>`).join(', ')}${kids.length > 6 ? ` <span class="muted">+${kids.length - 6}</span>` : ''}</span>` : ''}</div>`;
}

/* ---------- list header: icon buttons (copy, move, delete) acting on the selection or the open note ---------- */
const ICONS = {
  subpage: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 4v8a4 4 0 0 0 4 4h9"/><path d="m15 12 4 4-4 4"/></svg>',
  copy: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="8" y="8" width="12" height="12" rx="2.5"/><path d="M16 8V6.5A2.5 2.5 0 0 0 13.5 4h-7A2.5 2.5 0 0 0 4 6.5v7A2.5 2.5 0 0 0 6.5 16H8"/></svg>',
  move: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 7.5A2.5 2.5 0 0 1 5.5 5H9l2 2h7.5A2.5 2.5 0 0 1 21 9.5v8a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 17.5z"/><path d="M10 13.5h6m-2.5-2.5 2.5 2.5-2.5 2.5"/></svg>',
  del: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M9.5 7V5.5A1.5 1.5 0 0 1 11 4h2a1.5 1.5 0 0 1 1.5 1.5V7M6.5 7l.8 11.2A2 2 0 0 0 9.3 20h5.4a2 2 0 0 0 2-1.8L17.5 7M10 11v5m4-5v5"/></svg>',
  restore: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12a8 8 0 1 0 2.4-5.7L4 8.5"/><path d="M4 4v4.5h4.5"/></svg>',
  purge: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M9.5 7V5.5A1.5 1.5 0 0 1 11 4h2a1.5 1.5 0 0 1 1.5 1.5V7M6.5 7l.8 11.2A2 2 0 0 0 9.3 20h5.4a2 2 0 0 0 2-1.8L17.5 7"/><path d="m10 11 4 5m0-5-4 5"/></svg>',
  print: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 9V4h10v5M7 17H5a2 2 0 0 1-2-2v-4a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2h-2"/><rect x="7" y="14" width="10" height="6" rx="1"/></svg>',
};
function listTargets() { // what the header icons act on: the selection, otherwise the open note (if it is in this list)
  if (S.ui.sel?.size) return [...S.ui.sel].filter((id) => S.notes.get(id) && !S.notes.get(id).locked);
  const n = cur(); if (!n || n.locked) return [];
  if (!$(`#notes .note-row[data-id="${n.id}"]`)) return [];
  return [n.id];
}
function listToolsHtml() {
  const trash = S.ui.filter.type === 'trash';
  const ids = listTargets(); const k = ids.length;
  const what = k > 1 ? `${k} selected notes` : k ? `“${(S.notes.get(ids[0]).title || 'Untitled').slice(0, 40)}”` : '';
  const none = 'Open or select a note first';
  const b = (act, icon, label, danger = false) => `<button class="icon-btn${danger ? ' danger' : ''}" data-lact="${act}" ${k ? '' : 'disabled'} title="${esc(k ? `${label} ${what}` : `${label}: ${none}`)}" aria-label="${esc(k ? `${label} ${what}` : label)}">${ICONS[icon]}${k > 1 ? `<span class="ib-n">${k}</span>` : ''}</button>`;
  return `<span class="list-tools" role="toolbar" aria-label="Note actions">${trash
    ? b('restore', 'restore', 'Restore') + b('purge', 'purge', 'Delete forever', true)
    : b('copy', 'copy', 'Duplicate') + b('move', 'move', 'Move to notebook') + b('del', 'del', 'Delete', true)}</span>`;
}
function refreshListTools() { const t = $('#list .list-tools'); if (t) t.outerHTML = listToolsHtml(); }
function listToolsEvents() {
  $('#list').addEventListener('click', (e) => {
    const b = e.target.closest('[data-lact]'); if (!b || b.disabled) return;
    const ids = listTargets(); if (!ids.length) return;
    ({ copy: () => duplicateNotes(ids, { open: ids.length === 1 }), move: () => moveDialog(ids), del: () => deleteNotes(ids), restore: () => restoreNotes(ids), purge: () => purgeDialog(ids) })[b.dataset.lact]?.();
  });
}

/* ---------- + Note: choose the kind of note ---------- */
const CHECKLIST_BODY = '- [ ] \n- [ ] \n- [ ] \n';
const CARDS_BODY = '## Flashcards\n\nWrite one card per line as **question :: answer**.\n\nCapital of Spain :: Madrid\n';
const MEETING_BODY = '**When:** {{date}} {{time}}\n**Who:** \n\n## Agenda\n- \n\n## Notes\n\n## Decisions\n- \n\n## Action items\n- [ ] \n';
function noteKinds() {
  const n = cur(); const k = [];
  k.push({ id: 'note', icon: '📝', title: 'Note', desc: 'A blank Markdown page' });
  k.push({ id: 'task', icon: '☐', title: 'Task', desc: 'Goes on the Board, with a due date and priority' });
  k.push({ id: 'checklist', icon: '☑', title: 'Checklist', desc: 'Starts with tick boxes ready to fill' });
  k.push({ id: 'sub', icon: '↳', title: 'Subpage', desc: n && !n.locked && !n.deleted ? `Under “${(n.title || 'Untitled').slice(0, 36)}”` : 'Open a note first', disabled: !n || n.locked || !!n.deleted || depthOf(n) >= MAX_NOTE_DEPTH });
  k.push({ id: 'daily', icon: '📅', title: 'Today’s daily note', desc: `${ymd()}, from your Daily note template` });
  const tpls = liveNotes().filter((t) => t.folderId === S.settings.templateFolder && !t.locked && !/^daily note$/i.test(t.title || ''));
  if (!tpls.some((t) => /meeting/i.test(t.title || ''))) k.push({ id: 'meeting', icon: '👥', title: 'Meeting notes', desc: 'Agenda, notes, decisions, action items' });
  k.push({ id: 'cards', icon: '🃏', title: 'Flashcards', desc: 'question :: answer lines for review' });
  for (const t of tpls) k.push({ id: 'tpl:' + t.id, icon: '📄', title: t.title || 'Template', desc: 'From your template', group: 'tpl' });
  if (S.projects.size) k.push({ id: 'project', icon: '◆', title: 'Project item', desc: `Add a row to a project (${S.projects.size})` });
  k.push({ id: 'capture', icon: '⚡', title: 'Quick capture', desc: 'Jot it down now, sort it later' });
  return k;
}
function newNoteDialog() {
  const kinds = noteKinds();
  const f = S.ui.filter; const n = cur();
  let fid = f.type === 'folder' && f.id && f.id !== S.settings.templateFolder ? f.id : (n && f.type !== 'trash' && !n.deleted && n.folderId !== S.settings.templateFolder ? n.folderId : S.settings.inboxFolder) || null;
  if (fid && isVaultFolder(fid) && !vaultUnlocked(fid)) fid = S.settings.inboxFolder || null;
  const last = S.settings.lastNoteKind || 'note';
  let pick = kinds.find((x) => x.id === last && !x.disabled) ? last : 'note';
  const card = (x, i) => `<button type="button" class="nk-card${x.id === pick ? ' on' : ''}" data-kind="${esc(x.id)}" role="radio" aria-checked="${x.id === pick}"${x.disabled ? ' disabled' : ''}>
      <span class="nk-ic" aria-hidden="true">${x.icon}</span><span class="nk-t">${esc(x.title)}</span><span class="nk-d">${esc(x.desc)}</span>${i < 9 ? `<kbd class="nk-k">${i + 1}</kbd>` : ''}</button>`;
  const main = kinds.filter((x) => x.group !== 'tpl'); const tpl = kinds.filter((x) => x.group === 'tpl');
  const d = openDialog(`${dlgHead('New note')}
    <form class="dialog-b nk-form" id="nk-form">
      <div class="nk-grid" role="radiogroup" aria-label="Kind of note">${main.map((x, i) => card(x, i)).join('')}</div>
      ${tpl.length ? `<div class="gp-lbl">From a template</div><div class="nk-grid nk-tpl" role="radiogroup" aria-label="Templates">${tpl.map((x, i) => card(x, main.length + i)).join('')}</div>` : ''}
      <div class="nk-where">
        <label class="gp-field"><span class="gp-lbl">Title <span class="muted" style="text-transform:none;letter-spacing:0">(optional)</span></span><input class="input" id="nk-title" placeholder="Untitled" maxlength="200"></label>
        <label class="gp-field" id="nk-nb"><span class="gp-lbl">Notebook</span><select class="select" id="nk-folder">${folderOptions(fid)}</select></label>
        <label class="gp-field" id="nk-due" hidden><span class="gp-lbl">Due</span><input class="input" type="date" id="nk-due-in"></label>
      </div>
    </form>
    <div class="dialog-f"><span class="small muted nk-hint">${K('1')}–${K('9')} pick · ${K('Enter')} create · ${K('Alt', 'N')} skips this and makes a blank note</span><button class="btn" data-close>Cancel</button><button class="btn primary" form="nk-form" id="nk-go">Create</button></div>`, { wide: true, cls: 'nk-dialog' });
  const el = d.el;
  const sync = () => {
    $$('.nk-card', el).forEach((c) => { const on = c.dataset.kind === pick; c.classList.toggle('on', on); c.setAttribute('aria-checked', on); });
    const k = pick;
    $('#nk-nb', el).hidden = ['sub', 'daily', 'project', 'capture'].includes(k);
    $('#nk-due', el).hidden = k !== 'task';
    $('#nk-title', el).closest('.gp-field').hidden = ['daily', 'capture', 'project'].includes(k);
    $('#nk-go', el).textContent = { daily: 'Open today’s note', capture: 'Open quick capture', project: 'Choose project…' }[k] || 'Create';
  };
  sync();
  setTimeout(() => $('.nk-card.on', el)?.focus(), 30);
  el.addEventListener('click', (e) => { const c = e.target.closest('.nk-card'); if (!c || c.disabled) return; pick = c.dataset.kind; sync(); if (e.detail === 2) $('#nk-form', el).requestSubmit(); });
  el.addEventListener('dblclick', (e) => { const c = e.target.closest('.nk-card'); if (c && !c.disabled) { pick = c.dataset.kind; $('#nk-form', el).requestSubmit(); } });
  el.addEventListener('keydown', (e) => {
    if (e.target.matches('input, select')) { if (e.key === 'Enter' && e.target.tagName === 'INPUT') { e.preventDefault(); $('#nk-form', el).requestSubmit(); } return; }
    const cards = $$('.nk-card:not([disabled])', el);
    if (/^[1-9]$/.test(e.key)) { const c = $$('.nk-card', el)[+e.key - 1]; if (c && !c.disabled) { e.preventDefault(); pick = c.dataset.kind; sync(); c.focus(); } return; }
    if (['ArrowRight', 'ArrowLeft', 'ArrowDown', 'ArrowUp'].includes(e.key)) {
      e.preventDefault(); const i = Math.max(0, cards.findIndex((c) => c.dataset.kind === pick));
      const cols = getComputedStyle($('.nk-grid', el)).gridTemplateColumns.split(' ').length;
      const step = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: cols, ArrowUp: -cols }[e.key];
      const nx = cards[Math.max(0, Math.min(cards.length - 1, i + step))]; pick = nx.dataset.kind; sync(); nx.focus();
    }
    if (e.key === 'Enter' && e.target.closest('.nk-card')) { e.preventDefault(); $('#nk-form', el).requestSubmit(); }
  });
  $('#nk-form', el).onsubmit = async (e) => {
    e.preventDefault();
    const title = $('#nk-title', el).value.trim(); const folderId = $('#nk-folder', el).value || null; const k = pick;
    if (folderId && !canWriteFolder(folderId)) return toast('Unlock that vault first.', true);
    S.settings.lastNoteKind = k.startsWith('tpl:') ? 'note' : k; saveSettings();
    d.close();
    const at = (over) => { if (f.type !== 'folder' || (f.id || null) !== (over.folderId ?? folderId)) S.ui.filter = { type: 'folder', id: over.folderId ?? folderId }; return createNote({ folderId, title, ...over }); };
    if (k === 'note') return at({});
    if (k === 'task') return at({ isTodo: true, status: newTaskStatus(), due: $('#nk-due-in', el).value || '' });
    if (k === 'checklist') return at({ body: CHECKLIST_BODY, tags: ['checklist'] });
    if (k === 'sub') { const p = cur(); const nn = await newNoteNear(p, { sub: true }); if (nn && title) { nn.title = title; await saveNote(nn, { snapshot: false }); renderList(); renderEditor(); } return; }
    if (k === 'daily') { const dn = await getOrCreateDaily(); S.ui.filter = { type: 'folder', id: dn.folderId || null }; S.ui.view = 'notes'; return openNote(dn.id); }
    if (k === 'meeting') { const t = title || `Meeting notes ${ymd()}`; return at({ title: t, body: fillTemplate(MEETING_BODY, t), tags: ['meeting'] }); }
    if (k === 'cards') return at({ title: title || 'Flashcards', body: CARDS_BODY, tags: ['flashcards'] });
    if (k === 'capture') return quickCapture();
    if (k === 'project') return pickProjectForItem();
    if (k.startsWith('tpl:')) { const t = S.notes.get(k.slice(4)); const tt = title || `${t.title} ${ymd()}`; return at({ title: tt, body: fillTemplate(t.body, tt), tags: (t.tags || []).filter((x) => x !== 'template') }); }
  };
}
function pickProjectForItem() {
  const ps = [...S.projects.values()].sort((a, b) => a.name.localeCompare(b.name));
  if (ps.length === 1) return newItemDialog(ps[0]);
  showCtxMenu(ps.map((p) => ({ icon: p.icon || '◆', label: p.name, act: () => newItemDialog(p) })), { x: innerWidth / 2 - 130, y: 140 }, { title: 'Add an item to…' });
}
