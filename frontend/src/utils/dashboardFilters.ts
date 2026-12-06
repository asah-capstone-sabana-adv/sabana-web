/**
 * Logika murni filter Dasbor Pemantauan (tanpa React) supaya bisa diuji unit.
 * Semua tanggal berupa string ISO YYYY-MM-DD di zona Asia/Jakarta.
 */

export type DashboardPreset = '7h' | '30h' | 'bulan_ini' | '3b' | '12b' | 'kustom';

export const DASHBOARD_PRESETS: { id: Exclude<DashboardPreset, 'kustom'>; label: string }[] = [
  { id: '7h', label: '7 hari' },
  { id: '30h', label: '30 hari' },
  { id: 'bulan_ini', label: 'Bulan ini' },
  { id: '3b', label: '3 bulan' },
  { id: '12b', label: '12 bulan' },
];

const DAY_MS = 86_400_000;

export function jakartaToday(now: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);
}

export function addDaysIso(iso: string, n: number): string {
  return new Date(Date.parse(`${iso}T00:00:00Z`) + n * DAY_MS).toISOString().slice(0, 10);
}

export function daysBetweenInclusive(start: string, end: string): number {
  return Math.round((Date.parse(`${end}T00:00:00Z`) - Date.parse(`${start}T00:00:00Z`)) / DAY_MS) + 1;
}

/** Rentang preset yang berakhir pada `anchor` (bawaan: hari ini). */
export function presetRange(
  preset: Exclude<DashboardPreset, 'kustom'>,
  anchor: string
): { start: string; end: string } {
  switch (preset) {
    case '7h':
      return { start: addDaysIso(anchor, -6), end: anchor };
    case '30h':
      return { start: addDaysIso(anchor, -29), end: anchor };
    case 'bulan_ini':
      return { start: `${anchor.slice(0, 7)}-01`, end: anchor };
    case '3b':
      return { start: addDaysIso(anchor, -89), end: anchor };
    case '12b':
      return { start: addDaysIso(anchor, -364), end: anchor };
  }
}

/**
 * Bila rentang terpilih tidak berisi pesanan sah karena seluruhnya jatuh setelah pesanan
 * sah terakhir (mis. data sintetis berhenti November tetapi hari ini Desember), tawarkan
 * rentang dengan panjang sama yang berakhir di tanggal pesanan sah terakhir.
 */
export function suggestRangeWithData(
  range: { start: string; end: string },
  lastDataDate: string | null | undefined
): { start: string; end: string } | null {
  if (!lastDataDate || range.start <= lastDataDate) return null;
  const length = daysBetweenInclusive(range.start, range.end);
  return { start: addDaysIso(lastDataDate, -(length - 1)), end: lastDataDate };
}

/** Label sumbu Rupiah satu baris: 260rb, 1,2jt. */
export function formatSumbuRupiah(v: number): string {
  const abs = Math.abs(v);
  if (abs >= 1_000_000) return `${(v / 1_000_000).toFixed(1).replace('.', ',').replace(',0', '')}jt`;
  if (abs >= 1_000) return `${Math.round(v / 1_000)}rb`;
  return String(Math.round(v));
}

const BULAN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

export function formatTanggalPendek(iso: string, withYear = false): string {
  const [y, m, d] = iso.split('-');
  if (!m) return iso;
  if (!d) return `${BULAN[Number(m) - 1]} ${y.slice(2)}`; // periode bulanan YYYY-MM
  return `${Number(d)} ${BULAN[Number(m) - 1]}${withYear ? ` ${y}` : ''}`;
}

export function formatRupiahRingkas(v: number): string {
  const abs = Math.abs(v);
  const sign = v < 0 ? '-' : '';
  if (abs >= 1_000_000) return `${sign}Rp${(abs / 1_000_000).toFixed(abs >= 10_000_000 ? 1 : 2).replace('.', ',')} jt`;
  if (abs >= 1_000) return `${sign}Rp${Math.round(abs / 1_000)} rb`;
  return `${sign}Rp${Math.round(abs)}`;
}

export function formatPersen(v: number | null | undefined, digits = 1): string {
  if (v === null || v === undefined || Number.isNaN(v)) return '–';
  return `${v.toFixed(digits).replace('.', ',')}%`;
}
