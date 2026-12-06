# SPEC — `photo-detach-13` (FINAL PACKET)

Execute Jequan's 2026-12-06 ruling on **Ruling Packet 13** ("Detach all 65"): detach **65** non-primary WRONG PHOTO `person_photos` links on non-P4b profiles (photos `2066` through `3666`, FINAL packet of the wrong-photo detach program; on completion all 809 program links are detached; all `65` rows carry `is_primary = 0`) and clear **40** `primary_person_id` pointers in **both** `unified_photo_catalog` and `photo_catalog`. Runs strictly AFTER `photo-detach-12`.

- **Catalog records retained**: Zero rows deleted from `unified_photo_catalog` or `photo_catalog` (`2,867 / 2,867` preserved). Only the `65` `person_photos` links (`all is_primary = 0`) and `40` pointer pairs (`80` catalog pointer cells) change.
- **40 Pointer Clears (BOTH catalogs: `unified_photo_catalog` AND `photo_catalog`)**:
  `(2176, 3170)`, `(2407, 9299)`, `(2488, 4541)`, `(2549, 11238)`, `(2558, 7932)`, `(2930, 4828)`, `(2940, 2072)`, `(2941, 2072)`, `(3132, 7474)`, `(3133, 7474)`, `(3135, 7474)`, `(3136, 7474)`, `(3137, 7474)`, `(3172, 9292)`, `(3241, 4110)`, `(3383, 8676)`, `(3385, 8676)`, `(3389, 8675)`, `(3401, 3173)`, `(3403, 8157)`, `(3458, 8525)`, `(3459, 3173)`, `(3463, 8676)`, `(3498, 3173)`, `(3500, 8675)`, `(3505, 3170)`, `(3509, 3170)`, `(3511, 3170)`, `(3554, 3173)`, `(3556, 8676)`, `(3562, 6311)`, `(3565, 6311)`, `(3580, 3173)`, `(3583, 3173)`, `(3584, 3173)`, `(3588, 3173)`, `(3611, 3173)`, `(3638, 8575)`, `(3655, 11965)`, `(3666, 11965)` -> `primary_person_id = NULL`.
- **Zero-photo profiles after detach (0 of 34 affected profiles; non-P4b pool)**:
  `[]` (none).

## Baseline & Post Gates
- **Order Gate / Baseline (live pre-apply, verified 2026-12-06)**:
  `persons=3846`, `facts=25906`, `citations=35489`, `relationships=3920`, `sources=2720`, `person_photos=2461`, `person_obituaries=122`, `personas=23477`, `person_persona_links=23477`, `fact_quality_flags=79`, `cemeteries=14`, `unified_photo_catalog=2867`, `photo_catalog=2867`, `upc_transcription_nonempty=872`.
- **Expected Post**:
  `person_photos=2396` (`-65`); every other baseline count unchanged (`unified_photo_catalog=2867`, `photo_catalog=2867`, `upc_transcription_nonempty=872`, `persons=3846`).
- **Expected `APPLIED` final line (verbatim)**:
  `APPLIED. 65 links detached, 40 pointers cleared in both catalogs. Post counts: person_photos 2396.`

## Safety Gates
1. **Digest integrity**: Verify `entry_digest` (SHA-256) on all 65 links, 40 pointers, and 34 affected profiles before opening `--db` for writing.
2. **Backup first**: Copy `--db` to `<db>.bak-photo-detach-13-<timestamp>` beside the DB before any write.
3. **Schema & constraint pre-flight**: Discover columns via `PRAGMA table_info` (including nullable `primary_person_id`), inspect `sqlite_master` `CHECK(...)` clauses for touched tables, and abort on any unexpected constraint touching written columns.
4. **Biographical fingerprints & arming verification**: Verify all 34 affected profile fingerprints (shared-cursor safe: outer queries materialized via `fetchall()` before nested queries), confirm all 65 `person_photos` rows exist at the armed `row_id`s with `is_primary = 0` (`is_primary = 1` aborts), and confirm all 40 pointer pairs match `expected_pre_primary_person_id` in both catalogs.
5. **Single transaction & audit register**: Inside `BEGIN IMMEDIATE`, write `register_detached_links.csv` from the live rows before deleting anything, delete the 65 `person_photos` rows by armed `row_id`, clear all 80 catalog pointer cells (`WHERE photo_id = ? AND primary_person_id = ?`, `rowcount == 1`), and verify post-state counts and absent rows before commit. Idempotent re-run reports `ALREADY APPLIED` with zero DB or CSV writes.
