import React from 'react';
import { Link } from 'react-router-dom';
import { Crosshair, Download, ExternalLink, Route, ShieldCheck, Tag, User } from 'lucide-react';
import {
  computePersonTierCounts,
  formatPersonYears,
  toDrawioGraphInputs,
} from '../../utils/networkGraphModel';
import {
  buildGenealogicalHierarchy,
  computePedigreeLayout,
  downloadDrawioFile,
  generateDrawioXml,
} from '../../utils/drawioPedigreeGenerator';

/**
 * Focus View selected-person card with living-safe dates, tier counts,
 * evidence/flag badges, Focus here, Profile link, Draw.io export, and Stage 3 stub.
 */
export default function NetworkNodeCard({
  node,
  focalId,
  allExportEdges,
  displayedNodes,
  displayedEdges,
  onFocusHere,
  onFindPathFromHere,
}) {
  if (!node) return null;

  const years = formatPersonYears(node, node);
  const tierCounts = computePersonTierCounts(node.id, allExportEdges);
  const isAlreadyFocal = node.id === focalId;

  const handleDownloadDrawio = () => {
    const { nodesById, legacyEdges } = toDrawioGraphInputs(displayedNodes, displayedEdges);
    const model = buildGenealogicalHierarchy(focalId || node.id, nodesById, legacyEdges, {
      mode: 'descendancy',
      maxGenerations: 4,
    });
    const layout = computePedigreeLayout(model);
    const title = `${node.name || `Person_${node.id}`}_Kinship_Pedigree`;
    const xml = generateDrawioXml(layout, { title });
    downloadDrawioFile(xml, `${title.replace(/\s+/g, '_')}.drawio`);
  };

  return (
    <div className="bg-[#0f1420]/95 backdrop-blur-md border border-white/10 rounded-2xl p-5 space-y-4">
      <div className="flex items-start gap-3">
        <div className="w-10 h-10 rounded-xl bg-cyan-500/15 border border-cyan-400/30 flex items-center justify-center shrink-0">
          <User className="w-5 h-5 text-cyan-300" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="text-base font-semibold text-slate-100">{node.name}</h3>
            <span className="text-[11px] font-mono text-slate-400">#{node.id}</span>
          </div>
          {years ? (
            <p className="text-xs font-mono text-slate-400 mt-0.5">{years}</p>
          ) : node.is_living ? (
            <p className="text-[11px] font-mono text-slate-500 mt-0.5">Living individual — dates withheld</p>
          ) : null}
        </div>
      </div>

      {/* Link counts by tier */}
      <div className="bg-[#0a0d14] border border-white/10 rounded-xl px-3.5 py-2.5 text-xs font-mono text-slate-200">
        Documented links: <strong className="text-sky-300">{tierCounts.documented}</strong>
        {' · '}Compiled: <strong className="text-amber-300">{tierCounts.compiled}</strong>
        {' · '}Asserted: <strong className="text-slate-300">{tierCounts.asserted}</strong>
      </div>

      {/* Evidence badges (level + category-only flags, severity-neutral) */}
      <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-mono">
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-500/10 border border-emerald-500/25 text-emerald-300">
          <ShieldCheck className="w-3.5 h-3.5" />
          Evidence Level {node.evidence_level}
        </span>
        {(node.flags || []).map((flag) => (
          <span
            key={flag}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white/5 border border-white/10 text-slate-300"
          >
            <Tag className="w-3 h-3 text-slate-400" />
            {flag}
          </span>
        ))}
      </div>

      {/* Actions */}
      <div className="flex flex-wrap items-center gap-2 pt-1">
        {!isAlreadyFocal && (
          <button
            type="button"
            onClick={() => onFocusHere(node.id)}
            className="min-h-[44px] sm:min-h-[36px] px-3.5 py-1.5 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/40 text-cyan-200 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
          >
            <Crosshair className="w-3.5 h-3.5" />
            <span>Focus here</span>
          </button>
        )}

        <Link
          to={`/ancestors/${node.id}`}
          className="min-h-[44px] sm:min-h-[36px] px-3.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-slate-100 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
        >
          <span>Profile</span>
          <ExternalLink className="w-3.5 h-3.5" />
        </Link>

        {displayedEdges && displayedEdges.length > 0 && (
          <button
            type="button"
            onClick={handleDownloadDrawio}
            className="min-h-[44px] sm:min-h-[36px] px-3 py-1.5 rounded-xl bg-[#0a0d14] hover:bg-white/5 border border-white/15 text-slate-200 text-xs font-medium inline-flex items-center gap-1.5 transition-colors"
          >
            <Download className="w-3.5 h-3.5 text-amber-300" />
            <span>Export .drawio</span>
          </button>
        )}

        <button
          type="button"
          onClick={() => onFindPathFromHere && onFindPathFromHere(node.id)}
          className="min-h-[44px] sm:min-h-[36px] px-3 py-1.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/35 text-amber-200 text-xs font-medium inline-flex items-center gap-1.5 transition-colors"
        >
          <Route className="w-3.5 h-3.5" />
          <span>Find path from here</span>
        </button>
      </div>
    </div>
  );
}
