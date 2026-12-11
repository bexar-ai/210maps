import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { flushPromises, mount } from '@vue/test-utils';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import SaAgentQuestions from '../../src/components/SaAgentQuestions.vue';
import {
  DATASET_SUBCATALOGS,
  FEATURED_AGENT_QUESTIONS,
  QUESTION_THEMES,
  TOTAL_AGENT_QUESTIONS,
  datasetBrowserHref,
  datasetBrowserPath,
  filterAgentQuestions,
  loadAllAgentQuestions,
  questionBrowserHref,
  questionBrowserPath,
  questionPageHref,
  questionShareUrl
} from '../../src/data/saAgentQuestions';
import { REMAINING_AGENT_QUESTIONS } from '../../src/data/saAgentQuestionsAll';
import { SA_ANSWER_TEASERS } from '../../src/data/saAnswerTeasers';

const INDEX_FALLBACK = JSON.parse(
  readFileSync(resolve(process.cwd(), 'scripts/index-fallback.json'), 'utf8')
);
const COLLECTIONS_BY_ID = new Map(INDEX_FALLBACK.collections.map(c => [c.id, c]));

describe('saAgentQuestions data integrity', () => {
  it('contains 50 unique cross-dataset questions split into 10 featured + 40 lazy-loaded', async () => {
    expect(TOTAL_AGENT_QUESTIONS).toBe(50);
    expect(FEATURED_AGENT_QUESTIONS).toHaveLength(10);
    expect(REMAINING_AGENT_QUESTIONS).toHaveLength(40);

    const all = await loadAllAgentQuestions();
    expect(all).toHaveLength(50);

    const ids = new Set(all.map(q => q.id));
    expect(ids.size).toBe(50);

    const featuredIds = new Set(FEATURED_AGENT_QUESTIONS.map(q => q.id));
    for (const q of REMAINING_AGENT_QUESTIONS) {
      expect(featuredIds.has(q.id)).toBe(false);
      expect(q.featured).toBe(false);
    }
    for (const q of FEATURED_AGENT_QUESTIONS) {
      expect(q.featured).toBe(true);
    }
  });

  it('references only datasets that exist in scripts/index-fallback.json with accurate subcatalog routes', async () => {
    const all = await loadAllAgentQuestions();

    for (const q of all) {
      expect(q.hook.trim().length).toBeGreaterThan(5);
      expect(q.question.trim().length).toBeGreaterThan(20);
      expect(q.why.trim().length).toBeGreaterThan(15);
      expect(q.agentPrompt).toContain('https://210maps.com/llms.txt');
      expect(q.datasets.length).toBeGreaterThanOrEqual(2);
      expect(q.datasets.length).toBe(q.datasetLabels.length);
      expect(questionBrowserPath(q.id)).toBe(`/questions/${q.id}`);
      expect(questionBrowserHref(q.id)).toBe(`#/questions/${q.id}`);
      expect(questionPageHref(q.id)).toBe(`/questions/${q.id}/`);
      expect(questionShareUrl(q.id)).toBe(`https://210maps.com/questions/${q.id}/`);

      for (const dsId of q.datasets) {
        const col = COLLECTIONS_BY_ID.get(dsId);
        expect(col, `Missing dataset "${dsId}" referenced by question "${q.id}"`).toBeDefined();
        expect(DATASET_SUBCATALOGS[dsId]).toBe(col.subcatalog);
        expect(datasetBrowserPath(dsId)).toBe(`/${col.subcatalog}/${dsId}/collection.json`);
        expect(datasetBrowserHref(dsId)).toBe(`#/${col.subcatalog}/${dsId}/collection.json`);
      }
    }
    expect(questionPageHref('')).toBe('/questions/');
    expect(questionPageHref('project-marvel-footprint', '/browser/')).toBe('/browser/questions/project-marvel-footprint/');
    expect(questionShareUrl('')).toBe('https://210maps.com/questions/');
  });

  it('matches theme metadata counts and contains no github.com or personal attribution strings', async () => {
    const all = await loadAllAgentQuestions();
    const themeSum = QUESTION_THEMES.reduce((sum, t) => sum + t.count, 0);
    expect(themeSum).toBe(50);

    for (const theme of QUESTION_THEMES) {
      const actual = all.filter(q => q.theme === theme.id).length;
      expect(actual).toBe(theme.count);
      expect(actual).toBeGreaterThan(0);
    }

    const serialized = JSON.stringify(all);
    expect(serialized).not.toMatch(/github\.com/i);
    expect(serialized).not.toMatch(/isaac\s+corley/i);
    expect(serialized).not.toMatch(/isaac\.earth/i);
  });

  it('filters questions by theme and multi-token search queries', async () => {
    const all = await loadAllAgentQuestions();

    expect(filterAgentQuestions(all, { theme: 'all' })).toHaveLength(50);
    expect(filterAgentQuestions(all, { theme: 'featured' })).toHaveLength(10);
    expect(filterAgentQuestions(all, { theme: 'policing-safety' })).toHaveLength(7);

    const redlining = filterAgentQuestions(all, { query: '1935 redlining' });
    expect(redlining.some(q => q.id === '1935-redlining-ghost-map-today')).toBe(true);

    const byDataset = filterAgentQuestions(all, { query: 'bexar-municipal-crime-rates-2025' });
    expect(byDataset.map(q => q.id)).toContain('suburban-speed-traps-vs-actual-crime');

    expect(filterAgentQuestions(all, { query: 'nonexistent-xyz-term-999' })).toHaveLength(0);
  });
});

