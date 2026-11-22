import React, { useMemo } from 'react';
import { Bar, BarChart, CartesianGrid, Rectangle, XAxis } from 'recharts';
import type { BarShapeProps } from 'recharts/types/cartesian/Bar';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '../ui/card';
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from '../ui/chart';
import { Button } from '../ui/button';
import { formatRupiah } from '../../utils/rentalAuth';

export interface RevenueTrendPoint {
  date: string;
  amount: number;
}

export interface RevenueInsightBarChartProps {
  trendEntries: [string, number][];
  totalActiveRevenue: number;
  recordedRevenue: number;
  activeOrderCount: number;
  topCategoryLabel?: string;
  compact?: boolean;
  onDetailClick?: () => void;
}

const CHART_PALETTE = [
  'var(--chart-2)',
  'var(--chart-1)',
  'var(--chart-3)',
  'var(--chart-2)',
  'var(--chart-1)',
  'var(--chart-4)',
  'var(--chart-2)',
];

const chartConfig = {
  amount: {
    label: 'Pendapatan',
    color: 'var(--chart-1)',
  },
} satisfies ChartConfig;

export const RevenueInsightBarChart: React.FC<RevenueInsightBarChartProps> = ({
  trendEntries,
  totalActiveRevenue,
  recordedRevenue,
  activeOrderCount,
  topCategoryLabel = 'Tenda & Carrier',
  compact = false,
  onDetailClick,
}) => {
  const { chartData, peakIndex } = useMemo(() => {
    let maxVal = -1;
    let maxIdx = 0;

    const mapped = trendEntries.map(([dateStr, val], idx) => {
      if (val >= maxVal) {
        maxVal = val;
        maxIdx = idx;
      }
      const shortLabel = dateStr.length >= 10 ? dateStr.slice(5).replace('-', '/') : dateStr;
      return {
        date: shortLabel,
        fullDate: dateStr,
        amount: val,
        fill: CHART_PALETTE[idx % CHART_PALETTE.length],
      };
    });

    return { chartData: mapped, peakIndex: maxIdx };
  }, [trendEntries]);

  return (
    <Card className="flex flex-col gap-4 rounded-2xl border-border bg-card text-card-foreground shadow-xs py-5">
      <CardHeader className="px-5 pb-0">
        <CardTitle className={compact ? 'text-[16px]' : 'text-lg'}>
          Business Insight
        </CardTitle>
        <CardDescription className="text-xs tabular-nums">
          {activeOrderCount} order aktif &middot; Tren {trendEntries.length || 0} hari terakhir
        </CardDescription>
      </CardHeader>

      <CardContent className="px-5 pb-0 space-y-4">
        {chartData.length === 0 ? (
          <div className="h-[150px] rounded-xl bg-muted/40 border border-border flex items-center justify-center text-xs text-muted-foreground">
            Belum ada transaksi sewa aktif
          </div>
        ) : (
          <ChartContainer
            config={chartConfig}
            className={compact ? 'aspect-auto h-[175px] min-h-[175px] w-full' : 'aspect-auto h-[205px] min-h-[205px] w-full'}
          >
            <BarChart accessibilityLayer data={chartData} margin={{ top: 6, left: 2, right: 2 }}>
              <CartesianGrid vertical={false} strokeDasharray="3 3" strokeOpacity={0.35} />
              <XAxis
                dataKey="date"
                tickLine={false}
                tickMargin={8}
                axisLine={false}
              />
              <ChartTooltip
                cursor={false}
                content={
                  <ChartTooltipContent
                    hideLabel
                    formatter={(value, _name, item) => {
                      const rawDate =
                        item?.payload && typeof item.payload.fullDate === 'string'
                          ? item.payload.fullDate
                          : '';
                      return (
                        <div className="flex items-center justify-between gap-3 w-full">
                          <span className="text-muted-foreground">{rawDate || 'Pendapatan'}</span>
                          <span className="font-mono font-semibold text-foreground tabular-nums">
                            {formatRupiah(Number(value || 0))}
                          </span>
                        </div>
                      );
                    }}
                  />
                }
              />
              <Bar
                dataKey="amount"
                strokeWidth={2}
                radius={8}
                shape={(props: BarShapeProps) => {
                  const isPeak = props.index === peakIndex;
                  const payloadFill =
                    (props.payload as { fill?: string } | undefined)?.fill || 'var(--chart-1)';
                  return isPeak ? (
                    <Rectangle
                      {...props}
                      fillOpacity={0.85}
                      stroke={payloadFill}
                      strokeDasharray={4}
                      strokeDashoffset={4}
                    />
                  ) : (
                    <Rectangle {...props} />
                  );
                }}
              />
            </BarChart>
          </ChartContainer>
        )}

        {/* 2-Column Bento Metric Cards (ala Contribution History) */}
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-xl bg-muted/70 border border-border/60 p-3.5 min-w-0">
            <div className="text-[10px] font-semibold tracking-wider uppercase text-muted-foreground">
              Pendapatan Aktif
            </div>
            <div className="mt-1.5 text-[15px] font-semibold text-foreground tabular-nums truncate">
              {formatRupiah(totalActiveRevenue)}
            </div>
            <div className="mt-0.5 text-[11px] text-muted-foreground tabular-nums truncate">
              Lunas {formatRupiah(recordedRevenue)}
            </div>
          </div>

          <div className="rounded-xl bg-muted/70 border border-border/60 p-3.5 min-w-0">
            <div className="text-[10px] font-semibold tracking-wider uppercase text-muted-foreground">
              Forecasting
            </div>
            <div className="mt-1.5 text-[15px] font-semibold text-foreground truncate">
              {topCategoryLabel}
            </div>
            <div className="mt-0.5 text-[11px] text-muted-foreground truncate">
              Permintaan tertinggi
            </div>
          </div>
        </div>
      </CardContent>

      {onDetailClick && (
        <CardFooter className="px-5 pt-0">
          <Button
            type="button"
            onClick={onDetailClick}
            className="w-full h-10 rounded-full bg-foreground text-background hover:bg-foreground/90 font-medium text-[13px]"
          >
            Lihat Laporan Lengkap
          </Button>
        </CardFooter>
      )}
    </Card>
  );
};
