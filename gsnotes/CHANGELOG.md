# MyGSNotes+ changelog

## 26.12.15 — 2026-12-14

### Changed
- **Every toolbar item is a modern button** (both rows): bordered, rounded, raised on hover, with a clear pressed/open state. The View switcher is a segmented pill whose active mode is filled with the accent colour. Share stays accent-filled and Delete red. B / I / S-type buttons become compact squares when the toolbar is tight, and everything still fits and hides by usage order as before.
- **Subpage icon in the editor title:** a subpage shows a ↳ badge before its title (hover: *Subpage of …*), in addition to the arrow and indent in the note list.

### Version
- Version numbering is now **26.12.15** (no fourth part for this release).

## 26.12.14.1 — 2026-12-14

### Added
- **Notebook colour tags.** Right-click or double-click a notebook → *Colour tag*: ten preset colours, a custom colour, or none, with a live preview. The colour tints the notebook in the sidebar (background and edge), the list header, the editor's notebook picker, and the notebook label on notes shown in *All notes*, tags and search. Stored on the notebook (`color`), so it travels with backups and sync.
- **Subpage arrow.** Subpages show a ↳ arrow before their name in the note list (hover for *Subpage of …*), and the editor's *Subpage of* line starts with the same arrow.

### Changed
- **Note buttons (top-right of the toolbar)** are real buttons now: bordered, raised on hover. **Share** is filled with the accent colour, **Delete** is red-outlined and turns solid red on hover, **History**, **Print** and **More** are neutral. They still shrink and hide with the toolbar's fitting steps.

## 26.12.02.7 — 2026-12-02

### Changed
- **Toolbar in two slim rows, grouped by category.** Top row: View, Insert, AI, Note. Bottom row: Style, Text, Links, Lists. Buttons are 28 px high with the icon and name side by side; small category names label each group.
- Each row fits independently: category names, then spacing, then names of B/I/S-type buttons, then least-used buttons (into Insert → More ▾); icons only on phones.
- **Table** is a button in Insert; **Web link** and **Note link** are separate buttons again; the AI menu is called **Assist**.
- ↑/↓ move between toolbar rows.


## 26.12.02.6 — 2026-12-02

### Added
- **Visual (WYSIWYG) layout** (Ctrl/⌘+Alt+W): edit the formatted note directly. Notes stay Markdown: untouched blocks are written back byte for byte; changed blocks are converted from HTML. Toolbar, shortcuts, link dialogs (web and note), checklists, tables, attachments, dictation and paste all work in Visual. Ctrl/⌘+click follows links.
- Settings → *Editor opens in* offers Visual.

### Changed
- **Toolbar buttons show an icon and a name**, and the groups are spread across the full width. Space is recovered one button at a time (least used first, into Insert ▾); names are hidden only on phones.
- Web link and note link are combined into **Link ▾**. AI sits in the Insert group. Layout names: Source, Split, Preview, Visual.
- Checklist items no longer show a bullet next to the checkbox.

### Fixed
- Note-list previews showed Markdown escape backslashes (for example `1\.`); they now show the plain text.


## 26.12.02.5 — 2026-12-02

### Added
- **Importance** for every note, with an editable colour scale (default Critical, High, Medium, Low). The line under the note title takes the level's colour and gets thicker for higher levels (6 px → 2 px; 1 px grey for none); the note list shows a colour dot; print colours the title rule.
- **Edit importance levels** dialog: rename, recolour, reorder, add (up to 8), remove (with confirmation; affected notes get none), default level for new notes. Levels are included in backups and sync.
- Set importance from the chip under the title, the note menu, the palette, or **I** on selected notes (1–9 / 0), with Undo. Sort by Importance; search `imp:`, `imp:x+`, `imp:none`, `is:important`. Markdown export/import of `importance`. Encrypted in vaults.
- Editor formatting: **Strikethrough**, **Highlight** (`==text==`, rendered as a highlight), **Web link**, **Numbered list**, **Quote**, **Heading 1–3 / normal text**, **Table**, **Code block**, **Divider**, **date / time**, with keyboard shortcuts.

### Changed
- **New editor toolbar**: icon buttons in groups (Layout, Text, Lists, Insert, AI, Note) with tooltips that show shortcuts; menus for Headings, Insert, AI and Share & export. One row at every width: it drops labels, then moves less-used buttons into Insert ▾. Arrow-key navigation.
- List and heading buttons now work on every selected line and toggle off when pressed again. Toolbar edits keep the browser's undo (Ctrl+Z).
- Ctrl+S no longer fires on Ctrl+Alt+S.


## 26.12.02.4 — 2026-12-02

