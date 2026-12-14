/* ============================================================
   Board — your own columns (add, rename, recolor, reorder, delete),
   WIP limits, done columns, swimlanes, filters, sorting, quick add,
   card menu, priorities, checklist progress and keyboard moves.
   A task's column is stored in note.status (the column id).
   ============================================================ */
const PRIORITIES = [['urgent', 'Urgent', 8], ['high', 'High', 2], ['med', 'Medium', 4], ['low', 'Low', 1]]; // [key, label, colour index]
const PRI_RANK = { urgent: 0, high: 1, med: 2, low: 3, '': 4 };
const priOf = (k) => PRIORITIES.find((p) => p[0] === k);
const BOARD_COLORS = [1, 2, 3, 4, 5, 6, 7, 8];

function defaultBoard() {
  return {
    updatedAt: 0,
    columns: [
      { id: 'todo', name: 'To do', color: 1, wip: 0, done: false, strict: false },
      { id: 'doing', name: 'In progress', color: 4, wip: 0, done: false, strict: false },
      { id: 'done', name: 'Done', color: 3, wip: 0, done: true, strict: false },
    ],
    sort: 'manual', lane: 'none', density: 'comfy', hideDoneDays: 0, collapsed: {},
    filter: { q: '', due: '', pri: '', folder: '', tag: '' },
  };
}
function boardCfg() {
  if (!S.settings) return defaultBoard();
  const b = S.settings.board ||= defaultBoard();
  if (!Array.isArray(b.columns) || !b.columns.length) b.columns = defaultBoard().columns;
  b.filter = { ...defaultBoard().filter, ...(b.filter || {}) }; b.collapsed ||= {};
  b.sort ||= 'manual'; b.lane ||= 'none'; b.density ||= 'comfy';
  return b;
}
const boardCols = () => boardCfg().columns;
const colById = (id) => boardCols().find((c) => c.id === id);
const firstOpenCol = () => boardCols().find((c) => !c.done) || boardCols()[0];
const firstDoneCol = () => boardCols().find((c) => c.done) || null;
const newTaskStatus = () => firstOpenCol().id;
function colOf(n) { // the column a task shows in; unknown or stale ids fall back sensibly
  const c = colById(n.status);
  if (c && !!c.done === !!n.done) return c;
  if (n.done) return (c && c.done ? c : null) || firstDoneCol() || boardCols()[boardCols().length - 1];
  return c && !c.done ? c : firstOpenCol();
}
function applyTaskCol(n, colId) { // set column and the done flag together
  const c = colById(colId) || firstOpenCol();
  const was = !!n.done;
  n.status = c.id; n.done = !!c.done;
  if (n.done && !was) n.doneAt = now();
  if (!n.done) n.doneAt = 0;
  return c;
}
function statusForDone(n, done) { // used by calendar sync when a ✓ is added or removed remotely
  if (done) { const c = colById(n.status); return c && c.done ? c.id : (firstDoneCol()?.id || n.status); }
  const c = colById(n.status); return c && !c.done ? c.id : firstOpenCol().id;
}
async function saveBoard(rerender = true) { boardCfg().updatedAt = now(); await saveSettings(); if (rerender && S.ui.view === 'board') renderView(); }
const orderOf = (n) => (typeof n.boardOrder === 'number' ? n.boardOrder : n.createdAt || 0);
function checklist(n) { // [done, total] from "- [ ]" / "- [x]" lines
  let d = 0, t = 0; for (const m of String(n.body || '').matchAll(/^\s*[-*+] \[( |x|X)\]/gm)) { t++; if (m[1] !== ' ') d++; } return [d, t];
}
function addDays(k) { const d = new Date(); d.setDate(d.getDate() + k); return ymd(d); }
function weekEnd() { const d = new Date(); d.setDate(d.getDate() + ((7 - d.getDay()) % 7)); return ymd(d); }

/* ---------- which tasks show, and in what order ---------- */
function boardTasks() { return liveNotes().filter((n) => n.isTodo && !n.locked); }
function filterActive(b) { const f = b.filter; return !!(f.q || f.due || f.pri || f.folder || f.tag); }
function passFilter(n, b) {
  const f = b.filter; const today = ymd();
  if (f.q) { const q = f.q.toLowerCase(); if (!`${n.title} ${(n.tags || []).join(' ')} ${stripMd(n.body)}`.toLowerCase().includes(q)) return false; }
  if (f.pri) { if (f.pri === 'none' ? !!n.priority : n.priority !== f.pri) return false; }
  if (f.folder) { if (f.folder === 'none' ? !!n.folderId : !descendantIds(f.folder).includes(n.folderId)) return false; }
  if (f.tag && !(n.tags || []).includes(f.tag)) return false;
  if (f.due) {
    if (f.due === 'overdue' && !(n.due && n.due < today && !n.done)) return false;
    if (f.due === 'today' && n.due !== today) return false;
    if (f.due === 'week' && !(n.due && n.due >= today && n.due <= weekEnd())) return false;
    if (f.due === 'none' && n.due) return false;
    if (f.due === 'any' && !n.due) return false;
  }
  return true;
}
function sortCards(arr, b) {
  const by = {
    manual: (a, c) => orderOf(a) - orderOf(c),
    due: (a, c) => (a.due || '9999').localeCompare(c.due || '9999') || PRI_RANK[a.priority || ''] - PRI_RANK[c.priority || ''],
    priority: (a, c) => PRI_RANK[a.priority || ''] - PRI_RANK[c.priority || ''] || (a.due || '9999').localeCompare(c.due || '9999'),
    updated: (a, c) => c.updatedAt - a.updatedAt,
    title: (a, c) => (a.title || '').localeCompare(c.title || ''),
  }[b.sort] || ((a, c) => orderOf(a) - orderOf(c));
  return arr.sort(by);
}
function laneKey(n, b) { return b.lane === 'priority' ? (n.priority || '') : b.lane === 'notebook' ? (n.folderId || '') : '*'; }
function boardLanes(b, tasks) {
  if (b.lane === 'priority') return [...PRIORITIES.map(([k, l, c]) => ({ key: k, label: l, color: c })), { key: '', label: 'No priority', color: 0 }];
  if (b.lane === 'notebook') {
    const ids = new Set(tasks.map((n) => n.folderId || ''));
    if (S.settings.inboxFolder) ids.add(S.settings.inboxFolder);
    return [...ids].map((id) => ({ key: id, label: id ? folderPath(id) : 'No notebook', color: 0 })).sort((a, c) => (!a.key) - (!c.key) || a.label.localeCompare(c.label));
  }
  return [{ key: '*', label: '' }];
}

