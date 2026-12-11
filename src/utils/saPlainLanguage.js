// Plain-language translation dictionary for San Antonio & Bexar County civic data.
// Pure functions with zero DOM dependencies; shared by the Civic Snapshot briefing,
// feature inspector, map legends, dataset rows, and 3D neighborhood tooltips.

export const RISK_COLORS = {
  0: '#cfe1dd', // minimal
  1: '#e6c27a', // moderate
  2: '#cf7440', // high
  3: '#a84220', // very high
  unknown: '#ede7dc'
};

const ACRONYMS = new Set([
  'SAPD', 'SAFD', 'VIA', 'ISD', 'SAISD', 'NEISD', 'NISD', 'SWISD', 'ECISD', 'JISD',
  'AHISD', 'SCUCISD', 'BIS', 'BISD', 'TX', 'US', 'USA', 'FEMA', 'HUD', 'EPA', 'ADA',
  'HVAC', 'EMS', 'DWI', 'DWLI', 'ID', 'IDZ', 'UDC', 'CBD', 'TIRZ', 'PID', 'HOA',
  'NA', 'NE', 'NW', 'SE', 'SW', 'N', 'S', 'E', 'W', 'II', 'III', 'IV', 'LLC', 'LP',
  'INC', 'ROW', 'DP', 'DPS', 'OHP', 'TCEQ', 'SARA', 'SAWS', 'CPS', 'BCAD', 'BEXAR',
  'JBSA', 'IH', 'SH', 'FM', 'LP', 'USPS', 'DMV', 'ZIP', 'GIS', 'LED', 'PDF', 'ADA'
]);

const LOWERCASE_WORDS = new Set([
  'a', 'an', 'and', 'as', 'at', 'by', 'for', 'from', 'in', 'into', 'nor', 'of',
  'on', 'or', 'per', 'the', 'to', 'via', 'with'
]);

const ID_FIELD_RE = /(?:^|_|\s)(?:id|no|num|number|code|zip|zipcode|geoid|objectid|fid|gid|caseid|caseno|prop_id|build_id|tract|parcel)$/i;

export function isIdField(key) {
  if (!key) return false;
  const k = String(key).trim();
  if (ID_FIELD_RE.test(k)) return true;
  return /^(?:case\s*id|case\s*no|prop\s*id|object\s*id|parcel\s*id|dfirm|version\s*id|fld\s*ar\s*id|source\s*cit|zip\s*code|geoid|tract\s*id)$/i.test(k);
}

export function formatFieldValue(key, value) {
  if (value === null || value === undefined || value === '') return '';
  if (isIdField(key)) {
    return String(value).trim();
  }
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) return '';
    return value.toLocaleString('en-US');
  }
  return String(value).trim();
}

function titleToken(token, index) {
  if (!token) return '';
  // Preserve pure numbers, ordinals (1st, 2nd, 3rd, 4th), and hyphenated codes like C-2 or R-6
  if (/^\d+(?:st|nd|rd|th)?$/i.test(token)) {
    return token.toLowerCase();
  }
  if (/^[A-Z]{1,4}-\d[\w.]*$/.test(token)) {
    return token;
  }
  const cleanUpper = token.replace(/^[^A-Za-z0-9]+|[^A-Za-z0-9]+$/g, '').toUpperCase();
  if (cleanUpper === 'BEXAR') {
    return token.replace(/bexar/i, 'Bexar');
  }
  if (ACRONYMS.has(cleanUpper)) {
    return token.toUpperCase();
  }
  const lower = token.toLowerCase();
  if (index > 0 && LOWERCASE_WORDS.has(lower)) {
    return lower;
  }
  // Handle Mc/O'/St. contractions and hyphen/slash compounds
  if (token.includes('-')) {
    return token.split('-').map((part, i) => titleToken(part, i === 0 ? index : 1)).join('-');
  }
  if (token.includes('/')) {
    return token.split('/').map(part => titleToken(part, 0)).join('/');
  }
  return lower.replace(/^([^a-z0-9]*)([a-z])/, (_, lead, ch) => lead + ch.toUpperCase());
}

/**
 * Normalizes ALL-CAPS or messy source strings into readable casing while keeping
 * San Antonio acronyms (SAPD, SAFD, VIA, ISD, FEMA, etc.) intact and never adding
 * thousands separators to IDs.
 */
