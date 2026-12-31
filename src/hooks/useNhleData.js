import { useCallback, useEffect, useRef, useState } from 'react';
import {
  fetchLiveNhleByKeyword,
  fetchLiveNhleByRadius,
  fetchLiveNhleSample,
  geocodeEnglandPlace,
  normalizeRawRecord,
  parseUploadedHeritageFile,
} from '../services/nhleClient';
import {
  getHeritagePack,
  HERITAGE_PACKS,
  UNESCO_WHS_JEWELS,
} from '../utils/heritagePacks';

const DB_NAME = 'nhle-periodic-table-cache';
const STORE_NAME = 'datasets';
const DB_VERSION = 1;
const CACHE_KEY = 'latest-dataset';

function openCacheDb() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function readIndexedDbCache() {
  try {
    const db = await openCacheDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(CACHE_KEY);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return null;
  }
}

async function writeIndexedDbCache(payload) {
  try {
    const db = await openCacheDb();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(payload, CACHE_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    return true;
  } catch {
    return false;
  }
}

async function clearIndexedDbCache() {
  try {
    const db = await openCacheDb();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(CACHE_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // ignore
  }
}

const NORMALIZED_WHS_JEWELS = UNESCO_WHS_JEWELS.map((item, idx) =>
  normalizeRawRecord({ ...item, source: 'unesco-jewel', isLiveNhle: false }, idx)
);

/**
 * Retains all 15 UNESCO World Heritage Jewels across every pack, live query, and upload.
 * If a live NHLE query also matches a UNESCO jewel, preserves its rich description while
 * flagging it `isLiveNhle: true` so it highlights as part of the live call too.
 */
function ensureWhsJewelsRetained(list) {
  const byId = new Map();
  for (const whs of NORMALIZED_WHS_JEWELS) {
    byId.set(whs.listEntry, whs);
  }
  for (const rec of list) {
    const existing = byId.get(rec.listEntry);
    if (existing && existing.designation === 'WHS' && rec.source !== 'curated-pack') {
      if (rec.isLiveNhle) {
        byId.set(rec.listEntry, {
          ...existing,
          isLiveNhle: true,
          liveQueryLabel: rec.liveQueryLabel,
          liveLayerName: rec.liveLayerName,
          liveFetchedAt: rec.liveFetchedAt,
        });
      }
      continue;
    }
    byId.set(rec.listEntry, rec);
  }
  return Array.from(byId.values());
}

function normalizePack(packId) {
  const pack = getHeritagePack(packId);
  const normalized = pack.records.map((item, idx) =>
    normalizeRawRecord({ ...item, source: 'curated-pack', isLiveNhle: false }, idx)
  );
  return {
    pack,
    records: ensureWhsJewelsRetained(normalized),
  };
}

export function useNhleData({ initialPackId } = {}) {
  const bootPack = normalizePack(initialPackId || HERITAGE_PACKS[0].id);
  const [activePackId, setActivePackId] = useState(bootPack.pack.id);
  const [records, setRecords] = useState(bootPack.records);
  const [sourceMode, setSourceMode] = useState('curated'); // 'curated' | 'live' | 'cached' | 'custom'
  const [isLoadingLive, setIsLoadingLive] = useState(false);
  const [hasCachedSnapshot, setHasCachedSnapshot] = useState(false);
  const [telemetry, setTelemetry] = useState({
    sourceLabel: `${bootPack.pack.shortName} (+${NORMALIZED_WHS_JEWELS.length} WHS)`,
    recordCount: bootPack.records.length,
    liveCount: 0,
    liveQueryLabel: '',
    liveMode: null, // 'radius' | 'keyword' | 'sample' | null
    liveShareMeta: null,
    latencyMs: null,
    updatedAt: null,
    error: null,
    cachedInIdb: false,
  });

  const abortRef = useRef(null);

  useEffect(() => {
    let active = true;
    readIndexedDbCache().then((cached) => {
      if (!active || !cached?.records?.length) return;
      setHasCachedSnapshot(true);
    });
    return () => {
      active = false;
      abortRef.current?.abort();
    };
  }, []);

  const commitLiveResult = useCallback(
    async ({ result, liveMode, liveShareMeta = null, mergeWithPack = false }) => {
      const baseRecords = mergeWithPack ? normalizePack(activePackId).records : [];
      const finalRecords = ensureWhsJewelsRetained([...baseRecords, ...result.records]);
      const liveCount = finalRecords.filter((r) => r.isLiveNhle).length;
      const nowIso = result.fetchedAt || new Date().toISOString();
      const label = result.queryLabel || `Live NHLE (${liveCount} live)`;

      const cachedOk = await writeIndexedDbCache({
        records: finalRecords,
        sourceLabel: label,
        liveQueryLabel: result.queryLabel,
        liveMode,
        liveShareMeta,
        updatedAt: nowIso,
      });

      setRecords(finalRecords);
      setSourceMode('live');
      setHasCachedSnapshot(cachedOk);
      setTelemetry({
        sourceLabel: label,
        recordCount: finalRecords.length,
        liveCount,
        liveQueryLabel: result.queryLabel,
        liveMode,
        liveShareMeta,
        latencyMs: result.latencyMs,
        updatedAt: nowIso,
        error: null,
        cachedInIdb: cachedOk,
      });
      return { ok: true, liveCount, totalCount: finalRecords.length };
    },
    [activePackId]
  );

  const selectPack = useCallback((packId) => {
    abortRef.current?.abort();
    const { pack, records: packRecords } = normalizePack(packId);
    setActivePackId(pack.id);
    setRecords(packRecords);
    setSourceMode('curated');
    setTelemetry({
      sourceLabel: `${pack.shortName} (+${NORMALIZED_WHS_JEWELS.length} WHS)`,
      recordCount: packRecords.length,
      liveCount: 0,
      liveQueryLabel: '',
      liveMode: null,
      latencyMs: null,
      updatedAt: null,
      error: null,
      cachedInIdb: false,
    });
  }, []);

  const restoreCachedSnapshot = useCallback(async () => {
    const cached = await readIndexedDbCache();
    if (!cached?.records?.length) return;
    const withWhs = ensureWhsJewelsRetained(cached.records);
    const liveCount = withWhs.filter((r) => r.isLiveNhle).length;
    setRecords(withWhs);
    setSourceMode(liveCount > 0 ? 'live' : 'cached');
    setTelemetry({
      sourceLabel: cached.sourceLabel || 'IndexedDB Cached NHLE Dataset',
      recordCount: withWhs.length,
      liveCount,
      liveQueryLabel: cached.liveQueryLabel || '',
      liveMode: cached.liveMode || null,
      latencyMs: 0,
      updatedAt: cached.updatedAt || null,
      error: null,
      cachedInIdb: true,
    });
  }, []);

  // Targeted Query 1: Postcode / Town / GPS Radius
  const queryLiveRadius = useCallback(
    async ({ placeQuery, lat, lng, locationLabel, radiusKm = 5, mergeWithPack = false }) => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      setIsLoadingLive(true);
      setTelemetry((prev) => ({ ...prev, error: null }));

      try {
        let targetLat = lat;
        let targetLng = lng;
        let resolvedLabel = locationLabel;
        let resolvedArea = locationLabel;

        if (typeof targetLat !== 'number' || typeof targetLng !== 'number') {
          const geo = await geocodeEnglandPlace(placeQuery, { signal: controller.signal });
          targetLat = geo.lat;
          targetLng = geo.lng;
          resolvedLabel = geo.label;
          resolvedArea = geo.area;
        }

        const result = await fetchLiveNhleByRadius({
          lat: targetLat,
          lng: targetLng,
          radiusKm,
          locationLabel: resolvedLabel,
          area: resolvedArea,
          signal: controller.signal,
        });

        return await commitLiveResult({
          result,
          liveMode: 'radius',
          liveShareMeta: placeQuery
            ? { mode: 'radius', place: placeQuery.trim(), radiusKm }
            : null,
          mergeWithPack,
        });
      } catch (err) {
        if (err?.name === 'AbortError') return { ok: false, aborted: true };
        const msg = err?.message || 'Live NHLE radius query failed.';
        setTelemetry((prev) => ({ ...prev, error: msg }));
        return { ok: false, error: msg };
      } finally {
        setIsLoadingLive(false);
      }
    },
    [commitLiveResult]
  );

  // Targeted Query 2: Keyword search across 400,000+ NHLE records
  const queryLiveKeyword = useCallback(
    async ({ keyword, mergeWithPack = false }) => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      setIsLoadingLive(true);
      setTelemetry((prev) => ({ ...prev, error: null }));

      try {
        const result = await fetchLiveNhleByKeyword({
          keyword,
          signal: controller.signal,
        });
        return await commitLiveResult({
          result,
          liveMode: 'keyword',
          liveShareMeta: { mode: 'keyword', keyword: String(keyword || '').trim() },
          mergeWithPack,
        });
      } catch (err) {
        if (err?.name === 'AbortError') return { ok: false, aborted: true };
        const msg = err?.message || 'Live NHLE keyword search failed.';
        setTelemetry((prev) => ({ ...prev, error: msg }));
        return { ok: false, error: msg };
      } finally {
        setIsLoadingLive(false);
      }
    },
    [commitLiveResult]
  );

  // Targeted Query 3: Fresh National Sample
  const fetchLive = useCallback(
    async ({ mergeWithPack = true } = {}) => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      setIsLoadingLive(true);
      setTelemetry((prev) => ({ ...prev, error: null }));

      try {
        const result = await fetchLiveNhleSample({ signal: controller.signal });
        return await commitLiveResult({ result, liveMode: 'sample', mergeWithPack });
      } catch (err) {
        if (err?.name === 'AbortError') return { ok: false, aborted: true };
        const msg = `Live NHLE unreachable (${err?.message || 'network/CORS'}) — using active pack.`;
        setTelemetry((prev) => ({ ...prev, error: msg }));
        return { ok: false, error: msg };
      } finally {
        setIsLoadingLive(false);
      }
    },
    [commitLiveResult]
  );

  const importLocalFile = useCallback(async (file) => {
    if (!file) return;
    try {
      const parsed = await parseUploadedHeritageFile(file);
      const finalRecords = ensureWhsJewelsRetained(parsed);
      const nowIso = new Date().toISOString();
      const label = `Custom: ${file.name} (+WHS Jewels)`;
      const cachedOk = await writeIndexedDbCache({
        records: finalRecords,
        sourceLabel: label,
        updatedAt: nowIso,
      });

      setRecords(finalRecords);
      setSourceMode('custom');
      setHasCachedSnapshot(cachedOk);
      setTelemetry({
        sourceLabel: label,
        recordCount: finalRecords.length,
        liveCount: 0,
        liveQueryLabel: '',
        liveMode: null,
        latencyMs: null,
        updatedAt: nowIso,
        error: null,
        cachedInIdb: cachedOk,
      });
      return { ok: true, count: finalRecords.length };
    } catch (err) {
      const msg = err?.message || 'Failed to parse uploaded file.';
      setTelemetry((prev) => ({ ...prev, error: msg }));
      return { ok: false, error: msg };
    }
  }, []);

  const resetToSeed = useCallback(async () => {
    abortRef.current?.abort();
    await clearIndexedDbCache();
    setHasCachedSnapshot(false);
    const { pack, records: packRecords } = normalizePack(activePackId);
    setRecords(packRecords);
    setSourceMode('curated');
    setTelemetry({
      sourceLabel: `${pack.shortName} (+${NORMALIZED_WHS_JEWELS.length} WHS)`,
      recordCount: packRecords.length,
      liveCount: 0,
      liveQueryLabel: '',
      liveMode: null,
      latencyMs: null,
      updatedAt: null,
      error: null,
      cachedInIdb: false,
    });
  }, [activePackId]);

  return {
    records,
    activePackId,
    selectPack,
    sourceMode,
    isLoadingLive,
    hasCachedSnapshot,
    telemetry,
    fetchLive,
    queryLiveRadius,
    queryLiveKeyword,
    importLocalFile,
    restoreCachedSnapshot,
    resetToSeed,
  };
}
