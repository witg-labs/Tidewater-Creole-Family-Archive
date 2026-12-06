import React from 'react';
import { Maximize2, Minimize2, Scan, ZoomIn, ZoomOut } from 'lucide-react';

/**
 * Shared canvas zoom / fit / native-fullscreen controls.
 */
export default function GraphControls({
  onZoomIn,
  onZoomOut,
  onFit,
  onToggleFullscreen,
  isFullscreen,
}) {
  return (
    <div className="flex items-center gap-1 bg-[#0a0d14]/90 backdrop-blur-md border border-white/10 rounded-xl p-1 shadow-lg">
      <button
        type="button"
        onClick={onZoomIn}
        title="Zoom in"
        aria-label="Zoom in"
        className="min-w-[44px] min-h-[44px] sm:min-w-[34px] sm:min-h-[34px] flex items-center justify-center rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-colors"
      >
        <ZoomIn className="w-4 h-4" />
      </button>
      <button
        type="button"
        onClick={onZoomOut}
        title="Zoom out"
        aria-label="Zoom out"
        className="min-w-[44px] min-h-[44px] sm:min-w-[34px] sm:min-h-[34px] flex items-center justify-center rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-colors"
      >
        <ZoomOut className="w-4 h-4" />
      </button>
      <button
        type="button"
        onClick={onFit}
        title="Fit graph to viewport"
        aria-label="Fit graph to viewport"
        className="px-2.5 min-h-[44px] sm:min-h-[34px] flex items-center gap-1.5 rounded-lg text-xs font-medium text-cyan-300 hover:text-white hover:bg-cyan-500/20 transition-colors"
      >
        <Scan className="w-3.5 h-3.5" />
        <span>Fit</span>
      </button>
      <button
        type="button"
        onClick={onToggleFullscreen}
        title={isFullscreen ? 'Exit fullscreen (Esc)' : 'Enter fullscreen'}
        aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
        className="min-w-[44px] min-h-[44px] sm:min-w-[34px] sm:min-h-[34px] flex items-center justify-center rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-colors"
      >
        {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
      </button>
    </div>
  );
}