export function humanCase(str) {
  if (str === null || str === undefined) return '';
  const raw = String(str).trim().replace(/\s+/g, ' ');
  if (!raw) return '';
  // Pure numeric or ID-like tokens should pass through untouched
  if (/^[\d-]+$/.test(raw)) return raw;
  const words = raw.split(' ');
  return words.map((w, i) => titleToken(w, i)).join(' ');
}

export function stationPlain(raw) {
  if (!raw) return '';
  const s = String(raw).trim();
  const fs = s.match(/^FS\s*0*(\d+)$/i);
  if (fs) return `Fire Station ${fs[1]}`;
  if (/^station\s+\d+/i.test(s)) return `Fire ${humanCase(s)}`;
  return humanCase(s);
}

export function substationPlain(raw) {
  if (!raw) return '';
  const s = String(raw).trim().replace(/^SAPD\s+/i, '');
  const base = humanCase(s);
  return /substation$/i.test(base) ? base : `${base} substation`;
}

// ------------------------------------------------------------------ FEMA Flood

export function floodPlain(zone, subtype = '', sfha = '') {
  const z = String(zone || '').trim().toUpperCase();
  const sub = String(subtype || '').trim().toUpperCase();
  const sfhaFlag = String(sfha || '').trim().toUpperCase();

  if (!z || z === 'D' || z === 'AREA NOT INCLUDED') {
    return {
      level: null,
      word: 'Not mapped',
      short: 'Not mapped',
      code: z ? `FEMA Zone ${z}` : 'Not mapped',
      meaning: 'FEMA has not studied flood risk here.',
      insurance: 'Check local drainage records before building.',
      color: RISK_COLORS.unknown
    };
  }

  if (sub.includes('FLOODWAY') || z === 'V' || z === 'VE') {
    return {
      level: 3,
      word: 'Very high',
      short: 'Floodway',
      code: `FEMA Zone ${z}`,
      meaning: 'In the floodway, where floodwater runs fastest. New building is heavily restricted.',
      insurance: 'Flood insurance is required for federally backed loans.',
      color: RISK_COLORS[3]
    };
  }

  if (sfhaFlag === 'T' || /^(?:A|AE|AH|AO|AR|A99)$/.test(z)) {
    return {
      level: 2,
      word: 'High',
      short: '100-year floodplain',
      code: `FEMA Zone ${z}`,
      meaning: 'In the 100-year floodplain: 1% chance each year, about 26% over a 30-year mortgage. Flood insurance is required for federally backed loans.',
      insurance: 'Required for federally backed mortgages.',
      color: RISK_COLORS[2]
    };
  }

  if (/1\s*PCT\s*FUTURE/.test(sub)) {
    return {
      level: 1,
      word: 'Moderate',
      short: 'Future 100-year floodplain',
      code: `FEMA Zone ${z}`,
      meaning: "In FEMA's future-conditions 1% annual-chance floodplain (projected build-out hydrology). Insurance is not federally required, though optional coverage is recommended.",
      insurance: 'Not federally required; optional coverage recommended.',
      color: RISK_COLORS[1]
    };
  }

  if (/1\s*PCT\s*DEPTH/.test(sub)) {
    return {
      level: 1,
      word: 'Moderate',
      short: 'Shallow 1% flood hazard (<1 ft)',
      code: `FEMA Zone ${z}`,
      meaning: 'In a FEMA 1% annual-chance shallow flooding area (average depth under 1 foot). Insurance is optional.',
      insurance: 'Optional, usually lower-cost preferred risk policy.',
      color: RISK_COLORS[1]
    };
  }

  if (
    z === 'B' ||
    z === 'X500' ||
    /0\.2\s*PCT|500|SHADED|PROTECTED\s*BY\s*LEVEE/.test(sub)
  ) {
    return {
      level: 1,
      word: 'Moderate',
      short: '500-year floodplain',
      code: `FEMA Zone ${z}`,
      meaning: 'In the 500-year floodplain: about a 0.2% chance of flooding each year. Insurance optional, often cheap.',
      insurance: 'Optional, usually lower-cost preferred risk policy.',
      color: RISK_COLORS[1]
    };
  }

  return {
    level: 0,
    word: 'Minimal',
    short: 'Minimal flood risk',
    code: `FEMA Zone ${z}`,
    meaning: "Outside FEMA's mapped floodplain. Lowest category, though FEMA notes over 20% of flood claims come from outside high-risk zones.",
    insurance: 'Not federally required, though optional coverage is available.',
    color: RISK_COLORS[0]
  };
}

