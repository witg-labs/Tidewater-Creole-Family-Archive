#!/usr/bin/env python3
"""Apply package catalog-wrong-cw1: 7 approximate_year corrections (Packet CW-1).

Updates approximate_year for 7 ruled photo_ids across BOTH unified_photo_catalog
and photo_catalog (14 row updates total). Keeps all other columns, rows, and
person_photos links untouched.

Safety invariants:
  - Read-only missing-row & idempotency check before creating backup or writing.
  - Verified backup beside target DB: <db_name>.backup-cw1-<timestamp>.
  - Single BEGIN IMMEDIATE transaction.
  - Schema & sqlite_master CHECK constraint inspection on touched tables.
  - Pre-write catalog_year_fingerprint gate using audit_catalog_wrong_cw1's
    implementation (armed from the live audit output).
  - Full-table before/after approximate_year dump comparison ensuring ONLY the
    7 armed photo_ids changed from their armed pre-year to ruled year.
  - Writes fixes/catalog-wrong-cw1/REGISTER.md on successful apply.
  - Idempotent: re-run on post-state reports ALREADY APPLIED and writes nothing.
"""

from __future__ import annotations

import argparse
import re
import shutil
import sqlite3
import sys
from datetime import datetime
from pathlib import Path
from typing import Any

HERE = Path(__file__).resolve().parent
REPO_ROOT = HERE.parents[1]
DEFAULT_DB = REPO_ROOT / "preservation_output" / "genealogy_preservation.db"
REGISTER_PATH = HERE / "REGISTER.md"
RULING_SOURCE = "Packet CW-1, Jequan, 2026-12-08"

if str(HERE) not in sys.path:
    sys.path.insert(0, str(HERE))

from audit_catalog_wrong_cw1 import ARMED_CHANGES, catalog_year_fingerprint  # noqa: E402

# Armed directly from the read-only audit_catalog_wrong_cw1.py run on live DB.
ARMED_PRE_FINGERPRINT = "1951c210613aa8d2bdd2a224f8e030af4d4ee292ad43cf2d20b024623223c99c"
CATALOG_TABLES = ("unified_photo_catalog", "photo_catalog")


def _extract_check_bodies(sql: str) -> list[str]:
    """Extract top-level CHECK(...) expression bodies from a CREATE TABLE DDL."""
    bodies: list[str] = []
    low = sql.lower()
    i, n = 0, len(sql)
    while True:
        j = low.find("check", i)
        if j < 0:
            return bodies
        if j > 0 and (low[j - 1].isalnum() or low[j - 1] == "_"):
            i = j + 5
            continue
        k = j + 5
        while k < n and sql[k] in " \t\r\n":
            k += 1
        if k >= n or sql[k] != "(":
            i = j + 5
            continue
        depth, in_str, m = 0, False, k
        while m < n:
            ch = sql[m]
            if in_str:
                if ch == "'":
                    if m + 1 < n and sql[m + 1] == "'":
                        m += 2
                        continue
                    in_str = False
            elif ch == "'":
                in_str = True
            elif ch == "(":
                depth += 1
            elif ch == ")":
                depth -= 1
                if depth == 0:
                    break
            m += 1
        bodies.append(sql[k + 1 : m])
        i = m + 1


def verify_schema_and_checks(cur: sqlite3.Cursor) -> None:
    """Verify required catalog tables, columns, and sqlite_master CHECK constraints."""
    for tbl in CATALOG_TABLES:
        row = cur.execute(
            "SELECT sql FROM sqlite_master WHERE type='table' AND name=?",
            (tbl,),
        ).fetchall()
        if not row or not row[0][0]:
            raise RuntimeError(f"required table missing: {tbl}")

        cols = {
            r[1]
            for r in cur.execute(f'PRAGMA table_info("{tbl}")').fetchall()
        }
        for req in ("photo_id", "approximate_year"):
            if req not in cols:
                raise RuntimeError(f"{tbl} missing required column {req}")

        bodies = _extract_check_bodies(row[0][0])
        for body in bodies:
            norm = re.sub(r'["`\[]([A-Za-z_][A-Za-z0-9_]*)["`\]]', r"\1", body)
            idents = set(re.findall(r"[A-Za-z_][A-Za-z0-9_]*", norm))
            if "approximate_year" in idents:
                raise RuntimeError(
                    f"unexpected CHECK constraint touching {tbl}.approximate_year: CHECK({body.strip()})"
                )


