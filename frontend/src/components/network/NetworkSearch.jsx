import React, { useMemo, useState } from 'react';
import { Search, X } from 'lucide-react';
import { formatPersonYears } from '../../utils/networkGraphModel';

/**
 * Autocomplete over ALL people in persons_summary.json (including isolated profiles).
 * Selecting a result calls `onFocusPerson(id)` in place without navigating away from /network.
 */
export default function NetworkSearch({
  personsSummary = [],
  docNodeMap,
  onFocusPerson,
  placeholder = 'Search any person to focus...',
  ariaLabel = 'Search archive people to focus',
}) {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    const exactStart = [];
    const partial = [];
    for (const p of personsSummary) {
      const nameLow = (p.name || '').toLowerCase();
      const idMatch = String(p.id) === q;
      if (idMatch || nameLow.startsWith(q)) {
        exactStart.push(p);
      } else if (nameLow.includes(q) || (p.surname || '').toLowerCase().includes(q)) {
        partial.push(p);
      }
      if (exactStart.length >= 16) break;
    }
    return [...exactStart, ...partial].slice(0, 14);
  }, [query, personsSummary]);

  const handleSelect = (person) => {
    setQuery('');
    setOpen(false);
    onFocusPerson(person.id);
  };

  return (
    <div className="relative w-full sm:w-80">
      <div className="flex items-center bg-[#0a0d14] border border-white/15 focus-within:border-cyan-400/60 rounded-xl px-3 min-h-[48px] sm:min-h-[40px] transition-colors">
        <Search className="w-4 h-4 text-slate-400 mr-2 shrink-0" />
        <input
          type="text"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={(e) => {
            if (e.key === 'Escape') setOpen(false);
            if (e.key === 'Enter' && matches.length > 0) {
              e.preventDefault();
              handleSelect(matches[0]);
            }
          }}
          placeholder={placeholder}
          aria-label={ariaLabel}
          className="bg-transparent text-sm text-slate-100 placeholder-slate-500 focus:outline-none w-full"
        />
        {query && (
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setOpen(false);
            }}
            aria-label="Clear search"
            className="text-slate-400 hover:text-slate-100 p-1"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {open && query.trim() && (
        <div
          className="absolute left-0 right-0 top-full mt-1.5 bg-[#0f1420] border border-white/15 rounded-xl shadow-2xl z-40 max-h-80 overflow-y-auto custom-scrollbar"
          role="listbox"
        >
          {matches.length === 0 ? (
            <div className="px-3.5 py-3 text-xs text-slate-400">
              No matching person found in archive directory.
            </div>
          ) : (
            matches.map((p) => {
              const docNode = docNodeMap?.get(p.id) || null;
              const years = formatPersonYears(p, docNode);
              const inGraph = Boolean(docNode);
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => handleSelect(p)}
                  className="w-full text-left px-3.5 py-2.5 hover:bg-white/5 border-b border-white/5 last:border-b-0 flex items-center justify-between gap-2 min-h-[48px]"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-slate-100 truncate">
                      {p.name}
                    </div>
                    <div className="text-[11px] text-slate-400 flex items-center gap-2 mt-0.5">
                      <span>{p.surname}</span>
                      {years && <span className="font-mono">{years}</span>}
                      {!inGraph && (
                        <span className="text-[10px] font-mono text-slate-500">
                          (no recorded ties)
                        </span>
                      )}
                    </div>
                  </div>
                  <span className="text-[11px] font-mono text-cyan-400 shrink-0">
                    #{p.id}
                  </span>
                </button>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}
