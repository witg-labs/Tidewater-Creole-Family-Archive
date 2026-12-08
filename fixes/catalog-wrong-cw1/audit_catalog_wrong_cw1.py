#!/usr/bin/env python3
"""Read-only Phase 0 audit for Catalog Wrong CW-1 (7 catalog rows).

Dumps current approximate_year in both unified_photo_catalog and photo_catalog
for the 7 armed photo_ids, row counts and NULL approximate_year counts for both
tables, and computes the armed pre-state catalog year fingerprint.
"""

from __future__ import annotations

import argparse
import hashlib
import sqlite3
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
REPO_ROOT = HERE.parents[1]
DEFAULT_DB = REPO_ROOT / "preservation_output" / "genealogy_preservation.db"

ARMED_CHANGES: tuple[tuple[int, str, str, str], ...] = (
    (241, "1861", "1933", "John Carney portrait, photographed July 1933"),
    (688, "1927", "1909", "William Henry Davis and Orda Arbana wedding, Sep 8, 1909"),
    (1459, "1873", "1964", "Dora Carter Kalb in a 1964 family group"),
    (1679, "1861", "1906", "Mosley Annie Dean clan photo, 1906"),
    (1719, "1861", "1907", "G. A. Mosley and Lulu Durham marriage license, dated 19 Apr 1907"),
    (2905, "1848", "1943", "Perry Hughes newspaper article, Sept. 27, 1943"),
    (3166, "2008", "1880", "Franklin Wright 1880 census strip; 2008 was a scan year"),
)


def catalog_year_fingerprint(cur: sqlite3.Cursor) -> str:
    """Compute SHA-256 fingerprint over approximate_year across both catalog tables.

    Each outer query is materialized with fetchall() before any subsequent query.
    """
    upc_rows = cur.execute(
        "SELECT photo_id, approximate_year FROM unified_photo_catalog ORDER BY photo_id"
    ).fetchall()
    pc_rows = cur.execute(
        "SELECT photo_id, approximate_year FROM photo_catalog ORDER BY photo_id"
    ).fetchall()
    h = hashlib.sha256()
    for pid, yr in upc_rows:
        tag = "<NULL>" if yr is None else str(yr)
        h.update(f"UPC|{pid}|{tag}\n".encode("utf-8"))
    for pid, yr in pc_rows:
        tag = "<NULL>" if yr is None else str(yr)
        h.update(f"PC|{pid}|{tag}\n".encode("utf-8"))
    return h.hexdigest()


def run_audit(db_path: Path) -> int:
    if not db_path.is_file():
        print(f"STOP: database not found: {db_path}")
        return 1

    con = sqlite3.connect(f"file:{db_path}?mode=ro", uri=True)
    con.execute("PRAGMA query_only = ON")
    cur = con.cursor()
    try:
        tables = {
            r[0]
            for r in cur.execute(
                "SELECT name FROM sqlite_master WHERE type='table'"
            ).fetchall()
        }
        for tbl in ("unified_photo_catalog", "photo_catalog"):
            if tbl not in tables:
                print(f"STOP: missing table {tbl}")
                return 1
            cols = {
                r[1]
                for r in cur.execute(f'PRAGMA table_info("{tbl}")').fetchall()
            }
            for req in ("photo_id", "approximate_year"):
                if req not in cols:
                    print(f"STOP: {tbl} missing column {req}")
                    return 1

        persons_cnt = cur.execute("SELECT COUNT(*) FROM persons").fetchone()[0]
        upc_cnt = cur.execute("SELECT COUNT(*) FROM unified_photo_catalog").fetchone()[0]
        pc_cnt = cur.execute("SELECT COUNT(*) FROM photo_catalog").fetchone()[0]
        upc_null_yr = cur.execute(
            "SELECT COUNT(*) FROM unified_photo_catalog WHERE approximate_year IS NULL"
        ).fetchone()[0]
        pc_null_yr = cur.execute(
            "SELECT COUNT(*) FROM photo_catalog WHERE approximate_year IS NULL"
        ).fetchone()[0]

        print("== Catalog Wrong CW-1 Read-Only Audit ==")
        print(f"DB: {db_path}")
        print(f"persons rows: {persons_cnt}")
        print(f"unified_photo_catalog rows: {upc_cnt} (approximate_year IS NULL: {upc_null_yr})")
        print(f"photo_catalog rows: {pc_cnt} (approximate_year IS NULL: {pc_null_yr})")
        print("")
        print("== Armed Photo IDs (7 rows) ==")

        mismatches: list[str] = []
        for photo_id, exp_pre, ruled_yr, desc in ARMED_CHANGES:
            upc_row = cur.execute(
                "SELECT approximate_year, category, subject_names FROM unified_photo_catalog WHERE photo_id = ?",
                (photo_id,),
            ).fetchall()
            pc_row = cur.execute(
                "SELECT approximate_year, title_or_caption FROM photo_catalog WHERE photo_id = ?",
                (photo_id,),
            ).fetchall()
            if not upc_row:
                mismatches.append(f"photo_id={photo_id} missing from unified_photo_catalog")
                print(f"  {photo_id}: MISSING in unified_photo_catalog")
                continue
            if not pc_row:
                mismatches.append(f"photo_id={photo_id} missing from photo_catalog")
                print(f"  {photo_id}: MISSING in photo_catalog")
                continue

            upc_yr, upc_cat, upc_subj = upc_row[0]
            pc_yr, pc_title = pc_row[0]
            upc_str = None if upc_yr is None else str(upc_yr)
            pc_str = None if pc_yr is None else str(pc_yr)
            ok = (upc_str == exp_pre) and (pc_str == exp_pre)
            status = "MATCH" if ok else "MISMATCH"
            if not ok:
                mismatches.append(
                    f"photo_id={photo_id}: upc={upc_yr!r}, pc={pc_yr!r}, expected={exp_pre!r}"
                )
            print(
                f"  photo_id={photo_id} | upc.approximate_year={upc_yr!r} | pc.approximate_year={pc_yr!r} "
                f"| expected_pre={exp_pre!r} -> ruled={ruled_yr!r} | {status} "
                f"| cat={upc_cat!r} | {desc}"
            )

        fp = catalog_year_fingerprint(cur)
        print("")
        print(f"Pre-state catalog_year_fingerprint: {fp}")

        if mismatches:
            print("STOP: pre-state mismatches detected:")
            for m in mismatches:
                print(f"  - {m}")
            return 1

        print("AUDIT OK: all 7 armed photo_ids match pre-values in both catalog tables.")
        return 0
    finally:
        con.close()


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Read-only audit for Catalog Wrong CW-1.")
    parser.add_argument("--db", default=str(DEFAULT_DB), help="Path to SQLite database.")
    args = parser.parse_args(argv)
    return run_audit(Path(args.db))


if __name__ == "__main__":
    raise SystemExit(main())