### Added
- **Duplicate, Move and Delete icons** in the note-list header next to **+ Note**. They act on the selection, or on the open note; a badge shows how many notes; disabled with a tooltip when there is nothing to act on. In the Trash: Restore and Delete forever.
- **+ Note asks what kind of note to add**: Note, Task (with due date), Checklist, Subpage, Today's daily note, Meeting notes, Flashcards, Project item, Quick capture, and every note in the Templates notebook. Notebook picker and optional title; keyboard 1–9, arrows, Enter; remembers the last kind. The sidebar **+ New** and the empty-list button use the same chooser; **Alt+N** still makes a blank note instantly. Command palette: *New note…*.

### Changed
- The **version number** now shows under the app title in the sidebar (click it for About).
- The note-list header compacts its title and icons when the list column is narrow.


## 26.12.02.3 — 2026-12-02

### Added
- **Note right-click menu** (also ⋯ on each row, ⋯ in the editor, Shift+F10): open, new note, new subpage, duplicate (with or without subpages), move to notebook, demote/promote, move up/down, make task/note, copy link, print, export, delete (with or without subpages); Restore / Delete forever in the Trash.
- **Subpages** (OneNote-style promote/demote, three levels), indented and collapsible in the list, with a breadcrumb in the editor.
- **Move to notebook** dialog with search and New notebook; drag notes onto sidebar notebooks.
- **Sort** menu for the note list, including **Custom order** with drag-to-reorder.
- **Multi-select** (Ctrl/⌘+click, Shift+click, Ctrl+A) with bulk Move, Duplicate, Delete.
- **Undo** on delete, move, duplicate, promote and demote.
- Keyboard: arrows between notes, Alt+Shift+arrows, Ctrl+Alt+[ ], Ctrl+D, M, Del, F2, Shift+F10.

### Fixed
- Moving a note out of a vault now stores its attachments unencrypted too (before, they stayed encrypted).


## 26.12.02.2 — 2026-12-02

### Changed
- Board: **Add column** is now a large tile at the end of the board, plus a **+ Column** button at the top; you choose where the new column goes, and it gets an unused colour.

### Added
- Drag a **whole column** (by its header or ⠿ grip) onto any part of another column; an insertion bar shows where it lands. Drop on the Add column tile to move it to the end.
- Keyboard column moves: Alt+←/→, Alt+Home/End on a focused column header; Enter opens its settings.
- **⇄ Arrange columns** dialog: drag rows or use ↑/↓, quick sorts (A→Z, Z→A, most/fewest tasks, open first and done last, reverse), Save or Cancel.


## 26.12.02.1 — 2026-12-02

### Added
- **Board: your own columns.** Add, rename (double-click), recolour, reorder (drag or ← →), collapse and delete columns. Deleting moves the column's tasks to a column you choose.
- **Done columns** (any number), **WIP limits** with an optional hard block, and per-column "move completed tasks to trash".
- **Quick add** in every column with `#tag`, `!priority` and `@date` shortcuts.
- **Richer cards:** priority, due-date status, checklist progress, reminder and calendar markers, notebook, tags; a card menu (move, priority, due, top, duplicate, trash); a ✓ button.
- **Filters** (text, due, priority, notebook, tag), **sorting** (manual drag order, due, priority, updated, title), **swimlanes** (priority or notebook), compact density, hide old completed tasks, quick stats.
- **Keyboard:** arrows between cards, Alt+arrows to move or reorder, `.` for the card menu.
- **Priority** field for tasks (editor, board, print, Markdown export/import); encrypted in vaults like other task fields.
- Board layout travels with backups and sync.

### Changed
- The editor's task status list shows the board's columns.
- Calendar sync's ✓ (done) maps to your done column and back.


## 26.12.02 — 2026-12-02

### Added
- **Printing and PDF for everything.** Ctrl/⌘+P, the editor's **Print** button, **⎙** above the note list, **⎙ Print** in every view header, the command palette, and the desktop **File → Print… / Save as PDF…** (Ctrl+Shift+P).
  - Prints: a note, selected preview text, a notebook / tag / Tasks / Trash / search results (Full notes with contents, Summary table, or Checklist), Board, Calendar, Graph, Flashcards (cut-out fold cards or Q&A list), Ask my notes, Help, About, and every project view (Grid, Kanban, Calendar, Timeline, Charts, Gallery).
  - Print dialog with a live paper preview and page estimate: paper size, orientation (remembered per kind), margins, text size, details, backlinks, page numbers with running header, link addresses, open collapsed sections, one note per page, shrink wide views to fit, ink saver.
  - Printouts use a fixed light palette even in dark mode; the graph is captured, cropped and kept readable.
  - Desktop app: Save as PDF writes the file directly (Electron printToPDF) and can open it.
- Help topic **Printing and PDF**; Ctrl+P in the shortcuts list.

### Fixed
- A line that mentions `question :: answer` inside backticks no longer renders one letter at a time in the preview (flashcard rule in 03-markdown.js).

### Build
- `build_deb.sh` now writes the new SHA-256 into `installer/mygsnotes-setup.sh` and splits the package into 24 MB parts.
