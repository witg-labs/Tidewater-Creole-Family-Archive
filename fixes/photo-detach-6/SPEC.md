# SPEC — `photo-detach-6`

Execute Jequan's 2026-12-05 ruling on **Ruling Packet 6** ("Detach all 70"): detach **70** WRONG PHOTO `person_photos` links on P4b all-photos-fail profiles (photos `85` through `1008`, the first priority-2 packet; all `70` rows carry `is_primary = 0`) and clear **17** `primary_person_id` pointers in **both** `unified_photo_catalog` and `photo_catalog`. Runs strictly AFTER `photo-detach-5`.

- **Catalog records retained**: Zero rows deleted from `unified_photo_catalog` or `photo_catalog` (`2,867 / 2,867` preserved). Only the `70` `person_photos` links (`all is_primary = 0`) and `17` pointer pairs (`34` catalog pointer cells) change.
- **17 Pointer Clears (BOTH catalogs: `unified_photo_catalog` AND `photo_catalog`)**:
  `(85, 3264)`, `(223, 9843)`, `(253, 3604)`, `(255, 3604)`, `(324, 4385)`, `(326, 4385)`, `(473, 3813)`, `(529, 3813)`, `(676, 10619)`, `(837, 10690)`, `(847, 702)`, `(879, 3247)`, `(940, 324)`, `(952, 3661)`, `(953, 5099)`, `(1006, 5674)`, `(1008, 5673)` -> `primary_person_id = NULL`.
- **Zero-photo profiles after detach (20 of 39 affected profiles; P4b all-photos-fail profiles)**:
  `[2205, 2235, 3264, 3604, 3661, 3813, 3892, 4000, 4218, 4227, 4385, 4646, 4885, 5158, 5580, 5673, 5674, 6096, 10685, 10690]`.

## Baseline & Post Gates
- **Order Gate / Baseline (live pre-apply, verified 2026-12-05)**:
  `persons=3846`, `facts=25906`, `citations=35489`, `relationships=3920`, `sources=2720`, `person_photos=2917`, `person_obituaries=122`, `personas=23477`, `person_persona_links=23477`, `fact_quality_flags=79`, `cemeteries=14`, `unified_photo_catalog=2867`, `photo_catalog=2867`, `upc_transcription_nonempty=872`.
- **Expected Post**:
  `person_photos=2847` (`-70`); every other baseline count unchanged (`unified_photo_catalog=2867`, `photo_catalog=2867`, `upc_transcription_nonempty=872`, `persons=3846`).
- **Expected `APPLIED` final line (verbatim)**:
  `APPLIED. 70 links detached, 17 pointers cleared in both catalogs. Post counts: person_photos 2847.`

## Safety Gates
1. **Digest integrity**: Verify `entry_digest` (SHA-256) on all 70 links, 17 pointers, and 39 affected profiles before opening `--db` for writing.
2. **Backup first**: Copy `--db` to `<db>.bak-photo-detach-6-<timestamp>` beside the DB before any write.
3. **Schema & constraint pre-flight**: Discover columns via `PRAGMA table_info` (including nullable `primary_person_id`), inspect `sqlite_master` `CHECK(...)` clauses for touched tables, and abort on any unexpected constraint touching written columns.
4. **Biographical fingerprints & arming verification**: Verify all 39 affected profile fingerprints (shared-cursor safe: outer queries materialized via `fetchall()` before nested queries), confirm all 70 `person_photos` rows exist at the armed `row_id`s with `is_primary = 0` (`is_primary = 1` aborts), and confirm all 17 pointer pairs match `expected_pre_primary_person_id` in both catalogs.
5. **Single transaction & audit register**: Inside `BEGIN IMMEDIATE`, write `register_detached_links.csv` from the live rows before deleting anything, delete the 70 `person_photos` rows by armed `row_id`, clear all 34 catalog pointer cells (`WHERE photo_id = ? AND primary_person_id = ?`, `rowcount == 1`), and verify post-state counts and absent rows before commit. Idempotent re-run reports `ALREADY APPLIED` with zero DB or CSV writes.
