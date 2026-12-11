import { describe, expect, it } from 'vitest';
import {
  bboxDistanceMiles4326,
  enrichReportData,
  formatAgencyName,
  getReportTemplate,
  haversineMiles,
  normalizeBcsoPatrolDistrict,
  normalizeMunicipalCrime,
  queryBcsoPatrolDistrict,
  queryMunicipalCrime,
  REPORT_TEMPLATES,
  withTimeout
} from '../../src/utils/saReportEnrich';
import {
  BRAND,
  buildPdfReport,
  buildPptxReport,
  buildReportFilename,
  buildReportModel,
  computeScaleBar,
  formatCurrency,
  lonLatToWorldPx,
  pdfSafeText,
  slugifyPlace
} from '../../src/utils/saReportExport';

// Minimal valid 1x1 transparent PNG data URL for headless jsdom/happy-dom image embedding tests
const TINY_PNG =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

const SAMPLE_LOCATION = {
  label: '300 Alamo Plaza',
  subtitle: 'Downtown San Antonio, TX',
  lat: 29.426,
  lon: -98.4861
};

const SAMPLE_BRIEFING = {
  stage: 2,
  coverage: 'cosa',
  zip: '78205',
  councilDistrict: { number: 1, name: 'SUKHORI' },
  schoolDistrict: { name: 'SAN ANTONIO ISD' },
  neighborhoods: [{ name: 'DOWNTOWN RESIDENTS ASSOCIATION' }],
  historicDistrict: { name: 'ALAMO PLAZA' },
  equityTract: { name: 'Census Tract 1101', medianIncome: 50234 },
  sapdDistrict: { substation: 'CENTRAL' },
  nearestFireStation: { name: 'FS 01', miles: 0.35 },
  nearestLibrary: { name: 'Central Library', miles: 0.42 },
  nearestBusStop: { name: 'ALAMO PLAZA & CROCKETT', miles: 0.08, routes: '7, 11, 20' },
  businessesInZip: 1420,
  floodZone: { zone: 'X', subtype: '', highRisk: false },
  aquiferZone: { name: 'Artesian Zone' },
  soilType: { name: 'Branyon clay, 1 to 3 percent slopes', hydroGroup: 'D', drainage: 'Moderately well drained' },
  zoning: { zoning: 'D H RIO-3 AHOD', baseDescription: 'Downtown District' },
  nearby311: {
    total: 142,
    windowLabel: 'last 12 months',
    items: [
      { label: 'Graffiti Removal', n: 41 },
      { label: 'Pothole Repair', n: 29 },
      { label: 'Litter', n: 22 }
    ],
    other: 50
  },
  nearbyPermits: {
    total: 38,
    valuation: 18500000,
    windowLabel: 'last 12 months',
    items: [
      { label: 'Commercial Building Permit', n: 15 },
      { label: 'Electrical General Permit', n: 11 }
    ],
    other: 12
  },
  recentPoliceCalls: {
    total: 64,
    windowLabel: 'last 7 days',
    items: [
      { label: 'Disturbance', n: 18 },
      { label: 'Theft', n: 12 }
    ],
    other: 34
  }
};

