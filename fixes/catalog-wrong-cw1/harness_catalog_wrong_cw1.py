#!/usr/bin/env python3
"""Branch-only verification harness for catalog-wrong-cw1 (never named test_*.py).

Builds a pristine branch-only tree, constructs a full-scale synthetic SQLite DB
with the live tables' real UNIQUE, NOT NULL, FK, and CHECK constraints
(including unified_photo_catalog.category CHECK), obtains the mock DB's pre-state
fingerprint by running the pristine audit script, runs apply twice (verifying
14 row updates on run 1 and 0 changes / ALREADY APPLIED on run 2), verifies
REGISTER.md and untouched rows/links, and exercises negative controls (missing
armed row named in abort, fingerprint mismatch, drifted year, unexpected CHECK).
"""

from __future__ import annotations

import hashlib
import re
import shutil
import sqlite3
import subprocess
import sys
import tempfile
from pathlib import Path

HERE = Path(__file__).resolve().parent
PACKAGE_FILES = (
    "audit_catalog_wrong_cw1.py",
    "apply_catalog_wrong_cw1.py",
)

if str(HERE) not in sys.path:
    sys.path.insert(0, str(HERE))

from audit_catalog_wrong_cw1 import ARMED_CHANGES, catalog_year_fingerprint  # noqa: E402

MOCK_SCHEMA = """
CREATE TABLE persons (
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
);
CREATE TABLE relationships (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    person_a_id INTEGER,
    person_b_id INTEGER,
    relationship_type TEXT,
    evidence_text TEXT,
    certainty TEXT DEFAULT 'confirmed',
    UNIQUE(person_a_id, person_b_id, relationship_type)
);
CREATE TABLE person_persona_links (
    link_id INTEGER PRIMARY KEY,
    persona_id INTEGER NOT NULL,
    person_id INTEGER NOT NULL,
    status TEXT NOT NULL,
    rationale TEXT,
    decided_in TEXT,
    decided_at TEXT,
    UNIQUE(persona_id, person_id)
);
CREATE TABLE unified_photo_catalog (
    photo_id INTEGER PRIMARY KEY AUTOINCREMENT,
    category TEXT CHECK(category IN ('people', 'documents', 'family_trees', 'tombstones')),
    normalized_filename TEXT NOT NULL,
    original_filename TEXT NOT NULL,
    local_image_path TEXT NOT NULL,
    sha256_hash TEXT NOT NULL,
    file_size_bytes INTEGER,
    mime_type TEXT,
    subject_names TEXT,
    surname TEXT,
    given_names TEXT,
    approximate_year TEXT,
    document_type TEXT,
    dataset_source TEXT,
    source_url TEXT,
    duplicate_cluster_id TEXT,
    is_primary_copy INTEGER DEFAULT 1,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    canonical_photo_id INTEGER,
    dedup_type TEXT DEFAULT 'canonical',
    asset_type TEXT,
    subtype TEXT,
    confidence_score REAL DEFAULT 1.0,
    contains_face INTEGER DEFAULT 0,
    face_context TEXT DEFAULT 'none',
    routing_target TEXT,
    transcription TEXT,
    dates_mentioned TEXT,
    flag_for_human_review INTEGER DEFAULT 0,
    primary_person_id INTEGER REFERENCES persons(person_id),
    primary_person_name TEXT
);
CREATE TABLE photo_catalog (
    photo_id INTEGER PRIMARY KEY,
    title_or_caption TEXT,
    subject_names TEXT,
    maiden_name TEXT,
    married_surname TEXT,
    location TEXT,
    approximate_year TEXT,
    local_image_path TEXT,
    source_url TEXT,
    dataset_source TEXT,
    media_type TEXT,
    transcript TEXT,
    document_type TEXT,
    extracted_entities TEXT,
    transcription_confidence REAL,
    asset_type TEXT,
    subtype TEXT,
    confidence_score REAL DEFAULT 1.0,
    contains_face INTEGER DEFAULT 0,
    face_context TEXT DEFAULT 'none',
    routing_target TEXT,
    dates_mentioned TEXT,
    flag_for_human_review INTEGER DEFAULT 0,
    primary_person_id INTEGER REFERENCES persons(person_id),
    primary_person_name TEXT
);
CREATE TABLE person_photos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    person_id INTEGER,
    photo_id INTEGER,
    confidence_score REAL DEFAULT 1.0,
    is_primary INTEGER NOT NULL DEFAULT 0,
    FOREIGN KEY(person_id) REFERENCES persons(person_id),
    FOREIGN KEY(photo_id) REFERENCES photo_catalog(photo_id)
);
"""


