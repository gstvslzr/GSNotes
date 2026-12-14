# MyGSNotes+

**Version 26.12.15** · © 2026 Gustavo Salazar. All rights reserved. · By Gustavo Salazar

A private, offline-first Markdown notes app, inspired by Joplin, built as an installable Progressive Web App (PWA). Everything is stored on your own device in the browser's IndexedDB. There is no server and no telemetry.

## Run it

The `dist/` folder is the complete app. It is plain static files, so any web server works. A PWA must be served over **https** or from **localhost** to install and work offline.

**On your computer (quickest)**

```bash
cd dist
python -m http.server 8080
# then open http://localhost:8080 in Chrome or Edge
```

**Hosted (to use it on your phone too)**

Upload the contents of `dist/` to any static host: GitHub Pages, Netlify, Cloudflare Pages, Azure Static Web Apps, or an IIS site with https.

**Install it:** open the app in Chrome or Edge and click the install icon in the address bar, or use **Settings → Install MyGSNotes+**. On iPhone, use Safari → Share → Add to Home Screen.

Notes are stored per browser and per site address. If you move the app to a new address, take a backup first (**Settings → Download full backup**) and restore it at the new address.

## Features

### Core (parity with Joplin)

- Markdown editor with **Edit / Split / View** modes, a formatting toolbar, and list continuation.
- Nested notebooks, tags, tasks, and full-text search. Search accepts `tag:x`, `in:notebook`, `is:todo` and `is:done`.
- Trash with restore, plus permanent delete.
- Import Markdown files (front matter is read) and Evernote `.enex` exports.
- Export a note as `.md`, or download a full backup as `.json`.
- Light, dark, and system themes.
- A command palette (**Ctrl/⌘+K**) that runs every action.

### New features

| # | Feature | How it works |
|---|---|---|
| 1 | `[[Wiki links]]` + backlinks | Type `[[` for autocomplete. Clicking a link to a missing note creates it. The backlinks panel sits under each note. |
| 2 | Graph view | Shows notes and their links, optionally with tags. You can drag, zoom, and click a node to open the note. |
| 3 | Daily notes + templates | **Today** opens the daily note from the *Daily note* template. Any note in **Templates** becomes a template, with `{{date}} {{time}} {{weekday}} {{title}}` as placeholders. |
| 4 | Meaning (semantic) search | Uses embeddings from your AI provider. **Keyword** search (BM25 ranking, prefix matching) always works offline. |
| 5 | Ask my notes | Retrieves the best passages and, if an AI provider is set, writes an answer with `[n]` citations. Without a provider it shows the passages themselves. |
| 6 | Summarize / Suggest tags / Make cards | Uses AI when a provider is configured. Offline fallbacks are key-sentence extraction, distinctive-word tags, and cards built from definition lines. |
| 7 | Quick capture | **Alt+Q** inside the app. The installed app also gets a *Quick capture* shortcut on its icon. |
| 8 | Dictation | Web Speech API, with English and Spanish options. |
| 9 | OCR + PDF text | Tesseract.js reads text in images. pdf.js extracts PDF text, and scanned PDF pages are run through OCR. Both libraries load on first use. |
| 10 | Due dates + reminders | Reminders appear as browser notifications, or as in-app alerts if notifications are blocked. |
| 11 | Board + Calendar | A task board with your own columns (see **Board** below), and a month calendar of due tasks and daily notes. |
| 12 | Vault notebooks | AES-256-GCM encryption with a key derived from your password (PBKDF2-SHA256, 310,000 iterations). Titles, bodies, tags, versions, and attachments are all encrypted. |
| 13 | Version history | Saves a snapshot after ~90 s of editing, on Ctrl+S, and before any restore. Shows a line diff and can restore an old version. |
| 14 | Auto-lock | Vaults lock after N idle minutes (default 5). |
| 15 | Flashcards | Any `question :: answer` line becomes a card. Reviews use SM-2 spaced repetition. Shortcuts: Space shows the answer, 1–4 grades it. |
| 16 | Sync | **Folder sync** (Chrome/Edge): pick a folder inside OneDrive, a synced SharePoint library, Dropbox, or iCloud. **WebDAV** works with Nextcloud and similar servers. An optional passphrase encrypts the sync file end to end. |
| 17 | Publish | Exports a self-contained, read-only HTML page of a note, with images included. |