def snapshot_years(cur: sqlite3.Cursor) -> dict[str, dict[int, Any]]:
    """Materialize full-table photo_id -> approximate_year maps for both catalogs."""
    return {
        tbl: dict(
            cur.execute(
                f'SELECT photo_id, approximate_year FROM "{tbl}" ORDER BY photo_id'
            ).fetchall()
        )
        for tbl in CATALOG_TABLES
    }


def classify_state(
    before_maps: dict[str, dict[int, Any]],
) -> tuple[list[tuple[int, str, str, str]], list[tuple[int, str, str, str]]]:
    """Validate presence of all 7 armed rows and split into todo vs already_post."""
    todo: list[tuple[int, str, str, str]] = []
    already_post: list[tuple[int, str, str, str]] = []

    for photo_id, exp_pre, ruled_yr, desc in ARMED_CHANGES:
        for tbl in CATALOG_TABLES:
            if photo_id not in before_maps[tbl]:
                raise RuntimeError(f"missing armed row photo_id={photo_id} in {tbl}")

        upc_yr = before_maps["unified_photo_catalog"][photo_id]
        pc_yr = before_maps["photo_catalog"][photo_id]
        upc_str = None if upc_yr is None else str(upc_yr)
        pc_str = None if pc_yr is None else str(pc_yr)

        if upc_str == ruled_yr and pc_str == ruled_yr:
            already_post.append((photo_id, exp_pre, ruled_yr, desc))
        elif upc_str == exp_pre and pc_str == exp_pre:
            todo.append((photo_id, exp_pre, ruled_yr, desc))
        else:
            raise RuntimeError(
                f"unexpected state on photo_id={photo_id}: "
                f"upc={upc_yr!r}, pc={pc_yr!r}, expected pre={exp_pre!r} or post={ruled_yr!r}"
            )

    return todo, already_post


def create_verified_backup(db_path: Path) -> Path:
    """Create a size-verified backup beside the target database."""
    stamp = datetime.now().strftime("%Y%m%d-%H%M%S")
    backup = db_path.with_name(f"{db_path.name}.backup-cw1-{stamp}")
    if backup.exists():
        stamp = datetime.now().strftime("%Y%m%d-%H%M%S-%f")
        backup = db_path.with_name(f"{db_path.name}.backup-cw1-{stamp}")
    src_size = db_path.stat().st_size
    shutil.copy2(str(db_path), str(backup))
    if not backup.exists():
        raise RuntimeError(f"backup file missing after copy: {backup}")
    dst_size = backup.stat().st_size
    if dst_size <= 0 or dst_size != src_size:
        raise RuntimeError(
            f"backup size verification failed: src={src_size}, dst={dst_size} at {backup}"
        )
    return backup


def write_register(register_path: Path, pre_fp: str, post_fp: str) -> None:
    """Write REGISTER.md documenting the 7 applied catalog year corrections."""
    lines = [
        "# Catalog Wrong CW-1 Register",
        "",
        f"- **Ruling Source:** {RULING_SOURCE}",
        "- **Scope:** `approximate_year` on 7 catalog rows across both `unified_photo_catalog` and `photo_catalog` (14 row updates).",
        f"- **Pre-state `catalog_year_fingerprint`:** `{pre_fp}`",
        f"- **Post-state `catalog_year_fingerprint`:** `{post_fp}`",
        "",
        "Note: Photo `1719` carries two profile links (`5040` and `6686`) on a single catalog row, accounting for 8 ruled link corrections across 7 catalog records.",
        "",
        "| `photo_id` | Old Year | New Year | Ruling Source | Description |",
        "|---:|:---:|:---:|---|---|",
    ]
    for photo_id, old_yr, new_yr, desc in ARMED_CHANGES:
        lines.append(
            f"| {photo_id} | {old_yr} | {new_yr} | {RULING_SOURCE} | {desc} |"
        )
    lines.append("")
    register_path.write_text("\n".join(lines), encoding="utf-8", newline="\n")


