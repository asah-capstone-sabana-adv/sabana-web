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
  mode?: 'compact-accordion' | 'full';
  onOpenDetail?: () => void;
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
  mode = 'full',
  onOpenDetail,
}) => {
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

  const shellClass = cardy
    ? 'rounded-[26px] bg-[#F6F4F1]/88 dark:bg-[#1A1D1A]/90 backdrop-blur-xl border border-white/75 dark:border-white/10 shadow-[0_10px_28px_rgba(20,20,20,0.08)] dark:shadow-[0_12px_32px_rgba(0,0,0,0.4)] text-[#141414] dark:text-[#F4F2EE]'
    : 'rounded-[18px] glass-card text-[var(--sabana-ink)]';

  const subCardClass = cardy
    ? 'rounded-[16px] bg-white/85 dark:bg-[#232723]/92 border border-black/8 dark:border-white/10 p-3'
    : 'rounded-[14px] bg-[var(--sabana-surface-muted)] border border-[var(--sabana-border)] p-3';

  const mutedText = cardy ? 'text-[#57534E] dark:text-[#A8A49B]' : 'text-[var(--sabana-muted)]';
  const primaryText = cardy ? 'text-[#141414] dark:text-[#F4F2EE]' : 'text-[var(--sabana-ink)]';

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

  // Mini SVG sparkline points for compact-accordion header (Hybrid A+B)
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

  const renderForecastChartBlock = () => {
    if (chartRows.length === 0) {
      return (
        <div className={`${subCardClass} text-xs ${mutedText}`}>
          Data prediksi 4 minggu belum tersedia dari server.
        </div>
      );
    }

    return (
      <div className={`${subCardClass} space-y-3`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <TrendingUp className="w-4 h-4 text-[#E63C3A] shrink-0" />
            <span className={`text-[12.5px] font-bold ${primaryText}`}>
              Prediksi 4 Minggu ke Depan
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
              Pendapatan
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

        <div className="w-full" style={{ height: compact ? 175 : 215 }}>
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={chartRows} margin={{ top: 8, right: 10, left: 0, bottom: 0 }}>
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
                width={44}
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
                    <div className="rounded-[12px] bg-[#141414] text-[#FFFFFF] px-3 py-2 text-[11px] shadow-lg space-y-0.5 tabular-nums">
                      <div className="font-bold text-[#ECFBA9]">Pekan {row.label}</div>
                      <div>Estimasi: <strong>{fmt(row.nilai)}</strong></div>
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
                name="Estimasi"
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>

        {/* 4-Week Compact Interval Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 tabular-nums">
          {forecastWeeks.map((w) => (
            <div
              key={w.minggu}
              className={`rounded-[12px] px-2.5 py-2 border ${
                cardy
                  ? 'bg-[#F6F4F1]/85 border-black/6'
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
                  ? `${formatAxisRupiah(w.pendapatan_bawah)}–${formatAxisRupiah(w.pendapatan_atas)}`
                  : `${w.unit_bawah}–${w.unit_atas} unit`}
              </div>
            </div>
          ))}
        </div>

        {data?.forecast?.catatan && data.forecast.catatan.length > 0 && (
          <div className={`text-[10.5px] leading-relaxed space-y-0.5 pt-1 border-t border-black/6 dark:border-white/8 ${mutedText}`}>
            <div className="font-semibold">Keterbatasan &amp; Catatan Data:</div>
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
  // MODE 1: HYBRID A+B COMPACT ACCORDION (Mobile Overview)
  // =========================================================================
  if (mode === 'compact-accordion') {
    return (
      <section aria-label="Prediksi Sewa 4 Minggu" className={`${shellClass} overflow-hidden`}>
        {error ? (
          <div
            role="alert"
            className="p-3.5 bg-[#FEE2E2] text-[#991B1B] flex items-center justify-between gap-2 text-xs"
          >
            <div className="flex items-center gap-2 min-w-0">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span className="truncate font-medium">{error}</span>
            </div>
            <button
              type="button"
              onClick={() => void fetchInsights()}
              className="px-3 py-1 rounded-full bg-[#991B1B] text-[#FFFFFF] text-[11px] font-semibold cursor-pointer shrink-0"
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
              className="w-full p-4 flex items-center justify-between gap-3 text-left cursor-pointer hover:bg-white/30 transition-colors"
            >
              <div className="min-w-0 tabular-nums">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className={`font-dotmatrix text-[12px] font-bold tracking-[0.12em] uppercase ${mutedText}`}>
                    PREDIKSI 4 MINGGU
                  </span>
                  {isSynthetic && (
                    <span className="px-2 py-0.5 rounded-full bg-[#FEF3C7] text-[#92400E] border border-[#F59E0B]/30 text-[9.5px] font-bold">
                      Data Sintetis &middot; Prediksi
                    </span>
                  )}
                </div>

                {loading && !data ? (
                  <div className="h-6 w-32 rounded-md bg-black/10 animate-pulse mt-1" />
                ) : forecastWeeks.length > 0 ? (
                  <>
                    <div className={`font-display text-[22px] font-extrabold tracking-[-0.02em] leading-tight mt-0.5 ${primaryText}`}>
                      {formatCompactRupiah(total4wRevenue)}
                    </div>
                    <div className={`text-[11.5px] font-medium mt-0.5 ${mutedText}`}>
                      {total4wUnits} unit &middot; {expanded ? 'tutup grafik' : 'ketuk lihat grafik'}
                    </div>
                  </>
                ) : (
                  <div className={`text-[12.5px] font-semibold mt-1 ${primaryText}`}>
                    {data?.insights?.[0]?.title || 'Lihat rekomendasi operasional'}
                  </div>
                )}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {sparkPoints && (
                  <svg viewBox="0 0 76 34" className="w-[70px] h-[32px] overflow-visible" aria-hidden="true">
                    <polyline
                      points={sparkPoints.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ')}
                      fill="none"
                      stroke="#E63C3A"
                      strokeWidth="2.4"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    {sparkPoints.map((p, idx) => (
                      <circle
                        key={idx}
                        cx={p.x}
                        cy={p.y}
                        r="2.8"
                        fill="#E63C3A"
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
              <div className="px-4 pb-4 pt-1 space-y-3 border-t border-black/8 dark:border-white/10">
                {renderForecastChartBlock()}
                {onOpenDetail && (
                  <button
                    type="button"
                    onClick={onOpenDetail}
                    className="w-full h-9 px-4 rounded-full bg-[#141414] hover:bg-[#262626] dark:bg-[#F4F2EE] dark:hover:bg-[#FFFFFF] text-[#FFFFFF] dark:text-[#111111] text-[12px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                  >
                    <span>Lihat Rekap &amp; Rekomendasi Lengkap</span>
                    <ArrowRight className="w-3.5 h-3.5 text-[#FF6B68]" />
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
  // MODE 2: FULL PANEL (Mobile Tab Insight Bisnis & Desktop Overview)
  // =========================================================================
  return (
    <section aria-label="Analitik dan Prediksi Sewa" className={`${shellClass} p-4 sm:p-5 space-y-4`}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="space-y-0.5 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className={`font-display text-[15px] sm:text-[16px] font-bold tracking-[-0.01em] ${primaryText}`}>
              Analitik &amp; Prediksi Sewa
            </h2>
            {isSynthetic && (
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#FEF3C7] text-[#92400E] border border-[#F59E0B]/30">
                Data Sintetis &middot; Prediksi
              </span>
            )}
          </div>
          <p className={`text-[11.5px] ${mutedText}`}>
            Estimasi 4 minggu ke depan, ringkasan sewa selesai, dan saran stok operasional.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void fetchInsights()}
          disabled={loading}
          aria-label="Segarkan Analitik"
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

      {error && (
        <div
          role="alert"
          className="rounded-[16px] bg-[#FEE2E2] border border-[#FECACA] text-[#991B1B] p-3.5 flex items-start justify-between gap-3 text-xs"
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
          <div className="h-[180px] rounded-[16px] bg-black/8" />
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <div className="h-20 rounded-[14px] bg-black/8" />
            <div className="h-20 rounded-[14px] bg-black/8" />
            <div className="h-20 rounded-[14px] bg-black/8" />
          </div>
        </div>
      )}

      {data && !error && (
        <>
          {renderForecastChartBlock()}

          {recap && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 tabular-nums">
              <div className={subCardClass}>
                <div className={`text-[11px] font-semibold ${mutedText}`}>
                  Total Sewa Selesai
                </div>
                <div className={`font-display text-[17px] font-bold mt-1 ${primaryText}`}>
                  {formatRupiah(recap.pesanan_dikembalikan.pendapatan)}
                </div>
                <div className={`text-[10.5px] mt-1 ${mutedText}`}>
                  {recap.pesanan_dikembalikan.jumlah.toLocaleString('id-ID')} pesanan &middot;{' '}
                  {recap.pesanan_dikembalikan.unit_disewa.toLocaleString('id-ID')} unit &middot;{' '}
                  {recap.pesanan_dikembalikan.pelanggan_unik} pelanggan
                </div>
                <div className={`text-[10px] mt-1 ${mutedText} opacity-85`}>
                  Dasar: {recap.dasar_rekap}
                  {recap.rentang_tanggal_ambil
                    ? ` (${recap.rentang_tanggal_ambil.mulai} s.d. ${recap.rentang_tanggal_ambil.akhir})`
                    : ''}
                </div>
              </div>

              <div className={subCardClass}>
                <div className={`text-[11px] font-semibold ${mutedText}`}>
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
                <div className={`text-[11px] font-semibold ${mutedText}`}>
                  Alat Teratas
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

          {data.insights.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center gap-1.5">
                <Lightbulb className="w-3.5 h-3.5 text-[#E63C3A]" />
                <span className={`text-[12.5px] font-bold ${primaryText}`}>
                  Rekomendasi Operasional
                </span>
              </div>
              <div className={`grid grid-cols-1 ${compact ? '' : 'md:grid-cols-3'} gap-2.5`}>
                {data.insights.map((item) => (
                  <div key={`${item.category}-${item.title}`} className={`${subCardClass} space-y-1`}>
                    <div className={`text-[12.5px] font-bold ${primaryText}`}>{item.title}</div>
                    <p className={`text-[11px] leading-relaxed ${mutedText}`}>{item.description}</p>
                    <p className="text-[11px] font-medium text-[#3D6F52] dark:text-[#C7CBB8] leading-relaxed pt-0.5">
                      Saran: {item.recommendation}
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
