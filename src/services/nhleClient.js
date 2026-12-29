import { normalizeDesignation } from '../utils/symbols';
import { classifyGroup, classifyPeriod } from '../utils/taxonomy';

// Official Historic England NHLE ArcGIS Open Data FeatureServer (v02 VIEW)
const NHLE_ARCGIS_BASE =
  'https://services-eu1.arcgis.com/ZOdPfBS3aqqDYPUQ/arcgis/rest/services/National_Heritage_List_for_England_NHLE_v02_VIEW/FeatureServer';

const NHLE_SAMPLE_LAYERS = [
  { id: 0, label: 'Listed Buildings', fallbackType: 'Listed Building', where: "Grade IN ('I','II*')", limit: 24 },
  { id: 6, label: 'Scheduled Monuments', fallbackType: 'Scheduled Monument', where: '1=1', limit: 16 },
  { id: 7, label: 'Parks & Gardens', fallbackType: 'Registered Park and Garden', where: '1=1', limit: 10 },
  { id: 8, label: 'Battlefields', fallbackType: 'Registered Battlefield', where: '1=1', limit: 8 },
  { id: 9, label: 'Protected Wrecks', fallbackType: 'Protected Wreck Site', where: '1=1', limit: 6 },
  { id: 10, label: 'World Heritage Sites', fallbackType: 'World Heritage Site', where: '1=1', limit: 8 },
];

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
  const trimmed = String(str).replace(/\s+/g, ' ').trim();
  const letters = trimmed.replace(/[^A-Za-z]/g, '');
  const upperRatio = letters.length > 0 ? trimmed.replace(/[^A-Z]/g, '').length / letters.length : 0;
  if (upperRatio < 0.72) return trimmed;
  return trimmed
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

function formatNgr(raw = '') {
  const clean = String(raw || '').toUpperCase().replace(/\s+/g, '');
  const m = clean.match(/^([A-Z]{2})(\d+)$/);
  if (!m) return String(raw || '').trim();
  const half = m[2].length / 2;
  if (!Number.isInteger(half)) return clean;
  return `${m[1]} ${m[2].slice(0, half)} ${m[2].slice(half)}`;
}

export function getNhleListingUrl(listEntry) {
  const clean = String(listEntry || '').replace(/[^0-9]/g, '');
  return clean
    ? `https://historicengland.org.uk/listing/the-list/list-entry/${clean}`
    : 'https://historicengland.org.uk/listing/the-list/';
}

export function getPreferredArcGisLayerId(designation = '') {
  const code = String(designation || '').toUpperCase();
  if (code === 'SM') return 6;
  if (code === 'RPG') return 7;
  if (code === 'RB') return 8;
  if (code === 'PW') return 9;
  if (code === 'WHS') return 10;
  return 3;
}

export function getNhleGeoJsonFeatureUrl(listEntry, designation = '') {
  const clean = String(listEntry || '').replace(/[^0-9]/g, '');
  if (!clean) return null;
  const layerId = getPreferredArcGisLayerId(designation);
  return `${NHLE_ARCGIS_BASE}/${layerId}/query?where=ListEntry=${clean}&outFields=*&outSR=4326&f=geojson`;
}

const geoJsonFeatureCache = new Map();

export async function fetchNhleFeatureGeoJson(listEntry, designation = '', { signal } = {}) {
  const clean = String(listEntry || '').replace(/[^0-9]/g, '');
  if (!clean) return null;

  if (geoJsonFeatureCache.has(clean)) {
    return geoJsonFeatureCache.get(clean);
  }

  const preferred = getPreferredArcGisLayerId(designation);
  const allLayerIds = [preferred, 3, 0, 6, 7, 8, 9, 10].filter(
    (id, idx, arr) => arr.indexOf(id) === idx
  );

  for (const layerId of allLayerIds) {
    if (signal?.aborted) return null;
    try {
      const url = `${NHLE_ARCGIS_BASE}/${layerId}/query?where=ListEntry=${clean}&outFields=*&outSR=4326&f=geojson`;
      const res = await fetch(url, {
        signal,
        headers: { Accept: 'application/geo+json, application/json' },
      });
      if (!res.ok) continue;
      const geojson = await res.json();
      if (Array.isArray(geojson?.features) && geojson.features.length > 0) {
        const result = {
          geojson,
          layerId,
          geometryType: geojson.features[0]?.geometry?.type || 'Point',
          url,
        };
        geoJsonFeatureCache.set(clean, result);
        return result;
      }
    } catch (err) {
      if (err?.name === 'AbortError') return null;
    }
  }

  return null;
}

