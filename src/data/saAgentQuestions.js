// Curated cross-dataset San Antonio & Bexar County questions for AI agents.
//
// Initial bundle contains only the 10 featured showstoppers, theme metadata,
// and dataset subcatalog routing table; the remaining 40 questions live in
// saAgentQuestionsAll.js and are lazy-loaded on demand.

export const TOTAL_AGENT_QUESTIONS = 50;

export const QUESTION_THEMES = [
  {
    "id": "housing-growth",
    "shortLabel": "Housing & Sprawl",
    "label": "Housing, Zoning & Growth",
    "tone": "clay",
    "count": 7
  },
  {
    "id": "water-flood-climate",
    "shortLabel": "Water, Flood & Heat",
    "label": "Water, Flood & Climate",
    "tone": "teal",
    "count": 8
  },
  {
    "id": "policing-safety",
    "shortLabel": "Policing & Suburbs",
    "label": "Policing, Courts & Safety",
    "tone": "clay",
    "count": 7
  },
  {
    "id": "streets-transit",
    "shortLabel": "Streets & Transit",
    "label": "Streets, Crashes & Transit",
    "tone": "teal",
    "count": 7
  },
  {
    "id": "history-equity",
    "shortLabel": "History & Equity",
    "label": "History, Redlining & Civic Equity",
    "tone": "clay",
    "count": 7
  },
  {
    "id": "schools-health-food",
    "shortLabel": "Schools, Health & Food",
    "label": "Schools, Health & Food Access",
    "tone": "teal",
    "count": 7
  },
  {
    "id": "land-military-economy",
    "shortLabel": "Land, Military & Economy",
    "label": "Land, Military & Local Economy",
    "tone": "clay",
    "count": 7
  }
];

export const THEME_BY_ID = Object.freeze(
  Object.fromEntries(QUESTION_THEMES.map(theme => [theme.id, theme]))
);

