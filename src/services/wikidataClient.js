/**
 * Zero-backend Wikidata & Wikimedia Commons image + entity resolver for NHLE sites.
 * 1) Resolves strictly by Historic England List Entry Number (Wikidata property P1216) via SPARQL,
 *    querying all non-deprecated P1216 statements and deterministically selecting the best matching
 *    Wikidata item & Wikimedia Commons P18 photograph when multiple items/images exist.
 * 2) When a P1216-matched Wikidata item lacks P18, checks ONLY that exact item's linked English
 *    Wikipedia article(s) (guaranteed same QID) — never hijacking a P1216 match with unrelated
 *    title-guessed Wikipedia pages.
 * 3) Only falls back to conservative Wikipedia title lookup if SPARQL succeeded and returned zero
 *    P1216 matches on Wikidata.
 * 4) Caches resolved results in memory + versioned localStorage (v2).
 */

const CACHE_STORAGE_KEY = 'nhle-wikidata-media-v2';
const LEGACY_CACHE_KEYS = ['nhle-wikidata-media-v1'];
const MAX_PERSISTED_ENTRIES = 450;

const memoryCache = new Map();
const inflightRequests = new Map();

const STOP_WORDS = new Set([
  'the', 'of', 'and', 'at', 'in', 'on', 'to', 'for', 'near', 'with', 'by', 'a', 'an', 'st', 'saint',
]);

const GENERIC_WIKI_TITLES = new Set([
  'castle', 'castle hill', 'town hall', 'clock tower', 'church', 'chapel', 'abbey', 'priory',
  'manor house', 'old house', 'windmill', 'watermill', 'bridge', 'lighthouse', 'barn',
  'the barn', 'the hall', 'the manor', 'the house', 'the lodge', 'the cottage', 'the priory',
  'the castle', 'the tower', 'the mill', 'the rectory', 'the vicarage', 'guildhall', 'market cross',
  'round barrow', 'bowl barrow', 'long barrow', 'roman villa', 'stone circle', 'hillfort',
  'moated site', 'fort', 'tower', 'lodge', 'hall', 'house', 'cottage', 'farmhouse', 'anne',
]);

