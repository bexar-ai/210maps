import { readdirSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { flushPromises, mount } from '@vue/test-utils';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FEATURED_AGENT_QUESTIONS } from '../../src/data/saAgentQuestions';
import { REMAINING_AGENT_QUESTIONS } from '../../src/data/saAgentQuestionsAll';
import { getAnswerHeadline, getAnswerTeaser, SA_ANSWER_TEASERS } from '../../src/data/saAnswerTeasers';
import SaQuestionAnswer from '../../src/views/SaQuestionAnswer.vue';
import {
  hydrateQuestionMap,
  initQuestionMapPage,
  wireCopyButtons
} from '../../src/question-map-entry';
import {
  BEXAR_DEFAULT_BBOX,
  buildColorExpression,
  buildMapLibreLayerSpecs,
  buildQuestionMapLayers,
  buildRadiusExpression,
  clearQuestionAnswerCache,
  escapeHtml,
  fetchQuestionAnswer,
  formatFeatureTooltip,
  normalizeBbox
} from '../../src/utils/saQuestionMapStyle';

const MOCK_ANSWER = {
  id: 'suburban-speed-traps-vs-actual-crime',
  generatedAt: '2026-12-06',
  shortAnswer: 'Castle Hills writes 2.69 traffic stops per resident, more than 20x the San Antonio PD rate.',
  headline: 'Bexar Enclave Police Write Up to 20x More Traffic Stops Per Resident Than SAPD',
  summary:
    'Joining 2025 TCOLE racial-profiling filings with DPS municipal crime rates shows small inner-ring enclaves dominate traffic enforcement per capita. San Antonio PD handles the vast majority of Index crime at a fraction of the per-resident stop rate.',
  kpis: [
    { label: 'Peak stops / resident', value: '2.69', detail: 'Castle Hills PD (2025)' },
    { label: 'SAPD stops / resident', value: '0.13', detail: 'City of San Antonio baseline' },
    { label: 'Agencies compared', value: '19', detail: 'Bexar cities over 1,000 residents' }
  ],
  table: {
    title: '2025 Traffic Stops vs Index Crime by Bexar Municipality',
    columns: [
      { key: 'city', label: 'Municipality', align: 'left' },
      { key: 'stops_per_resident', label: 'Stops / Resident', align: 'right' },
      { key: 'stops_per_crime', label: 'Stops / Crime', align: 'right' }
    ],
    rows: [
      { city: 'Castle Hills', stops_per_resident: '2.69', stops_per_crime: '31.4' },
      { city: 'Balcones Heights', stops_per_resident: '2.18', stops_per_crime: '18.2' },
      { city: 'San Antonio', stops_per_resident: '0.13', stops_per_crime: '1.9' }
    ]
  },
  caveats: 'TCOLE filings cover calendar year 2025; small enclave resident denominators exclude highway commuters.',
  sql: "SELECT agency, stops / population AS stops_per_resident\nFROM read_parquet('https://data.source.coop/isaaccorley/210maps/public-safety/tcole-bexar-traffic-stops/tcole-bexar-traffic-stops.parquet');",
  map: {
    title: 'Traffic Stops per Resident Across Bexar Municipalities',
    subtitle: 'Click any municipality polygon or city hall marker to inspect 2025 figures.',
    bbox: [-98.72, 29.25, -98.25, 29.65],
    layers: [
      {
        id: 'municipalities',
        name: 'Municipal boundaries',
        type: 'fill',
        paint: {
          mode: 'step',
          property: 'stops_per_resident',
          stops: [[0, '#e6dfd3'], [0.5, '#d98a5f'], [1.5, '#a84220']],
          defaultColor: '#9ca3af',
          fillOpacity: 0.72,
          strokeColor: '#3d2f28',
          strokeWidth: 1.2
        },
        legend: [
          { color: '#e6dfd3', label: 'Under 0.5 stops / resident' },
          { color: '#d98a5f', label: '0.5 to 1.5' },
          { color: '#a84220', label: 'Over 1.5' }
        ],
        tooltipTitle: 'city',
        tooltipFields: [
          { key: 'stops_per_resident', label: 'Stops / resident' },
          { key: 'stops_per_crime', label: 'Stops / Index crime' }
        ],
        geojson: { type: 'FeatureCollection', features: [] }
      },
      {
        id: 'enclave-points',
        name: 'Top ticketing enclaves',
        type: 'circle',
        paint: {
          mode: 'solid',
          circleColor: '#1b5e63',
          radiusProperty: 'total_stops',
          radiusRange: [5, 14],
          circleOpacity: 0.9
        },
        legend: [{ color: '#1b5e63', label: 'Suburban police department' }],
        tooltipTitle: 'city',
        tooltipFields: [{ key: 'total_stops', label: '2025 stops' }],
        geojson: {
          type: 'FeatureCollection',
          features: [
            {
              type: 'Feature',
              geometry: { type: 'Point', coordinates: [-98.52, 29.52] },
              properties: { city: 'Castle Hills', total_stops: 10800 }
            }
          ]
        }
      }
    ]
  }
};