export function buildLinkedArtRecord(item) {
  const entryUrl = getNhleListingUrl(item.listEntry);
  return {
    '@context': 'https://linked.art/ns/v1/linked-art.json',
    id: `${entryUrl}#linked-art`,
    type: 'HumanMadeObject',
    _label: item.name,
    identified_by: [
      {
        type: 'Name',
        content: item.name,
        classified_as: [{ id: 'http://vocab.getty.edu/aat/300404670', type: 'Type', _label: 'Primary Name' }],
      },
      {
        type: 'Identifier',
        content: String(item.listEntry),
        classified_as: [{ id: 'https://historicengland.org.uk/listing/the-list/', type: 'Type', _label: 'NHLE List Entry Number' }],
      },
    ],
    classified_as: [{ type: 'Type', _label: item.gradeLabel || item.designation }],
    referred_to_by: [
      {
        type: 'LinguisticObject',
        content: item.description || item.summary || '',
        classified_as: [{ id: 'http://vocab.getty.edu/aat/300435416', type: 'Type', _label: 'Description' }],
      },
    ],
    current_location: {
      type: 'Place',
      _label: [item.parish, item.district, item.county].filter(Boolean).join(', '),
      identified_by: item.gridRef
        ? [{ type: 'Identifier', content: item.gridRef, _label: 'OS National Grid Reference' }]
        : [],
    },
    subject_of: [
      {
        id: entryUrl,
        type: 'LinguisticObject',
        _label: 'Historic England Official List Entry',
      },
    ],
  };
}

