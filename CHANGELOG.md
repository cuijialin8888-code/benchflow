# Changelog

## Unreleased

- Import multiple Y columns against one shared X axis in a single save. Review each run's name, group and sample ID before committing.
- Preview the total point count and X range, identify invalid cells by column and source record, and undo the entire batch with one restore. Existing single-run replacement and version-1 backups remain compatible.

- Validate empty delimited and quoted CSV records so missing measurements cannot silently disappear during import. Blank lines are still ignored.

## 0.1.0 — 2026-11-04

- Project/experiment organization, sample labels and run status boards/tables.
- Validated CSV preview and X/Y mapping, individual curves, exact-X means and sample SD.
- Project notebook, measurements/summary CSV exports and standalone SVG charts.
- Atomic IndexedDB saves, stale-tab conflict detection and one-step workspace undo.
- Versioned JSON backup/restore and service-worker offline shell.
- Responsive UI, synthetic demo, bilingual documentation and automated browser acceptance tests.
