// Pure zero-API cloud-native geocoding & local San Antonio civic place autocomplete.
//
// Tier 0: Local public/data/sa_places.json (799 neighborhoods, districts, ZIPs, parks) — <1ms.
// Tier 1: Cloud-native STAC Gazetteer v1.0.0 Parquet on Source Cooperative via hyparquet
//         HTTP Range requests (997k Bexar County addresses, streets, subdivisions & civic POIs).

import homeConfig from '../../config/home.config';
import { isInBexar } from './saConstants';
import {
  hasCachedRowGroup,
  normalizeGazetteerQuery,
  queryGazetteer,
  warmGazetteer as warmGazetteerIndex
} from './saGazetteer';
import { fold } from './saHome';

const GAZETTEER_COLLECTION_URL =
  homeConfig.gazetteerCollectionUrl
  || `${String(homeConfig.catalogBaseUrl || 'https://data.source.coop/isaaccorley/210maps').replace(/\/+$/, '')}/boundaries/bexar-gazetteer/collection.json`;

const KIND_LABELS = {
  city: 'Municipality',
  district: 'Council District',
  neighborhood: 'Neighborhood',
  subdivision: 'Subdivision',
  school: 'School',
  school_district: 'School District',
  zip: 'ZIP Code',
  historic: 'Historic District',
  park: 'City Park',
  civic: 'Civic Facility',
  street: 'Street',
  address: 'Address'
};

let placesPromise = null;

export function placeKindLabel(kind) {
  return KIND_LABELS[kind] || 'Place';
}

export function warmGazetteer() {
  return warmGazetteerIndex(GAZETTEER_COLLECTION_URL);
}

export function hasCachedAddressLookup(query) {
  return hasCachedRowGroup(GAZETTEER_COLLECTION_URL, query);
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

// Heuristic: should we prioritize street/address results from the cloud-native gazetteer?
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

export async function suggestAddresses(query, signal) {
  return queryGazetteer(query, {
    collectionUrl: GAZETTEER_COLLECTION_URL,
    limit: 5,
    signal,
    boundsCheck: isInBexar,
    kindLabelFn: placeKindLabel
  });
}

export async function geocodeAddress(query, _unusedKey = null, signal = undefined) {
  const hits = await queryGazetteer(query, {
    collectionUrl: GAZETTEER_COLLECTION_URL,
    limit: 4,
    signal,
    boundsCheck: isInBexar,
    kindLabelFn: placeKindLabel
  });
  return hits;
}

export { normalizeGazetteerQuery };
