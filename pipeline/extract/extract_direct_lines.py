#!/usr/bin/env python3
"""
Read-only Direct-Line Extraction Engine for Archive 2.

Extracts a target root person's direct ancestors, all descendants of every
direct ancestor, and recorded spouses of included persons into a new SQLite
database built dynamically from the source database schema, while emitting a
deterministic completeness report (`extraction_report.json`).
"""

from __future__ import annotations

import argparse
from collections import Counter, defaultdict, deque
from datetime import datetime, timezone
import hashlib
import json
from pathlib import Path
import sqlite3
import sys
from typing import Any


WHITELISTED_GLOBAL_TABLES = frozenset({"sources", "places", "cemeteries"})
CLASSIFICATION_PRIORITY = ("root", "direct_ancestor", "descendant", "spouse")
MAX_CYCLES_REPORTED = 1000
MAX_PATHS_PER_PERSON = 100


class ExtractionError(Exception):
    """Base exception for deterministic extraction failures."""


class SeedValidationError(ExtractionError):
    """Raised when the seed configuration fails validation."""


class UnhandledTablesError(ExtractionError):
    """Raised when the source database contains unhandled table shapes."""

    def __init__(self, message: str, unhandled_tables: list[str]) -> None:
        super().__init__(message)
        self.unhandled_tables = unhandled_tables


def quote_ident(identifier: str) -> str:
    """Safely quote a SQLite identifier."""
    return '"' + identifier.replace('"', '""') + '"'


def compute_sha256(file_path: Path, chunk_size: int = 65536) -> str:
    """Return the hex SHA-256 digest of a file."""
    hasher = hashlib.sha256()
    with file_path.open("rb") as handle:
        while chunk := handle.read(chunk_size):
            hasher.update(chunk)
    return hasher.hexdigest()


def open_readonly_sqlite(db_path: Path) -> sqlite3.Connection:
    """Open an existing SQLite database in strict read-only URI mode."""
    resolved = db_path.resolve()
    uri = f"{resolved.as_uri()}?mode=ro"
    conn = sqlite3.connect(uri, uri=True)
    conn.row_factory = sqlite3.Row
    return conn


def _is_valid_positive_int(value: Any) -> bool:
    return isinstance(value, int) and not isinstance(value, bool) and value > 0


def load_and_validate_seeds(
    seeds_path: Path, person_id_counts: Counter[int]
) -> tuple[dict[str, Any], str]:
    """Load the seed JSON file and validate all ids against the source persons table."""
    if not seeds_path.is_file():
        raise SeedValidationError(f"Seed file not found: {seeds_path}")

    seed_sha256 = compute_sha256(seeds_path)
    try:
        raw = json.loads(seeds_path.read_text(encoding="utf-8"))
    except json.JSONDecodeError as exc:
        raise SeedValidationError(f"Invalid JSON in seed file {seeds_path}: {exc}") from exc

    if not isinstance(raw, dict):
        raise SeedValidationError("Seed file root must be a JSON object.")

    if "root_person_id" not in raw:
        raise SeedValidationError("Missing required field 'root_person_id' in seed file.")

    root_id = raw["root_person_id"]
    if not _is_valid_positive_int(root_id):
        raise SeedValidationError(
            f"Invalid root_person_id {root_id!r}: must be a positive non-zero integer."
        )

    root_count = person_id_counts.get(root_id, 0)
    if root_count != 1:
        raise SeedValidationError(
            f"root_person_id {root_id} not found exactly once in persons (found {root_count})."
        )

    lines = raw.get("lines")
    if not isinstance(lines, list) or not lines:
        raise SeedValidationError("Seed file 'lines' must be a non-empty list.")

    seen_seed_ids: dict[int, str] = {}
    validated_lines: list[dict[str, Any]] = []

    for idx, entry in enumerate(lines):
        if not isinstance(entry, dict):
            raise SeedValidationError(f"Line entry at index {idx} must be a JSON object.")
        line_name = entry.get("line_name")
        if not isinstance(line_name, str) or not line_name.strip():
            raise SeedValidationError(f"Line entry at index {idx} is missing a valid 'line_name'.")

        seed_ids = entry.get("seed_ancestor_ids")
        if not isinstance(seed_ids, list) or not seed_ids:
            raise SeedValidationError(
                f"Line '{line_name}' must contain a non-empty 'seed_ancestor_ids' list."
            )

        clean_ids: list[int] = []
        for sid in seed_ids:
            if not _is_valid_positive_int(sid):
                raise SeedValidationError(
                    f"Invalid seed ancestor id {sid!r} in line '{line_name}': "
                    "zero, negative, or non-integer ids are forbidden."
                )
            if sid in seen_seed_ids:
                raise SeedValidationError(
                    f"Duplicate seed ancestor id {sid} in line '{line_name}' "
                    f"(already listed in line '{seen_seed_ids[sid]}')."
                )
            count = person_id_counts.get(sid, 0)
            if count != 1:
                raise SeedValidationError(
                    f"Seed ancestor id {sid} in line '{line_name}' not found "
                    f"exactly once in persons (found {count})."
                )
            seen_seed_ids[sid] = line_name
            clean_ids.append(sid)

        validated_lines.append({"line_name": line_name, "seed_ancestor_ids": clean_ids})

    return {"root_person_id": root_id, "lines": validated_lines}, seed_sha256


