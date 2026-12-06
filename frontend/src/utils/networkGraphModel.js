/**
 * Pure graph model, aggregation fallback, documented-first BFS expansion,
 * deterministic layout, and living-person formatting helpers for Network Stage 2.
 *
 * Strictly DOM-free so both React components and Node verification scripts
 * execute the exact same algorithms.
 */

export const TIER_ORDER = {
  documented: 0,
  compiled: 1,
  asserted: 2,
};

export const MAX_OVERVIEW_CLANS = 40;
export const MIN_CLAN_PERSONS = 5;
export const MAX_FOCUS_NODES = 150;
export const MAX_FOCUS_DEPTH = 3;

export const ZOOM_BOUNDS = {
  minScale: 0.15,
  maxScale: 2.8,
  fitMaxScale: 1.45,
};

/**
 * Determine whether a person record should be treated as living.
 * Prefers the authoritative `is_living` flag from documented-links.json and
 * falls back to the archive living heuristic for summary-only records.
 */
export function isPersonLiving(record, docNode = null, currentYear = new Date().getFullYear()) {
  if (docNode && typeof docNode.is_living === 'boolean') {
    return docNode.is_living;
  }
  if (record && typeof record.is_living === 'boolean') {
    return record.is_living;
  }
  if (!record) return false;
  const name = String(record.name || '').toLowerCase();
  const notes = String(record.notes || '').toLowerCase();
  if (name.includes('living') || notes.includes('living')) return true;
  if (record.death && String(record.death).trim()) return false;
  if (record.death_info && String(record.death_info).trim()) return false;
  if (record.death_year != null) return false;
  if (record.birth_year != null) {
    return currentYear - Number(record.birth_year) <= 110;
  }
  return false;
}

/**
 * Format birth/death years while enforcing the living-people privacy rule (G14):
 * never display any year when `is_living` is true.
 */
export function formatPersonYears(record, docNode = null) {
  if (!record && !docNode) return '';
  if (isPersonLiving(record, docNode)) return '';
  const src = docNode || record;
  const by = src?.birth_year ?? record?.birth_year ?? null;
  const dy = src?.death_year ?? record?.death_year ?? null;
  if (by != null && dy != null) return `${by}–${dy}`;
  if (by != null) return `b. ${by}`;
  if (dy != null) return `d. ${dy}`;
  return '';
}

/**
 * Compute clan and clan-pair aggregates from nodes and edges.
 * Used as fallback if `doc.aggregates` is omitted.
 */
export function computeClientAggregates(nodes = [], edges = []) {
  const tiers = ['documented', 'compiled', 'asserted'];
  const nodeSurname = new Map();
  const clans = new Map();

  for (const n of nodes) {
    const surname = (n.surname && String(n.surname).trim()) || 'Other';
    nodeSurname.set(n.id, surname);
    if (!clans.has(surname)) {
      clans.set(surname, {
        surname,
        persons: 0,
        documented_links: 0,
        compiled_links: 0,
        asserted_links: 0,
        internal_documented_links: 0,
        internal_compiled_links: 0,
        internal_asserted_links: 0,
      });
    }
    clans.get(surname).persons += 1;
  }

  const pairs = new Map();
  const seenEdgePairs = new Set();
  for (const e of edges) {
    const cls = e.class;
    if (!tiers.includes(cls)) continue;
    const u = Math.min(e.source, e.target);
    const v = Math.max(e.source, e.target);
    const edgeKey = `${u}:${v}`;
    if (seenEdgePairs.has(edgeKey)) continue;
    seenEdgePairs.add(edgeKey);

    const sa = nodeSurname.get(e.source);
    const sb = nodeSurname.get(e.target);
    if (!sa || !sb) continue;

    if (sa === sb) {
      const c = clans.get(sa);
      c[`${cls}_links`] += 1;
      c[`internal_${cls}_links`] += 1;
    } else {
      clans.get(sa)[`${cls}_links`] += 1;
      clans.get(sb)[`${cls}_links`] += 1;
      const a = sa < sb ? sa : sb;
      const b = sa < sb ? sb : sa;
      const pKey = `${a}\0${b}`;
      if (!pairs.has(pKey)) {
        pairs.set(pKey, { a, b, documented: 0, compiled: 0, asserted: 0 });
      }
      pairs.get(pKey)[cls] += 1;
    }
  }

  const cmpAsc = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
  return {
    clans: [...clans.values()].sort((x, y) => cmpAsc(x.surname, y.surname)),
    clan_pairs: [...pairs.values()].sort((x, y) =>
      x.a !== y.a ? cmpAsc(x.a, y.a) : cmpAsc(x.b, y.b)
    ),
  };
}

