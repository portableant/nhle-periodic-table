import { useMemo } from 'react';
import { computeCellAggregate, computeRarityAndAtomicNumbers } from '../utils/rarity';
import { CURATED_TRAILS, HERITAGE_GROUPS, HERITAGE_PERIODS } from '../utils/taxonomy';

export function usePeriodicMatrix(rawRecords, filters) {
  const enrichedRecords = useMemo(
    () => computeRarityAndAtomicNumbers(rawRecords || []),
    [rawRecords]
  );

  const {
    search = '',
    designations = [],
    atRiskOnly = false,
    liveOnly = false,
    rarityTiers = [],
    hiddenGroups = [],
    trailId = 'all',
  } = filters || {};

  const activeTrail = useMemo(
    () => CURATED_TRAILS.find((t) => t.id === trailId) || CURATED_TRAILS[0],
    [trailId]
  );

  const hasActiveFilter = useMemo(() => {
    return (
      search.trim().length > 0 ||
      designations.length > 0 ||
      atRiskOnly ||
      liveOnly ||
      rarityTiers.length > 0 ||
      trailId !== 'all'
    );
  }, [search, designations, atRiskOnly, liveOnly, rarityTiers, trailId]);

  const matchingIds = useMemo(() => {
    const q = search.trim().toLowerCase();
    const desigSet = designations.length > 0 ? new Set(designations) : null;
    const raritySet = rarityTiers.length > 0 ? new Set(rarityTiers) : null;
    const hiddenSet = new Set(hiddenGroups);
    const trailFn = activeTrail?.filter || null;

    const matched = new Set();

    for (const rec of enrichedRecords) {
      if (hiddenSet.has(rec.groupId)) continue;
      if (trailFn && !trailFn(rec)) continue;
      if (desigSet && !desigSet.has(rec.designation)) continue;
      if (atRiskOnly && !rec.atRisk) continue;
      if (liveOnly && !rec.isLiveNhle) continue;
      if (raritySet && !raritySet.has(rec.rarityTier)) continue;

      if (q) {
        const hay = [
          rec.name,
          rec.shortName,
          rec.listEntry,
          rec.county,
          rec.district,
          rec.parish,
          rec.gridRef,
          rec.designation,
          rec.dateRange,
          rec.summary,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();

        if (!hay.includes(q)) continue;
      }

      matched.add(rec.listEntry);
    }

    return matched;
  }, [enrichedRecords, search, designations, atRiskOnly, liveOnly, rarityTiers, hiddenGroups, activeTrail]);

  const matrix = useMemo(() => {
    const cellsByKey = new Map();

    for (const period of HERITAGE_PERIODS) {
      for (const group of HERITAGE_GROUPS) {
        cellsByKey.set(`${period.id}::${group.id}`, []);
      }
    }

    for (const rec of enrichedRecords) {
      const list = cellsByKey.get(rec.cellKey);
      if (list) list.push(rec);
    }

    const rows = HERITAGE_PERIODS.map((period) => {
      const cells = HERITAGE_GROUPS.map((group) => {
        const key = `${period.id}::${group.id}`;
        const items = cellsByKey.get(key) || [];
        const matchingItems = items.filter((it) => matchingIds.has(it.listEntry));

        return {
          cellKey: key,
          periodId: period.id,
          groupId: group.id,
          items,
          matchingItems,
          aggregate: computeCellAggregate(items, period.id, group.id),
          filteredAggregate: computeCellAggregate(matchingItems, period.id, group.id),
        };
      });

      const periodItems = cells.flatMap((c) => c.items);
      const periodMatching = cells.flatMap((c) => c.matchingItems);

      return {
        period,
        cells,
        totalCount: periodItems.length,
        matchingCount: periodMatching.length,
        atRiskCount: periodItems.filter((i) => i.atRisk).length,
      };
    });

    const groupCounts = {};
    for (const group of HERITAGE_GROUPS) {
      const groupItems = enrichedRecords.filter((r) => r.groupId === group.id);
      const groupMatching = groupItems.filter((r) => matchingIds.has(r.listEntry));
      groupCounts[group.id] = {
        total: groupItems.length,
        matching: groupMatching.length,
        atRisk: groupItems.filter((r) => r.atRisk).length,
      };
    }

    return { rows, groupCounts };
  }, [enrichedRecords, matchingIds]);

  const stats = useMemo(() => {
    const matchingRecords = enrichedRecords.filter((r) => matchingIds.has(r.listEntry));
    const occupiedCells = matrix.rows.reduce(
      (sum, row) => sum + row.cells.filter((c) => c.items.length > 0).length,
      0
    );
    const avgRarity =
      matchingRecords.length > 0
        ? Math.round(
            matchingRecords.reduce((sum, r) => sum + r.rarityScore, 0) / matchingRecords.length
          )
        : 0;

    return {
      total: enrichedRecords.length,
      matching: matchingRecords.length,
      atRiskTotal: enrichedRecords.filter((r) => r.atRisk).length,
      atRiskMatching: matchingRecords.filter((r) => r.atRisk).length,
      liveTotal: enrichedRecords.filter((r) => r.isLiveNhle).length,
      liveMatching: matchingRecords.filter((r) => r.isLiveNhle).length,
      occupiedCells,
      totalCells: HERITAGE_GROUPS.length * HERITAGE_PERIODS.length,
      avgRarity,
    };
  }, [enrichedRecords, matchingIds, matrix]);

  return {
    enrichedRecords,
    matchingIds,
    hasActiveFilter,
    matrix,
    stats,
  };
}
