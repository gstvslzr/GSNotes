/* ============================================================
   Printing and PDF — any note, list, notebook, search, or view
   becomes a clean, modern printed page.
   ============================================================ */
const PAPER = { letter: [215.9, 279.4, 'Letter'], a4: [210, 297, 'A4'], legal: [215.9, 355.6, 'Legal'], a5: [148, 210, 'A5'] };
const PRINT_MARGIN = { narrow: 10, normal: 16, wide: 24 }; // mm
const PRINT_TEXT = { small: 9.5, normal: 10.5, large: 12 }; // pt
const PRINT_NO_VIEW = new Set(['settings', 'backup']);
const MM = 96 / 25.4; // CSS px per mm

function printDefaults() {
  const usLetter = /-(US|CA|MX|PR|CL|CO|VE|PH|GT|CR|SV|DO|PA)$/i.test(navigator.language || '');
  return { paper: usLetter ? 'letter' : 'a4', orient: {}, margin: 'normal', size: 'normal', ink: false, header: true, props: true, backlinks: true, urls: false, expand: true, toc: true, newPage: true, listLayout: '', cardLayout: 'cards', fit: true, openPdf: true };
}
function printPrefs() { S.settings.print = { ...printDefaults(), ...(S.settings.print || {}) }; return S.settings.print; }
const savePrintPrefs = debounce(() => saveSettings().catch(() => {}), 500);
const isDarkTheme = () => { const t = document.documentElement.getAttribute('data-theme'); return t === 'dark' || (!t && matchMedia('(prefers-color-scheme: dark)').matches); };
const cssStr = (s) => '"' + String(s || '').replace(/[\\"]/g, '\\$&').replace(/[\n\r]+/g, ' ').slice(0, 90) + '"';
const longDate = (ts) => new Date(ts).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });

/* ---------- what can be printed right now ---------- */
function printTargets(selection) {
  const t = [];
  if (S.ui.view === 'notes') {
    const n = cur();
    if (selection) t.push({ id: 'selection', label: 'Selected text' });
    if (n && !n.locked) t.push({ id: 'note', label: 'This note' });
    const all = listedNotes(); const k = all.filter((x) => !x.locked).length;
    if (k) t.push({ id: 'list', label: `${filterTitle()} (${k} note${k === 1 ? '' : 's'})` });
  } else if (!PRINT_NO_VIEW.has(S.ui.view)) {
    const h = $('#view .view-head h2'); t.push({ id: 'view', label: h ? `This view: ${h.textContent.trim()}` : 'This view' });
  }
  return t;
}
function captureSelection() {
  const sel = window.getSelection?.();
  const ta = $('#ed-src');
  if (ta && document.activeElement === ta && ta.selectionEnd > ta.selectionStart) return { md: ta.value.slice(ta.selectionStart, ta.selectionEnd) };
  if (!sel || sel.isCollapsed || !sel.rangeCount) return null;
  const prev = $('#ed-prev'); if (!prev || !prev.contains(sel.anchorNode) || !prev.contains(sel.focusNode)) return null;
  const box = document.createElement('div'); box.appendChild(sel.getRangeAt(0).cloneContents());
  return box.textContent.trim() ? { html: box.innerHTML } : null;
}

