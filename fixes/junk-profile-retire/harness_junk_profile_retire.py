#!/usr/bin/env python3
"""Branch-only verification harness for apply_junk_profile_retire.py.

Mirrors live unique constraints and NULL shapes, exercises negative control
(refuses an unarmed real profile ID and names it), verifies child-first deletion,
bystander preservation, transaction rollback on gate failure, and idempotency.
"""

from __future__ import annotations

import os
import re
import shutil
import sqlite3
import subprocess
import sys
import tempfile
from pathlib import Path

HERE = Path(__file__).resolve().parent
APPLY_SCRIPT = HERE / "apply_junk_profile_retire.py"

ARMED_SHAPE = [
    # (person_id, name, source_page, birth_info, death_info, facts_n, cits_n, null_ev_cits, plinks_n, flags_n)
    (298, "Letters of Administration", "durhm-b1.htm", "5 Feb 1875", "23 Jun 1933 (aged 58)", 6, 9, 0, 5, 1),
    (2442, "Final Accounting", "CorkPerry.htm", None, None, 5, 6, 0, 5, 0),
    (2536, "Ancestry.com link", "IdentifiedIndians.htm", "unknown", "28 Apr 1920", 6, 9, 0, 5, 1),
    (3006, "Arriving in N.C.", "BassKLorraine.htm", None, None, 5, 6, 1, 5, 0),
    (3097, "Roslyn. Afterward", "BassKLorraine.htm", None, None, 5, 6, 1, 5, 0),
    (3224, "Sueden Dr Beavercreek", "BloomsburyMeeting9May98.htm", None, None, 5, 6, 1, 5, 0),
    (3286, "D.C. Thursday", "BlakeyKatusR.htm", None, None, 5, 6, 1, 5, 0),
    (3304, "Urban Affairs", "BlakeyKatusR.htm", None, None, 5, 6, 1, 5, 0),
    (4261, "REMAINDER OF Folks", "Counceller-Grayreunion2003%20copy.htm", "26 Oct 1885", "13 May 1969 (aged 83)", 7, 10, 3, 6, 0),
    (5602, "WERD in Atlanta", "FaulknerLawrenceDean.htm", "1902", "16 Jan 1974 (aged 71–72)", 7, 10, 3, 6, 0),
    (6891, "Ww Ii", "MuntzLester&Leona.htm", "1903", "1980 (aged 76–77)", 7, 10, 3, 6, 0),
    (6976, "Hon disch", "ParrishWilliamMabins.htm", None, None, 5, 6, 1, 5, 0),
]

