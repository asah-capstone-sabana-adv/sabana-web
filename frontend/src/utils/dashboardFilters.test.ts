import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addDaysIso,
  daysBetweenInclusive,
  formatPersen,
  formatRupiahRingkas,
  formatSumbuRupiah,
  formatTanggalPendek,
  jakartaToday,
  presetRange,
  suggestRangeWithData,
} from './dashboardFilters';

test('jakartaToday memakai zona WIB', () => {
  // 2026-12-05 18:30 UTC = 2026-12-06 01:30 WIB
  assert.equal(jakartaToday(new Date('2026-12-05T18:30:00Z')), '2026-12-06');
});

test('presetRange menghasilkan rentang inklusif', () => {
  assert.deepEqual(presetRange('7h', '2026-12-06'), { start: '2026-11-30', end: '2026-12-06' });
  assert.deepEqual(presetRange('30h', '2026-12-06'), { start: '2026-11-07', end: '2026-12-06' });
  assert.deepEqual(presetRange('bulan_ini', '2026-12-06'), { start: '2026-12-01', end: '2026-12-06' });
  assert.equal(daysBetweenInclusive(...(Object.values(presetRange('12b', '2026-12-06')) as [string, string])), 365);
  assert.equal(addDaysIso('2024-02-28', 1), '2024-02-29');
});

test('suggestRangeWithData hanya muncul bila rentang di luar data', () => {
  assert.equal(suggestRangeWithData({ start: '2026-11-07', end: '2026-12-06' }, '2026-11-12'), null);
  assert.deepEqual(suggestRangeWithData({ start: '2026-11-30', end: '2026-12-06' }, '2026-11-12'), {
    start: '2026-11-06',
    end: '2026-11-12',
  });
  assert.equal(suggestRangeWithData({ start: '2026-11-30', end: '2026-12-06' }, null), null);
});

test('format angka Indonesia', () => {
  assert.equal(formatRupiahRingkas(3879500), 'Rp3,88 jt');
  assert.equal(formatRupiahRingkas(115972500), 'Rp116,0 jt');
  assert.equal(formatRupiahRingkas(-41000), '-Rp41 rb');
  assert.equal(formatPersen(37.14), '37,1%');
  assert.equal(formatPersen(null), '–');
  assert.equal(formatTanggalPendek('2026-10-05'), '5 Okt');
  assert.equal(formatTanggalPendek('2026-10'), 'Okt 26');
  assert.equal(formatSumbuRupiah(260000), '260rb');
  assert.equal(formatSumbuRupiah(1250000), '1,3jt');
  assert.equal(formatSumbuRupiah(2000000), '2jt');
});
