export const HERITAGE_GROUPS = [
  {
    id: 'earthworks',
    number: 1,
    roman: 'I',
    name: 'Archaeological Earthworks',
    shortName: 'Earthworks',
    examples: 'Barrows, hillforts, henges, lynchets',
    hex: '#059669',
    darkHex: '#34d399',
    bgClass: 'bg-gradient-to-br from-emerald-50/95 via-white/90 to-teal-50/75 dark:from-emerald-950/60 dark:via-slate-900/85 dark:to-teal-950/45',
    borderClass: 'border-emerald-300/85 dark:border-emerald-700/70',
    accentBarClass: 'bg-gradient-to-b from-emerald-500 to-teal-600 dark:from-emerald-400 dark:to-teal-500',
    accentTopClass: 'bg-gradient-to-r from-emerald-500 to-teal-500',
    textClass: 'text-emerald-900 dark:text-emerald-300',
    headerPillClass: 'bg-emerald-100/95 text-emerald-900 dark:bg-emerald-900/65 dark:text-emerald-200',
    keywords: [
      'barrow', 'long barrow', 'round barrow', 'chambered tomb', 'hillfort', 'henge',
      'stone circle', 'cursus', 'causewayed', 'lynchet', 'tumulus', 'earthwork', 'cairn',
      'dyke', 'ditch', 'settlement', 'roman town', 'oppidum', 'mound', 'cromlech', 'dolmen',
      'quoit', 'field system', 'enclosure', 'prehistoric', 'standing stone', 'megalith',
      'amphitheatre', 'forum', 'mithraeum', 'deserted medieval village',
    ],
  },
  {
    id: 'fortifications',
    number: 2,
    roman: 'II',
    name: 'Fortifications & Castles',
    shortName: 'Fortifications',
    examples: 'Castles, town walls, coastal forts, Martello towers',
    hex: '#4338ca',
    darkHex: '#818cf8',
    bgClass: 'bg-gradient-to-br from-indigo-50/95 via-white/90 to-blue-50/75 dark:from-indigo-950/65 dark:via-slate-900/85 dark:to-slate-900/75',
    borderClass: 'border-indigo-300/85 dark:border-indigo-700/70',
    accentBarClass: 'bg-gradient-to-b from-indigo-600 to-violet-600 dark:from-indigo-400 dark:to-violet-400',
    accentTopClass: 'bg-gradient-to-r from-indigo-600 to-violet-500',
    textClass: 'text-indigo-900 dark:text-indigo-300',
    headerPillClass: 'bg-indigo-100/95 text-indigo-900 dark:bg-indigo-900/65 dark:text-indigo-200',
    keywords: [
      'castle', 'fort', 'fortress', 'town wall', 'city wall', 'hadrian', 'martello',
      'bastion', 'blockhouse', 'battery', 'keep', 'motte', 'bailey', 'citadel', 'garrison',
      'pillbox', 'bunker', 'radar', 'cold war', 'armoury', 'rampart', 'pele tower',
      'tower of london', 'gatehouse', 'barrack', 'defence', 'defense', 'orford ness',
    ],
  },
  {
    id: 'ecclesiastical',
    number: 3,
    roman: 'III',
    name: 'Monastic & Ecclesiastical',
    shortName: 'Ecclesiastical',
    examples: 'Abbeys, priories, parish churches, chapels',
    hex: '#7e22ce',
    darkHex: '#c084fc',
    bgClass: 'bg-gradient-to-br from-purple-50/95 via-white/90 to-fuchsia-50/70 dark:from-purple-950/60 dark:via-slate-900/85 dark:to-fuchsia-950/45',
    borderClass: 'border-purple-300/85 dark:border-purple-700/70',
    accentBarClass: 'bg-gradient-to-b from-purple-600 to-fuchsia-600 dark:from-purple-400 dark:to-fuchsia-400',
    accentTopClass: 'bg-gradient-to-r from-purple-600 to-fuchsia-500',
    textClass: 'text-purple-950 dark:text-purple-300',
    headerPillClass: 'bg-purple-100/95 text-purple-900 dark:bg-purple-900/65 dark:text-purple-200',
    keywords: [
      'abbey', 'priory', 'cathedral', 'church', 'chapel', 'minster', 'monastery',
      'friary', 'nunnery', 'synagogue', 'mosque', 'shrine',
      'cloister', 'chapter house', 'baptistery', 'oratory', 'chantry', 'preceptory',
    ],
  },
  {
    id: 'domestic',
    number: 4,
    roman: 'IV',
    name: 'Domestic & Country Houses',
    shortName: 'Domestic',
    examples: 'Manors, timber-framed halls, terraces, almshouses',
    hex: '#be123c',
    darkHex: '#fb7185',
    bgClass: 'bg-gradient-to-br from-rose-50/95 via-white/90 to-orange-50/65 dark:from-rose-950/55 dark:via-slate-900/85 dark:to-orange-950/35',
    borderClass: 'border-rose-300/85 dark:border-rose-700/70',
    accentBarClass: 'bg-gradient-to-b from-rose-600 to-pink-500 dark:from-rose-400 dark:to-pink-400',
    accentTopClass: 'bg-gradient-to-r from-rose-600 to-orange-500',
    textClass: 'text-rose-950 dark:text-rose-300',
    headerPillClass: 'bg-rose-100/95 text-rose-900 dark:bg-rose-900/65 dark:text-rose-200',
    keywords: [
      'house', 'hall', 'manor', 'palace', 'cottage', 'terrace', 'crescent', 'almshouse',
      'farmhouse', 'rectory', 'vicarage', 'mansion', 'villa', 'lodge', 'estate', 'flats',
      'apartments', 'housing', 'court', 'grange', 'barn', 'longhouse', 'townhouse',
    ],
  },
  {
    id: 'industrial',
    number: 5,
    roman: 'V',
    name: 'Industrial & Maritime',
    shortName: 'Industrial',
    examples: 'Mills, foundries, dockyards, lighthouses, kilns',
    hex: '#c2410c',
    darkHex: '#fb923c',
    bgClass: 'bg-gradient-to-br from-amber-50/95 via-white/90 to-orange-50/80 dark:from-amber-950/55 dark:via-slate-900/85 dark:to-orange-950/40',
    borderClass: 'border-amber-300/90 dark:border-amber-700/70',
    accentBarClass: 'bg-gradient-to-b from-orange-600 to-amber-500 dark:from-orange-400 dark:to-amber-400',
    accentTopClass: 'bg-gradient-to-r from-orange-600 to-amber-500',
    textClass: 'text-orange-950 dark:text-amber-300',
    headerPillClass: 'bg-amber-100/95 text-amber-950 dark:bg-amber-900/65 dark:text-amber-200',
    keywords: [
      'mill', 'foundry', 'dockyard', 'lighthouse', 'pharos', 'kiln', 'mine', 'quarry',
      'furnace', 'smelt', 'colliery', 'warehouse', 'factory', 'brewery', 'maltings',
      'pumping station', 'waterworks', 'gasworks', 'engine house', 'tin', 'flint mine',
      'power station', 'observatory', 'telescope', 'pottery', 'shipyard', 'harbour',
    ],
  },
  {
    id: 'transport',
    number: 6,
    roman: 'VI',
    name: 'Transport & Bridges',
    shortName: 'Transport',
    examples: 'Bridges, viaducts, railway stations, canal locks',
    hex: '#0284c7',
    darkHex: '#38bdf8',
    bgClass: 'bg-gradient-to-br from-sky-50/95 via-white/90 to-cyan-50/75 dark:from-sky-950/60 dark:via-slate-900/85 dark:to-cyan-950/45',
    borderClass: 'border-sky-300/85 dark:border-sky-700/70',
    accentBarClass: 'bg-gradient-to-b from-sky-500 to-cyan-600 dark:from-sky-400 dark:to-cyan-400',
    accentTopClass: 'bg-gradient-to-r from-sky-500 to-cyan-500',
    textClass: 'text-sky-950 dark:text-sky-300',
    headerPillClass: 'bg-sky-100/95 text-sky-900 dark:bg-sky-900/65 dark:text-sky-200',
    keywords: [
      'bridge', 'viaduct', 'railway', 'station', 'canal', 'lock', 'aqueduct', 'tunnel',
      'road', 'trackway', 'causeway', 'pier', 'transporter', 'roundhouse', 'signal box',
      'tramway', 'milestone', 'ferry', 'wharf', 'airport', 'hangar', 'motorway',
    ],
  },
  {
    id: 'civic',
    number: 7,
    roman: 'VII',
    name: 'Civic & Post-War Modernism',
    shortName: 'Civic & Modern',
    examples: 'Town halls, schools, libraries, Brutalist/civic landmarks',
    hex: '#1d4ed8',
    darkHex: '#60a5fa',
    bgClass: 'bg-gradient-to-br from-blue-50/95 via-white/90 to-indigo-50/70 dark:from-blue-950/60 dark:via-slate-900/85 dark:to-indigo-950/45',
    borderClass: 'border-blue-300/85 dark:border-blue-700/70',
    accentBarClass: 'bg-gradient-to-b from-blue-600 to-sky-500 dark:from-blue-400 dark:to-sky-400',
    accentTopClass: 'bg-gradient-to-r from-blue-600 to-sky-500',
    textClass: 'text-blue-950 dark:text-blue-300',
    headerPillClass: 'bg-blue-100/95 text-blue-900 dark:bg-blue-900/65 dark:text-blue-200',
    keywords: [
      'town hall', 'guildhall', 'school', 'college', 'university', 'library', 'museum',
      'theatre', 'theater', 'concert hall', 'hospital', 'market hall', 'exchange',
      'courthouse', 'civic', 'assembly', 'brutalist', 'barbican', 'festival hall',
      'pavilion', 'memorial', 'cenotaph', 'gallery', 'cinema', 'lido', 'baths',
    ],
  },
  {
    id: 'landscapes',
    number: 8,
    roman: 'VIII',
    name: 'Designed Landscapes & Battlefields',
    shortName: 'Landscapes',
    examples: 'Parks, gardens, battlefields, protected wrecks',
    hex: '#0f766e',
    darkHex: '#2dd4bf',
    bgClass: 'bg-gradient-to-br from-teal-50/95 via-white/90 to-emerald-50/70 dark:from-teal-950/60 dark:via-slate-900/85 dark:to-emerald-950/45',
    borderClass: 'border-teal-300/85 dark:border-teal-700/70',
    accentBarClass: 'bg-gradient-to-b from-teal-600 to-emerald-500 dark:from-teal-400 dark:to-emerald-400',
    accentTopClass: 'bg-gradient-to-r from-teal-600 to-emerald-500',
    textClass: 'text-teal-950 dark:text-teal-300',
    headerPillClass: 'bg-teal-100/95 text-teal-900 dark:bg-teal-900/65 dark:text-teal-200',
    keywords: [
      'park', 'garden', 'battlefield', 'battle of', 'wreck', 'cemetery', 'arboretum',
      'landscape', 'botanic', 'pleasure ground', 'folly', 'avenue', 'deer park',
      'mary rose', 'submarine', 'shipwreck', 'bosworth', 'hastings', 'naseby', 'marston moor',
    ],
  },
];

