import { describe, expect, it } from 'vitest';
import {
  RISK_COLORS,
  aquiferPlain,
  buildTakeaway,
  callTypePlain,
  floodPlain,
  formatFieldValue,
  humanCase,
  isIdField,
  soilPlain,
  stationPlain,
  substationPlain,
  takeaway,
  zoningPlain
} from '../../src/utils/saPlainLanguage';

describe('saPlainLanguage', () => {
  describe('floodPlain', () => {
    it('classifies unshaded Zone X as minimal risk (level 0)', () => {
      const f = floodPlain('X', 'AREA OF MINIMAL FLOOD HAZARD', 'F');
      expect(f.level).toBe(0);
      expect(f.word).toBe('Minimal');
      expect(f.code).toBe('FEMA Zone X');
      expect(f.color).toBe(RISK_COLORS[0]);
      expect(f.meaning).not.toContain('AREA OF MINIMAL');
    });

    it('classifies shaded Zone X / 0.2% / 1% future as moderate risk (level 1) with distinct labels', () => {
      const f1 = floodPlain('X', '0.2 PCT ANNUAL CHANCE FLOOD HAZARD', 'F');
      expect(f1.level).toBe(1);
      expect(f1.word).toBe('Moderate');
      expect(f1.short).toBe('500-year floodplain');
      expect(f1.color).toBe('#e6c27a');

      const f2 = floodPlain('X', '1 PCT FUTURE CONDITIONS', 'F');
      expect(f2.level).toBe(1);
      expect(f2.short).toBe('Future 100-year floodplain');
      expect(f2.meaning).toContain('future-conditions 1%');

      const f3 = floodPlain('X', '1 PCT DEPTH LESS THAN 1 FOOT', 'F');
      expect(f3.level).toBe(1);
      expect(f3.short).toContain('<1 ft');
    });

    it('classifies A/AE/AH/AO/AR and SFHA=T as high risk (level 2)', () => {
      for (const z of ['A', 'AE', 'AH', 'AO', 'AR']) {
        const f = floodPlain(z, '', 'T');
        expect(f.level).toBe(2);
        expect(f.word).toBe('High');
        expect(f.color).toBe('#cf7440');
        expect(f.meaning).toContain('26%');
      }
    });

    it('classifies FLOODWAY subtype and V/VE zones as very high risk (level 3)', () => {
      const fw = floodPlain('AE', 'FLOODWAY', 'T');
      expect(fw.level).toBe(3);
      expect(fw.word).toBe('Very high');
      expect(fw.short).toBe('Floodway');
      expect(fw.color).toBe('#a84220');

      const ve = floodPlain('VE', '', 'T');
      expect(ve.level).toBe(3);
    });

    it('returns null level for Zone D or missing zone', () => {
      expect(floodPlain('D').level).toBeNull();
      expect(floodPlain('').level).toBeNull();
      expect(floodPlain(null).word).toBe('Not mapped');
    });
  });

  describe('aquiferPlain', () => {
    it('maps all four Edwards Aquifer regulatory zones to levels 0-3', () => {
      expect(aquiferPlain('Artesian Zone')).toMatchObject({ level: 0, word: 'Low' });
      expect(aquiferPlain('Contributing Zone')).toMatchObject({ level: 1, word: 'Moderate' });
      expect(aquiferPlain('Transition Zone')).toMatchObject({ level: 2, word: 'Elevated' });
      expect(aquiferPlain('Recharge Zone')).toMatchObject({ level: 3, word: 'High' });
      expect(aquiferPlain('')).toMatchObject({ level: null, word: 'Not mapped' });
    });
  });

  describe('soilPlain', () => {
    it('applies P0 clay heuristic for Branyon clay and strips slope suffix', () => {
      const s = soilPlain({
        name: 'Branyon clay, 1 to 3 percent slopes',
        hydroGroup: 'D',
        drainage: 'MODERATELY WELL DRAINED'
      });
      expect(s.level).toBe(2);
      expect(s.word).toBe('Likely high');
      expect(s.likely).toBe(true);
      expect(s.displayName).toBe('Branyon clay');
      expect(s.slope).toBe('1 to 3 percent slopes');
      expect(s.hydroMeaning).toContain('Dense clay');
      expect(s.meaning).toContain('slab foundations crack');
    });

    it('handles dual hydrologic groups (C/D) and clay loam as moderate', () => {
      const s = soilPlain({ name: 'Lewisville silty clay loam, 0 to 1 percent slopes', hydroGroup: 'C/D' });
      expect(s.level).toBe(1);
      expect(s.word).toBe('Likely moderate');
      expect(s.displayName).toBe('Lewisville silty clay loam');
    });

    it('upgrades to exact ratings when SSURGO lep_r is supplied', () => {
      expect(soilPlain({ name: 'Sandy loam', hydroGroup: 'A', lep: 1.5 })).toMatchObject({
        level: 0,
        word: 'Low',
        likely: false
      });
      expect(soilPlain({ name: 'Clay loam', hydroGroup: 'C', lep: 4.5 })).toMatchObject({
        level: 1,
        word: 'Moderate',
        likely: false
      });
      expect(soilPlain({ name: 'Houston Black clay', hydroGroup: 'D', lep: 7.5 })).toMatchObject({
        level: 2,
        word: 'High',
        likely: false
      });
      expect(soilPlain({ name: 'Houston Black clay', hydroGroup: 'D', lep: 10.2 })).toMatchObject({
        level: 3,
        word: 'Very high',
        likely: false
      });
    });

    it('returns null level when empty', () => {
      expect(soilPlain({}).level).toBeNull();
    });
  });

  describe('zoningPlain', () => {
    it('translates SA UDC base zoning codes and overlays, suppressing AHOD chip', () => {
      const z = zoningPlain('C-2 H RIO-3 AHOD');
      expect(z.base.code).toBe('C-2');
      expect(z.base.name).toBe('General commercial');
      expect(z.base.family).toBe('Commercial');
      expect(z.overlays.map(o => o.code)).toEqual(['H', 'RIO-3', 'AHOD']);
      expect(z.visibleOverlays.map(o => o.code)).toEqual(['H', 'RIO-3']);
      expect(z.hiddenOverlays.map(o => o.code)).toEqual(['AHOD']);
    });

    it('handles Downtown, IDZ, R-6, MF-33, C-3NA, C-3R, O-1.5, I-2, UZROW, and OCL', () => {
      expect(zoningPlain('D').base).toMatchObject({ code: 'D', name: 'Downtown', family: 'Mixed & downtown' });
      expect(zoningPlain('IDZ-2').base).toMatchObject({ code: 'IDZ-2', name: 'Infill development' });
      expect(zoningPlain('R-6 CD').base.meaning).toContain('6,000 sq ft');
      expect(zoningPlain('R-6 CD').visibleOverlays[0].code).toBe('CD');
      expect(zoningPlain('MF-33').base.meaning).toContain('33 units per acre');
      expect(zoningPlain('C-3NA').base.modifier).toBe('No alcohol sales');
      expect(zoningPlain('C-3R').base.modifier).toBe('Restricted alcohol sales');
      expect(zoningPlain('O-1.5').base.meaning).toContain('mid-rise');
      expect(zoningPlain('I-2').base.name).toBe('Heavy industrial');
      expect(zoningPlain('UZROW').base.name).toBe('Street right-of-way');
      expect(zoningPlain('OCL').base.name).toBe('Outside city limits');
    });

    it('merges specDistrict overlays without duplicates', () => {
      const z = zoningPlain('D H', { specDistrict: 'H RIO-2 ERZD' });
      expect(z.visibleOverlays.map(o => o.code)).toEqual(['H', 'RIO-2', 'ERZD']);
    });
  });

  describe('callTypePlain, humanCase, and ID formatting', () => {
    it('translates raw 311, SAPD, and permit types cleanly', () => {
      expect(callTypePlain('Patrol By')).toBe('Patrol requested');
      expect(callTypePlain('Dockless Vehicle')).toBe('Scooters & dockless vehicles');
      expect(callTypePlain('Electrical General Permit')).toBe('Electrical');
      expect(callTypePlain('Plumbing General Permit')).toBe('Plumbing');
      expect(callTypePlain('DISTURBANCE')).toBe('Disturbance');
      expect(stationPlain('FS01')).toBe('Fire Station 1');
      expect(substationPlain('SAPD DOWNTOWN')).toBe('Downtown substation');
    });

    it('normalizes ALL-CAPS while preserving acronyms and never adding commas to IDs', () => {
      expect(humanCase('SAPD DOWNTOWN')).toBe('SAPD Downtown');
      expect(humanCase('THIRD & AVENUE E')).toBe('Third & Avenue E');
      expect(humanCase('SAN ANTONIO ISD')).toBe('San Antonio ISD');
      expect(humanCase('102002412700')).toBe('102002412700');
      expect(isIdField('Case ID')).toBe(true);
      expect(isIdField('CASEID')).toBe(true);
      expect(isIdField('PROP_ID')).toBe(true);
      expect(isIdField('OBJECTID')).toBe(true);
      expect(isIdField('ZIP')).toBe(true);
      expect(formatFieldValue('Case ID', 102002412700)).toBe('102002412700');
      expect(formatFieldValue('SQFEET', 12400)).toBe('12,400');
    });
  });

  describe('buildTakeaway / takeaway', () => {
    it('matches the 300 Alamo Plaza editorial summary', () => {
      const text = buildTakeaway(
        {
          historicDistrict: { name: 'ALAMO PLAZA' },
          zoning: { base: 'D', zoning: 'D H RIO-3' },
          floodZone: { zone: 'X', subtype: 'AREA OF MINIMAL FLOOD HAZARD', highRisk: false },
          aquiferZone: { name: 'Artesian Zone' },
          soilType: { name: 'Branyon clay, 1 to 3 percent slopes', hydroGroup: 'D' },
          recentPoliceCalls: { total: 142 }
        },
        { coverage: 'cosa', floodHighBuildings: 0 }
      );
      expect(text).toBe(
        'In the Alamo Plaza historic district, zoned for dense downtown mixed use. Low flood risk and no aquifer restrictions, but expansive clay soil; 142 police calls within a 5-minute walk last week.'
      );
      expect(takeaway).toBe(buildTakeaway);
    });

    it('matches the King William editorial summary and adds block floodplain clause', () => {
      const text = buildTakeaway(
        {
          historicDistrict: { name: 'KING WILLIAM' },
          zoning: { base: 'IDZ', zoning: 'IDZ H' },
          floodZone: { zone: 'X', subtype: 'AREA OF MINIMAL FLOOD HAZARD', highRisk: false },
          aquiferZone: { name: 'Artesian Zone' },
          soilType: { name: 'Branyon clay', hydroGroup: 'D' },
          recentPoliceCalls: { total: 38 }
        },
        { coverage: 'cosa', floodHighBuildings: 5 }
      );
      expect(text).toContain('In the King William historic district, zoned for infill development.');
      expect(text).toContain('5 buildings on this block sit in the 100-year floodplain');
      expect(text).toContain('38 police calls within a 5-minute walk last week.');
    });

    it('leads with 100-year floodplain and Edwards Recharge zone exceptions first', () => {
      const text = buildTakeaway({
        zoning: { base: 'R-6', zoning: 'R-6' },
        floodZone: { zone: 'AE', subtype: '', highRisk: true },
        aquiferZone: { name: 'Recharge Zone' }
      });
      expect(text).toMatch(/^Part of FEMA's 100-year floodplain, and over the Edwards Aquifer recharge zone/);
    });

    it('omits CoSA police call counts for suburban municipalities', () => {
      const text = buildTakeaway(
        {
          zoning: { base: 'OCL', zoning: 'OCL' },
          floodZone: { zone: 'X', subtype: 'AREA OF MINIMAL FLOOD HAZARD', highRisk: false },
          aquiferZone: { name: 'Artesian Zone' },
          recentPoliceCalls: { total: 0 }
        },
        { coverage: 'suburban', floodHighBuildings: 0 }
      );
      expect(text).not.toContain('police call');
    });
  });
});
