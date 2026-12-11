// Fast in-browser civic lookup engine for live "Around this address" briefings
// against Source Cooperative PMTiles & GeoParquet files (hyparquet Range GETs, zero backend).

import {
  buildBytesByKey,
  queryParquetBBox,
  querySharedNeighborhoodParquet,
  readParquetTable,
  readViaStopsTable
} from './saNeighborhood3d';
import { floodPlain } from './saPlainLanguage';
import { queryPmtilesPoint } from './saPmtilesLookup';
import { projectPoint } from './saProjections';

const DEFAULT_BASE = 'https://data.source.coop/isaaccorley/210maps';
const COSA_ZONING_REST =
  'https://services.arcgis.com/g1fRTDLeMgspWrYp/arcgis/rest/services/COSA_Zoning/FeatureServer/12/query';

let dbPromise = null;

// Joinable tabular datasets keyed by resolved civic area.
const ZIP_TABULAR_IDS = new Set([
  'sapd-offenses',
  'sapd-arrests',
  'sapd-calls-for-service',
  'safd-inspections',
  'safd-calls-for-service',
  'business-by-zip-code'
]);

const DISTRICT_TABULAR_IDS = new Set([
  'safd-calls-for-service',
  'safd-arson-investigations',
  'board-of-adjustments',
  'tree-variance-requests'
]);

const TRACT_TABULAR_IDS = new Set([
  'access-to-capital',
  'capital-data'
]);

// Core civic spatial layers always prioritized when inspecting a San Antonio address.
const CORE_LOCATION_IDS = new Set([
  'cosa-zoning',
  'txgio-bexar-parcels',
  'fema-bexar-buildings',
  'future-land-use',
  'council-districts',
  'neighborhood-associations',
  'bexar-zip-codes',
  'bexar-voter-precincts',
  'bexar-county-school-districts',
  'tea-public-schools',
  'historic-districts',
  'census-tracts-equity-variables',
  'fema-floodplains',
  'structures-in-floodplain',
  'bexar-halt-flood-sensors',
  'edwards-aquifer-zones',
  'sara-creeks-rivers',
  'sara-watersheds',
  'usda-ssurgo-soils',
  'usda-cropland-2024',
  'txgio-bexar-lidar-dem',
  'txgio-bexar-naip-2024',
  'via-transit-routes',
  'via-transit-stops',
  'service-calls-311',
  'building-permits',
  'building-permit-applications',
  'vacant-buildings',
  'affordable-housing-pipeline',
  'cosa-sidewalks',
  'pavements',
  'streets',
  'traffic-signs',
  'park-boundaries',
  'park-trails',
  'sapd-districts',
  'sapd-calls-recent-7d',
  'bcso-incidents-30d',
  'safd-areas-of-responsibility',
  'fire-stations',
  'library-branches',
  'addresses'
]);

// Citywide comparison or historical-only tables de-emphasized in location mode.
const CITYWIDE_ONLY_IDS = new Set([
  'gdp-satx-and-peers',
  'graduates-satx-and-peers',
  'peer-city-industry-data',
  'satx-industry-clusters',
  'covid-19-daily-surveillance',
  'covid-19-weekly-data',
  'covid-19-weekly-lab-testing',
  'covid-19-weekly-surveillance'
]);

const inspectionsZipCountCache = new Map();

export function warmDuckDB() {
  // Address lookups now run on lightweight hyparquet Range GETs shared with SaNeighborhood3d;
  // keep this export as a no-op so search focus never downloads the 9 MB DuckDB-WASM runtime.
}

export function getDuckDB() {
  if (dbPromise) {
    return dbPromise;
  }
  dbPromise = (async () => {
    const duckdb = await import('@duckdb/duckdb-wasm');
    const bundles = duckdb.getJsDelivrBundles();
    // Use eh (exception handling) single-threaded bundle: works on GitHub Pages without COOP/COEP.
    const bundle = bundles.eh || bundles.mvp;
    const workerUrl = URL.createObjectURL(
      new Blob([`importScripts("${bundle.mainWorker}");`], { type: 'text/javascript' })
    );
    const worker = new Worker(workerUrl);
    const logger = new duckdb.ConsoleLogger(duckdb.LogLevel.WARNING);
    const db = new duckdb.AsyncDuckDB(logger, worker);
    await db.instantiate(bundle.mainModule, bundle.pthreadWorker);
    URL.revokeObjectURL(workerUrl);
    // Force HTTP 206 Range reads instead of full-file GETs (75x speedup on large GeoParquets).
    await db.open({
      filesystem: {
        forceFullHTTPReads: false,
        allowFullHTTPReads: false
      }
    });

    const conn = await db.connect();
    try {
      await conn.query('SET enable_geoparquet_conversion = false;');
    }
    catch {
      // Older DuckDB builds ignore or default cleanly.
    }

    return { db, conn };
  })().catch(err => {
    dbPromise = null;
    throw err;
  });
  return dbPromise;
}

function crsKind(crs) {
  const text = String(crs || '');
  if (/2278/.test(text)) {
    return '2278';
  }
  if (/3857/.test(text)) {
    return '3857';
  }
  return '4326';
}

