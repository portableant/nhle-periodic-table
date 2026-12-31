import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Crown, RotateCcw, Upload } from 'lucide-react';
import { ElementDrawer } from './components/ElementDrawer';
import { FilterBar } from './components/FilterBar';
import { HeaderBar } from './components/HeaderBar';
import { LegendStrip } from './components/LegendStrip';
import { PeriodicGrid } from './components/PeriodicGrid';
import { useNhleData } from './hooks/useNhleData';
import { usePeriodicMatrix } from './hooks/usePeriodicMatrix';
import {
  batchFetchWikidataByNhleIds,
  getCachedWikidataMedia,
} from './services/wikidataClient';
import { downloadPngPoster, downloadSvgPoster } from './utils/posterExport';
import { startHeritageTour } from './utils/guidedTour';
import { getHeritagePack } from './utils/heritagePacks';
import {
  buildShareUrl,
  parseShareStateFromUrl,
  syncBrowserShareUrl,
} from './utils/shareUrl';
import { HERITAGE_GROUPS } from './utils/taxonomy';

const INITIAL_FILTERS = {
  search: '',
  designations: [],
  atRiskOnly: false,
  liveOnly: false,
  rarityTiers: [],
  hiddenGroups: [],
  trailId: 'all',
};

export default function App() {
  const initialUrlState = useMemo(() => parseShareStateFromUrl(), []);

  const [darkMode, setDarkMode] = useState(() => {
    if (typeof initialUrlState.darkMode === 'boolean') return initialUrlState.darkMode;
    if (typeof window === 'undefined') return false;
    const saved = window.localStorage.getItem('nhle-theme');
    if (saved === 'dark') return true;
    if (saved === 'light') return false;
    return window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;
  });

  const [viewMode, setViewMode] = useState(initialUrlState.viewMode);
  const [colorMode, setColorMode] = useState(initialUrlState.colorMode);
  const [filters, setFilters] = useState(initialUrlState.filters);
  const [zoom, setZoom] = useState(1);

  const [hoveredGroup, setHoveredGroup] = useState(null);
  const [hoveredPeriod, setHoveredPeriod] = useState(null);
  const [lockedGroup, setLockedGroup] = useState(null);
  const [lockedPeriod, setLockedPeriod] = useState(null);

  const [selectedElement, setSelectedElement] = useState(null);
  const [selectedCell, setSelectedCell] = useState(null);
  const [isDraggingFile, setIsDraggingFile] = useState(false);

  // Wikidata photo sheen & on-card live ArcGIS GeoJSON map state
  const [showCardPhotos, setShowCardPhotos] = useState(true);
  const [isLoadingPhotos, setIsLoadingPhotos] = useState(false);
  const [mediaByEntry, setMediaByEntry] = useState({});
  const [activeMapCardIds, setActiveMapCardIds] = useState(() => new Set());
  const [exportingFormat, setExportingFormat] = useState(null);

  const searchInputRef = useRef(null);
  const dragCounterRef = useRef(0);
  const photoAbortRef = useRef(null);
  const pendingSiteRef = useRef(initialUrlState.siteEntry);
  const liveBootRanRef = useRef(false);

  const {
    records,
    activePackId,
    selectPack,
    sourceMode,
    isLoadingLive,
    hasCachedSnapshot,
    telemetry,
    fetchLive,
    queryLiveRadius,
    queryLiveKeyword,
    importLocalFile,
    restoreCachedSnapshot,
    resetToSeed,
  } = useNhleData({ initialPackId: initialUrlState.packId });

  const {
    enrichedRecords,
    matchingIds,
    hasActiveFilter,
    matrix,
    stats,
  } = usePeriodicMatrix(records, filters);

  const visibleGroups = useMemo(
    () => HERITAGE_GROUPS.filter((g) => !filters.hiddenGroups.includes(g.id)),
    [filters.hiddenGroups]
  );

  // Hydrate cached Wikidata media immediately & batch-fetch when Photos mode is active
  useEffect(() => {
    const initial = {};
    for (const rec of enrichedRecords) {
      const cached = getCachedWikidataMedia(rec.listEntry);
      if (cached) initial[rec.listEntry] = cached;
    }
    if (Object.keys(initial).length > 0) {
      setMediaByEntry((prev) => ({ ...prev, ...initial }));
    }

    if (!showCardPhotos || enrichedRecords.length === 0) return;

    photoAbortRef.current?.abort();
    const controller = new AbortController();
    photoAbortRef.current = controller;
    setIsLoadingPhotos(true);

    batchFetchWikidataByNhleIds(enrichedRecords, { signal: controller.signal })
      .then((resolvedMap) => {
        if (controller.signal.aborted) return;
        setMediaByEntry((prev) => ({ ...prev, ...resolvedMap }));
      })
      .catch(() => {
        // graceful offline fallback
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsLoadingPhotos(false);
      });

    return () => controller.abort();
  }, [showCardPhotos, enrichedRecords]);

  const photoCount = useMemo(
    () => Object.values(mediaByEntry).filter((m) => Boolean(m?.thumbUrl)).length,
    [mediaByEntry]
  );

  const handleMediaResolved = useCallback((listEntry, mediaObj) => {
    if (!listEntry || !mediaObj) return;
    setMediaByEntry((prev) => ({ ...prev, [listEntry]: mediaObj }));
  }, []);

  const handleToggleCardMap = useCallback((listEntry) => {
    setActiveMapCardIds((prev) => {
      const next = new Set(prev);
      if (next.has(listEntry)) next.delete(listEntry);
      else next.add(listEntry);
      return next;
    });
  }, []);

  const handleDiscoverRandom = useCallback(() => {
    const pool = enrichedRecords.filter((r) => matchingIds.has(r.listEntry));
    const list = pool.length > 0 ? pool : enrichedRecords;
    if (list.length === 0) return;
    const pick = list[Math.floor(Math.random() * list.length)];
    setSelectedCell(null);
    setSelectedElement(pick);
  }, [enrichedRecords, matchingIds]);

  // Auto-run shared Live NHLE radius/keyword query from URL on mount
  useEffect(() => {
    if (liveBootRanRef.current) return;
    liveBootRanRef.current = true;
    if (initialUrlState.livePlace) {
      queryLiveRadius({
        placeQuery: initialUrlState.livePlace,
        radiusKm: initialUrlState.liveRadiusKm,
        mergeWithPack: false,
      });
    } else if (initialUrlState.liveKeyword) {
      queryLiveKeyword({
        keyword: initialUrlState.liveKeyword,
        mergeWithPack: false,
      });
    }
  }, [initialUrlState, queryLiveKeyword, queryLiveRadius]);

  // Auto-open deep-linked NHLE site (?site=1000097) once records are hydrated
  useEffect(() => {
    const targetId = pendingSiteRef.current;
    if (!targetId || enrichedRecords.length === 0) return;
    const match = enrichedRecords.find((r) => String(r.listEntry) === String(targetId));
    if (match) {
      setSelectedElement(match);
      pendingSiteRef.current = null;
    }
  }, [enrichedRecords]);

  // Keep browser address bar synced with active pack, filters, live query & inspected site
  const shareState = useMemo(
    () => ({
      packId: activePackId,
      viewMode,
      colorMode,
      filters,
      siteEntry: selectedElement?.listEntry ?? null,
      liveMeta: sourceMode === 'live' ? telemetry.liveShareMeta : null,
    }),
    [activePackId, viewMode, colorMode, filters, selectedElement?.listEntry, sourceMode, telemetry.liveShareMeta]
  );

  useEffect(() => {
    syncBrowserShareUrl(shareState);
  }, [shareState]);

  const currentShareUrl = useMemo(() => buildShareUrl(shareState), [shareState]);

  const currentShareTitle = useMemo(() => {
    if (selectedElement) {
      return `${selectedElement.name} (NHLE #${selectedElement.listEntry}) — Periodic Table of Heritage`;
    }
    if (sourceMode === 'live' && telemetry.liveQueryLabel) {
      return `${telemetry.liveQueryLabel} — Periodic Table of Heritage`;
    }
    const pack = getHeritagePack(activePackId);
    return `${pack.name} — Periodic Table of Heritage`;
  }, [activePackId, selectedElement, sourceMode, telemetry.liveQueryLabel]);

  const getSiteShareUrl = useCallback(
    (entryId) =>
      buildShareUrl({
        ...shareState,
        siteEntry: entryId,
      }),
    [shareState]
  );

  // Sync Tailwind dark class
  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
      window.localStorage.setItem('nhle-theme', 'dark');
    } else {
      root.classList.remove('dark');
      window.localStorage.setItem('nhle-theme', 'light');
    }
  }, [darkMode]);

  const updateFilter = useCallback((key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
  }, []);

  const resetFilters = useCallback(() => {
    setFilters(INITIAL_FILTERS);
    setLockedGroup(null);
    setLockedPeriod(null);
  }, []);

  const handleHideGroup = useCallback((groupId) => {
    setFilters((prev) => {
      if (HERITAGE_GROUPS.length - prev.hiddenGroups.length <= 1) return prev;
      if (prev.hiddenGroups.includes(groupId)) return prev;
      return { ...prev, hiddenGroups: [...prev.hiddenGroups, groupId] };
    });
    setLockedGroup((cur) => (cur === groupId ? null : cur));
  }, []);

  const handleRestoreHiddenGroup = useCallback((groupId) => {
    setFilters((prev) => ({
      ...prev,
      hiddenGroups: prev.hiddenGroups.filter((id) => id !== groupId),
    }));
  }, []);

  const handleShowAllGroups = useCallback(() => {
    setFilters((prev) => ({ ...prev, hiddenGroups: [] }));
  }, []);

  const handleStartTour = useCallback(() => {
    setSelectedElement(null);
    setSelectedCell(null);
    startHeritageTour();
  }, []);

  // Global keyboard shortcuts: /, Cmd/Ctrl+K, V, R, D (Discover), ? (Tour), Esc
  useEffect(() => {
    const onKeyDown = (e) => {
      const target = e.target;
      const isTyping =
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target instanceof HTMLSelectElement ||
        target?.isContentEditable;

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchInputRef.current?.focus();
        searchInputRef.current?.select();
        return;
      }

      if (e.key === 'Escape') {
        if (selectedElement || selectedCell) {
          setSelectedElement(null);
          setSelectedCell(null);
        } else if (activeMapCardIds.size > 0) {
          setActiveMapCardIds(new Set());
        } else if (lockedGroup || lockedPeriod) {
          setLockedGroup(null);
          setLockedPeriod(null);
        } else if (filters.search) {
          updateFilter('search', '');
        }
        return;
      }

      if (isTyping) return;

      if (e.key === '/') {
        e.preventDefault();
        searchInputRef.current?.focus();
      } else if (e.key.toLowerCase() === 'v' && !e.metaKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault();
        setViewMode((m) => (m === 'specimen' ? 'family' : 'specimen'));
      } else if (e.key.toLowerCase() === 'r' && !e.metaKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault();
        setFilters((prev) => ({ ...prev, atRiskOnly: !prev.atRiskOnly }));
      } else if (e.key.toLowerCase() === 'd' && !e.metaKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault();
        handleDiscoverRandom();
      } else if (e.key === '?' && !e.metaKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault();
        handleStartTour();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    activeMapCardIds.size,
    filters.search,
    handleDiscoverRandom,
    handleStartTour,
    lockedGroup,
    lockedPeriod,
    selectedCell,
    selectedElement,
    updateFilter,
  ]);

  // Whole-window Drag & Drop for JSON/GeoJSON/CSV datasets
  const handleDragEnter = (e) => {
    e.preventDefault();
    dragCounterRef.current += 1;
    if (e.dataTransfer?.types?.includes('Files')) {
      setIsDraggingFile(true);
    }
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    dragCounterRef.current = Math.max(0, dragCounterRef.current - 1);
    if (dragCounterRef.current === 0) {
      setIsDraggingFile(false);
    }
  };

  const handleDragOver = (e) => {
    e.preventDefault();
  };

  const handleDrop = async (e) => {
    e.preventDefault();
    dragCounterRef.current = 0;
    setIsDraggingFile(false);
    const file = e.dataTransfer?.files?.[0];
    if (file) {
      setSelectedElement(null);
      setSelectedCell(null);
      setActiveMapCardIds(new Set());
      await importLocalFile(file);
    }
  };

  const handleExportSvg = async () => {
    setExportingFormat('svg');
    try {
      await downloadSvgPoster({
        matrix,
        visibleGroups,
        viewMode,
        colorMode,
        hasActiveFilter,
        matchingIds,
        stats,
        darkMode,
        sourceLabel: telemetry.sourceLabel,
        showCardPhotos,
        mediaByEntry,
      });
    } finally {
      setExportingFormat(null);
    }
  };

  const handleExportPng = async () => {
    setExportingFormat('png');
    try {
      await downloadPngPoster({
        matrix,
        visibleGroups,
        viewMode,
        colorMode,
        hasActiveFilter,
        matchingIds,
        stats,
        darkMode,
        sourceLabel: telemetry.sourceLabel,
        showCardPhotos,
        mediaByEntry,
      });
    } finally {
      setExportingFormat(null);
    }
  };

  return (
    <div
      className="flex h-screen w-screen flex-col overflow-hidden bg-[#f6f2ea] text-stone-900 dark:bg-[#070b18] dark:text-slate-100"
      onDragEnter={handleDragEnter}
      onDragLeave={handleDragLeave}
      onDragOver={handleDragOver}
      onDrop={handleDrop}
    >
      <HeaderBar
        darkMode={darkMode}
        onToggleDarkMode={() => setDarkMode((d) => !d)}
        activePackId={activePackId}
        onSelectPack={(packId) => {
          setSelectedElement(null);
          setSelectedCell(null);
          setActiveMapCardIds(new Set());
          selectPack(packId);
        }}
        sourceMode={sourceMode}
        isLoadingLive={isLoadingLive}
        hasCachedSnapshot={hasCachedSnapshot}
        telemetry={telemetry}
        onFetchLive={fetchLive}
        onQueryLiveRadius={async (opts) => {
          setSelectedElement(null);
          setSelectedCell(null);
          setActiveMapCardIds(new Set());
          return queryLiveRadius(opts);
        }}
        onQueryLiveKeyword={async (opts) => {
          setSelectedElement(null);
          setSelectedCell(null);
          setActiveMapCardIds(new Set());
          return queryLiveKeyword(opts);
        }}
        onImportFile={async (file) => {
          setSelectedElement(null);
          setSelectedCell(null);
          setActiveMapCardIds(new Set());
          await importLocalFile(file);
        }}
        onRestoreCache={restoreCachedSnapshot}
        onResetSeed={() => {
          setSelectedElement(null);
          setSelectedCell(null);
          setActiveMapCardIds(new Set());
          resetToSeed();
        }}
        onExportSvg={handleExportSvg}
        onExportPng={handleExportPng}
        exportingFormat={exportingFormat}
        zoom={zoom}
        onZoomChange={setZoom}
        stats={stats}
        showCardPhotos={showCardPhotos}
        isLoadingPhotos={isLoadingPhotos}
        photoCount={photoCount}
        onToggleCardPhotos={() => setShowCardPhotos((v) => !v)}
        onDiscoverRandom={handleDiscoverRandom}
        onStartTour={handleStartTour}
        shareUrl={currentShareUrl}
        shareTitle={currentShareTitle}
      />

      <FilterBar
        searchInputRef={searchInputRef}
        filters={filters}
        onUpdateFilter={updateFilter}
        onResetFilters={resetFilters}
        viewMode={viewMode}
        onChangeViewMode={setViewMode}
        colorMode={colorMode}
        onChangeColorMode={setColorMode}
        stats={stats}
        hasActiveFilter={hasActiveFilter}
        onRestoreHiddenGroup={handleRestoreHiddenGroup}
        onShowAllGroups={handleShowAllGroups}
      />

      {/* Live NHLE Telemetry Banner — makes live results immediately unmistakable */}
      {stats.liveTotal > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-emerald-300/80 bg-gradient-to-r from-emerald-50/95 via-teal-50/90 to-sky-50/85 px-4 py-1.5 text-xs text-emerald-950 dark:border-emerald-800/80 dark:from-emerald-950/85 dark:via-teal-950/75 dark:to-slate-900/90 dark:text-emerald-100">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-white shadow-sm">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-200 animate-pulse" />
              Live NHLE
            </span>
            <span className="font-bold">
              {telemetry.liveQueryLabel || 'Live Historic England Results'}
            </span>
            <span className="font-mono text-[11px] tabular-nums opacity-85">
              · <strong>{stats.liveTotal}</strong> live records
              {telemetry.latencyMs ? ` (${telemetry.latencyMs}ms)` : ''}
            </span>
            <span className="hidden sm:inline-flex items-center gap-1 rounded-full bg-violet-100/90 px-2 py-0.5 text-[10px] font-semibold text-violet-900 dark:bg-violet-900/60 dark:text-violet-200">
              <Crown className="h-2.5 w-2.5 text-amber-500" />
              + 15 UNESCO WHS retained
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => updateFilter('liveOnly', !filters.liveOnly)}
              className={`rounded-lg border px-2.5 py-0.5 text-[11px] font-semibold transition ${
                filters.liveOnly
                  ? 'border-emerald-700 bg-emerald-700 text-white'
                  : 'border-emerald-400/80 bg-white/85 text-emerald-900 hover:bg-emerald-100 dark:border-emerald-700 dark:bg-slate-900/80 dark:text-emerald-200'
              }`}
            >
              {filters.liveOnly ? 'Showing Live Only ✓' : 'Isolate Live Only'}
            </button>
            <button
              type="button"
              onClick={() => {
                updateFilter('liveOnly', false);
                setSelectedElement(null);
                setSelectedCell(null);
                resetToSeed();
              }}
              className="inline-flex items-center gap-1 rounded-lg border border-stone-300/80 bg-white/85 px-2.5 py-0.5 text-[11px] font-semibold text-stone-700 hover:bg-stone-100 dark:border-slate-700 dark:bg-slate-900/80 dark:text-slate-200"
            >
              <RotateCcw className="h-3 w-3" />
              Back to Pack
            </button>
          </div>
        </div>
      )}

      <PeriodicGrid
        matrix={matrix}
        visibleGroups={visibleGroups}
        viewMode={viewMode}
        colorMode={colorMode}
        hasActiveFilter={hasActiveFilter}
        matchingIds={matchingIds}
        selectedEntryId={selectedElement?.listEntry ?? null}
        selectedCellKey={selectedCell?.cellKey ?? null}
        hoveredGroup={hoveredGroup}
        hoveredPeriod={hoveredPeriod}
        lockedGroup={lockedGroup}
        lockedPeriod={lockedPeriod}
        onHoverGroup={setHoveredGroup}
        onHoverPeriod={setHoveredPeriod}
        onToggleLockGroup={(gid) => setLockedGroup((cur) => (cur === gid ? null : gid))}
        onToggleLockPeriod={(pid) => setLockedPeriod((cur) => (cur === pid ? null : pid))}
        onHideGroup={handleHideGroup}
        onSelectElement={(item, cell) => {
          setSelectedElement(item);
          setSelectedCell(cell || null);
        }}
        onSelectCellFamily={(cell) => {
          setSelectedElement(null);
          setSelectedCell(cell);
        }}
        zoom={zoom}
        showCardPhotos={showCardPhotos}
        mediaByEntry={mediaByEntry}
        activeMapCardIds={activeMapCardIds}
        onToggleCardMap={handleToggleCardMap}
        darkMode={darkMode}
      />

      <LegendStrip />

      <ElementDrawer
        isOpen={Boolean(selectedElement || selectedCell)}
        selectedElement={selectedElement}
        selectedCell={selectedCell}
        allRecords={enrichedRecords}
        mediaByEntry={mediaByEntry}
        onMediaResolved={handleMediaResolved}
        darkMode={darkMode}
        onClose={() => {
          setSelectedElement(null);
          setSelectedCell(null);
        }}
        onSelectElement={(item, cell) => {
          setSelectedElement(item);
          if (cell !== undefined) setSelectedCell(cell);
        }}
        onBackToCell={() => setSelectedElement(null)}
        getSiteShareUrl={getSiteShareUrl}
      />

      {/* Drag & Drop File Upload Overlay */}
      {isDraggingFile && (
        <div className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm">
          <div className="flex flex-col items-center rounded-2xl border-2 border-dashed border-indigo-400 bg-white/95 px-10 py-8 text-center shadow-2xl dark:bg-slate-900/95">
            <Upload className="h-10 w-10 text-indigo-500" />
            <p className="mt-3 font-display text-lg font-bold text-stone-900 dark:text-white">
              Drop NHLE Dataset to Re-Bin Matrix
            </p>
            <p className="mt-1 text-xs text-stone-500 dark:text-slate-400">
              Supports JSON, GeoJSON FeatureCollection (with live geometries!), or CSV — 100% local
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
