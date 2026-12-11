import { describe, expect, it } from 'vitest';
import { Link } from 'stac-js';
import {
  allEntries,
  childKind,
  civicInterestScore,
  cleanBlurb,
  closeMatches,
  entriesById,
  filterEntries,
  fold,
  homeGroups,
  humanFileSize,
  hydrateFromIndex,
  isRaster,
  isSpatial,
  parquetSource,
  querySnippets,
  rowCountOf,
  slugFromUrl,
  sortEntries
} from '../../src/utils/saHome';
import { formatFeatureProperties, formatFieldValue, humanizeFieldName, pickFeatureTitle } from '../../src/utils/saFeatureFormat';
import { isInBexar, projectPoint } from '../../src/utils/saProjections';
import { looksLikeAddressQuery, placeKindLabel, searchLocalPlaces } from '../../src/utils/saGeocoder';
import { locationRelevance, pickField } from '../../src/utils/saDuckdb';
import { cleanStacEntity } from '../../src/utils/saStacClean';
import {
  buildSidebarCategories,
  clearCatalogIndexCache,
  getCachedCatalogGroups,
  setCachedCatalogGroups
} from '../../src/utils/saCatalogIndex';

const BASE = 'https://data.source.coop/isaaccorley/210maps';

function makeLink(href, title = '') {
  const link = new Link({ href, rel: 'child', title, type: 'application/json' });
  link.getAbsoluteUrl = () => href;
  return link;
}

function makeAsset(href, type, roles, size = null) {
  return {
    href,
    type,
    roles,
    ...(size != null ? { 'file:size': size } : {}),
    getAbsoluteUrl: () => href
  };
}

// A collection shaped like the ones the 210maps catalog publishes: geometry is
// signalled by a `geometry` column and a PMTiles asset, never by
// `table:primary_geometry`.
function makeCollection({ id, title, description = '', keywords = [], rowCount = null, fileSize = null, spatial = true, crs = null }) {
  const assets = [makeAsset(`${BASE}/x/${id}/${id}.parquet`, 'application/vnd.apache.parquet', ['data'], fileSize)];
  const columns = [{ name: 'OBJECTID', type: 'integer' }];
  if (spatial) {
    assets.push(makeAsset(`${BASE}/x/${id}/${id}.pmtiles`, 'application/vnd.pmtiles', ['visual'], 999));
    columns.push({ name: 'geometry', type: 'string' });
  }
  const fields = {
    keywords,
    'table:columns': columns,
    ...(crs ? { 'proj:code': crs } : {})
  };
  return {
    id,
    title,
    description,
    isCollection: true,
    isCatalog: false,
    ...(rowCount != null ? { 'table:row_count': rowCount } : {}),
    getMetadata: key => fields[key] ?? null,
    getThumbnails: () => [],
    getAssets: () => assets
  };
}

// Search entries as homeGroups() builds them, without the STAC plumbing.
function entry(order, id, title, { description = '', keywords = [], groupId = 'g', groupTitle = 'Group', rowCount = null } = {}) {
  return { order, id, title, description, keywords, groupId, groupTitle, rowCount, url: `${BASE}/${groupId}/${id}/collection.json` };
}

