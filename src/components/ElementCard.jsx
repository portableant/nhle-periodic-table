import React from 'react';
import { AlertTriangle, Map as MapIcon, Maximize2, X } from 'lucide-react';
import { ArcGisGeoJsonMap } from './ArcGisGeoJsonMap';
import { getDesignationMeta } from '../utils/symbols';
import { GROUP_MAP } from '../utils/taxonomy';
import { getRarityTier } from '../utils/rarity';

function RarityDots({ score }) {
  const filled = score >= 85 ? 4 : score >= 68 ? 3 : score >= 48 ? 2 : 1;
  return (
    <span className="inline-flex items-center gap-[2px]" aria-hidden="true">
      {[1, 2, 3, 4].map((idx) => (
        <span
          key={idx}
          className={`h-1 w-1 rounded-full ${
            idx <= filled ? 'bg-current opacity-95' : 'bg-current opacity-20'
          }`}
        />
      ))}
    </span>
  );
}

function getTileStyling({ item, groupId, colorMode }) {
  const group = GROUP_MAP[groupId];
  const desig = getDesignationMeta(item.designation || item.dominantDesignation);
  const isHighRisk = item.atRisk && item.riskPriority === 'high';

  let surfaceClass = 'bg-white/85 dark:bg-slate-900/80';
  let borderClass = 'border-stone-200/90 dark:border-slate-700/80';
  let accentBarClass = group?.accentBarClass || 'bg-slate-500';
  let badgeTextClass = group?.textClass || 'text-stone-700 dark:text-slate-200';
  let accentHex = group?.hex || '#4f46e5';

  if (colorMode === 'typology' && group) {
    surfaceClass = group.bgClass;
    borderClass = group.borderClass;
    accentBarClass = group.accentBarClass;
    badgeTextClass = group.textClass;
    accentHex = group.hex;
  } else if (colorMode === 'designation' && desig) {
    surfaceClass = desig.bgClass;
    borderClass = desig.borderClass;
    accentBarClass = desig.accentBarClass;
    badgeTextClass = desig.textClass;
    accentHex = desig.hex;
  } else if (colorMode === 'risk') {
    if (item.atRisk) {
      surfaceClass = isHighRisk
        ? 'bg-gradient-to-br from-red-50/95 via-white/90 to-rose-100/80 dark:from-red-950/70 dark:via-slate-900/85 dark:to-rose-950/60'
        : 'bg-gradient-to-br from-amber-50/95 via-white/90 to-orange-100/80 dark:from-amber-950/65 dark:via-slate-900/85 dark:to-orange-950/55';
      borderClass = isHighRisk
        ? 'border-red-400 dark:border-red-500'
        : 'border-amber-400 dark:border-amber-500';
      accentBarClass = isHighRisk
        ? 'bg-gradient-to-b from-red-600 to-rose-500'
        : 'bg-gradient-to-b from-amber-500 to-orange-600';
      badgeTextClass = isHighRisk
        ? 'text-red-900 dark:text-red-200'
        : 'text-amber-900 dark:text-amber-200';
      accentHex = isHighRisk ? '#dc2626' : '#d97706';
    } else {
      surfaceClass = 'bg-white/75 dark:bg-slate-900/65';
      borderClass = 'border-stone-200/85 dark:border-slate-800';
      accentBarClass = 'bg-stone-400 dark:bg-slate-600';
      badgeTextClass = 'text-stone-600 dark:text-slate-400';
      accentHex = '#64748b';
    }
  }

  const riskGlowClass = item.atRisk
    ? isHighRisk
      ? 'shadow-risk-glow-high border-red-500/85 dark:border-red-500/85'
      : 'shadow-risk-glow border-amber-500/85 dark:border-amber-500/85'
    : 'shadow-tile dark:shadow-tile-dark';

  return {
    surfaceClass,
    borderClass,
    accentBarClass,
    badgeTextClass,
    riskGlowClass,
    accentHex,
    isHighRisk,
  };
}

