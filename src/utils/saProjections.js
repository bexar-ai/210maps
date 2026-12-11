// Coordinate projection helpers for San Antonio & Bexar County spatial lookups.
//
// Projects WGS84 (lon, lat) once in JS via proj4 so in-browser DuckDB-WASM
// queries can run native-CRS bbox pruning and ST_Contains with zero PROJ grids.

import proj4 from 'proj4';
import { isInBexar } from './saConstants';

export { isInBexar };

const EPSG_2278 =
  '+proj=lcc +lat_0=27.8333333333333 +lon_0=-99 +lat_1=30.2833333333333 ' +
  '+lat_2=28.3833333333333 +x_0=600000 +y_0=4000000 +ellps=GRS80 ' +
  '+towgs84=0,0,0,0,0,0,0 +units=us-ft +no_defs +type=crs';

proj4.defs('EPSG:2278', EPSG_2278);
proj4.defs('EPSG:6588', EPSG_2278);

export function projectPoint(lon, lat) {
  const [x2278, y2278] = proj4('EPSG:4326', 'EPSG:2278', [lon, lat]);
  const [x3857, y3857] = proj4('EPSG:4326', 'EPSG:3857', [lon, lat]);
  return { lon, lat, x2278, y2278, x3857, y3857 };
}
