# Changelog

All notable changes to this project are documented here.
Format: [Keep a Changelog](https://keepachangelog.com/en/1.1.0/); versions follow [Semantic Versioning](https://semver.org/).

## [26.12.15] - 2026-12-14

Rolls up every app release since 26.10.4. Per-build detail (26.12.02 through 26.12.15) is in [gsnotes/CHANGELOG.md](gsnotes/CHANGELOG.md).

### Added
- Notebook colour tags (10 presets, custom, or none) shown in the sidebar, list header, notebook picker and note labels.
- Pages and subpages: subpages are indented with a ↳ arrow in the list and a ↳ badge on the editor title.
- Visual (WYSIWYG) editing mode, a two-row editor toolbar, and note importance levels.
- Board with user-defined columns, WIP limits, swimlanes, filters, sorting and keyboard control.
- Printing and Save as PDF for notes, notebooks, Board, Calendar, Graph, Flashcards and project views.
- Desktop installer (`mygsnotes-setup.sh`) that verifies the package checksum and checks that the window opens; INSTALL.txt with troubleshooting, including a dpkg route when apt is blocked by other broken packages.

### Changed
- Every editor toolbar item is a modern raised button; Share is accent-filled and Delete is red.
- Source layout: `src/` now has 19 modules (calendar, help, print, board, notes, editor tools, importance, wysiwyg).
- `build_deb.sh` accepts an optional `ELECTRON_ZIP_DIR` to use a pre-downloaded official Electron zip.
- Root README rewritten with features, install, build and privacy sections.

## [26.10.4] - 2026-10-30

### Changed
- Updated README.md

## [26.10.03] - 2026-10-30

### Added
- Initial public release.
