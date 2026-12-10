import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertCircle,
  ArrowDownRight,
  ArrowUpRight,
  Calendar,
  CalendarRange,
  ChevronDown,
  ChevronRight,
  FileDown,
  Info,
  Minus,
  Package,
  RefreshCw,
  ShoppingBag,
  SlidersHorizontal,
  Trophy,
  Wallet,
} from 'lucide-react';
import { dashboardApi, type DashboardSummaryDTO } from '../../api';
import { formatRupiah } from '../../utils/rentalAuth';
import { saveBlobAsFile } from '../../utils/downloadFile';
import {
  DASHBOARD_PRESETS,
  type DashboardPreset,
  formatPersen,
  formatRupiahRingkas,
  formatSumbuRupiah,
  formatTanggalPendek,
  jakartaToday,
  presetRange,
  suggestRangeWithData,
} from '../../utils/dashboardFilters';

/**
 * Dasbor Pemantauan Bisnis (Fitur DS 4.1 angka ringkasan + filter, 4.2 sematan panel admin).
 * Membaca GET /dashboard/summary yang menghitung langsung dari basis data, lalu memuat ulang
 * otomatis setiap 60 detik selama halaman terlihat.
 */

type Variant = 'default' | 'cardy' | 'mountain-glass' | 'mountain-glass-dark' | 'apple-ios' | 'apple-ios-dark';

interface DsMonitoringDashboardProps {
  variant?: Variant;
  mode?: 'full' | 'overview-summary';
  onOpenDetail?: () => void;
  onOpenStockMaster?: () => void;
  afterHeroSlot?: React.ReactNode;
}

// Palet tervalidasi Sabana (Olive & Saddle) untuk permukaan terang dan gelap panel.
const COLOR_PENDAPATAN = '#666533';
const COLOR_PENGELUARAN = '#5A402D';
const AUTO_REFRESH_MS = 60_000;

const LABEL_JENIS: Record<string, string> = {
  LAUNDRY: 'Laundry',
  PERBAIKAN: 'Perbaikan',
  PEMBELIAN_ALAT: 'Pembelian alat',
  OPERASIONAL: 'Operasional toko',
  LAINNYA: 'Lainnya',
};

const LABEL_GRANULARITAS: Record<string, string> = { hari: 'per hari', pekan: 'per pekan', bulan: 'per bulan' };

function useVariantClasses(variant: Variant) {
  // Token Apple iOS mengikuti DsBusinessInsightPanel supaya kedua panel di tab Insight serasi.
  if (variant === 'apple-ios' || variant === 'apple-ios-dark') {
    const dark = variant === 'apple-ios-dark';
    return {
      isDark: dark,
      shell: dark
        ? 'rounded-[22px] mira-ambient-card border border-white/[0.08] shadow-[0_4px_16px_rgba(0,0,0,0.35)] text-[#F5F4F1]'
        : 'rounded-[22px] mira-ambient-card border border-black/[0.06] shadow-[0_2px_10px_rgba(20,20,20,0.04)] text-[#141414]',
      tile: dark
        ? 'rounded-[16px] bg-[#1C2320] border border-white/[0.08]'
        : 'rounded-[16px] bg-[#F5F4F1] border border-black/[0.05]',
      muted: dark ? 'text-[#8E9893]' : 'text-[#6E6E73]',
      primary: dark ? 'text-[#F5F4F1]' : 'text-[#141414]',
      chip: dark
        ? 'bg-[#1C2320] border border-white/[0.08] text-[#D0D7D4]'
        : 'bg-[#F5F4F1] border border-black/[0.06] text-[#4A4945] hover:bg-[#EAE8E2]',
      // Warna aksen solid Apple x Mira x Sabana.
      chipActive: dark
        ? 'bg-[#E7E1CE] text-[#2E1F14] border border-transparent'
        : 'bg-[#2E1F14] text-[#F7F5EE] border border-transparent',
      track: dark ? 'bg-white/12' : 'bg-black/8',
      tick: dark ? '#8E9893' : '#6E6E73',
      grid: dark ? 'rgba(255,255,255,0.10)' : 'rgba(20,20,20,0.08)',
      input: dark
        ? 'bg-[#1C2320] border border-white/10 text-[#F5F7F6] [color-scheme:dark]'
        : 'bg-[#FFFFFF] border border-black/10 text-[#141414]',
    };
  }
  const isMg = variant === 'mountain-glass' || variant === 'mountain-glass-dark';
  const isDark = variant === 'mountain-glass-dark';
  return {
    isDark,
    shell: isMg
      ? isDark
        ? 'rounded-[26px] bg-[#112428]/66 backdrop-blur-xl border border-[#CEE8E5]/18 shadow-[0_14px_34px_rgba(0,0,0,0.42)] text-[#EEF6F5]'
        : 'rounded-[26px] bg-[#F0F8F7]/44 backdrop-blur-xl border border-white/54 shadow-[0_12px_28px_rgba(10,30,29,0.14)] text-[#0D2423]'
      : 'rounded-[26px] bg-[#F6F4F1]/88 dark:bg-[#1A1D1A]/90 backdrop-blur-xl border border-white/75 dark:border-white/10 shadow-[0_10px_28px_rgba(20,20,20,0.08)] text-[#141414] dark:text-[#F4F2EE]',
    tile: isMg
      ? isDark
        ? 'rounded-[16px] bg-[#0B191C]/65 border border-[#CEE8E5]/14'
        : 'rounded-[16px] bg-white/46 border border-white/55'
      : 'rounded-[16px] bg-white/85 dark:bg-[#232723]/92 border border-black/6 dark:border-white/10',
    muted: isMg ? (isDark ? 'text-[#9AB7B5]' : 'text-[#294644]') : 'text-[#57534E] dark:text-[#A8A49B]',
    primary: isMg ? (isDark ? 'text-[#EEF6F5]' : 'text-[#0D2423]') : 'text-[#141414] dark:text-[#F4F2EE]',
    chip: isMg
      ? isDark
        ? 'bg-white/8 border border-[#CEE8E5]/16 text-[#CFE3E1]'
        : 'bg-white/40 border border-white/55 text-[#294644]'
      : 'bg-black/5 dark:bg-white/8 border border-black/6 dark:border-white/10 text-[#57534E] dark:text-[#C9C5BC]',
    chipActive: isDark
      ? 'bg-[#EEF6F5] text-[#0D2423] border border-transparent'
      : 'bg-[#0D2B2A] text-[#F4FAF9] border border-transparent dark:bg-[#F4F2EE] dark:text-[#111111]',
    track: isDark ? 'bg-white/10' : 'bg-black/8 dark:bg-white/10',
    tick: isDark ? '#9AB7B5' : '#6B7280',
    grid: isDark ? 'rgba(206,232,229,0.12)' : 'rgba(100,116,139,0.18)',
    input: isDark
      ? 'bg-[#0B191C]/70 border border-[#CEE8E5]/18 text-[#EEF6F5] [color-scheme:dark]'
      : 'bg-white/80 dark:bg-[#232723] border border-black/10 dark:border-white/12 text-[#141414] dark:text-[#F4F2EE] dark:[color-scheme:dark]',
  };
}