/**
 * Deterministic concentric placement for up to 40 clan nodes.
 */
export function layoutOverviewClans(clansShown) {
  if (!clansShown || clansShown.length === 0) return [];
  const total = clansShown.length;
  const ringConfigs = [
    { count: Math.min(8, total), radius: 220, phase: -Math.PI / 2 },
    { count: Math.min(14, Math.max(0, total - 8)), radius: 440, phase: -Math.PI / 2 + Math.PI / 14 },
    { count: Math.max(0, total - 22), radius: 660, phase: -Math.PI / 2 + Math.PI / 18 },
  ];

  const positioned = [];
  let idx = 0;
  for (const ring of ringConfigs) {
    if (ring.count <= 0) continue;
    const effectiveRadius = total <= 10 ? 240 : ring.radius;
    for (let i = 0; i < ring.count; i++) {
      const clan = clansShown[idx++];
      const angle = total === 1 ? 0 : ring.phase + (2 * Math.PI * i) / ring.count;
      const rNode = 22 + Math.min(24, Math.sqrt(Math.max(0, clan.documented_links)) * 3.1);
      positioned.push({
        ...clan,
        x: Math.round(Math.cos(angle) * effectiveRadius * 100) / 100,
        y: Math.round(Math.sin(angle) * effectiveRadius * 100) / 100,
        nodeRadius: Math.round(rNode * 10) / 10,
      });
    }
  }
  return positioned;
}

/**
 * Build Overview graph data: clans >= 5 persons, top 40 by documented degree,
 * deterministic layout, and tier-filtered clan-pair edges.
 */
export function buildOverviewModel(doc, { showCompiled = true, showAsserted = false } = {}) {
  const nodes = doc?.nodes || [];
  const edges = doc?.edges || [];
  const rawAgg = doc?.aggregates?.clans && doc?.aggregates?.clan_pairs
    ? doc.aggregates
    : computeClientAggregates(nodes, edges);

  const allClans = rawAgg.clans || [];
  const eligible = allClans
    .filter((c) => c.persons >= MIN_CLAN_PERSONS)
    .sort((a, b) => {
      if (b.documented_links !== a.documented_links) return b.documented_links - a.documented_links;
      if (b.persons !== a.persons) return b.persons - a.persons;
      return a.surname.localeCompare(b.surname);
    });

  const shownClansRaw = eligible.slice(0, MAX_OVERVIEW_CLANS);
  const shownNodes = layoutOverviewClans(shownClansRaw);
  const shownSet = new Set(shownNodes.map((c) => c.surname));
  const nodeMap = new Map(shownNodes.map((c) => [c.surname, c]));

  const visibleEdges = [];
  const allShownPairs = [];
  const seenPairs = new Set();

  for (const pair of rawAgg.clan_pairs || []) {
    if (!shownSet.has(pair.a) || !shownSet.has(pair.b)) continue;
    const key = `${pair.a}\0${pair.b}`;
    if (seenPairs.has(key)) continue;
    seenPairs.add(key);

    let strongestVisible = null;
    if (pair.documented > 0) strongestVisible = 'documented';
    else if (showCompiled && pair.compiled > 0) strongestVisible = 'compiled';
    else if (showAsserted && pair.asserted > 0) strongestVisible = 'asserted';

    const strongestOverall = pair.documented > 0
      ? 'documented'
      : pair.compiled > 0
        ? 'compiled'
        : 'asserted';

    const enriched = {
      ...pair,
      id: `${pair.a}__${pair.b}`,
      class: strongestOverall,
      visibleClass: strongestVisible,
      sourceNode: nodeMap.get(pair.a),
      targetNode: nodeMap.get(pair.b),
    };
    allShownPairs.push(enriched);
    if (strongestVisible) {
      visibleEdges.push({
        ...enriched,
        class: strongestVisible,
      });
    }
  }

  return {
    nodes: shownNodes,
    edges: visibleEdges,
    allShownPairs,
    allClans,
    totalEligibleClans: eligible.length,
    totalClansInExport: allClans.length,
    bounds: computeNodeBounds(shownNodes, { padX: 110, padY: 95 }),
  };
}