def inspect_source_schema(conn: sqlite3.Connection) -> dict[str, Any]:
    """Introspect all tables, columns, primary keys, and indexes from sqlite_master."""
    cur = conn.cursor()
    cur.execute(
        """
        SELECT type, name, sql
        FROM sqlite_master
        WHERE name NOT LIKE 'sqlite_%'
        ORDER BY rowid ASC
        """
    )
    master_rows = cur.fetchall()

    tables: list[dict[str, Any]] = []
    indexes_and_views: list[dict[str, Any]] = []
    table_map: dict[str, dict[str, Any]] = {}

    for row in master_rows:
        obj_type = row["type"]
        obj_name = row["name"]
        obj_sql = row["sql"]
        if obj_type == "table":
            cur.execute(f"PRAGMA table_info({quote_ident(obj_name)})")
            col_rows = cur.fetchall()
            columns = [c["name"] for c in col_rows]
            pk_cols = [
                c["name"]
                for c in sorted((c for c in col_rows if c["pk"] > 0), key=lambda c: c["pk"])
            ]
            meta = {
                "name": obj_name,
                "sql": obj_sql,
                "columns": columns,
                "col_set": set(columns),
                "pk_cols": pk_cols,
            }
            tables.append(meta)
            table_map[obj_name] = meta
        elif obj_sql:
            indexes_and_views.append({"type": obj_type, "name": obj_name, "sql": obj_sql})

    facts_has_keys = (
        "facts" in table_map
        and "fact_id" in table_map["facts"]["col_set"]
        and "person_id" in table_map["facts"]["col_set"]
    )

    unhandled_tables: list[str] = []
    for meta in tables:
        cols = meta["col_set"]
        tname = meta["name"]
        if "person_id" in cols:
            meta["strategy"] = "by_person_id"
        elif "person_a_id" in cols and "person_b_id" in cols:
            meta["strategy"] = "by_endpoints"
        elif tname == "citations" and "fact_id" in cols and facts_has_keys:
            meta["strategy"] = "citations_by_fact"
        elif tname in WHITELISTED_GLOBAL_TABLES:
            meta["strategy"] = "whole_table"
        else:
            meta["strategy"] = "unhandled"
            unhandled_tables.append(tname)

    return {
        "tables": tables,
        "table_map": table_map,
        "indexes_and_views": indexes_and_views,
        "unhandled_tables": sorted(unhandled_tables),
    }


def _null_safe_sort_key(row: tuple[Any, ...], indices: list[int]) -> tuple[Any, ...]:
    return tuple((0, 0) if row[i] is None else (1, row[i]) for i in indices)


def _fetch_all_table_rows(
    conn: sqlite3.Connection, meta: dict[str, Any]
) -> list[tuple[Any, ...]]:
    """Materialize all rows of a table deterministically using fetchall()."""
    cur = conn.cursor()
    tname = quote_ident(meta["name"])
    col_list = ", ".join(quote_ident(c) for c in meta["columns"])
    if meta["pk_cols"]:
        order_expr = ", ".join(quote_ident(c) + " ASC" for c in meta["pk_cols"])
        cur.execute(f"SELECT {col_list} FROM {tname} ORDER BY {order_expr}")
        rows = [tuple(r) for r in cur.fetchall()]
        pk_indices = [meta["columns"].index(c) for c in meta["pk_cols"]]
        rows.sort(key=lambda r: _null_safe_sort_key(r, pk_indices))
        return rows
    cur.execute(f"SELECT rowid AS _rowid_sort, {col_list} FROM {tname} ORDER BY _rowid_sort ASC")
    fetched = cur.fetchall()
    return [tuple(r[1:]) for r in fetched]


def _load_relationship_graph(
    conn: sqlite3.Connection, rel_meta: dict[str, Any]
) -> dict[str, Any]:
    """Load and normalize relationships into parent-child, spouse, and unused counts."""
    cols = rel_meta["col_set"]
    id_col = "id" if "id" in cols else "rowid"
    cur = conn.cursor()
    cur.execute(
        f"""
        SELECT {quote_ident(id_col)} AS rel_id,
               person_a_id,
               person_b_id,
               relationship_type,
               evidence_text
        FROM {quote_ident(rel_meta['name'])}
        ORDER BY {quote_ident(id_col)} ASC
        """
    )
    rows = cur.fetchall()

    parents_of: dict[int, list[tuple[int, dict[str, Any]]]] = defaultdict(list)
    children_of: dict[int, list[tuple[int, dict[str, Any]]]] = defaultdict(list)
    spouses_of: dict[int, list[tuple[int, dict[str, Any]]]] = defaultdict(list)
    unused_types: Counter[str] = Counter()

    for row in rows:
        rel_id = row["rel_id"]
        a_id = row["person_a_id"]
        b_id = row["person_b_id"]
        rel_type = row["relationship_type"]
        evidence_text = row["evidence_text"]

        if a_id is None or b_id is None:
            label = rel_type if rel_type is not None else "<NULL>"
            unused_types[label] += 1
            continue

        evidenced = evidence_text is not None and str(evidence_text).strip() != ""
        edge_meta = {
            "relationship_id": rel_id,
            "person_a_id": a_id,
            "person_b_id": b_id,
            "relationship_type": rel_type,
            "evidenced": evidenced,
        }

        if rel_type == "child_of":
            parents_of[a_id].append((b_id, edge_meta))
            children_of[b_id].append((a_id, edge_meta))
        elif rel_type == "parent_of":
            parents_of[b_id].append((a_id, edge_meta))
            children_of[a_id].append((b_id, edge_meta))
        elif rel_type == "spouse_of":
            spouses_of[a_id].append((b_id, edge_meta))
            spouses_of[b_id].append((a_id, edge_meta))
        elif rel_type == "sibling_of":
            # Rule 6: sibling_of links never create inclusion by themselves.
            continue
        else:
            label = rel_type if rel_type is not None else "<NULL>"
            unused_types[label] += 1

    for adj in (parents_of, children_of, spouses_of):
        for key in adj:
            adj[key].sort(key=lambda item: (item[0], item[1]["relationship_id"]))

    return {
        "parents_of": parents_of,
        "children_of": children_of,
        "spouses_of": spouses_of,
        "unused_relationship_types": dict(sorted(unused_types.items())),
    }