// ------------------------------------------------------------ Edwards Aquifer

export function aquiferPlain(name) {
  const raw = String(name || '').trim();
  if (!raw) {
    return {
      level: null,
      word: 'Not mapped',
      short: 'Outside mapped zone',
      meaning: 'Not inside a mapped Edwards Aquifer regulatory zone.',
      color: RISK_COLORS.unknown
    };
  }
  const lower = raw.toLowerCase();
  if (lower.includes('recharge')) {
    return {
      level: 3,
      word: 'High',
      short: 'Recharge zone',
      meaning: 'Rain soaks straight into the aquifer most of San Antonio drinks from. State pollution-abatement plans and limits on paved cover apply.',
      color: RISK_COLORS[3]
    };
  }
  if (lower.includes('transition')) {
    return {
      level: 2,
      word: 'Elevated',
      short: 'Transition zone',
      meaning: 'Edge of the recharge zone, where faults can carry surface water down. Some restrictions, e.g. on storage tanks.',
      color: RISK_COLORS[2]
    };
  }
  if (lower.includes('contributing')) {
    return {
      level: 1,
      word: 'Moderate',
      short: 'Contributing zone',
      meaning: 'Rain here runs off toward the recharge zone. Larger sites may need state (TCEQ) water-quality plans.',
      color: RISK_COLORS[1]
    };
  }
  if (lower.includes('artesian')) {
    return {
      level: 0,
      word: 'Low',
      short: 'Artesian zone',
      meaning: 'The aquifer lies deep below, under pressure. No special aquifer rules for most properties.',
      color: RISK_COLORS[0]
    };
  }
  return {
    level: 0,
    word: 'Low',
    short: humanCase(raw),
    meaning: 'Outside the Edwards Aquifer recharge and contributing zones.',
    color: RISK_COLORS[0]
  };
}

// ---------------------------------------------------------------- SSURGO Soil

const HYDRO_MEANINGS = {
  A: 'Sandy, soaks up rain fast',
  B: 'Absorbs rain moderately',
  C: 'Absorbs rain slowly',
  D: 'Dense clay, sheds rain quickly when wet'
};

export function soilPlain(input) {
  const opts = typeof input === 'string' ? { name: input } : (input || {});
  const rawName = String(opts.name || '').trim();
  const rawHydro = String(opts.hydroGroup || '').trim().toUpperCase();
  const rawDrain = String(opts.drainage || '').trim();
  const lepRaw = opts.lep;
  const hasLep = lepRaw !== null && lepRaw !== undefined && lepRaw !== '' && Number.isFinite(Number(lepRaw));
  const lep = hasLep ? Number(lepRaw) : null;

  if (!rawName && !rawHydro && !hasLep) {
    return {
      level: null,
      word: 'Not mapped',
      short: 'Soil not mapped',
      displayName: '',
      slope: '',
      hydroGroup: '',
      hydroMeaning: '',
      drainageMeaning: '',
      meaning: 'USDA soil survey data is not mapped for this spot.',
      color: RISK_COLORS.unknown,
      likely: false
    };
  }

  // Strip slope clause (", 1 to 3 percent slopes", ", 0 to 1 percent slopes", etc.)
  let displayName = rawName;
  let slope = '';
  const slopeMatch = rawName.match(/,?\s*(\d+\s+to\s+\d+\s+percent\s+slopes?.*|nearly\s+level.*|gently\s+sloping.*|strongly\s+sloping.*)$/i);
  if (slopeMatch) {
    slope = slopeMatch[1].trim();
    displayName = rawName.slice(0, slopeMatch.index).trim().replace(/,+$/, '');
  }
  if (!displayName) displayName = rawName;

  // Dual hydrologic groups like C/D or A/D: use the undrained (second) letter
  const hydroParts = rawHydro.split('/').map(s => s.trim()).filter(Boolean);
  const effectiveHydro = hydroParts.length > 1 ? hydroParts[hydroParts.length - 1] : (hydroParts[0] || '');
  const hydroMeaning = HYDRO_MEANINGS[effectiveHydro] || '';
  const drainageMeaning = rawDrain ? humanCase(rawDrain) : '';

  let level = null;
  let word = 'Not mapped';
  let likely = false;

  if (hasLep) {
    if (lep >= 9) {
      level = 3;
      word = 'Very high';
    } else if (lep >= 6) {
      level = 2;
      word = 'High';
    } else if (lep >= 3) {
      level = 1;
      word = 'Moderate';
    } else {
      level = 0;
      word = 'Low';
    }
  } else {
    likely = true;
    const lowerName = displayName.toLowerCase();
    const isClayLoam = lowerName.includes('clay loam') || lowerName.includes('silty clay loam') || lowerName.includes('sandy clay loam');
    const isClay = lowerName.includes('clay') && !isClayLoam;
    if (isClay && effectiveHydro === 'D') {
      level = 2;
      word = 'Likely high';
    } else if (isClayLoam || isClay || effectiveHydro === 'D') {
      level = 1;
      word = 'Likely moderate';
    } else {
      level = 0;
      word = 'Likely low';
    }
  }

  let meaning;
  if (level >= 2) {
    const soilRef = displayName || 'expansive clay';
    meaning = `Clay like ${soilRef} swells when wet and shrinks in drought, the main reason San Antonio slab foundations crack.`;
  } else if (level === 1) {
    meaning = `${displayName || 'This soil'} has moderate shrink-swell potential.${hydroMeaning ? ` ${hydroMeaning}.` : ''}`;
  } else {
    meaning = `${displayName || 'This soil'} has low shrink-swell risk for slab foundations.${hydroMeaning ? ` ${hydroMeaning}.` : ''}`;
  }

  return {
    level,
    word,
    short: level >= 2 ? `${word} swell` : `${word} shrink-swell`,
    displayName,
    slope,
    hydroGroup: rawHydro,
    hydroMeaning,
    drainageMeaning,
    meaning,
    color: level !== null ? RISK_COLORS[level] : RISK_COLORS.unknown,
    likely
  };
}