/* ---------- render ---------- */
let boardUI = { adding: null, addingCol: false, menu: null, showHidden: {} };
function viewBoard(V) {
  const b = boardCfg(); const cols = boardCols(); const today = ymd();
  const all = boardTasks();
  const shown = all.filter((n) => passFilter(n, b));
  const hideBefore = b.hideDoneDays ? now() - b.hideDoneDays * 864e5 : 0;
  const hidden = {}; // colId → count of old completed tasks hidden
  const visible = shown.filter((n) => { const c = colOf(n); if (hideBefore && c.done && !boardUI.showHidden[c.id] && (n.doneAt || n.updatedAt) < hideBefore) { hidden[c.id] = (hidden[c.id] || 0) + 1; return false; } return true; });
  const lanes = boardLanes(b, visible);
  const cells = {}; for (const n of visible) { const k = colOf(n).id + '|' + laneKey(n, b); (cells[k] ||= []).push(n); }
  for (const k in cells) sortCards(cells[k], b);
  const colCount = (c) => visible.filter((n) => colOf(n).id === c.id).length;
  const allCount = (c) => all.filter((n) => colOf(n).id === c.id).length;
  const overdue = all.filter((n) => !n.done && n.due && n.due < today).length;
  const dueToday = all.filter((n) => !n.done && n.due === today).length;
  const doneWeek = all.filter((n) => n.done && (n.doneAt || n.updatedAt) > now() - 7 * 864e5).length;
  const open = all.filter((n) => !n.done).length;
  const tagSet = [...new Set(all.flatMap((n) => n.tags || []))].sort();
  const sel = (key, opts, val, label) => `<label class="bd-sel"><span>${label}</span><select class="select" data-bset="${key}">${opts.map(([v, l]) => `<option value="${esc(v)}"${v === val ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select></label>`;
  const folderOpts = [['', 'All notebooks'], ['none', 'No notebook'], ...[...S.folders.values()].filter((f) => !f.vault || vaultUnlocked(f.id)).sort((a, c) => folderPath(a.id).localeCompare(folderPath(c.id))).map((f) => [f.id, folderPath(f.id)])];
  const gridCols = cols.map((c) => b.collapsed[c.id] ? '46px' : 'var(--bd-colw)').join(' ');

  const card = (n, c) => {
    const [cd, ct] = checklist(n); const p = priOf(n.priority);
    const snip = b.density === 'comfy' ? stripMd(n.body).replace(/\s+/g, ' ').trim().slice(0, 110) : '';
    const dueCls = n.done ? '' : n.due && n.due < today ? 'bad' : n.due === today ? 'amber' : '';
    const dueTxt = n.due ? (n.due === today ? 'Today' : n.due === addDays(1) ? 'Tomorrow' : shortDate(n.due) || n.due) : '';
    return `<div class="bcard${n.done ? ' done' : ''}${p ? ' pri-' + p[0] : ''}" draggable="true" tabindex="0" data-tid="${n.id}" style="--pc:var(--c${p ? p[2] : 1})" aria-label="${esc(n.title || 'Untitled')}, ${esc(c.name)}${p ? ', ' + p[1] + ' priority' : ''}${n.due ? ', due ' + esc(n.due) : ''}">
      <div class="bc-top"><button class="bc-check" data-bdone="${n.id}" aria-label="${n.done ? 'Mark not done' : 'Mark done'}" title="${n.done ? 'Mark not done' : 'Mark done'}">${n.done ? '✓' : ''}</button>
        <span class="bc-t">${esc(n.title || 'Untitled')}</span><button class="bc-more" data-bmenu="${n.id}" aria-label="Task options" title="Options">⋯</button></div>
      ${snip ? `<div class="bc-snip">${esc(snip)}</div>` : ''}
      ${ct ? `<div class="bc-prog" title="${cd} of ${ct} checklist items done"><i style="width:${Math.round(cd / ct * 100)}%"></i></div>` : ''}
      <div class="bc-meta">${p && b.lane !== 'priority' ? `<span class="bc-pri">${p[1]}</span>` : ''}${dueTxt ? `<span class="bc-due ${dueCls}" title="Due ${esc(n.due)}">◷ ${esc(dueTxt)}</span>` : ''}${ct ? `<span class="bc-cl${cd === ct ? ' all' : ''}">☑ ${cd}/${ct}</span>` : ''}${n.remindAt && !n.reminded && !n.done ? '<span title="Reminder set">🔔</span>' : ''}${n.calLink ? '<span title="Synced to your calendar">↻</span>' : ''}${n.folderId && b.lane !== 'notebook' && S.folders.get(n.folderId) ? `<span class="bc-nb">${esc(S.folders.get(n.folderId).name)}</span>` : ''}${(n.tags || []).slice(0, 3).map((t) => `<span class="bc-tag">#${esc(t)}</span>`).join('')}</div>
    </div>`;
  };
  const head = (c) => {
    const n = allCount(c); const vis = colCount(c); const over = c.wip && n > c.wip; const full = c.wip && n >= c.wip;
    if (b.collapsed[c.id]) return `<div class="bcol-h collapsed" data-colh="${c.id}" draggable="true" tabindex="0" style="--oc:var(--c${c.color})" title="${esc(c.name)} — click to expand, drag to move" aria-label="Column ${esc(c.name)} (collapsed). Alt+Left or Alt+Right moves it."><button class="bh-exp" data-bcol="expand" data-col="${c.id}" aria-label="Expand ${esc(c.name)}">›</button><span class="bh-vname">${esc(c.name)}</span><span class="bh-n${over ? ' over' : ''}">${n}</span></div>`;
    return `<div class="bcol-h" data-colh="${c.id}" draggable="true" tabindex="0" style="--oc:var(--c${c.color})" aria-label="Column ${esc(c.name)}. Drag to move, or Alt+Left and Alt+Right.">
      <span class="bh-grip" title="Drag to move this column" aria-hidden="true">⠿</span><span class="bh-name" data-bcol="rename" data-col="${c.id}" title="Double-click to rename">${esc(c.name)}</span>${c.done ? '<span class="bh-done" title="Tasks here count as done">✓</span>' : ''}
      <span class="bh-n${over ? ' over' : full ? ' full' : ''}" title="${c.wip ? `Work-in-progress limit ${c.wip}` : 'Tasks in this column'}">${filterActive(b) && vis !== n ? `${vis} of ${n}` : n}${c.wip ? ` / ${c.wip}` : ''}</span>
      <span class="bh-tools"><button class="btn ghost sm" data-bcol="add" data-col="${c.id}" aria-label="Add a task to ${esc(c.name)}" title="Add a task">+</button><button class="btn ghost sm" data-bcol="collapse" data-col="${c.id}" aria-label="Collapse ${esc(c.name)}" title="Collapse">‹</button><button class="btn ghost sm" data-bcol="menu" data-col="${c.id}" aria-label="${esc(c.name)} column settings" title="Column settings">⋯</button></span>
    </div>`;
  };
  const cell = (c, lane) => {
    const k = c.id + '|' + lane.key; const items = cells[k] || [];
    if (b.collapsed[c.id]) return `<div class="bcell collapsed" data-col="${c.id}" data-lane="${esc(lane.key)}" style="--oc:var(--c${c.color})"><span class="bh-vcount">${items.length || ''}</span></div>`;
    const adding = boardUI.adding === k;
    return `<div class="bcell" data-col="${c.id}" data-lane="${esc(lane.key)}" style="--oc:var(--c${c.color})">
      ${items.map((n) => card(n, c)).join('')}
      ${!items.length && !adding ? `<p class="bc-empty">${filterActive(b) ? 'No matching tasks' : 'Drop tasks here'}</p>` : ''}
      ${adding ? `<form class="bd-quick" data-qcol="${c.id}" data-qlane="${esc(lane.key)}"><textarea class="input" rows="2" id="bd-quick-in" placeholder="Task title  #tag  !high  @friday" aria-label="New task in ${esc(c.name)}"></textarea><div class="row small"><button class="btn sm primary" type="submit">Add</button><button class="btn sm ghost" type="button" data-bcol="cancel-add">Cancel</button><span class="muted bd-qhint">Enter adds · Shift+Enter adds and opens</span></div></form>`
        : `<button class="bcell-add" data-bcol="add" data-col="${c.id}" data-lane="${esc(lane.key)}">+ Add task</button>`}
      ${hidden[c.id] && lane === lanes[lanes.length - 1] ? `<button class="bc-hidden" data-bcol="showhidden" data-col="${c.id}">${hidden[c.id]} older completed task${hidden[c.id] === 1 ? '' : 's'} hidden · Show</button>` : ''}
    </div>`;
  };
  const firstDone = cols.findIndex((c) => c.done);
  const addColHead = boardUI.addingCol
    ? `<form class="bcol-tile bcol-new" id="bd-newcol">
        <span class="bt-plus" aria-hidden="true">+</span><b>New column</b>
        <input class="input" id="bd-newcol-in" placeholder="e.g. Review, Blocked, Waiting" maxlength="40" aria-label="New column name" required>
        <label class="bd-sel"><span>Position</span><select class="select" id="bd-newcol-pos" aria-label="Where to add it">
          ${firstDone > 0 ? `<option value="beforeDone">Before “${esc(cols[firstDone].name)}”</option>` : ''}<option value="end">At the end</option><option value="start">At the start</option>
          ${cols.map((c, i) => i === firstDone - 1 ? '' : `<option value="after:${c.id}">After “${esc(c.name)}”</option>`).join('')}</select></label>
        <div class="row"><button class="btn sm primary" type="submit">Add column</button><button class="btn sm ghost" type="button" data-bcol="cancel-col">Cancel</button></div>
        <span class="muted small">Enter adds · Esc cancels</span>
      </form>`
    : `<button class="bcol-tile" data-bcol="newcol" title="Add a column to the board">
        <span class="bt-plus" aria-hidden="true">+</span><b>Add column</b><span class="small">Review, Blocked, Waiting…</span></button>`;

  V.innerHTML = viewHead('Board', `<span class="muted small bd-headstat">${open} open · ${all.length} total</span><span style="margin-left:auto" class="row bd-headbtns"><button class="btn sm" data-bcol="arrange" title="Reorder or sort the columns">⇄ Arrange columns</button><button class="btn sm bd-addcol-btn" data-bcol="newcol" title="Add a column">+ Column</button><button class="btn sm primary" data-bcol="add" data-col="${firstOpenCol().id}">+ Task</button></span>`) + `
    <div class="view-body bd-body">
      <div class="bd-toolbar${boardUI.filtersOpen ? ' open' : ''}" role="search">
        <input class="input bd-q" type="search" data-bset="q" placeholder="Filter tasks…" value="${esc(b.filter.q)}" aria-label="Filter tasks">
        <button class="btn sm bd-ftoggle" data-bcol="filters" aria-expanded="${!!boardUI.filtersOpen}">Filters &amp; view${filterActive(b) ? ' •' : ''}</button>
        ${sel('due', [['', 'Any date'], ['overdue', 'Overdue'], ['today', 'Due today'], ['week', 'Due this week'], ['any', 'Has a due date'], ['none', 'No due date']], b.filter.due, 'Due')}
        ${sel('pri', [['', 'Any'], ...PRIORITIES.map(([k, l]) => [k, l]), ['none', 'None']], b.filter.pri, 'Priority')}
        ${sel('folder', folderOpts, b.filter.folder, 'Notebook')}
        ${tagSet.length ? sel('tag', [['', 'Any tag'], ...tagSet.map((t) => [t, '#' + t])], b.filter.tag, 'Tag') : ''}
        <span class="bd-sep"></span>
        ${sel('sort', [['manual', 'Manual (drag)'], ['due', 'Due date'], ['priority', 'Priority'], ['updated', 'Recently updated'], ['title', 'Title']], b.sort, 'Sort')}
        ${sel('lane', [['none', 'None'], ['priority', 'Priority'], ['notebook', 'Notebook']], b.lane, 'Swimlanes')}
        ${sel('hideDoneDays', [['0', 'Show all done'], ['7', 'Hide done > 7 days'], ['14', 'Hide done > 14 days'], ['30', 'Hide done > 30 days']], String(b.hideDoneDays || 0), 'Completed')}
        <button class="btn sm ghost" data-bcol="density" aria-pressed="${b.density === 'compact'}" title="Compact cards">${b.density === 'compact' ? '▤ Compact' : '▦ Comfortable'}</button>
      </div>
      <div class="bd-stats">
        <span><b>${open}</b> open</span>${overdue ? `<button class="bd-stat bad" data-bquick="overdue"><b>${overdue}</b> overdue</button>` : ''}${dueToday ? `<button class="bd-stat amber" data-bquick="today"><b>${dueToday}</b> due today</button>` : ''}<span><b>${doneWeek}</b> done this week</span>
        ${filterActive(b) ? `<span class="bd-filtered">Showing ${shown.length} of ${all.length} · <button class="linkbtn" data-bcol="clearfilter">Clear filters</button></span>` : ''}
        <span class="bd-keys muted">Drag cards or columns · ${K('Alt', '←')}${K('→')} move · ${K('Alt', '↑')}${K('↓')} reorder · ${K('.')} options</span>
      </div>
      <div class="bd${b.density === 'compact' ? ' compact' : ''}${b.lane !== 'none' ? ' laned' : ''}" data-keep="board">
        <div class="bd-grid" style="--bd-cols:${gridCols}">
          ${cols.map(head).join('')}${addColHead}<div class="bcol-line" aria-hidden="true"></div>
          ${lanes.map((lane) => `${b.lane !== 'none' ? `<div class="blane-h" style="--lc:var(--c${lane.color || 1})"><span class="${lane.color ? 'bl-dot' : ''}"></span>${esc(lane.label)}<span class="muted">${visible.filter((n) => laneKey(n, b) === lane.key).length}</span></div>` : ''}${cols.map((c) => cell(c, lane)).join('')}<div class="bcell-pad" aria-hidden="true"></div>`).join('')}
        </div>
      </div>
      ${!all.length ? `<div class="empty" style="margin-top:12px"><h3>No tasks yet</h3><p>Click <b>+ Add task</b> under a column, or tick <b>Task</b> on any note. Quick add understands <code>#tag</code>, <code>!high</code> and <code>@tomorrow</code>.</p></div>` : ''}
    </div>`;
  const qi = $('#bd-quick-in', V); if (qi) qi.focus();
  const ci = $('#bd-newcol-in', V); if (ci) { ci.focus(); ci.closest('.bcol-tile')?.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }
  if (boardUI.focusCol) { const h = $(`.bcol-h[data-colh="${boardUI.focusCol}"]`, V); boardUI.focusCol = null; h?.focus(); h?.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }
  if (boardUI.focus) { const f = $(`.bcard[data-tid="${boardUI.focus}"]`, V); boardUI.focus = null; f?.focus(); f?.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }
}

/* ---------- quick add: "Title #tag !high @tomorrow" ---------- */
function parseQuickTask(text) {
  let s = ' ' + text.replace(/\s+/g, ' ') + ' '; const out = { tags: [], priority: '', due: '' };
  s = s.replace(/\s#([\p{L}\p{N}_/-]+)/gu, (m, t) => { out.tags.push(t.toLowerCase()); return ' '; });
  s = s.replace(/\s!(urgent|high|med|medium|low|1|2|3|4)\b/gi, (m, p) => { p = p.toLowerCase(); out.priority = { medium: 'med', 1: 'urgent', 2: 'high', 3: 'med', 4: 'low' }[p] || p; return ' '; });
  const days = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
  s = s.replace(/\s@(today|tomorrow|tmr|next ?week|\d{4}-\d{2}-\d{2}|\d{1,2}\/\d{1,2}|(?:sun|mon|tue|wed|thu|fri|sat)[a-z]*)\b/gi, (m, d) => {
    d = d.toLowerCase().replace(' ', '');
    if (d === 'today') out.due = ymd(); else if (d === 'tomorrow' || d === 'tmr') out.due = addDays(1); else if (d === 'nextweek') out.due = addDays(7);
    else if (/^\d{4}-/.test(d)) out.due = d;
    else if (d.includes('/')) { const [mo, da] = d.split('/').map(Number); const y = new Date().getFullYear(); let k = `${y}-${pad2(mo)}-${pad2(da)}`; if (k < ymd()) k = `${y + 1}-${pad2(mo)}-${pad2(da)}`; out.due = k; }
    else { const i = days.indexOf(d.slice(0, 3)); const dd = new Date(); let diff = (i - dd.getDay() + 7) % 7; if (!diff) diff = 7; out.due = addDays(diff); }
    return ' ';
  });
  out.title = s.trim(); return out;
}
async function quickAddTask(colId, lane, text, open) {
  const b = boardCfg(); const q = parseQuickTask(text); if (!q.title) return;
  const over = { isTodo: true, title: q.title.slice(0, 200), tags: q.tags, priority: q.priority, due: q.due };
  if (b.lane === 'priority' && lane !== '*' && !q.priority) over.priority = lane;
  if (b.lane === 'notebook' && lane !== '*') over.folderId = lane || null;
  else over.folderId = S.ui.filter.type === 'folder' && S.ui.filter.id ? S.ui.filter.id : (S.settings.inboxFolder || null);
  if (over.folderId && isVaultFolder(over.folderId) && !vaultUnlocked(over.folderId)) { toast('That vault is locked. Unlock it first.', true); return; }
  const n = newNote(over); applyTaskCol(n, colId);
  const inCol = boardTasks().filter((x) => colOf(x).id === n.status);
  n.boardOrder = inCol.length ? Math.max(...inCol.map(orderOf)) + 1000 : now();
  await saveNote(n, { snapshot: false });
  const c = colById(n.status); const cnt = boardTasks().filter((x) => colOf(x).id === c.id).length;
  if (c.wip && cnt > c.wip) toast(`“${c.name}” is over its limit of ${c.wip}.`, true, 3500);
  renderRail();
  if (open) { boardUI.adding = null; return openNote(n.id); }
  renderView();
}

/* ---------- moving cards ---------- */
async function moveCard(id, { col, lane, before } = {}) {
  const n = S.notes.get(id); if (!n) return;
  const b = boardCfg(); const from = colOf(n);
  const target = col ? colById(col) : from;
  if (target.id !== from.id && target.wip) {
    const cnt = boardTasks().filter((x) => colOf(x).id === target.id).length;
    if (cnt >= target.wip) { if (target.strict) { toast(`“${target.name}” is full (limit ${target.wip}). Finish or move a task first.`, true, 4000); return; } toast(`“${target.name}” is now over its limit of ${target.wip}.`, true, 3000); }
  }
  if (target.id !== from.id) applyTaskCol(n, target.id);
  if (lane !== undefined && lane !== '*' && b.lane !== 'none') {
    if (b.lane === 'priority') n.priority = lane;
    if (b.lane === 'notebook' && (n.folderId || '') !== lane) {
      if (lane && isVaultFolder(lane) && !vaultUnlocked(lane)) { toast('That vault is locked. Unlock it first.', true); return; }
      n.folderId = lane || null;
    }
  }
  if (b.sort === 'manual' && before !== undefined) { // place it among its new neighbours
    const peers = sortCards(boardTasks().filter((x) => x.id !== n.id && colOf(x).id === colOf(n).id && laneKey(x, b) === laneKey(n, b)), b);
    const i = before ? peers.findIndex((x) => x.id === before) : peers.length;
    const prev = peers[i - 1], next = peers[i];
    n.boardOrder = prev && next ? (orderOf(prev) + orderOf(next)) / 2 : prev ? orderOf(prev) + 1000 : next ? orderOf(next) - 1000 : now();
  }
  await saveNote(n, { snapshot: false });
  boardUI.focus = n.id; renderView(); renderRail();
}
async function toggleCardDone(id) {
  const n = S.notes.get(id); if (!n) return;
  const c = n.done ? firstOpenCol() : firstDoneCol();
  if (!c) { toast('Add a column marked “Tasks here are done” first (column settings ⋯).', true, 4500); return; }
  return moveCard(id, { col: c.id });
}

/* ---------- column settings ---------- */
function newColumnId() { let id; do id = 'c' + uid().slice(0, 7); while (colById(id)); return id; }
async function addColumn(name, pos = 'beforeDone') {
  name = name.trim().slice(0, 40); if (!name) return;
  const b = boardCfg(); const done = b.columns.filter((c) => c.done);
  const used = new Set(b.columns.map((c) => c.color)); const color = BOARD_COLORS.find((k) => !used.has(k)) || BOARD_COLORS[b.columns.length % 8];
  const col = { id: newColumnId(), name, color, wip: 0, done: false, strict: false };
  let at = b.columns.length; // default: before the first "done" column, so work flows left to right
  if (pos === 'beforeDone' && done.length) at = b.columns.indexOf(done[0]);
  else if (pos === 'start') at = 0;
  else if (pos.startsWith('after:')) { const i = b.columns.findIndex((c) => c.id === pos.slice(6)); if (i >= 0) at = i + 1; }
  b.columns.splice(at, 0, col); boardUI.addingCol = false; boardUI.focusCol = col.id;
  await saveBoard(); toast(`Added column “${name}”`);
}
async function moveColumn(id, toIndex) {
  const b = boardCfg(); const c = colById(id); if (!c) return;
  const from = b.columns.indexOf(c); toIndex = Math.max(0, Math.min(b.columns.length - 1, toIndex)); if (from === toIndex) return;
  b.columns.splice(from, 1); b.columns.splice(toIndex, 0, c); boardUI.focusCol = id;
  await saveBoard();
}

/* ---------- arrange (reorder / sort) all columns ---------- */
function arrangeDialog() {
  const b = boardCfg(); let order = b.columns.map((c) => c.id);
  const counts = {}; for (const n of boardTasks()) { const k = colOf(n).id; counts[k] = (counts[k] || 0) + 1; }
  const d = openDialog(`${dlgHead('Arrange columns')}
    <div class="dialog-b">
      <p class="small muted" style="margin:0">Drag the rows, use the arrows, or pick a quick sort. Nothing changes until you click <b>Save order</b>.</p>
      <div class="row ar-sorts"><span class="gp-lbl">Quick sort</span>
        <button class="btn sm" data-ar="az">A → Z</button><button class="btn sm" data-ar="za">Z → A</button>
        <button class="btn sm" data-ar="most">Most tasks first</button><button class="btn sm" data-ar="fewest">Fewest tasks first</button>
        <button class="btn sm" data-ar="flow">Open first, done last</button><button class="btn sm" data-ar="reverse">Reverse</button><button class="btn sm ghost" data-ar="reset">Undo changes</button></div>
      <ol class="ar-list" id="ar-list"></ol>
    </div>
    <div class="dialog-f"><button class="btn" data-close>Cancel</button><button class="btn primary" id="ar-save">Save order</button></div>`);
  const el = d.el; const list = $('#ar-list', el); const orig = [...order];
  const draw = (focusId) => {
    list.innerHTML = order.map((id, i) => { const c = colById(id); return `<li class="ar-row" draggable="true" data-arid="${id}" style="--oc:var(--c${c.color})">
      <span class="ar-grip" aria-hidden="true">⠿</span><span class="ar-num">${i + 1}</span><span class="ar-sw"></span><span class="ar-name">${esc(c.name)}${c.done ? ' <span class="bh-done">✓</span>' : ''}</span><span class="ar-n muted">${counts[id] || 0} task${counts[id] === 1 ? '' : 's'}</span>
      <button class="btn ghost sm" data-arm="-1" aria-label="Move ${esc(c.name)} up"${i === 0 ? ' disabled' : ''}>↑</button><button class="btn ghost sm" data-arm="1" aria-label="Move ${esc(c.name)} down"${i === order.length - 1 ? ' disabled' : ''}>↓</button></li>`; }).join('');
    if (focusId) $(`[data-arid="${focusId}"] [data-arm]:not([disabled])`, list)?.focus();
  };
  draw();
  const name = (id) => colById(id).name.toLowerCase();
  el.addEventListener('click', (e) => {
    const s = e.target.closest('[data-ar]');
    if (s) {
      const k = s.dataset.ar;
      if (k === 'az') order.sort((a, c) => name(a).localeCompare(name(c)));
      if (k === 'za') order.sort((a, c) => name(c).localeCompare(name(a)));
      if (k === 'most') order.sort((a, c) => (counts[c] || 0) - (counts[a] || 0));
      if (k === 'fewest') order.sort((a, c) => (counts[a] || 0) - (counts[c] || 0));
      if (k === 'flow') order = [...order.filter((id) => !colById(id).done), ...order.filter((id) => colById(id).done)];
      if (k === 'reverse') order.reverse();
      if (k === 'reset') order = [...orig];
      return draw();
    }
    const m = e.target.closest('[data-arm]');
    if (m) { const id = m.closest('[data-arid]').dataset.arid; const i = order.indexOf(id); const j = i + +m.dataset.arm; if (j < 0 || j >= order.length) return; order.splice(i, 1); order.splice(j, 0, id); draw(id); }
  });
  let dragAr = null;
  list.addEventListener('dragstart', (e) => { const r = e.target.closest('[data-arid]'); if (!r) return; dragAr = r.dataset.arid; e.dataTransfer.setData('text/plain', 'ar:' + dragAr); e.dataTransfer.effectAllowed = 'move'; setTimeout(() => r.classList.add('dragging'), 0); });
  list.addEventListener('dragend', () => { dragAr = null; $$('.ar-row', list).forEach((r) => r.classList.remove('dragging', 'ar-above', 'ar-below')); });
  list.addEventListener('dragover', (e) => { if (!dragAr) return; const r = e.target.closest('[data-arid]'); if (!r) return; e.preventDefault(); const bx = r.getBoundingClientRect(); const above = e.clientY < bx.top + bx.height / 2; $$('.ar-row', list).forEach((x) => x.classList.remove('ar-above', 'ar-below')); if (r.dataset.arid !== dragAr) r.classList.add(above ? 'ar-above' : 'ar-below'); });
  list.addEventListener('drop', (e) => { if (!dragAr) return; e.preventDefault(); const r = e.target.closest('[data-arid]'); if (!r || r.dataset.arid === dragAr) return; const above = r.classList.contains('ar-above'); order = order.filter((x) => x !== dragAr); const k = order.indexOf(r.dataset.arid); order.splice(above ? k : k + 1, 0, dragAr); const id = dragAr; dragAr = null; draw(id); });
  $('#ar-save', el).onclick = async () => { const map = new Map(b.columns.map((c) => [c.id, c])); b.columns = order.map((id) => map.get(id)); d.close(); await saveBoard(); toast('Column order saved'); };
}
function columnDialog(id) {
  const b = boardCfg(); const c = colById(id); if (!c) return;
  const i = b.columns.indexOf(c); const tasks = boardTasks().filter((n) => colOf(n).id === c.id);
  const others = b.columns.filter((x) => x.id !== c.id);
  const d = openDialog(`${dlgHead('Column settings')}
    <form class="dialog-b" id="cd-form">
      <label class="gp-field"><span class="gp-lbl">Name</span><input class="input" id="cd-name" value="${esc(c.name)}" maxlength="40" required></label>
      <div class="gp-field"><span class="gp-lbl">Colour</span><div class="bd-swatches">${BOARD_COLORS.map((k) => `<label class="bd-sw" style="--oc:var(--c${k})"><input type="radio" name="cd-color" value="${k}"${c.color === k ? ' checked' : ''}><span aria-label="Colour ${k}"></span></label>`).join('')}</div></div>
      <div class="gp-two">
        <label class="gp-field"><span class="gp-lbl">Work-in-progress limit</span><input class="input" type="number" min="0" max="999" id="cd-wip" value="${c.wip || 0}"><small class="muted">0 = no limit</small></label>
        <div class="gp-field"><span class="gp-lbl">Position</span><div class="row"><button type="button" class="btn sm" id="cd-left"${i === 0 ? ' disabled' : ''}>← Left</button><button type="button" class="btn sm" id="cd-right"${i === b.columns.length - 1 ? ' disabled' : ''}>Right →</button></div></div>
      </div>
      <label class="gp-chk"><input type="checkbox" id="cd-done"${c.done ? ' checked' : ''}><span>Tasks here are done<small>Moving a task here completes it; moving it out reopens it. Calendar sync and “is:done” search follow this.</small></span></label>
      <label class="gp-chk"><input type="checkbox" id="cd-strict"${c.strict ? ' checked' : ''}><span>Block moves when the limit is reached<small>Otherwise the count turns red as a warning.</small></span></label>
      ${c.done && tasks.length ? `<div class="row"><button type="button" class="btn sm" id="cd-clear">Move ${tasks.length} completed task${tasks.length === 1 ? '' : 's'} to the trash…</button></div>` : ''}
      <fieldset class="cd-danger"><legend>Delete column</legend>
        ${others.length ? `${tasks.length ? `<label class="row small">Move its ${tasks.length} task${tasks.length === 1 ? '' : 's'} to <select class="select" id="cd-moveto" style="width:auto">${others.map((x) => `<option value="${x.id}">${esc(x.name)}</option>`).join('')}</select></label>` : '<p class="small muted" style="margin:0">This column is empty.</p>'}
        <button type="button" class="btn sm danger" id="cd-del">Delete “${esc(c.name)}”</button>` : '<p class="small muted" style="margin:0">A board needs at least one column.</p>'}
      </fieldset>
    </form>
    <div class="dialog-f"><button class="btn" data-close>Cancel</button><button class="btn primary" form="cd-form">Save</button></div>`);
  const el = d.el;
  const move = async (dir) => { const j = b.columns.indexOf(c); const k = j + dir; if (k < 0 || k >= b.columns.length) return; b.columns.splice(j, 1); b.columns.splice(k, 0, c); d.close(); await saveBoard(); columnDialog(c.id); };
  $('#cd-left', el).onclick = () => move(-1); $('#cd-right', el).onclick = () => move(1);
  $('#cd-form', el).onsubmit = async (e) => {
    e.preventDefault();
    const name = $('#cd-name', el).value.trim(); if (!name) return;
    const wasDone = !!c.done; c.name = name.slice(0, 40); c.color = +($('input[name="cd-color"]:checked', el)?.value || c.color);
    c.wip = Math.max(0, Math.min(999, parseInt($('#cd-wip', el).value, 10) || 0)); c.done = $('#cd-done', el).checked; c.strict = $('#cd-strict', el).checked;
    d.close();
    if (wasDone !== c.done) { // keep each task's done flag in step with its column
      for (const n of tasks) { applyTaskCol(n, c.id); await saveNote(n, { snapshot: false }); }
      if (tasks.length) toast(`${tasks.length} task${tasks.length === 1 ? '' : 's'} ${c.done ? 'marked done' : 'reopened'}`);
    }
    await saveBoard(); renderRail();
  };
  $('#cd-clear', el)?.addEventListener('click', () => { d.close(); confirmDialog('Move completed tasks to the trash?', `${tasks.length} task${tasks.length === 1 ? '' : 's'} in “${c.name}” will move to the trash. You can restore them from there.`, 'Move to trash', async () => { const t = now(); for (const n of tasks) { n.deleted = t; await saveNote(n, { snapshot: false, touch: false }); } toast(`Moved ${tasks.length} to the trash`); renderView(); renderRail(); }); });
  $('#cd-del', el)?.addEventListener('click', () => {
    const to = $('#cd-moveto', el)?.value; const dest = to ? colById(to) : null; d.close();
    confirmDialog(`Delete the “${c.name}” column?`, tasks.length ? `Its ${tasks.length} task${tasks.length === 1 ? '' : 's'} will move to “${dest.name}”. No notes are deleted.` : 'The column is empty. No notes are affected.', 'Delete column', async () => {
      for (const n of tasks) { applyTaskCol(n, dest.id); await saveNote(n, { snapshot: false }); }
      b.columns = b.columns.filter((x) => x.id !== c.id); delete b.collapsed[c.id];
      await saveBoard(); renderRail(); toast(`Deleted column “${c.name}”${tasks.length ? ` · ${tasks.length} moved to “${dest.name}”` : ''}`);
    });
  });
}
function renameColumnInline(id, el) {
  const c = colById(id); if (!c || !el) return;
  const inp = document.createElement('input'); inp.className = 'input bh-rename'; inp.value = c.name; inp.maxLength = 40; inp.setAttribute('aria-label', 'Column name');
  el.replaceWith(inp); inp.focus(); inp.select();
  let done = false;
  const finish = async (save) => { if (done) return; done = true; const v = inp.value.trim(); if (save && v && v !== c.name) { c.name = v.slice(0, 40); await saveBoard(); } else renderView(); };
  inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); finish(true); } if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); finish(false); } });
  inp.addEventListener('blur', () => finish(true));
}

/* ---------- card menu ---------- */
function closeCardMenu() { boardUI.menu?.remove(); boardUI.menu = null; }
function cardMenu(id, anchor) {
  closeCardMenu();
  const n = S.notes.get(id); if (!n) return; const cur0 = colOf(n);
  const m = document.createElement('div'); m.className = 'bmenu'; m.setAttribute('role', 'menu');
  m.innerHTML = `<div class="bm-h">${esc(n.title || 'Untitled')}</div>
    <button data-bm="open" role="menuitem">Open note <kbd>Enter</kbd></button>
    <div class="bm-sec">Move to</div><div class="bm-row">${boardCols().map((c) => `<button data-bm="col" data-v="${c.id}" class="bm-chip${c.id === cur0.id ? ' on' : ''}" style="--oc:var(--c${c.color})">${esc(c.name)}</button>`).join('')}</div>
    <div class="bm-sec">Priority</div><div class="bm-row">${PRIORITIES.map(([k, l, col]) => `<button data-bm="pri" data-v="${k}" class="bm-chip${n.priority === k ? ' on' : ''}" style="--oc:var(--c${col})">${l}</button>`).join('')}<button data-bm="pri" data-v="" class="bm-chip${!n.priority ? ' on' : ''}">None</button></div>
    <div class="bm-sec">Due</div><div class="bm-row"><button data-bm="due" data-v="${ymd()}" class="bm-chip">Today</button><button data-bm="due" data-v="${addDays(1)}" class="bm-chip">Tomorrow</button><button data-bm="due" data-v="${addDays(7)}" class="bm-chip">In a week</button><input type="date" class="input bm-date" value="${esc(n.due || '')}" aria-label="Due date">${n.due ? '<button data-bm="due" data-v="" class="bm-chip">Clear</button>' : ''}</div>
    <div class="bm-sep"></div>
    <button data-bm="top" role="menuitem">Move to top of column</button>
    <button data-bm="dup" role="menuitem">Duplicate</button>
    <button data-bm="trash" role="menuitem" class="bm-bad">Move to trash</button>`;
  document.body.appendChild(m); boardUI.menu = m;
  const r = anchor.getBoundingClientRect(); const w = m.offsetWidth, h = m.offsetHeight;
  m.style.left = Math.max(8, Math.min(innerWidth - w - 8, r.right - w)) + 'px';
  m.style.top = (r.bottom + h + 8 > innerHeight ? Math.max(8, r.top - h - 4) : r.bottom + 4) + 'px';
  m.querySelector('button')?.focus();
  const act = async (e) => {
    const bt = e.target.closest('[data-bm]'); if (!bt) return; const v = bt.dataset.v; closeCardMenu();
    if (bt.dataset.bm === 'open') return openNote(id);
    if (bt.dataset.bm === 'col') return moveCard(id, { col: v });
    if (bt.dataset.bm === 'pri') { n.priority = v; await saveNote(n, { snapshot: false }); boardUI.focus = id; return renderView(); }
    if (bt.dataset.bm === 'due') { n.due = v; await saveNote(n, { snapshot: false }); boardUI.focus = id; return renderView(); }
    if (bt.dataset.bm === 'top') { const b = boardCfg(); const peers = boardTasks().filter((x) => x.id !== id && colOf(x).id === colOf(n).id); n.boardOrder = (peers.length ? Math.min(...peers.map(orderOf)) : now()) - 1000; await saveNote(n, { snapshot: false }); if (b.sort !== 'manual') toast('Sort is not Manual, so the order shown follows the sort.'); boardUI.focus = id; return renderView(); }
    if (bt.dataset.bm === 'dup') { const c = newNote({ ...structuredClone({ title: n.title, body: n.body, tags: n.tags, priority: n.priority, due: n.due, folderId: n.folderId }), isTodo: true, title: (n.title || 'Untitled') + ' (copy)' }); applyTaskCol(c, colOf(n).id); c.boardOrder = orderOf(n) + 0.5; await saveNote(c, { snapshot: false }); boardUI.focus = c.id; renderRail(); return renderView(); }
    if (bt.dataset.bm === 'trash') { n.deleted = now(); await saveNote(n, { snapshot: false, touch: false }); toast('Moved to trash'); renderRail(); return renderView(); }
  };
  m.addEventListener('click', act);
  $('.bm-date', m).addEventListener('change', async (e) => { n.due = e.target.value; closeCardMenu(); await saveNote(n, { snapshot: false }); boardUI.focus = id; renderView(); });
  m.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closeCardMenu(); $(`.bcard[data-tid="${id}"]`)?.focus(); } });
  setTimeout(() => document.addEventListener('pointerdown', function off(e) { if (!m.contains(e.target)) { closeCardMenu(); document.removeEventListener('pointerdown', off, true); } }, true), 0);
}

/* ---------- events ---------- */
function boardEvents() {
  const V = $('#view');
  const onBoard = () => S.ui.view === 'board';
  V.addEventListener('click', async (e) => {
    if (!onBoard()) return;
    const q = e.target.closest('[data-bquick]'); if (q) { boardCfg().filter.due = boardCfg().filter.due === q.dataset.bquick ? '' : q.dataset.bquick; return saveBoard(); }
    const done = e.target.closest('[data-bdone]'); if (done) { e.stopPropagation(); return toggleCardDone(done.dataset.bdone); }
    const more = e.target.closest('[data-bmenu]'); if (more) { e.stopPropagation(); return cardMenu(more.dataset.bmenu, more); }
    const bc = e.target.closest('[data-bcol]');
    if (bc) {
      const b = boardCfg(); const id = bc.dataset.col;
      switch (bc.dataset.bcol) {
        case 'add': boardUI.adding = id + '|' + (bc.dataset.lane === undefined ? boardLanes(b, boardTasks())[0].key : bc.dataset.lane); /* header buttons use the first lane */ if (b.collapsed[id]) { delete b.collapsed[id]; await saveBoard(false); } return renderView();
        case 'cancel-add': boardUI.adding = null; return renderView();
        case 'menu': return columnDialog(id);
        case 'collapse': b.collapsed[id] = true; return saveBoard();
        case 'expand': delete b.collapsed[id]; return saveBoard();
        case 'newcol': boardUI.addingCol = true; return renderView();
        case 'arrange': return arrangeDialog();
        case 'cancel-col': boardUI.addingCol = false; return renderView();
        case 'clearfilter': b.filter = defaultBoard().filter; return saveBoard();
        case 'filters': boardUI.filtersOpen = !boardUI.filtersOpen; return renderView();
        case 'density': b.density = b.density === 'compact' ? 'comfy' : 'compact'; return saveBoard();
        case 'showhidden': boardUI.showHidden[id] = true; return renderView();
        case 'rename': return; // double-click
      }
      return;
    }
    const card = e.target.closest('.bcard'); if (card && !e.target.closest('button,input,select,textarea')) return openNote(card.dataset.tid);
    const ch = e.target.closest('.bcol-h.collapsed'); if (ch) { delete boardCfg().collapsed[ch.dataset.colh]; return saveBoard(); }
  });
  V.addEventListener('dblclick', (e) => { if (!onBoard()) return; const n = e.target.closest('[data-bcol="rename"]'); if (n) renameColumnInline(n.dataset.col, n); });
  V.addEventListener('contextmenu', (e) => { if (!onBoard()) return; const c = e.target.closest('.bcard'); if (c) { e.preventDefault(); cardMenu(c.dataset.tid, c); } });
  const setFilter = debounce(async (k, v) => { boardCfg().filter[k] = v; await saveBoard(false); const pos = $('.bd-q', V)?.selectionStart; renderView(); const qi = $('.bd-q', V); if (qi && k === 'q') { qi.focus(); qi.setSelectionRange(pos, pos); } }, 200);
  V.addEventListener('input', (e) => { if (onBoard() && e.target.dataset.bset === 'q') setFilter('q', e.target.value); });
  V.addEventListener('change', async (e) => {
    if (!onBoard()) return; const k = e.target.dataset.bset; if (!k || k === 'q') return; const b = boardCfg();
    if (['due', 'pri', 'folder', 'tag'].includes(k)) b.filter[k] = e.target.value;
    else if (k === 'hideDoneDays') { b.hideDoneDays = +e.target.value; boardUI.showHidden = {}; }
    else b[k] = e.target.value;
    await saveBoard();
  });
  V.addEventListener('submit', async (e) => {
    if (!onBoard()) return;
    if (e.target.id === 'bd-newcol') { e.preventDefault(); return addColumn($('#bd-newcol-in', V).value, $('#bd-newcol-pos', V)?.value || 'beforeDone'); }
    const f = e.target.closest('.bd-quick'); if (!f) return; e.preventDefault();
    const ta = $('textarea', f); const t = ta.value.trim(); if (!t) return;
    await quickAddTask(f.dataset.qcol, f.dataset.qlane, t, false);
  });
  V.addEventListener('keydown', async (e) => {
    if (!onBoard()) return;
    if (e.target.id === 'bd-quick-in') {
      if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); const f = e.target.closest('.bd-quick'); const t = e.target.value.trim(); if (t) await quickAddTask(f.dataset.qcol, f.dataset.qlane, t, e.shiftKey); }
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); boardUI.adding = null; renderView(); }
      return;
    }
    if (e.target.id === 'bd-newcol-in' && e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); boardUI.addingCol = false; return renderView(); }
    const colh = e.target.closest?.('.bcol-h[data-colh]');
    if (colh && e.target === colh) { // keyboard: move a column
      const id = colh.dataset.colh; const i = boardCols().findIndex((c) => c.id === id);
      if (e.altKey && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) { e.preventDefault(); return moveColumn(id, i + (e.key === 'ArrowLeft' ? -1 : 1)); }
      if (e.altKey && (e.key === 'Home' || e.key === 'End')) { e.preventDefault(); return moveColumn(id, e.key === 'Home' ? 0 : boardCols().length - 1); }
      if (e.key === 'Enter' || e.key === '.') { e.preventDefault(); return columnDialog(id); }
      return;
    }
    const card = e.target.closest?.('.bcard'); if (!card || e.target !== card) return;
    const id = card.dataset.tid; const n = S.notes.get(id); const b = boardCfg();
    if (e.key === 'Enter') { e.preventDefault(); return openNote(id); }
    if (e.key === '.' || e.key === 'ContextMenu' || (e.shiftKey && e.key === 'F10')) { e.preventDefault(); return cardMenu(id, card); }
    if (e.altKey && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
      e.preventDefault(); const cols = boardCols(); const i = cols.indexOf(colOf(n)); const j = i + (e.key === 'ArrowLeft' ? -1 : 1);
      if (j >= 0 && j < cols.length) return moveCard(id, { col: cols[j].id, before: null });
      return;
    }
    if (e.altKey && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
      e.preventDefault(); if (b.sort !== 'manual') return toast('Set Sort to “Manual (drag)” to reorder cards.');
      const peers = $$(`.bcell[data-col="${colOf(n).id}"][data-lane="${CSS.escape(laneKey(n, b))}"] .bcard`, V).map((x) => x.dataset.tid);
      const i = peers.indexOf(id);
      if (e.key === 'ArrowUp' && i > 0) return moveCard(id, { before: peers[i - 1] });
      if (e.key === 'ArrowDown' && i < peers.length - 1) return moveCard(id, { before: peers[i + 2] || null });
      return;
    }
    if (!e.altKey && !e.ctrlKey && !e.metaKey && ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) { // move focus between cards
      e.preventDefault(); const cards = $$('.bcard', V); const r0 = card.getBoundingClientRect(); let best = null, bd = 1e9;
      for (const c of cards) { if (c === card) continue; const r = c.getBoundingClientRect(); const dx = r.left - r0.left, dy = r.top - r0.top;
        const ok = { ArrowUp: dy < -4 && Math.abs(dx) < 40, ArrowDown: dy > 4 && Math.abs(dx) < 40, ArrowLeft: dx < -40, ArrowRight: dx > 40 }[e.key]; if (!ok) continue;
        const dist = Math.abs(dx) * (e.key.includes('Up') || e.key.includes('Down') ? 4 : 1) + Math.abs(dy) * (e.key.includes('Left') || e.key.includes('Right') ? 2 : 1); if (dist < bd) { bd = dist; best = c; } }
      best?.focus(); best?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    }
  });

  /* drag and drop: cards between cells (with a drop line); whole columns between columns (with an insertion bar) */
  let dragKind = null, dragId = null, colDrop = null; const line = document.createElement('div'); line.className = 'bdrop-line';
  const colEls = (id) => $$(`.bcol-h[data-colh="${CSS.escape(id)}"], .bcell[data-col="${CSS.escape(id)}"]`, V);
  const clearDrop = () => { line.remove(); colDrop = null; $('.bcol-line', V)?.classList.remove('on'); $$('.bcell.drop', V).forEach((x) => x.classList.remove('drop')); };
  V.addEventListener('dragstart', (e) => {
    if (!onBoard()) return;
    const card = e.target.closest?.('.bcard'); const head = e.target.closest?.('.bcol-h[data-colh]');
    if (card) { dragKind = 'card'; dragId = card.dataset.tid; e.dataTransfer.setData('text/plain', dragId); e.dataTransfer.effectAllowed = 'move'; setTimeout(() => card.classList.add('dragging'), 0); }
    else if (head) {
      dragKind = 'col'; dragId = head.dataset.colh; e.dataTransfer.setData('text/plain', 'col:' + dragId); e.dataTransfer.effectAllowed = 'move';
      try { const r = head.getBoundingClientRect(); e.dataTransfer.setDragImage(head, Math.min(60, r.width / 2), 18); } catch {}
      setTimeout(() => { colEls(dragId).forEach((x) => x.classList.add('col-dragging')); $('.bd', V)?.classList.add('col-drag'); }, 0);
    }
  });
  V.addEventListener('dragend', () => { if (!onBoard()) return; $$('.dragging, .col-dragging', V).forEach((x) => x.classList.remove('dragging', 'col-dragging')); $('.bd', V)?.classList.remove('col-drag'); clearDrop(); dragKind = dragId = null; });
  V.addEventListener('dragover', (e) => {
    if (!onBoard() || !dragKind) return;
    if (dragKind === 'card') {
      const cell = e.target.closest?.('.bcell'); if (!cell) return; e.preventDefault(); e.dataTransfer.dropEffect = 'move';
      $$('.bcell.drop', V).forEach((x) => x !== cell && x.classList.remove('drop')); cell.classList.add('drop');
      if (cell.classList.contains('collapsed')) { line.remove(); return; }
      const cards = $$('.bcard:not(.dragging)', cell); const after = cards.find((c) => { const r = c.getBoundingClientRect(); return e.clientY < r.top + r.height / 2; });
      if (after) cell.insertBefore(line, after); else { const add = $('.bcell-add, .bd-quick, .bc-hidden', cell); add ? cell.insertBefore(line, add) : cell.appendChild(line); }
      return;
    }
    // a column is being moved: any part of another column (header or cells) is a target
    const tgt = e.target.closest?.('.bcol-h[data-colh], .bcell[data-col], .bcol-tile'); if (!tgt) return;
    e.preventDefault(); e.dataTransfer.dropEffect = 'move';
    const cols = boardCols(); let idx;
    if (tgt.classList.contains('bcol-tile')) idx = cols.length;
    else { const id = tgt.dataset.colh || tgt.dataset.col; const h = $(`.bcol-h[data-colh="${CSS.escape(id)}"]`, V); const r = h.getBoundingClientRect(); idx = cols.findIndex((c) => c.id === id) + (e.clientX < r.left + r.width / 2 ? 0 : 1); }
    const from = cols.findIndex((c) => c.id === dragId);
    const bar = $('.bcol-line', V); const grid = $('.bd-grid', V);
    if (idx === from || idx === from + 1) { bar.classList.remove('on'); colDrop = null; return; } // would not move
    colDrop = idx;
    const gr = grid.getBoundingClientRect(); const heads = cols.map((c) => $(`.bcol-h[data-colh="${CSS.escape(c.id)}"]`, V).getBoundingClientRect());
    const x = idx === 0 ? heads[0].left - 7 : idx >= heads.length ? heads[heads.length - 1].right + 5 : (heads[idx - 1].right + heads[idx].left) / 2 - 1;
    bar.style.left = (x - gr.left) + 'px'; bar.classList.add('on');
  });
  V.addEventListener('dragleave', (e) => { if (onBoard() && !e.relatedTarget?.closest?.('.bd-grid')) clearDrop(); });
  V.addEventListener('drop', async (e) => {
    if (!onBoard() || !dragKind) return; e.preventDefault();
    if (dragKind === 'card') {
      const cell = e.target.closest?.('.bcell'); if (!cell) return clearDrop();
      const next = line.parentElement === cell ? line.nextElementSibling : null; const before = next?.classList.contains('bcard') ? next.dataset.tid : null;
      clearDrop(); const id = dragId; dragKind = dragId = null;
      return moveCard(id, { col: cell.dataset.col, lane: cell.dataset.lane, before });
    }
    const idx = colDrop; const id = dragId; clearDrop(); dragKind = dragId = null;
    if (idx == null) return;
    const from = boardCols().findIndex((c) => c.id === id);
    await moveColumn(id, idx > from ? idx - 1 : idx);
    toast(`Moved column “${colById(id).name}”`);
  });
}