/**
 * Deduplicate unordered edges and index adjacency by person ID.
 */
export function buildAdjacencyIndex(edges = []) {
  const adj = new Map();
  const uniqueEdges = [];
  const seenPairs = new Set();

  for (const e of edges) {
    const u = Math.min(e.source, e.target);
    const v = Math.max(e.source, e.target);
    const key = `${u}:${v}`;
    if (seenPairs.has(key)) continue;
    seenPairs.add(key);
    uniqueEdges.push(e);

    if (!adj.has(e.source)) adj.set(e.source, []);
    if (!adj.has(e.target)) adj.set(e.target, []);
    adj.get(e.source).push({ neighborId: e.target, edge: e });
    adj.get(e.target).push({ neighborId: e.source, edge: e });
  }
  return { adj, uniqueEdges };
}

/**
 * Build deterministic Focus View neighborhood (depth 1..3, documented-first BFS,
 * hard-capped at 150 nodes, pair-unique edges, deterministic concentric coordinates).
 */
export function buildFocusModel(
  doc,
  focalId,
  {
    depth = 1,
    showAsserted = false,
    fallbackPerson = null,
  } = {}
) {
  const clampedDepth = Math.max(1, Math.min(MAX_FOCUS_DEPTH, Number(depth) || 1));
  const rawNodes = doc?.nodes || [];
  const rawEdges = doc?.edges || [];
  const nodeById = new Map(rawNodes.map((n) => [n.id, n]));
  const { adj, uniqueEdges } = buildAdjacencyIndex(rawEdges);

  const numericFocalId = Number(focalId);
  const focalDocNode = nodeById.get(numericFocalId) || null;

  if (!focalDocNode && !fallbackPerson) {
    return {
      found: false,
      focalNode: null,
      nodes: [],
      edges: [],
      allSetEdges: [],
      hiddenAssertedCount: 0,
      truncated: false,
      depth: clampedDepth,
      isEmptyNeighborhood: true,
      bounds: { minX: -200, maxX: 200, minY: -140, maxY: 140, width: 400, height: 280 },
    };
  }

  if (!focalDocNode && fallbackPerson) {
    const isolatedNode = {
      id: numericFocalId,
      name: fallbackPerson.name,
      surname: fallbackPerson.surname || 'Other',
      birth_year: fallbackPerson.birth_year ?? null,
      death_year: fallbackPerson.death_year ?? null,
      is_living: isPersonLiving(fallbackPerson, null),
      evidence_level: fallbackPerson.evidence_level ?? 1,
      flags: fallbackPerson.flags || [],
      fact_count: fallbackPerson.fact_count ?? 0,
      citation_count: fallbackPerson.citation_count ?? 0,
      persona_count: fallbackPerson.persona_count ?? 0,
      ring: 0,
      connectTier: 'focal',
      x: 0,
      y: 0,
    };
    return {
      found: true,
      focalNode: isolatedNode,
      nodes: [isolatedNode],
      edges: [],
      allSetEdges: [],
      hiddenAssertedCount: 0,
      truncated: false,
      depth: clampedDepth,
      isEmptyNeighborhood: true,
      bounds: computeNodeBounds([isolatedNode], { padX: 140, padY: 100 }),
    };
  }

  // Documented-first BFS ring expansion capped at MAX_FOCUS_NODES (150)
  const visited = new Map(); // id -> { ring, connectTier }
  visited.set(numericFocalId, { ring: 0, connectTier: 'focal' });
  let frontier = [numericFocalId];
  let truncated = false;

  for (let d = 1; d <= clampedDepth; d++) {
    if (frontier.length === 0) break;
    const candidates = new Map(); // neighborId -> best connectTier

    for (const u of frontier) {
      for (const { neighborId, edge } of adj.get(u) || []) {
        if (visited.has(neighborId)) continue;
        const tier = edge.class;
        const prev = candidates.get(neighborId);
        if (!prev || TIER_ORDER[tier] < TIER_ORDER[prev]) {
          candidates.set(neighborId, tier);
        }
      }
    }

    const sortedCandidates = [...candidates.entries()].sort(([idA, tierA], [idB, tierB]) => {
      if (TIER_ORDER[tierA] !== TIER_ORDER[tierB]) return TIER_ORDER[tierA] - TIER_ORDER[tierB];
      const nameA = (nodeById.get(idA)?.name || '').toLowerCase();
      const nameB = (nodeById.get(idB)?.name || '').toLowerCase();
      if (nameA !== nameB) return nameA.localeCompare(nameB);
      return idA - idB;
    });

    const nextFrontier = [];
    for (const [nid, tier] of sortedCandidates) {
      if (visited.size >= MAX_FOCUS_NODES) {
        truncated = true;
        break;
      }
      visited.set(nid, { ring: d, connectTier: tier });
      nextFrontier.push(nid);
    }

    if (truncated) break;
    frontier = nextFrontier;
  }

  // Group kept nodes by ring for deterministic radial placement
  const rings = new Map();
  for (const [id, meta] of visited.entries()) {
    if (!rings.has(meta.ring)) rings.set(meta.ring, []);
    rings.get(meta.ring).push({ id, ...meta });
  }

  const positionedNodes = [];
  let prevRadius = 0;

  for (let d = 0; d <= clampedDepth; d++) {
    const items = rings.get(d) || [];
    if (items.length === 0) continue;

    if (d === 0) {
      const baseNode = nodeById.get(items[0].id);
      positionedNodes.push({
        ...baseNode,
        ring: 0,
        connectTier: 'focal',
        x: 0,
        y: 0,
      });
      continue;
    }

    items.sort((a, b) => {
      if (TIER_ORDER[a.connectTier] !== TIER_ORDER[b.connectTier]) {
        return TIER_ORDER[a.connectTier] - TIER_ORDER[b.connectTier];
      }
      const nA = (nodeById.get(a.id)?.name || '').toLowerCase();
      const nB = (nodeById.get(b.id)?.name || '').toLowerCase();
      if (nA !== nB) return nA.localeCompare(nB);
      return a.id - b.id;
    });

    const minSpacing = items.length > 24 ? 168 : 185;
    const circumRadius = (items.length * minSpacing) / (2 * Math.PI);
    const radius = Math.max(prevRadius + 225, d * 235, circumRadius);
    prevRadius = radius;
    const phase = -Math.PI / 2 + (d % 2 === 0 ? Math.PI / Math.max(6, items.length) : 0);

    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      const baseNode = nodeById.get(item.id);
      const angle = items.length === 1 ? -Math.PI / 2 : phase + (2 * Math.PI * i) / items.length;
      positionedNodes.push({
        ...baseNode,
        ring: d,
        connectTier: item.connectTier,
        x: Math.round(Math.cos(angle) * radius * 100) / 100,
        y: Math.round(Math.sin(angle) * radius * 100) / 100,
      });
    }
  }

  // Deterministic node ordering by id for downstream assertions & stability
  positionedNodes.sort((a, b) => a.id - b.id);
  const posMap = new Map(positionedNodes.map((n) => [n.id, n]));

  const allSetEdges = [];
  const visibleEdges = [];
  let hiddenAssertedCount = 0;

  for (const e of uniqueEdges) {
    if (!posMap.has(e.source) || !posMap.has(e.target)) continue;
    const enriched = {
      ...e,
      id: `${Math.min(e.source, e.target)}-${Math.max(e.source, e.target)}`,
      sourceNode: posMap.get(e.source),
      targetNode: posMap.get(e.target),
    };
    allSetEdges.push(enriched);
    if (e.class === 'asserted' && !showAsserted) {
      hiddenAssertedCount += 1;
    } else {
      visibleEdges.push(enriched);
    }
  }

  return {
    found: true,
    focalNode: posMap.get(numericFocalId),
    nodes: positionedNodes,
    edges: visibleEdges,
    allSetEdges,
    hiddenAssertedCount,
    truncated,
    depth: clampedDepth,
    isEmptyNeighborhood: allSetEdges.length === 0,
    bounds: computeNodeBounds(positionedNodes, { padX: 135, padY: 95 }),
  };
}