describe('saQuestionMapStyle.js', () => {
  afterEach(() => {
    clearQuestionAnswerCache();
    vi.restoreAllMocks();
  });

  it('builds fill + outline specs for step paint mode', () => {
    const spec = buildMapLibreLayerSpecs({
      id: 'tracts',
      name: 'Census Tracts',
      type: 'fill',
      paint: {
        mode: 'step',
        property: 'rate',
        stops: [[50, '#a84220'], [0, '#e6dfd3'], [100, '#6b1d0d']],
        defaultColor: '#9ca3af',
        fillOpacity: 0.65,
        strokeColor: '#3d2f28',
        strokeWidth: 1.5,
        lineDash: [3, 2]
      },
      geojson: { type: 'FeatureCollection', features: [] }
    });

    expect(spec.sourceId).toBe('sa-q-src-tracts');
    expect(spec.layers).toHaveLength(2);
    expect(spec.layers[0].type).toBe('fill');
    expect(spec.layers[1].type).toBe('line');
    expect(spec.layers[1].id).toBe('sa-q-lyr-tracts-outline');
    expect(spec.layers[1].paint['line-dasharray']).toEqual([3, 2]);
    expect(spec.interactiveLayerIds).toEqual(['sa-q-lyr-tracts']);

    const fillColor = spec.layers[0].paint['fill-color'];
    expect(fillColor[0]).toBe('case');
    expect(fillColor[2]).toBe('#9ca3af');
    // Stops must be sorted ascending
    expect(fillColor[3]).toEqual([
      'step',
      ['to-number', ['get', 'rate'], 0],
      '#e6dfd3',
      50,
      '#a84220',
      100,
      '#6b1d0d'
    ]);
  });

  it('builds line specs for match paint mode with deduplicated keys and lineDash', () => {
    const spec = buildMapLibreLayerSpecs({
      id: 'corridors',
      name: 'Crash Corridors',
      type: 'line',
      paint: {
        mode: 'match',
        property: 'tier',
        matches: [
          ['High', '#a84220'],
          ['High', '#000000'],
          ['Moderate', '#1b5e63']
        ],
        defaultColor: '#cccccc',
        lineWidth: 3,
        lineOpacity: 0.85,
        lineDash: [4, 2]
      },
      geojson: { type: 'FeatureCollection', features: [] }
    });

    expect(spec.layers).toHaveLength(1);
    expect(spec.layers[0].type).toBe('line');
    expect(spec.layers[0].paint['line-width']).toBe(3);
    expect(spec.layers[0].paint['line-dasharray']).toEqual([4, 2]);
    expect(spec.layers[0].paint['line-color']).toEqual([
      'match',
      ['to-string', ['coalesce', ['get', 'tier'], '']],
      'High',
      '#a84220',
      'Moderate',
      '#1b5e63',
      '#cccccc'
    ]);
  });

  it('builds circle specs for solid mode and scales radiusProperty into radiusRange', () => {
    const geojson = {
      type: 'FeatureCollection',
      features: [
        { type: 'Feature', geometry: { type: 'Point', coordinates: [-98.5, 29.4] }, properties: { count: 10 } },
        { type: 'Feature', geometry: { type: 'Point', coordinates: [-98.4, 29.5] }, properties: { count: 110 } },
        { type: 'Feature', geometry: { type: 'Point', coordinates: [-98.3, 29.3] }, properties: { count: null } }
      ]
    };

    const spec = buildMapLibreLayerSpecs({
      id: 'points',
      name: 'Sites',
      type: 'circle',
      paint: {
        mode: 'solid',
        circleColor: '#1b5e63',
        circleOpacity: 0.88,
        radiusProperty: 'count',
        radiusRange: [4, 16]
      },
      geojson
    });

    expect(spec.layers).toHaveLength(1);
    expect(spec.layers[0].type).toBe('circle');
    expect(spec.layers[0].paint['circle-color']).toBe('#1b5e63');
    expect(spec.layers[0].paint['circle-radius']).toEqual([
      'interpolate',
      ['linear'],
      ['to-number', ['get', 'count'], 10],
      10,
      4,
      110,
      16
    ]);

    // Fixed radius when all values are identical
    const flatRadius = buildRadiusExpression(
      { circleRadius: 7, radiusProperty: 'count', radiusRange: [4, 14] },
      { type: 'FeatureCollection', features: [{ properties: { count: 5 } }] }
    );
    expect(flatRadius).toBe(7);

    // Solid color helper fallback
    expect(buildColorExpression({ mode: 'solid', defaultColor: '#123456' })).toBe('#123456');
  });

  it('escapes HTML and omits empty/null/NaN fields in formatFeatureTooltip', () => {
    const layer = {
      name: 'Sites <Test>',
      tooltipTitle: 'site_name',
      tooltipFields: [
        { key: 'metric', label: 'Rate & Score' },
        { key: 'empty_str', label: 'Empty' },
        { key: 'missing', label: 'Missing' },
        { key: 'bad_num', label: 'NaN Val' },
        { key: 'note', label: 'Note' }
      ]
    };
    const res = formatFeatureTooltip(layer, {
      site_name: '<img src=x onerror=alert(1)>',
      metric: 42.5,
      empty_str: '   ',
      missing: null,
      bad_num: Number.NaN,
      note: 'A & "B"'
    });

    expect(res.rows).toHaveLength(2);
    expect(res.rows.map(r => r.key)).toEqual(['metric', 'note']);
    expect(res.html).not.toContain('<img');
    expect(res.html).toContain('&lt;img src=x onerror=alert(1)&gt;');
    expect(res.html).toContain('Rate &amp; Score');
    expect(res.html).toContain('A &amp; &quot;B&quot;');
    expect(escapeHtml("O'Hara")).toBe('O&#39;Hara');
  });

  it('normalizes valid bboxes and falls back cleanly on invalid ones', () => {
    expect(normalizeBbox([-98.7, 29.2, -98.2, 29.6])).toEqual([
      [-98.7, 29.2],
      [-98.2, 29.6]
    ]);
    expect(normalizeBbox([-98.2, 29.6, -98.7, 29.2])).toEqual([
      [BEXAR_DEFAULT_BBOX[0], BEXAR_DEFAULT_BBOX[1]],
      [BEXAR_DEFAULT_BBOX[2], BEXAR_DEFAULT_BBOX[3]]
    ]);
    expect(normalizeBbox(null)).toEqual([
      [BEXAR_DEFAULT_BBOX[0], BEXAR_DEFAULT_BBOX[1]],
      [BEXAR_DEFAULT_BBOX[2], BEXAR_DEFAULT_BBOX[3]]
    ]);
  });

  it('caches resolved answers in memory and retries after errors without poisoning cache', async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce({ ok: false, status: 500 })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => MOCK_ANSWER
      });
    vi.stubGlobal('fetch', fetchMock);

    await expect(fetchQuestionAnswer('suburban-speed-traps-vs-actual-crime', { baseUrl: '/' }))
      .rejects.toThrow(/500/);

    // Second call must retry because failed promise was not cached
    const firstSuccess = await fetchQuestionAnswer('suburban-speed-traps-vs-actual-crime', { baseUrl: '/' });
    expect(firstSuccess.id).toBe(MOCK_ANSWER.id);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(fetchMock).toHaveBeenLastCalledWith(
      '/answers/suburban-speed-traps-vs-actual-crime.json',
      expect.objectContaining({ headers: { Accept: 'application/json' } })
    );

    // Third call hits in-memory cache
    const cached = await fetchQuestionAnswer('suburban-speed-traps-vs-actual-crime', { baseUrl: '/' });
    expect(cached).toBe(firstSuccess);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('respects an already-aborted AbortSignal', async () => {
    const controller = new AbortController();
    controller.abort();
    await expect(
      fetchQuestionAnswer('project-marvel-footprint', { signal: controller.signal, baseUrl: '/' })
    ).rejects.toThrow();
  });
});

