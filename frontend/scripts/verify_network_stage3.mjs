#!/usr/bin/env node
/**
 * Independent verification suite for Network Overhaul Stage 3 (Path Finder + Profile link).
 * Exercises `frontend/src/utils/networkPathModel.js` over the real exported JSON files.
 * Exits non-zero on any failure.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { formatPersonYears } from '../src/utils/networkGraphModel.js';
import { findKinshipPath } from '../src/utils/networkPathModel.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const FRONTEND_DIR = path.resolve(__dirname, '..');
const DOC_PATH = path.join(FRONTEND_DIR, 'public', 'api', 'documented-links.json');
const SUMMARY_PATH = path.join(FRONTEND_DIR, 'public', 'api', 'persons_summary.json');

const doc = JSON.parse(fs.readFileSync(DOC_PATH, 'utf8'));
const summary = JSON.parse(fs.readFileSync(SUMMARY_PATH, 'utf8'));
const nodeMap = new Map(doc.nodes.map((n) => [n.id, n]));
const summaryMap = new Map(summary.map((p) => [p.id, p]));

const edgeLookup = new Map();
for (const e of doc.edges) {
  const key = `${Math.min(e.source, e.target)}:${Math.max(e.source, e.target)}`;
  edgeLookup.set(key, e);
}

function independentDocBfsDist(startId, targetId) {
  const adj = new Map();
  for (const e of doc.edges) {
    if (e.class !== 'documented') continue;
    if (!adj.has(e.source)) adj.set(e.source, []);
    if (!adj.has(e.target)) adj.set(e.target, []);
    adj.get(e.source).push(e.target);
    adj.get(e.target).push(e.source);
  }
  const dist = new Map([[startId, 0]]);
  const q = [startId];
  for (let i = 0; i < q.length; i++) {
    const u = q[i];
    if (u === targetId) return dist.get(u);
    for (const v of adj.get(u) || []) {
      if (!dist.has(v)) {
        dist.set(v, dist.get(u) + 1);
        q.push(v);
      }
    }
  }
  return null;
}

const results = [];
function check(name, cond, detail = '') {
  results.push({ name, ok: Boolean(cond), detail });
  console.log(`${cond ? 'PASS' : 'FAIL'}: ${name}${detail ? ` — ${detail}` : ''}`);
}

// 1. G8a: Documented path 490 -> 12019 (5 steps, exact chain 490 -> 6480 -> 11878 -> 9564 -> 10725 -> 12019)
{
  const res = findKinshipPath(doc, 490, 12019, { includeCompiled: false });
  const ids = (res.pathNodes || []).map((n) => n.id);
  const expectedIds = [490, 6480, 11878, 9564, 10725, 12019];
  const allDoc = (res.steps || []).every((s) => s.tier === 'documented');
  const validChain = (res.steps || []).every((s) => {
    const key = `${Math.min(s.fromNode.id, s.toNode.id)}:${Math.max(s.fromNode.id, s.toNode.id)}`;
    return edgeLookup.get(key)?.class === 'documented';
  });
  check(
    'G8a path 490->12019 is exact 5 documented steps matching sequence',
    res.status === 'found' &&
      res.stepCount === 5 &&
      JSON.stringify(ids) === JSON.stringify(expectedIds) &&
      allDoc &&
      validChain,
    `status=${res.status}, steps=${res.stepCount}, seq=${ids.join('->')}`
  );
}

// 2. G8b: Unproven-only negative 18 <-> 500 at BOTH toggle settings
{
  const rOff = findKinshipPath(doc, 18, 500, { includeCompiled: false });
  const rOn = findKinshipPath(doc, 18, 500, { includeCompiled: true });
  check(
    'G8b 18<->500 returns only_unproven at both toggle settings with direct asserted witness',
    rOff.status === 'only_unproven' &&
      rOn.status === 'only_unproven' &&
      rOff.directAssertedEdge?.edge?.class === 'asserted' &&
      rOn.directAssertedEdge?.edge?.class === 'asserted',
    `off=${rOff.status}(${rOff.directAssertedEdge?.edge?.class}), on=${rOn.status}(${rOn.directAssertedEdge?.edge?.class})`
  );
}

// 3. G8c: Compiled toggle 5921 <-> 11872 (amended B1/B2: 5921->5977->11872, multiplicity 4)
{
  const rOff = findKinshipPath(doc, 5921, 11872, { includeCompiled: false });
  const rOn = findKinshipPath(doc, 5921, 11872, { includeCompiled: true });
  const idsOn = (rOn.pathNodes || []).map((n) => n.id);
  const tiersOn = (rOn.steps || []).map((s) => s.tier);
  check(
    'G8c 5921<->11872 negative with compiled OFF; 2 steps (5921->5977->11872, multiplicity 4) with compiled ON',
    rOff.status === 'only_unproven' &&
      rOn.status === 'found' &&
      rOn.stepCount === 2 &&
      rOn.shortestPathCount === 4 &&
      JSON.stringify(idsOn) === JSON.stringify([5921, 5977, 11872]) &&
      tiersOn.includes('compiled'),
    `off=${rOff.status}, on=${rOn.status} (${idsOn.join('->')}, multiplicity=${rOn.shortestPathCount}, tiers=${tiersOn.join('+')})`
  );
}

// 4. G8d: No connection at all (8 <-> 9572) + isolated person test
{
  const rOff = findKinshipPath(doc, 8, 9572, { includeCompiled: false });
  const rOn = findKinshipPath(doc, 8, 9572, { includeCompiled: true });
  const isolated = summary.find((p) => !nodeMap.has(p.id));
  const rIso = findKinshipPath(doc, isolated.id, 490, {
    includeCompiled: true,
    fromFallback: summaryMap.get(isolated.id),
    toFallback: summaryMap.get(490),
  });
  check(
    'G8d 8<->9572 (and isolated person) return no_connection at both toggle settings',
    rOff.status === 'no_connection' &&
      rOn.status === 'no_connection' &&
      rIso.status === 'no_connection',
    `8<->9572 off=${rOff.status} on=${rOn.status}; isolated(${isolated.id})=${rIso.status}`
  );
}

// 5. Sample of >= 20 documented-connected pairs verified against independent BFS + chain integrity
{
  const docAdj = new Map();
  for (const e of doc.edges) {
    if (e.class !== 'documented') continue;
    if (!docAdj.has(e.source)) docAdj.set(e.source, []);
    if (!docAdj.has(e.target)) docAdj.set(e.target, []);
    docAdj.get(e.source).push(e.target);
    docAdj.get(e.target).push(e.source);
  }
  const seen = new Set();
  const comps = [];
  for (const id of [...docAdj.keys()].sort((a, b) => a - b)) {
    if (seen.has(id)) continue;
    const comp = [id];
    seen.add(id);
    for (let i = 0; i < comp.length; i++) {
      for (const nb of docAdj.get(comp[i]) || []) {
        if (!seen.has(nb)) {
          seen.add(nb);
          comp.push(nb);
        }
      }
    }
    if (comp.length >= 2) comps.push(comp);
  }

  // Deterministically draw 25 distinct pairs across documented components
  const pairs = [];
  for (let cIdx = 0; pairs.length < 25; cIdx++) {
    const comp = comps[cIdx % comps.length];
    const step = Math.floor(cIdx / comps.length) + 1;
    const a = comp[step % comp.length];
    const b = comp[(comp.length - 1 - step) % comp.length];
    if (a !== b && !pairs.some(([x, y]) => (x === a && y === b) || (x === b && y === a))) {
      pairs.push([a, b]);
    }
  }

  let allOk = true;
  for (const [a, b] of pairs) {
    const res = findKinshipPath(doc, a, b, { includeCompiled: false });
    const expDist = independentDocBfsDist(a, b);
    const stepsValid =
      res.status === 'found' &&
      res.stepCount === expDist &&
      res.steps.every((s) => {
        const key = `${Math.min(s.fromNode.id, s.toNode.id)}:${Math.max(s.fromNode.id, s.toNode.id)}`;
        return s.tier === 'documented' && edgeLookup.get(key)?.class === 'documented';
      });
    if (!stepsValid) {
      allOk = false;
      console.log(`  FAIL pair (${a}, ${b}): status=${res.status}, got=${res.stepCount}, exp=${expDist}`);
    }
  }
  check(
    '25 documented-connected pairs match independent BFS length and tier purity',
    pairs.length === 25 && allOk,
    `verified ${pairs.length} pairs across ${comps.length} documented components`
  );
}

// 6. G14: living-people year suppression in path steps
{
  const livingEdge = doc.edges.find(
    (e) => e.class === 'documented' && (nodeMap.get(e.source)?.is_living || nodeMap.get(e.target)?.is_living)
  );
  let ok = true;
  if (livingEdge) {
    const res = findKinshipPath(doc, livingEdge.source, livingEdge.target, { includeCompiled: false });
    const step = res.steps[0];
    if (step.fromNode.is_living && step.yearsSummary.from !== '') ok = false;
    if (step.toNode.is_living && step.yearsSummary.to !== '') ok = false;
    if (formatPersonYears(step.fromNode, step.fromNode) !== (step.fromNode.is_living ? '' : formatPersonYears(step.fromNode, step.fromNode))) ok = false;
  } else {
    ok = doc.nodes.filter((n) => n.is_living).every((n) => formatPersonYears(n, n) === '');
  }
  check(
    'G14 living-people years suppressed on path steps',
    ok,
    livingEdge ? `tested living edge (${livingEdge.source}, ${livingEdge.target})` : 'checked all living nodes'
  );
}

const failed = results.filter((r) => !r.ok);
console.log(`\nVERIFY STAGE 3: ${results.length - failed.length}/${results.length} checks passed`);
process.exit(failed.length === 0 ? 0 : 1);