export function normalizeRawRecord(raw, idx = 0) {
  const props = raw?.properties ? raw.properties : raw || {};

  const listEntry = String(
    props.listEntry ??
      props.ListEntry ??
      props.LISTENTRY ??
      props.list_entry ??
      props.id ??
      props.OBJECTID ??
      `CUSTOM-${idx + 1}`
  ).trim();

  const rawName = String(
    props.name ??
      props.Name ??
      props.NAME ??
      props.title ??
      props.Title ??
      `NHLE Asset ${listEntry}`
  ).trim();

  const isLive = Boolean(props.isLiveNhle || props.source === 'live-nhle');
  const name = isLive ? smartTitleCase(rawName) : rawName;

  const cleanedShort = name
    .replace(/,\s*(including|with|and attached|attached).*$/i, '')
    .replace(/\s*\([^)]*\)$/, '')
    .trim();
  const shortName =
    String(props.shortName || '').trim() ||
    (cleanedShort.length > 32 ? `${cleanedShort.slice(0, 30).trim()}…` : cleanedShort || name);

  const designation = normalizeDesignation(
    props.designation || props.Designation || props.HeritageCategory || props.type || props.layerType || '',
    props.grade || props.Grade || props.GRADE || props.gradeLabel || ''
  );

  const rawDate =
    props.dateRange ??
    props.DateRange ??
    props.periodLabel ??
    props.ListDate ??
    props.AmendDate ??
    '';
  const dateRange =
    typeof rawDate === 'number' && Number.isFinite(rawDate)
      ? `Listed ${new Date(rawDate).getUTCFullYear()}`
      : String(rawDate).trim();

  const summary = String(props.summary ?? props.Summary ?? '').trim();
  const description = String(
    props.description ??
      props.Description ??
      props.summary ??
      props.Summary ??
      ''
  ).trim();

  const atRiskRaw = props.atRisk ?? props.AtRisk ?? props.heritageAtRisk ?? props.HAR ?? false;
  const atRisk =
    typeof atRiskRaw === 'boolean'
      ? atRiskRaw
      : ['true', 'yes', '1', 'y', 'at risk', 'high', 'medium'].includes(
          String(atRiskRaw).trim().toLowerCase()
        );

  const riskPriority =
    props.riskPriority ||
    (atRisk
      ? String(props.riskLevel || props.priority || '').toLowerCase().includes('high')
        ? 'high'
        : 'medium'
      : 'none');

  const gridRef = formatNgr(props.gridRef ?? props.NGR ?? props.ngr ?? props.GridRef ?? '');

  const base = {
    listEntry,
    name,
    shortName,
    designation,
    gradeLabel:
      props.gradeLabel ||
      (designation === 'GI'
        ? 'Grade I Listed Building'
        : designation === 'GII*'
        ? 'Grade II* Listed Building'
        : designation === 'GII'
        ? 'Grade II Listed Building'
        : props.layerType || props.Grade || designation),
    groupId: props.groupId || props.group || '',
    periodId: props.periodId || props.period || '',
    dateRange: dateRange || 'Date recorded in NHLE',
    county: String(props.county ?? props.County ?? props.COUNTY ?? props.region ?? 'England').trim() || 'England',
    district: String(props.district ?? props.District ?? props.DISTRICT ?? props.LocalAuthority ?? '').trim(),
    parish: String(props.parish ?? props.Parish ?? props.PARISH ?? '').trim(),
    gridRef,
    atRisk,
    riskPriority,
    riskNote: String(props.riskNote ?? props.RiskNote ?? props.condition ?? '').trim(),
    summary:
      summary ||
      (isLive
        ? `Live Historic England ${props.liveLayerName || designation} record (#${listEntry})${
            props.liveQueryLabel ? ` · ${props.liveQueryLabel}` : ''
          }.`
        : description
        ? description.slice(0, 140)
        : `${name} (${designation})`),
    description:
      description ||
      summary ||
      `Historic England National Heritage List for England record #${listEntry}${
        gridRef ? ` (OS Grid Reference ${gridRef})` : ''
      }. Open the official list entry link or activate the live ArcGIS GeoJSON map for full statutory boundary and architectural documentation.`,
    hyperlink: props.hyperlink || props.Hyperlink || getNhleListingUrl(listEntry),
    geometry: raw?.geometry || props.geometry || null,
    packHighlight: props.packHighlight || '',
    isLiveNhle: isLive,
    liveQueryLabel: props.liveQueryLabel || '',
    liveLayerName: props.liveLayerName || '',
    liveFetchedAt: props.liveFetchedAt || null,
    source: props.source || 'nhle',
  };

  let groupId = classifyGroup(base);
  let periodId = classifyPeriod(base);

  // Refine RPG/PW live records and protect against Prehistory/Roman -> ecclesiastical misbinning
  if (!props.periodId && designation === 'RPG' && periodId === 'high-late-medieval') {
    periodId = 'georgian-regency';
  }
  if (!props.periodId && designation === 'PW' && periodId === 'high-late-medieval') {
    periodId = 'tudor-stuart';
  }
  if (groupId === 'ecclesiastical' && (periodId === 'prehistory' || periodId === 'roman')) {
    groupId = 'earthworks';
  }

  return {
    ...base,
    groupId,
    periodId,
  };
}

/**
 * Geocodes a UK postcode, outward postcode (e.g. "BA1", "YO1"), or English town/city name
 * using free CORS-enabled postcodes.io + OpenStreetMap Nominatim.
 */
