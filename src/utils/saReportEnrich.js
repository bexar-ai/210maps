// On-demand resilient enrichment for 210maps 5-template address/neighborhood reports.
// Runs only the tiny HTTP/2 range reads (PMTiles z14 + column-pruned hyparquet) needed
// for the chosen report template, bounded by Promise.allSettled + 4s per-layer timeout.

import { parquetReadObjects } from 'hyparquet';
import { compressors } from 'hyparquet-compressors';
import { metersPerDegree, openParquet, parseWKB } from './saNeighborhood3d';
import { callTypePlain, humanCase } from './saPlainLanguage';
import { queryPmtilesPoint } from './saPmtilesLookup';
import { projectPoint } from './saProjections';
import { DEFAULT_REPORT_TEMPLATE, REPORT_TEMPLATES, getReportTemplate } from './saReportMeta';

export const DEFAULT_CATALOG_BASE = 'https://data.source.coop/isaaccorley/210maps';
export { DEFAULT_REPORT_TEMPLATE, REPORT_TEMPLATES, getReportTemplate };

export const LAYER_PATHS = {
  parcelsPm: 'zoning-land-use/txgio-bexar-parcels/txgio-bexar-parcels.pmtiles',
  hudFmr: 'economy-demographics/hud-fair-market-rents/hud-fair-market-rents.parquet',
  fccBroadband: 'infrastructure-utilities/fcc-bexar-broadband/fcc-bexar-broadband.parquet',
  fccBroadbandPm: 'infrastructure-utilities/fcc-bexar-broadband/fcc-bexar-broadband.pmtiles',
  teaSchools: 'city-services-permits/tea-bexar-school-ratings/tea-bexar-school-ratings.parquet',
  saraLomr: 'environment-agriculture/sara-lomr-flood-revisions/sara-lomr-flood-revisions.parquet',
  eaaWells: 'environment-agriculture/edwards-aquifer-wells-springs/edwards-aquifer-wells-springs.parquet',
  ssurgoPm: 'environment-agriculture/usda-ssurgo-soils/usda-ssurgo-soils.pmtiles',
  geologyPm: 'environment-agriculture/usgs-bexar-geology-karst/usgs-bexar-geology-karst.pmtiles',
  geologyPq: 'environment-agriculture/usgs-bexar-geology-karst/usgs-bexar-geology-karst.parquet',
  habitatPm: 'environment-agriculture/usfws-bexar-critical-habitat/usfws-bexar-critical-habitat.pmtiles',
  habitatPq: 'environment-agriculture/usfws-bexar-critical-habitat/usfws-bexar-critical-habitat.parquet',
  wetlandsPm: 'environment-agriculture/usfws-bexar-wetlands/usfws-bexar-wetlands.pmtiles',
  wetlandsPq: 'environment-agriculture/usfws-bexar-wetlands/usfws-bexar-wetlands.parquet',
  saraWatershedsPm: 'environment-agriculture/sara-watersheds/sara-watersheds.pmtiles',
  wbdWatershedsPm: 'environment-agriculture/txgio-wbd-watersheds/txgio-wbd-watersheds.pmtiles',
  usaceDams: 'environment-agriculture/usace-bexar-dams/usace-bexar-dams.parquet',
  saraWaterQuality: 'environment-agriculture/sara-water-quality-stations/sara-water-quality-stations.parquet',
  usdaFoodAccessPm: 'economy-demographics/usda-food-access/usda-food-access.pmtiles',
  usdaSnapMarkets: 'economy-demographics/usda-snap-farmers-markets/usda-snap-farmers-markets.parquet',
  sapdOffenses: 'public-safety/sapd-offenses/sapd-offenses.parquet',
  bcso30d: 'public-safety/bcso-incidents-30d/bcso-incidents-30d.parquet',
  muniCrimePm: 'public-safety/bexar-municipal-crime-rates-2025/bexar-municipal-crime-rates-2025.pmtiles',
  bcsoPatrolPm: 'public-safety/bcso-patrol-districts/bcso-patrol-districts.pmtiles',
  aampoCrashes: 'public-safety/aampo-severe-crashes/aampo-severe-crashes.parquet',
  esdFire: 'public-safety/bexar-esd-fire-stations/bexar-esd-fire-stations.parquet',
  haltSensors: 'environment-agriculture/bexar-halt-flood-sensors/bexar-halt-flood-sensors.parquet'
};

export const TEMPLATE_SOURCE_IDS = {
  overview: [
    'cosa-zoning',
    'fema-floodplains',
    'edwards-aquifer-zones',
    'usda-ssurgo-soils',
    'council-districts',
    'neighborhood-associations',
    'bexar-county-school-districts',
    'bexar-zip-codes',
    'census-tracts-equity-variables',
    'via-transit-stops',
    'sapd-calls-recent-7d',
    'service-calls-311',
    'building-permits'
  ],
  'real-estate': [
    'txgio-bexar-parcels',
    'cosa-zoning',
    'historic-districts',
    'fema-floodplains',
    'usda-ssurgo-soils',
    'building-permits',
    'hud-fair-market-rents',
    'fcc-bexar-broadband',
    'bexar-county-school-districts',
    'tea-bexar-school-ratings'
  ],
  'land-survey': [
    'fema-floodplains',
    'sara-lomr-flood-revisions',
    'edwards-aquifer-zones',
    'edwards-aquifer-wells-springs',
    'usda-ssurgo-soils',
    'usgs-bexar-geology-karst',
    'usfws-bexar-critical-habitat',
    'usfws-bexar-wetlands',
    'sara-watersheds',
    'txgio-wbd-watersheds',
    'usace-bexar-dams'
  ],
  agriculture: [
    'usda-ssurgo-soils',
    'edwards-aquifer-zones',
    'edwards-aquifer-wells-springs',
    'sara-watersheds',
    'txgio-wbd-watersheds',
    'sara-water-quality-stations',
    'fema-floodplains',
    'usace-bexar-dams',
    'usda-food-access',
    'usda-snap-farmers-markets',
    'usda-cropland-2024',
    'txgio-bexar-naip-2024'
  ],
  'crime-safety': [
    'bexar-municipal-crime-rates-2025',
    'sapd-calls-recent-7d',
    'sapd-offenses',
    'bcso-incidents-30d',
    'bcso-patrol-districts',
    'aampo-severe-crashes',
    'sapd-districts',
    'fire-stations',
    'bexar-esd-fire-stations',
    'bexar-halt-flood-sensors'
  ]
};

export const IMAGERY_CATALOG_LINKS = {
  cropland: {
    id: 'usda-cropland-2024',
    title: 'USDA 2024 Cropland Data Layer (30m)',
    url: 'https://210maps.com/#/environment-agriculture/usda-cropland-2024/collection.json'
  },
  naip: {
    id: 'txgio-bexar-naip-2024',
    title: 'TxGIO 2024 NAIP Aerial Imagery',
    url: 'https://210maps.com/#/environment-agriculture/txgio-bexar-naip-2024/collection.json'
  }
};