def _collect_upward(
    starts: int | set[int],
    parents_of: dict[int, list[tuple[int, dict[str, Any]]]],
    valid_person_ids: set[int],
    evidenced_only: bool = False,
) -> tuple[set[int], bool]:
    """Return (strict_ancestors, start_node_in_cycle) starting upward from starts."""
    start_set = {starts} if isinstance(starts, int) else set(starts)
    strict_ancestors: set[int] = set()
    start_in_cycle = False
    visited: set[int] = set(start_set)
    queue: deque[int] = deque(sorted(start_set))

    while queue:
        curr = queue.popleft()
        for parent_id, meta in parents_of.get(curr, ()):
            if evidenced_only and not meta["evidenced"]:
                continue
            if parent_id not in valid_person_ids:
                continue
            if parent_id in start_set:
                start_in_cycle = True
            strict_ancestors.add(parent_id)
            if parent_id not in visited:
                visited.add(parent_id)
                queue.append(parent_id)

    return strict_ancestors, start_in_cycle


def _collect_downward(
    starts: set[int],
    children_of: dict[int, list[tuple[int, dict[str, Any]]]],
    valid_person_ids: set[int],
    evidenced_only: bool = False,
) -> set[int]:
    """Return all descendants reachable in >= 1 downward steps from starts."""
    descendants: set[int] = set()
    visited: set[int] = set(starts)
    queue: deque[int] = deque(sorted(starts))

    while queue:
        curr = queue.popleft()
        for child_id, meta in children_of.get(curr, ()):
            if evidenced_only and not meta["evidenced"]:
                continue
            if child_id not in valid_person_ids:
                continue
            descendants.add(child_id)
            if child_id not in visited:
                visited.add(child_id)
                queue.append(child_id)

    return descendants


def _collect_spouses(
    core_ids: set[int],
    spouses_of: dict[int, list[tuple[int, dict[str, Any]]]],
    valid_person_ids: set[int],
    evidenced_only: bool = False,
) -> set[int]:
    """Return 1-hop spouse_of neighbors of core_ids."""
    spouses: set[int] = set()
    for pid in sorted(core_ids):
        for partner_id, meta in spouses_of.get(pid, ()):
            if evidenced_only and not meta["evidenced"]:
                continue
            if partner_id in valid_person_ids:
                spouses.add(partner_id)
    return spouses


def _find_cycles_in_subgraph(
    nodes: set[int], children_of: dict[int, list[tuple[int, dict[str, Any]]]]
) -> list[list[int]]:
    """Find elementary directed cycles in the parent->child subgraph using Johnson's algorithm."""
    if not nodes:
        return []

    ordered_nodes = sorted(nodes)
    adj: dict[int, list[int]] = {}
    for u in ordered_nodes:
        targets = sorted({v for v, _ in children_of.get(u, ()) if v in nodes})
        adj[u] = targets

    cycles_set: set[tuple[int, ...]] = set()

    def tarjan_sccs(allowed: set[int]) -> list[list[int]]:
        index_counter = 0
        indices: dict[int, int] = {}
        lowlink: dict[int, int] = {}
        stack: list[int] = []
        on_stack: set[int] = set()
        sccs: list[list[int]] = []

        for root in sorted(allowed):
            if root in indices:
                continue
            call_stack: list[tuple[int, int]] = [(root, 0)]
            indices[root] = lowlink[root] = index_counter
            index_counter += 1
            stack.append(root)
            on_stack.add(root)

            while call_stack:
                v, pos = call_stack[-1]
                neighbors = [w for w in adj.get(v, ()) if w in allowed]
                if pos < len(neighbors):
                    call_stack[-1] = (v, pos + 1)
                    w = neighbors[pos]
                    if w not in indices:
                        indices[w] = lowlink[w] = index_counter
                        index_counter += 1
                        stack.append(w)
                        on_stack.add(w)
                        call_stack.append((w, 0))
                    elif w in on_stack:
                        lowlink[v] = min(lowlink[v], indices[w])
                else:
                    call_stack.pop()
                    if call_stack:
                        parent = call_stack[-1][0]
                        lowlink[parent] = min(lowlink[parent], lowlink[v])
                    if lowlink[v] == indices[v]:
                        comp: list[int] = []
                        while True:
                            w = stack.pop()
                            on_stack.remove(w)
                            comp.append(w)
                            if w == v:
                                break
                        sccs.append(comp)
        return sccs

    def unblock(u: int, blocked: set[int], b_map: dict[int, set[int]]) -> None:
        stack = [u]
        while stack:
            curr = stack.pop()
            if curr in blocked:
                blocked.remove(curr)
                for dep in b_map.get(curr, ()):
                    stack.append(dep)
                b_map[curr].clear()

    def circuit(
        v: int,
        start: int,
        comp_nodes: set[int],
        path: list[int],
        blocked: set[int],
        b_map: dict[int, set[int]],
    ) -> bool:
        if len(cycles_set) >= MAX_CYCLES_REPORTED:
            return False
        found = False
        path.append(v)
        blocked.add(v)
        for w in adj.get(v, ()):
            if w not in comp_nodes:
                continue
            if w == start:
                cycles_set.add(tuple(path + [start]))
                found = True
            elif w not in blocked:
                if circuit(w, start, comp_nodes, path, blocked, b_map):
                    found = True
        if found:
            unblock(v, blocked, b_map)
        else:
            for w in adj.get(v, ()):
                if w in comp_nodes:
                    b_map[w].add(v)
        path.pop()
        return found

    for idx, start_node in enumerate(ordered_nodes):
        if len(cycles_set) >= MAX_CYCLES_REPORTED:
            break
        sub_allowed = set(ordered_nodes[idx:])
        sccs = tarjan_sccs(sub_allowed)
        # Find SCCs with at least one edge (size > 1 or self-loop)
        nontrivial = [
            comp
            for comp in sccs
            if len(comp) > 1 or (len(comp) == 1 and comp[0] in adj.get(comp[0], ()))
        ]
        if not nontrivial:
            continue
        # Only need SCC containing min vertex >= start_node
        min_comp = min(nontrivial, key=lambda c: min(c))
        s = min(min_comp)
        if s != start_node:
            # Johnson's restarts from s directly on subsequent iterations
            continue
        comp_set = set(min_comp)
        blocked: set[int] = set()
        b_map: dict[int, set[int]] = defaultdict(set)
        circuit(s, s, comp_set, [], blocked, b_map)

    return [list(c) for c in sorted(cycles_set)]