function pointDistanceMiles(bbox, crs, coords) {
  if (!bbox || !Number.isFinite(bbox.xmin) || !Number.isFinite(bbox.ymin)) {
    return Infinity;
  }
  const kind = crsKind(crs);
  if (kind === '2278') {
    return Math.hypot(bbox.xmin - coords.x2278, bbox.ymin - coords.y2278) / 5280;
  }
  if (kind === '3857') {
    const cosLat = Math.cos((coords.lat * Math.PI) / 180);
    return (Math.hypot(bbox.xmin - coords.x3857, bbox.ymin - coords.y3857) / 1609.34) * cosLat;
  }
  const cosLat = Math.cos((coords.lat * Math.PI) / 180);
  const dx = (bbox.xmin - coords.lon) * 69.172 * cosLat;
  const dy = (bbox.ymin - coords.lat) * 69.172;
  return Math.hypot(dx, dy);
}

function bboxForRadius(crs, coords, radiusMiles) {
  const kind = crsKind(crs);
  if (kind === '2278') {
    const r = radiusMiles * 5280;
    return { xmin: coords.x2278 - r, xmax: coords.x2278 + r, ymin: coords.y2278 - r, ymax: coords.y2278 + r };
  }
  if (kind === '3857') {
    const cosLat = Math.max(0.2, Math.cos((coords.lat * Math.PI) / 180));
    const r = (radiusMiles * 1609.34) / cosLat;
    return { xmin: coords.x3857 - r, xmax: coords.x3857 + r, ymin: coords.y3857 - r, ymax: coords.y3857 + r };
  }
  const cosLat = Math.max(0.2, Math.cos((coords.lat * Math.PI) / 180));
  const dLat = radiusMiles / 69.172;
  const dLon = dLat / cosLat;
  return { xmin: coords.lon - dLon, xmax: coords.lon + dLon, ymin: coords.lat - dLat, ymax: coords.lat + dLat };
}

function toTimestampMs(raw) {
  if (raw instanceof Date) {
    const t = raw.getTime();
    return Number.isNaN(t) ? null : t;
  }
  if (typeof raw === 'number' && Number.isFinite(raw)) {
    return raw > 1e11 ? raw : raw * 1000;
  }
  if (typeof raw === 'bigint') {
    const n = Number(raw);
    return n > 1e11 ? n : n * 1000;
  }
  if (typeof raw === 'string' && raw.trim()) {
    const t = Date.parse(raw);
    return Number.isNaN(t) ? null : t;
  }
  return null;
}

async function getInspectionsByZipMap(url, byteLength, signal) {
  if (inspectionsZipCountCache.has(url)) {
    return inspectionsZipCountCache.get(url);
  }
  const req = readParquetTable(url, byteLength, ['zip_code'], { signal })
    .then(rows => {
      const counts = new Map();
      for (const r of rows) {
        const z = sanitizeZip(r?.zip_code);
        if (z) {
          counts.set(z, (counts.get(z) || 0) + 1);
        }
      }
      return counts;
    })
    .catch(err => {
      inspectionsZipCountCache.delete(url);
      throw err;
    });
  inspectionsZipCountCache.set(url, req);
  return req;
}

export function pickField(row, candidates) {
  if (!row || typeof row !== 'object') {
    return null;
  }
  const entries = Object.entries(row);
  for (const name of candidates) {
    const wanted = name.toLowerCase();
    for (const [k, v] of entries) {
      if (k.toLowerCase() === wanted && v !== null && v !== undefined && String(v).trim() !== '') {
        return v;
      }
    }
  }
  return null;
}

function resolveOptionalLayer(layerById, base, id, defaultRelPath, defaultCrs = 'EPSG:4326') {
  const entry = layerById.get(id);
  if (!entry && layerById.size > 0) {
    return null;
  }
  return {
    entry: entry || null,
    url: entry?.dataUrl || `${base}/${defaultRelPath}`,
    crs: entry?.crs || defaultCrs
  };
}

function resolvePmtilesUrl(layerById, base, id, defaultRelPath, optional = false) {
  const entry = layerById.get(id);
  if (optional && !entry && layerById.size > 0) {
    return null;
  }
  if (entry?.pmtilesUrl) {
    return entry.pmtilesUrl;
  }
  if (entry?.dataUrl && /\.parquet(\?.*)?$/i.test(entry.dataUrl)) {
    return entry.dataUrl.replace(/\.parquet(\?.*)?$/i, '.pmtiles$1');
  }
  return `${base}/${defaultRelPath}`;
}

function pickWorstFloodRow(rows) {
  if (!Array.isArray(rows) || rows.length === 0) {
    return null;
  }
  const isHigh = row => {
    const sfha = String(pickField(row, ['SFHA_TF', 'SFHA']) || '').toUpperCase();
    const zone = String(pickField(row, ['FLD_ZONE', 'ZONE', 'FLOOD_ZONE']) || '');
    return sfha === 'T' || /^(A|AE|AH|AO|AR|V|VE)\b/i.test(zone);
  };
  return rows.find(isHigh) || rows[0];
}

