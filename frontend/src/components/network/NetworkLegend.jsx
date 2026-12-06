import React from 'react';
import { ArrowRight, Minus } from 'lucide-react';

/**
 * Always-visible evidence-tier legend matching Section 2 tier rules.
 */
export default function NetworkLegend({ showAsserted = false, showDirection = false }) {
  return (
    <div
      className="bg-[#0f1420]/90 backdrop-blur-md border border-white/10 rounded-xl px-3.5 py-2.5 text-xs text-slate-300 shadow-lg flex flex-wrap items-center gap-x-5 gap-y-2"
      aria-label="Relationship evidence tier legend"
    >
      <div className="flex items-center gap-2">
        <svg width="28" height="10" aria-hidden="true">
          <line x1="2" y1="5" x2="26" y2="5" stroke="#38bdf8" strokeWidth="2.5" />
        </svg>
        <span>
          <strong className="text-sky-300 font-semibold">Documented</strong>
          <span className="text-slate-400"> — census or archive record text</span>
        </span>
      </div>

      <div className="flex items-center gap-2">
        <svg width="28" height="10" aria-hidden="true">
          <line x1="2" y1="5" x2="26" y2="5" stroke="#fbbf24" strokeWidth="1.8" strokeDasharray="6 4" strokeOpacity="0.7" />
        </svg>
        <span>
          <strong className="text-amber-300 font-semibold">Compiled</strong>
          <span className="text-slate-400"> — secondary compiled source page</span>
        </span>
      </div>

      <div className="flex items-center gap-2">
        <svg width="28" height="10" aria-hidden="true">
          <line x1="2" y1="5" x2="26" y2="5" stroke="#94a3b8" strokeWidth="1.4" strokeDasharray="2 4" strokeOpacity="0.35" />
        </svg>
        <span className={showAsserted ? 'text-slate-200' : 'text-slate-400'}>
          <strong className="text-slate-300 font-semibold">Asserted</strong>
          <span className="text-slate-400">
            {' '}— unproven tree/GEDCOM tie ({showAsserted ? 'shown' : 'hidden by default'})
          </span>
        </span>
      </div>

      {showDirection && (
        <div className="flex items-center gap-3 text-[11px] text-slate-400 border-l border-white/10 pl-3">
          <span className="inline-flex items-center gap-1">
            <ArrowRight className="w-3.5 h-3.5 text-sky-400" />
            Parent → Child
          </span>
          <span className="inline-flex items-center gap-1">
            <Minus className="w-3.5 h-3.5 text-rose-400" />
            Spouse
          </span>
        </div>
      )}
    </div>
  );
}
