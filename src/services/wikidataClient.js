/**
 * Zero-backend Wikidata & Wikimedia Commons image + entity resolver for NHLE sites.
 * 1) Resolves by Historic England List Entry Number (Wikidata property P1216) via SPARQL
 * 2) Falls back to Wikipedia REST API summary lookup by site name / cleaned title
 * 3) Caches resolved results in memory + localStorage for instant repeat viewing
 */

const CACHE_STORAGE_KEY = 'nhle-wikidata-media-v1';
const memoryCache = new Map();
const inflightRequests = new Map();

// Hydrate from localStorage on module load
try {
  if (typeof window !== 'undefined') {
    const raw = window.localStorage.getItem(CACHE_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      Object.entries(parsed).forEach(([k, v]) => memoryCache.set(k, v));
    }
  }
} catch {
  // ignore storage quota / privacy errors
}

function persistCache() {
  try {
    if (typeof window === 'undefined') return;
    const obj = {};
    let count = 0;
    for (const [k, v] of memoryCache.entries()) {
      if (count > 220) break;
      obj[k] = v;
      count += 1;
    }
    window.localStorage.setItem(CACHE_STORAGE_KEY, JSON.stringify(obj));
  } catch {
    // ignore
  }
}

function toCommonsThumbUrl(commonsFileUrl, width = 640) {
  if (!commonsFileUrl) return null;
  if (commonsFileUrl.includes('Special:FilePath')) {
    const sep = commonsFileUrl.includes('?') ? '&' : '?';
    return `${commonsFileUrl}${sep}width=${width}`.replace(/^http:/, 'https:');
  }
  return commonsFileUrl.replace(/^http:/, 'https:');
}