def _compute_double_descent(
    ancestor_universe: set[int],
    core_included: set[int],
    parents_of: dict[int, list[tuple[int, dict[str, Any]]]],
    children_of: dict[int, list[tuple[int, dict[str, Any]]]],
) -> dict[str, list[list[int]]]:
    """Identify persons with multiple distinct simple descent paths from direct-line origins."""
    if not ancestor_universe:
        return {}

    # Origins are apex direct ancestors (no parent in ancestor_universe).
    # If an apex component is a cycle with no external parents, include its min node.
    origins: set[int] = set()
    for node in sorted(ancestor_universe):
        in_universe_parents = [
            p for p, _ in parents_of.get(node, ()) if p in ancestor_universe and p != node
        ]
        if not in_universe_parents:
            origins.add(node)

    # Ensure any pure-cycle source component in ancestor_universe has an origin
    reachable_from_origins: set[int] = set()
    q: deque[int] = deque(sorted(origins))
    reachable_from_origins.update(origins)
    while q:
        curr = q.popleft()
        for ch, _ in children_of.get(curr, ()):
            if ch in ancestor_universe and ch not in reachable_from_origins:
                reachable_from_origins.add(ch)
                q.append(ch)

    remaining = ancestor_universe - reachable_from_origins
    while remaining:
        seed_node = min(remaining)
        origins.add(seed_node)
        q = deque([seed_node])
        reachable_from_origins.add(seed_node)
        while q:
            curr = q.popleft()
            for ch, _ in children_of.get(curr, ()):
                if ch in ancestor_universe and ch not in reachable_from_origins:
                    reachable_from_origins.add(ch)
                    q.append(ch)
        remaining = ancestor_universe - reachable_from_origins

    paths_to_node: dict[int, list[list[int]]] = defaultdict(list)

    def dfs(node: int, path: list[int], on_path: set[int]) -> None:
        if len(path) > 1 and len(paths_to_node[node]) < MAX_PATHS_PER_PERSON:
            paths_to_node[node].append(list(path))
        child_ids = sorted({ch for ch, _ in children_of.get(node, ()) if ch in core_included})
        for ch in child_ids:
            if ch in on_path:
                continue
            on_path.add(ch)
            path.append(ch)
            dfs(ch, path, on_path)
            path.pop()
            on_path.remove(ch)

    for origin in sorted(origins):
        dfs(origin, [origin], {origin})

    double_descent: dict[str, list[list[int]]] = {}
    for pid in sorted(paths_to_node):
        unique_paths = sorted({tuple(p) for p in paths_to_node[pid]})
        if len(unique_paths) >= 2:
            double_descent[str(pid)] = [list(p) for p in unique_paths]
    return double_descent


