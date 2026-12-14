/* ============================================================
   Editor toolbar: grouped icon buttons, menus for headings, insert,
   AI and export, keyboard navigation, and Markdown formatting that
   keeps the browser's own undo (Ctrl+Z) working.
   ============================================================ */
Object.assign(ICONS, {
  edit: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13.5 6.5 4 4"/></svg>',
  split: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4.5" width="18" height="15" rx="2.5"/><path d="M12 4.5v15"/></svg>',
  view: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.8"/></svg>',
  strike: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.5 12h15"/><path d="M16.2 7c-.8-1.5-2.3-2.4-4.3-2.4-2.6 0-4.3 1.4-4.3 3.2 0 1.2.6 2 1.8 2.6"/><path d="M8 17c.8 1.5 2.4 2.4 4.3 2.4 2.7 0 4.4-1.4 4.4-3.3 0-.6-.1-1.1-.4-1.6"/></svg>',
  mark: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m14.5 4.5 5 5-7.5 7.5h-5v-5z"/><path d="m9 12.5 3.5 3.5"/><path d="M4 20.5h16"/></svg>',
  code: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m8 8-4 4 4 4M16 8l4 4-4 4M13.5 5l-3 14"/></svg>',
  link: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/></svg>',
  wiki: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 4.5H5v15h3M16 4.5h3v15h-3"/><path d="M9.5 12h5"/></svg>',
  ul: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9.5 6h10.5M9.5 12h10.5M9.5 18h10.5"/><circle cx="4.8" cy="6" r="1.2" fill="currentColor" stroke="none"/><circle cx="4.8" cy="12" r="1.2" fill="currentColor" stroke="none"/><circle cx="4.8" cy="18" r="1.2" fill="currentColor" stroke="none"/></svg>',
  ol: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 6h10M10 12h10M10 18h10"/><path d="M4 4.5h1.4V9M3.8 9h3.1M3.8 14.3c.2-.7.8-1.2 1.6-1.2.9 0 1.5.6 1.5 1.3 0 1.2-3.1 2-3.1 3.6h3.2"/></svg>',
  task: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="4" width="6" height="6" rx="1.3"/><path d="m4.4 15.6 1.6 1.6 3-3.2"/><path d="M13 7h7.5M13 16h7.5"/></svg>',
  quote: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5.5v13"/><path d="M9.5 8h10M9.5 12h10M9.5 16h6.5"/></svg>',
  plus: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
  attach: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 11.5 12.6 19a5 5 0 0 1-7.1-7.1L13 4.4a3.3 3.3 0 0 1 4.7 4.7l-7.5 7.5a1.7 1.7 0 0 1-2.4-2.4l6.8-6.8"/></svg>',
  mic: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/></svg>',
  ai: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m11 3.5 1.8 4.7 4.7 1.8-4.7 1.8L11 16.5l-1.8-4.7L4.5 10l4.7-1.8z"/><path d="m18.5 14.5.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z"/></svg>',
  history: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 12a8.5 8.5 0 1 0 2.6-6.1L3.5 8.4"/><path d="M3.5 3.5v4.9h4.9M12 7.5V12l3 2"/></svg>',
  share: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V3.5M7.5 8 12 3.5 16.5 8"/><path d="M5 12.5V19a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6.5"/></svg>',
  dots: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="5.5" cy="12" r="1.6" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.6" fill="currentColor" stroke="none"/><circle cx="18.5" cy="12" r="1.6" fill="currentColor" stroke="none"/></svg>',
  caret: '<svg viewBox="0 0 24 24" aria-hidden="true" class="tb-caret"><path d="m7 10 5 5 5-5"/></svg>',
  flag: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5.5 21V4M5.5 4.5h11l-2.2 4 2.2 4h-11"/></svg>',
  back: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>',
});