function cleanTitleForWikipedia(name = '') {
  return name
    .replace(/\([^)]*\)/g, '')
    .replace(/—.*$/, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function getCachedWikidataMedia(listEntry) {
  return memoryCache.get(String(listEntry)) || null;
}

/**
 * Batch-fetches Wikidata P1216 (NHLE List Entry) images for multiple entries in a single SPARQL call.
 * Ideal for toggling "Photo Gallery Sheen" across the periodic table!
 */
export async function batchFetchWikidataByNhleIds(records = [], { signal } = {}) {
  const missing = records.filter(
    (r) => r.listEntry && /^\d+$/.test(String(r.listEntry)) && !memoryCache.has(String(r.listEntry))
  );

  if (missing.length === 0) {
    return Object.fromEntries(
      records.map((r) => [r.listEntry, memoryCache.get(String(r.listEntry)) || null])
    );
  }

  // Batch in chunks of 35 for clean SPARQL URL lengths
  const chunks = [];
  for (let i = 0; i < missing.length; i += 35) {
    chunks.push(missing.slice(i, i + 35));
  }

  for (const chunk of chunks) {
    const values = chunk.map((r) => `"${String(r.listEntry)}"`).join(' ');
    const sparql = `
      SELECT ?nhle ?item ?itemLabel ?image ?article WHERE {
        VALUES ?nhle { ${values} }
        ?item wdt:P1216 ?nhle .
        OPTIONAL { ?item wdt:P18 ?image . }
        OPTIONAL {
          ?article schema:about ?item ;
                   schema:isPartOf <https://en.wikipedia.org/> .
        }
        SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
      }
    `;

    try {
      const url = `https://query.wikidata.org/sparql?format=json&query=${encodeURIComponent(sparql)}`;
      const res = await fetch(url, {
        signal,
        headers: { Accept: 'application/sparql-results+json' },
      });
      if (!res.ok) continue;
      const json = await res.json();
      const bindings = json?.results?.bindings || [];

      for (const row of bindings) {
        const nhle = row.nhle?.value;
        if (!nhle) continue;
        const existing = memoryCache.get(nhle);
        if (existing?.imageUrl) continue;

        const qid = row.item?.value?.split('/').pop() || null;
        const rawImg = row.image?.value || null;
        const thumbUrl = toCommonsThumbUrl(rawImg, 420);
        const imageUrl = toCommonsThumbUrl(rawImg, 900);

        memoryCache.set(nhle, {
          listEntry: nhle,
          wikidataId: qid,
          wikidataUrl: qid ? `https://www.wikidata.org/wiki/${qid}` : null,
          wikipediaUrl: row.article?.value || null,
          label: row.itemLabel?.value || null,
          thumbUrl,
          imageUrl,
          source: 'wikidata-p1216',
        });
      }
    } catch (err) {
      if (err?.name === 'AbortError') throw err;
    }
  }

  persistCache();

  // For any remaining records without images, opportunistically resolve top ones via Wikipedia REST API
  const stillNoImage = records.filter((r) => !memoryCache.get(String(r.listEntry))?.thumbUrl);
  const concurrency = 6;
  for (let i = 0; i < stillNoImage.length; i += concurrency) {
    if (signal?.aborted) break;
    const slice = stillNoImage.slice(i, i + concurrency);
    await Promise.allSettled(
      slice.map((rec) => fetchWikipediaFallback(rec, { signal }))
    );
  }

  persistCache();

  const out = {};
  for (const r of records) {
    out[r.listEntry] = memoryCache.get(String(r.listEntry)) || null;
  }
  return out;
}

async function fetchWikipediaFallback(record, { signal } = {}) {
  const candidates = Array.from(
    new Set(
      [
        record.wikiTitle,
        cleanTitleForWikipedia(record.name),
        cleanTitleForWikipedia(record.shortName),
      ].filter(Boolean)
    )
  );

  for (const title of candidates) {
    try {
      const slug = encodeURIComponent(title.replace(/\s+/g, '_'));
      const res = await fetch(
        `https://en.wikipedia.org/api/rest_v1/page/summary/${slug}`,
        { signal, headers: { Accept: 'application/json' } }
      );
      if (!res.ok) continue;
      const data = await res.json();
      if (data.type === 'disambiguation' || !data.thumbnail?.source) continue;

      const existing = memoryCache.get(String(record.listEntry)) || {};
      const qid = existing.wikidataId || data.wikibase_item || null;
      const resolved = {
        ...existing,
        listEntry: String(record.listEntry),
        wikidataId: qid,
        wikidataUrl: qid ? `https://www.wikidata.org/wiki/${qid}` : null,
        wikipediaUrl: data.content_urls?.desktop?.page || existing.wikipediaUrl || null,
        label: data.title || record.name,
        extract: data.extract || null,
        thumbUrl: data.thumbnail.source,
        imageUrl: data.originalimage?.source || data.thumbnail.source,
        source: existing.wikidataId ? 'wikidata+wikipedia' : 'wikipedia-rest',
      };
      memoryCache.set(String(record.listEntry), resolved);
      return resolved;
    } catch (err) {
      if (err?.name === 'AbortError') throw err;
    }
  }
  return memoryCache.get(String(record.listEntry)) || null;
}

/**
 * Resolves Wikidata entity + Wikimedia Commons photograph for a single NHLE element.
 */
export async function fetchWikidataMediaForRecord(record, { signal } = {}) {
  if (!record?.listEntry) return null;
  const key = String(record.listEntry);

  const cached = memoryCache.get(key);
  if (cached?.imageUrl) return cached;

  if (inflightRequests.has(key)) {
    return inflightRequests.get(key);
  }

  const promise = (async () => {
    try {
      // Step 1: Query Wikidata directly by Historic England NHLE ID (P1216)
      if (/^\d+$/.test(key)) {
        const sparql = `
          SELECT ?item ?itemLabel ?image ?article WHERE {
            ?item wdt:P1216 "${key}" .
            OPTIONAL { ?item wdt:P18 ?image . }
            OPTIONAL {
              ?article schema:about ?item ;
                       schema:isPartOf <https://en.wikipedia.org/> .
            }
            SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
          } LIMIT 1
        `;
        const url = `https://query.wikidata.org/sparql?format=json&query=${encodeURIComponent(sparql)}`;
        const res = await fetch(url, {
          signal,
          headers: { Accept: 'application/sparql-results+json' },
        });

        if (res.ok) {
          const json = await res.json();
          const row = json?.results?.bindings?.[0];
          if (row) {
            const qid = row.item?.value?.split('/').pop() || null;
            const rawImg = row.image?.value || null;
            const entry = {
              listEntry: key,
              wikidataId: qid,
              wikidataUrl: qid ? `https://www.wikidata.org/wiki/${qid}` : null,
              wikipediaUrl: row.article?.value || null,
              label: row.itemLabel?.value || record.name,
              thumbUrl: toCommonsThumbUrl(rawImg, 480),
              imageUrl: toCommonsThumbUrl(rawImg, 1024),
              source: 'wikidata-p1216',
            };
            memoryCache.set(key, entry);
            if (entry.imageUrl) {
              persistCache();
              return entry;
            }
          }
        }
      }

      // Step 2: Wikipedia REST Summary fallback (also returns wikibase_item QID!)
      const wikiResult = await fetchWikipediaFallback(record, { signal });
      persistCache();
      return wikiResult;
    } catch (err) {
      if (err?.name === 'AbortError') return null;
      return memoryCache.get(key) || null;
    } finally {
      inflightRequests.delete(key);
    }
  })();

  inflightRequests.set(key, promise);
  return promise;
}
