# SPEC — `photo-detach-9`

Execute Jequan's 2026-12-06 ruling on **Ruling Packet 9** ("Detach all 36"): detach **36** WRONG PHOTO `person_photos` links on P4b all-photos-fail profiles (photos `2486` through `3616`, the FINAL priority-2 packet; all `36` rows carry `is_primary = 0`) and clear **28** `primary_person_id` pointers in **both** `unified_photo_catalog` and `photo_catalog`. Runs strictly AFTER `photo-detach-8`.

- **Catalog records retained**: Zero rows deleted from `unified_photo_catalog` or `photo_catalog` (`2,867 / 2,867` preserved). Only the `36` `person_photos` links (`all is_primary = 0`) and `28` pointer pairs (`56` catalog pointer cells) change.
- **28 Pointer Clears (BOTH catalogs: `unified_photo_catalog` AND `photo_catalog`)**:
  `(2486, 8025)`, `(2487, 8025)`, `(2561, 4047)`, `(2563, 4047)`, `(2636, 1709)`, `(2641, 1710)`, `(2672, 10513)`, `(2678, 969)`, `(2700, 4176)`, `(2701, 4176)`, `(2714, 186)`, `(2715, 186)`, `(2716, 186)`, `(2717, 186)`, `(2718, 186)`, `(2719, 186)`, `(2720, 186)`, `(2721, 186)`, `(2722, 186)`, `(2895, 2070)`, `(2896, 2070)`, `(2897, 2070)`, `(3114, 7339)`, `(3126, 7242)`, `(3400, 8187)`, `(3404, 4980)`, `(3608, 4455)`, `(3616, 8530)` -> `primary_person_id = NULL`.
- **Zero-photo profiles after detach (15 of 20 affected profiles; P4b all-photos-fail profiles)**:
  `[75, 1709, 1710, 2070, 4030, 4047, 4176, 4455, 4980, 7242, 7339, 8058, 8187, 8530, 10513]`.

## Baseline & Post Gates
- **Order Gate / Baseline (live pre-apply, verified 2026-12-06)**:
  `persons=3846`, `facts=25906`, `citations=35489`, `relationships=3920`, `sources=2720`, `person_photos=2707`, `person_obituaries=122`, `personas=23477`, `person_persona_links=23477`, `fact_quality_flags=79`, `cemeteries=14`, `unified_photo_catalog=2867`, `photo_catalog=2867`, `upc_transcription_nonempty=872`.
- **Expected Post**:
  `person_photos=2671` (`-36`); every other baseline count unchanged (`unified_photo_catalog=2867`, `photo_catalog=2867`, `upc_transcription_nonempty=872`, `persons=3846`).
- **Expected `APPLIED` final line (verbatim)**:
  `APPLIED. 36 links detached, 28 pointers cleared in both catalogs. Post counts: person_photos 2671.`

## Safety Gates
1. **Digest integrity**: Verify `entry_digest` (SHA-256) on all 36 links, 28 pointers, and 20 affected profiles before opening `--db` for writing.
2. **Backup first**: Copy `--db` to `<db>.bak-photo-detach-9-<timestamp>` beside the DB before any write.
3. **Schema & constraint pre-flight**: Discover columns via `PRAGMA table_info` (including nullable `primary_person_id`), inspect `sqlite_master` `CHECK(...)` clauses for touched tables, and abort on any unexpected constraint touching written columns.
4. **Biographical fingerprints & arming verification**: Verify all 20 affected profile fingerprints (shared-cursor safe: outer queries materialized via `fetchall()` before nested queries), confirm all 36 `person_photos` rows exist at the armed `row_id`s with `is_primary = 0` (`is_primary = 1` aborts), and confirm all 28 pointer pairs match `expected_pre_primary_person_id` in both catalogs.
5. **Single transaction & audit register**: Inside `BEGIN IMMEDIATE`, write `register_detached_links.csv` from the live rows before deleting anything, delete the 36 `person_photos` rows by armed `row_id`, clear all 56 catalog pointer cells (`WHERE photo_id = ? AND primary_person_id = ?`, `rowcount == 1`), and verify post-state counts and absent rows before commit. Idempotent re-run reports `ALREADY APPLIED` with zero DB or CSV writes.
