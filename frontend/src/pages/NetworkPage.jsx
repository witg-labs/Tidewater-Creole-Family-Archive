import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { CalendarClock, GitFork, Route, Users } from 'lucide-react';
import { fetchCachedJson } from '../utils/apiCache';
import {
  buildFocusModel,
  buildOverviewModel,
} from '../utils/networkGraphModel';
import ClanDetailPanel from '../components/network/ClanDetailPanel';
import ClanOverviewCanvas from '../components/network/ClanOverviewCanvas';
import FocusGraphCanvas from '../components/network/FocusGraphCanvas';
import NetworkEdgePanel from '../components/network/NetworkEdgePanel';
import NetworkNodeCard from '../components/network/NetworkNodeCard';
import NetworkSearch from '../components/network/NetworkSearch';
import PathFinderPanel from '../components/network/PathFinderPanel';

export default function NetworkPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const [doc, setDoc] = useState(null);
  const [personsSummary, setPersonsSummary] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [selectedClanEdge, setSelectedClanEdge] = useState(null);
  const [selectedNodeId, setSelectedNodeId] = useState(null);
  const [selectedEdgeId, setSelectedEdgeId] = useState(null);

  const personParam = searchParams.get('person');
  const focalId = personParam ? Number(personParam) : null;
  const fromParam = searchParams.get('from');
  const toParam = searchParams.get('to');
  const fromId = fromParam ? Number(fromParam) : null;
  const toId = toParam ? Number(toParam) : null;
  const isPathMode = !focalId && Boolean(fromParam || toParam || searchParams.get('mode') === 'path');
  const surnameParam = searchParams.get('surname') || null;
  const depth = Math.max(1, Math.min(3, Number(searchParams.get('depth')) || 1));
  const showAsserted = searchParams.get('asserted') === '1';
  const showCompiled = searchParams.get('compiled') !== '0';
  const pathIncludeCompiled = searchParams.get('compiled') === '1';

  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.all([
      fetchCachedJson('/api/documented-links.json'),
      fetchCachedJson('/api/persons_summary.json'),
    ])
      .then(([docData, summaryData]) => {
        if (!active) return;
        setDoc(docData);
        setPersonsSummary(Array.isArray(summaryData) ? summaryData : []);
        setError(null);
        setLoading(false);
      })
      .catch((err) => {
        if (!active) return;
        console.error('Failed to load network export:', err);
        setError('Unable to load archive link export.');
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  // Reset transient canvas selection when focal person changes
  useEffect(() => {
    setSelectedNodeId(focalId);
    setSelectedEdgeId(null);
  }, [focalId]);

  useEffect(() => {
    if (surnameParam) {
      setSelectedClanEdge(null);
    }
  }, [surnameParam]);

  const docNodeMap = useMemo(
    () => new Map((doc?.nodes || []).map((n) => [n.id, n])),
    [doc]
  );

  const summaryById = useMemo(
    () => new Map((personsSummary || []).map((p) => [p.id, p])),
    [personsSummary]
  );

  const headerMetrics = useMemo(() => {
    if (!doc) return null;
    const nodesTotal = doc.counts?.nodes ?? (doc.nodes || []).length;
    const edges = doc.edges || [];
    const byClass = doc.counts?.edges_by_class || edges.reduce(
      (acc, e) => {
        if (acc[e.class] !== undefined) acc[e.class] += 1;
        return acc;
      },
      { documented: 0, compiled: 0, asserted: 0 }
    );
    const edgesTotal = byClass.documented + byClass.compiled + byClass.asserted;
    const totalProfiles = personsSummary.length > 0 ? personsSummary.length : null;
    return { nodesTotal, totalProfiles, edgesTotal, byClass, generatedAt: doc.generated_at };
  }, [doc, personsSummary]);

  const overview = useMemo(() => {
    if (!doc || focalId) return null;
    return buildOverviewModel(doc, { showCompiled, showAsserted });
  }, [doc, focalId, showCompiled, showAsserted]);

  const focusModel = useMemo(() => {
    if (!doc || !focalId) return null;
    const fallbackPerson = summaryById.get(focalId) || null;
    return buildFocusModel(doc, focalId, {
      depth,
      showAsserted,
      fallbackPerson,
    });
  }, [doc, focalId, depth, showAsserted, summaryById]);

  const updateQuery = (mutator) => {
    const next = new URLSearchParams(searchParams);
    mutator(next);
    const qs = next.toString();
    navigate(qs ? `/network?${qs}` : '/network');
  };

  const handleFocusPerson = (id) => {
    const numId = Number(id);
    if (!numId) return;
    setSelectedClanEdge(null);
    updateQuery((params) => {
      params.delete('surname');
      params.delete('from');
      params.delete('to');
      params.delete('mode');
      params.delete('compiled');
      params.set('person', String(numId));
      params.set('depth', '1');
    });
  };

  const handleSelectClan = (surname) => {
    setSelectedClanEdge(null);
    updateQuery((params) => {
      params.delete('person');
      params.delete('depth');
      params.delete('from');
      params.delete('to');
      params.delete('mode');
      params.delete('compiled');
      params.set('surname', surname);
    });
  };

  const handleBackToOverview = () => {
    setSelectedClanEdge(null);
    updateQuery((params) => {
      params.delete('person');
      params.delete('depth');
      params.delete('surname');
      params.delete('from');
      params.delete('to');
      params.delete('mode');
      params.delete('compiled');
    });
  };

  const handleOpenPathFinder = (startFromId = null) => {
    setSelectedClanEdge(null);
    updateQuery((params) => {
      params.delete('person');
      params.delete('depth');
      params.delete('surname');
      params.delete('asserted');
      params.delete('compiled');
      if (startFromId) {
        params.delete('mode');
        params.set('from', String(startFromId));
      } else {
        params.set('mode', 'path');
      }
    });
  };

  const handleSetPathFrom = (id) => {
    updateQuery((params) => {
      params.delete('person');
      params.delete('depth');
      params.delete('surname');
      if (id) {
        params.delete('mode');
        params.set('from', String(id));
      } else {
        params.delete('from');
        if (!params.get('to')) params.set('mode', 'path');
      }
    });
  };

  const handleSetPathTo = (id) => {
    updateQuery((params) => {
      params.delete('person');
      params.delete('depth');
      params.delete('surname');
      if (id) {
        params.delete('mode');
        params.set('to', String(id));
      } else {
        params.delete('to');
        if (!params.get('from')) params.set('mode', 'path');
      }
    });
  };

  const handleSwapPathEndpoints = () => {
    updateQuery((params) => {
      const f = params.get('from');
      const t = params.get('to');
      if (t) params.set('from', t);
      else params.delete('from');
      if (f) params.set('to', f);
      else params.delete('to');
      if (!f && !t) params.set('mode', 'path');
      else params.delete('mode');
    });
  };

  const handleTogglePathCompiled = () => {
    updateQuery((params) => {
      if (pathIncludeCompiled) params.delete('compiled');
      else params.set('compiled', '1');
    });
  };

  const handleToggleAsserted = () => {
    updateQuery((params) => {
      if (showAsserted) params.delete('asserted');
      else params.set('asserted', '1');
    });
  };

  const handleToggleCompiled = () => {
    updateQuery((params) => {
      if (showCompiled) params.set('compiled', '0');
      else params.delete('compiled');
    });
  };

  const handleChangeDepth = (nextDepth) => {
    updateQuery((params) => {
      params.set('depth', String(nextDepth));
    });
  };

  const selectedFocusNode = useMemo(() => {
    if (!focusModel) return null;
    const targetId = selectedNodeId || focusModel.focalNode?.id;
    return (
      focusModel.nodes.find((n) => n.id === targetId) ||
      focusModel.focalNode ||
      null
    );
  }, [focusModel, selectedNodeId]);

  const selectedFocusEdge = useMemo(() => {
    if (!focusModel || !selectedEdgeId) return null;
    return focusModel.edges.find((e) => e.id === selectedEdgeId) || null;
  }, [focusModel, selectedEdgeId]);

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Module Header */}
      <div className="bg-[#0f1420]/90 backdrop-blur-md border border-white/10 rounded-2xl p-6 shadow-xl space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
          <div className="space-y-2 max-w-3xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/15 border border-cyan-500/30 text-xs font-mono text-cyan-300">
              <GitFork className="w-3.5 h-3.5" />
              <span>
                {focalId
                  ? 'Neighborhood Focus View'
                  : isPathMode
                    ? 'Kinship Path Finder'
                    : 'Clan Interconnection Overview'}
              </span>
            </div>
            <h1 className="font-serif-header text-2xl sm:text-3xl font-bold text-slate-100">
              {focalId && focusModel?.focalNode
                ? `${focusModel.focalNode.name} — Neighborhood`
                : isPathMode
                  ? 'How Are Two People Connected?'
                  : 'Archive Kinship Network'}
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              Explore how the archive&apos;s families connect. Solid lines are links backed by record evidence in the archive; dashed lines rest on compiled sources; faint dotted lines are asserted in trees and not yet proven.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 shrink-0">
            <NetworkSearch
              personsSummary={personsSummary}
              docNodeMap={docNodeMap}
              onFocusPerson={handleFocusPerson}
            />
            <div className="flex items-center gap-1.5 bg-[#0a0d14] border border-white/10 rounded-xl p-1">
              <button
                type="button"
                onClick={handleBackToOverview}
                className={`min-h-[40px] sm:min-h-[34px] px-3 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 transition-colors ${
                  !focalId && !isPathMode
                    ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-400/30'
                    : 'text-slate-300 hover:text-white hover:bg-white/5'
                }`}
              >
                <Users className="w-3.5 h-3.5" />
                <span>Overview</span>
              </button>
              <button
                type="button"
                onClick={() => handleOpenPathFinder(null)}
                className={`min-h-[40px] sm:min-h-[34px] px-3 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 transition-colors ${
                  isPathMode
                    ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-400/30'
                    : 'text-slate-300 hover:text-white hover:bg-white/5'
                }`}
              >
                <Route className="w-3.5 h-3.5" />
                <span>Path Finder</span>
              </button>
            </div>
          </div>
        </div>

        {/* Live export counts + tier toggles */}
        <div className="pt-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-3 text-xs">
          {headerMetrics ? (
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 font-mono text-slate-300">
              <span>
                <strong className="text-slate-100">{headerMetrics.nodesTotal.toLocaleString()}</strong>
                {headerMetrics.totalProfiles != null ? (
                  <> of <strong className="text-slate-100">{headerMetrics.totalProfiles.toLocaleString()}</strong> profiles in the documented-links network</>
                ) : (
                  <> people in the documented-links network</>
                )}
              </span>
              <span className="text-slate-600">·</span>
              <span>
                <strong className="text-slate-100">{headerMetrics.edgesTotal.toLocaleString()}</strong> ties
              </span>
              <span className="text-sky-300">
                Documented: {headerMetrics.byClass.documented.toLocaleString()}
              </span>
              <span className="text-amber-300">
                Compiled: {headerMetrics.byClass.compiled.toLocaleString()}
              </span>
              <span className="text-slate-400">
                Asserted: {headerMetrics.byClass.asserted.toLocaleString()}
              </span>
              <span className="inline-flex items-center gap-1 text-slate-400">
                <CalendarClock className="w-3.5 h-3.5" />
                <span>Export {headerMetrics.generatedAt}</span>
              </span>
            </div>
          ) : (
            <span className="font-mono text-slate-500">Loading archive export metadata…</span>
          )}

          {!isPathMode && (
            <div className="flex flex-wrap items-center gap-4">
              {!focalId && (
                <label className="inline-flex items-center gap-2 cursor-pointer text-slate-300 select-none min-h-[40px] sm:min-h-0">
                  <input
                    type="checkbox"
                    checked={showCompiled}
                    onChange={handleToggleCompiled}
                    className="rounded border-white/20 bg-[#0a0d14] text-amber-400 focus:ring-amber-400"
                  />
                  <span>Show compiled links</span>
                </label>
              )}
              <label className="inline-flex items-center gap-2 cursor-pointer text-slate-200 select-none min-h-[40px] sm:min-h-0">
                <input
                  type="checkbox"
                  checked={showAsserted}
                  onChange={handleToggleAsserted}
                  className="rounded border-white/20 bg-[#0a0d14] text-cyan-400 focus:ring-cyan-400"
                />
                <span>Show asserted (unproven) links</span>
              </label>
            </div>
          )}
        </div>
      </div>

      {/* Body */}
      {loading ? (
        <div className="bg-[#0f1420] border border-white/10 rounded-2xl p-20 text-center text-xs font-mono text-slate-400">
          <div className="inline-block w-8 h-8 border-2 border-cyan-500/30 border-t-cyan-400 rounded-full animate-spin mb-3" />
          <p>Loading tiered link export…</p>
        </div>
      ) : error ? (
        <div className="bg-[#0f1420] border border-rose-500/30 rounded-2xl p-10 text-center text-sm text-rose-300">
          {error}
        </div>
      ) : isPathMode ? (
        <PathFinderPanel
          doc={doc}
          personsSummary={personsSummary}
          docNodeMap={docNodeMap}
          summaryById={summaryById}
          fromId={fromId}
          toId={toId}
          includeCompiled={pathIncludeCompiled}
          onSetFrom={handleSetPathFrom}
          onSetTo={handleSetPathTo}
          onSwap={handleSwapPathEndpoints}
          onToggleCompiled={handleTogglePathCompiled}
          onFocusPerson={handleFocusPerson}
          onOpenClan={handleSelectClan}
        />
      ) : focalId ? (
        focusModel?.found ? (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
            <div className="lg:col-span-2">
              <FocusGraphCanvas
                focusModel={focusModel}
                selectedNodeId={selectedFocusNode?.id}
                selectedEdgeId={selectedEdgeId}
                depth={depth}
                showAsserted={showAsserted}
                onChangeDepth={handleChangeDepth}
                onSelectNode={(id) => {
                  setSelectedNodeId(id);
                  setSelectedEdgeId(null);
                }}
                onSelectEdge={(edge) => {
                  setSelectedEdgeId(edge.id);
                }}
              />
            </div>

            <div className="space-y-4">
              {selectedFocusNode && (
                <NetworkNodeCard
                  node={selectedFocusNode}
                  focalId={focalId}
                  allExportEdges={doc.edges}
                  displayedNodes={focusModel.nodes}
                  displayedEdges={focusModel.edges}
                  onFocusHere={handleFocusPerson}
                  onFindPathFromHere={(id) => handleOpenPathFinder(id)}
                />
              )}
              {selectedFocusEdge && (
                <NetworkEdgePanel
                  edge={selectedFocusEdge}
                  onFocusPerson={handleFocusPerson}
                  onClose={() => setSelectedEdgeId(null)}
                />
              )}
            </div>
          </div>
        ) : (
          <div className="bg-[#0f1420] border border-amber-500/30 rounded-2xl p-8 text-center space-y-3">
            <p className="text-sm text-slate-200">
              Person #{focalId} was not found in the archive link export or directory.
            </p>
            <button
              type="button"
              onClick={handleBackToOverview}
              className="px-4 py-2 rounded-xl bg-cyan-500/20 border border-cyan-400/40 text-cyan-300 text-xs font-semibold"
            >
              Return to Family Overview
            </button>
          </div>
        )
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          <div className="lg:col-span-2">
            {overview && (
              <ClanOverviewCanvas
                overview={overview}
                selectedClanSurname={surnameParam}
                selectedEdgeId={selectedClanEdge?.id}
                showAsserted={showAsserted}
                onSelectClan={handleSelectClan}
                onSelectClanEdge={(edge) => {
                  setSelectedClanEdge(edge);
                  if (surnameParam) {
                    updateQuery((params) => {
                      params.delete('surname');
                    });
                  }
                }}
              />
            )}
          </div>

          <div>
            <ClanDetailPanel
              doc={doc}
              selectedClanSurname={surnameParam}
              selectedClanEdge={selectedClanEdge}
              showAsserted={showAsserted}
              onFocusPerson={handleFocusPerson}
              onClose={() => {
                setSelectedClanEdge(null);
                if (surnameParam) {
                  updateQuery((params) => {
                    params.delete('surname');
                  });
                }
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
}
