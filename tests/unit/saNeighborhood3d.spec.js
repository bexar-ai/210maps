import { mount } from '@vue/test-utils';
import { afterEach, describe, expect, it, vi } from 'vitest';
import SaNeighborhood3d from '../../src/components/SaNeighborhood3d.vue';
import {
  F_FLOODWAY,
  F_HIGH,
  F_MODERATE,
  F_NONE,
  G_BRIDGE,
  G_LOT,
  G_PARK,
  G_PLAZA,
  G_STREET,
  G_VACANT,
  G_WATER,
  binActivityPins,
  buildReadyPayload,
  describeNeighborhoodEntity,
  detectCoverage,
  fillPolygon,
  formatBuildingSelection,
  make2278ToGrid,
  makeFrame,
  parseWKB,
  pickHalfSize,
  sceneForLens,
  summarizeScene,
  toLegacyDioramaJSON,
  voxelizeNeighborhood
} from '../../src/utils/saNeighborhood3d';
import { projectPoint } from '../../src/utils/saProjections';
import { decodeScene } from '../../src/utils/saVoxelRenderer';

// Helper to encode a simple Polygon or MultiPolygon into WKB (LE or BE, optional Z / SRID)
function encodePolygonWKB(rings, { le = true, hasZ = false, srid = null } = {}) {
  const dims = hasZ ? 3 : 2;
  let totalPts = 0;
  for (const r of rings) totalPts += r.length;
  const headerLen = 1 + 4 + (srid !== null ? 4 : 0) + 4;
  const buf = new ArrayBuffer(headerLen + rings.length * 4 + totalPts * dims * 8);
  const dv = new DataView(buf);
  let o = 0;
  dv.setUint8(o, le ? 1 : 0); o += 1;
  let type = 3;
  if (hasZ && srid !== null) type |= 0x80000000;
  else if (hasZ) type += 1000;
  if (srid !== null) type |= 0x20000000;
  dv.setUint32(o, type, le); o += 4;
  if (srid !== null) {
    dv.setUint32(o, srid, le); o += 4;
  }
  dv.setUint32(o, rings.length, le); o += 4;
  for (const ring of rings) {
    dv.setUint32(o, ring.length, le); o += 4;
    for (const pt of ring) {
      dv.setFloat64(o, pt[0], le); o += 8;
      dv.setFloat64(o, pt[1], le); o += 8;
      if (hasZ) {
        dv.setFloat64(o, pt[2] || 0, le); o += 8;
      }
    }
  }
  return new Uint8Array(buf);
}

function encodeMultiPolygonWKB(polys, opts = {}) {
  const le = opts.le !== false;
  const parts = polys.map(rings => encodePolygonWKB(rings, opts));
  const total = 1 + 4 + 4 + parts.reduce((s, p) => s + p.byteLength, 0);
  const out = new Uint8Array(total);
  const dv = new DataView(out.buffer);
  dv.setUint8(0, le ? 1 : 0);
  dv.setUint32(1, 6, le);
  dv.setUint32(5, parts.length, le);
  let o = 9;
  for (const p of parts) {
    out.set(p, o);
    o += p.byteLength;
  }
  return out;
}

