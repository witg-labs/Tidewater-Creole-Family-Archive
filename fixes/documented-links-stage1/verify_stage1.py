#!/usr/bin/env python3
"""Independent Gate G13 read-only verification for Network Stage 1 (documented-links.json)."""

from __future__ import annotations

import json
import sqlite3
import subprocess
import sys
from collections import defaultdict
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parent.parent.parent
DOC_LINKS_PATH = REPO_ROOT / "frontend" / "public" / "api" / "documented-links.json"
PERSONS_SUMMARY_PATH = REPO_ROOT / "frontend" / "public" / "api" / "persons_summary.json"
DB_PATH = REPO_ROOT / "preservation_output" / "genealogy_preservation.db"


def recompute_aggregates(nodes: list[dict], edges: list[dict]) -> dict:
    """Recompute clans and clan_pairs directly from nodes and edges."""
    node_surname = {n["id"]: n["surname"] for n in nodes}
    clans: dict[str, dict] = {}
    for n in nodes:
        sn = n["surname"]
        if sn not in clans:
            clans[sn] = {
                "surname": sn,
                "persons": 0,
                "documented_links": 0,
                "compiled_links": 0,
                "asserted_links": 0,
                "internal_documented_links": 0,
                "internal_compiled_links": 0,
                "internal_asserted_links": 0,
            }
        clans[sn]["persons"] += 1

    pairs: dict[tuple[str, str], dict] = {}
    for e in edges:
        cls = e["class"]
        sa = node_surname[e["source"]]
        sb = node_surname[e["target"]]
        if sa == sb:
            clans[sa][f"{cls}_links"] += 1
            clans[sa][f"internal_{cls}_links"] += 1
        else:
            clans[sa][f"{cls}_links"] += 1
            clans[sb][f"{cls}_links"] += 1
            a, b = (sa, sb) if sa < sb else (sb, sa)
            if (a, b) not in pairs:
                pairs[(a, b)] = {"a": a, "b": b, "documented": 0, "compiled": 0, "asserted": 0}
            pairs[(a, b)][cls] += 1

    return {
        "clans": [clans[k] for k in sorted(clans)],
        "clan_pairs": [pairs[k] for k in sorted(pairs)],
    }


