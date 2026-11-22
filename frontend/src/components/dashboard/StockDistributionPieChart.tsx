import React, { useMemo } from 'react';
import { TrendingUp } from 'lucide-react';
import { Pie, PieChart } from 'recharts';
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
  onDetailClick?: () => void;
}

const chartConfig = {
  units: {
    label: 'Unit',
  },
  ready: {
    label: 'Ready',
    color: 'var(--chart-1)',
  },
  inUse: {
    label: 'Disewa',
    color: 'var(--chart-2)',
  },
  dirty: {
    label: 'Kotor',
    color: 'var(--chart-3)',
  },
  washing: {
    label: 'Dicuci',
    color: 'var(--chart-4)',
  },
  damaged: {
    label: 'Rusak',
    color: 'var(--chart-5)',
  },
} satisfies ChartConfig;

export const StockDistributionPieChart: React.FC<StockDistributionPieProps> = ({
  ready,
  inUse,
  dirty,
  washing,
  damaged,
  totalAsset,
  availabilityRate,
  compact = false,
  onDetailClick,
}) => {
  const chartData = useMemo(() => {
    const raw = [
      { status: 'ready', units: ready, fill: 'var(--color-ready)' },
      { status: 'inUse', units: inUse, fill: 'var(--color-inUse)' },
      { status: 'dirty', units: dirty, fill: 'var(--color-dirty)' },
      { status: 'washing', units: washing, fill: 'var(--color-washing)' },
      { status: 'damaged', units: damaged, fill: 'var(--color-damaged)' },
    ];
    const nonZero = raw.filter((item) => item.units > 0);
    return nonZero.length > 0 ? nonZero : [{ status: 'ready', units: 0, fill: 'var(--color-ready)' }];
  }, [ready, inUse, dirty, washing, damaged]);

  return (
    <Card className="flex flex-col border-border bg-card text-card-foreground shadow-xs">
      <CardHeader className={compact ? 'items-center pb-0 pt-4 px-4' : 'items-center pb-0'}>
        <div className="w-full flex items-start justify-between gap-2">
          <div>
            <CardTitle className={compact ? 'text-[15px]' : 'text-base'}>
              Distribusi Kondisi Stok
            </CardTitle>
            <CardDescription className="text-xs mt-0.5">
              Master Data · {totalAsset} Total Unit Aset
            </CardDescription>
          </div>
          {onDetailClick && (
            <button
              type="button"
              onClick={onDetailClick}
              className="px-2.5 py-1 rounded-lg bg-muted hover:bg-accent text-xs font-medium text-foreground transition-colors cursor-pointer shrink-0"
            >
              Kelola &rsaquo;
            </button>
          )}
        </div>
      </CardHeader>

      <CardContent className="flex-1 pb-0">
        <ChartContainer
          config={chartConfig}
          className="mx-auto aspect-square max-h-[240px] pb-0 [&_.recharts-pie-label-text]:fill-foreground [&_.recharts-pie-label-text]:text-[11px] [&_.recharts-pie-label-text]:font-medium"
        >
          <PieChart>
            <ChartTooltip content={<ChartTooltipContent hideLabel nameKey="status" />} />
            <Pie
              data={chartData}
              dataKey="units"
              nameKey="status"
              label
              strokeWidth={1.5}
            />
          </PieChart>
        </ChartContainer>
      </CardContent>

      <CardFooter className="flex-col gap-2 text-xs pt-2">
        <div className="flex items-center gap-2 leading-none font-medium text-foreground tabular-nums">
          <span>{availabilityRate}% unit siap disewa hari ini</span>
          <TrendingUp className="h-3.5 w-3.5 text-[var(--sabana-growth)] dark:text-[#C7CBB8]" />
        </div>
        <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 leading-none text-muted-foreground tabular-nums">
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
