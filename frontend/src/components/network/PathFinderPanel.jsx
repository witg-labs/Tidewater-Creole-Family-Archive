import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowDown,
  ArrowLeftRight,
  ChevronDown,
  ChevronUp,
  Crosshair,
  ExternalLink,
  Route,
  ShieldAlert,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import { formatPersonYears } from '../../utils/networkGraphModel';
import { findKinshipPath } from '../../utils/networkPathModel';
import GraphControls from './GraphControls';
import NetworkLegend from './NetworkLegend';
import NetworkSearch from './NetworkSearch';
import { useGraphViewport } from './useGraphViewport';

const CARD_W = 152;
const CARD_H = 48;
const EVIDENCE_PREVIEW = 180;

const PATH_EDGE_STYLE = {
  documented: { stroke: '#38bdf8', dash: undefined, opacity: 1.0, width: 2.6, marker: 'url(#pf-arrow-doc)' },
  compiled: { stroke: '#fbbf24', dash: '7 5', opacity: 0.7, width: 2.0, marker: 'url(#pf-arrow-comp)' },
};

function clipSegmentToBox(x1, y1, x2, y2, halfW, halfH) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  if (Math.abs(dx) < 1e-6 && Math.abs(dy) < 1e-6) return { x: x2, y: y2 };
  const tx = Math.abs(dx) > 1e-6 ? halfW / Math.abs(dx) : Infinity;
  const ty = Math.abs(dy) > 1e-6 ? halfH / Math.abs(dy) : Infinity;
  const t = Math.min(tx, ty);
  return { x: x2 - dx * t, y: y2 - dy * t };
}

