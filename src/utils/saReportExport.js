// 100% client-side Address/Neighborhood Report Exporter (5 templates × PPTX & PDF).
// Dynamically imports pptxgenjs and jspdf ONLY when the user clicks Export (0 initial bundle bloat).

import {
  aquiferPlain,
  buildTakeaway,
  callTypePlain,
  floodPlain,
  humanCase,
  RISK_COLORS,
  soilPlain,
  stationPlain,
  substationPlain,
  zoningPlain
} from './saPlainLanguage';
import {
  DEFAULT_CATALOG_BASE,
  DEFAULT_REPORT_TEMPLATE,
  DPS_SEX_OFFENDER_URL,
  enrichReportData,
  getReportTemplate,
  IMAGERY_CATALOG_LINKS,
  REPORT_TEMPLATES,
  TEMPLATE_SOURCE_IDS
} from './saReportEnrich';
import { buildShareUrl } from './saShareUrl';

export {
  DEFAULT_REPORT_TEMPLATE,
  DPS_SEX_OFFENDER_URL,
  IMAGERY_CATALOG_LINKS,
  REPORT_TEMPLATES,
  getReportTemplate
};

export const BRAND = {
  canvas: '#F4F6F9',
  paper: '#FFFFFF',
  sand: '#EEF2F6',
  line: '#CBD5E1',
  lineStrong: '#64748B',
  ink: '#111827',
  inkSoft: '#334155',
  muted: '#475569',
  clay: '#005EA2',
  clayDark: '#00487D',
  clayTint: '#E6F1FA',
  teal: '#0D6E6E',
  tealDark: '#094F52',
  tealTint: '#E6F4F4',
  risk: [RISK_COLORS[0], RISK_COLORS[1], RISK_COLORS[2], RISK_COLORS[3]],
  riskUnknown: RISK_COLORS.unknown,
  footer: '210maps.com · Built by Isaac Corley · isaac.earth',
  contact: 'Isaac Corley · isaac.earth'
};

export const ESRI_BASE_TILE_URL =
  'https://services.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}';
export const ESRI_REF_TILE_URL =
  'https://services.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Reference/MapServer/tile/{z}/{y}/{x}';

const FALLBACK_SOURCE_TITLES = {
  'cosa-zoning': 'City of San Antonio Zoning Districts',
  'fema-floodplains': 'FEMA National Flood Hazard Layer',
  'edwards-aquifer-zones': 'Edwards Aquifer Regulatory Zones',
  'usda-ssurgo-soils': 'USDA NRCS SSURGO Soils',
  'council-districts': 'San Antonio City Council Districts',
  'neighborhood-associations': 'Registered Neighborhood Associations',
  'bexar-county-school-districts': 'Bexar County School Districts',
  'bexar-zip-codes': 'Bexar County ZIP Codes',
  'census-tracts-equity-variables': 'U.S. Census Tracts & Equity Variables',
  'via-transit-stops': 'VIA Metropolitan Transit Stops',
  'sapd-calls-recent-7d': 'SAPD Calls for Service (7-Day)',
  'service-calls-311': 'City of San Antonio 311 Service Requests',
  'building-permits': 'City of San Antonio Building Permits',
  'txgio-bexar-parcels': 'TxGIO / BCAD Bexar County Parcels',
  'historic-districts': 'San Antonio Historic Districts',
  'hud-fair-market-rents': 'HUD Small Area Fair Market Rents',
  'fcc-bexar-broadband': 'FCC Broadband Fabric Coverage',
  'tea-bexar-school-ratings': 'TEA A–F Campus Accountability Ratings',
  'sara-lomr-flood-revisions': 'SARA / FEMA LOMR Flood Map Revisions',
  'edwards-aquifer-wells-springs': 'EAA Monitoring Wells & Springs',
  'usgs-bexar-geology-karst': 'USGS Bexar Geology, Karst & Faults',
  'usfws-bexar-critical-habitat': 'USFWS Endangered Species Critical Habitat',
  'usfws-bexar-wetlands': 'USFWS National Wetlands Inventory',
  'sara-watersheds': 'SARA Major Watersheds',
  'txgio-wbd-watersheds': 'USGS / TxGIO HUC-12 Watersheds',
  'usace-bexar-dams': 'USACE National Inventory of Dams',
  'sara-water-quality-stations': 'SARA Water Quality Monitoring Stations',
  'usda-food-access': 'USDA Food Access Research Atlas',
  'usda-snap-farmers-markets': 'USDA SNAP Retailers & Farmers Markets',
  'usda-cropland-2024': 'USDA 2024 Cropland Data Layer (30m)',
  'txgio-bexar-naip-2024': 'TxGIO 2024 NAIP Aerial Imagery',
  'bexar-municipal-crime-rates-2025': 'Bexar County Municipal & Unincorporated Crime Rates (2025)',
  'sapd-offenses': 'SAPD NIBRS Reported Offenses',
  'bcso-incidents-30d': 'Bexar County Sheriff Incidents (30-Day)',
  'bcso-patrol-districts': 'BCSO Patrol Districts & Sections',
  'aampo-severe-crashes': 'AAMPO / TxDOT Severe Crashes (2019–2024)',
  'sapd-districts': 'SAPD Patrol Districts & Substations',
  'fire-stations': 'SAFD Fire Stations',
  'bexar-esd-fire-stations': 'Bexar County ESD & Suburban Fire Stations',
  'bexar-halt-flood-sensors': 'Bexar County HALT Flood Sensors'
};