export async function geocodeEnglandPlace(rawQuery, { signal } = {}) {
  const query = String(rawQuery || '').trim();
  if (!query) throw new Error('Enter an English postcode or town name.');

  const fullPostcodeRe = /^[A-Z]{1,2}\d[A-Z\d]?\s*\d[A-Z]{2}$/i;
  const outcodeRe = /^[A-Z]{1,2}\d[A-Z\d]?$/i;

  // 1. Exact UK Postcode via postcodes.io
  if (fullPostcodeRe.test(query)) {
    const res = await fetch(
      `https://api.postcodes.io/postcodes/${encodeURIComponent(query.toUpperCase())}`,
      { signal }
    );
    if (res.ok) {
      const json = await res.json();
      const r = json?.result;
      if (r?.latitude && r?.longitude) {
        const area = r.admin_district || r.parish || r.region || 'England';
        return {
          lat: r.latitude,
          lng: r.longitude,
          area,
          label: `${r.postcode} (${area})`,
        };
      }
    }
    throw new Error(`UK postcode "${query}" was not found.`);
  }

  // 2. Outward postcode (e.g. "YO1", "BA1", "SW1A") via postcodes.io
  if (outcodeRe.test(query)) {
    const res = await fetch(
      `https://api.postcodes.io/outcodes/${encodeURIComponent(query.toUpperCase())}`,
      { signal }
    );
    if (res.ok) {
      const json = await res.json();
      const r = json?.result;
      if (r?.latitude && r?.longitude) {
        const area = Array.isArray(r.admin_district) ? r.admin_district[0] : r.admin_district || 'England';
        return {
          lat: r.latitude,
          lng: r.longitude,
          area: area || 'England',
          label: `${r.outcode}${area ? ` (${area})` : ''}`,
        };
      }
    }
  }

  // 3. Town / City / Landmark via OpenStreetMap Nominatim (restricted to GB)
  const nomUrl = `https://nominatim.openstreetmap.org/search?format=json&countrycodes=gb&limit=1&q=${encodeURIComponent(
    `${query}, England`
  )}`;
  const nomRes = await fetch(nomUrl, {
    signal,
    headers: { Accept: 'application/json' },
  });
  if (nomRes.ok) {
    const hits = await nomRes.json();
    if (Array.isArray(hits) && hits.length > 0) {
      const hit = hits[0];
      const shortPlace = String(hit.display_name || query).split(',')[0].trim();
      return {
        lat: parseFloat(hit.lat),
        lng: parseFloat(hit.lon),
        area: shortPlace,
        label: shortPlace,
      };
    }
  }

  throw new Error(`Could not locate "${query}" in England. Try a UK postcode (e.g. BA1 2LR) or town name.`);
}

async function runMultiLayerArcGisQuery(layerConfigs, { signal, timeoutMs = 13000, liveQueryLabel = '', areaLabel = '' }) {
  const startedAt = performance.now();
  const fetchedAt = new Date().toISOString();
  const controller = new AbortController();
  const onParentAbort = () => controller.abort();

  if (signal) {
    if (signal.aborted) controller.abort();
    else signal.addEventListener('abort', onParentAbort, { once: true });
  }

  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const requests = layerConfigs.map(async (cfg) => {
      const params = new URLSearchParams({
        where: cfg.where || '1=1',
        outFields: '*',
        resultRecordCount: String(cfg.limit || 20),
        returnGeometry: 'false',
        f: 'json',
        ...(cfg.extraParams || {}),
      });
      const url = `${NHLE_ARCGIS_BASE}/${cfg.id}/query?${params.toString()}`;
      const res = await fetch(url, {
        signal: controller.signal,
        headers: { Accept: 'application/json' },
      });
      if (!res.ok) throw new Error(`Layer ${cfg.id} HTTP ${res.status}`);
      const payload = await res.json();
      if (payload.error) throw new Error(payload.error.message || `ArcGIS error on layer ${cfg.id}`);
      const features = Array.isArray(payload.features) ? payload.features : [];
      return features.map((f, idx) =>
        normalizeRawRecord(
          {
            ...(f.attributes || f.properties || {}),
            county: areaLabel || undefined,
            layerType: cfg.fallbackType,
            isLiveNhle: true,
            liveQueryLabel,
            liveLayerName: cfg.label,
            liveFetchedAt: fetchedAt,
            source: 'live-nhle',
          },
          idx
        )
      );
    });

    const settled = await Promise.allSettled(requests);
    const collected = [];
    let succeededLayers = 0;
    const errors = [];

    for (const outcome of settled) {
      if (outcome.status === 'fulfilled') {
        succeededLayers += 1;
        if (outcome.value.length > 0) collected.push(...outcome.value);
      } else if (outcome.status === 'rejected') {
        errors.push(outcome.reason?.message || 'Fetch error');
      }
    }

    if (succeededLayers === 0) {
      throw new Error(errors[0] || 'Historic England NHLE live endpoint unreachable.');
    }

    const uniqueMap = new Map();
    for (const rec of collected) {
      if (!uniqueMap.has(rec.listEntry)) {
        uniqueMap.set(rec.listEntry, rec);
      }
    }

    return {
      records: Array.from(uniqueMap.values()),
      latencyMs: Math.round(performance.now() - startedAt),
      layersSucceeded: succeededLayers,
      layersAttempted: layerConfigs.length,
      fetchedAt,
    };
  } finally {
    clearTimeout(timer);
    if (signal) signal.removeEventListener('abort', onParentAbort);
  }
}

