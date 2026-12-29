/**
 * Converts a British Ordnance Survey National Grid Reference (e.g. "SU 1224 4219")
 * to WGS84 latitude/longitude using Airy 1830 Transverse Mercator -> Helmert transform.
 * Used as an instant geographic anchor before/if live NHLE ArcGIS GeoJSON geometry arrives.
 */

const GRID_LETTERS = [
  ['SV', 'SW', 'SX', 'SY', 'SZ', 'TV', 'TW'],
  ['SQ', 'SR', 'SS', 'ST', 'SU', 'TQ', 'TR'],
  ['SL', 'SM', 'SN', 'SO', 'SP', 'TL', 'TM'],
  ['SF', 'SG', 'SH', 'SJ', 'SK', 'TF', 'TG'],
  ['SA', 'SB', 'SC', 'SD', 'SE', 'TA', 'TB'],
  ['NV', 'NW', 'NX', 'NY', 'NZ', 'OV', 'OW'],
  ['NQ', 'NR', 'NS', 'NT', 'NU', 'OQ', 'OR'],
  ['NL', 'NM', 'NN', 'NO', 'NP', 'OL', 'OM'],
  ['NF', 'NG', 'NH', 'NJ', 'NK', 'OF', 'OG'],
  ['NA', 'NB', 'NC', 'ND', 'NE', 'OA', 'OB'],
  ['HV', 'HW', 'HX', 'HY', 'HZ', 'JV', 'JW'],
  ['HQ', 'HR', 'HS', 'HT', 'HU', 'JQ', 'JR'],
  ['HL', 'HM', 'HN', 'HO', 'HP', 'JL', 'JM'],
];

const LETTER_OFFSETS = {};
GRID_LETTERS.forEach((row, rIdx) => {
  row.forEach((code, cIdx) => {
    LETTER_OFFSETS[code] = { e: cIdx * 100000, n: rIdx * 100000 };
  });
});

export function osGridRefToLatLng(gridRef) {
  if (!gridRef || typeof gridRef !== 'string') return null;
  const clean = gridRef.toUpperCase().replace(/\s+/g, '');
  const match = clean.match(/^([A-Z]{2})(\d{4,10})$/);
  if (!match) return null;

  const prefix = match[1];
  const digits = match[2];
  if (digits.length % 2 !== 0) return null;

  const offset = LETTER_OFFSETS[prefix];
  if (!offset) return null;

  const half = digits.length / 2;
  const scale = Math.pow(10, 5 - half);
  const E = offset.e + parseInt(digits.slice(0, half), 10) * scale + scale / 2;
  const N = offset.n + parseInt(digits.slice(half), 10) * scale + scale / 2;

  return osgbToWgs84(E, N);
}