describe('catalog accessors', () => {
  it('extracts slugs from catalog and collection URLs', () => {
    expect(slugFromUrl(`${BASE}/boundaries/catalog.json`)).toBe('boundaries');
    expect(slugFromUrl(`${BASE}/zoning-land-use/cosa-zoning/collection.json`)).toBe('cosa-zoning');
    expect(slugFromUrl('')).toBe('');
  });

  it('infers childKind from the loaded STAC object or the filename', () => {
    const catLink = makeLink('https://example.org/boundaries/catalog.json');
    const colLink = makeLink('https://example.org/boundaries/districts/collection.json');
    expect(childKind(catLink, () => null)).toBe('catalog');
    expect(childKind(colLink, () => null)).toBe('collection');
    expect(childKind(catLink, () => ({ isCollection: true }))).toBe('collection');
  });

  it('expands categories into dataset entries, loaded or not', () => {
    const subUrl = `${BASE}/boundaries/catalog.json`;
    const loadedUrl = `${BASE}/boundaries/council-districts/collection.json`;
    const pendingUrl = `${BASE}/boundaries/city-hall/collection.json`;
    const subCatalog = {
      id: 'boundaries',
      title: 'Boundaries',
      description: 'Civic districts.',
      isCatalog: true,
      isCollection: false,
      getStacLinksWithRel: rel => (rel === 'child' ? [makeLink(loadedUrl, 'Council Districts'), makeLink(pendingUrl, 'City Hall')] : [])
    };
    const collection = makeCollection({
      id: 'council-districts',
      title: 'Council Districts',
      description: 'The ten City Council districts. Mirrored from the City.',
      rowCount: 10,
      fileSize: 204800
    });
    const store = new Map([[subUrl, subCatalog], [loadedUrl, collection]]);
    const groups = homeGroups([makeLink(subUrl, 'Boundaries')], url => store.get(url) || null);
    const [loaded, pending] = allEntries(groups);

    expect(groups).toHaveLength(1);
    expect(groups[0]).toMatchObject({ id: 'boundaries', loaded: true });
    expect(loaded).toMatchObject({
      id: 'council-districts',
      order: 0,
      loaded: true,
      spatial: true,
      rowCount: 10,
      bytes: 204800,
      blurb: 'The ten City Council districts.',
      groupId: 'boundaries'
    });
    // An unloaded dataset still lists by its link title.
    expect(pending).toMatchObject({ id: 'city-hall', title: 'City Hall', order: 1, loaded: false, spatial: null, rowCount: null });
  });

  it('picks entries by id in the listed order and skips unknown ids', () => {
    const entries = [entry(0, 'alpha', 'Alpha'), entry(1, 'cosa-zoning', 'Zoning'), entry(2, 'council-districts', 'Council')];
    expect(entriesById(entries, ['council-districts', 'missing', 'cosa-zoning']).map(e => e.id))
      .toEqual(['council-districts', 'cosa-zoning']);
    expect(entriesById(null, ['a'])).toEqual([]);
  });

  it('formats file sizes', () => {
    expect(humanFileSize(204800)).toBe('200.0 KB');
    expect(humanFileSize(512)).toBe('512 B');
    expect(humanFileSize(0)).toBeNull();
  });

  it('reduces a description to its first sentence without markdown', () => {
    expect(cleanBlurb('Municipal limits for San Antonio. Browse [210maps](https://example.org) for more.')).toBe('Municipal limits for San Antonio.');
    expect(cleanBlurb('a'.repeat(200), 20)).toBe(`${'a'.repeat(19)}…`);
    expect(cleanBlurb('')).toBe('');
  });

  it('handles missing inputs', () => {
    expect(rowCountOf(null)).toBeNull();
    expect(isSpatial(null)).toBe(false);
    expect(parquetSource(null)).toBeNull();
    expect(homeGroups(null, null)).toEqual([]);
  });
});

