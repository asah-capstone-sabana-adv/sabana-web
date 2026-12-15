import React, { useId, useMemo } from 'react';
import { TrendingUp } from 'lucide-react';
import { Cell, Pie, PieChart } from 'recharts';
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

export interface StockDistributionPieProps {
  ready: number;
  inUse: number;
  dirty: number;
  washing: number;
  damaged: number;
  totalAsset: number;
  availabilityRate: number;
  compact?: boolean;
  variant?: 'sabana-light' | 'sabana-dark';
  onDetailClick?: () => void;
}

const sabanaChartConfig = {
  units: {
    label: 'Unit',
  },
  ready: {
    label: 'Ready',
    color: '#000000',
  },
  inUse: {
    label: 'Disewa',
    color: '#F95C4B',
  },
  dirty: {
    label: 'Kotor',
    color: '#E4DED2',
  },
  washing: {
    label: 'Dicuci',
    color: '#9E9B95',
  },
  damaged: {
    label: 'Rusak',
    color: '#D93829',
  },
} satisfies ChartConfig;

type StatusKey = 'ready' | 'inUse' | 'dirty' | 'washing' | 'damaged';

const SABANA_STOCK_GRADIENTS: Record<
  'light' | 'dark',
  Record<StatusKey, [string, string, string]>
> = {
  light: {
    ready: ['#111B14', '#3D6F52', '#5FA079'],
    inUse: ['#8A5E0F', '#B47B15', '#D9A441'],
    dirty: ['#F1ECDF', '#DDD5C4', '#C4B9A3'],
    washing: ['#93A698', '#74897B', '#586B5E'],
    damaged: ['#8F1F1F', '#C22D2D', '#F0665A'],
  },
  dark: {
    ready: ['#2E5F45', '#4A8A67', '#A8CBB3'],
    inUse: ['#B47B15', '#E5B567', '#F3D49B'],
    dirty: ['#5E6B60', '#93A698', '#D6E2D9'],
    washing: ['#44544A', '#64786C', '#8FA395'],
    damaged: ['#C22D2D', '#F06A6A', '#FFA59B'],
  },
};

export const StockDistributionPieChart: React.FC<StockDistributionPieProps> = ({
  ready,
  inUse,
  dirty,
  washing,
  damaged,
  totalAsset,
  availabilityRate,
  compact = false,
  variant = 'sabana-dark',
  onDetailClick,
}) => {
  const isDark = variant === 'sabana-dark';

  const gradientId = `sabana-stock-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const gradientStops = SABANA_STOCK_GRADIENTS[isDark ? 'dark' : 'light'];

  const chartData = useMemo(() => {
    const values: Record<StatusKey, number> = {
      ready,
      inUse,
      dirty,
      washing,
      damaged,
    };
    const raw = (Object.keys(values) as StatusKey[]).map((status) => ({
      status,
      units: values[status],
      fill: gradientStops[status][1],
    }));
    const nonZero = raw.filter((item) => item.units > 0);
    return nonZero.length > 0
      ? nonZero
      : [
          {
            status: 'ready' as StatusKey,
            units: 0,
            fill: gradientStops.ready[1],
          },
        ];
  }, [ready, inUse, dirty, washing, damaged, gradientStops]);

  return (
    <Card
      className={`flex flex-col shadow-xs ${isDark
        ? 'rounded-[22px] sabana-ambient-card border-white/10 text-[#F5F4F1]'
        : 'rounded-[22px] sabana-ambient-card border-black/[0.06] text-[#141414] shadow-[0_2px_10px_rgba(20,20,20,0.04)]'
        }`}
    >
      <CardHeader className={compact ? 'items-center pb-0 pt-4 px-4' : 'items-center pb-0'}>
        <div className="w-full flex items-start justify-between gap-2">
          <div>
            <CardTitle className={`font-editorial font-medium ${compact ? 'text-[17px]' : 'text-[18px]'}`}>
              Distribusi Kondisi Stok
            </CardTitle>
            <CardDescription
              className={`text-xs mt-0.5 ${isDark ? 'text-[#8E8E93]' : 'text-[#6E6A63]'}`}
            >
              Master Data · {totalAsset} Total Unit Aset
            </CardDescription>
          </div>
          {onDetailClick && (
            <button
              type="button"
              onClick={onDetailClick}
              className={`px-3 py-1 rounded-full text-xs font-semibold transition-colors cursor-pointer shrink-0 ${isDark
                ? 'bg-[#2C2C2E] hover:bg-[#3A3A3C] text-[#FFFFFF]'
                : 'bg-[#EFEAE2] hover:bg-[#E4DED2] text-[#141414]'
                }`}
            >
              Kelola &rsaquo;
            </button>
          )}
        </div>
      </CardHeader>

      <CardContent className="flex-1 pb-0">
        <ChartContainer
          config={sabanaChartConfig}
          className="mx-auto aspect-square max-h-[240px] pb-0 [&_.recharts-pie-label-text]:text-[11px] [&_.recharts-pie-label-text]:font-semibold [&_.recharts-pie-label-text]:fill-foreground"
        >
          <PieChart>
            <defs>
              {(Object.keys(gradientStops) as StatusKey[]).map((status) => (
                <linearGradient
                  key={status}
                  id={`${gradientId}-${status}`}
                  x1="0"
                  y1="0"
                  x2="1"
                  y2="1"
                >
                  {gradientStops[status].map((stopColor, index) => (
                    <stop
                      key={`${status}-${index}`}
                      offset={`${(index / (gradientStops[status].length - 1)) * 100}%`}
                      stopColor={stopColor}
                    />
                  ))}
                </linearGradient>
              ))}
            </defs>
            <ChartTooltip content={<ChartTooltipContent hideLabel nameKey="status" />} />
            <Pie
              data={chartData}
              dataKey="units"
              nameKey="status"
              innerRadius={48}
              outerRadius={82}
              paddingAngle={2}
              cornerRadius={6}
              label
              strokeWidth={1.5}
            >
              {chartData.map((item) => (
                <Cell
                  key={item.status}
                  fill={`url(#${gradientId}-${item.status})`}
                />
              ))}
            </Pie>
          </PieChart>
        </ChartContainer>
      </CardContent>

      <CardFooter className="flex-col gap-2 text-xs pt-2">
        <div className="flex items-center gap-2 leading-none font-medium tabular-nums text-foreground">
          <span>{availabilityRate}% unit siap disewa hari ini</span>
          <TrendingUp className="h-3.5 w-3.5 text-[var(--sabana-growth)] dark:text-[#C7CBB8]" />
        </div>
        <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 leading-none tabular-nums text-muted-foreground">
          <span>Ready {ready}</span>
          <span>&bull;</span>
          <span>Disewa {inUse}</span>
          <span>&bull;</span>
          <span>Kotor {dirty}</span>
          <span>&bull;</span>
          <span>Dicuci {washing}</span>
          <span>&bull;</span>
          <span>Rusak {damaged}</span>
        </div>
      </CardFooter>
    </Card>
  );
};
