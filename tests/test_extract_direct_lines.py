"""
Tests for the Direct-Line Extraction Engine (pipeline/extract/extract_direct_lines.py).

Covers AC-1 through AC-9 using ephemeral throwaway SQLite databases in
TemporaryDirectory with synthetic TEST_ person fixtures.
"""

import hashlib
import json
from pathlib import Path
import shutil
import sqlite3
import subprocess
import sys
import tempfile
import unittest

from pipeline.extract.extract_direct_lines import (
    SeedValidationError,
    UnhandledTablesError,
    find_left_behind_persons,
    main as cli_main,
    run_extraction,
)


def sha256_file(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as f:
        while chunk := f.read(65536):
            h.update(chunk)
    return h.hexdigest()


def create_base_schema(conn: sqlite3.Connection) -> None:
    """Create fixture schema matching tests/test_gedcomx.py and pipeline/enrich/."""
    cur = conn.cursor()
    cur.execute(
        """
        CREATE TABLE persons (
            person_id INTEGER PRIMARY KEY,
            name TEXT NOT NULL,
            source_page TEXT,
            birth_info TEXT,
            death_info TEXT,
            notes TEXT,
            first_name TEXT,
            evidence_level INTEGER DEFAULT 1
        )
        """
    )
    cur.execute(
        """
        CREATE TABLE sources (
            source_id INTEGER PRIMARY KEY,
            title TEXT,
            url TEXT,
            dataset TEXT
        )
        """
    )
    cur.execute(
        """
        CREATE TABLE facts (
            fact_id INTEGER PRIMARY KEY,
            person_id INTEGER,
            fact_type TEXT NOT NULL,
            date_string TEXT,
            place_string TEXT,
            value_string TEXT
        )
        """
    )
    cur.execute(
        """
        CREATE TABLE citations (
            citation_id INTEGER PRIMARY KEY AUTOINCREMENT,
            fact_id INTEGER,
            source_id INTEGER,
            evidence_text TEXT
        )
        """
    )
    cur.execute(
        """
        CREATE TABLE relationships (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            person_a_id INTEGER,
            person_b_id INTEGER,
            relationship_type TEXT,
            evidence_text TEXT
        )
        """
    )
    conn.commit()


def write_seeds(path: Path, root_id: int, lines: list[dict]) -> Path:
    payload = {"root_person_id": root_id, "lines": lines}
    path.write_text(json.dumps(payload, indent=2), encoding="utf-8")
    return path


class TestDirectLineExtraction(unittest.TestCase):
    def test_ac1_ac2_ac4_offspring_siblings_isolated_and_spouses(self):
        """
        AC-1: Ancestor A has child B (direct line to root R) and child C, and C has child D -> A, B, C, D included.
        AC-2: Community person E linked by sibling_of only, and F unlinked -> excluded and listed in excluded summary.
        AC-4: B's spouse S included as spouse; S's parent P excluded.
        Also tests dynamic column copying on persons and disconnected line seed reporting.
        """
        with tempfile.TemporaryDirectory() as tmpdir:
            tmp = Path(tmpdir)
            src_db = tmp / "source.db"
            out_db = tmp / "archive2.db"
            seeds_json = tmp / "seeds.json"

            conn = sqlite3.connect(str(src_db))
            create_base_schema(conn)
            persons = [
                (1, "TEST_Root_R", "p1.htm", "1950", "", "root notes", "TEST", 3),
                (2, "TEST_Child_B", "p2.htm", "1920", "1990", "parent notes", "TEST", 3),
                (3, "TEST_Ancestor_A", "p3.htm", "1890", "1960", "ancestor notes", "TEST", 3),
                (4, "TEST_Child_C", "p4.htm", "1922", "1985", "aunt notes", "TEST", 2),
                (5, "TEST_Grandchild_D", "p5.htm", "1948", "", "cousin notes", "TEST", 2),
                (6, "TEST_Sibling_E", "p6.htm", "1892", "1950", "sibling only", "TEST", 1),
                (7, "TEST_Isolated_F", "p7.htm", "1880", "1940", "isolated", "TEST", 1),
                (8, "TEST_Spouse_S", "p8.htm", "1921", "1995", "spouse of B", "TEST", 2),
                (9, "TEST_Spouse_Parent_P", "p9.htm", "1895", "1970", "in-law parent", "TEST", 1),
                (10, "TEST_Disconnected_Seed_Z", "p10.htm", "1870", "1930", "other line", "TEST", 2),
            ]
            conn.executemany(
                "INSERT INTO persons VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
                persons,
            )
            rels = [
                (1, 2, "child_of", "Birth record links R to B"),
                (3, 2, "parent_of", "Census links A as parent of B"),
                (4, 3, "child_of", "Census links C as child of A"),
                (5, 4, "child_of", "Record links D as child of C"),
                (6, 3, "sibling_of", "Sibling link only"),
                (2, 8, "spouse_of", "Marriage record B and S"),
                (8, 9, "child_of", "Birth record S child of P"),
            ]
            conn.executemany(
                "INSERT INTO relationships (person_a_id, person_b_id, relationship_type, evidence_text) VALUES (?, ?, ?, ?)",
                rels,
            )
            conn.commit()
            conn.close()

            write_seeds(
                seeds_json,
                root_id=1,
                lines=[
                    {"line_name": "TEST_Line_Alpha", "seed_ancestor_ids": [3]},
                    {"line_name": "TEST_Line_Beta", "seed_ancestor_ids": [10]},
                ],
            )

            report = run_extraction(src_db, seeds_json, out_db)

            out_conn = sqlite3.connect(str(out_db))
            out_rows = out_conn.execute(
                "SELECT person_id, name, notes FROM persons ORDER BY person_id ASC"
            ).fetchall()
            out_rels = out_conn.execute(
                "SELECT person_a_id, person_b_id, relationship_type FROM relationships ORDER BY id ASC"
            ).fetchall()
            out_conn.close()

            included_ids = [r[0] for r in out_rows]
            self.assertEqual(included_ids, [1, 2, 3, 4, 5, 8, 10])
            self.assertEqual(out_rows[2][2], "ancestor notes")

            # AC-2: E (6), F (7), and P (9) absent from output, present by id in excluded summary
            self.assertNotIn(6, included_ids)
            self.assertNotIn(7, included_ids)
            self.assertNotIn(9, included_ids)
            self.assertEqual(report["excluded_summary"]["count"], 3)
            self.assertEqual(report["excluded_summary"]["person_ids"], [6, 7, 9])
            self.assertIn(6, report["excluded_person_ids"])
            self.assertIn(7, report["excluded_person_ids"])

            # AC-4: S (8) is spouse, P (9) is excluded; both one-endpoint edges (6->3 sibling_of, 8->9 child_of) reported dropped
            self.assertEqual(report["person_classifications"]["8"]["primary"], "spouse")
            self.assertEqual(report["person_classifications"]["10"]["primary"], "direct_ancestor")
            self.assertEqual(report["counts"]["relationships_dropped_one_endpoint"], 2)
            self.assertEqual(len(report["dropped_edges"]), 2)
            self.assertEqual(
                [edge["excluded_endpoint_id"] for edge in report["dropped_edges"]],
                [6, 9],
            )
            self.assertEqual(len(out_rels), 5)

            # Disconnected line seed is included in output AND reported in disconnected_line_seeds
            self.assertEqual(
                report["disconnected_line_seeds"],
                [{"line_name": "TEST_Line_Beta", "person_id": 10, "person_name": "TEST_Disconnected_Seed_Z"}],
            )
            beta_line = next(line for line in report["lines"] if line["line_name"] == "TEST_Line_Beta")
            self.assertEqual(beta_line["included_count"], 1)
            self.assertEqual(beta_line["included_person_ids"], [10])
            self.assertEqual(report["left_behind"], [])

    def test_ac3_double_descent_endogamy(self):
        """AC-3: D descending from both A and A2 appears once with both descent paths reported."""
        with tempfile.TemporaryDirectory() as tmpdir:
            tmp = Path(tmpdir)
            src_db = tmp / "source.db"
            out_db = tmp / "archive2.db"
            seeds_json = tmp / "seeds.json"

            conn = sqlite3.connect(str(src_db))
            create_base_schema(conn)
            for pid, pname in [
                (10, "TEST_Root"),
                (11, "TEST_Parent_1"),
                (12, "TEST_Parent_2"),
                (20, "TEST_Seed_A"),
                (21, "TEST_Seed_A2"),
                (30, "TEST_Branch_1"),
                (31, "TEST_Branch_2"),
                (40, "TEST_DoubleDesc_D"),
            ]:
                conn.execute("INSERT INTO persons (person_id, name) VALUES (?, ?)", (pid, pname))

            edges = [
                (10, 11, "child_of", "ev"),
                (10, 12, "child_of", "ev"),
                (11, 20, "child_of", "ev"),
                (12, 21, "child_of", "ev"),
                (20, 30, "parent_of", "ev"),
                (21, 31, "parent_of", "ev"),
                (40, 30, "child_of", "ev"),
                (40, 31, "child_of", "ev"),
            ]
            conn.executemany(
                "INSERT INTO relationships (person_a_id, person_b_id, relationship_type, evidence_text) VALUES (?, ?, ?, ?)",
                edges,
            )
            conn.commit()
            conn.close()

            write_seeds(
                seeds_json,
                root_id=10,
                lines=[
                    {"line_name": "TEST_Line_1", "seed_ancestor_ids": [20]},
                    {"line_name": "TEST_Line_2", "seed_ancestor_ids": [21]},
                ],
            )

            report = run_extraction(src_db, seeds_json, out_db)

            out_conn = sqlite3.connect(str(out_db))
            d_count = out_conn.execute(
                "SELECT COUNT(*) FROM persons WHERE person_id = 40"
            ).fetchone()[0]
            out_conn.close()

            self.assertEqual(d_count, 1)
            self.assertIn("40", report["double_descent"])
            paths = report["double_descent"]["40"]
            self.assertEqual(len(paths), 2)
            self.assertIn([20, 30, 40], paths)
            self.assertIn([21, 31, 40], paths)
            self.assertEqual(report["left_behind"], [])

    def test_ac5_cycle_terminates_and_reports_cycle(self):
        """AC-5: child_of cycle (X child_of Y, Y child_of X) terminates, includes both, and lists cycle."""
        with tempfile.TemporaryDirectory() as tmpdir:
            tmp = Path(tmpdir)
            src_db = tmp / "source.db"
            out_db = tmp / "archive2.db"
            seeds_json = tmp / "seeds.json"

            conn = sqlite3.connect(str(src_db))
            create_base_schema(conn)
            for pid, pname in [(1, "TEST_Root"), (2, "TEST_Cycle_X"), (3, "TEST_Cycle_Y")]:
                conn.execute("INSERT INTO persons (person_id, name) VALUES (?, ?)", (pid, pname))

            conn.executemany(
                "INSERT INTO relationships (person_a_id, person_b_id, relationship_type, evidence_text) VALUES (?, ?, ?, ?)",
                [
                    (1, 2, "child_of", "ev"),
                    (2, 3, "child_of", "ev"),
                    (3, 2, "child_of", "ev"),
                ],
            )
            conn.commit()
            conn.close()

            write_seeds(
                seeds_json,
                root_id=1,
                lines=[{"line_name": "TEST_Cycle_Line", "seed_ancestor_ids": [2]}],
            )

            report = run_extraction(src_db, seeds_json, out_db)

            out_conn = sqlite3.connect(str(out_db))
            ids = [r[0] for r in out_conn.execute("SELECT person_id FROM persons ORDER BY person_id").fetchall()]
            out_conn.close()

            self.assertEqual(ids, [1, 2, 3])
            self.assertIn([2, 3, 2], report["cycles"])
            self.assertEqual(report["left_behind"], [])

    def test_ac6_facts_null_source_citations_extra_tables_and_unhandled_negative_control(self):
        """
        AC-6 positive: facts, citations (with source_id NULL), extra person_id table,
        whitelisted global table (sources), and unknown relationship_type reporting.
        AC-6 negative control: non-whitelisted table with no person column exits non-zero
        and names the table under unhandled_tables.
        """
        with tempfile.TemporaryDirectory() as tmpdir:
            tmp = Path(tmpdir)
            src_db = tmp / "source_ok.db"
            out_db = tmp / "archive2_ok.db"
            seeds_json = tmp / "seeds.json"

            conn = sqlite3.connect(str(src_db))
            create_base_schema(conn)
            conn.execute(
                """
                CREATE TABLE person_extra_tags (
                    tag_id INTEGER PRIMARY KEY,
                    person_id INTEGER NOT NULL,
                    tag TEXT NOT NULL
                )
                """
            )
            conn.execute("INSERT INTO persons (person_id, name) VALUES (1, 'TEST_Root')")
            conn.execute("INSERT INTO persons (person_id, name) VALUES (2, 'TEST_Parent')")
            conn.execute("INSERT INTO persons (person_id, name) VALUES (3, 'TEST_Outsider')")
            conn.execute(
                "INSERT INTO sources (source_id, title, url, dataset) VALUES (10, 'TEST Source', 'http://example.invalid', 'test')"
            )
            conn.execute(
                "INSERT INTO facts (fact_id, person_id, fact_type, date_string, place_string, value_string) VALUES (100, 1, 'Birth', '1950', 'TEST Place', NULL)"
            )
            conn.execute(
                "INSERT INTO facts (fact_id, person_id, fact_type, date_string, place_string, value_string) VALUES (101, 3, 'Birth', '1940', 'Other Place', NULL)"
            )
            # Citation with source_id IS NULL for included person's fact
            conn.execute(
                "INSERT INTO citations (citation_id, fact_id, source_id, evidence_text) VALUES (200, 100, NULL, 'Unlinked source citation')"
            )
            conn.execute(
                "INSERT INTO citations (citation_id, fact_id, source_id, evidence_text) VALUES (201, 100, 10, 'Linked citation')"
            )
            conn.execute(
                "INSERT INTO citations (citation_id, fact_id, source_id, evidence_text) VALUES (202, 101, 10, 'Outsider citation')"
            )
            conn.execute("INSERT INTO person_extra_tags VALUES (1, 1, 'included_tag')")
            conn.execute("INSERT INTO person_extra_tags VALUES (2, 3, 'excluded_tag')")
            conn.execute(
                "INSERT INTO relationships (person_a_id, person_b_id, relationship_type, evidence_text) VALUES (1, 2, 'child_of', 'ev')"
            )
            conn.execute(
                "INSERT INTO relationships (person_a_id, person_b_id, relationship_type, evidence_text) VALUES (1, 3, 'godparent_of', 'ev')"
            )
            conn.commit()
            conn.close()

            write_seeds(
                seeds_json,
                root_id=1,
                lines=[{"line_name": "TEST_Line", "seed_ancestor_ids": [2]}],
            )

            report = run_extraction(src_db, seeds_json, out_db)

            out_conn = sqlite3.connect(str(out_db))
            copied_cits = out_conn.execute(
                "SELECT citation_id, fact_id, source_id FROM citations ORDER BY citation_id"
            ).fetchall()
            copied_tags = out_conn.execute(
                "SELECT person_id, tag FROM person_extra_tags ORDER BY tag_id"
            ).fetchall()
            copied_sources = out_conn.execute("SELECT source_id FROM sources").fetchall()
            out_conn.close()

            self.assertEqual(copied_cits, [(200, 100, None), (201, 100, 10)])
            self.assertEqual(copied_tags, [(1, "included_tag")])
            self.assertEqual(copied_sources, [(10,)])
            self.assertEqual(report["counts"]["facts_copied"], 1)
            self.assertEqual(report["counts"]["citations_copied"], 2)
            self.assertEqual(report["unused_relationship_types"], {"godparent_of": 1})

            # Negative control: add an unknown non-person, non-whitelisted table
            bad_db = tmp / "source_unhandled.db"
            shutil.copy2(src_db, bad_db)
            bad_conn = sqlite3.connect(str(bad_db))
            bad_conn.execute(
                "CREATE TABLE rogue_unwhitelisted_table (item_id INTEGER PRIMARY KEY, label TEXT)"
            )
            bad_conn.execute("INSERT INTO rogue_unwhitelisted_table VALUES (1, 'orphan')")
            bad_conn.commit()
            bad_conn.close()

            bad_out = tmp / "bad_out" / "archive2.db"
            exit_code = cli_main(
                ["--source", str(bad_db), "--seeds", str(seeds_json), "--out", str(bad_out)]
            )
            self.assertNotEqual(exit_code, 0)
            self.assertFalse(bad_out.exists())
            bad_report = json.loads((bad_out.parent / "extraction_report.json").read_text(encoding="utf-8"))
            self.assertEqual(bad_report["unhandled_tables"], ["rogue_unwhitelisted_table"])

    def test_ac7_invalid_seeds_negative_controls(self):
        """AC-7: seed id 0, duplicated across lines, or missing from persons exits non-zero naming the id and writes no output."""
        with tempfile.TemporaryDirectory() as tmpdir:
            tmp = Path(tmpdir)
            src_db = tmp / "source.db"
            conn = sqlite3.connect(str(src_db))
            create_base_schema(conn)
            conn.execute("INSERT INTO persons (person_id, name) VALUES (1, 'TEST_Root')")
            conn.execute("INSERT INTO persons (person_id, name) VALUES (2, 'TEST_Anc')")
            conn.execute(
                "INSERT INTO relationships (person_a_id, person_b_id, relationship_type, evidence_text) VALUES (1, 2, 'child_of', 'ev')"
            )
            conn.commit()
            conn.close()

            cases = [
                (
                    "zero_seed",
                    tmp / "seeds_zero.json",
                    tmp / "out_zero.db",
                    1,
                    [{"line_name": "TEST_L1", "seed_ancestor_ids": [0]}],
                    "0",
                ),
                (
                    "zero_root",
                    tmp / "seeds_zero_root.json",
                    tmp / "out_zero_root.db",
                    0,
                    [{"line_name": "TEST_L1", "seed_ancestor_ids": [2]}],
                    "0",
                ),
                (
                    "duplicate_seed",
                    tmp / "seeds_dup.json",
                    tmp / "out_dup.db",
                    1,
                    [
                        {"line_name": "TEST_L1", "seed_ancestor_ids": [2]},
                        {"line_name": "TEST_L2", "seed_ancestor_ids": [2]},
                    ],
                    "2",
                ),
                (
                    "missing_seed",
                    tmp / "seeds_missing.json",
                    tmp / "out_missing.db",
                    1,
                    [{"line_name": "TEST_L1", "seed_ancestor_ids": [9999]}],
                    "9999",
                ),
            ]

            for label, s_path, o_path, root_id, lines, expected_id_str in cases:
                with self.subTest(case=label):
                    write_seeds(s_path, root_id, lines)
                    proc = subprocess.run(
                        [
                            sys.executable,
                            "-m",
                            "pipeline.extract.extract_direct_lines",
                            "--source",
                            str(src_db),
                            "--seeds",
                            str(s_path),
                            "--out",
                            str(o_path),
                        ],
                        capture_output=True,
                        text=True,
                        check=False,
                    )
                    self.assertNotEqual(proc.returncode, 0)
                    self.assertIn(expected_id_str, proc.stderr)
                    self.assertFalse(o_path.exists())

    def test_ac8_left_behind_and_sabotage_detection(self):
        """AC-8: Normal run has empty left_behind; deleting one qualifying person from output copy is caught by checker."""
        with tempfile.TemporaryDirectory() as tmpdir:
            tmp = Path(tmpdir)
            src_db = tmp / "source.db"
            out_db = tmp / "archive2.db"
            sabotage_db = tmp / "archive2_sabotaged.db"
            seeds_json = tmp / "seeds.json"

            conn = sqlite3.connect(str(src_db))
            create_base_schema(conn)
            for pid, pname in [
                (1, "TEST_Root"),
                (2, "TEST_Ancestor"),
                (3, "TEST_Qualifying_Descendant"),
                (4, "TEST_Qualifying_Spouse"),
                (5, "TEST_Unrelated"),
            ]:
                conn.execute("INSERT INTO persons (person_id, name) VALUES (?, ?)", (pid, pname))

            conn.executemany(
                "INSERT INTO relationships (person_a_id, person_b_id, relationship_type, evidence_text) VALUES (?, ?, ?, ?)",
                [
                    (1, 2, "child_of", "ev"),
                    (2, 3, "parent_of", "ev"),
                    (3, 4, "spouse_of", "ev"),
                ],
            )
            conn.commit()
            conn.close()

            write_seeds(
                seeds_json,
                root_id=1,
                lines=[{"line_name": "TEST_Line", "seed_ancestor_ids": [2]}],
            )

            report = run_extraction(src_db, seeds_json, out_db)
            self.assertEqual(report["left_behind"], [])

            # Sabotage: remove one qualifying person (person 3) from a copy of output DB
            shutil.copy2(out_db, sabotage_db)
            sab_conn = sqlite3.connect(str(sabotage_db))
            sab_conn.execute("DELETE FROM persons WHERE person_id = 3")
            sab_conn.commit()
            sab_conn.close()

            caught = find_left_behind_persons(src_db, seeds_json, sabotage_db)
            self.assertEqual(
                caught,
                [{"person_id": 3, "name": "TEST_Qualifying_Descendant"}],
            )

    def test_ac9_readonly_source_sha256_held_links_and_determinism(self):
        """
        AC-9: Source DB SHA-256 is identical before and after extraction.
        Also verifies Rule 8 (held persons on NULL/empty evidence links vs alternate evidenced path)
        and deterministic output across runs.
        """
        with tempfile.TemporaryDirectory() as tmpdir:
            tmp = Path(tmpdir)
            src_db = tmp / "source.db"
            out_db_1 = tmp / "run1" / "archive2.db"
            out_db_2 = tmp / "run2" / "archive2.db"
            seeds_json = tmp / "seeds.json"

            conn = sqlite3.connect(str(src_db))
            create_base_schema(conn)
            for pid, pname in [
                (1, "TEST_Root"),
                (2, "TEST_Proven_Parent"),
                (3, "TEST_Held_Grandparent"),
                (4, "TEST_DualPath_Aunt"),
            ]:
                conn.execute("INSERT INTO persons (person_id, name) VALUES (?, ?)", (pid, pname))

            conn.executemany(
                "INSERT INTO relationships (id, person_a_id, person_b_id, relationship_type, evidence_text) VALUES (?, ?, ?, ?, ?)",
                [
                    (10, 1, 2, "child_of", "Birth certificate"),
                    (11, 2, 3, "child_of", None),  # Unevidenced link -> person 3 is HELD
                    (12, 3, 4, "parent_of", ""),  # Unevidenced link to 4...
                    (13, 2, 4, "parent_of", "Proven record"),  # ...but 4 also has proven path via 2
                ],
            )
            conn.commit()
            conn.close()

            write_seeds(
                seeds_json,
                root_id=1,
                lines=[{"line_name": "TEST_Line", "seed_ancestor_ids": [3]}],
            )

            before_sha = sha256_file(src_db)
            r1 = run_extraction(src_db, seeds_json, out_db_1)
            after_sha = sha256_file(src_db)
            self.assertEqual(before_sha, after_sha)

            # Person 3 is held via link 11; person 4 is NOT held because link 13 gives an evidenced path
            self.assertEqual(len(r1["held"]), 1)
            self.assertEqual(r1["held"][0]["person_id"], 3)
            self.assertEqual(r1["held"][0]["relationship_id"], 11)
            self.assertEqual(r1["left_behind"], [])

            # Run a second time and verify byte-identical reports aside from generated_at
            r2 = run_extraction(src_db, seeds_json, out_db_2)
            self.assertEqual(sha256_file(src_db), before_sha)
            r1_norm = dict(r1)
            r2_norm = dict(r2)
            r1_norm.pop("generated_at")
            r2_norm.pop("generated_at")
            self.assertEqual(
                json.dumps(r1_norm, sort_keys=True),
                json.dumps(r2_norm, sort_keys=True),
            )

            # Existing --out must be rejected without modifying it
            out1_sha = sha256_file(out_db_1)
            self.assertNotEqual(
                cli_main(["--source", str(src_db), "--seeds", str(seeds_json), "--out", str(out_db_1)]),
                0,
            )
            self.assertEqual(sha256_file(out_db_1), out1_sha)

    def test_classification_priority_and_root_as_seed_ancestor(self):
        """
        Rule 7 & AC-1 variant:
        - When root is A (no parents recorded), A's children B, C and grandchild D are included.
        - Multi-class priority: root > direct_ancestor > descendant > spouse, with all classes listed.
        """
        with tempfile.TemporaryDirectory() as tmpdir:
            tmp = Path(tmpdir)
            src_db = tmp / "source.db"
            out_db = tmp / "archive2.db"
            seeds_json = tmp / "seeds.json"

            conn = sqlite3.connect(str(src_db))
            create_base_schema(conn)
            for pid, pname in [
                (1, "TEST_Grandparent_G"),
                (2, "TEST_Parent_P"),
                (3, "TEST_Root_R"),
                (4, "TEST_Cousin_Spouse_M"),
                (5, "TEST_Sibling_C"),
                (6, "TEST_Grandchild_D"),
            ]:
                conn.execute("INSERT INTO persons (person_id, name) VALUES (?, ?)", (pid, pname))

            # G -> P -> R; G -> C -> D; G -> M; and M is also spouse_of R (descendant + spouse)
            conn.executemany(
                "INSERT INTO relationships (person_a_id, person_b_id, relationship_type, evidence_text) VALUES (?, ?, ?, ?)",
                [
                    (3, 2, "child_of", "ev"),
                    (2, 1, "child_of", "ev"),
                    (5, 1, "child_of", "ev"),
                    (6, 5, "child_of", "ev"),
                    (4, 1, "child_of", "ev"),
                    (3, 4, "spouse_of", "ev"),
                ],
            )
            conn.commit()
            conn.close()

            write_seeds(
                seeds_json,
                root_id=3,
                lines=[{"line_name": "TEST_Line", "seed_ancestor_ids": [1]}],
            )

            report = run_extraction(src_db, seeds_json, out_db)
            classes = report["person_classifications"]
            self.assertEqual(classes["3"]["primary"], "root")
            self.assertEqual(classes["3"]["all"], ["root", "descendant", "spouse"])
            self.assertEqual(classes["2"]["primary"], "direct_ancestor")
            self.assertEqual(classes["2"]["all"], ["direct_ancestor", "descendant"])
            self.assertEqual(classes["1"]["primary"], "direct_ancestor")
            self.assertEqual(classes["1"]["all"], ["direct_ancestor"])
            self.assertEqual(classes["4"]["primary"], "descendant")
            self.assertEqual(classes["4"]["all"], ["descendant", "spouse"])
            self.assertEqual(classes["6"]["primary"], "descendant")
            self.assertEqual(report["left_behind"], [])

            # Also verify AC-1 when root_person_id itself is the top seed ancestor (no recorded parents)
            seeds_top = tmp / "seeds_top.json"
            out_top = tmp / "archive2_top.db"
            write_seeds(
                seeds_top,
                root_id=1,
                lines=[{"line_name": "TEST_Line", "seed_ancestor_ids": [1]}],
            )
            top_report = run_extraction(src_db, seeds_top, out_top)
            self.assertEqual(top_report["counts"]["persons_included"], 6)
            self.assertEqual(top_report["person_classifications"]["1"]["primary"], "root")
            self.assertEqual(top_report["left_behind"], [])

    def test_acf1_and_acf2_disconnected_line_extraction_and_sabotage(self):
        """
        AC-F1: Disconnected seed S on a separate graph component, along with S's parent SP,
        S's child SC, and SC's spouse SS, are all extracted with classifications
        SP=direct_ancestor, S=direct_ancestor, SC=descendant, SS=spouse, all four
        attributed to S's line, and S listed under disconnected_line_seeds.
        AC-F2: Deleting SC from a copy of the output DB is caught by find_left_behind_persons.
        """
        with tempfile.TemporaryDirectory() as tmpdir:
            tmp = Path(tmpdir)
            src_db = tmp / "source.db"
            out_db = tmp / "archive2.db"
            sabotage_db = tmp / "archive2_sabotaged.db"
            seeds_json = tmp / "seeds.json"

            conn = sqlite3.connect(str(src_db))
            create_base_schema(conn)
            for pid, pname in [
                (1, "TEST_Root_R"),
                (2, "TEST_Root_Parent_RP"),
                (10, "TEST_Disc_Seed_S"),
                (11, "TEST_Disc_Parent_SP"),
                (12, "TEST_Disc_Child_SC"),
                (13, "TEST_Disc_Spouse_SS"),
                (14, "TEST_Disc_SpouseParent_SSP"),
            ]:
                conn.execute("INSERT INTO persons (person_id, name) VALUES (?, ?)", (pid, pname))

            # Exact AC-F1 topology: SP (11) -> S (10) -> SC (12) <-> SS (13) -> SSP (14)
            conn.executemany(
                "INSERT INTO relationships (person_a_id, person_b_id, relationship_type, evidence_text) VALUES (?, ?, ?, ?)",
                [
                    (1, 2, "child_of", "ev"),
                    (10, 11, "child_of", "ev"),
                    (12, 10, "child_of", "ev"),
                    (12, 13, "spouse_of", "ev"),
                    (13, 14, "child_of", "ev"),
                ],
            )
            conn.commit()
            conn.close()

            write_seeds(
                seeds_json,
                root_id=1,
                lines=[
                    {"line_name": "TEST_Root_Line", "seed_ancestor_ids": [2]},
                    {"line_name": "TEST_Disc_Line", "seed_ancestor_ids": [10]},
                ],
            )

            report = run_extraction(src_db, seeds_json, out_db)

            out_conn = sqlite3.connect(str(out_db))
            out_ids = [
                r[0] for r in out_conn.execute("SELECT person_id FROM persons ORDER BY person_id").fetchall()
            ]
            out_conn.close()

            self.assertEqual(out_ids, [1, 2, 10, 11, 12, 13])
            self.assertNotIn(14, out_ids)

            classes = report["person_classifications"]
            self.assertEqual(classes["11"]["primary"], "direct_ancestor")
            self.assertEqual(classes["10"]["primary"], "direct_ancestor")
            self.assertEqual(classes["12"]["primary"], "descendant")
            self.assertEqual(classes["13"]["primary"], "spouse")

            for pid_str in ("10", "11", "12", "13"):
                self.assertEqual(classes[pid_str]["lines"], ["TEST_Disc_Line"])
                self.assertEqual(report["person_lines"][pid_str], ["TEST_Disc_Line"])

            disc_line = next(line for line in report["lines"] if line["line_name"] == "TEST_Disc_Line")
            self.assertEqual(disc_line["included_count"], 4)
            self.assertEqual(disc_line["included_person_ids"], [10, 11, 12, 13])
            self.assertEqual(disc_line["status"], "disconnected")
            self.assertEqual(
                report["disconnected_line_seeds"],
                [{"line_name": "TEST_Disc_Line", "person_id": 10, "person_name": "TEST_Disc_Seed_S"}],
            )
            self.assertEqual(report["left_behind"], [])

            # AC-F2: Delete SC (12) from a copy of output DB and run only the independent checker
            shutil.copy2(out_db, sabotage_db)
            sab_conn = sqlite3.connect(str(sabotage_db))
            sab_conn.execute("DELETE FROM persons WHERE person_id = 12")
            sab_conn.commit()
            sab_conn.close()

            caught = find_left_behind_persons(src_db, seeds_json, sabotage_db)
            self.assertEqual(
                caught,
                [{"person_id": 12, "name": "TEST_Disc_Child_SC"}],
            )

    def test_acf3_person_descending_from_both_root_and_disconnected_lines(self):
        """
        AC-F3: Person T descending from both the root line and a disconnected line
        is included once and attributed to both lines in the report.
        """
        with tempfile.TemporaryDirectory() as tmpdir:
            tmp = Path(tmpdir)
            src_db = tmp / "source.db"
            out_db = tmp / "archive2.db"
            seeds_json = tmp / "seeds.json"

            conn = sqlite3.connect(str(src_db))
            create_base_schema(conn)
            for pid, pname in [
                (1, "TEST_Root_R"),
                (2, "TEST_Root_Seed_A"),
                (3, "TEST_Root_Branch_B"),
                (10, "TEST_Disc_Seed_S"),
                (11, "TEST_Disc_Branch_C"),
                (20, "TEST_Shared_Descendant_T"),
            ]:
                conn.execute("INSERT INTO persons (person_id, name) VALUES (?, ?)", (pid, pname))

            conn.executemany(
                "INSERT INTO relationships (person_a_id, person_b_id, relationship_type, evidence_text) VALUES (?, ?, ?, ?)",
                [
                    (1, 2, "child_of", "ev"),
                    (2, 3, "parent_of", "ev"),
                    (20, 3, "child_of", "ev"),
                    (10, 11, "parent_of", "ev"),
                    (20, 11, "child_of", "ev"),
                ],
            )
            conn.commit()
            conn.close()

            write_seeds(
                seeds_json,
                root_id=1,
                lines=[
                    {"line_name": "TEST_Root_Line", "seed_ancestor_ids": [2]},
                    {"line_name": "TEST_Disc_Line", "seed_ancestor_ids": [10]},
                ],
            )

            report = run_extraction(src_db, seeds_json, out_db)

            out_conn = sqlite3.connect(str(out_db))
            t_count = out_conn.execute(
                "SELECT COUNT(*) FROM persons WHERE person_id = 20"
            ).fetchone()[0]
            out_conn.close()

            self.assertEqual(t_count, 1)
            self.assertEqual(report["person_lines"]["20"], ["TEST_Disc_Line", "TEST_Root_Line"])
            self.assertEqual(
                report["person_classifications"]["20"]["lines"],
                ["TEST_Disc_Line", "TEST_Root_Line"],
            )
            self.assertEqual(report["person_lines"]["1"], ["TEST_Root_Line"])
            self.assertEqual(report["person_lines"]["10"], ["TEST_Disc_Line"])

            root_line = next(line for line in report["lines"] if line["line_name"] == "TEST_Root_Line")
            disc_line = next(line for line in report["lines"] if line["line_name"] == "TEST_Disc_Line")
            self.assertEqual(root_line["included_count"], 4)  # 1, 2, 3, 20
            self.assertEqual(disc_line["included_count"], 3)  # 10, 11, 20
            self.assertIn("20", report["double_descent"])
            self.assertEqual(report["left_behind"], [])

    def test_disconnected_line_held_unevidenced_link(self):
        """Unevidenced link on a disconnected line is traversed and reported under held."""
        with tempfile.TemporaryDirectory() as tmpdir:
            tmp = Path(tmpdir)
            src_db = tmp / "source.db"
            out_db = tmp / "archive2.db"
            seeds_json = tmp / "seeds.json"

            conn = sqlite3.connect(str(src_db))
            create_base_schema(conn)
            for pid, pname in [
                (1, "TEST_Root"),
                (2, "TEST_Root_Seed"),
                (10, "TEST_Disc_Seed"),
                (11, "TEST_Disc_Held_Child"),
            ]:
                conn.execute("INSERT INTO persons (person_id, name) VALUES (?, ?)", (pid, pname))

            conn.executemany(
                "INSERT INTO relationships (id, person_a_id, person_b_id, relationship_type, evidence_text) VALUES (?, ?, ?, ?, ?)",
                [
                    (1, 1, 2, "child_of", "ev"),
                    (2, 11, 10, "child_of", None),
                ],
            )
            conn.commit()
            conn.close()

            write_seeds(
                seeds_json,
                root_id=1,
                lines=[
                    {"line_name": "TEST_Root_Line", "seed_ancestor_ids": [2]},
                    {"line_name": "TEST_Disc_Line", "seed_ancestor_ids": [10]},
                ],
            )

            report = run_extraction(src_db, seeds_json, out_db)
            self.assertEqual(report["counts"]["persons_included"], 4)
            self.assertEqual(len(report["held"]), 1)
            self.assertEqual(report["held"][0]["person_id"], 11)
            self.assertEqual(report["held"][0]["relationship_id"], 2)
            self.assertEqual(report["left_behind"], [])


if __name__ == "__main__":
    unittest.main()