export const ElementCard = React.forwardRef(function ElementCard(
  {
    mode = 'specimen',
    item,
    aggregate,
    groupId,
    colorMode = 'typology',
    compact = false,
    isDimmed = false,
    isSearchMatch = false,
    isSelected = false,
    showPhoto = false,
    media = null,
    isMapActive = false,
    darkMode = false,
    onToggleMap,
    onClick,
    onKeyDown,
    tabIndex = 0,
  },
  ref
) {
  // Family Summary Tile
  if (mode === 'family' && aggregate) {
    const style = getTileStyling({
      item: aggregate,
      groupId,
      colorMode,
    });
    const tier = getRarityTier(aggregate.rarityScore);
    const leadThumb = showPhoto ? media?.thumbUrl : null;

    return (
      <button
        ref={ref}
        type="button"
        tabIndex={tabIndex}
        onClick={onClick}
        onKeyDown={onKeyDown}
        style={{ '--card-accent': style.accentHex }}
        className={`heritage-card tile-focus group relative flex h-full min-h-[106px] w-full flex-col justify-between overflow-hidden border pl-3.5 pr-2.5 py-2 text-left ${
          style.surfaceClass
        } ${style.borderClass} ${style.riskGlowClass} ${
          isDimmed
            ? 'is-dimmed opacity-15 grayscale-[35%] hover:opacity-80'
            : ''
        } ${
          aggregate.liveCount > 0 && !isDimmed
            ? 'ring-2 ring-emerald-500/80 dark:ring-emerald-400/75'
            : isSearchMatch && !isDimmed
            ? 'ring-2 ring-indigo-500/80 dark:ring-sky-400/80'
            : ''
        } ${
          isSelected
            ? 'ring-2 ring-stone-900 dark:ring-white'
            : ''
        }`}
        title={`${aggregate.count} sites · Dominant: ${aggregate.dominantDesignation} · Avg Rarity R${aggregate.rarityScore} (${tier.label})${
          aggregate.atRiskCount > 0 ? ` · ${aggregate.atRiskPct}% Heritage at Risk` : ''
        }`}
      >
        {leadThumb && (
          <>
            <img
              src={leadThumb}
              alt=""
              loading="lazy"
              className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-25 transition-all duration-300 group-hover:scale-105 group-hover:opacity-40"
            />
            <span
              className="pointer-events-none absolute inset-0 bg-gradient-to-t from-white/90 via-white/55 to-white/40 dark:from-slate-950/90 dark:via-slate-950/60 dark:to-slate-950/40"
              aria-hidden="true"
            />
          </>
        )}

        <span
          className={`absolute inset-y-0 left-0 z-10 w-1.5 ${style.accentBarClass}`}
          aria-hidden="true"
        />

        {aggregate.atRisk && (
          <span
            className={`absolute right-0 top-0 z-10 h-0 w-0 border-l-[15px] border-t-[15px] border-l-transparent ${
              style.isHighRisk ? 'border-t-red-600' : 'border-t-amber-500'
            }`}
            aria-hidden="true"
          />
        )}

        <div className="relative z-10 flex items-center justify-between gap-1 font-mono text-[10px] tabular-nums">
          <span className="font-semibold text-stone-600 dark:text-slate-300">
            {aggregate.cellIndex} ·{' '}
            <strong className="text-stone-950 dark:text-white">{aggregate.count}</strong>
          </span>
          <span
            className={`inline-flex items-center gap-1 font-bold ${style.badgeTextClass} ${
              aggregate.atRisk ? 'mr-2.5' : ''
            }`}
          >
            R{aggregate.rarityScore}
          </span>
        </div>

        <div className="relative z-10 my-0.5 flex items-baseline justify-between">
          <span className="font-sans text-2xl font-bold tracking-tight text-stone-950 drop-shadow-sm dark:text-white">
            {aggregate.dominantDesignation}
          </span>
          <span className={style.badgeTextClass}>
            <RarityDots score={aggregate.rarityScore} />
          </span>
        </div>

        <div className="relative z-10 flex items-center justify-between gap-1 text-[10px]">
          <span className="truncate font-semibold text-stone-800 dark:text-slate-200">
            {aggregate.count === 1
              ? aggregate.items[0]?.shortName || aggregate.items[0]?.name
              : `${aggregate.count} NHLE sites`}
          </span>
          <div className="flex shrink-0 items-center gap-1">
            {aggregate.liveCount > 0 && (
              <span
                className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-1.5 py-0.5 font-mono text-[8.5px] font-bold uppercase tracking-wide text-white shadow-sm"
                title={`${aggregate.liveCount} record(s) fetched live from Historic England NHLE`}
              >
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-200" />
                {aggregate.liveCount} live
              </span>
            )}
            {aggregate.atRiskCount > 0 && (
              <span
                className={`inline-flex shrink-0 items-center gap-0.5 rounded-md px-1.5 py-0.5 font-mono text-[9px] font-bold shadow-sm ${
                  style.isHighRisk ? 'bg-red-600 text-white' : 'bg-amber-500 text-white'
                }`}
              >
                <AlertTriangle className="h-2.5 w-2.5" />
                {aggregate.atRiskPct}%
              </span>
            )}
          </div>
        </div>
      </button>
    );
  }

  // Specimen View Tile
  const style = getTileStyling({ item, groupId, colorMode });
  const desig = getDesignationMeta(item.designation);

  // Activated Live ArcGIS GeoJSON Map Mode directly on the card!
  if (isMapActive) {
    return (
      <div
        ref={ref}
        tabIndex={tabIndex}
        onKeyDown={onKeyDown}
        className={`tile-focus relative flex min-h-[156px] w-full flex-col overflow-hidden rounded-xl border-2 shadow-xl transition-all ${
          style.borderClass
        } ${isDimmed ? 'opacity-25' : ''}`}
        style={{ borderColor: style.accentHex }}
      >
        <ArcGisGeoJsonMap
          item={item}
          accentHex={style.accentHex}
          compact
          darkMode={darkMode}
          className="h-full min-h-[154px] w-full rounded-none border-0"
        />

        {/* Floating Top-Right Actions (Inspect Drawer + Close Map) */}
        <div className="absolute right-1.5 top-1.5 z-[410] flex items-center gap-1">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onClick?.();
            }}
            className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-slate-950/80 text-white backdrop-blur-md shadow transition hover:bg-indigo-600"
            title="Open full NHLE inspector & Wikidata gallery"
            aria-label={`Inspect ${item.name}`}
          >
            <Maximize2 className="h-3 w-3" />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleMap?.(item.listEntry);
            }}
            className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-slate-950/80 text-white backdrop-blur-md shadow transition hover:bg-rose-600"
            title="Close card map"
            aria-label={`Close map for ${item.name}`}
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Floating Bottom-Right Site Label */}
        <div className="pointer-events-none absolute bottom-1.5 right-1.5 z-[400] max-w-[54%] truncate rounded-md bg-slate-950/80 px-2 py-0.5 text-[9.5px] font-bold text-white backdrop-blur-md shadow">
          {item.shortName || item.name}
        </div>
      </div>
    );
  }

  const cardThumb = showPhoto ? media?.thumbUrl : null;

  return (
    <div
      ref={ref}
      role="button"
      tabIndex={tabIndex}
      onClick={onClick}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onClick?.();
        } else {
          onKeyDown?.(e);
        }
      }}
      style={{ '--card-accent': style.accentHex }}
      className={`heritage-card tile-focus group relative flex w-full cursor-pointer flex-col justify-between overflow-hidden border pl-3.5 pr-2 text-left ${
        compact ? 'min-h-[66px] py-1.5' : 'min-h-[108px] py-2'
      } ${style.surfaceClass} ${style.borderClass} ${style.riskGlowClass} ${
        isDimmed
          ? 'is-dimmed opacity-15 grayscale-[40%] hover:opacity-80'
          : ''
      } ${
        item.isLiveNhle && !isDimmed
          ? 'ring-2 ring-emerald-500/80 dark:ring-emerald-400/75'
          : isSearchMatch && !isDimmed
          ? 'ring-2 ring-indigo-500/80 dark:ring-sky-400/80'
          : ''
      } ${
        isSelected
          ? 'ring-2 ring-stone-900 dark:ring-white'
          : ''
      }`}
      title={`${item.name} (${desig.label}) · NHLE #${item.listEntry} · ${item.county} · Rarity R${item.rarityScore}${
        item.atRisk ? ' · HERITAGE AT RISK' : ''
      }`}
    >
      {/* Optional Wikidata Photo Sheen Backdrop */}
      {cardThumb && (
        <>
          <img
            src={cardThumb}
            alt=""
            loading="lazy"
            className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-30 transition-all duration-300 group-hover:scale-105 group-hover:opacity-50"
          />
          <span
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-white/92 via-white/62 to-white/40 dark:from-slate-950/92 dark:via-slate-950/62 dark:to-slate-950/38"
            aria-hidden="true"
          />
        </>
      )}

      {/* Glossy Left Colour Band */}
      <span
        className={`absolute inset-y-0 left-0 z-10 w-1.5 ${style.accentBarClass}`}
        aria-hidden="true"
      />

      {/* Heritage at Risk Corner Accent */}
      {item.atRisk && (
        <span
          className={`absolute right-0 top-0 z-10 h-0 w-0 border-l-[14px] border-t-[14px] border-l-transparent ${
            style.isHighRisk ? 'border-t-red-600' : 'border-t-amber-500'
          }`}
          aria-hidden="true"
        />
      )}

      {/* Top Row: Atomic #, Live Beacon & Rarity Index */}
      <div className="relative z-10 flex items-center justify-between gap-1 font-mono text-[10px] leading-none tabular-nums">
        <div className="flex items-center gap-1">
          <span className="font-bold text-stone-600 dark:text-slate-300">
            {String(item.atomicNumber).padStart(2, '0')}
          </span>
          {item.isLiveNhle && (
            <span
              className="inline-flex items-center gap-0.5 rounded-full bg-emerald-600 px-1.5 py-[2px] text-[8px] font-bold uppercase tracking-wider text-white shadow-sm"
              title={`Fetched live from Historic England NHLE${
                item.liveQueryLabel ? ` (${item.liveQueryLabel})` : ''
              }`}
            >
              <span className="h-1 w-1 rounded-full bg-emerald-200" />
              Live
            </span>
          )}
        </div>
        <span
          className={`inline-flex items-center gap-1 font-bold ${style.badgeTextClass} ${
            item.atRisk ? 'mr-2.5' : ''
          }`}
        >
          <span>R{item.rarityScore}</span>
          {!compact && <RarityDots score={item.rarityScore} />}
        </span>
      </div>

      {/* Middle: Designation Symbol */}
      {compact ? (
        <div className="relative z-10 my-0.5 flex items-baseline gap-1.5 min-w-0">
          <span className="shrink-0 font-sans text-[15px] font-bold tracking-tight text-stone-950 dark:text-white">
            {item.designation}
          </span>
          <span className="truncate text-[11.5px] font-semibold text-stone-800 dark:text-slate-100">
            {item.shortName || item.name}
          </span>
        </div>
      ) : (
        <div className="relative z-10 my-1 flex items-center justify-between">
          <span className="font-sans text-[25px] font-bold leading-none tracking-tight text-stone-950 drop-shadow-sm dark:text-white">
            {item.designation}
          </span>
          {item.atRisk && (
            <span
              className={`inline-flex items-center gap-0.5 rounded-md px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase tracking-tight shadow-sm ${
                style.isHighRisk ? 'bg-red-600 text-white' : 'bg-amber-500 text-white'
              }`}
            >
              <AlertTriangle className="h-2.5 w-2.5" />
              Risk
            </span>
          )}
        </div>
      )}

      {/* Bottom: Site Name, County & Live ArcGIS Map Trigger */}
      <div className="relative z-10 flex items-end justify-between gap-1 min-w-0">
        <div className="min-w-0 flex-1">
          {!compact && (
            <div className="truncate text-[11px] font-bold leading-tight text-stone-900 dark:text-slate-100">
              {item.shortName || item.name}
            </div>
          )}
          <div className="flex items-center gap-1 text-[9.5px] font-medium text-stone-500 dark:text-slate-400">
            <span className="truncate">{item.county}</span>
            {compact && item.atRisk && (
              <AlertTriangle
                className={`h-2.5 w-2.5 shrink-0 ${
                  style.isHighRisk
                    ? 'text-red-600 dark:text-red-400'
                    : 'text-amber-600 dark:text-amber-400'
                }`}
              />
            )}
          </div>
        </div>

        {/* On-Card Live ArcGIS GeoJSON Map Activator */}
        {onToggleMap && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleMap(item.listEntry);
            }}
            className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-md border border-stone-300/80 bg-white/85 text-stone-600 opacity-0 shadow-sm transition hover:border-indigo-500 hover:bg-indigo-600 hover:text-white group-hover:opacity-100 focus:opacity-100 dark:border-slate-600/80 dark:bg-slate-800/90 dark:text-slate-300 dark:hover:border-sky-400 dark:hover:bg-sky-500 dark:hover:text-white"
            title="Activate live ArcGIS GeoJSON map directly on this card"
            aria-label={`Show live ArcGIS GeoJSON map for ${item.name}`}
          >
            <MapIcon className="h-3 w-3" />
          </button>
        )}
      </div>
    </div>
  );
});