/**
 * Spatial radius query against Historic England's live NHLE ArcGIS FeatureServer
 * around an English postcode, town, or GPS coordinate.
 */
export async function fetchLiveNhleByRadius({
  lat,
  lng,
  radiusKm = 5,
  locationLabel = '',
  area = '',
  signal,
}) {
  const meters = Math.round(radiusKm * 1000);
  const spatialParams = {
    geometry: `${lng},${lat}`,
    geometryType: 'esriGeometryPoint',
    inSR: '4326',
    spatialRel: 'esriSpatialRelIntersects',
    distance: String(meters),
    units: 'esriSRUnit_Meter',
  };

  const queryLabel = `${radiusKm} km around ${locationLabel || `${lat.toFixed(3)}, ${lng.toFixed(3)}`}`;

  const layers = [
    { id: 0, label: 'Listed Buildings (I / II*)', fallbackType: 'Listed Building', where: "Grade IN ('I','II*')", limit: 36, extraParams: spatialParams },
    { id: 0, label: 'Listed Buildings (II)', fallbackType: 'Listed Building', where: "Grade = 'II'", limit: 18, extraParams: spatialParams },
    { id: 6, label: 'Scheduled Monuments', fallbackType: 'Scheduled Monument', where: '1=1', limit: 24, extraParams: spatialParams },
    { id: 7, label: 'Parks & Gardens', fallbackType: 'Registered Park and Garden', where: '1=1', limit: 12, extraParams: spatialParams },
    { id: 8, label: 'Battlefields', fallbackType: 'Registered Battlefield', where: '1=1', limit: 6, extraParams: spatialParams },
    { id: 9, label: 'Protected Wrecks', fallbackType: 'Protected Wreck Site', where: '1=1', limit: 6, extraParams: spatialParams },
    { id: 10, label: 'World Heritage Sites', fallbackType: 'World Heritage Site', where: '1=1', limit: 6, extraParams: spatialParams },
  ];

  const result = await runMultiLayerArcGisQuery(layers, {
    signal,
    liveQueryLabel: queryLabel,
    areaLabel: area || locationLabel,
  });

  if (result.records.length === 0) {
    throw new Error(`No NHLE records found within ${radiusKm} km of ${locationLabel}. Try increasing the radius.`);
  }

  return { ...result, queryLabel };
}

/**
 * Full-database keyword search across Historic England's 400,000+ NHLE records.
 */
