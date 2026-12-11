import { describe, expect, it } from 'vitest';
import {
  expandAddressVariants,
  findMatchingRowGroups,
  normalizeGazetteerQuery,
  searchSortedRows,
  utf8Compare
} from '../../src/utils/saGazetteer';

describe('saGazetteer cloud-native STAC Gazetteer helpers', () => {
  it('implements stac-gazetteer nfd-strip-marks-lower/1 normalization', () => {
    expect(normalizeGazetteerQuery('300 Álamo Plz., San Antonio, TX 78205')).toBe('300 alamo plz san antonio tx 78205');
    expect(normalizeGazetteerQuery("  100 Military   Plaza  ")).toBe('100 military plaza');
    expect(normalizeGazetteerQuery('')).toBe('');
  });

  it('expands USPS street suffixes and directionals cleanly', () => {
    expect(expandAddressVariants('300 east commerce street')).toEqual([
      '300 east commerce street',
      '300 e commerce st'
    ]);
    expect(expandAddressVariants('300 alamo plz')).toEqual([
      '300 alamo plz',
      '300 alamo plaza'
    ]);
    expect(expandAddressVariants('1000 broadway')).toEqual(['1000 broadway']);
  });

  it('binary-searches ascending row groups without scanning unrelated groups', () => {
    const rgs = [
      { index: 0, rowStart: 0, rowEnd: 4096, min: '100 alamo', max: '199 zion' },
      { index: 1, rowStart: 4096, rowEnd: 8192, min: '200 alamo', max: '299 zion' },
      { index: 2, rowStart: 8192, rowEnd: 12288, min: '300 alamo', max: '399 zion' },
      { index: 3, rowStart: 12288, rowEnd: 16384, min: '400 alamo', max: '499 zion' }
    ];
    expect(findMatchingRowGroups(rgs, '300 alamo').map(r => r.index)).toEqual([2]);
    expect(findMatchingRowGroups(rgs, '999 unknown')).toEqual([]);
  });

  it('binary-searches sorted rows within a row group and applies multi-token filtering', () => {
    const rows = [
      { name: '300 Alamo Plaza, San Antonio, TX', name_norm: '300 alamo plaza san antonio tx', level: 3, parent_name: 'San Antonio, TX' },
      { name: '300 Alamo Plz, San Antonio, TX 78205', name_norm: '300 alamo plz san antonio tx 78205', level: 3, parent_name: 'Bexar County, TX 78205' },
      { name: '301 Alamo Plaza, San Antonio, TX', name_norm: '301 alamo plaza san antonio tx', level: 3, parent_name: 'San Antonio, TX' }
    ];
    expect(searchSortedRows(rows, '300 alamo', ['300', 'alamo']).length).toBe(2);
    expect(searchSortedRows(rows, '300 alamo', ['300', 'alamo', '78205']).map(r => r.name)).toEqual([
      '300 Alamo Plz, San Antonio, TX 78205'
    ]);
  });

  it('compares strings in strict UTF-8 byte order', () => {
    expect(utf8Compare('100 military', '300 alamo')).toBeLessThan(0);
    expect(utf8Compare('alamo', 'alamo')).toBe(0);
    expect(utf8Compare('zoning', 'alamo')).toBeGreaterThan(0);
  });
});