LIVE_DDL = [
    """CREATE TABLE sources (
        source_id INTEGER PRIMARY KEY AUTOINCREMENT,
        title TEXT,
        url TEXT,
        dataset TEXT
    )""",
    """CREATE TABLE persons (
        person_id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT UNIQUE,
        source_page TEXT,
        birth_info TEXT,
        death_info TEXT,
        notes TEXT,
        dataset_source TEXT DEFAULT 'lynncjackson',
        first_name TEXT,
        middle_name TEXT,
        maiden_name TEXT,
        married_last_name TEXT,
        evidence_level INTEGER DEFAULT 1,
        suffix TEXT
    )""",
    """CREATE TABLE facts (
        fact_id INTEGER PRIMARY KEY AUTOINCREMENT,
        person_id INTEGER,
        fact_type TEXT NOT NULL,
        date_string TEXT,
        place_string TEXT,
        value_string TEXT,
        place_id INTEGER,
        FOREIGN KEY(person_id) REFERENCES persons(person_id)
    )""",
    """CREATE TABLE fact_quality_flags (
        fact_id INTEGER PRIMARY KEY,
        flag TEXT,
        note TEXT,
        applied_at TEXT
    )""",
    """CREATE TABLE citations (
        citation_id INTEGER PRIMARY KEY AUTOINCREMENT,
        fact_id INTEGER,
        source_id INTEGER,
        evidence_text TEXT,
        FOREIGN KEY(fact_id) REFERENCES facts(fact_id),
        FOREIGN KEY(source_id) REFERENCES sources(source_id)
    )""",
    """CREATE TABLE relationships (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        person_a_id INTEGER,
        person_b_id INTEGER,
        relationship_type TEXT,
        evidence_text TEXT,
        certainty TEXT DEFAULT 'confirmed',
        FOREIGN KEY(person_a_id) REFERENCES persons(person_id),
        FOREIGN KEY(person_b_id) REFERENCES persons(person_id)
    )""",
    """CREATE UNIQUE INDEX idx_unique_canonical_rel
       ON relationships(person_a_id, person_b_id, relationship_type)""",
    """CREATE TABLE person_photos (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        person_id INTEGER,
        photo_id INTEGER,
        confidence_score REAL DEFAULT 1.0,
        is_primary INTEGER NOT NULL DEFAULT 0,
        FOREIGN KEY(person_id) REFERENCES persons(person_id)
    )""",
    """CREATE TABLE person_persona_links (
        link_id INTEGER PRIMARY KEY,
        persona_id INTEGER NOT NULL,
        person_id INTEGER NOT NULL,
        status TEXT NOT NULL,
        rationale TEXT,
        decided_in TEXT,
        decided_at TEXT,
        UNIQUE (persona_id, person_id)
    )""",
    """CREATE TABLE person_obituaries (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        person_id INTEGER,
        obituary_id INTEGER,
        role TEXT DEFAULT 'deceased',
        confidence_score REAL DEFAULT 1.0,
        FOREIGN KEY(person_id) REFERENCES persons(person_id)
    )""",
    """CREATE TABLE audit_flags (
        flag_id INTEGER PRIMARY KEY AUTOINCREMENT,
        category TEXT NOT NULL,
        severity TEXT NOT NULL CHECK(severity IN ('critical','warning','info')),
        person_id INTEGER,
        person_id_secondary INTEGER,
        description TEXT NOT NULL,
        evidence TEXT,
        resolution TEXT,
        resolved_at TEXT,
        auto_resolved INTEGER DEFAULT 0,
        created_at TEXT DEFAULT (datetime('now')),
        FOREIGN KEY(person_id) REFERENCES persons(person_id),
        FOREIGN KEY(person_id_secondary) REFERENCES persons(person_id)
    )""",
    """CREATE TABLE entity_matches (
        match_id INTEGER PRIMARY KEY AUTOINCREMENT,
        person_id_jackson INTEGER,
        person_id_moors INTEGER,
        confidence_score REAL,
        match_status TEXT DEFAULT 'candidate',
        FOREIGN KEY(person_id_jackson) REFERENCES persons(person_id),
        FOREIGN KEY(person_id_moors) REFERENCES persons(person_id)
    )""",
]

CHECKS: list[tuple[str, bool, str]] = []


def check(name: str, cond: bool, detail: str = "") -> None:
    CHECKS.append((name, bool(cond), detail))
    status = "PASS" if cond else "FAIL"
    print(f"{status}: {name}" + (f" ({detail})" if detail else ""), flush=True)