async function fetchZoningFast(lon, lat, signal) {
  const params = new URLSearchParams({
    geometry: `${lon},${lat}`,
    geometryType: 'esriGeometryPoint',
    inSR: '4326',
    spatialRel: 'esriSpatialRelIntersects',
    outFields: 'Base,BaseDescription,SpecDistrict,SpecDistrictDescription,Zoning,CaseNo',
    returnGeometry: 'false',
    f: 'json'
  });
  const res = await fetch(`${COSA_ZONING_REST}?${params}`, { signal });
  if (!res.ok) {
    return null;
  }
  const data = await res.json();
  const attrs = data?.features?.[0]?.attributes;
  if (!attrs || !attrs.Base) {
    return null;
  }
  return {
    base: attrs.Base,
    baseDescription: attrs.BaseDescription || '',
    specDistrict: attrs.SpecDistrict || '',
    specDistrictDescription: attrs.SpecDistrictDescription || '',
    zoning: attrs.Zoning || attrs.Base,
    caseNo: attrs.CaseNo || ''
  };
}

function sanitizeZip(zip) {
  const match = String(zip || '').match(/\d{5}/);
  return match ? match[0] : null;
}

export async function lookupLocation(
  point,
  { catalogBaseUrl = DEFAULT_BASE, entries = [], onStage = null, signal = null } = {}
) {
  const base = catalogBaseUrl.replace(/\/+$/, '');
  const coords = projectPoint(point.lon, point.lat);
  const { lon, lat, x2278, y2278, x3857, y3857 } = coords;
  const layerById = new Map(
    (Array.isArray(entries) ? entries : [])
      .filter(e => e?.id)
      .map(e => [e.id, e])
  );

  // Presence-checked optional layers (queried only once present in index.json).
  const bexarZipPm = resolvePmtilesUrl(layerById, base, 'bexar-zip-codes', 'boundaries/bexar-zip-codes/bexar-zip-codes.pmtiles', false);
  const femaFloodPm = resolvePmtilesUrl(layerById, base, 'fema-floodplains', 'environment-agriculture/fema-floodplains/fema-floodplains.pmtiles', true);
  const aquiferPm = resolvePmtilesUrl(layerById, base, 'edwards-aquifer-zones', 'environment-agriculture/edwards-aquifer-zones/edwards-aquifer-zones.pmtiles', true);
  const soilsPm = resolvePmtilesUrl(layerById, base, 'usda-ssurgo-soils', 'environment-agriculture/usda-ssurgo-soils/usda-ssurgo-soils.pmtiles', true);
  const suburbanZoningPm = resolvePmtilesUrl(layerById, base, 'bexar-suburban-zoning', 'zoning-land-use/bexar-suburban-zoning/bexar-suburban-zoning.pmtiles', true);
  const viaStopsLayer = resolveOptionalLayer(layerById, base, 'via-transit-stops', 'transportation/via-transit-stops/via-transit-stops.parquet', 'EPSG:4326');
  const recentPoliceLayer = resolveOptionalLayer(layerById, base, 'sapd-calls-recent-7d', 'public-safety/sapd-calls-recent-7d/sapd-calls-recent-7d.parquet', 'EPSG:2278');
  const bytesByKey = buildBytesByKey(entries);

  const briefing = {
    coords,
    stage: 0,
    coverage: 'cosa',
    councilDistrict: null,
    neighborhoods: [],
    schoolDistrict: null,
    zip: sanitizeZip(point.postal),
    zipPop: null,
    historicDistrict: null,
    equityTract: null,
    sapdDistrict: null,
    safdArea: null,
    nearestFireStation: null,
    nearestLibrary: null,
    zoning: null,
    floodZone: null,
    aquiferZone: null,
    soilType: null,
    nearestBusStop: null,
    recentPoliceCalls: null,
    nearby311: null,
    nearbyPermits: null,
    businessesInZip: null,
    fireInspectionsInZip: null,
    topOffensesInZip: null
  };

  const isAborted = () => Boolean(signal?.aborted);
  const emit = stage => {
    briefing.stage = stage;
    if (!isAborted() && typeof onStage === 'function') {
      onStage({ ...briefing });
    }
  };

  // Fire fast CORS-clean CoSA REST zoning query immediately (~120ms) and emit
  // Stage 0.5 as soon as it resolves (skip UZROW flash until Stage 1 confirms jurisdiction).
  const zoningPromise = fetchZoningFast(lon, lat, signal)
    .then(async z => {
      const resolved = z || await queryPmtilesPoint(
        resolvePmtilesUrl(layerById, base, 'cosa-zoning', 'zoning-land-use/cosa-zoning/cosa-zoning.pmtiles'),
        lon,
        lat,
        { limit: 1, signal }
      ).then(rows => {
        const row = rows[0];
        if (!row?.Base) {
          return null;
        }
        return {
          base: row.Base,
          baseDescription: row.BaseDescription || '',
          specDistrict: row.SpecDistrict || '',
          specDistrictDescription: row.SpecDistrictDescription || '',
          zoning: row.Zoning || row.Base,
          caseNo: row.CaseNo || ''
        };
      }).catch(() => null);
      if (resolved && !isAborted() && String(resolved.base || '').toUpperCase() !== 'UZROW') {
        briefing.zoning = resolved;
        if (briefing.stage < 1) {
          emit(0.5);
        }
      }
      return resolved;
    })
    .catch(() => null);

  // Stage 1: All civic + risk polygon layers in parallel via z14 PMTiles (~28 KB, <1s).
  const stage1Queries = [
    queryPmtilesPoint(
      resolvePmtilesUrl(layerById, base, 'council-districts', 'boundaries/council-districts/council-districts.pmtiles'),
      lon,
      lat,
      { limit: 1, signal }
    ),
    queryPmtilesPoint(
      resolvePmtilesUrl(layerById, base, 'neighborhood-associations', 'boundaries/neighborhood-associations/neighborhood-associations.pmtiles'),
      lon,
      lat,
      { limit: 3, signal }
    ),
    queryPmtilesPoint(
      resolvePmtilesUrl(layerById, base, 'bexar-county-school-districts', 'boundaries/bexar-county-school-districts/bexar-county-school-districts.pmtiles'),
      lon,
      lat,
      { limit: 1, signal }
    ),
    queryPmtilesPoint(
      bexarZipPm,
      lon,
      lat,
      { limit: 1, signal }
    ),
    queryPmtilesPoint(
      resolvePmtilesUrl(layerById, base, 'historic-districts', 'zoning-land-use/historic-districts/historic-districts.pmtiles'),
      lon,
      lat,
      { limit: 2, signal }
    ),
    queryPmtilesPoint(
      resolvePmtilesUrl(layerById, base, 'census-tracts-equity-variables', 'economy-demographics/census-tracts-equity-variables/census-tracts-equity-variables.pmtiles'),
      lon,
      lat,
      { limit: 1, signal }
    ),
    queryPmtilesPoint(
      resolvePmtilesUrl(layerById, base, 'sapd-districts', 'public-safety/sapd-districts/sapd-districts.pmtiles'),
      lon,
      lat,
      { limit: 1, signal }
    ),
    queryPmtilesPoint(
      resolvePmtilesUrl(layerById, base, 'safd-areas-of-responsibility', 'public-safety/safd-areas-of-responsibility/safd-areas-of-responsibility.pmtiles'),
      lon,
      lat,
      { limit: 1, signal }
    ),
    femaFloodPm
      ? queryPmtilesPoint(femaFloodPm, lon, lat, { limit: 4, signal })
      : Promise.resolve([]),
    aquiferPm
      ? queryPmtilesPoint(aquiferPm, lon, lat, { limit: 1, signal })
      : Promise.resolve([]),
    soilsPm
      ? queryPmtilesPoint(soilsPm, lon, lat, { limit: 1, signal })
      : Promise.resolve([])
  ];

  const [s1, fastZoning] = await Promise.all([
    Promise.allSettled(stage1Queries),
    zoningPromise
  ]);
  if (isAborted()) {
    return briefing;
  }

  const pick = idx => (s1[idx]?.status === 'fulfilled' ? s1[idx].value : []);
  const distRes = s1[0];
  const distRow = distRes?.status === 'fulfilled' ? distRes.value[0] : null;
  if (distRow) {
    briefing.councilDistrict = {
      number: distRow.District,
      name: distRow.Name || '',
      sqMiles: distRow.SqMiles
    };
    briefing.coverage = 'cosa';
  }
  else if (distRes?.status === 'fulfilled') {
    briefing.coverage = 'suburban';
  }
  else {
    briefing.coverage = 'unknown';
  }
  briefing.neighborhoods = pick(1)
    .map(r => ({ name: r.Name, type: r.AssociationType || '' }))
    .filter(r => r.name);
  const schoolRow = pick(2)[0];
  if (schoolRow) {
    briefing.schoolDistrict = { name: schoolRow.SDName, code: schoolRow.SDCode || '' };
  }
  const zipRow = pick(3)[0];
  if (zipRow) {
    const rawZip = pickField(zipRow, ['ZIP_CODE', 'ZIP', 'ZIPCODE', 'ZCTA5CE20', 'ZCTA5', 'POSTAL', 'CODE']);
    if (rawZip) {
      briefing.zip = sanitizeZip(rawZip) || briefing.zip;
    }
    const rawPop = pickField(zipRow, ['TotPop2020', 'POPULATION', 'POP2020', 'POP']);
    if (rawPop !== null && Number.isFinite(Number(rawPop))) {
      briefing.zipPop = Number(rawPop);
    }
  }
  const histRow = pick(4)[0];
  if (histRow?.NAME) {
    briefing.historicDistrict = { name: histRow.NAME, acres: histRow.ACRES };
  }
  const tractRow = pick(5)[0];
  if (tractRow) {
    briefing.equityTract = {
      geoid: String(tractRow.GEOID || ''),
      name: String(tractRow.NAME || ''),
      equityScore: tractRow.OVERALL_EQUITY_SCORE,
      medianIncome: tractRow.MED_HSHLD_INCOME,
      population: tractRow.total_population
    };
  }
  const sapdRow = pick(6)[0];
  if (sapdRow) {
    briefing.sapdDistrict = { substation: sapdRow.SUBSTN || '', district: sapdRow.DISTRICT || '' };
  }
  const safdRow = pick(7)[0];
  if (safdRow?.NAME) {
    briefing.safdArea = safdRow.NAME;
  }
  const floodRow = pickWorstFloodRow(pick(8));
  if (floodRow) {
    const zone = pickField(floodRow, ['FLD_ZONE', 'ZONE', 'FLOOD_ZONE']);
    if (zone) {
      const subtype = String(pickField(floodRow, ['ZONE_SUBTY', 'SUBTYPE', 'DESCRIPTION']) || '');
      const sfha = String(pickField(floodRow, ['SFHA_TF', 'SFHA']) || '').toUpperCase();
      const bfeRaw = pickField(floodRow, ['STATIC_BFE', 'BFE']);
      const bfeNum = bfeRaw !== null ? Number(bfeRaw) : null;
      briefing.floodZone = {
        zone: String(zone),
        subtype,
        highRisk: sfha === 'T' || /^(A|AE|AH|AO|AR|V|VE)\b/i.test(String(zone)),
        bfe: Number.isFinite(bfeNum) && bfeNum > -9000 ? bfeNum : null
      };
    }
  }
  const aquiferRow = pick(9)[0];
  if (aquiferRow) {
    const name = pickField(aquiferRow, ['ZONE', 'AQUIFER_ZONE', 'ZONE_NAME', 'NAME', 'Name', 'LABEL', 'LabelName', 'TYPE', 'DESCRIPTION']);
    if (name) {
      briefing.aquiferZone = {
        name: String(name),
        detail: String(pickField(aquiferRow, ['DESCRIPTION', 'REGULATION', 'NOTES']) || '')
      };
    }
  }
  const soilRow = pick(10)[0];
  if (soilRow) {
    const name = pickField(soilRow, ['muname', 'MAP_UNIT_NAME', 'SOIL_NAME', 'NAME']);
    if (name) {
      const rawLep = pickField(soilRow, ['lep_r', 'LEP_R', 'lep', 'LEP']);
      const lepNum = rawLep !== null ? Number(rawLep) : null;
      briefing.soilType = {
        name: String(name),
        symbol: String(pickField(soilRow, ['musym', 'SYMBOL']) || ''),
        drainage: String(pickField(soilRow, ['drclassdcd', 'DRAINAGE_CLASS', 'DRAINAGE']) || ''),
        hydroGroup: String(pickField(soilRow, ['hydgrpdcd', 'HYDRO_GROUP']) || ''),
        farmland: String(pickField(soilRow, ['farmlndcl', 'FARMLAND_CLASS']) || ''),
        dwellingRating: String(pickField(soilRow, ['engdwobdcd', 'ENGDWOBDCD']) || ''),
        lep: Number.isFinite(lepNum) ? lepNum : null
      };
    }
  }
  if (briefing.coverage === 'suburban') {
    let subZoning = null;
    if (suburbanZoningPm) {
      const subRows = await queryPmtilesPoint(suburbanZoningPm, lon, lat, { limit: 1, signal }).catch(() => []);
      const row = subRows[0];
      if (row && (row.zone_code || row.zone_label)) {
        subZoning = {
          base: String(row.zone_code || ''),
          baseDescription: String(row.zone_label || row.zone_category || ''),
          specDistrict: '',
          specDistrictDescription: '',
          zoning: String(row.zone_code || row.zone_label || ''),
          caseNo: '',
          municipality: String(row.municipality || ''),
          source: 'suburban'
        };
      }
    }
    if (isAborted()) {
      return briefing;
    }
    if (subZoning) {
      briefing.zoning = subZoning;
    }
    else if (fastZoning && String(fastZoning.base || '').toUpperCase() === 'UZROW') {
      // Do not misreport overlapping CoSA highway ROW as San Antonio zoning inside a suburb.
      briefing.zoning = {
        base: 'OCL',
        baseDescription: 'Outside San Antonio city limits',
        specDistrict: '',
        specDistrictDescription: '',
        zoning: 'OCL',
        caseNo: ''
      };
    }
    else if (fastZoning) {
      briefing.zoning = fastZoning;
    }
  }
  else if (fastZoning) {
    briefing.zoning = fastZoning;
  }

  emit(1);

  // Stage 2 & 3: Shared hyparquet Range GETs (deduplicated with SaNeighborhood3d; zero DuckDB-WASM).
  const radiusFt = 1320;
  const radiusSq = radiusFt * radiusFt;
  const zipSafe = briefing.zip;
  const sharedOpts = { catalogBaseUrl: base, bytesByKey, signal };

  const fireEntry = layerById.get('fire-stations');
  const fireUrl = fireEntry?.dataUrl || `${base}/public-safety/fire-stations/fire-stations.parquet`;
  const bizEntry = layerById.get('business-by-zip-code');
  const bizUrl = bizEntry?.dataUrl || `${base}/economy-demographics/business-by-zip-code/business-by-zip-code.parquet`;
  const inspEntry = layerById.get('safd-inspections');
  const inspUrl = inspEntry?.dataUrl || `${base}/public-safety/safd-inspections/safd-inspections.parquet`;
  const libEntry = layerById.get('library-branches');
  const libUrl = libEntry?.dataUrl || `${base}/city-services-permits/library-branches/library-branches.parquet`;

  const stage2Queries = [
    // 0: 311 requests within 1/4 mi (shared with SaNeighborhood3d)
    querySharedNeighborhoodParquet('calls311', lon, lat, sharedOpts).then(res => {
      const near = [];
      let maxDt = null;
      for (const r of res.rows || []) {
        const b = r.bbox;
        if (!b) continue;
        const dx = b.xmin - x2278;
        const dy = b.ymin - y2278;
        if (dx * dx + dy * dy > radiusSq) continue;
        const dt = toTimestampMs(r.OPENEDDATETIME);
        if (dt !== null && (maxDt === null || dt > maxDt)) maxDt = dt;
        near.push({ typename: r.TYPENAME, dt });
      }
      const cutoff = maxDt !== null ? maxDt - 365 * 86400000 : null;
      const counts = new Map();
      let total = 0;
      for (const r of near) {
        if (cutoff !== null && r.dt !== null && r.dt < cutoff) continue;
        total++;
        const label = String(r.typename || 'Other');
        counts.set(label, (counts.get(label) || 0) + 1);
      }
      const items = Array.from(counts.entries())
        .map(([label, n]) => ({ label, n }))
        .sort((a, b) => b.n - a.n)
        .slice(0, 4);
      return { items, total, maxDt };
    }),
    // 1: Building permits within 1/4 mi (shared with SaNeighborhood3d)
    querySharedNeighborhoodParquet('permits', lon, lat, sharedOpts).then(res => {
      const near = [];
      let maxDt = null;
      for (const r of res.rows || []) {
        const b = r.bbox;
        if (!b) continue;
        const dx = b.xmin - x2278;
        const dy = b.ymin - y2278;
        if (dx * dx + dy * dy > radiusSq) continue;
        const dt = toTimestampMs(r['DATE ISSUED']);
        if (dt !== null && (maxDt === null || dt > maxDt)) maxDt = dt;
        const rawVal = r['DECLARED VALUATION'];
        const val = rawVal !== null && rawVal !== undefined && rawVal !== '' ? Number(rawVal) : 0;
        near.push({ type: r['PERMIT TYPE'], val: Number.isFinite(val) ? val : 0, dt });
      }
      const cutoff = maxDt !== null ? maxDt - 365 * 86400000 : null;
      const byType = new Map();
      let total = 0;
      let totalValuation = 0;
      for (const r of near) {
        if (cutoff !== null && r.dt !== null && r.dt < cutoff) continue;
        total++;
        totalValuation += r.val;
        const label = String(r.type || 'Other');
        const cur = byType.get(label) || { label, n: 0, valuation: 0 };
        cur.n++;
        cur.valuation += r.val;
        byType.set(label, cur);
      }
      const items = Array.from(byType.values())
        .sort((a, b) => b.n - a.n)
        .slice(0, 4);
      return { items, total, totalValuation, maxDt };
    }),
    // 2: Nearest SAFD fire station (9.6 KB table, cached per session)
    readParquetTable(fireUrl, fireEntry?.bytes, ['Name', 'Address', 'bbox'], { signal, cacheFullTable: true }).then(rows => {
      let best = null;
      let bestDist = Infinity;
      for (const r of rows || []) {
        if (!r?.Name || !r?.bbox) continue;
        const d = pointDistanceMiles(r.bbox, fireEntry?.crs || 'EPSG:3857', coords);
        if (d < bestDist) {
          bestDist = d;
          best = r;
        }
      }
      return best
        ? { name: String(best.Name), address: String(best.Address || ''), miles: Math.round(bestDist * 100) / 100 }
        : null;
    }),
    // 3: Businesses in ZIP (784 B table, cached per session)
    zipSafe
      ? readParquetTable(bizUrl, bizEntry?.bytes, ['ZipCode', 'Establishments'], { signal, cacheFullTable: true }).then(rows => {
          const hit = (rows || []).find(r => sanitizeZip(r?.ZipCode) === zipSafe);
          return hit ? Number(hit.Establishments) || null : null;
        })
      : Promise.resolve(null),
    // 4: SAFD fire inspections in ZIP (single column cached in ZIP->count Map)
    zipSafe
      ? getInspectionsByZipMap(inspUrl, inspEntry?.bytes, signal).then(map => map.get(zipSafe) || 0)
      : Promise.resolve(null),
    // 5: SAPD calls last 7 days within 1/4 mi (shared with SaNeighborhood3d when EPSG:2278)
    recentPoliceLayer
      ? (crsKind(recentPoliceLayer.crs) === '2278'
          ? querySharedNeighborhoodParquet('sapd7d', lon, lat, {
              ...sharedOpts,
              urlOverride: recentPoliceLayer.url,
              byteLengthOverride: recentPoliceLayer.entry?.bytes
            })
          : queryParquetBBox(
              recentPoliceLayer.url,
              recentPoliceLayer.entry?.bytes,
              bboxForRadius(recentPoliceLayer.crs, coords, 0.25),
              ['Category', 'ProblemType', 'ResponseDateText'],
              { signal }
            )
        ).then(res => {
          const rows = [];
          for (const r of res.rows || []) {
            if (pointDistanceMiles(r.bbox, recentPoliceLayer.crs, coords) <= 0.25) {
              rows.push(r);
            }
          }
          return rows;
        })
      : Promise.resolve([]),
    // 6: Nearest public library (18.4 KB table, cached per session)
    readParquetTable(libUrl, libEntry?.bytes, ['LibraryName', 'Address', 'bbox'], { signal, cacheFullTable: true }).then(rows => {
      let best = null;
      let bestDist = Infinity;
      for (const r of rows || []) {
        if (!r?.LibraryName || !r?.bbox) continue;
        const d = pointDistanceMiles(r.bbox, libEntry?.crs || 'EPSG:2278', coords);
        if (d < bestDist) {
          bestDist = d;
          best = r;
        }
      }
      return best
        ? { name: String(best.LibraryName), address: String(best.Address || ''), miles: Math.round(bestDist * 100) / 100 }
        : null;
    }),
    // 7: Nearest VIA bus stop (280 KB table cached once & shared with SaNeighborhood3d)
    viaStopsLayer
      ? readViaStopsTable(viaStopsLayer.url, viaStopsLayer.entry?.bytes, { signal }).then(rows => {
          let best = null;
          let bestDist = Infinity;
          for (const r of rows || []) {
            if (!r?.bbox) continue;
            const d = pointDistanceMiles(r.bbox, viaStopsLayer.crs, coords);
            if (d < bestDist) {
              bestDist = d;
              best = r;
            }
          }
          if (!best || !Number.isFinite(bestDist) || bestDist > 15) {
            return null;
          }
          const name = pickField(best, ['stop_name', 'NAME', 'STOPNAME']);
          if (!name) {
            return null;
          }
          return {
            name: String(name),
            code: String(pickField(best, ['stop_code', 'stop_id', 'STOP_ID']) || ''),
            routes: String(pickField(best, ['routes_served', 'routes', 'route_names', 'route_short_names']) || ''),
            routeCount: Number(pickField(best, ['route_count', 'num_routes'])) || null,
            miles: Math.round(bestDist * 100) / 100
          };
        })
      : Promise.resolve(null)
  ];

  const s2 = await Promise.allSettled(stage2Queries);
  if (isAborted()) {
    return briefing;
  }

  const formatWindowLabel = (maxDtRaw, defaultLabel = 'last 12 months') => {
    if (!maxDtRaw) {
      return defaultLabel;
    }
    const d = new Date(maxDtRaw);
    if (Number.isNaN(d.getTime())) {
      return defaultLabel;
    }
    const ageDays = (Date.now() - d.getTime()) / 86400000;
    if (ageDays > 45) {
      const monYear = d.toLocaleDateString('en-US', { month: 'short', year: 'numeric', timeZone: 'UTC' });
      return `12 months to ${monYear}`;
    }
    return defaultLabel;
  };

  const s2Patch = {};
  if (s2[0]?.status === 'fulfilled') {
    const { items, total, maxDt } = s2[0].value;
    const topSum = items.reduce((acc, r) => acc + r.n, 0);
    s2Patch.nearby311 = {
      total,
      totalTop: total,
      windowDays: 365,
      windowLabel: formatWindowLabel(maxDt, 'last 12 months'),
      topCategory: items[0]?.label || null,
      topCount: items[0]?.n || 0,
      items,
      other: Math.max(0, total - topSum)
    };
  }
  if (s2[1]?.status === 'fulfilled') {
    const { items, total, totalValuation, maxDt } = s2[1].value;
    const topSum = items.reduce((acc, r) => acc + r.n, 0);
    s2Patch.nearbyPermits = {
      total,
      totalTop: total,
      valuation: totalValuation,
      windowDays: 365,
      windowLabel: formatWindowLabel(maxDt, 'last 12 months'),
      topType: items[0]?.label || null,
      items,
      other: Math.max(0, total - topSum)
    };
  }
  if (s2[2]?.status === 'fulfilled' && s2[2].value) {
    s2Patch.nearestFireStation = s2[2].value;
  }
  if (s2[3]?.status === 'fulfilled' && s2[3].value !== null) {
    s2Patch.businessesInZip = s2[3].value;
  }
  if (s2[4]?.status === 'fulfilled' && s2[4].value !== null) {
    s2Patch.fireInspectionsInZip = s2[4].value;
  }
  if (s2[5]?.status === 'fulfilled' && s2[5].value.length > 0) {
    const rows = s2[5].value;
    const total = rows.length;
    const counts = new Map();
    for (const row of rows) {
      const label = pickField(row, ['ProblemType', 'Category', 'PROBLEM_TYPE', 'CALL_TYPE', 'TYPE']);
      if (label) {
        const key = String(label);
        counts.set(key, (counts.get(key) || 0) + 1);
      }
    }
    const sorted = Array.from(counts.entries())
      .map(([label, n]) => ({ label, n }))
      .sort((a, b) => b.n - a.n);
    const items = sorted.slice(0, 4);
    const topSum = items.reduce((acc, r) => acc + r.n, 0);
    s2Patch.recentPoliceCalls = {
      total,
      windowDays: 7,
      windowLabel: 'last 7 days',
      topType: items[0]?.label || null,
      topCount: items[0]?.n || 0,
      items,
      other: Math.max(0, total - topSum)
    };
  }
  if (s2[6]?.status === 'fulfilled' && s2[6].value) {
    s2Patch.nearestLibrary = s2[6].value;
  }
  if (s2[7]?.status === 'fulfilled' && s2[7].value) {
    s2Patch.nearestBusStop = s2[7].value;
  }
  Object.assign(briefing, s2Patch);

  emit(3);
  return briefing;
}

