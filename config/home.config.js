// Home view, starter picks, and provenance links for 210maps.
//
// Categories, datasets, counts and thumbnails come from the catalog index at
// runtime. This file holds only what the catalog does not express.

export default {
  // Datasets linked under the search box as starting points, by collection id.
  starterIds: [
    'cosa-zoning',
    'service-calls-311',
    'building-permits'
  ],

  // Example San Antonio places users can click to try live address lookup.
  starterPlaces: [
    {
      kind: 'address',
      kindLabel: 'Address',
      label: '300 Alamo Plaza',
      subtitle: 'Downtown San Antonio',
      lon: -98.4861,
      lat: 29.4260,
      postal: '78205',
      source: 'starter'
    },
    {
      kind: 'neighborhood',
      kindLabel: 'Neighborhood',
      label: 'King William',
      subtitle: 'Historic neighborhood',
      lon: -98.4919,
      lat: 29.4139,
      postal: '78204',
      source: 'starter'
    },
    {
      kind: 'neighborhood',
      kindLabel: 'Neighborhood',
      label: 'Stone Oak',
      subtitle: 'North San Antonio',
      lon: -98.4871,
      lat: 29.6441,
      postal: '78258',
      source: 'starter'
    }
  ],

  // Plain-English titles and concise resident-facing blurbs for flagship datasets.
  // Underlying agency titles remain searchable via keywords/original titles.
  datasetCopy: {
    'cosa-zoning': {
      title: 'Zoning districts',
      source: 'City of San Antonio Development Services',
      blurb: 'Which zoning district every property is in, and what can be built there.'
    },
    'txgio-bexar-parcels': {
      title: 'Property parcels (2026)',
      source: 'TxGIO StratMap · Bexar Appraisal District',
      blurb: 'Countywide property lines, land-use classes, and 2026 market valuations across 721,499 parcels.'
    },
    'service-calls-311': {
      title: '311 service requests',
      source: 'City of San Antonio 311',
      blurb: 'Rolling 12 months of resident requests for streets, code compliance, animals, and city services.'
    },
    'building-permits': {
      title: 'Building permits issued',
      source: 'City of San Antonio Development Services',
      blurb: 'Commercial and residential construction permits, permit types, and declared valuations.'
    },
    'fema-floodplains': {
      title: 'FEMA flood hazard zones',
      source: 'FEMA National Flood Hazard Layer',
      blurb: 'Mapped 100-year and 500-year floodplains and floodways across Bexar County.'
    },
    'via-transit-routes': {
      title: 'VIA bus & rapid routes',
      source: 'VIA Metropolitan Transit',
      blurb: 'Scheduled bus routes, Primo rapid corridors, and service tiers across Greater San Antonio.'
    },
    'council-districts': {
      title: 'City Council districts',
      source: 'City of San Antonio GIS',
      blurb: 'The ten San Antonio City Council districts and current council representatives.'
    },
    'tea-public-schools': {
      title: 'Public & charter schools',
      source: 'Texas Education Agency',
      blurb: 'Public and charter school campuses across all Bexar County school districts.'
    },
    'edwards-aquifer-zones': {
      title: 'Edwards Aquifer zones',
      source: 'Edwards Aquifer Authority',
      blurb: 'Recharge, contributing, transition, and artesian zones governing water-quality rules.'
    },
    'sapd-calls-recent-7d': {
      title: 'Police calls (last 7 days)',
      source: 'San Antonio Police Department',
      blurb: 'Rolling 7-day block-level San Antonio Police Department calls for service.'
    },
    'bcso-incidents-30d': {
      title: 'Sheriff incidents (last 30 days)',
      source: 'Bexar County Sheriff’s Office',
      blurb: 'Rolling 30-day law enforcement incidents across unincorporated Bexar County.'
    },
    'txgio-bexar-naip-2024': {
      title: '2024 aerial imagery',
      source: 'USDA NAIP · TxGIO',
      blurb: 'Countywide true-color aerial photography mosaic covering all of Bexar County.'
    },
    'txgio-bexar-lidar-dem': {
      title: 'LiDAR elevation & hillshade (5 m)',
      source: 'TxGIO StratMap LiDAR',
      blurb: 'Bare-earth terrain elevation from the Hill Country escarpment down to creek valleys.'
    },
    'fema-bexar-buildings': {
      title: 'Building footprints',
      source: 'FEMA / ORNL USA Structures',
      blurb: '705,709 countywide building footprints with occupancy class, height, and square footage.'
    },
    'usda-ssurgo-soils': {
      title: 'Soil survey & expansive clay',
      source: 'USDA NRCS SSURGO',
      blurb: 'Soil types, drainage classes, and clay shrink-swell characteristics across Bexar County.'
    },
    'usda-cropland-2024': {
      title: '2024 cropland & land cover',
      source: 'USDA NASS Cropland Data Layer',
      blurb: '30-meter crop, rangeland, forest, water, and developed land cover across Bexar County.'
    },
    'vacant-buildings': {
      title: 'Vacant buildings registry',
      source: 'CoSA Office of Historic Preservation',
      blurb: 'Registered vacant properties and preservation status across San Antonio.'
    },
    'affordable-housing-pipeline': {
      title: 'Affordable housing pipeline',
      source: 'CoSA Neighborhood & Housing Services',
      blurb: 'City-supported affordable housing developments, unit counts, and pipeline stages.'
    }
  },

  // Canonical fallback titles and descriptions for catalog categories.
  // Live catalog subcatalogs override these when present in index.json.
  categories: {
    'environment-agriculture': {
      title: 'Environment, Water & Agriculture',
      description: 'FEMA floodplains, Edwards Aquifer zones, creeks and watersheds, USDA soils and cropland, and Bexar County elevation and aerial imagery.'
    }
  },

  // Base URL for index.json, live DuckDB-WASM lookups, and fallback snippets.
  siteUrl: 'https://210maps.com',
  llmsUrl: 'https://210maps.com/llms.txt',
  catalogBaseUrl: 'https://data.source.coop/isaaccorley/210maps',
  gazetteerCollectionUrl: 'https://data.source.coop/isaaccorley/210maps/boundaries/bexar-gazetteer/collection.json',
  qgisPluginUrl: 'https://plugins.qgis.org/plugins/portolan_registry_qgis/',

  officialSiteUrl: 'https://data.sanantonio.gov/',
  gisHubUrl: 'https://opendata-cosagis.opendata.arcgis.com/',
  builderName: 'Isaac Corley',
  builderUrl: 'https://isaac.earth',

  // Footer link columns rendered by SaFooter (mounted in widgets.config.js).
  footer: {
    columns: [
      {
        title: 'City data',
        links: [
          { label: 'City of San Antonio open data', url: 'https://data.sanantonio.gov/' },
          { label: 'City GIS data hub', url: 'https://opendata-cosagis.opendata.arcgis.com/' },
          { label: 'City of San Antonio', url: 'https://www.sanantonio.gov/' }
        ]
      },
      {
        title: 'Open catalog',
        links: [
          { label: 'Static dataset directory', url: 'https://210maps.com/datasets/' },
          { label: 'For AI & LLMs (llms.txt)', url: 'https://210maps.com/llms.txt' },
          { label: 'Full LLM catalog (llms-full.txt)', url: 'https://210maps.com/llms-full.txt' }
        ]
      },
      {
        title: 'Data access',
        links: [
          { label: 'STAC catalog root', url: 'https://data.source.coop/isaaccorley/210maps/catalog.json' },
          { label: 'Catalog index (JSON)', url: 'https://data.source.coop/isaaccorley/210maps/index.json' },
          { label: 'Portolan QGIS plugin', url: 'https://plugins.qgis.org/plugins/portolan_registry_qgis/' }
        ]
      }
    ]
  }
};
