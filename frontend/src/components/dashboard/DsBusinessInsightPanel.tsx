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
  Award,
  BarChart3,
  Lightbulb,
  RefreshCw,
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
}

function formatShortWeek(isoDate: string): string {
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  const monthIdx = Math.max(0, Math.min(11, Number(parts[1]) - 1));
  return `${Number(parts[2])} ${months[monthIdx]}`;
}

function formatCompactRupiah(val: number): string {
  if (val >= 1_000_000) return `${(val / 1_000_000).toFixed(1)}jt`;
  if (val >= 1_000) return `${Math.round(val / 1_000)}rb`;
  return String(val);
}

export const DsBusinessInsightPanel: React.FC<DsBusinessInsightPanelProps> = ({
  compact = false,
  cardy = false,
}) => {
  const [data, setData] = useState<BusinessInsightData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [metric, setMetric] = useState<'pendapatan' | 'unit'>('pendapatan');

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
          : 'Gagal memuat data Business Insight & Forecasting Data Science.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchInsights();
  }, [fetchInsights]);

  const shellClass = cardy
    ? 'rounded-[24px] bg-[#F6F4F1]/85 backdrop-blur-xl border border-white/70 p-4 space-y-4 shadow-[0_8px_24px_rgba(0,0,0,0.08)] text-[#141414]'
    : 'rounded-[18px] glass-card p-4 sm:p-5 space-y-4 text-[var(--sabana-ink)]';

  const subCardClass = cardy
    ? 'rounded-[16px] bg-white/85 border border-black/8 p-3'
    : 'rounded-[14px] bg-[var(--sabana-surface-muted)] border border-[var(--sabana-border)] p-3';

  const mutedText = cardy ? 'text-[#57534E]' : 'text-[var(--sabana-muted)]';
  const primaryText = cardy ? 'text-[#141414]' : 'text-[var(--sabana-ink)]';

  const isSynthetic =
    (data?.dataSource || '').toLowerCase().includes('sintetis') ||
    (data?.forecast?.sumber_data || '').toLowerCase().includes('sintetis');

  const dataSourceLabel = isSynthetic
    ? 'Data Sintetis · Prediksi DS'
    : `Sumber: ${data?.dataSource || 'Database'} · Prediksi DS`;

  const forecastWeeks = data?.forecast?.minggu ?? [];
  const chartRows = forecastWeeks.map((w) => ({
    label: formatShortWeek(w.minggu),
    rawDate: w.minggu,
    nilai: metric === 'pendapatan' ? w.pendapatan : w.unit,
    bawah: metric === 'pendapatan' ? w.pendapatan_bawah : w.unit_bawah,
    atas: metric === 'pendapatan' ? w.pendapatan_atas : w.unit_atas,
  }));

  const recap = data?.revenueRecap;

  return (
    <section aria-label="Business Insight dan Forecasting Data Science" className={shellClass}>
      {/* Header + Mandatory Data Source Badge */}
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="space-y-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className={`font-display text-[15px] sm:text-[16px] font-bold tracking-[-0.01em] ${primaryText}`}>
              Forecasting &amp; Business Insight
            </h2>
            <span
              className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                isSynthetic
                  ? 'bg-[#FEF3C7] text-[#92400E] border-[#F59E0B]/30'
                  : 'bg-[#E8F4E6] text-[#2F5A41] border-[#3D6F52]/25'
              }`}
            >
              <BarChart3 className="w-3 h-3 shrink-0" />
              <span>{dataSourceLabel}</span>
            </span>
          </div>
          <p className={`text-[11px] ${mutedText}`}>
            {data?.forecast?.model_pendapatan
              ? `Model DS: ${data.forecast.model_pendapatan} · Periode ${data.period}`
              : 'Prediksi 4 minggu, rekap pendapatan historis, & rekomendasi operasional'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => void fetchInsights()}
          disabled={loading}
          aria-label="Muat ulang Business Insight"
          className={`h-8 px-3 rounded-full text-[11px] font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors shrink-0 ${
            cardy
              ? 'bg-[#141414] text-[#FFFFFF] hover:bg-[#262626]'
              : 'bg-[var(--sabana-surface-muted)] hover:bg-[var(--sabana-surface-accent)] border border-[var(--sabana-border)] text-[var(--sabana-ink)]'
          } disabled:opacity-50`}
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>{loading ? 'Memuat...' : 'Segarkan'}</span>
        </button>
      </div>

      {/* Error State */}
      {error && (
        <div
          role="alert"
          className="rounded-[16px] bg-[#FEE2E2] border border-[#FECACA] text-[#991B1B] p-3.5 flex items-start justify-between gap-3 text-xs"
        >
          <div className="flex items-start gap-2.5 min-w-0">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <div className="space-y-0.5">
              <div className="font-bold">Data Insight &amp; Forecasting Gagal Dimuat</div>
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

      {/* Loading Skeleton */}
      {loading && !data && !error && (
        <div className="space-y-3 animate-pulse">
          <div className="h-[190px] rounded-[16px] bg-black/8" />
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <div className="h-20 rounded-[14px] bg-black/8" />
            <div className="h-20 rounded-[14px] bg-black/8" />
            <div className="h-20 rounded-[14px] bg-black/8" />
          </div>
        </div>
      )}

      {data && !error && (
        <>
          {/* 1. FORECAST 4 MINGGU */}
          {chartRows.length > 0 && (
            <div className={`${subCardClass} space-y-3`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <TrendingUp className="w-4 h-4 text-[#E63C3A] shrink-0" />
                  <span className={`text-[12.5px] font-bold ${primaryText}`}>
                    Forecasting 4 Minggu ke Depan
                  </span>
                </div>

                <div className="inline-flex rounded-full p-0.5 bg-black/8 text-[11px] font-semibold">
                  <button
                    type="button"
                    onClick={() => setMetric('pendapatan')}
                    className={`px-2.5 py-1 rounded-full transition-colors cursor-pointer ${
                      metric === 'pendapatan'
                        ? 'bg-[#141414] text-[#FFFFFF]'
                        : `${mutedText} hover:${primaryText}`
                    }`}
                  >
                    Pendapatan (Rp)
                  </button>
                  <button
                    type="button"
                    onClick={() => setMetric('unit')}
                    className={`px-2.5 py-1 rounded-full transition-colors cursor-pointer ${
                      metric === 'unit'
                        ? 'bg-[#141414] text-[#FFFFFF]'
                        : `${mutedText} hover:${primaryText}`
                    }`}
                  >
                    Unit Sewa
                  </button>
                </div>
              </div>

              <div className="w-full" style={{ height: compact ? 185 : 220 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart data={chartRows} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(120,120,120,0.18)" />
                    <XAxis
                      dataKey="label"
                      tick={{ fontSize: 11, fill: cardy ? '#57534E' : '#9CA3AF' }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      tick={{ fontSize: 10.5, fill: cardy ? '#57534E' : '#9CA3AF' }}
                      axisLine={false}
                      tickLine={false}
                      width={48}
                      tickFormatter={(v: number) =>
                        metric === 'pendapatan' ? formatCompactRupiah(v) : `${v}u`
                      }
                    />
                    <Tooltip
                      content={({ active, payload }) => {
                        if (!active || !payload || payload.length === 0) return null;
                        const row = payload[0]?.payload as (typeof chartRows)[number];
                        const fmt = (n: number) =>
                          metric === 'pendapatan' ? formatRupiah(n) : `${n} unit`;
                        return (
                          <div className="rounded-[12px] bg-[#141414] text-[#FFFFFF] px-3 py-2 text-[11px] shadow-lg space-y-0.5 tabular-nums">
                            <div className="font-bold text-[#ECFBA9]">Pekan {row.label} ({row.rawDate})</div>
                            <div>Prediksi: <strong>{fmt(row.nilai)}</strong></div>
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
                      fill="#E63C3A"
                      fillOpacity={0.14}
                      name="Batas Atas"
                    />
                    <Area
                      type="monotone"
                      dataKey="bawah"
                      stroke="none"
                      fill="#3D6F52"
                      fillOpacity={0.12}
                      name="Batas Bawah"
                    />
                    <Line
                      type="monotone"
                      dataKey="nilai"
                      stroke="#E63C3A"
                      strokeWidth={2.5}
                      dot={{ r: 4, fill: '#E63C3A', strokeWidth: 2, stroke: '#FFFFFF' }}
                      activeDot={{ r: 6 }}
                      name="Prediksi"
                    />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>

              {/* Compact 4-Week Interval Strip */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 tabular-nums">
                {forecastWeeks.map((w) => (
                  <div
                    key={w.minggu}
                    className={`rounded-[12px] px-2.5 py-2 border ${
                      cardy
                        ? 'bg-[#F6F4F1]/80 border-black/6'
                        : 'bg-[var(--sabana-surface)] border-[var(--sabana-border)]'
                    }`}
                  >
                    <div className={`text-[10px] font-semibold ${mutedText}`}>
                      {formatShortWeek(w.minggu)}
                    </div>
                    <div className={`text-[12.5px] font-bold ${primaryText} mt-0.5`}>
                      {metric === 'pendapatan' ? formatRupiah(w.pendapatan) : `${w.unit} unit`}
                    </div>
                    <div className={`text-[9.5px] ${mutedText} truncate`}>
                      {metric === 'pendapatan'
                        ? `${formatCompactRupiah(w.pendapatan_bawah)}–${formatCompactRupiah(w.pendapatan_atas)}`
                        : `Rentang ${w.unit_bawah}–${w.unit_atas} unit`}
                    </div>
                  </div>
                ))}
              </div>

              {data.forecast?.catatan && data.forecast.catatan.length > 0 && (
                <p className={`text-[10.5px] leading-relaxed ${mutedText}`}>
                  <strong>Catatan DS:</strong> {data.forecast.catatan[0]}
                </p>
              )}
            </div>
          )}

          {/* 2. REVENUE RECAP (pesanan_dikembalikan, kategori_teratas, alat_teratas) */}
          {recap && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 tabular-nums">
              <div className={subCardClass}>
                <div className={`text-[10.5px] font-semibold ${mutedText}`}>
                  Rekap Pendapatan ({recap.dasar_rekap || 'Dikembalikan'})
                </div>
                <div className={`font-display text-[17px] font-bold mt-1 ${primaryText}`}>
                  {formatRupiah(recap.pesanan_dikembalikan.pendapatan)}
                </div>
                <div className={`text-[10.5px] mt-1 ${mutedText}`}>
                  {recap.pesanan_dikembalikan.jumlah.toLocaleString('id-ID')} pesanan &middot;{' '}
                  {recap.pesanan_dikembalikan.unit_disewa.toLocaleString('id-ID')} unit &middot;{' '}
                  {recap.pesanan_dikembalikan.pelanggan_unik} pelanggan
                </div>
              </div>

              <div className={subCardClass}>
                <div className={`text-[10.5px] font-semibold ${mutedText}`}>
                  Kategori Teratas
                </div>
                <div className="flex items-center gap-1.5 mt-1">
                  <Award className="w-4 h-4 text-[#E63C3A] shrink-0" />
                  <span className={`font-display text-[17px] font-bold truncate ${primaryText}`}>
                    {recap.kategori_teratas}
                  </span>
                </div>
                <div className={`text-[10.5px] mt-1 ${mutedText}`}>
                  Rata-rata nota: {formatRupiah(Math.round(recap.pesanan_dikembalikan.rata_nilai_pesanan))}
                </div>
              </div>

              <div className={subCardClass}>
                <div className={`text-[10.5px] font-semibold ${mutedText}`}>
                  Alat Teratas ({recap.alat_teratas.id_alat})
                </div>
                <div className={`text-[13px] font-bold mt-1 leading-snug line-clamp-1 ${primaryText}`}>
                  {recap.alat_teratas.nama_alat}
                </div>
                <div className={`text-[10.5px] mt-1 ${mutedText}`}>
                  {recap.alat_teratas.unit_disewa} unit &middot; {formatRupiah(recap.alat_teratas.pendapatan)}
                </div>
              </div>
            </div>
          )}

          {/* 3. REKOMENDASI BISNIS (insights[]) */}
          {data.insights.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center gap-1.5">
                <Lightbulb className="w-3.5 h-3.5 text-[#E63C3A]" />
                <span className={`text-[12px] font-bold ${primaryText}`}>
                  Rekomendasi Operasional ({data.insights.length})
                </span>
              </div>
              <div className={`grid grid-cols-1 ${compact ? '' : 'md:grid-cols-3'} gap-2.5`}>
                {data.insights.map((item) => (
                  <div key={`${item.category}-${item.title}`} className={`${subCardClass} space-y-1`}>
                    <div className={`text-[12.5px] font-bold ${primaryText}`}>{item.title}</div>
                    <p className={`text-[11px] leading-relaxed ${mutedText}`}>{item.description}</p>
                    <p className="text-[11px] font-medium text-[#3D6F52] dark:text-[#C7CBB8] leading-relaxed pt-0.5">
                      Rekomendasi: {item.recommendation}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </section>
  );
};
