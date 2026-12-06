#!/usr/bin/env node
/**
 * Independent verification suite for Network Overhaul Stage 2.
 * Exercises pure-logic modules over the real exported JSON files.
 * Exits non-zero on any failure.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  MAX_FOCUS_NODES,
  MAX_OVERVIEW_CLANS,
  ZOOM_BOUNDS,
  buildFocusModel,
  buildOverviewModel,
  clampTransform,
  computeClientAggregates,
  computeFitTransform,
  formatPersonYears,
} from '../src/utils/networkGraphModel.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const FRONTEND_DIR = path.resolve(__dirname, '..');
const DOC_PATH = path.join(FRONTEND_DIR, 'public', 'api', 'documented-links.json');
const SUMMARY_PATH = path.join(FRONTEND_DIR, 'public', 'api', 'persons_summary.json');

const doc = JSON.parse(fs.readFileSync(DOC_PATH, 'utf8'));
const summary = JSON.parse(fs.readFileSync(SUMMARY_PATH, 'utf8'));
const nodeMap = new Map(doc.nodes.map((n) => [n.id, n]));

const results = [];
function check(name, cond, detail = '') {
  results.push({ name, ok: Boolean(cond), detail });
  const prefix = cond ? 'PASS' : 'FAIL';
  console.log(`${prefix}: ${name}${detail ? ` — ${detail}` : ''}`);
}

// 1. G1: Layout determinism (3 runs over real export)
{
  const targetIds = [5, 490, 12019];
  const allStable = targetIds.every((id) => {
    const snapshots = [1, 2, 3].map(() => {
      const m = buildFocusModel(doc, id, { depth: 2, showAsserted: false });
      return JSON.stringify(
        m.nodes
          .map((n) => [n.id, n.x, n.y])
          .sort((a, b) => a[0] - b[0])
      );
    });
    return snapshots[0] === snapshots[1] && snapshots[1] === snapshots[2];
  });
  const ovSnapshots = [1, 2, 3].map(() => {
    const ov = buildOverviewModel(doc, { showCompiled: true, showAsserted: false });
    return JSON.stringify(ov.nodes.map((c) => [c.surname, c.x, c.y, c.nodeRadius]));
  });
  check(
    'G1 focus & overview layout determinism across 3 fresh runs',
    allStable && ovSnapshots[0] === ovSnapshots[1] && ovSnapshots[1] === ovSnapshots[2],
    `checked focus IDs ${targetIds.join(',')} + overview`
  );
}

// 2. G2: Caps (<= 40 clans in overview; <= 150 nodes at depth 3 from highest-degree and largest-3-hop nodes)
{
  const ov = buildOverviewModel(doc);
  const deg = new Map();
  for (const e of doc.edges) {
    deg.set(e.source, (deg.get(e.source) || 0) + 1);
    deg.set(e.target, (deg.get(e.target) || 0) + 1);
  }
  const [topId, topDeg] = [...deg.entries()].sort((a, b) => b[1] - a[1])[0];
  const d1 = buildFocusModel(doc, topId, { depth: 1 });
  const d2 = buildFocusModel(doc, topId, { depth: 2 });
  const d3 = buildFocusModel(doc, topId, { depth: 3 });
  const d3Heavy = buildFocusModel(doc, 8921, { depth: 3 });
  check(
    'G2 overview cap <= 40 clans',
    ov.nodes.length <= MAX_OVERVIEW_CLANS && ov.nodes.length === 40,
    `rendered=${ov.nodes.length}, eligible=${ov.totalEligibleClans}`
  );
  check(
    'G2 focus depth 1..3 cap <= 150 nodes (highest-degree 11881 and largest-3-hop 8921)',
    d1.nodes.length <= MAX_FOCUS_NODES &&
      d2.nodes.length <= MAX_FOCUS_NODES &&
      d3.nodes.length <= MAX_FOCUS_NODES &&
      d3Heavy.nodes.length === MAX_FOCUS_NODES &&
      d3Heavy.truncated === true,
    `topNode=${topId} (deg=${topDeg}): d1=${d1.nodes.length}, d2=${d2.nodes.length}, d3=${d3.nodes.length}; node8921 d3=${d3Heavy.nodes.length} (truncated=${d3Heavy.truncated})`
  );
}

// 3. Documented-first expansion ordering
{
  const d3Heavy = buildFocusModel(doc, 8921, { depth: 3, showAsserted: true });

  // Verify documented-first priority on a synthetic 200-neighbor star graph (61 doc, 70 comp, 70 assrt)
  const starNodes = [{ id: 1, name: 'Focal', surname: 'Test', birth_year: null, death_year: null, is_living: false, evidence_level: 1, flags: [] }];
  const starEdges = [];
  for (let i = 2; i <= 201; i++) {
    const cls = i <= 70 ? 'asserted' : i <= 140 ? 'compiled' : 'documented';
    starNodes.push({ id: i, name: `N${String(i).padStart(3, '0')}`, surname: 'Test', birth_year: null, death_year: null, is_living: false, evidence_level: 1, flags: [] });
    starEdges.push({ source: 1, target: i, class: cls, classes_present: [cls], relationship_types: ['spouse'], spouse: true, parent_child: null, shared_source_count: 0, shared_source_ids: [], rows: [] });
  }
  const starRes = buildFocusModel({ nodes: starNodes, edges: starEdges }, 1, { depth: 1, showAsserted: true });
  const keptDoc = starRes.nodes.filter((n) => n.connectTier === 'documented').length;
  const keptComp = starRes.nodes.filter((n) => n.connectTier === 'compiled').length;
  const keptAssrt = starRes.nodes.filter((n) => n.connectTier === 'asserted').length;

  check(
    'Documented-first expansion keeps all documented before compiled/asserted at 150 cap',
    starRes.nodes.length === 150 &&
      starRes.truncated === true &&
      keptDoc === 61 &&
      keptComp === 70 &&
      keptAssrt === 18 &&
      d3Heavy.nodes.length === 150,
    `star(61doc/70comp/70assrt)->kept(${keptDoc}doc/${keptComp}comp/${keptAssrt}assrt), node8921 d3=${d3Heavy.nodes.length}`
  );
}

// 4. G3: Focus reliability across 10 sampled IDs (including 5, 490, 12019, and isolated node)
{
  const isolated = summary.find((p) => !nodeMap.has(p.id));
  const sampleIds = [5, 8, 12, 490, 12019, 11881, 11878, 313, 8921, isolated.id];
  const vw = 960;
  const vh = 600;
  const allInside = sampleIds.every((id) => {
    const fallbackPerson = summary.find((p) => p.id === id) || null;
    const model = buildFocusModel(doc, id, { depth: 1, fallbackPerson });
    if (!model.found || !model.focalNode || model.nodes.length === 0) return false;
    const fit = computeFitTransform(model.bounds, vw, vh);
    return model.nodes.every((n) => {
      const sx = n.x * fit.scale + fit.tx;
      const sy = n.y * fit.scale + fit.ty;
      return sx >= 0 && sx <= vw && sy >= 0 && sy <= vh;
    });
  });
  check(
    'G3 10 sampled focus IDs (incl. 5, 490, 12019, and isolated) fit inside viewport',
    allInside,
    `tested=${sampleIds.join(',')}`
  );
}

// 5. G6 & G7: Tier toggle & unordered pair uniqueness
{
  const ovOff = buildOverviewModel(doc, { showCompiled: true, showAsserted: false });
  const ovOn = buildOverviewModel(doc, { showCompiled: true, showAsserted: true });
  const ovOffAsserted = ovOff.edges.filter((e) => e.class === 'asserted').length;
  const ovOnAsserted = ovOn.edges.filter((e) => e.class === 'asserted').length;

  const fHeavyOff = buildFocusModel(doc, 8921, { depth: 2, showAsserted: false });
  const fHeavyOn = buildFocusModel(doc, 8921, { depth: 2, showAsserted: true });
  const fHeavyOffAsserted = fHeavyOff.edges.filter((e) => e.class === 'asserted').length;
  const fHeavyAssertedDelta = fHeavyOn.edges.length - fHeavyOff.edges.length;
  const fHeavyExpectedAsserted = fHeavyOn.allSetEdges.filter((e) => e.class === 'asserted').length;

  const f5On = buildFocusModel(doc, 5, { depth: 2, showAsserted: true });
  const e5_2233 = f5On.edges.filter(
    (e) => (e.source === 5 && e.target === 2233) || (e.source === 2233 && e.target === 5)
  );
  const focusPairKeys = new Set(
    fHeavyOn.edges.map((e) => `${Math.min(e.source, e.target)}:${Math.max(e.source, e.target)}`)
  );
  const ovPairKeys = new Set(ovOn.edges.map((e) => e.id));

  check(
    'G6 asserted toggle off renders 0 asserted edges; on increases count by exact asserted edges',
    ovOffAsserted === 0 &&
      ovOn.edges.length - ovOff.edges.length === ovOnAsserted &&
      fHeavyOffAsserted === 0 &&
      fHeavyAssertedDelta > 0 &&
      fHeavyAssertedDelta === fHeavyExpectedAsserted,
    `overview +${ovOnAsserted}, focus(8921,d2) +${fHeavyAssertedDelta}`
  );
  check(
    'G7 pair uniqueness (5<->2233 count=1, no duplicate unordered pairs)',
    e5_2233.length === 1 &&
      focusPairKeys.size === fHeavyOn.edges.length &&
      ovPairKeys.size === ovOn.edges.length,
    `edges(5,2233)=${e5_2233.length}, focusPairs=${focusPairKeys.size}, ovPairs=${ovPairKeys.size}`
  );
}

// 6. G9: 10 consecutive zoom-ins stay clamped & visible; Fit restores viewport
{
  const vw = 960;
  const vh = 600;
  const m = buildFocusModel(doc, 490, { depth: 2 });
  let t = computeFitTransform(m.bounds, vw, vh);
  let alwaysOverlapsViewport = true;
  for (let step = 0; step < 10; step++) {
    const nextScale = t.scale * 1.25;
    const ratio = nextScale / t.scale;
    const candidate = {
      scale: nextScale,
      tx: vw / 2 - (vw / 2 - t.tx) * ratio,
      ty: vh / 2 - (vh / 2 - t.ty) * ratio,
    };
    t = clampTransform(candidate, m.bounds, vw, vh);
    const left = m.bounds.minX * t.scale + t.tx;
    const right = m.bounds.maxX * t.scale + t.tx;
    const top = m.bounds.minY * t.scale + t.ty;
    const bottom = m.bounds.maxY * t.scale + t.ty;
    if (right < 0 || left > vw || bottom < 0 || top > vh) {
      alwaysOverlapsViewport = false;
    }
  }
  const refit = computeFitTransform(m.bounds, vw, vh);
  const allBackInside = m.nodes.every((n) => {
    const sx = n.x * refit.scale + refit.tx;
    const sy = n.y * refit.scale + refit.ty;
    return sx >= 0 && sx <= vw && sy >= 0 && sy <= vh;
  });
  check(
    'G9 10 consecutive zoom-ins clamped and non-empty; Fit restores all nodes inside viewport',
    t.scale <= ZOOM_BOUNDS.maxScale && alwaysOverlapsViewport && allBackInside,
    `scaleAfter10=${t.scale.toFixed(2)}, maxScale=${ZOOM_BOUNDS.maxScale}`
  );
}

// 7. G12 & aggregates parity & G14 living rule
{
  const clientAgg = computeClientAggregates(doc.nodes, doc.edges);
  const aggParity =
    JSON.stringify(clientAgg.clans) === JSON.stringify(doc.aggregates.clans) &&
    JSON.stringify(clientAgg.clan_pairs) === JSON.stringify(doc.aggregates.clan_pairs);
  const ebc = doc.counts.edges_by_class;
  const tierSumOk = ebc.documented + ebc.compiled + ebc.asserted === doc.edges.length;
  const livingNodes = doc.nodes.filter((n) => n.is_living);
  const livingSuppressed = livingNodes.every((n) => formatPersonYears(n, n) === '');

  check(
    'G12 header tier counts & client aggregates fallback parity with Stage 1 export',
    aggParity && tierSumOk,
    `edges=${doc.edges.length} (${ebc.documented}/${ebc.compiled}/${ebc.asserted}), clans=${doc.aggregates.clans.length}`
  );
  check(
    'G14 living-people rule suppresses years for all is_living nodes',
    livingNodes.length > 0 && livingSuppressed,
    `checked ${livingNodes.length} living nodes`
  );
}

const failed = results.filter((r) => !r.ok);
console.log(`\nVERIFY STAGE 2: ${results.length - failed.length}/${results.length} checks passed`);
process.exit(failed.length === 0 ? 0 : 1);
