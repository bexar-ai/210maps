# 210maps — San Antonio Open Data Browser

Interactive map browser and cloud-native catalog interface for City of San Antonio and Bexar County open data, built on [Portolan Browser](https://github.com/portolan-sdi/portolan-browser) and [STAC Browser](https://github.com/radiantearth/stac-browser).

- **Live site:** <https://210maps.com/>
- **Built by:** [Isaac Corley](https://isaac.earth)
- **LLM & AI guide:** <https://210maps.com/llms.txt> (full catalog: <https://210maps.com/llms-full.txt>)
- **STAC catalog root:** <https://data.source.coop/isaaccorley/210maps/catalog.json>
- **Catalog pipeline:** <https://github.com/isaaccorley/210maps-catalog>

Not an official City of San Antonio website. Official city open data lives at [data.sanantonio.gov](https://data.sanantonio.gov/).

## Quick Start

```bash
bun install --frozen-lockfile
# Serve a local catalog checkout with CORS enabled:
bunx serve ../210maps-catalog/catalog --cors -l 8081 &
# Start Vite against the local catalog at /:
SB_catalogUrl=http://localhost:8081/catalog.json SB_pathPrefix=/ bun run start
```

## Checks & build

```bash
bun run lint
bun run test:unit
bun run build
```

## License

ISC (inherited from `portolan-browser` / `stac-browser`).
