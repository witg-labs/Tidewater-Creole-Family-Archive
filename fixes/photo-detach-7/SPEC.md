# SPEC — `photo-detach-7`

Execute Jequan's 2026-12-05 ruling on **Ruling Packet 7** ("Detach all 70"): detach **70** WRONG PHOTO `person_photos` links on P4b all-photos-fail profiles (photos `1050` through `2060`, the second priority-2 packet; all `70` rows carry `is_primary = 0`) and clear **10** `primary_person_id` pointers in **both** `unified_photo_catalog` and `photo_catalog`. Runs strictly AFTER `photo-detach-6`.

- **Catalog records retained**: Zero rows deleted from `unified_photo_catalog` or `photo_catalog` (`2,867 / 2,867` preserved). Only the `70` `person_photos` links (`all is_primary = 0`) and `10` pointer pairs (`20` catalog pointer cells) change.
- **10 Pointer Clears (BOTH catalogs: `unified_photo_catalog` AND `photo_catalog`)**:
  `(1200, 6328)`, `(1237, 6328)`, `(1241, 6328)`, `(1271, 6334)`, `(1519, 4959)`, `(1603, 6281)`, `(1998, 4421)`, `(2026, 3671)`, `(2028, 3671)`, `(2030, 3671)` -> `primary_person_id = NULL`.
- **Zero-photo profiles after detach (16 of 41 affected profiles; P4b all-photos-fail profiles)**:
  `[348, 790, 2680, 3671, 4148, 4421, 4959, 6334, 6580, 9239, 9352, 10125, 10336, 10337, 10632, 11148]`.

## Baseline & Post Gates
- **Order Gate / Baseline (live pre-apply, verified 2026-12-05)**:
  `persons=3846`, `facts=25906`, `citations=35489`, `relationships=3920`, `sources=2720`, `person_photos=2847`, `person_obituaries=122`, `personas=23477`, `person_persona_links=23477`, `fact_quality_flags=79`, `cemeteries=14`, `unified_photo_catalog=2867`, `photo_catalog=2867`, `upc_transcription_nonempty=872`.
- **Expected Post**:
  `person_photos=2777` (`-70`); every other baseline count unchanged (`unified_photo_catalog=2867`, `photo_catalog=2867`, `upc_transcription_nonempty=872`, `persons=3846`).
- **Expected `APPLIED` final line (verbatim)**:
  `APPLIED. 70 links detached, 10 pointers cleared in both catalogs. Post counts: person_photos 2777.`

## Safety Gates
1. **Digest integrity**: Verify `entry_digest` (SHA-256) on all 70 links, 10 pointers, and 41 affected profiles before opening `--db` for writing.
2. **Backup first**: Copy `--db` to `<db>.bak-photo-detach-7-<timestamp>` beside the DB before any write.
3. **Schema & constraint pre-flight**: Discover columns via `PRAGMA table_info` (including nullable `primary_person_id`), inspect `sqlite_master` `CHECK(...)` clauses for touched tables, and abort on any unexpected constraint touching written columns.
4. **Biographical fingerprints & arming verification**: Verify all 41 affected profile fingerprints (shared-cursor safe: outer queries materialized via `fetchall()` before nested queries), confirm all 70 `person_photos` rows exist at the armed `row_id`s with `is_primary = 0` (`is_primary = 1` aborts), and confirm all 10 pointer pairs match `expected_pre_primary_person_id` in both catalogs.
5. **Single transaction & audit register**: Inside `BEGIN IMMEDIATE`, write `register_detached_links.csv` from the live rows before deleting anything, delete the 70 `person_photos` rows by armed `row_id`, clear all 20 catalog pointer cells (`WHERE photo_id = ? AND primary_person_id = ?`, `rowcount == 1`), and verify post-state counts and absent rows before commit. Idempotent re-run reports `ALREADY APPLIED` with zero DB or CSV writes.
