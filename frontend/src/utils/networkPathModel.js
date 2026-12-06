/**
 * Pure shortest-path search and negative classification for Network Overhaul Stage 3.
 * Strictly DOM-free so React components and Node verification scripts run identical logic.
 *
 * Tier rules (Section 4.3):
 * - Default search space: documented edges only.
 * - With `includeCompiled: true`: documented + compiled edges.
 * - Asserted edges are NEVER used in a returned path.
 * - Uncapped breadth-first search with deterministic neighbor ordering (name, id).
 */

import {
  TIER_ORDER,
  buildAdjacencyIndex,
  computeNodeBounds,
  formatPersonYears,
  isPersonLiving,
} from './networkGraphModel.js';

/**
 * Describe an edge step in plain words with direction from `fromNode` to `toNode`.
 */
export function describeRelationshipStep(fromNode, toNode, edge) {
  if (!fromNode || !toNode || !edge) return '';
  if (edge.parent_child) {
    if (edge.parent_child.parent === fromNode.id) {
      return `${fromNode.name}, parent of ${toNode.name}`;
    }
    if (edge.parent_child.child === fromNode.id) {
      return `${fromNode.name}, child of ${toNode.name}`;
    }
  }
  if (edge.spouse) {
    return `${fromNode.name}, spouse of ${toNode.name}`;
  }
  const types = (edge.relationship_types || []).join(', ') || 'connected';
  return `${fromNode.name}, related (${types}) to ${toNode.name}`;
}

/**
 * Pick the highest-priority underlying row for summary display.
 */
export function selectBestEvidenceRow(edge) {
  const rows = edge?.rows || [];
  if (rows.length === 0) return null;
  const sorted = [...rows].sort((a, b) => {
    const ra = TIER_ORDER[a.class] ?? 99;
    const rb = TIER_ORDER[b.class] ?? 99;
    if (ra !== rb) return ra - rb;
    return a.id - b.id;
  });
  return sorted[0];
}

function buildFallbackNode(fallbackPerson, id) {
  if (!fallbackPerson) return null;
  return {
    id: Number(id),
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
  };
}

function runShortestBfs(adj, nodeById, startId, targetId, allowedTiers) {
  const dist = new Map();
  const pathCount = new Map();
  const parentEdge = new Map();

  dist.set(startId, 0);
  pathCount.set(startId, 1);

  const queue = [startId];
  let qIdx = 0;

  while (qIdx < queue.length) {
    const u = queue[qIdx++];
    const uDist = dist.get(u);
    if (dist.has(targetId) && uDist >= dist.get(targetId)) continue;

    const neighbors = (adj.get(u) || [])
      .filter(({ edge }) => allowedTiers.has(edge.class))
      .slice()
      .sort((a, b) => {
        const na = (nodeById.get(a.neighborId)?.name || '').toLowerCase();
        const nb = (nodeById.get(b.neighborId)?.name || '').toLowerCase();
        if (na !== nb) return na < nb ? -1 : 1;
        return a.neighborId - b.neighborId;
      });

    for (const { neighborId: v, edge } of neighbors) {
      const nextDist = uDist + 1;
      if (!dist.has(v)) {
        dist.set(v, nextDist);
        pathCount.set(v, pathCount.get(u));
        parentEdge.set(v, { prev: u, edge });
        queue.push(v);
      } else if (dist.get(v) === nextDist) {
        pathCount.set(v, pathCount.get(v) + pathCount.get(u));
      }
    }
  }

  if (!dist.has(targetId)) {
    return null;
  }

  const nodeIds = [];
  const edgeChain = [];
  let cur = targetId;
  while (cur !== startId) {
    nodeIds.push(cur);
    const link = parentEdge.get(cur);
    edgeChain.push({ from: link.prev, to: cur, edge: link.edge });
    cur = link.prev;
  }
  nodeIds.push(startId);
  nodeIds.reverse();
  edgeChain.reverse();

  return {
    nodeIds,
    edgeChain,
    shortestPathCount: pathCount.get(targetId) || 1,
  };
}

/**
 * Deterministic horizontal chain coordinates for the Stage 3 mini path graph.
 */
function buildPathMiniGraph(pathNodes, steps) {
  const spacing = pathNodes.length > 6 ? 190 : 215;
  const offset = ((pathNodes.length - 1) * spacing) / 2;
  const positioned = pathNodes.map((n, idx) => ({
    ...n,
    x: Math.round((idx * spacing - offset) * 100) / 100,
    y: idx % 2 === 0 ? 0 : (pathNodes.length > 4 ? 18 : 0),
    pathIndex: idx,
  }));
  const posMap = new Map(positioned.map((n) => [n.id, n]));
  const edges = steps.map((s) => ({
    ...s.edge,
    id: `step-${s.index}-${s.fromNode.id}-${s.toNode.id}`,
    sourceNode: posMap.get(s.edge.source),
    targetNode: posMap.get(s.edge.target),
  }));
  return {
    nodes: positioned,
    edges,
    bounds: computeNodeBounds(positioned, { padX: 130, padY: 95 }),
  };
}