def build_mock_db(db_path: Path) -> None:
    con = sqlite3.connect(str(db_path))
    cur = con.cursor()
    for stmt in LIVE_DDL:
        cur.execute(stmt)

    cur.execute(
        "INSERT INTO sources (source_id, title, url, dataset) VALUES (46, 'Record: durhm-b1.htm', 'durhm-b1.htm', 'lynncjackson')"
    )
    cur.execute(
        "INSERT INTO sources (source_id, title, url, dataset) VALUES (856, '1880 US Federal Census', '4240109.jpg', 'Delaware Federal Census')"
    )

    next_fact_id = 1000
    next_cit_id = 2000
    next_link_id = 3000
    next_flag_id = 4000

    for pid, name, page, birth, death, n_facts, n_cits, n_null_ev, n_plinks, n_flags in ARMED_SHAPE:
        cur.execute(
            """INSERT INTO persons
               (person_id, name, source_page, birth_info, death_info, notes, dataset_source,
                first_name, middle_name, maiden_name, married_last_name, evidence_level, suffix)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL)""",
            (
                pid,
                name,
                page,
                birth,
                death,
                f"Mock note for {name}",
                "mitsawokett_delaware",
                name.split()[0],
                "",
                "",
                name.split()[-1],
                3,
            ),
        )
        person_fact_ids = []
        for idx in range(n_facts):
            fid = next_fact_id
            next_fact_id += 1
            person_fact_ids.append(fid)
            ftype = "Name" if idx == 0 else ("Birth" if idx == 1 else "Census")
            cur.execute(
                "INSERT INTO facts (fact_id, person_id, fact_type, date_string, place_string, value_string, place_id) VALUES (?, ?, ?, ?, NULL, ?, NULL)",
                (fid, pid, ftype, None if idx == 0 else "1880", name if idx == 0 else None),
            )

        for idx in range(n_cits):
            cid = next_cit_id
            next_cit_id += 1
            fid = person_fact_ids[idx % len(person_fact_ids)]
            src = None if (idx == 0 and pid == 2442) else 856  # Live NULL source_id shape
            ev = None if idx < n_null_ev else f"Citation evidence {cid} for {name}"
            cur.execute(
                "INSERT INTO citations (citation_id, fact_id, source_id, evidence_text) VALUES (?, ?, ?, ?)",
                (cid, fid, src, ev),
            )

        for idx in range(n_plinks):
            lid = next_link_id
            next_link_id += 1
            cur.execute(
                """INSERT INTO person_persona_links
                   (link_id, persona_id, person_id, status, rationale, decided_in, decided_at)
                   VALUES (?, ?, ?, 'accepted', 'accepted-by-backfill', 'persona-layer-phase1', '2026-11-30T23:48:16Z')""",
                (lid, lid, pid),
            )

        for _ in range(n_flags):
            fl_id = next_flag_id
            next_flag_id += 1
            cur.execute(
                """INSERT INTO audit_flags
                   (flag_id, category, severity, person_id, person_id_secondary, description, evidence, resolution, resolved_at, auto_resolved)
                   VALUES (?, 'AMBIGUOUS_MATCH', 'warning', ?, NULL, ?, ?, NULL, NULL, 0)""",
                (fl_id, pid, f"Ambiguous match for {name}", f"source: {page}"),
            )

    # Real bystander profiles with live NULL shapes, relationships, photos, obits, and flags
    bystanders = [
        (9001, "Benjamin Durham", "durhm-b1.htm", "1765", "1810", None, None),
        (9002, "Elizabeth Hansor Durham", "durhm-b1.htm", None, "c. 1815", "Real note", None),
        (9003, "Daniel Durham", "durhm-b1.htm", "1792", None, None, "Jr"),
    ]
    for pid, name, page, birth, death, notes, suffix in bystanders:
        cur.execute(
            """INSERT INTO persons
               (person_id, name, source_page, birth_info, death_info, notes, dataset_source,
                first_name, middle_name, maiden_name, married_last_name, evidence_level, suffix)
               VALUES (?, ?, ?, ?, ?, ?, 'lynncjackson', ?, NULL, NULL, 'Durham', 3, ?)""",
            (pid, name, page, birth, death, notes, name.split()[0], suffix),
        )
        fid = next_fact_id
        next_fact_id += 1
        cur.execute(
            "INSERT INTO facts (fact_id, person_id, fact_type, date_string, place_string, value_string, place_id) VALUES (?, ?, 'Name', NULL, NULL, ?, NULL)",
            (fid, pid, name),
        )
        cid = next_cit_id
        next_cit_id += 1
        cur.execute(
            "INSERT INTO citations (citation_id, fact_id, source_id, evidence_text) VALUES (?, ?, NULL, NULL)",
            (cid, fid),
        )
        lid = next_link_id
        next_link_id += 1
        cur.execute(
            "INSERT INTO person_persona_links (link_id, persona_id, person_id, status, rationale, decided_in, decided_at) VALUES (?, ?, ?, 'accepted', NULL, NULL, NULL)",
            (lid, lid, pid),
        )

    cur.execute(
        "INSERT INTO relationships (person_a_id, person_b_id, relationship_type, evidence_text, certainty) VALUES (9001, 9002, 'spouse', NULL, 'confirmed')"
    )
    cur.execute(
        "INSERT INTO relationships (person_a_id, person_b_id, relationship_type, evidence_text, certainty) VALUES (9003, 9001, 'child_of', 'Kent Co. probate', 'confirmed')"
    )
    cur.execute(
        "INSERT INTO person_photos (person_id, photo_id, confidence_score, is_primary) VALUES (9001, 777, 1.0, 1)"
    )
    cur.execute(
        "INSERT INTO person_obituaries (person_id, obituary_id, role, confidence_score) VALUES (9001, 888, 'deceased', 1.0)"
    )
    cur.execute(
        """INSERT INTO audit_flags
           (flag_id, category, severity, person_id, person_id_secondary, description, evidence, resolution, resolved_at, auto_resolved)
           VALUES (9500, 'KINSHIP_CHECK', 'info', 9001, 9002, 'Real bystander flag', NULL, NULL, NULL, 0)"""
    )
    con.commit()
    con.close()