export const HERITAGE_PERIODS = [
  {
    id: 'prehistory',
    number: 1,
    code: 'P1',
    name: 'Prehistory',
    span: 'c. 4000 BC–43 AD',
    subtitle: 'Neolithic, Bronze & Iron Age',
    survivalWeight: 1.0,
    accentHex: '#059669',
    keywords: [
      'prehistoric', 'neolithic', 'bronze age', 'iron age', 'mesolithic', 'palaeolithic',
      'stone circle', 'henge', 'barrow', 'hillfort', 'cursus', 'flint mine', 'megalith',
      'bc', 'bce', 'trackway', 'sweet track', 'grimes graves', 'stonehenge', 'avebury',
    ],
  },
  {
    id: 'roman',
    number: 2,
    code: 'P2',
    name: 'Roman Britain',
    span: 'c. 43–410 AD',
    subtitle: 'Romano-British Empire',
    survivalWeight: 0.92,
    accentHex: '#be123c',
    keywords: [
      'roman', 'romano-british', 'hadrian', 'pharos', 'amphitheatre', 'mithraeum',
      'legionary', 'castra', 'villa', 'aquae sulis', 'verulamium', 'vindolanda', 'fishbourne',
      'fosse way', 'watling street', '1st century', '2nd century', '3rd century', '4th century',
    ],
  },
  {
    id: 'early-medieval',
    number: 3,
    code: 'P3',
    name: 'Early Medieval',
    span: '410–1066',
    subtitle: 'Anglo-Saxon & Viking',
    survivalWeight: 0.85,
    accentHex: '#b45309',
    keywords: [
      'anglo-saxon', 'saxon', 'viking', 'early medieval', 'dark age', 'offa', 'sutton hoo',
      'mercia', 'wessex', 'northumbria', 'hastings', '1066', 'stamford bridge', 'greensted',
      'brixworth', 'jarrow', 'monkwearmouth', 'lindisfarne', '6th century', '7th century',
      '8th century', '9th century', '10th century', 'burh',
    ],
  },
  {
    id: 'high-late-medieval',
    number: 4,
    code: 'P4',
    name: 'High & Late Medieval',
    span: '1066–1500',
    subtitle: 'Norman to Late Gothic',
    survivalWeight: 0.74,
    accentHex: '#7e22ce',
    keywords: [
      'norman', 'medieval', 'plantagenet', 'gothic', 'perpendicular', 'cistercian',
      'benedictine', 'motte', 'bailey', '11th century', '12th century', '13th century',
      '14th century', '15th century', 'fountains', 'durham', 'tower of london', 'bosworth',
      'agincourt', 'wars of the roses', 'chantry', 'guildhall', 'tithe barn',
    ],
  },
  {
    id: 'tudor-stuart',
    number: 5,
    code: 'P5',
    name: 'Tudor & Stuart',
    span: '1500–1714',
    subtitle: 'Renaissance & Baroque',
    survivalWeight: 0.64,
    accentHex: '#c2410c',
    keywords: [
      'tudor', 'elizabethan', 'jacobean', 'stuart', 'carolean', 'baroque', 'restoration',
      'civil war', 'henrician', '16th century', '17th century', '150', '151', '152', '153',
      '154', '155', '156', '157', '158', '159', '160', '161', '162', '163', '164', '165',
      '166', '167', '168', '169', '170', 'hardwick', 'hampton court', 'mary rose', 'naseby',
      'st paul', 'blenheim', 'wren', 'inigo jones',
    ],
  },
  {
    id: 'georgian-regency',
    number: 6,
    code: 'P6',
    name: 'Georgian & Regency',
    span: '1714–1837',
    subtitle: 'Palladian & Neoclassical',
    survivalWeight: 0.52,
    accentHex: '#0284c7',
    keywords: [
      'georgian', 'regency', 'palladian', 'neoclassical', 'napoleonic', 'martello',
      '18th century', 'early 19th', '171', '172', '173', '174', '175', '176', '177', '178',
      '179', '180', '181', '182', '183', 'iron bridge', 'royal crescent', 'stowe', 'kew',
      'soane', 'nash', 'adam', 'canal', 'cromford', 'derwent',
    ],
  },
  {
    id: 'victorian-edwardian',
    number: 7,
    code: 'P7',
    name: 'Victorian & Edwardian',
    span: '1837–1914',
    subtitle: 'Industrial & Gothic Revival',
    survivalWeight: 0.42,
    accentHex: '#4338ca',
    keywords: [
      'victorian', 'edwardian', 'gothic revival', 'arts and crafts', 'palmerston',
      'mid 19th', 'late 19th', '184', '185', '186', '187', '188', '189', '190', '1910',
      '1911', '1912', '1913', 'brunel', 'st pancras', 'clifton', 'saltaire', 'crossness',
      'cragside', 'manchester town hall', 'tower bridge', 'crystal palace', 'albert dock',
    ],
  },
  {
    id: 'modern-postwar',
    number: 8,
    code: 'P8',
    name: 'Modern & Post-War',
    span: '1914–Late 20th C',
    subtitle: 'Interwar, Brutalist & Cold War',
    survivalWeight: 0.48,
    accentHex: '#0f766e',
    keywords: [
      'modern', 'modernist', 'art deco', 'interwar', 'post-war', 'postwar', 'brutalist',
      'cold war', 'second world war', 'wwii', 'ww2', 'ww1', 'first world war', '20th century',
      '192', '193', '194', '195', '196', '197', '198', '199', 'barbican', 'national theatre',
      'royal festival hall', 'coventry cathedral', 'jodrell bank', 'battersea', 'de la warr',
      'orford ness', 'trellick', 'park hill', 'cenotaph',
    ],
  },
];

