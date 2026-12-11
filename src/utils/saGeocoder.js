// Tiered zero-API-key geocoding & local San Antonio civic place autocomplete.
//
// Tier 0: Local public/data/sa_places.json (799 neighborhoods, districts, ZIPs, parks) — <1ms.
// Tier 1: ArcGIS World Geocoder (CORS-clean, Bexar-bounded, forStorage=false).
// Tier 2: Photon (photon.komoot.io/api) fallback.

import { isInBexar } from './saConstants';
import { fold } from './saHome';

const BEXAR_EXTENT = '-98.81,29.11,-98.12,29.76';
const SA_CENTER = '-98.4936,29.4241';

const KIND_LABELS = {
  district: 'Council District',
  neighborhood: 'Neighborhood',
  school: 'School District',
  zip: 'ZIP Code',
  historic: 'Historic District',
  park: 'City Park',
  address: 'Address'
};

let placesPromise = null;

export function placeKindLabel(kind) {
  return KIND_LABELS[kind] || 'Place';
}

export function loadLocalPlaces(baseUrl = import.meta.env.BASE_URL || '/') {
  if (placesPromise) {
    return placesPromise;
  }
  const url = `${baseUrl.replace(/\/+$/, '')}/data/sa_places.json`;
  placesPromise = fetch(url)
    .then(res => (res.ok ? res.json() : []))
    .then(list => (Array.isArray(list) ? list : []))
    .catch(() => []);
  return placesPromise;
}

export function searchLocalPlaces(places, query, limit = 5) {
  if (!Array.isArray(places) || typeof query !== 'string') {
    return [];
  }
  const cleaned = fold(query).trim();
  if (cleaned.length < 2) {
    return [];
  }
  const words = cleaned.split(/\s+/).filter(Boolean);
  if (words.length === 0) {
    return [];
  }

  const scored = [];
  for (const place of places) {
    const name = fold(place.n || '');
    const sub = fold(place.sub || '');
    const kind = fold(placeKindLabel(place.k));
    const full = `${name} ${sub} ${kind}`;
    if (!words.every(w => full.includes(w))) {
      continue;
    }
    let score = 0;
    if (name === cleaned) {
      score = 100;
    }
    else if (name.startsWith(cleaned)) {
      score = 80;
    }
    else if (words.every(w => name.includes(w))) {
      score = 60;
    }
    else if (sub && words.every(w => sub.includes(w))) {
      score = 45;
    }
    else {
      score = 25;
    }
    // Slight preference for districts, neighborhoods, and ZIPs over parks on ties.
    if (place.k === 'zip' || place.k === 'district' || place.k === 'neighborhood') {
      score += 5;
    }
    scored.push({
      score,
      item: {
        kind: place.k,
        kindLabel: placeKindLabel(place.k),
        label: place.n,
        subtitle: place.sub || '',
        id: place.id || null,
        lon: place.c?.[0],
        lat: place.c?.[1],
        bbox: place.b || null,
        source: 'local'
      }
    });
  }

  return scored
    .sort((a, b) => (b.score - a.score) || a.item.label.localeCompare(b.item.label, 'en'))
    .slice(0, limit)
    .map(s => s.item);
}

// Heuristic: should we also ask the external geocoder for street addresses / POIs?
export function looksLikeAddressQuery(query) {
  if (typeof query !== 'string') {
    return false;
  }
  const q = query.trim();
  if (q.length < 4) {
    return false;
  }
  if (/^\d{1,5}\s+[a-z]/i.test(q)) {
    return true;
  }
  if (/\b782\d{2}\b/.test(q)) {
    return true;
  }
  if (/[&@]/.test(q)) {
    return true;
  }
  if (/\b(st|street|ave|avenue|blvd|boulevard|dr|drive|rd|road|plz|plaza|pkwy|parkway|hwy|highway|ln|lane|loop|way|ct|court|tr|trail)\b/i.test(q)) {
    return true;
  }
  return q.includes(' ') && q.length >= 6;
}

export function formatPhotonLabel(props = {}) {
  const street = [props.housenumber, props.street].filter(Boolean).join(' ').trim();
  const main = props.name && props.name !== street ? String(props.name).trim() : street;
  const rawParts = [main, street && main !== street ? street : '', props.city || 'San Antonio', props.postcode];
  const seen = new Set();
  const parts = [];
  for (const part of rawParts) {
    const clean = String(part || '').trim();
    if (!clean) continue;
    const key = clean.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    parts.push(clean);
  }
  return parts.join(', ');
}