def assemble_pristine(root: Path) -> tuple[Path, Path]:
    """Copy only branch-delivered scripts into a clean temporary tree."""
    pkg_dst = root / "fixes" / "catalog-wrong-cw1"
    pkg_dst.mkdir(parents=True, exist_ok=True)
    for fname in PACKAGE_FILES:
        shutil.copy2(HERE / fname, pkg_dst / fname)
    return pkg_dst / "audit_catalog_wrong_cw1.py", pkg_dst / "apply_catalog_wrong_cw1.py"


def build_mock_db(db_path: Path, unexpected_year_check: bool = False) -> dict[int, str | None]:
    """Build a 2867-row mock database matching live constraints and armed pre-state."""
    if db_path.exists():
        db_path.unlink()
    schema = MOCK_SCHEMA
    if unexpected_year_check:
        schema = schema.replace(
            "approximate_year TEXT,",
            "approximate_year TEXT CHECK(approximate_year != '9999'),",
            1,
        )

    con = sqlite3.connect(str(db_path))
    con.executescript(schema)
    cur = con.cursor()

    cur.executemany(
        "INSERT INTO persons (person_id, name) VALUES (?, ?)",
        [(pid, f"Mock Person {pid}") for pid in (5040, 6686, 9001, 9002)],
    )

    armed_by_id = {pid: (pre_y, "people" if pid in (241, 688, 1459, 1679) else "documents") for pid, pre_y, _, _ in ARMED_CHANGES}
    armed_ids = sorted(armed_by_id)
    filler_ids = [i for i in range(1, 3000) if i not in armed_by_id][: 2867 - len(armed_ids)]
    all_ids = sorted(armed_ids + filler_ids)
    assert len(all_ids) == 2867

    expected_years: dict[int, str | None] = {}
    upc_rows = []
    pc_rows = []
    null_remaining = 142
    for idx, pid in enumerate(all_ids):
        if pid in armed_by_id:
            yr, cat = armed_by_id[pid]
        else:
            cat = "people" if idx % 2 == 0 else "documents"
            if null_remaining > 0:
                yr = None
                null_remaining -= 1
            else:
                yr = str(1880 + (pid % 90))
        expected_years[pid] = yr
        upc_rows.append((pid, cat, f"norm_{pid}.jpg", f"orig_{pid}.jpg", f"assets/{pid}.jpg", f"hash_{pid}", yr))
        pc_rows.append((pid, f"Title {pid}", yr))

    cur.executemany(
        "INSERT INTO unified_photo_catalog (photo_id, category, normalized_filename, original_filename, local_image_path, sha256_hash, approximate_year) "
        "VALUES (?, ?, ?, ?, ?, ?, ?)",
        upc_rows,
    )
    cur.executemany(
        "INSERT INTO photo_catalog (photo_id, title_or_caption, approximate_year) VALUES (?, ?, ?)",
        pc_rows,
    )
    cur.executemany(
        "INSERT INTO person_photos (person_id, photo_id, is_primary) VALUES (?, ?, ?)",
        [(5040, 1719, 0), (6686, 1719, 0), (9001, 241, 1), (9002, 3166, 0)],
    )

    con.commit()
    con.close()
    return expected_years


