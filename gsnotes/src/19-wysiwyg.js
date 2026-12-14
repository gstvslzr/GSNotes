/* ============================================================
   Visual (WYSIWYG) editing.
   The note is still stored as Markdown. The visual editor shows the
   rendered note in a contenteditable area and writes Markdown back:
   - every top-level block remembers the exact Markdown it came from;
   - a block the user has not touched is written back byte for byte;
   - only changed or new blocks are converted from HTML to Markdown.
   ============================================================ */
const RICH = { noteId: null, blocks: [], range: null, trailingNl: false };
const PURIFY = { ADD_ATTR: ['data-wl', 'data-task', 'data-res', 'target'], ADD_DATA_URI_TAGS: ['img'] };

function fixTaskInputs(html) {
  return html.replace(/<input (?:checked="" )?disabled="" type="checkbox"( checked="")?>|<input (checked="" )?disabled="" type="checkbox">/g, (m) => `<input type="checkbox" data-task="0"${/checked/.test(m) ? ' checked' : ''}>`);
}
const blockSig = (nodes) => nodes.map((n) => n.outerHTML).join('');

/** Markdown → editable HTML, one marked token per block. */
function richRender(md) {
  if (!window.marked || !window.DOMPurify) return { html: `<p>${esc(md)}</p>`, blocks: [] };
  setupMarked();
  const toks = marked.lexer(md || '');
  const blocks = []; let html = '';
  for (let k = 0; k < toks.length; k++) {
    const t = toks[k];
    if (t.type === 'space') { if (blocks.length) blocks[blocks.length - 1].raw += t.raw; continue; }
    const arr = [t]; arr.links = toks.links;
    const open = t.type === 'html' && /^\s*<([a-z][\w-]*)\b/i.exec(t.raw);
    if (open && !new RegExp(`</${open[1]}\\s*>`, 'i').test(t.raw)) { // an HTML element that spans several Markdown blocks: keep it as one block
      let depth = 0; const re = new RegExp(`<(/?)${open[1]}\\b`, 'gi');
      for (let j = k; j < toks.length; j++) {
        if (j > k) arr.push(toks[j]);
        if (toks[j].type === 'html') for (const m of toks[j].raw.matchAll(re)) depth += m[1] ? -1 : 1;
        if (depth <= 0) { k = j; break; }
        if (j === toks.length - 1) k = j;
      }
    }
    const tpl = document.createElement('template');
    tpl.innerHTML = DOMPurify.sanitize(fixTaskInputs(marked.parser(arr)), PURIFY);
    const i = blocks.length;
    for (const nd of [...tpl.content.childNodes]) {
      if (nd.nodeType === 1) nd.setAttribute('data-mdi', i);
      else if (nd.nodeType === 3 && !nd.textContent.trim()) nd.remove();
      else if (nd.nodeType === 3) { const p = document.createElement('p'); p.textContent = nd.textContent; p.setAttribute('data-mdi', i); nd.replaceWith(p); }
      else nd.remove();
    }
    const els = [...tpl.content.children];
    const raw = arr.map((x) => x.raw).join('');
    if (!els.length) { if (blocks.length) blocks[blocks.length - 1].raw += raw; else blocks.push({ raw, sig: '' }); continue; } // renders nothing: keep its text with the block before
    blocks.push({ raw, sig: blockSig(els) });
    html += tpl.innerHTML;
  }
  return { html: html || '<p><br></p>', blocks };
}