export function slugifyPlace(label) {
  const slug = String(label || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48)
    .replace(/-+$/, '');
  return slug || 'san-antonio';
}

export function buildReportFilename(label, format, templateId = DEFAULT_REPORT_TEMPLATE) {
  const ext = format === 'pdf' ? 'pdf' : 'pptx';
  const slug = slugifyPlace(label);
  const tpl = getReportTemplate(templateId);
  if (tpl.id === DEFAULT_REPORT_TEMPLATE) {
    return `210maps-${slug}.${ext}`;
  }
  return `210maps-${slug}-${tpl.id}.${ext}`;
}

export function pdfSafeText(input) {
  return String(input ?? '')
    .replace(/\u2014/g, ' - ')
    .replace(/\u2013/g, '-')
    .replace(/\u2026/g, '...')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\u00BC/g, '1/4')
    .replace(/\u00BD/g, '1/2')
    .replace(/\u00BE/g, '3/4')
    .replace(/\u2192/g, '->')
    .replace(/\u2197/g, '')
    .replace(/\u00A0/g, ' ')
    .replace(/[^\x20-\x7E\u00B0\u00B7]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function formatCurrency(amount, compact = false) {
  if (!Number.isFinite(amount) || amount <= 0) return '';
  if (compact) {
    if (amount >= 1e9) return `$${(amount / 1e9).toFixed(1)}B`;
    if (amount >= 1e6) return `$${(amount / 1e6).toFixed(1)}M`;
    if (amount >= 1e3) return `$${Math.round(amount / 1e3).toLocaleString('en-US')}K`;
  }
  return `$${Math.round(amount).toLocaleString('en-US')}`;
}

function formatDateLabel(date) {
  const d = date instanceof Date ? date : new Date(date || Date.now());
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  });
}

function formatCoords(lat, lon) {
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return '';
  return `${lat.toFixed(4)}° N, ${Math.abs(lon).toFixed(4)}° W`;
}

function formatActivityBlock(raw, fallbackWindow, includeValuation = false) {
  if (!raw || !raw.total) return null;
  const items = (raw.items || [])
    .filter(it => it && it.n > 0)
    .slice(0, 4)
    .map(it => ({
      label: callTypePlain(it.label),
      n: Number(it.n)
    }));
  const other = Number(raw.other || 0);
  const valuationLabel = includeValuation && Number(raw.valuation) > 0
    ? `${formatCurrency(Number(raw.valuation), true)} valuation`
    : '';
  return {
    total: Number(raw.total),
    windowLabel: raw.windowLabel || fallbackWindow,
    valuationLabel,
    items,
    other
  };
}