export const DPS_SEX_OFFENDER_URL = 'https://publicsite.dps.texas.gov/SexOffenderRegistry';

export function withTimeout(promise, ms = 4000, label = 'query') {
  let timer = null;
  return new Promise((resolve, reject) => {
    timer = setTimeout(() => reject(new Error(`${label} timed out after ${ms}ms`)), ms);
    Promise.resolve(promise).then(
      val => {
        clearTimeout(timer);
        resolve(val);
      },
      err => {
        clearTimeout(timer);
        reject(err);
      }
    );
  });
}

export function haversineMiles(lat1, lon1, lat2, lon2) {
  if (![lat1, lon1, lat2, lon2].every(Number.isFinite)) {
    return Number.POSITIVE_INFINITY;
  }
  const toRad = d => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2
    + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 3958.7613 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(Math.max(0, 1 - a)));
}

export function bboxDistanceMiles4326(bbox, lon, lat) {
  if (!bbox || !Number.isFinite(lon) || !Number.isFinite(lat)) {
    return Number.POSITIVE_INFINITY;
  }
  const xmin = Number(bbox.xmin);
  const xmax = Number(bbox.xmax);
  const ymin = Number(bbox.ymin);
  const ymax = Number(bbox.ymax);
  if (![xmin, xmax, ymin, ymax].every(Number.isFinite)) {
    return Number.POSITIVE_INFINITY;
  }
  const nearLon = Math.max(xmin, Math.min(xmax, lon));
  const nearLat = Math.max(ymin, Math.min(ymax, lat));
  if (nearLon === lon && nearLat === lat) {
    return 0;
  }
  return haversineMiles(lat, lon, nearLat, nearLon);
}

function pointInFlatRings(rings, px, py) {
  let inside = false;
  for (const r of rings) {
    for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) {
      const xi = r[i];
      const yi = r[i + 1];
      const xj = r[j];
      const yj = r[j + 1];
      if ((yi > py) !== (yj > py) && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) {
        inside = !inside;
      }
    }
  }
  return inside;
}

function distSqPointToSegment(px, py, ax, ay, bx, by) {
  const vx = bx - ax;
  const vy = by - ay;
  const wx = px - ax;
  const wy = py - ay;
  const lenSq = vx * vx + vy * vy;
  if (lenSq <= 0) {
    return wx * wx + wy * wy;
  }
  const t = Math.max(0, Math.min(1, (wx * vx + wy * vy) / lenSq));
  const dx = px - (ax + t * vx);
  const dy = py - (ay + t * vy);
  return dx * dx + dy * dy;
}

function minDistSqToRingMiles(coords, lon, lat, miLon, miLat) {
  let best = Number.POSITIVE_INFINITY;
  if (!coords || coords.length < 2) return best;
  if (coords.length === 2) {
    const dx = (coords[0] - lon) * miLon;
    const dy = (coords[1] - lat) * miLat;
    return dx * dx + dy * dy;
  }
  for (let i = 0; i < coords.length - 2; i += 2) {
    const d2 = distSqPointToSegment(
      0,
      0,
      (coords[i] - lon) * miLon,
      (coords[i + 1] - lat) * miLat,
      (coords[i + 2] - lon) * miLon,
      (coords[i + 3] - lat) * miLat
    );
    if (d2 < best) best = d2;
  }
  return best;
}

/**
 * Exact distance in miles from (lon, lat) in EPSG:4326 to a WKB geometry
 * (Point, LineString, Polygon, or Multi* collection). Returns 0 when inside a polygon.
 */
export function pointToWkbDistanceMiles4326(wkb, lon, lat) {
  if (!wkb || !Number.isFinite(lon) || !Number.isFinite(lat)) {
    return Number.POSITIVE_INFINITY;
  }
  let parts;
  try {
    parts = parseWKB(wkb);
  }
  catch {
    return Number.POSITIVE_INFINITY;
  }
  if (!Array.isArray(parts) || parts.length === 0) {
    return Number.POSITIVE_INFINITY;
  }
  const m = metersPerDegree(lat);
  const miLon = m.lon / 1609.344;
  const miLat = m.lat / 1609.344;
  let bestSq = Number.POSITIVE_INFINITY;

  for (const part of parts) {
    if (Array.isArray(part)) {
      if (pointInFlatRings(part, lon, lat)) {
        return 0;
      }
      for (const ring of part) {
        const d2 = minDistSqToRingMiles(ring, lon, lat, miLon, miLat);
        if (d2 < bestSq) bestSq = d2;
      }
    }
    else if (part instanceof Float64Array) {
      const d2 = minDistSqToRingMiles(part, lon, lat, miLon, miLat);
      if (d2 < bestSq) bestSq = d2;
    }
  }
  return Number.isFinite(bestSq) ? Math.sqrt(bestSq) : Number.POSITIVE_INFINITY;
}

function bboxCenter4326(row) {
  const lat = Number(row?.Latitude ?? row?.latitude);
  const lon = Number(row?.Longitude ?? row?.longitude);
  if (Number.isFinite(lat) && Number.isFinite(lon) && Math.abs(lat) <= 90 && Math.abs(lon) <= 180) {
    return { lat, lon };
  }
  const b = row?.bbox;
  if (!b) return null;
  const xmin = Number(b.xmin);
  const xmax = Number(b.xmax);
  const ymin = Number(b.ymin);
  const ymax = Number(b.ymax);
  if (![xmin, xmax, ymin, ymax].every(Number.isFinite)) return null;
  return { lat: (ymin + ymax) / 2, lon: (xmin + xmax) / 2 };
}

