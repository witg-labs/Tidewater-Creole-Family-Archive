#!/usr/bin/env python3
"""Retire and delete verified non-person junk profiles from genealogy_preservation.db.

Schema-discovering, backup-first, single-transaction, and idempotent.
ARMED_IDS is populated directly from the Phase 0 audit run.
"""

from __future__ import annotations

import argparse
import os
import shutil
import sqlite3
import sys
from datetime import datetime
from pathlib import Path

HERE = Path(__file__).resolve().parent
DEFAULT_DB = HERE.parents[1] / "preservation_output" / "genealogy_preservation.db"
EXPECTED_BASELINE_PERSONS = 3846

# Armed directly by the Phase 0 read-only audit run (never hand-edited):
ARMED_IDS: tuple[int, ...] = (298, 2442, 2536, 3006, 3097, 3224, 3286, 3304, 4261, 5602, 6891, 6976)


def resolve_db_path() -> Path:
    env = os.environ.get("JUNK_PROFILE_RETIRE_DB")
    return Path(env) if env else DEFAULT_DB


def parse_target_ids(raw_ids: str | None) -> tuple[int, ...]:
    source = raw_ids if raw_ids is not None else os.environ.get("JUNK_PROFILE_RETIRE_IDS")
    if source is None:
        return ARMED_IDS
    parts = [p.strip() for p in source.split(",") if p.strip()]
    if not parts:
        raise ValueError("no person_ids supplied")
    try:
        return tuple(int(p) for p in parts)
    except ValueError as exc:
        raise ValueError(f"invalid integer in target ids {source!r}: {exc}") from exc


def discover_schema(cur: sqlite3.Cursor) -> dict:
    tables = {
        r[0]
        for r in cur.execute(
            "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'"
        ).fetchall()
    }
    cols_by_table = {
        t: [r[1] for r in cur.execute(f'PRAGMA table_info("{t}")').fetchall()]
        for t in tables
    }

    rel_cols: tuple[str, str] | None = None
    if "relationships" in cols_by_table:
        rcols = cols_by_table["relationships"]
        if "person_a_id" in rcols and "person_b_id" in rcols:
            rel_cols = ("person_a_id", "person_b_id")
        elif "person_id_1" in rcols and "person_id_2" in rcols:
            rel_cols = ("person_id_1", "person_id_2")
        else:
            fks = [
                r[3]
                for r in cur.execute('PRAGMA foreign_key_list("relationships")').fetchall()
                if r[2] == "persons"
            ]
            if len(fks) == 2:
                rel_cols = (fks[0], fks[1])
            else:
                raise RuntimeError(f"cannot discover relationship person columns: {rcols}")

    audit_cols: list[str] = []
    if "audit_flags" in cols_by_table:
        for col in ("person_id", "person_id_secondary"):
            if col in cols_by_table["audit_flags"]:
                audit_cols.append(col)

    fk_person_refs: list[tuple[str, str]] = []
    for t in sorted(tables):
        if t.startswith("fts_"):
            continue
        for fk in cur.execute(f'PRAGMA foreign_key_list("{t}")').fetchall():
            if fk[2] == "persons":
                fk_person_refs.append((t, fk[3]))

    return {
        "tables": tables,
        "cols": cols_by_table,
        "rel_cols": rel_cols,
        "audit_cols": audit_cols,
        "fk_person_refs": fk_person_refs,
    }


def placeholders(n: int) -> str:
    return ",".join("?" for _ in range(n))