function PathMiniGraph({ miniGraph, fromId, toId, includeCompiled, onFocusPerson }) {
  const fitKey = `${fromId}-${toId}-${includeCompiled}-${miniGraph.nodes.length}`;
  const {
    wrapperRef,
    svgRef,
    transform,
    isFullscreen,
    fitToScreen,
    zoomBy,
    toggleFullscreen,
    pointerHandlers,
  } = useGraphViewport(miniGraph.bounds, fitKey);

  return (
    <div
      ref={wrapperRef}
      className={`relative bg-[#0a0d14] border border-white/10 rounded-2xl overflow-hidden flex flex-col ${
        isFullscreen ? 'fixed inset-0 z-50 rounded-none h-screen w-screen' : 'h-[300px] sm:h-[340px]'
      }`}
    >
      <div className="p-2.5 border-b border-white/10 bg-[#0f1420]/90 flex items-center justify-between gap-2 z-10">
        <span className="text-xs font-mono text-slate-300 px-1">Path Diagram</span>
        <GraphControls
          onZoomIn={() => zoomBy(1.25)}
          onZoomOut={() => zoomBy(1 / 1.25)}
          onFit={fitToScreen}
          onToggleFullscreen={toggleFullscreen}
          isFullscreen={isFullscreen}
        />
      </div>

      <div className="relative flex-1 min-h-0 select-none">
        <svg
          ref={svgRef}
          className="w-full h-full cursor-grab active:cursor-grabbing touch-none"
          {...pointerHandlers}
        >
          <defs>
            <marker id="pf-arrow-doc" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill="#38bdf8" />
            </marker>
            <marker id="pf-arrow-comp" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill="#fbbf24" fillOpacity="0.7" />
            </marker>
          </defs>
          <g transform={`translate(${transform.tx}, ${transform.ty}) scale(${transform.scale})`}>
            {miniGraph.edges.map((edge) => {
              const s = edge.sourceNode;
              const t = edge.targetNode;
              if (!s || !t) return null;
              const st = PATH_EDGE_STYLE[edge.class] || PATH_EDGE_STYLE.documented;
              let x1 = s.x;
              let y1 = s.y;
              let x2 = t.x;
              let y2 = t.y;
              let markerEnd = undefined;
              if (edge.parent_child) {
                const pNode = edge.parent_child.parent === s.id ? s : t;
                const cNode = edge.parent_child.child === t.id ? t : s;
                const clipped = clipSegmentToBox(pNode.x, pNode.y, cNode.x, cNode.y, CARD_W / 2 + 5, CARD_H / 2 + 5);
                x1 = pNode.x;
                y1 = pNode.y;
                x2 = clipped.x;
                y2 = clipped.y;
                markerEnd = st.marker;
              }
              return (
                <line
                  key={edge.id}
                  x1={x1}
                  y1={y1}
                  x2={x2}
                  y2={y2}
                  stroke={st.stroke}
                  strokeWidth={st.width}
                  strokeDasharray={st.dash}
                  strokeOpacity={st.opacity}
                  markerEnd={markerEnd}
                  strokeLinecap="round"
                />
              );
            })}

            {miniGraph.nodes.map((node) => {
              const isEndpoint = node.id === fromId || node.id === toId;
              const years = formatPersonYears(node, node);
              const label = node.name && node.name.length > 20 ? `${node.name.slice(0, 19)}…` : node.name;
              return (
                <g
                  key={node.id}
                  transform={`translate(${node.x}, ${node.y})`}
                  data-graph-interactive="true"
                  className="cursor-pointer"
                  onClick={() => onFocusPerson(node.id)}
                >
                  <rect
                    x={-CARD_W / 2}
                    y={-CARD_H / 2}
                    width={CARD_W}
                    height={CARD_H}
                    rx={12}
                    fill={isEndpoint ? '#0e2938' : '#0f1420'}
                    stroke={isEndpoint ? '#22d3ee' : '#38bdf8'}
                    strokeWidth={isEndpoint ? 2.4 : 1.5}
                  />
                  <text
                    textAnchor="middle"
                    y={years ? -3 : 4}
                    fill="#f8fafc"
                    fontSize={11.5}
                    fontWeight={isEndpoint ? '700' : '600'}
                    className="pointer-events-none"
                  >
                    {label}
                  </text>
                  {years && (
                    <text
                      textAnchor="middle"
                      y={14}
                      fill="#94a3b8"
                      fontSize={9.5}
                      fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                      className="pointer-events-none"
                    >
                      {years}
                    </text>
                  )}
                </g>
              );
            })}
          </g>
        </svg>

        <div className="absolute bottom-2.5 left-2.5 right-2.5 pointer-events-none">
          <div className="pointer-events-auto inline-block">
            <NetworkLegend showDirection />
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Tiered Kinship Path Finder (Stage 3):
 * Documented-only by default; optional compiled toggle; asserted links NEVER form a path.
 */
export default function PathFinderPanel({
  doc,
  personsSummary,
  docNodeMap,
  summaryById,
  fromId,
  toId,
  includeCompiled,
  onSetFrom,
  onSetTo,
  onSwap,
  onToggleCompiled,
  onFocusPerson,
  onOpenClan,
}) {
  const [expandedSteps, setExpandedSteps] = useState(() => new Set());
  const [expandedEvidenceText, setExpandedEvidenceText] = useState(() => new Set());

  const fromPerson = useMemo(() => {
    if (!fromId) return null;
    return docNodeMap.get(fromId) || summaryById.get(fromId) || null;
  }, [fromId, docNodeMap, summaryById]);

  const toPerson = useMemo(() => {
    if (!toId) return null;
    return docNodeMap.get(toId) || summaryById.get(toId) || null;
  }, [toId, docNodeMap, summaryById]);

  const pathResult = useMemo(() => {
    if (!doc || !fromId || !toId) return null;
    return findKinshipPath(doc, fromId, toId, {
      includeCompiled,
      fromFallback: summaryById.get(fromId) || null,
      toFallback: summaryById.get(toId) || null,
    });
  }, [doc, fromId, toId, includeCompiled, summaryById]);

  const toggleStepRows = (idx) => {
    setExpandedSteps((prev) => {
      const next = new Set(prev);
      if (next.has(idx)) next.delete(idx);
      else next.add(idx);
      return next;
    });
  };

  const toggleEvidenceExpand = (key) => {
    setExpandedEvidenceText((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  return (
    <div className="space-y-6">
      {/* Pickers + compiled toggle */}
      <div className="bg-[#0f1420]/95 backdrop-blur-md border border-white/10 rounded-2xl p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-end gap-3">
          {/* From endpoint */}
          <div className="flex-1 space-y-1.5">
            <div className="text-[11px] font-mono uppercase tracking-wider text-slate-400">From</div>
            {fromPerson ? (
              <div className="flex items-center justify-between gap-2 bg-[#0a0d14] border border-cyan-400/35 rounded-xl px-3.5 py-2 min-h-[48px] sm:min-h-[40px]">
                <div className="min-w-0">
                  <span className="text-sm font-semibold text-slate-100">{fromPerson.name}</span>
                  {formatPersonYears(fromPerson, docNodeMap.get(fromId)) && (
                    <span className="text-xs font-mono text-slate-400 ml-2">
                      ({formatPersonYears(fromPerson, docNodeMap.get(fromId))})
                    </span>
                  )}
                  <span className="text-[11px] font-mono text-cyan-400 ml-2">#{fromId}</span>
                </div>
                <button
                  type="button"
                  onClick={() => onSetFrom(null)}
                  aria-label="Clear From person"
                  className="p-1.5 text-slate-400 hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <NetworkSearch
                personsSummary={personsSummary}
                docNodeMap={docNodeMap}
                onFocusPerson={(id) => onSetFrom(id)}
                placeholder="Pick starting person..."
                ariaLabel="Pick starting person for path search"
              />
            )}
          </div>

          <button
            type="button"
            onClick={onSwap}
            disabled={!fromId && !toId}
            title="Swap endpoints"
            aria-label="Swap From and To endpoints"
            className="min-h-[44px] min-w-[44px] sm:min-h-[40px] px-3 rounded-xl bg-[#0a0d14] hover:bg-white/5 border border-white/15 text-slate-300 hover:text-cyan-300 disabled:opacity-40 flex items-center justify-center self-center lg:self-end transition-colors"
          >
            <ArrowLeftRight className="w-4 h-4" />
          </button>

          {/* To endpoint */}
          <div className="flex-1 space-y-1.5">
            <div className="text-[11px] font-mono uppercase tracking-wider text-slate-400">To</div>
            {toPerson ? (
              <div className="flex items-center justify-between gap-2 bg-[#0a0d14] border border-cyan-400/35 rounded-xl px-3.5 py-2 min-h-[48px] sm:min-h-[40px]">
                <div className="min-w-0">
                  <span className="text-sm font-semibold text-slate-100">{toPerson.name}</span>
                  {formatPersonYears(toPerson, docNodeMap.get(toId)) && (
                    <span className="text-xs font-mono text-slate-400 ml-2">
                      ({formatPersonYears(toPerson, docNodeMap.get(toId))})
                    </span>
                  )}
                  <span className="text-[11px] font-mono text-cyan-400 ml-2">#{toId}</span>
                </div>
                <button
                  type="button"
                  onClick={() => onSetTo(null)}
                  aria-label="Clear To person"
                  className="p-1.5 text-slate-400 hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <NetworkSearch
                personsSummary={personsSummary}
                docNodeMap={docNodeMap}
                onFocusPerson={(id) => onSetTo(id)}
                placeholder="Pick target person..."
                ariaLabel="Pick target person for path search"
              />
            )}
          </div>
        </div>

        <div className="pt-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-3 text-xs">
          <p className="text-slate-400">
            Finds the shortest path backed by record evidence. Asserted (unproven) links are never used in paths.
          </p>
          <label className="inline-flex items-center gap-2 cursor-pointer text-slate-200 select-none min-h-[40px] sm:min-h-0">
            <input
              type="checkbox"
              checked={includeCompiled}
              onChange={onToggleCompiled}
              className="rounded border-white/20 bg-[#0a0d14] text-amber-400 focus:ring-amber-400"
            />
            <span>Include compiled links</span>
          </label>
        </div>
      </div>

      {/* Results */}
      {!fromId || !toId ? (
        <div className="bg-[#0f1420]/90 border border-white/10 rounded-2xl p-8 text-center space-y-2">
          <Route className="w-6 h-6 text-cyan-400 mx-auto" />
          <p className="text-sm text-slate-200 font-medium">
            Select both a starting person and a target person above.
          </p>
          <p className="text-xs text-slate-400">
            {fromId ? `Starting person #${fromId} selected — pick a target person to search.` : 'Searches documented ties across all archive generations.'}
          </p>
        </div>
      ) : pathResult?.status === 'missing_endpoint' ? (
        <div className="bg-[#0f1420] border border-amber-500/30 rounded-2xl p-6 text-xs text-amber-200">
          One or both selected person IDs could not be found in the archive export.
        </div>
      ) : pathResult?.status === 'same_person' ? (
        <div className="bg-[#0f1420] border border-white/10 rounded-2xl p-6 flex flex-wrap items-center justify-between gap-3">
          <div className="text-sm text-slate-200">
            Both endpoints refer to <strong>{pathResult.fromNode.name}</strong> (#{pathResult.fromNode.id}) — 0 steps.
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onFocusPerson(pathResult.fromNode.id)}
              className="px-3 py-1.5 rounded-xl bg-cyan-500/15 border border-cyan-400/30 text-cyan-300 text-xs font-medium"
            >
              Focus in Network
            </button>
            <Link
              to={`/ancestors/${pathResult.fromNode.id}`}
              className="px-3 py-1.5 rounded-xl bg-white/10 border border-white/15 text-slate-100 text-xs font-medium"
            >
              Profile
            </Link>
          </div>
        </div>
      ) : pathResult?.status === 'found' ? (
        <div className="space-y-6">
          {/* Found path header */}
          <div className="bg-[#0f1420]/95 border border-sky-500/30 rounded-2xl p-5 flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="text-xs font-mono text-sky-300 uppercase tracking-wider">
                Verified Kinship Route
              </div>
              <h2 className="text-lg font-semibold text-slate-100">
                {pathResult.stepCount} {pathResult.stepCount === 1 ? 'step' : 'steps'}, {pathResult.tierSpaceLabel}
              </h2>
            </div>
            {pathResult.shortestPathCount > 1 && (
              <span className="px-3 py-1 rounded-full bg-white/5 border border-white/15 text-xs font-mono text-slate-300">
                one of {pathResult.shortestPathCount} shortest paths
              </span>
            )}
          </div>

          {/* Mini graph */}
          <PathMiniGraph
            miniGraph={pathResult.miniGraph}
            fromId={fromId}
            toId={toId}
            includeCompiled={includeCompiled}
            onFocusPerson={onFocusPerson}
          />

          {/* Step list */}
          <div className="space-y-3">
            {pathResult.pathNodes.map((node, idx) => {
              const years = formatPersonYears(node, node);
              const stepAfter = pathResult.steps[idx] || null;
              const isRowListOpen = stepAfter ? expandedSteps.has(stepAfter.index) : false;
              const bestEv = stepAfter?.bestRow?.evidence_text || '(no evidence text)';
              const evKey = stepAfter ? `best-${stepAfter.index}` : '';
              const evOpen = expandedEvidenceText.has(evKey);
              const evShort = bestEv.length > EVIDENCE_PREVIEW && !evOpen
                ? `${bestEv.slice(0, EVIDENCE_PREVIEW)}…`
                : bestEv;

              return (
                <React.Fragment key={node.id}>
                  {/* Person row */}
                  <div className="bg-[#0f1420] border border-white/10 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-[11px] font-mono text-slate-500">#{node.id}</span>
                        <span className="text-sm font-semibold text-slate-100">{node.name}</span>
                        {years && <span className="text-xs font-mono text-slate-400">({years})</span>}
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-500/10 border border-emerald-500/20 text-[10px] font-mono text-emerald-300">
                          <ShieldCheck className="w-3 h-3" />
                          L{node.evidence_level}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onFocusPerson(node.id)}
                        className="min-h-[40px] sm:min-h-[34px] px-3 py-1.5 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-400/30 text-cyan-300 text-xs font-medium inline-flex items-center gap-1.5 transition-colors"
                      >
                        <Crosshair className="w-3.5 h-3.5" />
                        <span>Focus</span>
                      </button>
                      <Link
                        to={`/ancestors/${node.id}`}
                        className="min-h-[40px] sm:min-h-[34px] px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-slate-100 text-xs font-medium inline-flex items-center gap-1.5 transition-colors"
                      >
                        <span>Profile</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </div>

                  {/* Step connector */}
                  {stepAfter && (
                    <div className="ml-4 sm:ml-8 border-l-2 border-white/15 pl-4 py-1">
                      <div className="bg-[#0a0d14] border border-white/10 rounded-xl p-3.5 space-y-2 text-xs">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2 flex-wrap">
                            <ArrowDown className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                            <span className="font-semibold text-slate-100">
                              Step {stepAfter.index}: {stepAfter.description}
                            </span>
                          </div>
                          <div className="flex items-center gap-2 font-mono text-[10px]">
                            <span
                              className={`px-2 py-0.5 rounded-full border uppercase ${
                                stepAfter.tier === 'documented'
                                  ? 'bg-sky-500/15 text-sky-300 border-sky-500/30'
                                  : 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                              }`}
                            >
                              {stepAfter.tier}
                            </span>
                            <span className="text-slate-400">
                              {stepAfter.edge.shared_source_count} shared sources
                            </span>
                          </div>
                        </div>

                        {stepAfter.bestRow && (
                          <div className="text-slate-300 leading-relaxed">
                            <span className="font-mono text-[10px] text-slate-400 mr-2">
                              [{stepAfter.bestRow.basis}]
                            </span>
                            <span>{evShort}</span>
                            {bestEv.length > EVIDENCE_PREVIEW && (
                              <button
                                type="button"
                                onClick={() => toggleEvidenceExpand(evKey)}
                                className="ml-2 text-cyan-400 hover:underline font-mono text-[11px]"
                              >
                                {evOpen ? 'Show less' : 'Expand'}
                              </button>
                            )}
                          </div>
                        )}

                        {stepAfter.edge.rows.length > 1 && (
                          <div>
                            <button
                              type="button"
                              onClick={() => toggleStepRows(stepAfter.index)}
                              className="inline-flex items-center gap-1 text-[11px] font-mono text-cyan-300 hover:underline"
                            >
                              {isRowListOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                              <span>
                                {isRowListOpen
                                  ? 'Hide underlying rows'
                                  : `Show all ${stepAfter.edge.rows.length} relationship rows`}
                              </span>
                            </button>

                            {isRowListOpen && (
                              <div className="mt-2 space-y-1.5">
                                {stepAfter.edge.rows.map((r) => (
                                  <div
                                    key={r.id}
                                    className="bg-[#0f1420] border border-white/10 rounded-lg p-2.5 text-[11px] space-y-1"
                                  >
                                    <div className="font-mono text-[10px] text-slate-400 flex flex-wrap gap-2">
                                      <span>{r.type}</span>
                                      <span>·</span>
                                      <span>{r.certainty}</span>
                                      <span>·</span>
                                      <span>{r.class}</span>
                                      <span>·</span>
                                      <span>{r.basis}</span>
                                    </div>
                                    <div className="text-slate-300">{r.evidence_text || '(no evidence text)'}</div>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </React.Fragment>
              );
            })}
          </div>
        </div>
      ) : pathResult?.status === 'only_unproven' ? (
        /* Negative 1: Only unproven connection exists — strictly quarantined from verified paths */
        <div className="bg-[#0f1420]/95 border border-amber-500/35 rounded-2xl p-6 space-y-4">
          <div className="flex items-start gap-3">
            <div className="p-2.5 rounded-xl bg-amber-500/15 border border-amber-500/30 shrink-0">
              <ShieldAlert className="w-5 h-5 text-amber-300" />
            </div>
            <div className="space-y-1.5">
              <div className="text-xs font-mono text-amber-300 uppercase tracking-wider">
                No {pathResult.tierSpaceLabel} path — only unproven connection exists
              </div>
              <h2 className="text-base font-semibold text-slate-100">
                Only unproven ties connect {pathResult.fromNode.name} and {pathResult.toNode.name}
              </h2>
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                {pathResult.explanation}
              </p>
            </div>
          </div>

          <div className="border border-dashed border-white/20 bg-[#0a0d14] rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="text-xs font-mono text-slate-300">
                Quarantined unproven ties (never presented as a verified path)
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-slate-700/60 border border-white/20 text-[10px] font-mono uppercase text-slate-200">
                unproven
              </span>
            </div>

            {pathResult.directAssertedEdge ? (
              <div className="bg-[#0f1420] border border-white/10 rounded-lg p-3 space-y-1.5 text-xs">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span className="font-medium text-slate-100">
                    {pathResult.directAssertedEdge.description}
                  </span>
                  <span className="px-2 py-0.5 rounded bg-slate-800 border border-white/15 text-[10px] font-mono uppercase text-slate-300">
                    unproven ({pathResult.directAssertedEdge.edge.class})
                  </span>
                </div>
                {pathResult.directAssertedEdge.bestRow?.evidence_text && (
                  <p className="text-slate-400">
                    {pathResult.directAssertedEdge.bestRow.evidence_text}
                  </p>
                )}
              </div>
            ) : (
              <div className="space-y-2">
                <p className="text-xs text-slate-400">
                  Every connecting route ({pathResult.witnessHopCount}-hop minimum in the full export) passes through unproven links:
                </p>
                {pathResult.unprovenTies.slice(0, 4).map((tie, i) => (
                  <div
                    key={i}
                    className="bg-[#0f1420] border border-white/10 rounded-lg p-2.5 flex items-center justify-between gap-2 text-xs"
                  >
                    <span className="text-slate-200">{tie.description}</span>
                    <span className="px-2 py-0.5 rounded bg-slate-800 border border-white/15 text-[10px] font-mono uppercase text-slate-300 shrink-0">
                      unproven ({tie.tier})
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : pathResult?.status === 'no_connection' ? (
        /* Negative 2: No connection at all */
        <div className="bg-[#0f1420]/95 border border-white/15 rounded-2xl p-6 space-y-4">
          <div className="flex items-start gap-3">
            <div className="p-2.5 rounded-xl bg-slate-800 border border-white/15 shrink-0">
              <AlertTriangle className="w-5 h-5 text-slate-300" />
            </div>
            <div className="space-y-1.5">
              <div className="text-xs font-mono text-slate-400 uppercase tracking-wider">
                No connection at all
              </div>
              <h2 className="text-base font-semibold text-slate-100">
                No connection exists between {pathResult.fromNode.name} and {pathResult.toNode.name}
              </h2>
              <p className="text-xs sm:text-sm text-slate-300">
                These two people sit in disconnected parts of the archive&apos;s link export (or have no recorded relationships), so no route connects them in any evidence tier.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            {pathResult.fromSurname && (
              <button
                type="button"
                onClick={() => onOpenClan(pathResult.fromSurname)}
                className="min-h-[40px] sm:min-h-[34px] px-3.5 py-1.5 rounded-xl bg-[#0a0d14] hover:bg-white/5 border border-white/15 text-xs text-cyan-300 inline-flex items-center gap-1.5"
              >
                <Users className="w-3.5 h-3.5" />
                <span>Explore {pathResult.fromSurname} clan overview</span>
              </button>
            )}
            {pathResult.toSurname && pathResult.toSurname !== pathResult.fromSurname && (
              <button
                type="button"
                onClick={() => onOpenClan(pathResult.toSurname)}
                className="min-h-[40px] sm:min-h-[34px] px-3.5 py-1.5 rounded-xl bg-[#0a0d14] hover:bg-white/5 border border-white/15 text-xs text-cyan-300 inline-flex items-center gap-1.5"
              >
                <Users className="w-3.5 h-3.5" />
                <span>Explore {pathResult.toSurname} clan overview</span>
              </button>
            )}
            <Link
              to={`/ancestors/${pathResult.fromNode.id}`}
              className="min-h-[40px] sm:min-h-[34px] px-3 py-1.5 rounded-xl bg-white/10 border border-white/15 text-xs text-slate-200 inline-flex items-center gap-1.5"
            >
              <span>{pathResult.fromNode.name} profile</span>
              <ExternalLink className="w-3 h-3" />
            </Link>
            <Link
              to={`/ancestors/${pathResult.toNode.id}`}
              className="min-h-[40px] sm:min-h-[34px] px-3 py-1.5 rounded-xl bg-white/10 border border-white/15 text-xs text-slate-200 inline-flex items-center gap-1.5"
            >
              <span>{pathResult.toNode.name} profile</span>
              <ExternalLink className="w-3 h-3" />
            </Link>
          </div>
        </div>
      ) : null}
    </div>
  );
}