describe('SaQuestionAnswer.vue', () => {
  let writeTextMock;

  beforeEach(() => {
    clearQuestionAnswerCache();
    writeTextMock = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: writeTextMock }
    });
  });

  afterEach(() => {
    clearQuestionAnswerCache();
    vi.restoreAllMocks();
  });

  it('renders KPIs, map controls & legend, ranked table, caveats, SQL copy, share link, and related questions', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: true,
      json: async () => MOCK_ANSWER
    }));

    const pushMock = vi.fn().mockResolvedValue(undefined);
    const wrapper = mount(SaQuestionAnswer, {
      props: { id: 'suburban-speed-traps-vs-actual-crime' },
      global: {
        mocks: {
          $route: { params: { id: 'suburban-speed-traps-vs-actual-crime' } },
          $router: { push: pushMock }
        }
      }
    });

    await flushPromises();

    // Editorial header
    expect(wrapper.find('.sa-q-headline').text()).toBe(MOCK_ANSWER.headline);
    expect(wrapper.find('.sa-q-summary').text()).toContain('2025 TCOLE');

    // KPIs
    const kpiCards = wrapper.findAll('.sa-q-kpi-card');
    expect(kpiCards).toHaveLength(3);
    expect(kpiCards[0].text()).toContain('2.69');
    expect(kpiCards[0].text()).toContain('Castle Hills PD');

    // Layer toggles (>1 layer) & legend
    const layerBtns = wrapper.findAll('.sa-q-layer-toggle');
    expect(layerBtns).toHaveLength(2);
    expect(wrapper.findAll('.sa-q-legend-item')).toHaveLength(4);

    // Toggling off the first layer hides its 3 legend items
    await layerBtns[0].trigger('click');
    expect(layerBtns[0].attributes('aria-pressed')).toBe('false');
    expect(wrapper.findAll('.sa-q-legend-item')).toHaveLength(1);

    // Ranked table
    const headers = wrapper.findAll('.sa-q-table thead th');
    expect(headers.map(h => h.text())).toEqual(['Municipality', 'Stops / Resident', 'Stops / Crime']);
    expect(headers[1].classes()).toContain('is-right');
    const bodyRows = wrapper.findAll('.sa-q-table tbody tr');
    expect(bodyRows).toHaveLength(3);
    expect(bodyRows[0].text()).toContain('Castle Hills');
    expect(bodyRows[0].text()).toContain('31.4');

    // Caveats & clickable source datasets
    expect(wrapper.find('.sa-q-caveats').text()).toContain('calendar year 2025');
    const dsPills = wrapper.findAll('.sa-q-ds-pill');
    expect(dsPills).toHaveLength(4);
    expect(dsPills[0].attributes('href')).toBe('#/public-safety/tcole-bexar-traffic-stops/collection.json');

    // Collapsible DuckDB SQL & Copy SQL button
    const sqlDetails = wrapper.find('.sa-q-sql-details');
    expect(sqlDetails.exists()).toBe(true);
    expect(wrapper.find('.sa-q-sql-pre').text()).toContain('read_parquet');
    await wrapper.find('.sa-q-sql-copy').trigger('click');
    await flushPromises();
    expect(writeTextMock).toHaveBeenCalledWith(MOCK_ANSWER.sql);
    expect(wrapper.find('.sa-q-sql-copy').text()).toContain('Copied');

    // Share map link button copies the clean custom URL /questions/<slug>/
    const shareBtn = wrapper.find('.sa-q-topbar-actions .sa-q-btn-primary');
    await shareBtn.trigger('click');
    await flushPromises();
    expect(writeTextMock).toHaveBeenCalledWith(
      'https://210maps.com/questions/suburban-speed-traps-vs-actual-crime/'
    );
    expect(shareBtn.text()).toContain('Copied');

    // Related questions (3 other policing-safety questions)
    const relatedCards = wrapper.findAll('.sa-q-related-card');
    expect(relatedCards).toHaveLength(3);
    for (const card of relatedCards) {
      expect(card.attributes('href')).not.toContain('suburban-speed-traps-vs-actual-crime');
    }

    wrapper.unmount();
  });

  it('renders a graceful 404 fallback with prompt copy and retry when answer JSON is missing', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: false,
      status: 404
    }));

    const wrapper = mount(SaQuestionAnswer, {
      props: { id: 'project-marvel-footprint' },
      global: {
        mocks: {
          $route: { params: { id: 'project-marvel-footprint' } }
        }
      }
    });

    await flushPromises();

    expect(wrapper.find('.sa-q-error').exists()).toBe(true);
    expect(wrapper.find('.sa-q-error-title').text()).toBe('Inside the Project Marvel footprint');
    expect(wrapper.find('.sa-q-error-actions').text()).toContain('Retry');
    expect(wrapper.find('.sa-q-error-actions').text()).toContain('Copy agent prompt');

    wrapper.unmount();
  });

  it('renders the 50-question explorer when mounted on /questions without an id', async () => {
    const wrapper = mount(SaQuestionAnswer, {
      global: {
        mocks: {
          $route: { params: {} }
        }
      }
    });

    await flushPromises();

    expect(wrapper.findAll('.sa-q-index-card')).toHaveLength(50);

    await wrapper.find('#sa-q-index-search').setValue('Edwards Aquifer');
    const filtered = wrapper.findAll('.sa-q-index-card');
    expect(filtered.length).toBeGreaterThanOrEqual(1);
    expect(filtered.length).toBeLessThan(10);

    await wrapper.find('.sa-q-search-clear').trigger('click');
    expect(wrapper.findAll('.sa-q-index-card')).toHaveLength(50);

    const waterTab = wrapper
      .findAll('.sa-q-theme-tab')
      .find(t => t.text().includes('Water, Flood & Heat'));
    await waterTab.trigger('click');
    expect(wrapper.findAll('.sa-q-index-card')).toHaveLength(8);

    wrapper.unmount();
  });
});

