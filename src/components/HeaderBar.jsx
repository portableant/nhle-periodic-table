import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertCircle,
  Check,
  ChevronDown,
  CloudDownload,
  Compass,
  Crown,
  Database,
  Download,
  FileImage,
  HelpCircle,
  Image as ImageIcon,
  Layers,
  Link2,
  Loader2,
  LocateFixed,
  Mail,
  MapPin,
  Moon,
  Radio,
  RotateCcw,
  Search,
  Share2,
  Sparkles,
  Sun,
  Upload,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  getHeritagePack,
  HERITAGE_PACKS,
  UNESCO_WHS_JEWELS,
} from '../utils/heritagePacks';
import { buildSocialShareTargets, copyShareText } from '../utils/shareUrl';

const RADIUS_OPTIONS = [2, 5, 10, 25];
const PLACE_PRESETS = ['BA1 2LR', 'York', 'Durham', 'Whitby', 'Salisbury'];
const KEYWORD_PRESETS = ['windmill', 'lighthouse', 'viaduct', 'cinema', 'bunker', 'lido'];

function useViewportClampedPopover(triggerRef, isOpen, preferredWidth = 340, align = 'left') {
  const [coords, setCoords] = useState(null);

  const updatePosition = useCallback(() => {
    const el = triggerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const pad = 12;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const width = Math.min(preferredWidth, vw - pad * 2);

    let left = align === 'right' ? rect.right - width : rect.left;
    left = Math.max(pad, Math.min(left, vw - width - pad));

    const top = Math.min(rect.bottom + 8, vh - 120);
    const maxHeight = Math.max(180, vh - top - pad);

    setCoords({ top, left, width, maxHeight });
  }, [triggerRef, preferredWidth, align]);

  useLayoutEffect(() => {
    if (!isOpen) return;
    updatePosition();
    window.addEventListener('resize', updatePosition);
    window.addEventListener('scroll', updatePosition, true);
    return () => {
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('scroll', updatePosition, true);
    };
  }, [isOpen, updatePosition]);

  return coords;
}