def stage_branch_only_tree(tmp: Path) -> tuple[Path, Path]:
    script_dir = tmp / "fixes" / "junk-profile-retire"
    script_dir.mkdir(parents=True)
    staged_apply = script_dir / "apply_junk_profile_retire.py"
    shutil.copy2(APPLY_SCRIPT, staged_apply)
    db_path = tmp / "preservation_output" / "genealogy_preservation.db"
    db_path.parent.mkdir(parents=True)
    build_mock_db(db_path)
    return staged_apply, db_path


def run_apply(script: Path, db_path: Path, extra_args: list[str] | None = None) -> subprocess.CompletedProcess:
    env = dict(os.environ)
    env["JUNK_PROFILE_RETIRE_DB"] = str(db_path)
    cmd = [sys.executable, str(script)]
    if extra_args:
        cmd.extend(extra_args)
    return subprocess.run(cmd, capture_output=True, text=True, env=env)


def table_counts(db_path: Path) -> dict[str, int]:
    con = sqlite3.connect(str(db_path))
    cur = con.cursor()
    tbls = ("persons", "facts", "citations", "relationships", "person_photos", "person_persona_links", "person_obituaries", "audit_flags")
    out = {t: cur.execute(f"SELECT COUNT(*) FROM {t}").fetchone()[0] for t in tbls}
    con.close()
    return out