def count_remaining_refs(cur: sqlite3.Cursor, schema: dict, target_ids: tuple[int, ...]) -> dict[str, int]:
    ph = placeholders(len(target_ids))
    tables = schema["tables"]
    rem: dict[str, int] = {}

    if "facts" in tables:
        rem["facts"] = cur.execute(
            f"SELECT COUNT(*) FROM facts WHERE person_id IN ({ph})", target_ids
        ).fetchone()[0]
    if "relationships" in tables and schema["rel_cols"]:
        c1, c2 = schema["rel_cols"]
        rem["relationships"] = cur.execute(
            f'SELECT COUNT(*) FROM relationships WHERE "{c1}" IN ({ph}) OR "{c2}" IN ({ph})',
            (*target_ids, *target_ids),
        ).fetchone()[0]
    for tbl in ("person_photos", "person_persona_links", "person_obituaries"):
        if tbl in tables:
            rem[tbl] = cur.execute(
                f'SELECT COUNT(*) FROM "{tbl}" WHERE person_id IN ({ph})', target_ids
            ).fetchone()[0]
    if "audit_flags" in tables and schema["audit_cols"]:
        where = " OR ".join(f'"{c}" IN ({ph})' for c in schema["audit_cols"])
        args = target_ids * len(schema["audit_cols"])
        rem["audit_flags"] = cur.execute(
            f"SELECT COUNT(*) FROM audit_flags WHERE {where}", args
        ).fetchone()[0]

    for tbl, col in schema["fk_person_refs"]:
        key = f"fk:{tbl}.{col}"
        if tbl in ("facts", "relationships", "person_photos", "person_persona_links", "person_obituaries", "audit_flags"):
            continue
        rem[key] = cur.execute(
            f'SELECT COUNT(*) FROM "{tbl}" WHERE "{col}" IN ({ph})', target_ids
        ).fetchone()[0]

    return {k: v for k, v in rem.items() if v > 0}


