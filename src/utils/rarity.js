import { getDesignationMeta } from './symbols';
import { GROUP_MAP, HERITAGE_GROUPS, HERITAGE_PERIODS, PERIOD_MAP } from './taxonomy';

export const RARITY_TIERS = [
  {
    id: 'unique',
    label: 'Unique / Very Rare',
    shortLabel: 'Very Rare',
    minScore: 82,
    rangeLabel: 'R82–99',
    dotClass: 'bg-fuchsia-600 dark:bg-fuchsia-400',
    pillClass: 'bg-fuchsia-100 text-fuchsia-900 dark:bg-fuchsia-900/50 dark:text-fuchsia-200',
  },
  {
    id: 'rare',
    label: 'Rare',
    shortLabel: 'Rare',
    minScore: 65,
    rangeLabel: 'R65–81',
    dotClass: 'bg-indigo-600 dark:bg-indigo-400',
    pillClass: 'bg-indigo-100 text-indigo-900 dark:bg-indigo-900/50 dark:text-indigo-200',
  },
  {
    id: 'uncommon',
    label: 'Uncommon',
    shortLabel: 'Uncommon',
    minScore: 45,
    rangeLabel: 'R45–64',
    dotClass: 'bg-teal-600 dark:bg-teal-400',
    pillClass: 'bg-teal-100 text-teal-900 dark:bg-teal-900/50 dark:text-teal-200',
  },
  {
    id: 'common',
    label: 'Common',
    shortLabel: 'Common',
    minScore: 0,
    rangeLabel: 'R1–44',
    dotClass: 'bg-slate-500 dark:bg-slate-400',
    pillClass: 'bg-slate-200 text-slate-800 dark:bg-slate-800 dark:text-slate-200',
  },
];

export function getRarityTier(score) {
  for (const tier of RARITY_TIERS) {
    if (score >= tier.minScore) return tier;
  }
  return RARITY_TIERS[RARITY_TIERS.length - 1];
}

/**
 * Computes a deterministic 1–99 Survival & Rarity Index for each record based on:
 *   - Cell scarcity: how few surviving records share the same Group × Period intersection
 *   - Period survival factor: earlier eras naturally have higher survival scarcity
 *   - Designation eminence weight: WHS / PW / RB / GI / SM vs GII* / GII
 *   - Heritage at Risk fragility signal (+5 bonus, capped at 99)
 *
 * Also assigns an atomic-style sequential index ordered across Period -> Group -> Rarity.
 */
export function computeRarityAndAtomicNumbers(records) {
  const cellCounts = new Map();
  for (const rec of records) {
    const key = `${rec.periodId}::${rec.groupId}`;
    cellCounts.set(key, (cellCounts.get(key) || 0) + 1);
  }

  const maxCellCount = Math.max(1, ...cellCounts.values());

  const periodOrder = new Map(HERITAGE_PERIODS.map((p, i) => [p.id, i]));
  const groupOrder = new Map(HERITAGE_GROUPS.map((g, i) => [g.id, i]));

  const scored = records.map((rec) => {
    const key = `${rec.periodId}::${rec.groupId}`;
    const cellCount = cellCounts.get(key) || 1;
    const periodMeta = PERIOD_MAP[rec.periodId];
    const designationMeta = getDesignationMeta(rec.designation);

    // 1. Structural Cell Scarcity (0..1): 1 when solitary survivor in cell, scales down logarithmically
    const scarcityNorm =
      maxCellCount <= 1
        ? 0.88
        : 1 - Math.log(cellCount) / Math.log(maxCellCount + 1.5);

    // 2. Chronological Survival Factor (0.42..1.0)
    const survivalNorm = periodMeta ? periodMeta.survivalWeight : 0.6;

    // 3. Designation Tier Weight (0.45..1.0)
    const desigNorm = designationMeta ? designationMeta.weight : 0.55;

    // Weighted composite (scaled cleanly into 18..99)
    const rawComposite =
      scarcityNorm * 0.44 + survivalNorm * 0.28 + desigNorm * 0.28;

    const riskBonus = rec.atRisk ? 4 : 0;
    const customNudge = typeof rec.rarityNudge === 'number' ? rec.rarityNudge : 0;
    const rarityScore = Math.max(
      12,
      Math.min(99, Math.round(rawComposite * 94 + riskBonus + customNudge))
    );

    const tier = getRarityTier(rarityScore);
    const groupMeta = GROUP_MAP[rec.groupId];

    return {
      ...rec,
      cellKey: key,
      cellCount,
      rarityScore,
      rarityTier: tier.id,
      rarityTierLabel: tier.label,
      groupNumber: groupMeta?.number ?? 9,
      periodNumber: periodMeta?.number ?? 9,
    };
  });

  // Sort in periodic reading order (Period 1..8, Group 1..8, highest rarity first)
  scored.sort((a, b) => {
    const pDiff = (periodOrder.get(a.periodId) ?? 99) - (periodOrder.get(b.periodId) ?? 99);
    if (pDiff !== 0) return pDiff;
    const gDiff = (groupOrder.get(a.groupId) ?? 99) - (groupOrder.get(b.groupId) ?? 99);
    if (gDiff !== 0) return gDiff;
    if (b.rarityScore !== a.rarityScore) return b.rarityScore - a.rarityScore;
    return String(a.listEntry).localeCompare(String(b.listEntry));
  });

  return scored.map((rec, idx) => ({
    ...rec,
    atomicNumber: idx + 1,
  }));
}

export function computeCellAggregate(items, periodId, groupId) {
  if (!items || items.length === 0) return null;

  // Dominant designation: pick highest designation tier weight among ties by count
  const counts = new Map();
  for (const item of items) {
    counts.set(item.designation, (counts.get(item.designation) || 0) + 1);
  }

  let dominantDesignation = items[0].designation;
  let bestCount = -1;
  let bestWeight = -1;
  for (const [code, count] of counts.entries()) {
    const weight = getDesignationMeta(code).weight;
    if (count > bestCount || (count === bestCount && weight > bestWeight)) {
      dominantDesignation = code;
      bestCount = count;
      bestWeight = weight;
    }
  }

  const avgRarity = Math.round(
    items.reduce((sum, it) => sum + it.rarityScore, 0) / items.length
  );
  const maxRarity = Math.max(...items.map((it) => it.rarityScore));
  const atRiskCount = items.filter((it) => it.atRisk).length;
  const atRiskPct = Math.round((atRiskCount / items.length) * 100);
  const hasHighRisk = items.some((it) => it.atRisk && it.riskPriority === 'high');
  const liveCount = items.filter((it) => it.isLiveNhle).length;

  const periodMeta = PERIOD_MAP[periodId];
  const groupMeta = GROUP_MAP[groupId];

  return {
    cellKey: `${periodId}::${groupId}`,
    periodId,
    groupId,
    periodNumber: periodMeta?.number ?? 0,
    groupNumber: groupMeta?.number ?? 0,
    cellIndex: `${periodMeta?.code ?? 'P'}.${groupMeta?.roman ?? 'I'}`,
    count: items.length,
    dominantDesignation,
    rarityScore: avgRarity,
    maxRarity,
    rarityTier: getRarityTier(avgRarity).id,
    atRiskCount,
    atRiskPct,
    atRisk: atRiskCount > 0,
    riskPriority: hasHighRisk ? 'high' : atRiskCount > 0 ? 'medium' : 'none',
    liveCount,
    isLiveNhle: liveCount > 0,
    items,
  };
}
