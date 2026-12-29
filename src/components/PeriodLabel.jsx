import React from 'react';
import { AlertTriangle } from 'lucide-react';

export function PeriodLabel({
  period,
  totalCount,
  matchingCount,
  atRiskCount,
  isHighlighted,
  isLocked,
  onMouseEnter,
  onMouseLeave,
  onToggleLock,
}) {
  return (
    <div
      role="rowheader"
      data-tour={period.number === 1 ? 'period-label-first' : undefined}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
      onClick={onToggleLock}
      className={`gloss-tile sticky left-0 z-20 flex cursor-pointer flex-col justify-between overflow-hidden rounded-xl border p-2.5 shadow-tile transition-all select-none dark:shadow-tile-dark ${
        isHighlighted
          ? 'border-indigo-500 bg-white/95 shadow-lg ring-2 ring-indigo-500/20 dark:border-indigo-400 dark:bg-slate-800/95'
          : 'border-stone-200/90 bg-white/85 hover:border-stone-400 dark:border-slate-700/80 dark:bg-slate-900/85 dark:hover:border-slate-500'
      }`}
      title={`${period.name} (${period.span}) — ${period.subtitle}. Click to ${
        isLocked ? 'unpin' : 'pin'
      } row highlight.`}
    >
      {/* Era left jewel edge */}
      <span
        className="absolute inset-y-0 left-0 w-1 opacity-85"
        style={{ backgroundColor: period.accentHex || '#6366f1' }}
        aria-hidden="true"
      />

      <div className="relative z-10 pl-1">
        <div className="flex items-center justify-between gap-1">
          <span
            className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 font-mono text-[10px] font-bold tracking-wider text-white shadow-sm"
            style={{ backgroundColor: period.accentHex || '#6366f1' }}
          >
            {period.code}
            {isLocked && <span className="h-1.5 w-1.5 rounded-full bg-white" />}
          </span>
          <span className="font-mono text-[9.5px] font-semibold tabular-nums text-stone-500 dark:text-slate-400">
            {period.span}
          </span>
        </div>

        <h3 className="mt-1.5 font-sans text-[13px] font-bold leading-snug text-stone-900 dark:text-slate-100">
          {period.name}
        </h3>
        <p className="mt-0.5 line-clamp-1 text-[10px] text-stone-500 dark:text-slate-400">
          {period.subtitle}
        </p>
      </div>

      <div className="relative z-10 mt-2 flex items-center justify-between border-t border-stone-200/70 pl-1 pt-1.5 font-mono text-[10px] tabular-nums dark:border-slate-800/80">
        <span className="text-stone-600 dark:text-slate-400">
          <strong className="text-stone-950 dark:text-slate-100">{matchingCount}</strong>/{totalCount}
        </span>
        {atRiskCount > 0 && (
          <span
            className="inline-flex items-center gap-0.5 font-semibold text-amber-700 dark:text-amber-400"
            title={`${atRiskCount} Heritage at Risk asset(s) in this period`}
          >
            <AlertTriangle className="h-2.5 w-2.5" />
            {atRiskCount}
          </span>
        )}
      </div>
    </div>
  );
}
