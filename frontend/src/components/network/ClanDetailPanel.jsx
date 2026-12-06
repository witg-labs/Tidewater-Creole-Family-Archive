import React, { useMemo } from 'react';
import { Crosshair, GitFork, ShieldCheck, Users, X } from 'lucide-react';
import { formatPersonYears } from '../../utils/networkGraphModel';

/**
 * Detail panel for a selected clan node or a selected clan-pair edge in Overview.
 */
export default function ClanDetailPanel({
  doc,
  selectedClanSurname,
  selectedClanEdge,
  showAsserted,
  onFocusPerson,
  onClose,
}) {
  const nodesById = useMemo(
    () => new Map((doc?.nodes || []).map((n) => [n.id, n])),
    [doc]
  );

  // Person list & tier summary when a clan is selected
  const clanView = useMemo(() => {
    if (!selectedClanSurname || !doc) return null;
    const clanMeta =
      (doc.aggregates?.clans || []).find(
        (c) => c.surname.toLowerCase() === selectedClanSurname.toLowerCase()
      ) || null;
    if (!clanMeta) return { notFound: true, surname: selectedClanSurname };

    const canonicalSurname = clanMeta.surname;
    const docDeg = new Map();
    const compDeg = new Map();
    const assDeg = new Map();

    for (const e of doc.edges || []) {
      const targetMap =
        e.class === 'documented' ? docDeg : e.class === 'compiled' ? compDeg : assDeg;
      targetMap.set(e.source, (targetMap.get(e.source) || 0) + 1);
      targetMap.set(e.target, (targetMap.get(e.target) || 0) + 1);
    }

    const members = (doc.nodes || [])
      .filter((n) => n.surname === canonicalSurname)
      .map((n) => ({
        ...n,
        docLinks: docDeg.get(n.id) || 0,
        compLinks: compDeg.get(n.id) || 0,
        assLinks: assDeg.get(n.id) || 0,
      }))
      .sort((a, b) => {
        if (b.docLinks !== a.docLinks) return b.docLinks - a.docLinks;
        if (b.compLinks !== a.compLinks) return b.compLinks - a.compLinks;
        return a.name.localeCompare(b.name);
      });

    const connectedClans = (doc.aggregates?.clan_pairs || [])
      .filter((p) => p.a === canonicalSurname || p.b === canonicalSurname)
      .map((p) => ({
        other: p.a === canonicalSurname ? p.b : p.a,
        documented: p.documented,
        compiled: p.compiled,
        asserted: p.asserted,
      }))
      .filter((c) => c.documented > 0 || c.compiled > 0 || (showAsserted && c.asserted > 0))
      .sort((a, b) => b.documented - a.documented || b.compiled - a.compiled || a.other.localeCompare(b.other));

    return { notFound: false, clanMeta, members, connectedClans };
  }, [selectedClanSurname, doc, showAsserted]);

  // Person-level ties between two clans when a clan edge is selected
  const pairLinks = useMemo(() => {
    if (!selectedClanEdge || !doc) return [];
    const rank = { documented: 0, compiled: 1, asserted: 2 };
    const { a, b } = selectedClanEdge;
    return (doc.edges || [])
      .filter((e) => {
        if (e.class === 'asserted' && !showAsserted) return false;
        const sa = nodesById.get(e.source)?.surname;
        const sb = nodesById.get(e.target)?.surname;
        return (sa === a && sb === b) || (sa === b && sb === a);
      })
      .sort((x, y) => rank[x.class] - rank[y.class] || x.source - y.source)
      .map((e) => ({
        edge: e,
        left: nodesById.get(e.source),
        right: nodesById.get(e.target),
      }));
  }, [selectedClanEdge, doc, nodesById, showAsserted]);

  if (!selectedClanSurname && !selectedClanEdge) {
    return (
      <div className="bg-[#0f1420]/90 backdrop-blur-md border border-white/10 rounded-2xl p-5 text-xs text-slate-400 space-y-3">
        <div className="flex items-center gap-2 text-slate-200 font-semibold text-sm">
          <Users className="w-4 h-4 text-cyan-400" />
          <span>Family Interconnection Overview</span>
        </div>
        <p>
          Select any clan node to inspect its people, internal ties, and cross-family bridges, or click a connecting line between two clans to inspect the person-level links.
        </p>
        <p className="text-[11px] text-slate-500 border-t border-white/10 pt-3">
          Each clan node groups people the archive files under that surname — married names and spelling variants mean this is a filing map, not a genealogical proof claim.
        </p>
      </div>
    );
  }

  if (selectedClanEdge) {
    return (
      <div className="bg-[#0f1420]/95 backdrop-blur-md border border-white/10 rounded-2xl p-5 space-y-4 max-h-[620px] flex flex-col">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="text-[11px] font-mono text-cyan-400 uppercase tracking-wider">
              Cross-Family Bridges
            </div>
            <h3 className="text-base font-semibold text-slate-100 mt-0.5">
              {selectedClanEdge.a} ↔ {selectedClanEdge.b}
            </h3>
            <p className="text-xs font-mono text-slate-400 mt-1">
              Documented: {selectedClanEdge.documented} · Compiled: {selectedClanEdge.compiled} · Asserted: {selectedClanEdge.asserted}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close detail panel"
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/10"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="overflow-y-auto space-y-2 pr-1 custom-scrollbar">
          {pairLinks.length === 0 ? (
            <p className="text-xs text-slate-400">
              Only asserted ties exist between these two families. Enable &ldquo;Show asserted (unproven) links&rdquo; to inspect them.
            </p>
          ) : (
            pairLinks.map(({ edge, left, right }) => {
              const leftYears = formatPersonYears(left, left);
              const rightYears = formatPersonYears(right, right);
              const badgeColor =
                edge.class === 'documented'
                  ? 'bg-sky-500/15 text-sky-300 border-sky-500/30'
                  : edge.class === 'compiled'
                    ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                    : 'bg-slate-500/15 text-slate-300 border-white/15';
              return (
                <div
                  key={edge.id}
                  className="bg-[#0a0d14] border border-white/10 rounded-xl p-3 space-y-2 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className={`px-2 py-0.5 rounded-full border text-[10px] font-mono uppercase ${badgeColor}`}>
                      {edge.class}
                    </span>
                    <span className="text-[11px] font-mono text-slate-400">
                      {edge.relationship_types.join(', ')}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => onFocusPerson(left.id)}
                      className="text-left text-slate-100 hover:text-cyan-300 font-medium underline-offset-2 hover:underline"
                    >
                      {left.name}
                      {leftYears ? <span className="font-mono text-slate-400 ml-1">({leftYears})</span> : null}
                    </button>
                    <span className="text-slate-500">↔</span>
                    <button
                      type="button"
                      onClick={() => onFocusPerson(right.id)}
                      className="text-left text-slate-100 hover:text-cyan-300 font-medium underline-offset-2 hover:underline"
                    >
                      {right.name}
                      {rightYears ? <span className="font-mono text-slate-400 ml-1">({rightYears})</span> : null}
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    );
  }

  if (clanView?.notFound) {
    return (
      <div className="bg-[#0f1420]/95 backdrop-blur-md border border-amber-500/30 rounded-2xl p-5 space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="text-[11px] font-mono text-amber-300 uppercase">Surname Lookup</div>
            <h3 className="text-base font-semibold text-slate-100 mt-0.5">
              Clan &ldquo;{clanView.surname}&rdquo; not found
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Dismiss message"
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/10"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <p className="text-xs text-slate-300">
          No nodes with surname &ldquo;{clanView.surname}&rdquo; appear in the exported link graph. Browse the overview or search for an individual person above.
        </p>
      </div>
    );
  }

  const { clanMeta, members, connectedClans } = clanView;
  return (
    <div className="bg-[#0f1420]/95 backdrop-blur-md border border-white/10 rounded-2xl p-5 space-y-4 max-h-[620px] flex flex-col">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="text-[11px] font-mono text-cyan-400 uppercase tracking-wider">
            Archive Filing Clan
          </div>
          <h3 className="text-lg font-semibold text-slate-100 mt-0.5">
            {clanMeta.surname} ({clanMeta.persons} people in graph)
          </h3>
          <p className="text-[11px] text-slate-400 mt-1">
            People the archive files under &ldquo;{clanMeta.surname}&rdquo; — married names and spelling variants mean this is a filing map, not a proof claim.
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close clan panel"
          className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/10"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Tier summary + internal counts */}
      <div className="grid grid-cols-3 gap-2 text-center font-mono text-xs">
        <div className="bg-[#0a0d14] border border-sky-500/20 rounded-xl p-2">
          <div className="text-sky-300 font-bold text-sm">{clanMeta.documented_links}</div>
          <div className="text-[10px] text-slate-400">Doc ({clanMeta.internal_documented_links} int)</div>
        </div>
        <div className="bg-[#0a0d14] border border-amber-500/20 rounded-xl p-2">
          <div className="text-amber-300 font-bold text-sm">{clanMeta.compiled_links}</div>
          <div className="text-[10px] text-slate-400">Comp ({clanMeta.internal_compiled_links} int)</div>
        </div>
        <div className="bg-[#0a0d14] border border-white/10 rounded-xl p-2">
          <div className="text-slate-300 font-bold text-sm">{clanMeta.asserted_links}</div>
          <div className="text-[10px] text-slate-400">Assrt ({clanMeta.internal_asserted_links} int)</div>
        </div>
      </div>

      {connectedClans.length > 0 && (
        <div className="space-y-1.5">
          <div className="text-[11px] font-mono text-slate-400 flex items-center gap-1.5">
            <GitFork className="w-3.5 h-3.5 text-cyan-400" />
            <span>Connected Families ({connectedClans.length})</span>
          </div>
          <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto custom-scrollbar">
            {connectedClans.slice(0, 18).map((c) => (
              <span
                key={c.other}
                className="px-2 py-0.5 rounded-full bg-[#0a0d14] border border-white/10 text-[11px] font-mono text-slate-300"
              >
                {c.other} ({c.documented}d/{c.compiled}c{showAsserted ? `/${c.asserted}a` : ''})
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Clan member list sorted by documented degree */}
      <div className="flex-1 min-h-0 flex flex-col space-y-2">
        <div className="text-[11px] font-mono text-slate-400">
          People in {clanMeta.surname} (sorted by documented links)
        </div>
        <div className="overflow-y-auto space-y-2 pr-1 custom-scrollbar">
          {members.map((m) => {
            const years = formatPersonYears(m, m);
            return (
              <div
                key={m.id}
                className="bg-[#0a0d14] border border-white/10 rounded-xl p-3 flex items-center justify-between gap-3"
              >
                <div className="min-w-0 space-y-1">
                  <div className="text-xs font-semibold text-slate-100 truncate">
                    {m.name}
                    {years && <span className="font-mono text-slate-400 ml-1.5">({years})</span>}
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-mono">
                    <span className="text-sky-300">{m.docLinks} doc</span>
                    <span className="text-amber-300">{m.compLinks} comp</span>
                    <span className="text-slate-400">{m.assLinks} assrt</span>
                    <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-300 border border-emerald-500/20">
                      <ShieldCheck className="w-2.5 h-2.5" />
                      L{m.evidence_level}
                    </span>
                    {(m.flags || []).slice(0, 2).map((flag) => (
                      <span
                        key={flag}
                        className="px-1.5 py-0.5 rounded bg-white/5 text-slate-300 border border-white/10"
                      >
                        {flag}
                      </span>
                    ))}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onFocusPerson(m.id)}
                  className="min-h-[44px] sm:min-h-[34px] px-3 py-1.5 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-400/30 text-cyan-300 text-xs font-medium inline-flex items-center gap-1.5 shrink-0 transition-colors"
                >
                  <Crosshair className="w-3.5 h-3.5" />
                  <span>Focus</span>
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