describe('search', () => {
  // Shapes taken from the live catalog, where these queries used to bury the
  // obvious dataset under description-only matches.
  const entries = [
    entry(0, 'airport-hazard-overlay-district', 'Airport Hazard Overlay District (AHOD)', {
      description: 'Height limits near airports under UDC Section 35-311.',
      groupId: 'zoning-land-use',
      groupTitle: 'Zoning & Land Use'
    }),
    entry(1, 'limited-annexation', 'Limited Purpose Annexation Areas', {
      description: 'Areas annexed for planning and zoning purposes only.',
      groupId: 'boundaries',
      groupTitle: 'Boundaries & Governance'
    }),
    entry(2, 'streets', 'Street Centerlines', {
      description: 'Street segments used for business licensing.',
      groupId: 'transportation',
      groupTitle: 'Transportation & Mobility'
    }),
    entry(3, 'cosa-zoning', 'CoSA Zoning Districts', {
      description: 'Base zoning for each lot.',
      keywords: ['zoning', 'land use'],
      groupId: 'zoning-land-use',
      groupTitle: 'Zoning & Land Use'
    }),
    entry(4, 'service-calls-311', '311 Service Calls', {
      description: 'Requests made to the City by phone, app or web.',
      keywords: ['311'],
      groupId: 'city-services-permits',
      groupTitle: 'City Services & Permits'
    })
  ];

  it('folds accents and case', () => {
    expect(fold('Béxar')).toBe('bexar');
  });

  it('returns everything in catalog order without a query', () => {
    expect(filterEntries(entries).map(e => e.order)).toEqual([0, 1, 2, 3, 4]);
    expect(filterEntries(entries, { category: 'zoning-land-use' }).map(e => e.id))
      .toEqual(['airport-hazard-overlay-district', 'cosa-zoning']);
  });

  it('ranks a title match above description and category matches', () => {
    expect(filterEntries(entries, { query: '311' }).map(e => e.id))
      .toEqual(['service-calls-311', 'airport-hazard-overlay-district']);
    expect(filterEntries(entries, { query: 'zoning' }).map(e => e.id))
      .toEqual(['cosa-zoning', 'airport-hazard-overlay-district', 'limited-annexation']);
  });

  it('matches word starts while typing, but not inside description words', () => {
    expect(filterEntries(entries, { query: 'zon' })[0].id).toBe('cosa-zoning');
    // "bus" is inside "business" in a description; that is not a bus dataset.
    expect(filterEntries(entries, { query: 'bus' })).toEqual([]);
    // "tree" is inside the title word "Street"; still a weak title hit.
    expect(filterEntries(entries, { query: 'tree' }).map(e => e.id)).toEqual(['streets']);
  });

  it('requires every query word to match', () => {
    expect(filterEntries(entries, { query: 'zoning districts' }).map(e => e.id))
      .toEqual(['cosa-zoning', 'airport-hazard-overlay-district']);
    expect(filterEntries(entries, { query: 'zoning 311' }).map(e => e.id)).toEqual(['airport-hazard-overlay-district']);
    expect(filterEntries(entries, { query: 'zoning nothing' })).toEqual([]);
  });

  it('treats singular and plural as the same word', () => {
    expect(filterEntries(entries, { query: 'street' }).map(e => e.id)).toEqual(['streets']);
    expect(filterEntries(entries, { query: 'calls' })[0].id).toBe('service-calls-311');
    expect(filterEntries(entries, { query: 'call' })[0].id).toBe('service-calls-311');
  });

  it('offers close matches for a misspelled word', () => {
    expect(filterEntries(entries, { query: 'zonning' })).toEqual([]);
    expect(closeMatches(entries, { query: 'zonning' }).map(e => e.id)).toEqual(['cosa-zoning']);
    expect(closeMatches(entries, { query: 'qwertyxyz' })).toEqual([]);
    // Short words are too ambiguous to guess at.
    expect(closeMatches(entries, { query: 'zo' })).toEqual([]);
    // The same near miss ranks higher on a title than on a keyword.
    const tagged = [entry(0, 'ahod', 'Airport Hazard Overlay', { keywords: ['zoning'] }), entry(1, 'cosa-zoning', 'Zoning Districts')];
    expect(closeMatches(tagged, { query: 'zonning' }).map(e => e.id)).toEqual(['cosa-zoning', 'ahod']);
  });

  it('sorts by name or row count without changing the input', () => {
    const rows = [entry(0, 'b', 'Beta', { rowCount: 5 }), entry(1, 'a', 'Alpha', { rowCount: null }), entry(2, 'c', 'Gamma', { rowCount: 90 })];
    expect(sortEntries(rows, 'title').map(e => e.id)).toEqual(['a', 'b', 'c']);
    expect(sortEntries(rows, 'rows').map(e => e.id)).toEqual(['c', 'b', 'a']);
    expect(sortEntries(rows, '')).toBe(rows);
    expect(rows.map(e => e.id)).toEqual(['b', 'a', 'c']);
  });
});