// Inline per-dataset answers shown under matching rows when a place is active,
// replacing repetitive "Covers this area" pills with concrete local facts.
const ROW_ANSWERS = {
  'cosa-zoning': b => (b?.zoning?.zoning ? `${b.zoning.zoning}${b.zoning.baseDescription ? ` · ${b.zoning.baseDescription.replace(/\s*\(Sec\.[^)]*\)/i, '').trim()}` : ''}` : null),
  'council-districts': b => (b?.councilDistrict ? `District ${b.councilDistrict.number}${b.councilDistrict.name ? ` (${b.councilDistrict.name})` : ''}` : null),
  'neighborhood-associations': b => (b?.neighborhoods?.[0]?.name || null),
  'historic-districts': b => (b?.historicDistrict?.name ? `${b.historicDistrict.name} historic district` : null),
  'bexar-county-school-districts': b => (b?.schoolDistrict?.name || null),
  'bexar-zip-codes': b => (b?.zip ? `ZIP ${b.zip}` : null),
  'fema-floodplains': b => {
    if (!b?.floodZone?.zone) {
      return null;
    }
    const info = floodPlain(b.floodZone.zone, b.floodZone.subtype, b.floodZone.highRisk ? 'T' : '');
    return `Zone ${b.floodZone.zone} · ${info.short.toLowerCase()}`;
  },
  'edwards-aquifer-zones': b => (b?.aquiferZone?.name ? (/zone/i.test(b.aquiferZone.name) ? b.aquiferZone.name : `${b.aquiferZone.name} Zone`) : null),
  'usda-ssurgo-soils': b => (b?.soilType?.name ? b.soilType.name.split(',')[0].trim() : null),
  'census-tracts-equity-variables': b => {
    if (!b?.equityTract?.name) {
      return null;
    }
    const inc = Number.isFinite(b.equityTract.medianIncome) && b.equityTract.medianIncome > 0
      ? ` · median income $${Math.round(b.equityTract.medianIncome).toLocaleString()}`
      : '';
    return `Tract ${b.equityTract.name.replace(/^census\s+tract\s+/i, '')}${inc}`;
  },
  'sapd-districts': b => (b?.sapdDistrict?.substation ? `${b.sapdDistrict.substation} substation` : null),
  'fire-stations': b => (b?.nearestFireStation?.name ? `Nearest: ${b.nearestFireStation.name} (${b.nearestFireStation.miles} mi)` : null),
  'library-branches': b => (b?.nearestLibrary?.name ? `Nearest: ${b.nearestLibrary.name} (${b.nearestLibrary.miles} mi)` : null),
  'via-transit-stops': b => (b?.nearestBusStop?.name ? `Nearest: ${b.nearestBusStop.name} (${b.nearestBusStop.miles} mi)` : null),
  'sapd-calls-recent-7d': b => (b?.recentPoliceCalls?.total > 0 ? `${b.recentPoliceCalls.total.toLocaleString()} calls in last 7 days (¼ mi)` : null),
  'service-calls-311': b => (b?.nearby311?.total > 0 ? `${b.nearby311.total.toLocaleString()} requests in ${b.nearby311.windowLabel || 'last 12 months'} (¼ mi)` : null),
  'building-permits': b => (b?.nearbyPermits?.total > 0 ? `${b.nearbyPermits.total.toLocaleString()} permits in ${b.nearbyPermits.windowLabel || 'last 12 months'} (¼ mi)` : null),
  'business-by-zip-code': b => (b?.businessesInZip > 0 && b?.zip ? `${b.businessesInZip.toLocaleString()} businesses in ZIP ${b.zip}` : null),
  'safd-inspections': b => (b?.fireInspectionsInZip > 0 && b?.zip ? `${b.fireInspectionsInZip.toLocaleString()} inspections in ZIP ${b.zip}` : null)
};