export const DATASET_SUBCATALOGS = {
  "aampo-bike-stress": "transportation",
  "aampo-congestion-corridors": "transportation",
  "aampo-severe-crashes": "public-safety",
  "aampo-tip-projects": "transportation",
  "access-to-capital": "economy-demographics",
  "affordable-housing-pipeline": "zoning-land-use",
  "airport-hazard-overlay-district": "zoning-land-use",
  "bcso-incidents-30d": "public-safety",
  "bexar-county-capital-projects": "infrastructure-utilities",
  "bexar-county-school-districts": "boundaries",
  "bexar-elections-2024": "boundaries",
  "bexar-emergency-service-districts": "boundaries",
  "bexar-esd-fire-stations": "public-safety",
  "bexar-green-book-sites": "boundaries",
  "bexar-halt-flood-sensors": "environment-agriculture",
  "bexar-municipal-crime-rates-2025": "public-safety",
  "bexar-polling-locations": "boundaries",
  "bexar-redlining-1935": "boundaries",
  "bexar-suburban-zoning": "zoning-land-use",
  "bexar-zip-codes": "boundaries",
  "bike-facilities": "transportation",
  "bond-project-line": "infrastructure-utilities",
  "bond-project-points-2012": "infrastructure-utilities",
  "bond-projects": "infrastructure-utilities",
  "building-permit-applications": "city-services-permits",
  "building-permits": "city-services-permits",
  "cdc-places-bexar": "public-health",
  "census-tracts-equity-variables": "economy-demographics",
  "central-business-district": "zoning-land-use",
  "cosa-sidewalks": "transportation",
  "cosa-zoning": "zoning-land-use",
  "council-districts": "boundaries",
  "daily-shelter-intake": "city-services-permits",
  "downtown-parking": "transportation",
  "edwards-aquifer-wells-springs": "environment-agriculture",
  "edwards-aquifer-zones": "environment-agriculture",
  "epa-bexar-ejscreen-walkability": "environment-agriculture",
  "etj-cosa": "boundaries",
  "fbi-bexar-police-staffing": "public-safety",
  "fbi-nibrs-bexar-arrests": "public-safety",
  "fbi-nibrs-bexar-incidents": "public-safety",
  "fcc-bexar-broadband": "infrastructure-utilities",
  "fema-bexar-buildings": "zoning-land-use",
  "fema-floodplains": "environment-agriculture",
  "flood-fatalities-bexar": "environment-agriculture",
  "hhsc-bexar-childcare": "city-services-permits",
  "historic-districts": "zoning-land-use",
  "historic-landmark-sites": "zoning-land-use",
  "historic-san-antonio-1896": "zoning-land-use",
  "hud-chas-housing-burden": "economy-demographics",
  "hud-fair-market-rents": "economy-demographics",
  "hud-lihtc-housing": "zoning-land-use",
  "hud-opportunity-zones": "economy-demographics",
  "imp-streets": "infrastructure-utilities",
  "inclusive-growth-area-tiers": "economy-demographics",
  "jbsa-military-compatibility": "boundaries",
  "library-branches": "city-services-permits",
  "low-water-crossings": "transportation",
  "mandatory-detention-areas": "infrastructure-utilities",
  "master-development-plans": "zoning-land-use",
  "military-airport-overlay-zone": "zoning-land-use",
  "military-lighting-overlay-district": "zoning-land-use",
  "mission-protection-overlay-district": "zoning-land-use",
  "non-annexation-agreements": "boundaries",
  "occupation-data": "economy-demographics",
  "other-cities-towns": "boundaries",
  "outfalls": "infrastructure-utilities",
  "park-boundaries": "infrastructure-utilities",
  "park-trails": "infrastructure-utilities",
  "pavements": "transportation",
  "preliminary-plats": "zoning-land-use",
  "recorded-plats": "zoning-land-use",
  "redistricted-council-districts-2022": "boundaries",
  "rrc-bexar-oil-gas-wells": "environment-agriculture",
  "rrc-bexar-pipelines": "environment-agriculture",
  "safd-areas-of-responsibility": "public-safety",
  "safd-arson-investigations": "public-safety",
  "safd-calls-for-service": "public-safety",
  "safd-inspections": "public-safety",
  "sapd-calls-for-service": "public-safety",
  "sapd-districts": "public-safety",
  "sara-flood-damage-centers": "environment-agriculture",
  "sara-lomr-flood-revisions": "environment-agriculture",
  "sara-river-parks-paddling": "environment-agriculture",
  "sara-water-quality-stations": "environment-agriculture",
  "sara-watersheds": "environment-agriculture",
  "satx-industry-clusters": "economy-demographics",
  "school-zones": "transportation",
  "service-calls-311": "city-services-permits",
  "severe-bicyclist-injury-areas": "transportation",
  "severe-pedestrian-injury-areas": "transportation",
  "smart-streetlights-air-quality": "infrastructure-utilities",
  "smart-streetlights-sound-level": "infrastructure-utilities",
  "smart-streetlights-weather": "infrastructure-utilities",
  "spark-sites": "infrastructure-utilities",
  "structures-in-floodplain": "environment-agriculture",
  "tax-increment-reinvestment-zones": "economy-demographics",
  "tceq-remediation-lpst": "environment-agriculture",
  "tcole-bexar-traffic-stops": "public-safety",
  "tea-bexar-school-ratings": "city-services-permits",
  "tea-public-schools": "city-services-permits",
  "tree-variance-requests": "city-services-permits",
  "tx-bexar-mixed-beverage-sales": "economy-demographics",
  "tx-dps-bexar-cch-statutes": "public-safety",
  "tx-oag-bexar-custodial-deaths": "public-safety",
  "tx-oag-bexar-officer-shootings": "public-safety",
  "tx-oca-bexar-criminal-caseloads": "public-safety",
  "txdot-bridges": "transportation",
  "txdot-traffic-counts": "transportation",
  "txgio-bexar-lidar-dem": "environment-agriculture",
  "txgio-bexar-naip-2024": "environment-agriculture",
  "txgio-bexar-parcels": "zoning-land-use",
  "usace-bexar-dams": "environment-agriculture",
  "usda-cropland-2024": "environment-agriculture",
  "usda-food-access": "economy-demographics",
  "usda-snap-farmers-markets": "economy-demographics",
  "usda-ssurgo-soils": "environment-agriculture",
  "usfws-bexar-critical-habitat": "environment-agriculture",
  "usfws-bexar-wetlands": "environment-agriculture",
  "usgs-bexar-geology-karst": "environment-agriculture",
  "vacant-buildings": "zoning-land-use",
  "via-transit-routes": "transportation",
  "via-transit-stops": "transportation",
  "vision-zero-projects": "transportation",
  "world-heritage-buffer": "zoning-land-use"
};