def run_once() -> int:
    checks: list[tuple[str, bool, str]] = []

    def check(name: str, ok: bool, detail: str = "") -> None:
        checks.append((name, bool(ok), detail))
        print(f"{'PASS' if ok else 'FAIL'} {name}" + (f" — {detail}" if detail else ""))

    with tempfile.TemporaryDirectory(prefix="harness_cw1_") as tmp:
        tmp_path = Path(tmp)
        pristine_root = tmp_path / "pristine"
        audit_py, apply_py = assemble_pristine(pristine_root)

        mock_db = tmp_path / "mock.db"
        expected_years = build_mock_db(mock_db)

        # 1. Run pristine audit to verify pre-state and obtain mock fingerprint.
        r_audit = subprocess.run(
            [sys.executable, str(audit_py), "--db", str(mock_db)],
            cwd=str(pristine_root),
            capture_output=True,
            text=True,
        )
        m_fp = re.search(r"Pre-state catalog_year_fingerprint:\s*([0-9a-f]{64})", r_audit.stdout)
        check("audit exits 0 on mock DB", r_audit.returncode == 0 and m_fp is not None, r_audit.stdout.strip().splitlines()[-1] if r_audit.stdout else r_audit.stderr)
        assert m_fp is not None
        mock_pre_fp = m_fp.group(1)

        # 2. First apply run against mock DB.
        r1 = subprocess.run(
            [sys.executable, str(apply_py), "--db", str(mock_db), "--expected-fingerprint", mock_pre_fp],
            cwd=str(pristine_root),
            capture_output=True,
            text=True,
        )
        last1 = r1.stdout.strip().splitlines()[-1] if r1.stdout.strip() else r1.stderr
        check(
            "apply run 1 exits 0 and reports 14 row updates (7 photos x 2 tables)",
            r1.returncode == 0 and "APPLIED: 14 row updates" in r1.stdout and "7 photos x 2 tables" in r1.stdout,
            last1,
        )
        backups = list(tmp_path.glob("mock.db.backup-cw1-*"))
        check("backup file created beside mock DB", len(backups) == 1, str([b.name for b in backups]))

        # Verify post-state across ALL 2867 rows in both tables + person_photos intact.
        con = sqlite3.connect(f"file:{mock_db}?mode=ro", uri=True)
        cur = con.cursor()
        armed_new = {pid: new_y for pid, _, new_y, _ in ARMED_CHANGES}
        upc_post = dict(cur.execute("SELECT photo_id, approximate_year FROM unified_photo_catalog ORDER BY photo_id").fetchall())
        pc_post = dict(cur.execute("SELECT photo_id, approximate_year FROM photo_catalog ORDER BY photo_id").fetchall())
        expected_post = {pid: armed_new.get(pid, yr) for pid, yr in expected_years.items()}
        check("all 7 ruled years updated and all 2860 other rows unchanged in upc", upc_post == expected_post)
        check("all 7 ruled years updated and all 2860 other rows unchanged in pc", pc_post == expected_post)
        pp_rows = cur.execute("SELECT person_id, photo_id, is_primary FROM person_photos ORDER BY id").fetchall()
        check("person_photos links untouched (4 links intact)", pp_rows == [(5040, 1719, 0), (6686, 1719, 0), (9001, 241, 1), (9002, 3166, 0)])
        post_fp = catalog_year_fingerprint(cur)
        con.close()

        # Verify REGISTER.md in pristine tree.
        reg_path = apply_py.parent / "REGISTER.md"
        reg_text = reg_path.read_text(encoding="utf-8") if reg_path.is_file() else ""
        reg_ok = reg_path.is_file() and "Packet CW-1, Jequan, 2026-12-08" in reg_text and all(
            f"| {pid} | {old_y} | {new_y} |" in reg_text for pid, old_y, new_y, _ in ARMED_CHANGES
        )
        check("REGISTER.md written with all 7 photo_ids, old/new years, and ruling source", reg_ok)
        reg_hash = hashlib.sha256(reg_text.encode("utf-8")).hexdigest()

        # 3. Second apply run (idempotency check): 0 rows changed, ALREADY APPLIED.
        r2 = subprocess.run(
            [sys.executable, str(apply_py), "--db", str(mock_db), "--expected-fingerprint", mock_pre_fp],
            cwd=str(pristine_root),
            capture_output=True,
            text=True,
        )
        last2 = r2.stdout.strip().splitlines()[-1] if r2.stdout.strip() else r2.stderr
        check(
            "apply run 2 (idempotent) exits 0, reports ALREADY APPLIED and 0 row updates",
            r2.returncode == 0 and "ALREADY APPLIED: 0 row updates" in r2.stdout,
            last2,
        )
        con = sqlite3.connect(f"file:{mock_db}?mode=ro", uri=True)
        fp_after_r2 = catalog_year_fingerprint(con.cursor())
        con.close()
        check("second run changed 0 rows (fingerprint identical)", fp_after_r2 == post_fp)
        check("second run left REGISTER.md untouched", hashlib.sha256(reg_path.read_bytes()).hexdigest() == reg_hash)

        # 4. Negative control 1: remove one armed row (1719) from mock DB -> must abort and NAME 1719.
        neg1_db = tmp_path / "neg_missing.db"
        build_mock_db(neg1_db)
        c_neg = sqlite3.connect(str(neg1_db))
        c_neg.execute("DELETE FROM unified_photo_catalog WHERE photo_id = 1719")
        c_neg.commit()
        neg1_pre_fp = catalog_year_fingerprint(c_neg.cursor())
        c_neg.close()

        rn1 = subprocess.run(
            [sys.executable, str(apply_py), "--db", str(neg1_db), "--expected-fingerprint", neg1_pre_fp],
            cwd=str(pristine_root),
            capture_output=True,
            text=True,
        )
        c_neg = sqlite3.connect(f"file:{neg1_db}?mode=ro", uri=True)
        neg1_post_fp = catalog_year_fingerprint(c_neg.cursor())
        c_neg.close()
        check(
            "negative control (missing armed row 1719 in upc) aborts naming 1719 and writes nothing",
            rn1.returncode != 0 and "ABORT" in rn1.stdout and "1719" in rn1.stdout and neg1_pre_fp == neg1_post_fp,
            rn1.stdout.strip(),
        )

        # 5. Negative control 2: wrong fingerprint -> must abort at gate and write nothing.
        neg2_db = tmp_path / "neg_fp.db"
        build_mock_db(neg2_db)
        c_neg2 = sqlite3.connect(f"file:{neg2_db}?mode=ro", uri=True)
        neg2_pre_fp = catalog_year_fingerprint(c_neg2.cursor())
        c_neg2.close()
        rn2 = subprocess.run(
            [sys.executable, str(apply_py), "--db", str(neg2_db), "--expected-fingerprint", "0" * 64],
            cwd=str(pristine_root),
            capture_output=True,
            text=True,
        )
        c_neg2 = sqlite3.connect(f"file:{neg2_db}?mode=ro", uri=True)
        neg2_post_fp = catalog_year_fingerprint(c_neg2.cursor())
        c_neg2.close()
        check(
            "negative control (fingerprint mismatch) aborts at gate and writes nothing",
            rn2.returncode != 0 and "ABORT" in rn2.stdout and "fingerprint gate failed" in rn2.stdout and neg2_pre_fp == neg2_post_fp,
            rn2.stdout.strip(),
        )

        # 6. Negative control 3: drifted pre-year on photo 241 -> must abort naming 241 and write nothing.
        neg3_db = tmp_path / "neg_drift.db"
        build_mock_db(neg3_db)
        c_neg3 = sqlite3.connect(str(neg3_db))
        c_neg3.execute("UPDATE photo_catalog SET approximate_year = '1999' WHERE photo_id = 241")
        c_neg3.commit()
        neg3_pre_fp = catalog_year_fingerprint(c_neg3.cursor())
        c_neg3.close()
        rn3 = subprocess.run(
            [sys.executable, str(apply_py), "--db", str(neg3_db), "--expected-fingerprint", neg3_pre_fp],
            cwd=str(pristine_root),
            capture_output=True,
            text=True,
        )
        c_neg3 = sqlite3.connect(f"file:{neg3_db}?mode=ro", uri=True)
        neg3_post_fp = catalog_year_fingerprint(c_neg3.cursor())
        c_neg3.close()
        check(
            "negative control (drifted year on 241) aborts naming 241 and writes nothing",
            rn3.returncode != 0 and "ABORT" in rn3.stdout and "241" in rn3.stdout and neg3_pre_fp == neg3_post_fp,
            rn3.stdout.strip(),
        )

        # 7. Negative control 4: unexpected CHECK on approximate_year -> must abort and write nothing.
        neg4_db = tmp_path / "neg_check.db"
        build_mock_db(neg4_db, unexpected_year_check=True)
        c_neg4 = sqlite3.connect(f"file:{neg4_db}?mode=ro", uri=True)
        neg4_pre_fp = catalog_year_fingerprint(c_neg4.cursor())
        c_neg4.close()
        rn4 = subprocess.run(
            [sys.executable, str(apply_py), "--db", str(neg4_db), "--expected-fingerprint", neg4_pre_fp],
            cwd=str(pristine_root),
            capture_output=True,
            text=True,
        )
        c_neg4 = sqlite3.connect(f"file:{neg4_db}?mode=ro", uri=True)
        neg4_post_fp = catalog_year_fingerprint(c_neg4.cursor())
        c_neg4.close()
        check(
            "negative control (unexpected CHECK on approximate_year) aborts and writes nothing",
            rn4.returncode != 0 and "ABORT" in rn4.stdout and "CHECK" in rn4.stdout and neg4_pre_fp == neg4_post_fp,
            rn4.stdout.strip(),
        )

    passed = sum(1 for _, ok, _ in checks if ok)
    print(f"HARNESS COMPLETE: {passed}/{len(checks)} checks passed")
    return 0 if passed == len(checks) else 1


if __name__ == "__main__":
    raise SystemExit(run_once())
