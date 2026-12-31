export const DESIGNATION_SYMBOLS = [
  {
    code: 'GI',
    label: 'Grade I Listed Building',
    shortLabel: 'Grade I',
    description: 'Buildings of exceptional architectural or historic interest (top ~2.5% of listed buildings).',
    weight: 0.92,
    hex: '#4f46e5',
    darkHex: '#818cf8',
    bgClass: 'bg-indigo-50/90 dark:bg-indigo-950/55',
    borderClass: 'border-indigo-300 dark:border-indigo-700/80',
    accentBarClass: 'bg-indigo-600 dark:bg-indigo-400',
    textClass: 'text-indigo-900 dark:text-indigo-200',
    badgeClass: 'bg-indigo-100 text-indigo-800 dark:bg-indigo-900/70 dark:text-indigo-200',
  },
  {
    code: 'GII*',
    label: 'Grade II* Listed Building',
    shortLabel: 'Grade II*',
    description: 'Particularly important buildings of more than special interest (~5.8% of listed buildings).',
    weight: 0.76,
    hex: '#2563eb',
    darkHex: '#60a5fa',
    bgClass: 'bg-blue-50/90 dark:bg-blue-950/55',
    borderClass: 'border-blue-300 dark:border-blue-700/80',
    accentBarClass: 'bg-blue-600 dark:bg-blue-400',
    textClass: 'text-blue-900 dark:text-blue-200',
    badgeClass: 'bg-blue-100 text-blue-800 dark:bg-blue-900/70 dark:text-blue-200',
  },
  {
    code: 'GII',
    label: 'Grade II Listed Building',
    shortLabel: 'Grade II',
    description: 'Buildings of special interest warranting every effort to preserve them (~91.7% of listed buildings).',
    weight: 0.45,
    hex: '#0284c7',
    darkHex: '#38bdf8',
    bgClass: 'bg-sky-50/90 dark:bg-sky-950/50',
    borderClass: 'border-sky-300 dark:border-sky-700/75',
    accentBarClass: 'bg-sky-600 dark:bg-sky-400',
    textClass: 'text-sky-900 dark:text-sky-200',
    badgeClass: 'bg-sky-100 text-sky-800 dark:bg-sky-900/70 dark:text-sky-200',
  },
  {
    code: 'SM',
    label: 'Scheduled Monument',
    shortLabel: 'Scheduled',
    description: 'Nationally important archaeological sites and historic monuments protected under the 1979 Act.',
    weight: 0.86,
    hex: '#059669',
    darkHex: '#34d399',
    bgClass: 'bg-emerald-50/90 dark:bg-emerald-950/50',
    borderClass: 'border-emerald-300 dark:border-emerald-700/75',
    accentBarClass: 'bg-emerald-600 dark:bg-emerald-400',
    textClass: 'text-emerald-900 dark:text-emerald-200',
    badgeClass: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/70 dark:text-emerald-200',
  },
  {
    code: 'RPG',
    label: 'Registered Park & Garden',
    shortLabel: 'Park & Garden',
    description: 'Historic designed landscapes, parks, gardens, and cemeteries of special historic interest.',
    weight: 0.72,
    hex: '#0d9488',
    darkHex: '#2dd4bf',
    bgClass: 'bg-teal-50/90 dark:bg-teal-950/50',
    borderClass: 'border-teal-300 dark:border-teal-700/75',
    accentBarClass: 'bg-teal-600 dark:bg-teal-400',
    textClass: 'text-teal-900 dark:text-teal-200',
    badgeClass: 'bg-teal-100 text-teal-800 dark:bg-teal-900/70 dark:text-teal-200',
  },
  {
    code: 'RB',
    label: 'Registered Battlefield',
    shortLabel: 'Battlefield',
    description: 'Historic English battlefields of national significance recorded on the Register of Historic Battlefields.',
    weight: 0.94,
    hex: '#b45309',
    darkHex: '#fbbf24',
    bgClass: 'bg-amber-50/90 dark:bg-amber-950/50',
    borderClass: 'border-amber-300 dark:border-amber-700/75',
    accentBarClass: 'bg-amber-600 dark:bg-amber-400',
    textClass: 'text-amber-950 dark:text-amber-200',
    badgeClass: 'bg-amber-100 text-amber-900 dark:bg-amber-900/70 dark:text-amber-200',
  },
  {
    code: 'PW',
    label: 'Protected Wreck',
    shortLabel: 'Wreck',
    description: 'Designated historic wreck sites protected under the Protection of Wrecks Act 1973.',
    weight: 0.97,
    hex: '#0891b2',
    darkHex: '#22d3ee',
    bgClass: 'bg-cyan-50/90 dark:bg-cyan-950/50',
    borderClass: 'border-cyan-300 dark:border-cyan-700/75',
    accentBarClass: 'bg-cyan-600 dark:bg-cyan-400',
    textClass: 'text-cyan-950 dark:text-cyan-200',
    badgeClass: 'bg-cyan-100 text-cyan-900 dark:bg-cyan-900/70 dark:text-cyan-200',
  },
  {
    code: 'WHS',
    label: 'World Heritage Site',
    shortLabel: 'World Heritage',
    description: 'UNESCO World Heritage Sites inscribed for Outstanding Universal Value to humanity.',
    weight: 1.0,
    hex: '#7c3aed',
    darkHex: '#a78bfa',
    bgClass: 'bg-violet-50/90 dark:bg-violet-950/55',
    borderClass: 'border-violet-300 dark:border-violet-700/80',
    accentBarClass: 'bg-violet-600 dark:bg-violet-400',
    textClass: 'text-violet-950 dark:text-violet-200',
    badgeClass: 'bg-violet-100 text-violet-900 dark:bg-violet-900/70 dark:text-violet-200',
  },
];