/* ---------- HTML → Markdown ---------- */
function escMdText(s) {
  return s.replace(/\\/g, '\\\\').replace(/([*`])/g, '\\$1').replace(/==/g, '\\=\\=').replace(/~~/g, '\\~\\~')
    .replace(/(^|[^\p{L}\p{N}])_|_(?=[^\p{L}\p{N}]|$)/gu, (m) => m.replace('_', '\\_')).replace(/</g, '&lt;');
}
function escLineStart(s) { // text at the start of a line that Markdown would read as a block marker
  if (/^\s*#{1,6}(\s|$)/.test(s)) return s.replace('#', '\\#');
  if (/^\s*>/.test(s)) return s.replace('>', '\\>');
  if (/^\s*(-{3,}|\+)\s*$/.test(s) || /^\s*[-+](\s|$)/.test(s)) return s.replace(/[-+]/, (m) => '\\' + m);
  const m = /^(\s*\d+)([.)])(\s|$)/.exec(s); if (m) return m[1] + '\\' + s.slice(m[1].length);
  return s;
}
function wrapInline(inner, mark) { // keep spaces outside the markers: "**a **" is not bold in Markdown
  const m = /^(\s*)([\s\S]*?)(\s*)$/.exec(inner);
  return m[2] ? `${m[1]}${mark}${m[2]}${mark}${m[3]}` : inner;
}
function inlineMd(node) {
  if (node.nodeType === 3) return escMdText(node.textContent.replace(/[\s\u00a0]+/g, ' '));
  if (node.nodeType !== 1) return '';
  const tag = node.tagName; const kids = () => [...node.childNodes].map(inlineMd).join('');
  switch (tag) {
    case 'STRONG': case 'B': return wrapInline(kids(), '**');
    case 'EM': case 'I': return wrapInline(kids(), '*');
    case 'DEL': case 'S': case 'STRIKE': return wrapInline(kids(), '~~');
    case 'MARK': return wrapInline(kids(), '==');
    case 'U': { const k = kids(); return k.trim() ? `<u>${k}</u>` : k; }
    case 'CODE': { const t = node.textContent; if (!t) return ''; const ticks = (t.match(/`+/g) || []).reduce((a, b) => Math.max(a, b.length), 0); const f = '`'.repeat(ticks + 1); return ticks ? `${f} ${t} ${f}` : `${f}${t}${f}`; }
    case 'BR': return '  \n';
    case 'INPUT': return '';
    case 'IMG': { const res = node.getAttribute('data-res'); const alt = (node.getAttribute('alt') || '').replace(/[\[\]]/g, ''); return `![${alt}](${res ? 'gsres://' + res : node.getAttribute('src') || ''})`; }
    case 'A': {
      if (node.classList.contains('wl')) { const t = node.getAttribute('data-wl') || node.textContent; if (!t.trim()) return '[[ ]]'; const a = node.textContent.trim(); return a && a !== t ? `[[${t}|${a}]]` : `[[${t}]]`; }
      if (node.classList.contains('res-link')) return `[${node.textContent.replace(/^📎\s*/, '').trim()}](gsres://${node.getAttribute('data-res')})`;
      const href = node.getAttribute('href') || ''; const txt = kids();
      if (!href) return txt;
      if (node.textContent === href) return `<${href}>`;
      const title = node.getAttribute('title'); return `[${txt}](${href}${title ? ` "${title.replace(/"/g, '\\"')}"` : ''})`;
    }
    case 'SPAN': if (node.classList.contains('muted') && node.textContent.trim() === '→') return ''; return kids();
    case 'SUP': case 'SUB': case 'KBD': return `<${tag.toLowerCase()}>${kids()}</${tag.toLowerCase()}>`;
    default: return kids();
  }
}
const BLOCK_TAGS = new Set(['P', 'DIV', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'UL', 'OL', 'BLOCKQUOTE', 'PRE', 'HR', 'TABLE', 'DETAILS', 'FIGURE', 'SECTION', 'ARTICLE']);
function blocksMd(parent) { // children of a container → Markdown blocks
  const out = []; let inl = [];
  const flush = () => { const t = inl.map(inlineMd).join('').replace(/^\s+|\s+$/g, ''); if (t) out.push(t.split('\n').map(escLineStart).join('\n')); inl = []; };
  for (const c of parent.childNodes) {
    if (c.nodeType === 1 && BLOCK_TAGS.has(c.tagName)) { flush(); const b = blockMd(c); if (b !== null && b !== '') out.push(b); }
    else inl.push(c);
  }
  flush();
  return out;
}
function blockMd(el) {
  const tag = el.tagName;
  if (/^H[1-6]$/.test(tag)) { const t = inlineMd(el).replace(/\s*\n\s*/g, ' ').trim(); return t ? '#'.repeat(+tag[1]) + ' ' + t : ''; }
  if (tag === 'UL' || tag === 'OL') return listMd(el, '');
  if (tag === 'BLOCKQUOTE') return blocksMd(el).join('\n\n').split('\n').map((l) => (l ? '> ' + l : '>')).join('\n');
  if (tag === 'PRE') {
    const code = el.innerText.replace(/\n$/, ''); const lang = (/language-(\S+)/.exec(el.querySelector('code')?.className || '') || [])[1] || '';
    const f = /```/.test(code) ? '````' : '```'; return `${f}${lang}\n${code}\n${f}`;
  }
  if (tag === 'HR') return '---';
  if (tag === 'TABLE') return tableMd(el);
  if (tag === 'DIV' && el.classList.contains('card-line')) { const parts = [...el.children]; const kidsMd = (x) => (x ? [...x.childNodes].map(inlineMd).join('').trim() : ''); const front = kidsMd(parts[0]); const back = parts.length > 1 ? kidsMd(parts[parts.length - 1]) : ''; return front || back ? `${front} :: ${back}` : ''; }
  if (tag === 'DETAILS' || tag === 'FIGURE') { const c = el.cloneNode(true); c.removeAttribute('data-mdi'); return c.outerHTML; }
  if ([...el.children].some((c) => BLOCK_TAGS.has(c.tagName))) return blocksMd(el).join('\n\n');
  const t = inlineMd(el).replace(/^\s+|\s+$/g, '');
  return t.split('\n').map(escLineStart).join('\n');
}
function listMd(list, pad = '') {
  const ordered = list.tagName === 'OL'; let n = +(list.getAttribute('start') || 1);
  const lines = []; let lastInd = pad + '  ';
  const indent = (txt, ind) => txt.split('\n').map((l) => (l ? ind + l : l)).join('\n');
  for (const item of list.children) {
    if (item.tagName === 'UL' || item.tagName === 'OL') { lines.push(listMd(item, lastInd)); continue; } // Chrome puts nested lists beside <li>
    if (item.tagName !== 'LI') continue;
    const marker = ordered ? `${n++}. ` : '- ';
    const cb = item.querySelector(':scope > input[type=checkbox], :scope > p:first-child > input[type=checkbox]');
    const task = cb ? (cb.checked ? '[x] ' : '[ ] ') : '';
    const ind = pad + ' '.repeat(marker.length); lastInd = ind;
    const parts = []; let inl = [];
    const flush = () => { const t = inl.map(inlineMd).join('').replace(/^\s+|\s+$/g, ''); if (t) parts.push({ t: t.split('\n').map(escLineStart).join('\n') }); inl = []; };
    for (const c of item.childNodes) {
      if (c.nodeType === 1 && (c.tagName === 'UL' || c.tagName === 'OL')) { flush(); parts.push({ list: listMd(c, '') }); }
      else if (c.nodeType === 1 && c.tagName === 'P') { flush(); const t = inlineMd(c).trim(); if (t) parts.push({ t, para: true }); }
      else if (c.nodeType === 1 && BLOCK_TAGS.has(c.tagName)) { flush(); const t = blockMd(c); if (t) parts.push({ t, para: true }); }
      else inl.push(c);
    }
    flush();
    const first = parts[0] && !parts[0].list ? parts.shift() : { t: '' };
    let out = pad + marker + task + first.t.split('\n').map((l, i) => (i && l ? ind + l : l)).join('\n');
    for (const p of parts) out += (p.para ? '\n\n' : '\n') + indent(p.list || p.t, ind);
    lines.push(out.replace(/\s+$/, ''));
  }
  return lines.join('\n');
}
function tableMd(t) {
  const rows = [...t.querySelectorAll('tr')]; if (!rows.length) return '';
  const cell = (c) => inlineMd(c).replace(/\s*\n\s*/g, ' ').trim().replace(/\|/g, '\\|');
  const head = [...rows[0].children].map(cell); const w = head.length || 1;
  const al = [...rows[0].children].map((c) => ({ center: ':---:', right: '---:', left: ':---' })[c.getAttribute('align') || c.style.textAlign] || '---');
  const body = rows.slice(1).map((r) => { const c = [...r.children].map(cell); while (c.length < w) c.push(''); return `| ${c.slice(0, w).join(' | ')} |`; });
  return [`| ${head.join(' | ')} |`, `| ${al.join(' | ')} |`, ...body].join('\n');
}
/** The editable area → Markdown, keeping untouched blocks exactly as they were. */
function richToMd(root) {
  const kids = [...root.childNodes]; const used = new Set();
  let s = ''; let prevMdi = -2;
  const gap = () => { if (s && !s.endsWith('\n\n')) s = s.replace(/\n*$/, '\n\n'); };
  const addMd = (md) => { if (!md) return; gap(); s += md + '\n\n'; prevMdi = -2; };
  const addRaw = (mdi) => { if (prevMdi !== mdi - 1) gap(); s += RICH.blocks[mdi].raw; prevMdi = mdi; };
  if (RICH.blocks[0]?.sig === '') addRaw(0); // leading content that shows nothing (an HTML comment, say)
  for (let i = 0; i < kids.length;) {
    const nd = kids[i];
    const mdi = nd.nodeType === 1 && nd.hasAttribute('data-mdi') ? nd.getAttribute('data-mdi') : null;
    if (mdi !== null && RICH.blocks[+mdi] && !used.has(mdi)) {
      const grp = []; let j = i;
      for (; j < kids.length; j++) { const k = kids[j]; if (k.nodeType === 3 && !k.textContent.trim()) continue; if (k.nodeType === 1 && k.getAttribute('data-mdi') === mdi) grp.push(k); else break; }
      if (blockSig(grp) === RICH.blocks[+mdi].sig) addRaw(+mdi); else grp.forEach((g) => addMd(blockMd(g)));
      used.add(mdi); i = j; continue;
    }
    if (nd.nodeType === 1 && BLOCK_TAGS.has(nd.tagName)) { addMd(blockMd(nd)); i++; continue; }
    // loose inline content (text typed straight into the editor, or a stray <span>/<b>)
    const grp = []; let j = i;
    for (; j < kids.length && !(kids[j].nodeType === 1 && (BLOCK_TAGS.has(kids[j].tagName) || kids[j].hasAttribute('data-mdi'))); j++) grp.push(kids[j]);
    const t = grp.map(inlineMd).join('').trim(); if (t) addMd(t.split('\n').map(escLineStart).join('\n'));
    i = Math.max(j, i + 1);
  }
  return s.replace(/\s+$/, '') + (RICH.trailingNl && s.trim() ? '\n' : '');
}