describe('public/answers/*.json integrity', () => {
  it('ships valid precomputed answer & MapLibre GeoJSON specs for all 50 questions', () => {
    const rootDir = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
    const answersDir = resolve(rootDir, 'public/answers');
    const allQuestions = [...FEATURED_AGENT_QUESTIONS, ...REMAINING_AGENT_QUESTIONS];
    const files = readdirSync(answersDir).filter(f => f.endsWith('.json')).sort();

    expect(files).toHaveLength(50);
    expect(Object.keys(SA_ANSWER_TEASERS)).toHaveLength(50);

    for (const q of allQuestions) {
      const raw = readFileSync(resolve(answersDir, `${q.id}.json`), 'utf8');
      expect(raw).not.toMatch(/github\.com|Isaac\s+Corley|isaac\.a\.corley@gmail\.com|isaac\.earth|\/Users\/isaaccorley|\bMKTVALUE\b/i);
      const data = JSON.parse(raw);

      expect(data.id).toBe(q.id);
      expect(data.shortAnswer).toBeTruthy();
      expect(data.headline).toBeTruthy();
      expect(getAnswerTeaser(q.id)).toBe(data.shortAnswer.trim());
      expect(getAnswerHeadline(q.id)).toBe(data.headline.trim());
      expect(Array.isArray(data.kpis) && data.kpis.length).toBeGreaterThanOrEqual(2);
      expect(Array.isArray(data.table?.columns) && data.table.columns.length).toBeGreaterThanOrEqual(2);
      expect(Array.isArray(data.table?.rows) && data.table.rows.length).toBeGreaterThanOrEqual(1);
      expect(data.sql).toBeTruthy();
      expect(Array.isArray(data.map?.bbox) && data.map.bbox).toHaveLength(4);
      expect(normalizeBbox(data.map.bbox)[0][0]).toBe(data.map.bbox[0]);
      expect(Array.isArray(data.map?.layers) && data.map.layers.length).toBeGreaterThanOrEqual(1);

      for (let i = 0; i < data.map.layers.length; i += 1) {
        const layer = data.map.layers[i];
        expect(Array.isArray(layer.geojson?.features) && layer.geojson.features.length).toBeGreaterThan(0);
        const spec = buildMapLibreLayerSpecs(layer, i);
        expect(spec.layers.length).toBeGreaterThanOrEqual(1);
      }
      expect(buildQuestionMapLayers(data.map.layers)).toHaveLength(data.map.layers.length);
    }
  });
});

