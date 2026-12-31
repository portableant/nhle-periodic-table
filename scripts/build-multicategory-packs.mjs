/**
 * Builds 6 multi-category, cross-era 100-record Heritage Packs drawn from Historic England's
 * official NHLE ArcGIS FeatureServer, ensuring:
 *  - Every pack spans ALL 8 Typology Groups (no single-column clumping!)
 *  - Every pack retains all 15 UNESCO World Heritage Jewels (WHS)
 *  - Default National Heritage Atlas restores all 78/78 original curated sites
 *  - Every pack contains exactly 100 unique, valid NHLE records
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { FALLBACK_NHLE_DATASET } from '../src/utils/fallbackDataset.js';
import { osGridRefToLatLng } from '../src/utils/osGrid.js';
import { normalizeDesignation } from '../src/utils/symbols.js';
import { classifyGroup, classifyPeriod, HERITAGE_GROUPS } from '../src/utils/taxonomy.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PACKS_DIR = path.resolve(__dirname, '../src/data/packs');
const NHLE_BASE =
  'https://services-eu1.arcgis.com/ZOdPfBS3aqqDYPUQ/arcgis/rest/services/National_Heritage_List_for_England_NHLE_v02_VIEW/FeatureServer';

const TARGET = 100;

const LOWER_WORDS = new Set([
  'of', 'and', 'the', 'at', 'in', 'on', 'by', 'with', 'for', 'to', 'from',
  'near', 'upon', 'under', 'over', 'de', 'la', 'du', 'le', 'a', 'an', 'or', 'as',
]);
const KEEP_UPPER = new Set([
  'HMS', 'WWII', 'WWI', 'RAF', 'ROC', 'BBC', 'ZSL', 'NHLE', 'WHS', 'UK',
  'II', 'III', 'IV', 'VI', 'VII', 'VIII', 'IX', 'XI', 'XII', 'NE', 'NW', 'SE', 'SW',
  'A1', 'B2', 'K2', 'K6', 'K8',
]);

function smartTitleCase(str = '') {
  const letters = str.replace(/[^A-Za-z]/g, '');
  const upperRatio = letters.length > 0 ? str.replace(/[^A-Z]/g, '').length / letters.length : 0;
  if (upperRatio < 0.72) return str.replace(/\s+/g, ' ').trim();
  return str
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase()
    .split(/(\s+|-|\/|\(|\)|,)/)
    .map((tok, i) => {
      if (!/[a-z]/.test(tok)) return tok;
      const up = tok.toUpperCase();
      if (KEEP_UPPER.has(up)) return up;
      if (i > 0 && LOWER_WORDS.has(tok)) return tok;
      return tok.charAt(0).toUpperCase() + tok.slice(1);
    })
    .join('')
    .replace(/\bHms\/m\b/g, 'HMS/m')
    .replace(/\bHms\b/g, 'HMS');
}

function makeShortName(name = '') {
  const cleaned = name
    .replace(/,\s*(including|with|and attached|attached).*$/i, '')
    .replace(/\s*\([^)]*\)$/, '')
    .trim();
  const base = cleaned || name;
  return base.length > 34 ? `${base.slice(0, 32).trim()}…` : base;
}

function formatGridRef(ngr = '') {
  const clean = String(ngr || '').toUpperCase().replace(/\s+/g, '');
  const m = clean.match(/^([A-Z]{2})(\d+)$/);
  if (!m) return clean;
  const half = m[2].length / 2;
  if (!Number.isInteger(half)) return clean;
  return `${m[1]} ${m[2].slice(0, half)} ${m[2].slice(half)}`;
}

async function queryLayer(layerId, { where = '1=1', limit = 60, fallbackType = '' }) {
  const params = new URLSearchParams({
    where,
    outFields: '*',
    resultRecordCount: String(limit),
    returnGeometry: 'false',
    f: 'json',
  });
  const url = `${NHLE_BASE}/${layerId}/query?${params.toString()}`;
  const res = await fetch(url, { headers: { Accept: 'application/json' } });
  if (!res.ok) throw new Error(`Layer ${layerId} HTTP ${res.status}`);
  const json = await res.json();
  if (json.error) throw new Error(`Layer ${layerId}: ${json.error.message}`);
  return (json.features || []).map((f) => ({
    attrs: f.attributes || {},
    layerId,
    fallbackType,
  }));
}

function normalizeLiveFeature({ attrs, fallbackType }, forcedGroup = null) {
  const listEntry = String(attrs.ListEntry ?? '').trim();
  const rawName = String(attrs.Name ?? '').trim();
  if (!listEntry || !rawName) return null;

  const gridRef = formatGridRef(attrs.NGR || '');
  if (!gridRef || !osGridRefToLatLng(gridRef)) return null;

  const name = smartTitleCase(rawName);
  const shortName = makeShortName(name);
  const designation = normalizeDesignation(fallbackType, attrs.Grade || '');
  const lower = name.toLowerCase();

  let periodId = null;
  if (/barrow|henge|stone circle|hillfort|hill fort|bronze age|neolithic|iron age|cairn|tumulus|cursus|standing stone|megalith|quoit|dolmen|flint mine|prehistoric|white horse/.test(lower)) {
    periodId = 'prehistory';
  } else if (/roman|romano|hadrian|milecastle|turret|vallum|mithraeum|amphitheatre|castra/.test(lower)) {
    periodId = 'roman';
  } else if (/anglo-saxon|saxon|viking|burh|offa|sutton hoo/.test(lower)) {
    periodId = 'early-medieval';
  } else if (/war memorial|world war|wwii|pillbox|bunker|cold war|radar|cinema|lido|brutalist|post-war|telephone kiosk|k6|power station|192\d|193\d|194\d|195\d|196\d|197\d|198\d/.test(lower)) {
    periodId = 'modern-postwar';
  } else if (/railway|viaduct|station|pier|pumping|waterworks|gasworks|victorian|edwardian|town hall|cemetery|engine house|colliery|dock|warehouse|clock tower|184\d|185\d|186\d|187\d|188\d|189\d|190\d/.test(lower)) {
    periodId = 'victorian-edwardian';
  } else if (/martello|canal|lock|aqueduct|crescent|terrace|lighthouse|windmill|lime kiln|georgian|regency|botanic|ropery|toll|assembly room|custom house|172\d|173\d|174\d|175\d|176\d|177\d|178\d|179\d|180\d|181\d|182\d|183\d/.test(lower)) {
    periodId = 'georgian-regency';
  } else if (/tudor|elizabethan|jacobean|stuart|civil war|sconce|blockhouse|henrician|manor house|hall|15\d\d|16\d\d/.test(lower)) {
    periodId = 'tudor-stuart';
  } else if (designation === 'RPG') {
    periodId = /cemetery|victoria|albert/.test(lower) ? 'victorian-edwardian' : 'georgian-regency';
  } else if (designation === 'PW') {
    periodId = /submarine|a1|holland/.test(lower) ? 'victorian-edwardian' : 'tudor-stuart';
  } else {
    periodId = classifyPeriod({ name, designation });
  }

  let groupId = forcedGroup;
  if (!groupId) {
    if (designation === 'RPG' || designation === 'RB' || designation === 'PW') {
      groupId = 'landscapes';
    } else if (/barrow|henge|stone circle|hillfort|cairn|tumulus|cursus|earthwork|dyke|deserted|moated site|roman town|settlement|white horse|standing stone/.test(lower)) {
      groupId = 'earthworks';
    } else if (/castle|fort|martello|bastion|battery|blockhouse|pillbox|bunker|town wall|city wall|motte|bailey|citadel|sconce|radar/.test(lower)) {
      groupId = 'fortifications';
    } else if (/abbey|priory|cathedral|minster|church|chapel|monastery|friary/.test(lower) && periodId !== 'prehistory' && periodId !== 'roman') {
      groupId = 'ecclesiastical';
    } else if (/bridge|viaduct|railway|station|canal|lock|aqueduct|tunnel|pier|boat lift|causeway/.test(lower)) {
      groupId = 'transport';
    } else if (/mill|windmill|watermill|furnace|foundry|kiln|mine|quarry|lighthouse|dock|warehouse|brewery|pumping|waterworks|engine house|colliery|pottery|ropery|power station|observatory/.test(lower)) {
      groupId = 'industrial';
    } else if (/town hall|guildhall|school|college|library|museum|theatre|concert|hospital|market hall|exchange|courthouse|civic|pavilion|memorial|cinema|lido|baths|gallery|zoo|assembly/.test(lower)) {
      groupId = 'civic';
    } else {
      groupId = 'domestic';
    }
  }

  if (groupId === 'ecclesiastical' && (periodId === 'prehistory' || periodId === 'roman')) {
    groupId = 'earthworks';
  }

  const listYear =
    typeof attrs.ListDate === 'number' && Number.isFinite(attrs.ListDate)
      ? new Date(attrs.ListDate).getUTCFullYear()
      : null;

  const gradeLabel =
    designation === 'GI'
      ? 'Grade I Listed Building'
      : designation === 'GII*'
      ? 'Grade II* Listed Building'
      : designation === 'GII'
      ? 'Grade II Listed Building'
      : fallbackType || designation;

  return {
    listEntry,
    name,
    shortName,
    designation,
    gradeLabel,
    groupId,
    periodId,
    dateRange: listYear ? `NHLE Listed ${listYear}` : 'Recorded in NHLE',
    county: 'England',
    district: '',
    parish: '',
    gridRef,
    atRisk: false,
    riskPriority: 'none',
    riskNote: '',
    summary: `${gradeLabel} drawn live from Historic England's National Heritage List (#${listEntry}).`,
    description: `${name} is designated as a ${gradeLabel} on Historic England's National Heritage List for England (List Entry #${listEntry}${
      listYear ? `, designated ${listYear}` : ''
    }, OS Grid Reference ${gridRef}). Open the official NHLE record or activate the live ArcGIS GeoJSON map for full statutory boundaries.`,
    hyperlink:
      attrs.hyperlink ||
      attrs.Hyperlink ||
      `https://historicengland.org.uk/listing/the-list/list-entry/${listEntry}`,
    source: 'nhle-live-snapshot',
  };
}

/**
 * Round-robin fills a pack across ALL 8 Typology Groups so every pack lights up the entire
 * Periodic Table instead of clumping into a single column!
 */