/* ---------- Markdown and note pieces ---------- */
function mdForPrint(md, o) {
  const tpl = document.createElement('template'); tpl.innerHTML = renderMd(md);
  return cleanNoteHtml(tpl.content, o);
}
function cleanNoteHtml(frag, o) {
  for (const a of frag.querySelectorAll('a.wl')) { const s = document.createElement('span'); s.className = 'gp-wl'; s.textContent = a.textContent; a.replaceWith(s); }
  for (const a of frag.querySelectorAll('a.res-link')) { const s = document.createElement('span'); s.className = 'gp-res'; s.textContent = a.textContent; a.replaceWith(s); }
  for (const i of frag.querySelectorAll('input[type="checkbox"]')) { i.setAttribute('disabled', ''); i.removeAttribute('data-task'); if (i.checked || i.hasAttribute('checked')) i.setAttribute('checked', ''); }
  for (const d of frag.querySelectorAll('details')) if (o.expand) d.setAttribute('open', ''); else d.removeAttribute('open');
  for (const el of frag.querySelectorAll('[id]')) el.removeAttribute('id');
  const box = document.createElement('div'); box.appendChild(frag); return box.innerHTML;
}
function statusLabel(n) { return colOf(n).name; }
function noteMetaHtml(n) {
  const p = [];
  if (isProjectItem(n)) { const pj = S.projects.get(n.projectId); p.push(`<span class="gp-pill">${esc(pj.icon || '◆')} ${esc(pj.name)}</span>`); }
  if (impOf(n)) p.push(`<span class="gp-pill gp-imp" style="--imp:${esc(impOf(n).color)}">${esc(impOf(n).name)} importance</span>`);
  if (n.folderId && S.folders.get(n.folderId)) p.push(`<span class="gp-pill">▤ ${esc(folderPath(n.folderId))}</span>`);
  if (n.isTodo) {
    p.push(`<span class="gp-pill ${n.done ? 'good' : colOf(n).id !== firstOpenCol().id ? 'amber' : ''}">${n.done ? '☑' : '☐'} ${esc(statusLabel(n))}</span>`);
    if (priOf(n.priority)) p.push(`<span class="gp-pill" style="color:var(--c${priOf(n.priority)[2]})">⚑ ${priOf(n.priority)[1]} priority</span>`);
    if (n.due) p.push(`<span class="gp-pill ${!n.done && n.due < ymd() ? 'bad' : ''}">Due ${esc(shortDate(n.due) || n.due)}</span>`);
  }
  for (const t of n.tags || []) p.push(`<span class="gp-pill tag">#${esc(t)}</span>`);
  p.push(`<span class="gp-when">Created ${esc(longDate(n.createdAt))} · Updated ${esc(longDate(n.updatedAt))}</span>`);
  if (isVaultFolder(n.folderId)) p.push('<span class="gp-pill">🔒 From an encrypted vault</span>');
  if (n.deleted) p.push('<span class="gp-pill bad">In trash</span>');
  return p.join('');
}
function projectPropsHtml(n) {
  if (!isProjectItem(n)) return '';
  const p = S.projects.get(n.projectId);
  const rows = p.fields.map((f) => [f, getVal(n, f.id)]).filter(([, v]) => !isEmpty(v));
  if (!rows.length) return '';
  return `<table class="gp-props">${rows.map(([f, v]) => `<tr><th>${esc(f.name)}</th><td>${f.type === 'checkbox' ? (v ? '☑ Yes' : '☐ No') : fmtCell(f, v)}</td></tr>`).join('')}</table>`;
}
function backlinksHtml(n) {
  const bl = backlinks(n); if (!bl.length) return '';
  return `<aside class="gp-links"><b>Linked from</b> ${bl.map((b) => `<span class="gp-wl">${esc(b.title || 'Untitled')}</span>`).join(' · ')}</aside>`;
}
function noteSection(n, o) {
  return `<section class="gp-note" id="gp-n-${n.id}">
    <h2 class="gp-ntitle${impOf(n) ? ' gp-has-imp' : ''}" style="${impStyle(n)}">${n.isTodo ? (n.done ? '☑ ' : '☐ ') : ''}${esc(n.title || 'Untitled')}</h2>
    ${o.props ? `<div class="gp-meta">${noteMetaHtml(n)}</div>${projectPropsHtml(n)}` : ''}
    <div class="md gp-md">${mdForPrint(n.body, o) || '<p class="gp-muted">Empty note</p>'}</div>
    ${o.backlinks ? backlinksHtml(n) : ''}
  </section>`;
}