def _compute_held_persons(
    ev_starts: set[int],
    included_ids: set[int],
    proven_ids: set[int],
    parents_of: dict[int, list[tuple[int, dict[str, Any]]]],
    children_of: dict[int, list[tuple[int, dict[str, Any]]]],
    spouses_of: dict[int, list[tuple[int, dict[str, Any]]]],
    person_names: dict[int, str],
) -> list[dict[str, Any]]:
    """
    Find every included person whose ONLY valid connecting path from a starting
    point (root or disconnected seed) runs through at least one unevidenced link,
    and identify the unevidenced link(s) on the minimal path.
    """
    held_ids = sorted(included_ids - proven_ids)
    if not held_ids:
        return []

    # 0-1 BFS over state = (person_id, phase) where phase: 0=up, 1=down, 2=spouse.
    dist: dict[tuple[int, int], int] = {}
    unev_chain: dict[tuple[int, int], list[dict[str, Any]]] = {}
    dq: deque[tuple[int, int]] = deque()
    for start_id in sorted(ev_starts):
        start_state = (start_id, 0)
        dist[start_state] = 0
        unev_chain[start_state] = []
        dq.append(start_state)

    while dq:
        node, phase = dq.popleft()
        curr_cost = dist[(node, phase)]
        curr_chain = unev_chain[(node, phase)]

        transitions: list[tuple[tuple[int, int], dict[str, Any]]] = []
        if phase == 0:
            for p_id, meta in parents_of.get(node, ()):
                if p_id in included_ids:
                    transitions.append(((p_id, 0), meta))
            for c_id, meta in children_of.get(node, ()):
                if c_id in included_ids:
                    transitions.append(((c_id, 1), meta))
            for s_id, meta in spouses_of.get(node, ()):
                if s_id in included_ids:
                    transitions.append(((s_id, 2), meta))
        elif phase == 1:
            for c_id, meta in children_of.get(node, ()):
                if c_id in included_ids:
                    transitions.append(((c_id, 1), meta))
            for s_id, meta in spouses_of.get(node, ()):
                if s_id in included_ids:
                    transitions.append(((s_id, 2), meta))

        for next_state, meta in transitions:
            weight = 0 if meta["evidenced"] else 1
            new_cost = curr_cost + weight
            if next_state not in dist or new_cost < dist[next_state]:
                dist[next_state] = new_cost
                new_chain = list(curr_chain)
                if weight == 1:
                    new_chain.append(
                        {
                            "person_a_id": meta["person_a_id"],
                            "person_b_id": meta["person_b_id"],
                            "relationship_id": meta["relationship_id"],
                            "relationship_type": meta["relationship_type"],
                        }
                    )
                unev_chain[next_state] = new_chain
                if weight == 0:
                    dq.appendleft(next_state)
                else:
                    dq.append(next_state)

    held_list: list[dict[str, Any]] = []
    for pid in held_ids:
        best_cost: int | None = None
        best_chain: list[dict[str, Any]] = []
        for phase in (0, 1, 2):
            state = (pid, phase)
            if state in dist:
                if best_cost is None or dist[state] < best_cost:
                    best_cost = dist[state]
                    best_chain = unev_chain[state]
        if not best_chain:
            raise ExtractionError(
                f"Internal error: held person {pid} has no recorded unevidenced link."
            )
        primary_link = best_chain[0]
        held_list.append(
            {
                "person_a_id": primary_link["person_a_id"],
                "person_b_id": primary_link["person_b_id"],
                "person_id": pid,
                "person_name": person_names.get(pid, ""),
                "relationship_id": primary_link["relationship_id"],
                "relationship_type": primary_link["relationship_type"],
                "unevidenced_links": best_chain,
            }
        )
    return held_list


# =============================================================================
# INDEPENDENT COMPLETENESS VERIFIER (AC-8)
# Uses SQLite recursive CTEs directly against source and output databases.
# Shares zero traversal logic with the extraction engine above.
# =============================================================================


def find_left_behind_persons(
    source_db_path: Path, seeds_path: Path, output_db_path: Path
) -> list[dict[str, Any]]:
    """
    Independently verify completeness using SQLite recursive CTEs.

    The starting set is root_person_id union every seed_ancestor_id from every
    line in the seed file. Returns a sorted list of source persons who qualify
    (upward ancestor closure from starting set, downward descendant closure from
    that ancestor universe, plus spouses of the qualified core) but are absent
    from the output database's `persons` table.
    """
    seed_data = json.loads(seeds_path.read_text(encoding="utf-8"))
    starting_ids = sorted(
        {
            seed_data["root_person_id"],
            *(
                sid
                for line in seed_data.get("lines", [])
                for sid in line.get("seed_ancestor_ids", [])
            ),
        }
    )
    if not starting_ids:
        return []
    placeholders = ", ".join("?" for _ in starting_ids)

    src_conn = open_readonly_sqlite(source_db_path)
    out_conn = open_readonly_sqlite(output_db_path)
    try:
        src_cur = src_conn.cursor()
        src_cur.execute(
            f"""
            WITH RECURSIVE
            ancestors(pid) AS (
                SELECT person_id FROM persons WHERE person_id IN ({placeholders})
                UNION
                SELECT CASE
                    WHEN r.relationship_type = 'child_of' THEN r.person_b_id
                    WHEN r.relationship_type = 'parent_of' THEN r.person_a_id
                END
                FROM relationships r
                JOIN ancestors a ON (
                    (r.relationship_type = 'child_of' AND r.person_a_id = a.pid) OR
                    (r.relationship_type = 'parent_of' AND r.person_b_id = a.pid)
                )
                WHERE r.person_a_id IS NOT NULL AND r.person_b_id IS NOT NULL
            ),
            core_lineage(pid) AS (
                SELECT pid FROM ancestors
                UNION
                SELECT CASE
                    WHEN r.relationship_type = 'child_of' THEN r.person_a_id
                    WHEN r.relationship_type = 'parent_of' THEN r.person_b_id
                END
                FROM relationships r
                JOIN core_lineage c ON (
                    (r.relationship_type = 'child_of' AND r.person_b_id = c.pid) OR
                    (r.relationship_type = 'parent_of' AND r.person_a_id = c.pid)
                )
                WHERE r.person_a_id IS NOT NULL AND r.person_b_id IS NOT NULL
            ),
            spouses(pid) AS (
                SELECT CASE
                    WHEN r.person_a_id = c.pid THEN r.person_b_id
                    ELSE r.person_a_id
                END
                FROM relationships r
                JOIN core_lineage c ON (r.person_a_id = c.pid OR r.person_b_id = c.pid)
                WHERE r.relationship_type = 'spouse_of'
                  AND r.person_a_id IS NOT NULL AND r.person_b_id IS NOT NULL
            ),
            qualified(pid) AS (
                SELECT pid FROM core_lineage
                UNION
                SELECT pid FROM spouses
            )
            SELECT p.person_id, p.name
            FROM persons p
            JOIN qualified q ON p.person_id = q.pid
            ORDER BY p.person_id ASC
            """,
            tuple(starting_ids),
        )
        qualified_rows = src_cur.fetchall()

        out_cur = out_conn.cursor()
        out_cur.execute("SELECT person_id FROM persons")
        output_ids = {row["person_id"] for row in out_cur.fetchall()}
    finally:
        src_conn.close()
        out_conn.close()

    left_behind: list[dict[str, Any]] = []
    for row in qualified_rows:
        pid = row["person_id"]
        if pid not in output_ids:
            left_behind.append({"person_id": pid, "name": row["name"]})
    return left_behind


