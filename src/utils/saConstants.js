// Zero-dependency constants & Bexar County bounds shared across entry shell,
// share URL parsing, geocoder, and 3D neighborhood engine (keeps proj4 out of entry bundle).

export const SHARE_QUERY_KEYS = new Set(['at', 'place', 'label', 'lens']);
export const DEFAULT_LENS = 'neighborhood';
export const VALID_LENSES = new Set(['neighborhood', 'flood', 'activity']);

export function isInBexar(lon, lat) {
  return (
    Number.isFinite(lon) &&
    Number.isFinite(lat) &&
    lon >= -98.85 &&
    lon <= -98.08 &&
    lat >= 29.08 &&
    lat <= 29.80
  );
}