def create_verified_backup(db: Path) -> Path:
    stamp = datetime.now().strftime("%Y%m%d-%H%M%S")
    backup = db.with_name(f"{db.name}.backup-junk-retire-{stamp}")
    if backup.exists():
        stamp = datetime.now().strftime("%Y%m%d-%H%M%S-%f")
        backup = db.with_name(f"{db.name}.backup-junk-retire-{stamp}")
    src_size = db.stat().st_size
    shutil.copy2(str(db), str(backup))
    if not backup.exists():
        raise RuntimeError(f"backup file missing after copy: {backup}")
    dst_size = backup.stat().st_size
    if dst_size <= 0 or dst_size != src_size:
        raise RuntimeError(
            f"backup size check failed: src={src_size}, backup={dst_size} at {backup}"
        )
    return backup


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Retire/delete armed non-person junk profiles.")
    parser.add_argument("--ids", default=None, help="Optional comma-separated subset of armed IDs.")
    args = parser.parse_args(argv)

    if not ARMED_IDS:
        print("ABORT: ARMED_IDS is empty; run Phase 0 arming before applying.")
        return 1

    try:
        target_ids = parse_target_ids(args.ids)
    except ValueError as exc:
        print(f"ABORT: {exc}")
        return 1

    armed_set = frozenset(ARMED_IDS)
    unarmed = sorted({pid for pid in target_ids if pid not in armed_set})
    if unarmed:
        print(
            f"ABORT: refused unarmed person_id(s) {unarmed} — not in ARMED_IDS {list(ARMED_IDS)}. Nothing written."
        )
        return 1

    db = resolve_db_path()
    if not db.exists():
        print(f"ABORT: database not found at {db}")
        return 1

    con = sqlite3.connect(str(db))
    con.isolation_level = None
    cur = con.cursor()

    try:
        schema = discover_schema(cur)
        if "persons" not in schema["tables"]:
            print("ABORT: persons table missing in target database")
            return 1

        pre_persons = cur.execute("SELECT COUNT(*) FROM persons").fetchone()[0]
        ph = placeholders(len(target_ids))
        present_ids = tuple(
            r[0]
            for r in cur.execute(
                f"SELECT person_id FROM persons WHERE person_id IN ({ph}) ORDER BY person_id",
                target_ids,
            ).fetchall()
        )
        leftover_refs = count_remaining_refs(cur, schema, target_ids)

        if not present_ids and not leftover_refs:
            print(
                f"ALREADY APPLIED: armed={len(target_ids)} present=0 pre_persons={pre_persons} post_persons={pre_persons} (no-op)"
            )
            return 0

        backup_path = create_verified_backup(db)
        print(f"BACKUP: {backup_path} ({backup_path.stat().st_size} bytes)")

        deleted = {
            "citations": 0,
            "fact_quality_flags": 0,
            "facts": 0,
            "relationships": 0,
            "person_photos": 0,
            "person_persona_links": 0,
            "person_obituaries": 0,
            "audit_flags": 0,
            "persons": 0,
        }

        cur.execute("BEGIN IMMEDIATE")
        try:
            tables = schema["tables"]
            if "facts" in tables:
                fact_ids = tuple(
                    r[0]
                    for r in cur.execute(
                        f"SELECT fact_id FROM facts WHERE person_id IN ({ph})",
                        target_ids,
                    ).fetchall()
                )
                if fact_ids:
                    fph = placeholders(len(fact_ids))
                    if "citations" in tables:
                        cur.execute(f"DELETE FROM citations WHERE fact_id IN ({fph})", fact_ids)
                        deleted["citations"] = cur.rowcount
                    if "fact_quality_flags" in tables:
                        cur.execute(
                            f"DELETE FROM fact_quality_flags WHERE fact_id IN ({fph})",
                            fact_ids,
                        )
                        deleted["fact_quality_flags"] = cur.rowcount
                cur.execute(f"DELETE FROM facts WHERE person_id IN ({ph})", target_ids)
                deleted["facts"] = cur.rowcount

            if "relationships" in tables and schema["rel_cols"]:
                c1, c2 = schema["rel_cols"]
                cur.execute(
                    f'DELETE FROM relationships WHERE "{c1}" IN ({ph}) OR "{c2}" IN ({ph})',
                    (*target_ids, *target_ids),
                )
                deleted["relationships"] = cur.rowcount

            for tbl in ("person_photos", "person_persona_links", "person_obituaries"):
                if tbl in tables:
                    cur.execute(f'DELETE FROM "{tbl}" WHERE person_id IN ({ph})', target_ids)
                    deleted[tbl] = cur.rowcount

            if "audit_flags" in tables and schema["audit_cols"]:
                where = " OR ".join(f'"{c}" IN ({ph})' for c in schema["audit_cols"])
                cur.execute(
                    f"DELETE FROM audit_flags WHERE {where}",
                    target_ids * len(schema["audit_cols"]),
                )
                deleted["audit_flags"] = cur.rowcount

            if present_ids:
                pph = placeholders(len(present_ids))
                cur.execute(f"DELETE FROM persons WHERE person_id IN ({pph})", present_ids)
                deleted["persons"] = cur.rowcount

            # Gates inside the transaction
            if deleted["persons"] != len(present_ids):
                raise RuntimeError(
                    f"deleted persons mismatch: deleted={deleted['persons']} present={len(present_ids)}"
                )
            if pre_persons == EXPECTED_BASELINE_PERSONS and target_ids == ARMED_IDS:
                if deleted["persons"] != len(ARMED_IDS):
                    raise RuntimeError(
                        f"armed count gate failed: deleted={deleted['persons']} armed={len(ARMED_IDS)}"
                    )

            post_persons = cur.execute("SELECT COUNT(*) FROM persons").fetchone()[0]
            if post_persons != pre_persons - deleted["persons"]:
                raise RuntimeError(
                    f"post_persons gate failed: pre={pre_persons} deleted={deleted['persons']} post={post_persons}"
                )

            remaining = count_remaining_refs(cur, schema, target_ids)
            if remaining:
                raise RuntimeError(f"dangling references remain after delete: {remaining}")

            cur.execute("COMMIT")
        except Exception as exc:
            cur.execute("ROLLBACK")
            print(f"ABORT: {exc} (rolled back; DB unchanged apart from backup {backup_path})")
            return 1

        print(
            f"APPLIED: armed={len(target_ids)} deleted_persons={deleted['persons']} "
            f"facts={deleted['facts']} citations={deleted['citations']} "
            f"fact_quality_flags={deleted['fact_quality_flags']} "
            f"relationships={deleted['relationships']} person_photos={deleted['person_photos']} "
            f"person_persona_links={deleted['person_persona_links']} "
            f"person_obituaries={deleted['person_obituaries']} "
            f"audit_flags={deleted['audit_flags']} "
            f"pre_persons={pre_persons} post_persons={post_persons}"
        )
        return 0
    finally:
        con.close()


if __name__ == "__main__":
    raise SystemExit(main())
