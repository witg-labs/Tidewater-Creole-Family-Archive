# Direct-Line Extraction Engine (`pipeline/extract/`)

Read-only extraction engine that builds the Archive 2 SQLite database from a source Tidewater archive database and a runtime seed configuration, plus an independent completeness verification pass.

## Files

- `extract_direct_lines.py`: CLI and library entry point for direct-line extraction and independent completeness checking.
- `seed_lines.example.json`: Example seed configuration showing the required JSON shape with `0` placeholders and the five expected line names (`Anderson`, `Williams-Brown`, `Davis`, `Thompson`, `Hammond`).

## Usage

```bash
python3 -m pipeline.extract.extract_direct_lines \
  --source /path/to/source_archive.db \
  --seeds /path/to/seeds.json \
  --out /path/to/archive2.db
```

### Arguments

- `--source`: Path to the source SQLite database. Opened strictly read-only (`mode=ro` SQLite URI) and never modified.
- `--seeds`: Path to the runtime JSON seed file. Never commit real IDs to version control.
- `--out`: Path for the new output SQLite database. Must not already exist.
- `--report` (optional): Override path for the JSON report (defaults to `extraction_report.json` beside `--out`).

## Extraction Rules

1. **Seeds**: Supplied at runtime in `--seeds`. Zero (`0`), missing, duplicated, or nonexistent person IDs are rejected before writing any output database.
2. **Starting set & ancestor closure**: The traversal starting set is `{root_person_id}` union every `seed_ancestor_id` from every line in `--seeds`. Traverse `child_of` (`person_a_id` is child, `person_b_id` is parent) and `parent_of` (`person_a_id` is parent, `person_b_id` is child) upward from every member of the starting set to collect the full ancestor universe. **Disconnected line seeds** (seeds not reachable upward from `root_person_id`, such as separate paternal or maternal-paternal trees) are extracted as their own lines—collecting their own ancestors, descendants, and spouses—rather than merely being reported; they remain listed under `disconnected_line_seeds` in the report for visibility.
3. **Descendant closure**: Starting from the full ancestor universe collected in rule 2, traverse parent-child links downward across all generations with no depth limit.
4. **Endogamy / double descent**: Persons reached multiple times are included once; multiple descent paths are recorded under `double_descent` in the report.
5. **Spouses**: `spouse_of` partners of included core persons are included as `spouse`; their own ancestors and other children are not pulled in by that marriage alone.
6. **Siblings**: `sibling_of` links never trigger inclusion on their own.
7. **Classification priority & line attribution**: `root > direct_ancestor > descendant > spouse`, with all applicable classifications recorded per person in the report. Each included person is attributed in `person_lines` and `person_classifications[id].lines` to every line whose starting seed's ancestor/descendant/spouse closure contains them, and each line's `included_count` is computed from those attributions.
8. **Unevidenced links (`held`)**: Relationships with empty or `NULL` `evidence_text` are still traversed, and any included person whose only connecting path from `root_person_id` (or from a disconnected line seed) uses an unevidenced link is listed in `held` with the unevidenced link details.

## Schema & Data-Driven Table Handling

- Table definitions and indexes are read dynamically from the source `sqlite_master` and `PRAGMA table_info`.
- Tables with `person_id` are copied filtered to included persons.
- Relationship-shaped tables (`person_a_id`, `person_b_id`) are copied when both endpoints are included; rows with exactly one included endpoint are recorded in `dropped_edges`.
- `citations` is filtered via `fact_id` matching included `facts` rows (preserving `NULL` `source_id` values).
- Non-person tables are copied whole only when whitelisted (`sources`, `places`, `cemeteries`).
- Any other table shape halts extraction, records the table name under `unhandled_tables` in the report, writes no output database, and exits non-zero.

## Completeness Gate (`left_behind`)

`find_left_behind_persons` performs an independent SQLite `WITH RECURSIVE` CTE pass directly against the source and output databases without sharing traversal logic with the extractor. Its starting set is the same union of `root_person_id` and every `seed_ancestor_id` from `--seeds`, verifying that zero qualifying persons across both root-connected and disconnected lines were left behind.
