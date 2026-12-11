// Precomputed one-sentence findings for the 50 San Antonio cross-dataset questions.
// Populated from public/answers/<id>.json as `{ [questionId]: { shortAnswer, headline } }`.
export const SA_ANSWER_TEASERS = {
  'project-marvel-footprint': {
    shortAnswer: 'Hemisfair and Midtown TIRZs span 895.7 acres with $4.32B in 2026 appraisals, 91.6% commercial/mixed-use zoning, and 3,096 1896 footprints.',
    headline: 'Hemisfair and Midtown TIRZs hold $4.32B in appraisals and 3,096 1896 footprints'
  },
  'rent-burden-vs-affordable-pipeline': {
    shortAnswer: '106 of 375 Bexar tracts (20,514 severely burdened households) have zero NHSD or LIHTC units, led by NW Side Tract 1818.20 at 36.4%.',
    headline: '106 Bexar tracts hold 20,514 severely burdened households with zero affordable units'
  },
  'voucher-rent-squeeze-zips': {
    shortAnswer: 'Outer-ring ZIPs 78249, 78233, 78251, and 78250 pair $1,530-$1,770 2BR voucher caps with moderate homes and 4x-7x fewer 311 calls than inner ZIPs.',
    headline: 'Northwest and Northeast outer-ring ZIPs give voucher holders the best rent-to-quality balance'
  },
  'vacant-historic-buildings-vs-311': {
    shortAnswer: '196 vacant buildings in 20 historic districts hold $182.4M in value; 157 have 10+ 311 blight calls within 250 ft, led by 506 Dolorosa ($63.4M).',
    headline: '196 idle buildings inside San Antonio historic districts total $182.4M and draw dense 311 blight'
  },
  'opportunity-zones-real-building-boom': {
    shortAnswer: 'San Antonio\'s 24 OZ tracts averaged 4.9x more new-building permits than high-poverty peers, but 80.7% came from just 3 outer tracts.',
    headline: 'Opportunity Zones outpaced peers on plats, but 3 outer tracts drove 81% of new buildings'
  },
  'unincorporated-etj-sprawl-vs-annexation': {
    shortAnswer: 'San Antonio\'s ETJ holds 152,388 FEMA buildings (21.6% of Bexar) and 1,323 post-2020 plats (38.3%), plus 17,824 buildings in non-annex pockets.',
    headline: '152,388 buildings and 38% of post-2020 subdivision plats sit outside San Antonio tax rolls'
  },
  'suburban-zoning-clash-ne-bexar': {
    shortAnswer: '47 NE suburban commercial/industrial zones sit within 300 ft of 351 cross-border homes ($124.3M), led by Windcrest-SA (152) and Live Oak-UC (45).',
    headline: '47 northeast suburban commercial and industrial zones abut 351 cross-border homes'
  },
  'edwards-aquifer-sprawl-vs-karst': {
    shortAnswer: '218 post-2020 plats (3,183 acres) sit on the Edwards Recharge Zone; 98% overlay karst and 48 cross Balcones faults.',
    headline: '218 post-2020 subdivisions cover 3,183 acres of Edwards Recharge karst'
  },
  'flash-flood-traps-unmonitored-crossings': {
    shortAnswer: 'All 156 City low-water crossings and 49 of 53 flood fatalities sit >500 m from Bexar HALT sensors, including Beitel Creek (10.9 km).',
    headline: 'All 156 City crossings and 49 flood deaths sit outside HALT sensor coverage'
  },
  'lomr-floodplain-loopholes-new-homes': {
    shortAnswer: '470 post-2010 FEMA LOMRs (56,756 acres) saw 862 plats and 25,648 permits; 129 sit within 1,000 ft of Flood Damage Centers.',
    headline: '470 floodplain revisions since 2010 unlocked 862 plats and 25,648 permits'
  },
  'high-hazard-dams-downstream-exposure': {
    shortAnswer: '1,879 floodplain structures (1,283 homes) sit below Bexar\'s 41 High-Hazard dams within 2 miles, with a 15.5 ft median LiDAR drop.',
    headline: '1,879 floodplain structures sit downstream of Bexar County\'s 41 High-Hazard dams'
  },
  'creek-bacteria-vs-paddling-outfalls': {
    shortAnswer: 'King William packs 97.6 stormwater outfalls/mi (80 in 0.82 mi); Mission Reach Access #6 & #7 sit near 11-13 outfalls and 150 CFU E. coli.',
    headline: 'Urban river reaches pack up to 98 outfalls per mile near elevated E. coli'
  },
  'floodplain-homes-equity-value': {
    shortAnswer: 'Upper San Antonio holds 47% (4,486) of floodplain structures, with $151,620 median homes (41% below county) and 82nd-pctl low-income burden.',
    headline: 'Nearly half of Bexar\'s floodplain structures cluster in lower-value West and South Side creeks'
  },
  'tree-variances-vs-heat-and-soil': {
    shortAnswer: 'San Antonio approved 93% of tree variances (338/364); District 2 leads inside city limits (62 approvals, 1,898 ac, 74% clay Soil D).',
    headline: 'District 2 leads city tree-clearing variances while District 8 pairs heavy approvals with 32% detention zones'
  },
  'smart-streetlights-heat-noise-air': {
    shortAnswer: 'During summer rush hours, Downtown runs 1.9-2.0°F hotter, 5.4 dB louder than Brooks, and 61% smokier beside 142k-AADT I-37.',
    headline: 'Downtown SmartSA streetlights run hotter, 5.4 dB louder, and 61% smokier at summer rush hour'
  },
  'suburban-speed-traps-vs-actual-crime': {
    shortAnswer: 'Olmos Park (236 stops/crime) and Shavano Park (153) outpace SAPD (2.6); Castle Hills leads at 2.69 stops/resident.',
    headline: 'Bexar Enclaves Write Up to 90x More Traffic Stops per Crime Than SAPD'
  },
  'nibrs-clearance-gap-across-42-agencies': {
    shortAnswer: 'Officer staffing barely predicts arrest rates (r = 0.27): SAPD averages 11.8 arrests per 100 offenses, while Castle Hills hits 52.3.',
    headline: 'More Sworn Officers Rarely Guarantee Higher Arrest Rates Across Bexar Agencies'
  },
  'arrests-vs-court-backlog-bottleneck': {
    shortAnswer: 'Felony dockets nearly doubled from 5,943 (2023) to 11,427 (Jul 2026) on 87.5% clearance; family assault leads the arrest-conviction gap (11,150).',
    headline: 'Slow Felony Dispositions and Rising Arrests Drive Bexar Court Bottlenecks'
  },
  'officer-shootings-custodial-deaths-map': {
    shortAnswer: 'High-need equity tracts (30% of residents) account for 52.3% of Bexar officer shootings (114 of 218) and 58.7% of fatal civilian shootings.',
    headline: 'Officer Shootings Cluster 4.4x Higher in High-Need South and West Side Tracts'
  },
  'bars-late-night-crashes-911-surge': {
    shortAnswer: 'Bar sales barely track late crashes (r = 0.06): Downtown leads bars ($166.3M, 18 crashes), while 78227 leads crashes (52) and 78207 leads 911.',
    headline: 'San Antonio Bar Districts Rarely Match Late-Night Crash and 911 Hotspots'
  },
  'unincorporated-fire-esd-coverage-gaps': {
    shortAnswer: '16,466 ESD buildings (9.1%) sit over 3 miles from an ESD fire station, led by ESD 12 (47.9%), ESD 6 (34.1%), and ESD 5 (4,719 buildings).',
    headline: 'Outer East and South Bexar ESDs Leave Over 16,400 Buildings Beyond 3 Miles of Fire Stations'
  },
  'arson-and-failed-fire-inspections': {
    shortAnswer: 'Vacant buildings strongly track arson (r = 0.71; r = 0.73 structure fires), while inspection fail rates do not (r = 0.05). 78207 leads both.',
    headline: 'Registered Vacant Buildings Track San Antonio Arson Far More Closely Than Failed Inspections'
  },
  'vision-zero-projects-vs-deadly-corridors': {
    shortAnswer: '98 of 166 Severe Pedestrian Injury corridors (59%) lack VZ or 2027-30 TIP projects within 500 ft (101 deaths, 2019-24).',
    headline: '59% of San Antonio Pedestrian Injury Corridors Lack Near-Term Safety Projects'
  },
  'loop-1604-i35-congestion-vs-crashes': {
    shortAnswer: 'Loop 410 W (188 crashes, 251k AADT), I-10 NW (+44.5% traffic), I-35 Downtown (29.2/mi), and I-35 NE (34 Fair/Poor bridges) top Bexar bottlenecks.',
    headline: 'I-35, I-10, Loop 410, and West 1604 Concentrate Severe Crashes and Aging Bridges'
  },
  'via-green-line-transit-equity-gaps': {
    shortAnswer: '14 of 79 high-need, cost-burdened tracts (87,641 residents) trail the 0.28 daily VIA departures/resident median.',
    headline: 'Southwest, Medical Center, and Northeast High-Need Tracts Trail VIA Service Frequency'
  },
  'school-zones-missing-sidewalks-crosswalks': {
    shortAnswer: '20 San Antonio schools (8,336 students) sit within 500 ft of a pedestrian injury corridor; 76 of 409 lack an active school zone.',
    headline: '20 San Antonio Schools Border Deadly Pedestrian Corridors With Major Sidewalk Gaps'
  },
  'pothole-311-calls-vs-pavement-and-bonds': {
    shortAnswer: '462 of 978 miles of poor CoSA streets (PCI <= 55) have no IMP or bond project; Districts 1, 2, 3 & 5 hold 59% of the backlog.',
    headline: '462 Miles of Failing San Antonio Streets Sit Off Both IMP and Bond Repair Lists'
  },
  'bike-greenways-high-stress-barriers': {
    shortAnswer: '229 high-stress (LTS 3-4) arterial crossings cut across San Antonio greenways without protected bike lanes; 20 sit near cyclist injury zones.',
    headline: '229 Unprotected High-Stress Road Crossings Break Up San Antonio Greenways'
  },
  'downtown-parking-vs-transit-and-bars': {
    shortAnswer: '213.7 acres (18.8% of CBD parcel land, $275M) sit in vacant or parking parcels; City lots average 6,483 VIA departures within 5 min.',
    headline: '214 Acres of Downtown Vacant & Parking Parcels Sit Steps From 53,725 Daily VIA Buses'
  },
  '1935-redlining-ghost-map-today': {
    shortAnswer: 'Inside 1935 redlined lines, adult diabetes hits 22.3% (vs 14.8%), PM2.5 EJ hits 93rd pct, and 2026 homes sit at $128,000 vs $260,000.',
    headline: '1935 Redlining Still Predicts Half-Value Homes and 22.3% Diabetes Today'
  },
  'green-book-sites-gentrification-wave': {
    shortAnswer: '287 Green Book listings span 45 unique sites: 25 are now commercial/industrial, median 2026 value is $485,000 (peak $112.5M), with 171 permits.',
    headline: 'Half of San Antonio Green Book Sites Are Now Commercial; Median Value Hits $485K'
  },
  '1896-sanborn-survivors-vs-demolitions': {
    shortAnswer: 'Of 3,846 1896 Sanborn footprints overlapping 2025 buildings (>=50%), 1,630 (42.4%) sit outside historic districts and landmarks.',
    headline: '1,630 Surviving 1896 Building Footprints Lack Historic Protection'
  },
  'broadband-digital-divide-redlining-equity': {
    shortAnswer: '1935 redlined tracts now have 95.4% fiber availability; Bexar\'s 406 dead-zone hexes (9,908 BSLs) sit 5.9 mi from libraries.',
    headline: 'Urban Fiber Overbuilds Inverted Redlining; Dead Zones Sit 5.9 Miles From Libraries'
  },
  '2024-vote-turnout-vs-polling-access': {
    shortAnswer: 'No: precincts 3+ mi from Early Voting posted 77.2% early-vote share vs 76.0% (<1 mi); equity drove a 24.9-pt turnout gap.',
    headline: 'Neighborhood Equity, Not Polling Distance, Drove 2024 Early Voting and Turnout Gaps'
  },
  'world-heritage-missions-development-pressure': {
    shortAnswer: '3,075 2026 permit apps ($102.4M) hit the Mission buffer & 0.5-mi ring; buffer commercial lots hit $800,000 (2.2x South Side).',
    headline: '618 Permits Press Inside the UNESCO Buffer; Commercial Values Double South Side'
  },
  'bond-dollars-vs-equity-neighborhoods': {
    shortAnswer: 'High-need tracts (equity 8–10) rose from 35.4% of 2012 bond dollars to 40.4% in 2022 ($487M), while project count share stayed ~45%.',
    headline: '2022 Bond Dollars Shifted +5.0 Points Toward High-Need Equity Tracts'
  },
  'old-oil-wells-pipelines-near-kids': {
    shortAnswer: '115 of 550 Bexar schools (68,761 students) and 123 childcare providers (7,184 seats) sit within 500 m of an RRC well or pipeline.',
    headline: '115 Bexar Schools and 123 Childcare Sites Sit Within 500 Meters of Oil Wells or Pipelines'
  },
  'school-ratings-vs-property-values-district-borders': {
    shortAnswer: 'Within 1/4 mile of the Alamo Heights/SAISD border, median 2026 home values jump +$721,540 ($1.01M vs $288k, 3.5x) with a 14-pt TEA gap.',
    headline: 'Home Values Jump $721,540 Across the Alamo Heights–SAISD Border, While Other Lines Shift Far Less'
  },
  'snap-grocery-deserts-vs-bus-routes': {
    shortAnswer: '102 of 178 low-income Bexar tracts (39,334 SNAP households) have zero full SNAP grocers; 22 also lack frequent VIA bus stops.',
    headline: '102 Low-Income Bexar Tracts Have Zero Full SNAP Grocers, and 22 Lack Frequent VIA Bus Service'
  },
  'chronic-disease-asthma-diabetes-vs-pollution': {
    shortAnswer: 'East Side 78219 (10.6% asthma, 73rd pctile diesel, 76 LPSTs) and West Side 78207 (23.7% diabetes, 69 LPSTs) top Bexar\'s health-burden index.',
    headline: 'East Side 78219 and West Side 78207 Face Bexar County\'s Steepest Health and Pollution Burden'
  },
  'childcare-deserts-in-fast-growing-suburbs': {
    shortAnswer: '22 booming Bexar tracts added 10,342 home permits (39.7%) and 631 plats with <5 childcare seats per 100 households.',
    headline: '22 Booming Bexar Tracts Added 10,342 Home Permits and 631 Plats With Almost Zero Childcare'
  },
  'park-and-spark-access-for-kids': {
    shortAnswer: '55 of 241 San Antonio elementary schools (26,780 students) sit >0.5 mi from any park or SPark site; 12 are in low-walkability areas.',
    headline: '55 San Antonio Elementary Schools Lack a Park or SPark Within Half a Mile, 12 in Low-Walkability Areas'
  },
  'stray-dogs-shelter-intake-vs-311-hotspots': {
    shortAnswer: 'Districts 5, 3, 2 & 4 drive 58.8% of 86,314 ACS 311 calls; high-need equity tracts see 6.3x the rate as May intake hits 92.8/day.',
    headline: 'Four Inner-Ring Districts and High-Need Equity Tracts Drive 71.6% of San Antonio\'s 311 Animal Calls'
  },
  'camp-bullis-dark-sky-sprawl-encroachment': {
    shortAnswer: '319 post-2020 plats and 65,871 buildings sit inside Camp Bullis MLOD-1, while Lackland MLOD-2 absorbed 648 post-2020 plats.',
    headline: '1,566 post-2020 subdivisions press inside JBSA lighting and compatibility buffers'
  },
  'endangered-karst-caves-vs-subdivision-plats': {
    shortAnswer: '16 preliminary plats (14 sites, 233 ac) lie within 1,000 ft of 4 endangered cave species; 41.7% of all plats sit on karst.',
    headline: '16 preliminary plats press within 1,000 feet of endangered Bexar cave habitats'
  },
  'shrinking-farmland-soils-vs-suburban-plats': {
    shortAnswer: '55,624 acres of prime farmland soils (16.6% of Bexar) and 1,044 ac of active 2024 crops lie under MDPs or post-2020 plats.',
    headline: '55,624 acres of Bexar prime farmland soils are already slated for suburban development'
  },
  'tax-incentives-tirz-vs-small-business-loans': {
    shortAnswer: 'TIRZ tracts average $9,425/resident in business loans (+51%), but Tier III poverty tracts get $303/res in SBA loans (58% below non-tier).',
    headline: 'TIRZ tracts draw +51% more business capital, while Tier III lags in SBA loans'
  },
  'jet-noise-flight-paths-vs-home-values': {
    shortAnswer: 'Homes inside AHOD appraise $77,210 (-25.7%) below the 0.5-mi ring; value/acre drops -13.3% in Lackland MAOZ and -21.8% in Randolph AICUZ.',
    headline: 'Flight corridors cut residential value per acre by 13% to 22% across Bexar'
  },
  'wetlands-and-oil-fields-south-bexar': {
    shortAnswer: '3,810 oil/gas wells (incl. 18 orphan & 5 injection) and 187 pipelines hit Bexar wetlands, with 4,326 homes within 500 ft.',
    headline: '3,810 legacy oil wells and 187 pipelines meet wetlands across South Bexar'
  },
  'san-antonio-wages-vs-peer-cities-and-rent': {
    shortAnswer: 'Affording a median Bexar 2-BR ($1,470/mo) takes $28.27/hr, yet 24 of 50 target-cluster roles (58% of tracked jobs) pay less.',
    headline: '58% of tracked target-cluster workers earn too little to afford a median Bexar 2-bedroom'
  }
};

export function getAnswerTeaser(questionId) {
  if (!questionId) {
    return '';
  }
  const entry = SA_ANSWER_TEASERS[questionId];
  if (typeof entry === 'string') {
    return entry.trim();
  }
  if (entry && typeof entry.shortAnswer === 'string') {
    return entry.shortAnswer.trim();
  }
  return '';
}

export function getAnswerHeadline(questionId) {
  if (!questionId) {
    return '';
  }
  const entry = SA_ANSWER_TEASERS[questionId];
  if (entry && typeof entry.headline === 'string') {
    return entry.headline.trim();
  }
  return '';
}