### Projects (new in 1.1)

A project is a table of items with typed fields, shown through as many saved views as you like.

- **Fields:** text, number (plain, currency or percent), select and multi-select (colored options), date, checkbox, and link. The title is always present.
- **Items are notes,** so links, search, backlinks, history and Publish all work on them. Opening an item shows its fields above the editor, with a button back to the project.
- **Views** (each keeps its own filters, sort and settings):
  - **Grid:** inline editing, click a header to sort, and a totals row.
  - **Kanban:** columns from a select field. Drag cards or use the arrow buttons.
  - **Calendar:** items placed by a date field.
  - **Timeline:** a bar from a start date to an end date, by week or month, with a line for today.
  - **Charts:** a dashboard of bar, horizontal bar, line, donut, and single-number charts. Each can count items, or sum or average a number field. Every chart has a Table toggle and hover/keyboard tooltips.
  - **Gallery:** cards with each item's first image.
- **Templates:** Project tracker, Expense tracker, Content calendar, Blank.
- **CSV:** export a view. Import a CSV as a new project, and review the guessed field types before importing.
- **Safety:** retyping or deleting fields warns before any value is cleared. Items moved into a vault are encrypted, including their field values, and show as locked rows while the vault is locked.
- First launch adds a sample project, *Home lab upgrade (sample)*. Delete it from **More → Delete project**.

### Backup, restore and import (new in 1.2)

Open **Backup & import** in the sidebar. An amber dot means you have no backup, or none in the last 7 days.

- **Back up now:** saves one `.json` file with everything. Vault notes stay encrypted inside it; set a sync passphrase to encrypt the whole file.
- **Export everything as Markdown (.zip):** one `.md` file per note in notebook folders, with attachments in `_resources/`.
- **Automatic backups:** writes a backup to a folder you choose every 6 hours, daily or weekly, keeping the newest 5–90.
  - The desktop app writes the folder itself.
  - In Chrome and Edge, the browser asks for folder permission again after a restart.
  - Choose a folder that OneDrive or Dropbox already syncs.
- **Restore:** shows what is in the backup next to what is on this device, then lets you choose:
  - **Merge:** keeps the newer copy of each note and deletes nothing.
  - **Replace everything:** asks you to confirm twice.
- **Import from Joplin:**
  - **`.jex` file** (File → Export all → JEX): notebooks, sub-notebooks, tags, to-dos with due dates, images and attachments, and links between notes (which become `[[wiki links]]`). HTML notes are converted to Markdown.
  - **Items encrypted with Joplin's end-to-end encryption are skipped and counted.** Export from a device where they are decrypted.