function isGenericCityFallback(props, queryFolded) {
  const type = String(props?.type || '').toLowerCase();
  const osmValue = String(props?.osm_value || '').toLowerCase();
  if (type !== 'city' && osmValue !== 'city' && type !== 'county' && osmValue !== 'county') {
    return false;
  }
  const nameFolded = fold(props?.name || '').trim();
  return Boolean(nameFolded) && !queryFolded.includes(nameFolded);
}

export async function suggestAddresses(query, signal) {
  const params = new URLSearchParams({
    f: 'json',
    text: query,
    searchExtent: BEXAR_EXTENT,
    location: SA_CENTER,
    countryCode: 'USA',
    maxSuggestions: '4'
  });
  const res = await fetch(
    `https://geocode.arcgis.com/arcgis/rest/services/World/GeocodeServer/suggest?${params}`,
    { signal }
  );
  if (!res.ok) {
    throw new Error(`ArcGIS suggest HTTP ${res.status}`);
  }
  const data = await res.json();
  return (data.suggestions || [])
    .filter(s => !s.isCollection && typeof s.text === 'string')
    .map(s => ({
      kind: 'address',
      kindLabel: 'Address',
      label: s.text.replace(/, USA$/i, ''),
      subtitle: '',
      magicKey: s.magicKey,
      source: 'arcgis'
    }));
}

export async function geocodeAddress(query, magicKey = null, signal = undefined) {
  const params = new URLSearchParams({
    f: 'json',
    SingleLine: query,
    searchExtent: BEXAR_EXTENT,
    location: SA_CENTER,
    countryCode: 'USA',
    maxLocations: '4',
    outFields: 'Match_addr,Addr_type,Postal,City,Nbrhd',
    forStorage: 'false'
  });
  if (magicKey) {
    params.set('magicKey', magicKey);
  }
  try {
    const res = await fetch(
      `https://geocode.arcgis.com/arcgis/rest/services/World/GeocodeServer/findAddressCandidates?${params}`,
      { signal }
    );
    if (res.ok) {
      const data = await res.json();
      const qFolded = fold(query).trim();
      const hits = (data.candidates || [])
        .filter(c => {
          if (!c.location || !isInBexar(c.location.x, c.location.y)) {
            return false;
          }
          // Reject low-confidence locality/city centroid fallbacks when the query did not ask for that city.
          const addrType = String(c.attributes?.Addr_type || '').toLowerCase();
          if (addrType === 'locality' || addrType === 'subadmin') {
            const addrFolded = fold((c.attributes?.Match_addr || c.address || '').split(',')[0] || '').trim();
            if (addrFolded && !qFolded.includes(addrFolded)) {
              return false;
            }
          }
          return true;
        })
        .map(c => ({
          kind: 'address',
          kindLabel: 'Address',
          label: (c.attributes?.Match_addr || c.address || query).replace(/, USA$/i, ''),
          lon: c.location.x,
          lat: c.location.y,
          postal: c.attributes?.Postal || null,
          source: 'arcgis'
        }));
      if (hits.length > 0) {
        return hits;
      }
    }
  }
  catch (err) {
    if (err?.name === 'AbortError') {
      throw err;
    }
  }

  // Tier 2 fallback: Photon (CORS *, zero API key)
  const pParams = new URLSearchParams({
    q: query.toLowerCase().includes('san antonio') ? query : `${query} San Antonio TX`,
    lat: '29.4241',
    lon: '-98.4936',
    bbox: BEXAR_EXTENT,
    limit: '4'
  });
  const pRes = await fetch(`https://photon.komoot.io/api/?${pParams}`, { signal });
  if (!pRes.ok) {
    return [];
  }
  const pData = await pRes.json();
  const qFolded = fold(query).trim();
  return (pData.features || [])
    .filter(f => (
      f.geometry?.coordinates
      && isInBexar(f.geometry.coordinates[0], f.geometry.coordinates[1])
      && !isGenericCityFallback(f.properties, qFolded)
    ))
    .map(f => ({
      kind: 'address',
      kindLabel: 'Address',
      label: formatPhotonLabel(f.properties),
      lon: f.geometry.coordinates[0],
      lat: f.geometry.coordinates[1],
      postal: f.properties?.postcode || null,
      source: 'photon'
    }));
}