// ------------------------------------------------------------ SA UDC Zoning

const LOT_SQFT = {
  'R-3': '3,000',
  'R-4': '4,000',
  'R-5': '5,000',
  'R-6': '6,000',
  'R-20': '20,000'
};

function describeBaseZoning(rawCode, fallbackDescription = '', municipality = '') {
  let code = String(rawCode || '').trim().toUpperCase();
  if (!code) {
    return {
      code: '',
      name: 'Unzoned',
      family: 'Special',
      meaning: fallbackDescription || 'No San Antonio zoning district recorded here.',
      modifier: ''
    };
  }
  if (municipality) {
    const cleanCity = humanCase(municipality);
    return {
      code,
      name: fallbackDescription ? humanCase(fallbackDescription) : code,
      family: cleanCity,
      meaning: fallbackDescription
        ? `${cleanCity} municipal zoning (${fallbackDescription}).`
        : `${cleanCity} municipal zoning district ${code}.`,
      modifier: ''
    };
  }

  let modifier = '';
  let core = code;
  if (/^(C-[123])NA$/i.test(core)) {
    core = core.slice(0, -2);
    modifier = 'No alcohol sales';
  } else if (/^C-3R$/i.test(core)) {
    core = 'C-3';
    modifier = 'Restricted alcohol sales';
  }

  if (LOT_SQFT[core]) {
    return {
      code,
      name: 'Single-family',
      family: 'Residential',
      meaning: `Detached houses on lots of at least ${LOT_SQFT[core]} sq ft.`,
      modifier
    };
  }
  if (/^(?:RE|RP|FR|RD)$/.test(core)) {
    return {
      code,
      name: 'Rural / estate',
      family: 'Residential',
      meaning: 'Large-lot homes, ranching, and low-density uses.',
      modifier
    };
  }
  if (/^RM-[456]$/.test(core)) {
    return {
      code,
      name: 'Mixed residential',
      family: 'Residential',
      meaning: 'Houses, duplexes, and small multiplexes.',
      modifier
    };
  }
  const mf = core.match(/^MF-(\d+)$/);
  if (mf) {
    return {
      code,
      name: 'Apartments',
      family: 'Multifamily',
      meaning: `Multifamily housing up to ${mf[1]} units per acre.`,
      modifier
    };
  }
  if (core === 'NC') {
    return {
      code,
      name: 'Neighborhood commercial',
      family: 'Commercial',
      meaning: 'Small shops and services for nearby residents.',
      modifier
    };
  }
  if (core === 'C-1') {
    return {
      code,
      name: 'Light commercial',
      family: 'Commercial',
      meaning: `Corner retail, cafes, and neighborhood services.${modifier ? ` ${modifier}.` : ''}`,
      modifier
    };
  }
  if (core === 'C-2') {
    return {
      code,
      name: 'General commercial',
      family: 'Commercial',
      meaning: `Retail, restaurants, offices, and mid-size commercial uses.${modifier ? ` ${modifier}.` : ''}`,
      modifier
    };
  }
  if (core === 'C-3') {
    return {
      code,
      name: 'Regional commercial',
      family: 'Commercial',
      meaning: `Large retail, big-box stores, and auto-oriented commercial uses.${modifier ? ` ${modifier}.` : ''}`,
      modifier
    };
  }
  if (/^O-(?:1|1\.5|2)$/.test(core)) {
    const scale = core === 'O-1' ? 'low-rise' : core === 'O-1.5' ? 'mid-rise' : 'high-rise';
    return {
      code,
      name: 'Office',
      family: 'Office',
      meaning: `Office buildings (${scale}) and professional services.`,
      modifier
    };
  }
  if (core === 'D') {
    return {
      code,
      name: 'Downtown',
      family: 'Mixed & downtown',
      meaning: 'Dense mixed use: offices, hotels, homes, and shops.',
      modifier
    };
  }
  if (/^IDZ(?:-[123])?$/.test(core)) {
    return {
      code,
      name: 'Infill development',
      family: 'Mixed & downtown',
      meaning: 'Flexible setbacks and parking rules to encourage building on urban lots.',
      modifier
    };
  }
  if (/^(?:MXD|TOD|UD|FBZD|TND)$/.test(core)) {
    return {
      code,
      name: 'Mixed use / form-based',
      family: 'Mixed & downtown',
      meaning: 'Walkable mixed use where rules focus on building form and street design.',
      modifier
    };
  }
  if (/^(?:PUD|MPCD|MPD)$/.test(core)) {
    return {
      code,
      name: 'Planned development',
      family: 'Mixed & downtown',
      meaning: 'Custom development rules approved for one large project.',
      modifier
    };
  }
  if (/^(?:I-1|I-2|L|MI-1|MI-2|BP)$/.test(core)) {
    const heavy = core === 'I-2' || core === 'MI-2';
    return {
      code,
      name: core === 'BP' ? 'Business park' : heavy ? 'Heavy industrial' : 'Industrial',
      family: 'Industrial',
      meaning: heavy
        ? 'Heavy manufacturing, freight, and industrial yards.'
        : 'Warehousing, light manufacturing, and distribution.',
      modifier
    };
  }
  if (/^AE-[1-4]$/.test(core)) {
    return {
      code,
      name: 'Arts & entertainment',
      family: 'Mixed & downtown',
      meaning: 'Venues, studios, galleries, and nightlife.',
      modifier
    };
  }
  if (core === 'UZROW') {
    return {
      code,
      name: 'Street right-of-way',
      family: 'Special',
      meaning: 'Public street right-of-way, not zoned for private building.',
      modifier
    };
  }
  if (core === 'OCL') {
    return {
      code,
      name: 'Outside city limits',
      family: 'Special',
      meaning: 'Outside San Antonio city limits; county or suburban city rules apply.',
      modifier
    };
  }
  if (/^(?:G|ED|CR|SG|MR|NP-\d+)$/.test(core)) {
    return {
      code,
      name: fallbackDescription ? humanCase(fallbackDescription) : 'Special district',
      family: 'Special',
      meaning: fallbackDescription || 'Special-purpose San Antonio zoning district.',
      modifier
    };
  }

  return {
    code,
    name: fallbackDescription ? humanCase(fallbackDescription) : code,
    family: 'Special',
    meaning: fallbackDescription || `San Antonio zoning district ${code}.`,
    modifier
  };
}