def _write_report(report_path: Path, report: dict[str, Any]) -> None:
    report_path.parent.mkdir(parents=True, exist_ok=True)
    report_path.write_text(json.dumps(report, indent=2, sort_keys=True) + "\n", encoding="utf-8")


def run_extraction(
    source_db_path: Path,
    seeds_path: Path,
    out_db_path: Path,
    report_path: Path | None = None,
) -> dict[str, Any]:
    """Run direct-line extraction and write the output DB and completeness report."""
    if not source_db_path.is_file():
        raise FileNotFoundError(f"Source database not found: {source_db_path}")
    if out_db_path.exists():
        raise FileExistsError(f"Output database path already exists: {out_db_path}")

    resolved_report_path = (
        report_path
        if report_path is not None
        else out_db_path.parent / "extraction_report.json"
    )

    source_sha256 = compute_sha256(source_db_path)

    src_conn = open_readonly_sqlite(source_db_path)
    try:
        schema = inspect_source_schema(src_conn)
        table_map = schema["table_map"]

        if "persons" not in table_map or "relationships" not in table_map:
            raise ExtractionError("Source database must contain 'persons' and 'relationships' tables.")

        cur = src_conn.cursor()
        cur.execute("SELECT person_id, name FROM persons ORDER BY person_id ASC")
        person_rows = cur.fetchall()
        person_id_counts: Counter[int] = Counter(r["person_id"] for r in person_rows)
        person_names: dict[int, str] = {r["person_id"]: r["name"] for r in person_rows}
        valid_person_ids = set(person_id_counts.keys())

        seeds, seed_sha256 = load_and_validate_seeds(seeds_path, person_id_counts)

        if schema["unhandled_tables"]:
            failure_report = {
                "counts": {
                    "persons_in_source": len(valid_person_ids),
                    "persons_included": 0,
                },
                "cycles": [],
                "disconnected_line_seeds": [],
                "double_descent": {},
                "dropped_edges": [],
                "generated_at": datetime.now(timezone.utc).isoformat(),
                "held": [],
                "left_behind": [],
                "lines": [],
                "seed_file_sha256": seed_sha256,
                "source_db_sha256": source_sha256,
                "unhandled_tables": schema["unhandled_tables"],
                "unused_relationship_types": {},
            }
            _write_report(resolved_report_path, failure_report)
            raise UnhandledTablesError(
                f"Unhandled table shapes present: {', '.join(schema['unhandled_tables'])}",
                schema["unhandled_tables"],
            )

        graph = _load_relationship_graph(src_conn, table_map["relationships"])
        parents_of = graph["parents_of"]
        children_of = graph["children_of"]
        spouses_of = graph["spouses_of"]

        root_id = seeds["root_person_id"]
        root_strict_ancestors, _ = _collect_upward(root_id, parents_of, valid_person_ids)
        root_ancestor_universe = {root_id} | root_strict_ancestors

        all_seed_ids = {
            sid for line in seeds["lines"] for sid in line["seed_ancestor_ids"]
        }
        starting_set = {root_id} | all_seed_ids

        # Rule 2 & 3: Direct ancestors and all descendants from starting_set
        strict_ancestors, _ = _collect_upward(starting_set, parents_of, valid_person_ids)
        ancestor_universe = starting_set | strict_ancestors
        descendants_strict = _collect_downward(ancestor_universe, children_of, valid_person_ids)
        core_included = ancestor_universe | descendants_strict

        # Rule 5: Spouses of included core persons
        spouse_included = _collect_spouses(core_included, spouses_of, valid_person_ids)
        included_ids = core_included | spouse_included
        excluded_ids = sorted(valid_person_ids - included_ids)

        # Seed line reconciliation & per-person line attribution
        disconnected_line_seeds: list[dict[str, Any]] = []
        disconnected_seed_ids: set[int] = set()
        person_lines_sets: dict[int, set[str]] = {pid: set() for pid in included_ids}
        line_metadata: list[dict[str, Any]] = []

        for line in seeds["lines"]:
            line_name = line["line_name"]
            seed_ids = list(line["seed_ancestor_ids"])
            reachable_seeds = [sid for sid in seed_ids if sid in root_ancestor_universe]
            disconnected_seeds = [
                sid for sid in seed_ids if sid not in root_ancestor_universe
            ]
            for sid in disconnected_seeds:
                disconnected_seed_ids.add(sid)
                disconnected_line_seeds.append(
                    {
                        "line_name": line_name,
                        "person_id": sid,
                        "person_name": person_names.get(sid, ""),
                    }
                )

            line_starts = set(seed_ids)
            line_strict_anc, _ = _collect_upward(line_starts, parents_of, valid_person_ids)
            line_ancestors = line_starts | line_strict_anc
            line_desc = _collect_downward(line_ancestors, children_of, valid_person_ids)
            line_core = line_ancestors | line_desc
            line_spouses = _collect_spouses(line_core, spouses_of, valid_person_ids)
            line_included = line_core | line_spouses

            for pid in line_included:
                if pid in person_lines_sets:
                    person_lines_sets[pid].add(line_name)

            if not disconnected_seeds:
                status = "connected"
            elif reachable_seeds:
                status = "partial"
            else:
                status = "disconnected"

            line_metadata.append(
                {
                    "disconnected_seed_ids": disconnected_seeds,
                    "line_name": line_name,
                    "reachable_seed_ids": reachable_seeds,
                    "seed_ancestor_ids": seed_ids,
                    "status": status,
                }
            )

        person_lines: dict[str, list[str]] = {
            str(pid): sorted(person_lines_sets[pid]) for pid in sorted(included_ids)
        }
        lines_report: list[dict[str, Any]] = []
        for meta in line_metadata:
            line_name = meta["line_name"]
            attributed_ids = [
                pid for pid in sorted(included_ids) if line_name in person_lines_sets[pid]
            ]
            lines_report.append(
                {
                    "disconnected_seed_ids": meta["disconnected_seed_ids"],
                    "included_count": len(attributed_ids),
                    "included_person_ids": attributed_ids,
                    "line_name": line_name,
                    "reachable_seed_ids": meta["reachable_seed_ids"],
                    "seed_ancestor_ids": meta["seed_ancestor_ids"],
                    "status": meta["status"],
                }
            )

        # Rule 7: Classification
        direct_ancestors = (strict_ancestors | all_seed_ids) - (
            set() if root_id in strict_ancestors else {root_id}
        )
        by_classification: Counter[str] = Counter({cls: 0 for cls in CLASSIFICATION_PRIORITY})
        person_classifications: dict[str, dict[str, Any]] = {}
        for pid in sorted(included_ids):
            applied: list[str] = []
            if pid == root_id:
                applied.append("root")
            if pid in direct_ancestors:
                applied.append("direct_ancestor")
            if pid in descendants_strict:
                applied.append("descendant")
            if pid in spouse_included:
                applied.append("spouse")
            primary = next(cls for cls in CLASSIFICATION_PRIORITY if cls in applied)
            by_classification[primary] += 1
            person_classifications[str(pid)] = {
                "all": applied,
                "lines": person_lines[str(pid)],
                "primary": primary,
            }

        # Cycles, double descent, and held persons
        cycles = _find_cycles_in_subgraph(core_included, children_of)
        double_descent = _compute_double_descent(
            ancestor_universe, core_included, parents_of, children_of
        )

        ev_starts = {root_id} | disconnected_seed_ids
        ev_strict_ancestors, _ = _collect_upward(
            ev_starts, parents_of, valid_person_ids, evidenced_only=True
        )
        ev_ancestors = ev_starts | ev_strict_ancestors
        ev_core = ev_ancestors | _collect_downward(
            ev_ancestors,
            children_of,
            valid_person_ids,
            evidenced_only=True,
        )
        ev_spouses = _collect_spouses(ev_core, spouses_of, valid_person_ids, evidenced_only=True)
        proven_ids = ev_core | ev_spouses

        held = _compute_held_persons(
            ev_starts=ev_starts,
            included_ids=included_ids,
            proven_ids=proven_ids,
            parents_of=parents_of,
            children_of=children_of,
            spouses_of=spouses_of,
            person_names=person_names,
        )

        # Materialize all source table rows before writing output DB
        table_rows: dict[str, list[tuple[Any, ...]]] = {}
        for meta in schema["tables"]:
            table_rows[meta["name"]] = _fetch_all_table_rows(src_conn, meta)
    finally:
        src_conn.close()

    # Determine included fact_ids first (if facts table exists) so citations can filter by fact_id
    included_fact_ids: set[int] = set()
    if "facts" in table_map:
        facts_cols = table_map["facts"]["columns"]
        fid_idx = facts_cols.index("fact_id")
        pid_idx = facts_cols.index("person_id")
        for row in table_rows["facts"]:
            if row[pid_idx] in included_ids and row[fid_idx] is not None:
                included_fact_ids.add(row[fid_idx])

    dropped_edges: list[dict[str, Any]] = []
    copied_counts: dict[str, int] = {}

    out_db_path.parent.mkdir(parents=True, exist_ok=True)
    out_conn = sqlite3.connect(str(out_db_path))
    try:
        out_cur = out_conn.cursor()
        out_cur.execute("PRAGMA foreign_keys = OFF")

        for meta in schema["tables"]:
            out_cur.execute(meta["sql"])

        for meta in schema["tables"]:
            tname = meta["name"]
            cols = meta["columns"]
            strategy = meta["strategy"]
            src_rows = table_rows[tname]
            filtered_rows: list[tuple[Any, ...]] = []

            if strategy == "by_person_id":
                pid_idx = cols.index("person_id")
                filtered_rows = [r for r in src_rows if r[pid_idx] in included_ids]
            elif strategy == "by_endpoints":
                a_idx = cols.index("person_a_id")
                b_idx = cols.index("person_b_id")
                id_idx = cols.index("id") if "id" in cols else None
                type_idx = cols.index("relationship_type") if "relationship_type" in cols else None
                for row_num, r in enumerate(src_rows, start=1):
                    a_val = r[a_idx]
                    b_val = r[b_idx]
                    a_in = a_val in included_ids
                    b_in = b_val in included_ids
                    if a_in and b_in:
                        filtered_rows.append(r)
                    elif a_in != b_in:
                        dropped_edges.append(
                            {
                                "excluded_endpoint_id": b_val if a_in else a_val,
                                "included_endpoint_id": a_val if a_in else b_val,
                                "person_a_id": a_val,
                                "person_b_id": b_val,
                                "relationship_id": r[id_idx] if id_idx is not None else row_num,
                                "relationship_type": r[type_idx] if type_idx is not None else None,
                                "table": tname,
                            }
                        )
            elif strategy == "citations_by_fact":
                fid_idx = cols.index("fact_id")
                filtered_rows = [r for r in src_rows if r[fid_idx] in included_fact_ids]
            elif strategy == "whole_table":
                filtered_rows = list(src_rows)

            if filtered_rows:
                placeholders = ", ".join("?" for _ in cols)
                col_list = ", ".join(quote_ident(c) for c in cols)
                out_cur.executemany(
                    f"INSERT INTO {quote_ident(tname)} ({col_list}) VALUES ({placeholders})",
                    filtered_rows,
                )
            copied_counts[tname] = len(filtered_rows)

        for idx_obj in schema["indexes_and_views"]:
            out_cur.execute(idx_obj["sql"])

        out_conn.commit()
    except Exception:
        out_conn.close()
        if out_db_path.exists():
            out_db_path.unlink()
        raise
    out_conn.close()

    dropped_edges.sort(
        key=lambda e: (
            e["table"],
            0 if e["relationship_id"] is None else 1,
            e["relationship_id"] or 0,
        )
    )
    disconnected_line_seeds.sort(key=lambda item: (item["line_name"], item["person_id"]))

    # AC-8: Independent completeness verification on the written output DB
    left_behind = find_left_behind_persons(source_db_path, seeds_path, out_db_path)

    rel_dropped_one_endpoint = sum(
        1 for edge in dropped_edges if edge["table"] == "relationships"
    )

    report = {
        "counts": {
            "by_classification": {cls: by_classification[cls] for cls in CLASSIFICATION_PRIORITY},
            "citations_copied": copied_counts.get("citations", 0),
            "facts_copied": copied_counts.get("facts", 0),
            "persons_excluded": len(excluded_ids),
            "persons_in_source": len(valid_person_ids),
            "persons_included": len(included_ids),
            "relationships_copied": copied_counts.get("relationships", 0),
            "relationships_dropped_one_endpoint": rel_dropped_one_endpoint,
            "tables_copied": dict(sorted(copied_counts.items())),
        },
        "cycles": cycles,
        "disconnected_line_seeds": disconnected_line_seeds,
        "double_descent": double_descent,
        "dropped_edges": dropped_edges,
        "excluded_person_ids": excluded_ids,
        "excluded_summary": {
            "count": len(excluded_ids),
            "person_ids": excluded_ids,
        },
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "held": held,
        "left_behind": left_behind,
        "lines": lines_report,
        "person_classifications": person_classifications,
        "person_lines": person_lines,
        "seed_file_sha256": seed_sha256,
        "source_db_sha256": source_sha256,
        "unhandled_tables": [],
        "unused_relationship_types": graph["unused_relationship_types"],
    }
    _write_report(resolved_report_path, report)
    return report


