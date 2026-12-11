import { afterEach, describe, expect, it, vi } from 'vitest';
import MapView from '../../src/components/MapView.vue';
import StacBrowser from '../../src/StacBrowser.vue';
import { SHARE_QUERY_KEYS, isInBexar } from '../../src/utils/saConstants';
import { rowAnswerFor } from '../../src/utils/saDuckdb';
import { formatFieldValue, humanizeFieldName, pickFeatureTitle } from '../../src/utils/saFeatureFormat';
import { formatPhotonLabel, geocodeAddress } from '../../src/utils/saGeocoder';
import { DEFAULT_BYTES, buildBytesByKey, detectCoverage } from '../../src/utils/saNeighborhood3d';
import { floodPlain, zoningPlain } from '../../src/utils/saPlainLanguage';
import {
  pointToWkbDistanceMiles4326,
  queryFccBroadband,
  summarizeSnapMarketRows
} from '../../src/utils/saReportEnrich';
import { buildReportModel, renderContextMapPlot } from '../../src/utils/saReportExport';
import { buildPdfBlob } from '../../src/utils/saReportPdf';
import { buildPptxBlob } from '../../src/utils/saReportPptx';
import { parseLocationQuery } from '../../src/utils/saShareUrl';

function encodePolygonWKB(rings) {
  let totalPts = 0;
  for (const r of rings) totalPts += r.length;
  const buf = new ArrayBuffer(1 + 4 + 4 + rings.length * 4 + totalPts * 16);
  const dv = new DataView(buf);
  let o = 0;
  dv.setUint8(o, 1); o += 1;
  dv.setUint32(o, 3, true); o += 4;
  dv.setUint32(o, rings.length, true); o += 4;
  for (const ring of rings) {
    dv.setUint32(o, ring.length, true); o += 4;
    for (const [x, y] of ring) {
      dv.setFloat64(o, x, true); o += 8;
      dv.setFloat64(o, y, true); o += 8;
    }
  }
  return new Uint8Array(buf);
}

function encodeMultiPolygonWKB(polys) {
  const parts = polys.map(encodePolygonWKB);
  const total = 9 + parts.reduce((s, p) => s + p.byteLength, 0);
  const out = new Uint8Array(total);
  const dv = new DataView(out.buffer);
  dv.setUint8(0, 1);
  dv.setUint32(1, 6, true);
  dv.setUint32(5, parts.length, true);
  let o = 9;
  for (const p of parts) {
    out.set(p, o);
    o += p.byteLength;
  }
  return out;
}

