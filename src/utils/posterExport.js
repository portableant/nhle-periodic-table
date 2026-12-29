import { DESIGNATION_SYMBOLS, getDesignationMeta } from './symbols';
import { GROUP_MAP, HERITAGE_GROUPS } from './taxonomy';

function escapeXml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function truncateText(text = '', maxLen = 19) {
  const s = String(text).trim();
  return s.length > maxLen ? `${s.slice(0, maxLen - 1).trim()}…` : s;
}

// In-memory cache of resized JPEG data URIs & inlined Google Fonts CSS for instant repeat SVG/PNG exports
const dataUriCache = new Map();
let cachedFontFaceCss = null;

const EXPORT_GOOGLE_FONTS_URL =
  'https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,700&family=Outfit:wght@400;600;700;800&family=Space+Grotesk:wght@600;700&display=swap';

function arrayBufferToBase64(buffer) {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

/**
 * Fetches Outfit, Space Grotesk, and Fraunces woff2 faces from Google Fonts and inlines
 * them as base64 @font-face rules (deduplicating shared variable font URLs and removing
 * font-display: swap so Canvas SVG->PNG rasterization never falls back to system fonts).
 */
async function preloadEmbeddedFonts({ timeoutMs = 6000 } = {}) {
  if (cachedFontFaceCss !== null) return cachedFontFaceCss;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const cssRes = await fetch(EXPORT_GOOGLE_FONTS_URL, {
      mode: 'cors',
      signal: controller.signal,
    });
    if (!cssRes.ok) return '';
    const rawCss = await cssRes.text();

    const blocks = rawCss.match(/\/\*[^*]*\*\/\s*@font-face\s*\{[^}]+\}|@font-face\s*\{[^}]+\}/g) || [];
    const latinBlocks = blocks.filter((blk) => {
      const comment = blk.match(/^\/\*([^*]*)\*\//);
      if (!comment) return true;
      return comment[1].trim().toLowerCase() === 'latin';
    });

    // Fetch each unique .woff2 URL only once (variable fonts share 1 URL across weights)
    const uniqueUrls = new Set();
    for (const block of latinBlocks) {
      const m = block.match(/url\((https:\/\/[^)]+\.woff2)\)/);
      if (m) uniqueUrls.add(m[1]);
    }

    const urlToDataUri = new Map();
    await Promise.all(
      Array.from(uniqueUrls).map(async (fontUrl) => {
        try {
          const fontRes = await fetch(fontUrl, {
            mode: 'cors',
            signal: controller.signal,
          });
          if (!fontRes.ok) return;
          const buf = await fontRes.arrayBuffer();
          urlToDataUri.set(fontUrl, `data:font/woff2;base64,${arrayBufferToBase64(buf)}`);
        } catch {
          // skip failed font fetch
        }
      })
    );

    const inlined = latinBlocks
      .map((block) => {
        const cleanBlock = block
          .replace(/^\/\*[^*]*\*\/\s*/, '')
          .replace(/font-display:\s*swap;?/gi, 'font-display: block;');
        const urlMatch = cleanBlock.match(/url\((https:\/\/[^)]+\.woff2)\)/);
        if (!urlMatch) return '';
        const dataUri = urlToDataUri.get(urlMatch[1]);
        if (!dataUri) return '';
        return cleanBlock.replace(urlMatch[1], dataUri);
      })
      .filter(Boolean)
      .join('\n');

    if (inlined) cachedFontFaceCss = inlined;
    return inlined;
  } catch {
    return '';
  } finally {
    clearTimeout(timer);
  }
}