const SAMPLE_EXTRAS = {
  parcel: {
    propId: '101328',
    situsAddr: '300 Alamo Plz',
    landUseCode: 'F1',
    landUseGroup: 'Commercial',
    marketValue: 200000000,
    area: 4.13,
    areaUnit: 'Acres',
    legalDesc: 'NCB 115 BLK LOT ALL',
    taxYear: 2026
  },
  hudFmr: { zip: '78205', br0: 1050, br1: 1180, br2: 1440, br3: 1820, br4: 2180 },
  broadband: { totalBsls: 137, servedPct: 100, fiberPct: 55.5, providers: 15, fiberProviders: 6, tier: 'Partial Fiber' },
  teaSchools: [
    { name: 'Healy Murphy Pk', district: 'San Antonio ISD', type: 'Elementary', grades: 'PK - PK', rating: 'A', score: 92, miles: 0.37 },
    { name: 'Bonham Academy', district: 'San Antonio ISD', type: 'Elementary', grades: 'PK - 08', rating: 'B', score: 84, miles: 0.78 }
  ],
  soilFull: {
    name: 'Branyon clay, 1 to 3 percent slopes',
    farmlandClass: 'All areas are prime farmland',
    drainage: 'Moderately well drained',
    hydroGroup: 'D',
    floodFreq: 'None',
    dwellingNoBasement: 'Very limited',
    corrosionConcrete: 'Moderate',
    corrosionSteel: 'High',
    taxOrder: 'Vertisols',
    aws100: 15.2
  },
  lomr: {
    countWithin1Mi: 3,
    nearest: [{ caseNo: '21-06-1633P', effDate: '02-14-2022', year: 2022, source: 'San Antonio River', miles: 0.16 }]
  },
  eaaWells: [{ name: 'J-17 San Antonio Pool Index', type: 'Water Well', zone: 'Artesian Zone', miles: 5.1 }],
  geology: {
    unitCode: 'Qt',
    unitName: 'Fluviatile terrace deposits',
    period: 'Quaternary',
    category: 'Quaternary Alluvium',
    nearestKarst: { label: 'Carbonate karst', miles: 1.8 },
    nearestFault: null
  },
  habitat: { onSite: '', nearest: { name: 'Rhadine infernalis', group: 'Bexar Karst Invertebrate', status: 'Endangered', miles: 0.62 } },
  wetlands: { onSiteType: '', countWithinHalfMi: 7, nearest: { type: 'Riverine', system: 'Riverine', acres: 16.2, miles: 0.1 } },
  watersheds: { saraBasin: 'Upper San Antonio', saraAreaSqMi: 287.85, huc12Name: 'Olmos Creek-San Antonio River', huc12: '121003010201' },
  dams: {
    nearest: [{ name: 'Brooklyn Street Lock and Dam', stream: 'San Antonio', hazard: 'High', purpose: 'Navigation', heightFt: 16, isNrcs: false, miles: 0.53 }],
    nearestNrcs: [{ name: 'Salado Creek Site 1', stream: 'Salado Creek', hazard: 'High', purpose: 'Flood Control', isNrcs: true, miles: 6.2 }],
    within5MiCount: 2
  },
  waterQuality: [{ name: 'San Antonio River At Presa St', waterbody: 'San Antonio River', live: false, ecoli: null, flowCfs: null, miles: 0.16 }],
  foodAccess: { tractName: 'Census Tract 1101', category: 'Low-Income & Low-Access (0.5 & 10 mi)', lowIncome: true, povertyRate: 12.1 },
  snapMarkets: {
    snapWithin2Mi: 58,
    farmersMarkets: [{ name: "Main Plaza Farmers' Market", address: '115 N Main Ave', miles: 0.45 }],
    nearestRetailers: [{ name: 'Market Square Grocer', type: 'Convenience Store', address: '500 W Commerce St', miles: 0.5 }]
  },
  sapdOffenses: {
    zip: '78205',
    total: 14595,
    windowLabel: '2023–2026 · ZIP 78205',
    items: [
      { label: 'Vandalism', n: 1956 },
      { label: 'Simple Assault', n: 1880 }
    ],
    other: 10759,
    byAgainst: { Property: 8200, Person: 4300, Society: 2095 }
  },
  bcso30d: {
    total1Mi: 72,
    totalQuarterMi: 4,
    windowLabel: 'rolling 30 days · 1 mi',
    division: 'Central Operations',
    items: [{ label: 'Security Check', n: 13 }, { label: 'Assist Public', n: 9 }],
    other: 50
  },
  severeCrashes: {
    totalHalfMi: 44,
    totalQuarterMi: 13,
    fatal: 7,
    serious: 40,
    pedOrBike: 21,
    windowLabel: '2019–2024 · ½ mi',
    topRoads: [{ label: 'I-37', n: 6 }, { label: 'Navarro St', n: 5 }],
    otherRoads: 33
  },
  esdFire: { name: 'Station 137', agency: 'Olmos Park FD', miles: 3.19 },
  haltSensors: [{ name: 'Briggs McConnell', status: 1, miles: 8.4 }],
  municipalCrime: {
    municipality: 'San Antonio',
    jurisdictionType: 'Principal City',
    isUnincorporated: false,
    isSanAntonio: true,
    ori: 'TXSPD0000',
    agencyName: 'SAN ANTONIO PD',
    agencyLabel: 'San Antonio PD',
    county: 'Bexar',
    year: 2025,
    population: 1549306,
    offenses: 69878,
    ratePer100k: 4510.3,
    clearances: 6319,
    clearancePct: 9.0,
    arrests: 5471,
    monthsReported: 12,
    violentOffenses: 8236,
    propertyOffenses: 61482,
    familyViolence: 16015,
    tcoleStops: 183493,
    reportingStatus: 'Full 12-Month DPS UCR',
    offenseItems: [
      { label: 'Larceny / Theft', n: 44587 },
      { label: 'Auto Theft', n: 9609 },
      { label: 'Burglary', n: 7286 },
      { label: 'Aggravated Assault', n: 5544 }
    ],
    offenseOther: 2852
  },
  bcsoPatrol: {
    district: 'AS',
    nickName: 'Alpha Secondary',
    code: 'AS002',
    section: 'SAN ANTONIO',
    battalion: 'CNTRL',
    patrolRole: 'San Antonio Secondary / Mutual Aid',
    isPrimary: false
  }
};

