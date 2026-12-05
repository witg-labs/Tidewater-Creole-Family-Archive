# SPEC — `photo-detach-3`

Execute Jequan's 2026-12-05 ruling on **Ruling Packet 3** ("Detach all 70"): detach **70** WRONG PHOTO `person_photos` links (each the profile's primary/header image) and clear **18** `primary_person_id` pointers in **both** `unified_photo_catalog` and `photo_catalog`. Runs strictly AFTER `photo-detach-2`.

- **Catalog records retained**: Zero rows deleted from `unified_photo_catalog` or `photo_catalog` (`2,867 / 2,867` preserved). Only the `70` `person_photos` links and `18` pointer pairs (`36` catalog pointer cells) change.
- **18 Pointer Clears (BOTH catalogs: `unified_photo_catalog` AND `photo_catalog`)**:
  `(69, 992)`, `(87, 3269)`, `(219, 3462)`, `(248, 3965)`, `(254, 3604)`, `(281, 7959)`, `(313, 3703)`, `(314, 2328)`, `(336, 9481)`, `(385, 3680)`, `(428, 7880)`, `(470, 5163)`, `(478, 3251)`, `(494, 355)`, `(515, 4533)`, `(522, 4399)`, `(558, 4462)`, `(562, 4406)` -> `primary_person_id = NULL`.
- **Zero-photo profiles after detach (18 of 70 affected profiles; accepted outcome per ruling)**:
  `[355, 2961, 2964, 2970, 3251, 3269, 3703, 3710, 3717, 3965, 4026, 4027, 4406, 4462, 7959, 9666, 10109, 10486]`.

## Baseline & Post Gates
- **Order Gate / Baseline (live pre-apply, verified 2026-12-05)**:
  `persons=3846`, `facts=25906`, `citations=35489`, `relationships=3920`, `sources=2720`, `person_photos=3130`, `person_obituaries=122`, `personas=23477`, `person_persona_links=23477`, `fact_quality_flags=79`, `cemeteries=14`, `unified_photo_catalog=2867`, `photo_catalog=2867`, `upc_transcription_nonempty=872`.
- **Expected Post**:
  `person_photos=3060` (`-70`); every other baseline count unchanged (`unified_photo_catalog=2867`, `photo_catalog=2867`, `upc_transcription_nonempty=872`, `persons=3846`).
- **Expected `APPLIED` final line (verbatim)**:
  `APPLIED. 70 links detached, 18 pointers cleared in both catalogs. Post counts: person_photos 3060.`

## Safety Gates
1. **Digest integrity**: Verify `entry_digest` (SHA-256) on all 70 links, 18 pointers, and 70 affected profiles before opening `--db` for writing.
2. **Backup first**: Copy `--db` to `<db>.bak-photo-detach-3-<timestamp>` beside the DB before any write.
3. **Schema & constraint pre-flight**: Discover columns via `PRAGMA table_info` (including nullable `primary_person_id`), inspect `sqlite_master` `CHECK(...)` clauses for touched tables, and abort on any unexpected constraint touching written columns.
4. **Biographical fingerprints & arming verification**: Verify all 70 affected profile fingerprints (shared-cursor safe: outer queries materialized via `fetchall()` before nested queries), confirm all 70 `person_photos` rows exist with `is_primary = 1`, and confirm all 18 pointer pairs match `expected_pre_primary_person_id` in both catalogs.
5. **Single transaction & audit register**: Inside `BEGIN IMMEDIATE`, write `register_detached_links.csv` from the live rows before deleting anything, delete the 70 `person_photos` rows by armed `row_id`, clear all 36 catalog pointer cells (`WHERE photo_id = ? AND primary_person_id = ?`, `rowcount == 1`), and verify post-state counts and absent rows before commit. Idempotent re-run reports `ALREADY APPLIED` with zero DB or CSV writes.