function describeOverlay(token) {
  const code = String(token || '').trim().toUpperCase();
  if (!code) return null;
  if (code === 'H') {
    return { code, name: 'Historic district', meaning: 'Exterior changes require Office of Historic Preservation review.', suppressChip: false };
  }
  if (/^(?:HL|HS|HE)$/.test(code)) {
    return { code, name: 'Historic landmark', meaning: 'Designated historic landmark with exterior preservation rules.', suppressChip: false };
  }
  if (/^RIO(?:-\d+)?$/.test(code)) {
    return { code, name: 'River overlay', meaning: 'River Improvement Overlay with design and riverfront access rules.', suppressChip: false };
  }
  if (code === 'AHOD') {
    return { code, name: 'Airport hazard overlay', meaning: 'Height limits near airports; covers most of San Antonio.', suppressChip: true };
  }
  if (/^MLOD(?:-\d+)?$/.test(code)) {
    return { code, name: 'Military lighting overlay', meaning: 'Outdoor lighting shielding rules near Joint Base San Antonio.', suppressChip: false };
  }
  if (/^MAOZ(?:-\d+)?$/.test(code)) {
    return { code, name: 'Military airport overlay', meaning: 'Flight-path safety and land-use limits near military airfields.', suppressChip: false };
  }
  if (/^NCD(?:-\d+)?$/.test(code)) {
    return { code, name: 'Neighborhood conservation', meaning: 'Neighborhood Conservation District with custom lot and facade standards.', suppressChip: false };
  }
  if (code === 'CD') {
    return { code, name: 'Conditional use', meaning: 'Approved for a specific conditional land use.', suppressChip: false };
  }
  if (code === 'S') {
    return { code, name: 'Specific use', meaning: 'Specific use authorization approved by City Council.', suppressChip: false };
  }
  if (code === 'ERZD') {
    return { code, name: 'Aquifer recharge overlay', meaning: 'Edwards Recharge Zone District with impervious-cover and water-quality rules.', suppressChip: false };
  }
  if (/^(?:GC|UC|CC|EP|POD)(?:-\d+)?$/.test(code)) {
    return { code, name: `${code} corridor overlay`, meaning: 'Corridor overlay with urban design, signage, and setback standards.', suppressChip: false };
  }
  return null;
}

