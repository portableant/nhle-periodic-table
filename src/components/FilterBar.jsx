import React from 'react';
import {
  AlertTriangle,
  Compass,
  Eye,
  Grid,
  Layers,
  Palette,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { DESIGNATION_SYMBOLS } from '../utils/symbols';
import { RARITY_TIERS } from '../utils/rarity';
import { CURATED_TRAILS, HERITAGE_GROUPS } from '../utils/taxonomy';

export function FilterBar({
  searchInputRef,
  filters,
  onUpdateFilter,
  onResetFilters,
  viewMode,
  onChangeViewMode,
  colorMode,
  onChangeColorMode,
  stats,
  hasActiveFilter,
  onRestoreHiddenGroup,
  onShowAllGroups,
}) {
  const toggleInArray = (key, value) => {
    const current = filters[key] || [];
    const next = current.includes(value)
      ? current.filter((v) => v !== value)
      : [...current, value];
    onUpdateFilter(key, next);
  };

  const hiddenGroups = filters.hiddenGroups || [];

  return (
    <section
      data-tour="filter-bar"
      aria-label="Periodic table filters and view controls"
      className="heritage-ribbon px-4 py-2"
    >
      <div className="mx-auto flex flex-col gap-2">
        {/* Top Row: Search, View Mode, Colour Mode, At Risk */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Instant Search */}
          <div className="relative flex-1 min-w-[210px] max-w-md">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-stone-400 dark:text-slate-400" />
            <input
              ref={searchInputRef}
              type="text"
              value={filters.search}
              onChange={(e) => onUpdateFilter('search', e.target.value)}
              placeholder="Search site, NHLE #, place, or era…"
              aria-label="Search NHLE elements"
              className="w-full rounded-lg border border-stone-300/90 bg-white/90 py-1.5 pl-8 pr-14 text-xs text-stone-900 shadow-inner placeholder:text-stone-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-950/90 dark:text-slate-100 dark:placeholder:text-slate-500"
            />
            {filters.search ? (
              <button
                type="button"
                onClick={() => onUpdateFilter('search', '')}
                aria-label="Clear search"
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-0.5 text-stone-400 hover:bg-stone-100 hover:text-stone-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            ) : (
              <kbd className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 hidden sm:inline-flex items-center rounded border border-stone-200 bg-stone-100 px-1.5 py-0.5 font-mono text-[10px] text-stone-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400">
                /
              </kbd>
            )}
          </div>

          {/* Specimen vs Family Summary View */}
          <div
            role="group"
            aria-label="View mode"
            className="inline-flex items-center rounded-lg border border-stone-300/90 bg-white/85 p-0.5 shadow-sm dark:border-slate-700 dark:bg-slate-950/85"
          >
            <button
              type="button"
              onClick={() => onChangeViewMode('specimen')}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold transition ${
                viewMode === 'specimen'
                  ? 'bg-gradient-to-r from-stone-900 to-stone-800 text-white shadow-sm dark:from-indigo-500 dark:to-purple-500'
                  : 'text-stone-600 hover:text-stone-900 dark:text-slate-400 dark:hover:text-slate-100'
              }`}
              title="Individual NHLE landmark tiles per cell (Shortcut: V)"
            >
              <Grid className="h-3.5 w-3.5" />
              <span>Specimen</span>
            </button>
            <button
              type="button"
              onClick={() => onChangeViewMode('family')}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold transition ${
                viewMode === 'family'
                  ? 'bg-gradient-to-r from-stone-900 to-stone-800 text-white shadow-sm dark:from-indigo-500 dark:to-purple-500'
                  : 'text-stone-600 hover:text-stone-900 dark:text-slate-400 dark:hover:text-slate-100'
              }`}
              title="Aggregate summary element per Group × Period cell (Shortcut: V)"
            >
              <Layers className="h-3.5 w-3.5" />
              <span>Family Summary</span>
            </button>
          </div>

          {/* Colour Mode */}
          <div className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300/90 bg-white/85 px-2.5 py-1 text-xs shadow-sm dark:border-slate-700 dark:bg-slate-950/85">
            <Palette className="h-3.5 w-3.5 text-indigo-500 dark:text-indigo-400" />
            <label htmlFor="color-mode-select" className="sr-only">
              Colour coding mode
            </label>
            <select
              id="color-mode-select"
              value={colorMode}
              onChange={(e) => onChangeColorMode(e.target.value)}
              className="bg-transparent font-semibold text-stone-700 focus:outline-none dark:text-slate-200"
            >
              <option value="typology">Colour: Jewel Typology</option>
              <option value="designation">Colour: Designation Tier</option>
              <option value="risk">Colour: Risk Spotlight</option>
            </select>
          </div>

          {/* Heritage at Risk Only Toggle */}
          <button
            type="button"
            onClick={() => onUpdateFilter('atRiskOnly', !filters.atRiskOnly)}
            aria-pressed={filters.atRiskOnly}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold shadow-sm transition ${
              filters.atRiskOnly
                ? 'border-amber-500 bg-gradient-to-r from-amber-500 to-orange-600 text-white shadow-md'
                : 'border-amber-300/90 bg-amber-50/90 text-amber-950 hover:bg-amber-100 dark:border-amber-800/80 dark:bg-amber-950/50 dark:text-amber-300 dark:hover:bg-amber-950/80'
            }`}
            title="Show only Heritage at Risk assets (Shortcut: R)"
          >
            <AlertTriangle className="h-3.5 w-3.5" />
            <span>At Risk</span>
            <span className="rounded-full bg-black/10 px-1.5 py-0.2 font-mono text-[10px] tabular-nums dark:bg-white/15">
              {stats.atRiskTotal}
            </span>
          </button>

          {/* Live NHLE Only Toggle (appears when live records are loaded) */}
          {stats.liveTotal > 0 && (
            <button
              type="button"
              onClick={() => onUpdateFilter('liveOnly', !filters.liveOnly)}
              aria-pressed={filters.liveOnly}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold shadow-sm transition ${
                filters.liveOnly
                  ? 'border-emerald-600 bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-md'
                  : 'border-emerald-300/90 bg-emerald-50/90 text-emerald-950 hover:bg-emerald-100 dark:border-emerald-700/80 dark:bg-emerald-950/60 dark:text-emerald-300'
              }`}
              title="Isolate records returned directly by the live Historic England NHLE call"
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  filters.liveOnly ? 'bg-white' : 'bg-emerald-500 animate-pulse'
                }`}
              />
              <span>Live Only</span>
              <span className="rounded-full bg-black/10 px-1.5 font-mono text-[10px] tabular-nums dark:bg-white/15">
                {stats.liveTotal}
              </span>
            </button>
          )}

          {/* Match Telemetry & Reset */}
          <div className="ml-auto flex items-center gap-2">
            <span className="font-mono text-[11.5px] tabular-nums text-stone-600 dark:text-slate-400">
              <strong className="text-stone-950 dark:text-white">{stats.matching}</strong> /{' '}
              {stats.total} active
              {stats.avgRarity > 0 && (
                <span className="hidden sm:inline"> · avg R{stats.avgRarity}</span>
              )}
            </span>

            {(hasActiveFilter || hiddenGroups.length > 0) && (
              <button
                type="button"
                onClick={onResetFilters}
                className="inline-flex items-center gap-1 rounded-lg border border-stone-300 bg-white px-2 py-1 text-[11px] font-semibold text-stone-700 shadow-sm transition hover:bg-stone-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                <X className="h-3 w-3" />
                Reset
              </button>
            )}
          </div>
        </div>

        {/* Bottom Row: Curated Trails, Designation Symbols & Rarity Tiers */}
        <div className="ribbon-scroll flex items-center gap-1.5 overflow-x-auto pb-0.5 whitespace-nowrap">
          <span className="mr-0.5 inline-flex items-center gap-1 text-[11px] font-semibold text-stone-500 dark:text-slate-400">
            <Compass className="h-3.5 w-3.5 text-indigo-500" />
            Trails
          </span>
          {CURATED_TRAILS.map((trail) => {
            const active = (filters.trailId || 'all') === trail.id;
            return (
              <button
                key={trail.id}
                type="button"
                onClick={() => onUpdateFilter('trailId', trail.id)}
                title={trail.description}
                className={`rounded-full border px-2.5 py-0.5 text-[11.5px] font-semibold transition ${
                  active
                    ? 'border-indigo-500 bg-gradient-to-r from-indigo-600 to-purple-600 text-white shadow-sm'
                    : 'border-stone-200/90 bg-white/80 text-stone-700 hover:border-indigo-300 hover:text-indigo-800 dark:border-slate-700/80 dark:bg-slate-900/75 dark:text-slate-300 dark:hover:border-indigo-500'
                }`}
              >
                {trail.label}
              </button>
            );
          })}

          <div className="mx-1 hidden h-4 w-px bg-stone-300/80 dark:bg-slate-700/80 lg:block" />

          {/* Designations */}
          <div className="flex flex-wrap items-center gap-1">
            {DESIGNATION_SYMBOLS.map((sym) => {
              const active = filters.designations.includes(sym.code);
              return (
                <button
                  key={sym.code}
                  type="button"
                  onClick={() => toggleInArray('designations', sym.code)}
                  aria-pressed={active}
                  title={sym.label}
                  className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 font-mono text-[11px] font-bold transition ${
                    active
                      ? 'border-stone-900 bg-stone-900 text-white shadow-sm dark:border-white dark:bg-white dark:text-slate-950'
                      : 'border-stone-200/90 bg-white/80 text-stone-700 hover:border-stone-400 dark:border-slate-700/80 dark:bg-slate-900/80 dark:text-slate-300'
                  }`}
                >
                  <span
                    className="h-2 w-2 rounded-full shadow-sm"
                    style={{ backgroundColor: sym.hex }}
                  />
                  {sym.code}
                </button>
              );
            })}
          </div>

          {/* Rarity Tiers */}
          <div className="flex flex-wrap items-center gap-1">
            <span className="ml-1 inline-flex items-center text-purple-500">
              <Sparkles className="h-3 w-3" />
            </span>
            {RARITY_TIERS.map((tier) => {
              const active = filters.rarityTiers.includes(tier.id);
              return (
                <button
                  key={tier.id}
                  type="button"
                  onClick={() => toggleInArray('rarityTiers', tier.id)}
                  aria-pressed={active}
                  title={`${tier.label} (${tier.rangeLabel})`}
                  className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-semibold transition ${
                    active
                      ? 'border-purple-600 bg-purple-600 text-white shadow-sm'
                      : 'border-stone-200/90 bg-white/80 text-stone-700 hover:border-purple-400 dark:border-slate-700/80 dark:bg-slate-900/80 dark:text-slate-300'
                  }`}
                >
                  <span className={`h-1.5 w-1.5 rounded-full ${tier.dotClass}`} />
                  {tier.shortLabel}
                </button>
              );
            })}
          </div>

          {/* Hidden Groups Restore Chips */}
          {hiddenGroups.length > 0 && (
            <div className="flex flex-wrap items-center gap-1">
              <span className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-stone-500 dark:text-slate-400">
                <Eye className="h-3 w-3" />
                Hidden
              </span>
              {hiddenGroups.map((gid) => {
                const grp = HERITAGE_GROUPS.find((g) => g.id === gid);
                if (!grp) return null;
                return (
                  <button
                    key={gid}
                    type="button"
                    onClick={() => onRestoreHiddenGroup(gid)}
                    className="inline-flex items-center gap-1 rounded-md border border-dashed border-stone-400 bg-white/90 px-2 py-0.5 text-[11px] font-medium text-stone-700 hover:border-indigo-500 hover:text-indigo-700 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-300"
                    title={`Restore Group ${grp.roman}: ${grp.name}`}
                  >
                    + {grp.roman} {grp.shortName}
                  </button>
                );
              })}
              {hiddenGroups.length > 1 && (
                <button
                  type="button"
                  onClick={onShowAllGroups}
                  className="text-[11px] font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
                >
                  Show all
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