function buildCivicDirectory(briefing) {
  const b = briefing || {};
  const districtVal = b.councilDistrict
    ? `District ${b.councilDistrict.number}${b.councilDistrict.name ? ` (${humanCase(b.councilDistrict.name)})` : ''}`
    : 'Outside City of San Antonio';
  const schoolVal = b.schoolDistrict?.name ? humanCase(b.schoolDistrict.name) : 'Not mapped';
  const nbhdVal = b.neighborhoods?.length > 0
    ? `${humanCase(b.neighborhoods[0].name)}${b.neighborhoods.length > 1 ? ` (+${b.neighborhoods.length - 1})` : ''}`
    : 'No registered association';
  const historicVal = b.historicDistrict?.name
    ? `${humanCase(b.historicDistrict.name)} (Design review)`
    : 'None designated';
  const zipParts = [];
  if (b.zip) zipParts.push(String(b.zip));
  if (b.businessesInZip > 0) zipParts.push(`${Number(b.businessesInZip).toLocaleString('en-US')} businesses`);
  const zipVal = zipParts.length > 0 ? zipParts.join(' · ') : 'Not mapped';

  let equityVal = 'Not mapped';
  if (b.equityTract?.name) {
    const tractNum = b.equityTract.name.replace(/^census\s+tract\s+/i, '');
    const inc = Number(b.equityTract.medianIncome);
    equityVal = Number.isFinite(inc) && inc > 0
      ? `Tract ${tractNum} · $${Math.round(inc).toLocaleString('en-US')} median income`
      : `Tract ${tractNum}`;
  }

  const policeVal = b.sapdDistrict?.substation
    ? substationPlain(b.sapdDistrict.substation)
    : 'Bexar County / suburban jurisdiction';
  const fireVal = b.nearestFireStation?.name
    ? `${stationPlain(b.nearestFireStation.name)} (${b.nearestFireStation.miles} mi)`
    : 'Not mapped';
  const libVal = b.nearestLibrary?.name
    ? `${b.nearestLibrary.name} (${b.nearestLibrary.miles} mi)`
    : 'Not mapped';

  let viaVal = 'Not mapped';
  if (b.nearestBusStop?.name) {
    const detail = [`${b.nearestBusStop.miles} mi`];
    if (b.nearestBusStop.routes) detail.push(`Routes ${b.nearestBusStop.routes}`);
    else if (b.nearestBusStop.routeCount > 0) detail.push(`${b.nearestBusStop.routeCount} routes`);
    viaVal = `${humanCase(b.nearestBusStop.name)} (${detail.join(' · ')})`;
  }

  return [
    { label: 'Council District', value: districtVal },
    { label: 'School District', value: schoolVal },
    { label: 'Neighborhood', value: nbhdVal },
    { label: 'Historic District', value: historicVal },
    { label: 'ZIP Code', value: zipVal },
    { label: 'Equity Tract', value: equityVal },
    { label: 'Police Substation', value: policeVal },
    { label: 'Nearest Fire Station', value: fireVal },
    { label: 'Nearest Library', value: libVal },
    { label: 'Nearest VIA Transit Stop', value: viaVal }
  ];
}

function buildSourcesList(templateId, entries = []) {
  const ids = TEMPLATE_SOURCE_IDS[templateId] || TEMPLATE_SOURCE_IDS.overview;
  const byId = new Map((entries || []).filter(e => e?.id).map(e => [e.id, e]));
  return ids.map(id => {
    const entry = byId.get(id);
    let updated = '';
    if (entry?.updated) {
      const d = new Date(entry.updated);
      if (!Number.isNaN(d.getTime())) {
        updated = d.toLocaleDateString('en-US', {
          month: 'short',
          day: 'numeric',
          year: 'numeric',
          timeZone: 'UTC'
        });
      }
    }
    return {
      id,
      title: entry?.title || FALLBACK_SOURCE_TITLES[id] || humanCase(id.replace(/-/g, ' ')),
      updated
    };
  });
}