// Hydrate from localStorage on module load & drop stale pre-v2 cache
try {
  if (typeof window !== 'undefined') {
    for (const oldKey of LEGACY_CACHE_KEYS) {
      window.localStorage.removeItem(oldKey);
    }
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
      if (count >= MAX_PERSISTED_ENTRIES) break;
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

function tokenize(text = '') {
  return new Set(
    String(text)
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter((w) => w.length > 2 && !STOP_WORDS.has(w))
  );
}

function labelOverlapScore(a = '', b = '') {
  const sa = tokenize(a);
  const sb = tokenize(b);
  if (sa.size === 0 || sb.size === 0) return 0;
  let inter = 0;
  for (const w of sa) if (sb.has(w)) inter += 1;
  return inter / Math.max(sa.size, sb.size);
}

function scoreImageUrl(rawUrl = '') {
  if (!rawUrl) return -1000;
  let filename = rawUrl.split('/').pop() || '';
  try {
    filename = decodeURIComponent(filename);
  } catch {
    // ignore malformed URI sequence
  }
  const lower = filename.toLowerCase();
  if (/\.(svg|pdf|djvu|ogg|ogv|webm|tif|tiff)$/.test(lower)) return -50;
  let score = /\.(jpe?g|webp)$/.test(lower) ? 15 : /\.png$/.test(lower) ? 5 : 0;
  if (/(plaque|plan|map|diagram|drawing|engraving|coat of arms|crest|logo)/.test(lower)) {
    score -= 8;
  }
  return score;
}

/**
 * Deterministically picks the best Wikidata binding for a given NHLE List Entry when
 * multiple Wikidata items or multiple P18 images share the same P1216 identifier.
 */
function selectBestWikidataBinding(
  rows = [],
  record = null,
  { thumbWidth = 420, imageWidth = 960 } = {}
) {
  if (!rows.length) return null;

  const targetName = record?.name || '';
  let bestRow = null;
  let bestScore = -Infinity;

  const allArticleUrls = new Set();
  const allQids = new Set();
  for (const row of rows) {
    if (row.article?.value) allArticleUrls.add(row.article.value);
    const q = row.item?.value?.split('/').pop();
    if (q) allQids.add(q);
  }

  for (const row of rows) {
    const rawImg = row.image?.value || null;
    const hasImg = Boolean(rawImg);
    const hasArticle = Boolean(row.article?.value);
    const rank = row.rank?.value || '';
    const label = row.itemLabel?.value || '';

    let score = 0;
    if (hasImg) score += 100 + scoreImageUrl(rawImg);
    if (hasArticle) score += 12;
    if (rank.endsWith('PreferredRank')) score += 4;
    if (targetName && label) {
      score += labelOverlapScore(targetName, label) * 10;
    }

    if (score > bestScore) {
      bestScore = score;
      bestRow = row;
    }
  }

  if (!bestRow) return null;

  const nhle = bestRow.nhle?.value || String(record?.listEntry || '');
  const qid = bestRow.item?.value?.split('/').pop() || null;
  const rawImg = bestRow.image?.value || null;
  const primaryArticle = bestRow.article?.value || Array.from(allArticleUrls)[0] || null;

  return {
    listEntry: nhle,
    wikidataId: qid,
    matchedQids: Array.from(allQids),
    wikidataUrl: qid ? `https://www.wikidata.org/wiki/${qid}` : null,
    wikipediaUrl: primaryArticle,
    articleUrls: Array.from(allArticleUrls),
    label: bestRow.itemLabel?.value || record?.name || null,
    thumbUrl: toCommonsThumbUrl(rawImg, thumbWidth),
    imageUrl: toCommonsThumbUrl(rawImg, imageWidth),
    source: 'wikidata-p1216',
    p1216Checked: true,
  };
}

async function queryWikidataSparql(sparql, { signal } = {}) {
  const url = `https://query.wikidata.org/sparql?format=json&query=${encodeURIComponent(sparql)}`;
  const maxAttempts = 2;

  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    if (signal?.aborted) {
      const abortErr = new Error('Aborted');
      abortErr.name = 'AbortError';
      throw abortErr;
    }
    const res = await fetch(url, {
      signal,
      headers: { Accept: 'application/sparql-results+json' },
    });
    if (res.ok) {
      return res.json();
    }
    if ((res.status === 429 || res.status >= 500) && attempt < maxAttempts - 1) {
      await new Promise((resolve) => setTimeout(resolve, 600 * (attempt + 1)));
      continue;
    }
    throw new Error(`Wikidata SPARQL HTTP ${res.status}`);
  }
  return null;
}

/**
 * Fetches a lead image strictly from a Wikidata-verified English Wikipedia article URL
 * (same Wikidata QID as the NHLE P1216 match).
 */
async function fetchImageFromLinkedWikipedia(entry, { signal } = {}) {
  const urls = Array.from(
    new Set([...(entry.articleUrls || []), entry.wikipediaUrl].filter(Boolean))
  );

  for (const artUrl of urls) {
    const match = String(artUrl).match(/\/wiki\/(.+)$/);
    if (!match) continue;
    const slug = match[1];
    try {
      const res = await fetch(
        `https://en.wikipedia.org/api/rest_v1/page/summary/${slug}`,
        { signal, headers: { Accept: 'application/json' } }
      );
      if (!res.ok) continue;
      const data = await res.json();
      if (data.type === 'disambiguation' || !data.thumbnail?.source) continue;
      const allowedQids = new Set(
        [...(entry.matchedQids || []), entry.wikidataId].filter(Boolean)
      );
      if (allowedQids.size > 0 && data.wikibase_item && !allowedQids.has(data.wikibase_item)) {
        // Guard against redirects pointing to a different Wikidata entity
        continue;
      }

      const resolvedQid = data.wikibase_item || entry.wikidataId || null;
      const upgraded = {
        ...entry,
        wikidataId: resolvedQid,
        wikidataUrl: resolvedQid ? `https://www.wikidata.org/wiki/${resolvedQid}` : entry.wikidataUrl,
        wikipediaUrl: data.content_urls?.desktop?.page || artUrl,
        extract: data.extract || entry.extract || null,
        thumbUrl: data.thumbnail.source,
        imageUrl: data.originalimage?.source || data.thumbnail.source,
        source: 'wikidata-p1216+wikipedia',
        p1216Checked: true,
      };
      memoryCache.set(String(entry.listEntry), upgraded);
      return upgraded;
    } catch (err) {
      if (err?.name === 'AbortError') throw err;
    }
  }
  return entry;
}

/**
 * Conservative Wikipedia REST summary fallback used ONLY when Wikidata SPARQL succeeded
 * and returned ZERO P1216 matches for an NHLE identifier.
 */
async function fetchConservativeWikipediaFallback(record, { signal } = {}) {
  const candidates = Array.from(
    new Set(
      [
        record.wikiTitle,
        cleanTitleForWikipedia(record.name),
      ].filter(Boolean)
    )
  ).filter((title) => {
    if (record.wikiTitle && title === record.wikiTitle) return true;
    const lower = title.toLowerCase();
    if (GENERIC_WIKI_TITLES.has(lower)) return false;
    // Require at least two meaningful words to avoid generic concept pages
    return tokenize(title).size >= 2;
  });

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

      const qid = data.wikibase_item || null;
      const resolved = {
        listEntry: String(record.listEntry),
        wikidataId: qid,
        wikidataUrl: qid ? `https://www.wikidata.org/wiki/${qid}` : null,
        wikipediaUrl: data.content_urls?.desktop?.page || null,
        label: data.title || record.name,
        extract: data.extract || null,
        thumbUrl: data.thumbnail.source,
        imageUrl: data.originalimage?.source || data.thumbnail.source,
        source: 'wikipedia-rest',
        p1216Checked: true,
      };
      memoryCache.set(String(record.listEntry), resolved);
      return resolved;
    } catch (err) {
      if (err?.name === 'AbortError') throw err;
    }
  }

  const empty = {
    listEntry: String(record.listEntry),
    wikidataId: null,
    wikidataUrl: null,
    wikipediaUrl: null,
    label: record.name,
    thumbUrl: null,
    imageUrl: null,
    source: 'none',
    p1216Checked: true,
  };
  memoryCache.set(String(record.listEntry), empty);
  return empty;
}