function toNum(v) {
  if (v === null || v === undefined || v === '') return null;
  if (typeof v === 'bigint') return Number(v);
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

function formatHighwayRoad(raw) {
  const s = String(raw || '').trim();
  if (!s) return '';
  const ih = s.match(/^IH0*(\d+\w*)$/i);
  if (ih) return `I-${ih[1]}`;
  const us = s.match(/^US0*(\d+\w*)$/i);
  if (us) return `US-${us[1]}`;
  const sl = s.match(/^SL0*(\d+\w*)$/i);
  if (sl) return `Loop ${sl[1]}`;
  const sh = s.match(/^SH0*(\d+\w*)$/i);
  if (sh) return `SH-${sh[1]}`;
  const fm = s.match(/^FM0*(\d+\w*)$/i);
  if (fm) return `FM ${fm[1]}`;
  return humanCase(s);
}

function roundMiles(m) {
  if (!Number.isFinite(m)) return null;
  if (m < 0.05) return 0;
  return Math.round(m * 100) / 100;
}

function cleanBase(catalogBaseUrl) {
  return String(catalogBaseUrl || DEFAULT_CATALOG_BASE).replace(/\/+$/, '');
}

function resolveUrl(base, entriesById, datasetId, fallbackRel, wantPm = false) {
  const entry = entriesById.get(datasetId);
  if (wantPm) {
    if (entry?.pmtilesUrl) return entry.pmtilesUrl;
    if (entry?.dataUrl && /\.parquet(\?.*)?$/i.test(entry.dataUrl)) {
      return entry.dataUrl.replace(/\.parquet(\?.*)?$/i, '.pmtiles$1');
    }
    return `${base}/${fallbackRel}`;
  }
  if (entry?.dataUrl) return entry.dataUrl;
  return `${base}/${fallbackRel}`;
}

function getRgBboxStats(rg) {
  const out = {};
  for (const col of rg.columns || []) {
    const path = (col.meta_data?.path_in_schema || []).join('.');
    const stats = col.meta_data?.statistics;
    if (!stats) continue;
    if (path === 'bbox.xmin') out.xmin = toNum(stats.min_value ?? stats.min);
    else if (path === 'bbox.xmax') out.xmax = toNum(stats.max_value ?? stats.max);
    else if (path === 'bbox.ymin') out.ymin = toNum(stats.min_value ?? stats.min);
    else if (path === 'bbox.ymax') out.ymax = toNum(stats.max_value ?? stats.max);
  }
  return out;
}

function rgMatchesBbox(rg, minLon, maxLon, minLat, maxLat) {
  const s = getRgBboxStats(rg);
  if (s.xmax != null && s.xmax < minLon) return false;
  if (s.xmin != null && s.xmin > maxLon) return false;
  if (s.ymax != null && s.ymax < minLat) return false;
  if (s.ymin != null && s.ymin > maxLat) return false;
  return true;
}

async function readParquetColumns(url, columns, { rgFilter = null, byteLength = null } = {}) {
  const { file, metadata } = await openParquet(url, byteLength);
  const rgs = metadata.row_groups || [];
  if (!rgFilter || rgs.length <= 1) {
    return parquetReadObjects({ file, metadata, compressors, columns, utf8: false });
  }
  const ranges = [];
  let rowOffset = 0;
  for (const rg of rgs) {
    const count = Number(rg.num_rows || 0);
    if (rgFilter(rg)) {
      const last = ranges[ranges.length - 1];
      if (last && last[1] === rowOffset) last[1] = rowOffset + count;
      else ranges.push([rowOffset, rowOffset + count]);
    }
    rowOffset += count;
  }
  if (ranges.length === 0) {
    return [];
  }
  const parts = await Promise.all(
    ranges.map(([rowStart, rowEnd]) =>
      parquetReadObjects({ file, metadata, compressors, columns, rowStart, rowEnd, utf8: false })
    )
  );
  return parts.flat();
}

function topCounts(map, limit = 5) {
  const entries = [...map.entries()].sort((a, b) => b[1] - a[1]);
  const items = entries.slice(0, limit).map(([label, n]) => ({ label, n }));
  const other = entries.slice(limit).reduce((sum, [, n]) => sum + n, 0);
  return { items, other };
}

// ------------------------------------------------------------------ Layer Queries

async function queryParcel(base, entriesById, lon, lat) {
  const url = resolveUrl(base, entriesById, 'txgio-bexar-parcels', LAYER_PATHS.parcelsPm, true);
  const hits = await queryPmtilesPoint(url, lon, lat, { limit: 1, maxZoom: 14 });
  const hit = hits[0];
  if (!hit) return null;
  const mkt = toNum(hit.MKT_VALUE);
  const acres = toNum(hit.GIS_AREA);
  return {
    propId: hit.PROP_ID ? String(hit.PROP_ID).trim() : '',
    situsAddr: hit.SITUS_ADDR ? humanCase(hit.SITUS_ADDR) : '',
    landUseCode: hit.STAT_LAND_USE ? String(hit.STAT_LAND_USE).trim() : '',
    landUseGroup: hit.land_use_group ? String(hit.land_use_group).trim() : '',
    marketValue: mkt !== null && mkt > 0 ? mkt : null,
    area: acres !== null && acres > 0 ? acres : null,
    areaUnit: hit.GIS_AREA_UNIT ? String(hit.GIS_AREA_UNIT).trim() : 'Acres',
    legalDesc: hit.LEGAL_DESC ? String(hit.LEGAL_DESC).trim() : '',
    taxYear: toNum(hit.TAX_YEAR)
  };
}

async function queryHudFmr(base, entriesById, lon, lat, zip) {
  const url = resolveUrl(base, entriesById, 'hud-fair-market-rents', LAYER_PATHS.hudFmr, false);
  const rows = await readParquetColumns(url, [
    'ZCTA5', 'ZIP', 'SAFMR_0BR', 'SAFMR_1BR', 'SAFMR_2BR', 'SAFMR_3BR', 'SAFMR_4BR', 'bbox'
  ]);
  const cleanZip = String(zip || '').trim().slice(0, 5);
  let match = null;
  if (cleanZip) {
    match = rows.find(r => String(r.ZCTA5 || r.ZIP || '').trim().slice(0, 5) === cleanZip) || null;
  }
  if (!match) {
    let bestD = Number.POSITIVE_INFINITY;
    for (const r of rows) {
      const d = bboxDistanceMiles4326(r.bbox, lon, lat);
      if (d < bestD && d <= 2) {
        bestD = d;
        match = r;
      }
    }
  }
  if (!match) return null;
  return {
    zip: String(match.ZCTA5 || match.ZIP || cleanZip).trim(),
    br0: toNum(match.SAFMR_0BR),
    br1: toNum(match.SAFMR_1BR),
    br2: toNum(match.SAFMR_2BR),
    br3: toNum(match.SAFMR_3BR),
    br4: toNum(match.SAFMR_4BR)
  };
}

export function normalizeBroadbandHit(hit) {
  if (!hit) return null;
  return {
    totalBsls: toNum(hit.TotalBSLs),
    servedPct: toNum(hit.served_pct),
    fiberPct: toNum(hit.fiber_pct),
    providers: toNum(hit.UniqueProviders),
    fiberProviders: toNum(hit.UniqueProvidersFiber),
    tier: hit.broadband_tier ? String(hit.broadband_tier).trim() : ''
  };
}

export async function queryFccBroadband(base, entriesById, lon, lat, queryPoint = queryPmtilesPoint) {
  const pmUrl = resolveUrl(base, entriesById, 'fcc-bexar-broadband', LAYER_PATHS.fccBroadbandPm, true);
  try {
    const hits = await queryPoint(pmUrl, lon, lat, { limit: 1, maxZoom: 14 });
    if (hits?.[0]) {
      return normalizeBroadbandHit(hits[0]);
    }
  }
  catch {
    // Fall back to exact WKB geometry distance on Parquet if PMTiles is unavailable.
  }
  const entry = entriesById.get('fcc-bexar-broadband');
  const url = resolveUrl(base, entriesById, 'fcc-bexar-broadband', LAYER_PATHS.fccBroadband, false);
  const rows = await readParquetColumns(
    url,
    [
      'TotalBSLs', 'ServedBSLs', 'ServedBSLsFiber', 'UniqueProviders', 'UniqueProvidersFiber',
      'served_pct', 'fiber_pct', 'broadband_tier', 'bbox', 'geometry'
    ],
    { byteLength: entry?.bytes }
  );
  let best = null;
  let bestDist = Number.POSITIVE_INFINITY;
  for (const r of rows) {
    const bboxD = bboxDistanceMiles4326(r.bbox, lon, lat);
    if (bboxD > 1.5 || bboxD >= bestDist) continue;
    const d = r.geometry ? pointToWkbDistanceMiles4326(r.geometry, lon, lat) : bboxD;
    if (d < bestDist) {
      bestDist = d;
      best = r;
      if (d === 0) break;
    }
  }
  if (!best || bestDist > 1.5) return null;
  return normalizeBroadbandHit(best);
}

async function queryTeaSchools(base, entriesById, lon, lat) {
  const url = resolveUrl(base, entriesById, 'tea-bexar-school-ratings', LAYER_PATHS.teaSchools, false);
  const rows = await readParquetColumns(url, [
    'campus_name', 'district_name', 'school_type', 'grades_served',
    'overall_rating', 'overall_score', 'number_of_students', 'school_year', 'bbox'
  ]);
  const scored = [];
  for (const r of rows) {
    const pt = bboxCenter4326(r);
    if (!pt) continue;
    const miles = haversineMiles(lat, lon, pt.lat, pt.lon);
    if (miles <= 5) {
      scored.push({
        name: humanCase(r.campus_name || ''),
        district: humanCase(r.district_name || ''),
        type: String(r.school_type || '').trim(),
        grades: String(r.grades_served || '').trim(),
        rating: String(r.overall_rating || '').trim() || 'NR',
        score: toNum(r.overall_score),
        students: toNum(r.number_of_students),
        year: r.school_year ? String(r.school_year).trim() : '',
        miles: roundMiles(miles)
      });
    }
  }
  scored.sort((a, b) => a.miles - b.miles);
  return scored.slice(0, 5);
}

async function querySoilFull(base, entriesById, lon, lat) {
  const url = resolveUrl(base, entriesById, 'usda-ssurgo-soils', LAYER_PATHS.ssurgoPm, true);
  const hits = await queryPmtilesPoint(url, lon, lat, { limit: 1, maxZoom: 14 });
  const h = hits[0];
  if (!h) return null;
  return {
    name: h.muname ? String(h.muname).trim() : '',
    musym: h.musym ? String(h.musym).trim() : '',
    farmlandClass: h.farmlndcl ? String(h.farmlndcl).trim() : '',
    drainage: h.drclassdcd ? String(h.drclassdcd).trim() : '',
    hydroGroup: h.hydgrpdcd ? String(h.hydgrpdcd).trim() : '',
    floodFreq: h.flodfreqdcd ? String(h.flodfreqdcd).trim() : '',
    dwellingNoBasement: h.engdwobdcd ? String(h.engdwobdcd).trim() : '',
    dwellingWithBasement: h.engdwbdcd ? String(h.engdwbdcd).trim() : '',
    corrosionConcrete: h.corcon ? String(h.corcon).trim() : '',
    corrosionSteel: h.corsteel ? String(h.corsteel).trim() : '',
    taxOrder: h.taxorder ? String(h.taxorder).trim() : '',
    taxClass: h.taxclname ? String(h.taxclname).trim() : '',
    aws100: toNum(h.aws0100wta)
  };
}

async function querySaraLomr(base, entriesById, lon, lat) {
  const entry = entriesById.get('sara-lomr-flood-revisions');
  const url = resolveUrl(base, entriesById, 'sara-lomr-flood-revisions', LAYER_PATHS.saraLomr, false);
  const rows = await readParquetColumns(
    url,
    ['Case_No', 'Effec_Date', 'effective_year', 'Fld_Source', 'Community', 'area_acres', 'bbox', 'geometry'],
    { byteLength: entry?.bytes }
  );
  const nearby = [];
  for (const r of rows) {
    const bboxD = bboxDistanceMiles4326(r.bbox, lon, lat);
    if (bboxD > 1.05) continue;
    const d = r.geometry ? pointToWkbDistanceMiles4326(r.geometry, lon, lat) : bboxD;
    if (d <= 1.0) {
      nearby.push({
        caseNo: String(r.Case_No || '').trim(),
        effDate: String(r.Effec_Date || '').trim(),
        year: toNum(r.effective_year),
        source: String(r.Fld_Source || '').trim(),
        community: String(r.Community || '').trim(),
        miles: roundMiles(d),
        _d: d
      });
    }
  }
  nearby.sort((a, b) => a._d - b._d || (b.year || 0) - (a.year || 0));
  return {
    countWithin1Mi: nearby.length,
    nearest: nearby.slice(0, 3).map(({ _d, ...rest }) => rest)
  };
}

async function queryEaaWells(base, entriesById, lon, lat) {
  const url = resolveUrl(base, entriesById, 'edwards-aquifer-wells-springs', LAYER_PATHS.eaaWells, false);
  const rows = await readParquetColumns(url, [
    'SiteName', 'SiteType', 'SiteStatus', 'AquiferZone', 'LandElevationFt', 'bbox'
  ]);
  const nearby = [];
  for (const r of rows) {
    const pt = bboxCenter4326(r);
    if (!pt) continue;
    const d = haversineMiles(lat, lon, pt.lat, pt.lon);
    if (d <= 8) {
      nearby.push({
        name: String(r.SiteName || '').trim(),
        type: String(r.SiteType || '').trim(),
        status: String(r.SiteStatus || '').trim(),
        zone: String(r.AquiferZone || '').trim(),
        elevFt: toNum(r.LandElevationFt),
        miles: roundMiles(d)
      });
    }
  }
  nearby.sort((a, b) => a.miles - b.miles);
  return nearby.slice(0, 3);
}

async function queryGeologyKarst(base, entriesById, lon, lat) {
  const entry = entriesById.get('usgs-bexar-geology-karst');
  const pmUrl = resolveUrl(base, entriesById, 'usgs-bexar-geology-karst', LAYER_PATHS.geologyPm, true);
  const pqUrl = resolveUrl(base, entriesById, 'usgs-bexar-geology-karst', LAYER_PATHS.geologyPq, false);
  const [pmRes, pqRes] = await Promise.allSettled([
    queryPmtilesPoint(pmUrl, lon, lat, { limit: 3, maxZoom: 14 }),
    readParquetColumns(
      pqUrl,
      [
        'feature_layer', 'map_category', 'unit_code', 'unit_name', 'geologic_period',
        'karst_type', 'fault_type', 'bbox', 'geometry'
      ],
      { byteLength: entry?.bytes }
    )
  ]);
  const hits = pmRes.status === 'fulfilled' ? pmRes.value : [];
  const unitHit = hits.find(h => h.unit_name || h.unit_code) || hits[0] || null;
  let nearestKarst = null;
  let bestKarstDist = Number.POSITIVE_INFINITY;
  let nearestFault = null;
  let bestFaultDist = Number.POSITIVE_INFINITY;
  if (pqRes.status === 'fulfilled') {
    for (const r of pqRes.value) {
      const layer = String(r.feature_layer || '').toLowerCase();
      const isKarst = Boolean(r.karst_type) || layer.includes('karst');
      const isFault = Boolean(r.fault_type) || layer.includes('fault');
      if (!isKarst && !isFault) continue;
      const bboxD = bboxDistanceMiles4326(r.bbox, lon, lat);
      const maxNeeded = Math.max(
        isKarst ? Math.min(5, bestKarstDist) : 0,
        isFault ? Math.min(5, bestFaultDist) : 0
      );
      if (bboxD > maxNeeded + 0.05) continue;
      const d = r.geometry ? pointToWkbDistanceMiles4326(r.geometry, lon, lat) : bboxD;
      if (d > 5) continue;
      if (isKarst && d < bestKarstDist) {
        bestKarstDist = d;
        nearestKarst = {
          label: String(r.karst_type || r.map_category || r.unit_name || 'Karst zone').trim(),
          miles: roundMiles(d)
        };
      }
      if (isFault && d < bestFaultDist) {
        bestFaultDist = d;
        nearestFault = {
          label: String(r.fault_type || r.map_category || 'Geologic fault').trim(),
          miles: roundMiles(d)
        };
      }
    }
  }
  return {
    unitCode: unitHit?.unit_code ? String(unitHit.unit_code).trim() : '',
    unitName: unitHit?.unit_name ? String(unitHit.unit_name).trim() : '',
    period: unitHit?.geologic_period ? String(unitHit.geologic_period).trim() : '',
    category: unitHit?.map_category ? String(unitHit.map_category).trim() : '',
    nearestKarst,
    nearestFault
  };
}

async function queryCriticalHabitat(base, entriesById, lon, lat) {
  const entry = entriesById.get('usfws-bexar-critical-habitat');
  const pmUrl = resolveUrl(base, entriesById, 'usfws-bexar-critical-habitat', LAYER_PATHS.habitatPm, true);
  const pqUrl = resolveUrl(base, entriesById, 'usfws-bexar-critical-habitat', LAYER_PATHS.habitatPq, false);
  const [pmRes, pqRes] = await Promise.allSettled([
    queryPmtilesPoint(pmUrl, lon, lat, { limit: 2, maxZoom: 14 }),
    readParquetColumns(
      pqUrl,
      ['display_name', 'comname', 'species_group', 'listing_status', 'bbox', 'geometry'],
      { byteLength: entry?.bytes }
    )
  ]);
  const onSite = pmRes.status === 'fulfilled' && pmRes.value.length > 0 ? pmRes.value[0] : null;
  let nearest = null;
  let bestDist = Number.POSITIVE_INFINITY;
  if (pqRes.status === 'fulfilled') {
    for (const r of pqRes.value) {
      const bboxD = bboxDistanceMiles4326(r.bbox, lon, lat);
      if (bboxD > 10.05 || bboxD >= bestDist) continue;
      const d = r.geometry ? pointToWkbDistanceMiles4326(r.geometry, lon, lat) : bboxD;
      if (d < bestDist) {
        bestDist = d;
        nearest = {
          name: String(r.display_name || r.comname || 'Critical habitat').trim(),
          group: String(r.species_group || '').trim(),
          status: String(r.listing_status || '').trim(),
          miles: roundMiles(d)
        };
      }
    }
  }
  return {
    onSite: onSite ? String(onSite.display_name || onSite.comname || 'Designated critical habitat').trim() : '',
    nearest: nearest && bestDist <= 10 ? nearest : null
  };
}

async function queryWetlands(base, entriesById, lon, lat) {
  const entry = entriesById.get('usfws-bexar-wetlands');
  const pmUrl = resolveUrl(base, entriesById, 'usfws-bexar-wetlands', LAYER_PATHS.wetlandsPm, true);
  const pqUrl = resolveUrl(base, entriesById, 'usfws-bexar-wetlands', LAYER_PATHS.wetlandsPq, false);
  const dLat = 1.05 / 69.172;
  const dLon = dLat / Math.max(0.2, Math.cos((lat * Math.PI) / 180));
  const [pmRes, pqRes] = await Promise.allSettled([
    queryPmtilesPoint(pmUrl, lon, lat, { limit: 1, maxZoom: 14 }),
    readParquetColumns(pqUrl, ['WETLAND_TYPE', 'cowardin_system', 'ACRES', 'bbox', 'geometry'], {
      byteLength: entry?.bytes,
      rgFilter: rg => rgMatchesBbox(rg, lon - dLon, lon + dLon, lat - dLat, lat + dLat)
    })
  ]);
  const onSite = pmRes.status === 'fulfilled' && pmRes.value.length > 0 ? pmRes.value[0] : null;
  let countHalfMi = 0;
  let nearest = null;
  let bestDist = Number.POSITIVE_INFINITY;
  if (pqRes.status === 'fulfilled') {
    for (const r of pqRes.value) {
      const bboxD = bboxDistanceMiles4326(r.bbox, lon, lat);
      if (bboxD > 1.05) continue;
      const d = r.geometry ? pointToWkbDistanceMiles4326(r.geometry, lon, lat) : bboxD;
      if (d <= 0.5) countHalfMi++;
      if (d <= 1.0 && d < bestDist) {
        bestDist = d;
        nearest = {
          type: String(r.WETLAND_TYPE || 'Wetland').trim(),
          system: String(r.cowardin_system || '').trim(),
          acres: toNum(r.ACRES),
          miles: roundMiles(d)
        };
      }
    }
  }
  return {
    onSiteType: onSite ? String(onSite.WETLAND_TYPE || '').trim() : '',
    countWithinHalfMi: countHalfMi,
    nearest
  };
}

async function queryWatersheds(base, entriesById, lon, lat) {
  const saraUrl = resolveUrl(base, entriesById, 'sara-watersheds', LAYER_PATHS.saraWatershedsPm, true);
  const wbdUrl = resolveUrl(base, entriesById, 'txgio-wbd-watersheds', LAYER_PATHS.wbdWatershedsPm, true);
  const [saraRes, wbdRes] = await Promise.allSettled([
    queryPmtilesPoint(saraUrl, lon, lat, { limit: 1, maxZoom: 14 }),
    queryPmtilesPoint(wbdUrl, lon, lat, { limit: 1, maxZoom: 14 })
  ]);
  const sara = saraRes.status === 'fulfilled' ? saraRes.value[0] : null;
  const wbd = wbdRes.status === 'fulfilled' ? wbdRes.value[0] : null;
  if (!sara && !wbd) return null;
  return {
    saraBasin: sara?.Label ? String(sara.Label).trim() : '',
    saraAreaSqMi: toNum(sara?.AREA_SQMI),
    huc12Name: wbd?.name ? String(wbd.name).trim() : '',
    huc12: wbd?.huc12 ? String(wbd.huc12).trim() : '',
    huc8Name: wbd?.huc8_name ? String(wbd.huc8_name).trim() : ''
  };
}

async function queryUsaceDams(base, entriesById, lon, lat) {
  const url = resolveUrl(base, entriesById, 'usace-bexar-dams', LAYER_PATHS.usaceDams, false);
  const rows = await readParquetColumns(url, [
    'NAME', 'RIVER_OR_STREAM', 'HAZARD_POTENTIAL', 'PRIMARY_PURPOSE',
    'NID_HEIGHT', 'YEAR_COMPLETED', 'is_nrcs_watershed_dam', 'bbox'
  ]);
  const all = [];
  for (const r of rows) {
    const pt = bboxCenter4326(r);
    if (!pt) continue;
    const d = haversineMiles(lat, lon, pt.lat, pt.lon);
    all.push({
      name: String(r.NAME || '').trim(),
      stream: String(r.RIVER_OR_STREAM || '').trim(),
      hazard: String(r.HAZARD_POTENTIAL || '').trim(),
      purpose: String(r.PRIMARY_PURPOSE || '').trim(),
      heightFt: toNum(r.NID_HEIGHT),
      year: toNum(r.YEAR_COMPLETED),
      isNrcs: Boolean(r.is_nrcs_watershed_dam),
      miles: roundMiles(d)
    });
  }
  all.sort((a, b) => a.miles - b.miles);
  const nrcs = all.filter(d => d.isNrcs);
  return {
    nearest: all.slice(0, 3),
    nearestNrcs: nrcs.slice(0, 2),
    within5MiCount: all.filter(d => d.miles <= 5).length
  };
}

async function queryWaterQuality(base, entriesById, lon, lat) {
  const url = resolveUrl(base, entriesById, 'sara-water-quality-stations', LAYER_PATHS.saraWaterQuality, false);
  const rows = await readParquetColumns(url, [
    'station_desc', 'watershed_name', 'waterbody_name', 'has_live_telemetry',
    'live_ecoli_cfu_100ml', 'live_flow_cfs', 'bbox'
  ]);
  const list = [];
  for (const r of rows) {
    const pt = bboxCenter4326(r);
    if (!pt) continue;
    const d = haversineMiles(lat, lon, pt.lat, pt.lon);
    list.push({
      name: String(r.station_desc || '').trim(),
      waterbody: String(r.waterbody_name || '').trim(),
      watershed: String(r.watershed_name || '').trim(),
      live: Boolean(r.has_live_telemetry),
      ecoli: toNum(r.live_ecoli_cfu_100ml),
      flowCfs: toNum(r.live_flow_cfs),
      miles: roundMiles(d)
    });
  }
  list.sort((a, b) => a.miles - b.miles);
  return list.slice(0, 3);
}

async function queryFoodAccess(base, entriesById, lon, lat) {
  const url = resolveUrl(base, entriesById, 'usda-food-access', LAYER_PATHS.usdaFoodAccessPm, true);
  const hits = await queryPmtilesPoint(url, lon, lat, { limit: 1, maxZoom: 14 });
  const h = hits[0];
  if (!h) return null;
  return {
    tractName: h.tract_name ? String(h.tract_name).trim() : '',
    category: h.food_access_category ? String(h.food_access_category).trim() : '',
    lowIncome: Boolean(Number(h.LowIncomeTracts)),
    povertyRate: toNum(h.PovertyRate),
    medianFamilyIncome: toNum(h.MedianFamilyIncome)
  };
}

export function summarizeSnapMarketRows(rows, lon, lat) {
  const markets = [];
  let snapWithin2Mi = 0;
  for (const r of rows || []) {
    const pt = bboxCenter4326(r);
    if (!pt) continue;
    const d = haversineMiles(lat, lon, pt.lat, pt.lon);
    const snapAuth = String(r.snap_authorized || '').trim().toLowerCase() === 'yes';
    if (d <= 2 && snapAuth) snapWithin2Mi++;
    const src = String(r.source_dataset || '').trim();
    const storeType = String(r.store_type || '').trim();
    const isMarket = src === 'USDA Farmers Market' || /farmers?\s*market/i.test(storeType);
    if (d <= 8) {
      markets.push({
        name: humanCase(r.name || ''),
        type: storeType || src,
        address: humanCase(r.address || ''),
        isMarket,
        miles: roundMiles(d),
        _d: d
      });
    }
  }
  markets.sort((a, b) => a._d - b._d);
  const strip = ({ _d, ...rest }) => rest;
  const farmersMarkets = markets.filter(m => m.isMarket).slice(0, 3).map(strip);
  return {
    snapWithin2Mi,
    farmersMarkets,
    nearestRetailers: markets.slice(0, 3).map(strip)
  };
}

async function querySnapMarkets(base, entriesById, lon, lat) {
  const entry = entriesById.get('usda-snap-farmers-markets');
  const url = resolveUrl(base, entriesById, 'usda-snap-farmers-markets', LAYER_PATHS.usdaSnapMarkets, false);
  const rows = await readParquetColumns(
    url,
    ['source_dataset', 'name', 'store_type', 'address', 'snap_authorized', 'bbox'],
    { byteLength: entry?.bytes }
  );
  return summarizeSnapMarketRows(rows, lon, lat);
}

export function formatAgencyName(raw) {
  const s = String(raw || '').trim();
  if (!s) return '';
  if (/^BEXAR CO(?:UNTY)? SO$/i.test(s)) {
    return "Bexar County Sheriff's Office (BCSO)";
  }
  return humanCase(s)
    .replace(/\bPd\b/g, 'PD')
    .replace(/\bSo\b/g, 'SO')
    .replace(/\bBcso\b/g, 'BCSO')
    .replace(/\bTcole\b/g, 'TCOLE');
}

export function normalizeMunicipalCrime(h) {
  if (!h || (!h.municipality && !h.agency_name)) return null;
  const municipality = String(h.municipality || '').trim();
  const jurisdictionType = String(h.jurisdiction_type || '').trim();
  const isUnincorporated = /unincorporated/i.test(jurisdictionType) || /unincorporated/i.test(municipality);
  const isSanAntonio = /^san antonio$/i.test(municipality);
  const agencyName = String(h.agency_name || '').trim();

  const offenseCats = new Map();
  const catPairs = [
    ['Larceny / Theft', toNum(h.larceny)],
    ['Burglary', toNum(h.burglary)],
    ['Auto Theft', toNum(h.auto_theft)],
    ['Aggravated Assault', toNum(h.aggravated_assault)],
    ['Robbery', toNum(h.robbery)],
    ['Sexual Assault / Rape', toNum(h.rape)],
    ['Arson', toNum(h.arson)],
    ['Homicide', toNum(h.murder)],
    ['Human Trafficking', toNum(h.human_trafficking)]
  ];
  for (const [label, n] of catPairs) {
    if (n !== null && n > 0) {
      offenseCats.set(label, n);
    }
  }
  const { items, other } = topCounts(offenseCats, 4);

  return {
    municipality,
    jurisdictionType,
    isUnincorporated,
    isSanAntonio,
    ori: String(h.ori || '').trim(),
    agencyName,
    agencyLabel: formatAgencyName(agencyName),
    county: String(h.county || '').trim(),
    year: toNum(h.year) || 2025,
    population: toNum(h.population),
    offenses: toNum(h.offenses),
    ratePer100k: toNum(h.rate_per_100k),
    clearances: toNum(h.clearances),
    clearancePct: toNum(h.clearance_pct),
    arrests: toNum(h.arrests),
    monthsReported: toNum(h.months_reported),
    violentOffenses: toNum(h.violent_offenses),
    propertyOffenses: toNum(h.property_offenses),
    familyViolence: toNum(h.family_violence),
    tcoleStops: toNum(h.tcole_2025_stops),
    reportingStatus: String(h.reporting_status || '').trim(),
    offenseItems: items,
    offenseOther: other
  };
}

export function normalizeBcsoPatrolDistrict(h) {
  if (!h || (!h.Name && !h.Section_)) return null;
  const patrolRole = String(h.patrol_role || '').trim();
  const section = String(h.Section_ || '').trim();
  const isPrimary = /primary/i.test(patrolRole) || (section !== '' && !/san antonio/i.test(section));
  return {
    district: String(h.Name || '').trim(),
    nickName: String(h.Nick_Name || '').replace(/_/g, ' ').trim(),
    code: String(h.Code || '').trim(),
    section,
    battalion: String(h.Battalion || h.section_battalion || '').trim(),
    patrolRole,
    isPrimary
  };
}

export async function queryMunicipalCrime(base, entriesById, lon, lat, queryPoint = queryPmtilesPoint) {
  const url = resolveUrl(base, entriesById, 'bexar-municipal-crime-rates-2025', LAYER_PATHS.muniCrimePm, true);
  const hits = await queryPoint(url, lon, lat, { limit: 1, maxZoom: 14 });
  return normalizeMunicipalCrime(hits?.[0] || null);
}

export async function queryBcsoPatrolDistrict(base, entriesById, lon, lat, queryPoint = queryPmtilesPoint) {
  const url = resolveUrl(base, entriesById, 'bcso-patrol-districts', LAYER_PATHS.bcsoPatrolPm, true);
  const hits = await queryPoint(url, lon, lat, { limit: 1, maxZoom: 14 });
  return normalizeBcsoPatrolDistrict(hits?.[0] || null);
}

async function querySapdOffensesZip(base, entriesById, zip) {
  const cleanZip = String(zip || '').trim().slice(0, 5);
  if (!cleanZip) return null;
  const url = resolveUrl(base, entriesById, 'sapd-offenses', LAYER_PATHS.sapdOffenses, false);
  const rows = await readParquetColumns(
    url,
    ['Zip_Code', 'NIBRS_Code_Name', 'NIBRS_Crime_Against', 'Report_Date'],
    {
      rgFilter: rg => {
        const col = (rg.columns || []).find(
          c => (c.meta_data?.path_in_schema || []).join('.') === 'Zip_Code'
        );
        const stats = col?.meta_data?.statistics;
        if (!stats) return true;
        const minV = String(stats.min_value ?? stats.min ?? '').trim().slice(0, 5);
        const maxV = String(stats.max_value ?? stats.max ?? '').trim().slice(0, 5);
        if (minV && cleanZip < minV) return false;
        if (maxV && cleanZip > maxV) return false;
        return true;
      }
    }
  );
  const counts = new Map();
  const against = new Map();
  let total = 0;
  let minYear = 9999;
  let maxYear = 0;
  for (const r of rows) {
    if (String(r.Zip_Code || '').trim().slice(0, 5) !== cleanZip) continue;
    total++;
    const code = callTypePlain(r.NIBRS_Code_Name || 'Other');
    counts.set(code, (counts.get(code) || 0) + 1);
    const ag = humanCase(r.NIBRS_Crime_Against || '');
    if (ag) against.set(ag, (against.get(ag) || 0) + 1);
    const yr = r.Report_Date instanceof Date
      ? r.Report_Date.getUTCFullYear()
      : Number(String(r.Report_Date || '').slice(0, 4));
    if (yr >= 2000 && yr <= 2100) {
      if (yr < minYear) minYear = yr;
      if (yr > maxYear) maxYear = yr;
    }
  }
  if (!total) return null;
  const { items, other } = topCounts(counts, 5);
  const windowLabel = minYear <= maxYear ? `${minYear}–${maxYear} · ZIP ${cleanZip}` : `ZIP ${cleanZip}`;
  return {
    zip: cleanZip,
    total,
    windowLabel,
    items,
    other,
    byAgainst: Object.fromEntries(against)
  };
}

async function queryBcsoIncidents(base, entriesById, lon, lat) {
  const url = resolveUrl(base, entriesById, 'bcso-incidents-30d', LAYER_PATHS.bcso30d, false);
  const dLat = 1.05 / 69.172;
  const dLon = dLat / Math.max(0.2, Math.cos((lat * Math.PI) / 180));
  const rows = await readParquetColumns(
    url,
    ['Problem', 'PriorityNumber', 'Division', 'Latitude', 'Longitude', 'bbox'],
    {
      rgFilter: rg => rgMatchesBbox(rg, lon - dLon, lon + dLon, lat - dLat, lat + dLat)
    }
  );
  const counts = new Map();
  let total1Mi = 0;
  let totalQuarterMi = 0;
  let division = '';
  for (const r of rows) {
    const pt = bboxCenter4326(r);
    if (!pt) continue;
    const d = haversineMiles(lat, lon, pt.lat, pt.lon);
    if (d <= 1.0) {
      total1Mi++;
      if (d <= 0.25) totalQuarterMi++;
      if (!division && r.Division) division = humanCase(r.Division);
      const rawProb = String(r.Problem || 'Incident').replace(/\s*\^+\s*$/, '').trim();
      const label = callTypePlain(rawProb);
      counts.set(label, (counts.get(label) || 0) + 1);
    }
  }
  const { items, other } = topCounts(counts, 5);
  return {
    total1Mi,
    totalQuarterMi,
    windowLabel: 'rolling 30 days · 1 mi',
    division,
    items,
    other
  };
}

async function querySevereCrashes(base, entriesById, lon, lat) {
  const url = resolveUrl(base, entriesById, 'aampo-severe-crashes', LAYER_PATHS.aampoCrashes, false);
  const rows = await readParquetColumns(url, [
    'Year', 'Road', 'Intersecting_Road', 'Latitude', 'Longitude',
    'Total_K', 'Total_A', 'Pedestrian_K', 'Pedestrian_A', 'Pedalcyclist_K', 'Pedalcyclist_A', 'bbox'
  ]);
  let totalHalfMi = 0;
  let totalQuarterMi = 0;
  let fatal = 0;
  let serious = 0;
  let pedOrBike = 0;
  const roadCounts = new Map();
  let minYr = 9999;
  let maxYr = 0;
  for (const r of rows) {
    const pt = bboxCenter4326(r);
    if (!pt) continue;
    const d = haversineMiles(lat, lon, pt.lat, pt.lon);
    if (d <= 0.5) {
      totalHalfMi++;
      if (d <= 0.25) totalQuarterMi++;
      fatal += toNum(r.Total_K) || 0;
      serious += toNum(r.Total_A) || 0;
      pedOrBike += (toNum(r.Pedestrian_K) || 0)
        + (toNum(r.Pedestrian_A) || 0)
        + (toNum(r.Pedalcyclist_K) || 0)
        + (toNum(r.Pedalcyclist_A) || 0);
      const yr = toNum(r.Year);
      if (yr) {
        if (yr < minYr) minYr = yr;
        if (yr > maxYr) maxYr = yr;
      }
      const road = String(r.Road || '').trim();
      if (road && !/^not reported$/i.test(road)) {
        const cleanRoad = formatHighwayRoad(road);
        roadCounts.set(cleanRoad, (roadCounts.get(cleanRoad) || 0) + 1);
      }
    }
  }
  const { items, other } = topCounts(roadCounts, 4);
  return {
    totalHalfMi,
    totalQuarterMi,
    fatal,
    serious,
    pedOrBike,
    windowLabel: minYr <= maxYr ? `${minYr}–${maxYr} · ½ mi` : '2019–2024 · ½ mi',
    topRoads: items,
    otherRoads: other
  };
}

async function queryEsdFire(base, entriesById, lon, lat) {
  const entry = entriesById.get('bexar-esd-fire-stations');
  const url = resolveUrl(base, entriesById, 'bexar-esd-fire-stations', LAYER_PATHS.esdFire, false);
  const rows = await readParquetColumns(url, ['NAME', 'TYPE', 'ADDRESS', 'agency_type', 'bbox'], {
    byteLength: entry?.bytes
  });
  const proj = projectPoint(lon, lat);
  if (!proj) return null;
  let best = null;
  let bestMiles = Number.POSITIVE_INFINITY;
  for (const r of rows) {
    const name = String(r.NAME || '').trim();
    if (/fire\s*marshal/i.test(name)) continue;
    const b = r.bbox;
    if (!b) continue;
    const cx = (Number(b.xmin) + Number(b.xmax)) / 2;
    const cy = (Number(b.ymin) + Number(b.ymax)) / 2;
    if (!Number.isFinite(cx) || !Number.isFinite(cy)) continue;
    const miles = Math.hypot(cx - proj.x2278, cy - proj.y2278) / 5280;
    if (miles < bestMiles) {
      bestMiles = miles;
      best = {
        name,
        agency: String(r.TYPE || r.agency_type || '').trim(),
        address: String(r.ADDRESS || '').trim(),
        miles: roundMiles(miles)
      };
    }
  }
  return best && bestMiles <= 15 ? best : null;
}

async function queryHaltSensors(base, entriesById, lon, lat) {
  const url = resolveUrl(base, entriesById, 'bexar-halt-flood-sensors', LAYER_PATHS.haltSensors, false);
  const rows = await readParquetColumns(url, ['name', 'status', 'lastUpdated', 'bbox']);
  const list = [];
  for (const r of rows) {
    const pt = bboxCenter4326(r);
    if (!pt) continue;
    const d = haversineMiles(lat, lon, pt.lat, pt.lon);
    if (d <= 20) {
      list.push({
        name: String(r.name || '').trim(),
        status: toNum(r.status),
        lastUpdated: String(r.lastUpdated || '').trim(),
        miles: roundMiles(d)
      });
    }
  }
  list.sort((a, b) => a.miles - b.miles);
  return list.slice(0, 3);
}

// ------------------------------------------------------------------ Orchestrator

async function runTasks(taskMap, timeoutMs) {
  const keys = Object.keys(taskMap);
  const settled = await Promise.allSettled(
    keys.map(k => withTimeout(taskMap[k](), timeoutMs, k))
  );
  const result = {};
  const errors = {};
  for (let i = 0; i < keys.length; i++) {
    const key = keys[i];
    if (settled[i].status === 'fulfilled') {
      result[key] = settled[i].value;
    }
    else {
      result[key] = null;
      errors[key] = settled[i].reason?.message || 'Unavailable';
    }
  }
  return { result, errors };
}

/**
 * Fetches on-demand specialized datasets for the selected report template.
 * Always resolves cleanly (never throws on individual slow/offline datasets).
 */
export async function enrichReportData(templateId, {
  location,
  briefing = null,
  catalogBaseUrl = DEFAULT_CATALOG_BASE,
  entries = [],
  timeoutMs = 4000
} = {}) {
  const template = getReportTemplate(templateId);
  const lon = Number(location?.lon);
  const lat = Number(location?.lat);
  if (template.id === 'overview' || !Number.isFinite(lon) || !Number.isFinite(lat)) {
    return { templateId: template.id, extras: {}, errors: {} };
  }

  const base = cleanBase(catalogBaseUrl);
  const entriesById = new Map((entries || []).filter(e => e?.id).map(e => [e.id, e]));
  const zip = briefing?.zip || '';

  let taskMap = {};
  if (template.id === 'real-estate') {
    taskMap = {
      parcel: () => queryParcel(base, entriesById, lon, lat),
      hudFmr: () => queryHudFmr(base, entriesById, lon, lat, zip),
      broadband: () => queryFccBroadband(base, entriesById, lon, lat),
      teaSchools: () => queryTeaSchools(base, entriesById, lon, lat)
    };
  }
  else if (template.id === 'land-survey') {
    taskMap = {
      soilFull: () => querySoilFull(base, entriesById, lon, lat),
      lomr: () => querySaraLomr(base, entriesById, lon, lat),
      eaaWells: () => queryEaaWells(base, entriesById, lon, lat),
      geology: () => queryGeologyKarst(base, entriesById, lon, lat),
      habitat: () => queryCriticalHabitat(base, entriesById, lon, lat),
      wetlands: () => queryWetlands(base, entriesById, lon, lat),
      watersheds: () => queryWatersheds(base, entriesById, lon, lat),
      dams: () => queryUsaceDams(base, entriesById, lon, lat)
    };
  }
  else if (template.id === 'agriculture') {
    taskMap = {
      soilFull: () => querySoilFull(base, entriesById, lon, lat),
      eaaWells: () => queryEaaWells(base, entriesById, lon, lat),
      watersheds: () => queryWatersheds(base, entriesById, lon, lat),
      waterQuality: () => queryWaterQuality(base, entriesById, lon, lat),
      dams: () => queryUsaceDams(base, entriesById, lon, lat),
      foodAccess: () => queryFoodAccess(base, entriesById, lon, lat),
      snapMarkets: () => querySnapMarkets(base, entriesById, lon, lat)
    };
  }
  else if (template.id === 'crime-safety') {
    taskMap = {
      municipalCrime: () => queryMunicipalCrime(base, entriesById, lon, lat),
      bcsoPatrol: () => queryBcsoPatrolDistrict(base, entriesById, lon, lat),
      sapdOffenses: () => querySapdOffensesZip(base, entriesById, zip),
      bcso30d: () => queryBcsoIncidents(base, entriesById, lon, lat),
      severeCrashes: () => querySevereCrashes(base, entriesById, lon, lat),
      esdFire: () => queryEsdFire(base, entriesById, lon, lat),
      haltSensors: () => queryHaltSensors(base, entriesById, lon, lat)
    };
  }

  const { result, errors } = await runTasks(taskMap, timeoutMs);
  return {
    templateId: template.id,
    extras: result,
    errors
  };
}