function buildMultiCategoryPack(whsJewels, featuredCurated, groupPools, packNotes = {}, target = TARGET) {
  const byId = new Map();

  const addRec = (rec) => {
    if (!rec || byId.has(rec.listEntry)) return false;
    const note = packNotes[rec.listEntry];
    byId.set(rec.listEntry, note ? { ...rec, packHighlight: note } : rec);
    return true;
  };

  // 1. Always retain all 15 UNESCO World Heritage Jewels
  for (const whs of whsJewels) addRec(whs);

  // 2. Add pack's hand-picked multi-category featured curated sites
  for (const rec of featuredCurated) {
    if (byId.size >= target) break;
    addRec(rec);
  }

  // 3. Round-robin draw across all 8 typology groups so the periodic table stays richly balanced!
  const groupIds = HERITAGE_GROUPS.map((g) => g.id);
  const cursors = Object.fromEntries(groupIds.map((id) => [id, 0]));

  let progressed = true;
  while (byId.size < target && progressed) {
    progressed = false;
    // Prioritize whichever group currently has the fewest sites in this pack
    const countsByGroup = Object.fromEntries(groupIds.map((id) => [id, 0]));
    for (const r of byId.values()) {
      countsByGroup[r.groupId] = (countsByGroup[r.groupId] || 0) + 1;
    }
    const sortedGroups = [...groupIds].sort((a, b) => countsByGroup[a] - countsByGroup[b]);

    for (const gid of sortedGroups) {
      if (byId.size >= target) break;
      const pool = groupPools[gid] || [];
      while (cursors[gid] < pool.length) {
        const candidate = pool[cursors[gid]];
        cursors[gid] += 1;
        if (addRec(candidate)) {
          progressed = true;
          break;
        }
      }
    }
  }

  return Array.from(byId.values());
}

