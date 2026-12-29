import React from 'react';
import { AlertTriangle, EyeOff } from 'lucide-react';

export function GroupHeader({
  group,
  counts,
  isHighlighted,
  isLocked,
  onMouseEnter,
  onMouseLeave,
  onToggleLock,
  onHideGroup,
}) {
  return (
    <div
      role="columnheader"
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
      className={`gloss-tile group/col relative flex flex-col justify-between overflow-hidden rounded-xl border bg-white/85 p-2.5 shadow-tile transition-all select-none dark:bg-slate-900/80 dark:shadow-tile-dark ${
        isHighlighted
          ? 'border-indigo-500 shadow-lg ring-2 ring-indigo-500/25 dark:border-indigo-400 dark:ring-indigo-400/25'
          : 'border-stone-200/90 hover:border-stone-400 dark:border-slate-700/80 dark:hover:border-slate-500'
      }`}
      title={`${group.name} — ${group.examples}`}
    >
      {/* Glossy Gradient Colour Band */}
      <div
        className={`absolute inset-x-0 top-0 h-1.5 ${group.accentTopClass || group.accentBarClass}`}
      />

      <div className="relative z-10 flex items-start justify-between gap-1 pt-1">
        <button
          type="button"
          onClick={onToggleLock}
          className="flex flex-col text-left focus:outline-none"
          title={`Click to ${isLocked ? 'unlock' : 'lock'} Group ${group.roman} highlight`}
        >
          <div className="flex items-center gap-1.5">
            <span
              className={`inline-flex items-center rounded-md px-1.5 py-0.5 font-mono text-[10px] font-bold tracking-wider shadow-sm ${group.headerPillClass}`}
            >
              GRP {group.roman}
            </span>
            {isLocked && (
              <span className="h-1.5 w-1.5 rounded-full bg-indigo-500" title="Column pinned" />
            )}
          </div>
          <h2 className="mt-1.5 font-sans text-[13px] font-bold leading-snug text-stone-900 dark:text-slate-100">
            {group.name}
          </h2>
        </button>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onHideGroup(group.id);
          }}
          className="rounded-md p-1 text-stone-400 opacity-0 transition hover:bg-stone-100 hover:text-stone-700 group-hover/col:opacity-100 focus:opacity-100 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          title={`Hide ${group.shortName} column`}
          aria-label={`Hide ${group.name} column`}
        >
          <EyeOff className="h-3.5 w-3.5" />
        </button>
      </div>

      <p className="relative z-10 mt-1 line-clamp-1 text-[10px] text-stone-500 dark:text-slate-400">
        {group.examples}
      </p>

      <div className="relative z-10 mt-2 flex items-center justify-between border-t border-stone-200/70 pt-1.5 font-mono text-[10px] tabular-nums dark:border-slate-800/80">
        <span className="text-stone-600 dark:text-slate-400">
          <strong className="text-stone-950 dark:text-slate-100">{counts?.matching ?? 0}</strong>/
          {counts?.total ?? 0}
        </span>
        {(counts?.atRisk ?? 0) > 0 && (
          <span
            className="inline-flex items-center gap-0.5 font-semibold text-amber-700 dark:text-amber-400"
            title={`${counts.atRisk} Heritage at Risk asset(s) in this typology`}
          >
            <AlertTriangle className="h-2.5 w-2.5" />
            {counts.atRisk}
          </span>
        )}
      </div>
    </div>
  );
}
