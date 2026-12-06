import { useCallback, useEffect, useRef, useState } from 'react';
import { clampTransform, computeFitTransform } from '../../utils/networkGraphModel';

/**
 * Shared pan, clamped zoom, deterministic auto-fit, and native Fullscreen hook
 * used by both Overview and Focus graph canvases.
 */
export function useGraphViewport(bounds, fitTriggerKey) {
  const wrapperRef = useRef(null);
  const svgRef = useRef(null);
  const dragRef = useRef(null);

  const [size, setSize] = useState({ width: 960, height: 600 });
  const [transform, setTransform] = useState(() => computeFitTransform(bounds, 960, 600));
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Track container dimensions so Fit always matches visible viewport
  useEffect(() => {
    const el = svgRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return undefined;
    const updateSize = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setSize({ width: rect.width, height: rect.height });
      }
    };
    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Re-fit automatically on data / layout change or viewport resize
  useEffect(() => {
    setTransform(computeFitTransform(bounds, size.width, size.height));
  }, [fitTriggerKey, bounds, size.width, size.height]);

  // Keep React fullscreen state synced with native Escape-key exit
  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(document.fullscreenElement === wrapperRef.current);
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const fitToScreen = useCallback(() => {
    setTransform(computeFitTransform(bounds, size.width, size.height));
  }, [bounds, size.width, size.height]);

  const zoomBy = useCallback(
    (factor, anchorX = size.width / 2, anchorY = size.height / 2) => {
      setTransform((prev) => {
        const nextScale = prev.scale * factor;
        const ratio = nextScale / prev.scale;
        const next = {
          scale: nextScale,
          tx: anchorX - (anchorX - prev.tx) * ratio,
          ty: anchorY - (anchorY - prev.ty) * ratio,
        };
        return clampTransform(next, bounds, size.width, size.height);
      });
    },
    [bounds, size.width, size.height]
  );

  // Attach non-passive wheel zoom centered on pointer
  useEffect(() => {
    const el = svgRef.current;
    if (!el) return undefined;
    const onWheel = (e) => {
      e.preventDefault();
      const rect = el.getBoundingClientRect();
      const ax = e.clientX - rect.left;
      const ay = e.clientY - rect.top;
      zoomBy(e.deltaY < 0 ? 1.15 : 1 / 1.15, ax, ay);
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [zoomBy]);

  const handlePointerDown = useCallback((e) => {
    if (e.button !== 0) return;
    if (e.target.closest('[data-graph-interactive="true"]')) return;
    dragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      origTx: transform.tx,
      origTy: transform.ty,
    };
  }, [transform.tx, transform.ty]);

  const handlePointerMove = useCallback(
    (e) => {
      if (!dragRef.current) return;
      const dx = e.clientX - dragRef.current.startX;
      const dy = e.clientY - dragRef.current.startY;
      setTransform((prev) =>
        clampTransform(
          {
            scale: prev.scale,
            tx: dragRef.current.origTx + dx,
            ty: dragRef.current.origTy + dy,
          },
          bounds,
          size.width,
          size.height
        )
      );
    },
    [bounds, size.width, size.height]
  );

  const handlePointerUp = useCallback(() => {
    dragRef.current = null;
  }, []);

  const toggleFullscreen = useCallback(async () => {
    const el = wrapperRef.current;
    if (!el) return;
    try {
      if (document.fullscreenElement === el) {
        await document.exitFullscreen();
      } else if (el.requestFullscreen) {
        await el.requestFullscreen();
      }
    } catch (err) {
      console.error('Fullscreen toggle failed:', err);
    }
  }, []);

  return {
    wrapperRef,
    svgRef,
    size,
    transform,
    isFullscreen,
    fitToScreen,
    zoomBy,
    toggleFullscreen,
    pointerHandlers: {
      onPointerDown: handlePointerDown,
      onPointerMove: handlePointerMove,
      onPointerUp: handlePointerUp,
      onPointerCancel: handlePointerUp,
    },
  };
}