export const CURATED_TRAILS = [
  {
    id: 'all',
    label: 'All Heritage',
    description: 'Full periodic matrix',
    filter: null,
  },
  {
    id: 'unesco',
    label: 'UNESCO Jewels',
    description: 'World Heritage Sites inscribed in England',
    filter: (rec) => rec.designation === 'WHS',
  },
  {
    id: 'at-risk',
    label: 'At Risk Watchlist',
    description: 'Vulnerable monuments & endangered landscapes',
    filter: (rec) => rec.atRisk,
  },
  {
    id: 'ancient-britain',
    label: 'Ancient Britain',
    description: 'Prehistoric, Roman & Anglo-Saxon survivors',
    filter: (rec) => ['prehistory', 'roman', 'early-medieval'].includes(rec.periodId),
  },
  {
    id: 'modernist-coldwar',
    label: 'Brutalist & Cold War',
    description: '20th-century concrete, modernist & atomic heritage',
    filter: (rec) => rec.periodId === 'modern-postwar',
  },
  {
    id: 'engineering-marvels',
    label: 'Engineering & Maritime',
    description: 'Industrial, transport & protected shipwreck icons',
    filter: (rec) =>
      rec.groupId === 'industrial' ||
      rec.groupId === 'transport' ||
      rec.designation === 'PW',
  },
];

