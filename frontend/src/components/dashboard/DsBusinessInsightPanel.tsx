import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Liveline, type LivelinePoint, type LivelineSeries } from 'liveline';
import {
  AlertCircle,
  ArrowRight,
  Award,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Info,
  Lightbulb,
  Package,
  RefreshCw,
  TrendingUp,
} from 'lucide-react';
import {
  insightsApi,
  type BusinessInsightData,
  type DsForecastWeek,
  type DsRevenueRecapData,
} from '../../api';
import { formatRupiah } from '../../utils/rentalAuth';

interface DsBusinessInsightPanelProps {
  compact?: boolean;
  cardy?: boolean;
  mode?: 'compact-accordion' | 'full';
  onOpenDetail?: () => void;
}

const EASE = 'cubic-bezier(0.16, 1, 0.3, 1)';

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
  return `Rp${Math.round(val)}`;
}

function formatAxisRupiah(val: number): string {
  if (val >= 1_000_000) return `${(val / 1_000_000).toFixed(1)}jt`;
  if (val >= 1_000) return `${Math.round(val / 1_000)}rb`;
  return String(Math.round(val));
}

/* Anchor snapshot points to call time so Liveline window never goes stale */
function makePoints(values: number[], gap = 6): LivelinePoint[] {
  const end = Math.floor(Date.now() / 1000);
  return values.map((value, index) => ({
    time: end - (values.length - 1 - index) * gap,
    value,
  }));
}

/* Catmull-Rom resample for dense, gliding Liveline curves & hover scrub */
function smooth(values: number[], perSegment = 9): number[] {
  if (values.length < 3) return values.slice();
  const out: number[] = [];
  const n = values.length;
  for (let i = 0; i < n - 1; i += 1) {
    const p0 = values[Math.max(0, i - 1)];
    const p1 = values[i];
    const p2 = values[i + 1];
    const p3 = values[Math.min(n - 1, i + 2)];
    for (let s = 0; s < perSegment; s += 1) {
      const t = s / perSegment;
      const t2 = t * t;
      const t3 = t2 * t;
      out.push(
        0.5 *
          (2 * p1 +
            (-p0 + p2) * t +
            (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 +
            (-p0 + 3 * p1 - 3 * p2 + p3) * t3)
      );
    }
  }
  out.push(values[n - 1]);
  return out;
}

function smoothPoints(values: number[], spanSecs: number): LivelinePoint[] {
  const dense = smooth(values);
  if (dense.length <= 1) return makePoints(dense, spanSecs);
  return makePoints(dense, spanSecs / (dense.length - 1));
}

function useDarkMode(): boolean {
  const [dark, setDark] = useState(() =>
    typeof document !== 'undefined' ? document.documentElement.classList.contains('dark') : false
  );

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const root = document.documentElement;
    const update = () => setDark(root.classList.contains('dark'));
    update();
    const observer = new MutationObserver(update);
    observer.observe(root, { attributes: true, attributeFilter: ['class', 'data-theme'] });
    return () => observer.disconnect();
  }, []);

  return dark;
}

function chartIndexFromPointer(event: React.PointerEvent<HTMLDivElement>, pointCount: number): number {
  if (pointCount <= 1) return 0;
  const rect = event.currentTarget.getBoundingClientRect();
  const progress = Math.max(0, Math.min(1, (event.clientX - rect.left) / Math.max(1, rect.width)));
  return Math.round(progress * (pointCount - 1));
}

function Entity({ name, tone }: { name: string; tone: string }) {
  return (
    <span className="inline-flex items-center gap-1 align-baseline font-semibold text-[#141414] dark:text-[#F4F2EE]">
      <span className={`inline-block size-2 rounded-full ${tone}`} />
      {name}
    </span>
  );
}

function Mono({ children, tone }: { children: React.ReactNode; tone: 'coral' | 'teal' }) {
  return (
    <code
      className={`font-mono text-[11.5px] font-semibold ${
        tone === 'coral'
          ? 'text-[#E63C3A] dark:text-[#FF7875]'
          : 'text-[#2F5941] dark:text-[#5EEAD4]'
      }`}
    >
      {children}
    </code>
  );
}

function ChartTooltip({ rows }: { rows: { label: string; value: string; color: string }[] }) {
  return (
    <div className="insight-chart-tooltip">
      {rows.map((row) => (
        <span key={row.label} className="insight-chart-tooltip-item">
          <span className="insight-chart-tooltip-dot" style={{ background: row.color }} />
          {row.value}
        </span>
      ))}
    </div>
  );
}