export function getCachedWikidataMedia(listEntry) {
  return memoryCache.get(String(listEntry)) || null;
}

/**
 * Batch-fetches Wikidata P1216 (NHLE List Entry) images for multiple entries via SPARQL.
 * Ideal for toggling "Photo Gallery Sheen" across the periodic table!
 */
export async function batchFetchWikidataByNhleIds(records = [], { signal } = {}) {
  const recordById = new Map();
  for (const r of records) {
    if (r?.listEntry) recordById.set(String(r.listEntry), r);
  }

  const missing = records.filter((r) => {
    const key = String(r?.listEntry || '');
    if (!/^\d+$/.test(key)) return false;
    const cached = memoryCache.get(key);
    return !cached || !cached.p1216Checked;
  });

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

  const sparqlSucceededIds = new Set();

  for (const chunk of chunks) {
    if (signal?.aborted) break;
    const values = chunk.map((r) => `"${String(r.listEntry)}"`).join(' ');
    const sparql = `
      SELECT ?nhle ?item ?itemLabel ?rank ?image ?article WHERE {
        VALUES ?nhle { ${values} }
        ?item p:P1216 ?stmt .
        ?stmt ps:P1216 ?nhle ;
              wikibase:rank ?rank .
        FILTER(?rank != wikibase:DeprecatedRank)
        OPTIONAL { ?item wdt:P18 ?image . }
        OPTIONAL {
          ?article schema:about ?item ;
                   schema:isPartOf <https://en.wikipedia.org/> .
        }
        SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
      }
    `;

    try {
      const json = await queryWikidataSparql(sparql, { signal });
      const bindings = json?.results?.bindings || [];

      for (const r of chunk) {
        sparqlSucceededIds.add(String(r.listEntry));
      }

      const grouped = new Map();
      for (const row of bindings) {
        const nhle = row.nhle?.value;
        if (!nhle) continue;
        if (!grouped.has(nhle)) grouped.set(nhle, []);
        grouped.get(nhle).push(row);
      }

      for (const [nhle, rows] of grouped.entries()) {
        const best = selectBestWikidataBinding(rows, recordById.get(nhle));
        if (best) {
          memoryCache.set(nhle, best);
        }
      }
    } catch (err) {
      if (err?.name === 'AbortError') throw err;
      // Do NOT fall back to title-guessing when SPARQL itself failed; leave uncached for clean retry
    }
  }

  persistCache();

  // Tier 2: For P1216-matched items without P18 that HAVE a linked enwiki article, check that exact article
  const linkedWikiQueue = [];
  // Tier 3: Only for records where SPARQL succeeded AND returned ZERO P1216 matches on Wikidata
  const unmatchedQueue = [];

  for (const id of sparqlSucceededIds) {
    const cached = memoryCache.get(id);
    if (cached) {
      if (!cached.thumbUrl && (cached.wikipediaUrl || cached.articleUrls?.length > 0)) {
        linkedWikiQueue.push(cached);
      }
    } else {
      const rec = recordById.get(id);
      if (rec) unmatchedQueue.push(rec);
    }
  }

  const concurrency = 6;
  for (let i = 0; i < linkedWikiQueue.length; i += concurrency) {
    if (signal?.aborted) break;
    await Promise.allSettled(
      linkedWikiQueue.slice(i, i + concurrency).map((entry) =>
        fetchImageFromLinkedWikipedia(entry, { signal })
      )
    );
  }

  for (let i = 0; i < unmatchedQueue.length; i += concurrency) {
    if (signal?.aborted) break;
    await Promise.allSettled(
      unmatchedQueue.slice(i, i + concurrency).map((rec) =>
        fetchConservativeWikipediaFallback(rec, { signal })
      )
    );
  }

  persistCache();

  const out = {};
  for (const r of records) {
    out[r.listEntry] = memoryCache.get(String(r.listEntry)) || null;
  }
  return out;
}

