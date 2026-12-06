import React, { useState } from 'react';
import { ArrowRight, Minus, X } from 'lucide-react';
import { formatPersonYears } from '../../utils/networkGraphModel';

const EVIDENCE_TRUNCATE = 180;

/**
 * Edge detail drawer/card showing underlying relationship rows,
 * shared source count, classification basis, and expandable evidence text.
 */
export default function NetworkEdgePanel({ edge, onFocusPerson, onClose }) {
  const [expandedRows, setExpandedRows] = useState(() => new Set());
  if (!edge) return null;

  const s = edge.sourceNode;
  const t = edge.targetNode;
  const sYears = formatPersonYears(s, s);
  const tYears = formatPersonYears(t, t);

  const toggleExpand = (rowId) => {
    setExpandedRows((prev) => {
      const next = new Set(prev);
      if (next.has(rowId)) next.delete(rowId);
      else next.add(rowId);
      return next;
    });
  };

  const badgeColor =
    edge.class === 'documented'
      ? 'bg-sky-500/15 text-sky-300 border-sky-500/30'
      : edge.class === 'compiled'
        ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
        : 'bg-slate-500/15 text-slate-300 border-white/15';

  return (
    <div className="bg-[#0f1420]/95 backdrop-blur-md border border-white/10 rounded-2xl p-5 space-y-4 max-h-[420px] flex flex-col">
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2 flex-wrap">
            <span className={`px-2 py-0.5 rounded-full border text-[10px] font-mono uppercase ${badgeColor}`}>
              {edge.class}
            </span>
            <span className="text-[11px] font-mono text-slate-400">
              {edge.shared_source_count} shared persona {edge.shared_source_count === 1 ? 'source' : 'sources'}
            </span>
          </div>
          <div className="text-sm font-semibold text-slate-100 flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => onFocusPerson(s.id)}
              className="hover:text-cyan-300 hover:underline text-left"
            >
              {s.name}
              {sYears ? <span className="font-mono text-xs text-slate-400 ml-1">({sYears})</span> : null}
            </button>
            {edge.parent_child ? (
              <ArrowRight className="w-3.5 h-3.5 text-sky-400 shrink-0" />
            ) : (
              <Minus className="w-3.5 h-3.5 text-rose-400 shrink-0" />
            )}
            <button
              type="button"
              onClick={() => onFocusPerson(t.id)}
              className="hover:text-cyan-300 hover:underline text-left"
            >
              {t.name}
              {tYears ? <span className="font-mono text-xs text-slate-400 ml-1">({tYears})</span> : null}
            </button>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close edge detail"
          className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 shrink-0"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="overflow-y-auto space-y-2.5 pr-1 custom-scrollbar">
        {(edge.rows || []).map((row) => {
          const evText = row.evidence_text || '(no evidence text)';
          const needsTruncate = evText.length > EVIDENCE_TRUNCATE;
          const isExpanded = expandedRows.has(row.id);
          const shownText =
            needsTruncate && !isExpanded ? `${evText.slice(0, EVIDENCE_TRUNCATE)}…` : evText;

          return (
            <div
              key={row.id}
              className="bg-[#0a0d14] border border-white/10 rounded-xl p-3 space-y-1.5 text-xs"
            >
              <div className="flex flex-wrap items-center gap-2 font-mono text-[10px]">
                <span className="px-2 py-0.5 rounded bg-white/5 text-slate-200">{row.type}</span>
                <span className="px-2 py-0.5 rounded bg-white/5 text-slate-300">{row.certainty}</span>
                <span className="px-2 py-0.5 rounded bg-cyan-500/10 text-cyan-300">{row.class}</span>
                <span className="text-slate-400">{row.basis}</span>
              </div>
              <p className="text-slate-300 leading-relaxed break-words">
                {shownText}
                {needsTruncate && (
                  <button
                    type="button"
                    onClick={() => toggleExpand(row.id)}
                    className="ml-2 text-cyan-400 hover:underline font-mono text-[11px]"
                  >
                    {isExpanded ? 'Show less' : 'Expand'}
                  </button>
                )}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