def apply_changes(
    db_path: Path,
    expected_fp: str,
    register_path: Path,
) -> int:
    if not db_path.is_file():
        print(f"ABORT: database not found: {db_path}")
        return 1

    # Read-only pre-flight for missing rows and idempotency before writing a backup.
    ro_con = sqlite3.connect(f"file:{db_path}?mode=ro", uri=True)
    ro_con.execute("PRAGMA query_only = ON")
    ro_cur = ro_con.cursor()
    try:
        verify_schema_and_checks(ro_cur)
        ro_before = snapshot_years(ro_cur)
        todo, already_post = classify_state(ro_before)
        if not todo and len(already_post) == len(ARMED_CHANGES):
            post_fp = catalog_year_fingerprint(ro_cur)
            print(
                f"ALREADY APPLIED: 0 row updates ({len(already_post)} photos x 2 tables already at ruled years). "
                f"post_fingerprint={post_fp}"
            )
            return 0
    except RuntimeError as exc:
        print(f"ABORT: {exc}")
        return 1
    finally:
        ro_con.close()

    backup_path = create_verified_backup(db_path)
    print(f"BACKUP: {backup_path.name} ({backup_path.stat().st_size} bytes)")

    con = sqlite3.connect(str(db_path))
    con.isolation_level = None
    cur = con.cursor()
    try:
        cur.execute("BEGIN IMMEDIATE")
        verify_schema_and_checks(cur)

        before_maps = snapshot_years(cur)
        actual_fp = catalog_year_fingerprint(cur)
        if actual_fp != expected_fp:
            raise RuntimeError(
                f"fingerprint gate failed: actual={actual_fp}, expected={expected_fp}"
            )

        todo, already_post = classify_state(before_maps)
        if already_post or len(todo) != len(ARMED_CHANGES):
            raise RuntimeError(
                f"expected all {len(ARMED_CHANGES)} armed rows in pre-state, "
                f"found todo={len(todo)}, already_post={len(already_post)}"
            )

        updates_by_table = {tbl: 0 for tbl in CATALOG_TABLES}
        for photo_id, exp_pre, ruled_yr, _desc in todo:
            for tbl in CATALOG_TABLES:
                cur.execute(
                    f'UPDATE "{tbl}" SET approximate_year = ? WHERE photo_id = ? AND approximate_year = ?',
                    (ruled_yr, photo_id, exp_pre),
                )
                if cur.rowcount != 1:
                    raise RuntimeError(
                        f"expected 1 row updated for photo_id={photo_id} in {tbl}, got {cur.rowcount}"
                    )
                updates_by_table[tbl] += cur.rowcount

        total_updates = sum(updates_by_table.values())
        if total_updates != len(ARMED_CHANGES) * len(CATALOG_TABLES):
            raise RuntimeError(
                f"total updates mismatch: {total_updates} != {len(ARMED_CHANGES) * len(CATALOG_TABLES)}"
            )

        # Row-by-row post-state and full-table before/after comparison inside transaction.
        after_maps = snapshot_years(cur)
        armed_map = {pid: (pre_y, post_y) for pid, pre_y, post_y, _ in ARMED_CHANGES}
        for tbl in CATALOG_TABLES:
            before = before_maps[tbl]
            after = after_maps[tbl]
            if set(before.keys()) != set(after.keys()):
                raise RuntimeError(f"row set changed unexpectedly in {tbl}")
            for pid, post_val in after.items():
                if pid in armed_map:
                    _, ruled_yr = armed_map[pid]
                    if post_val != ruled_yr:
                        raise RuntimeError(
                            f"post-state check failed in {tbl} for photo_id={pid}: got {post_val!r}, expected {ruled_yr!r}"
                        )
                elif post_val != before[pid]:
                    raise RuntimeError(
                        f"non-armed row changed in {tbl} for photo_id={pid}: {before[pid]!r} -> {post_val!r}"
                    )

        post_fp = catalog_year_fingerprint(cur)
        cur.execute("COMMIT")

        write_register(register_path, actual_fp, post_fp)
        print(
            f"APPLIED: {total_updates} row updates "
            f"(unified_photo_catalog={updates_by_table['unified_photo_catalog']}, "
            f"photo_catalog={updates_by_table['photo_catalog']}; "
            f"{len(ARMED_CHANGES)} photos x 2 tables). "
            f"backup={backup_path.name} pre_fp={actual_fp} post_fp={post_fp}"
        )
        return 0
    except Exception as exc:
        try:
            cur.execute("ROLLBACK")
        except sqlite3.Error:
            pass
        print(f"ABORT: {exc} (rolled back; DB unchanged)")
        return 1
    finally:
        con.close()


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Apply Catalog Wrong CW-1 year corrections.")
    parser.add_argument("--db", default=str(DEFAULT_DB), help="Path to SQLite database.")
    parser.add_argument(
        "--expected-fingerprint",
        default=ARMED_PRE_FINGERPRINT,
        help="Expected pre-state catalog_year_fingerprint (defaults to armed live audit digest).",
    )
    parser.add_argument(
        "--register",
        default=str(REGISTER_PATH),
        help="Output path for REGISTER.md.",
    )
    args = parser.parse_args(argv)
    return apply_changes(Path(args.db), args.expected_fingerprint, Path(args.register))


if __name__ == "__main__":
    raise SystemExit(main())