describe('saNeighborhood3d engine', () => {
  describe('parseWKB', () => {
    const sq = [[0, 0], [10, 0], [10, 10], [0, 10], [0, 0]];
    const hole = [[3, 3], [7, 3], [7, 7], [3, 7], [3, 3]];

    it('decodes little-endian and big-endian polygons with holes', () => {
      for (const le of [true, false]) {
        const wkb = encodePolygonWKB([sq, hole], { le });
        const polys = parseWKB(wkb);
        expect(polys).toHaveLength(1);
        expect(polys[0]).toHaveLength(2);
        expect(Array.from(polys[0][0].slice(0, 6))).toEqual([0, 0, 10, 0, 10, 10]);
        expect(Array.from(polys[0][1].slice(0, 4))).toEqual([3, 3, 7, 3]);
      }
    });

    it('decodes ISO Z (1003), EWKB Z+SRID, and MultiPolygon', () => {
      const zPoly = encodePolygonWKB([sq.map(([x, y]) => [x, y, 42])], { hasZ: true });
      expect(parseWKB(zPoly)[0][0][2]).toBe(10);

      const ewkb = encodePolygonWKB([sq.map(([x, y]) => [x, y, 99])], { hasZ: true, srid: 4326 });
      expect(parseWKB(ewkb)[0][0][4]).toBe(10);

      const multi = encodeMultiPolygonWKB([[sq], [hole]]);
      expect(parseWKB(multi)).toHaveLength(2);
    });
  });

  describe('fillPolygon', () => {
    it('fills a square, polygon with hole, concave L-shape, sub-cell, and clipped huge polygon', () => {
      // 4x4 square [2,6] x [2,6] => 16 cell centers
      const sq = [new Float64Array([2, 2, 6, 2, 6, 6, 2, 6, 2, 2])];
      const cellsSq = [];
      expect(fillPolygon(sq, 20, 20, i => cellsSq.push(i))).toBe(16);

      // 6x6 square with 2x2 hole => 36 - 4 = 32 cells
      const outer = new Float64Array([2, 2, 8, 2, 8, 8, 2, 8, 2, 2]);
      const inner = new Float64Array([4, 4, 6, 4, 6, 6, 4, 6, 4, 4]);
      expect(fillPolygon([outer, inner], 20, 20, () => {})).toBe(32);

      // Concave L-shape: 4x4 minus 2x2 corner => 12 cells
      const lShape = [new Float64Array([0, 0, 4, 0, 4, 2, 2, 2, 2, 4, 0, 4, 0, 0])];
      expect(fillPolygon(lShape, 20, 20, () => {})).toBe(12);

      // Sub-cell triangle not covering any cell center (x+0.5, y+0.5) => 0 cells
      const tiny = [new Float64Array([0.05, 0.05, 0.3, 0.05, 0.2, 0.3, 0.05, 0.05])];
      expect(fillPolygon(tiny, 20, 20, () => {})).toBe(0);

      // Huge polygon spanning far beyond 10x10 clips cleanly to 100 cells
      const huge = [new Float64Array([-5000, -5000, 5000, -5000, 5000, 5000, -5000, 5000, -5000, -5000])];
      expect(fillPolygon(huge, 10, 10, () => {})).toBe(100);
    });
  });

  describe('pickHalfSize', () => {
    it('selects 400m / 500m / 600m from built footprint coverage thresholds', () => {
      const lon = -98.486;
      const lat = 29.425;
      // 250,000 m² = ~2,691,000 sq ft => coverage 0.25 >= 0.22 => 400m
      const dense = [{ cx: lon, cy: lat, r: { sqft: 2700000 } }];
      expect(pickHalfSize(dense, lon, lat).halfM).toBe(400);

      // 150,000 m² => coverage 0.15 => 500m
      const mid = [{ cx: lon, cy: lat, r: { sqft: 1615000 } }];
      expect(pickHalfSize(mid, lon, lat).halfM).toBe(500);

      // 30,000 m² => coverage 0.03 < 0.07 => 600m
      const sparse = [{ cx: lon, cy: lat, r: { sqft: 320000 } }];
      expect(pickHalfSize(sparse, lon, lat).halfM).toBe(600);
    });
  });

  describe('make2278ToGrid accuracy', () => {
    it('round-trips EPSG:2278 coordinates to grid with < 0.5 m error across Bexar County', () => {
      const centers = [
        [-98.48614, 29.42573], // Downtown
        [-98.49118, 29.61131], // Stone Oak
        [-98.68689, 29.57407]  // Helotes
      ];
      for (const [lon, lat] of centers) {
        const frame = makeFrame(lon, lat, 500);
        const toGrid = make2278ToGrid(frame);
        const offsets = [[0, 0], [0.003, 0.002], [-0.003, -0.0025]];
        for (const [dLon, dLat] of offsets) {
          const p = projectPoint(lon + dLon, lat + dLat);
          const [gx, gy] = toGrid(p.x2278, p.y2278);
          const errCells = Math.hypot(gx - frame.gx(lon + dLon), gy - frame.gy(lat + dLat));
          expect(errCells * frame.cell).toBeLessThan(0.5);
        }
      }
    });
  });

  describe('voxelizeNeighborhood, sceneForLens, activity bins & legacy decode', () => {
    const centerLon = -98.48614;
    const centerLat = 29.42573;

    function boxRing(lon, lat, dLon, dLat) {
      return [[lon - dLon, lat - dLat], [lon + dLon, lat - dLat], [lon + dLon, lat + dLat], [lon - dLon, lat + dLat], [lon - dLon, lat - dLat]];
    }

    function buildFixtureScene() {
      const pTarget = projectPoint(centerLon, centerLat);
      const rows = {
        buildings: [
          {
            id: 'b-alamo',
            occ: 'Commercial',
            prim: 'Retail Trade',
            addr: '300 ALAMO PLAZA',
            h: 10,
            sqft: 12000,
            wkb: encodePolygonWKB([boxRing(centerLon, centerLat, 0.00025, 0.0002)])
          },
          {
            id: 'b-home-no-height',
            occ: 'Residential',
            prim: 'Single Family Dwelling',
            addr: '400 E CROCKETT ST',
            h: null,
            sqft: 1800,
            wkb: encodePolygonWKB([boxRing(centerLon + 0.001, centerLat, 0.00012, 0.00012)])
          },
          {
            id: 'b-tower-podium',
            occ: 'Government',
            prim: 'Government',
            addr: '600 E MARKET ST',
            h: 15,
            sqft: 90000,
            wkb: encodePolygonWKB([boxRing(centerLon - 0.0012, centerLat - 0.0008, 0.0006, 0.0005)])
          }
        ],
        parcels: [
          { lu: 'Commercial', wkb: encodePolygonWKB([boxRing(centerLon, centerLat, 0.0005, 0.0005)]) },
          { lu: 'Single Family', wkb: encodePolygonWKB([boxRing(centerLon + 0.001, centerLat, 0.0004, 0.0004)]) },
          { lu: 'Vacant', wkb: encodePolygonWKB([boxRing(centerLon - 0.002, centerLat + 0.002, 0.0004, 0.0004)]) }
        ],
        parks: [
          {
            ParkName: 'Alamo Gardens',
            ParkType: 'Plaza',
            polys: [[new Float64Array(boxRing(centerLon + 0.002, centerLat + 0.001, 0.0003, 0.0003).flat())]]
          }
        ],
        creeks: [
          {
            GNIS_Name: 'San Antonio River',
            lines: [new Float64Array([centerLon - 0.003, centerLat - 0.0015, centerLon + 0.003, centerLat - 0.0015])]
          }
        ],
        flood: [
          {
            FLD_ZONE: 'AE',
            SFHA_TF: 'T',
            ZONE_SUBTY: '',
            polys: [[new Float64Array(boxRing(centerLon + 0.001, centerLat, 0.00035, 0.00035).flat())]]
          },
          {
            FLD_ZONE: 'X',
            SFHA_TF: 'F',
            ZONE_SUBTY: '0.2 PCT ANNUAL CHANCE FLOOD HAZARD',
            polys: [[new Float64Array(boxRing(centerLon - 0.002, centerLat - 0.002, 0.00035, 0.00035).flat())]]
          }
        ],
        via: [
          { stop_name: 'Third & Avenue E', route_count: 3, x: centerLon + 0.0004, y: centerLat + 0.0004 }
        ],
        calls311: [
          { TYPENAME: 'Graffiti', x: pTarget.x2278 + 100, y: pTarget.y2278 + 100 },
          { TYPENAME: 'Graffiti', x: pTarget.x2278 + 120, y: pTarget.y2278 + 110 },
          { TYPENAME: 'Pothole', x: pTarget.x2278 - 200, y: pTarget.y2278 + 50 }
        ],
        sapd7d: [
          { ProblemType: 'Disturbance', x: pTarget.x2278 + 50, y: pTarget.y2278 - 80 }
        ],
        permits: [
          { 'PERMIT TYPE': 'Electrical General Permit', x: pTarget.x2278 - 90, y: pTarget.y2278 - 90 }
        ]
      };
      return voxelizeNeighborhood(rows, {
        lon: centerLon,
        lat: centerLat,
        proj2278: (lo, la) => {
          const p = projectPoint(lo, la);
          return [p.x2278, p.y2278];
        },
        landmarks: [
          { name: 'The Alamo', lon: centerLon, lat: centerLat, height_ft: 34 },
          { name: 'Grand Hyatt Tower', lon: centerLon - 0.0012, lat: centerLat - 0.0008, height_ft: 424 }
        ]
      });
    }

    it('voxelizes buildings, ground classes, missing height fallback, and 22m landmark capping', () => {
      const scene = buildFixtureScene();
      expect(scene.W).toBe(160);
      expect(scene.H).toBe(160);
      expect(scene.buildings).toHaveLength(3);
      // Target is The Alamo (index 0)
      expect(scene.target.building).toBe(0);
      expect(scene.buildings[0].name).toBe('The Alamo');

      // Missing height residential building gets 4.5 m fallback and hEst = true
      const home = scene.buildings[1];
      expect(home.hM).toBe(4.5);
      expect(home.hEst).toBe(true);
      expect(home.flood).toBe(F_HIGH);
      const sel = formatBuildingSelection(home);
      expect(sel.heightEstimated).toBe(true);
      expect(sel.heightFt).toBe(15);
      expect(sel.floodZone).toBe('high');

      // Landmark tooltip displays "~15 ft est." for estimated height
      const tip = describeNeighborhoodEntity(scene, 2);
      expect(tip.stat).toBe('~15 ft est.');

      // Tower-on-podium: podium cells stay near z=5 while cells within 22m rise toward z=43
      const tower = scene.buildings[2];
      expect(tower.name).toBe('Grand Hyatt Tower');
      const towerZs = new Set();
      for (let i = 0; i < scene.bIdx.length; i++) {
        if (scene.bIdx[i] === 2) towerZs.add(scene.topZ[i]);
      }
      expect(Math.min(...towerZs)).toBeLessThan(10);
      expect(Math.max(...towerZs)).toBeGreaterThan(30);

      // Ground has streets, plazas, lots, parks, water/bridges, vacant
      const gSet = new Set(scene.ground);
      expect(gSet.has(G_STREET)).toBe(true);
      expect(gSet.has(G_PLAZA)).toBe(true);
      expect(gSet.has(G_LOT)).toBe(true);
      expect(gSet.has(G_PARK)).toBe(true);
      expect(gSet.has(G_VACANT)).toBe(true);
      expect(gSet.has(G_WATER) || gSet.has(G_BRIDGE)).toBe(true);
    });

    it('maps all 3 lenses in sceneForLens without mutating base scene', () => {
      const scene = buildFixtureScene();

      const nb = sceneForLens(scene, 'neighborhood');
      const fl = sceneForLens(scene, 'flood');
      const ac = sceneForLens(scene, 'activity');

      // Target building always gets terracotta glow mat 18
      const targetCell = scene.bIdx.indexOf(0);
      expect(nb.cols[targetCell][0][2]).toBe(18);
      expect(fl.cols[targetCell][0][2]).toBe(18);
      expect(ac.cols[targetCell][0][2]).toBe(18);

      // Residential building (index 1) is in AE floodplain:
      // mat 1 in neighborhood, mat 15 in flood, mat 17 in activity
      const homeCell = scene.bIdx.indexOf(1);
      expect(nb.cols[homeCell][0][2]).toBe(1);
      expect(fl.cols[homeCell][0][2]).toBe(15);
      expect(ac.cols[homeCell][0][2]).toBe(17);

      // Civic building (index 2): mat 13 in neighborhood, mat 17 in flood (not touched)
      const civicCell = scene.bIdx.indexOf(2);
      expect(nb.cols[civicCell][0][2]).toBe(13);
      expect(fl.cols[civicCell][0][2]).toBe(17);

      // Flood drape ground uses 9 for SFHA and 10 for moderate; minimal ground is untouched
      expect(fl.ground.includes(9)).toBe(true);
      expect(fl.ground.includes(10)).toBe(true);
      expect(nb.ground.includes(9)).toBe(false);
    });

    it('bins activity pins and filters highlight by kind alias and category', () => {
      const scene = buildFixtureScene();
      const allCols = binActivityPins(scene);
      expect(allCols.length).toBeGreaterThanOrEqual(4);

      const hlPolice = binActivityPins(scene, { highlight: { kind: 'police', category: 'Disturbance' } });
      expect(hlPolice.filter(c => c.highlighted)).toHaveLength(1);
      expect(hlPolice.find(c => c.highlighted).kind).toBe('sapd');
      expect(hlPolice.filter(c => c.dimmed).length).toBe(hlPolice.length - 1);

      const hl311 = binActivityPins(scene, { highlight: { kind: '311', category: 'Graffiti' } });
      expect(hl311.some(c => c.highlighted && c.kind === '311')).toBe(true);
    });

    it('detects CoSA vs suburban coverage and builds ready payload', () => {
      const scene = buildFixtureScene();
      const ready = buildReadyPayload(scene, '300 Alamo Plaza');
      expect(ready.coverage).toBe('cosa');
      expect(ready.buildings).toBe(3);
      expect(ready.floodHighBuildings).toBe(1);
      expect(ready.pins).toEqual({ via: 1, 311: 3, sapd: 1, permit: 1 });

      // Suburban detection when CoSA-only pins are absent in Alamo Heights
      const subScene = { ...scene, pins: [{ kind: 'via', gx: 80, gy: 80, row: {} }], stats: { ...scene.stats, buildings: 250 } };
      const subCov = detectCoverage(subScene, 'Alamo Heights, TX');
      expect(subCov.coverage).toBe('suburban');
      expect(subCov.city).toBe('Alamo Heights');

      const actSummary = summarizeScene(subScene, 'activity', {
        coverage: 'suburban',
        suburbanCity: 'Alamo Heights'
      });
      expect(actSummary).toContain('City of San Antonio only');
      expect(actSummary).toContain('Alamo Heights');
    });

    it('encodes toLegacyDioramaJSON that decodes cleanly via decodeScene', () => {
      const scene = buildFixtureScene();
      const legacy = toLegacyDioramaJSON(scene, 'neighborhood');
      const decoded = decodeScene(legacy);
      expect(decoded.W).toBe(160);
      expect(decoded.H).toBe(160);
      expect(decoded.ground.length).toBe(160 * 160);
      expect(decoded.topZ.some(z => z > 0)).toBe(true);
    });
  });

  describe('SaNeighborhood3d.vue component', () => {
    afterEach(() => {
      vi.restoreAllMocks();
    });

    it('renders default caption without center and emits lens-change when switching tabs in live mode', async () => {
      vi.spyOn(globalThis, 'fetch').mockResolvedValue({
        ok: false,
        status: 404,
        json: async () => null
      });
      const wrapper = mount(SaNeighborhood3d, {
        props: {
          center: null,
          label: '',
          lens: 'neighborhood',
          radiusM: 400
        }
      });
      expect(wrapper.find('.sa-nb3d-caption').text()).toContain("FEMA's footprint data");
      expect(wrapper.find('[role="tablist"]').exists()).toBe(false);

      // Simulate active live scene state to verify lens tabs + legend strip sit under the model
      await wrapper.setProps({ center: { lon: -98.48614, lat: 29.42573 }, label: '300 Alamo Plaza' });
      wrapper.vm.hasLiveScene = true;
      wrapper.vm.loading = false;
      await wrapper.vm.$nextTick();

      const tabs = wrapper.findAll('[role="tab"]');
      expect(tabs).toHaveLength(3);
      expect(wrapper.find('.sa-nb3d-under .sa-nb3d-legend').exists()).toBe(true);
      expect(wrapper.find('.sa-nb3d-frame .sa-nb3d-legend').exists()).toBe(false);

      await tabs[1].trigger('click');
      expect(wrapper.emitted('lens-change')).toEqual([['flood']]);
      expect(wrapper.find('.sa-nb3d-legend').text()).toContain('Floodway');

      wrapper.unmount();
    });
  });
});