/* =========================================================================
 * SLIDE 1: Prediksi 4 Minggu (Liveline Trend + Toggle Pendapatan / Unit)
 * ========================================================================= */
function ForecastTrendCard({
  weeks,
  notes,
  dark,
  isSynthetic,
  showHeader = true,
  cardy = true,
}: {
  weeks: DsForecastWeek[];
  notes?: string[];
  dark: boolean;
  isSynthetic: boolean;
  showHeader?: boolean;
  cardy?: boolean;
}) {
  const [metric, setMetric] = useState<'pendapatan' | 'unit'>('pendapatan');
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);

  const rawValues = useMemo(
    () => weeks.map((w) => (metric === 'pendapatan' ? w.pendapatan : w.unit)),
    [weeks, metric]
  );

  const points = useMemo(() => smoothPoints(rawValues, 42), [rawValues]);
  const pointCount = points.length;
  const total4wRevenue = useMemo(
    () => weeks.reduce((sum, w) => sum + (Number(w.pendapatan) || 0), 0),
    [weeks]
  );
  const total4wUnits = useMemo(
    () => weeks.reduce((sum, w) => sum + (Number(w.unit) || 0), 0),
    [weeks]
  );

  const mutedText = cardy ? 'text-[#57534E] dark:text-[#A8A49B]' : 'text-[var(--sabana-muted)]';
  const primaryText = cardy ? 'text-[#141414] dark:text-[#F4F2EE]' : 'text-[var(--sabana-ink)]';
  const surfaceClass = cardy
    ? 'rounded-[20px] bg-white/88 dark:bg-[#222622]/95 border border-black/6 dark:border-white/10 p-3.5'
    : 'rounded-[16px] bg-[var(--sabana-surface)] border border-[var(--sabana-border)] p-3.5';
  const insetClass = cardy
    ? 'overflow-hidden rounded-[15px] bg-[#F6F4F1]/90 dark:bg-[#171A17] border border-black/6 dark:border-white/8'
    : 'overflow-hidden rounded-[13px] bg-[var(--sabana-surface-muted)] border border-[var(--sabana-border)]';

  if (weeks.length === 0) {
    return (
      <div className={`${surfaceClass} flex items-center gap-2.5 text-xs ${mutedText}`}>
        <Info className="w-4 h-4 shrink-0 text-[#E63C3A]" />
        <span>Data prediksi 4 minggu belum tersedia dari server.</span>
      </div>
    );
  }

  const latestVal = points.at(-1)?.value ?? rawValues.at(-1) ?? 0;
  const hoveredPoint = hoverIndex !== null ? points[Math.min(hoverIndex, pointCount - 1)] : null;
  const hoveredWeekIdx =
    hoverIndex !== null && pointCount > 1
      ? Math.min(weeks.length - 1, Math.round((hoverIndex / (pointCount - 1)) * (weeks.length - 1)))
      : null;

  const formatMetric = (v: number) =>
    metric === 'pendapatan' ? formatCompactRupiah(v) : `${Math.round(v)} unit`;

  return (
    <div className={`${surfaceClass} space-y-3`}>
      {showHeader && (
        <div className="flex items-center justify-between gap-2">
          <span className={`flex items-center gap-1.5 text-[12.5px] font-bold ${primaryText}`}>
            <TrendingUp className="w-3.5 h-3.5 text-[#E63C3A]" />
            Prediksi 4 Minggu
          </span>
          {isSynthetic && (
            <span className="rounded-full bg-[#FEF3C7] dark:bg-amber-500/15 px-2.5 py-0.5 text-[10px] font-bold text-[#92400E] dark:text-amber-200 border border-[#F59E0B]/30 dark:border-amber-400/25">
              Data Sintetis &middot; Prediksi
            </span>
          )}
        </div>
      )}

      {/* Inset Liveline Chart Box */}
      <div className={insetClass}>
        <div className="flex items-center justify-between border-b border-black/6 dark:border-white/8 px-3 py-1.5 gap-2">
          <span className={`text-[11px] font-medium tabular-nums truncate ${mutedText}`}>
            {hoveredPoint && hoveredWeekIdx !== null
              ? `Pekan ${formatShortWeek(weeks[hoveredWeekIdx].minggu)} · ${formatMetric(hoveredPoint.value)}`
              : `4 pekan · ${metric === 'pendapatan' ? formatCompactRupiah(total4wRevenue) : `${total4wUnits} unit`}`}
          </span>
          <span className="inline-flex rounded-full bg-black/8 dark:bg-white/10 p-0.5 shrink-0">
            {(['pendapatan', 'unit'] as const).map((item) => (
              <button
                key={item}
                type="button"
                aria-pressed={metric === item}
                onClick={() => setMetric(item)}
                className={`rounded-full px-2.5 py-0.5 text-[10.5px] font-semibold transition-all duration-150 active:scale-[0.96] cursor-pointer ${
                  metric === item
                    ? 'bg-[#141414] text-[#FFFFFF] dark:bg-[#F4F2EE] dark:text-[#111111] shadow-xs'
                    : `${mutedText} hover:opacity-80`
                }`}
              >
                {item === 'pendapatan' ? 'Pendapatan' : 'Unit'}
              </button>
            ))}
          </span>
        </div>

        <div
          className="insight-chart-stage relative h-[156px] w-full"
          onPointerDown={(e) => setHoverIndex(chartIndexFromPointer(e, pointCount))}
          onPointerMove={(e) => setHoverIndex(chartIndexFromPointer(e, pointCount))}
          onPointerLeave={() => setHoverIndex(null)}
          onPointerCancel={() => setHoverIndex(null)}
          onPointerUp={() => setHoverIndex(null)}
        >
          <Liveline
            data={points}
            value={latestVal}
            theme={dark ? 'dark' : 'light'}
            color="#E63C3A"
            grid
            scrub={false}
            fill
            pulse={false}
            momentum={false}
            paused
            window={42}
            lineWidth={2.25}
            cursor="crosshair"
            padding={{ top: 28, right: 8, bottom: 18, left: 8 }}
            formatValue={formatMetric}
          />
          {hoveredPoint && hoverIndex !== null && pointCount > 1 && (
            <>
              <span
                className="insight-chart-cursor"
                style={{ left: `${(hoverIndex / (pointCount - 1)) * 100}%` }}
              />
              <span
                className="insight-chart-tooltip-anchor"
                style={{
                  left: `${Math.min(Math.max((hoverIndex / (pointCount - 1)) * 100, 24), 76)}%`,
                }}
              >
                <ChartTooltip
                  rows={[
                    {
                      label: metric,
                      value: formatMetric(hoveredPoint.value),
                      color: '#E63C3A',
                    },
                  ]}
                />
              </span>
            </>
          )}
        </div>
      </div>

      {/* Hero Summary Row */}
      <div className="flex flex-wrap items-baseline justify-between gap-2 tabular-nums">
        <div className="flex items-baseline gap-2">
          <span className={`font-display text-[19px] font-extrabold tracking-[-0.02em] ${primaryText}`}>
            {metric === 'pendapatan' ? formatCompactRupiah(total4wRevenue) : `${total4wUnits} unit`}
          </span>
          <Mono tone="teal">
            {metric === 'pendapatan' ? `${total4wUnits} unit` : formatCompactRupiah(total4wRevenue)}
          </Mono>
        </div>
        <span className={`text-[10.5px] ${mutedText}`}>Geser grafik untuk detail</span>
      </div>

      {/* 4-Week Interval Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 tabular-nums">
        {weeks.map((w) => (
          <div
            key={w.minggu}
            className="rounded-[12px] bg-[#F6F4F1]/90 dark:bg-[#171A17] border border-black/6 dark:border-white/8 px-2.5 py-2"
          >
            <div className={`text-[10px] font-semibold ${mutedText}`}>{formatShortWeek(w.minggu)}</div>
            <div className={`text-[12.5px] font-bold mt-0.5 ${primaryText}`}>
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

      {notes && notes.length > 0 && (
        <div
          className={`text-[10.5px] leading-relaxed space-y-1 pt-2 border-t border-black/6 dark:border-white/8 ${mutedText}`}
        >
          <div className="font-semibold flex items-center gap-1.5">
            <Info className="w-3.5 h-3.5 shrink-0 opacity-80" />
            <span>Keterbatasan &amp; Catatan Data</span>
          </div>
          <ul className="list-disc pl-4 space-y-0.5">
            {notes.map((note, idx) => (
              <li key={idx}>{note}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

/* =========================================================================
 * SLIDE 2: Perbandingan Rentang 90% (Liveline Multi-Series CompareCard)
 * ========================================================================= */
function ForecastRangeCompareCard({
  weeks,
  dark,
  cardy = true,
}: {
  weeks: DsForecastWeek[];
  dark: boolean;
  cardy?: boolean;
}) {
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);

  const upperRaw = useMemo(() => weeks.map((w) => w.pendapatan_atas), [weeks]);
  const lowerRaw = useMemo(() => weeks.map((w) => w.pendapatan_bawah), [weeks]);

  const upperPoints = useMemo(() => smoothPoints(upperRaw, 42), [upperRaw]);
  const lowerPoints = useMemo(() => smoothPoints(lowerRaw, 42), [lowerRaw]);
  const pointCount = upperPoints.length;

  const totalUpper = useMemo(() => upperRaw.reduce((a, b) => a + b, 0), [upperRaw]);
  const totalLower = useMemo(() => lowerRaw.reduce((a, b) => a + b, 0), [lowerRaw]);

  const chartSeries: LivelineSeries[] = useMemo(
    () => [
      {
        id: 'Batas Atas',
        label: '',
        data: upperPoints,
        value: upperPoints.at(-1)?.value ?? 0,
        color: '#F95C4B',
      },
      {
        id: 'Batas Bawah',
        label: '',
        data: lowerPoints,
        value: lowerPoints.at(-1)?.value ?? 0,
        color: '#14B8A6',
      },
    ],
    [upperPoints, lowerPoints]
  );

  const mutedText = cardy ? 'text-[#57534E] dark:text-[#A8A49B]' : 'text-[var(--sabana-muted)]';
  const primaryText = cardy ? 'text-[#141414] dark:text-[#F4F2EE]' : 'text-[var(--sabana-ink)]';
  const surfaceClass = cardy
    ? 'rounded-[20px] bg-white/88 dark:bg-[#222622]/95 border border-black/6 dark:border-white/10 p-3.5'
    : 'rounded-[16px] bg-[var(--sabana-surface)] border border-[var(--sabana-border)] p-3.5';

  if (weeks.length === 0) {
    return (
      <div className={`${surfaceClass} flex items-center gap-2.5 text-xs ${mutedText}`}>
        <Info className="w-4 h-4 shrink-0 text-[#E63C3A]" />
        <span>Rentang batas atas &amp; bawah belum tersedia dari server.</span>
      </div>
    );
  }

  return (
    <div className={`${surfaceClass} space-y-3`}>
      {/* Dual Series Legend + Big Totals */}
      <div className="grid grid-cols-2 gap-3 tabular-nums">
        <div>
          <span className={`flex items-center gap-1.5 text-[11px] font-medium ${mutedText}`}>
            <span className="size-2 rounded-full bg-[#F95C4B]" />
            Batas Atas (90%)
          </span>
          <span className={`block font-display text-[17px] font-extrabold tracking-[-0.01em] mt-0.5 ${primaryText}`}>
            {formatCompactRupiah(totalUpper)}
          </span>
          <Mono tone="coral">Optimis 4 pekan</Mono>
        </div>
        <div>
          <span className={`flex items-center gap-1.5 text-[11px] font-medium ${mutedText}`}>
            <span className="size-2 rounded-full bg-[#14B8A6]" />
            Batas Bawah (90%)
          </span>
          <span className={`block font-display text-[17px] font-extrabold tracking-[-0.01em] mt-0.5 ${primaryText}`}>
            {formatCompactRupiah(totalLower)}
          </span>
          <Mono tone="teal">Konservatif 4 pekan</Mono>
        </div>
      </div>

      {/* Inset Multi-Series Liveline Stage */}
      <div className="overflow-hidden rounded-[15px] bg-[#F6F4F1]/90 dark:bg-[#171A17] border border-black/6 dark:border-white/8">
        <div className="flex items-center justify-between border-b border-black/6 dark:border-white/8 px-3 py-1.5">
          <span className={`text-[11px] tabular-nums ${mutedText}`}>
            Rentang residual holdout 90%
          </span>
          <span className={`rounded-full bg-black/8 dark:bg-white/10 px-2 py-0.5 text-[10px] font-semibold ${mutedText}`}>
            4 Pekan
          </span>
        </div>
        <div
          className="insight-chart-stage relative h-[156px] w-full"
          onPointerDown={(e) => setHoverIndex(chartIndexFromPointer(e, pointCount))}
          onPointerMove={(e) => setHoverIndex(chartIndexFromPointer(e, pointCount))}
          onPointerLeave={() => setHoverIndex(null)}
          onPointerCancel={() => setHoverIndex(null)}
          onPointerUp={() => setHoverIndex(null)}
        >
          <Liveline
            data={[]}
            value={0}
            series={chartSeries}
            theme={dark ? 'dark' : 'light'}
            grid={false}
            pulse={false}
            window={42}
            paused
            scrub={false}
            cursor="default"
            lineWidth={2.25}
            padding={{ top: 34, right: 8, bottom: 18, left: 8 }}
            formatValue={formatCompactRupiah}
          />
          {hoverIndex !== null && pointCount > 1 && (
            <>
              <span
                className="insight-chart-cursor"
                style={{ left: `${(hoverIndex / (pointCount - 1)) * 100}%` }}
              />
              <span
                className="insight-chart-tooltip-anchor"
                style={{
                  left: `${Math.min(Math.max((hoverIndex / (pointCount - 1)) * 100, 28), 72)}%`,
                }}
              >
                <ChartTooltip
                  rows={[
                    {
                      label: 'Atas',
                      value: formatCompactRupiah(upperPoints[hoverIndex]?.value ?? 0),
                      color: '#F95C4B',
                    },
                    {
                      label: 'Bawah',
                      value: formatCompactRupiah(lowerPoints[hoverIndex]?.value ?? 0),
                      color: '#14B8A6',
                    },
                  ]}
                />
              </span>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

/* =========================================================================
 * SLIDE 3: Alokasi & Rekap Historis (Interactive Segmented AllocationCard)
 * ========================================================================= */
function RecapAllocationCard({
  recap,
  cardy = true,
}: {
  recap: DsRevenueRecapData;
  cardy?: boolean;
}) {
  const totalRev = Math.max(1, recap.pesanan_dikembalikan.pendapatan);
  const topItemPct = Math.min(95, Math.max(5, Number(((recap.alat_teratas.pendapatan / totalRev) * 100).toFixed(1))));
  const otherRev = Math.max(0, totalRev - recap.alat_teratas.pendapatan);
  const otherPct = Number((100 - topItemPct).toFixed(1));

  const segments = useMemo(
    () => [
      {
        id: 'top-item',
        code: 'TOP',
        label: recap.alat_teratas.nama_alat,
        pct: topItemPct,
        amount: formatRupiah(recap.alat_teratas.pendapatan),
        cls: 'bg-[#F95C4B]',
        tone: 'text-[#E63C3A] dark:text-[#FF7875]',
        detail: `${recap.alat_teratas.unit_disewa.toLocaleString('id-ID')} unit disewa — penyumbang pendapatan tertinggi dari kategori ${recap.kategori_teratas}.`,
      },
      {
        id: 'others',
        code: 'LAINNYA',
        label: 'Alat & Kategori Lainnya',
        pct: otherPct,
        amount: formatRupiah(otherRev),
        cls: 'bg-[#14B8A6]',
        tone: 'text-[#0F766E] dark:text-[#5EEAD4]',
        detail: `Gabungan sisa katalog dari ${recap.pesanan_dikembalikan.jumlah.toLocaleString('id-ID')} pesanan selesai (${recap.pesanan_dikembalikan.pelanggan_unik} pelanggan unik).`,
      },
    ],
    [recap, topItemPct, otherPct, otherRev]
  );

  const [selectedId, setSelectedId] = useState(segments[0].id);
  const active = segments.find((s) => s.id === selectedId) ?? segments[0];

  const mutedText = cardy ? 'text-[#57534E] dark:text-[#A8A49B]' : 'text-[var(--sabana-muted)]';
  const primaryText = cardy ? 'text-[#141414] dark:text-[#F4F2EE]' : 'text-[var(--sabana-ink)]';
  const surfaceClass = cardy
    ? 'rounded-[20px] bg-white/88 dark:bg-[#222622]/95 border border-black/6 dark:border-white/10 p-3.5'
    : 'rounded-[16px] bg-[var(--sabana-surface)] border border-[var(--sabana-border)] p-3.5';

  return (
    <div className={`${surfaceClass} space-y-3 tabular-nums`}>
      <div className="flex items-center justify-between gap-2">
        <span className={`flex items-center gap-1.5 text-[12px] font-bold ${primaryText}`}>
          <Award className="w-4 h-4 text-[#E63C3A]" />
          Kontribusi Rekap Sewa
        </span>
        <span className={`text-[10.5px] font-medium ${mutedText}`}>{recap.dasar_rekap}</span>
      </div>

      <div>
        <div className={`font-display text-[21px] font-extrabold tracking-[-0.02em] leading-tight ${primaryText}`}>
          {active.amount}
        </div>
        <div className={`text-[11px] mt-0.5 ${mutedText}`}>
          Total selesai: {formatRupiah(recap.pesanan_dikembalikan.pendapatan)} &middot; rata-rata{' '}
          {formatRupiah(Math.round(recap.pesanan_dikembalikan.rata_nilai_pesanan))}/nota
        </div>
      </div>

      {/* Interactive Segmented Bar */}
      <div
        className="flex h-8 gap-1 overflow-hidden rounded-full bg-black/8 dark:bg-white/10 p-1"
        role="group"
        aria-label="Kontribusi rekap sewa"
      >
        {segments.map((s) => (
          <button
            key={s.id}
            type="button"
            aria-pressed={selectedId === s.id}
            aria-label={`${s.label}: ${s.pct}%`}
            onClick={() => setSelectedId(s.id)}
            className={`relative h-full overflow-hidden rounded-full ${s.cls} transition-[opacity,transform] duration-300 active:scale-[0.98] cursor-pointer`}
            style={{
              width: `${s.pct}%`,
              opacity: selectedId === s.id ? 1 : 0.45,
              transitionTimingFunction: EASE,
            }}
          />
        ))}
      </div>

      {/* Segment Pill Switchers */}
      <div className="flex flex-wrap items-center gap-1.5">
        {segments.map((s) => (
          <button
            key={s.id}
            type="button"
            aria-pressed={selectedId === s.id}
            onClick={() => setSelectedId(s.id)}
            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
              selectedId === s.id
                ? 'bg-[#141414] text-[#FFFFFF] dark:bg-[#F4F2EE] dark:text-[#111111]'
                : `bg-black/6 dark:bg-white/8 ${mutedText}`
            }`}
          >
            <span className={`size-1.5 rounded-full ${s.cls}`} />
            <span>{s.code}</span>
            <span>{s.pct}%</span>
          </button>
        ))}
      </div>

      {/* Inspected Segment Detail Box */}
      <div className="rounded-[14px] bg-[#F6F4F1]/90 dark:bg-[#171A17] border border-black/6 dark:border-white/8 px-3 py-2.5 space-y-1">
        <div className="flex items-center justify-between gap-2">
          <span className={`text-[12px] font-bold truncate ${active.tone}`}>{active.label}</span>
          <span className={`text-[10px] font-semibold shrink-0 inline-flex items-center gap-1 ${mutedText}`}>
            <Package className="w-3 h-3" />
            {recap.kategori_teratas}
          </span>
        </div>
        <p className={`text-[11px] leading-relaxed ${mutedText}`}>{active.detail}</p>
        {recap.rentang_tanggal_ambil && (
          <p className={`text-[10px] ${mutedText} opacity-80`}>
            Rentang data: {recap.rentang_tanggal_ambil.mulai} s.d. {recap.rentang_tanggal_ambil.akhir}
          </p>
        )}
      </div>
    </div>
  );
}

/* =========================================================================
 * MAIN EXPORTED PANEL
 * ========================================================================= */
export const DsBusinessInsightPanel: React.FC<DsBusinessInsightPanelProps> = ({
  cardy = false,
  mode = 'full',
  onOpenDetail,
}) => {
  const dark = useDarkMode();
  const [data, setData] = useState<BusinessInsightData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [expanded, setExpanded] = useState(false);
  const [page, setPage] = useState(0);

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
    : 'rounded-[20px] glass-card text-[var(--sabana-ink)]';

  const innerSurfaceClass = cardy
    ? 'rounded-[18px] bg-white/85 dark:bg-[#232723]/92 border border-black/6 dark:border-white/10'
    : 'rounded-[14px] bg-[var(--sabana-surface-muted)] border border-[var(--sabana-border)]';

  const mutedText = cardy ? 'text-[#57534E] dark:text-[#A8A49B]' : 'text-[var(--sabana-muted)]';
  const primaryText = cardy ? 'text-[#141414] dark:text-[#F4F2EE]' : 'text-[var(--sabana-ink)]';
  const syntheticBadgeClass =
    'inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#FEF3C7] text-[#92400E] border border-[#F59E0B]/30 dark:bg-amber-500/15 dark:text-amber-200 dark:border-amber-400/25';

  const isSynthetic =
    (data?.dataSource || '').toLowerCase().includes('sintetis') ||
    (data?.forecast?.sumber_data || '').toLowerCase().includes('sintetis');

  const forecastWeeks = data?.forecast?.minggu ?? [];
  const total4wRevenue = forecastWeeks.reduce((sum, w) => sum + (Number(w.pendapatan) || 0), 0);
  const total4wUnits = forecastWeeks.reduce((sum, w) => sum + (Number(w.unit) || 0), 0);
  const recap = data?.revenueRecap;

  const sparkPoints = useMemo(() => {
    if (forecastWeeks.length < 2) return null;
    const vals = forecastWeeks.map((w) => w.pendapatan);
    const minV = Math.min(...vals);
    const maxV = Math.max(...vals);
    const range = maxV - minV || 1;
    return vals.map((v, i) => ({
      x: 6 + (i / (vals.length - 1)) * 64,
      y: 26 - ((v - minV) / range) * 18,
    }));
  }, [forecastWeeks]);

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
                        r="2.6"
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
              <div className="px-4 pb-4 pt-3.5 space-y-3 border-t border-black/8 dark:border-white/10">
                <ForecastTrendCard
                  weeks={forecastWeeks}
                  notes={data.forecast?.catatan}
                  dark={dark}
                  isSynthetic={isSynthetic}
                  showHeader={false}
                  cardy={cardy}
                />
                {onOpenDetail && (
                  <button
                    type="button"
                    onClick={onOpenDetail}
                    className="w-full h-10 px-4 rounded-full bg-[#141414] hover:bg-[#262626] dark:bg-[#F4F2EE] dark:hover:bg-[#FFFFFF] text-[#FFFFFF] dark:text-[#111111] text-[12px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                  >
                    <span>Lihat Insight &amp; Rekomendasi Lengkap</span>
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
  // MODE 2: LIVELINE INSIGHT CARDS CAROUSEL (Halaman Insight Bisnis)
  // =========================================================================
  const slides = useMemo(() => {
    const list: {
      key: string;
      prose: React.ReactNode;
      pill: string;
      render: () => React.ReactNode;
    }[] = [
      {
        key: 'forecast',
        prose:
          forecastWeeks.length > 0 ? (
            <>
              Proyeksi <Entity name="4 Minggu" tone="bg-[#E63C3A]" /> menunjukkan estimasi{' '}
              <Mono tone="coral">{formatCompactRupiah(total4wRevenue)}</Mono> dari{' '}
              <Mono tone="teal">{total4wUnits} unit</Mono> sewa.
            </>
          ) : (
            <>Data proyeksi 4 minggu dari tim Data Science belum tersedia di server.</>
          ),
        pill: 'Bandingkan rentang optimis & konservatif →',
        render: () => (
          <ForecastTrendCard
            weeks={forecastWeeks}
            notes={data?.forecast?.catatan}
            dark={dark}
            isSynthetic={isSynthetic}
            cardy={cardy}
          />
        ),
      },
      {
        key: 'range',
        prose:
          forecastWeeks.length > 0 ? (
            <>
              Rentang kepercayaan <Entity name="90% Holdout" tone="bg-[#14B8A6]" /> membantu
              menyiapkan stok puncak tanpa kelebihan pengadaan.
            </>
          ) : (
            <>Rentang batas atas &amp; bawah menunggu data prediksi dari server.</>
          ),
        pill: recap ? 'Lihat kontribusi alat & kategori teratas →' : 'Kembali ke tren prediksi →',
        render: () => <ForecastRangeCompareCard weeks={forecastWeeks} dark={dark} cardy={cardy} />,
      },
    ];

    if (recap) {
      list.push({
        key: 'allocation',
        prose: (
          <>
            Kategori <Entity name={recap.kategori_teratas} tone="bg-[#F95C4B]" /> memimpin rekap
            dengan <span className={`font-semibold ${primaryText}`}>{recap.alat_teratas.nama_alat}</span>{' '}
            sebagai alat terlaris.
          </>
        ),
        pill: 'Kembali ke grafik prediksi 4 minggu →',
        render: () => <RecapAllocationCard recap={recap} cardy={cardy} />,
      });
    }

    return list;
  }, [forecastWeeks, total4wRevenue, total4wUnits, data?.forecast?.catatan, dark, isSynthetic, cardy, recap, primaryText]);

  const safePage = page % Math.max(1, slides.length);
  const currentSlide = slides[safePage];

  const move = (dir: -1 | 1) => {
    setPage((curr) => (curr + dir + slides.length) % slides.length);
  };

  return (
    <div aria-label="Analitik dan Prediksi Sewa" className="space-y-3.5">
      {/* CAROUSEL INSIGHT CARD (Liveline-powered) */}
      <section className={`${shellClass} p-4 sm:p-5 space-y-3`}>
        {/* Pager Header: "Insights N  ‹ ›  ↻" */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 flex-wrap min-w-0">
            <span className="inline-flex items-baseline gap-1.5">
              <h2 className={`font-display text-[15px] font-extrabold tracking-[-0.015em] ${primaryText}`}>
                Insights
              </h2>
              <span className={`text-[13px] font-semibold tabular-nums ${mutedText}`}>
                {safePage + 1}/{slides.length}
              </span>
            </span>
            {isSynthetic && (
              <span className={syntheticBadgeClass}>Data Sintetis &middot; Prediksi</span>
            )}
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              aria-label="Insight sebelumnya"
              onClick={() => move(-1)}
              className="w-7 h-7 rounded-full bg-black/6 dark:bg-white/10 hover:bg-black/12 dark:hover:bg-white/16 flex items-center justify-center transition-all active:scale-95 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              aria-label="Insight berikutnya"
              onClick={() => move(1)}
              className="w-7 h-7 rounded-full bg-black/6 dark:bg-white/10 hover:bg-black/12 dark:hover:bg-white/16 flex items-center justify-center transition-all active:scale-95 cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => void fetchInsights()}
              disabled={loading}
              aria-label="Segarkan Analitik"
              title="Segarkan data"
              className="w-7 h-7 rounded-full bg-[#141414] text-[#FFFFFF] dark:bg-[#F4F2EE] dark:text-[#111111] flex items-center justify-center transition-all active:scale-95 cursor-pointer disabled:opacity-50 ml-0.5"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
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
            <div className="h-4 w-3/4 rounded-md bg-black/8 dark:bg-white/10" />
            <div className="h-[240px] rounded-[20px] bg-black/8 dark:bg-white/10" />
          </div>
        )}

        {data && !error && currentSlide && (
          <div className="space-y-3">
            {/* Contextual Prose */}
            <p className={`text-[12.5px] leading-relaxed ${mutedText}`}>{currentSlide.prose}</p>

            {/* Active Visualization Card */}
            <div>{currentSlide.render()}</div>

            {/* Bottom Action Pill + Slide Dots */}
            <div className="flex items-center justify-between gap-2 pt-0.5">
              <button
                type="button"
                onClick={() => move(1)}
                className="rounded-full bg-white/85 dark:bg-[#232723] border border-black/8 dark:border-white/10 px-3.5 py-1.5 text-left text-[11.5px] font-semibold text-[#141414] dark:text-[#F4F2EE] hover:opacity-85 transition-opacity cursor-pointer truncate"
              >
                {currentSlide.pill}
              </button>

              <div className="flex items-center gap-1.5 shrink-0" aria-hidden="true">
                {slides.map((s, idx) => (
                  <button
                    key={s.key}
                    type="button"
                    onClick={() => setPage(idx)}
                    className={`h-1.5 rounded-full transition-all cursor-pointer ${
                      idx === safePage
                        ? 'w-4 bg-[#E63C3A]'
                        : 'w-1.5 bg-black/20 dark:bg-white/25'
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>
        )}
      </section>

      {/* REKOMENDASI OPERASIONAL (Always Scannable Below Carousel) */}
      {data && !error && data.insights.length > 0 && (
        <section aria-label="Rekomendasi Operasional" className={`${shellClass} p-4 sm:p-5 space-y-3`}>
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="w-7 h-7 rounded-full bg-[#E63C3A]/12 text-[#E63C3A] flex items-center justify-center shrink-0">
                <Lightbulb className="w-3.5 h-3.5" />
              </span>
              <h3 className={`text-[13.5px] font-bold tracking-[-0.01em] ${primaryText}`}>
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