const MOD = /Mac|iPhone|iPad/.test(navigator.platform || '') ? '⌘' : 'Ctrl';
/** Formatting commands: [id, label, icon, shortcut, run] */
const FMT = {
  bold: ['Bold', '<b class="tb-glyph">B</b>', `${MOD}+B`, () => wrapSel('**', '**', 'bold text')],
  italic: ['Italic', '<i class="tb-glyph tb-it">I</i>', `${MOD}+I`, () => wrapSel('*', '*', 'italic text')],
  strike: ['Strikethrough', ICONS.strike, `${MOD}+Shift+X`, () => wrapSel('~~', '~~', 'struck text')],
  mark: ['Highlight', ICONS.mark, `${MOD}+Shift+H`, () => wrapSel('==', '==', 'highlighted text')],
  code: ['Inline code', ICONS.code, `${MOD}+E`, () => wrapSel('`', '`', 'code')],
  link: ['Web link', ICONS.link, `${MOD}+Shift+L`, () => insertLink()],
  wiki: ['Link to a note  [[ ]]', ICONS.wiki, '[[', () => wrapSel('[[', ']]', '')],
  ul: ['Bulleted list', ICONS.ul, `${MOD}+Shift+8`, () => toggleLines('- ')],
  ol: ['Numbered list', ICONS.ol, `${MOD}+Shift+7`, () => toggleLines('1. ')],
  task: ['Checklist', ICONS.task, `${MOD}+Shift+9`, () => toggleLines('- [ ] ')],
  quote: ['Quote', ICONS.quote, `${MOD}+Shift+.`, () => toggleLines('> ')],
  h1: ['Heading 1', '<b class="tb-glyph">H1</b>', `${MOD}+Alt+1`, () => setHeading(1)],
  h2: ['Heading 2', '<b class="tb-glyph">H2</b>', `${MOD}+Alt+2`, () => setHeading(2)],
  h3: ['Heading 3', '<b class="tb-glyph">H3</b>', `${MOD}+Alt+3`, () => setHeading(3)],
  p: ['Normal text', '<span class="tb-glyph">¶</span>', `${MOD}+Alt+0`, () => setHeading(0)],
  codeblock: ['Code block', '<span class="tb-glyph">```</span>', '', () => wrapBlock('```\n', '\n```', 'code')],
  table: ['Table', '<span class="tb-glyph">▦</span>', '', () => { const t = '| Column 1 | Column 2 | Column 3 |\n| --- | --- | --- |\n|  |  |  |\n|  |  |  |'; insertBlock(t, 2, 8); }],
  hr: ['Divider line', '<span class="tb-glyph">―</span>', '', () => insertBlock('---')],
  card: ['Flashcard line  question :: answer', '<span class="tb-glyph">::</span>', '', () => insertBlock('Question :: Answer', 0, 8)],
  date: ['Today’s date', '<span class="tb-glyph">📅</span>', '', () => insertText(ymd())],
  time: ['Current time', '<span class="tb-glyph">◷</span>', '', () => insertText(new Date().toTimeString().slice(0, 5))],
};
function applyFmt(f) { if (S.ui.mode === 'rich' && richEl()) return richFmt(f); FMT[f]?.[3](); }