/* ---------- editing ---------- */
const richEl = () => $('#ed-rich');
function richSync() {
  const el = richEl(); const n = cur(); if (!el || !n || n.deleted) return;
  const md = richToMd(el);
  if (md === n.body) return;
  n.body = md; const ta = $('#ed-src'); if (ta) ta.value = md;
  markDirty(); const st = $('#ed-stats'); if (st) st.textContent = statText(md);
}
function richSaveRange() {
  const el = richEl(); const s = getSelection(); if (!el || !s.rangeCount) return;
  const r = s.getRangeAt(0); if (el.contains(r.commonAncestorContainer)) RICH.range = r.cloneRange();
}
function richFocus() {
  const el = richEl(); if (!el) return null;
  const s = getSelection();
  if (document.activeElement === el && s.rangeCount && el.contains(s.getRangeAt(0).commonAncestorContainer)) { RICH.range = s.getRangeAt(0).cloneRange(); return el; } // the live caret wins
  if (document.activeElement !== el) el.focus({ preventScroll: true });
  if (RICH.range && el.contains(RICH.range.commonAncestorContainer)) { s.removeAllRanges(); s.addRange(RICH.range); }
  else if (!s.rangeCount || !el.contains(s.getRangeAt(0).commonAncestorContainer)) { const r = document.createRange(); r.selectNodeContents(el); r.collapse(false); s.removeAllRanges(); s.addRange(r); }
  return el;
}
const exec = (cmd, val = null) => document.execCommand(cmd, false, val);
function curBlock() {
  const el = richEl(); const s = getSelection(); if (!el || !s.rangeCount) return null;
  let nd = s.getRangeAt(0).startContainer; if (nd.nodeType === 3) nd = nd.parentNode;
  while (nd && nd !== el && !BLOCK_TAGS.has(nd.tagName) && nd.tagName !== 'LI') nd = nd.parentNode;
  return nd === el ? null : nd;
}
function closestIn(tag) {
  const el = richEl(); const s = getSelection(); if (!el || !s.rangeCount) return null;
  let nd = s.getRangeAt(0).startContainer; if (nd.nodeType === 3) nd = nd.parentNode;
  const t = nd.closest?.(tag); return t && el.contains(t) ? t : null;
}
function toggleInlineTag(tag, placeholder) { // Chrome's insertHTML turns <mark> into a styled <span>, so wrap with the DOM
  const s = getSelection(); if (!s.rangeCount) return;
  const on = closestIn(tag);
  if (on) { // unwrap, keeping the text selected
    const first = on.firstChild, last = on.lastChild; on.replaceWith(...on.childNodes);
    if (first) { const r = document.createRange(); r.setStartBefore(first); r.setEndAfter(last); s.removeAllRanges(); s.addRange(r); }
    return richSync();
  }
  const r = s.getRangeAt(0); const w = document.createElement(tag);
  if (r.collapsed) w.textContent = placeholder; else w.appendChild(r.extractContents());
  r.insertNode(w); r.selectNodeContents(w); s.removeAllRanges(); s.addRange(r);
  richSync();
}
function richToggleTask() {
  const el = richEl(); const s = getSelection(); if (!s.rangeCount) return;
  let list = closestIn('ul, ol');
  const r0 = s.getRangeAt(0);
  const inRange = (li) => r0.intersectsNode(li);
  if (list && [...list.querySelectorAll('li')].filter(inRange).every((li) => li.querySelector(':scope > input[type=checkbox]'))) {
    for (const li of [...list.querySelectorAll('li')].filter(inRange)) li.querySelector(':scope > input[type=checkbox]')?.remove();
    return richSync();
  }
  if (!list || list.tagName !== 'UL') { exec('insertUnorderedList'); list = closestIn('ul'); }
  if (!list) return;
  const r = getSelection().getRangeAt(0);
  for (const li of [...list.querySelectorAll('li')].filter((li) => r.intersectsNode(li))) {
    if (li.querySelector(':scope > input[type=checkbox]')) continue;
    const cb = document.createElement('input'); cb.type = 'checkbox'; cb.setAttribute('data-task', '0');
    li.insertBefore(document.createTextNode(' '), li.firstChild); li.insertBefore(cb, li.firstChild);
  }
  richSync();
}
function richFmt(f) {
  const el = richFocus(); if (!el) return;
  const blk = curBlock();
  const head = (n) => exec('formatBlock', blk && blk.tagName === 'H' + n ? 'p' : 'h' + n);
  ({
    bold: () => exec('bold'), italic: () => exec('italic'), strike: () => exec('strikeThrough'),
    mark: () => toggleInlineTag('mark', 'highlighted text'), code: () => toggleInlineTag('code', 'code'),
    link: () => richLinkDialog('web'), wiki: () => richLinkDialog('note'),
    ul: () => exec('insertUnorderedList'), ol: () => exec('insertOrderedList'), task: () => richToggleTask(),
    quote: () => (closestIn('blockquote') ? exec('outdent') : exec('formatBlock', 'blockquote')),
    h1: () => head(1), h2: () => head(2), h3: () => head(3), p: () => exec('formatBlock', 'p'),
    codeblock: () => (closestIn('pre') ? exec('formatBlock', 'p') : exec('formatBlock', 'pre')),
    table: () => exec('insertHTML', '<table><thead><tr><th>Column 1</th><th>Column 2</th><th>Column 3</th></tr></thead><tbody><tr><td><br></td><td><br></td><td><br></td></tr><tr><td><br></td><td><br></td><td><br></td></tr></tbody></table><p><br></p>'),
    hr: () => exec('insertHorizontalRule'),
    card: () => exec('insertHTML', '<p>Question :: Answer</p>'),
    date: () => exec('insertText', ymd()), time: () => exec('insertText', new Date().toTimeString().slice(0, 5)),
  })[f]?.();
  richSaveRange();
}
/** Insert Markdown (attachments, agenda, dictation) at the caret of the visual editor. */
function richInsertMd(md, { inline = false } = {}) {
  const el = richFocus(); if (!el) return;
  if (inline || !/\n|^[#>\-*+]|!\[|\]\(/.test(md.trim())) return exec('insertText', md.replace(/^\n+|\n+$/g, ''));
  exec('insertHTML', DOMPurify.sanitize(fixTaskInputs(marked.parse(md.trim())), PURIFY));
  richSaveRange();
}
function richLinkDialog(kind) {
  const saved = RICH.range?.cloneRange(); const selText = saved ? saved.toString() : '';
  const titles = [...new Set(liveNotes().filter((n) => !n.locked).map((n) => n.title).filter(Boolean))].sort((a, b) => a.localeCompare(b));
  const d = openDialog(`${dlgHead(kind === 'note' ? 'Link to a note' : 'Web link')}
    <form class="dialog-b" id="rl-form" style="gap:10px">
      ${kind === 'note'
        ? `<label class="field">Note<input class="input" id="rl-a" list="rl-notes" value="${esc(selText)}" placeholder="Start typing a note title" autocomplete="off"></label><datalist id="rl-notes">${titles.map((t) => `<option value="${esc(t)}">`).join('')}</datalist>
           <label class="field">Text to show <span class="muted small">(optional)</span><input class="input" id="rl-b" placeholder="Same as the note title"></label>`
        : `<label class="field">Web address<input class="input" id="rl-a" type="text" inputmode="url" autocomplete="off" placeholder="https://…" value="${/^https?:\/\//.test(selText) ? esc(selText) : ''}"></label>
           <label class="field">Text to show<input class="input" id="rl-b" value="${/^https?:\/\//.test(selText) ? '' : esc(selText)}" placeholder="Same as the address"></label>`}
    </form>
    <div class="dialog-f"><button class="btn" data-close>Cancel</button><button class="btn primary" form="rl-form">Insert link</button></div>`);
  setTimeout(() => $('#rl-a', d.el)?.focus(), 30);
  $('#rl-form', d.el).onsubmit = (e) => {
    e.preventDefault();
    const a = $('#rl-a', d.el).value.trim(); const b = $('#rl-b', d.el).value.trim(); if (!a) return;
    d.close();
    const el = richEl(); if (!el) return; el.focus({ preventScroll: true });
    if (saved && el.contains(saved.commonAncestorContainer)) { getSelection().removeAllRanges(); getSelection().addRange(saved); RICH.range = saved; } else richFocus();
    if (kind === 'note') exec('insertHTML', `<a href="#" class="wl${noteByTitle(a) ? '' : ' missing'}" data-wl="${esc(a)}">${esc(b || a)}</a>&nbsp;`);
    else { const url = /^[a-z][\w+.-]*:/i.test(a) ? a : 'https://' + a; if (!/^(https?|mailto):/i.test(url)) return toast('Only web (https) and mailto links can be added.', true); exec('insertHTML', `<a href="${esc(url)}">${esc(b || url)}</a>`); }
    richSync();
  };
}
function richEvents() {
  const E = $('#editor');
  document.addEventListener('selectionchange', () => { if (S.ui.mode === 'rich') richSaveRange(); });
  E.addEventListener('input', (e) => {
    if (e.target.id !== 'ed-rich') return;
    if (e.inputType === 'insertParagraph') { // a new item after a checklist item gets its own checkbox
      const li = closestIn('li'); const prev = li?.previousElementSibling;
      if (li && prev?.querySelector(':scope > input[type=checkbox]') && !li.querySelector(':scope > input[type=checkbox]')) {
        const cb = document.createElement('input'); cb.type = 'checkbox'; cb.setAttribute('data-task', '0');
        li.insertBefore(document.createTextNode(' '), li.firstChild); li.insertBefore(cb, li.firstChild);
        const r = document.createRange(); r.setStart(li, 2); r.collapse(true); getSelection().removeAllRanges(); getSelection().addRange(r);
      }
    }
    richSync();
  });
  E.addEventListener('keydown', (e) => {
    if (e.target.id !== 'ed-rich') return;
    if (formatKeys(e)) return;
    if (e.key === 'Tab' && closestIn('li')) { e.preventDefault(); exec(e.shiftKey ? 'outdent' : 'indent'); return; }
    if (e.key === 'Enter' && !e.shiftKey) { // Enter on an empty checklist item leaves the list
      const li = closestIn('li'); const cb = li?.querySelector(':scope > input[type=checkbox]');
      if (li && cb && !li.textContent.trim()) { cb.remove(); li.innerHTML = '<br>'; }
    }
  }, true);
  E.addEventListener('click', (e) => {
    const el = richEl(); if (!el || !el.contains(e.target)) return;
    const cb = e.target.closest('input[type=checkbox]');
    if (cb) { e.stopPropagation(); cb.toggleAttribute('checked', cb.checked); richSync(); return; }
    const a = e.target.closest('a');
    if (a) { // in the visual editor a click places the caret; Ctrl/⌘+click follows the link
      e.preventDefault(); e.stopPropagation();
      if (!(e.ctrlKey || e.metaKey)) return;
      if (a.classList.contains('wl')) return followWikiLink(a.dataset.wl);
      if (a.classList.contains('res-link')) return $(`#ed-prev a.res-link[data-res="${a.dataset.res}"]`)?.click();
      const href = a.getAttribute('href'); if (/^(https?|mailto):/i.test(href || '')) window.open(href, '_blank', 'noopener');
    }
  }, true);
  E.addEventListener('paste', (e) => {
    if (e.target.closest?.('#ed-rich') == null) return;
    const items = [...(e.clipboardData?.items || [])];
    if (items.some((i) => i.type.startsWith('image/'))) return; // the editor's image paste handler attaches it
    const html = e.clipboardData?.getData('text/html');
    if (html) {
      e.preventDefault();
      const clean = DOMPurify.sanitize(html, { ALLOWED_TAGS: ['p', 'br', 'b', 'strong', 'i', 'em', 's', 'del', 'strike', 'u', 'mark', 'code', 'pre', 'a', 'ul', 'ol', 'li', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'blockquote', 'hr', 'table', 'thead', 'tbody', 'tr', 'th', 'td', 'img'], ALLOWED_ATTR: ['href', 'src', 'alt', 'title'] });
      exec('insertHTML', clean);
    }
  }, true);
  E.addEventListener('mousedown', (e) => { // keep the caret in the visual editor while using the toolbar
    if (S.ui.mode !== 'rich') return;
    const b = e.target.closest('.ed-bar [data-fmt], .ed-bar [data-tbmenu]'); if (b) e.preventDefault();
  });
}