/**
 * Compute axis-aligned bounding box around positioned nodes with generous label padding.
 */
export function computeNodeBounds(nodes, { padX = 120, padY = 90 } = {}) {
  if (!nodes || nodes.length === 0) {
    return { minX: -200, maxX: 200, minY: -140, maxY: 140, width: 400, height: 280 };
  }
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const n of nodes) {
    if (n.x < minX) minX = n.x;
    if (n.x > maxX) maxX = n.x;
    if (n.y < minY) minY = n.y;
    if (n.y > maxY) maxY = n.y;
  }
  minX -= padX;
  maxX += padX;
  minY -= padY;
  maxY += padY;
  return {
    minX,
    maxX,
    minY,
    maxY,
    width: Math.max(200, maxX - minX),
    height: Math.max(140, maxY - minY),
  };
}

/**
 * Compute deterministic fit-to-screen transform { tx, ty, scale } placing
 * every rendered node safely inside the viewport.
 */
export function computeFitTransform(bounds, viewportWidth, viewportHeight) {
  const vw = Math.max(240, Number(viewportWidth) || 960);
  const vh = Math.max(240, Number(viewportHeight) || 600);
  const pad = 28;
  const rawScale = Math.min(
    (vw - pad * 2) / bounds.width,
    (vh - pad * 2) / bounds.height
  );
  const scale = Math.max(ZOOM_BOUNDS.minScale, Math.min(ZOOM_BOUNDS.fitMaxScale, rawScale));
  const cx = (bounds.minX + bounds.maxX) / 2;
  const cy = (bounds.minY + bounds.maxY) / 2;
  return {
    scale,
    tx: vw / 2 - cx * scale,
    ty: vh / 2 - cy * scale,
  };
}

