# SPEC — Network Overhaul Stage 1 (`documented-links` exporter fields & clan aggregates)

Implements **Network Overhaul Spec (2026-12-03, Section 5.3 and Section 7 Stage 1)** cleanly on top of `fixes/graph-export-phase2/export_documented_links.py` without changing relationship tier classification logic, edge aggregation, or any existing field semantics.

## Changes Implemented
1. **Six `nodes[]` fields added per node**:
   - `surname` (`string`): non-blank archive surname, matching `persons_summary.json`
   - `birth_year` (`int | null`): first 4-digit year (`1600–2029`) parsed from `persons.birth_info`
   - `death_year` (`int | null`): first 4-digit year (`1600–2029`) parsed from `persons.death_info`
   - `is_living` (`bool`): archive living heuristic matching `person/{id}.json`
   - `evidence_level` (`int`): `persons.evidence_level`
   - `flags` (`string[]`): sorted unique `audit_flags.category` strings for the person (`[]` when none; categories only, no descriptions)
2. **Top-level `aggregates` section added**:
   - `aggregates.clans[]`: one entry per distinct node `surname` (`surname`, `persons`, `documented_links`, `compiled_links`, `asserted_links`, `internal_documented_links`, `internal_compiled_links`, `internal_asserted_links`). Internal edges (`source.surname == target.surname`) are counted once in both `<tier>_links` and `internal_<tier>_links`.
   - `aggregates.clan_pairs[]`: one entry per cross-clan surname pair (`a < b` alphabetically, internal pairs excluded) with at least one edge (`a`, `b`, `documented`, `compiled`, `asserted`).

## Step 1 Field Sources (Exact Parity with Main Static Exporter)
- `surname`: `get_clean_surname(name) or "Other"` imported from `pipeline/clean/archive_naming_rules.py`, identical to `persons_summary.json` generation in `pipeline/export/export_static_build_for_vercel.py` (verified 0 mismatches across all 3,846 rows in `persons_summary.json`).
- `birth_year`, `death_year`: first match of `\b(1[6789]\d\d|20[012]\d)\b` against `persons.birth_info` / `persons.death_info` (or `null`), matching `persons_summary.json` in `pipeline/export/export_static_build_for_vercel.py`.
- `is_living`: `is_probably_living` imported from `pipeline/export/export_static_build_for_vercel.py` (checks `'living'` in `name`/`notes`, non-empty `death_info`, and `CURRENT_YEAR - max_birth_year <= 110`).
- `evidence_level`: `persons.evidence_level` directly from the `persons` table.
- `flags`: distinct `audit_flags.category` values joined on `person_id` or `person_id_secondary` from the `audit_flags` table (matching the source used for `audit_flags[]` in `person/{id}.json`).

## Spec Re-arm (`fixes/graph-export-phase2/graph_export_spec.json`, per Amendment A2–A3)
Updated 6 top-level keys in `graph_export_spec.json` to live-verified values before implementing Stage 1 (`null_evidence_row_ids` `[25294..25301]`, `spot_check_pairs`, and `package` unchanged):

| Key | Old (2026-12-01) | New (2026-12-06) | Working Explanation |
| --- | --- | --- | --- |
| `baseline.persons` | `3830` | `3846` | Profiles created by ruled packages after 2026-12-01 |
| `baseline.relationships` | `3943` | `3920` | Set 1 merges and later ruled packages retiring rows |
| `baseline.personas` | `23458` | `23477` | Persona ingest from ruled packages |
| `baseline.person_persona_links` | `23458` | `23477` | Persona ingest from ruled packages |
| `row_classes.documented` | `863` | `852` | Set 1 merges and retired rows |
| `row_classes.compiled` | `953` | `950` | Set 1 merges and retired rows |
| `row_classes.asserted` | `2029` | `2020` | Set 1 merges and retired rows (`excluded_cross_dataset_match` unchanged at `98`) |
| `pair_strongest.documented` | `528` | `521` | Pair consolidations from merges and retired rows |
| `pair_strongest.asserted` | `1469` | `1457` | Pair consolidations (`compiled` unchanged at `532`, `excluded_cross_dataset_match` unchanged at `97`) |
| `total_pairs` | `2626` | `2607` | Net pair reduction from merges/retired rows |
| `family_edges` | `2529` | `2510` | Net family edge reduction (`2607 - 97` excluded-only pairs) |
| `persons_in_any_pair` | `1875` | `1876` | Net endpoint count after post-2026-12-01 changes |

## Before / After Export Counts
- **Before (2026-12-01):** `generated_at: "2026-12-01T01:17:22Z"`, `nodes: 1824`, `edges: 2529` (`documented: 528`, `compiled: 532`, `asserted: 1469`).
- **After (2026-12-06):** `generated_at: "2026-12-06T17:14:12Z"`, `nodes: 1825`, `edges: 2510` (`documented: 521`, `compiled: 532`, `asserted: 1457`), `aggregates.clans: 165`, `aggregates.clan_pairs: 256`.

## Gate G13 Verification (`fixes/documented-links-stage1/verify_stage1.py`)
- All `1825` nodes carry `surname` (non-blank string), `birth_year`, `death_year`, `is_living`, `evidence_level`, and `flags`.
- `aggregates.clans` (`165` clans) and `aggregates.clan_pairs` (`256` pairs, `a < b`) present and verified by full independent recomputation from `nodes` and `edges`.
- Merged node `10709` (Maria E Hanzer) confirmed absent.
- `counts.edges_by_class` (`521 + 532 + 1457 = 2510`) equals total edge count (`2510`).
- `30/30` distinct-surname node sample matches `persons_summary.json` (`surname`, `birth_year`, `death_year`) and live DB (`persons.evidence_level`, `audit_flags.category`).
- `git status` scoped to `frontend/public/api` shows only `documented-links.json` and `documented-links.graphml` changed (matching Amendment A1).
