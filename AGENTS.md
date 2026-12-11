<!-- ops-sync:begin — synced from portolan-sdi/portolan-ops. Edit there, not here. -->
# Portolan agent norms

All agents MUST read this document before starting work, with no exceptions, ever. (Claude Code does not read `AGENTS.md` but imports this file via a one-line `CLAUDE.md`.) Most of this content is synced downstream from `portolan-ops`. Put repo-specific instructions in `AGENTS.md`, never in `CLAUDE.md`, which the sync overwrites.

## Ground rules

Agents MUST read the complete contents of [norms](https://github.com/portolan-sdi/portolan-ops/blob/main/norms) and [policies](https://github.com/portolan-sdi/portolan-ops/blob/main/policies/) before starting work, with no exceptions, ever.

The [portolan-spec](https://github.com/portolan-sdi/portolan-spec) repo is the absolute ground truth for the Portolan spec. All other tools are downstream of it.

Before documenting any command, flag, or API, verify that it exists.

Use conventional commits always.

All tickets and PRs MUST follow the [templates](https://github.com/portolan-sdi/portolan-ops/blob/main/templates/).

GitHub applies issue forms only in the web UI. With `gh issue create`, write each form field as a `### <field label>` heading, in the form's order. Include `### Priority` with one of `P0` to `P3` from the [priority rubric](https://github.com/portolan-sdi/portolan-ops/blob/main/norms/repos.md#priority). Pass the form's type label with `--label`, and pass the body with `--body-file`. The writing hook denies a body that skips its form, and issue governance flags one.

## Org-wide facts

The canonical homepage is <https://www.portolan-sdi.org/>. Canonical URLs live in [copy/urls.md](https://github.com/portolan-sdi/portolan-ops/blob/main/copy/urls.md). Do not hardcode variants.

Community discussion happens in the [Portolan Google Group](https://groups.google.com/g/portolan) and the [Portolan channel](https://cloudnativegeo.slack.com/archives/C0A1JBH9529) in Cloud-Native Geo Slack. Planning happens in [org-level GitHub projects](https://github.com/orgs/portolan-sdi/projects/1).

Files between `ops-sync` markers are synced from [portolan-ops](https://github.com/portolan-sdi/portolan-ops). They are overwritten on every sync run. To change one, edit it in portolan-ops.

One canonical home per fact. If a value like a color, URL, or policy line exists in portolan-ops, link to it rather than copying it.
<!-- ops-sync:end -->

# Repo-specific instructions

<!-- Add instructions for this repo below. The block above is overwritten by
     sync. This file is the only home for repo-specific agent rules: CLAUDE.md
     carries the import and nothing else. -->

## 210maps — San Antonio Open Data Browser

This repository is the **210maps** civic open-data browser for San Antonio & Bexar County, a
single-catalog customization of [portolan-browser](https://github.com/portolan-sdi/portolan-browser)
(ISC license). It serves one catalog:
`https://data.source.coop/isaaccorley/210maps/catalog.json` (pipeline repo:
[isaaccorley/210maps-catalog](https://github.com/isaaccorley/210maps-catalog)). Built by [Isaac Corley](https://isaac.earth).

### Where customization lives

Keep site-local changes isolated to these files so `git pull upstream main` stays clean:

| File | Owns |
| --- | --- |
| `config/config.js` | Catalog URL, title, `enforcedColorMode: "light"`, `/` pathPrefix, hash routing |
| `config/basemaps.config.js` | Earth basemaps and San Antonio / Bexar County `MAP_CONSTRAINTS` |
| `config/home.config.js` | Starter dataset IDs & example San Antonio places, catalog base URL, official source URLs, footer columns |
| `config/widgets.config.js` | Mounts `SaFooter` at upstream's `footer-start` hook |
| `src/locales/en/custom.json` | Plain civic noun overrides ("Dataset", "Topic", "Files & Downloads", "Table Preview") and `sa.*` UI strings |
| `src/theme/variables.scss` | `$sa-*` Alamo × ObsidianUI color, type, concentric radius, hairline shadow and motion tokens (single source of truth) |
| `src/theme/custom.scss` | Page width, translucent header, softened survey grid, ObsidianUI card/control/map overrides, all from `$sa-*` variables |
| `index.html` | PNG favicon/logo, Google Fonts (`Plus Jakarta Sans`, `JetBrains Mono`), meta |
| `public/logo.png`, `public/favicon.png`, `public/og-card.png`, `public/CNAME`, `public/data/sa_places.json`, `public/data/sa_downtown_voxel.json` | Custom 210maps emblem, Open Graph card, `210maps.com` CNAME, offline SA places index, and Downtown SA 3D voxel diorama |
| `src/components/SaHeader.vue` | Header bar and skip link; also sets the document title and share metadata per page |
| `src/components/SaHome.vue`, `SaVoxelHero.vue`, `SaSearchBox.vue`, `SaLocationBriefing.vue`, `SaCategoryFilter.vue`, `SaDatasetRow.vue`, `SaCodeAccess.vue`, `maps/SaFeatureInspector.vue` | Home page (Downtown SA voxel hero, unified dataset + address search, live DuckDB-WASM briefing, Popular ranking, map/table filters, collapsed dev disclosure) and MapLibre click-to-inspect feature card |
| `src/utils/saHome.js`, `saProjections.js`, `saGeocoder.js`, `saDuckdb.js`, `saFeatureFormat.js`, `saStacClean.js`, `saVoxelRenderer.js` | `index.json` hydration, Popular ranking, EPSG:2278/3857 projections, tiered geocoding, lazy DuckDB-WASM lookups, map attribute formatting, STAC sanitization, and Canvas2D isometric voxel renderer |
| `src/components/SaFooter.vue` | Quiet community attribution, last-updated date, official portal links and link columns |
| `tests/unit/saHome.spec.js` | Unit tests for hydration, search ranking, projections, geocoding helpers, location relevance and snippets |
| `scripts/verify-210maps.mjs` | Playwright smoke check of a running build (branding, search, address briefing, map constraints, console errors) |
| `scripts/generate-seo.mjs` | Build-time generator emitting `llms.txt`, `llms-full.txt`, `robots.txt`, `sitemap.xml`, and static `schema.org/Dataset` HTML pages under `dist/datasets/` |
| `.github/workflows/deploy.yml` | GitHub Pages build & publish (`SB_pathPrefix="/"`, `SB_historyMode="hash"`, `cname: 210maps.com`) |

Small upstream integration edits exist only in `src/StacBrowser.vue` (mounts `SaHeader`, hides
`.page` on root), `src/views/Catalog.vue` (mounts `SaHome` on root; no map for datasets without
geometry), `src/components/MapView.vue` (centers and drops a terracotta pin when `.lat`/`.lon` query params are present), and `src/components/maps/MapMixin.js` (spreads `MAP_CONSTRAINTS`).

### Rules

- Never hardcode hex colors inside `.vue` components; reference `$sa-*` variables in `variables.scss`.
- Never fix catalog defects (missing styles, broken thumbnails, bad metadata) in the browser UI; fix them in `210maps-catalog`.
- Never hardcode dataset counts or sizes in UI copy; read them dynamically from the catalog.
- Develop locally against a local catalog with:
  ```bash
  bunx serve /path/to/210maps-catalog/catalog --cors -l 8081
  SB_catalogUrl=http://localhost:8081/catalog.json SB_pathPrefix=/ bun run start
  ```
- Verify with `bun run lint`, `bun run test:unit`, and `bun run build`.