/**
 * Clamp pan and zoom so consecutive zoom-ins or drags never produce an empty canvas.
 */
export function clampTransform(transform, bounds, viewportWidth, viewportHeight) {
  const vw = Math.max(240, Number(viewportWidth) || 960);
  const vh = Math.max(240, Number(viewportHeight) || 600);
  const scale = Math.max(ZOOM_BOUNDS.minScale, Math.min(ZOOM_BOUNDS.maxScale, transform.scale));

  const margin = 80;
  const minTx = margin - bounds.maxX * scale;
  const maxTx = vw - margin - bounds.minX * scale;
  const minTy = margin - bounds.maxY * scale;
  const maxTy = vh - margin - bounds.minY * scale;

  const tx = minTx <= maxTx
    ? Math.max(minTx, Math.min(maxTx, transform.tx))
    : (minTx + maxTx) / 2;
  const ty = minTy <= maxTy
    ? Math.max(minTy, Math.min(maxTy, transform.ty))
    : (minTy + maxTy) / 2;

  return { tx, ty, scale };
}

/**
 * Compute link tier summary counts for a single person from export edges.
 */
export function computePersonTierCounts(personId, edges = []) {
  const pid = Number(personId);
  const counts = { documented: 0, compiled: 0, asserted: 0 };
  for (const e of edges) {
    if (e.source === pid || e.target === pid) {
      if (counts[e.class] !== undefined) counts[e.class] += 1;
    }
  }
  return counts;
}

/**
 * Convert displayed Focus View nodes/edges to the legacy schema consumed by
 * `drawioPedigreeGenerator.js` (respecting G14 living-person year suppression).
 */
export function toDrawioGraphInputs(nodes = [], edges = []) {
  const nodesById = {};
  for (const n of nodes) {
    const years = formatPersonYears(n, n);
    nodesById[Number(n.id)] = {
      id: Number(n.id),
      label: n.name,
      name: n.name,
      yearsLabel: years,
      birth_info: isPersonLiving(n, n) ? '' : (n.birth_year != null ? String(n.birth_year) : ''),
      death_info: isPersonLiving(n, n) ? '' : (n.death_year != null ? String(n.death_year) : ''),
    };
  }

  const legacyEdges = [];
  for (const e of edges) {
    if (e.parent_child) {
      legacyEdges.push({
        from: Number(e.parent_child.parent),
        to: Number(e.parent_child.child),
        type: 'parent_of',
      });
    } else if (e.spouse) {
      legacyEdges.push({
        from: Number(e.source),
        to: Number(e.target),
        type: 'spouse',
      });
    }
  }
  return { nodesById, legacyEdges };
}