async function fetchImageAsDataUri(url, { maxWidth = 260, maxHeight = 180, timeoutMs = 4500 } = {}) {
  if (!url) return null;
  if (dataUriCache.has(url)) return dataUriCache.get(url);

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(url, { mode: 'cors', signal: controller.signal });
    if (!res.ok) return null;
    const blob = await res.blob();
    const objUrl = URL.createObjectURL(blob);

    try {
      const img = await new Promise((resolve, reject) => {
        const image = new Image();
        image.crossOrigin = 'anonymous';
        image.onload = () => resolve(image);
        image.onerror = reject;
        image.src = objUrl;
      });

      const scale = Math.min(1, maxWidth / img.naturalWidth, maxHeight / img.naturalHeight);
      const w = Math.max(1, Math.round(img.naturalWidth * scale));
      const h = Math.max(1, Math.round(img.naturalHeight * scale));

      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, w, h);

      const dataUri = canvas.toDataURL('image/jpeg', 0.78);
      dataUriCache.set(url, dataUri);
      return dataUri;
    } finally {
      URL.revokeObjectURL(objUrl);
    }
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Collects all visible tile thumbnail URLs and inlines them concurrently as compact
 * base64 JPEG data URIs so both standalone SVG files and Canvas-rendered PNG posters
 * embed every card's Wikidata background photograph cleanly without tainted-canvas errors.
 */
async function preloadEmbeddedCardImages({
  matrix,
  visibleGroups,
  viewMode,
  hasActiveFilter,
  matchingIds,
  showCardPhotos,
  mediaByEntry,
}) {
  if (!showCardPhotos || !mediaByEntry) return {};

  const groups = visibleGroups.length > 0 ? visibleGroups : HERITAGE_GROUPS;
  const groupIds = new Set(groups.map((g) => g.id));
  const needed = new Map(); // listEntry -> thumbUrl

  for (const row of matrix.rows) {
    for (const cell of row.cells) {
      if (!groupIds.has(cell.groupId) || !cell.items.length) continue;

      if (viewMode === 'family') {
        const lead = cell.items[0];
        const url = mediaByEntry[lead?.listEntry]?.thumbUrl;
        if (lead && url) needed.set(lead.listEntry, url);
      } else {
        const ordered = hasActiveFilter
          ? [
              ...cell.items.filter((it) => matchingIds.has(it.listEntry)),
              ...cell.items.filter((it) => !matchingIds.has(it.listEntry)),
            ]
          : cell.items;
        for (const item of ordered.slice(0, 2)) {
          const url = mediaByEntry[item.listEntry]?.thumbUrl;
          if (url) needed.set(item.listEntry, url);
        }
      }
    }
  }

  const entries = Array.from(needed.entries());
  const resolved = {};
  const concurrency = 10;

  for (let i = 0; i < entries.length; i += concurrency) {
    const batch = entries.slice(i, i + concurrency);
    const results = await Promise.allSettled(
      batch.map(async ([listEntry, url]) => {
        const dataUri = await fetchImageAsDataUri(url);
        return [listEntry, dataUri];
      })
    );
    for (const outcome of results) {
      if (outcome.status === 'fulfilled' && outcome.value[1]) {
        resolved[outcome.value[0]] = outcome.value[1];
      }
    }
  }

  return resolved;
}

/**
 * Builds a clean, publication-grade vector SVG poster of the currently visible Periodic Table,
 * optionally embedding inlined Wikimedia Commons card background photographs.
 */