- **Import from OneNote:**
  - **Desktop app:** notebook packages (`.onepkg`, from OneNote's File → Export), section files (`.one`), and notebooks downloaded from OneDrive as `.zip`. Sections become notebooks, page dates are kept, and ink drawings come in as images.
    - This uses a converter built from Joplin's open-source OneNote converter (MPL-2.0), bundled with the app. Some formatting may be simplified.
  - **Web and desktop:** pages saved as Single File Web Page (`.mht`) or HTML, and Word (`.docx`) files.
- **Markdown folder:** a folder exported from Joplin (Markdown or Markdown + Front Matter), from Obsidian, or from any app. Sub-folders become notebooks; images, `![[embeds]]` and links between notes come along.
- **Also:** Evernote `.enex`, single Markdown files, and CSV (as a project).

### Calendar sync (new in 26.10.03)

Open **Calendar → Connect a calendar** (or **Calendars**). Google, Microsoft and CalDAV accounts need the desktop app.

| Account | How it connects | Direction |
|---|---|---|
| **Gmail / Google Calendar** | Google sign-in in your browser. Needs a free Client ID from your own Google Cloud project; the step-by-step guide is in the dialog. | Two-way |
| **Outlook.com / Hotmail / Microsoft 365** | Microsoft sign-in. Needs a free app registration (Client ID); the guide is in the dialog. | Two-way |
| **iCloud, Fastmail, Yahoo, Nextcloud, any CalDAV** | Server address, username and an *app password*. | Two-way |
| **Any calendar's .ics / iCal / webcal link** | Paste the link: Google "secret address", Outlook "Publish calendar", holiday and school calendars. | Read-only |
| **.ics file** | One-time import. | Read-only |

- **Events in the Calendar view:** each calendar has its own color, and you can show or hide each one. Click an event for details (time, place, attendees, join link) and **Create meeting note**, which fills in when, where, who and the join link. **+N more** lists a busy day.
- **Tasks in your calendar:** choose one writable calendar, and every task with a due date becomes an all-day event there.
  - Move or rename the event in Google or Outlook and the task follows.
  - Add ✓ to the start of its title to mark it done.
  - Delete the task and the event is removed.
  - Vault notes and project items are never sent.
- **Agenda:** `{{agenda}}` in a template inserts that day's events, and the Daily note template has it for new installs. **Insert today's agenda** is in the command palette.
- **Security:** sign-ins and passwords stay in the desktop app's main process, encrypted with your system keyring (GNOME Keyring or KWallet). If no keyring is available, the app says so and stores them unencrypted in its profile folder.
- **Sync interval:** sync runs every 5, 15 or 60 minutes, or only when you click **Sync**. Events from 60 days back to about 13 months ahead are kept.
- **Export:** **Export tasks as .ics** works in the web version too.

### Modern toolbar buttons + subpage title icon (new in 26.12.15)

- Every editor toolbar item (both rows) is a bordered, raised button; the View switcher is a segmented pill with the active mode filled.
- A subpage shows a ↳ badge before its title in the editor, plus the arrow and indent in the note list.

### Notebook colour tags, subpage arrows, Note buttons (new in 26.12.14.1)

- Right-click or double-click a notebook to give it a **colour tag** (10 presets, custom, or none). It tints the notebook in the sidebar, the list header, the notebook picker, and notebook labels in *All notes* and search.
- **Subpages** show a ↳ arrow before their name in the note list.
- The **Note** group at the top-right of the toolbar (History, Print, Share, Delete, More) uses raised buttons; Share is accent-filled and Delete is red.

### Two-row toolbar (new in 26.12.02.7)

Slim buttons (icon with the name beside it, 28 px high) in two rows, grouped by category:

| Row | Groups |
|---|---|
| Top: the note | **View** Source · Split · Preview · Visual — **Insert** Attach · Dictate · Table · More ▾ (code block, divider, flashcard, date, time) — **AI** Assist ▾ — **Note** History · Print · Share ▾ · Delete · More |
| Bottom: formatting | **Style** Heading ▾ — **Text** Bold · Italic · Strike · Highlight · Code — **Links** Web link · Note link — **Lists** Bullets · Numbers · Checklist · Quote |

Each row fits on its own: it first drops the category names, then tightens spacing, then the names of self-explanatory buttons (B, I, S, Highlight, Code), then moves its least-used buttons into **Insert → More ▾** one at a time (History, Strike, Highlight, Print, Quote, Table, Code, Dictate, Numbers, Split, Note link, Assist, Delete, Share, Web link, Attach, Bullets, Italic). On a phone only icons remain. ←/→ move along a row, ↑/↓ jump between rows.

### Visual (WYSIWYG) editing (new in 26.12.02.6)

- **Four layouts:** **Source** (Markdown), **Split**, **Preview**, and **Visual**: edit the formatted note directly, like a word processor (Ctrl/⌘+Alt+E / S / V / W). *Settings → Editor opens in* remembers your choice.
- **Notes stay Markdown.** In Visual, every block remembers the Markdown it came from; blocks you do not touch are written back byte for byte, and only the blocks you change are converted from the page back to Markdown. Opening a note in Visual never changes it.
- **Supported in Visual:** headings, bold, italic, strikethrough, highlight, inline code, web and note links (`[[ ]]`), bulleted/numbered/checklist items (Tab / Shift+Tab to indent; Enter after a checklist item adds another; click a box to tick it), quotes, code blocks, tables, dividers, flashcard lines, images and attachments (kept as `gsres://` references), and raw HTML blocks such as *Text in image*.
- In Visual a click on a link places the cursor; **Ctrl/⌘+click** opens it. Pasted web content keeps structure (bold, lists, links, tables) and drops fonts, colours and scripts.
- **Checklist items** no longer show a bullet next to the checkbox (preview and Visual).

### Editor toolbar and importance (new in 26.12.02.5)

- **Toolbar** in labelled groups: **Edit / Split / View** (Ctrl/⌘+Alt+E / S / V) · **H ▾** headings · Bold, Italic, Strikethrough, Highlight (`==text==`), Inline code, Web link, Link to a note · Bulleted, Numbered, Checklist, Quote (works on every selected line; press again to remove) · **Insert ▾** (table, code block, divider, flashcard line, today's date, current time) · **Attach** · **Dictate** · **AI ▾** (summarize, suggest tags, make flashcards) · History, Print, **Share ▾** (publish web page, export .md, copy link), Delete, **⋯**.
- **Fits any width:** it measures itself and first drops labels, then moves less-used buttons into **Insert ▾**, so nothing becomes unreachable. Arrow keys move along the bar. Toolbar edits keep **Ctrl+Z** undo.
- **Importance:** every note can have an importance level. Defaults: Critical (red), High (orange), Medium (yellow), Low (blue). The **line under the note's title** takes the level's colour and is thicker for higher levels (6 px for the top level down to 2 px for the last; 1 px grey with no importance). The note list shows a colour dot; printouts colour the title rule.
- **Edit the levels** (importance menu → *Edit importance levels…*, or Settings, or the palette): rename, recolour, reorder (↑/↓), add (up to 8), remove (notes using a removed level get none, after a confirmation), and choose the level new notes start with. The levels travel with backups and sync (newer wins).
- **Set it** from the chip under the title, the note menu, or **I** on selected notes in the list (then 1–9, or 0 for none); Undo is offered. **Sort** by Importance; search `imp:high`, `imp:high+` (that level or above), `imp:none`, `is:important`. Markdown export writes `importance: "Name"` and import reads it. Importance is encrypted in vault notes.
- Importance is separate from a task's **Priority**, which drives the Board.

### Organizing notes (new in 26.12.02.3; header icons and note kinds in 26.12.02.4)

- **+ Note asks what kind of note to add** (so does the sidebar's **+ New**): Note, Task (with due date), Checklist, Subpage of the open note, Today's daily note, Meeting notes, Flashcards, Project item, Quick capture, and each note in your Templates notebook. Pick by click, arrow keys or 1–9; choose the notebook; optional title; Enter creates. The last kind used is preselected. **Alt+N** still makes a blank note without asking.
- **Version under the title:** the sidebar shows the version (e.g. v26.12.15) under *MyGSNotes+*; click it for About.
- **Header icons** next to + Note: **Duplicate**, **Move to notebook**, **Delete**. They act on the selected notes, or on the open note when nothing is selected; a badge shows the count, and they are greyed out when there is nothing to act on. In the Trash: **Restore** and **Delete forever**.

- **Right-click a note** (or its **⋯**, the editor's **⋯**, or Shift+F10) for: Open, New note, New subpage, Duplicate, Duplicate with subpages, Move to notebook…, Demote, Promote, Move up, Move down, Make a task / regular note, Copy link, Print…, Export as Markdown, Delete, Delete with subpages. In the Trash: Restore, Delete forever.
- **Subpages (promote/demote)**, OneNote-style: Demote (Alt+Shift+→ or Ctrl+Alt+]) puts a note under the page above it; Promote (Alt+Shift+← or Ctrl+Alt+[) moves it out a level. Three levels. Subpages are indented, can be collapsed (▾, ←/→), and the editor shows *Subpage of …* with links to subpages.
- **Duplicate** (Ctrl+D) copies text, tags, task fields and attachments (as separate copies), optionally with subpages. Reminders and calendar links are not copied.
- **Move** (M): notebook picker with search and *New notebook*; or drag notes onto a sidebar notebook. Subpages travel with their page. Moving into or out of a vault re-encrypts or decrypts the note and its attachments.
- **Sort** the list by Last updated, Date created, Title A–Z or **Custom order** (drag rows, or Alt+Shift+↑/↓).
- **Multi-select** with Ctrl/⌘+click, Shift+click or Ctrl+A; a bar offers Move, Duplicate, Delete.
- **Delete** (Del) sends notes to the trash and moves their subpages up a level; *Delete with subpages* trashes the branch. Delete, move, duplicate, promote and demote all offer **Undo**.

### Board (new in 26.12.02.1; column tile and arranging in 26.12.02.2)

- **Add column:** a large **Add column** tile at the right end of the board, plus **+ Column** at the top. Type a name and pick its position (before the first done column, at the start, at the end, or after any column).
- **Move columns:** drag a column by its header or **⠿** grip and drop it anywhere on another column; a blue bar shows where it lands (drop on the Add column tile to send it to the end). Keyboard: focus a header, then Alt+←/→, Alt+Home/End. **⇄ Arrange columns** opens a list you can drag or move with ↑/↓, with quick sorts (A→Z, Z→A, most/fewest tasks, open first and done last, reverse) and Save or Cancel.
- **Your own columns:** double-click a name to rename, **‹** to collapse. **⋯** opens column settings: name, colour, work-in-progress (WIP) limit, position, *Tasks here are done*, *Block moves when the limit is reached*, and **Delete** (its tasks move to a column you pick; no notes are deleted).
- **Done columns:** moving a card into one completes the task; moving it out reopens it. Calendar sync, `is:done` search and the round ✓ button on each card follow this.
- **WIP limits:** the count reads `3 / 5` and turns red when over; strict columns refuse the move.
- **Quick add** under any column: `Order cables #hardware !high @friday`. Tags `#…`; priority `!urgent` `!high` `!med` `!low`; due `@today` `@tomorrow` `@mon…@sun` `@12/24` `@2027-01-15` `@nextweek`. Enter adds and keeps typing; Shift+Enter adds and opens.
- **Cards** show priority (coloured edge and label), due (red overdue, amber today), checklist progress from `- [ ]` items, reminder, calendar link, notebook and tags. Right-click or **⋯**: move to column, priority, due date, move to top, duplicate, trash.
- **Filter and sort:** text, due (overdue, today, this week, has/no date), priority, notebook, tag; click the *overdue* / *due today* counts to filter. Sort by manual (drag) order, due date, priority, recently updated or title.
- **Swimlanes** by priority or notebook; dropping a card into another lane changes that field.
- **Keyboard:** arrows move between cards, Alt+←/→ moves a card to the neighbouring column, Alt+↑/↓ reorders, `.` opens the card menu, Enter opens the note.
- **Tidy:** hide completed tasks older than 7/14/30 days; compact or comfortable cards; filters fold behind **Filters & view** on phones.
- Tasks get a **Priority** field in the editor, and the editor's status list shows your columns. The board layout is included in backups and sync (the newer layout wins), and printing the Board scales it to fit the page.

### Printing and PDF (new in 26.12.02)

Everything prints as a clean, modern page: one note, a whole notebook, a tag, search results, the task list, and every view.

- **Open it:** **Ctrl/⌘+P**, **Print** in the editor toolbar, **⎙** above the note list, **⎙ Print** at the top of any view, or the command palette. In the desktop app: **File → Print…** and **File → Save as PDF…** (**Ctrl+Shift+P**).
- **What prints:**

| Where you are | What you get |
|---|---|
| A note | The note with its title, notebook, tags, task status, dates, project fields and backlinks. Images, tables, code and checklists print properly; collapsed "Text in image" blocks can be opened. |
| Selected text in the preview | Just the excerpt. |
| A notebook, tag, Tasks, Trash or search results | **Full notes** (table of contents, optionally one note per page), **Summary table**, or **Checklist**. Locked vault notes are left out and counted. |
| Board, Calendar, Graph, Ask my notes, Help, About | The view as a printed page. The graph is captured as shown. |
| Flashcards | **Cut-out cards** (fold: question front, answer back) or a **Q & A list**. |
| A project view | Grid, Kanban, Calendar, Timeline, Charts or Gallery, with the view's filters. Wide views shrink to fit the page. |

- **Page setup:** Letter, A4, Legal or A5; portrait or landscape (remembered per kind of printout; calendars, boards and wide project views default to landscape); narrow/normal/wide margins; three text sizes; page numbers with a running header; web addresses after links; **Ink saver**.
- **Live preview** with an estimated page count. Printouts always use the light palette, even in dark mode.
- **PDF:** the desktop app saves the PDF directly (Electron `printToPDF`) and can open it afterwards. In the browser, choose **Save as PDF** as the printer.
- Your choices are remembered for next time.
- **Vault notes** print unencrypted; the dialog warns you.

### Help and About

- **Help** (sidebar → *Help*, **F1**, or **Help → MyGSNotes+ Help** in the desktop menu) has searchable topics: getting started, notes, tasks, projects, calendar sync, backup and import, vaults, flashcards, AI, sync, keyboard shortcuts, the desktop app and troubleshooting. Press **?** outside a text box to jump to the shortcuts.
- **About** (sidebar → *About MyGSNotes+*, or click the version line at the bottom of the sidebar) shows the name, version, © 2026 Gustavo Salazar, the author, where your data is stored, the last backup, what's new, and the third-party licences.
- The desktop app now always shows its menu bar (File, Edit, View, Help).

## Limits

- **Reminders** fire only while MyGSNotes+ is open, as a tab or the installed app. Firing them while the app is closed would require a push server.
- **Quick capture** works inside the app and from the app icon's shortcut menu. Browsers do not allow a system-wide hotkey.
- **Dictation** in Chrome and Edge sends audio to the browser vendor's speech service. Firefox has no Web Speech recognition. On those systems, use the operating system's dictation instead: Win+H on Windows, or pressing Fn twice on Mac.
- **OneDrive/SharePoint** sync works through folder sync, using the OneDrive client's synced folder. Direct Microsoft Graph sync would need your own Azure app registration and is not built yet.
- **WebDAV** requires the server to allow cross-origin (CORS) requests from the app's address.
- **Printing:** page numbers and the running header use CSS page-margin boxes, which Chromium-based browsers (Chrome, Edge 131+) and the desktop app support; Firefox and Safari print without them. The preview's page count is an estimate; the printer dialog decides the exact breaks. A browser's own "Headers and footers" option adds a second header; turn it off in the print dialog.
- **Evernote import** converts text and formatting. Embedded attachments are counted but not imported.
- **Calendar sync conflicts:** if a task and its event both change between syncs, the more recent change wins. Recurring events from Google and Microsoft are shown but are never edited by MyGSNotes+.
- **OneNote notebook files** (`.onepkg`, `.one`, `.zip`) import only in the desktop app. The web version imports `.mht`, `.html` and `.docx` pages.
- **The OneNote converter is built for 64-bit Linux** in this package. A Windows build would need its own converter binary.
- **Sync conflicts** are resolved note by note: the most recently edited version wins. The older edit is not merged in.
- **Vault passwords cannot be recovered.** If you forget one, the notes in that vault are permanently unreadable.
- **AI providers:** with an OpenAI-compatible API, note text is sent to that provider. Vault notes are only ever sent to a local Ollama model, never to a remote API.

## Desktop app (Linux: Ubuntu, Mint, Debian, Pop!_OS; 64-bit Intel/AMD)

**Install:** put `mygsnotes-setup.sh` and the five `mygsnotes-plus_26.12.15_amd64.deb.part0` … `part4` files in one folder, open a terminal there and run (as yourself, without sudo):

```bash
bash mygsnotes-setup.sh
```

It checks the computer, joins the parts, verifies the SHA-256 checksum, installs with apt, repairs permissions, then starts the app and confirms its window opens. `desktop/installer/INSTALL.txt` is the step-by-step guide.

**Check:** `bash mygsnotes-setup.sh check` tests every part of the installation, starts the app, confirms the window opens, tries safe mode if needed, and writes `~/mygsnotes-verify-report.txt`.

**Safe mode:** `mygsnotes-plus --safe-mode`, or right-click the icon → *Safe mode*. It turns off graphics acceleration and uses X11/XWayland. Never start the app with `sudo`.

**Uninstall:** `bash mygsnotes-setup.sh uninstall` (notes are kept unless you type DELETE).

Your notes live in `~/.config/MyGSNotesPlus`.

**How the desktop app differs from the web version:**

- **Fully offline.** Libraries, fonts, and OCR data for English and Spanish are bundled. Nothing loads from the internet.
- **System-wide quick capture.** Press **Ctrl+Alt+N** from any app. Right-clicking the launcher also offers *Quick capture* and *Today's note*.
  - The global hotkey works on X11 sessions. Some Wayland desktops refuse global hotkeys; use the launcher action there instead.
- **Ollama and WebDAV need no CORS setup.** Requests go through the app itself, not through browser rules.
- **No dictation.** It depends on a speech service that only Chrome, Edge, and Safari provide.
- **Reminders** fire while the app is running.

**Package details:**

- Electron 44.5.1. Installs to `/opt/MyGSNotesPlus` with a launcher in `/usr/bin/mygsnotes-plus`.
- On Ubuntu 23.10 and later, the installer adds an AppArmor profile. Chromium-based apps need it to start their sandbox on those releases.

**Rebuild the package:**

```bash
cd desktop
npm install
./build_deb.sh
```

The build needs `dpkg-deb` and Python with Pillow. Output goes to `desktop/deb/`.

## AI setup (optional)

**Ollama (local, private)**

1. Install Ollama.
2. Download the models:
   ```bash
   ollama pull llama3.2
   ollama pull nomic-embed-text
   ```
3. Start Ollama with the app's address allowed:
   ```bash
   OLLAMA_ORIGINS=* ollama serve
   ```
   On Windows, set `OLLAMA_ORIGINS` as a user environment variable instead.
4. In MyGSNotes+, go to **Settings → AI**, choose *Ollama*, and click **Test connection**.

**OpenAI-compatible API**

Choose the provider and enter your API key. The defaults are `gpt-4o-mini` for chat and `text-embedding-3-small` for embeddings. Any server that speaks the `/chat/completions` and `/embeddings` API also works.

## Keyboard shortcuts

| Keys | Action |
|---|---|
| F1 | Help |
| ? | Keyboard shortcuts (outside a text box) |
| Ctrl/⌘+K | Command palette |
| Ctrl/⌘+P | Print / save as PDF (desktop: Ctrl+Shift+P goes straight to PDF) |
| Alt+N | New note |
| Alt+Q | Quick capture |
| / | Search |
| Ctrl/⌘+S | Save and snapshot a version |
| Ctrl/⌘+B / I / E | Bold / italic / inline code |
| Ctrl/⌘+Shift+X / H / L | Strikethrough / highlight / web link |
| Ctrl/⌘+Shift+8 / 7 / 9 / . | Bulleted / numbered list / checklist / quote |
| Ctrl/⌘+Alt+1–3, Ctrl/⌘+Alt+0 | Heading 1–3, normal text |
| Ctrl/⌘+Alt+E / S / V / W | Source / Split / Preview / Visual layout |
| I (note list) | Importance of the selected note(s) |
| Esc | Close dialog |
| Space, 1–4 | Show answer, grade card |
| Alt+←/→, Alt+↑/↓, `.` | Board: move card between columns, reorder, card menu |
| Shift+F10 / right-click | Note menu (note list) |
| Alt+Shift+→ / ← (Ctrl+Alt+] / [) | Demote / promote note |
| Alt+Shift+↑ / ↓ | Move note up / down (Custom order) |
| Ctrl+D, M, Del | Duplicate, move, delete selected note(s) |

## Project layout

```
desktop/    Electron shell (main.js, preload.js), build_desktop.py, build_deb.sh
src/        source: style.css, shell.html, 01–19 *.js (concatenated in order; 14-print.js printing, 15-board.js the Board, 16-notes.js note menu/subpages/move, 17-editor-tools.js editor toolbar, 18-importance.js importance levels, 19-wysiwyg.js Visual editor)
build.py    builds dist/ (PWA) and preview/gsnotes.html (single-file preview)
dist/       index.html, manifest.webmanifest, sw.js, icons/
```

Rebuild after editing `src/`:

```bash
python3 build.py
```

The build needs Pillow for the icons. Third-party libraries load from the jsDelivr CDN at pinned versions and are cached by the service worker:

- marked 12.0.2
- DOMPurify 3.1.6
- pdf.js 3.11.174
- Tesseract.js 5.1.1
