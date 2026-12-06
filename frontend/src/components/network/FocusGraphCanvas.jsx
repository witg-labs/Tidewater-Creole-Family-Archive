import React from 'react';
import { AlertTriangle, Info } from 'lucide-react';
import GraphControls from './GraphControls';
import NetworkLegend from './NetworkLegend';
import { formatPersonYears } from '../../utils/networkGraphModel';
import { useGraphViewport } from './useGraphViewport';

const CARD_W = 148;
const CARD_H = 48;

const EDGE_STYLE = {
  documented: { stroke: '#38bdf8', dash: undefined, opacity: 1.0, width: 2.4, marker: 'url(#arrow-doc)' },
  compiled: { stroke: '#fbbf24', dash: '7 5', opacity: 0.7, width: 1.8, marker: 'url(#arrow-comp)' },
  asserted: { stroke: '#94a3b8', dash: '2 5', opacity: 0.35, width: 1.35, marker: 'url(#arrow-assrt)' },
};

/**
 * Compute intersection of segment center->target with target card rectangle
 * so parent->child arrowheads terminate cleanly outside the child box border.
 */
function clipLineToBox(x1, y1, x2, y2, halfW, halfH) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  if (Math.abs(dx) < 1e-6 && Math.abs(dy) < 1e-6) {
    return { x: x2, y: y2 };
  }
  const tx = Math.abs(dx) > 1e-6 ? halfW / Math.abs(dx) : Infinity;
  const ty = Math.abs(dy) > 1e-6 ? halfH / Math.abs(dy) : Infinity;
  const t = Math.min(tx, ty);
  return {
    x: x2 - dx * t,
    y: y2 - dy * t,
  };
}

/**
 * Deterministic Focus View canvas.
 * Center = focal person, concentric rings = generation distance 1..3 (max 150 nodes).
 */