export function buildReportModel({
  location,
  briefing = null,
  nb3dReady = null,
  entries = [],
  shareUrl = '',
  lens = 'neighborhood',
  templateId = DEFAULT_REPORT_TEMPLATE,
  extras = {},
  generatedAt = new Date()
} = {}) {
  const template = getReportTemplate(templateId);
  const lat = Number(location?.lat);
  const lon = Number(location?.lon);
  const placeLabel = String(location?.label || 'San Antonio Location').trim();
  const b = briefing || {};

  const metaParts = [];
  if (b.neighborhoods?.[0]?.name) metaParts.push(humanCase(b.neighborhoods[0].name));
  if (b.zip) metaParts.push(`ZIP ${b.zip}`);
  if (b.councilDistrict) {
    const rep = b.councilDistrict.name ? ` (${humanCase(b.councilDistrict.name)})` : '';
    metaParts.push(`Council District ${b.councilDistrict.number}${rep}`);
  }
  if (b.schoolDistrict?.name) metaParts.push(humanCase(b.schoolDistrict.name));
  const metaSubtitle = metaParts.length > 0
    ? metaParts.join(' · ')
    : (location?.subtitle || 'San Antonio & Bexar County, TX');

  const rawTakeaway = (b.stage || 0) >= 1 ? buildTakeaway(b, nb3dReady) : '';
  const takeaway = rawTakeaway
    || `Civic snapshot and spatial risk briefing for ${placeLabel}, queried from San Antonio & Bexar County open data.`;

  const flood = b.floodZone
    ? floodPlain(b.floodZone.zone, b.floodZone.subtype, b.floodZone.highRisk ? 'T' : '')
    : floodPlain('');
  const aquifer = aquiferPlain(b.aquiferZone?.name || '');
  const soil = b.soilType
    ? soilPlain({
        name: b.soilType.name,
        hydroGroup: b.soilType.hydroGroup,
        drainage: b.soilType.drainage,
        lep: b.soilType.lep
      })
    : soilPlain(null);

  const parsedZoning = b.zoning?.zoning
    ? zoningPlain(b.zoning.zoning, {
        baseDescription: b.zoning.baseDescription || '',
        specDistrict: b.zoning.specDistrict || ''
      })
    : null;
  const zoning = parsedZoning
    ? {
        code: parsedZoning.base?.code || b.zoning.zoning,
        name: parsedZoning.base?.name || b.zoning.zoning,
        meaning: parsedZoning.base?.meaning || b.zoning.baseDescription || '',
        overlays: (parsedZoning.overlays || []).filter(o => o && o.code !== 'AHOD')
      }
    : {
        code: 'N/A',
        name: 'Outside San Antonio zoning',
        meaning: 'No City of San Antonio zoning polygon covers this spot; Bexar County or suburban municipal rules apply.',
        overlays: []
      };

  const calls311 = formatActivityBlock(b.nearby311, 'last 12 months', false);
  const permits = formatActivityBlock(b.nearbyPermits, 'last 12 months', true);
  const police = formatActivityBlock(b.recentPoliceCalls, 'last 7 days', false);
  const isSuburban = (nb3dReady?.coverage || b.coverage) === 'suburban';
  const subRaw = location?.subtitle || '';
  const suburbanCity = subRaw && !/san antonio/i.test(subRaw)
    ? subRaw.split(',')[0].trim()
    : placeLabel;

  const canonicalUrl = shareUrl
    && !/github\.com/i.test(shareUrl)
    && !/^https?:\/\/(?:localhost|127\.0\.0\.1)(?::\d+)?/i.test(shareUrl)
    ? shareUrl
    : buildShareUrl('https://210maps.com/', { lat, lon, label: placeLabel }, lens);

  return {
    template,
    templateId: template.id,
    placeLabel,
    lat,
    lon,
    coordsText: formatCoords(lat, lon),
    generatedDate: formatDateLabel(generatedAt),
    shareUrl: canonicalUrl,
    metaSubtitle,
    takeaway,
    risks: { flood, aquifer, soil },
    zoning,
    civicDirectory: buildCivicDirectory(b),
    activity: {
      isSuburban,
      suburbanCity,
      calls311,
      permits,
      police,
      hasAny: Boolean(calls311 || permits || police)
    },
    extras: extras || {},
    sources: buildSourcesList(template.id, entries)
  };
}

// ------------------------------------------------------------------ 2D Context Map Plot

export function lonLatToWorldPx(lon, lat, zoom) {
  const scale = 256 * 2 ** zoom;
  const x = ((lon + 180) / 360) * scale;
  const clamped = Math.max(-85.0511, Math.min(85.0511, lat));
  const rad = (clamped * Math.PI) / 180;
  const y = ((1 - Math.log(Math.tan(rad) + 1 / Math.cos(rad)) / Math.PI) / 2) * scale;
  return { x, y };
}

export function metersPerPixelAt(lat, zoom) {
  return (156543.03392 * Math.cos((lat * Math.PI) / 180)) / 2 ** zoom;
}

export function computeScaleBar(lat, zoom, maxPx = 150) {
  const mpp = metersPerPixelAt(lat, zoom);
  const candidates = [
    { meters: 400, label: '¼ mi · 400 m' },
    { meters: 200, label: '200 m · 656 ft' },
    { meters: 100, label: '100 m · 328 ft' },
    { meters: 500, label: '500 m' }
  ];
  for (const c of candidates) {
    const px = c.meters / mpp;
    if (px >= 56 && px <= maxPx) {
      return { px: Math.round(px), label: c.label, meters: c.meters };
    }
  }
  const meters = 400;
  return { px: Math.max(48, Math.min(maxPx, Math.round(meters / mpp))), label: '¼ mi · 400 m', meters };
}