describe('question-map-entry.js standalone hydrator', () => {
  let writeTextMock;

  beforeEach(() => {
    clearQuestionAnswerCache();
    writeTextMock = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: writeTextMock }
    });
  });

  afterEach(() => {
    clearQuestionAnswerCache();
    document.body.innerHTML = '';
    vi.restoreAllMocks();
  });

  it('hydrates #sa-q-map-root with MapLibre layers, interactive layer checkboxes, legend, click inspector/popup, and copy buttons', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: true,
      json: async () => MOCK_ANSWER
    }));

    document.body.innerHTML = `
      <button type="button" class="copy-btn" data-copy-text="https://210maps.com/questions/suburban-speed-traps-vs-actual-crime/" data-copy-label="Share map link">Share map link</button>
      <button type="button" class="copy-btn" data-copy-text="SELECT 1;" data-copy-label="Copy SQL">Copy SQL</button>
      <div id="sa-q-map-root" data-question-id="suburban-speed-traps-vs-actual-crime" data-base-url="/"></div>
    `;

    const sources = new Map();
    const layers = new Map();
    const visibilityState = new Map();
    const handlers = new Map();
    const fitBoundsMock = vi.fn();
    const popupRemoveMock = vi.fn();
    const popupSetHtmlMock = vi.fn();
    const canvasStyle = { cursor: '' };

    class MockPopup {
      setLngLat() { return this; }
      setHTML(html) { popupSetHtmlMock(html); return this; }
      addTo() { return this; }
      remove() { popupRemoveMock(); }
    }

    class MockMap {
      addControl() {}
      isStyleLoaded() { return true; }
      once(ev, cb) { if (ev === 'load') cb(); }
      getSource(id) { return sources.get(id); }
      addSource(id, src) { sources.set(id, src); }
      getLayer(id) { return layers.get(id); }
      addLayer(lyr) { layers.set(lyr.id, lyr); visibilityState.set(lyr.id, 'visible'); }
      setLayoutProperty(id, prop, val) { if (prop === 'visibility') visibilityState.set(id, val); }
      getLayoutProperty(id, prop) { return prop === 'visibility' ? visibilityState.get(id) : undefined; }
      fitBounds(...args) { fitBoundsMock(...args); }
      getCanvas() { return { style: canvasStyle }; }
      on(ev, a, b) {
        const key = typeof a === 'string' ? `${ev}:${a}` : ev;
        handlers.set(key, typeof a === 'string' ? b : a);
      }
      queryRenderedFeatures() {
        return [{
          layer: { id: 'sa-q-lyr-municipalities' },
          properties: { city: 'Castle Hills', stops_per_resident: 2.69, stops_per_crime: 31.4 }
        }];
      }
    }

    const mockMl = {
      Map: MockMap,
      Popup: MockPopup,
      NavigationControl: class {},
      AttributionControl: class {}
    };

    const result = await initQuestionMapPage(document, { maplibregl: mockMl });
    expect(result?.answer?.id).toBe(MOCK_ANSWER.id);
    expect(sources.size).toBe(2);
    expect(layers.size).toBe(3); // fill + outline + circle
    expect(fitBoundsMock).toHaveBeenCalledWith(
      [[-98.72, 29.25], [-98.25, 29.65]],
      { padding: 36, maxZoom: 14, duration: 0 }
    );

    // Layer checkboxes & floating legend
    const checkboxes = document.querySelectorAll('.sa-q-layer-toggle input[type="checkbox"]');
    expect(checkboxes).toHaveLength(2);
    expect(document.querySelectorAll('.sa-q-legend-item')).toHaveLength(4);

    // Unchecking layer 1 hides both fill + outline layers and updates legend
    checkboxes[0].checked = false;
    checkboxes[0].dispatchEvent(new Event('change'));
    expect(checkboxes[0].closest('.sa-q-layer-toggle').classList.contains('is-off')).toBe(true);
    expect(visibilityState.get('sa-q-lyr-municipalities')).toBe('none');
    expect(visibilityState.get('sa-q-lyr-municipalities-outline')).toBe('none');
    expect(document.querySelectorAll('.sa-q-legend-item')).toHaveLength(1);

    // Re-enable layer 1 and simulate hover + click
    checkboxes[0].checked = true;
    checkboxes[0].dispatchEvent(new Event('change'));
    handlers.get('mouseenter:sa-q-lyr-municipalities')();
    expect(canvasStyle.cursor).toBe('pointer');
    handlers.get('mouseleave:sa-q-lyr-municipalities')();
    expect(canvasStyle.cursor).toBe('');

    handlers.get('click')({ point: [100, 100], lngLat: { lng: -98.52, lat: 29.52 } });
    const inspector = document.querySelector('.sa-q-inspector');
    expect(inspector.hidden).toBe(false);
    expect(inspector.textContent).toContain('Castle Hills');
    expect(inspector.textContent).toContain('2.69');
    expect(popupSetHtmlMock).toHaveBeenCalledTimes(1);

    // Close inspector also removes popup
    inspector.querySelector('.sa-q-inspector-close').click();
    expect(inspector.hidden).toBe(true);
    expect(popupRemoveMock).toHaveBeenCalledTimes(1);

    // Copy buttons (Share map link & Copy SQL)
    wireCopyButtons(document);
    const [shareBtn, sqlBtn] = document.querySelectorAll('.copy-btn');
    shareBtn.click();
    await flushPromises();
    expect(writeTextMock).toHaveBeenCalledWith('https://210maps.com/questions/suburban-speed-traps-vs-actual-crime/');
    expect(shareBtn.textContent).toBe('Copied');

    sqlBtn.click();
    await flushPromises();
    expect(writeTextMock).toHaveBeenCalledWith('SELECT 1;');
    expect(sqlBtn.textContent).toBe('Copied');
  });

  it('shows a graceful error notice when answer fetch fails in hydrateQuestionMap', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 404 }));
    document.body.innerHTML = '<div id="sa-q-map-root" data-question-id="missing-slug" data-base-url="/"></div>';
    const root = document.getElementById('sa-q-map-root');
    const result = await hydrateQuestionMap(root);
    expect(result).toBeNull();
    expect(root.querySelector('.sa-q-map-notice')?.textContent).toContain('404');
  });
});