export function zoningPlain(zoningString, { baseDescription = '', specDistrict = '', municipality = '' } = {}) {
  const raw = String(zoningString || '').trim();
  const extraTokens = String(specDistrict || '')
    .trim()
    .split(/[\s,;/]+/)
    .filter(Boolean);
  const tokens = raw
    .split(/[\s,;/]+/)
    .filter(Boolean);

  if (tokens.length === 0 && extraTokens.length === 0) {
    const base = describeBaseZoning('', baseDescription, municipality);
    return {
      raw: '',
      base,
      overlays: [],
      visibleOverlays: [],
      hiddenOverlays: [],
      summary: `${base.name} — ${base.meaning}`
    };
  }

  // Suburban municipal zoning codes should not be parsed through CoSA UDC overlay rules.
  if (municipality) {
    const base = describeBaseZoning(raw, baseDescription, municipality);
    return {
      raw: raw || base.code,
      base,
      overlays: [],
      visibleOverlays: [],
      hiddenOverlays: [],
      summary: `${base.code ? `${base.code} · ` : ''}${base.name}`
    };
  }

  // First non-overlay token is the base district (usually tokens[0])
  let baseCode = '';
  const overlaySeen = new Set();
  const overlays = [];

  for (const tok of tokens) {
    const up = tok.toUpperCase();
    const ov = describeOverlay(up);
    if (!baseCode && !ov) {
      baseCode = up;
    } else if (ov) {
      if (!overlaySeen.has(ov.code)) {
        overlaySeen.add(ov.code);
        overlays.push(ov);
      }
    } else if (!baseCode) {
      baseCode = up;
    }
  }

  for (const tok of extraTokens) {
    const up = tok.toUpperCase();
    if (up === baseCode) continue;
    const ov = describeOverlay(up);
    if (ov && !overlaySeen.has(ov.code)) {
      overlaySeen.add(ov.code);
      overlays.push(ov);
    }
  }

  const base = describeBaseZoning(baseCode, baseDescription);
  const visibleOverlays = overlays.filter(o => !o.suppressChip);
  const hiddenOverlays = overlays.filter(o => o.suppressChip);

  return {
    raw: raw || base.code,
    base,
    overlays,
    visibleOverlays,
    hiddenOverlays,
    summary: `${base.code ? `${base.code} · ` : ''}${base.name}`
  };
}

// --------------------------------------------------------------- Call Types