export async function fetchLiveNhleByKeyword({ keyword, signal }) {
  const clean = String(keyword || '').trim();
  if (clean.length < 2) {
    throw new Error('Enter at least 2 characters to search Historic England NHLE.');
  }

  const safeUpper = clean.toUpperCase().replace(/'/g, "''");
  const nameLike = `UPPER(Name) LIKE '%${safeUpper}%'`;
  const queryLabel = `NHLE Search: "${clean}"`;

  const layers = [
    { id: 0, label: 'Listed Buildings (I / II*)', fallbackType: 'Listed Building', where: `Grade IN ('I','II*') AND ${nameLike}`, limit: 35 },
    { id: 0, label: 'Listed Buildings (II)', fallbackType: 'Listed Building', where: `Grade = 'II' AND ${nameLike}`, limit: 20 },
    { id: 6, label: 'Scheduled Monuments', fallbackType: 'Scheduled Monument', where: nameLike, limit: 25 },
    { id: 7, label: 'Parks & Gardens', fallbackType: 'Registered Park and Garden', where: nameLike, limit: 12 },
    { id: 8, label: 'Battlefields', fallbackType: 'Registered Battlefield', where: nameLike, limit: 8 },
    { id: 9, label: 'Protected Wrecks', fallbackType: 'Protected Wreck Site', where: nameLike, limit: 8 },
    { id: 10, label: 'World Heritage Sites', fallbackType: 'World Heritage Site', where: nameLike, limit: 6 },
  ];

  const result = await runMultiLayerArcGisQuery(layers, {
    signal,
    liveQueryLabel: queryLabel,
  });

  if (result.records.length === 0) {
    throw new Error(`No Historic England NHLE entries matched "${clean}".`);
  }

  return { ...result, queryLabel };
}

/**
 * Fetches a fresh national multi-layer sample from Historic England's live NHLE FeatureServer.
 */
export async function fetchLiveNhleSample({ signal, timeoutMs = 12000 } = {}) {
  const result = await runMultiLayerArcGisQuery(NHLE_SAMPLE_LAYERS, {
    signal,
    timeoutMs,
    liveQueryLabel: 'National Live NHLE Sample',
  });
  if (result.records.length === 0) {
    throw new Error('Historic England NHLE live endpoint returned no features.');
  }
  return { ...result, queryLabel: 'National Live NHLE Sample' };
}

function parseCsvText(csvText) {
  const rows = [];
  let row = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < csvText.length; i += 1) {
    const char = csvText[i];
    const next = csvText[i + 1];

    if (inQuotes) {
      if (char === '"' && next === '"') {
        field += '"';
        i += 1;
      } else if (char === '"') {
        inQuotes = false;
      } else {
        field += char;
      }
    } else if (char === '"') {
      inQuotes = true;
    } else if (char === ',') {
      row.push(field.trim());
      field = '';
    } else if (char === '\n' || char === '\r') {
      if (char === '\r' && next === '\n') i += 1;
      row.push(field.trim());
      if (row.some((cell) => cell.length > 0)) rows.push(row);
      row = [];
      field = '';
    } else {
      field += char;
    }
  }
  if (field.length > 0 || row.length > 0) {
    row.push(field.trim());
    if (row.some((cell) => cell.length > 0)) rows.push(row);
  }

  if (rows.length < 2) return [];
  const headers = rows[0].map((h) => h.replace(/^\uFEFF/, '').trim());
  return rows.slice(1).map((cols) => {
    const obj = {};
    headers.forEach((header, idx) => {
      obj[header] = cols[idx] ?? '';
    });
    return obj;
  });
}

export async function parseUploadedHeritageFile(file) {
  const text = await file.text();
  const lowerName = file.name.toLowerCase();

  let rawItems = [];
  if (lowerName.endsWith('.csv')) {
    rawItems = parseCsvText(text);
  } else {
    const parsed = JSON.parse(text);
    if (Array.isArray(parsed)) rawItems = parsed;
    else if (parsed?.type === 'FeatureCollection' && Array.isArray(parsed.features)) rawItems = parsed.features;
    else if (Array.isArray(parsed?.records)) rawItems = parsed.records;
    else if (Array.isArray(parsed?.features)) rawItems = parsed.features;
    else if (Array.isArray(parsed?.data)) rawItems = parsed.data;
    else {
      throw new Error('Unsupported JSON structure. Expected an array of records or GeoJSON FeatureCollection.');
    }
  }

  if (!rawItems.length) throw new Error('No heritage records found in the uploaded file.');

  const normalized = rawItems.map((item, idx) =>
    normalizeRawRecord({ ...item, source: `file:${file.name}` }, idx)
  );

  const unique = new Map();
  for (const rec of normalized) unique.set(rec.listEntry, rec);
  return Array.from(unique.values());
}
