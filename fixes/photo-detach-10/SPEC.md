# SPEC — `photo-detach-10`

Execute Jequan's 2026-12-06 ruling on **Ruling Packet 10** ("Detach all 70"): detach **70** non-primary WRONG PHOTO `person_photos` links on non-P4b profiles (photos `71` through `651`, first packet of the final pool; all `70` rows carry `is_primary = 0`) and clear **15** `primary_person_id` pointers in **both** `unified_photo_catalog` and `photo_catalog`. Runs strictly AFTER `photo-detach-9`.

- **Catalog records retained**: Zero rows deleted from `unified_photo_catalog` or `photo_catalog` (`2,867 / 2,867` preserved). Only the `70` `person_photos` links (`all is_primary = 0`) and `15` pointer pairs (`30` catalog pointer cells) change.
- **15 Pointer Clears (BOTH catalogs: `unified_photo_catalog` AND `photo_catalog`)**:
  `(205, 3993)`, `(215, 3494)`, `(286, 4082)`, `(322, 3903)`, `(335, 2328)`, `(338, 2900)`, `(339, 2900)`, `(346, 573)`, `(349, 66)`, `(350, 66)`, `(355, 11183)`, `(362, 3822)`, `(561, 3903)`, `(631, 5454)`, `(651, 8632)` -> `primary_person_id = NULL`.
- **Zero-photo profiles after detach (0 of 38 affected profiles; non-P4b pool)**:
  `[]` (none).

## Baseline & Post Gates
- **Order Gate / Baseline (live pre-apply, verified 2026-12-06)**:
  `persons=3846`, `facts=25906`, `citations=35489`, `relationships=3920`, `sources=2720`, `person_photos=2671`, `person_obituaries=122`, `personas=23477`, `person_persona_links=23477`, `fact_quality_flags=79`, `cemeteries=14`, `unified_photo_catalog=2867`, `photo_catalog=2867`, `upc_transcription_nonempty=872`.
- **Expected Post**:
  `person_photos=2601` (`-70`); every other baseline count unchanged (`unified_photo_catalog=2867`, `photo_catalog=2867`, `upc_transcription_nonempty=872`, `persons=3846`).
- **Expected `APPLIED` final line (verbatim)**:
  `APPLIED. 70 links detached, 15 pointers cleared in both catalogs. Post counts: person_photos 2601.`

## Safety Gates
1. **Digest integrity**: Verify `entry_digest` (SHA-256) on all 70 links, 15 pointers, and 38 affected profiles before opening `--db` for writing.
2. **Backup first**: Copy `--db` to `<db>.bak-photo-detach-10-<timestamp>` beside the DB before any write.
3. **Schema & constraint pre-flight**: Discover columns via `PRAGMA table_info` (including nullable `primary_person_id`), inspect `sqlite_master` `CHECK(...)` clauses for touched tables, and abort on any unexpected constraint touching written columns.
4. **Biographical fingerprints & arming verification**: Verify all 38 affected profile fingerprints (shared-cursor safe: outer queries materialized via `fetchall()` before nested queries), confirm all 70 `person_photos` rows exist at the armed `row_id`s with `is_primary = 0` (`is_primary = 1` aborts), and confirm all 15 pointer pairs match `expected_pre_primary_person_id` in both catalogs.
5. **Single transaction & audit register**: Inside `BEGIN IMMEDIATE`, write `register_detached_links.csv` from the live rows before deleting anything, delete the 70 `person_photos` rows by armed `row_id`, clear all 30 catalog pointer cells (`WHERE photo_id = ? AND primary_person_id = ?`, `rowcount == 1`), and verify post-state counts and absent rows before commit. Idempotent re-run reports `ALREADY APPLIED` with zero DB or CSV writes.
