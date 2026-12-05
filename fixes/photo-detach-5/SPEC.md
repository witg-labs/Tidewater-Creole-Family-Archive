# SPEC — `photo-detach-5`

Execute Jequan's 2026-12-05 ruling on **Ruling Packet 5** ("Detach all 73"): detach **73** WRONG PHOTO `person_photos` links (each the profile's primary/header image, photos `1290` through `2894`, exhausting the priority-1 header-image tier) and clear **17** `primary_person_id` pointers in **both** `unified_photo_catalog` and `photo_catalog`. Runs strictly AFTER `photo-detach-4`.

- **Catalog records retained**: Zero rows deleted from `unified_photo_catalog` or `photo_catalog` (`2,867 / 2,867` preserved). Only the `73` `person_photos` links and `17` pointer pairs (`34` catalog pointer cells) change.
- **17 Pointer Clears (BOTH catalogs: `unified_photo_catalog` AND `photo_catalog`)**:
  `(1546, 6362)`, `(1665, 6433)`, `(1840, 10811)`, `(1873, 7339)`, `(2024, 3671)`, `(2083, 11223)`, `(2171, 7323)`, `(2241, 7290)`, `(2280, 5845)`, `(2402, 4812)`, `(2453, 4479)`, `(2511, 7917)`, `(2527, 4030)`, `(2699, 4176)`, `(2856, 1872)`, `(2867, 1874)`, `(2894, 2070)` -> `primary_person_id = NULL`.
- **Zero-photo profiles after detach (34 of 73 affected profiles; accepted outcome per ruling)**:
  `[49, 248, 1872, 2385, 2902, 3989, 4138, 4318, 4479, 4812, 4861, 5514, 5845, 6362, 6461, 6502, 6682, 6848, 6903, 7062, 7170, 7290, 7323, 7910, 7917, 8035, 9293, 9838, 9932, 10446, 10811, 11208, 11223, 11258]`.

## Baseline & Post Gates
- **Order Gate / Baseline (live pre-apply, verified 2026-12-05)**:
  `persons=3846`, `facts=25906`, `citations=35489`, `relationships=3920`, `sources=2720`, `person_photos=2990`, `person_obituaries=122`, `personas=23477`, `person_persona_links=23477`, `fact_quality_flags=79`, `cemeteries=14`, `unified_photo_catalog=2867`, `photo_catalog=2867`, `upc_transcription_nonempty=872`.
- **Expected Post**:
  `person_photos=2917` (`-73`); every other baseline count unchanged (`unified_photo_catalog=2867`, `photo_catalog=2867`, `upc_transcription_nonempty=872`, `persons=3846`).
- **Expected `APPLIED` final line (verbatim)**:
  `APPLIED. 73 links detached, 17 pointers cleared in both catalogs. Post counts: person_photos 2917.`

## Safety Gates
1. **Digest integrity**: Verify `entry_digest` (SHA-256) on all 73 links, 17 pointers, and 73 affected profiles before opening `--db` for writing.
2. **Backup first**: Copy `--db` to `<db>.bak-photo-detach-5-<timestamp>` beside the DB before any write.
3. **Schema & constraint pre-flight**: Discover columns via `PRAGMA table_info` (including nullable `primary_person_id`), inspect `sqlite_master` `CHECK(...)` clauses for touched tables, and abort on any unexpected constraint touching written columns.
4. **Biographical fingerprints & arming verification**: Verify all 73 affected profile fingerprints (shared-cursor safe: outer queries materialized via `fetchall()` before nested queries), confirm all 73 `person_photos` rows exist at the armed `row_id`s with `is_primary = 1`, and confirm all 17 pointer pairs match `expected_pre_primary_person_id` in both catalogs.
5. **Single transaction & audit register**: Inside `BEGIN IMMEDIATE`, write `register_detached_links.csv` from the live rows before deleting anything, delete the 73 `person_photos` rows by armed `row_id`, clear all 34 catalog pointer cells (`WHERE photo_id = ? AND primary_person_id = ?`, `rowcount == 1`), and verify post-state counts and absent rows before commit. Idempotent re-run reports `ALREADY APPLIED` with zero DB or CSV writes.
