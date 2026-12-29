import React, { useCallback, useRef } from 'react';
import { ElementCard } from './ElementCard';
import { GroupHeader } from './GroupHeader';
import { PeriodLabel } from './PeriodLabel';

export function PeriodicGrid({
  matrix,
  visibleGroups,
  viewMode,
  colorMode,
  hasActiveFilter,
  matchingIds,
  selectedEntryId,
  selectedCellKey,
  hoveredGroup,
  hoveredPeriod,
  lockedGroup,
  lockedPeriod,
  onHoverGroup,
  onHoverPeriod,
  onToggleLockGroup,
  onToggleLockPeriod,
  onHideGroup,
  onSelectElement,
  onSelectCellFamily,
  zoom = 1,
  showCardPhotos = false,
  mediaByEntry = {},
  activeMapCardIds,
  onToggleCardMap,
  darkMode = false,
}) {
  const cellRefs = useRef(new Map());

  const activeGroup = lockedGroup || hoveredGroup;
  const activePeriod = lockedPeriod || hoveredPeriod;

  const focusCell = useCallback(
    (targetRow, targetCol) => {
      const totalRows = matrix.rows.length;
      const totalCols = visibleGroups.length;
      if (totalRows === 0 || totalCols === 0) return;

      const r = Math.max(0, Math.min(totalRows - 1, targetRow));
      const c = Math.max(0, Math.min(totalCols - 1, targetCol));
      const el = cellRefs.current.get(`${r}-${c}`);
      if (el) el.focus();
    },
    [matrix.rows.length, visibleGroups.length]
  );

  const handleCellKeyDown = useCallback(
    (e, rowIdx, colIdx) => {
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        focusCell(rowIdx, colIdx + 1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        focusCell(rowIdx, colIdx - 1);
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        focusCell(rowIdx + 1, colIdx);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        focusCell(rowIdx - 1, colIdx);
      }
    },
    [focusCell]
  );

  const periodColPx = Math.round(170 * zoom);
  const groupColMinPx = Math.round(162 * zoom);
  const gridTemplateColumns = `${periodColPx}px repeat(${visibleGroups.length}, minmax(${groupColMinPx}px, 1fr))`;

  return (
    <div className="periodic-scroll heritage-canvas-bg relative flex-1 overflow-auto px-4 pb-5">
      <div
        role="grid"
        aria-label="Periodic Table of Heritage — Typology Groups by Chronological Periods"
        aria-rowcount={matrix.rows.length + 1}
        aria-colcount={visibleGroups.length + 1}
        className="inline-grid min-w-full gap-2.5"
        style={{ gridTemplateColumns }}
      >
        {/* Sticky Top Header Row */}
        <div role="row" className="contents">
          {/* Corner Coordinate Cell */}
          <div
            role="columnheader"
            className="sticky left-0 top-0 z-30 bg-[#f6f2ea]/92 pt-3 pb-1 backdrop-blur-md dark:bg-[#070b18]/92"
          >
            <div className="gloss-tile flex h-full flex-col justify-between overflow-hidden rounded-xl border border-stone-200/90 bg-gradient-to-br from-amber-50/90 via-white/90 to-indigo-50/80 p-2.5 shadow-tile dark:border-slate-700/80 dark:from-indigo-950/80 dark:via-slate-900/90 dark:to-purple-950/75 dark:shadow-tile-dark">
              <span className="relative z-10 font-mono text-[10px] font-bold uppercase tracking-widest text-indigo-700 dark:text-indigo-300">
                NHLE MATRIX
              </span>
              <div className="relative z-10 mt-2 space-y-0.5 text-[11px] font-semibold text-stone-700 dark:text-slate-200">
                <div className="flex items-center justify-between">
                  <span>Typology</span>
                  <span className="font-mono text-indigo-500">→</span>
                </div>
                <div className="flex items-center justify-between">
                  <span>Chronology</span>
                  <span className="font-mono text-amber-600 dark:text-amber-400">↓</span>
                </div>
              </div>
              <div className="relative z-10 mt-2 border-t border-stone-200/80 pt-1 font-mono text-[9.5px] text-stone-500 dark:border-slate-700/80 dark:text-slate-400">
                Hover card → Map icon
              </div>
            </div>
          </div>

          {visibleGroups.map((group, gIdx) => (
            <div
              key={group.id}
              data-tour={gIdx === 0 ? 'group-header-first' : undefined}
              className="sticky top-0 z-[25] bg-[#f6f2ea]/92 pt-3 pb-1 backdrop-blur-md dark:bg-[#070b18]/92"
            >
              <GroupHeader
                group={group}
                counts={matrix.groupCounts[group.id]}
                isHighlighted={activeGroup === group.id}
                isLocked={lockedGroup === group.id}
                onMouseEnter={() => onHoverGroup(group.id)}
                onMouseLeave={() => onHoverGroup(null)}
                onToggleLock={() => onToggleLockGroup(group.id)}
                onHideGroup={onHideGroup}
              />
            </div>
          ))}
        </div>

        {/* 8 Chronological Period Rows */}
        {matrix.rows.map((row, rowIdx) => {
          const isRowHighlighted = activePeriod === row.period.id;

          return (
            <div key={row.period.id} role="row" className="contents">
              <PeriodLabel
                period={row.period}
                totalCount={row.totalCount}
                matchingCount={row.matchingCount}
                atRiskCount={row.atRiskCount}
                isHighlighted={isRowHighlighted}
                isLocked={lockedPeriod === row.period.id}
                onMouseEnter={() => onHoverPeriod(row.period.id)}
                onMouseLeave={() => onHoverPeriod(null)}
                onToggleLock={() => onToggleLockPeriod(row.period.id)}
              />

              {visibleGroups.map((group, colIdx) => {
                const cell = row.cells.find((c) => c.groupId === group.id);
                const isColHighlighted = activeGroup === group.id;
                const isAxisFocused = isRowHighlighted || isColHighlighted;
                const hasAxisFocus = Boolean(activeGroup || activePeriod);
                const axisDimClass =
                  hasAxisFocus && !isAxisFocused ? 'opacity-35' : 'opacity-100';

                if (!cell || cell.items.length === 0) {
                  return (
                    <div
                      key={group.id}
                      role="gridcell"
                      tabIndex={-1}
                      ref={(el) => {
                        if (el) cellRefs.current.set(`${rowIdx}-${colIdx}`, el);
                        else cellRefs.current.delete(`${rowIdx}-${colIdx}`);
                      }}
                      onKeyDown={(e) => handleCellKeyDown(e, rowIdx, colIdx)}
                      className={`heritage-empty-cell tile-focus flex min-h-[108px] flex-col items-center justify-center p-2 text-center transition-opacity ${axisDimClass}`}
                      title={`No recorded specimens in ${row.period.name} × ${group.shortName}`}
                    >
                      <span className="font-mono text-[10px] font-semibold text-stone-400/80 dark:text-slate-600">
                        {row.period.code}.{group.roman}
                      </span>
                      <span className="mt-0.5 text-[10px] text-stone-400/75 dark:text-slate-600">
                        Unoccupied
                      </span>
                    </div>
                  );
                }

                // Family Summary View
                if (viewMode === 'family') {
                  const isCellDimmed =
                    hasActiveFilter && cell.matchingItems.length === 0;
                  const isCellMatch =
                    hasActiveFilter && cell.matchingItems.length > 0;
                  const leadEntry = cell.items[0]?.listEntry;

                  return (
                    <div
                      key={group.id}
                      role="gridcell"
                      data-tour={rowIdx === 0 && colIdx === 0 ? 'first-tile' : undefined}
                      className={`flex flex-col transition-opacity duration-150 ${axisDimClass} ${
                        isAxisFocused
                          ? 'rounded-xl ring-2 ring-indigo-400/55 ring-offset-2 ring-offset-[#f6f2ea] dark:ring-indigo-400/55 dark:ring-offset-[#070b18]'
                          : ''
                      }`}
                    >
                      <ElementCard
                        ref={(el) => {
                          if (el) cellRefs.current.set(`${rowIdx}-${colIdx}`, el);
                          else cellRefs.current.delete(`${rowIdx}-${colIdx}`);
                        }}
                        mode="family"
                        aggregate={
                          hasActiveFilter && cell.filteredAggregate
                            ? cell.filteredAggregate
                            : cell.aggregate
                        }
                        groupId={group.id}
                        colorMode={colorMode}
                        isDimmed={isCellDimmed}
                        isSearchMatch={isCellMatch}
                        isSelected={selectedCellKey === cell.cellKey}
                        showPhoto={showCardPhotos}
                        media={leadEntry ? mediaByEntry[leadEntry] : null}
                        darkMode={darkMode}
                        onClick={() => onSelectCellFamily(cell)}
                        onKeyDown={(e) => handleCellKeyDown(e, rowIdx, colIdx)}
                      />
                    </div>
                  );
                }

                // Specimen View: bubble matching items & live NHLE records into visible slots
                const orderedItems = [...cell.items].sort((a, b) => {
                  if (hasActiveFilter) {
                    const am = matchingIds.has(a.listEntry) ? 0 : 1;
                    const bm = matchingIds.has(b.listEntry) ? 0 : 1;
                    if (am !== bm) return am - bm;
                  }
                  const al = a.isLiveNhle ? 0 : 1;
                  const bl = b.isLiveNhle ? 0 : 1;
                  return al - bl;
                });
                const isMulti = orderedItems.length > 1;
                const visibleItems = orderedItems.slice(0, 3);
                const hiddenCount = orderedItems.length - visibleItems.length;
                const hiddenMatchingCount = hasActiveFilter
                  ? orderedItems.slice(3).filter((it) => matchingIds.has(it.listEntry)).length
                  : 0;

                return (
                  <div
                    key={group.id}
                    role="gridcell"
                    data-tour={rowIdx === 0 && colIdx === 0 ? 'first-tile' : undefined}
                    className={`flex flex-col gap-1.5 transition-opacity duration-150 ${axisDimClass} ${
                      isAxisFocused
                        ? 'rounded-xl ring-2 ring-indigo-400/55 ring-offset-2 ring-offset-[#f6f2ea] dark:ring-indigo-400/55 dark:ring-offset-[#070b18]'
                        : ''
                    }`}
                  >
                    {visibleItems.map((item, idx) => {
                      const isMatch = matchingIds.has(item.listEntry);
                      const isDimmed = hasActiveFilter && !isMatch;

                      return (
                        <ElementCard
                          key={item.listEntry}
                          ref={
                            idx === 0
                              ? (el) => {
                                  if (el) cellRefs.current.set(`${rowIdx}-${colIdx}`, el);
                                  else cellRefs.current.delete(`${rowIdx}-${colIdx}`);
                                }
                              : undefined
                          }
                          mode="specimen"
                          item={item}
                          groupId={group.id}
                          colorMode={colorMode}
                          compact={isMulti}
                          isDimmed={isDimmed}
                          isSearchMatch={hasActiveFilter && isMatch}
                          isSelected={selectedEntryId === item.listEntry}
                          showPhoto={showCardPhotos}
                          media={mediaByEntry[item.listEntry] || null}
                          isMapActive={activeMapCardIds?.has(item.listEntry)}
                          darkMode={darkMode}
                          onToggleMap={onToggleCardMap}
                          onClick={() => onSelectElement(item, cell)}
                          onKeyDown={(e) => handleCellKeyDown(e, rowIdx, colIdx)}
                        />
                      );
                    })}

                    {hiddenCount > 0 && (
                      <button
                        type="button"
                        onClick={() => onSelectCellFamily(cell)}
                        className={`rounded-lg border border-dashed py-0.5 text-center font-mono text-[10px] font-bold transition ${
                          hiddenMatchingCount > 0
                            ? 'border-indigo-400 bg-indigo-50/90 text-indigo-800 hover:bg-indigo-100 dark:border-sky-500 dark:bg-indigo-950/70 dark:text-sky-300'
                            : 'border-stone-300 bg-white/75 text-stone-600 hover:border-indigo-500 hover:text-indigo-700 dark:border-slate-700 dark:bg-slate-900/70 dark:text-slate-300 dark:hover:border-sky-400 dark:hover:text-sky-300'
                        }`}
                      >
                        +{hiddenCount} more in cell
                        {hiddenMatchingCount > 0 ? ` (${hiddenMatchingCount} match)` : ''}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>
    </div>
  );
}