def main() -> int:
    doc = json.loads(DOC_LINKS_PATH.read_text(encoding="utf-8"))
    summary_list = json.loads(PERSONS_SUMMARY_PATH.read_text(encoding="utf-8"))
    summary_by_id = {row["id"]: row for row in summary_list}

    nodes = doc["nodes"]
    edges = doc["edges"]
    counts = doc["counts"]

    # 1. Every node carries the 6 Stage 1 fields with valid types and non-blank surname
    required_fields = {"surname", "birth_year", "death_year", "is_living", "evidence_level", "flags"}
    for n in nodes:
        missing = required_fields - set(n.keys())
        assert not missing, f"Node {n.get('id')} missing fields: {missing}"
        assert isinstance(n["surname"], str) and n["surname"].strip() != "", f"Blank surname on node {n['id']}"
        assert n["birth_year"] is None or isinstance(n["birth_year"], int), f"Bad birth_year on {n['id']}"
        assert n["death_year"] is None or isinstance(n["death_year"], int), f"Bad death_year on {n['id']}"
        assert isinstance(n["is_living"], bool), f"Bad is_living on {n['id']}"
        assert isinstance(n["evidence_level"], int), f"Bad evidence_level on {n['id']}"
        assert isinstance(n["flags"], list) and all(isinstance(f, str) for f in n["flags"]), f"Bad flags on {n['id']}"

    # 2. aggregates.clans and aggregates.clan_pairs present
    assert "aggregates" in doc, "Missing top-level aggregates"
    agg = doc["aggregates"]
    assert isinstance(agg.get("clans"), list) and len(agg["clans"]) > 0, "Missing aggregates.clans"
    assert isinstance(agg.get("clan_pairs"), list) and len(agg["clan_pairs"]) > 0, "Missing aggregates.clan_pairs"
    for p in agg["clan_pairs"]:
        assert p["a"] < p["b"], f"Invalid or internal clan_pair: {p}"
        assert p["documented"] + p["compiled"] + p["asserted"] > 0, f"Zero-edge clan_pair: {p}"

    # 3. Node 10709 absent
    node_ids = {n["id"] for n in nodes}
    assert 10709 not in node_ids, "Node 10709 must be absent"

    # 4. counts.edges_by_class sums to total edge count and matches A5
    ebc = counts["edges_by_class"]
    class_sum = ebc["documented"] + ebc["compiled"] + ebc["asserted"]
    assert class_sum == counts["edges"] == len(edges), f"Edge count mismatch: {class_sum} vs {counts['edges']} vs {len(edges)}"
    assert (ebc["documented"], ebc["compiled"], ebc["asserted"]) == (521, 532, 1457), f"Unexpected edges_by_class: {ebc}"
    assert counts["nodes"] == len(nodes), f"Node count mismatch: {counts['nodes']} vs {len(nodes)}"

    # 5. Independently recomputed aggregates match emitted aggregates exactly
    expected_agg = recompute_aggregates(nodes, edges)
    assert agg["clans"] == expected_agg["clans"], "aggregates.clans mismatch vs recomputed"
    assert agg["clan_pairs"] == expected_agg["clan_pairs"], "aggregates.clan_pairs mismatch vs recomputed"

    # 6. Sample >= 25 nodes spanning surnames match persons_summary.json + live DB evidence_level/audit_flags
    con = sqlite3.connect(f"file:{DB_PATH}?mode=ro", uri=True)
    cur = con.cursor()
    db_ev = dict(cur.execute("SELECT person_id, evidence_level FROM persons").fetchall())
    db_flags: dict[int, set[str]] = defaultdict(set)
    for cat, p1, p2 in cur.execute("SELECT category, person_id, person_id_secondary FROM audit_flags").fetchall():
        if cat:
            if p1 is not None:
                db_flags[p1].add(cat)
            if p2 is not None:
                db_flags[p2].add(cat)
    con.close()

    by_surname: dict[str, dict] = {}
    for n in nodes:
        if n["id"] in summary_by_id and n["surname"] not in by_surname:
            by_surname[n["surname"]] = n
    sample = [by_surname[k] for k in sorted(by_surname)][:30]
    assert len(sample) >= 25, f"Sample too small: {len(sample)}"

    for n in sample:
        pid = n["id"]
        srow = summary_by_id[pid]
        assert n["surname"] == srow["surname"], f"surname mismatch on {pid}: {n['surname']} != {srow['surname']}"
        assert n["birth_year"] == srow["birth_year"], f"birth_year mismatch on {pid}: {n['birth_year']} != {srow['birth_year']}"
        assert n["death_year"] == srow["death_year"], f"death_year mismatch on {pid}: {n['death_year']} != {srow['death_year']}"
        assert n["evidence_level"] == db_ev[pid], f"evidence_level mismatch on {pid}: {n['evidence_level']} != {db_ev[pid]}"
        assert n["flags"] == sorted(db_flags.get(pid, set())), f"flags mismatch on {pid}: {n['flags']} != {sorted(db_flags.get(pid, set()))}"

    # 7. Amended A1 check: git status scoped to frontend/public/api shows only documented-links.json and documented-links.graphml
    gs = subprocess.run(
        ["git", "status", "--porcelain", "--untracked-files=no", "--", "frontend/public/api"],
        cwd=str(REPO_ROOT),
        capture_output=True,
        text=True,
        check=True,
    )
    changed_api = sorted(line[3:].strip() for line in gs.stdout.splitlines() if line.strip())
    expected_api = [
        "frontend/public/api/documented-links.graphml",
        "frontend/public/api/documented-links.json",
    ]
    assert changed_api == expected_api, f"Unexpected frontend/public/api changes: {changed_api}"

    print(
        f"G13 PASS: generated_at={doc['generated_at']} nodes={len(nodes)} edges={len(edges)} "
        f"by_class={ebc['documented']}/{ebc['compiled']}/{ebc['asserted']} "
        f"clans={len(agg['clans'])} clan_pairs={len(agg['clan_pairs'])} sample={len(sample)}/{len(sample)} "
        f"api_changed={changed_api}"
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