def parse_args(argv: list[str] | None = None) -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Read-only direct-line extraction engine for Archive 2."
    )
    parser.add_argument(
        "--source",
        required=True,
        type=Path,
        help="Path to the source SQLite archive database (opened read-only).",
    )
    parser.add_argument(
        "--seeds",
        required=True,
        type=Path,
        help="Path to the JSON seed file specifying root_person_id and lines.",
    )
    parser.add_argument(
        "--out",
        required=True,
        type=Path,
        help="Path for the new output SQLite database (must not already exist).",
    )
    parser.add_argument(
        "--report",
        required=False,
        type=Path,
        default=None,
        help="Optional override path for extraction_report.json (defaults beside --out).",
    )
    return parser.parse_args(argv)


def main(argv: list[str] | None = None) -> int:
    args = parse_args(argv)
    try:
        report = run_extraction(
            source_db_path=args.source,
            seeds_path=args.seeds,
            out_db_path=args.out,
            report_path=args.report,
        )
    except (FileNotFoundError, FileExistsError, SeedValidationError, UnhandledTablesError, ExtractionError) as exc:
        print(f"ERROR: {exc}", file=sys.stderr)
        return 1

    print(
        f"Extraction complete: {report['counts']['persons_included']} of "
        f"{report['counts']['persons_in_source']} persons included; "
        f"left_behind={len(report['left_behind'])}"
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