function defaultLoadTileImage(url, timeoutMs = 3000) {
  return new Promise(resolve => {
    if (typeof Image === 'undefined') {
      resolve(null);
      return;
    }
    const img = new Image();
    img.crossOrigin = 'anonymous';
    let done = false;
    const finish = val => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      resolve(val);
    };
    const timer = setTimeout(() => finish(null), timeoutMs);
    img.onload = () => finish(img);
    img.onerror = () => finish(null);
    img.src = url;
  });
}

function drawRoundedRect(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

function drawFallbackSurveyGrid(ctx, width, height, lat, lon) {
  ctx.fillStyle = '#F4EFE6';
  ctx.fillRect(0, 0, width, height);

  ctx.strokeStyle = '#E4DDD0';
  ctx.lineWidth = 1;
  const step = 48;
  for (let x = (width / 2) % step; x < width; x += step) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
    ctx.stroke();
  }
  for (let y = (height / 2) % step; y < height; y += step) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }

  ctx.strokeStyle = '#D5CCBC';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(0, height / 2);
  ctx.lineTo(width, height / 2);
  ctx.moveTo(width / 2, 0);
  ctx.lineTo(width / 2, height);
  ctx.stroke();

  if (Number.isFinite(lat) && Number.isFinite(lon)) {
    ctx.fillStyle = '#8C8474';
    ctx.font = '600 11px "Public Sans", -apple-system, sans-serif';
    ctx.fillText(formatCoords(lat, lon), 14, 24);
  }
}