/* ---------- document builders ---------- */
function buildNoteDoc(o) {
  const n = cur();
  return {
    kind: 'note', eyebrow: n.isTodo ? 'Task' : isProjectItem(n) ? 'Project item' : 'Note', title: n.title || 'Untitled', fileName: n.title || 'Note', rule: impOf(n) ? { color: impOf(n).color, w: impWeight(n.importance) } : null,
    meta: o.props ? noteMetaHtml(n) : '', vault: isVaultFolder(n.folderId),
    body: `${o.props ? projectPropsHtml(n) : ''}<div class="md gp-md">${mdForPrint(n.body, o) || '<p class="gp-muted">This note is empty.</p>'}</div>${o.backlinks ? backlinksHtml(n) : ''}`,
  };
}
function buildSelectionDoc(o, sel) {
  const n = cur();
  const html = sel.md != null ? mdForPrint(sel.md, o) : (() => { const t = document.createElement('template'); t.innerHTML = sel.html; return cleanNoteHtml(t.content, o); })();
  return { kind: 'note', eyebrow: 'Excerpt', title: n?.title || 'Untitled', fileName: (n?.title || 'Excerpt') + ' (excerpt)', meta: n && o.props ? noteMetaHtml(n) : '', vault: n && isVaultFolder(n.folderId), body: `<div class="md gp-md">${html}</div>` };
}
function listEyebrow() {
  const f = S.ui.filter;
  if (S.ui.query.trim()) return 'Search';
  return { folder: 'Notebook', tag: 'Tag', todo: 'Tasks', trash: 'Trash' }[f.type] || 'Notes';
}
function buildListDoc(o) {
  const all = listedNotes(); const notes = all.filter((n) => !n.locked); const skipped = all.length - notes.length;
  const layout = o.listLayout || (S.ui.filter.type === 'todo' ? 'checklist' : 'full');
  const meta = [`<span class="gp-pill">${notes.length} note${notes.length === 1 ? '' : 's'}</span>`];
  if (S.ui.query.trim()) meta.push(`<span class="gp-pill">Search: ${esc(S.ui.query.trim())}</span>`);
  if (S.ui.filter.type === 'folder' && S.ui.filter.id) meta.push(`<span class="gp-pill">▤ ${esc(folderPath(S.ui.filter.id))}</span>`);
  if (skipped) meta.push(`<span class="gp-pill amber">${skipped} locked note${skipped === 1 ? '' : 's'} left out</span>`);
  let body;
  if (layout === 'summary') {
    const tasks = notes.some((n) => n.isTodo);
    body = `<table class="gp-table"><thead><tr><th>Title</th><th>Notebook</th>${tasks ? '<th>Status</th><th>Due</th>' : ''}<th>Tags</th><th class="num">Updated</th></tr></thead><tbody>${notes.map((n) => `<tr>
      <td><b>${esc(n.title || 'Untitled')}</b><div class="gp-snip">${esc(stripMd(n.body).slice(0, 160))}</div></td>
      <td>${esc(n.folderId ? folderPath(n.folderId) : '—')}</td>
      ${tasks ? `<td>${n.isTodo ? statusLabel(n) : ''}</td><td class="num">${n.isTodo && n.due ? esc(n.due) : ''}</td>` : ''}
      <td>${(n.tags || []).map((t) => `<span class="gp-tag">#${esc(t)}</span>`).join(' ')}</td>
      <td class="num">${esc(ymd(new Date(n.updatedAt)))}</td></tr>`).join('')}</tbody></table>`;
  } else if (layout === 'checklist') {
    body = `<ul class="gp-checklist">${notes.map((n) => `<li class="${n.isTodo && n.done ? 'done' : ''}"><span class="gp-box">${n.isTodo && n.done ? '✓' : ''}</span>
      <span class="gp-ct">${esc(n.title || 'Untitled')}</span>
      <span class="gp-cm">${n.isTodo && n.due ? `<span class="${!n.done && n.due < ymd() ? 'gp-over' : ''}">due ${esc(n.due)}</span>` : ''}${n.folderId ? `<span>${esc(S.folders.get(n.folderId)?.name || '')}</span>` : ''}${(n.tags || []).slice(0, 4).map((t) => `<span>#${esc(t)}</span>`).join('')}</span></li>`).join('')}</ul>`;
  } else {
    const toc = o.toc && notes.length > 1 ? `<nav class="gp-toc"><h3>Contents</h3><ol>${notes.map((n) => `<li><a href="#gp-n-${n.id}">${esc(n.title || 'Untitled')}</a></li>`).join('')}</ol></nav>` : '';
    body = `${toc}<div class="gp-notes${o.newPage ? ' gp-newpage' : ''}${toc && o.newPage ? ' gp-after-toc' : ''}">${notes.map((n) => noteSection(n, o)).join('')}</div>`;
  }
  return { kind: 'list', eyebrow: listEyebrow(), title: filterTitle(), fileName: filterTitle().replace(/^#/, 'Tag '), meta: meta.join(''), body, vault: notes.some((n) => isVaultFolder(n.folderId)), count: notes.length };
}
function buildCardsDoc(o) {
  const pool = cardPool().filter((c) => !S.notes.get(c.noteId)?.locked);
  const deck = S.ui.cardFilter ? '#' + S.ui.cardFilter : 'All decks';
  const inl = (s) => (window.marked ? marked.parseInline(esc(s)) : esc(s));
  const body = !pool.length ? '<p class="gp-muted">No flashcards yet. Write lines like <code>question :: answer</code> in a note.</p>'
    : o.cardLayout === 'list'
      ? `<table class="gp-table gp-qa"><thead><tr><th class="num">#</th><th>Question</th><th>Answer</th><th>From</th></tr></thead><tbody>${pool.map((c, i) => `<tr><td class="num">${i + 1}</td><td><b>${inl(c.front)}</b></td><td>${inl(c.back)}</td><td class="gp-snip">${esc(S.notes.get(c.noteId)?.title || '')}</td></tr>`).join('')}</tbody></table>`
      : `<p class="gp-muted gp-cut-hint">✂ Cut along the dashed lines and fold each card in the middle: question on the front, answer on the back.</p><div class="gp-cards">${pool.map((c) => `<div class="gp-card"><div class="gp-cq"><span>Q</span>${inl(c.front)}</div><div class="gp-ca"><span>A</span>${inl(c.back)}</div></div>`).join('')}</div>`;
  return { kind: 'cards', eyebrow: 'Flashcards', title: deck, fileName: 'Flashcards - ' + deck.replace(/^#/, ''), meta: `<span class="gp-pill">${pool.length} card${pool.length === 1 ? '' : 's'}</span>`, body };
}
const PRINT_STRIP = '.mobile-only,[data-vact],[data-pact],[data-pcal],[data-tlscale],[data-move],[data-kmove],[data-ctable],[data-cedit],.addcol,.newrow,.rn,.help-none,.help-toc,.about-actions,input[type="search"],select,textarea,[hidden],.gp-btn,.graph-legend,.chart-tip,.view-head,.bd-toolbar,.bd-keys,.bcell-add,.bc-more,.bd-quick,.bcol-add,.bcol-tile,.bcol-line,.bh-grip,.bh-tools,.bc-empty,.bcell-pad,.bc-hidden,.bdrop-line';
function printClone(el) {
  if (!el) return '';
  const c = el.cloneNode(true);
  const srcCanvas = el.querySelectorAll('canvas'); const srcInputs = el.querySelectorAll('input');
  c.querySelectorAll('canvas').forEach((cv, i) => { const img = document.createElement('img'); img.className = 'gp-canvas'; img.alt = ''; try { img.src = snapshotCanvas(srcCanvas[i]); } catch {} cv.replaceWith(img); });
  c.querySelectorAll('input').forEach((inp, i) => { const s = srcInputs[i]; inp.setAttribute('disabled', ''); if (s && s.checked) inp.setAttribute('checked', ''); else inp.removeAttribute('checked'); });
  c.querySelectorAll(PRINT_STRIP).forEach((x) => x.remove());
  c.querySelectorAll('.pgrid tr > td:last-child:empty, .pgrid tfoot tr > td:first-child:empty').forEach((x) => x.remove()); // the grid's spare "add a field" column
  c.querySelectorAll('[id]').forEach((x) => x.removeAttribute('id'));
  c.querySelectorAll('[draggable],[tabindex]').forEach((x) => { x.removeAttribute('draggable'); x.removeAttribute('tabindex'); });
  c.querySelectorAll('button').forEach((b) => { const s = document.createElement('span'); for (const a of ['class', 'style', 'title']) if (b.hasAttribute(a)) s.setAttribute(a, b.getAttribute(a)); s.classList.add('gp-was-btn'); s.innerHTML = b.innerHTML; b.replaceWith(s); });
  c.querySelectorAll('details').forEach((d) => d.setAttribute('open', ''));
  c.querySelectorAll('a.wl').forEach((a) => { const s = document.createElement('span'); s.className = 'gp-wl'; s.textContent = a.textContent; a.replaceWith(s); });
  return c.innerHTML;
}
function snapshotCanvas(cv, crop = false) { // theme-proof copy of a canvas: dark-theme drawings are inverted onto white paper
  const out = document.createElement('canvas'); out.width = cv.width; out.height = cv.height;
  const ctx = out.getContext('2d', { willReadFrequently: crop });
  if (isDarkTheme()) { ctx.filter = 'invert(1) hue-rotate(180deg)'; ctx.fillStyle = '#000'; } else ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, out.width, out.height); ctx.drawImage(cv, 0, 0); ctx.filter = 'none';
  if (crop && out.width && out.height) { // trim the empty margin around what was drawn
    const { data, width: W, height: H } = ctx.getImageData(0, 0, out.width, out.height);
    let x0 = W, y0 = H, x1 = -1, y1 = -1;
    for (let y = 0; y < H; y += 2) for (let x = 0; x < W; x += 2) { const i = (y * W + x) * 4; if (data[i] < 245 || data[i + 1] < 245 || data[i + 2] < 245) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } }
    if (x1 > x0 && y1 > y0) {
      const pad = Math.round(Math.min(W, H) * 0.04); x0 = Math.max(0, x0 - pad); y0 = Math.max(0, y0 - pad); x1 = Math.min(W, x1 + pad); y1 = Math.min(H, y1 + pad);
      const c2 = document.createElement('canvas'); c2.width = x1 - x0; c2.height = y1 - y0;
      c2.getContext('2d').drawImage(out, x0, y0, c2.width, c2.height, 0, 0, c2.width, c2.height);
      return c2.toDataURL('image/png');
    }
  }
  return out.toDataURL('image/png');
}
function buildViewDoc(o) {
  const V = $('#view'); const v = S.ui.view;
  const h2 = $('.view-head h2', V)?.textContent.trim() || 'View';
  const base = { kind: 'view', eyebrow: h2, title: h2, fileName: h2, meta: '', body: '' };
  if (v === 'cards') return buildCardsDoc(o);
  if (v === 'project') {
    const p = curProject(); const view = curView(p);
    const rows = rowsFor(p, view); const nF = (view.config.filters || []).length;
    const meta = [`<span class="gp-pill">${viewIcon(view.type)} ${esc(view.name)}</span>`, `<span class="gp-pill">${rows.length} item${rows.length === 1 ? '' : 's'}</span>`];
    if (nF) meta.push(`<span class="gp-pill">${nF} filter${nF === 1 ? '' : 's'}</span>`);
    if (pjUI.search) meta.push(`<span class="gp-pill">Search: ${esc(pjUI.search)}</span>`);
    return { ...base, eyebrow: 'Project', title: `${p.icon || '◆'} ${p.name}`, fileName: `${p.name} - ${view.name}`, meta: meta.join(''),
      desc: p.description || '', fit: ['grid', 'kanban', 'timeline'].includes(view.type), body: `<div class="gp-view gp-pj-${view.type}">${printClone($('.pj-body', V)).replace(' · click a day to add', '')}</div>` };
  }
  if (v === 'board') {
    const b = boardCfg(); const k = boardTasks().filter((n) => passFilter(n, b)).length;
    const meta = [`<span class="gp-pill">${k} task${k === 1 ? '' : 's'}</span>`, `<span class="gp-pill">${boardCols().length} columns</span>`];
    if (b.lane !== 'none') meta.push(`<span class="gp-pill">Swimlanes: ${b.lane === 'priority' ? 'Priority' : 'Notebook'}</span>`);
    if (filterActive(b)) meta.push('<span class="gp-pill amber">Filtered</span>');
    return { ...base, eyebrow: 'Tasks', title: 'Board', meta: meta.join(''), fit: true, body: `<div class="gp-view">${printClone($('.view-body', V))}</div>` };
  }
  if (v === 'calendar') { const body = $('.view-body', V); const c = body?.cloneNode(true); c?.querySelectorAll(':scope > p').forEach((p) => p.remove()); return { ...base, eyebrow: 'Calendar', fileName: 'Calendar ' + h2, body: `<div class="gp-view gp-calendar">${printClone(c)}</div>` }; }
  if (v === 'graph') { const cv = $('#graph'); let src = ''; try { src = cv ? snapshotCanvas(cv, true) : ''; } catch {} return { ...base, eyebrow: 'Graph', title: 'Linked notes', body: src ? `<figure class="gp-graph"><img src="${src}" alt="Graph of linked notes"><figcaption>${S.ui.graphTags ? 'Notes, links and tags' : 'Notes and the links between them'} · as shown on screen</figcaption></figure>` : '<p class="gp-muted">The graph has nothing to show yet.</p>' }; }
  if (v === 'ask') return { ...base, eyebrow: 'Ask my notes', title: askState.q || 'Ask my notes', fileName: 'Answer - ' + (askState.q || 'Ask'), body: `<div class="gp-view gp-ask">${printClone($('#ask-res', V)) || '<p class="gp-muted">Ask a question first, then print the answer.</p>'}</div>` };
  if (v === 'help') return { ...base, eyebrow: 'Help', title: `${APP_NAME} Help`, fileName: `${APP_NAME} Help`, meta: helpQuery ? `<span class="gp-pill">Topics matching “${esc(helpQuery)}”</span>` : '', body: `<div class="gp-view gp-help">${printClone($('.help-main', V))}</div>` };
  if (v === 'about') return { ...base, eyebrow: 'About', title: APP_NAME, body: `<div class="gp-view">${printClone($('.about-page', V))}</div>` };
  return { ...base, body: `<div class="gp-view">${printClone($('.view-body', V))}</div>` };
}

/* ---------- assemble ---------- */
function buildPrintDoc(target, o, sel) {
  const d = target === 'note' ? buildNoteDoc(o) : target === 'selection' ? buildSelectionDoc(o, sel) : target === 'list' ? buildListDoc(o) : buildViewDoc(o);
  const cls = ['gp-doc', o.ink ? 'gp-ink' : '', o.urls ? 'gp-urls' : '', `gp-k-${d.kind}`].filter(Boolean).join(' ');
  const pb = pageBox(o, d.kind === 'cards' ? 'cards' : d.kind);
  const usable = (pb.h - 2 * pb.m - (o.header ? 6 : 0)).toFixed(1); // printable height in mm, so tall images and the graph fit one page
  d.html = `<article class="${cls}" style="--gp-size:${PRINT_TEXT[o.size] || 10.5}pt;--gp-page-h:${usable}mm" lang="${esc(document.documentElement.lang || 'en')}">
    <header class="gp-head"${d.rule ? ` style="--gp-rule:${esc(d.rule.color)};--gp-rule-w:${(d.rule.w * 0.75).toFixed(2)}pt"` : ''}>
      <div class="gp-brand"><span class="gp-mark">GS+</span><span>${APP_NAME}</span><span class="gp-eyebrow">${esc(d.eyebrow)}</span><span class="gp-date">${esc(new Date().toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' }))}</span></div>
      <h1 class="gp-title">${esc(d.title)}</h1>
      ${d.desc ? `<p class="gp-desc">${esc(d.desc)}</p>` : ''}
      ${d.meta ? `<div class="gp-meta">${d.meta}</div>` : ''}
    </header>
    <div class="gp-body${d.fit && o.fit ? ' gp-fit' : ''}">${d.body}</div>
    <footer class="gp-end"><span>${APP_NAME} · ${APP_COPYRIGHT}</span><span>Printed ${esc(new Date().toLocaleString())}</span></footer>
  </article>`;
  return d;
}
function pageBox(o, kind) {
  const [w, h, name] = PAPER[o.paper] || PAPER.letter;
  const land = (o.orient[kind] || defaultOrient(kind)) === 'landscape';
  const m = PRINT_MARGIN[o.margin] || 16;
  return { w: land ? h : w, h: land ? w : h, m, land, name };
}
function defaultOrient(kind) {
  if (kind !== 'view') return 'portrait';
  if (S.ui.view === 'calendar' || S.ui.view === 'graph' || S.ui.view === 'board') return 'landscape';
  if (S.ui.view === 'project') { const t = curView(curProject())?.type; return ['grid', 'kanban', 'timeline', 'calendar'].includes(t) ? 'landscape' : 'portrait'; }
  return 'portrait';
}
function pageCss(o, d) {
  const b = pageBox(o, d.kind);
  const box = (pos, content, align) => `@${pos}{content:${content};font:7.5pt "Atkinson Hyperlegible",system-ui,sans-serif;color:#6b7785;${align ? 'text-align:' + align + ';' : ''}vertical-align:${pos.startsWith('top') ? 'bottom;padding-bottom:3mm' : 'top;padding-top:3mm'}}`;
  const head = o.header ? box('top-left', cssStr(d.title)) + box('top-right', cssStr(APP_NAME), 'right') + box('bottom-left', cssStr(new Date().toLocaleDateString())) + box('bottom-right', '"Page " counter(page) " of " counter(pages)', 'right') : '';
  return `@page{background:#fff;size:${b.w}mm ${b.h}mm;margin:${b.m + (o.header ? 3 : 0)}mm ${b.m}mm;${head}}`;
}
function fitWide(root) { // shrink horizontally scrolling views (grids, kanban, timelines) to the page width
  for (const el of root.querySelectorAll('.gp-fit')) {
    el.style.zoom = ''; const inner = el.firstElementChild; if (!inner) continue;
    const avail = el.clientWidth; const need = Math.max(inner.scrollWidth, el.scrollWidth);
    if (need > avail + 2) { const z = Math.max(0.3, (avail / need) * 0.97); el.style.zoom = String(z); el.dataset.scaled = Math.round(z * 100); } // 3% spare so rounding never overflows the page
    else delete el.dataset.scaled;
  }
}
async function settleMedia(root) {
  await Promise.all([...root.querySelectorAll('img')].map((i) => (i.complete ? Promise.resolve() : i.decode?.().catch(() => {}))));
  try { await document.fonts?.ready; } catch {}
}

/* ---------- print / save as PDF ---------- */
let printing = false;
async function runPrint(d, o, { pdf = false } = {}) {
  if (printing) return; printing = true;
  const html = document.documentElement;
  let root = $('#print-root'); if (!root) { root = document.createElement('div'); root.id = 'print-root'; document.body.appendChild(root); }
  const pg = document.createElement('style'); pg.id = 'gp-page'; pg.textContent = pageCss(o, d); document.head.appendChild(pg);
  const b = pageBox(o, d.kind);
  root.innerHTML = d.html;
  // lay out off-screen at the printed width so wide views can be scaled to fit
  root.style.cssText = `display:block;position:fixed;left:-20000px;top:0;width:${(b.w - 2 * b.m).toFixed(2)}mm;visibility:hidden`;
  await settleMedia(root); fitWide(root);
  root.style.cssText = '';
  html.classList.add('gp-printing');
  const done = () => { if (!printing) return; printing = false; html.classList.remove('gp-printing'); root.innerHTML = ''; pg.remove(); };
  try {
    if (pdf && window.gsDesktop?.printPdf) {
      const r = await window.gsDesktop.printPdf({ name: d.fileName || d.title, pageSize: b.name, landscape: b.land, open: !!o.openPdf });
      if (r?.error) toast('Could not save the PDF: ' + r.error, true, 6000);
      else if (r?.path) toast(`Saved ${r.path.split('/').pop()} (${Math.max(1, Math.round(r.bytes / 1024))} KB)`, false, 5000);
    } else if (window.gsDesktop?.print) {
      const r = await window.gsDesktop.print();
      if (r && !r.ok && r.reason && !/cancel/i.test(r.reason)) {
        if (/enumerate printers|no printers?/i.test(r.reason)) toast('No printer is set up on this computer. Use Save as PDF, or add a printer in your system settings (Settings → Printers).', true, 8000);
        else toast('Printing did not finish: ' + r.reason, true, 6000);
      }
    } else {
      window.addEventListener('afterprint', done, { once: true });
      window.print();
    }
  } catch (e) { toast('Printing failed: ' + (e.message || e), true, 6000); }
  finally { setTimeout(done, IS_DESKTOP ? 0 : 400); }
}

/* ---------- the Print dialog ---------- */
function openPrint(opts = {}) {
  if ($('#overlay .gp-dialog')) return;
  if (opts.target === 'note' && !cur()) opts.target = null;
  const sel = captureSelection();
  const targets = printTargets(sel);
  if (!targets.length) { toast(PRINT_NO_VIEW.has(S.ui.view) ? 'This page has nothing to print. Open a note, a list or a view first.' : 'Open a note or a view to print it.', true, 4500); return; }
  const o = printPrefs();
  let target = (opts.target && targets.some((t) => t.id === opts.target) && opts.target) || (targets.find((t) => t.id === 'note') || targets[0]).id;
  if (sel && !opts.target) target = 'selection';
  const desk = !!window.gsDesktop?.printPdf;
  const seg = (name, items, val) => `<div class="gp-seg" role="radiogroup">${items.map(([v, l]) => `<label class="${v === val ? 'on' : ''}"><input type="radio" name="${name}" value="${esc(v)}"${v === val ? ' checked' : ''}>${l}</label>`).join('')}</div>`;
  const chk = (k, label, hint = '') => `<label class="gp-chk" data-opt="${k}"><input type="checkbox" data-k="${k}"${o[k] ? ' checked' : ''}><span>${label}${hint ? `<small>${hint}</small>` : ''}</span></label>`;
  const d = openDialog(`${dlgHead('Print')}
    <div class="dialog-b gp-dlg">
      <div class="gp-opts" id="gp-form">
        <div class="gp-field"><span class="gp-lbl">What to print</span><div class="gp-targets">${targets.map((t) => `<label class="gp-target${t.id === target ? ' on' : ''}"><input type="radio" name="target" value="${t.id}"${t.id === target ? ' checked' : ''}><span>${esc(t.label)}</span></label>`).join('')}</div></div>
        <div class="gp-field" data-show="list"><span class="gp-lbl">Layout</span><div id="gp-layout"></div></div>
        <div class="gp-field" data-show="cards"><span class="gp-lbl">Flashcards</span>${seg('cardLayout', [['cards', 'Cut-out cards'], ['list', 'Q &amp; A list']], o.cardLayout)}</div>
        <div class="gp-two">
          <label class="gp-field"><span class="gp-lbl">Paper</span><select class="select" data-k="paper">${Object.entries(PAPER).map(([k, v]) => `<option value="${k}"${o.paper === k ? ' selected' : ''}>${v[2]}</option>`).join('')}</select></label>
          <label class="gp-field"><span class="gp-lbl">Margins</span><select class="select" data-k="margin">${[['narrow', 'Narrow'], ['normal', 'Normal'], ['wide', 'Wide']].map(([k, l]) => `<option value="${k}"${o.margin === k ? ' selected' : ''}>${l}</option>`).join('')}</select></label>
        </div>
        <div class="gp-field"><span class="gp-lbl">Orientation</span><div id="gp-orient"></div></div>
        <div class="gp-field"><span class="gp-lbl">Text size</span>${seg('size', [['small', 'Small'], ['normal', 'Normal'], ['large', 'Large']], o.size)}</div>
        <div class="gp-field"><span class="gp-lbl">Include</span><div class="gp-chks">
          ${chk('props', 'Details', 'notebook, tags, dates, fields')}
          ${chk('backlinks', 'Backlinks')}
          ${chk('header', 'Page numbers and running header')}
          ${chk('urls', 'Web addresses after links')}
          ${chk('expand', 'Open collapsed sections', 'such as text found in images')}
          ${chk('toc', 'Table of contents')}
          ${chk('newPage', 'Start each note on a new page')}
          ${chk('fit', 'Shrink wide views to fit the page')}
          ${chk('ink', 'Ink saver', 'no shaded backgrounds')}
          ${desk ? chk('openPdf', 'Open the PDF after saving') : ''}
        </div></div>
        <p class="gp-warn" id="gp-warn" hidden></p>
      </div>
      <div class="gp-pv" aria-label="Print preview"><div class="gp-pv-stage" id="gp-stage"><div class="gp-paper" id="gp-paper"></div></div><p class="gp-pv-cap" id="gp-cap"></p></div>
    </div>
    <div class="dialog-f gp-foot"><span class="gp-tip small muted">${desk ? `${K('Ctrl', 'P')} prints · ${K('Ctrl', 'Shift', 'P')} saves a PDF` : 'To make a PDF, choose <b>Save as PDF</b> as the printer.'}</span>
      <button class="btn" data-close>Cancel</button>${desk ? '<button class="btn" id="gp-pdf">Save as PDF</button>' : ''}<button class="btn primary" id="gp-go">${desk ? 'Print…' : 'Print / Save as PDF'}</button></div>`, { wide: true, cls: 'gp-dialog' });
  const el = d.el;
  let doc = null; let scaleIt = () => {};
  const kindOf = () => (target === 'list' ? 'list' : target === 'view' ? (S.ui.view === 'cards' ? 'cards' : 'view') : 'note');
  const syncControls = () => {
    const k = kindOf();
    $$('[data-show]', el).forEach((x) => { x.hidden = x.dataset.show !== k; });
    const show = { props: k !== 'cards' && k !== 'view', backlinks: k === 'note' || k === 'list', urls: k === 'note' || k === 'list', expand: k === 'note' || k === 'list', toc: k === 'list', newPage: k === 'list', fit: k === 'view' && (S.ui.view === 'board' || (S.ui.view === 'project' && ['grid', 'kanban', 'timeline'].includes(curView(curProject())?.type))) };
    $$('.gp-chk[data-opt]', el).forEach((x) => { const v = show[x.dataset.opt]; x.hidden = v === false; });
    if (k === 'list') {
      const lay = o.listLayout || (S.ui.filter.type === 'todo' ? 'checklist' : 'full');
      $('#gp-layout', el).innerHTML = seg('listLayout', [['full', 'Full notes'], ['summary', 'Summary table'], ['checklist', 'Checklist']], lay);
      const full = lay === 'full'; $$('.gp-chk[data-opt="toc"],.gp-chk[data-opt="newPage"],.gp-chk[data-opt="backlinks"],.gp-chk[data-opt="expand"],.gp-chk[data-opt="urls"],.gp-chk[data-opt="props"]', el).forEach((x) => { x.hidden = !full; });
    }
    $('#gp-orient', el).innerHTML = seg('orient', [['portrait', '▯ Portrait'], ['landscape', '▭ Landscape']], o.orient[k === 'cards' ? 'cards' : k] || defaultOrient(k));
  };
  const warn = (txt) => { const w = $('#gp-warn', el); w.hidden = !txt; w.innerHTML = txt || ''; };
  const draw = () => {
    const k = kindOf();
    try { doc = buildPrintDoc(target, o, sel); doc.kind = k; } catch (e) { console.error(e); warn('This could not be prepared for printing: ' + esc(e.message)); return; }
    const b = pageBox(o, k);
    const paper = $('#gp-paper', el);
    paper.style.cssText = `width:${b.w}mm;padding:${b.m}mm;min-height:${b.h}mm`;
    paper.innerHTML = doc.html;
    scaleIt = () => {
      fitWide(paper);
      const stage = $('#gp-stage', el); const avail = stage.clientWidth - 24;
      const s = Math.min(1, avail / paper.offsetWidth);
      paper.style.transform = `scale(${s})`; paper.style.marginBottom = `${-(paper.offsetHeight * (1 - s))}px`; paper.style.marginLeft = `${Math.max(0, (avail - paper.offsetWidth * s) / 2)}px`;
      const contentH = (b.h - 2 * b.m - (o.header ? 6 : 0)) * MM;
      const pages = Math.max(1, Math.ceil((paper.offsetHeight - 2 * b.m * MM) / contentH));
      const scaled = $('.gp-fit[data-scaled]', paper)?.dataset.scaled;
      $('#gp-cap', el).textContent = `${b.name} · ${b.land ? 'Landscape' : 'Portrait'} · about ${pages} page${pages === 1 ? '' : 's'}${scaled ? ` · scaled to ${scaled}%` : ''}`;
    };
    scaleIt(); settleMedia(paper).then(scaleIt);
    const notes = [];
    if (doc.vault) notes.push('<b>Vault content:</b> the printout or PDF is not encrypted.');
    if (k === 'list' && (o.listLayout || 'full') === 'full' && doc.count > 150) notes.push(`${doc.count} full notes is a large print job. The <b>Summary table</b> layout is shorter.`);
    warn(notes.join(' '));
  };
  const redraw = debounce(draw, 90);
  syncControls(); draw();
  el.addEventListener('change', (e) => {
    const t = e.target;
    if (t.name === 'target') { target = t.value; $$('.gp-target', el).forEach((x) => x.classList.toggle('on', x.querySelector('input').checked)); syncControls(); }
    else if (t.name === 'orient') o.orient = { ...o.orient, [kindOf()]: t.value };
    else if (t.name === 'listLayout') { o.listLayout = t.value; syncControls(); }
    else if (t.name) o[t.name] = t.value;
    else if (t.dataset.k) o[t.dataset.k] = t.type === 'checkbox' ? t.checked : t.value;
    if (t.type === 'radio') $$(`input[name="${t.name}"]`, el).forEach((x) => x.parentElement.classList.toggle('on', x.checked));
    savePrintPrefs(); redraw();
  });
  const go = (pdf) => { if (!doc) return; const dd = doc; d.close(); setTimeout(() => runPrint(dd, o, { pdf }), 30); };
  $('#gp-go', el).onclick = () => go(false);
  if (desk) $('#gp-pdf', el).onclick = () => go(true);
  el.addEventListener('keydown', (e) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'p') { e.preventDefault(); e.stopPropagation(); go(desk && e.shiftKey); } });
  let lastW = 0; const ro = new ResizeObserver(() => { const w = $('#gp-stage', el)?.clientWidth || 0; if (Math.abs(w - lastW) > 4) { lastW = w; scaleIt(); } }); ro.observe($('#gp-stage', el));
  new MutationObserver((_, mo) => { if (!el.isConnected) { ro.disconnect(); mo.disconnect(); } }).observe($('#overlay'), { childList: true });
  if (opts.pdf && desk) setTimeout(() => $('#gp-pdf', el)?.focus(), 40); else setTimeout(() => $('#gp-go', el)?.focus(), 40);
}

/* ---------- entry points ---------- */
function addPrintButton(V) {
  if (PRINT_NO_VIEW.has(S.ui.view) || !V || $('[data-print]', V)) return;
  const head = $('.view-head', V); if (!head) return;
  const btn = `<button class="btn sm gp-btn" data-print title="Print or save as PDF (Ctrl+P)" aria-label="Print"><span aria-hidden="true">⎙</span> Print</button>`;
  const tools = $('.pj-tools', head);
  if (tools) tools.querySelector('[data-pact="newitem"]')?.insertAdjacentHTML('beforebegin', btn);
  else head.insertAdjacentHTML('beforeend', btn);
}
function printEvents() {
  for (const id of ['#view', '#list', '#editor']) $(id).addEventListener('click', (e) => { const b = e.target.closest('[data-print]'); if (b) { e.preventDefault(); openPrint({ target: b.dataset.print || null }); } });
}
function printCommand(cmd) { if (cmd === 'print') openPrint(); if (cmd === 'print:pdf') openPrint({ pdf: true }); }
