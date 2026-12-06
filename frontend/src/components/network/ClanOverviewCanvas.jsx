import React from 'react';
import GraphControls from './GraphControls';
import NetworkLegend from './NetworkLegend';
import { useGraphViewport } from './useGraphViewport';

const CLAN_EDGE_STYLE = {
  documented: { stroke: '#38bdf8', dash: undefined, opacity: 0.9 },
  compiled: { stroke: '#fbbf24', dash: '7 5', opacity: 0.7 },
  asserted: { stroke: '#94a3b8', dash: '2 5', opacity: 0.35 },
};

/**
 * Deterministic Clan Interconnection Overview canvas.
 * Renders up to 40 clans (>= 5 graph persons) with tier-styled clan-pair edges,
 * internal-link badges (never self-loop drawings), bounded pan/zoom, Fit, and Fullscreen.
 */
export default function ClanOverviewCanvas({
  overview,
  selectedClanSurname,
  selectedEdgeId,
  showAsserted,
  onSelectClan,
  onSelectClanEdge,
}) {
  const fitKey = `${overview.nodes.length}:${overview.edges.length}:${showAsserted}`;
  const {
    wrapperRef,
    svgRef,
    transform,
    isFullscreen,
    fitToScreen,
    zoomBy,
    toggleFullscreen,
    pointerHandlers,
  } = useGraphViewport(overview.bounds, fitKey);

  return (
    <div
      ref={wrapperRef}
      className={`relative bg-[#0a0d14] border border-white/10 rounded-2xl overflow-hidden flex flex-col ${
        isFullscreen ? 'fixed inset-0 z-50 rounded-none h-screen w-screen' : 'h-[540px] sm:h-[620px]'
      }`}
    >
      {/* Top overlay: count notice + controls */}
      <div className="p-3 border-b border-white/10 bg-[#0f1420]/90 backdrop-blur-md flex flex-wrap items-center justify-between gap-3 z-10">
        <div className="text-xs text-slate-300 flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="font-mono text-cyan-300 font-semibold">
            Showing {overview.nodes.length} of {overview.totalEligibleClans} families
          </span>
          <span className="text-slate-400">
            (clans with ≥ 5 graph people, ranked by documented links · {overview.totalClansInExport} total surnames in export)
          </span>
        </div>
        <GraphControls
          onZoomIn={() => zoomBy(1.25)}
          onZoomOut={() => zoomBy(1 / 1.25)}
          onFit={fitToScreen}
          onToggleFullscreen={toggleFullscreen}
          isFullscreen={isFullscreen}
        />
      </div>

      {/* Main SVG viewport */}
      <div className="relative flex-1 min-h-0 select-none">
        <svg
          ref={svgRef}
          className="w-full h-full cursor-grab active:cursor-grabbing touch-none"
          {...pointerHandlers}
        >
          <g transform={`translate(${transform.tx}, ${transform.ty}) scale(${transform.scale})`}>
            {/* Clan pair edges */}
            {overview.edges.map((edge) => {
              const s = edge.sourceNode;
              const t = edge.targetNode;
              if (!s || !t) return null;
              const style = CLAN_EDGE_STYLE[edge.class] || CLAN_EDGE_STYLE.asserted;
              const isSelected = selectedEdgeId === edge.id;
              const docCount = edge.documented || 0;
              const baseWidth =
                edge.class === 'documented'
                  ? 1.8 + Math.min(5.2, Math.sqrt(docCount) * 1.15)
                  : edge.class === 'compiled'
                    ? 1.75
                    : 1.3;

              return (
                <g
                  key={edge.id}
                  data-graph-interactive="true"
                  className="cursor-pointer"
                  onClick={() => onSelectClanEdge(edge)}
                >
                  <line
                    x1={s.x}
                    y1={s.y}
                    x2={t.x}
                    y2={t.y}
                    stroke="transparent"
                    strokeWidth={14}
                  />
                  <line
                    x1={s.x}
                    y1={s.y}
                    x2={t.x}
                    y2={t.y}
                    stroke={isSelected ? '#22d3ee' : style.stroke}
                    strokeWidth={isSelected ? baseWidth + 1.5 : baseWidth}
                    strokeDasharray={style.dash}
                    strokeOpacity={isSelected ? 1 : style.opacity}
                    strokeLinecap="round"
                  />
                </g>
              );
            })}

            {/* Clan nodes */}
            {overview.nodes.map((clan) => {
              const isSelected = selectedClanSurname === clan.surname;
              const r = clan.nodeRadius || 24;
              const internalTotal =
                clan.internal_documented_links +
                clan.internal_compiled_links +
                (showAsserted ? clan.internal_asserted_links : 0);

              return (
                <g
                  key={clan.surname}
                  transform={`translate(${clan.x}, ${clan.y})`}
                  data-graph-interactive="true"
                  className="cursor-pointer"
                  onClick={() => onSelectClan(clan.surname)}
                >
                  <circle
                    r={r + 4}
                    fill="transparent"
                  />
                  <circle
                    r={r}
                    fill={isSelected ? '#164e63' : '#0f1420'}
                    stroke={isSelected ? '#22d3ee' : clan.documented_links > 0 ? '#38bdf8' : '#64748b'}
                    strokeWidth={isSelected ? 3 : 1.75}
                  />
                  <text
                    textAnchor="middle"
                    y={-2}
                    fill="#f8fafc"
                    fontSize={12}
                    fontWeight="600"
                    className="pointer-events-none"
                  >
                    {clan.surname}
                  </text>
                  <text
                    textAnchor="middle"
                    y={12}
                    fill="#94a3b8"
                    fontSize={9.5}
                    fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                    className="pointer-events-none"
                  >
                    {clan.persons}p · {clan.documented_links}d
                  </text>
                  {internalTotal > 0 && (
                    <g transform={`translate(${r * 0.72}, ${-r * 0.72})`}>
                      <rect
                        x={-16}
                        y={-9}
                        width={32}
                        height={16}
                        rx={8}
                        fill="#0f1420"
                        stroke="#fbbf24"
                        strokeOpacity="0.6"
                        strokeWidth={1}
                      />
                      <text
                        textAnchor="middle"
                        y={2.5}
                        fill="#fcd34d"
                        fontSize={8.5}
                        fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                        className="pointer-events-none"
                      >
                        {clan.internal_documented_links}i
                      </text>
                    </g>
                  )}
                </g>
              );
            })}
          </g>
        </svg>

        {/* Bottom-left legend overlay */}
        <div className="absolute bottom-3 left-3 right-3 pointer-events-none flex justify-between items-end gap-3">
          <div className="pointer-events-auto">
            <NetworkLegend showAsserted={showAsserted} />
          </div>
        </div>
      </div>
    </div>
  );
}