export function rowAnswerFor(datasetId, briefing) {
  const fn = ROW_ANSWERS[datasetId];
  return fn ? fn(briefing) : null;
}

// Classifies how relevant a catalog dataset is to an active San Antonio location.
export function locationRelevance(entry, location, briefing) {
  if (!location || !entry) {
    return { relevant: true, rank: 0, badge: null, answer: null };
  }
  const id = entry.id || '';
  if (CITYWIDE_ONLY_IDS.has(id)) {
    return { relevant: false, rank: 99, badge: null, answer: null };
  }
  const answer = rowAnswerFor(id, briefing);
  // Only boost historic-districts if the address actually sits inside one.
  if (id === 'historic-districts') {
    if (briefing?.historicDistrict?.name) {
      return { relevant: true, rank: 0, badge: null, answer };
    }
    return { relevant: false, rank: 80, badge: null, answer: null };
  }
  if (answer) {
    return { relevant: true, rank: 0, badge: null, answer };
  }
  if (ZIP_TABULAR_IDS.has(id) && briefing?.zip) {
    return { relevant: true, rank: 2, badge: `ZIP ${briefing.zip}`, answer: null };
  }
  if (DISTRICT_TABULAR_IDS.has(id) && briefing?.councilDistrict?.number != null) {
    return { relevant: true, rank: 2, badge: `District ${briefing.councilDistrict.number}`, answer: null };
  }
  if (TRACT_TABULAR_IDS.has(id) && briefing?.equityTract?.name) {
    const label = /^census\s+tract\b|^tract\b/i.test(briefing.equityTract.name)
      ? briefing.equityTract.name.replace(/^census\s+/i, '')
      : `Tract ${briefing.equityTract.name}`;
    return { relevant: true, rank: 2, badge: label, answer: null };
  }
  if (CORE_LOCATION_IDS.has(id)) {
    return { relevant: true, rank: 1, badge: null, answer: null };
  }
  if (entry.spatial) {
    return { relevant: true, rank: 3, badge: null, answer: null };
  }
  return { relevant: false, rank: 50, badge: null, answer: null };
}