/* ---------- text editing that keeps undo ---------- */
function edTA() { return $('#ed-src'); }
function replaceRange(ta, a, b, text, selA, selB) {
  ta.focus(); ta.setSelectionRange(a, b);
  let ok = false;
  try { ok = document.execCommand('insertText', false, text); } catch { ok = false; }
  if (!ok || ta.value.slice(a, a + text.length) !== text) { ta.value = ta.value.slice(0, a) + text + ta.value.slice(b); }
  ta.setSelectionRange(selA ?? a + text.length, selB ?? selA ?? a + text.length);
  ta.dispatchEvent(new Event('input', { bubbles: true }));
}
function ensureEditable() {
  const ta = edTA();
  if (!ta || ta.readOnly) return null;
  if (S.ui.mode === 'view') { S.ui.mode = 'split'; renderEditor(); return edTA(); }
  return ta;
}
function insertText(text) { if (S.ui.mode === 'rich' && richEl()) return richInsertMd(text, { inline: true }); const ta = ensureEditable(); if (!ta) return; replaceRange(ta, ta.selectionStart, ta.selectionEnd, text); }
function insertAtCursor(text, selectInner) { if (S.ui.mode === 'rich' && richEl()) return richInsertMd(text); const ta = ensureEditable(); if (!ta) return; const a = ta.selectionStart; replaceRange(ta, a, ta.selectionEnd, text, a + (selectInner ?? text.length)); }
function wrapSel(before, after = before, placeholder = '') {
  const ta = ensureEditable(); if (!ta) return;
  const { selectionStart: a, selectionEnd: b, value } = ta;
  const sel = value.slice(a, b);
  // toggle off when the selection is already wrapped
  if (sel && value.slice(a - before.length, a) === before && value.slice(b, b + after.length) === after) {
    return replaceRange(ta, a - before.length, b + after.length, sel, a - before.length, b - before.length);
  }
  if (sel.startsWith(before) && sel.endsWith(after) && sel.length >= before.length + after.length) {
    const inner = sel.slice(before.length, sel.length - after.length); return replaceRange(ta, a, b, inner, a, a + inner.length);
  }
  const body = sel || placeholder;
  replaceRange(ta, a, b, before + body + after, a + before.length, a + before.length + body.length);
}
function lineSpan(ta) {
  const { selectionStart: a, selectionEnd: b, value } = ta;
  const ls = value.lastIndexOf('\n', a - 1) + 1;
  let le = value.indexOf('\n', b > a && value[b - 1] === '\n' ? b - 1 : b); if (le < 0) le = value.length;
  return [ls, le];
}
const LINE_PREFIX = /^(\s*)(?:[-*+] \[[ xX]\] |[-*+] |\d+[.)] |> )?/;
function toggleLines(prefix) {
  const ta = ensureEditable(); if (!ta) return;
  const [ls, le] = lineSpan(ta);
  const lines = ta.value.slice(ls, le).split('\n');
  const isP = (l) => (prefix === '1. ' ? /^\s*\d+[.)] /.test(l) : prefix === '- ' ? /^\s*[-*+] (?!\[[ xX]\] )/.test(l) : l.trimStart().startsWith(prefix));
  const allOn = lines.filter((l) => l.trim()).every(isP) && lines.some((l) => l.trim());
  let k = 0;
  const out = lines.map((l) => {
    if (!l.trim() && lines.length > 1) return l;
    const [, ind] = LINE_PREFIX.exec(l); const rest = l.slice(LINE_PREFIX.exec(l)[0].length);
    if (allOn) return ind + rest;
    k++; return ind + (prefix === '1. ' ? `${k}. ` : prefix) + rest;
  }).join('\n');
  const single = lines.length === 1;
  replaceRange(ta, ls, le, out, single ? ls + out.length : ls, ls + out.length);
}
function setHeading(level) {
  const ta = ensureEditable(); if (!ta) return;
  const [ls, le] = lineSpan(ta);
  const lines = ta.value.slice(ls, le).split('\n');
  const cur = /^(#{1,6}) /.exec(lines[0]);
  const lvl = cur && cur[1].length === level ? 0 : level; // pressing the same heading again turns it off
  const out = lines.map((l) => (l.trim() ? (lvl ? '#'.repeat(lvl) + ' ' : '') + l.replace(/^#{1,6} /, '') : l)).join('\n');
  replaceRange(ta, ls, le, out, ls + out.length);
}
function insertBlock(text, selStart = null, selLen = 0) { // put a block on its own lines; optionally select part of it
  if (S.ui.mode === 'rich' && richEl()) return richInsertMd(text);
  const ta = ensureEditable(); if (!ta) return;
  const { selectionStart: a, selectionEnd: b, value } = ta;
  const before = value.slice(0, a);
  const pre = !before ? '' : before.endsWith('\n\n') ? '' : before.endsWith('\n') ? '\n' : '\n\n';
  const after = value.slice(b);
  const post = after.startsWith('\n\n') ? '' : after.startsWith('\n') ? '\n' : '\n\n';
  const t = pre + text + post;
  const base = a + pre.length;
  if (selStart === null) return replaceRange(ta, a, b, t, base + text.length);
  replaceRange(ta, a, b, t, base + selStart, base + selStart + selLen);
}
function wrapBlock(before, after, placeholder) {
  const ta = ensureEditable(); if (!ta) return;
  const { selectionStart: a, selectionEnd: b, value } = ta;
  const body = value.slice(a, b) || placeholder;
  const pre = a === 0 || value[a - 1] === '\n' ? '' : '\n';
  replaceRange(ta, a, b, pre + before + body + after + (value[b] === '\n' ? '' : '\n'), a + pre.length + before.length, a + pre.length + before.length + body.length);
}
function insertLink() {
  const ta = ensureEditable(); if (!ta) return;
  const { selectionStart: a, selectionEnd: b, value } = ta;
  const sel = value.slice(a, b);
  if (/^https?:\/\/\S+$/.test(sel)) return replaceRange(ta, a, b, `[link text](${sel})`, a + 1, a + 10);
  const text = sel || 'link text'; const t = `[${text}](https://)`;
  replaceRange(ta, a, b, t, a + text.length + 3, a + t.length - 1);
}

/* ---------- toolbar ---------- */
const CAP = { bold: 'Bold', italic: 'Italic', strike: 'Strike', mark: 'Highlight', code: 'Code', link: 'Web link', wiki: 'Note link', ul: 'Bullets', ol: 'Numbers', task: 'Checklist', quote: 'Quote' };
const MODES = [['edit', 'Source', 'Markdown source', 'E'], ['split', 'Split', 'Source and preview side by side', 'S'], ['view', 'Preview', 'Read-only preview', 'V'], ['rich', 'Visual', 'Visual editor (WYSIWYG): edit the formatted note directly', 'W']];
ICONS.rich = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.5 7V5.5h9V7M9 5.5V18M7 18h4"/><path d="M17.5 9.5V19M15.8 9.5h3.4M15.8 19h3.4"/></svg>';
/** One toolbar button: small icon with its name beside it. */
const tb = (attrs, icon, cap, { tip = cap, key = '', cls = '', dd = false, pressed = null } = {}) =>
  `<button class="tb-btn${cls ? ' ' + cls : ''}" ${attrs} title="${esc(tip + (key ? ` (${key})` : ''))}" aria-label="${esc(tip)}"${dd ? ' aria-haspopup="menu"' : ''}${pressed !== null ? ` aria-pressed="${pressed}"` : ''}><span class="tb-ic">${icon}</span><span class="tb-lbl">${esc(cap)}</span>${dd ? '<span class="tb-dd" aria-hidden="true">▾</span>' : ''}</button>`;
const fb = (id, cls = '') => { const [l, ic, k] = FMT[id]; return tb(`data-fmt="${id}"`, ic, CAP[id] || l, { tip: l, key: k, cls }); };
const grp = (name, html, cls = '') => `<div class="tb-grp${cls ? ' ' + cls : ''}" role="group" aria-label="${name}"><span class="tb-cat" aria-hidden="true">${name}</span>${html}</div>`;

function editorToolbar(n) {
  const mode = S.ui.mode;
  const back = n.projectId && S.projects.has(n.projectId)
    ? `<button class="btn sm tb-proj" data-act="to-project" title="Back to the project">${ICONS.back}<span>${esc(S.projects.get(n.projectId).name)}</span></button>`
    : `<button class="tb-btn tb-back mobile-only" data-act="back" aria-label="Back to list" title="Back to list"><span class="tb-ic">${ICONS.back}</span></button>`;
  if (n.deleted) return `<div class="ed-bar trash" role="toolbar" aria-label="Editor tools">${back}<span class="chip bad">In trash</span><button class="btn sm" data-act="restore">Restore</button><button class="btn sm danger" data-act="purge">Delete forever</button></div>`;
  const seg = ([m, cap, tip, k]) => `<button class="tb-seg-b" data-mode="${m}" aria-pressed="${mode === m}" title="${esc(tip)} (${MOD}+Alt+${k})" aria-label="${esc(cap)}: ${esc(tip)}"><span class="tb-ic">${ICONS[m]}</span><span class="tb-lbl">${cap}</span></button>`;
  return `<div class="ed-bar" role="toolbar" aria-label="Editor tools">
    <div class="tb-row tb-row1">
      ${back}
      ${grp('View', `<div class="tb-seg">${MODES.map(seg).join('')}</div>`)}
      ${grp('Insert', `
        ${tb('data-act="attach"', ICONS.attach, 'Attach', { tip: 'Attach an image (with text recognition), PDF or file' })}
        ${tb('data-act="voice" id="voice-btn"', voice.active ? '<span class="rec-dot"></span>' : ICONS.mic, voice.active ? 'Stop' : 'Dictate', { tip: voice.active ? 'Stop dictation' : 'Dictate (speech to text)', cls: voice.active ? 'rec' : '', pressed: voice.active })}
        ${tb('data-fmt="table"', '<span class="tb-glyph">▦</span>', 'Table', { tip: 'Insert a table' })}
        ${tb('data-tbmenu="insert"', ICONS.plus, 'More', { tip: 'Insert a code block, divider, flashcard, date or time, plus any button hidden for space', dd: true })}`)}
      ${grp('AI', tb('data-tbmenu="ai"', ICONS.ai, 'Assist', { tip: 'AI: summarize, suggest tags, make flashcards', dd: true }))}
      ${grp('Note', `
        ${tb('data-act="history"', ICONS.history, 'History', { tip: 'Version history' })}
        ${tb('data-act="print"', ICONS.print, 'Print', { tip: 'Print or save as PDF', key: `${MOD}+P` })}
        ${tb('data-tbmenu="share"', ICONS.share, 'Share', { tip: 'Publish as a web page, export Markdown, copy link', dd: true, cls: 'nb-share' })}
        ${tb('data-act="trash"', ICONS.del, 'Delete', { tip: 'Move to trash', cls: 'danger' })}
        ${tb('data-act="more"', ICONS.dots, 'More', { tip: 'More: importance, new note, subpage, duplicate, move…', key: 'Shift+F10', cls: 'nb-more' })}`, 'tb-end tb-note')}
    </div>
    <div class="tb-row tb-row2">
      ${grp('Style', tb('data-tbmenu="heading"', '<b class="tb-glyph">H</b>', 'Heading', { tip: 'Heading or normal text', key: `${MOD}+Alt+1…3`, dd: true }))}
      ${grp('Text', `${fb('bold', 'tb-g')}${fb('italic', 'tb-g')}${fb('strike', 'tb-g')}${fb('mark', 'tb-g')}${fb('code', 'tb-g')}`)}
      ${grp('Links', `${fb('link')}${fb('wiki')}`)}
      ${grp('Lists', `${fb('ul')}${fb('ol')}${fb('task')}${fb('quote')}`, 'tb-end')}
    </div>
  </div>`;
}
/** Which buttons are hidden for space: the Insert menu lists them so nothing is out of reach. */
function hiddenTools() {
  const bar = $('#editor .ed-bar'); if (!bar) return { fmt: [], acts: [] };
  const hid = (sel) => $$(sel, bar).filter((b) => b.offsetParent === null);
  return { fmt: hid('[data-fmt]').map((b) => b.dataset.fmt), acts: hid('[data-act],[data-tbmenu="share"],[data-tbmenu="ai"],[data-mode="split"]').map((b) => b.dataset.act || b.dataset.tbmenu || 'split') };
}
function toolbarMenu(kind, btn) {
  const n = cur(); if (!n) return;
  const f = (id) => ({ icon: FMT[id][1], label: FMT[id][0], kbd: FMT[id][2] && !FMT[id][2].startsWith('[') ? FMT[id][2] : '', act: () => applyFmt(id) });
  let items, title;
  if (kind === 'heading') { title = 'Heading'; items = ['p', 'h1', 'h2', 'h3'].map(f); }
  if (kind === 'link') { title = 'Link'; items = [{ ...f('link'), label: 'Web link…' }, { ...f('wiki'), label: 'Link to a note…', kbd: '[[' }]; }
  if (kind === 'insert') {
    title = 'Insert';
    const h = hiddenTools();
    const base = ['codeblock', 'hr', 'card', 'date', 'time'];
    items = base.map(f);
    if (h.fmt.length) items.push('-', ...h.fmt.filter((x) => !base.includes(x)).map(f));
    const actsMenu = {
      history: { icon: ICONS.history, label: 'Version history…', act: () => historyDialog(n) },
      print: { icon: ICONS.print, label: 'Print or save as PDF…', kbd: `${MOD}+P`, act: () => openPrint({ target: 'note' }) },
      share: { icon: ICONS.share, label: 'Share and export…', act: () => toolbarMenu('share', btn) },
      attach: { icon: ICONS.attach, label: 'Attach image, PDF or file…', act: () => attachDialog() },
      voice: { icon: ICONS.mic, label: 'Dictate', act: () => toggleVoice() },
      ai: { icon: ICONS.ai, label: 'AI tools…', act: () => toolbarMenu('ai', btn) },
      trash: { icon: ICONS.del, label: 'Delete note', danger: true, act: () => deleteNotes([n.id]) },
      split: { icon: ICONS.split, label: 'Split layout (source + preview)', act: () => setEditorMode('split') },
    };
    const extra = h.acts.map((a) => actsMenu[a]).filter(Boolean);
    if (extra.length) items.push('-', ...extra);
  }
  if (kind === 'ai') {
    title = aiReady() ? 'AI tools' : 'AI tools (offline fallbacks; set a provider in Settings → AI)';
    items = [
      { icon: '≡', label: 'Summarize this note', act: () => aiSummarize(n) },
      { icon: '#', label: 'Suggest tags', act: () => aiAutoTag(n) },
      { icon: '🃏', label: 'Make flashcards', act: () => aiCards(n) },
    ];
  }
  if (kind === 'share') {
    title = 'Share and export';
    items = [
      { icon: '🌐', label: 'Publish as a web page (.html)', act: () => publishNote(n) },
      { icon: 'M↓', label: 'Export as Markdown (.md)', act: () => download(safeName(n.title) + '.md', noteToMd(n), 'text/markdown') },
      { icon: '⎙', label: 'Print or save as PDF…', kbd: `${MOD}+P`, act: () => openPrint({ target: 'note' }) },
      { icon: '🔗', label: 'Copy link to this note  [[ ]]', act: async () => { try { await navigator.clipboard.writeText(`[[${n.title || 'Untitled'}]]`); toast('Link copied. Paste it into another note.'); } catch { toast('Could not copy to the clipboard.', true); } } },
    ];
  }
  showCtxMenu(items, btn, { title, returnFocus: btn });
}
function aiReady() { return (S.settings.ai?.provider || 'none') !== 'none'; }

/** Arrow keys move between toolbar buttons (one Tab stop for the whole bar is not used: every button stays tabbable). */
function toolbarKeys(e) {
  const bar = e.target.closest('.ed-bar'); if (!bar) return false;
  if (!['ArrowLeft', 'ArrowRight', 'Home', 'End', 'ArrowUp', 'ArrowDown'].includes(e.key) || !e.target.matches('button')) return false;
  const bs = $$('button', bar).filter((b) => b.offsetParent !== null && !b.disabled);
  if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { // jump to the nearest button in the other row
    const row = e.target.closest('.tb-row'); const other = $$('.tb-row', bar).find((r) => r !== row); if (!other) return false;
    const x = e.target.getBoundingClientRect().left; const cand = bs.filter((b) => other.contains(b));
    const nx = cand.sort((p, q) => Math.abs(p.getBoundingClientRect().left - x) - Math.abs(q.getBoundingClientRect().left - x))[0];
    e.preventDefault(); nx?.focus(); return true;
  }
  const i = bs.indexOf(e.target);
  const nx = { ArrowLeft: bs[(i - 1 + bs.length) % bs.length], ArrowRight: bs[(i + 1) % bs.length], Home: bs[0], End: bs[bs.length - 1] }[e.key];
  e.preventDefault(); nx?.focus(); return true;
}
/** Shortcuts inside the note body. Returns true when handled. */
function formatKeys(e) {
  const mod = e.ctrlKey || e.metaKey; if (!mod) return false;
  const k = e.key.toLowerCase(); const c = e.code;
  const map = [
    [!e.shiftKey && !e.altKey && k === 'b', 'bold'], [!e.shiftKey && !e.altKey && k === 'i', 'italic'], [!e.shiftKey && !e.altKey && k === 'e', 'code'],
    [e.shiftKey && !e.altKey && k === 'x', 'strike'], [e.shiftKey && !e.altKey && k === 'h', 'mark'], [e.shiftKey && !e.altKey && k === 'l', 'link'],
    [e.shiftKey && !e.altKey && c === 'Digit8', 'ul'], [e.shiftKey && !e.altKey && c === 'Digit7', 'ol'], [e.shiftKey && !e.altKey && c === 'Digit9', 'task'], [e.shiftKey && !e.altKey && c === 'Period', 'quote'],
    [e.altKey && !e.shiftKey && c === 'Digit1', 'h1'], [e.altKey && !e.shiftKey && c === 'Digit2', 'h2'], [e.altKey && !e.shiftKey && c === 'Digit3', 'h3'], [e.altKey && !e.shiftKey && c === 'Digit0', 'p'],
  ];
  const hit = map.find(([on]) => on); if (!hit) return false;
  e.preventDefault(); applyFmt(hit[1]); return true;
}
/** Layout shortcuts work anywhere in the editor. */
function setEditorMode(m) {
  if (m === S.ui.mode) return;
  if (S.ui.mode === 'rich') richSync();
  S.ui.mode = m; S.settings.editorMode = m; saveSettings(); renderEditor();
  (m === 'view' ? $(`[data-mode="view"]`) : m === 'rich' ? $('#ed-rich') : $('#ed-src'))?.focus();
}
function modeKeys(e) {
  if (!(e.ctrlKey || e.metaKey) || !e.altKey || e.shiftKey) return false;
  const m = { KeyE: 'edit', KeyS: 'split', KeyV: 'view', KeyW: 'rich' }[e.code]; if (!m || S.ui.view !== 'notes' || !cur() || cur().locked) return false;
  e.preventDefault(); setEditorMode(m); return true;
}

/** Make each toolbar row fit: drop category names, tighten spacing, drop names of self-explanatory buttons (B, I…),
    then hide the least-used buttons of that row one at a time (they move into Insert → More ▾); names go only on phones. */
const TB_HIDE_ORDER = ['[data-act="history"]', '[data-fmt="strike"]', '[data-fmt="mark"]', '[data-act="print"]', '[data-fmt="quote"]', '[data-fmt="table"]', '[data-fmt="code"]', '#voice-btn:not(.rec)', '[data-fmt="ol"]', '[data-mode="split"]', '[data-fmt="wiki"]', '[data-tbmenu="ai"]', '[data-act="trash"]', '[data-tbmenu="share"]', '[data-fmt="link"]', '[data-act="attach"]', '[data-fmt="ul"]', '[data-fmt="italic"]'];
function fitToolbar() {
  const bar = $('#editor .ed-bar'); if (!bar || !bar.querySelector('.tb-row')) return;
  const over = (r) => r.scrollWidth > r.clientWidth + 1;
  for (const r of $$('.tb-row', bar)) { // each row fits on its own, so a roomy row keeps its names
    r.classList.remove('lv1', 'lv2', 'lv3', 'lv6');
    $$('.tb-hide', r).forEach((x) => x.classList.remove('tb-hide'));
    $$('.tb-grp', r).forEach((g) => { g.hidden = false; });
    for (const c of ['lv1', 'lv2', 'lv3']) { if (!over(r)) break; r.classList.add(c); }
    const hideSome = () => { for (const sel of TB_HIDE_ORDER) { if (!over(r)) break; $(sel, r)?.classList.add('tb-hide'); } };
    if (over(r)) { hideSome(); if (over(r)) { $$('.tb-hide', r).forEach((x) => x.classList.remove('tb-hide')); r.classList.add('lv6'); hideSome(); } }
    $$('.tb-grp', r).forEach((g) => { g.hidden = !g.querySelector('button:not(.tb-hide)'); });
  }
}
let tbObserver = null;
function watchToolbar() {
  if (tbObserver || !window.ResizeObserver) return;
  let w = 0;
  tbObserver = new ResizeObserver((es) => { const nw = Math.round(es[0].contentRect.width); if (nw !== w) { w = nw; requestAnimationFrame(fitToolbar); } });
  tbObserver.observe($('#editor'));
}