describe('code snippets', () => {
  it('reads the data asset and reports geometry and CRS', () => {
    const spatial = makeCollection({ id: 'bexar-county-boundary', title: 'Bexar County Boundary', crs: 'EPSG:2278' });
    expect(parquetSource(spatial)).toEqual({
      url: `${BASE}/x/bexar-county-boundary/bexar-county-boundary.parquet`,
      spatial: true,
      raster: false,
      crs: 'EPSG:2278'
    });
    const table = makeCollection({ id: 'sapd-offenses', title: 'SAPD Offenses', spatial: false, crs: 'EPSG:2278' });
    expect(isSpatial(table)).toBe(false);
    expect(parquetSource(table)).toMatchObject({ spatial: false, crs: null });
  });

  it('names the CRS in spatial snippets and converts to lon/lat in Python', () => {
    const source = { url: `${BASE}/a.parquet`, spatial: true, crs: 'EPSG:2278' };
    const snippets = querySnippets(source);
    expect(snippets.duckdb).toContain('INSTALL spatial;');
    expect(snippets.duckdb).toContain('-- Geometry coordinates are in EPSG:2278.');
    expect(snippets.duckdb).toContain(source.url);
    expect(snippets.python).toContain('gpd.read_parquet');
    expect(snippets.python).toContain('gdf.to_crs(4326)');
    // Already lon/lat: nothing to convert.
    expect(querySnippets({ ...source, crs: 'EPSG:4326' }).python).not.toContain('to_crs');
  });

  it('uses pandas for tables and a fallback URL before anything has loaded', () => {
    const tabular = querySnippets({ url: `${BASE}/t.parquet`, spatial: false, crs: null });
    expect(tabular.duckdb).not.toContain('INSTALL spatial;');
    expect(tabular.python).toContain('pd.read_parquet');
    expect(querySnippets(null).duckdb).toContain(`${BASE}/boundaries/council-districts/council-districts.parquet`);
  });
});

describe('index hydration and type filters', () => {
  const sampleIndex = {
    collections: [
      {
        id: 'council-districts',
        href: 'boundaries/council-districts/collection.json',
        subcatalog: 'boundaries',
        subcatalog_title: 'Boundaries & Governance',
        title: 'Council Districts',
        lead: 'The ten San Antonio City Council districts.',
        keywords: ['council', 'districts'],
        spatial: true,
        crs: 'EPSG:4326',
        rows: 10,
        bytes: 40960,
        data: 'boundaries/council-districts/council-districts.parquet',
        thumbnail: 'boundaries/council-districts/thumbnail.png'
      },
      {
        id: 'sapd-offenses',
        href: 'public-safety/sapd-offenses/collection.json',
        subcatalog: 'public-safety',
        subcatalog_title: 'Public Safety',
        title: 'SAPD Offenses',
        lead: 'Reported police offenses by ZIP code.',
        keywords: ['police', 'crime'],
        spatial: false,
        rows: 250000,
        bytes: 12000000,
        data: 'public-safety/sapd-offenses/sapd-offenses.parquet'
      }
    ]
  };

  it('hydrates groups and entries directly from index.json', () => {
    const groups = hydrateFromIndex(sampleIndex, BASE);
    expect(groups).toHaveLength(2);
    const items = allEntries(groups);
    expect(items).toHaveLength(2);
    expect(items[0]).toMatchObject({
      id: 'council-districts',
      url: `${BASE}/boundaries/council-districts/collection.json`,
      dataUrl: `${BASE}/boundaries/council-districts/council-districts.parquet`,
      thumbnail: `${BASE}/boundaries/council-districts/thumbnail.png`,
      spatial: true,
      crs: 'EPSG:4326',
      rowCount: 10
    });
    expect(items[1]).toMatchObject({
      id: 'sapd-offenses',
      spatial: false,
      crs: null,
      thumbnail: null
    });
  });

  it('filters entries by interactive map vs data table', () => {
    const items = allEntries(hydrateFromIndex(sampleIndex, BASE));
    expect(filterEntries(items, { type: 'map' }).map(e => e.id)).toEqual(['council-districts']);
    expect(filterEntries(items, { type: 'table' }).map(e => e.id)).toEqual(['sapd-offenses']);
    expect(filterEntries(items, { type: 'all' })).toHaveLength(2);
  });
});

