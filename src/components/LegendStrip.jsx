import React from 'react';
import { AlertTriangle, Keyboard, Map as MapIcon } from 'lucide-react';
import { DESIGNATION_SYMBOLS } from '../utils/symbols';

export function LegendStrip() {
  return (
    <footer
      data-tour="legend-strip"
      className="glass-bar border-t border-stone-200/80 px-4 py-2 text-[11px] text-stone-600 dark:border-slate-800/90 dark:text-slate-400"
    >
      <div className="mx-auto flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
        {/* Designation Codes Key */}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-stone-500 dark:text-slate-400">
            Symbols
          </span>
          {DESIGNATION_SYMBOLS.map((sym) => (
            <span
              key={sym.code}
              className="inline-flex items-center gap-1"
              title={sym.description}
            >
              <span
                className="h-2.5 w-2.5 rounded-full shadow-sm"
                style={{ backgroundColor: sym.hex }}
              />
              <strong className="font-mono text-[10.5px] text-stone-900 dark:text-slate-100">
                {sym.code}
              </strong>
              <span className="hidden xl:inline text-stone-500 dark:text-slate-400">
                {sym.shortLabel}
              </span>
            </span>
          ))}
        </div>

        {/* Map Hint, Risk & Shortcuts */}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <span className="hidden sm:inline-flex items-center gap-1 font-medium text-indigo-700 dark:text-sky-400">
            <MapIcon className="h-3 w-3" />
            Card Map Icon = Live ArcGIS GeoJSON
          </span>

          <span className="inline-flex items-center gap-1 font-medium text-amber-700 dark:text-amber-400">
            <AlertTriangle className="h-3 w-3" />
            Corner = At Risk
          </span>

          <div className="hidden lg:inline-flex items-center gap-1.5 font-mono text-[10px] text-stone-500 dark:text-slate-400">
            <Keyboard className="h-3.5 w-3.5" />
            <span>↑↓←→ Move</span>
            <span>·</span>
            <span>/ Search</span>
            <span>·</span>
            <span>V View</span>
            <span>·</span>
            <span>R Risk</span>
            <span>·</span>
            <span>D Discover</span>
            <span>·</span>
            <span>Esc Clear</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