const CALL_TYPE_MAP = {
  'patrol by': 'Patrol requested',
  'disturbance': 'Disturbance',
  'disturbance - loud music': 'Loud music disturbance',
  'loud music': 'Loud music',
  'suspicious person': 'Suspicious person',
  'suspicious vehicle': 'Suspicious vehicle',
  'alarm': 'Alarm',
  'burglar alarm': 'Burglar alarm',
  'theft': 'Theft',
  'burglary of vehicle': 'Vehicle break-in',
  'criminal mischief': 'Vandalism',
  'criminal trespass': 'Trespassing',
  'assault': 'Assault',
  'welfare check': 'Welfare check',
  'traffic': 'Traffic incident',
  'minor accident': 'Minor crash',
  'major accident': 'Major crash',
  'hit and run': 'Hit-and-run crash',
  'dockless vehicle': 'Scooters & dockless vehicles',
  'dockless vehicle issue': 'Scooters & dockless vehicles',
  'graffiti': 'Graffiti',
  'graffiti removal': 'Graffiti removal',
  'litter': 'Litter',
  'illegal dumping': 'Illegal dumping',
  'missed garbage': 'Missed trash pickup',
  'missed recycling': 'Missed recycling pickup',
  'missed organics': 'Missed brush/organics pickup',
  'pothole': 'Pothole',
  'pothole repair': 'Pothole',
  'street light out': 'Streetlight out',
  'traffic signal': 'Traffic signal issue',
  'stray animal': 'Stray animal',
  'aggressive animal': 'Aggressive animal',
  'overgrown yard': 'Overgrown lot',
  'junk vehicle': 'Junk vehicle',
  'abandoned vehicle': 'Abandoned vehicle',
  'homeless encampment': 'Encampment report',
  'electrical general permit': 'Electrical',
  'plumbing general permit': 'Plumbing',
  'mechanical general permit': 'Mechanical',
  'building permit': 'Building',
  'residential building permit': 'Residential building',
  'commercial building permit': 'Commercial building',
  'sign permit': 'Sign',
  'demolition permit': 'Demolition',
  'roofing permit': 'Roofing',
  'fence permit': 'Fence',
  'fire alarm permit': 'Fire alarm',
  'fire sprinkler permit': 'Fire sprinkler'
};

export function callTypePlain(raw) {
  if (!raw) return '';
  const cleaned = String(raw).trim().replace(/\s+/g, ' ');
  if (!cleaned) return '';
  const key = cleaned.toLowerCase();
  if (CALL_TYPE_MAP[key]) {
    return CALL_TYPE_MAP[key];
  }
  // Strip trailing "General Permit" / "Permit" noise cleanly
  const permitShort = key.replace(/\s+general\s+permit$/, '').replace(/\s+permit$/, '');
  if (permitShort !== key && CALL_TYPE_MAP[`${permitShort} permit`]) {
    return CALL_TYPE_MAP[`${permitShort} permit`];
  }
  return humanCase(cleaned);
}

// --------------------------------------------------------------- Takeaway

function zoningPhrase(z) {
  if (!z) return '';
    const parsed = typeof z === 'string'
    ? zoningPlain(z)
    : zoningPlain(z.zoning || z.base || '', {
        baseDescription: z.baseDescription || '',
        specDistrict: z.specDistrict || '',
        municipality: z.municipality || ''
      });
  const code = parsed.base.code;
  if (!code) return '';
  if (code === 'D') return 'dense downtown mixed use';
  if (code === 'OCL') return 'areas outside San Antonio city limits';
  if (code === 'UZROW') return 'public street right-of-way';
  return parsed.base.name.toLowerCase();
}

/**
 * Deterministic 1–2 sentence plain-English neighborhood summary from briefing + 3D model stats.
 * Follows opus_ux_review.md §2.6 and #149/#150 amendments.
 */
