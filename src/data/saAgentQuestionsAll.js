// Remaining 40 cross-dataset San Antonio & Bexar County agent questions.
// Lazy-loaded by saAgentQuestions.js when a user filters by theme or opens
// the full 50-question browser.

export const REMAINING_AGENT_QUESTIONS = [
  {
    "order": 1,
    "id": "rent-burden-vs-affordable-pipeline",
    "theme": "housing-growth",
    "themeLabel": "Housing, Zoning & Growth",
    "featured": false,
    "hook": "Are affordable apartments reaching burdened renters?",
    "question": "Which Bexar County census tracts have the highest share of severely rent-burdened households yet zero planned units in the City's affordable housing pipeline or HUD LIHTC portfolio?",
    "datasets": [
      "hud-chas-housing-burden",
      "affordable-housing-pipeline",
      "hud-lihtc-housing"
    ],
    "datasetLabels": [
      "HUD Housing Cost Burden",
      "CoSA Affordable Housing Pipeline",
      "HUD LIHTC Properties"
    ],
    "why": "Joining federal HUD tract-level cost burden against both local NHSD pipeline projects and federal tax-credit complexes exposes the exact neighborhoods getting skipped.",
    "agentPrompt": "Read https://210maps.com/llms.txt for the GeoParquet URLs and CRS details of hud-chas-housing-burden, affordable-housing-pipeline, and hud-lihtc-housing. Spatially join NHSD pipeline projects and LIHTC developments to Bexar County census tracts in DuckDB, then rank the top 15 tracts with the highest severe housing cost burden (>50% of income) that have zero active or completed affordable units."
  },
  {
    "order": 2,
    "id": "voucher-rent-squeeze-zips",
    "theme": "housing-growth",
    "themeLabel": "Housing, Zoning & Growth",
    "featured": false,
    "hook": "Where housing vouchers still cover rent",
    "question": "Which San Antonio ZIP codes pair affordable 2026 home appraisals with HUD Fair Market Rents high enough for voucher holders without burying tenants in 311 code complaints?",
    "datasets": [
      "hud-fair-market-rents",
      "txgio-bexar-parcels",
      "service-calls-311"
    ],
    "datasetLabels": [
      "HUD Fair Market Rents",
      "2026 Bexar Parcels",
      "311 Service Calls"
    ],
    "why": "Combining federal voucher payment standards, county appraisal rolls, and municipal 311 maintenance logs lets renters weigh affordability against real housing quality by ZIP.",
    "agentPrompt": "Read https://210maps.com/llms.txt for hud-fair-market-rents, txgio-bexar-parcels, and service-calls-311. Aggregate median 2026 residential market value and property-maintenance 311 complaint volume per ZIP code, join with HUD 2-bedroom Small Area Fair Market Rents, and rank which 782xx ZIP codes offer the best balance of voucher purchasing power and low code-complaint density."
  },
  {
    "order": 3,
    "id": "vacant-historic-buildings-vs-311",
    "theme": "housing-growth",
    "themeLabel": "Housing, Zoning & Growth",
    "featured": false,
    "hook": "Vacant historic properties driving 311 blight",
    "question": "Which registered vacant buildings inside San Antonio's historic districts carry the highest 2026 appraised values while generating clusters of nearby 311 blight and dangerous-premises calls?",
    "datasets": [
      "vacant-buildings",
      "historic-districts",
      "txgio-bexar-parcels",
      "service-calls-311"
    ],
    "datasetLabels": [
      "Vacant Buildings Registry",
      "Historic Districts",
      "2026 Bexar Parcels",
      "311 Service Calls"
    ],
    "why": "Linking the Office of Historic Preservation vacant registry with county valuations and geocoded 311 complaints turns four separate city and county feeds into an actionable blight audit.",
    "agentPrompt": "Read https://210maps.com/llms.txt for vacant-buildings, historic-districts, txgio-bexar-parcels, and service-calls-311. Spatially join registered vacant buildings inside historic districts to their 2026 parcel market values and count 311 property-maintenance, graffiti, and dangerous-premises calls within 250 feet. Return the top 15 highest-value idle historic buildings with the heaviest nearby 311 activity."
  },
  {
    "order": 4,
    "id": "opportunity-zones-real-building-boom",
    "theme": "housing-growth",
    "themeLabel": "Housing, Zoning & Growth",
    "featured": false,
    "hook": "Did Opportunity Zones spark actual building?",
    "question": "Did San Antonio's 24 federal Qualified Opportunity Zones actually draw more issued building permits and new subdivision plats than neighboring non-OZ tracts with similar poverty?",
    "datasets": [
      "hud-opportunity-zones",
      "building-permits",
      "recorded-plats",
      "census-tracts-equity-variables"
    ],
    "datasetLabels": [
      "HUD Opportunity Zones",
      "Building Permits Issued",
      "Recorded Plats",
      "Census Tract Equity Atlas"
    ],
    "why": "Measuring federal tax-break zones directly against local permit issuance and subdivision plats tests whether tax incentives created real construction or paper gains.",
    "agentPrompt": "Read https://210maps.com/llms.txt for hud-opportunity-zones, building-permits, recorded-plats, and census-tracts-equity-variables. Reproject layers to a shared CRS in DuckDB, aggregate issued building permits and recorded plats per tract, and compare the 24 Qualified Opportunity Zones against non-OZ tracts in the same poverty bracket."
  },
  {
    "order": 5,
    "id": "unincorporated-etj-sprawl-vs-annexation",
    "theme": "housing-growth",
    "themeLabel": "Housing, Zoning & Growth",
    "featured": false,
    "hook": "Where Bexar sprawl outruns city limits",
    "question": "How many new subdivision plats and building footprints have popped up inside San Antonio's Extraterritorial Jurisdiction and non-annexation pockets outside city property tax rolls?",
    "datasets": [
      "etj-cosa",
      "non-annexation-agreements",
      "recorded-plats",
      "fema-bexar-buildings"
    ],
    "datasetLabels": [
      "CoSA ETJ Boundary",
      "Non-Annexation Agreements",
      "Recorded Plats",
      "FEMA Building Footprints"
    ],
    "why": "Overlaying municipal boundary politics with countywide building footprints and plat filings shows exactly where San Antonio's growth is escaping the city tax base.",
    "agentPrompt": "Read https://210maps.com/llms.txt for etj-cosa, non-annexation-agreements, recorded-plats, and fema-bexar-buildings. In DuckDB spatial, count recorded plats (total and since 2020) and 2025 FEMA building footprints falling inside San Antonio's ETJ and inside Chapter 43/212 non-annexation agreements, broken down by quadrant of Bexar County."
  },
  {
    "order": 6,
    "id": "suburban-zoning-clash-ne-bexar",
    "theme": "housing-growth",
    "themeLabel": "Housing, Zoning & Growth",
    "featured": false,
    "hook": "Border zoning clashes in northeast suburbs",
    "question": "Where do northeast Bexar suburbs like Universal City, Live Oak, Selma, and Windcrest place heavy commercial or industrial zoning right across the street from residential homes in a neighboring city?",
    "datasets": [
      "bexar-suburban-zoning",
      "other-cities-towns",
      "txgio-bexar-parcels"
    ],
    "datasetLabels": [
      "Suburban Municipal Zoning",
      "Bexar Suburban Cities",
      "2026 Bexar Parcels"
    ],
    "why": "210maps is the only place that harmonizes live zoning maps from six Bexar County suburbs alongside unified countywide parcel appraisals.",
    "agentPrompt": "Read https://210maps.com/llms.txt for bexar-suburban-zoning, other-cities-towns, and txgio-bexar-parcels. Identify commercial or industrial zoning polygons in Universal City, Live Oak, Selma, Windcrest, and Fair Oaks Ranch that sit within 300 feet of a different municipality's residential parcels, and summarize the affected border corridors and median neighboring home values."
  },
  {
    "order": 9,
    "id": "lomr-floodplain-loopholes-new-homes",
    "theme": "water-flood-climate",
    "themeLabel": "Water, Flood & Climate",
    "featured": false,
    "hook": "Where flood map revisions unlocked subdivisions",
    "question": "Where have FEMA Letters of Map Revision redrawn Bexar County floodplains since 2010 to allow new subdivision plats and building permits right beside SARA's prioritized Flood Damage Centers?",
    "datasets": [
      "sara-lomr-flood-revisions",
      "sara-flood-damage-centers",
      "recorded-plats",
      "building-permits"
    ],
    "datasetLabels": [
      "SARA LOMR Map Revisions",
      "SARA Flood Damage Centers",
      "Recorded Plats",
      "Building Permits Issued"
    ],
    "why": "Tracking FEMA map-revision polygons alongside SARA watershed damage centers and subsequent building permits shows where fill-and-build development reshaped creek risk.",
    "agentPrompt": "Read https://210maps.com/llms.txt for sara-lomr-flood-revisions, sara-flood-damage-centers, recorded-plats, and building-permits. Join LOMR polygons spatially to recorded plats and building permits filed inside them, highlight LOMRs within 1,000 feet of a SARA Flood Damage Center, and rank the creeks with the most post-LOMR construction."
  },
  {
    "order": 10,
    "id": "high-hazard-dams-downstream-exposure",
    "theme": "water-flood-climate",
    "themeLabel": "Water, Flood & Climate",
    "featured": false,
    "hook": "Homes sitting below Bexar's high-hazard dams",
    "question": "How many mapped floodplain structures sit downstream of Bexar County's 41 High Hazard Potential dams like Olmos, Calaveras, and Braunig, and what does 5-meter LiDAR elevation show about their drop?",
    "datasets": [
      "usace-bexar-dams",
      "fema-floodplains",
      "structures-in-floodplain",
      "txgio-bexar-lidar-dem"
    ],
    "datasetLabels": [
      "USACE National Dams",
      "FEMA Floodplains",
      "Structures in Floodplain",
      "5m LiDAR Elevation DEM"
    ],
    "why": "Pairing federal dam hazard inventories with local floodplain structures and bare-earth LiDAR lets residents quantify downstream exposure behind century-old flood-control structures.",
    "agentPrompt": "Read https://210maps.com/llms.txt for usace-bexar-dams, fema-floodplains, structures-in-floodplain, and txgio-bexar-lidar-dem. Filter USACE dams to High Hazard Potential, spatially summarize structures-in-floodplain within 2 miles downstream along intersecting FEMA floodplain zones, and sample the 5m LiDAR COG elevation difference between dam crests and nearby residential structures."
  },
  {
    "order": 11,
    "id": "creek-bacteria-vs-paddling-outfalls",
    "theme": "water-flood-climate",
    "themeLabel": "Water, Flood & Climate",
    "featured": false,
    "hook": "Storm outfalls along San Antonio paddling trails",
    "question": "Which San Antonio River paddling trail reaches and Mission Reach access points sit closest to dense municipal stormwater outfalls and elevated SARA E. coli water-quality readings?",
    "datasets": [
      "sara-water-quality-stations",
      "sara-river-parks-paddling",
      "outfalls"
    ],
    "datasetLabels": [
      "SARA Water Quality Stations",
      "SARA River Parks & Paddling",
      "Stormwater Outfalls"
    ],
    "why": "Connecting SARA's live water-quality telemetry and paddling trails with CoSA's 17,000 mapped stormwater outfalls links urban runoff directly to river recreation safety.",
    "agentPrompt": "Read https://210maps.com/llms.txt for sara-water-quality-stations, sara-river-parks-paddling, and outfalls. Count municipal stormwater outfalls within 500 feet of each SARA paddling segment and river park, join the nearest SARA water-quality monitoring stations, and highlight stretches with the highest outfall density and live E. coli CFU/100mL readings."
  },
  {
    "order": 12,
    "id": "floodplain-homes-equity-value",
    "theme": "water-flood-climate",
    "themeLabel": "Water, Flood & Climate",
    "featured": false,
    "hook": "Who lives inside Bexar's regulatory floodplains?",
    "question": "Are Bexar County's 9,508 floodplain structures concentrated in lower-value homes and high-burden EJScreen block groups along West and South Side creeks compared to wealthier basins?",
    "datasets": [
      "structures-in-floodplain",
      "txgio-bexar-parcels",
      "epa-bexar-ejscreen-walkability",
      "sara-watersheds"
    ],
    "datasetLabels": [
      "Structures in Floodplain",
      "2026 Bexar Parcels",
      "EPA EJScreen & Walkability",
      "SARA Major Watersheds"
    ],
    "why": "Direct parcel ID joins between CoSA's floodplain structure list and 2026 BCAD rolls, grouped by EPA EJScreen block groups and SARA basins, reveal the exact equity tilt of flood risk.",
    "agentPrompt": "Read https://210maps.com/llms.txt for structures-in-floodplain, txgio-bexar-parcels, epa-bexar-ejscreen-walkability, and sara-watersheds. Join floodplain structures to 2026 parcels on PropID = PROP_ID and spatially to EJScreen block groups and SARA watersheds. Compare median appraised values and low-income percentiles of floodplain homes across the six major watersheds."
  },
  {
    "order": 13,
    "id": "tree-variances-vs-heat-and-soil",
    "theme": "water-flood-climate",
    "themeLabel": "Water, Flood & Climate",
    "featured": false,
    "hook": "Tree clearing on high-runoff clay soils",
    "question": "Which San Antonio council districts approve the most developer tree-preservation variances inside mandatory stormwater detention areas and poorly draining USDA runoff soils?",
    "datasets": [
      "tree-variance-requests",
      "council-districts",
      "mandatory-detention-areas",
      "usda-ssurgo-soils"
    ],
    "datasetLabels": [
      "Tree Variance Requests",
      "City Council Districts",
      "Mandatory Detention Areas",
      "USDA SSURGO Soils"
    ],
    "why": "Connecting City tree-fund variance logs to council districts, stormwater detention zones, and NRCS hydrologic soil classes reveals where canopy loss hits flood-prone terrain hardest.",
    "agentPrompt": "Read https://210maps.com/llms.txt for tree-variance-requests, council-districts, mandatory-detention-areas, and usda-ssurgo-soils. Aggregate approved tree variances, project acreage, and dollars paid into the tree mitigation fund by Council District, then compare against each district's share of mandatory detention area and hydrologic soil group D (high-runoff clay) soils."
  },
  {
    "order": 14,
    "id": "smart-streetlights-heat-noise-air",
    "theme": "water-flood-climate",
    "themeLabel": "Water, Flood & Climate",
    "featured": false,
    "hook": "Microclimate heat, noise, and air by corridor",
    "question": "How much hotter, louder, and smokier are SmartSA streetlight sensors in Downtown compared to Brooks and the Medical Center during summer rush hours near high-traffic TxDOT counters?",
    "datasets": [
      "smart-streetlights-weather",
      "smart-streetlights-air-quality",
      "smart-streetlights-sound-level",
      "txdot-traffic-counts"
    ],
    "datasetLabels": [
      "SmartSA Weather Sensors",
      "SmartSA Air Quality Sensors",
      "SmartSA Sound Sensors",
      "TxDOT Traffic Counts"
    ],
    "why": "Combining over 7 million SmartSA IoT sensor observations across three Innovation Zones with state highway traffic counts creates a hyper-local microclimate benchmark.",
    "agentPrompt": "Read https://210maps.com/llms.txt for smart-streetlights-weather, smart-streetlights-air-quality, smart-streetlights-sound-level, and txdot-traffic-counts. Aggregate daytime peak temperature, particulate/air-quality readings, and ambient decibel levels across Downtown, Brooks, and Medical Center sensors, and correlate each cluster with the nearest TxDOT Annual Average Daily Traffic counts."
  },
  {
    "order": 16,
    "id": "nibrs-clearance-gap-across-42-agencies",
    "theme": "policing-safety",
    "themeLabel": "Policing, Courts & Safety",
    "featured": false,
    "hook": "Which Bexar police agencies solve crimes?",
    "question": "Across all 42 Bexar County law enforcement agencies from 2018 to 2025, do departments with more sworn officers per 1,000 residents actually arrest more suspects for violent and property offenses?",
    "datasets": [
      "fbi-nibrs-bexar-incidents",
      "fbi-nibrs-bexar-arrests",
      "fbi-bexar-police-staffing"
    ],
    "datasetLabels": [
      "FBI NIBRS Incidents (42 Agencies)",
      "FBI NIBRS Arrests",
      "FBI Police Staffing"
    ],
    "why": "Linking nearly a million incident-level NIBRS offenses to NIBRS arrests and 66 years of staffing records lets residents test whether police headcount translates to solved cases.",
    "agentPrompt": "Read https://210maps.com/llms.txt for fbi-nibrs-bexar-incidents, fbi-nibrs-bexar-arrests, and fbi-bexar-police-staffing. Join by ORI and year (2018-2025) in DuckDB to compute arrest-to-incident ratios for violent vs property offenses across all 42 Bexar agencies, then compare those rates against officers per 1,000 residents."
  },
  {
    "order": 17,
    "id": "arrests-vs-court-backlog-bottleneck",
    "theme": "policing-safety",
    "themeLabel": "Policing, Courts & Safety",
    "featured": false,
    "hook": "Where Bexar's criminal court backlog builds",
    "question": "Is Bexar County's felony and misdemeanor criminal court backlog being driven by more police arrests, specific Texas Penal Code charges, or slower court dispositions since 2018?",
    "datasets": [
      "tx-oca-bexar-criminal-caseloads",
      "tx-dps-bexar-cch-statutes",
      "fbi-nibrs-bexar-arrests"
    ],
    "datasetLabels": [
      "Texas OCA Court Caseloads",
      "Texas DPS Arrests by Statute",
      "FBI NIBRS Arrests"
    ],
    "why": "Stitching together state court dockets, statute-level DPS arrest and conviction logs, and NIBRS arrests follows cases from the street all the way to the courthouse.",
    "agentPrompt": "Read https://210maps.com/llms.txt for tx-oca-bexar-criminal-caseloads, tx-dps-bexar-cch-statutes, and fbi-nibrs-bexar-arrests. Compare annual felony and misdemeanor filings, dispositions, and pending dockets from 2018-2026 against total Bexar arrests, and identify which Penal Code statutes in 2023-2025 have the largest gap between arrests and convictions."
  },
  {
    "order": 19,
    "id": "bars-late-night-crashes-911-surge",
    "theme": "policing-safety",
    "themeLabel": "Policing, Courts & Safety",
    "featured": false,
    "hook": "Nightlife alcohol sales vs crashes and 911",
    "question": "Do the San Antonio ZIP codes with the highest Comptroller mixed-beverage bar sales also lead Bexar County in late-night severe crashes and SAPD and SAFD 911 call volume?",
    "datasets": [
      "tx-bexar-mixed-beverage-sales",
      "aampo-severe-crashes",
      "sapd-calls-for-service",
      "safd-calls-for-service"
    ],
    "datasetLabels": [
      "Mixed Beverage Tax Sales",
      "AAMPO Severe Crashes",
      "SAPD 911 Calls",
      "SAFD Fire/EMS Calls"
    ],
    "why": "Joining state alcohol tax filings with millions of SAPD and SAFD dispatch logs and TxDOT crash points separates noisy entertainment stereotypes from real late-night risk.",
    "agentPrompt": "Read https://210maps.com/llms.txt for tx-bexar-mixed-beverage-sales, aampo-severe-crashes, sapd-calls-for-service, and safd-calls-for-service (plus bexar-zip-codes if needed for spatial ZIP tagging of crashes). Aggregate recent annual mixed-beverage gross receipts by ZIP code alongside late-night (10pm-3am) severe crashes and SAPD/SAFD call volumes, comparing Downtown, Pearl/St. Mary's, Stone Oak, and La Cantera."
  },
  {
    "order": 20,
    "id": "unincorporated-fire-esd-coverage-gaps",
    "theme": "policing-safety",
    "themeLabel": "Policing, Courts & Safety",
    "featured": false,
    "hook": "Fire station distance in fast-growing county ESDs",
    "question": "Which rapidly growing neighborhoods in Bexar County's 12 Emergency Services Districts have thousands of homes and recent Sheriff incidents sitting miles from the nearest ESD fire station?",
    "datasets": [
      "bexar-emergency-service-districts",
      "bexar-esd-fire-stations",
      "fema-bexar-buildings",
      "bcso-incidents-30d"
    ],
    "datasetLabels": [
      "Bexar County ESDs",
      "ESD & Suburban Fire Stations",
      "FEMA Building Footprints",
      "BCSO 30-Day Incidents"
    ],
    "why": "Unincorporated Bexar residents rely on county ESDs and the Sheriff rather than SAFD or SAPD, and 210maps is the first catalog to unify all four layers.",
    "agentPrompt": "Read https://210maps.com/llms.txt for bexar-emergency-service-districts, bexar-esd-fire-stations, fema-bexar-buildings, and bcso-incidents-30d. Reproject to EPSG:2278 in DuckDB, assign buildings and BCSO incidents to each of the 12 ESDs, compute distance to the nearest ESD fire station, and rank which ESDs have the largest share of buildings over 3 miles from a station."
  },
  {
    "order": 21,
    "id": "arson-and-failed-fire-inspections",
    "theme": "policing-safety",
    "themeLabel": "Policing, Courts & Safety",
    "featured": false,
    "hook": "Failed fire inspections, vacant buildings, and arson",
    "question": "Do SAFD fire-response districts with the highest clusters of registered vacant buildings and failed fire inspections also record the most arson investigations?",
    "datasets": [
      "safd-inspections",
      "safd-arson-investigations",
      "safd-areas-of-responsibility",
      "vacant-buildings"
    ],
    "datasetLabels": [
      "SAFD Fire Inspections",
      "SAFD Arson Investigations",
      "SAFD Response Areas",
      "Vacant Buildings Registry"
    ],
    "why": "Cross-referencing fire prevention inspections, arson case logs, and vacant-building addresses lets residents see where unaddressed hazards turn into real fires.",
    "agentPrompt": "Read https://210maps.com/llms.txt for safd-inspections, safd-arson-investigations, safd-areas-of-responsibility, and vacant-buildings. Aggregate vacant building counts by SAFD area and ZIP/district, compare against SAFD fire inspection violation rates and arson investigation counts, and highlight the top hotspot neighborhoods."
  },
  {
    "order": 23,
    "id": "loop-1604-i35-congestion-vs-crashes",
    "theme": "streets-transit",
    "themeLabel": "Streets, Crashes & Transit",
    "featured": false,
    "hook": "Worst highway bottlenecks mixing traffic and crashes",
    "question": "Along Loop 1604, I-35, I-10, and US-281, which AAMPO congestion corridors combine surging daily traffic volumes, peak fatal-and-serious crash density, and aging TxDOT bridges?",
    "datasets": [
      "aampo-congestion-corridors",
      "txdot-traffic-counts",
      "aampo-severe-crashes",
      "txdot-bridges"
    ],
    "datasetLabels": [
      "AAMPO Congestion Corridors",
      "TxDOT Traffic Counts",
      "AAMPO Severe Crashes",
      "TxDOT Bridge Inventory"
    ],
    "why": "Unifying regional MPO congestion scores, TxDOT traffic counters, crash records, and bridge inspection ratings builds a commuter-first stress test of Bexar's highways.",
    "agentPrompt": "Read https://210maps.com/llms.txt for aampo-congestion-corridors, txdot-traffic-counts, aampo-severe-crashes, and txdot-bridges. Spatially buffer each AAMPO congestion corridor by 500 feet in DuckDB, summarize 2019-2024 severe crashes, latest AADT traffic volumes, and bridge condition ratings along each corridor, and rank Bexar County's 15 most hazardous bottlenecks."
  },
  {
    "order": 24,
    "id": "via-green-line-transit-equity-gaps",
    "theme": "streets-transit",
    "themeLabel": "Streets, Crashes & Transit",
    "featured": false,
    "hook": "Transit-dependent tracts missing high-frequency buses",
    "question": "Beyond the planned VIA Green Line corridor, which high-need San Antonio census tracts have the lowest daily scheduled bus departures per resident despite severe housing cost burden?",
    "datasets": [
      "via-transit-stops",
      "via-transit-routes",
      "census-tracts-equity-variables",
      "hud-chas-housing-burden"
    ],
    "datasetLabels": [
      "VIA Transit Stops",
      "VIA Bus & Rapid Routes",
      "Census Tract Equity Atlas",
      "HUD Housing Cost Burden"
    ],
    "why": "Joining live GTFS stop departure frequencies directly to tract-level equity and rent burden measures actual service quality rather than just counting bus-stop signs.",
    "agentPrompt": "Read https://210maps.com/llms.txt for via-transit-stops, via-transit-routes, census-tracts-equity-variables, and hud-chas-housing-burden. Sum daily scheduled_departures across all VIA stops inside each Bexar census tract, join to equity indicators and CHAS housing burden, and rank the highest-need neighborhoods with the weakest transit frequency."
  },
  {
    "order": 25,
    "id": "school-zones-missing-sidewalks-crosswalks",
    "theme": "streets-transit",
    "themeLabel": "Streets, Crashes & Transit",
    "featured": false,
    "hook": "School zones lacking sidewalks near pedestrian crashes",
    "question": "Which San Antonio public and charter school zones have the thinnest sidewalk coverage and fewest marked crosswalks while sitting next to documented severe pedestrian injury areas?",
    "datasets": [
      "tea-public-schools",
      "school-zones",
      "cosa-sidewalks",
      "severe-pedestrian-injury-areas"
    ],
    "datasetLabels": [
      "TEA Public & Charter Schools",
      "Reduced-Speed School Zones",
      "CoSA Sidewalk Network",
      "Severe Pedestrian Injury Areas"
    ],
    "why": "Intersecting state school campuses with City school-zone boundaries, 141,000 sidewalk segments, and Vision Zero pedestrian crash corridors flags unsafe walks to school.",
    "agentPrompt": "Read https://210maps.com/llms.txt for tea-public-schools, school-zones, cosa-sidewalks, and severe-pedestrian-injury-areas. Reproject to EPSG:2278, compute total sidewalk length within a 1/4-mile walk shed around each school campus inside CoSA, flag campuses within 500 feet of a Severe Pedestrian Injury Area, and rank the 15 campuses with the sharpest sidewalk-safety deficit."
  },
  {
    "order": 26,
    "id": "pothole-311-calls-vs-pavement-and-bonds",
    "theme": "streets-transit",
    "themeLabel": "Streets, Crashes & Transit",
    "featured": false,
    "hook": "Are the worst streets actually getting repaved?",
    "question": "Which San Antonio neighborhoods have the lowest Public Works pavement condition scores and heaviest 311 pothole complaints yet no scheduled IMP street maintenance or bond project?",
    "datasets": [
      "pavements",
      "service-calls-311",
      "imp-streets",
      "bond-project-line"
    ],
    "datasetLabels": [
      "Pavement Condition Inventory",
      "311 Service Calls",
      "IMP Street Projects",
      "Current Bond Project Lines"
    ],
    "why": "Comparing engineering pavement ratings against resident 311 complaints and the City's five-year paving schedule exposes which crumbling blocks fell off the repair list.",
    "agentPrompt": "Read https://210maps.com/llms.txt for pavements, service-calls-311, imp-streets, and bond-project-line. Identify low-rated pavement segments clustered with high 311 pothole/street-maintenance calls that do not intersect any IMP street project or current bond project line, and group the worst neglected corridors by Council District."
  },
  {
    "order": 27,
    "id": "bike-greenways-high-stress-barriers",
    "theme": "streets-transit",
    "themeLabel": "Streets, Crashes & Transit",
    "featured": false,
    "hook": "High-stress arterials severing San Antonio's greenways",
    "question": "Where do high-stress AAMPO roadways and severe bicyclist injury zones cut directly across the Howard W. Peak Greenway trail network without protected bike facilities?",
    "datasets": [
      "aampo-bike-stress",
      "park-trails",
      "bike-facilities",
      "severe-bicyclist-injury-areas"
    ],
    "datasetLabels": [
      "AAMPO Bike Traffic Stress",
      "Park & Greenway Trails",
      "City Bike Facilities",
      "Severe Bicyclist Injury Areas"
    ],
    "why": "Overlaying regional bike Level of Traffic Stress ratings with off-road greenways and severe cyclist crash hotspots pinpoints the exact road crossings keeping riders off bikes.",
    "agentPrompt": "Read https://210maps.com/llms.txt for aampo-bike-stress, park-trails, bike-facilities, and severe-bicyclist-injury-areas. Find where Level of Traffic Stress (LTS) 3 and 4 arterials intersect or pass within 150 feet of off-road park trails without a connecting bike facility, and highlight intersections overlapping severe bicyclist injury areas."
  },
  {
    "order": 28,
    "id": "downtown-parking-vs-transit-and-bars",
    "theme": "streets-transit",
    "themeLabel": "Streets, Crashes & Transit",
    "featured": false,
    "hook": "Downtown land devoted to parking near transit",
    "question": "Ahead of Project Marvel parking debates, how many acres and how much 2026 appraised value inside the Central Business District sit in public parking lots or low-intensity uses right beside high-frequency VIA stops?",
    "datasets": [
      "downtown-parking",
      "via-transit-stops",
      "central-business-district",
      "txgio-bexar-parcels"
    ],
    "datasetLabels": [
      "Downtown Public Parking",
      "VIA Transit Stops",
      "Central Business District",
      "2026 Bexar Parcels"
    ],
    "why": "Measuring City parking facilities and downtown parcel acreage directly next to VIA's highest-frequency stops grounds downtown parking debates in hard spatial facts.",
    "agentPrompt": "Read https://210maps.com/llms.txt for downtown-parking, via-transit-stops, central-business-district, and txgio-bexar-parcels. Inside the Central Business District, map all City-operated parking facilities and vacant/parking parcels, sum their acreage and 2026 market value, and calculate how many scheduled daily VIA bus departures stop within a 5-minute walk (1/4 mile)."
  },
  {
    "order": 31,
    "id": "1896-sanborn-survivors-vs-demolitions",
    "theme": "history-equity",
    "themeLabel": "History, Redlining & Civic Equity",
    "featured": false,
    "hook": "Unprotected 1896 buildings still standing today",
    "question": "Which of the 15,349 San Antonio buildings mapped in 1896 still overlap a modern 2025 building footprint yet sit completely outside any City historic district or landmark designation?",
    "datasets": [
      "historic-san-antonio-1896",
      "fema-bexar-buildings",
      "historic-landmark-sites",
      "historic-districts"
    ],
    "datasetLabels": [
      "1896 Sanborn Buildings",
      "FEMA Building Footprints",
      "Historic Landmark Sites",
      "Historic Districts"
    ],
    "why": "Matching 19th-century Sanborn footprints against June 2025 FEMA footprints and preservation boundaries uncovers San Antonio's most vulnerable surviving 130-year-old buildings.",
    "agentPrompt": "Read https://210maps.com/llms.txt for historic-san-antonio-1896, fema-bexar-buildings, historic-landmark-sites, and historic-districts. Reproject to EPSG:2278 in DuckDB, identify 1896 footprints that substantially overlap a 2025 FEMA building footprint, filter out those already inside historic districts or within 50 feet of a landmark, and summarize surviving building types and street corridors."
  },
  {
    "order": 32,
    "id": "broadband-digital-divide-redlining-equity",
    "theme": "history-equity",
    "themeLabel": "History, Redlining & Civic Equity",
    "featured": false,
    "hook": "San Antonio's remaining broadband dead zones",
    "question": "Which Bexar County neighborhoods still suffer weak fiber competition in the December 2025 FCC broadband map, and how closely do those dead zones track 1935 redlining and distance to public libraries?",
    "datasets": [
      "fcc-bexar-broadband",
      "bexar-redlining-1935",
      "census-tracts-equity-variables",
      "library-branches"
    ],
    "datasetLabels": [
      "FCC Broadband (H3 Hexes)",
      "1935 HOLC Redlining Map",
      "Census Tract Equity Atlas",
      "Public Library Branches"
    ],
    "why": "Overlaying 5,055 FCC H3 broadband hexagons with historic redlining, equity scores, and SAPL branch locations maps where families still depend on libraries for fast internet.",
    "agentPrompt": "Read https://210maps.com/llms.txt for fcc-bexar-broadband, bexar-redlining-1935, census-tracts-equity-variables, and library-branches. Identify H3 hexagons with the lowest gigabit/fiber availability or fewest ISP providers, compare inside vs outside 1935 redlined areas and equity tiers, and measure distance to the nearest San Antonio Public Library branch."
  },
  {
    "order": 33,
    "id": "2024-vote-turnout-vs-polling-access",
    "theme": "history-equity",
    "themeLabel": "History, Redlining & Civic Equity",
    "featured": false,
    "hook": "Did polling distance shape 2024 Bexar turnout?",
    "question": "In the November 2024 election, did Bexar County voter precincts farther from Early Voting centers and VIA bus stops post lower early-voting shares than better-connected precincts?",
    "datasets": [
      "bexar-elections-2024",
      "bexar-polling-locations",
      "via-transit-stops",
      "census-tracts-equity-variables"
    ],
    "datasetLabels": [
      "2024 Election Results",
      "Early & Election Day Polls",
      "VIA Transit Stops",
      "Census Tract Equity Atlas"
    ],
    "why": "Connecting 776 precinct-level 2024 vote totals with countywide Vote Center locations and VIA stops tests how physical and transit access affects local turnout.",
    "agentPrompt": "Read https://210maps.com/llms.txt for bexar-elections-2024, bexar-polling-locations, via-transit-stops, and census-tracts-equity-variables. Calculate each precinct's distance to the nearest Early Voting location and its count of VIA bus stops, then correlate those access metrics with early-voting share and total ballots cast across equity quartiles."
  },
  {
    "order": 34,
    "id": "world-heritage-missions-development-pressure",
    "theme": "history-equity",
    "themeLabel": "History, Redlining & Civic Equity",
    "featured": false,
    "hook": "Development pressure around the World Heritage Missions",
    "question": "How much new permit activity, preliminary platting, and 2026 parcel appreciation is pressing against San Antonio's UNESCO World Heritage Buffer Zone and Mission Protection viewsheds?",
    "datasets": [
      "world-heritage-buffer",
      "mission-protection-overlay-district",
      "building-permit-applications",
      "txgio-bexar-parcels"
    ],
    "datasetLabels": [
      "World Heritage Buffer Zone",
      "Mission Protection Overlay",
      "Building Permit Applications",
      "2026 Bexar Parcels"
    ],
    "why": "Tracking live development applications right inside and along the UNESCO Mission buffers gives South Side residents early visibility into viewshed and displacement pressure.",
    "agentPrompt": "Read https://210maps.com/llms.txt for world-heritage-buffer, mission-protection-overlay-district, building-permit-applications, and txgio-bexar-parcels. Count building permit applications inside and within 1/2 mile of the World Heritage Buffer and Mission Protection Overlay, and compare median 2026 residential and commercial parcel values inside the buffer vs surrounding South Side tracts."
  },
  {
    "order": 35,
    "id": "bond-dollars-vs-equity-neighborhoods",
    "theme": "history-equity",
    "themeLabel": "History, Redlining & Civic Equity",
    "featured": false,
    "hook": "How San Antonio bond projects split by equity",
    "question": "Between the 2012 bond program and current voter-approved bond projects, did San Antonio's capital projects shift more heavily toward high-need equity tracts across the 10 council districts?",
    "datasets": [
      "bond-projects",
      "bond-project-points-2012",
      "redistricted-council-districts-2022",
      "census-tracts-equity-variables"
    ],
    "datasetLabels": [
      "Current Bond Projects",
      "2012 Bond Projects",
      "Council Districts (2022)",
      "Census Tract Equity Atlas"
    ],
    "why": "Comparing two generations of City bond project maps against official Equity Atlas scores shows whether San Antonio's equity-budgeting promise shows up on the ground.",
    "agentPrompt": "Read https://210maps.com/llms.txt for bond-projects, bond-project-points-2012, redistricted-council-districts-2022, and census-tracts-equity-variables. Spatially join 2012 and current bond project points to both Council Districts and Equity Atlas census tracts, and compare the share of projects landing in the highest-need equity quartile then vs now."
  },
  {
    "order": 37,
    "id": "school-ratings-vs-property-values-district-borders",
    "theme": "schools-health-food",
    "themeLabel": "Schools, Health & Food Access",
    "featured": false,
    "hook": "How school district borders swing home values",
    "question": "Along shared Bexar County school district lines like Alamo Heights ISD, NEISD, Northside ISD, and SAISD, how much do 2026 residential home values jump across the border alongside 2024-2025 TEA A-F campus ratings?",
    "datasets": [
      "tea-bexar-school-ratings",
      "bexar-county-school-districts",
      "txgio-bexar-parcels"
    ],
    "datasetLabels": [
      "2025 TEA A-F School Ratings",
      "Bexar School Districts",
      "2026 Bexar Parcels"
    ],
    "why": "Pairing all 520 rated Bexar campuses with 2026 parcel appraisals across 15 ISD boundaries quantifies the exact real-estate premium tied to district lines.",
    "agentPrompt": "Read https://210maps.com/llms.txt for tea-bexar-school-ratings, bexar-county-school-districts, and txgio-bexar-parcels. Summarize average TEA overall_score and A/B/C/D/F campus distribution for each of Bexar County's 15 ISDs alongside median 2026 residential market value, then compare homes within 1/4 mile on opposite sides of the Alamo Heights ISD / SAISD and NEISD / SAISD borders."
  },
  {
    "order": 38,
    "id": "snap-grocery-deserts-vs-bus-routes",
    "theme": "schools-health-food",
    "themeLabel": "Schools, Health & Food Access",
    "featured": false,
    "hook": "SNAP grocery deserts without bus service",
    "question": "Which low-income Bexar County census tracts have zero full SNAP supermarkets or grocery stores, rely mainly on convenience stores, and lack frequent VIA bus service to reach fresh food?",
    "datasets": [
      "usda-food-access",
      "usda-snap-farmers-markets",
      "via-transit-stops",
      "epa-bexar-ejscreen-walkability"
    ],
    "datasetLabels": [
      "USDA Food Access Atlas",
      "SNAP Retailers & Markets",
      "VIA Transit Stops",
      "EPA EJScreen & Walkability"
    ],
    "why": "Separating SNAP supermarkets and farmers markets from convenience stores, then layering VIA transit stops and walkability scores, pinpoints San Antonio's true transit-food deserts.",
    "agentPrompt": "Read https://210maps.com/llms.txt for usda-food-access, usda-snap-farmers-markets, via-transit-stops, and epa-bexar-ejscreen-walkability. For all low-income Bexar census tracts, count SNAP supermarkets/super stores/grocery stores vs convenience stores and farmers markets, join VIA stop counts and walkability scores, and rank the worst grocery-and-transit desert tracts by SNAP household count."
  },
  {
    "order": 39,
    "id": "chronic-disease-asthma-diabetes-vs-pollution",
    "theme": "schools-health-food",
    "themeLabel": "Schools, Health & Food Access",
    "featured": false,
    "hook": "Asthma, diabetes, pollution, and leaking tanks",
    "question": "Which Bexar County neighborhoods combine the highest 2025 CDC asthma and diabetes prevalence with peak EPA diesel pollution, low food access, and clusters of TCEQ leaking petroleum storage tanks?",
    "datasets": [
      "cdc-places-bexar",
      "epa-bexar-ejscreen-walkability",
      "tceq-remediation-lpst",
      "bexar-zip-codes"
    ],
    "datasetLabels": [
      "2025 CDC PLACES Health",
      "EPA EJScreen & Walkability",
      "TCEQ Remediation & LPST",
      "Bexar ZIP Codes"
    ],
    "why": "Bringing federal chronic-disease estimates together with EPA air-pollution percentiles and state toxic-site cleanup logs highlights compounding neighborhood health burdens.",
    "agentPrompt": "Read https://210maps.com/llms.txt for cdc-places-bexar, epa-bexar-ejscreen-walkability, tceq-remediation-lpst, and bexar-zip-codes. Aggregate open and total TCEQ LPST/remediation cases by ZIP code, spatially link tracts and block groups to ZIPs, and rank the neighborhoods with the worst combined asthma, diabetes, diesel-PM percentile, and leaking-tank counts."
  },
  {
    "order": 40,
    "id": "childcare-deserts-in-fast-growing-suburbs",
    "theme": "schools-health-food",
    "themeLabel": "Schools, Health & Food Access",
    "featured": false,
    "hook": "Childcare deserts in booming Bexar corridors",
    "question": "Which fast-growing outer-loop and South Side Bexar census tracts added the most new residential permits and plats while offering the fewest licensed HHSC childcare seats per family?",
    "datasets": [
      "hhsc-bexar-childcare",
      "building-permits",
      "recorded-plats",
      "hud-chas-housing-burden"
    ],
    "datasetLabels": [
      "HHSC Licensed Childcare",
      "Building Permits Issued",
      "Recorded Plats",
      "HUD Housing Cost Burden"
    ],
    "why": "Comparing state childcare seat capacity directly against residential building booms shows parents and planners where family infrastructure is trailing far behind new subdivisions.",
    "agentPrompt": "Read https://210maps.com/llms.txt for hhsc-bexar-childcare, building-permits, recorded-plats, and hud-chas-housing-burden. Sum total licensed childcare capacity (and subsidy-accepting seats) per Bexar census tract alongside post-2020 residential building permits, recorded plats, and household counts, then rank the fastest-growing tracts with the lowest childcare capacity."
  },
  {
    "order": 41,
    "id": "park-and-spark-access-for-kids",
    "theme": "schools-health-food",
    "themeLabel": "Schools, Health & Food Access",
    "featured": false,
    "hook": "Elementary schools missing a walkable park",
    "question": "Which San Antonio public elementary schools sit more than a half-mile from both a City park and a shared-use SPark school-park site inside low-walkability neighborhoods?",
    "datasets": [
      "tea-public-schools",
      "park-boundaries",
      "spark-sites",
      "epa-bexar-ejscreen-walkability"
    ],
    "datasetLabels": [
      "TEA Public & Charter Schools",
      "City Park Boundaries",
      "SPark School-Park Sites",
      "EPA EJScreen & Walkability"
    ],
    "why": "Measuring distance from every elementary campus to municipal parks and SPark sites points the City straight to the best candidates for the next shared-use schoolyard.",
    "agentPrompt": "Read https://210maps.com/llms.txt for tea-public-schools, park-boundaries, spark-sites, and epa-bexar-ejscreen-walkability. Filter to elementary campuses inside San Antonio, compute distance in EPSG:2278 to the nearest park boundary and SPark site, join EPA walkability and low-income percentiles, and list the top 20 elementary schools that need a park or SPark partnership."
  },
  {
    "order": 42,
    "id": "stray-dogs-shelter-intake-vs-311-hotspots",
    "theme": "schools-health-food",
    "themeLabel": "Schools, Health & Food Access",
    "featured": false,
    "hook": "Neighborhoods driving San Antonio's animal crisis",
    "question": "Which San Antonio council districts and high-need equity tracts generate the steepest share of 311 stray and dangerous-animal calls alongside seasonal surges in Animal Care Services shelter intake?",
    "datasets": [
      "service-calls-311",
      "daily-shelter-intake",
      "redistricted-council-districts-2022",
      "census-tracts-equity-variables"
    ],
    "datasetLabels": [
      "311 Service Calls",
      "ACS Daily Shelter Intake",
      "Council Districts (2022)",
      "Census Tract Equity Atlas"
    ],
    "why": "Pairing geocoded 311 animal complaints with daily ACS shelter intake and district boundaries links neighborhood stray-dog surges directly to shelter capacity pressure.",
    "agentPrompt": "Read https://210maps.com/llms.txt for service-calls-311, daily-shelter-intake, redistricted-council-districts-2022, and census-tracts-equity-variables. Filter 311 calls to Animal Care Services categories, rank Council Districts and equity tracts by call volume and open/response times, and align monthly 311 animal spikes with ACS daily shelter intake trends."
  },
  {
    "order": 44,
    "id": "endangered-karst-caves-vs-subdivision-plats",
    "theme": "land-military-economy",
    "themeLabel": "Land, Military & Local Economy",
    "featured": false,
    "hook": "Subdivisions colliding with endangered karst caves",
    "question": "Where are new preliminary plats and northwest Bexar growth colliding with federal critical habitat for San Antonio's eight endangered karst cave species and visible clearing in 2024 NAIP aerial imagery?",
    "datasets": [
      "usfws-bexar-critical-habitat",
      "usgs-bexar-geology-karst",
      "preliminary-plats",
      "txgio-bexar-naip-2024"
    ],
    "datasetLabels": [
      "USFWS Critical Habitat",
      "USGS Geology & Karst",
      "Preliminary Plats",
      "2024 NAIP Aerial Imagery"
    ],
    "why": "Combining federal Endangered Species Act polygons, karst geology, early-stage preliminary plats, and 60cm aerial imagery spots habitat conflicts before bulldozers arrive.",
    "agentPrompt": "Read https://210maps.com/llms.txt for usfws-bexar-critical-habitat, usgs-bexar-geology-karst, preliminary-plats, and txgio-bexar-naip-2024. Find all preliminary plats intersecting or within 1,000 feet of USFWS Bexar karst critical habitat units, list which endangered cave invertebrates are affected, and note bounding boxes to inspect recent land clearing in the 2024 NAIP COG."
  },
  {
    "order": 45,
    "id": "shrinking-farmland-soils-vs-suburban-plats",
    "theme": "land-military-economy",
    "themeLabel": "Land, Military & Local Economy",
    "featured": false,
    "hook": "Bexar's best farmland soils turning into rooftops",
    "question": "Across South and East Bexar County, how many acres of prime USDA farmland soils and active 2024 cropland are already earmarked for conversion under recorded plats and master development plans?",
    "datasets": [
      "usda-cropland-2024",
      "usda-ssurgo-soils",
      "recorded-plats",
      "master-development-plans"
    ],
    "datasetLabels": [
      "2024 USDA Cropland Raster",
      "USDA SSURGO Soils",
      "Recorded Plats",
      "Master Development Plans"
    ],
    "why": "Intersecting NRCS prime-farmland soil classes and the 30m 2024 Cropland raster with suburban master development plans measures how fast Bexar's agricultural belt is disappearing.",
    "agentPrompt": "Read https://210maps.com/llms.txt for usda-cropland-2024, usda-ssurgo-soils, recorded-plats, and master-development-plans. Calculate acres of prime farmland soil map units overlapped by Master Development Plans and post-2020 recorded plats in DuckDB, and cross-check active crop classes from the 2024 USDA Cropland COG inside the largest upcoming development polygons."
  },
  {
    "order": 46,
    "id": "tax-incentives-tirz-vs-small-business-loans",
    "theme": "land-military-economy",
    "themeLabel": "Land, Military & Local Economy",
    "featured": false,
    "hook": "Do City tax breaks match small-business loans?",
    "question": "Do San Antonio's Inclusive Growth Area tiers and TIRZ districts overlap the census tracts actually receiving federal small-business loans, or are high-poverty tracts still starved of capital?",
    "datasets": [
      "inclusive-growth-area-tiers",
      "tax-increment-reinvestment-zones",
      "access-to-capital",
      "census-tracts-equity-variables"
    ],
    "datasetLabels": [
      "Inclusive Growth Tiers",
      "TIRZ Districts",
      "Access to Capital Loans",
      "Census Tract Equity Atlas"
    ],
    "why": "Connecting City tax-abatement maps to tract-level federal small-business lending reveals whether public incentives and private bank capital reach the same neighborhoods.",
    "agentPrompt": "Read https://210maps.com/llms.txt for inclusive-growth-area-tiers, tax-increment-reinvestment-zones, access-to-capital, and census-tracts-equity-variables. Join federal small-business lending amounts to Bexar census tracts, tag each tract by Inclusive Growth Tier and TIRZ overlap, and compare lending dollars per resident across Tier I, Tier II, TIRZ, and non-incentive tracts."
  },
  {
    "order": 47,
    "id": "jet-noise-flight-paths-vs-home-values",
    "theme": "land-military-economy",
    "themeLabel": "Land, Military & Local Economy",
    "featured": false,
    "hook": "How jet-noise zones discount Bexar home values",
    "question": "How much less are 2026 residential parcels appraised inside the SAT Airport Hazard Overlay and JBSA Lackland and Randolph Military Airport Overlay Zones compared to homes just outside the flight corridor?",
    "datasets": [
      "txgio-bexar-parcels",
      "airport-hazard-overlay-district",
      "military-airport-overlay-zone",
      "jbsa-military-compatibility"
    ],
    "datasetLabels": [
      "2026 Bexar Parcels",
      "Airport Hazard Overlay",
      "Military Airport Overlay",
      "JBSA Military Compatibility"
    ],
    "why": "Comparing countywide 2026 appraisals right across civilian and military flight-zone edges puts a concrete dollar figure on aircraft noise and height restrictions.",
    "agentPrompt": "Read https://210maps.com/llms.txt for txgio-bexar-parcels, airport-hazard-overlay-district, military-airport-overlay-zone, and jbsa-military-compatibility. Compare median 2026 residential market value and value per acre inside AHOD, MAOZ, and JBSA AICUZ noise zones against residential parcels in a 1/2-mile control ring immediately outside each boundary."
  },
  {
    "order": 48,
    "id": "wetlands-and-oil-fields-south-bexar",
    "theme": "land-military-economy",
    "themeLabel": "Land, Military & Local Economy",
    "featured": false,
    "hook": "Legacy South Bexar oil fields meeting wetlands",
    "question": "Where do Bexar County's historic Somerset and Gas Ridge oil fields and regulated pipelines overlap USFWS wetlands and rural homes across South Bexar County?",
    "datasets": [
      "rrc-bexar-oil-gas-wells",
      "rrc-bexar-pipelines",
      "usfws-bexar-wetlands",
      "fema-bexar-buildings"
    ],
    "datasetLabels": [
      "RRC Oil & Gas Wells",
      "RRC Regulated Pipelines",
      "USFWS Wetlands Inventory",
      "FEMA Building Footprints"
    ],
    "why": "Overlaying 12,248 oil wells and 10,447 wetland polygons with rural building footprints reveals legacy energy infrastructure rarely shown on consumer real-estate sites.",
    "agentPrompt": "Read https://210maps.com/llms.txt for rrc-bexar-oil-gas-wells, rrc-bexar-pipelines, usfws-bexar-wetlands, and fema-bexar-buildings. Find oil/gas wells (especially orphan and injection wells) and pipeline segments intersecting or within 300 feet of USFWS wetlands, and count rural residential structures within 500 feet of those overlap zones."
  },
  {
    "order": 49,
    "id": "san-antonio-wages-vs-peer-cities-and-rent",
    "theme": "land-military-economy",
    "themeLabel": "Land, Military & Local Economy",
    "featured": false,
    "hook": "Do target industry wages cover Bexar rent?",
    "question": "How do wages in San Antonio's five strategic industry clusters compare to peer metros, and which major local occupations still earn too little to afford a 2-bedroom Fair Market Rent without cost burden?",
    "datasets": [
      "satx-industry-clusters",
      "occupation-data",
      "hud-fair-market-rents",
      "hud-chas-housing-burden"
    ],
    "datasetLabels": [
      "SA Industry Clusters",
      "San Antonio Occupation Wages",
      "HUD Fair Market Rents",
      "HUD Housing Cost Burden"
    ],
    "why": "Connecting City Economic Development wage tables directly to ZIP-level HUD Fair Market Rents translates regional GDP talk into a real paycheck-vs-rent reality check.",
    "agentPrompt": "Read https://210maps.com/llms.txt for satx-industry-clusters, occupation-data, hud-fair-market-rents, and hud-chas-housing-burden. Compute the hourly wage needed to keep a median and 75th-percentile Bexar County 2-bedroom SAFMR under 30% of gross income, compare every major San Antonio occupation and industry cluster against that threshold, and highlight how that matches countywide CHAS renter cost-burden rates."
  }
];