export const FEATURED_AGENT_QUESTIONS = [
  {
    "order": 0,
    "id": "project-marvel-footprint",
    "theme": "housing-growth",
    "themeLabel": "Housing, Zoning & Growth",
    "featured": true,
    "hook": "Inside the Project Marvel footprint",
    "question": "How much appraised property value, commercial zoning, and 1896 historic fabric sits inside the Hemisfair and Midtown TIRZ zones slated to anchor Project Marvel?",
    "datasets": [
      "tax-increment-reinvestment-zones",
      "txgio-bexar-parcels",
      "cosa-zoning",
      "historic-san-antonio-1896"
    ],
    "datasetLabels": [
      "TIRZ Districts",
      "2026 Bexar Parcels",
      "CoSA Zoning",
      "1896 Sanborn Buildings"
    ],
    "why": "No single city portal connects downtown tax-increment financing districts to 2026 county parcel rolls, active zoning, and 130-year-old building footprints in one query.",
    "agentPrompt": "Read https://210maps.com/llms.txt to get the GeoParquet URLs and CRS details for tax-increment-reinvestment-zones, txgio-bexar-parcels, cosa-zoning, and historic-san-antonio-1896. Using DuckDB spatial (transforming EPSG:2278 and EPSG:4326 as needed), isolate the Hemisfair and Midtown TIRZ polygons and calculate total and median 2026 appraised market value, land-use and zoning mix, and how many 1896 historic building footprints overlap each zone. Summarize the numbers in a clean table and note what is at stake around Project Marvel."
  },
  {
    "order": 8,
    "id": "flash-flood-traps-unmonitored-crossings",
    "theme": "water-flood-climate",
    "themeLabel": "Water, Flood & Climate",
    "featured": true,
    "hook": "Deadly low-water crossings without flood sensors",
    "question": "After the deadly June 2025 Beitel Creek flash flood, which historic flood-fatality sites and low-water crossings still sit more than 500 meters from a Bexar County HALT flood sensor and lack a county flood project?",
    "datasets": [
      "flood-fatalities-bexar",
      "low-water-crossings",
      "bexar-halt-flood-sensors",
      "bexar-county-capital-projects"
    ],
    "datasetLabels": [
      "Bexar Flood Fatalities",
      "Low Water Crossings",
      "HALT Flood Sensors",
      "Bexar County Capital Projects"
    ],
    "why": "Merging City low-water crossings, County HALT sensors, historical flood fatalities, and County CIP drainage corridors reveals life-safety blind spots across municipal boundaries.",
    "agentPrompt": "Read https://210maps.com/llms.txt for flood-fatalities-bexar, low-water-crossings, bexar-halt-flood-sensors, and bexar-county-capital-projects. Reproject all layers to EPSG:2278 in DuckDB, compute nearest-sensor distances from every flood-fatality site and low-water crossing to the 93 HALT sensors, flag locations >500 meters away (1,640 ft), and cross-check which unmonitored sites overlap active Bexar County flood CIP projects."
  },
  {
    "order": 15,
    "id": "suburban-speed-traps-vs-actual-crime",
    "theme": "policing-safety",
    "themeLabel": "Policing, Courts & Safety",
    "featured": true,
    "hook": "Bexar suburban speed traps vs real crime",
    "question": "Which Bexar County suburban enclave police departments write the most traffic stops per resident and per reported Index crime compared to San Antonio PD?",
    "datasets": [
      "tcole-bexar-traffic-stops",
      "bexar-municipal-crime-rates-2025",
      "fbi-bexar-police-staffing",
      "other-cities-towns"
    ],
    "datasetLabels": [
      "TCOLE Traffic Stops (63 Agencies)",
      "2025 Municipal Crime Rates",
      "FBI Police Staffing",
      "Bexar Suburban Cities"
    ],
    "why": "Joining 15 years of TCOLE racial-profiling traffic stop filings with 2025 Texas DPS crime rates and FBI officer staffing exposes the stark divide between enclave ticketing and city policing.",
    "agentPrompt": "Read https://210maps.com/llms.txt for tcole-bexar-traffic-stops, bexar-municipal-crime-rates-2025, fbi-bexar-police-staffing, and other-cities-towns. Match 2025 TCOLE traffic stop totals (normalizing agency names like 'CASTLE HILLS POLICE DEPT.') to 2025 municipal Index crime totals, populations, and latest sworn officer counts. Rank all Bexar municipalities over 1,000 residents by stops per Index crime and stops per resident, alongside racial-stop breakdowns."
  },
  {
    "order": 29,
    "id": "1935-redlining-ghost-map-today",
    "theme": "history-equity",
    "themeLabel": "History, Redlining & Civic Equity",
    "featured": true,
    "hook": "The 90-year shadow of 1935 redlining",
    "question": "Ninety years after the 1935 HOLC redlining map was drawn across San Antonio's East and West Sides, how sharply do those exact boundaries still predict 2025 diabetes rates, pollution, and 2026 home values?",
    "datasets": [
      "bexar-redlining-1935",
      "cdc-places-bexar",
      "epa-bexar-ejscreen-walkability",
      "txgio-bexar-parcels"
    ],
    "datasetLabels": [
      "1935 HOLC Redlining Map",
      "2025 CDC PLACES Health",
      "EPA EJScreen & Walkability",
      "2026 Bexar Parcels"
    ],
    "why": "Overlaying Bexar County's digitized 1935 HOLC polygons with 2025 CDC disease rates, EPA pollution metrics, and 2026 appraisals measures nine decades of structural inequality in one SQL query.",
    "agentPrompt": "Read https://210maps.com/llms.txt for bexar-redlining-1935, cdc-places-bexar, epa-bexar-ejscreen-walkability, and txgio-bexar-parcels. Split Bexar County tracts, block groups, and residential parcels into 'Inside 1935 HOLC Redlining Map' vs 'Rest of Bexar County' using ST_Intersects on centroids in DuckDB, and compare adult diabetes, asthma, obesity, EJScreen environmental percentiles, and median 2026 residential market value."
  },
  {
    "order": 22,
    "id": "vision-zero-projects-vs-deadly-corridors",
    "theme": "streets-transit",
    "themeLabel": "Streets, Crashes & Transit",
    "featured": true,
    "hook": "Deadliest pedestrian corridors still waiting on fixes",
    "question": "How many of San Antonio's Severe Pedestrian Injury corridors and fatal crash clusters still have zero City Vision Zero projects or funded 2027-2030 AAMPO TIP upgrades within 500 feet?",
    "datasets": [
      "aampo-severe-crashes",
      "severe-pedestrian-injury-areas",
      "vision-zero-projects",
      "aampo-tip-projects"
    ],
    "datasetLabels": [
      "AAMPO Severe Crashes",
      "Severe Pedestrian Injury Areas",
      "Vision Zero Projects",
      "AAMPO TIP Projects"
    ],
    "why": "Stacking TxDOT/AAMPO fatal crash data against City Vision Zero maps and regional funding pipelines audits whether safety dollars match where people are actually dying.",
    "agentPrompt": "Read https://210maps.com/llms.txt for aampo-severe-crashes, severe-pedestrian-injury-areas, vision-zero-projects, and aampo-tip-projects. Reproject to EPSG:2278 in DuckDB, check which of the 166 Severe Pedestrian Injury Areas have zero Vision Zero projects and zero TIP projects within 500 feet, count severe/fatal crashes along them, and rank the top 15 unaddressed deadly streets."
  },
  {
    "order": 36,
    "id": "old-oil-wells-pipelines-near-kids",
    "theme": "schools-health-food",
    "themeLabel": "Schools, Health & Food Access",
    "featured": true,
    "hook": "Legacy oil wells and pipelines near schools",
    "question": "How many Bexar County public schools and licensed childcare centers sit within 500 meters of a legacy Texas oil and gas well, orphan well, or regulated petroleum pipeline?",
    "datasets": [
      "rrc-bexar-oil-gas-wells",
      "rrc-bexar-pipelines",
      "hhsc-bexar-childcare",
      "tea-public-schools"
    ],
    "datasetLabels": [
      "RRC Oil & Gas Wells",
      "RRC Regulated Pipelines",
      "HHSC Licensed Childcare",
      "TEA Public & Charter Schools"
    ],
    "why": "Most parents have no idea Bexar County holds 12,248 mapped oil wells and 665 miles of pipelines, and joining Railroad Commission layers with state school and daycare registries puts them on one map.",
    "agentPrompt": "Read https://210maps.com/llms.txt for rrc-bexar-oil-gas-wells, rrc-bexar-pipelines, hhsc-bexar-childcare, and tea-public-schools. Reproject all four layers to EPSG:2278 in DuckDB, count how many schools and licensed childcare facilities (and total childcare seat capacity) sit within 500 meters (1,640 ft) of any RRC well, orphan well, injection well, or regulated pipeline, and list the closest campuses."
  },
  {
    "order": 7,
    "id": "edwards-aquifer-sprawl-vs-karst",
    "theme": "water-flood-climate",
    "themeLabel": "Water, Flood & Climate",
    "featured": true,
    "hook": "Suburban sprawl over the Edwards Recharge Zone",
    "question": "With San Antonio cycling through drought stages and data-center water debates, how many recent subdivision plats sit directly over the Edwards Aquifer Recharge Zone and karst faults near monitoring wells?",
    "datasets": [
      "edwards-aquifer-zones",
      "recorded-plats",
      "usgs-bexar-geology-karst",
      "edwards-aquifer-wells-springs"
    ],
    "datasetLabels": [
      "Edwards Aquifer Zones",
      "Recorded Plats",
      "USGS Geology & Karst",
      "EAA Wells & Springs"
    ],
    "why": "Joining EAA regulatory aquifer boundaries, USGS karst fracture maps, and city plat records puts suburban growth right on top of the limestone that feeds San Antonio's drinking water.",
    "agentPrompt": "Read https://210maps.com/llms.txt for edwards-aquifer-zones, recorded-plats, usgs-bexar-geology-karst, and edwards-aquifer-wells-springs. In DuckDB spatial (transforming recorded-plats from EPSG:6588 to EPSG:4326), count total and post-2020 recorded plats over the Edwards Aquifer Recharge Zone, identify which overlap mapped karst or Balcones fault features, and list the closest EAA monitoring wells and springs."
  },
  {
    "order": 43,
    "id": "camp-bullis-dark-sky-sprawl-encroachment",
    "theme": "land-military-economy",
    "themeLabel": "Land, Military & Local Economy",
    "featured": true,
    "hook": "Suburban sprawl inside Camp Bullis dark skies",
    "question": "How many recorded subdivisions and building footprints have pressed inside Camp Bullis's Military Lighting Overlay District and JBSA compatibility buffers since 2020?",
    "datasets": [
      "jbsa-military-compatibility",
      "military-lighting-overlay-district",
      "recorded-plats",
      "fema-bexar-buildings"
    ],
    "datasetLabels": [
      "JBSA Military Compatibility",
      "Military Lighting Overlay",
      "Recorded Plats",
      "FEMA Building Footprints"
    ],
    "why": "Joint Base San Antonio is the region's economic anchor, and overlaying its dark-sky and training buffers against 2025 building footprints and recent plats quantifies real encroachment.",
    "agentPrompt": "Read https://210maps.com/llms.txt for jbsa-military-compatibility, military-lighting-overlay-district, recorded-plats, and fema-bexar-buildings. In DuckDB spatial, count total and post-2020 recorded plats plus 2025 FEMA building footprints inside Camp Bullis MLOD-1, Camp Bullis MPA, and all JBSA compatibility zones, comparing growth pressure across Camp Bullis, Lackland, and Randolph."
  },
  {
    "order": 30,
    "id": "green-book-sites-gentrification-wave",
    "theme": "history-equity",
    "themeLabel": "History, Redlining & Civic Equity",
    "featured": true,
    "hook": "What stands on San Antonio's Green Book sites?",
    "question": "Across San Antonio's 287 historic Negro Motorist Green Book listings from 1938 to 1966, which sites have seen modern building permits, rezoned land, and surging 2026 property values?",
    "datasets": [
      "bexar-green-book-sites",
      "txgio-bexar-parcels",
      "cosa-zoning",
      "building-permits"
    ],
    "datasetLabels": [
      "1938-1966 Green Book Sites",
      "2026 Bexar Parcels",
      "CoSA Zoning",
      "Building Permits Issued"
    ],
    "why": "Pairing Bexar County's geocoded Green Book archive with current parcels, zoning, and building permits traces how Black San Antonio's historic corridors are transforming today.",
    "agentPrompt": "Read https://210maps.com/llms.txt for bexar-green-book-sites, txgio-bexar-parcels, cosa-zoning, and building-permits. Spatially join all 287 Green Book sites to their 2026 parcel market values, current zoning classifications, and building permits within 100 feet. Summarize how many sites remain residential vs commercial/redeveloped, median and peak 2026 values, and notable East Side corridors."
  },
  {
    "order": 18,
    "id": "officer-shootings-custodial-deaths-map",
    "theme": "policing-safety",
    "themeLabel": "Policing, Courts & Safety",
    "featured": true,
    "hook": "Officer shootings and custodial deaths by district",
    "question": "Where do Bexar County's 218 geocoded officer-involved shootings cluster across SAPD substations and equity tracts, and how do those agencies compare in Texas OAG custodial death reports?",
    "datasets": [
      "tx-oag-bexar-officer-shootings",
      "tx-oag-bexar-custodial-deaths",
      "sapd-districts",
      "census-tracts-equity-variables"
    ],
    "datasetLabels": [
      "Texas OAG Officer Shootings",
      "Texas OAG Custodial Deaths",
      "SAPD Patrol Districts",
      "Census Tract Equity Atlas"
    ],
    "why": "Combining two statutory Texas Attorney General oversight archives with SAPD patrol geography and equity scores creates a transparent local accountability map.",
    "agentPrompt": "Read https://210maps.com/llms.txt for tx-oag-bexar-officer-shootings, tx-oag-bexar-custodial-deaths, sapd-districts, and census-tracts-equity-variables. Spatially join the 218 officer-involved shootings to SAPD substations and equity census tracts, summarize fatal vs non-fatal counts by substation and equity tier, and pair that with an agency-level breakdown of OAG custodial deaths (normalizing agency name variants)."
  }
];