export const DESIGNATION_MAP = Object.fromEntries(
  DESIGNATION_SYMBOLS.map((item) => [item.code, item])
);

export const DESIGNATION_ORDER = DESIGNATION_SYMBOLS.map((s) => s.code);

export function normalizeDesignation(rawType = '', rawGrade = '') {
  const combined = `${rawType || ''} ${rawGrade || ''}`.trim().toUpperCase();
  const gradeClean = String(rawGrade || '').trim().toUpperCase();

  if (combined === 'WHS' || combined.includes('WORLD HERITAGE')) return 'WHS';
  if (combined === 'PW' || combined.includes('WRECK')) return 'PW';
  if (combined === 'RB' || combined.includes('BATTLEFIELD')) return 'RB';
  if (combined === 'RPG' || combined.includes('PARK') || combined.includes('GARDEN')) return 'RPG';
  if (combined === 'SM' || combined.includes('SCHEDULED') || combined.includes('MONUMENT')) return 'SM';

  if (
    gradeClean === 'II*' ||
    gradeClean === '2*' ||
    combined === 'GII*' ||
    /\bII\*/.test(combined) ||
    combined.includes('GRADE II*') ||
    combined.includes('GRADE 2*')
  ) {
    return 'GII*';
  }
  if (
    gradeClean === 'I' ||
    gradeClean === '1' ||
    combined === 'GI' ||
    /\bGRADE\s*I\b/.test(combined) ||
    combined === 'I' ||
    /\bGRADE\s*1\b/.test(combined)
  ) {
    return 'GI';
  }
  if (
    gradeClean === 'II' ||
    gradeClean === '2' ||
    combined === 'GII' ||
    /\bII\b/.test(combined) ||
    combined.includes('GRADE II') ||
    combined.includes('GRADE 2')
  ) {
    return 'GII';
  }
  if (combined.includes('LISTED')) return 'GII';
  return 'SM';
}

export function getDesignationMeta(code) {
  return DESIGNATION_MAP[code] || DESIGNATION_MAP.GII;
}