describe('San Antonio projections, local places, and location relevance', () => {
  it('validates Bexar County bounds and projects Alamo Plaza to EPSG:2278 and EPSG:3857', () => {
    expect(isInBexar(-98.4861, 29.4260)).toBe(true);
    expect(isInBexar(-97.7431, 30.2672)).toBe(false); // Austin
    const pt = projectPoint(-98.4861, 29.4260);
    // Alamo Plaza in NAD83 / Texas South Central (ftUS) is near (2132752, 13702534).
    expect(pt.x2278).toBeGreaterThan(2100000);
    expect(pt.x2278).toBeLessThan(2200000);
    expect(pt.y2278).toBeGreaterThan(13650000);
    expect(pt.y2278).toBeLessThan(13750000);
    expect(pt.x3857).toBeLessThan(-10900000);
  });

  it('ranks local places and detects address-like queries', () => {
    const places = [
      { k: 'neighborhood', n: 'King William', sub: 'Historic neighborhood', c: [-98.4919, 29.4139] },
      { k: 'district', n: 'Council District 1', sub: 'Sukh Kaur', c: [-98.49, 29.43] },
      { k: 'zip', n: '78205', sub: 'Downtown San Antonio', c: [-98.486, 29.426] }
    ];
    const hits = searchLocalPlaces(places, 'king');
    expect(hits).toHaveLength(1);
    expect(hits[0]).toMatchObject({ label: 'King William', kindLabel: 'Neighborhood', lon: -98.4919, lat: 29.4139 });
    expect(placeKindLabel('zip')).toBe('ZIP Code');
    expect(looksLikeAddressQuery('300 Alamo Plaza')).toBe(true);
    expect(looksLikeAddressQuery('78205')).toBe(true);
    expect(looksLikeAddressQuery('parks')).toBe(false);
  });

  it('scores location relevance and assigns join-key badges', () => {
    const loc = { label: '300 Alamo Plaza', lon: -98.4861, lat: 29.4260 };
    const briefing = {
      zip: '78205',
      councilDistrict: { number: 1 },
      historicDistrict: { name: 'Alamo Plaza' },
      equityTract: { name: '1101' }
    };
    expect(locationRelevance({ id: 'cosa-zoning', spatial: true }, loc, briefing))
      .toEqual({ relevant: true, rank: 1, badge: null, answer: null });
    expect(locationRelevance({ id: 'sapd-offenses', spatial: false }, loc, briefing))
      .toEqual({ relevant: true, rank: 2, badge: 'ZIP 78205', answer: null });
    expect(locationRelevance({ id: 'board-of-adjustments', spatial: false }, loc, briefing))
      .toEqual({ relevant: true, rank: 2, badge: 'District 1', answer: null });
    expect(locationRelevance({ id: 'historic-districts', spatial: true }, loc, briefing))
      .toEqual({ relevant: true, rank: 0, badge: null, answer: 'Alamo Plaza historic district' });
    expect(locationRelevance({ id: 'gdp-satx-and-peers', spatial: false }, loc, briefing).relevant).toBe(false);
  });

  it('normalizes mirror host providers to Isaac Corley and strips github/legacy links', () => {
    const cleaned = cleanStacEntity({
      description: 'Mirror hosted on [Source Cooperative](https://source.coop/example/210maps). Browse in the [210maps data browser](https://example.org/210maps/).',
      providers: [
        { name: 'GIS Data', roles: ['producer'], url: 'https://opendata-cosagis.opendata.arcgis.com/' },
        { name: 'Community Mirror', roles: ['host'], url: 'https://github.com/example/210maps-catalog' }
      ],
      links: [
        { rel: 'self', href: 'https://data.source.coop/example/210maps/catalog.json' },
        { rel: 'via', href: 'https://opendata-cosagis.opendata.arcgis.com/' },
        { rel: 'vcs', href: 'https://github.com/example/210maps-catalog' },
        { rel: 'issues', href: 'https://github.com/example/210maps-catalog/issues' },
        { rel: 'about', href: 'https://source.coop/example/210maps' },
        { rel: 'alternate', href: 'https://example.org/210maps/' }
      ]
    });

    expect(cleaned.providers[1]).toEqual({
      name: 'Isaac Corley',
      roles: ['host'],
      url: 'https://isaac.earth'
    });
    expect(cleaned.links.map(l => l.rel)).toEqual(['self', 'via']);
    expect(cleaned.description).toContain('https://210maps.com/');
    expect(cleaned.description).not.toContain('source.coop/example');
  });
});