export async function renderContextMapPlot({
  lat,
  lon,
  label = 'Selected location',
  radiusM = 400,
  width = 800,
  height = 520,
  zoom = 15,
  loadTile = defaultLoadTileImage
} = {}) {
  if (typeof document === 'undefined') {
    return null;
  }
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const safeLat = Number.isFinite(Number(lat)) ? Number(lat) : 29.426;
  const safeLon = Number.isFinite(Number(lon)) ? Number(lon) : -98.4861;
  const center = lonLatToWorldPx(safeLon, safeLat, zoom);
  const topLeftX = center.x - width / 2;
  const topLeftY = center.y - height / 2;

  const minTx = Math.floor(topLeftX / 256);
  const maxTx = Math.floor((topLeftX + width) / 256);
  const minTy = Math.floor(topLeftY / 256);
  const maxTy = Math.floor((topLeftY + height) / 256);
  const maxTileIdx = 2 ** zoom;

  const tileJobs = [];
  for (let ty = minTy; ty <= maxTy; ty++) {
    if (ty < 0 || ty >= maxTileIdx) continue;
    for (let tx = minTx; tx <= maxTx; tx++) {
      const wrappedTx = ((tx % maxTileIdx) + maxTileIdx) % maxTileIdx;
      const dx = Math.round(tx * 256 - topLeftX);
      const dy = Math.round(ty * 256 - topLeftY);
      const baseUrl = ESRI_BASE_TILE_URL
        .replace('{z}', String(zoom))
        .replace('{y}', String(ty))
        .replace('{x}', String(wrappedTx));
      const refUrl = ESRI_REF_TILE_URL
        .replace('{z}', String(zoom))
        .replace('{y}', String(ty))
        .replace('{x}', String(wrappedTx));
      tileJobs.push(
        Promise.all([loadTile(baseUrl), loadTile(refUrl)]).then(([baseImg, refImg]) => ({
          dx,
          dy,
          baseImg,
          refImg
        }))
      );
    }
  }

  const loaded = await Promise.all(tileJobs);
  const baseTiles = loaded.filter(t => Boolean(t.baseImg));
  let usedFallback = baseTiles.length === 0;

  if (usedFallback) {
    drawFallbackSurveyGrid(ctx, width, height, safeLat, safeLon);
  }
  else {
    ctx.fillStyle = '#F2EFEA';
    ctx.fillRect(0, 0, width, height);
    for (const tile of loaded) {
      if (tile.baseImg) {
        try {
          ctx.drawImage(tile.baseImg, tile.dx, tile.dy, 256, 256);
        }
        catch {
          // Skip tainted or invalid tile cleanly
        }
      }
    }
    for (const tile of loaded) {
      if (tile.refImg) {
        try {
          ctx.drawImage(tile.refImg, tile.dx, tile.dy, 256, 256);
        }
        catch {
          // Skip invalid reference tile
        }
      }
    }
  }

function drawContextMapOverlays(ctx, { width, height, safeLat, zoom, radiusM, label, usedFallback }) {
  const cx = width / 2;
  const cy = height / 2;
  const mpp = metersPerPixelAt(safeLat, zoom);
  const radiusPx = Math.max(36, Math.min(Math.min(width, height) * 0.42, radiusM / mpp));

  // 1/4-mile dashed terracotta radius ring
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, radiusPx, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(168, 66, 32, 0.09)';
  ctx.fill();
  ctx.setLineDash([8, 6]);
  ctx.lineWidth = 2.4;
  ctx.strokeStyle = BRAND.clay;
  ctx.stroke();
  ctx.restore();

  // Radius badge on bottom edge of ring
  const ringText = radiusM === 400 ? '¼ mi (400 m)' : `${radiusM} m radius`;
  ctx.save();
  ctx.font = '600 11px "Public Sans", -apple-system, sans-serif';
  const ringTw = ctx.measureText(ringText).width;
  const ringBx = cx - (ringTw + 14) / 2;
  const ringBy = cy + radiusPx - 10;
  drawRoundedRect(ctx, ringBx, ringBy, ringTw + 14, 20, 10);
  ctx.fillStyle = 'rgba(247, 244, 238, 0.94)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(168, 66, 32, 0.45)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = BRAND.clayDark;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(ringText, cx, ringBy + 10.5);
  ctx.restore();

  // Center terracotta address pin
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, 13, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(168, 66, 32, 0.22)';
  ctx.fill();

  ctx.beginPath();
  ctx.arc(cx, cy, 7.5, 0, Math.PI * 2);
  ctx.fillStyle = BRAND.clay;
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = '#FFFFFF';
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(cx, cy, 2.3, 0, Math.PI * 2);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.restore();

  // Place name callout pill above pin
  const shortLabel = label.length > 38 ? `${label.slice(0, 35)}…` : label;
  ctx.save();
  ctx.font = '700 13px "Public Sans", -apple-system, sans-serif';
  const lblW = Math.min(width - 40, ctx.measureText(shortLabel).width + 22);
  const lblH = 26;
  const lblX = Math.max(12, Math.min(width - lblW - 12, cx - lblW / 2));
  const lblY = Math.max(12, cy - 42);
  drawRoundedRect(ctx, lblX, lblY, lblW, lblH, 7);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.96)';
  ctx.shadowColor = 'rgba(30, 36, 38, 0.14)';
  ctx.shadowBlur = 8;
  ctx.shadowOffsetY = 2;
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.strokeStyle = BRAND.line;
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = BRAND.ink;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(shortLabel, lblX + lblW / 2, lblY + lblH / 2 + 0.5, lblW - 14);
  ctx.restore();

  // North arrow (top-right)
  ctx.save();
  const nx = width - 34;
  const ny = 34;
  drawRoundedRect(ctx, nx - 18, ny - 18, 36, 36, 8);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
  ctx.fill();
  ctx.strokeStyle = BRAND.line;
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.fillStyle = BRAND.clay;
  ctx.beginPath();
  ctx.moveTo(nx, ny - 11);
  ctx.lineTo(nx + 5, ny + 1);
  ctx.lineTo(nx, ny - 2);
  ctx.lineTo(nx - 5, ny + 1);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = BRAND.ink;
  ctx.font = '700 10px "Public Sans", -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('N', nx, ny + 9);
  ctx.restore();

  // Scale bar (bottom-left)
  const scale = computeScaleBar(safeLat, zoom, 150);
  ctx.save();
  const sbPad = 10;
  const sbW = Math.max(scale.px + sbPad * 2, 118);
  const sbH = 30;
  const sbX = 14;
  const sbY = height - sbH - 14;
  drawRoundedRect(ctx, sbX, sbY, sbW, sbH, 6);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
  ctx.fill();
  ctx.strokeStyle = BRAND.line;
  ctx.lineWidth = 1;
  ctx.stroke();

  const barX = sbX + sbPad;
  const barY = sbY + 21;
  ctx.strokeStyle = BRAND.ink;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(barX, barY - 4);
  ctx.lineTo(barX, barY);
  ctx.lineTo(barX + scale.px, barY);
  ctx.lineTo(barX + scale.px, barY - 4);
  ctx.stroke();

  ctx.fillStyle = BRAND.inkSoft;
  ctx.font = '600 10.5px "Public Sans", -apple-system, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(scale.label, barX, sbY + 13);
  ctx.restore();

  // Subtle © Esri map credit (bottom-right)
  ctx.save();
  const creditText = usedFallback ? '210maps · Survey grid' : '© Esri · World Light Gray';
  ctx.font = '500 10.5px "Public Sans", -apple-system, sans-serif';
  const cw = ctx.measureText(creditText).width + 14;
  const ch = 20;
  const cxPos = width - cw - 12;
  const cyPos = height - ch - 12;
  drawRoundedRect(ctx, cxPos, cyPos, cw, ch, 5);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
  ctx.fill();
  ctx.fillStyle = BRAND.muted;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(creditText, cxPos + cw / 2, cyPos + ch / 2 + 0.5);
  ctx.restore();

  // Crisp outer border
  ctx.strokeStyle = BRAND.line;
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, width - 2, height - 2);
}

  drawContextMapOverlays(ctx, { width, height, safeLat, zoom, radiusM, label, usedFallback });

  let dataUrl = '';
  try {
    dataUrl = canvas.toDataURL('image/png');
  }
  catch {
    // Canvas origin-clean flag is sticky once tainted; allocate a brand-new canvas for fallback.
    usedFallback = true;
    const clean = document.createElement('canvas');
    clean.width = width;
    clean.height = height;
    const cleanCtx = clean.getContext('2d');
    if (cleanCtx) {
      drawFallbackSurveyGrid(cleanCtx, width, height, safeLat, safeLon);
      drawContextMapOverlays(cleanCtx, { width, height, safeLat, zoom, radiusM, label, usedFallback: true });
      dataUrl = clean.toDataURL('image/png');
    }
  }

  return {
    dataUrl,
    width,
    height,
    tilesLoaded: baseTiles.length,
    usedFallback
  };
}

