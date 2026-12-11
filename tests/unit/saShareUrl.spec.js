import { describe, expect, it, vi } from 'vitest';
import {
  DEFAULT_LENS,
  SHARE_QUERY_KEYS,
  buildLocationRouteQuery,
  buildShareUrl,
  formatCoord,
  normalizeLens,
  parseAtParam,
  parseLocationQuery,
  parseSearchLocationQuery,
  resolvePlaceFromText,
  sameQueryObject
} from '../../src/utils/saShareUrl';

describe('shareable address URL helpers', () => {
  it('formats coordinates cleanly to 4-5 decimals without trailing 5th zero', () => {
    expect(formatCoord(29.426)).toBe('29.4260');
    expect(formatCoord(-98.4861)).toBe('-98.4861');
    expect(formatCoord(29.42603)).toBe('29.42603');
    expect(formatCoord(Number.NaN)).toBe('');
  });

  it('normalizes lenses and parses valid Bexar coordinates', () => {
    expect(normalizeLens('flood')).toBe('flood');
    expect(normalizeLens('ACTIVITY')).toBe('activity');
    expect(normalizeLens('unknown')).toBe(DEFAULT_LENS);
    expect(normalizeLens(null)).toBe(DEFAULT_LENS);

    expect(parseAtParam('29.4260,-98.4861')).toEqual({ lat: 29.426, lon: -98.4861 });
    expect(parseAtParam('30.2672,-97.7431')).toBeNull(); // Austin (outside Bexar)
    expect(parseAtParam('bad')).toBeNull();
    expect(parseAtParam('29.4260')).toBeNull();
  });

  it('parses at+place, legacy at+label, optional lens, and bare ?place= queries', () => {
    expect(parseLocationQuery({
      at: '29.4260,-98.4861',
      place: '300 Alamo Plaza',
      lens: 'flood'
    })).toEqual({
      kind: 'coords',
      lat: 29.426,
      lon: -98.4861,
      label: '300 Alamo Plaza',
      lens: 'flood'
    });

    expect(parseLocationQuery({
      at: '29.4139,-98.4919',
      label: 'King William'
    })).toEqual({
      kind: 'coords',
      lat: 29.4139,
      lon: -98.4919,
      label: 'King William',
      lens: 'neighborhood'
    });

    expect(parseLocationQuery({ at: '29.4260,-98.4861' })).toEqual({
      kind: 'coords',
      lat: 29.426,
      lon: -98.4861,
      label: '29.4260° N, 98.4861° W',
      lens: 'neighborhood'
    });

    expect(parseLocationQuery({ place: '300 Alamo Plaza', lens: 'flood' })).toEqual({
      kind: 'place',
      query: '300 Alamo Plaza',
      lens: 'flood'
    });

    expect(parseLocationQuery({})).toBeNull();
  });

  it('parses window.location.search fallback queries', () => {
    expect(parseSearchLocationQuery('?place=300+Alamo+Plaza&lens=activity')).toEqual({
      kind: 'place',
      query: '300 Alamo Plaza',
      lens: 'activity'
    });
    expect(parseSearchLocationQuery('?at=29.4260,-98.4861&place=300+Alamo+Plaza')).toEqual({
      kind: 'coords',
      lat: 29.426,
      lon: -98.4861,
      label: '300 Alamo Plaza',
      lens: 'neighborhood'
    });
    expect(parseSearchLocationQuery('')).toBeNull();
  });

  it('builds and clears route query objects while preserving unrelated params', () => {
    const withPlace = buildLocationRouteQuery(
      { '.category': 'boundaries', label: 'Old' },
      { lat: 29.426, lon: -98.4861, label: '300 Alamo Plaza' },
      'neighborhood'
    );
    expect(withPlace).toEqual({
      '.category': 'boundaries',
      at: '29.4260,-98.4861',
      place: '300 Alamo Plaza'
    });

    const withFlood = buildLocationRouteQuery(
      withPlace,
      { lat: 29.4139, lon: -98.4919, label: 'King William' },
      'flood'
    );
    expect(withFlood).toEqual({
      '.category': 'boundaries',
      at: '29.4139,-98.4919',
      place: 'King William',
      lens: 'flood'
    });

    const cleared = buildLocationRouteQuery(withFlood, null);
    expect(cleared).toEqual({ '.category': 'boundaries' });

    expect(sameQueryObject(withPlace, { ...withPlace })).toBe(true);
    expect(sameQueryObject(withPlace, withFlood)).toBe(false);
    expect(SHARE_QUERY_KEYS.has('at')).toBe(true);
    expect(SHARE_QUERY_KEYS.has('place')).toBe(true);
    expect(SHARE_QUERY_KEYS.has('lens')).toBe(true);
  });

  it('builds canonical share URLs with readable + spaces and optional lens', () => {
    expect(
      buildShareUrl('https://210maps.com/#/', { lat: 29.426, lon: -98.4861, label: '300 Alamo Plaza, San Antonio' })
    ).toBe('https://210maps.com/#/?at=29.4260,-98.4861&place=300+Alamo+Plaza,+San+Antonio');

    expect(
      buildShareUrl('https://210maps.com/#/?old=1', { lat: 29.4139, lon: -98.4919, label: 'King William' }, 'flood')
    ).toBe('https://210maps.com/#/?at=29.4139,-98.4919&place=King+William&lens=flood');

    expect(buildShareUrl('https://210maps.com/#/', null)).toBe('https://210maps.com/#/');
  });

  it('resolves bare ?place= text via starter places, local index, and geocoder fallback', async () => {
    const starterPlaces = [
      { kind: 'address', kindLabel: 'Address', label: '300 Alamo Plaza', lon: -98.4861, lat: 29.426 }
    ];
    const geocode = vi.fn().mockResolvedValue([
      { kind: 'address', kindLabel: 'Address', label: '100 Military Plaza, San Antonio, TX', lon: -98.4951, lat: 29.4246 }
    ]);
    const loadPlaces = vi.fn().mockResolvedValue([
      { k: 'neighborhood', n: 'King William', sub: 'Historic neighborhood', c: [-98.4919, 29.4139] }
    ]);

    const fromStarter = await resolvePlaceFromText('300 alamo plaza', { starterPlaces, loadPlaces, geocode });
    expect(fromStarter).toMatchObject({ label: '300 Alamo Plaza', lat: 29.426, lon: -98.4861, source: 'url' });
    expect(geocode).not.toHaveBeenCalled();

    const fromLocal = await resolvePlaceFromText('King William', { starterPlaces, loadPlaces, geocode });
    expect(fromLocal).toMatchObject({ label: 'King William', lat: 29.4139, lon: -98.4919, source: 'url' });
    expect(geocode).not.toHaveBeenCalled();

    const fromGeocode = await resolvePlaceFromText('100 Military Plaza', { starterPlaces, loadPlaces, geocode });
    expect(geocode).toHaveBeenCalledTimes(1);
    expect(fromGeocode).toMatchObject({ label: '100 Military Plaza, San Antonio, TX', source: 'url' });
  });
});