export const GROUP_MAP = Object.fromEntries(HERITAGE_GROUPS.map((g) => [g.id, g]));
export const PERIOD_MAP = Object.fromEntries(HERITAGE_PERIODS.map((p) => [p.id, p]));

export function classifyGroup(record) {
  if (record.groupId && GROUP_MAP[record.groupId]) {
    return record.groupId;
  }

  const designation = (record.designation || '').toUpperCase();
  if (designation === 'RPG' || designation === 'RB' || designation === 'PW') {
    return 'landscapes';
  }

  const haystack = [
    record.name,
    record.summary,
    record.description,
    record.typology,
    record.category,
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();

  let bestId = 'domestic';
  let bestScore = 0;

  for (const group of HERITAGE_GROUPS) {
    let score = 0;
    for (const kw of group.keywords) {
      if (haystack.includes(kw)) {
        score += kw.includes(' ') ? 2.5 : 1.2;
      }
    }
    if (score > bestScore) {
      bestScore = score;
      bestId = group.id;
    }
  }

  if (bestScore === 0 && designation === 'SM') {
    return 'earthworks';
  }
  return bestId;
}

export function classifyPeriod(record) {
  if (record.periodId && PERIOD_MAP[record.periodId]) {
    return record.periodId;
  }

  const haystack = [
    record.periodLabel,
    record.dateRange,
    record.name,
    record.summary,
    record.description,
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();

  const yearMatch = haystack.match(/\b(1[0-9]{3})\b/);
  if (yearMatch) {
    const year = parseInt(yearMatch[1], 10);
    if (year < 1066) return 'early-medieval';
    if (year < 1500) return 'high-late-medieval';
    if (year < 1714) return 'tudor-stuart';
    if (year < 1837) return 'georgian-regency';
    if (year < 1914) return 'victorian-edwardian';
    return 'modern-postwar';
  }

  let bestId = 'high-late-medieval';
  let bestScore = 0;

  for (const period of HERITAGE_PERIODS) {
    let score = 0;
    for (const kw of period.keywords) {
      if (haystack.includes(kw)) {
        score += kw.includes(' ') ? 2.4 : 1.1;
      }
    }
    if (score > bestScore) {
      bestScore = score;
      bestId = period.id;
    }
  }

  if (bestScore === 0) {
    if (record.designation === 'SM') return 'prehistory';
    if (record.designation === 'GII') return 'georgian-regency';
  }

  return bestId;
}