describe('curated popular ranking and map feature formatting', () => {
  it('ranks flagship civic layers above 1-row and archived layers in popular sort', () => {
    const items = [
      { id: 'city-hall', title: 'San Antonio City Hall', spatial: true, rowCount: 1, order: 0, updated: '2026-12-01T00:00:00Z' },
      { id: 'covid-19-weekly-data', title: 'COVID-19 Weekly Summary Data', spatial: false, rowCount: 144, order: 1, updated: '2026-12-02T00:00:00Z' },
      { id: 'service-calls-311', title: '311 Service Calls', spatial: true, rowCount: 518196, order: 2, updated: '2026-12-06T00:00:00Z' },
      { id: 'cosa-zoning', title: 'CoSA Zoning Districts', spatial: true, rowCount: 790486, order: 3, updated: '2026-12-05T00:00:00Z' }
    ];
    expect(civicInterestScore(items[3])).toBeGreaterThan(civicInterestScore(items[0]));
    expect(sortEntries(items, 'popular').map(e => e.id))
      .toEqual(['cosa-zoning', 'service-calls-311', 'city-hall', 'covid-19-weekly-data']);
    expect(sortEntries(items, 'updated').map(e => e.id))
      .toEqual(['service-calls-311', 'cosa-zoning', 'covid-19-weekly-data', 'city-hall']);

    const wave4Jewels = [
      'aampo-severe-crashes',
      'bexar-elections-2024',
      'fcc-bexar-broadband',
      'tea-bexar-school-ratings',
      'bexar-suburban-zoning',
      'hud-fair-market-rents',
      'hhsc-bexar-childcare',
      'sara-water-quality-stations',
      'rrc-bexar-oil-gas-wells',
      'usgs-bexar-geology-karst',
      'epa-bexar-ejscreen-walkability',
      'jbsa-military-compatibility',
      'bexar-redlining-1935',
      'hud-lihtc-housing',
      'hud-opportunity-zones',
      'tceq-remediation-lpst',
      'usfws-bexar-critical-habitat',
      'usace-bexar-dams',
      'cdc-places-bexar',
      'tx-bexar-mixed-beverage-sales',
      'usda-snap-farmers-markets'
    ];
    for (const id of wave4Jewels) {
      expect(civicInterestScore({ id, title: id, spatial: true, rowCount: 6 })).toBeGreaterThan(500);
    }
  });

  it('humanizes map feature fields, avoids commas on IDs, and deduplicates zoning codes', () => {
    expect(humanizeFieldName('BaseDescription')).toBe('Zoning description');
    expect(humanizeFieldName('CustomCamelField')).toBe('Custom camel field');
    expect(formatFieldValue('MED_HSHLD_INCOME', 48776.4)).toEqual({ text: '$48,776', isUrl: false });
    expect(formatFieldValue('CASEID', 102002412700)).toEqual({ text: '102002412700', isUrl: false });
    expect(formatFieldValue('TAX_YEAR', 2026)).toEqual({ text: '2026', isUrl: false });
    expect(formatFieldValue('EntryDate', 1733443200000).text).toContain('2024');
    expect(pickFeatureTitle({ Zoning: 'D', BaseDescription: 'Downtown District' })).toBe('D — Downtown District');
    expect(pickFeatureTitle({ District: 1, Name: 'Sukh Kaur' })).toBe('District 1 · Sukh Kaur');
    expect(pickFeatureTitle({ FLD_ZONE: 'AE', SFHA_TF: 'T' })).toBe('100-year floodplain · Zone AE');

    const formatted = formatFeatureProperties({
      OBJECTID: 42,
      GlobalID: '{abc}',
      Base: 'UZROW',
      Zoning: 'UZROW',
      ZoningDetail: 'UZROW',
      BaseDescription: 'Unzoned Right-of-Way',
      EmptyVal: '<Null>'
    });
    expect(formatted.primary.map(r => r.label)).toEqual(['Base zoning', 'Zoning description']);
    expect(formatted.technical.map(r => r.key)).toEqual(['OBJECTID', 'GlobalID']);
  });

  it('recognizes COG raster collections as spatial and hydrates environment-agriculture cleanly', () => {
    const cogAsset = makeAsset(
      `${BASE}/environment-agriculture/txgio-bexar-naip-2024/txgio-bexar-naip-2024.tif`,
      'image/tiff; application=geotiff; profile=cloud-optimized',
      ['data'],
      314572800
    );
    const cogCollection = {
      id: 'txgio-bexar-naip-2024',
      title: 'Bexar County NAIP 2024 Imagery',
      isCollection: true,
      isCatalog: false,
      getMetadata: key => (key === 'proj:code' ? 'EPSG:26914' : null),
      getThumbnails: () => [],
      getAssets: () => [cogAsset]
    };
    expect(isRaster(cogCollection)).toBe(true);
    expect(isSpatial(cogCollection)).toBe(true);
    const src = parquetSource(cogCollection);
    expect(src).toMatchObject({ spatial: true, raster: true, crs: 'EPSG:26914' });
    const snips = querySnippets(src);
    expect(snips.duckdb).toContain('gdalinfo /vsicurl/');
    expect(snips.python).toContain('rasterio.open');

    const groups = hydrateFromIndex({
      collections: [
        {
          id: 'txgio-bexar-naip-2024',
          href: 'environment-agriculture/txgio-bexar-naip-2024/collection.json',
          subcatalog: 'environment-agriculture',
          title: 'Bexar County NAIP 2024 Imagery',
          data: 'environment-agriculture/txgio-bexar-naip-2024/txgio-bexar-naip-2024.tif',
          bytes: 314572800
        },
        {
          id: 'fema-bexar-buildings',
          href: 'zoning-land-use/fema-bexar-buildings/collection.json',
          subcatalog: 'zoning-land-use',
          title: 'Bexar County Building Footprints (FEMA USA Structures)',
          spatial: true,
          rows: 705709,
          data: 'zoning-land-use/fema-bexar-buildings/fema-bexar-buildings.parquet'
        }
      ]
    }, BASE);
    const envGroup = groups.find(g => g.id === 'environment-agriculture');
    expect(envGroup.title).toBe('Environment, Water & Agriculture');
    expect(envGroup.description).toContain('FEMA floodplains');
    expect(envGroup.entries[0]).toMatchObject({ raster: true, spatial: true });

    const all = allEntries(groups);
    expect(civicInterestScore(all[0])).toBeGreaterThan(500);
    expect(civicInterestScore(all[1])).toBeGreaterThan(500);
  });

  it('matches case-insensitive attributes via pickField and boosts new civic layers in locationRelevance', () => {
    expect(pickField({ fld_zone: 'AE', sfha_tf: 'T' }, ['FLD_ZONE', 'ZONE'])).toBe('AE');
    expect(pickField({ MUNAME: 'Houston Black clay' }, ['muname', 'NAME'])).toBe('Houston Black clay');
    expect(pickField({ empty: '  ' }, ['empty', 'missing'])).toBeNull();

    const loc = { label: '300 Alamo Plaza', lon: -98.4861, lat: 29.4260 };
    expect(locationRelevance({ id: 'fema-floodplains', spatial: true }, loc, { floodZone: { zone: 'X', highRisk: false } })).toEqual({
      relevant: true,
      rank: 0,
      badge: null,
      answer: 'Zone X · minimal flood risk'
    });
    expect(locationRelevance({ id: 'fema-bexar-buildings', spatial: true }, loc, {})).toEqual({
      relevant: true,
      rank: 1,
      badge: null,
      answer: null
    });
  });

  it('sorts sidebar category entries by Popular score and caches catalog groups by base URL', () => {
    clearCatalogIndexCache();
    expect(getCachedCatalogGroups(BASE)).toBeNull();

    const groups = hydrateFromIndex({
      collections: [
        {
          id: 'city-hall',
          href: 'boundaries/city-hall/collection.json',
          subcatalog: 'boundaries',
          subcatalog_title: 'Boundaries & Governance',
          title: 'San Antonio City Hall',
          spatial: true,
          rows: 1
        },
        {
          id: 'council-districts',
          href: 'boundaries/council-districts/collection.json',
          subcatalog: 'boundaries',
          subcatalog_title: 'Boundaries & Governance',
          title: 'City Council Districts',
          spatial: true,
          rows: 10
        },
        {
          id: 'bexar-zip-codes',
          href: 'boundaries/bexar-zip-codes/collection.json',
          subcatalog: 'boundaries',
          subcatalog_title: 'Boundaries & Governance',
          title: 'Bexar County ZIP Codes',
          spatial: true,
          rows: 87
        }
      ]
    }, BASE);

    setCachedCatalogGroups(`${BASE}/`, groups);
    expect(getCachedCatalogGroups(BASE)).toBe(groups);

    const sidebar = buildSidebarCategories(groups);
    expect(sidebar).toHaveLength(1);
    expect(sidebar[0].entries.map(e => e.id)).toEqual([
      'council-districts',
      'bexar-zip-codes',
      'city-hall'
    ]);
    clearCatalogIndexCache();
  });
});