let allQuestionsPromise = null;

export async function loadAllAgentQuestions() {
  if (!allQuestionsPromise) {
    allQuestionsPromise = import('./saAgentQuestionsAll.js')
      .then(mod => {
        const rest = Array.isArray(mod.REMAINING_AGENT_QUESTIONS) ? mod.REMAINING_AGENT_QUESTIONS : [];
        return [...FEATURED_AGENT_QUESTIONS, ...rest].sort((a, b) => a.order - b.order);
      })
      .catch(err => {
        allQuestionsPromise = null;
        throw err;
      });
  }
  return allQuestionsPromise;
}

export function datasetBrowserPath(datasetId, entryMap = null) {
  if (!datasetId) {
    return '/';
  }
  const liveGroup = entryMap && typeof entryMap.get === 'function'
    ? entryMap.get(datasetId)?.groupId
    : null;
  const subcatalog = liveGroup || DATASET_SUBCATALOGS[datasetId];
  if (!subcatalog) {
    return '/';
  }
  return `/${subcatalog}/${datasetId}/collection.json`;
}

export function datasetBrowserHref(datasetId, entryMap = null) {
  return `#${datasetBrowserPath(datasetId, entryMap)}`;
}

export function questionBrowserPath(questionId) {
  if (!questionId) {
    return '/questions';
  }
  return `/questions/${encodeURIComponent(questionId)}`;
}