function Delta({ value, muted }: { value: number | null; muted: string }) {
  if (value === null) {
    return <span className={`text-[10.5px] ${muted}`}>belum ada pembanding</span>;
  }
  const Icon = value > 0 ? ArrowUpRight : value < 0 ? ArrowDownRight : Minus;
  const word = value > 0 ? 'naik' : value < 0 ? 'turun' : 'tetap';
  return (
    <span className={`inline-flex items-center gap-0.5 text-[10.5px] font-semibold ${muted}`}>
      <Icon className="w-3 h-3" aria-hidden="true" />
      {word} {formatPersen(Math.abs(value))}
    </span>
  );
}

export const DsMonitoringDashboard: React.FC<DsMonitoringDashboardProps> = ({
  variant = 'cardy',
  mode = 'full',
  onOpenDetail,
  onOpenStockMaster,
  afterHeroSlot,
}) => {
  const c = useVariantClasses(variant);
  const today = jakartaToday();

  const [preset, setPreset] = useState<DashboardPreset>('30h');
  const [range, setRange] = useState(() => presetRange('30h', today));
  const [categoryId, setCategoryId] = useState<number | null>(null);
  const [data, setData] = useState<DashboardSummaryDTO | null>(null);
  const [isDemo, setIsDemo] = useState(false);
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [updatedAt, setUpdatedAt] = useState<Date | null>(null);
  const [downloading, setDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState<string | null>(null);
  const requestId = useRef(0);

  // Laporan PDF rekap pendapatan dan pengeluaran untuk filter yang sedang aktif.
  const downloadPdf = useCallback(async () => {
    setDownloading(true);
    setDownloadError(null);
    try {
      const file = await dashboardApi.downloadFinancialReport({ start: range.start, end: range.end, categoryId });
      saveBlobAsFile(file.blob, file.filename);
    } catch (err) {
      setDownloadError(err instanceof Error && err.message ? err.message : 'Gagal mengunduh laporan PDF.');
    } finally {
      setDownloading(false);
    }
  }, [range.start, range.end, categoryId]);

  const load = useCallback(
    async (silent = false) => {
      const id = ++requestId.current;
      if (!silent) setLoading(true);
      setError(null);
      try {
        const res = await dashboardApi.getSummary({ start: range.start, end: range.end, categoryId });
        if (id !== requestId.current) return; // abaikan respons lama bila filter sudah berganti
        setData(res.data);
        setIsDemo(res.isDemo);
        setUpdatedAt(new Date());
      } catch (err) {
        if (id !== requestId.current) return;
        setError(err instanceof Error && err.message ? err.message : 'Gagal memuat dasbor.');
      } finally {
        if (id === requestId.current) setLoading(false);
      }
    },
    [range.start, range.end, categoryId]
  );

  useEffect(() => {
    void load();
  }, [load]);

  // Muat ulang diam-diam selama tab terlihat, supaya angka mengikuti pesanan terbaru.
  useEffect(() => {
    if (isDemo) return undefined;
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') void load(true);
    }, AUTO_REFRESH_MS);
    return () => window.clearInterval(timer);
  }, [load, isDemo]);

  const applyPreset = (p: Exclude<DashboardPreset, 'kustom'>) => {
    setPreset(p);
    setRange(presetRange(p, today));
  };

  const setCustom = (field: 'start' | 'end', value: string) => {
    if (!value) return;
    setPreset('kustom');
    setRange((prev) => {
      const next = { ...prev, [field]: value };
      // tanggal yang baru dipilih menang; ujung lain ikut digeser bila urutannya terbalik
      return next.start > next.end ? { start: value, end: value } : next;
    });
  };

  const suggestion = useMemo(
    () =>
      data && data.ringkasan.jumlah_pesanan === 0
        ? suggestRangeWithData(
            range,
            data.opsi_filter.rentang_data.pesanan_sah_akhir ?? data.opsi_filter.rentang_data.pesanan_akhir
          )
        : null,
    [data, range]
  );

  const chartRows = useMemo(
    () =>
      (data?.tren ?? []).map((t) => ({
        ...t,
        label: formatTanggalPendek(t.periode),
      })),
    [data]
  );

  const isSynthetic = isDemo || (data?.sumber_data || '').includes('sintetis');
  const r = data?.ringkasan;
  const s = data?.stok;
  const k = data?.keuangan;
  const maxTopUnit = Math.max(1, ...(data?.alat_terlaris ?? []).map((a) => a.unit_disewa));
  const maxJenis = Math.max(1, ...(k?.pengeluaran_per_jenis ?? []).map((j) => j.total));
  const isAppleVariant = variant === 'apple-ios' || variant === 'apple-ios-dark';
  const isDarkApple = variant === 'apple-ios-dark';

  const miniBars = useMemo(() => {
    const recent = chartRows.slice(-30);
    const maxRev = Math.max(1, ...recent.map((row) => row.pendapatan));
    const sorted = [...recent].map((row) => row.pendapatan).sort((a, b) => b - a);
    const hotThreshold = sorted.length >= 3 ? sorted[2] : sorted[0] ?? 1;
    let peakIdx = 0;
    let peakVal = -1;
    recent.forEach((row, idx) => {
      if (row.pendapatan > peakVal) {
        peakVal = row.pendapatan;
        peakIdx = idx;
      }
    });
    return { recent, maxRev, hotThreshold, peakIdx };
  }, [chartRows]);

  if (mode === 'overview-summary') {
    const topAlat = data?.alat_terlaris?.[0];
    return (
      <section aria-label="Ringkasan Pemantauan Bisnis" className={`${c.shell} p-4 space-y-3`}>
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <h3 className={`text-[13.5px] font-bold truncate ${c.primary}`}>
              Pemantauan Bisnis
            </h3>
            <span
              className={`inline-flex items-center px-2 py-0.5 rounded-full text-[9.5px] font-bold border shrink-0 ${
                isDemo
                  ? 'bg-[#FEF3C7] text-[#92400E] border-[#F59E0B]/30'
                  : isAppleVariant && isDarkApple
                    ? 'bg-[#34D399]/16 text-[#34D399] border-[#34D399]/30'
                    : 'bg-[#CCFBF1] text-[#115E59] border-[#14B8A6]/30'
              }`}
            >
              {isDemo ? 'Demo' : 'Live DB'}
            </span>
          </div>
          {onOpenDetail && (
            <button
              type="button"
              onClick={onOpenDetail}
              className={`text-[11.5px] font-semibold shrink-0 cursor-pointer transition-opacity hover:opacity-80 ${
                isAppleVariant
                  ? isDarkApple
                    ? 'text-[#34D399]'
                    : 'text-[#1F7A72]'
                  : c.primary
              }`}
            >
              Lihat Pemantauan &rarr;
            </button>
          )}
        </div>

        {loading && !data ? (
          <div className="grid grid-cols-3 gap-2">
            {[0, 1, 2].map((i) => (
              <div key={i} className={`${c.tile} p-2.5 h-[56px] animate-pulse`} />
            ))}
          </div>
        ) : error && !data ? (
          <div className={`${c.tile} p-3 text-[11.5px] ${c.muted}`}>
            Ringkasan pemantauan belum tersedia.
          </div>
        ) : (
          <div className="grid grid-cols-3 gap-2">
            <div className={`${c.tile} p-2.5 space-y-0.5 min-w-0`}>
              <div className={`text-[10px] font-medium truncate ${c.muted}`}>Pendapatan 30h</div>
              <div className={`text-[13.5px] font-bold tabular-nums truncate ${c.primary}`}>
                {formatRupiahRingkas(r?.pendapatan ?? 0)}
              </div>
              <div className={`text-[10px] tabular-nums truncate ${c.muted}`}>
                {r?.jumlah_pesanan ?? 0} pesanan
              </div>
            </div>
            <div className={`${c.tile} p-2.5 space-y-0.5 min-w-0`}>
              <div className={`text-[10px] font-medium truncate ${c.muted}`}>Utilisasi</div>
              <div className={`text-[13.5px] font-bold tabular-nums truncate ${c.primary}`}>
                {formatPersen(s?.utilisasi_periode_persen ?? 0)}
              </div>
              <div className={`text-[10px] tabular-nums truncate ${c.muted}`}>
                {formatPersen(s?.persen_sedang_disewa ?? 0)} disewa
              </div>
            </div>
            <div className={`${c.tile} p-2.5 space-y-0.5 min-w-0`}>
              <div className={`text-[10px] font-medium truncate ${c.muted}`}>Terlaris</div>
              <div className={`text-[12.5px] font-bold truncate ${c.primary}`}>
                {topAlat ? topAlat.nama_alat : '-'}
              </div>
              <div className={`text-[10px] tabular-nums truncate ${c.muted}`}>
                {topAlat ? `${topAlat.unit_disewa} unit` : 'Belum ada data'}
              </div>
            </div>
          </div>
        )}
      </section>
    );
  }

  const activePresetLabel = DASHBOARD_PRESETS.find((p) => p.id === preset)?.label ?? 'Kustom';
  const selectedCategoryName =
    categoryId !== null
      ? (data?.opsi_filter.kategori ?? []).find((kat) => kat.id === categoryId)?.nama ??
        data?.filter.kategori_nama ??
        'Semua kategori'
      : 'Semua kategori';

  const filterControls = (
    <>
      <div className="flex items-center gap-1" role="group" aria-label="Rentang waktu">
        {DASHBOARD_PRESETS.map((p) => (
          <button
            key={p.id}
            type="button"
            aria-pressed={preset === p.id}
            onClick={() => applyPreset(p.id)}
            className={`flex-1 min-w-0 h-8 px-1.5 rounded-full text-[11px] font-semibold tracking-[-0.01em] whitespace-nowrap flex items-center justify-center cursor-pointer transition-colors ${
              preset === p.id ? c.chipActive : c.chip
            }`}
          >
            {p.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-2.5 items-start">
        <div className="flex flex-col gap-1.5 min-w-0">
          <label htmlFor="ds-filter-start" className={`text-[11px] font-medium leading-none ${c.muted}`}>
            Dari
          </label>
          <div
            className={`relative flex items-center justify-between gap-1.5 w-full h-[38px] rounded-[12px] px-3 ${c.input} focus-within:ring-2 focus-within:ring-[#1F7A72]/35 transition-shadow`}
          >
            <span className="text-[12.5px] font-medium tabular-nums truncate">
              {formatTanggalPendek(range.start, true)}
            </span>
            <Calendar className={`w-3.5 h-3.5 shrink-0 pointer-events-none ${c.muted}`} />
            <input
              id="ds-filter-start"
              type="date"
              value={range.start}
              max={range.end}
              onChange={(e) => setCustom('start', e.target.value)}
              onClick={(e) => {
                try {
                  e.currentTarget.showPicker?.();
                } catch {
                  // Abaikan jika browser tidak mendukung showPicker
                }
              }}
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
            />
          </div>
        </div>

        <div className="flex flex-col gap-1.5 min-w-0">
          <label htmlFor="ds-filter-end" className={`text-[11px] font-medium leading-none ${c.muted}`}>
            Sampai
          </label>
          <div
            className={`relative flex items-center justify-between gap-1.5 w-full h-[38px] rounded-[12px] px-3 ${c.input} focus-within:ring-2 focus-within:ring-[#1F7A72]/35 transition-shadow`}
          >
            <span className="text-[12.5px] font-medium tabular-nums truncate">
              {formatTanggalPendek(range.end, true)}
            </span>
            <Calendar className={`w-3.5 h-3.5 shrink-0 pointer-events-none ${c.muted}`} />
            <input
              id="ds-filter-end"
              type="date"
              value={range.end}
              min={range.start}
              onChange={(e) => setCustom('end', e.target.value)}
              onClick={(e) => {
                try {
                  e.currentTarget.showPicker?.();
                } catch {
                  // Abaikan jika browser tidak mendukung showPicker
                }
              }}
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
            />
          </div>
        </div>

        <div className="col-span-2 flex flex-col gap-1.5 min-w-0">
          <label htmlFor="ds-filter-category" className={`text-[11px] font-medium leading-none ${c.muted}`}>
            Kategori alat
          </label>
          <div
            className={`relative flex items-center justify-between gap-2 w-full h-[38px] rounded-[12px] px-3 ${c.input} focus-within:ring-2 focus-within:ring-[#1F7A72]/35 transition-shadow`}
          >
            <span className="text-[12.5px] font-medium truncate">
              {selectedCategoryName}
            </span>
            <ChevronDown className={`w-4 h-4 shrink-0 pointer-events-none ${c.muted}`} />
            <select
              id="ds-filter-category"
              value={categoryId ?? ''}
              onChange={(e) => setCategoryId(e.target.value ? Number(e.target.value) : null)}
              className={`absolute inset-0 w-full h-full opacity-0 cursor-pointer ${
                c.isDark ? '[color-scheme:dark] bg-[#1C2320] text-[#F5F7F6]' : 'bg-white text-[#141414]'
              }`}
            >
              <option value="">Semua kategori</option>
              {(data?.opsi_filter.kategori ?? []).map((kat) => (
                <option key={kat.id} value={kat.id}>
                  {kat.nama}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>
    </>
  );

  return (
    <section aria-label="Dasbor Pemantauan Bisnis" className="space-y-4">
      {isAppleVariant ? (
        <>
          {/* HERO GRADIENT CARD GAYA MIRA BERANDA (Olive & Pine Soft-Melt + Inset 3 Metrik + Mini Bar Chart) */}
          <div className="rounded-[26px] pt-4 pb-3.5 px-3.5 space-y-4 text-white sabana-hero-beranda">
            {/* Baris Kontrol Atas */}
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0 flex-wrap">
                <span className="text-[12px] font-medium text-white/90">Pendapatan periode</span>
                {isDemo && (
                  <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[9.5px] font-bold bg-[#FEF3C7] text-[#92400E]">
                    Mode demo
                  </span>
                )}
                {isSynthetic && !isDemo && (
                  <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[9.5px] font-bold bg-[#FEF3C7] text-[#92400E]">
                    Sintetis
                  </span>
                )}
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  aria-expanded={isFilterOpen}
                  aria-label="Buka filter periode"
                  onClick={() => setIsFilterOpen((v) => !v)}
                  className={`inline-flex items-center gap-1 px-2.5 h-8 rounded-full text-[11px] font-semibold cursor-pointer transition-colors ${isFilterOpen
                    ? 'bg-[#E7E1CE] text-[#2E1F14]'
                    : 'bg-white/16 hover:bg-white/24 text-white'
                    }`}
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  <span>Filter</span>
                </button>
                <button
                  type="button"
                  onClick={() => void downloadPdf()}
                  disabled={downloading}
                  aria-label="Unduh laporan keuangan PDF"
                  title="Unduh laporan pendapatan dan pengeluaran (PDF)"
                  className="inline-flex items-center gap-1 px-2.5 h-8 rounded-full text-[11px] font-semibold bg-white/16 hover:bg-white/24 text-white cursor-pointer disabled:opacity-60 transition-colors"
                >
                  <FileDown className={`w-3.5 h-3.5 ${downloading ? 'animate-pulse' : ''}`} />
                  <span>{downloading ? 'Menyiapkan…' : 'PDF'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => void load()}
                  disabled={loading}
                  aria-label="Muat ulang dasbor"
                  className="w-8 h-8 rounded-full bg-white/16 hover:bg-white/24 text-white flex items-center justify-center cursor-pointer disabled:opacity-50 transition-colors"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                </button>
              </div>
            </div>

            {downloadError && (
              <p role="alert" className="text-[11px] font-medium text-white bg-black/20 rounded-xl px-3 py-2">
                {downloadError}
              </p>
            )}

            {/* Angka Besar Utama */}
            <div className="text-center pt-2.5 pb-3 space-y-1.5">
              <div
                className="font-display text-[40px] sm:text-[42px] font-bold tracking-[-0.03em] leading-none tabular-nums text-white"
                title={r ? formatRupiah(r.pendapatan) : undefined}
              >
                {r ? formatRupiahRingkas(r.pendapatan) : '—'}
              </div>
              <div className="text-[11.5px] text-white/80 font-medium tabular-nums">
                {activePresetLabel} &middot; {data?.filter.kategori_nama ?? 'Semua kategori'}
                {data ? ` (${formatTanggalPendek(data.filter.start)} – ${formatTanggalPendek(data.filter.end)})` : ''}
              </div>
            </div>

            {/* Filter Collapsible (Anti-Terpotong di 430px) */}
            {isFilterOpen && (
              <div
                className={`rounded-[20px] p-3.5 space-y-3 ${isDarkApple
                  ? 'bg-[#141917] text-[#F5F4F1] border border-white/10'
                  : 'bg-[#FFFFFF] text-[#141414] shadow-[0_6px_18px_rgba(10,30,28,0.12)]'
                  }`}
              >
                {filterControls}
              </div>
            )}

            {/* Kartu Liquid Glass Inset (3 Metrik + Mini Bar Chart gaya Mira) */}
            <div
              className={`rounded-[20px] p-4 space-y-3.5 sabana-hero-inset-glass ${isDarkApple ? 'text-[#F5F4F1]' : 'text-[#141414]'
                }`}
            >
              {loading && !data ? (
                <div className="h-[104px] animate-pulse rounded-[12px] bg-black/5 dark:bg-white/5" />
              ) : data && r && s ? (
                <>
                  <div className={`grid grid-cols-3 divide-x text-center tabular-nums ${isDarkApple ? 'divide-white/15' : 'divide-[#2E1F14]/12'}`}>
                    <div className="flex flex-col items-center justify-start px-1 text-center">
                      <div className={`h-4 inline-flex items-center justify-center text-[10.5px] font-medium leading-none ${isDarkApple ? 'text-[#E7E1CE]/85' : 'text-[#2E1F14]/78'}`}>
                        Pesanan
                      </div>
                      <div className={`text-[15.5px] font-bold leading-tight mt-1 ${c.primary}`}>
                        {r.jumlah_pesanan.toLocaleString('id-ID')}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={onOpenStockMaster}
                      disabled={!onOpenStockMaster}
                      className={`flex flex-col items-center justify-start px-1 text-center ${onOpenStockMaster ? 'cursor-pointer hover:opacity-75 transition-opacity' : 'cursor-default'}`}
                    >
                      <div className={`h-4 inline-flex items-center justify-center gap-0.5 text-[10.5px] font-medium leading-none ${isDarkApple ? 'text-[#E7E1CE]/85' : 'text-[#2E1F14]/78'}`}>
                        <span>Stok disewa</span>
                        {onOpenStockMaster && <ChevronRight className="w-3 h-3 shrink-0" />}
                      </div>
                      <div className={`text-[15.5px] font-bold leading-tight mt-1 ${c.primary}`}>
                        {formatPersen(s.persen_sedang_disewa)}
                      </div>
                    </button>
                    <div className="flex flex-col items-center justify-start px-1 text-center">
                      <div className={`h-4 inline-flex items-center justify-center text-[10.5px] font-medium leading-none ${isDarkApple ? 'text-[#E7E1CE]/85' : 'text-[#2E1F14]/78'}`}>
                        Unit disewa
                      </div>
                      <div className={`text-[15.5px] font-bold leading-tight mt-1 ${c.primary}`}>
                        {r.unit_disewa.toLocaleString('id-ID')}
                      </div>
                    </div>
                  </div>

                  {miniBars.recent.length > 0 && (
                    <div className="space-y-1.5">
                      <div className="flex items-end justify-between gap-[2.5px] h-[62px] px-1">
                        {miniBars.recent.map((row, idx) => {
                          const hasRev = row.pendapatan > 0;
                          const heightValue = hasRev
                            ? `${Math.max(16, Math.round((row.pendapatan / miniBars.maxRev) * 100))}%`
                            : '3px';
                          const isPeak = hasRev && row.pendapatan >= miniBars.hotThreshold;
                          return (
                            <span
                              key={`${row.periode}-${idx}`}
                              title={`${row.label}: ${formatRupiah(row.pendapatan)}`}
                              style={{ height: heightValue }}
                              className={`flex-1 max-w-[4.5px] rounded-t-full rounded-b-[2px] transition-all ${isPeak
                                ? isDarkApple
                                  ? 'bg-[#9BA02A]'
                                  : 'bg-[#5A402D]'
                                : isDarkApple
                                  ? 'bg-[#E7E1CE]/44'
                                  : 'bg-[#39423D]/48'
                                }`}
                            />
                          );
                        })}
                      </div>
                      <div className="flex items-center justify-between text-[10px] tabular-nums">
                        <span className={isDarkApple ? 'text-[#E7E1CE]/85' : 'text-[#2E1F14]/78'}>{miniBars.recent[0]?.label}</span>
                        {miniBars.recent[miniBars.peakIdx]?.pendapatan > 0 && (
                          <span className={`font-semibold ${isDarkApple ? 'text-[#E7E1CE]' : 'text-[#5A402D]'}`}>
                            Puncak: {miniBars.recent[miniBars.peakIdx]?.label}
                          </span>
                        )}
                        <span className={isDarkApple ? 'text-[#E7E1CE]/85' : 'text-[#2E1F14]/78'}>{miniBars.recent[miniBars.recent.length - 1]?.label}</span>
                      </div>
                    </div>
                  )}
                </>
              ) : null}
            </div>
          </div>

          {isDemo && (
            <div className={`${c.shell} p-3 flex gap-2.5 text-[11.5px] leading-relaxed ${c.muted}`}>
              <Info className="w-4 h-4 shrink-0 text-[#D97706] mt-0.5" />
              <span>
                Mode demo menampilkan cuplikan Oktober 2026 dari data sintetis. Filter tidak menghitung ulang angka;
                jalankan dengan backend untuk data live.
              </span>
            </div>
          )}

          {error && (
            <div role="alert" className="rounded-[18px] p-3.5 bg-[#FEE2E2] text-[#991B1B] flex items-center justify-between gap-3 text-xs">
              <span className="flex items-center gap-2 min-w-0">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span className="font-medium">{error}</span>
              </span>
              <button
                type="button"
                onClick={() => void load()}
                className="px-3.5 py-1.5 rounded-full bg-[#991B1B] text-white text-[11px] font-semibold cursor-pointer shrink-0"
              >
                Coba lagi
              </button>
            </div>
          )}

          {suggestion && data && (
            <div className={`${c.shell} p-3.5 flex items-center justify-between gap-3 text-[11.5px]`}>
              <span className={c.muted}>
                Belum ada pesanan sah pada rentang ini. Pesanan terakhir diambil{' '}
                <strong className={c.primary}>{formatTanggalPendek(suggestion.end, true)}</strong>.
              </span>
              <button
                type="button"
                onClick={() => {
                  setPreset('kustom');
                  setRange(suggestion);
                }}
                className={`px-3.5 py-1.5 rounded-full text-[11px] font-semibold whitespace-nowrap cursor-pointer ${c.chipActive}`}
              >
                Lihat data terakhir
              </button>
            </div>
          )}

          {afterHeroSlot}
        </>
      ) : (
        <div className={`${c.shell} p-4 sm:p-5 space-y-4`}>
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className={`text-[15.5px] font-bold tracking-tight ${c.primary}`}>Dasbor Pemantauan</h2>
                <span
                  className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                    isDemo
                      ? 'bg-[#FEF3C7] text-[#92400E] border-[#F59E0B]/30'
                      : 'bg-[#CCFBF1] text-[#115E59] border-[#14B8A6]/30'
                  }`}
                >
                  {isDemo ? 'Mode demo' : 'Langsung dari DB'}
                </span>
                {isSynthetic && !isDemo && (
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#FEF3C7] text-[#92400E] border border-[#F59E0B]/30">
                    Data sintetis
                  </span>
                )}
              </div>
              <p className={`text-[11.5px] mt-1 ${c.muted}`}>
                {updatedAt
                  ? `Diperbarui ${updatedAt.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}${
                      isDemo ? '' : ' · muat ulang otomatis tiap menit'
                    }`
                  : 'Memuat…'}
              </p>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => void downloadPdf()}
                disabled={downloading}
                aria-label="Unduh laporan keuangan PDF"
                title="Unduh laporan pendapatan dan pengeluaran (PDF)"
                className={`inline-flex items-center gap-1.5 px-3 h-9 rounded-full text-[11.5px] font-semibold cursor-pointer disabled:opacity-60 ${c.chip}`}
              >
                <FileDown className={`w-4 h-4 ${downloading ? 'animate-pulse' : ''}`} />
                <span>{downloading ? 'Menyiapkan…' : 'PDF'}</span>
              </button>
              <button
                type="button"
                onClick={() => void load()}
                disabled={loading}
                aria-label="Muat ulang dasbor"
                className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 cursor-pointer disabled:opacity-50 ${c.chip}`}
              >
                <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              </button>
            </div>
          </div>
          {downloadError && (
            <p role="alert" className="text-[11.5px] font-medium text-[#B42318] bg-[#FEE4E2] rounded-xl px-3 py-2">
              {downloadError}
            </p>
          )}

          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className={`text-[11.5px] font-medium truncate ${c.muted}`}>
                <span className={`font-semibold ${c.primary}`}>{activePresetLabel}</span>
                {' · '}
                <span>{data?.filter.kategori_nama ?? 'Semua kategori'}</span>
              </div>
              <button
                type="button"
                aria-expanded={isFilterOpen}
                onClick={() => setIsFilterOpen((v) => !v)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11.5px] font-semibold shrink-0 cursor-pointer transition-colors ${
                  isFilterOpen ? c.chipActive : c.chip
                }`}
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span>Filter</span>
              </button>
            </div>

            {isFilterOpen && (
              <div className="space-y-3 pt-1">
                {filterControls}
              </div>
            )}
          </div>

          {isDemo && (
            <div className={`${c.tile} p-3 flex gap-2.5 text-[11.5px] leading-relaxed ${c.muted}`}>
              <Info className="w-4 h-4 shrink-0 text-[#D97706] mt-0.5" />
              <span>
                Mode demo menampilkan cuplikan Oktober 2026 dari data sintetis. Filter tidak menghitung ulang angka;
                jalankan dengan backend untuk data live.
              </span>
            </div>
          )}

          {error && (
            <div role="alert" className="rounded-[14px] p-3.5 bg-[#FEE2E2] text-[#991B1B] flex items-center justify-between gap-3 text-xs">
              <span className="flex items-center gap-2 min-w-0">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span className="font-medium">{error}</span>
              </span>
              <button
                type="button"
                onClick={() => void load()}
                className="px-3.5 py-1.5 rounded-full bg-[#991B1B] text-white text-[11px] font-semibold cursor-pointer shrink-0"
              >
                Coba lagi
              </button>
            </div>
          )}

          {suggestion && data && (
            <div className={`${c.tile} p-3.5 flex items-center justify-between gap-3 text-[11.5px]`}>
              <span className={c.muted}>
                Belum ada pesanan sah pada rentang ini. Pesanan terakhir diambil{' '}
                <strong className={c.primary}>{formatTanggalPendek(suggestion.end, true)}</strong>.
              </span>
              <button
                type="button"
                onClick={() => {
                  setPreset('kustom');
                  setRange(suggestion);
                }}
                className={`px-3.5 py-1.5 rounded-full text-[11px] font-semibold whitespace-nowrap cursor-pointer ${c.chipActive}`}
              >
                Lihat data terakhir
              </button>
            </div>
          )}
        </div>
      )}

      {loading && !data ? (
        isAppleVariant ? null : (
          <div className="grid grid-cols-2 gap-3" aria-busy="true">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className={`${c.shell} h-[98px] animate-pulse`} />
            ))}
          </div>
        )
      ) : data && r && s && k ? (
        <div className={`space-y-4 transition-opacity ${loading ? 'opacity-60' : ''}`}>
          {/* Angka ringkasan (untuk non-Apple yang tidak memakai Hero Card Mira) */}
          {!isAppleVariant && (
            <div className="grid grid-cols-2 gap-3 tabular-nums">
            <div className={`${c.shell} p-4 space-y-1.5`}>
              <div className={`flex items-center gap-1.5 text-[11.5px] font-semibold ${c.muted}`}>
                <ShoppingBag className="w-3.5 h-3.5" /> Jumlah pesanan
              </div>
              <div className={`text-[23px] font-extrabold leading-none ${c.primary}`}>
                {r.jumlah_pesanan.toLocaleString('id-ID')}
              </div>
              <Delta value={data.pembanding.perubahan_persen.jumlah_pesanan} muted={c.muted} />
            </div>

            <div className={`${c.shell} p-4 space-y-1.5`}>
              <div className={`flex items-center gap-1.5 text-[11.5px] font-semibold ${c.muted}`}>
                <Wallet className="w-3.5 h-3.5" /> Pendapatan
              </div>
              <div className={`text-[23px] font-extrabold leading-none ${c.primary}`} title={formatRupiah(r.pendapatan)}>
                {formatRupiahRingkas(r.pendapatan)}
              </div>
              <Delta value={data.pembanding.perubahan_persen.pendapatan} muted={c.muted} />
            </div>

            <button
              type="button"
              onClick={onOpenStockMaster}
              disabled={!onOpenStockMaster}
              className={`${c.shell} p-4 space-y-2 text-left transition-transform ${onOpenStockMaster ? 'cursor-pointer active:scale-[0.985]' : 'cursor-default'}`}
            >
              <div className={`flex items-center justify-between gap-1.5 text-[11.5px] font-semibold ${c.muted}`}>
                <span className="inline-flex items-center gap-1.5">
                  <Package className="w-3.5 h-3.5" /> Stok sedang disewa
                </span>
                {onOpenStockMaster && <ChevronRight className="w-3.5 h-3.5 shrink-0" />}
              </div>
              <div className={`text-[23px] font-extrabold leading-none ${c.primary}`}>
                {formatPersen(s.persen_sedang_disewa)}
              </div>
              <div
                className={`h-1.5 rounded-full overflow-hidden ${c.track}`}
                role="meter"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={s.persen_sedang_disewa ?? 0}
                aria-label="Persentase stok sedang disewa"
              >
                <div
                  className="h-full rounded-full"
                  style={{ width: `${Math.min(100, s.persen_sedang_disewa ?? 0)}%`, background: COLOR_PENDAPATAN }}
                />
              </div>
              <div className={`text-[11px] ${c.muted}`}>
                {s.sedang_disewa} dari {s.total_stok} unit{onOpenStockMaster ? ' · Lihat Master' : ' · saat ini'}
              </div>
            </button>

            <div className={`${c.shell} p-4 space-y-1.5`}>
              <div className={`flex items-center gap-1.5 text-[11.5px] font-semibold ${c.muted}`}>
                <Trophy className="w-3.5 h-3.5" /> Unit disewa
              </div>
              <div className={`text-[23px] font-extrabold leading-none ${c.primary}`}>
                {r.unit_disewa.toLocaleString('id-ID')}
              </div>
              <Delta value={data.pembanding.perubahan_persen.unit_disewa} muted={c.muted} />
            </div>
            </div>
          )}

          {/* Baris angka pendukung */}
          <div className={`${c.shell} p-4 grid grid-cols-3 gap-3 text-center tabular-nums`}>
            <div className="space-y-1">
              <div className={`text-[14.5px] font-bold ${c.primary}`}>{formatPersen(s.utilisasi_periode_persen)}</div>
              <div className={`text-[10.5px] leading-snug ${c.muted}`}>rata-rata stok tersewa di periode</div>
            </div>
            <div className="space-y-1">
              <div className={`text-[14.5px] font-bold ${c.primary}`}>{formatRupiahRingkas(r.nilai_pesanan_berjalan)}</div>
              <div className={`text-[10.5px] leading-snug ${c.muted}`}>
                pesanan berjalan ({r.pesanan_per_status.DISIAPKAN + r.pesanan_per_status.DIAMBIL})
              </div>
            </div>
            <div className="space-y-1">
              <div className={`text-[14.5px] font-bold ${c.primary}`}>{formatPersen(r.tingkat_batal_persen)}</div>
              <div className={`text-[10.5px] leading-snug ${c.muted}`}>
                batal ({r.pesanan_per_status.BATAL} pesanan)
              </div>
            </div>
          </div>

          {/* Tren pendapatan vs pengeluaran (satu sumbu Rupiah) */}
          <div className={`${c.shell} p-4 sm:p-5 space-y-3`}>
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className={`${isAppleVariant ? 'font-editorial text-[17px] font-medium' : 'text-[13.5px] font-bold'} ${c.primary}`}>
                Pendapatan &amp; pengeluaran {LABEL_GRANULARITAS[data.filter.granularitas_tren]}
              </span>
              <span className={`flex items-center gap-3 text-[11px] font-semibold ${c.muted}`}>
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-[3px]" style={{ background: COLOR_PENDAPATAN }} /> Pendapatan
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-[3px]" style={{ background: COLOR_PENGELUARAN }} /> Pengeluaran
                </span>
              </span>
            </div>
            <div className="w-full h-[210px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartRows} margin={{ top: 8, right: 6, left: -4, bottom: 0 }} barGap={3} barCategoryGap="18%">
                  <CartesianGrid vertical={false} stroke={c.grid} />
                  <XAxis
                    dataKey="label"
                    tick={{ fontSize: 10.5, fill: c.tick }}
                    axisLine={false}
                    tickLine={false}
                    interval="preserveStartEnd"
                    minTickGap={14}
                  />
                  <YAxis
                    tick={{ fontSize: 10.5, fill: c.tick }}
                    axisLine={false}
                    tickLine={false}
                    width={46}
                    tickFormatter={(v: number) => formatSumbuRupiah(v)}
                  />
                  <Tooltip
                    cursor={{ fill: c.isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.05)' }}
                    content={({ active, payload }) => {
                      if (!active || !payload?.length) return null;
                      const row = payload[0].payload as (typeof chartRows)[number];
                      return (
                        <div className="rounded-[12px] bg-[#0D2B2A] text-white border border-white/15 px-3 py-2 text-[11px] shadow-xl space-y-0.5 tabular-nums">
                          <div className="font-bold text-[#99F6E4]">{formatTanggalPendek(row.periode, true)}</div>
                          <div>Pendapatan: <strong>{formatRupiah(row.pendapatan)}</strong></div>
                          <div>Pengeluaran: <strong>{formatRupiah(row.pengeluaran)}</strong></div>
                          <div className="text-white/75">{row.jumlah_pesanan} pesanan</div>
                        </div>
                      );
                    }}
                  />
                  <Bar dataKey="pendapatan" name="Pendapatan" fill={COLOR_PENDAPATAN} radius={[4, 4, 0, 0]} maxBarSize={18} />
                  <Bar dataKey="pengeluaran" name="Pengeluaran" fill={COLOR_PENGELUARAN} radius={[4, 4, 0, 0]} maxBarSize={18} />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <p className={`text-[10.5px] leading-relaxed ${c.muted}`}>
              Pendapatan menurut tanggal ambil pesanan yang sudah dikembalikan; pengeluaran menurut tanggal bayar.
            </p>
          </div>

          {/* Alat terlaris */}
          <div className={`${c.shell} p-4 sm:p-5 space-y-3`}>
            <div className={`${isAppleVariant ? 'font-editorial text-[17px] font-medium' : 'text-[13.5px] font-bold'} ${c.primary}`}>Alat terlaris</div>
            {data.alat_terlaris.length === 0 ? (
              <p className={`text-[11.5px] ${c.muted}`}>Belum ada alat disewa pada rentang ini.</p>
            ) : (
              <ol className="space-y-3">
                {data.alat_terlaris.map((a, idx) => (
                  <li key={a.id_alat} className="space-y-1.5">
                    <div className="flex items-baseline justify-between gap-2 text-[12px]">
                      <span className={`min-w-0 truncate ${c.primary}`}>
                        <span className={`font-bold mr-2 ${c.muted}`}>{idx + 1}</span>
                        {a.nama_alat}
                      </span>
                      <span className={`shrink-0 tabular-nums font-semibold ${c.primary}`}>{a.unit_disewa} unit</span>
                    </div>
                    <div className={`h-1.5 rounded-full overflow-hidden ${c.track}`}>
                      <div
                        className={`h-full rounded-full ${isAppleVariant ? 'mira-bar-gradient' : ''}`}
                        style={
                          isAppleVariant
                            ? { width: `${(a.unit_disewa / maxTopUnit) * 100}%` }
                            : { width: `${(a.unit_disewa / maxTopUnit) * 100}%`, background: COLOR_PENDAPATAN }
                        }
                      />
                    </div>
                    <div className={`text-[10.5px] ${c.muted}`}>
                      {a.kategori} · {a.jumlah_pesanan} pesanan · {formatRupiahRingkas(a.pendapatan)}
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </div>

          {/* Stok per kategori (real-time) */}
          <div className={`${c.shell} p-4 sm:p-5 space-y-3`}>
            <div className="flex items-center justify-between gap-2">
              <span className={`${isAppleVariant ? 'font-editorial text-[17px] font-medium' : 'text-[13.5px] font-bold'} ${c.primary}`}>Stok sedang disewa per kategori</span>
              <span className={`text-[10.5px] ${c.muted}`}>saat ini</span>
            </div>
            <ul className="space-y-2.5">
              {s.per_kategori.map((row) => (
                <li key={row.id_kategori} className="grid grid-cols-[minmax(0,1fr)_96px_74px] items-center gap-2.5 text-[11.5px] tabular-nums">
                  <span className={`truncate ${c.primary}`}>{row.kategori}</span>
                  <span className={`h-1.5 rounded-full overflow-hidden ${c.track}`}>
                    <span
                      className={`block h-full rounded-full ${isAppleVariant ? 'mira-bar-gradient' : ''}`}
                      style={
                        isAppleVariant
                          ? { width: `${Math.min(100, row.persen_sedang_disewa ?? 0)}%` }
                          : { width: `${Math.min(100, row.persen_sedang_disewa ?? 0)}%`, background: COLOR_PENDAPATAN }
                      }
                    />
                  </span>
                  <span className={`text-right ${c.muted}`}>
                    {formatPersen(row.persen_sedang_disewa, 0)} · {row.sedang_disewa}/{row.total_stok}
                  </span>
                </li>
              ))}
            </ul>
            {s.disiapkan_untuk_diambil > 0 && (
              <p className={`text-[10.5px] leading-relaxed ${c.muted}`}>
                {s.disiapkan_untuk_diambil} unit lagi sudah disiapkan dan menunggu diambil pelanggan.
              </p>
            )}
          </div>

          {/* Rekap keuangan: pendapatan, pengeluaran, laba */}
          <div className={`${c.shell} p-4 sm:p-5 space-y-3`}>
            <div className={`${isAppleVariant ? 'font-editorial text-[17px] font-medium' : 'text-[13.5px] font-bold'} ${c.primary}`}>Rekap keuangan periode ini</div>
            <div className="grid grid-cols-3 gap-3 tabular-nums">
              <div className="space-y-0.5">
                <div className={`text-[10.5px] ${c.muted}`}>Pendapatan</div>
                <div className={`text-[14px] font-bold ${c.primary}`}>{formatRupiahRingkas(k.pendapatan)}</div>
              </div>
              <div className="space-y-0.5">
                <div className={`text-[10.5px] ${c.muted}`}>Pengeluaran</div>
                <div className={`text-[14px] font-bold ${c.primary}`}>{formatRupiahRingkas(k.pengeluaran)}</div>
              </div>
              <div className="space-y-0.5">
                <div className={`text-[10.5px] ${c.muted}`}>Laba kotor</div>
                <div className={`text-[14px] font-bold flex items-center gap-1 ${c.primary}`}>
                  {k.laba_operasional_kotor < 0 && (
                    <AlertCircle className="w-3.5 h-3.5 text-[#DC2626]" aria-label="Defisit" />
                  )}
                  {formatRupiahRingkas(k.laba_operasional_kotor)}
                </div>
              </div>
            </div>
            <div className={`text-[11px] ${c.muted}`}>
              {k.rasio_biaya_persen === null
                ? 'Rasio biaya belum bisa dihitung karena belum ada pendapatan'
                : `Rasio biaya ${formatPersen(k.rasio_biaya_persen)} dari pendapatan`}{' '}
              · {k.jumlah_transaksi_pengeluaran} transaksi pengeluaran
            </div>
            <ul className="space-y-2.5">
              {k.pengeluaran_per_jenis
                .filter((j) => j.total > 0)
                .map((j) => (
                  <li key={j.jenis} className="grid grid-cols-[minmax(0,1fr)_96px_74px] items-center gap-2.5 text-[11.5px] tabular-nums">
                    <span className={`truncate ${c.primary}`}>{LABEL_JENIS[j.jenis] ?? j.jenis}</span>
                    <span className={`h-1.5 rounded-full overflow-hidden ${c.track}`}>
                      <span
                        className="block h-full rounded-full"
                        style={{ width: `${(j.total / maxJenis) * 100}%`, background: COLOR_PENGELUARAN }}
                      />
                    </span>
                    <span className={`text-right ${c.muted}`}>{formatRupiahRingkas(j.total)}</span>
                  </li>
                ))}
            </ul>
            {k.pengeluaran === 0 && <p className={`text-[11.5px] ${c.muted}`}>Tidak ada pengeluaran tercatat.</p>}
            <ul className={`list-disc pl-4 text-[10.5px] leading-relaxed space-y-1 ${c.muted}`}>
              {k.catatan.map((note) => (
                <li key={note}>{note}</li>
              ))}
            </ul>
          </div>
        </div>
      ) : null}
    </section>
  );
};

export default DsMonitoringDashboard;
