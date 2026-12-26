# Changelog

## Unreleased

- Validate empty delimited and quoted CSV records so missing measurements cannot silently disappear during import. Blank lines are still ignored.

## 0.1.0 — 2026-11-04

- Project/experiment organization, sample labels and run status boards/tables.
- Validated CSV preview and X/Y mapping, individual curves, exact-X means and sample SD.
- Project notebook, measurements/summary CSV exports and standalone SVG charts.
- Atomic IndexedDB saves, stale-tab conflict detection and one-step workspace undo.
- Versioned JSON backup/restore and service-worker offline shell.
- Responsive UI, synthetic demo, bilingual documentation and automated browser acceptance tests.