// ------------------------------------------------------------------ 3D Canvas Capture

export function renderFallback3dPlaceholder({ label = 'San Antonio', coordsText = '' } = {}) {
  if (typeof document === 'undefined') return null;
  const width = 800;
  const height = 520;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = BRAND.canvas;
  ctx.fillRect(0, 0, width, height);

  // Subtle isometric diamond motif
  ctx.strokeStyle = '#DFD7C8';
  ctx.lineWidth = 1.2;
  const cx = width / 2;
  const cy = height / 2 - 14;
  for (let i = -4; i <= 4; i++) {
    ctx.beginPath();
    ctx.moveTo(cx + i * 36 - 160, cy + i * 18 + 80);
    ctx.lineTo(cx + i * 36 + 160, cy + i * 18 - 80);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(cx + i * 36 - 160, cy - i * 18 - 80);
    ctx.lineTo(cx + i * 36 + 160, cy - i * 18 + 80);
    ctx.stroke();
  }

  // Center terracotta plinth icon
  ctx.fillStyle = BRAND.clay;
  ctx.beginPath();
  ctx.arc(cx, cy, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#FFFFFF';
  ctx.stroke();

  ctx.fillStyle = BRAND.ink;
  ctx.font = '700 18px "Public Sans", -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('1 km 3D Neighborhood Model', cx, cy + 96);

  ctx.fillStyle = BRAND.muted;
  ctx.font = '500 13px "Public Sans", -apple-system, sans-serif';
  ctx.fillText(`${label}${coordsText ? ` · ${coordsText}` : ''}`, cx, cy + 120);
  ctx.fillText('Interactive 3D view available live at 210maps.com', cx, cy + 142);

  ctx.strokeStyle = BRAND.line;
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, width - 2, height - 2);

  return {
    dataUrl: canvas.toDataURL('image/png'),
    width,
    height,
    isLive: false,
    isFallback: true,
    lens: 'neighborhood',
    summary: ''
  };
}