export function buildPeriodicTableSvg({
  matrix,
  visibleGroups,
  viewMode,
  colorMode,
  hasActiveFilter,
  matchingIds,
  stats,
  darkMode,
  sourceLabel,
  embeddedImages = {},
  embeddedFontsCss = '',
}) {
  const groups = visibleGroups.length > 0 ? visibleGroups : HERITAGE_GROUPS;
  const colWidth = 178;
  const rowHeight = viewMode === 'specimen' ? 124 : 98;
  const periodColWidth = 166;
  const padX = 34;
  const headerTop = 108;
  const colHeaderHeight = 58;
  const footerHeight = 68;

  const width = padX * 2 + periodColWidth + groups.length * colWidth;
  const height =
    headerTop + colHeaderHeight + matrix.rows.length * rowHeight + footerHeight;

  const bg = darkMode ? '#070b18' : '#f6f2ea';
  const surface = darkMode ? '#0f172a' : '#fffdf9';
  const border = darkMode ? '#1e293b' : '#d6d3d1';
  const textPrimary = darkMode ? '#f8fafc' : '#1c1917';
  const textMuted = darkMode ? '#94a3b8' : '#57534e';
  const emptyBg = darkMode ? '#0b1124' : '#efeae0';

  const getTileColor = (item, groupId) => {
    if (colorMode === 'risk') {
      if (item.atRisk) {
        return item.riskPriority === 'high' ? '#dc2626' : '#d97706';
      }
      return darkMode ? '#334155' : '#64748b';
    }
    if (colorMode === 'designation') {
      const d = getDesignationMeta(item.designation || item.dominantDesignation);
      return darkMode ? d.darkHex : d.hex;
    }
    const g = GROUP_MAP[groupId];
    return g ? (darkMode ? g.darkHex : g.hex) : '#475569';
  };

  const defs = [];
  const body = [];

  // Shared gradients for glossy photo scrim & specular sheen
  defs.push(
    `<linearGradient id="photo-scrim" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${darkMode ? '#070b18' : '#fffdf9'}" stop-opacity="${darkMode ? '0.42' : '0.45'}" />
      <stop offset="55%" stop-color="${darkMode ? '#0b1226' : '#fffdf9'}" stop-opacity="${darkMode ? '0.70' : '0.72'}" />
      <stop offset="100%" stop-color="${darkMode ? '#070b18' : '#fffdf9'}" stop-opacity="${darkMode ? '0.92' : '0.93'}" />
    </linearGradient>`
  );
  defs.push(
    `<linearGradient id="gloss-sheen" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#ffffff" stop-opacity="${darkMode ? '0.14' : '0.45'}" />
      <stop offset="42%" stop-color="#ffffff" stop-opacity="0.04" />
      <stop offset="65%" stop-color="#ffffff" stop-opacity="0" />
    </linearGradient>`
  );

  let clipCounter = 0;

  const pushPhotoBackground = (x, y, w, h, rx, dataUri) => {
    if (!dataUri) return;
    const clipId = `tile-clip-${clipCounter++}`;
    defs.push(
      `<clipPath id="${clipId}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" /></clipPath>`
    );
    body.push(
      `<g clip-path="url(#${clipId})">
        <image href="${dataUri}" x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="xMidYMid slice" opacity="${
          darkMode ? '0.48' : '0.42'
        }" />
        <rect x="${x}" y="${y}" width="${w}" height="${h}" fill="url(#photo-scrim)" />
      </g>`
    );
  };

  // Header Banner
  body.push(
    `<text x="${padX}" y="45" font-size="25" font-weight="700" font-family="'Fraunces', Georgia, serif" fill="${textPrimary}" letter-spacing="-0.02em">Periodic Table of Heritage — NHLE Structural DNA &amp; Rarity Explorer</text>`
  );
  const embeddedCount = Object.keys(embeddedImages).length;
  body.push(
    `<text x="${padX}" y="68" font-size="12.5" fill="${textMuted}">Historic England National Heritage List for England · View: ${escapeXml(
      viewMode === 'specimen' ? 'Specimen View' : 'Family Summary View'
    )} · Colour: ${escapeXml(colorMode)} · Showing ${stats.matching} of ${
      stats.total
    } elements (${stats.atRiskMatching} At Risk)${
      embeddedCount > 0 ? ` · ${embeddedCount} Wikimedia photos embedded` : ''
    }</text>`
  );
  body.push(
    `<text x="${width - padX}" y="44" text-anchor="end" font-size="11" font-family="Space Grotesk, sans-serif" fill="${textMuted}">${escapeXml(
      sourceLabel || 'NHLE'
    )}</text>`
  );
  body.push(
    `<line x1="${padX}" y1="88" x2="${width - padX}" y2="88" stroke="${border}" stroke-width="1" />`
  );

  // Corner header cell
  body.push(
    `<rect x="${padX}" y="${headerTop}" width="${periodColWidth - 8}" height="${
      colHeaderHeight - 8
    }" rx="8" fill="${surface}" stroke="${border}" />`
  );
  body.push(
    `<text x="${padX + 12}" y="${headerTop + 22}" font-size="10" font-weight="700" font-family="Space Grotesk, sans-serif" fill="${textMuted}">PERIOD × GROUP</text>`
  );
  body.push(
    `<text x="${padX + 12}" y="${headerTop + 39}" font-size="11" fill="${textMuted}">Era ↓  /  Typology →</text>`
  );

  // Group Column Headers
  groups.forEach((group, gIdx) => {
    const x = padX + periodColWidth + gIdx * colWidth;
    const accent = darkMode ? group.darkHex : group.hex;
    const counts = matrix.groupCounts[group.id] || { total: 0, matching: 0 };

    body.push(
      `<rect x="${x}" y="${headerTop}" width="${colWidth - 8}" height="${
        colHeaderHeight - 8
      }" rx="8" fill="${surface}" stroke="${border}" />`
    );
    body.push(
      `<rect x="${x}" y="${headerTop}" width="${colWidth - 8}" height="4" rx="2" fill="${accent}" />`
    );
    body.push(
      `<text x="${x + 10}" y="${headerTop + 22}" font-size="10" font-weight="700" font-family="Space Grotesk, sans-serif" fill="${accent}">GROUP ${group.roman}</text>`
    );
    body.push(
      `<text x="${x + colWidth - 18}" y="${headerTop + 22}" text-anchor="end" font-size="10" font-family="Space Grotesk, sans-serif" fill="${textMuted}">${counts.matching}/${counts.total}</text>`
    );
    body.push(
      `<text x="${x + 10}" y="${headerTop + 39}" font-size="12.5" font-weight="700" font-family="'Outfit', sans-serif" fill="${textPrimary}">${escapeXml(
        truncateText(group.shortName, 20)
      )}</text>`
    );
  });

  // Period Rows
  matrix.rows.forEach((row, rIdx) => {
    const y = headerTop + colHeaderHeight + rIdx * rowHeight;

    body.push(
      `<rect x="${padX}" y="${y}" width="${periodColWidth - 8}" height="${
        rowHeight - 8
      }" rx="8" fill="${surface}" stroke="${border}" />`
    );
    body.push(
      `<text x="${padX + 12}" y="${y + 22}" font-size="10" font-weight="700" font-family="Space Grotesk, sans-serif" fill="${textMuted}">${row.period.code} · ROW ${row.period.number}</text>`
    );
    body.push(
      `<text x="${padX + 12}" y="${y + 42}" font-size="13" font-weight="700" font-family="'Outfit', sans-serif" fill="${textPrimary}">${escapeXml(
        row.period.name
      )}</text>`
    );
    body.push(
      `<text x="${padX + 12}" y="${y + 59}" font-size="10.5" font-family="Space Grotesk, sans-serif" fill="${textMuted}">${escapeXml(
        row.period.span
      )}</text>`
    );
    body.push(
      `<text x="${padX + 12}" y="${y + rowHeight - 20}" font-size="10" font-family="Space Grotesk, sans-serif" fill="${textMuted}">${row.matchingCount} matching</text>`
    );

    groups.forEach((group, gIdx) => {
      const cell = row.cells.find((c) => c.groupId === group.id);
      const x = padX + periodColWidth + gIdx * colWidth;
      const cellW = colWidth - 8;
      const cellH = rowHeight - 8;

      if (!cell || cell.items.length === 0) {
        body.push(
          `<rect x="${x}" y="${y}" width="${cellW}" height="${cellH}" rx="8" fill="${emptyBg}" stroke="${border}" stroke-dasharray="3 3" opacity="0.55" />`
        );
        return;
      }

      if (viewMode === 'family') {
        const agg = cell.aggregate;
        const hasMatch = !hasActiveFilter || cell.matchingItems.length > 0;
        const opacity = hasMatch ? '1' : '0.18';
        const accent = getTileColor(agg, group.id);
        const riskColor = agg.riskPriority === 'high' ? '#dc2626' : '#d97706';
        const leadPhoto = embeddedImages[cell.items[0]?.listEntry] || null;

        body.push(`<g opacity="${opacity}">`);
        body.push(
          `<rect x="${x}" y="${y}" width="${cellW}" height="${cellH}" rx="8" fill="${surface}" />`
        );
        pushPhotoBackground(x, y, cellW, cellH, 8, leadPhoto);
        body.push(
          `<rect x="${x}" y="${y}" width="${cellW}" height="${cellH}" rx="8" fill="url(#gloss-sheen)" stroke="${
            agg.atRisk ? riskColor : accent
          }" stroke-width="${agg.atRisk ? 1.8 : 1.2}" />`
        );
        body.push(
          `<rect x="${x}" y="${y}" width="4.5" height="${cellH}" rx="2" fill="${accent}" />`
        );
        body.push(
          `<text x="${x + 12}" y="${y + 18}" font-size="10" font-family="Space Grotesk, sans-serif" fill="${textMuted}">${agg.cellIndex} · n=${agg.count}</text>`
        );
        body.push(
          `<text x="${x + cellW - 10}" y="${y + 18}" text-anchor="end" font-size="10" font-weight="700" font-family="Space Grotesk, sans-serif" fill="${accent}">R${agg.rarityScore}</text>`
        );
        body.push(
          `<text x="${x + cellW / 2}" y="${y + 52}" text-anchor="middle" font-size="24" font-weight="700" font-family="'Outfit', sans-serif" fill="${textPrimary}">${escapeXml(
            agg.dominantDesignation
          )}</text>`
        );
        body.push(
          `<text x="${x + 12}" y="${y + cellH - 12}" font-size="10" font-weight="600" fill="${textMuted}">${
            agg.atRiskCount > 0 ? `${agg.atRiskPct}% At Risk` : `${agg.count} site${agg.count > 1 ? 's' : ''}`
          }</text>`
        );
        body.push(`</g>`);
      } else {
        const ordered = hasActiveFilter
          ? [
              ...cell.items.filter((it) => matchingIds.has(it.listEntry)),
              ...cell.items.filter((it) => !matchingIds.has(it.listEntry)),
            ]
          : cell.items;
        const displayItems = ordered.slice(0, 2);
        const overflow = ordered.length - displayItems.length;
        const subH =
          displayItems.length === 1 ? cellH : Math.floor((cellH - 4) / 2);

        displayItems.forEach((item, sIdx) => {
          const sy = y + sIdx * (subH + 4);
          const isMatch = !hasActiveFilter || matchingIds.has(item.listEntry);
          const opacity = isMatch ? '1' : '0.16';
          const accent = getTileColor(item, group.id);
          const riskColor = item.riskPriority === 'high' ? '#dc2626' : '#d97706';
          const photoUri = embeddedImages[item.listEntry] || null;

          body.push(`<g opacity="${opacity}">`);
          body.push(
            `<rect x="${x}" y="${sy}" width="${cellW}" height="${subH}" rx="7" fill="${surface}" />`
          );
          pushPhotoBackground(x, sy, cellW, subH, 7, photoUri);
          body.push(
            `<rect x="${x}" y="${sy}" width="${cellW}" height="${subH}" rx="7" fill="url(#gloss-sheen)" stroke="${
              item.atRisk ? riskColor : accent
            }" stroke-width="${item.atRisk ? 1.8 : 1.1}" />`
          );
          body.push(
            `<rect x="${x}" y="${sy}" width="4.5" height="${subH}" rx="2" fill="${accent}" />`
          );
          if (item.atRisk) {
            body.push(
              `<polygon points="${x + cellW - 14},${sy} ${x + cellW},${sy} ${x + cellW},${
                sy + 14
              }" fill="${riskColor}" />`
            );
          }
          body.push(
            `<text x="${x + 11}" y="${sy + 15}" font-size="9.5" font-weight="600" font-family="Space Grotesk, sans-serif" fill="${textMuted}">#${item.atomicNumber}</text>`
          );
          body.push(
            `<text x="${x + cellW - (item.atRisk ? 18 : 9)}" y="${sy + 15}" text-anchor="end" font-size="9.5" font-weight="700" font-family="Space Grotesk, sans-serif" fill="${accent}">R${item.rarityScore}</text>`
          );
          if (displayItems.length === 1) {
            body.push(
              `<text x="${x + cellW / 2}" y="${sy + 58}" text-anchor="middle" font-size="25" font-weight="700" font-family="'Outfit', sans-serif" fill="${textPrimary}">${escapeXml(
                item.designation
              )}</text>`
            );
            body.push(
              `<text x="${x + 11}" y="${sy + subH - 22}" font-size="11" font-weight="700" fill="${textPrimary}">${escapeXml(
                truncateText(item.shortName || item.name, 22)
              )}</text>`
            );
            body.push(
              `<text x="${x + 11}" y="${sy + subH - 9}" font-size="9.5" fill="${textMuted}">${escapeXml(
                truncateText(item.county, 24)
              )}</text>`
            );
          } else {
            body.push(
              `<text x="${x + 11}" y="${sy + 35}" font-size="14.5" font-weight="700" font-family="'Outfit', sans-serif" fill="${textPrimary}">${escapeXml(
                item.designation
              )}</text>`
            );
            body.push(
              `<text x="${x + 56}" y="${sy + 34}" font-size="10.5" font-weight="700" fill="${textPrimary}">${escapeXml(
                truncateText(item.shortName || item.name, 16)
              )}</text>`
            );
            body.push(
              `<text x="${x + 11}" y="${sy + subH - 7}" font-size="9" fill="${textMuted}">${escapeXml(
                truncateText(item.county, 20)
              )}${sIdx === 1 && overflow > 0 ? ` (+${overflow} more)` : ''}</text>`
            );
          }
          body.push(`</g>`);
        });
      }
    });
  });

  // Footer Legend
  const footerY = height - footerHeight + 24;
  let legendX = padX;
  for (const sym of DESIGNATION_SYMBOLS) {
    const c = darkMode ? sym.darkHex : sym.hex;
    body.push(
      `<rect x="${legendX}" y="${footerY - 10}" width="10" height="10" rx="5" fill="${c}" />`
    );
    body.push(
      `<text x="${legendX + 15}" y="${footerY - 1}" font-size="10.5" font-weight="700" font-family="Space Grotesk, sans-serif" fill="${textPrimary}">${escapeXml(
        sym.code
      )}</text>`
    );
    body.push(
      `<text x="${legendX + 46}" y="${footerY - 1}" font-size="10" fill="${textMuted}">${escapeXml(
        sym.shortLabel
      )}</text>`
    );
    legendX += 140;
  }

  body.push(
    `<text x="${padX}" y="${height - 16}" font-size="10" fill="${textMuted}">Data: Historic England National Heritage List for England (NHLE, OGL v3.0) · Photography: Wikimedia Commons / Wikidata · Exported locally in-browser</text>`
  );

  const styleTag = embeddedFontsCss
    ? `<style type="text/css"><![CDATA[\n${embeddedFontsCss}\n]]></style>`
    : '';

  const svg = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" font-family="'Outfit', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif">`,
    styleTag,
    `<defs>${defs.join('\n')}</defs>`,
    `<rect width="${width}" height="${height}" fill="${bg}" />`,
    ...body,
    '</svg>',
  ].join('\n');

  return { svg, width, height };
}

