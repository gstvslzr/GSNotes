# GSNotes — MyGSNotes+

![version](https://img.shields.io/badge/version-26.12.15-blue) ![license](https://img.shields.io/badge/license-MIT-green) ![platform](https://img.shields.io/badge/platform-Linux%20%7C%20PWA-lightgrey)

A private, offline-first Markdown notes app inspired by Joplin. It runs as a Linux desktop app (Electron, `.deb`) or as an installable Progressive Web App. Everything is stored on your own device in IndexedDB: no server, no account, no telemetry.

![MyGSNotes+ 26.12.15](docs/screenshot.png)

## Features

- **Notes your way:** Markdown with Source / Split / Preview / Visual (WYSIWYG) modes, a two-row toolbar of modern buttons, `[[wiki links]]` with backlinks, and a graph view.
- **Organize:** nested notebooks with **colour tags**, **pages and subpages** (indented, with a ↳ arrow in the list and on the title), tags, importance levels, and full-text search (`tag:x`, `in:notebook`, `is:todo`).
- **Tasks:** due dates, reminders, a Board with your own columns, WIP limits and swimlanes, plus a Calendar with two-way Google, Microsoft 365 and CalDAV sync (desktop app) or read-only .ics links.
- **Projects:** spreadsheet-like projects with typed fields and Grid, Kanban, Calendar, Timeline, Charts and Gallery views.
- **Study:** `question :: answer` lines become flashcards with SM-2 spaced repetition.
- **Private by design:** vault notebooks encrypted with AES-256-GCM (PBKDF2-SHA256, 310,000 iterations), auto-lock, version history.
- **Capture:** quick capture (Alt+Q), dictation (EN/ES), OCR of images and PDF text.
- **AI (optional):** summarize, suggest tags, make cards, and *Ask my notes* through a local Ollama or any OpenAI-compatible endpoint you configure. Offline fallbacks work without AI.
- **Move in and out:** import Joplin (.jex), OneNote (desktop), Evernote (.enex), Word, HTML/MHT, Markdown folders and CSV. Back up to JSON, export everything as Markdown, print or save as PDF, and sync through a folder (OneDrive, Dropbox…) or WebDAV with optional end-to-end encryption.

The full feature list, shortcuts and limits are in [gsnotes/README.md](gsnotes/README.md).

## Install (Linux desktop app)

Works on Ubuntu, Linux Mint, Debian, Pop!_OS and other apt-based 64-bit Intel/AMD systems.

1. From the [latest release](https://github.com/gstvslzr/GSNotes/releases/latest), download `mygsnotes-setup.sh` and the five `mygsnotes-plus_26.12.15_amd64.deb.part*` files into one folder.
2. In a terminal in that folder, run as yourself (not with sudo):
   ```bash
   bash mygsnotes-setup.sh
   ```
   It joins the parts, verifies the SHA-256 checksum, installs the package, and checks that the window opens.

Alternatively, download the single `mygsnotes-plus_26.12.15_amd64.deb`, check it against `SHA256SUMS.txt`, and run `sudo dpkg -i mygsnotes-plus_26.12.15_amd64.deb`.

Upgrading keeps your notes: they live in `~/.config/MyGSNotesPlus`, separate from the app in `/opt/MyGSNotesPlus`. See [INSTALL.txt](gsnotes/desktop/installer/INSTALL.txt) for troubleshooting.

## Run as a web app (any OS)

Requires Python 3 with Pillow.

```bash
git clone https://github.com/gstvslzr/GSNotes.git
cd GSNotes/gsnotes
python3 build.py              # writes dist/ (PWA) and preview/gsnotes.html
cd dist && python3 -m http.server 8080
# open http://localhost:8080 in Chrome or Edge, then install it from the address bar
```

## Build the desktop package

Requires Python 3 + Pillow, Node.js (LTS) and `dpkg-deb`.

```bash
cd gsnotes/desktop
npm install
bash build_deb.sh             # deb/mygsnotes-plus_26.12.15_amd64.deb + 24 MB parts
```

The OneNote importer uses a small Rust helper (`desktop/bin/gsnotes-onenote`). It is not stored in the repository; build it from [onenote-cli](gsnotes/desktop/onenote-cli/README.md) or take it from the release's `.deb`. If Electron's download is unreliable on your network, put the official `electron-v44.5.1-linux-x64.zip` in a folder and run `ELECTRON_ZIP_DIR=/that/folder bash build_deb.sh`.

## Privacy and network use

Notes never leave your device unless you turn on sync, connect a calendar account, publish a note, or configure a remote AI provider (a local Ollama stays on your machine). In the web version, a few open-source libraries load from `cdn.jsdelivr.net` the first time they are needed; the desktop app bundles them. See [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

## Changelog

See [CHANGELOG.md](CHANGELOG.md) for a summary of each release, and [gsnotes/CHANGELOG.md](gsnotes/CHANGELOG.md) for full details.

## Security

See [SECURITY.md](SECURITY.md) to report a vulnerability.

## Development note

Portions of this project were developed with AI assistance (Claude by Anthropic) and reviewed by the author.

## License

Released under the MIT license. See [LICENSE](LICENSE). Third-party components keep their own licenses.