export function captureNeighborhood3dCanvas(source, {
  preferredLens = null,
  label = '',
  coordsText = ''
} = {}) {
  // Already-captured snapshot object
  if (source && typeof source.dataUrl === 'string' && source.dataUrl.startsWith('data:image/')) {
    return source;
  }
  // SaNeighborhood3d Vue component ref
  if (source && typeof source.captureSnapshot === 'function') {
    const snap = source.captureSnapshot({ preferredLens });
    if (snap?.dataUrl) return snap;
  }
  // DOM container or HTMLCanvasElement
  const canvas = source?.tagName === 'CANVAS'
    ? source
    : source?.querySelector?.('canvas.sa-voxel-canvas') || source?.querySelector?.('canvas');
  if (canvas && canvas.width > 0 && canvas.height > 0 && typeof document !== 'undefined') {
    try {
      const out = document.createElement('canvas');
      out.width = canvas.width;
      out.height = canvas.height;
      const octx = out.getContext('2d');
      let dataUrl = '';
      if (octx) {
        octx.fillStyle = BRAND.canvas;
        octx.fillRect(0, 0, out.width, out.height);
        octx.imageSmoothingEnabled = false;
        octx.drawImage(canvas, 0, 0);
        dataUrl = out.toDataURL('image/png');
      }
      else {
        dataUrl = canvas.toDataURL('image/png');
      }
      if (dataUrl.startsWith('data:image/png')) {
        return {
          dataUrl,
          width: canvas.width,
          height: canvas.height,
          isLive: true,
          isFallback: false,
          lens: preferredLens || 'neighborhood',
          summary: ''
        };
      }
    }
    catch {
      // Fall through to clean placeholder
    }
  }
  return renderFallback3dPlaceholder({ label, coordsText });
}

// ------------------------------------------------------------------ Download Helper

function triggerBrowserDownload(blob, filename) {
  if (typeof document === 'undefined' || typeof URL === 'undefined') {
    return;
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.rel = 'noopener';
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    a.remove();
    URL.revokeObjectURL(url);
  }, 30000);
}

// ------------------------------------------------------------------ Lazy PPTX & PDF Entry Points

export async function buildPptxReport(model, visuals) {
  const { buildPptxBlob } = await import('./saReportPptx');
  return buildPptxBlob(model, visuals);
}

export async function buildPdfReport(model, visuals) {
  const { buildPdfBlob } = await import('./saReportPdf');
  return buildPdfBlob(model, visuals);
}

async function prepareReportAssets({
  location,
  briefing,
  nb3dReady,
  nb3dSource,
  entries,
  shareUrl,
  lens,
  templateId = DEFAULT_REPORT_TEMPLATE,
  catalogBaseUrl = DEFAULT_CATALOG_BASE,
  timeoutMs = 4000,
  skipEnrich = false,
  loadTile
} = {}) {
  const tpl = getReportTemplate(templateId);
  const preferredLens = tpl.id === 'land-survey' ? 'flood' : null;
  const coordsText = formatCoords(Number(location?.lat), Number(location?.lon));

  const [enrichment, mapVisual] = await Promise.all([
    skipEnrich
      ? Promise.resolve({ templateId: tpl.id, extras: {}, errors: {} })
      : enrichReportData(tpl.id, {
          location,
          briefing,
          catalogBaseUrl,
          entries,
          timeoutMs
        }),
    renderContextMapPlot({
      lat: Number(location?.lat),
      lon: Number(location?.lon),
      label: location?.label || 'Selected location',
      radiusM: 400,
      width: 800,
      height: 520,
      loadTile
    })
  ]);

  const neighborhood3d = captureNeighborhood3dCanvas(nb3dSource, {
    preferredLens,
    label: location?.label || '',
    coordsText
  });

  const model = buildReportModel({
    location,
    briefing,
    nb3dReady,
    entries,
    shareUrl,
    lens: preferredLens || lens,
    templateId: tpl.id,
    extras: enrichment.extras
  });

  return {
    model,
    visuals: {
      neighborhood3d,
      contextMap: mapVisual
    }
  };
}

export async function exportBriefingPptx(options = {}) {
  const { model, visuals } = await prepareReportAssets(options);
  const blob = await buildPptxReport(model, visuals);
  const filename = buildReportFilename(model.placeLabel, 'pptx', model.templateId);
  if (options.download !== false) {
    triggerBrowserDownload(blob, filename);
  }
  return { filename, blob, bytes: blob.size, templateId: model.templateId, format: 'pptx', model };
}

export async function exportBriefingPdf(options = {}) {
  const { model, visuals } = await prepareReportAssets(options);
  const blob = await buildPdfReport(model, visuals);
  const filename = buildReportFilename(model.placeLabel, 'pdf', model.templateId);
  if (options.download !== false) {
    triggerBrowserDownload(blob, filename);
  }
  return { filename, blob, bytes: blob.size, templateId: model.templateId, format: 'pdf', model };
}