export async function downloadSvgPoster(options) {
  const [embeddedImages, embeddedFontsCss] = await Promise.all([
    preloadEmbeddedCardImages(options),
    preloadEmbeddedFonts(),
  ]);
  const { svg } = buildPeriodicTableSvg({
    ...options,
    embeddedImages,
    embeddedFontsCss,
  });
  const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `nhle-periodic-table-${options.viewMode}.svg`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function downloadPngPoster(options) {
  const [embeddedImages, embeddedFontsCss] = await Promise.all([
    preloadEmbeddedCardImages(options),
    preloadEmbeddedFonts(),
  ]);
  const { svg, width, height } = buildPeriodicTableSvg({
    ...options,
    embeddedImages,
    embeddedFontsCss,
  });
  const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);

  try {
    const img = await new Promise((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = (err) => reject(err);
      image.src = url;
    });

    const scale = 2;
    const canvas = document.createElement('canvas');
    canvas.width = width * scale;
    canvas.height = height * scale;
    const ctx = canvas.getContext('2d');
    ctx.scale(scale, scale);
    ctx.drawImage(img, 0, 0);

    const pngUrl = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = pngUrl;
    a.download = `nhle-periodic-table-${options.viewMode}.png`;
    document.body.appendChild(a);
    a.click();
    a.remove();
  } finally {
    URL.revokeObjectURL(url);
  }
}