/**
 * Compute shortest tiered kinship path (or honest negative classification) between two people.
 */
export function findKinshipPath(
  doc,
  fromId,
  toId,
  {
    includeCompiled = false,
    fromFallback = null,
    toFallback = null,
  } = {}
) {
  const numFrom = Number(fromId);
  const numTo = Number(toId);
  const rawNodes = doc?.nodes || [];
  const rawEdges = doc?.edges || [];
  const nodeById = new Map(rawNodes.map((n) => [n.id, n]));
  const { adj, uniqueEdges } = buildAdjacencyIndex(rawEdges);

  const fromNode = nodeById.get(numFrom) || buildFallbackNode(fromFallback, numFrom);
  const toNode = nodeById.get(numTo) || buildFallbackNode(toFallback, numTo);

  if (!fromNode || !toNode) {
    return {
      status: 'missing_endpoint',
      fromNode,
      toNode,
      includeCompiled,
    };
  }

  if (numFrom === numTo) {
    return {
      status: 'same_person',
      fromNode,
      toNode,
      includeCompiled,
    };
  }

  const allowedTiers = includeCompiled
    ? new Set(['documented', 'compiled'])
    : new Set(['documented']);
  const tierSpaceLabel = includeCompiled
    ? 'documented + compiled links'
    : 'documented links only';

  // Only search allowed tiers if both endpoints actually exist in the graph
  if (nodeById.has(numFrom) && nodeById.has(numTo)) {
    const found = runShortestBfs(adj, nodeById, numFrom, numTo, allowedTiers);
    if (found) {
      const pathNodes = found.nodeIds.map((id) => nodeById.get(id));
      const steps = found.edgeChain.map((item, idx) => {
        const fNode = nodeById.get(item.from);
        const tNode = nodeById.get(item.to);
        return {
          index: idx + 1,
          fromNode: fNode,
          toNode: tNode,
          edge: item.edge,
          tier: item.edge.class,
          description: describeRelationshipStep(fNode, tNode, item.edge),
          bestRow: selectBestEvidenceRow(item.edge),
          yearsSummary: {
            from: formatPersonYears(fNode, fNode),
            to: formatPersonYears(tNode, tNode),
          },
        };
      });

      return {
        status: 'found',
        fromNode,
        toNode,
        includeCompiled,
        tierSpaceLabel,
        pathNodes,
        steps,
        stepCount: steps.length,
        shortestPathCount: found.shortestPathCount,
        miniGraph: buildPathMiniGraph(pathNodes, steps),
      };
    }

    // Check whether ANY all-tier route exists (documented + compiled + asserted)
    const allTiers = new Set(['documented', 'compiled', 'asserted']);
    const anyRoute = runShortestBfs(adj, nodeById, numFrom, numTo, allTiers);
    if (anyRoute) {
      const u = Math.min(numFrom, numTo);
      const v = Math.max(numFrom, numTo);
      const directEdge =
        uniqueEdges.find((e) => Math.min(e.source, e.target) === u && Math.max(e.source, e.target) === v) ||
        null;

      const unprovenTies = [];
      for (const item of anyRoute.edgeChain) {
        if (item.edge.class === 'asserted' || (!includeCompiled && item.edge.class === 'compiled')) {
          const fNode = nodeById.get(item.from);
          const tNode = nodeById.get(item.to);
          unprovenTies.push({
            fromNode: fNode,
            toNode: tNode,
            edge: item.edge,
            tier: item.edge.class,
            description: describeRelationshipStep(fNode, tNode, item.edge),
            bestRow: selectBestEvidenceRow(item.edge),
          });
        }
      }

      const explanation = includeCompiled
        ? 'The pair is connected only through unproven links. No route uses only documented and compiled links; proof is missing at the documented level for every route.'
        : 'The pair is connected only through unproven links. At least one link in every route between these people rests on a tree or compiled assertion rather than a record.';

      return {
        status: 'only_unproven',
        fromNode,
        toNode,
        includeCompiled,
        tierSpaceLabel,
        explanation,
        directAssertedEdge: directEdge && directEdge.class === 'asserted' ? {
          fromNode,
          toNode,
          edge: directEdge,
          description: describeRelationshipStep(fromNode, toNode, directEdge),
          bestRow: selectBestEvidenceRow(directEdge),
        } : null,
        unprovenTies,
        witnessHopCount: anyRoute.edgeChain.length,
      };
    }
  }

  return {
    status: 'no_connection',
    fromNode,
    toNode,
    includeCompiled,
    tierSpaceLabel,
    fromSurname: fromNode.surname || null,
    toSurname: toNode.surname || null,
  };
}
