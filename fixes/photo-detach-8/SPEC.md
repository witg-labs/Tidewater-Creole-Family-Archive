# SPEC — `photo-detach-8`

Execute Jequan's 2026-12-05 ruling on **Ruling Packet 8** ("Detach all 70"): detach **70** WRONG PHOTO `person_photos` links on P4b all-photos-fail profiles (photos `2061` through `2484`, the third priority-2 packet; all `70` rows carry `is_primary = 0`) and clear **17** `primary_person_id` pointers in **both** `unified_photo_catalog` and `photo_catalog`. Runs strictly AFTER `photo-detach-7`.

- **Catalog records retained**: Zero rows deleted from `unified_photo_catalog` or `photo_catalog` (`2,867 / 2,867` preserved). Only the `70` `person_photos` links (`all is_primary = 0`) and `17` pointer pairs (`34` catalog pointer cells) change.
- **17 Pointer Clears (BOTH catalogs: `unified_photo_catalog` AND `photo_catalog`)**:
  `(2067, 7372)`, `(2070, 7372)`, `(2117, 10447)`, `(2118, 10447)`, `(2119, 10447)`, `(2120, 4683)`, `(2123, 7339)`, `(2125, 7339)`, `(2135, 7339)`, `(2139, 7339)`, `(2161, 7339)`, `(2336, 7960)`, `(2419, 4496)`, `(2470, 7905)`, `(2471, 7905)`, `(2472, 7905)`, `(2473, 7905)` -> `primary_person_id = NULL`.
- **Zero-photo profiles after detach (19 of 38 affected profiles; P4b all-photos-fail profiles)**:
  `[283, 324, 479, 702, 1046, 4606, 4683, 5358, 6931, 7120, 7905, 7960, 8065, 9185, 9191, 9510, 10431, 10447, 10493]`.

## Baseline & Post Gates
- **Order Gate / Baseline (live pre-apply, verified 2026-12-06)**:
  `persons=3846`, `facts=25906`, `citations=35489`, `relationships=3920`, `sources=2720`, `person_photos=2777`, `person_obituaries=122`, `personas=23477`, `person_persona_links=23477`, `fact_quality_flags=79`, `cemeteries=14`, `unified_photo_catalog=2867`, `photo_catalog=2867`, `upc_transcription_nonempty=872`.
- **Expected Post**:
  `person_photos=2707` (`-70`); every other baseline count unchanged (`unified_photo_catalog=2867`, `photo_catalog=2867`, `upc_transcription_nonempty=872`, `persons=3846`).
- **Expected `APPLIED` final line (verbatim)**:
  `APPLIED. 70 links detached, 17 pointers cleared in both catalogs. Post counts: person_photos 2707.`

## Safety Gates
1. **Digest integrity**: Verify `entry_digest` (SHA-256) on all 70 links, 17 pointers, and 38 affected profiles before opening `--db` for writing.
2. **Backup first**: Copy `--db` to `<db>.bak-photo-detach-8-<timestamp>` beside the DB before any write.
3. **Schema & constraint pre-flight**: Discover columns via `PRAGMA table_info` (including nullable `primary_person_id`), inspect `sqlite_master` `CHECK(...)` clauses for touched tables, and abort on any unexpected constraint touching written columns.
4. **Biographical fingerprints & arming verification**: Verify all 38 affected profile fingerprints (shared-cursor safe: outer queries materialized via `fetchall()` before nested queries), confirm all 70 `person_photos` rows exist at the armed `row_id`s with `is_primary = 0` (`is_primary = 1` aborts), and confirm all 17 pointer pairs match `expected_pre_primary_person_id` in both catalogs.
5. **Single transaction & audit register**: Inside `BEGIN IMMEDIATE`, write `register_detached_links.csv` from the live rows before deleting anything, delete the 70 `person_photos` rows by armed `row_id`, clear all 34 catalog pointer cells (`WHERE photo_id = ? AND primary_person_id = ?`, `rowcount == 1`), and verify post-state counts and absent rows before commit. Idempotent re-run reports `ALREADY APPLIED` with zero DB or CSV writes.
