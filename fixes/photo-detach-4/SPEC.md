# SPEC — `photo-detach-4`

Execute Jequan's 2026-12-05 ruling on **Ruling Packet 4** ("Detach all 70"): detach **70** WRONG PHOTO `person_photos` links (each the profile's primary/header image, photos `600` through `1269`) and clear **18** `primary_person_id` pointers in **both** `unified_photo_catalog` and `photo_catalog`. Runs strictly AFTER `photo-detach-3`.

- **Catalog records retained**: Zero rows deleted from `unified_photo_catalog` or `photo_catalog` (`2,867 / 2,867` preserved). Only the `70` `person_photos` links and `18` pointer pairs (`36` catalog pointer cells) change.
- **18 Pointer Clears (BOTH catalogs: `unified_photo_catalog` AND `photo_catalog`)**:
  `(600, 7960)`, `(619, 5273)`, `(664, 4785)`, `(680, 6193)`, `(704, 8591)`, `(720, 4682)`, `(734, 4108)`, `(776, 9352)`, `(782, 10395)`, `(849, 4421)`, `(951, 3661)`, `(989, 5580)`, `(1004, 5674)`, `(1101, 359)`, `(1143, 790)`, `(1146, 1058)`, `(1248, 10795)`, `(1269, 6338)` -> `primary_person_id = NULL`.
- **Zero-photo profiles after detach (21 of 70 affected profiles; accepted outcome per ruling)**:
  `[165, 194, 489, 613, 1058, 4785, 4937, 5090, 5150, 5261, 5982, 5988, 6093, 6099, 6102, 6193, 7278, 8591, 9270, 10395, 10492]`.

## Baseline & Post Gates
- **Order Gate / Baseline (live pre-apply, verified 2026-12-05)**:
  `persons=3846`, `facts=25906`, `citations=35489`, `relationships=3920`, `sources=2720`, `person_photos=3060`, `person_obituaries=122`, `personas=23477`, `person_persona_links=23477`, `fact_quality_flags=79`, `cemeteries=14`, `unified_photo_catalog=2867`, `photo_catalog=2867`, `upc_transcription_nonempty=872`.
- **Expected Post**:
  `person_photos=2990` (`-70`); every other baseline count unchanged (`unified_photo_catalog=2867`, `photo_catalog=2867`, `upc_transcription_nonempty=872`, `persons=3846`).
- **Expected `APPLIED` final line (verbatim)**:
  `APPLIED. 70 links detached, 18 pointers cleared in both catalogs. Post counts: person_photos 2990.`

## Safety Gates
1. **Digest integrity**: Verify `entry_digest` (SHA-256) on all 70 links, 18 pointers, and 70 affected profiles before opening `--db` for writing.
2. **Backup first**: Copy `--db` to `<db>.bak-photo-detach-4-<timestamp>` beside the DB before any write.
3. **Schema & constraint pre-flight**: Discover columns via `PRAGMA table_info` (including nullable `primary_person_id`), inspect `sqlite_master` `CHECK(...)` clauses for touched tables, and abort on any unexpected constraint touching written columns.
4. **Biographical fingerprints & arming verification**: Verify all 70 affected profile fingerprints (shared-cursor safe: outer queries materialized via `fetchall()` before nested queries), confirm all 70 `person_photos` rows exist at the armed `row_id`s with `is_primary = 1`, and confirm all 18 pointer pairs match `expected_pre_primary_person_id` in both catalogs.
5. **Single transaction & audit register**: Inside `BEGIN IMMEDIATE`, write `register_detached_links.csv` from the live rows before deleting anything, delete the 70 `person_photos` rows by armed `row_id`, clear all 36 catalog pointer cells (`WHERE photo_id = ? AND primary_person_id = ?`, `rowcount == 1`), and verify post-state counts and absent rows before commit. Idempotent re-run reports `ALREADY APPLIED` with zero DB or CSV writes.
