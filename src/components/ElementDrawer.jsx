import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  BookOpen,
  Check,
  ChevronDown,
  ChevronUp,
  Code2,
  Copy,
  ExternalLink,
  Image as ImageIcon,
  Layers,
  Loader2,
  Map as MapIcon,
  MapPin,
  Share2,
  ShieldAlert,
  Sparkles,
  X,
} from 'lucide-react';
import { ArcGisGeoJsonMap } from './ArcGisGeoJsonMap';
import {
  buildLinkedArtRecord,
  getNhleGeoJsonFeatureUrl,
  getNhleListingUrl,
} from '../services/nhleClient';
import { fetchWikidataMediaForRecord } from '../services/wikidataClient';
import { copyShareText } from '../utils/shareUrl';
import { getDesignationMeta } from '../utils/symbols';
import { GROUP_MAP, HERITAGE_PERIODS, PERIOD_MAP } from '../utils/taxonomy';
import { getRarityTier } from '../utils/rarity';

export function ElementDrawer({
  isOpen,
  selectedElement,
  selectedCell,
  allRecords,
  mediaByEntry,
  onMediaResolved,
  darkMode,
  onClose,
  onSelectElement,
  onBackToCell,
  getSiteShareUrl,
}) {
  const [descExpanded, setDescExpanded] = useState(false);
  const [showLinkedArt, setShowLinkedArt] = useState(false);
  const [copiedJson, setCopiedJson] = useState(false);
  const [copiedSiteUrl, setCopiedSiteUrl] = useState(false);
  const [stageTab, setStageTab] = useState('photo'); // 'photo' | 'map'
  const [loadingPhoto, setLoadingPhoto] = useState(false);

  useEffect(() => {
    setDescExpanded(false);
    setShowLinkedArt(false);
    setCopiedJson(false);
    setCopiedSiteUrl(false);
  }, [selectedElement?.listEntry, selectedCell?.cellKey]);

  // Fetch Wikidata / Wikimedia Commons photo automatically when an element is inspected
  useEffect(() => {
    if (!isOpen || !selectedElement) return;
    const cached = mediaByEntry?.[selectedElement.listEntry];
    if (cached?.imageUrl || cached?.p1216Checked) {
      setLoadingPhoto(false);
      return;
    }

    const controller = new AbortController();
    setLoadingPhoto(true);
    fetchWikidataMediaForRecord(selectedElement, { signal: controller.signal })
      .then((res) => {
        if (controller.signal.aborted) return;
        if (res) onMediaResolved?.(selectedElement.listEntry, res);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoadingPhoto(false);
      });

    return () => controller.abort();
  }, [isOpen, selectedElement?.listEntry]);

  const sameGroupItems = useMemo(() => {
    if (!selectedElement) return [];
    return allRecords
      .filter(
        (r) =>
          r.groupId === selectedElement.groupId &&
          r.listEntry !== selectedElement.listEntry
      )
      .slice(0, 8);
  }, [allRecords, selectedElement]);

  const samePeriodItems = useMemo(() => {
    if (!selectedElement) return [];
    return allRecords
      .filter(
        (r) =>
          r.periodId === selectedElement.periodId &&
          r.listEntry !== selectedElement.listEntry
      )
      .slice(0, 8);
  }, [allRecords, selectedElement]);

  // Survival curve across all 8 chronological periods for this typology group
  const groupSurvivalCurve = useMemo(() => {
    if (!selectedElement) return [];
    const counts = HERITAGE_PERIODS.map((p) => ({
      period: p,
      count: allRecords.filter(
        (r) => r.groupId === selectedElement.groupId && r.periodId === p.id
      ).length,
    }));
    const maxCount = Math.max(1, ...counts.map((c) => c.count));
    return counts.map((c) => ({
      ...c,
      pct: Math.round((c.count / maxCount) * 100),
      isCurrent: c.period.id === selectedElement.periodId,
    }));
  }, [allRecords, selectedElement]);

  const linkedArtJson = useMemo(() => {
    if (!selectedElement) return '';
    return JSON.stringify(buildLinkedArtRecord(selectedElement), null, 2);
  }, [selectedElement]);

  if (!isOpen) return null;

  const handleCopyLinkedArt = async () => {
    try {
      await navigator.clipboard.writeText(linkedArtJson);
      setCopiedJson(true);
      setTimeout(() => setCopiedJson(false), 1800);
    } catch {
      // ignore
    }
  };

  // Mode 1: Cell Family List
  if (!selectedElement && selectedCell) {
    const group = GROUP_MAP[selectedCell.groupId];
    const period = PERIOD_MAP[selectedCell.periodId];
    const agg = selectedCell.aggregate;

    return (
      <div
        className="fixed inset-0 z-50 flex justify-end"
        role="dialog"
        aria-modal="true"
        aria-label="Cell family list"
      >
        <div
          className="fixed inset-0 bg-slate-950/40 backdrop-blur-[2px] transition-opacity"
          onClick={onClose}
        />

        <aside className="glass-bar relative z-10 flex h-full w-full max-w-lg flex-col border-l border-stone-200/90 shadow-2xl dark:border-slate-800">
          <div className="flex items-start justify-between gap-3 border-b border-stone-200/80 px-5 py-4 dark:border-slate-800">
            <div>
              <div className="flex items-center gap-2 font-mono text-[11px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                <Layers className="h-3.5 w-3.5" />
                <span>
                  Cell {agg?.cellIndex} · {selectedCell.items.length} Elements
                </span>
              </div>
              <h2 className="mt-1 font-display text-lg font-bold text-stone-950 dark:text-white">
                {group?.name}
              </h2>
              <p className="text-xs text-stone-500 dark:text-slate-400">
                {period?.name} ({period?.span})
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close inspector"
              className="rounded-lg p-1.5 text-stone-500 hover:bg-stone-200/70 hover:text-stone-900 dark:hover:bg-slate-800 dark:hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {agg && (
            <div className="grid grid-cols-3 gap-2 border-b border-stone-200/80 bg-white/50 px-5 py-3 dark:border-slate-800 dark:bg-slate-900/40">
              <div className="rounded-lg border border-stone-200/90 bg-white/85 p-2 shadow-sm dark:border-slate-800 dark:bg-slate-900/90">
                <div className="text-[10px] font-bold uppercase text-stone-500">Dominant</div>
                <div className="mt-0.5 font-mono text-lg font-extrabold text-stone-950 dark:text-white">
                  {agg.dominantDesignation}
                </div>
              </div>
              <div className="rounded-lg border border-stone-200/90 bg-white/85 p-2 shadow-sm dark:border-slate-800 dark:bg-slate-900/90">
                <div className="text-[10px] font-bold uppercase text-stone-500">Avg Rarity</div>
                <div className="mt-0.5 font-mono text-lg font-extrabold text-indigo-700 dark:text-indigo-300">
                  R{agg.rarityScore}
                </div>
              </div>
              <div className="rounded-lg border border-stone-200/90 bg-white/85 p-2 shadow-sm dark:border-slate-800 dark:bg-slate-900/90">
                <div className="text-[10px] font-bold uppercase text-stone-500">At Risk</div>
                <div
                  className={`mt-0.5 font-mono text-lg font-extrabold ${
                    agg.atRiskCount > 0
                      ? 'text-amber-600 dark:text-amber-400'
                      : 'text-stone-950 dark:text-white'
                  }`}
                >
                  {agg.atRiskPct}%
                </div>
              </div>
            </div>
          )}

          <div className="periodic-scroll flex-1 overflow-y-auto p-5 space-y-2.5">
            {selectedCell.items.map((item) => {
              const desig = getDesignationMeta(item.designation);
              const thumb = mediaByEntry?.[item.listEntry]?.thumbUrl;
              return (
                <button
                  key={item.listEntry}
                  type="button"
                  onClick={() => onSelectElement(item, selectedCell)}
                  className="gloss-tile flex w-full items-start gap-3 overflow-hidden rounded-xl border border-stone-200/90 bg-white/85 p-3 text-left shadow-tile transition hover:-translate-y-0.5 hover:border-indigo-400 hover:shadow-tile-hover dark:border-slate-800 dark:bg-slate-900/85 dark:hover:border-sky-500"
                >
                  {thumb ? (
                    <img
                      src={thumb}
                      alt={item.name}
                      className="h-14 w-14 shrink-0 rounded-lg object-cover shadow-sm ring-1 ring-black/10"
                    />
                  ) : (
                    <div
                      className={`flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-lg border font-mono ${desig.bgClass} ${desig.borderClass}`}
                    >
                      <span className="text-sm font-extrabold text-stone-950 dark:text-white">
                        {item.designation}
                      </span>
                      <span className="text-[9px] font-bold text-stone-600 dark:text-slate-300">
                        R{item.rarityScore}
                      </span>
                    </div>
                  )}
                  <div className="relative z-10 min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="truncate text-sm font-bold text-stone-950 dark:text-white">
                        {item.name}
                      </h3>
                      <div className="flex shrink-0 items-center gap-1">
                        {item.isLiveNhle && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase text-white">
                            <span className="h-1.5 w-1.5 rounded-full bg-emerald-200" />
                            Live
                          </span>
                        )}
                        {item.atRisk && (
                          <span className="inline-flex shrink-0 items-center gap-0.5 rounded-md bg-amber-500 px-1.5 py-0.5 font-mono text-[9px] font-bold text-white">
                            <AlertTriangle className="h-2.5 w-2.5" />
                            Risk
                          </span>
                        )}
                      </div>
                    </div>
                    <p className="mt-0.5 line-clamp-2 text-xs text-stone-600 dark:text-slate-400">
                      {item.summary}
                    </p>
                    <div className="mt-1.5 flex items-center gap-2 font-mono text-[10px] text-stone-500 dark:text-slate-400">
                      <span>NHLE #{item.listEntry}</span>
                      <span>·</span>
                      <span>{item.county}</span>
                      <span>·</span>
                      <span>{item.dateRange}</span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </aside>
      </div>
    );
  }

  // Mode 2: Individual NHLE Element Inspector
  if (!selectedElement) return null;

  const group = GROUP_MAP[selectedElement.groupId];
  const period = PERIOD_MAP[selectedElement.periodId];
  const desig = getDesignationMeta(selectedElement.designation);
  const tier = getRarityTier(selectedElement.rarityScore);
  const nhleUrl = selectedElement.hyperlink || getNhleListingUrl(selectedElement.listEntry);
  const geoJsonUrl = getNhleGeoJsonFeatureUrl(
    selectedElement.listEntry,
    selectedElement.designation
  );
  const media = mediaByEntry?.[selectedElement.listEntry] || null;

  const description = selectedElement.description || selectedElement.summary || '';
  const isLongDesc = description.length > 300;
  const visibleDescription =
    isLongDesc && !descExpanded ? `${description.slice(0, 300).trim()}…` : description;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label={`Inspect ${selectedElement.name}`}
    >
      <div
        className="fixed inset-0 bg-slate-950/40 backdrop-blur-[2px] transition-opacity"
        onClick={onClose}
      />

      <aside className="glass-bar relative z-10 flex h-full w-full max-w-xl flex-col border-l border-stone-200/90 shadow-2xl dark:border-slate-800">
        {/* Top Bar */}
        <div className="flex items-center justify-between gap-2 border-b border-stone-200/80 px-5 py-3 dark:border-slate-800">
          <div className="flex items-center gap-2 min-w-0">
            {selectedCell && selectedCell.items.length > 1 && (
              <button
                type="button"
                onClick={onBackToCell}
                className="inline-flex items-center gap-1 rounded-lg border border-stone-300 bg-white/80 px-2 py-1 text-xs font-semibold text-stone-700 hover:bg-stone-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Cell ({selectedCell.items.length})</span>
              </button>
            )}
            <span className="truncate font-mono text-xs font-bold text-stone-600 dark:text-slate-300">
              NHLE #{selectedElement.listEntry}
            </span>
            {media?.wikidataId && (
              <a
                href={media.wikidataUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-full border border-emerald-300/80 bg-emerald-50 px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-800 hover:bg-emerald-100 dark:border-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                title="View Wikidata entity"
              >
                {media.wikidataId}
                <ExternalLink className="h-2.5 w-2.5" />
              </a>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            {getSiteShareUrl && (
              <button
                type="button"
                onClick={async () => {
                  const url = getSiteShareUrl(selectedElement.listEntry);
                  const ok = await copyShareText(url);
                  if (ok) {
                    setCopiedSiteUrl(true);
                    setTimeout(() => setCopiedSiteUrl(false), 2000);
                  }
                }}
                className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-xs font-semibold transition ${
                  copiedSiteUrl
                    ? 'border-emerald-500 bg-emerald-600 text-white'
                    : 'border-stone-300 bg-white/80 text-stone-700 hover:border-indigo-400 hover:text-indigo-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'
                }`}
                title="Copy direct share link to this NHLE site"
              >
                {copiedSiteUrl ? (
                  <>
                    <Check className="h-3.5 w-3.5" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Share2 className="h-3.5 w-3.5" />
                    <span>Share</span>
                  </>
                )}
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close inspector"
              className="rounded-lg p-1.5 text-stone-500 hover:bg-stone-200/70 hover:text-stone-900 dark:hover:bg-slate-800 dark:hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="periodic-scroll flex-1 overflow-y-auto px-5 py-4 space-y-4">
          {/* Visual Stage: Glossy Wikidata Photo Hero OR Interactive ArcGIS GeoJSON Map */}
          <div className="relative overflow-hidden rounded-2xl border border-stone-200/90 shadow-lg dark:border-slate-700/80">
            {/* Stage Mode Switcher */}
            <div className="absolute right-2.5 top-2.5 z-[420] inline-flex items-center rounded-full bg-slate-950/75 p-0.5 backdrop-blur-md shadow-md ring-1 ring-white/15">
              <button
                type="button"
                onClick={() => setStageTab('photo')}
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${
                  stageTab === 'photo'
                    ? 'bg-white text-slate-950 shadow-sm'
                    : 'text-slate-200 hover:text-white'
                }`}
              >
                <ImageIcon className="h-3 w-3" />
                <span>Wikidata Photo</span>
              </button>
              <button
                type="button"
                onClick={() => setStageTab('map')}
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${
                  stageTab === 'map'
                    ? 'bg-white text-slate-950 shadow-sm'
                    : 'text-slate-200 hover:text-white'
                }`}
              >
                <MapIcon className="h-3 w-3" />
                <span>ArcGIS GeoJSON</span>
              </button>
            </div>

            {stageTab === 'map' ? (
              <ArcGisGeoJsonMap
                item={selectedElement}
                accentHex={group?.hex || '#4f46e5'}
                darkMode={darkMode}
                className="rounded-none border-0"
              />
            ) : (
              <div
                className="relative flex h-56 w-full items-end overflow-hidden"
                style={{
                  background: `linear-gradient(135deg, ${group?.hex || '#4338ca'} 0%, #0f172a 100%)`,
                }}
              >
                {media?.imageUrl ? (
                  <img
                    src={media.imageUrl}
                    alt={selectedElement.name}
                    className="absolute inset-0 h-full w-full object-cover"
                  />
                ) : (
                  <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                    <span className="font-mono text-8xl font-extrabold tracking-tighter text-white/15 select-none">
                      {selectedElement.designation}
                    </span>
                  </div>
                )}

                {/* Glossy top sheen + rich bottom vignette */}
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-white/15 via-transparent to-slate-950/85" />

                {/* Bottom Overlay Info */}
                <div className="relative z-10 flex w-full items-end justify-between gap-3 p-4 text-white">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 font-mono text-[10px] font-bold uppercase tracking-wider text-white/80">
                      <span>#{String(selectedElement.atomicNumber).padStart(2, '0')}</span>
                      <span>·</span>
                      <span>
                        {period?.code} · GRP {group?.roman}
                      </span>
                      <span>·</span>
                      <span>R{selectedElement.rarityScore}</span>
                    </div>
                    <h2 className="mt-0.5 font-display text-xl font-bold leading-tight drop-shadow">
                      {selectedElement.name}
                    </h2>
                  </div>

                  {loadingPhoto ? (
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-slate-950/65 px-2.5 py-1 text-[10px] font-medium backdrop-blur-md">
                      <Loader2 className="h-3 w-3 animate-spin" />
                      Wikidata…
                    </span>
                  ) : media?.imageUrl ? (
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-slate-950/65 px-2.5 py-1 text-[10px] font-medium text-white/90 backdrop-blur-md">
                      {media.source === 'wikidata-p1216'
                        ? 'Wikidata P1216 · Commons'
                        : media.source === 'wikidata-p1216+wikipedia'
                        ? 'Wikidata P1216 · Wikipedia'
                        : 'Wikipedia'}
                    </span>
                  ) : (
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-slate-950/55 px-2.5 py-1 text-[10px] font-medium text-white/75 backdrop-blur-md">
                      No P18 photo on Wikidata
                    </span>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Unmistakable Live NHLE Record Origin Banner */}
          {selectedElement.isLiveNhle && (
            <div className="flex items-start gap-2.5 rounded-xl border border-emerald-300/90 bg-gradient-to-r from-emerald-50/95 to-teal-50/85 px-3.5 py-2.5 text-xs text-emerald-950 shadow-sm dark:border-emerald-700/80 dark:from-emerald-950/75 dark:to-teal-950/60 dark:text-emerald-200">
              <span className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full bg-emerald-500 animate-pulse" />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5 font-bold">
                  <span>Live Historic England NHLE Record</span>
                  {selectedElement.liveLayerName && (
                    <span className="rounded-full bg-emerald-200/80 px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-900 dark:bg-emerald-900/80 dark:text-emerald-200">
                      {selectedElement.liveLayerName}
                    </span>
                  )}
                </div>
                <p className="mt-0.5 text-[11px] opacity-85">
                  Returned live via ArcGIS FeatureServer
                  {selectedElement.liveQueryLabel ? ` · ${selectedElement.liveQueryLabel}` : ''}
                  {selectedElement.liveFetchedAt
                    ? ` · ${new Date(selectedElement.liveFetchedAt).toLocaleTimeString()}`
                    : ''}
                </p>
              </div>
            </div>
          )}

          {/* Pack Story Highlight Badge (Books/Film, Family Adventure, Spooky Lore, etc.) */}
          {selectedElement.packHighlight && (
            <div className="flex items-center gap-2 rounded-xl border border-indigo-200/90 bg-gradient-to-r from-indigo-50/90 via-purple-50/80 to-amber-50/75 px-3.5 py-2 text-xs font-semibold text-indigo-950 shadow-sm dark:border-indigo-700/70 dark:from-indigo-950/70 dark:via-purple-950/60 dark:to-slate-900/70 dark:text-indigo-200">
              <Sparkles className="h-4 w-4 shrink-0 text-amber-500" />
              <span>{selectedElement.packHighlight}</span>
            </div>
          )}

          {/* Enlarged Glossy Periodic Element Preview + Badges */}
          <div className="flex items-start gap-3.5">
            <div
              className={`gloss-tile relative flex h-24 w-24 shrink-0 flex-col justify-between overflow-hidden rounded-xl border p-2.5 shadow-md ${
                group?.bgClass || 'bg-white'
              } ${
                selectedElement.atRisk
                  ? selectedElement.riskPriority === 'high'
                    ? 'border-red-500 shadow-risk-glow-high'
                    : 'border-amber-500 shadow-risk-glow'
                  : group?.borderClass || 'border-stone-300'
              }`}
            >
              <span
                className={`absolute inset-y-0 left-0 z-10 w-1.5 ${
                  group?.accentBarClass || 'bg-indigo-600'
                }`}
              />
              <div className="relative z-10 flex items-center justify-between pl-1 font-mono text-[10px] font-bold">
                <span className="text-stone-600 dark:text-slate-300">
                  #{String(selectedElement.atomicNumber).padStart(2, '0')}
                </span>
                <span className="text-stone-950 dark:text-white">
                  R{selectedElement.rarityScore}
                </span>
              </div>
              <div className="relative z-10 pl-1 font-sans text-3xl font-bold tracking-tight text-stone-950 dark:text-white">
                {selectedElement.designation}
              </div>
              <div className="relative z-10 pl-1 font-mono text-[9px] font-bold uppercase text-stone-600 dark:text-slate-300">
                {period?.code}.{group?.roman}
              </div>
            </div>

            <div className="min-w-0 flex-1 space-y-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <span
                  className={`inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-bold shadow-sm ${desig.badgeClass}`}
                >
                  {selectedElement.gradeLabel || desig.label}
                </span>
                <span
                  className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-semibold ${tier.pillClass}`}
                >
                  <Sparkles className="h-3 w-3" />
                  {tier.label} (R{selectedElement.rarityScore}/99)
                </span>
              </div>
              <p className="text-xs leading-relaxed text-stone-700 dark:text-slate-300">
                {selectedElement.summary}
              </p>
            </div>
          </div>

          {/* Heritage at Risk Alert */}
          {selectedElement.atRisk && (
            <div
              className={`rounded-xl border p-3 shadow-sm ${
                selectedElement.riskPriority === 'high'
                  ? 'border-red-300 bg-gradient-to-r from-red-50 to-rose-50 text-red-900 dark:border-red-800 dark:from-red-950/60 dark:to-rose-950/50 dark:text-red-200'
                  : 'border-amber-300 bg-gradient-to-r from-amber-50 to-orange-50 text-amber-950 dark:border-amber-800 dark:from-amber-950/60 dark:to-orange-950/50 dark:text-amber-200'
              }`}
            >
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide">
                <ShieldAlert className="h-4 w-4 shrink-0" />
                <span>
                  Heritage at Risk Register (
                  {selectedElement.riskPriority === 'high' ? 'High Priority' : 'Vulnerable'})
                </span>
              </div>
              <p className="mt-1 text-xs leading-relaxed opacity-90">
                {selectedElement.riskNote ||
                  'Flagged as vulnerable or requiring conservation intervention on the Heritage at Risk Register.'}
              </p>
            </div>
          )}

          {/* Official NHLE, Wikipedia, Linked Art & ArcGIS Links */}
          <div className="flex flex-wrap items-center gap-2">
            <a
              href={nhleUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-indigo-600 to-purple-600 px-3 py-1.5 text-xs font-semibold text-white shadow-sm transition hover:from-indigo-500 hover:to-purple-500"
            >
              <span>Official NHLE Record</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>

            {media?.wikipediaUrl && (
              <a
                href={media.wikipediaUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 bg-white/90 px-2.5 py-1.5 text-xs font-semibold text-stone-700 shadow-sm transition hover:border-indigo-400 hover:text-indigo-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
              >
                <BookOpen className="h-3.5 w-3.5" />
                <span>Wikipedia</span>
              </a>
            )}

            <button
              type="button"
              onClick={() => setShowLinkedArt((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 bg-white/90 px-2.5 py-1.5 text-xs font-semibold text-stone-700 shadow-sm transition hover:border-stone-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
            >
              <Code2 className="h-3.5 w-3.5" />
              <span>{showLinkedArt ? 'Hide Linked Art' : 'Linked Art JSON'}</span>
            </button>

            {geoJsonUrl && (
              <a
                href={geoJsonUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-white/75 px-2.5 py-1.5 font-mono text-[10.5px] font-semibold text-stone-600 transition hover:border-sky-400 hover:text-sky-700 dark:border-slate-800 dark:bg-slate-900/75 dark:text-slate-400 dark:hover:text-sky-300"
              >
                <span>GeoJSON API</span>
                <ExternalLink className="h-3 w-3" />
              </a>
            )}
          </div>

          {showLinkedArt && (
            <div className="rounded-xl border border-stone-300 bg-slate-950 p-3 text-slate-100 shadow-inner dark:border-slate-700">
              <div className="mb-2 flex items-center justify-between">
                <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-sky-400">
                  Linked Art JSON-LD (CIDOC-CRM Profile)
                </span>
                <button
                  type="button"
                  onClick={handleCopyLinkedArt}
                  className="inline-flex items-center gap-1 rounded bg-slate-800 px-2 py-0.5 text-[10px] font-semibold text-slate-200 hover:bg-slate-700"
                >
                  {copiedJson ? (
                    <>
                      <Check className="h-3 w-3 text-emerald-400" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3 w-3" />
                      Copy JSON
                    </>
                  )}
                </button>
              </div>
              <pre className="periodic-scroll max-h-52 overflow-auto font-mono text-[10.5px] leading-relaxed text-slate-300">
                {linkedArtJson}
              </pre>
            </div>
          )}

          {/* Archival Metadata Grid + Typology Chronological Survival Curve */}
          <dl className="grid grid-cols-2 gap-2.5 rounded-xl border border-stone-200/90 bg-white/75 p-3.5 text-xs shadow-sm dark:border-slate-800 dark:bg-slate-900/60">
            <div>
              <dt className="text-[10px] font-bold uppercase tracking-wider text-stone-500">
                Typology Group
              </dt>
              <dd className="mt-0.5 font-bold text-stone-900 dark:text-slate-100">
                Group {group?.roman} — {group?.name}
              </dd>
            </div>
            <div>
              <dt className="text-[10px] font-bold uppercase tracking-wider text-stone-500">
                Chronological Period
              </dt>
              <dd className="mt-0.5 font-bold text-stone-900 dark:text-slate-100">
                {period?.name} ({selectedElement.dateRange})
              </dd>
            </div>
            <div>
              <dt className="text-[10px] font-bold uppercase tracking-wider text-stone-500">
                County / District
              </dt>
              <dd className="mt-0.5 font-medium text-stone-800 dark:text-slate-200">
                {[selectedElement.county, selectedElement.district]
                  .filter(Boolean)
                  .join(' · ') || 'England'}
              </dd>
            </div>
            <div>
              <dt className="text-[10px] font-bold uppercase tracking-wider text-stone-500">
                Parish &amp; Grid Ref
              </dt>
              <dd className="mt-0.5 flex items-center gap-1.5 font-medium text-stone-800 dark:text-slate-200">
                <MapPin className="h-3 w-3 shrink-0 text-rose-500" />
                <span className="truncate">
                  {selectedElement.parish || 'Non-Civil Parish'}
                  {selectedElement.gridRef ? ` (${selectedElement.gridRef})` : ''}
                </span>
              </dd>
            </div>

            {/* Typology Survival Curve across P1 -> P8 */}
            <div className="col-span-2 border-t border-stone-200/80 pt-2.5 dark:border-slate-800">
              <div className="mb-1.5 flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-stone-500">
                <span>{group?.shortName} Chronological Footprint (P1–P8)</span>
                <span className="font-mono text-stone-800 dark:text-slate-200">
                  Rarity R{selectedElement.rarityScore} · {selectedElement.cellCount} in cell
                </span>
              </div>
              <div className="grid grid-cols-8 items-end gap-1.5 pt-1">
                {groupSurvivalCurve.map((bar) => (
                  <div key={bar.period.id} className="flex flex-col items-center gap-1">
                    <div className="flex h-9 w-full items-end rounded bg-stone-200/70 p-0.5 dark:bg-slate-800/80">
                      <div
                        className="w-full rounded-sm transition-all duration-300"
                        style={{
                          height: `${Math.max(12, bar.pct)}%`,
                          backgroundColor: bar.isCurrent
                            ? group?.hex || '#4f46e5'
                            : darkMode
                            ? '#475569'
                            : '#a8a29e',
                          opacity: bar.count === 0 ? 0.2 : bar.isCurrent ? 1 : 0.65,
                        }}
                        title={`${bar.period.name}: ${bar.count} specimen(s)`}
                      />
                    </div>
                    <span
                      className={`font-mono text-[9px] ${
                        bar.isCurrent
                          ? 'font-extrabold text-indigo-700 dark:text-indigo-300'
                          : 'text-stone-500 dark:text-slate-500'
                      }`}
                    >
                      {bar.period.code}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </dl>

          {/* Collapsible Description (> 300 chars auto-collapsed) */}
          <div className="space-y-1.5">
            <h3 className="text-[11px] font-bold uppercase tracking-wider text-stone-500 dark:text-slate-400">
              Architectural &amp; Archaeological Context
            </h3>
            <p className="text-xs leading-relaxed text-stone-700 dark:text-slate-300">
              {visibleDescription}
            </p>
            {isLongDesc && (
              <button
                type="button"
                onClick={() => setDescExpanded((v) => !v)}
                className="inline-flex items-center gap-1 text-xs font-bold text-indigo-600 hover:text-indigo-700 dark:text-sky-400 dark:hover:text-sky-300"
              >
                {descExpanded ? (
                  <>
                    Show less <ChevronUp className="h-3.5 w-3.5" />
                  </>
                ) : (
                  <>
                    Show more <ChevronDown className="h-3.5 w-3.5" />
                  </>
                )}
              </button>
            )}
          </div>

          {/* Quick-Jump Chips: Same Group */}
          {sameGroupItems.length > 0 && (
            <div className="space-y-2 border-t border-stone-200/80 pt-3.5 dark:border-slate-800">
              <h3 className="text-[11px] font-bold uppercase tracking-wider text-stone-500 dark:text-slate-400">
                Same Group — {group?.shortName}
              </h3>
              <div className="flex flex-wrap gap-1.5">
                {sameGroupItems.map((rel) => (
                  <button
                    key={rel.listEntry}
                    type="button"
                    onClick={() => onSelectElement(rel, null)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200/90 bg-white/80 px-2.5 py-1 text-[11px] font-semibold text-stone-700 shadow-sm transition hover:border-indigo-400 hover:bg-indigo-50 hover:text-indigo-800 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-sky-500 dark:hover:text-sky-300"
                  >
                    <span className="font-mono text-[10px] font-bold text-indigo-600 dark:text-indigo-400">
                      {rel.designation}
                    </span>
                    <span className="max-w-[140px] truncate">
                      {rel.shortName || rel.name}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Quick-Jump Chips: Same Period */}
          {samePeriodItems.length > 0 && (
            <div className="space-y-2 border-t border-stone-200/80 pt-3.5 dark:border-slate-800">
              <h3 className="text-[11px] font-bold uppercase tracking-wider text-stone-500 dark:text-slate-400">
                Same Period — {period?.name}
              </h3>
              <div className="flex flex-wrap gap-1.5">
                {samePeriodItems.map((rel) => (
                  <button
                    key={rel.listEntry}
                    type="button"
                    onClick={() => onSelectElement(rel, null)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200/90 bg-white/80 px-2.5 py-1 text-[11px] font-semibold text-stone-700 shadow-sm transition hover:border-indigo-400 hover:bg-indigo-50 hover:text-indigo-800 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-sky-500 dark:hover:text-sky-300"
                  >
                    <span className="font-mono text-[10px] font-bold text-amber-600 dark:text-amber-400">
                      {rel.designation}
                    </span>
                    <span className="max-w-[140px] truncate">
                      {rel.shortName || rel.name}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}