const MOCK_VISUALS = {
  neighborhood3d: { dataUrl: TINY_PNG, width: 800, height: 520, isLive: true, lens: 'neighborhood', summary: '1 km model · 412 buildings' },
  contextMap: { dataUrl: TINY_PNG, width: 800, height: 520, tilesLoaded: 12, usedFallback: false }
};

function findZipFilenames(bytes) {
  // Parse ZIP End-of-Central-Directory / Local File Headers cleanly (PK\x03\x04)
  const names = [];
  const decoder = new TextDecoder();
  for (let i = 0; i < bytes.length - 30; i++) {
    if (bytes[i] === 0x50 && bytes[i + 1] === 0x4b && bytes[i + 2] === 0x03 && bytes[i + 3] === 0x04) {
      const nameLen = bytes[i + 26] | (bytes[i + 27] << 8);
      if (nameLen > 0 && i + 30 + nameLen <= bytes.length) {
        names.push(decoder.decode(bytes.subarray(i + 30, i + 30 + nameLen)));
      }
    }
  }
  return names;
}

describe('saReportExport & saReportEnrich helpers', () => {
  it('slugifies place names and builds filenames with optional template slugs', () => {
    expect(slugifyPlace('300 Alamo Plaza, San Antonio!')).toBe('300-alamo-plaza-san-antonio');
    expect(slugifyPlace('')).toBe('san-antonio');
    expect(buildReportFilename('300 Alamo Plaza', 'pptx', 'overview')).toBe('210maps-300-alamo-plaza.pptx');
    expect(buildReportFilename('300 Alamo Plaza', 'pdf', 'overview')).toBe('210maps-300-alamo-plaza.pdf');
    expect(buildReportFilename('300 Alamo Plaza', 'pptx', 'real-estate')).toBe('210maps-300-alamo-plaza-real-estate.pptx');
    expect(buildReportFilename('300 Alamo Plaza', 'pdf', 'crime-safety')).toBe('210maps-300-alamo-plaza-crime-safety.pdf');
  });

  it('exposes all 5 report templates and falls back safely', () => {
    expect(REPORT_TEMPLATES.map(t => t.id)).toEqual([
      'overview',
      'real-estate',
      'land-survey',
      'agriculture',
      'crime-safety'
    ]);
    expect(getReportTemplate('land-survey').title).toContain('Land Survey');
    expect(getReportTemplate('nonexistent').id).toBe('overview');
  });

  it('sanitizes text for WinAnsi PDF fonts and formats currency & geospatial math', () => {
    expect(pdfSafeText('¼-mile — “Alamo”… 29.4260° N · 98.4861° W')).toBe(
      '1/4-mile - "Alamo"... 29.4260° N · 98.4861° W'
    );
    expect(formatCurrency(200000000, true)).toBe('$200.0M');
    expect(formatCurrency(1440)).toBe('$1,440');

    const px = lonLatToWorldPx(-98.4861, 29.426, 15);
    expect(px.x).toBeGreaterThan(1000000);
    expect(px.y).toBeGreaterThan(1000000);

    const scale = computeScaleBar(29.426, 15);
    expect(scale.px).toBeGreaterThanOrEqual(48);
    expect(scale.label).toContain('400 m');

    expect(haversineMiles(29.426, -98.4861, 29.426, -98.4861)).toBe(0);
    expect(bboxDistanceMiles4326({ xmin: -98.5, xmax: -98.4, ymin: 29.4, ymax: 29.5 }, -98.4861, 29.426)).toBe(0);
  });

  it('skips enrichment network calls for overview template and enforces withTimeout', async () => {
    const res = await enrichReportData('overview', { location: SAMPLE_LOCATION });
    expect(res).toEqual({ templateId: 'overview', extras: {}, errors: {} });

    await expect(
      withTimeout(new Promise(resolve => setTimeout(resolve, 200)), 15, 'slow-layer')
    ).rejects.toThrow(/timed out/);
  });

  it('builds complete canonical report model with 10 civic rows, no AHOD chip, and no github.com links', () => {
    const model = buildReportModel({
      location: SAMPLE_LOCATION,
      briefing: SAMPLE_BRIEFING,
      templateId: 'overview',
      extras: SAMPLE_EXTRAS
    });
    expect(model.civicDirectory).toHaveLength(10);
    expect(model.civicDirectory.map(r => r.label)).toEqual([
      'Council District',
      'School District',
      'Neighborhood',
      'Historic District',
      'ZIP Code',
      'Equity Tract',
      'Police Substation',
      'Nearest Fire Station',
      'Nearest Library',
      'Nearest VIA Transit Stop'
    ]);
    expect(model.zoning.code).toBe('D');
    expect(model.zoning.overlays.some(o => o.code === 'AHOD')).toBe(false);
    expect(model.zoning.overlays.some(o => o.code === 'H')).toBe(true);
    expect(model.shareUrl).toContain('https://210maps.com/#/?at=29.4260,-98.4861');
    expect(model.shareUrl).not.toContain('github.com');
    expect(BRAND.footer).toContain('Isaac Corley');
    expect(BRAND.footer).toContain('isaac.earth');
    expect(BRAND.footer).not.toContain('github.com');
  });

  it('handles suburban coverage cleanly without CoSA activity data', () => {
    const subModel = buildReportModel({
      location: { label: 'Alamo Heights', subtitle: 'Alamo Heights, TX', lat: 29.4838, lon: -98.4683 },
      briefing: { stage: 1, coverage: 'suburban', zip: '78209', schoolDistrict: { name: 'ALAMO HEIGHTS ISD' } },
      templateId: 'overview'
    });
    expect(subModel.activity.isSuburban).toBe(true);
    expect(subModel.activity.suburbanCity).toBe('Alamo Heights');
    expect(subModel.activity.hasAny).toBe(false);
  });

  it('generates valid 4-slide OOXML .pptx blobs with 2 embedded PNGs across all 5 templates', async () => {
    for (const tpl of REPORT_TEMPLATES) {
      const model = buildReportModel({
        location: SAMPLE_LOCATION,
        briefing: SAMPLE_BRIEFING,
        templateId: tpl.id,
        extras: SAMPLE_EXTRAS
      });
      const blob = await buildPptxReport(model, MOCK_VISUALS);
      expect(blob.size).toBeGreaterThan(25000);
      const bytes = new Uint8Array(await blob.arrayBuffer());
      // Valid ZIP magic bytes PK\x03\x04
      expect(bytes[0]).toBe(0x50);
      expect(bytes[1]).toBe(0x4b);
      const names = findZipFilenames(bytes);
      expect(names).toContain('ppt/slides/slide1.xml');
      expect(names).toContain('ppt/slides/slide2.xml');
      expect(names).toContain('ppt/slides/slide3.xml');
      expect(names).toContain('ppt/slides/slide4.xml');
      const pngs = names.filter(n => /^ppt\/media\/.*\.png$/i.test(n));
      expect(pngs.length).toBeGreaterThanOrEqual(2);
    }
  });

  it('generates valid 2-page .pdf blobs across all 5 templates with Isaac Corley attribution and zero github.com', async () => {
    for (const tpl of REPORT_TEMPLATES) {
      const model = buildReportModel({
        location: SAMPLE_LOCATION,
        briefing: SAMPLE_BRIEFING,
        templateId: tpl.id,
        extras: SAMPLE_EXTRAS
      });
      const blob = await buildPdfReport(model, MOCK_VISUALS);
      expect(blob.size).toBeGreaterThan(5000);
      const bytes = new Uint8Array(await blob.arrayBuffer());
      const header = new TextDecoder().decode(bytes.subarray(0, 8));
      expect(header).toMatch(/^%PDF-1\./);
      const rawText = new TextDecoder('latin1').decode(bytes);
      expect(rawText).toContain('/Count 2');
      expect(rawText.toLowerCase()).not.toContain('github.com');
    }
  });

  it('normalizes and queries municipal crime rates and BCSO patrol districts for San Antonio, suburbs, unincorporated, and outside Bexar', async () => {
    expect(formatAgencyName('SAN ANTONIO PD')).toBe('San Antonio PD');
    expect(formatAgencyName('HELOTES PD')).toBe('Helotes PD');
    expect(formatAgencyName('BEXAR CO SO')).toBe("Bexar County Sheriff's Office (BCSO)");

    const entriesById = new Map();
    const base = 'https://data.source.coop/isaaccorley/210maps';

    // 1. San Antonio (MVT stringified int64 properties + secondary BCSO sector)
    const saCrime = await queryMunicipalCrime(base, entriesById, -98.4861, 29.426, async () => [{
      municipality: 'San Antonio',
      jurisdiction_type: 'Principal City',
      ori: 'TXSPD0000',
      agency_name: 'SAN ANTONIO PD',
      county: 'Bexar',
      year: '2025',
      population: '1549306',
      offenses: '69878',
      rate_per_100k: 4510.3,
      clearances: '6319',
      clearance_pct: 9,
      arrests: '5471',
      larceny: '44587',
      auto_theft: '9609',
      burglary: '7286',
      aggravated_assault: '5544',
      robbery: '1380',
      tcole_2025_stops: '183493',
      reporting_status: 'Full 12-Month DPS UCR'
    }]);
    expect(saCrime.isSanAntonio).toBe(true);
    expect(saCrime.isUnincorporated).toBe(false);
    expect(saCrime.agencyLabel).toBe('San Antonio PD');
    expect(saCrime.offenses).toBe(69878);
    expect(saCrime.ratePer100k).toBe(4510.3);
    expect(saCrime.tcoleStops).toBe(183493);
    expect(saCrime.offenseItems[0]).toEqual({ label: 'Larceny / Theft', n: 44587 });

    const saPatrol = normalizeBcsoPatrolDistrict({
      Name: 'AS',
      Nick_Name: 'Alpha_Secondary',
      Section_: 'SAN ANTONIO',
      Battalion: 'CNTRL',
      patrol_role: 'San Antonio Secondary / Mutual Aid'
    });
    expect(saPatrol.isPrimary).toBe(false);

    // 2. Suburban municipality (Helotes)
    const helotesCrime = await queryMunicipalCrime(base, entriesById, -98.6897, 29.578, async () => [{
      municipality: 'Helotes',
      jurisdiction_type: 'Suburban Municipality',
      ori: 'TX0153000',
      agency_name: 'HELOTES PD',
      county: 'Bexar',
      year: '2025',
      population: '10521',
      offenses: '73',
      rate_per_100k: 693.9,
      clearances: '2',
      clearance_pct: 2.7,
      arrests: '2',
      larceny: '50',
      burglary: '15',
      auto_theft: '5',
      aggravated_assault: '3',
      tcole_2025_stops: '7663',
      reporting_status: 'Full 12-Month DPS UCR'
    }]);
    expect(helotesCrime.isSanAntonio).toBe(false);
    expect(helotesCrime.isUnincorporated).toBe(false);
    expect(helotesCrime.municipality).toBe('Helotes');
    expect(helotesCrime.agencyLabel).toBe('Helotes PD');
    expect(helotesCrime.ratePer100k).toBe(693.9);
    expect(helotesCrime.clearancePct).toBe(2.7);
    expect(helotesCrime.tcoleStops).toBe(7663);

    // 3. Unincorporated Bexar County + primary BCSO patrol district
    const unincCrime = await queryMunicipalCrime(base, entriesById, -98.735, 29.485, async () => [{
      municipality: 'Unincorporated Bexar County',
      jurisdiction_type: 'Unincorporated County',
      ori: 'TX0150000',
      agency_name: 'BEXAR CO SO',
      county: 'Bexar',
      year: '2025',
      population: '429159',
      offenses: '6441',
      rate_per_100k: 1500.8,
      clearances: '814',
      clearance_pct: 12.6,
      arrests: '643',
      larceny: '3254',
      burglary: '1204',
      auto_theft: '1084',
      aggravated_assault: '668',
      tcole_2025_stops: '51023',
      reporting_status: 'Full 12-Month DPS UCR'
    }]);
    expect(unincCrime.isUnincorporated).toBe(true);
    expect(unincCrime.isSanAntonio).toBe(false);
    expect(unincCrime.agencyLabel).toBe("Bexar County Sheriff's Office (BCSO)");

    const unincPatrol = await queryBcsoPatrolDistrict(base, entriesById, -98.735, 29.485, async () => [{
      Name: 'D30',
      Nick_Name: 'Delta_30',
      Code: 'DE030',
      Section_: 'DELTA',
      Battalion: 'DELTA',
      patrol_role: 'Primary Unincorporated Patrol'
    }]);
    expect(unincPatrol.isPrimary).toBe(true);
    expect(unincPatrol.district).toBe('D30');
    expect(unincPatrol.section).toBe('DELTA');

    // 4. Outside Bexar County degrades gracefully to null
    expect(await queryMunicipalCrime(base, entriesById, -97.7431, 30.2672, async () => [])).toBeNull();
    expect(await queryBcsoPatrolDistrict(base, entriesById, -97.7431, 30.2672, async () => [])).toBeNull();
    expect(normalizeMunicipalCrime(null)).toBeNull();
    expect(normalizeBcsoPatrolDistrict(null)).toBeNull();
  });

  it('generates suburban and unincorporated crime-safety PDF and PPTX reports cleanly', async () => {
    const scenarios = [
      {
        location: { label: 'Old Town Helotes', subtitle: 'Helotes, TX', lat: 29.578, lon: -98.6897 },
        briefing: { stage: 1, coverage: 'suburban', zip: '78023', schoolDistrict: { name: 'NORTHSIDE ISD' } },
        extras: {
          municipalCrime: normalizeMunicipalCrime({
            municipality: 'Helotes',
            jurisdiction_type: 'Suburban Municipality',
            agency_name: 'HELOTES PD',
            year: 2025,
            population: 10521,
            offenses: 73,
            rate_per_100k: 693.9,
            clearances: 2,
            clearance_pct: 2.7,
            arrests: 2,
            larceny: 50,
            burglary: 15,
            auto_theft: 5,
            aggravated_assault: 3,
            tcole_2025_stops: 7663,
            reporting_status: 'Full 12-Month DPS UCR'
          }),
          bcsoPatrol: null,
          bcso30d: SAMPLE_EXTRAS.bcso30d,
          severeCrashes: SAMPLE_EXTRAS.severeCrashes,
          esdFire: SAMPLE_EXTRAS.esdFire,
          haltSensors: SAMPLE_EXTRAS.haltSensors
        }
      },
      {
        location: { label: 'Alamo Ranch', subtitle: 'Unincorporated Bexar County, TX', lat: 29.485, lon: -98.735 },
        briefing: { stage: 1, coverage: 'suburban', zip: '78253', schoolDistrict: { name: 'NORTHSIDE ISD' } },
        extras: {
          municipalCrime: normalizeMunicipalCrime({
            municipality: 'Unincorporated Bexar County',
            jurisdiction_type: 'Unincorporated County',
            agency_name: 'BEXAR CO SO',
            year: 2025,
            population: 429159,
            offenses: 6441,
            rate_per_100k: 1500.8,
            clearances: 814,
            clearance_pct: 12.6,
            arrests: 643,
            larceny: 3254,
            burglary: 1204,
            auto_theft: 1084,
            aggravated_assault: 668,
            tcole_2025_stops: 51023,
            reporting_status: 'Full 12-Month DPS UCR'
          }),
          bcsoPatrol: normalizeBcsoPatrolDistrict({
            Name: 'D30',
            Nick_Name: 'Delta_30',
            Code: 'DE030',
            Section_: 'DELTA',
            Battalion: 'DELTA',
            patrol_role: 'Primary Unincorporated Patrol'
          }),
          bcso30d: SAMPLE_EXTRAS.bcso30d,
          severeCrashes: SAMPLE_EXTRAS.severeCrashes,
          esdFire: SAMPLE_EXTRAS.esdFire,
          haltSensors: SAMPLE_EXTRAS.haltSensors
        }
      },
      {
        location: { label: 'Outside Bexar', subtitle: 'Austin, TX', lat: 30.2672, lon: -97.7431 },
        briefing: { stage: 1, coverage: 'suburban' },
        extras: { municipalCrime: null, bcsoPatrol: null }
      }
    ];

    for (const sc of scenarios) {
      const model = buildReportModel({
        location: sc.location,
        briefing: sc.briefing,
        templateId: 'crime-safety',
        extras: sc.extras
      });
      expect(model.sources.some(s => s.id === 'bexar-municipal-crime-rates-2025')).toBe(true);
      expect(model.sources.some(s => s.id === 'bcso-patrol-districts')).toBe(true);

      const pptxBlob = await buildPptxReport(model, MOCK_VISUALS);
      expect(pptxBlob.size).toBeGreaterThan(25000);
      const pptxNames = findZipFilenames(new Uint8Array(await pptxBlob.arrayBuffer()));
      expect(pptxNames).toContain('ppt/slides/slide3.xml');
      expect(pptxNames).toContain('ppt/slides/slide4.xml');

      const pdfBlob = await buildPdfReport(model, MOCK_VISUALS);
      expect(pdfBlob.size).toBeGreaterThan(5000);
      const rawPdf = new TextDecoder('latin1').decode(new Uint8Array(await pdfBlob.arrayBuffer()));
      expect(rawPdf).toContain('/Count 2');
      expect(rawPdf.toLowerCase()).not.toContain('github.com');
    }
  });
});