export default function FocusGraphCanvas({
  focusModel,
  selectedNodeId,
  selectedEdgeId,
  depth,
  showAsserted,
  onChangeDepth,
  onSelectNode,
  onSelectEdge,
}) {
  const fitKey = `${focusModel.focalNode?.id}:${depth}:${focusModel.nodes.length}:${focusModel.edges.length}`;
  const {
    wrapperRef,
    svgRef,
    transform,
    isFullscreen,
    fitToScreen,
    zoomBy,
    toggleFullscreen,
    pointerHandlers,
  } = useGraphViewport(focusModel.bounds, fitKey);

  return (
    <div
      ref={wrapperRef}
      className={`relative bg-[#0a0d14] border border-white/10 rounded-2xl overflow-hidden flex flex-col ${
        isFullscreen ? 'fixed inset-0 z-50 rounded-none h-screen w-screen' : 'h-[540px] sm:h-[640px]'
      }`}
    >
      {/* Top toolbar: depth controls + rendered count + viewport controls */}
      <div className="p-3 border-b border-white/10 bg-[#0f1420]/90 backdrop-blur-md flex flex-wrap items-center justify-between gap-3 z-10">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1 bg-[#0a0d14] border border-white/10 rounded-xl p-1">
            <span className="text-[11px] font-mono text-slate-400 px-2">Depth</span>
            {[1, 2, 3].map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => onChangeDepth(d)}
                className={`min-w-[40px] sm:min-w-[32px] min-h-[40px] sm:min-h-[30px] rounded-lg text-xs font-mono font-semibold transition-colors ${
                  depth === d
                    ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-400/40'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-white/5'
                }`}
              >
                {d}
              </button>
            ))}
          </div>

          <div className="text-xs font-mono text-slate-300 flex flex-wrap items-center gap-2">
            <span>
              <strong className="text-cyan-300">{focusModel.nodes.length}</strong>{' '}
              {focusModel.nodes.length === 1 ? 'person' : 'people'}
            </span>
            <span className="text-slate-600">·</span>
            <span>
              <strong>{focusModel.edges.length}</strong> rendered{' '}
              {focusModel.edges.length === 1 ? 'link' : 'links'}
            </span>
            {focusModel.hiddenAssertedCount > 0 && !showAsserted && (
              <span className="text-[11px] text-slate-400">
                ({focusModel.hiddenAssertedCount} asserted hidden)
              </span>
            )}
          </div>
        </div>

        <GraphControls
          onZoomIn={() => zoomBy(1.25)}
          onZoomOut={() => zoomBy(1 / 1.25)}
          onFit={fitToScreen}
          onToggleFullscreen={toggleFullscreen}
          isFullscreen={isFullscreen}
        />
      </div>

      {/* Cap or empty-neighborhood notices */}
      {focusModel.truncated && (
        <div className="px-4 py-2 bg-amber-500/10 border-b border-amber-500/25 text-xs text-amber-200 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
          <span>Showing the 150 closest people; the full neighborhood is larger.</span>
        </div>
      )}

      {focusModel.isEmptyNeighborhood && focusModel.found && (
        <div className="px-4 py-2.5 bg-slate-800/60 border-b border-white/10 text-xs text-slate-200 flex items-center gap-2">
          <Info className="w-4 h-4 text-cyan-400 shrink-0" />
          <span>No relationships are recorded for this person in the archive&apos;s link export yet.</span>
        </div>
      )}

      {/* SVG graph canvas */}
      <div className="relative flex-1 min-h-0 select-none">
        <svg
          ref={svgRef}
          className="w-full h-full cursor-grab active:cursor-grabbing touch-none"
          {...pointerHandlers}
        >
          <defs>
            <marker id="arrow-doc" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill="#38bdf8" />
            </marker>
            <marker id="arrow-comp" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill="#fbbf24" fillOpacity="0.7" />
            </marker>
            <marker id="arrow-assrt" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill="#94a3b8" fillOpacity="0.35" />
            </marker>
          </defs>

          <g transform={`translate(${transform.tx}, ${transform.ty}) scale(${transform.scale})`}>
            {/* Person edges */}
            {focusModel.edges.map((edge) => {
              const s = edge.sourceNode;
              const t = edge.targetNode;
              if (!s || !t) return null;
              const style = EDGE_STYLE[edge.class] || EDGE_STYLE.asserted;
              const isSelected = selectedEdgeId === edge.id;

              let x1 = s.x;
              let y1 = s.y;
              let x2 = t.x;
              let y2 = t.y;
              let markerEnd = undefined;

              if (edge.parent_child) {
                const parentNode = edge.parent_child.parent === s.id ? s : t;
                const childNode = edge.parent_child.child === t.id ? t : s;
                const clipped = clipLineToBox(
                  parentNode.x,
                  parentNode.y,
                  childNode.x,
                  childNode.y,
                  CARD_W / 2 + 5,
                  CARD_H / 2 + 5
                );
                x1 = parentNode.x;
                y1 = parentNode.y;
                x2 = clipped.x;
                y2 = clipped.y;
                markerEnd = style.marker;
              }

              return (
                <g
                  key={edge.id}
                  data-graph-interactive="true"
                  className="cursor-pointer"
                  onClick={() => onSelectEdge(edge)}
                >
                  <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="transparent" strokeWidth={14} />
                  <line
                    x1={x1}
                    y1={y1}
                    x2={x2}
                    y2={y2}
                    stroke={isSelected ? '#22d3ee' : style.stroke}
                    strokeWidth={isSelected ? style.width + 1.5 : style.width}
                    strokeDasharray={style.dash}
                    strokeOpacity={isSelected ? 1 : style.opacity}
                    markerEnd={markerEnd}
                    strokeLinecap="round"
                  />
                </g>
              );
            })}

            {/* Person nodes */}
            {focusModel.nodes.map((node) => {
              const isFocal = node.id === focusModel.focalNode?.id;
              const isSelected = node.id === selectedNodeId;
              const years = formatPersonYears(node, node);
              const label =
                node.name && node.name.length > 20 ? `${node.name.slice(0, 19)}…` : node.name;
              const borderColor = isFocal
                ? '#22d3ee'
                : isSelected
                  ? '#fbbf24'
                  : node.connectTier === 'documented'
                    ? '#38bdf8'
                    : node.connectTier === 'compiled'
                      ? '#d97706'
                      : '#475569';

              return (
                <g
                  key={node.id}
                  transform={`translate(${node.x}, ${node.y})`}
                  data-graph-interactive="true"
                  className="cursor-pointer"
                  onClick={() => onSelectNode(node.id)}
                >
                  <rect
                    x={-CARD_W / 2}
                    y={-CARD_H / 2}
                    width={CARD_W}
                    height={CARD_H}
                    rx={12}
                    fill={isFocal ? '#0e2938' : '#0f1420'}
                    stroke={borderColor}
                    strokeWidth={isFocal || isSelected ? 2.5 : 1.4}
                  />
                  <text
                    textAnchor="middle"
                    y={years ? -3 : 4}
                    fill={isFocal ? '#ecfeff' : '#f1f5f9'}
                    fontSize={11.5}
                    fontWeight={isFocal ? '700' : '600'}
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

        {/* Bottom legend overlay */}
        <div className="absolute bottom-3 left-3 right-3 pointer-events-none flex justify-between items-end">
          <div className="pointer-events-auto">
            <NetworkLegend showAsserted={showAsserted} showDirection />
          </div>
        </div>
      </div>
    </div>
  );
}