export function questionBrowserHref(questionId) {
  return `#${questionBrowserPath(questionId)}`;
}

export function questionPageHref(questionId, baseUrl) {
  const rawBase = typeof baseUrl === 'string'
    ? baseUrl
    : (typeof import.meta !== 'undefined' && import.meta.env && typeof import.meta.env.BASE_URL === 'string'
        ? import.meta.env.BASE_URL
        : '/');
  const normalizedBase = rawBase.endsWith('/') ? rawBase : `${rawBase}/`;
  if (!questionId) {
    return `${normalizedBase}questions/`;
  }
  return `${normalizedBase}questions/${encodeURIComponent(questionId)}/`;
}

export function questionShareUrl(questionId, siteUrl = 'https://210maps.com') {
  const base = String(siteUrl || 'https://210maps.com').replace(/\/+$/, '');
  if (!questionId) {
    return `${base}/questions/`;
  }
  return `${base}/questions/${encodeURIComponent(questionId)}/`;
}

export async function findAgentQuestionById(questionId) {
  if (!questionId) {
    return null;
  }
  const featured = FEATURED_AGENT_QUESTIONS.find(q => q.id === questionId);
  if (featured) {
    return featured;
  }
  const all = await loadAllAgentQuestions();
  return all.find(q => q.id === questionId) || null;
}

export function filterAgentQuestions(questions, { theme = 'all', query = '' } = {}) {
  const list = Array.isArray(questions) ? questions : [];
  const normalizedTheme = theme || 'all';
  const tokens = String(query || '')
    .toLowerCase()
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  return list.filter(item => {
    if (normalizedTheme === 'featured') {
      if (!item.featured) {
        return false;
      }
    }
    else if (normalizedTheme !== 'all' && item.theme !== normalizedTheme) {
      return false;
    }

    if (tokens.length === 0) {
      return true;
    }

    const haystack = [
      item.hook,
      item.question,
      item.why,
      item.themeLabel,
      ...(Array.isArray(item.datasets) ? item.datasets : []),
      ...(Array.isArray(item.datasetLabels) ? item.datasetLabels : [])
    ]
      .join(' ')
      .toLowerCase();

    return tokens.every(tok => haystack.includes(tok));
  });
}