function encodeLineStringWKB(pts) {
  const buf = new ArrayBuffer(1 + 4 + 4 + pts.length * 16);
  const dv = new DataView(buf);
  let o = 0;
  dv.setUint8(o, 1); o += 1;
  dv.setUint32(o, 2, true); o += 4;
  dv.setUint32(o, pts.length, true); o += 4;
  for (const [x, y] of pts) {
    dv.setFloat64(o, x, true); o += 8;
    dv.setFloat64(o, y, true); o += 8;
  }
  return new Uint8Array(buf);
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('Data fidelity & performance regression suite', () => {
  describe('B1: queryFccBroadband via PMTiles point-in-polygon', () => {
    it('returns containing H3 hex from PMTiles rather than first bbox overlap', async () => {
      const mockQueryPoint = vi.fn().mockResolvedValue([
        {
          TotalBSLs: 87,
          served_pct: 98.9,
          fiber_pct: 64.4,
          UniqueProviders: 5,
          UniqueProvidersFiber: 2,
          broadband_tier: 'High Fiber'
        }
      ]);
      const result = await queryFccBroadband(
        'https://data.source.coop/isaaccorley/210maps',
        new Map(),
        -98.69,
        29.578,
        mockQueryPoint
      );
      expect(mockQueryPoint).toHaveBeenCalledWith(
        'https://data.source.coop/isaaccorley/210maps/infrastructure-utilities/fcc-bexar-broadband/fcc-bexar-broadband.pmtiles',
        -98.69,
        29.578,
        { limit: 1, maxZoom: 14 }
      );
      expect(result).toEqual({
        totalBsls: 87,
        servedPct: 98.9,
        fiberPct: 64.4,
        providers: 5,
        fiberProviders: 2,
        tier: 'High Fiber'
      });
    });
  });

  describe('B2: exact WKB point-to-geometry distance', () => {
    it('does not return false 0 mi for a point inside a disjoint MultiPolygon bbox', () => {
      // Two small squares far apart (west & east), leaving the middle empty
      const west = [[[-98.7, 29.4], [-98.68, 29.4], [-98.68, 29.42], [-98.7, 29.42], [-98.7, 29.4]]];
      const east = [[[-98.3, 29.6], [-98.28, 29.6], [-98.28, 29.62], [-98.3, 29.62], [-98.3, 29.6]]];
      const multi = encodeMultiPolygonWKB([west, east]);

      // Midpoint (-98.5, 29.5) is inside combined bbox, yet >10 mi from either polygon
      const dMid = pointToWkbDistanceMiles4326(multi, -98.5, 29.5);
      expect(dMid).toBeGreaterThan(10);

      // Inside west polygon -> exact 0
      expect(pointToWkbDistanceMiles4326(multi, -98.69, 29.41)).toBe(0);
    });

    it('computes distance to polygon hole edge rather than returning 0 inside hole', () => {
      const outer = [[-98.6, 29.3], [-98.4, 29.3], [-98.4, 29.5], [-98.6, 29.5], [-98.6, 29.3]];
      const hole = [[-98.55, 29.35], [-98.45, 29.35], [-98.45, 29.45], [-98.55, 29.45], [-98.55, 29.35]];
      const poly = encodePolygonWKB([outer, hole]);

      // Center of hole is NOT inside polygon; nearest edge is 0.05 deg (~3 mi)
      const dHole = pointToWkbDistanceMiles4326(poly, -98.5, 29.4);
      expect(dHole).toBeGreaterThan(2.5);
      expect(dHole).toBeLessThan(4.0);
    });

    it('computes exact distance to a diagonal LineString', () => {
      const line = encodeLineStringWKB([[-98.5, 29.4], [-98.4, 29.5]]);
      // On the line midpoint -> ~0 mi
      expect(pointToWkbDistanceMiles4326(line, -98.45, 29.45)).toBeLessThan(0.01);
      // Off the line at (-98.5, 29.5) -> ~4.5 mi
      const dOff = pointToWkbDistanceMiles4326(line, -98.5, 29.5);
      expect(dOff).toBeGreaterThan(3.5);
      expect(dOff).toBeLessThan(5.5);
    });
  });

  describe('B3: building HEIGHT meters-to-feet formatting', () => {
    it('converts metric building HEIGHT to feet with meters in parentheses', () => {
      expect(humanizeFieldName('HEIGHT')).toBe('Height');
      expect(formatFieldValue('HEIGHT', 4.02)).toEqual({ text: '13.2 ft (4.02 m)', isUrl: false });
      expect(formatFieldValue('HEIGHT', 77.85)).toEqual({ text: '255.4 ft (77.85 m)', isUrl: false });
      // Dam NID_HEIGHT (already in feet) is untouched
      expect(formatFieldValue('NID_HEIGHT', 45)).toEqual({ text: '45', isUrl: false });
    });
  });

  describe('B5: FEMA Zone X 1 PCT FUTURE CONDITIONS & subtypes', () => {
    it('labels 1 PCT FUTURE CONDITIONS distinctly across saPlainLanguage, saDuckdb, and saFeatureFormat', () => {
      const fp = floodPlain('X', '1 PCT FUTURE CONDITIONS', 'F');
      expect(fp.level).toBe(1);
      expect(fp.short).toBe('Future 100-year floodplain');

      expect(rowAnswerFor('fema-floodplains', {
        floodZone: { zone: 'X', subtype: '1 PCT FUTURE CONDITIONS', highRisk: false }
      })).toBe('Zone X · future 100-year floodplain');

      expect(rowAnswerFor('fema-floodplains', {
        floodZone: { zone: 'X', subtype: '0.2 PCT ANNUAL CHANCE FLOOD HAZARD', highRisk: false }
      })).toBe('Zone X · 500-year floodplain');

      expect(rowAnswerFor('fema-floodplains', {
        floodZone: { zone: 'AE', subtype: 'FLOODWAY', highRisk: true }
      })).toBe('Zone AE · floodway');

      expect(pickFeatureTitle({ FLD_ZONE: 'X', ZONE_SUBTY: '1 PCT FUTURE CONDITIONS', SFHA_TF: 'F' }))
        .toBe('Future 100-year floodplain · Zone X');
      expect(pickFeatureTitle({ FLD_ZONE: 'X', ZONE_SUBTY: '1 PCT DEPTH LESS THAN 1 FOOT', SFHA_TF: 'F' }))
        .toBe('Shallow 1% flood hazard (<1 ft) · Zone X');
    });
  });

  describe('B6: SNAP & Farmers Market classification', () => {
    it('excludes Not Reported rows from SNAP count and excludes Sprouts supermarket from farmers markets', () => {
      const rows = [
        {
          source_dataset: 'USDA SNAP Retailer',
          name: 'H-E-B #1',
          store_type: 'Supermarket',
          snap_authorized: 'Yes',
          bbox: { xmin: -98.486, xmax: -98.486, ymin: 29.426, ymax: 29.426 }
        },
        {
          source_dataset: 'USDA SNAP Retailer',
          name: 'Sprouts Farmers Market 161',
          store_type: 'Supermarket',
          snap_authorized: 'Yes',
          bbox: { xmin: -98.487, xmax: -98.487, ymin: 29.427, ymax: 29.427 }
        },
        {
          source_dataset: 'USDA Farmers Market',
          name: 'Pearl Weekend Market',
          store_type: '',
          snap_authorized: 'Not Reported',
          bbox: { xmin: -98.48, xmax: -98.48, ymin: 29.44, ymax: 29.44 }
        }
      ];
      const res = summarizeSnapMarketRows(rows, -98.486, 29.426);
      expect(res.snapWithin2Mi).toBe(2); // Excludes 'Not Reported'
      expect(res.farmersMarkets).toHaveLength(1);
      expect(res.farmersMarkets[0].name).toBe('Pearl Weekend Market');
    });
  });

  describe('B4, B10, P0-9: Crime & Safety shared-ZIP, partial-year UCR, and clean report text', () => {
    it('renders suburban/unincorporated municipal crime charts even when shared ZIP has SAPD offenses, with partial-year caveat and no ZIP truncation', async () => {
      const model = buildReportModel({
        location: { label: 'Alamo Heights / Sandy Oaks', lat: 29.4839, lon: -98.4683 },
        briefing: {
          coverage: 'suburban',
          zip: null, // Unmapped ZIP should NOT print "(ZIP Not m)"
          zoning: { base: 'IDZ-3', zoning: 'IDZ-3 H AHOD', baseDescription: 'Infill' },
          floodZone: { zone: 'X', subtype: 'AREA OF MINIMAL FLOOD HAZARD', highRisk: false }
        },
        templateId: 'crime-safety',
        extras: {
          municipalCrime: {
              municipality: 'Sandy Oaks',
              jurisdictionType: 'Municipality',
              isUnincorporated: false,
              isSanAntonio: false,
              agencyName: 'SANDY OAKS PD',
              agencyLabel: 'Sandy Oaks PD',
              year: 2025,
              population: 4500,
              offenses: 5,
              ratePer100k: 102.4,
              clearances: 1,
              clearancePct: 20,
              arrests: 1,
              monthsReported: 5,
              tcoleStops: 120,
              reportingStatus: 'Partial DPS UCR (5 mo)',
              offenseItems: [{ label: 'Larceny / Theft', n: 3 }],
              offenseOther: 2
            },
            // Shared ZIP SAPD offenses present — must NOT suppress municipal crime profile!
            sapdOffenses: {
              zip: '78209',
              total: 11607,
              windowLabel: '2023–2026 · ZIP 78209',
              items: [{ label: 'Theft', n: 3000 }],
              other: 8607
            },
            bcso30d: { total1Mi: 4, totalQuarterMi: 1, windowLabel: 'rolling 30 days · 1 mi', items: [], other: 0 },
            severeCrashes: { totalHalfMi: 2, fatal: 0, serious: 2, pedOrBike: 0, topRoads: [], otherRoads: 0 }
        }
      });

      const pdfBlob = await buildPdfBlob(model, { snapshot3d: null, contextMap: null });
      expect(pdfBlob.size).toBeGreaterThan(2000);

      const pptxBlob = await buildPptxBlob(model, { snapshot3d: null, contextMap: null });
      expect(pptxBlob.size).toBeGreaterThan(5000);
      // Verify no "(ZIP Not m)" corruption inside the uncompressed XML slides
      const JSZip = (await import('jszip')).default;
      const zip = await JSZip.loadAsync(await pptxBlob.arrayBuffer());
      let allSlideXml = '';
      for (const name of Object.keys(zip.files)) {
        if (name.startsWith('ppt/slides/slide') && name.endsWith('.xml')) {
          allSlideXml += await zip.files[name].async('string');
        }
      }
      expect(allSlideXml).not.toContain('ZIP Not m');
      expect(allSlideXml).toContain('Sandy Oaks 2025 Crime Profile');
      expect(allSlideXml).toContain('5 mo partial');
    });
  });

  describe('P0-1: Tainted canvas recovery allocates a fresh canvas', () => {
    it('recovers from SecurityError on canvas.toDataURL using a fresh clean canvas', async () => {
      const canvases = [];
      const origCreate = document.createElement.bind(document);
      vi.spyOn(document, 'createElement').mockImplementation(tag => {
        const el = origCreate(tag);
        if (tag === 'canvas') {
          const idx = canvases.length;
          canvases.push(el);
          el.getContext = () => ({
            fillStyle: '',
            strokeStyle: '',
            lineWidth: 1,
            font: '',
            textAlign: 'left',
            textBaseline: 'alphabetic',
            shadowColor: '',
            shadowBlur: 0,
            shadowOffsetY: 0,
            fillRect: () => {},
            strokeRect: () => {},
            beginPath: () => {},
            moveTo: () => {},
            lineTo: () => {},
            arc: () => {},
            arcTo: () => {},
            quadraticCurveTo: () => {},
            closePath: () => {},
            fill: () => {},
            stroke: () => {},
            save: () => {},
            restore: () => {},
            setLineDash: () => {},
            fillText: () => {},
            measureText: t => ({ width: String(t).length * 7 }),
            drawImage: () => {}
          });
          el.toDataURL = () => {
            if (idx === 0) {
              throw new DOMException('Tainted canvases may not be exported.', 'SecurityError');
            }
            return 'data:image/png;base64,CLEAN_FALLBACK';
          };
        }
        return el;
      });
      // Stub Image so tile loading resolves immediately without network
      const origImage = globalThis.Image;
      globalThis.Image = class FakeImage {
        set src(_) {
          setTimeout(() => this.onerror?.(), 0);
        }
      };
      try {
        const plot = await renderContextMapPlot({ lat: 29.426, lon: -98.4861, label: '300 Alamo Plaza' });
        expect(canvases.length).toBe(2);
        expect(plot.usedFallback).toBe(true);
        expect(plot.dataUrl).toBe('data:image/png;base64,CLEAN_FALLBACK');
      }
      finally {
        globalThis.Image = origImage;
      }
    });
  });

  describe('P0-3: Out-of-Bexar ?at= & Photon city-centroid / label dedup', () => {
    it('returns kind out-of-bounds instead of falling through to place text', () => {
      expect(parseLocationQuery({ at: '40.7128,-74.0060', place: 'New York' })).toEqual({
        kind: 'out-of-bounds',
        rawAt: '40.7128,-74.0060',
        label: 'New York',
        lens: 'neighborhood'
      });
    });

    it('deduplicates repeated city tokens in formatPhotonLabel', () => {
      expect(formatPhotonLabel({ name: 'San Antonio', city: 'San Antonio' })).toBe('San Antonio');
      expect(formatPhotonLabel({ housenumber: '300', street: 'Alamo Plaza', city: 'San Antonio', postcode: '78205' }))
        .toBe('300 Alamo Plaza, San Antonio, 78205');
    });

    it('rejects Photon city-centroid fallback when query did not ask for San Antonio', async () => {
      vi.spyOn(globalThis, 'fetch').mockImplementation(async url => {
        if (String(url).includes('geocode.arcgis.com')) {
          return { ok: true, json: async () => ({ candidates: [] }) };
        }
        return {
          ok: true,
          json: async () => ({
            features: [
              {
                geometry: { coordinates: [-98.49514, 29.4246] },
                properties: { name: 'San Antonio', city: 'San Antonio', type: 'city', osm_value: 'city' }
              }
            ]
          })
        };
      });
      const hits = await geocodeAddress('NonexistentPlace99999');
      expect(hits).toEqual([]);
    });
  });

  describe('P0-7: Schema.org bare ?query= alias in StacBrowser.parseQuery', () => {
    it('routes bare query param to state.query instead of localRequest', () => {
      const committed = [];
      const ctx = {
        historyMode: 'hash',
        stateQueryParameters: { query: null },
        $store: {
          commit: (type, payload) => committed.push({ type, payload })
        },
        switchLocale: vi.fn(),
        $router: { replace: vi.fn() }
      };
      StacBrowser.methods.parseQuery.call(ctx, { query: { query: 'zoning' }, hash: '' });
      expect(committed).toEqual([
        { type: 'setQueryParameter', payload: { type: 'state', key: 'query', value: 'zoning' } }
      ]);
    });
  });

  describe('P0-8: MapView rapid switch & mid-load unmount cleanup', () => {
    it('removes map if unmounted while createMap is awaiting', async () => {
      let resolveCreate;
      const fakeMap = { remove: vi.fn(), on: vi.fn(), isStyleLoaded: () => true };
      const ctx = {
        ...MapView.data(),
        $refs: { map: {} },
        stac: { id: 'a' },
        basemaps: [],
        _showSeq: 0,
        _showingStacLayer: false,
        _pendingReload: false,
        _unmounted: false,
        _pulseIntervals: new Set(),
        clearInspectedFeature: vi.fn(),
        _clearPulseIntervals: MapView.methods._clearPulseIntervals,
        createMap: vi.fn(() => new Promise(resolve => {
          resolveCreate = () => {
            ctx.map = fakeMap;
            resolve();
          };
        })),
        _addExpandControl: vi.fn(),
        addStacLayer: vi.fn()
      };
      const p = MapView.methods.showStacLayer.call(ctx);
      ctx._unmounted = true;
      resolveCreate();
      await p;
      expect(fakeMap.remove).toHaveBeenCalledTimes(1);
      expect(ctx.map).toBeNull();
      expect(ctx.addStacLayer).not.toHaveBeenCalled();
    });
  });

  describe('P0-10 & P1-2: coverage detection, suburban zoning, bytesByKey & zero-dep constants', () => {
    it('has updated live building bytes and builds bytesByKey from entries', () => {
      expect(DEFAULT_BYTES.buildings).toBe(75824735);
      expect(buildBytesByKey([
        { id: 'fema-bexar-buildings', bytes: 75824735 },
        { id: 'via-transit-stops', bytes: 280360 }
      ])).toEqual({
        buildings: 75824735,
        via: 280360
      });
    });

    it('does not misclassify San Antonio streets containing suburban city names', () => {
      const quietScene = { pins: [], buildings: [], target: { building: -1 }, stats: { buildings: 50 } };
      expect(detectCoverage(quietScene, '123 Helotes Dr, San Antonio')).toEqual({ coverage: 'cosa', city: null });
      expect(detectCoverage(quietScene, '456 Converse Rd, San Antonio')).toEqual({ coverage: 'cosa', city: null });
      expect(detectCoverage(quietScene, '100 Main St', { briefingCoverage: 'cosa' })).toEqual({ coverage: 'cosa', city: null });
      expect(detectCoverage(quietScene, 'Helotes, TX', { briefingCoverage: 'suburban' })).toEqual({ coverage: 'suburban', city: 'Helotes' });
    });

    it('formats suburban municipal zoning without San Antonio UDC misattribution', () => {
      const parsed = zoningPlain('R-1', { baseDescription: 'Single Family', municipality: 'Universal City' });
      expect(parsed.base.family).toBe('Universal City');
      expect(parsed.base.meaning).toContain('Universal City');
      expect(parsed.base.meaning).not.toContain('San Antonio');
    });

    it('exports zero-dep SHARE_QUERY_KEYS and isInBexar from saConstants', () => {
      expect(SHARE_QUERY_KEYS.has('at')).toBe(true);
      expect(isInBexar(-98.4861, 29.426)).toBe(true);
      expect(isInBexar(-74.006, 40.7128)).toBe(false);
    });
  });
});