def main() -> int:
    CHECKS.clear()
    with tempfile.TemporaryDirectory() as td:
        tmp = Path(td)
        staged_apply, db_path = stage_branch_only_tree(tmp)

        pre_counts = table_counts(db_path)
        check("seeded mock DB baseline counts", pre_counts == {
            "persons": 15,
            "facts": 71,
            "citations": 93,
            "relationships": 2,
            "person_photos": 1,
            "person_persona_links": 66,
            "person_obituaries": 1,
            "audit_flags": 3,
        }, f"got={pre_counts}")

        # Negative control 1: unarmed real profile ID 9001 alone
        neg1 = run_apply(staged_apply, db_path, ["--ids", "9001"])
        check(
            "negative control aborts on unarmed real ID 9001 and names it",
            neg1.returncode != 0 and "9001" in (neg1.stdout + neg1.stderr),
            f"rc={neg1.returncode}, out={neg1.stdout.strip()}",
        )

        # Negative control 2: mixed armed + unarmed ID 298,9001
        neg2 = run_apply(staged_apply, db_path, ["--ids", "298,9001"])
        check(
            "negative control aborts on mixed armed+unarmed ID (298,9001) and names 9001",
            neg2.returncode != 0 and "9001" in (neg2.stdout + neg2.stderr),
            f"rc={neg2.returncode}, out={neg2.stdout.strip()}",
        )

        backups_after_neg = list(db_path.parent.glob("*.backup-junk-retire-*"))
        check("negative control wrote zero backups and left counts unchanged", len(backups_after_neg) == 0 and table_counts(db_path) == pre_counts)

        # Run 1: Apply full armed delete set
        run1 = run_apply(staged_apply, db_path)
        applied_match = re.search(
            r"APPLIED: armed=12 deleted_persons=12 facts=68 citations=90 .* pre_persons=15 post_persons=3",
            run1.stdout,
        )
        backups = list(db_path.parent.glob("*.backup-junk-retire-*"))
        check(
            "apply Run 1 succeeds, verifies backup, and emits APPLIED line",
            run1.returncode == 0 and applied_match is not None and len(backups) == 1 and backups[0].stat().st_size > 0,
            run1.stdout.strip(),
        )

        post_counts = table_counts(db_path)
        check(
            "post-apply counts leave all 3 bystanders and their data intact",
            post_counts == {
                "persons": 3,
                "facts": 3,
                "citations": 3,
                "relationships": 2,
                "person_photos": 1,
                "person_persona_links": 3,
                "person_obituaries": 1,
                "audit_flags": 1,
            },
            f"got={post_counts}",
        )

        # Verify zero remaining references to any retired ID
        con = sqlite3.connect(str(db_path))
        armed_ids = tuple(x[0] for x in ARMED_SHAPE)
        ph = ",".join("?" for _ in armed_ids)
        rem_facts = con.execute(f"SELECT COUNT(*) FROM facts WHERE person_id IN ({ph})", armed_ids).fetchone()[0]
        rem_plinks = con.execute(f"SELECT COUNT(*) FROM person_persona_links WHERE person_id IN ({ph})", armed_ids).fetchone()[0]
        rem_flags = con.execute(f"SELECT COUNT(*) FROM audit_flags WHERE person_id IN ({ph}) OR person_id_secondary IN ({ph})", (*armed_ids, *armed_ids)).fetchone()[0]
        con.close()
        check("zero remaining references to armed IDs", rem_facts == 0 and rem_plinks == 0 and rem_flags == 0)

        # Run 2: Idempotent re-run
        run2 = run_apply(staged_apply, db_path)
        backups_after_run2 = list(db_path.parent.glob("*.backup-junk-retire-*"))
        check(
            "idempotent Run 2 is a clean no-op with zero extra backup",
            run2.returncode == 0 and "ALREADY APPLIED" in run2.stdout and len(backups_after_run2) == 1 and table_counts(db_path) == post_counts,
            run2.stdout.strip(),
        )

        # Partial-absent idempotency check: delete candidate 298 & its children beforehand, then run apply
        db_part = tmp / "preservation_output" / "partial_test.db"
        build_mock_db(db_part)
        con_p = sqlite3.connect(str(db_part))
        con_p.execute("DELETE FROM citations WHERE fact_id IN (SELECT fact_id FROM facts WHERE person_id = 298)")
        con_p.execute("DELETE FROM facts WHERE person_id = 298")
        con_p.execute("DELETE FROM person_persona_links WHERE person_id = 298")
        con_p.execute("DELETE FROM audit_flags WHERE person_id = 298")
        con_p.execute("DELETE FROM persons WHERE person_id = 298")
        con_p.commit()
        con_p.close()
        part_res = run_apply(staged_apply, db_part)
        check(
            "already-absent candidate 298 is a clean no-op when remaining 11 run",
            part_res.returncode == 0
            and "deleted_persons=11" in part_res.stdout
            and table_counts(db_part) == post_counts,
            part_res.stdout.strip(),
        )

        # Rollback gate check: seed another mock DB where entity_matches references 298 -> must ABORT and ROLLBACK cleanly
        db_rb = tmp / "preservation_output" / "rollback_test.db"
        build_mock_db(db_rb)
        con_rb = sqlite3.connect(str(db_rb))
        con_rb.execute("INSERT INTO entity_matches (person_id_jackson, person_id_moors, confidence_score) VALUES (298, 9001, 0.9)")
        con_rb.commit()
        con_rb.close()
        pre_rb = table_counts(db_rb)
        rb_res = run_apply(staged_apply, db_rb)
        check(
            "transaction rollback gate aborts cleanly when FK child entity_matches still references 298",
            rb_res.returncode != 0 and "rolled back" in rb_res.stdout and table_counts(db_rb) == pre_rb,
            rb_res.stdout.strip(),
        )

    failed = [c for c in CHECKS if not c[1]]
    print(f"\nHARNESS JUNK PROFILE RETIRE: {len(CHECKS) - len(failed)}/{len(CHECKS)} checks passed")
    return 0 if not failed else 1


if __name__ == "__main__":
    raise SystemExit(main())