export function buildTakeaway(briefing, nb3dReady = null) {
  if (!briefing || typeof briefing !== 'object') return '';

  const floodInfo = briefing.floodZone
    ? floodPlain(briefing.floodZone.zone, briefing.floodZone.subtype, briefing.floodZone.highRisk ? 'T' : '')
    : null;
  const aquiferInfo = briefing.aquiferZone ? aquiferPlain(briefing.aquiferZone.name) : null;
  const soilInfo = briefing.soilType
    ? soilPlain({
        name: briefing.soilType.name,
        hydroGroup: briefing.soilType.hydroGroup,
        drainage: briefing.soilType.drainage,
        lep: briefing.soilType.lep
      })
    : null;

  const historicName = briefing.historicDistrict?.name ? humanCase(briefing.historicDistrict.name) : '';
  const zPhrase = zoningPhrase(briefing.zoning);

  // Sentence 1: high-priority exceptions (floodway/100-yr, recharge zone) or place identity (historic + zoning)
  const sentences = [];
  const leadExceptions = [];

  if (floodInfo && floodInfo.level === 3) {
    leadExceptions.push("In FEMA's floodway, where floodwater runs fastest");
  } else if (floodInfo && floodInfo.level === 2) {
    leadExceptions.push("Part of FEMA's 100-year floodplain");
  }

  if (aquiferInfo && aquiferInfo.level === 3) {
    leadExceptions.push('over the Edwards Aquifer recharge zone, so extra water-quality rules apply');
  }

  if (leadExceptions.length > 0) {
    const first = leadExceptions[0];
    const rest = leadExceptions.slice(1);
    const joined = rest.length > 0 ? `${first}, and ${rest.join('; ')}` : first;
    sentences.push(`${joined.charAt(0).toUpperCase()}${joined.slice(1)}.`);
  }

  // Identity sentence (historic district + zoning)
  if (historicName && zPhrase) {
    sentences.push(`In the ${historicName} historic district, zoned for ${zPhrase}.`);
  } else if (historicName) {
    sentences.push(`In the ${historicName} historic district.`);
  } else if (zPhrase) {
    const cap = zPhrase === 'areas outside San Antonio city limits'
      ? 'Outside San Antonio city limits.'
      : `Zoned for ${zPhrase}.`;
    sentences.push(cap);
  }

  // Risk & context sentence (low-risk roll-up + clay soil + block floodplain count + police activity)
  const riskClauses = [];
  const hasHighFlood = floodInfo && floodInfo.level >= 2;
  const hasRecharge = aquiferInfo && aquiferInfo.level === 3;

  if (!hasHighFlood && !hasRecharge) {
    if (floodInfo && floodInfo.level === 0 && aquiferInfo && aquiferInfo.level === 0) {
      riskClauses.push('Low flood risk and no aquifer restrictions');
    } else if (floodInfo && floodInfo.level === 1 && aquiferInfo && aquiferInfo.level === 0) {
      const fLabel = /future/i.test(floodInfo.short)
        ? 'Future-conditions 1% flood hazard'
        : 'Moderate 500-year flood risk';
      riskClauses.push(`${fLabel} and no aquifer restrictions`);
    } else if (floodInfo && floodInfo.level === 1) {
      const fLabel = /future/i.test(floodInfo.short)
        ? 'Future-conditions 1% flood hazard'
        : 'Moderate 500-year flood risk';
      riskClauses.push(fLabel);
    } else if (floodInfo && floodInfo.level === 0) {
      riskClauses.push('Low flood risk');
    } else if (aquiferInfo && aquiferInfo.level === 1) {
      riskClauses.push('In the Edwards Aquifer contributing zone');
    } else if (aquiferInfo && aquiferInfo.level === 2) {
      riskClauses.push('In the Edwards Aquifer transition zone');
    }
  }

  if (soilInfo && soilInfo.level >= 2) {
    if (riskClauses.length > 0) {
      riskClauses[riskClauses.length - 1] += ', but expansive clay soil';
    } else {
      riskClauses.push('On expansive clay soil');
    }
  }

  const floodHighBuildings = Number(nb3dReady?.floodHighBuildings) || 0;
  if (floodHighBuildings > 0 && !hasHighFlood) {
    const noun = floodHighBuildings === 1 ? '1 building' : `${floodHighBuildings} buildings`;
    riskClauses.push(`${noun} on this block ${floodHighBuildings === 1 ? 'sits' : 'sit'} in the 100-year floodplain`);
  }

  const coverage = nb3dReady?.coverage || briefing.coverage || 'cosa';
  const policeTotal = Number(briefing.recentPoliceCalls?.total) || 0;
  const policePct = briefing.recentPoliceCalls?.percentile;
  if (coverage !== 'suburban') {
    if (Number.isFinite(policePct) && policePct >= 90) {
      riskClauses.push('one of the busiest corners of the city for police calls');
    } else if (Number.isFinite(policePct) && policePct <= 25 && policeTotal >= 0) {
      riskClauses.push('quieter than most of the city');
    } else if (policeTotal > 0) {
      riskClauses.push(`${policeTotal.toLocaleString('en-US')} police ${policeTotal === 1 ? 'call' : 'calls'} within a 5-minute walk last week`);
    }
  }

  if (riskClauses.length > 0) {
    const joined = riskClauses.join('; ');
    sentences.push(`${joined.charAt(0).toUpperCase()}${joined.slice(1)}.`);
  }

  // Keep to at most 2 concise sentences
  if (sentences.length > 2) {
    return `${sentences[0]} ${sentences[1]}`;
  }
  return sentences.join(' ');
}

export const takeaway = buildTakeaway;