export function HeaderBar({
  darkMode,
  onToggleDarkMode,
  activePackId,
  onSelectPack,
  sourceMode,
  isLoadingLive,
  hasCachedSnapshot,
  telemetry,
  onFetchLive,
  onQueryLiveRadius,
  onQueryLiveKeyword,
  onImportFile,
  onRestoreCache,
  onResetSeed,
  onExportSvg,
  onExportPng,
  exportingFormat,
  zoom,
  onZoomChange,
  stats,
  showCardPhotos,
  isLoadingPhotos,
  photoCount,
  onToggleCardPhotos,
  onDiscoverRandom,
  onStartTour,
  shareUrl,
  shareTitle,
}) {
  const fileInputRef = useRef(null);
  const packBtnRef = useRef(null);
  const packPanelRef = useRef(null);
  const liveBtnRef = useRef(null);
  const livePanelRef = useRef(null);
  const shareBtnRef = useRef(null);
  const sharePanelRef = useRef(null);
  const exportBtnRef = useRef(null);
  const exportPanelRef = useRef(null);

  const [packMenuOpen, setPackMenuOpen] = useState(false);
  const [liveMenuOpen, setLiveMenuOpen] = useState(false);
  const [shareMenuOpen, setShareMenuOpen] = useState(false);
  const [exportMenuOpen, setExportMenuOpen] = useState(false);
  const [copiedShareLink, setCopiedShareLink] = useState(false);

  // Live NHLE popover form state
  const [liveTab, setLiveTab] = useState('radius'); // 'radius' | 'keyword'
  const [placeInput, setPlaceInput] = useState('BA1 2LR');
  const [radiusKm, setRadiusKm] = useState(5);
  const [keywordInput, setKeywordInput] = useState('lighthouse');
  const [mergeWithPack, setMergeWithPack] = useState(false);
  const [geoBusy, setGeoBusy] = useState(false);
  const [localLiveError, setLocalLiveError] = useState('');

  const currentPack = getHeritagePack(activePackId);
  const packCoords = useViewportClampedPopover(packBtnRef, packMenuOpen, 356, 'left');
  const liveCoords = useViewportClampedPopover(liveBtnRef, liveMenuOpen, 376, 'right');
  const shareCoords = useViewportClampedPopover(shareBtnRef, shareMenuOpen, 340, 'right');
  const exportCoords = useViewportClampedPopover(exportBtnRef, exportMenuOpen, 256, 'right');

  useEffect(() => {
    if (!packMenuOpen && !liveMenuOpen && !shareMenuOpen && !exportMenuOpen) return;
    const onPointerDown = (e) => {
      if (
        packMenuOpen &&
        !packBtnRef.current?.contains(e.target) &&
        !packPanelRef.current?.contains(e.target)
      ) {
        setPackMenuOpen(false);
      }
      if (
        liveMenuOpen &&
        !liveBtnRef.current?.contains(e.target) &&
        !livePanelRef.current?.contains(e.target)
      ) {
        setLiveMenuOpen(false);
      }
      if (
        shareMenuOpen &&
        !shareBtnRef.current?.contains(e.target) &&
        !sharePanelRef.current?.contains(e.target)
      ) {
        setShareMenuOpen(false);
      }
      if (
        exportMenuOpen &&
        !exportBtnRef.current?.contains(e.target) &&
        !exportPanelRef.current?.contains(e.target)
      ) {
        setExportMenuOpen(false);
      }
    };
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        setPackMenuOpen(false);
        setLiveMenuOpen(false);
        setShareMenuOpen(false);
        setExportMenuOpen(false);
      }
    };
    window.addEventListener('mousedown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [packMenuOpen, liveMenuOpen, shareMenuOpen, exportMenuOpen]);

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      onImportFile(file);
      e.target.value = '';
    }
  };

  const handleSubmitRadius = async (e) => {
    e?.preventDefault();
    setLocalLiveError('');
    const res = await onQueryLiveRadius({
      placeQuery: placeInput,
      radiusKm,
      mergeWithPack,
    });
    if (res?.ok) setLiveMenuOpen(false);
    else if (res?.error) setLocalLiveError(res.error);
  };

  const handleUseMyLocation = () => {
    setLocalLiveError('');
    if (!navigator.geolocation) {
      setLocalLiveError('Browser geolocation is unavailable.');
      return;
    }
    setGeoBusy(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        setGeoBusy(false);
        const res = await onQueryLiveRadius({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          locationLabel: 'My Location',
          radiusKm,
          mergeWithPack,
        });
        if (res?.ok) setLiveMenuOpen(false);
        else if (res?.error) setLocalLiveError(res.error);
      },
      (err) => {
        setGeoBusy(false);
        setLocalLiveError(err?.message || 'Location permission denied.');
      },
      { enableHighAccuracy: false, timeout: 8000 }
    );
  };

  const handleSubmitKeyword = async (e) => {
    e?.preventDefault();
    setLocalLiveError('');
    const res = await onQueryLiveKeyword({
      keyword: keywordInput,
      mergeWithPack,
    });
    if (res?.ok) setLiveMenuOpen(false);
    else if (res?.error) setLocalLiveError(res.error);
  };

  const hasLiveRecords = (stats.liveTotal || 0) > 0;

  return (
    <header className="heritage-dock sticky top-0 z-40">
      <div className="mx-auto flex flex-wrap items-center justify-between gap-x-3 gap-y-2 px-4 py-2">
        {/* Left: Editorial Brand + Pack Selector */}
        <div className="flex min-w-0 items-center gap-3">
          <div className="relative flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-gradient-to-br from-indigo-600 via-purple-600 to-amber-500 text-white shadow-md ring-1 ring-white/40">
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-white/35 via-transparent to-transparent" />
            <Compass className="relative h-5 w-5 drop-shadow" strokeWidth={2.2} />
          </div>

          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="truncate font-display text-base sm:text-lg font-bold tracking-tight text-stone-950 dark:text-white">
                Periodic Table of Heritage
              </h1>
              <span className="hidden lg:inline-flex items-center gap-1 rounded-full border border-violet-300/75 bg-gradient-to-r from-violet-50 to-amber-50 px-2 py-0.5 text-[10px] font-semibold text-violet-900 dark:border-violet-700/75 dark:from-violet-950/80 dark:to-indigo-950/80 dark:text-violet-200">
                <Crown className="h-2.5 w-2.5 text-amber-500" />
                {UNESCO_WHS_JEWELS.length} WHS
              </span>
            </div>
            <p className="hidden sm:block truncate text-[11px] text-stone-500 dark:text-slate-400">
              Historic England NHLE ·{' '}
              <span className="font-mono tabular-nums font-semibold text-stone-700 dark:text-slate-300">
                {stats.occupiedCells}/{stats.totalCells}
              </span>{' '}
              cells occupied
            </p>
          </div>

          <div className="hidden md:block h-6 w-px bg-stone-300/70 dark:bg-slate-700/70" />

          {/* Viewport-Safe Heritage Pack Picker Trigger */}
          <button
            ref={packBtnRef}
            data-tour="pack-switcher"
            type="button"
            onClick={() => {
              setLiveMenuOpen(false);
              setShareMenuOpen(false);
              setExportMenuOpen(false);
              setPackMenuOpen((o) => !o);
            }}
            aria-expanded={packMenuOpen}
            aria-haspopup="menu"
            className="inline-flex max-w-[235px] items-center gap-2 rounded-xl border border-stone-300/90 bg-white/90 px-2.5 py-1.5 text-xs font-semibold text-stone-900 shadow-sm transition hover:border-indigo-400 hover:shadow dark:border-slate-700 dark:bg-slate-900/90 dark:text-slate-100 dark:hover:border-indigo-500"
            title="Switch themed 100-site Heritage Pack (all 15 UNESCO WHS Jewels always retained)"
          >
            <span
              className={`inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-gradient-to-br text-white shadow-sm ${
                hasLiveRecords ? 'from-emerald-500 to-teal-600' : currentPack.badgeClass
              }`}
            >
              {hasLiveRecords ? <Radio className="h-3 w-3" /> : <Layers className="h-3 w-3" />}
            </span>
            <span className="truncate">
              {hasLiveRecords
                ? telemetry.liveQueryLabel || 'Live NHLE Query'
                : sourceMode === 'custom'
                ? 'Custom Upload'
                : sourceMode === 'cached'
                ? 'Cached NHLE'
                : currentPack.shortName}
            </span>
            <span className="shrink-0 rounded-full bg-stone-100 px-1.5 py-0.5 font-mono text-[10px] font-bold tabular-nums text-stone-700 dark:bg-slate-800 dark:text-slate-300">
              {telemetry.recordCount}
            </span>
            <ChevronDown
              className={`h-3.5 w-3.5 shrink-0 text-stone-500 transition-transform ${
                packMenuOpen ? 'rotate-180' : ''
              }`}
            />
          </button>
        </div>

        {/* Right: Streamlined Action Dock */}
        <div className="flex items-center gap-1.5">
          <div data-tour="photos-discover" className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onDiscoverRandom}
              className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-indigo-600 to-purple-600 px-2.5 py-1.5 text-xs font-semibold text-white shadow-sm ring-1 ring-white/25 transition hover:from-indigo-500 hover:to-purple-500 hover:shadow-md active:scale-[0.98]"
              title="Discover a random heritage specimen (Shortcut: D)"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Discover</span>
            </button>

            <button
              type="button"
              onClick={onToggleCardPhotos}
              aria-pressed={showCardPhotos}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold shadow-sm transition ${
                showCardPhotos
                  ? 'border-teal-500 bg-gradient-to-r from-teal-600 to-emerald-600 text-white shadow-sm ring-1 ring-white/20'
                  : 'border-stone-300/90 bg-white/85 text-stone-700 hover:border-teal-400 hover:text-teal-800 dark:border-slate-700 dark:bg-slate-900/80 dark:text-slate-200'
              }`}
              title="Toggle Wikimedia Commons photography on tiles"
            >
              {isLoadingPhotos ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <ImageIcon className="h-3.5 w-3.5" />
              )}
              <span className="hidden sm:inline">
                {showCardPhotos && isLoadingPhotos ? `Photos (${photoCount})` : 'Photos'}
              </span>
            </button>
          </div>

          {/* Targeted Live NHLE Query Popover Trigger */}
          <button
            ref={liveBtnRef}
            data-tour="live-nhle"
            type="button"
            onClick={() => {
              setPackMenuOpen(false);
              setShareMenuOpen(false);
              setExportMenuOpen(false);
              setLocalLiveError('');
              setLiveMenuOpen((o) => !o);
            }}
            aria-expanded={liveMenuOpen}
            aria-haspopup="dialog"
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold shadow-sm transition ${
              hasLiveRecords
                ? 'border-emerald-500 bg-emerald-600 text-white shadow-sm hover:bg-emerald-500'
                : 'border-stone-300/90 bg-white/85 text-stone-700 hover:border-emerald-500 hover:text-emerald-800 dark:border-slate-700 dark:bg-slate-900/80 dark:text-slate-200 dark:hover:border-emerald-500 dark:hover:text-emerald-300'
            }`}
            title="Query Historic England's live 400,000+ NHLE database by UK postcode, town radius, or keyword"
          >
            {isLoadingLive ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : hasLiveRecords ? (
              <span className="h-2 w-2 rounded-full bg-white animate-pulse" />
            ) : (
              <CloudDownload className="h-3.5 w-3.5" />
            )}
            <span className="hidden md:inline">
              {isLoadingLive
                ? 'Querying…'
                : hasLiveRecords
                ? `Live (${stats.liveTotal})`
                : 'Live NHLE'}
            </span>
            <ChevronDown
              className={`h-3 w-3 opacity-75 transition-transform ${
                liveMenuOpen ? 'rotate-180' : ''
              }`}
            />
          </button>

          {/* Hidden File Input */}
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,.geojson,.csv"
            onChange={handleFileChange}
            className="hidden"
          />

          {/* Share Current View URL Button */}
          <button
            ref={shareBtnRef}
            type="button"
            onClick={() => {
              setPackMenuOpen(false);
              setLiveMenuOpen(false);
              setExportMenuOpen(false);
              setCopiedShareLink(false);
              setShareMenuOpen((o) => !o);
            }}
            aria-expanded={shareMenuOpen}
            aria-haspopup="dialog"
            className="inline-flex items-center gap-1 rounded-lg border border-stone-300/90 bg-white/85 px-2 py-1.5 text-xs font-semibold text-stone-700 shadow-sm transition hover:border-indigo-400 hover:text-indigo-700 dark:border-slate-700 dark:bg-slate-900/80 dark:text-slate-200 dark:hover:border-indigo-400 dark:hover:text-indigo-300"
            title="Share direct link to this pack, filters, live query, or site"
            aria-label="Share current view link"
          >
            <Share2 className="h-3.5 w-3.5" />
            <span className="hidden lg:inline">Share</span>
          </button>

          {/* Compact Export, Import & Zoom Menu */}
          <button
            ref={exportBtnRef}
            data-tour="export-menu"
            type="button"
            onClick={() => {
              setPackMenuOpen(false);
              setLiveMenuOpen(false);
              setShareMenuOpen(false);
              setExportMenuOpen((o) => !o);
            }}
            aria-expanded={exportMenuOpen}
            aria-haspopup="menu"
            className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300/90 bg-white/85 px-2.5 py-1.5 text-xs font-semibold text-stone-700 shadow-sm transition hover:border-stone-400 dark:border-slate-700 dark:bg-slate-900/80 dark:text-slate-200"
            title="Export SVG/PNG poster, import dataset, or adjust zoom"
          >
            {exportingFormat ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin text-indigo-500" />
            ) : (
              <Download className="h-3.5 w-3.5" />
            )}
            <span className="hidden sm:inline">
              {exportingFormat ? `Exporting…` : 'Export'}
            </span>
            <ChevronDown
              className={`h-3 w-3 text-stone-400 transition-transform ${
                exportMenuOpen ? 'rotate-180' : ''
              }`}
            />
          </button>

          {/* Interactive Guided Tour Button */}
          <button
            type="button"
            onClick={onStartTour}
            className="inline-flex items-center gap-1 rounded-lg border border-stone-300/90 bg-white/85 px-2 py-1.5 text-xs font-semibold text-stone-700 shadow-sm transition hover:border-indigo-400 hover:text-indigo-700 dark:border-slate-700 dark:bg-slate-900/80 dark:text-slate-200 dark:hover:border-indigo-400 dark:hover:text-indigo-300"
            title="Take an interactive guided tour of the Periodic Table of Heritage (Shortcut: ?)"
            aria-label="Start interactive guided tour"
          >
            <HelpCircle className="h-3.5 w-3.5" />
            <span className="hidden xl:inline">Tour</span>
          </button>

          <button
            type="button"
            onClick={onToggleDarkMode}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-stone-300/90 bg-white/85 text-stone-700 shadow-sm transition hover:border-amber-400 dark:border-slate-700 dark:bg-slate-900/80 dark:text-amber-300"
            title={darkMode ? 'Switch to Warm Gallery Light Theme' : 'Switch to Midnight Observatory Dark Theme'}
            aria-label="Toggle colour theme"
          >
            {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Viewport-Safe Portal: Heritage Pack Switcher */}
      {packMenuOpen &&
        packCoords &&
        createPortal(
          <div
            ref={packPanelRef}
            role="menu"
            style={{
              position: 'fixed',
              top: `${packCoords.top}px`,
              left: `${packCoords.left}px`,
              width: `${packCoords.width}px`,
              maxHeight: `${packCoords.maxHeight}px`,
            }}
            className="heritage-popover periodic-scroll z-[999] overflow-y-auto rounded-2xl p-2"
          >
            <div className="flex items-center justify-between px-2.5 py-1.5">
              <div>
                <div className="font-display text-sm font-bold text-stone-900 dark:text-white">
                  Heritage Packs
                </div>
                <div className="text-[10.5px] text-stone-500 dark:text-slate-400">
                  100 NHLE sites per pack · spans all 8 columns
                </div>
              </div>
              <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-violet-100 px-2 py-0.5 text-[10px] font-semibold text-violet-900 dark:bg-violet-900/60 dark:text-violet-200">
                <Crown className="h-2.5 w-2.5 text-amber-500" />
                15 WHS kept
              </span>
            </div>

            <div className="mt-1 space-y-1">
              {HERITAGE_PACKS.map((pack) => {
                const isActive = sourceMode === 'curated' && activePackId === pack.id;
                return (
                  <button
                    key={pack.id}
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      onSelectPack(pack.id);
                      setPackMenuOpen(false);
                    }}
                    className={`flex w-full items-start gap-2.5 rounded-xl p-2.5 text-left transition ${
                      isActive
                        ? 'bg-indigo-50/90 ring-1 ring-indigo-300 dark:bg-indigo-950/75 dark:ring-indigo-700'
                        : 'hover:bg-stone-100/85 dark:hover:bg-slate-800/80'
                    }`}
                  >
                    <span
                      className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br text-white shadow-sm ${pack.badgeClass}`}
                    >
                      {isActive ? (
                        <Check className="h-3.5 w-3.5" />
                      ) : (
                        <Layers className="h-3.5 w-3.5" />
                      )}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-xs font-bold text-stone-900 dark:text-white">
                          {pack.name}
                        </span>
                        <span className="shrink-0 font-mono text-[10px] font-semibold tabular-nums text-stone-500 dark:text-slate-400">
                          {pack.records.length}
                        </span>
                      </div>
                      <p className="mt-0.5 line-clamp-2 text-[11px] leading-snug text-stone-500 dark:text-slate-400">
                        {pack.tagline}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>,
          document.body
        )}

      {/* Viewport-Safe Portal: Targeted Live NHLE Query Explorer */}
      {liveMenuOpen &&
        liveCoords &&
        createPortal(
          <div
            ref={livePanelRef}
            role="dialog"
            aria-label="Live Historic England NHLE Query"
            style={{
              position: 'fixed',
              top: `${liveCoords.top}px`,
              left: `${liveCoords.left}px`,
              width: `${liveCoords.width}px`,
              maxHeight: `${liveCoords.maxHeight}px`,
            }}
            className="heritage-popover periodic-scroll z-[999] overflow-y-auto rounded-2xl p-3.5 space-y-3"
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="flex items-center gap-1.5 font-display text-sm font-bold text-stone-950 dark:text-white">
                  <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                  Live Historic England NHLE
                </div>
                <p className="text-[11px] text-stone-500 dark:text-slate-400">
                  Query 400,000+ statutory records directly · live tiles tagged{' '}
                  <span className="font-mono font-bold text-emerald-700 dark:text-emerald-400">
                    ● LIVE
                  </span>
                </p>
              </div>
              <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-violet-100 px-2 py-0.5 text-[10px] font-semibold text-violet-900 dark:bg-violet-900/60 dark:text-violet-200">
                <Crown className="h-2.5 w-2.5 text-amber-500" />
                WHS kept
              </span>
            </div>

            {/* Mode Tabs */}
            <div className="grid grid-cols-2 gap-1 rounded-xl border border-stone-200 bg-stone-100/80 p-1 dark:border-slate-700 dark:bg-slate-900/80">
              <button
                type="button"
                onClick={() => {
                  setLiveTab('radius');
                  setLocalLiveError('');
                }}
                className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-semibold transition ${
                  liveTab === 'radius'
                    ? 'bg-white text-stone-950 shadow-sm dark:bg-slate-800 dark:text-white'
                    : 'text-stone-600 hover:text-stone-900 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                <MapPin className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                Postcode / Town
              </button>
              <button
                type="button"
                onClick={() => {
                  setLiveTab('keyword');
                  setLocalLiveError('');
                }}
                className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-semibold transition ${
                  liveTab === 'keyword'
                    ? 'bg-white text-stone-950 shadow-sm dark:bg-slate-800 dark:text-white'
                    : 'text-stone-600 hover:text-stone-900 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                <Search className="h-3.5 w-3.5 text-sky-600 dark:text-sky-400" />
                Keyword Search
              </button>
            </div>

            {/* Tab 1: Postcode / Town Radius */}
            {liveTab === 'radius' ? (
              <form onSubmit={handleSubmitRadius} className="space-y-2.5">
                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-stone-700 dark:text-slate-300">
                    English Postcode or Town
                  </label>
                  <div className="flex gap-1.5">
                    <input
                      type="text"
                      value={placeInput}
                      onChange={(e) => setPlaceInput(e.target.value)}
                      placeholder="e.g. BA1 2LR, York, Whitby…"
                      className="flex-1 rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs text-stone-900 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                    />
                    <button
                      type="button"
                      onClick={handleUseMyLocation}
                      disabled={geoBusy || isLoadingLive}
                      className="inline-flex items-center gap-1 rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-stone-700 transition hover:border-emerald-500 hover:text-emerald-700 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                      title="Use browser GPS location"
                    >
                      {geoBusy ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <LocateFixed className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                      )}
                      <span>Near Me</span>
                    </button>
                  </div>
                </div>

                {/* Quick place presets */}
                <div className="flex flex-wrap items-center gap-1">
                  {PLACE_PRESETS.map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setPlaceInput(p)}
                      className="rounded-full border border-stone-200 bg-stone-50 px-2 py-0.5 text-[10.5px] font-medium text-stone-600 hover:border-emerald-400 hover:text-emerald-800 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-300"
                    >
                      {p}
                    </button>
                  ))}
                </div>

                {/* Radius Pills */}
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold text-stone-700 dark:text-slate-300">
                    Search Radius
                  </span>
                  <div className="inline-flex gap-1">
                    {RADIUS_OPTIONS.map((km) => (
                      <button
                        key={km}
                        type="button"
                        onClick={() => setRadiusKm(km)}
                        className={`rounded-md border px-2 py-0.5 font-mono text-[11px] font-bold transition ${
                          radiusKm === km
                            ? 'border-emerald-600 bg-emerald-600 text-white shadow-sm'
                            : 'border-stone-200 bg-white text-stone-700 hover:border-emerald-400 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                        }`}
                      >
                        {km} km
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isLoadingLive || !placeInput.trim()}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 py-2 text-xs font-bold text-white shadow-sm transition hover:from-emerald-500 hover:to-teal-500 disabled:opacity-50"
                >
                  {isLoadingLive ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      Querying Historic England…
                    </>
                  ) : (
                    <>
                      <MapPin className="h-3.5 w-3.5" />
                      Build Local Periodic Table ({radiusKm} km)
                    </>
                  )}
                </button>
              </form>
            ) : (
              /* Tab 2: Keyword Search across 400k+ NHLE */
              <form onSubmit={handleSubmitKeyword} className="space-y-2.5">
                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-stone-700 dark:text-slate-300">
                    Keyword in Official NHLE Title
                  </label>
                  <input
                    type="text"
                    value={keywordInput}
                    onChange={(e) => setKeywordInput(e.target.value)}
                    placeholder="e.g. windmill, lighthouse, viaduct, cinema…"
                    className="w-full rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs text-stone-900 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-1">
                  {KEYWORD_PRESETS.map((kw) => (
                    <button
                      key={kw}
                      type="button"
                      onClick={() => setKeywordInput(kw)}
                      className="rounded-full border border-stone-200 bg-stone-50 px-2 py-0.5 text-[10.5px] font-medium text-stone-600 hover:border-sky-400 hover:text-sky-800 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-300"
                    >
                      {kw}
                    </button>
                  ))}
                </div>

                <button
                  type="submit"
                  disabled={isLoadingLive || keywordInput.trim().length < 2}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-sky-600 to-indigo-600 py-2 text-xs font-bold text-white shadow-sm transition hover:from-sky-500 hover:to-indigo-500 disabled:opacity-50"
                >
                  {isLoadingLive ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      Searching 400k+ NHLE Records…
                    </>
                  ) : (
                    <>
                      <Search className="h-3.5 w-3.5" />
                      Search Live NHLE Database
                    </>
                  )}
                </button>
              </form>
            )}

            {(localLiveError || telemetry.error) && (
              <div className="flex items-start gap-2 rounded-lg border border-amber-300 bg-amber-50 p-2 text-[11px] text-amber-950 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-200">
                <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <span>{localLiveError || telemetry.error}</span>
              </div>
            )}

            {/* Merge Toggle + Quick National Sample */}
            <div className="flex items-center justify-between gap-2 border-t border-stone-200/80 pt-2.5 dark:border-slate-800">
              <label className="inline-flex cursor-pointer items-center gap-1.5 text-[11px] font-medium text-stone-600 dark:text-slate-300">
                <input
                  type="checkbox"
                  checked={mergeWithPack}
                  onChange={(e) => setMergeWithPack(e.target.checked)}
                  className="rounded border-stone-300 text-emerald-600 focus:ring-emerald-500"
                />
                <span>Merge onto active pack</span>
              </label>

              <button
                type="button"
                disabled={isLoadingLive}
                onClick={async () => {
                  setLocalLiveError('');
                  const res = await onFetchLive({ mergeWithPack });
                  if (res?.ok) setLiveMenuOpen(false);
                }}
                className="text-[11px] font-bold text-indigo-600 hover:underline disabled:opacity-50 dark:text-sky-400"
              >
                National Sample →
              </button>
            </div>
          </div>,
          document.body
        )}

      {/* Viewport-Safe Portal: Share Current View URL Popover */}
      {shareMenuOpen &&
        shareCoords &&
        (() => {
          const social = buildSocialShareTargets({
            url: shareUrl,
            title: shareTitle,
            text: `Explore ${shareTitle}`,
          });
          const canNativeShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';

          return createPortal(
            <div
              ref={sharePanelRef}
              role="dialog"
              aria-label="Share Periodic Table of Heritage link"
              style={{
                position: 'fixed',
                top: `${shareCoords.top}px`,
                left: `${shareCoords.left}px`,
                width: `${shareCoords.width}px`,
                maxHeight: `${shareCoords.maxHeight}px`,
              }}
              className="heritage-popover periodic-scroll z-[999] overflow-y-auto rounded-2xl p-3.5 space-y-3"
            >
              <div>
                <div className="flex items-center gap-1.5 font-display text-sm font-bold text-stone-950 dark:text-white">
                  <Link2 className="h-4 w-4 text-indigo-500" />
                  Share This View
                </div>
                <p className="mt-0.5 text-[11px] text-stone-500 dark:text-slate-400">
                  Link preserves your active pack, filters, view mode, live query &amp; open site.
                </p>
              </div>

              {/* Readonly URL + Copy Button */}
              <div className="flex items-center gap-1.5">
                <input
                  type="text"
                  readOnly
                  value={shareUrl || ''}
                  onFocus={(e) => e.target.select()}
                  aria-label="Shareable URL"
                  className="flex-1 truncate rounded-lg border border-stone-300 bg-stone-50 px-2.5 py-1.5 font-mono text-[11px] text-stone-800 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
                />
                <button
                  type="button"
                  onClick={async () => {
                    const ok = await copyShareText(shareUrl);
                    if (ok) {
                      setCopiedShareLink(true);
                      setTimeout(() => setCopiedShareLink(false), 2000);
                    }
                  }}
                  className={`inline-flex shrink-0 items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-bold text-white shadow-sm transition ${
                    copiedShareLink
                      ? 'bg-emerald-600'
                      : 'bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500'
                  }`}
                >
                  {copiedShareLink ? (
                    <>
                      <Check className="h-3.5 w-3.5" />
                      Copied
                    </>
                  ) : (
                    'Copy'
                  )}
                </button>
              </div>

              {/* Social Share Targets */}
              <div className="grid grid-cols-2 gap-1.5">
                <a
                  href={social.bluesky}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-stone-200 bg-white/85 px-2.5 py-1.5 text-xs font-semibold text-stone-700 transition hover:border-sky-400 hover:text-sky-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                >
                  <span>Bluesky</span>
                </a>
                <a
                  href={social.x}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-stone-200 bg-white/85 px-2.5 py-1.5 text-xs font-semibold text-stone-700 transition hover:border-stone-500 hover:text-stone-950 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                >
                  <span>X / Twitter</span>
                </a>
                <a
                  href={social.linkedin}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-stone-200 bg-white/85 px-2.5 py-1.5 text-xs font-semibold text-stone-700 transition hover:border-blue-500 hover:text-blue-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                >
                  <span>LinkedIn</span>
                </a>
                <a
                  href={social.email}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-stone-200 bg-white/85 px-2.5 py-1.5 text-xs font-semibold text-stone-700 transition hover:border-amber-500 hover:text-amber-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                >
                  <Mail className="h-3.5 w-3.5" />
                  <span>Email</span>
                </a>
              </div>

              {canNativeShare && (
                <button
                  type="button"
                  onClick={() => {
                    navigator.share({ title: shareTitle, url: shareUrl }).catch(() => {});
                  }}
                  className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50/80 py-1.5 text-xs font-semibold text-indigo-800 transition hover:bg-indigo-100 dark:border-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-200"
                >
                  <Share2 className="h-3.5 w-3.5" />
                  <span>Share via Device…</span>
                </button>
              )}
            </div>,
            document.body
          );
        })()}

      {/* Viewport-Safe Portal: Export, Data & Zoom Menu */}
      {exportMenuOpen &&
        exportCoords &&
        createPortal(
          <div
            ref={exportPanelRef}
            role="menu"
            style={{
              position: 'fixed',
              top: `${exportCoords.top}px`,
              left: `${exportCoords.left}px`,
              width: `${exportCoords.width}px`,
              maxHeight: `${exportCoords.maxHeight}px`,
            }}
            className="heritage-popover periodic-scroll z-[999] overflow-y-auto rounded-2xl p-2 space-y-1.5"
          >
            <div className="px-2 pt-1 text-[10px] font-bold uppercase tracking-wider text-stone-500 dark:text-slate-400">
              Poster Export {showCardPhotos ? '(with photos)' : '(typographic)'}
            </div>
            <button
              type="button"
              role="menuitem"
              disabled={Boolean(exportingFormat)}
              onClick={() => {
                setExportMenuOpen(false);
                onExportPng();
              }}
              className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-xs font-semibold text-stone-800 transition hover:bg-stone-100 disabled:opacity-50 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <FileImage className="h-4 w-4 text-indigo-500" />
              <div className="flex-1">
                <div>Download PNG Poster</div>
                <div className="text-[10px] font-normal text-stone-500 dark:text-slate-400">
                  High-DPI 2× raster with embedded fonts
                </div>
              </div>
            </button>
            <button
              type="button"
              role="menuitem"
              disabled={Boolean(exportingFormat)}
              onClick={() => {
                setExportMenuOpen(false);
                onExportSvg();
              }}
              className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-xs font-semibold text-stone-800 transition hover:bg-stone-100 disabled:opacity-50 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <Download className="h-4 w-4 text-teal-600 dark:text-teal-400" />
              <div className="flex-1">
                <div>Download SVG Vector</div>
                <div className="text-[10px] font-normal text-stone-500 dark:text-slate-400">
                  Scalable print-ready offline file
                </div>
              </div>
            </button>

            <div className="my-1 border-t border-stone-200/80 dark:border-slate-800" />

            <div className="px-2 text-[10px] font-bold uppercase tracking-wider text-stone-500 dark:text-slate-400">
              Dataset &amp; Cache
            </div>
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setExportMenuOpen(false);
                fileInputRef.current?.click();
              }}
              className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-xs font-semibold text-stone-800 transition hover:bg-stone-100 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <Upload className="h-4 w-4 text-purple-500" />
              <span>Import JSON / GeoJSON / CSV</span>
            </button>

            {hasCachedSnapshot && sourceMode === 'curated' && (
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setExportMenuOpen(false);
                  onRestoreCache();
                }}
                className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-xs font-semibold text-sky-800 transition hover:bg-sky-50 dark:text-sky-300 dark:hover:bg-sky-950/60"
              >
                <Database className="h-4 w-4" />
                <span>Restore IndexedDB Cache</span>
              </button>
            )}

            {sourceMode !== 'curated' && (
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setExportMenuOpen(false);
                  onResetSeed();
                }}
                className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-xs font-semibold text-stone-700 transition hover:bg-stone-100 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                <RotateCcw className="h-4 w-4" />
                <span>Return to Active Pack</span>
              </button>
            )}

            <div className="my-1 border-t border-stone-200/80 dark:border-slate-800" />

            <div className="flex items-center justify-between px-2.5 py-1">
              <span className="text-[11px] font-semibold text-stone-600 dark:text-slate-300">
                Table Zoom
              </span>
              <div className="inline-flex items-center rounded-lg border border-stone-200 bg-stone-50 p-0.5 dark:border-slate-700 dark:bg-slate-900">
                <button
                  type="button"
                  onClick={() => onZoomChange(Math.max(0.8, +(zoom - 0.1).toFixed(2)))}
                  className="rounded p-1 text-stone-600 hover:bg-white dark:text-slate-300 dark:hover:bg-slate-800"
                  aria-label="Zoom out"
                >
                  <ZoomOut className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onZoomChange(1)}
                  className="px-2 font-mono text-[11px] font-bold tabular-nums text-stone-800 dark:text-slate-200"
                >
                  {Math.round(zoom * 100)}%
                </button>
                <button
                  type="button"
                  onClick={() => onZoomChange(Math.min(1.25, +(zoom + 0.1).toFixed(2)))}
                  className="rounded p-1 text-stone-600 hover:bg-white dark:text-slate-300 dark:hover:bg-slate-800"
                  aria-label="Zoom in"
                >
                  <ZoomIn className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </header>
  );
}