function osgbToWgs84(E, N) {
  // Airy 1830 ellipsoid
  const a = 6377563.396;
  const b = 6356256.909;
  const F0 = 0.9996012717;
  const lat0 = (49 * Math.PI) / 180;
  const lon0 = (-2 * Math.PI) / 180;
  const N0 = -100000;
  const E0 = 400000;
  const e2 = 1 - (b * b) / (a * a);
  const n = (a - b) / (a + b);
  const n2 = n * n;
  const n3 = n2 * n;

  let lat = lat0;
  let M = 0;
  do {
    lat = (N - N0 - M) / (a * F0) + lat;
    const Ma = (1 + n + (5 / 4) * n2 + (5 / 4) * n3) * (lat - lat0);
    const Mb =
      (3 * n + 3 * n2 + (21 / 8) * n3) * Math.sin(lat - lat0) * Math.cos(lat + lat0);
    const Mc =
      ((15 / 8) * n2 + (15 / 8) * n3) *
      Math.sin(2 * (lat - lat0)) *
      Math.cos(2 * (lat + lat0));
    const Md =
      (35 / 24) * n3 * Math.sin(3 * (lat - lat0)) * Math.cos(3 * (lat + lat0));
    M = b * F0 * (Ma - Mb + Mc - Md);
  } while (Math.abs(N - N0 - M) >= 0.00001);

  const cosLat = Math.cos(lat);
  const sinLat = Math.sin(lat);
  const nu = (a * F0) / Math.sqrt(1 - e2 * sinLat * sinLat);
  const rho = (a * F0 * (1 - e2)) / Math.pow(1 - e2 * sinLat * sinLat, 1.5);
  const eta2 = nu / rho - 1;

  const tanLat = Math.tan(lat);
  const tan2 = tanLat * tanLat;
  const tan4 = tan2 * tan2;
  const tan6 = tan4 * tan2;
  const secLat = 1 / cosLat;

  const nu3 = nu * nu * nu;
  const nu5 = nu3 * nu * nu;
  const nu7 = nu5 * nu * nu;

  const VII = tanLat / (2 * rho * nu);
  const VIII = (tanLat / (24 * rho * nu3)) * (5 + 3 * tan2 + eta2 - 9 * tan2 * eta2);
  const IX = (tanLat / (720 * rho * nu5)) * (61 + 90 * tan2 + 45 * tan4);
  const X = secLat / nu;
  const XI = (secLat / (6 * nu3)) * (nu / rho + 2 * tan2);
  const XII = (secLat / (120 * nu5)) * (5 + 28 * tan2 + 24 * tan4);
  const XIIA = (secLat / (5040 * nu7)) * (61 + 662 * tan2 + 1320 * tan4 + 720 * tan6);

  const dE = E - E0;
  const dE2 = dE * dE;
  const dE3 = dE2 * dE;
  const dE4 = dE3 * dE;
  const dE5 = dE4 * dE;
  const dE6 = dE5 * dE;
  const dE7 = dE6 * dE;

  const latOsgb = lat - VII * dE2 + VIII * dE4 - IX * dE6;
  const lonOsgb = lon0 + X * dE - XI * dE3 + XII * dE5 - XIIA * dE7;

  // Helmert OSGB36 -> WGS84 (7-parameter datum shift)
  const sinPhi = Math.sin(latOsgb);
  const cosPhi = Math.cos(latOsgb);
  const sinLam = Math.sin(lonOsgb);
  const cosLam = Math.cos(lonOsgb);
  const v = a / Math.sqrt(1 - e2 * sinPhi * sinPhi);

  const x1 = v * cosPhi * cosLam;
  const y1 = v * cosPhi * sinLam;
  const z1 = (1 - e2) * v * sinPhi;

  const tx = 446.448;
  const ty = -125.157;
  const tz = 542.06;
  const s = -20.4894e-6;
  const rx = (0.1502 / 3600) * (Math.PI / 180);
  const ry = (0.247 / 3600) * (Math.PI / 180);
  const rz = (0.8421 / 3600) * (Math.PI / 180);

  const x2 = tx + (1 + s) * x1 - rz * y1 + ry * z1;
  const y2 = ty + rz * x1 + (1 + s) * y1 - rx * z1;
  const z2 = tz - ry * x1 + rx * y1 + (1 + s) * z1;

  // WGS84 ellipsoid
  const a2 = 6378137.0;
  const b2 = 6356752.314245;
  const e2_2 = 1 - (b2 * b2) / (a2 * a2);
  const p = Math.sqrt(x2 * x2 + y2 * y2);
  let phi = Math.atan2(z2, p * (1 - e2_2));
  for (let i = 0; i < 6; i += 1) {
    const v2 = a2 / Math.sqrt(1 - e2_2 * Math.sin(phi) * Math.sin(phi));
    phi = Math.atan2(z2 + e2_2 * v2 * Math.sin(phi), p);
  }
  const lam = Math.atan2(y2, x2);

  return {
    lat: +((phi * 180) / Math.PI).toFixed(6),
    lng: +((lam * 180) / Math.PI).toFixed(6),
  };
}