describe('SaAgentQuestions.vue (compact horizontal gallery + 50-question drawer)', () => {
  let writeTextMock;

  beforeEach(() => {
    writeTextMock = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: writeTextMock }
    });
  });

  afterEach(() => {
    delete SA_ANSWER_TEASERS['project-marvel-footprint'];
    vi.restoreAllMocks();
    document.body.style.overflow = '';
  });

  it('renders all 10 featured showstoppers in a single compact horizontal rail with scroll controls and no homepage theme tabs', async () => {
    const wrapper = mount(SaAgentQuestions);

    // Compact header with no homepage theme filter pills
    expect(wrapper.find('#sa-ask-heading').text()).toBe('50 San Antonio questions, mapped');
    expect(wrapper.find('.sa-ask-themes').exists()).toBe(false);
    expect(wrapper.find('[role="dialog"]').exists()).toBe(false);

    // All 10 featured questions in the horizontal gallery rail, without tall dataset pill lists
    const cards = wrapper.findAll('.sa-ask-rail .sa-ask-card');
    expect(cards).toHaveLength(10);
    expect(cards[0].attributes('data-question-id')).toBe(FEATURED_AGENT_QUESTIONS[0].id);
    expect(cards[0].findAll('.sa-ask-ds-pill')).toHaveLength(0);

    // Scroll buttons call scrollBy on the rail
    const railEl = wrapper.find('.sa-ask-rail').element;
    const scrollByMock = vi.fn();
    railEl.scrollBy = scrollByMock;

    const scrollBtns = wrapper.findAll('.sa-ask-scroll-btn');
    expect(scrollBtns).toHaveLength(2);
    await scrollBtns[1].trigger('click');
    expect(scrollByMock).toHaveBeenCalledWith({ left: 312, behavior: 'smooth' });
    await scrollBtns[0].trigger('click');
    expect(scrollByMock).toHaveBeenCalledWith({ left: -312, behavior: 'smooth' });

    wrapper.unmount();
  });

  it('renders verified shortAnswer teaser when present and links primary View map directly to /questions/<slug>/', async () => {
    SA_ANSWER_TEASERS['project-marvel-footprint'] =
      '$1.4B in 2026 appraised value and 118 Sanborn footprints sit inside the Hemisfair and Midtown TIRZ.';

    const pushMock = vi.fn().mockResolvedValue(undefined);
    const wrapper = mount(SaAgentQuestions, {
      global: {
        mocks: {
          $router: { push: pushMock }
        }
      }
    });

    const firstCard = wrapper.find('.sa-ask-rail .sa-ask-card');
    expect(firstCard.find('.sa-ask-teaser').text()).toContain('$1.4B in 2026 appraised value');

    const hookLink = firstCard.find('.sa-ask-hook-link');
    expect(hookLink.attributes('href')).toBe('/questions/project-marvel-footprint/');

    const mapLink = firstCard.find('.sa-ask-map-link');
    expect(mapLink.text()).toContain('View map');
    expect(mapLink.attributes('href')).toBe('/questions/project-marvel-footprint/');

    await mapLink.trigger('click');
    expect(pushMock).not.toHaveBeenCalled();
    expect(wrapper.emitted('open-question')).toEqual([['project-marvel-footprint']]);

    wrapper.unmount();
  });

  it('copies the self-contained agent prompt to clipboard from secondary Copy prompt button', async () => {
    const wrapper = mount(SaAgentQuestions);
    const firstBtn = wrapper.find('.sa-ask-card .sa-ask-copy-btn');
    expect(firstBtn.text()).toContain('Copy prompt');

    await firstBtn.trigger('click');
    await flushPromises();

    expect(writeTextMock).toHaveBeenCalledTimes(1);
    expect(writeTextMock).toHaveBeenCalledWith(FEATURED_AGENT_QUESTIONS[0].agentPrompt);
    expect(firstBtn.text()).toContain('Copied');

    wrapper.unmount();
  });

  it('opens the 50-question drawer with live search, 7 theme tabs, dataset pills, and Explore answer & map links', async () => {
    const mockEntry = {
      id: 'txgio-bexar-parcels',
      groupId: 'zoning-land-use',
      link: { href: 'https://data.source.coop/isaaccorley/210maps/zoning-land-use/txgio-bexar-parcels/collection.json' }
    };
    const pushMock = vi.fn().mockResolvedValue(undefined);
    const wrapper = mount(SaAgentQuestions, {
      props: { entries: [mockEntry] },
      global: {
        mocks: {
          $router: { push: pushMock }
        }
      }
    });

    await wrapper.find('.sa-ask-browse-btn').trigger('click');
    await flushPromises();

    expect(wrapper.find('[role="dialog"]').exists()).toBe(true);
    expect(wrapper.findAll('.sa-ask-drawer-item')).toHaveLength(50);

    // Drawer contains dataset pills and emits open-dataset
    const pill = wrapper
      .findAll('.sa-ask-drawer .sa-ask-ds-pill')
      .find(a => a.attributes('href')?.includes('txgio-bexar-parcels'));
    expect(pill).toBeDefined();
    expect(pill.attributes('href')).toBe('#/zoning-land-use/txgio-bexar-parcels/collection.json');
    await pill.trigger('click');
    expect(wrapper.emitted('open-dataset')).toHaveLength(1);
    expect(wrapper.emitted('open-dataset')[0][0]).toEqual(mockEntry);
    expect(wrapper.find('[role="dialog"]').exists()).toBe(false);

    // Reopen drawer to test search, theme filter, and Escape
    await wrapper.find('.sa-ask-browse-btn').trigger('click');
    await flushPromises();

    const searchInput = wrapper.find('#sa-ask-drawer-search');
    await searchInput.setValue('Edwards Aquifer');
    const filtered = wrapper.findAll('.sa-ask-drawer-item');
    expect(filtered.length).toBeGreaterThanOrEqual(1);
    expect(filtered.length).toBeLessThan(10);
    expect(filtered.some(li => li.attributes('data-drawer-question-id') === 'edwards-aquifer-sprawl-vs-karst')).toBe(true);

    // Clear search and test theme filter inside drawer
    await wrapper.find('.sa-ask-search-clear').trigger('click');
    expect(wrapper.findAll('.sa-ask-drawer-item')).toHaveLength(50);

    const drawerWaterTab = wrapper
      .findAll('.sa-ask-drawer-themes [role="tab"]')
      .find(t => t.text().includes('Water, Flood & Heat'));
    await drawerWaterTab.trigger('click');
    expect(wrapper.findAll('.sa-ask-drawer-item')).toHaveLength(8);

    // Explore answer & map link points to real custom URL /questions/<slug>/ and closes drawer
    const allQuestionsLink = wrapper.find('.sa-ask-drawer-meta a');
    expect(allQuestionsLink.attributes('href')).toBe('/questions/');
    const exploreLink = wrapper.find('.sa-ask-drawer-item .sa-ask-explore-btn');
    expect(exploreLink.text()).toContain('Explore answer & map');
    expect(exploreLink.attributes('href')).toMatch(/^\/questions\/[a-z0-9-]+\/$/);
    await exploreLink.trigger('click');
    expect(pushMock).not.toHaveBeenCalled();
    expect(wrapper.find('[role="dialog"]').exists()).toBe(false);

    // Reopen and close via Escape and close button
    await wrapper.find('.sa-ask-browse-btn').trigger('click');
    await flushPromises();
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    await flushPromises();
    expect(wrapper.find('[role="dialog"]').exists()).toBe(false);

    await wrapper.find('.sa-ask-browse-btn').trigger('click');
    await flushPromises();
    await wrapper.find('.sa-ask-close-btn').trigger('click');
    expect(wrapper.find('[role="dialog"]').exists()).toBe(false);

    wrapper.unmount();
  });
});