/**
 * Resolves Wikidata entity + Wikimedia Commons photograph for a single NHLE element.
 */
export async function fetchWikidataMediaForRecord(record, { signal } = {}) {
  if (!record?.listEntry) return null;
  const key = String(record.listEntry);

  const cached = memoryCache.get(key);
  if (cached?.p1216Checked) return cached;

  if (inflightRequests.has(key)) {
    return inflightRequests.get(key);
  }

  const promise = (async () => {
    try {
      // Step 1: Query Wikidata directly by Historic England NHLE ID (P1216) — all non-deprecated matches
      if (/^\d+$/.test(key)) {
        const sparql = `
          SELECT ?item ?itemLabel ?rank ?image ?article WHERE {
            ?item p:P1216 ?stmt .
            ?stmt ps:P1216 "${key}" ;
                  wikibase:rank ?rank .
            FILTER(?rank != wikibase:DeprecatedRank)
            OPTIONAL { ?item wdt:P18 ?image . }
            OPTIONAL {
              ?article schema:about ?item ;
                       schema:isPartOf <https://en.wikipedia.org/> .
            }
            SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
          }
        `;
        const json = await queryWikidataSparql(sparql, { signal });
        const bindings = json?.results?.bindings || [];

        if (bindings.length > 0) {
          let entry = selectBestWikidataBinding(bindings, record, {
            thumbWidth: 480,
            imageWidth: 1024,
          });
          if (entry) {
            memoryCache.set(key, entry);
            if (!entry.imageUrl && (entry.wikipediaUrl || entry.articleUrls?.length > 0)) {
              entry = await fetchImageFromLinkedWikipedia(entry, { signal });
            }
            persistCache();
            return entry;
          }
        }

        // SPARQL succeeded with ZERO P1216 matches -> conservative Wikipedia fallback only
        const wikiResult = await fetchConservativeWikipediaFallback(record, { signal });
        persistCache();
        return wikiResult;
      }

      const wikiResult = await fetchConservativeWikipediaFallback(record, { signal });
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
