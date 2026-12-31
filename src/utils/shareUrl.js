import { HERITAGE_PACKS } from './heritagePacks';
import { DESIGNATION_ORDER } from './symbols';
import { RARITY_TIERS } from './rarity';
import { CURATED_TRAILS } from './taxonomy';

const CANONICAL_FALLBACK_URL = 'https://portableant.github.io/nhle-periodic-table/';

const VALID_PACK_IDS = new Set(HERITAGE_PACKS.map((p) => p.id));
const VALID_DESIGS = new Set(DESIGNATION_ORDER);
const VALID_RARITIES = new Set(RARITY_TIERS.map((r) => r.id));
const VALID_TRAILS = new Set(CURATED_TRAILS.map((t) => t.id));
const VALID_VIEWS = new Set(['specimen', 'family']);
const VALID_COLORS = new Set(['typology', 'designation', 'risk']);

export function getShareBaseUrl() {
  if (typeof window === 'undefined') return CANONICAL_FALLBACK_URL;
  if (window.location.protocol === 'file:') return CANONICAL_FALLBACK_URL;
  return `${window.location.origin}${window.location.pathname}`;
}

/**
 * Parses URL query parameters into initial application state so shared links
 * restore the exact Heritage Pack, filters, view mode, colour lens, opened NHLE site,
 * or even auto-run a shared Live NHLE postcode/keyword query.
 */
export function parseShareStateFromUrl(searchString) {
  const raw =
    typeof searchString === 'string'
      ? searchString
      : typeof window !== 'undefined'
      ? window.location.search
      : '';

  const params = new URLSearchParams(raw);

  const packParam = params.get('pack');
  const packId = packParam && VALID_PACK_IDS.has(packParam) ? packParam : null;

  const viewParam = params.get('view');
  const viewMode = viewParam && VALID_VIEWS.has(viewParam) ? viewParam : 'specimen';

  const colorParam = params.get('color');
  const colorMode = colorParam && VALID_COLORS.has(colorParam) ? colorParam : 'typology';

  const search = params.get('q') || '';
  const trailParam = params.get('trail');
  const trailId = trailParam && VALID_TRAILS.has(trailParam) ? trailParam : 'all';

  const designations = (params.get('desig') || '')
    .split(',')
    .map((s) => s.trim())
    .filter((s) => VALID_DESIGS.has(s));

  const rarityTiers = (params.get('rarity') || '')
    .split(',')
    .map((s) => s.trim())
    .filter((s) => VALID_RARITIES.has(s));

  const atRiskOnly = params.get('risk') === '1';
  const liveOnly = params.get('live') === '1';

  const siteEntry = (params.get('site') || '').replace(/[^0-9A-Za-z-]/g, '') || null;

  const livePlace = (params.get('livePlace') || '').trim() || null;
  const radiusRaw = Number(params.get('radius'));
  const liveRadiusKm = [2, 5, 10, 25].includes(radiusRaw) ? radiusRaw : 5;
  const liveKeyword = (params.get('liveKw') || '').trim() || null;

  const themeParam = params.get('theme');
  const darkMode =
    themeParam === 'dark' ? true : themeParam === 'light' ? false : null;

  return {
    packId,
    viewMode,
    colorMode,
    darkMode,
    siteEntry,
    livePlace,
    liveRadiusKm,
    liveKeyword,
    filters: {
      search,
      designations,
      atRiskOnly,
      liveOnly,
      rarityTiers,
      hiddenGroups: [],
      trailId,
    },
  };
}

/**
 * Serializes current table/site state into a clean, concise shareable URL.
 */
export function buildShareUrl(
  {
    packId,
    viewMode = 'specimen',
    colorMode = 'typology',
    filters = {},
    siteEntry = null,
    liveMeta = null,
  } = {},
  baseUrl = getShareBaseUrl()
) {
  const params = new URLSearchParams();

  if (liveMeta?.mode === 'radius' && liveMeta.place) {
    params.set('livePlace', liveMeta.place);
    if (liveMeta.radiusKm && liveMeta.radiusKm !== 5) {
      params.set('radius', String(liveMeta.radiusKm));
    }
  } else if (liveMeta?.mode === 'keyword' && liveMeta.keyword) {
    params.set('liveKw', liveMeta.keyword);
  } else if (packId && packId !== HERITAGE_PACKS[0].id) {
    params.set('pack', packId);
  }

  if (siteEntry) params.set('site', String(siteEntry));
  if (viewMode && viewMode !== 'specimen') params.set('view', viewMode);
  if (colorMode && colorMode !== 'typology') params.set('color', colorMode);
  if (filters.search?.trim()) params.set('q', filters.search.trim());
  if (filters.trailId && filters.trailId !== 'all') params.set('trail', filters.trailId);
  if (filters.designations?.length) params.set('desig', filters.designations.join(','));
  if (filters.rarityTiers?.length) params.set('rarity', filters.rarityTiers.join(','));
  if (filters.atRiskOnly) params.set('risk', '1');
  if (filters.liveOnly) params.set('live', '1');

  const qs = params.toString();
  return qs ? `${baseUrl}?${qs}` : baseUrl;
}

/**
 * Updates the browser address bar silently with history.replaceState so copying
 * the address bar always shares the current pack, filters, and inspected site.
 */
export function syncBrowserShareUrl(state) {
  if (typeof window === 'undefined' || window.location.protocol === 'file:') return;
  try {
    const fullUrl = buildShareUrl(state);
    const current = window.location.href;
    if (fullUrl !== current) {
      const u = new URL(fullUrl);
      window.history.replaceState(null, '', `${u.pathname}${u.search}${u.hash}`);
    }
  } catch {
    // ignore history restrictions in embedded frames
  }
}

export async function copyShareText(text) {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // fall through to textarea fallback
  }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    return ok;
  } catch {
    return false;
  }
}

export function buildSocialShareTargets({ url, title, text }) {
  const shareCopy = text || title;
  return {
    bluesky: `https://bsky.app/intent/compose?text=${encodeURIComponent(`${shareCopy}\n${url}`)}`,
    x: `https://twitter.com/intent/tweet?text=${encodeURIComponent(shareCopy)}&url=${encodeURIComponent(url)}`,
    linkedin: `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`,
    email: `mailto:?subject=${encodeURIComponent(title)}&body=${encodeURIComponent(`${shareCopy}\n\n${url}`)}`,
  };
}
