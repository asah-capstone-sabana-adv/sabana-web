import React, { useCallback, useEffect, useState } from 'react';
import {
  ResponsiveContainer,
  ComposedChart,
  Area,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import {
  AlertCircle,
  ArrowRight,
  Award,
  ChevronDown,
  Info,
  Lightbulb,
  Package,
  RefreshCw,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import {
  insightsApi,
  type BusinessInsightData,
} from '../../api';
import { formatRupiah } from '../../utils/rentalAuth';

interface DsBusinessInsightPanelProps {
  compact?: boolean;
  cardy?: boolean;
  variant?: 'default' | 'cardy' | 'mountain-glass' | 'mountain-glass-dark' | 'apple-ios' | 'apple-ios-dark';
  mode?: 'compact-accordion' | 'full' | 'hero-merged' | 'overview-recap';
  onOpenDetail?: () => void;
  actualRevenue?: number;
  recordedRevenue?: number;
  actualDaysCount?: number;
  actualChartNode?: React.ReactNode;
}

function formatShortWeek(isoDate: string): string {
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  const monthIdx = Math.max(0, Math.min(11, Number(parts[1]) - 1));
  return `${Number(parts[2])} ${months[monthIdx]}`;
}

function formatCompactRupiah(val: number): string {
  if (val >= 1_000_000) return `Rp${(val / 1_000_000).toFixed(2).replace('.', ',')} jt`;
  if (val >= 1_000) return `Rp${Math.round(val / 1_000)} rb`;
  return `Rp${val}`;
}

function formatAxisRupiah(val: number): string {
  if (val >= 1_000_000) return `${(val / 1_000_000).toFixed(1)}jt`;
  if (val >= 1_000) return `${Math.round(val / 1_000)}rb`;
  return String(val);
}

export const DsBusinessInsightPanel: React.FC<DsBusinessInsightPanelProps> = ({
  compact = false,
  cardy = false,
  variant,
  mode = 'full',
  onOpenDetail,
  actualRevenue = 0,
  recordedRevenue = 0,
  actualDaysCount = 7,
  actualChartNode,
}) => {
  const resolvedVariant = variant ?? (cardy ? 'cardy' : 'default');
  const isAppleIos =
    resolvedVariant === 'apple-ios' || resolvedVariant === 'apple-ios-dark';
  const isAppleIosDark = resolvedVariant === 'apple-ios-dark';
  const isMountainGlass =
    resolvedVariant === 'mountain-glass' || resolvedVariant === 'mountain-glass-dark';
  const isMgDark = resolvedVariant === 'mountain-glass-dark';
  const useCardyShell = cardy || resolvedVariant === 'cardy' || isMountainGlass || isAppleIos;

  const [data, setData] = useState<BusinessInsightData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [metric, setMetric] = useState<'pendapatan' | 'unit'>('pendapatan');
  const [expanded, setExpanded] = useState(false);

  const fetchInsights = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await insightsApi.getBusinessInsights();
      setData(res);
    } catch (err) {
      const msg =
        err instanceof Error && err.message
          ? err.message
          : 'Gagal memuat data Prediksi & Rekomendasi Sewa.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchInsights();
  }, [fetchInsights]);

  const shellClass = isAppleIos
    ? isAppleIosDark
      ? 'rounded-[24px] mira-ambient-card border border-white/[0.08] shadow-[0_4px_16px_rgba(0,0,0,0.35)] text-[#F5F4F1]'
    : 'rounded-[24px] mira-ambient-card border border-black/[0.06] shadow-[0_2px_10px_rgba(20,20,20,0.04)] text-[#141414]'
    : isMountainGlass
      ? isMgDark
        ? 'rounded-[26px] bg-[#112428]/66 backdrop-blur-xl border border-[#CEE8E5]/18 shadow-[0_14px_34px_rgba(0,0,0,0.42)] text-[#EEF6F5]'
        : 'rounded-[26px] bg-[#F0F8F7]/44 backdrop-blur-xl border border-white/54 shadow-[0_12px_28px_rgba(10,30,29,0.14)] text-[#0D2423]'
      : useCardyShell
        ? 'rounded-[26px] bg-[#F6F4F1]/88 dark:bg-[#1A1D1A]/90 backdrop-blur-xl border border-white/75 dark:border-white/10 shadow-[0_10px_28px_rgba(20,20,20,0.08)] dark:shadow-[0_12px_32px_rgba(0,0,0,0.4)] text-[#141414] dark:text-[#F4F2EE]'
        : 'rounded-[20px] glass-card text-[var(--sabana-ink)]';

  const innerSurfaceClass = isAppleIos
    ? isAppleIosDark
      ? 'rounded-[14px] bg-[#1C2320] border border-white/[0.08]'
      : 'rounded-[14px] bg-[#F4F5F2] border border-black/[0.06]'
    : isMountainGlass
      ? isMgDark
        ? 'rounded-[18px] bg-white/8 border border-[#CEE8E5]/14'
        : 'rounded-[18px] bg-white/36 border border-white/48'
      : useCardyShell
        ? 'rounded-[18px] bg-white/85 dark:bg-[#232723]/92 border border-black/6 dark:border-white/10'
        : 'rounded-[14px] bg-[var(--sabana-surface-muted)] border border-[var(--sabana-border)]';

  const tileClass = isAppleIos
    ? isAppleIosDark
      ? 'rounded-[14px] bg-[#1C2320] border border-white/[0.08]'
      : 'rounded-[14px] bg-[#F4F5F2] border border-black/[0.06]'
    : isMountainGlass
      ? isMgDark
        ? 'rounded-[14px] bg-[#0B191C]/65 border border-[#CEE8E5]/14'
        : 'rounded-[14px] bg-white/40 border border-white/50'
      : useCardyShell
        ? 'rounded-[14px] bg-[#F6F4F1]/90 dark:bg-[#1B1F1B] border border-black/6 dark:border-white/8'
        : 'rounded-[12px] bg-[var(--sabana-surface)] border border-[var(--sabana-border)]';

  const mutedText = isAppleIos
    ? isAppleIosDark
      ? 'text-[#8E8E93]'
      : 'text-[#6E6A63]'
    : isMountainGlass
      ? isMgDark
        ? 'text-[#9AB7B5]'
        : 'text-[#294644]'
      : useCardyShell
        ? 'text-[#57534E] dark:text-[#A8A49B]'
        : 'text-[var(--sabana-muted)]';
  const primaryText = isAppleIos
    ? isAppleIosDark
      ? 'text-[#FFFFFF]'
      : 'text-[#141414]'
    : isMountainGlass
      ? isMgDark
        ? 'text-[#EEF6F5]'
        : 'text-[#0D2423]'
      : useCardyShell
        ? 'text-[#141414] dark:text-[#F4F2EE]'
        : 'text-[var(--sabana-ink)]';
  const chartLineStroke = isAppleIos
    ? isAppleIosDark
      ? '#34D399'
      : '#1F7A72'
    : isMountainGlass
      ? isMgDark
        ? '#5EEAD4'
        : '#0D2B2A'
      : '#E63C3A';
  const chartUpperFill = isAppleIos
    ? isAppleIosDark
      ? '#34D399'
      : '#1F7A72'
    : isMountainGlass
      ? isMgDark
        ? '#2DD4BF'
        : '#2A7B76'
      : '#E63C3A';
  const chartLowerFill = isAppleIos
    ? isAppleIosDark
      ? '#E88A5A'
      : '#D97745'
    : isMountainGlass
      ? '#D97736'
      : '#14B8A6';
  const chartTickColor = isMountainGlass
    ? isMgDark
      ? '#9AB7B5'
      : '#294644'
    : '#8C877E';
  const syntheticBadgeClass =
    'inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#FEF3C7] text-[#92400E] border border-[#F59E0B]/30 dark:bg-amber-500/15 dark:text-amber-200 dark:border-amber-400/25';

  const isSynthetic =
    (data?.dataSource || '').toLowerCase().includes('sintetis') ||
    (data?.forecast?.sumber_data || '').toLowerCase().includes('sintetis');

  const forecastWeeks = data?.forecast?.minggu ?? [];
  const total4wRevenue = forecastWeeks.reduce((sum, w) => sum + (Number(w.pendapatan) || 0), 0);
  const total4wUnits = forecastWeeks.reduce((sum, w) => sum + (Number(w.unit) || 0), 0);

  const chartRows = forecastWeeks.map((w) => ({
    label: formatShortWeek(w.minggu),
    rawDate: w.minggu,
    nilai: metric === 'pendapatan' ? w.pendapatan : w.unit,
    bawah: metric === 'pendapatan' ? w.pendapatan_bawah : w.unit_bawah,
    atas: metric === 'pendapatan' ? w.pendapatan_atas : w.unit_atas,
  }));

  const recap = data?.revenueRecap;

  const sparkPoints = (() => {
    if (forecastWeeks.length < 2) return null;
    const vals = forecastWeeks.map((w) => w.pendapatan);
    const minV = Math.min(...vals);
    const maxV = Math.max(...vals);
    const range = maxV - minV || 1;
    return vals.map((v, i) => ({
      x: 6 + (i / (vals.length - 1)) * 64,
      y: 26 - ((v - minV) / range) * 18,
    }));
  })();

  const renderForecastChartBlock = (showTitle: boolean) => {
    if (chartRows.length === 0) {
      return (
        <div className={`${innerSurfaceClass} p-3.5 flex items-center gap-2.5 text-xs ${mutedText}`}>
          <Info className="w-4 h-4 shrink-0 text-[#E63C3A]" />
          <span>Data prediksi 4 minggu belum tersedia dari server.</span>
        </div>
      );
    }

    return (
      <div className={`${innerSurfaceClass} p-3.5 space-y-3.5`}>
        {/* Chart Controls Row */}
        {showTitle ? (
          <div className="space-y-2.5">
            <div className="flex items-center gap-2 min-w-0">
              <span
                className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 ${isAppleIos
                  ? isAppleIosDark
                    ? 'bg-[#34D399]/16 text-[#34D399]'
                    : 'bg-[#1F7A72]/12 text-[#1F7A72]'
                  : 'bg-[#E63C3A]/12 text-[#E63C3A]'
                  }`}
              >
                <TrendingUp className="w-3.5 h-3.5" />
              </span>
              <span className={`font-editorial text-[15px] font-medium ${primaryText}`}>
                Prediksi 4 Minggu
              </span>
            </div>

            <div
              className={`grid grid-cols-2 rounded-full p-0.5 text-[11px] font-semibold ${isAppleIos
                ? isAppleIosDark
                  ? 'bg-[#1C1C1E]'
                  : 'bg-[#EFEAE2]'
                : isMountainGlass
                  ? isMgDark
                    ? 'bg-white/10'
                    : 'bg-white/36 border border-white/45'
                  : 'bg-black/8 dark:bg-white/10'
                }`}
            >
              <button
                type="button"
                onClick={() => setMetric('pendapatan')}
                className={`px-3 py-1.5 rounded-full transition-colors cursor-pointer ${metric === 'pendapatan'
                  ? isAppleIos
                    ? isAppleIosDark
                      ? 'bg-[#34D399] text-[#061A13] font-bold'
                      : 'bg-[#1F7A72] text-[#FFFFFF] font-bold'
                    : isMountainGlass
                      ? isMgDark
                        ? 'mg-preserve-white font-bold'
                        : 'bg-[#0D2B2A] text-[#F4FAF9]'
                      : 'bg-[#141414] text-[#FFFFFF] dark:bg-[#F4F2EE] dark:text-[#111111]'
                  : `${mutedText} hover:opacity-80`
                  }`}
              >
                Pendapatan
              </button>
              <button
                type="button"
                onClick={() => setMetric('unit')}
                className={`px-3 py-1.5 rounded-full transition-colors cursor-pointer ${metric === 'unit'
                  ? isAppleIos
                    ? isAppleIosDark
                      ? 'bg-[#34D399] text-[#061A13] font-bold'
                      : 'bg-[#1F7A72] text-[#FFFFFF] font-bold'
                    : isMountainGlass
                      ? isMgDark
                        ? 'mg-preserve-white font-bold'
                        : 'bg-[#0D2B2A] text-[#F4FAF9]'
                      : 'bg-[#141414] text-[#FFFFFF] dark:bg-[#F4F2EE] dark:text-[#111111]'
                  : `${mutedText} hover:opacity-80`
                  }`}
              >
                Unit Sewa
              </button>
            </div>
          </div>
        ) : (
          <div className="flex items-center justify-between gap-2">
            <span className={`text-[11.5px] font-medium ${mutedText}`}>
              Grafik rentang 90%
            </span>
            <div
              className={`inline-flex rounded-full p-0.5 text-[11px] font-semibold shrink-0 ${isAppleIos
                ? isAppleIosDark
                  ? 'bg-[#1C1C1E]'
                  : 'bg-[#EFEAE2]'
                : isMountainGlass
                  ? isMgDark
                    ? 'bg-white/10'
                    : 'bg-white/36 border border-white/45'
                  : 'bg-black/8 dark:bg-white/10'
                }`}
            >
              <button
                type="button"
                onClick={() => setMetric('pendapatan')}
                className={`px-3 py-1 rounded-full transition-colors cursor-pointer ${metric === 'pendapatan'
                  ? isAppleIos
                    ? isAppleIosDark
                      ? 'bg-[#34D399] text-[#061A13] font-bold'
                      : 'bg-[#1F7A72] text-[#FFFFFF] font-bold'
                    : isMountainGlass
                      ? isMgDark
                        ? 'mg-preserve-white font-bold'
                        : 'bg-[#0D2B2A] text-[#F4FAF9]'
                      : 'bg-[#141414] text-[#FFFFFF] dark:bg-[#F4F2EE] dark:text-[#111111]'
                  : `${mutedText} hover:opacity-80`
                  }`}
              >
                Pendapatan
              </button>
              <button
                type="button"
                onClick={() => setMetric('unit')}
                className={`px-3 py-1 rounded-full transition-colors cursor-pointer ${metric === 'unit'
                  ? isAppleIos
                    ? isAppleIosDark
                      ? 'bg-[#34D399] text-[#061A13] font-bold'
                      : 'bg-[#1F7A72] text-[#FFFFFF] font-bold'
                    : isMountainGlass
                      ? isMgDark
                        ? 'mg-preserve-white font-bold'
                        : 'bg-[#0D2B2A] text-[#F4FAF9]'
                      : 'bg-[#141414] text-[#FFFFFF] dark:bg-[#F4F2EE] dark:text-[#111111]'
                  : `${mutedText} hover:opacity-80`
                  }`}
              >
                Unit Sewa
              </button>
            </div>
          </div>
        )}

        {/* Chart Canvas */}
        <div className="w-full" style={{ height: compact ? 180 : 215 }}>
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={chartRows} margin={{ top: 8, right: 8, left: -4, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.22)" />
              <XAxis
                dataKey="label"
                tick={{ fontSize: 11, fill: chartTickColor }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                tick={{ fontSize: 10.5, fill: chartTickColor }}
                axisLine={false}
                tickLine={false}
                width={46}
                tickFormatter={(v: number) =>
                  metric === 'pendapatan' ? formatAxisRupiah(v) : `${v}u`
                }
              />
              <Tooltip
                content={({ active, payload }) => {
                  if (!active || !payload || payload.length === 0) return null;
                  const row = payload[0]?.payload as (typeof chartRows)[number];
                  const fmt = (n: number) =>
                    metric === 'pendapatan' ? formatRupiah(n) : `${n} unit`;
                  return (
                    <div className="rounded-[12px] bg-[#0D2B2A] text-[#FFFFFF] border border-white/15 px-3 py-2 text-[11px] shadow-xl space-y-0.5 tabular-nums">
                      <div className="font-bold text-[#99F6E4]">Pekan {row.label}</div>
                      <div>
                        Estimasi: <strong>{fmt(row.nilai)}</strong>
                      </div>
                      <div className="text-white/75">
                        Rentang 90%: {fmt(row.bawah)} – {fmt(row.atas)}
                      </div>
                    </div>
                  );
                }}
              />
              <Area
                type="monotone"
                dataKey="atas"
                stroke="none"
                fill={chartUpperFill}
                fillOpacity={isMountainGlass ? 0.16 : 0.14}
                name="Batas Atas"
              />
              <Area
                type="monotone"
                dataKey="bawah"
                stroke="none"
                fill={chartLowerFill}
                fillOpacity={0.12}
                name="Batas Bawah"
              />
              <Line
                type="monotone"
                dataKey="nilai"
                stroke={chartLineStroke}
                strokeWidth={2.5}
                dot={{ r: 4, fill: chartLineStroke, strokeWidth: 2, stroke: '#FFFFFF' }}
                activeDot={{ r: 6 }}
                name="Estimasi"
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>

        {/* 4-Week Interval Grid (2x2 on mobile, 4-col on wide) */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 tabular-nums">
          {forecastWeeks.map((w) => (
            <div key={w.minggu} className={`${tileClass} px-3 py-2.5 space-y-0.5`}>
              <div className={`text-[10.5px] font-semibold ${mutedText}`}>
                {formatShortWeek(w.minggu)}
              </div>
              <div className={`text-[13px] font-bold leading-snug ${primaryText}`}>
                {metric === 'pendapatan' ? formatRupiah(w.pendapatan) : `${w.unit} unit`}
              </div>
              <div className={`text-[10px] ${mutedText} truncate`}>
                {metric === 'pendapatan'
                  ? `${formatAxisRupiah(w.pendapatan_bawah)}–${formatAxisRupiah(w.pendapatan_atas)}`
                  : `${w.unit_bawah}–${w.unit_atas} unit`}
              </div>
            </div>
          ))}
        </div>

        {/* Data Limitations & Notes */}
        {data?.forecast?.catatan && data.forecast.catatan.length > 0 && (
          <div
            className={`text-[10.5px] leading-relaxed space-y-1 pt-2.5 border-t border-black/6 dark:border-white/8 ${mutedText}`}
          >
            <div className="font-semibold flex items-center gap-1.5">
              <Info className="w-3.5 h-3.5 shrink-0 opacity-80" />
              <span>Keterbatasan &amp; Catatan Data</span>
            </div>
            <ul className="list-disc pl-4 space-y-0.5">
              {data.forecast.catatan.map((note, idx) => (
                <li key={idx}>{note}</li>
              ))}
            </ul>
          </div>
        )}
      </div>
    );
  };

  // =========================================================================
  // MODE 0: HERO MERGED (Omzet Aktual 7 Hari + Ringkasan Prediksi 4 Minggu)
  // =========================================================================
  if (mode === 'hero-merged') {
    const topInsightTitle =
      data?.insights?.[0]?.title || 'Pantau tren sewa & stok siap akhir pekan';

    return (
      <section
        aria-label="Omzet dan Prediksi Sewa"
        className={`${shellClass} p-4 space-y-3.5`}
      >
        {/* Header Omzet Sewa */}
        <div className="flex items-start justify-between gap-2.5">
          <div className="min-w-0">
            <div className={`text-[11.5px] font-medium ${mutedText}`}>
              Omzet aktif &middot; Tren {actualDaysCount} tanggal
            </div>
            <div className={`font-display text-[26px] font-bold tracking-[-0.02em] leading-tight tabular-nums mt-0.5 truncate ${primaryText}`}>
              {formatRupiah(actualRevenue)}
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenDetail}
            className={`apple-pressable shrink-0 px-2.5 py-1 rounded-full text-[11px] font-bold tabular-nums cursor-pointer transition-colors ${isAppleIosDark
              ? 'bg-[#34D399]/16 text-[#34D399]'
              : 'bg-[#1F7A72]/12 text-[#1F7A72]'
              }`}
          >
            Lunas {formatRupiah(recordedRevenue)}
          </button>
        </div>

        {/* Diagram Unit-Block 7 Hari */}
        <div>{actualChartNode}</div>

        {/* Footer Strip Proyeksi 4 Minggu + Sparkline */}
        <div
          className={`pt-2.5 border-t ${isAppleIosDark ? 'border-white/8' : 'border-black/6'
            }`}
        >
          <button
            type="button"
            onClick={onOpenDetail}
            className="w-full flex items-center justify-between gap-2 text-left cursor-pointer group"
          >
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className={`text-[10.5px] font-semibold ${mutedText}`}>
                  Proyeksi 4 Minggu
                </span>
                {isSynthetic && (
                  <span className={syntheticBadgeClass}>Sintetis</span>
                )}
              </div>
              <div className={`text-[12.5px] font-bold tabular-nums truncate ${primaryText}`}>
                {loading && !data
                  ? 'Memuat prediksi...'
                  : forecastWeeks.length > 0
                    ? `${formatCompactRupiah(total4wRevenue)} · ${total4wUnits} unit`
                    : topInsightTitle}
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {sparkPoints && (
                <svg
                  viewBox="0 0 76 34"
                  className="w-[52px] h-[22px] overflow-visible"
                  aria-hidden="true"
                >
                  <polyline
                    points={sparkPoints.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ')}
                    fill="none"
                    stroke={chartLineStroke}
                    strokeWidth="2.4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              )}
              <span className="text-[11.5px] font-semibold text-[var(--sabana-primary)] inline-flex items-center gap-1 group-hover:underline">
                <span>Insight</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </div>
          </button>
        </div>
      </section>
    );
  }

  // =========================================================================
  // MODE 0B: OVERVIEW REKOMENDASI OPERASIONAL (Ringkas di bawah Overview)
  // =========================================================================
  if (mode === 'overview-recap') {
    const primaryRec = data?.insights?.[0];
    return (
      <div aria-label="Rekomendasi Operasional" className="space-y-3.5">
        {loading && !data && !error && (
          <div className={`${shellClass} p-[18px] space-y-3 animate-pulse`}>
            <div className="h-7 w-40 rounded-full bg-black/10 dark:bg-white/10" />
            <div className="h-16 rounded-[14px] bg-black/8 dark:bg-white/8" />
            <div className="h-11 rounded-full bg-black/8 dark:bg-white/8" />
          </div>
        )}

        {data && !error && primaryRec && (
          <section
            className={`rounded-[26px] p-[18px] space-y-3.5 mira-ambient-card border ${isAppleIosDark
              ? 'border-white/[0.08] text-[#F5F4F1] shadow-[0_6px_24px_rgba(0,0,0,0.38)]'
              : 'border-black/[0.06] text-[#141414] shadow-[0_6px_24px_rgba(20,20,20,0.06)]'
              }`}
          >
            <div>
              <span
                className={`inline-flex items-center gap-1.5 pl-2.5 pr-3.5 py-1.5 rounded-full text-[12px] font-semibold tracking-[-0.01em] whitespace-nowrap ${isAppleIosDark
                  ? 'bg-gradient-to-r from-[#2B3556] via-[#3A3244] to-[#4A3129] text-[#F5F4F1]'
                  : 'bg-gradient-to-r from-[#DCE5FC] via-[#E8E3F9] to-[#FBDECD] text-[#1B1B1D]'
                  }`}
              >
                <Sparkles
                  className={`w-3.5 h-3.5 shrink-0 ${isAppleIosDark ? 'text-[#A9B7FF]' : 'text-[#4B66F0]'}`}
                  strokeWidth={2.4}
                />
                <span>Rekomendasi Operasional</span>
              </span>
            </div>

            <p className={`font-editorial text-[21px] font-medium leading-[1.32] tracking-[-0.012em] ${primaryText}`}>
              {primaryRec.recommendation}
            </p>

            <div className="grid grid-cols-2 gap-2.5 pt-0.5">
              {onOpenDetail && (
                <button
                  type="button"
                  onClick={onOpenDetail}
                  className={`apple-pressable h-11 px-4 rounded-full text-[13.5px] font-semibold whitespace-nowrap cursor-pointer transition-[filter,opacity] hover:brightness-110 ${isAppleIosDark
                    ? 'bg-[#E7E1CE] text-[#2E1F14]'
                    : 'bg-gradient-to-b from-[#58575B] to-[#3B3B3E] text-[#FFFFFF] shadow-[inset_0_1px_0_rgba(255,255,255,0.16),0_2px_8px_rgba(20,20,20,0.16)]'
                    }`}
                >
                  Lihat Insight
                </button>
              )}
              <button
                type="button"
                onClick={onOpenDetail}
                className={`apple-pressable h-11 px-4 rounded-full text-[13.5px] font-medium whitespace-nowrap tabular-nums cursor-pointer transition-colors ${isAppleIosDark
                  ? 'bg-[#1E2522] hover:bg-[#27302C] text-[#A9B5AF]'
                  : 'bg-[#F2F1EC] hover:bg-[#EAE8E1] text-[#6E6B64]'
                  } ${onOpenDetail ? '' : 'col-span-2'}`}
              >
                {data.insights.length} rekomendasi
              </button>
            </div>
          </section>
        )}
      </div>
    );
  }

  // =========================================================================
  // MODE 1: COMPACT ACCORDION (Overview)
  // =========================================================================
  if (mode === 'compact-accordion') {
    return (
      <section aria-label="Prediksi Sewa 4 Minggu" className={`${shellClass} overflow-hidden`}>
        {error ? (
          <div
            role="alert"
            className="p-4 bg-[#FEE2E2] dark:bg-red-950/60 text-[#991B1B] dark:text-red-200 flex items-center justify-between gap-3 text-xs"
          >
            <div className="flex items-center gap-2 min-w-0">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span className="truncate font-medium">{error}</span>
            </div>
            <button
              type="button"
              onClick={() => void fetchInsights()}
              className="px-3 py-1.5 rounded-full bg-[#991B1B] text-[#FFFFFF] text-[11px] font-semibold cursor-pointer shrink-0"
            >
              Coba Lagi
            </button>
          </div>
        ) : (
          <>
            <button
              type="button"
              onClick={() => setExpanded((prev) => !prev)}
              aria-expanded={expanded}
              className="w-full p-4 flex items-center justify-between gap-3 text-left cursor-pointer hover:bg-white/25 dark:hover:bg-white/5 transition-colors"
            >
              <div className="min-w-0 space-y-1 tabular-nums">
                <div className="flex items-center gap-2 flex-wrap">
                  <span
                    className={`font-dotmatrix text-[11.5px] font-bold tracking-[0.12em] uppercase ${mutedText}`}
                  >
                    PREDIKSI 4 MINGGU
                  </span>
                  {isSynthetic && (
                    <span className={syntheticBadgeClass}>Data Sintetis &middot; Prediksi</span>
                  )}
                </div>

                {loading && !data ? (
                  <div className="h-7 w-32 rounded-lg bg-black/10 dark:bg-white/10 animate-pulse mt-1" />
                ) : forecastWeeks.length > 0 ? (
                  <div className="pt-0.5">
                    <div
                      className={`font-display text-[24px] font-extrabold tracking-[-0.025em] leading-none ${primaryText}`}
                    >
                      {formatCompactRupiah(total4wRevenue)}
                    </div>
                    <div className={`text-[11.5px] font-medium mt-1 ${mutedText}`}>
                      {total4wUnits} unit &middot; {expanded ? 'tutup grafik' : 'ketuk lihat grafik'}
                    </div>
                  </div>
                ) : (
                  <div className={`text-[13px] font-semibold leading-snug pt-0.5 ${primaryText}`}>
                    {data?.insights?.[0]?.title || 'Lihat rekomendasi operasional'}
                  </div>
                )}
              </div>

              <div className="flex items-center gap-2.5 shrink-0">
                {sparkPoints && (
                  <svg
                    viewBox="0 0 76 34"
                    className="w-[66px] h-[30px] overflow-visible"
                    aria-hidden="true"
                  >
                    <polyline
                      points={sparkPoints.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ')}
                      fill="none"
                      stroke={chartLineStroke}
                      strokeWidth="2.4"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    {sparkPoints.map((p, idx) => (
                      <circle
                        key={idx}
                        cx={p.x}
                        cy={p.y}
                        r="2.6"
                        fill={chartLineStroke}
                        stroke="#FFFFFF"
                        strokeWidth="1.2"
                      />
                    ))}
                  </svg>
                )}
                <span
                  className={`w-8 h-8 rounded-full flex items-center justify-center transition-transform duration-200 ${
                    cardy
                      ? 'bg-black/8 dark:bg-white/10 text-[#141414] dark:text-[#F4F2EE]'
                      : 'bg-[var(--sabana-surface-muted)] text-[var(--sabana-ink)]'
                  } ${expanded ? 'rotate-180' : ''}`}
                >
                  <ChevronDown className="w-4 h-4" />
                </span>
              </div>
            </button>

            {expanded && data && (
              <div className="px-4 pb-4 pt-3.5 space-y-3 border-t border-black/8 dark:border-white/10">
                {renderForecastChartBlock(false)}
                {onOpenDetail && (
                  <button
                    type="button"
                    onClick={onOpenDetail}
                    className="w-full h-10 px-4 rounded-full bg-[#141414] hover:bg-[#262626] dark:bg-[#F4F2EE] dark:hover:bg-[#FFFFFF] text-[#FFFFFF] dark:text-[#111111] text-[12px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                  >
                    <span>Lihat Rekap &amp; Rekomendasi Lengkap</span>
                    <ArrowRight className="w-3.5 h-3.5 text-[#FF6B68] dark:text-[#E63C3A]" />
                  </button>
                )}
              </div>
            )}
          </>
        )}
      </section>
    );
  }

  // =========================================================================
  // MODE 2: FULL MODULAR LAYOUT (Halaman Insight Bisnis)
  // =========================================================================
  return (
    <div aria-label="Analitik dan Prediksi Sewa" className="space-y-3.5">
      {/* CARD 1: Header + Ringkasan 4 Minggu + Grafik Forecasting */}
      <section className={`${shellClass} p-4 sm:p-5 space-y-4`}>
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1.5 min-w-0">
            <h2
              className={`font-editorial text-[20px] font-medium tracking-[-0.01em] leading-tight ${primaryText}`}
            >
              Analitik &amp; Prediksi Sewa
            </h2>
            <div className="flex flex-wrap items-center gap-1.5">
              {isSynthetic && (
                <span className={syntheticBadgeClass}>Data Sintetis &middot; Prediksi</span>
              )}
              <span className={`text-[11px] ${mutedText}`}>
                Model proyeksi 4 minggu tim Data Science
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => void fetchInsights()}
            disabled={loading}
            aria-label="Segarkan Analitik"
            title="Segarkan data"
            className={`w-9 h-9 rounded-full inline-flex items-center justify-center cursor-pointer transition-colors shrink-0 ${
              cardy
                ? 'bg-[#141414] text-[#FFFFFF] hover:bg-[#262626] dark:bg-[#F4F2EE] dark:text-[#111111] dark:hover:bg-[#FFFFFF]'
                : 'bg-[var(--sabana-surface-muted)] hover:bg-[var(--sabana-surface-accent)] border border-[var(--sabana-border)] text-[var(--sabana-ink)]'
            } disabled:opacity-50`}
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>

        {error && (
          <div
            role="alert"
            className="rounded-[16px] bg-[#FEE2E2] dark:bg-red-950/60 border border-[#FECACA] dark:border-red-500/30 text-[#991B1B] dark:text-red-200 p-3.5 flex items-start justify-between gap-3 text-xs"
          >
            <div className="flex items-start gap-2.5 min-w-0">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <div className="space-y-0.5">
                <div className="font-bold">Analitik &amp; Prediksi Gagal Dimuat</div>
                <p className="text-[11.5px] leading-relaxed">{error}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => void fetchInsights()}
              className="px-3 py-1.5 rounded-full bg-[#991B1B] text-[#FFFFFF] text-[11px] font-semibold cursor-pointer shrink-0"
            >
              Coba Lagi
            </button>
          </div>
        )}

        {loading && !data && !error && (
          <div className="space-y-3 animate-pulse">
            <div className="grid grid-cols-2 gap-2.5">
              <div className="h-[68px] rounded-[16px] bg-black/8 dark:bg-white/10" />
              <div className="h-[68px] rounded-[16px] bg-black/8 dark:bg-white/10" />
            </div>
            <div className="h-[200px] rounded-[18px] bg-black/8 dark:bg-white/10" />
          </div>
        )}

        {data && !error && (
          <>
            {forecastWeeks.length > 0 && (
              <div className="grid grid-cols-2 gap-2.5 tabular-nums">
                <div className={`${innerSurfaceClass} p-3`}>
                  <div className={`text-[11px] font-medium ${mutedText}`}>
                    Est. 4 minggu
                  </div>
                  <div className={`font-display text-[19px] font-bold mt-0.5 leading-tight ${primaryText}`}>
                    {formatCompactRupiah(total4wRevenue)}
                  </div>
                </div>
                <div className={`${innerSurfaceClass} p-3`}>
                  <div className={`text-[11px] font-medium ${mutedText}`}>
                    Est. unit sewa
                  </div>
                  <div className={`font-display text-[19px] font-bold mt-0.5 leading-tight ${primaryText}`}>
                    {total4wUnits.toLocaleString('id-ID')} <span className={`text-[12px] font-semibold ${mutedText}`}>unit</span>
                  </div>
                </div>
              </div>
            )}

            {renderForecastChartBlock(true)}
          </>
        )}
      </section>

      {/* CARD 2: Rekap Historis Sewa Selesai (Dedicated Clean Card) */}
      {data && !error && recap && (
        <section aria-label="Ringkasan Rekap Sewa" className={`${shellClass} p-4 sm:p-5 space-y-3 tabular-nums`}>
          <div className="flex items-center justify-between gap-2">
            <h3 className={`font-editorial text-[16px] font-medium tracking-[-0.01em] ${primaryText}`}>
              Ringkasan Rekap Historis
            </h3>
            <span className={`text-[10.5px] font-medium ${mutedText}`}>
              {recap.dasar_rekap}
            </span>
          </div>

          {/* Primary Total Sewa Selesai Banner */}
          <div className={`${innerSurfaceClass} p-3.5 space-y-1.5`}>
            <div className={`text-[11px] font-semibold ${mutedText}`}>
              Total Estimasi Sewa Selesai
            </div>
            <div className={`font-display text-[22px] font-extrabold tracking-[-0.02em] leading-tight ${primaryText}`}>
              {formatRupiah(recap.pesanan_dikembalikan.pendapatan)}
            </div>
            <div className={`flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] font-medium ${mutedText}`}>
              <span>{recap.pesanan_dikembalikan.jumlah.toLocaleString('id-ID')} pesanan</span>
              <span>&middot;</span>
              <span>{recap.pesanan_dikembalikan.unit_disewa.toLocaleString('id-ID')} unit</span>
              <span>&middot;</span>
              <span>{recap.pesanan_dikembalikan.pelanggan_unik} pelanggan</span>
            </div>
            {recap.rentang_tanggal_ambil && (
              <div className={`text-[10px] pt-0.5 ${mutedText} opacity-80`}>
                Rentang data: {recap.rentang_tanggal_ambil.mulai} s.d. {recap.rentang_tanggal_ambil.akhir}
              </div>
            )}
          </div>

          {/* 2-Column Balanced Highlights: Kategori Teratas & Alat Teratas */}
          <div className="grid grid-cols-2 gap-2.5">
            <div className={`${innerSurfaceClass} p-3 flex flex-col justify-between gap-1.5`}>
              <div className="flex items-center gap-1.5">
                <Award className="w-3.5 h-3.5 text-[#E63C3A] shrink-0" />
                <span className={`text-[11px] font-semibold ${mutedText}`}>Kategori Teratas</span>
              </div>
              <div className={`font-display text-[16px] font-extrabold truncate ${primaryText}`}>
                {recap.kategori_teratas}
              </div>
              <div className={`text-[10.5px] ${mutedText}`}>
                Rata-rata {formatRupiah(Math.round(recap.pesanan_dikembalikan.rata_nilai_pesanan))}
              </div>
            </div>

            <div className={`${innerSurfaceClass} p-3 flex flex-col justify-between gap-1.5`}>
              <div className="flex items-center gap-1.5">
                <Package className="w-3.5 h-3.5 text-[#14B8A6] shrink-0" />
                <span className={`text-[11px] font-semibold ${mutedText}`}>Alat Teratas</span>
              </div>
              <div className={`text-[12.5px] font-bold leading-snug line-clamp-2 ${primaryText}`}>
                {recap.alat_teratas.nama_alat}
              </div>
              <div className={`text-[10.5px] ${mutedText}`}>
                {recap.alat_teratas.unit_disewa} unit &middot; {formatCompactRupiah(recap.alat_teratas.pendapatan)}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* CARD 3: Rekomendasi Operasional */}
      {data && !error && data.insights.length > 0 && (
        <section aria-label="Rekomendasi Operasional" className={`${shellClass} p-4 sm:p-5 space-y-3`}>
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="w-7 h-7 rounded-full bg-[#E63C3A]/12 text-[#E63C3A] flex items-center justify-center shrink-0">
                <Lightbulb className="w-3.5 h-3.5" />
              </span>
              <h3 className={`font-editorial text-[16px] font-medium tracking-[-0.01em] ${primaryText}`}>
                Rekomendasi Operasional
              </h3>
            </div>
            <span
              className={`px-2.5 py-0.5 rounded-full text-[10.5px] font-semibold tabular-nums ${
                cardy
                  ? 'bg-black/8 dark:bg-white/10 text-[#57534E] dark:text-[#A8A49B]'
                  : 'bg-[var(--sabana-surface-muted)] text-[var(--sabana-muted)]'
              }`}
            >
              {data.insights.length} saran
            </span>
          </div>

          <div className="space-y-2.5">
            {data.insights.map((item, idx) => (
              <div key={`${item.category}-${item.title}`} className={`${innerSurfaceClass} p-3.5 space-y-2`}>
                <div className="flex items-start gap-2.5">
                  <span className="w-6 h-6 rounded-full bg-[#141414] text-[#FFFFFF] dark:bg-[#F4F2EE] dark:text-[#111111] text-[10.5px] font-bold tabular-nums flex items-center justify-center shrink-0 mt-0.5">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <div className="min-w-0 space-y-1">
                    <div className={`text-[13px] font-bold leading-snug ${primaryText}`}>
                      {item.title}
                    </div>
                    <p className={`text-[11.5px] leading-relaxed ${mutedText}`}>
                      {item.description}
                    </p>
                  </div>
                </div>
                <div className="rounded-[12px] bg-[#3D6F52]/10 dark:bg-[#14B8A6]/12 border border-[#3D6F52]/15 dark:border-[#14B8A6]/20 px-3 py-2 text-[11.5px] font-medium text-[#2F5941] dark:text-[#99F6E4] leading-relaxed">
                  <strong className="font-bold">Saran:</strong> {item.recommendation}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