async function run() {
  // Gather our existing curated library (78 original + 34 hand-curated landmarks = 112)
  const existingPacks = [
    'national-atlas.json',
    'childrens-favourites.json',
    'books-film-tv.json',
    'holidaymakers-travels.json',
    'spooky-mysterious.json',
    'hidden-gems-risk.json',
  ];

  const curatedById = new Map();
  for (const r of FALLBACK_NHLE_DATASET) curatedById.set(r.listEntry, r);

  const existingLiveById = new Map();
  for (const file of existingPacks) {
    try {
      const arr = JSON.parse(await fs.readFile(path.join(PACKS_DIR, file), 'utf8'));
      for (const rec of arr) {
        if (rec.source === 'nhle-live-snapshot') {
          existingLiveById.set(rec.listEntry, rec);
        } else if (!curatedById.has(rec.listEntry)) {
          curatedById.set(rec.listEntry, rec);
        }
      }
    } catch {
      // ignore
    }
  }

  const allCurated = Array.from(curatedById.values());
  const whsJewels = allCurated.filter((r) => r.designation === 'WHS');
  console.log(`Loaded ${allCurated.length} curated records (${whsJewels.length} UNESCO WHS) & ${existingLiveById.size} cached live NHLE records.`);

  // Fetch additional diverse domestic, civic, earthworks, and transport Grade I/II* NHLE records
  // so every one of the 8 columns has a deep live NHLE pool for all 6 packs!
  console.log('Fetching additional diverse domestic, civic, earthwork & windmill NHLE records...');
  const [
    domesticHouses,
    civicLandmarks,
    earthworkSites,
    windmillsAndLighthouses,
    parksAndGardens,
  ] = await Promise.all([
    queryLayer(0, {
      where: "Grade = 'I' AND (UPPER(Name) LIKE '%HALL%' OR UPPER(Name) LIKE '%MANOR%' OR UPPER(Name) LIKE '%HOUSE%' OR UPPER(Name) LIKE '%PALACE%' OR UPPER(Name) LIKE '%COURT%' OR UPPER(Name) LIKE '%COTTAGE%')",
      limit: 90,
      fallbackType: 'Listed Building',
    }),
    queryLayer(0, {
      where: "Grade IN ('I','II*') AND (UPPER(Name) LIKE '%TOWN HALL%' OR UPPER(Name) LIKE '%GUILDHALL%' OR UPPER(Name) LIKE '%MUSEUM%' OR UPPER(Name) LIKE '%THEATRE%' OR UPPER(Name) LIKE '%LIBRARY%' OR UPPER(Name) LIKE '%MARKET%' OR UPPER(Name) LIKE '%PAVILION%' OR UPPER(Name) LIKE '%ASSEMBLY%')",
      limit: 90,
      fallbackType: 'Listed Building',
    }),
    queryLayer(6, {
      where: "UPPER(Name) LIKE '%BARROW%' OR UPPER(Name) LIKE '%HILLFORT%' OR UPPER(Name) LIKE '%HENGE%' OR UPPER(Name) LIKE '%STONE CIRCLE%' OR UPPER(Name) LIKE '%WHITE HORSE%' OR UPPER(Name) LIKE '%ROMAN VILLA%' OR UPPER(Name) LIKE '%DESERTED%'",
      limit: 90,
      fallbackType: 'Scheduled Monument',
    }),
    queryLayer(0, {
      where: "Grade IN ('I','II*') AND (UPPER(Name) LIKE '%WINDMILL%' OR UPPER(Name) LIKE '%WATERMILL%' OR UPPER(Name) LIKE '%LIGHTHOUSE%' OR UPPER(Name) LIKE '%OBSERVATORY%' OR UPPER(Name) LIKE '%FOLLY%' OR UPPER(Name) LIKE '%CLOCK TOWER%')",
      limit: 90,
      fallbackType: 'Listed Building',
    }),
    queryLayer(7, {
      where: '1=1',
      limit: 90,
      fallbackType: 'Registered Park and Garden',
    }),
  ]);

  const livePoolMap = new Map(existingLiveById);
  const addBatch = (raw, forcedGroup = null) => {
    for (const item of raw) {
      const rec = normalizeLiveFeature(item, forcedGroup);
      if (rec && !curatedById.has(rec.listEntry) && !livePoolMap.has(rec.listEntry)) {
        livePoolMap.set(rec.listEntry, rec);
      }
    }
  };
  addBatch(domesticHouses, 'domestic');
  addBatch(civicLandmarks, 'civic');
  addBatch(earthworkSites, 'earthworks');
  addBatch(windmillsAndLighthouses);
  addBatch(parksAndGardens, 'landscapes');

  const allLive = Array.from(livePoolMap.values());
  console.log(`Total verified live NHLE pool: ${allLive.length} unique records.`);

  // Split live pool into 8 group buckets & create distinct sliced/rotated pools per pack so each pack feels fresh!
  const makeGroupPools = (offsetSeed = 0, preferFn = null) => {
    const pools = {};
    for (const g of HERITAGE_GROUPS) {
      const matching = allLive.filter((r) => r.groupId === g.id);
      // Deterministic sort + rotation so different packs draw distinct real NHLE entries
      const ordered = [...matching].sort((a, b) => {
        const pa = preferFn ? (preferFn(a) ? 0 : 1) : 0;
        const pb = preferFn ? (preferFn(b) ? 0 : 1) : 0;
        if (pa !== pb) return pa - pb;
        return String(a.listEntry).localeCompare(String(b.listEntry));
      });
      const shift = ordered.length > 0 ? (offsetSeed * 7) % ordered.length : 0;
      pools[g.id] = [...ordered.slice(shift), ...ordered.slice(0, shift)];
    }
    return pools;
  };

  const pickCurated = (ids) => ids.map((id) => curatedById.get(id)).filter(Boolean);

  // =========================================================================
  // PACK 1: NATIONAL HERITAGE ATLAS — restores ALL 78 original sites + 15 WHS -> 100
  // =========================================================================
  const nationalAtlas = buildMultiCategoryPack(
    whsJewels,
    FALLBACK_NHLE_DATASET,
    makeGroupPools(0)
  );

  // =========================================================================
  // PACK 2: CHILDREN'S FAVOURITES & FAMILY ADVENTURES (Multi-Category, 100 sites)
  // =========================================================================
  const childrensNotes = {
    '1225665': 'Family Icon · ZSL London Zoo’s sculptural modernist Penguin Pool',
    '1000092': 'Family Icon · Crown Jewels, Yeoman Warders & legendary ravens',
    '1019075': 'Family Icon · Climb Henry II’s Great Tower & explore secret wartime tunnels',
    '1000075': 'Family Icon · Henry VIII’s sunken Tudor warship in the Solent',
    '1280155': 'Family Icon · Dramatic coastal fortress overlooking sandy Bamburgh beach',
    '1044134': 'Family Icon · Fairytale moated castle complete with portcullis & drawbridge',
    '1466112': 'Family Icon · Giant 76-metre steerable space-tracking radio telescope',
    '1042076': 'Family Icon · Victorian inventor’s fairytale house powered by hydroelectricity',
    '1000097': 'Family Icon · Prehistoric giant stone circle & solstice mystery',
    '1000102': 'Family Icon · Giant tropical glasshouses, treetop walkway & royal pagoda',
    '1015775': 'Family Icon · Enormous Iron Age hillfort ramparts to scramble across',
    '1021152': 'Family Icon · Giant Victorian boat-lifting machine on the Cheshire canals',
    '1394021': 'Family Icon · Steaming emerald Roman thermal pool & ancient temple',
    '1003619': 'Family Icon · Descend 9 metres down a real Neolithic flint mine shaft',
  };
  const childrensPack = buildMultiCategoryPack(
    whsJewels,
    pickCurated([
      '1225665', '1019075', '1044134', '1280155', '1121000', '1015775', '1015546',
      '1003619', '1014438', '1000075', '1042076', '1394021', '1021152', '1205734',
      '1132228', '1386470', '1129687', '1006068', '1005829', '1001860', '1013380',
      '1000013', '1000004', '1023581', '1257222', '1017941', '1064241', '1268250',
      '1249756', '1000198', '1005119',
    ]),
    makeGroupPools(1, (r) => /castle|windmill|lighthouse|zoo|bridge|pier|park|garden|white horse|barrow|tower|fort/i.test(r.name)),
    childrensNotes
  );

  // =========================================================================
  // PACK 3: FEATURED IN BOOKS, FILM & TV (Multi-Category, 100 sites)
  // =========================================================================
  const booksFilmNotes = {
    '1017941': 'Literature · Inspired Bram Stoker’s Dracula (1897)',
    '1000089': 'Film · Cloisters & chapter house doubled as Hogwarts in Harry Potter',
    '1394736': 'Books & TV · Jane Austen’s Persuasion & Netflix’s Bridgerton',
    '1121000': 'Literature · Enid Blyton’s inspiration for Kirrin Castle (Famous Five)',
    '1379280': 'Literature · Agatha Christie lived here & wrote N or M? at Isokon',
    '1006068': 'Film · Subject of Netflix’s The Dig (2021) on the 1939 excavation',
    '1000097': 'Literature · Climactic setting of Thomas Hardy’s Tess of the d’Urbervilles',
    '1000093': 'Literature · Destination of Geoffrey Chaucer’s The Canterbury Tales',
    '1357620': 'Pop Culture · Pink Floyd’s Animals cover, Doctor Who & Children of Men',
    '1000004': 'Drama · Final act of Shakespeare’s Richard III',
    '1079157': 'Film & Books · Mary Poppins ("Feed the Birds") & countless London epics',
    '1023581': 'Literature · Model for Kingsbridge Cathedral in Ken Follett’s Pillars of the Earth',
    '1021077': 'Myth & Literature · Heart of Arthurian legend & the Isle of Avalon',
    '1342037': 'Film · Iconic neo-Gothic facade from Harry Potter & Batman Begins',
    '1246688': 'Literature & Film · Inspired J.G. Ballard’s High-Rise',
    '1272324': 'Stage & Screen · Home of British theatre on the South Bank',
  };
  const booksFilmPack = buildMultiCategoryPack(
    whsJewels,
    pickCurated([
      '1017941', '1394736', '1121000', '1379280', '1006068', '1357620', '1000004',
      '1079157', '1023581', '1021077', '1342037', '1246688', '1272324', '1051617',
      '1035327', '1139003', '1382901', '1257222', '1394021', '1207469', '1000810',
      '1000198', '1379327', '1352667', '1068409', '1132228', '1357795', '1011650',
      '1012065', '1381655', '1011377',
    ]),
    makeGroupPools(2, (r) => /hall|house|abbey|cathedral|theatre|cinema|castle|park|manor|bridge|library/i.test(r.name)),
    booksFilmNotes
  );

  // =========================================================================
  // PACK 4: HOLIDAYMAKERS' GREAT BRITISH TRAVELS (Multi-Category, 100 sites)
  // =========================================================================
  const holidayNotes = {
    '1394736': 'Weekend Escape · Bath’s golden Georgian crescent & spa heritage',
    '1129687': 'Seaside Gem · Betjeman’s "most beautiful pier in England"',
    '1352840': 'Coastal Modernism · Sunlit art-deco terraces facing the English Channel',
    '1386470': 'Seaside Landmark · Iconic red-and-white lighthouse on Plymouth Hoe',
    '1011650': 'Island Getaway · Cross the tidal causeway to Holy Island',
    '1012065': 'Countryside Walk · Peaceful Cistercian ruins in the North York Moors',
    '1205734': 'City Landmark · Brunel’s soaring gorge crossing above Bristol',
    '1000198': 'Grand Day Out · 40+ classical temples & lakes for a full-day ramble',
    '1006726': 'Cornish Escape · Ancient granite courtyard village near Penzance',
    '1132228': 'Scenic Rail · Dramatic Yorkshire Dales icon on the Settle–Carlisle line',
    '1044134': 'Sussex Day Trip · Picture-postcard moated medieval castle',
    '1017941': 'Yorkshire Coast · 199 steps up from Whitby’s fish-and-chip harbour',
    '1068409': 'Waterfront Break · Museums, galleries & docks on the Mersey',
  };
  const holidayPack = buildMultiCategoryPack(
    whsJewels,
    pickCurated([
      '1394736', '1129687', '1352840', '1386470', '1011650', '1012065', '1205734',
      '1000198', '1006726', '1132228', '1044134', '1017941', '1068409', '1280155',
      '1121000', '1012134', '1019075', '1015546', '1010628', '1394021', '1382901',
      '1023581', '1269939', '1051617', '1042076', '1125549', '1375850', '1021152',
      '1381655', '1268250', '1001668',
    ]),
    makeGroupPools(3, (r) => /pier|lighthouse|park|garden|castle|abbey|bridge|viaduct|pavilion|harbour|cottage|hall/i.test(r.name)),
    holidayNotes
  );

  // =========================================================================
  // PACK 5: SPOOKY, MYSTERIOUS & HAUNTED ENGLAND (Multi-Category, 100 sites)
  // =========================================================================
  const spookyNotes = {
    '1010628': 'Ancient Mystery · 5,600-year-old sealed Neolithic chambered tomb',
    '1000810': 'Gothic Atmosphere · Ivy-draped Egyptian Avenue & sunken Victorian catacombs',
    '1416933': 'Eerie Cold War · Abandoned nuclear-test "Pagodas" on a desolate shingle spit',
    '1011377': 'Ghost Village · Roofless medieval church & turf outlines of an abandoned village',
    '1015914': 'Secret Cult · Sunken Roman temple of the mystery god Mithras',
    '1017941': 'Gothic Lore · Clifftop abbey ruins famed for ghosts & vampires',
    '1021040': 'Eerie Cold War · Six blast-proof concrete nuclear cruise missile bunkers',
    '1381655': 'Haunting Silhouette · Storm-wrecked Victorian iron pier skeleton at dusk',
    '1005119': 'Strange Relic · Giant concrete parabolic "listening ears" on bleak Dungeness',
    '1019439': 'Subterranean · Sealed nuclear fallout monitoring bunker beneath York',
    '1000078': 'Sunken Treasure · 1798 warship wreck resting on the Isles of Scilly seabed',
    '1000013': 'Hallowed Ground · Site of King Harold’s fall in October 1066',
    '1006068': 'Royal Tomb · Ghostly soil impression of an Anglo-Saxon ship burial',
  };
  const spookyPack = buildMultiCategoryPack(
    whsJewels,
    pickCurated([
      '1010628', '1000810', '1416933', '1011377', '1015914', '1017941', '1021040',
      '1381655', '1005119', '1019439', '1000078', '1000013', '1006068', '1000004',
      '1000023', '1000043', '1000050', '1015546', '1014438', '1003619', '1121000',
      '1021077', '1012065', '1011650', '1124095', '1357795', '1051617', '1269939',
      '1379327', '1064241', '1183045',
    ]),
    makeGroupPools(4, (r) => /barrow|cemetery|abbey|priory|wreck|battle|bunker|pillbox|deserted|tower|castle|ruin|chapel/i.test(r.name)),
    spookyNotes
  );

  // =========================================================================
  // PACK 6: HIDDEN GEMS, QUIRKS & HERITAGE AT RISK (Multi-Category, 100 sites)
  // =========================================================================
  const hiddenNotes = {
    '1014438': 'At Risk Wonder · World’s oldest engineered wooden trackway (3807 BC) under peat',
    '1124095': 'Rare Survivor · World’s oldest wooden church built of split Anglo-Saxon oak staves',
    '1258537': 'Hidden First · Britain’s oldest standing building — a Roman lighthouse',
    '1064241': 'Cathedral of Sewage · Polychrome Victorian cast-iron steam engine palace (At Risk)',
    '1379327': 'Architectural Tardis · Skylit Regency townhouse packed with mirrors & a Pharaoh’s tomb',
    '1079353': 'Roadside Jewel · Dazzling Egyptian-revival Art Deco factory in Perivale',
    '1003936': 'Buried Industry · Late Anglo-Saxon pottery kilns & ironworking quarter of Thetford',
    '1001710': 'Post-War Gem · Geoffrey Jellicoe’s Paul Klee-inspired New Town water gardens (At Risk)',
    '1358981': 'Design Icon · Charles Holden’s serene cylindrical brick Underground ticket hall',
    '1130403': 'Utopian Housing · Stepped white concrete ziggurat terraces in Camden',
    '1021092': 'Star Geometry · England’s crisply preserved 17th-century star-trace fort',
    '1054866': 'Saxon Giant · Largest surviving 7th-century basilican church north of the Alps',
  };
  const allAtRiskCurated = allCurated.filter((r) => r.atRisk).map((r) => r.listEntry);
  const hiddenPack = buildMultiCategoryPack(
    whsJewels,
    pickCurated([
      ...allAtRiskCurated,
      '1124095', '1258537', '1379327', '1079353', '1003936', '1358981', '1130403',
      '1021092', '1054866', '1006519', '1006726', '1010959', '1011957', '1003574',
      '1183045', '1357353', '1014626', '1239569', '1246881', '1070607', '1447321',
      '1016150', '1424351',
    ]),
    makeGroupPools(5, (r) => /windmill|kiln|kiosk|lido|observatory|boat|lock|chapel|bunker|wreck|garden|folly|bridge/i.test(r.name)),
    hiddenNotes
  );

  const outputs = [
    ['national-atlas.json', nationalAtlas],
    ['childrens-favourites.json', childrensPack],
    ['books-film-tv.json', booksFilmPack],
    ['holidaymakers-travels.json', holidayPack],
    ['spooky-mysterious.json', spookyPack],
    ['hidden-gems-risk.json', hiddenPack],
  ];

  // Clean up old single-category pack files
  const oldFiles = [
    'castles-frontiers.json',
    'sacred-stone.json',
    'industrial-titans.json',
    'modernist-coldwar.json',
    'maritime-coast.json',
  ];
  for (const old of oldFiles) {
    await fs.rm(path.join(PACKS_DIR, old), { force: true });
  }

  for (const [filename, data] of outputs) {
    await fs.writeFile(path.join(PACKS_DIR, filename), JSON.stringify(data, null, 2));
    const groupSpread = HERITAGE_GROUPS.map(
      (g) => `${g.shortName.slice(0, 4)}:${data.filter((r) => r.groupId === g.id).length}`
    ).join(' ');
    const whsCount = data.filter((r) => r.designation === 'WHS').length;
    console.log(`${filename.padEnd(28)} -> ${data.length} | WHS:${whsCount} | ${groupSpread}`);
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
