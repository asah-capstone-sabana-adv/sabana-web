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
  variant?: 'default' | 'cardy' | 'mountain-glass' | 'mountain-glass-dark' | 'apple-ios' | 'apple-ios-dark';
  onDetailClick?: () => void;
}

const defaultChartConfig = {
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

const cardyChartConfig = {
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

const mountainGlassChartConfig = {
  units: {
    label: 'Unit',
  },
  ready: {
    label: 'Ready',
    color: '#0D2B2A',
  },
  inUse: {
    label: 'Disewa',
    color: '#2A7B76',
  },
  dirty: {
    label: 'Kotor',
    color: '#9BB4B2',
  },
  washing: {
    label: 'Dicuci',
    color: '#5B7E7C',
  },
  damaged: {
    label: 'Rusak',
    color: '#E63C3A',
  },
} satisfies ChartConfig;

const mountainGlassDarkChartConfig = {
  units: {
    label: 'Unit',
  },
  ready: {
    label: 'Ready',
    color: '#2DD4BF',
  },
  inUse: {
    label: 'Disewa',
    color: '#F59E0B',
  },
  dirty: {
    label: 'Kotor',
    color: '#7CA3A0',
  },
  washing: {
    label: 'Dicuci',
    color: '#4B6E6C',
  },
  damaged: {
    label: 'Rusak',
    color: '#F87171',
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
  variant = 'default',
  onDetailClick,
}) => {
  const isAppleIos = variant === 'apple-ios' || variant === 'apple-ios-dark';
  const isAppleIosDark = variant === 'apple-ios-dark';
  const isCardy = variant === 'cardy';
  const isMountainGlass =
    variant === 'mountain-glass' || variant === 'mountain-glass-dark';
  const isMgDark = variant === 'mountain-glass-dark';
  const useModernDonut = isCardy || isMountainGlass || isAppleIos;

  const activeConfig = isMountainGlass
    ? isMgDark
      ? mountainGlassDarkChartConfig
      : mountainGlassChartConfig
    : isCardy || isAppleIos
      ? cardyChartConfig
      : defaultChartConfig;

  const chartData = useMemo(() => {
    const raw = isMountainGlass
      ? isMgDark
        ? [
            { status: 'ready', units: ready, fill: '#2DD4BF' },
            { status: 'inUse', units: inUse, fill: '#F59E0B' },
            { status: 'dirty', units: dirty, fill: '#7CA3A0' },
            { status: 'washing', units: washing, fill: '#4B6E6C' },
            { status: 'damaged', units: damaged, fill: '#F87171' },
          ]
        : [
            { status: 'ready', units: ready, fill: '#0D2B2A' },
            { status: 'inUse', units: inUse, fill: '#2A7B76' },
            { status: 'dirty', units: dirty, fill: '#9BB4B2' },
            { status: 'washing', units: washing, fill: '#5B7E7C' },
            { status: 'damaged', units: damaged, fill: '#E63C3A' },
          ]
      : isAppleIos
        ? [
            { status: 'ready', units: ready, fill: isAppleIosDark ? '#9BA02A' : '#666533' },
            { status: 'inUse', units: inUse, fill: isAppleIosDark ? '#90A29E' : '#39423D' },
            { status: 'dirty', units: dirty, fill: isAppleIosDark ? '#A7A88D' : '#A7A88D' },
            { status: 'washing', units: washing, fill: isAppleIosDark ? '#5A402D' : '#5A402D' },
            { status: 'damaged', units: damaged, fill: isAppleIosDark ? '#F87171' : '#C22D2D' },
          ]
        : [
            { status: 'ready', units: ready, fill: isCardy ? 'var(--sabana-primary)' : 'var(--color-ready)' },
            { status: 'inUse', units: inUse, fill: isCardy ? '#F95C4B' : 'var(--color-inUse)' },
            { status: 'dirty', units: dirty, fill: isCardy ? '#C8BFA8' : 'var(--color-dirty)' },
            { status: 'washing', units: washing, fill: isCardy ? '#8C877E' : 'var(--color-washing)' },
            { status: 'damaged', units: damaged, fill: isCardy ? '#D93829' : 'var(--color-damaged)' },
          ];
    const nonZero = raw.filter((item) => item.units > 0);
    return nonZero.length > 0
      ? nonZero
      : [
          {
            status: 'ready',
            units: 0,
            fill: isMountainGlass
              ? isMgDark
                ? '#2DD4BF'
                : '#0D2B2A'
              : isAppleIos
                ? isAppleIosDark
                  ? '#9BA02A'
                  : '#666533'
                : isCardy
                  ? 'var(--sabana-primary)'
                  : 'var(--color-ready)',
          },
        ];
  }, [ready, inUse, dirty, washing, damaged, isCardy, isMountainGlass, isMgDark, isAppleIos, isAppleIosDark]);

  return (
    <Card
      className={`flex flex-col shadow-xs ${isAppleIos
        ? isAppleIosDark
          ? 'rounded-[22px] mira-ambient-card border-white/10 text-[#F5F4F1]'
          : 'rounded-[22px] mira-ambient-card border-black/[0.06] text-[#141414] shadow-[0_2px_10px_rgba(20,20,20,0.04)]'
        : isMountainGlass
          ? isMgDark
            ? 'rounded-[24px] bg-[#112428]/66 backdrop-blur-xl border-[#CEE8E5]/18 text-[#EEF6F5] shadow-[0_12px_28px_rgba(0,0,0,0.38)]'
            : 'rounded-[24px] bg-[#F0F8F7]/44 backdrop-blur-xl border-white/54 text-[#0D2423] shadow-[0_12px_28px_rgba(10,30,29,0.12)]'
          : isCardy
            ? 'border-black/8 bg-[#FFFFFF] text-[#000000] rounded-[24px]'
            : 'border-border bg-card text-card-foreground'
        }`}
    >
      <CardHeader className={compact ? 'items-center pb-0 pt-4 px-4' : 'items-center pb-0'}>
        <div className="w-full flex items-start justify-between gap-2">
          <div>
            <CardTitle className={isAppleIos ? `font-editorial font-medium ${compact ? 'text-[17px]' : 'text-[18px]'}` : compact ? 'text-[15px]' : 'text-base'}>
              Distribusi Kondisi Stok
            </CardTitle>
            <CardDescription
              className={`text-xs mt-0.5 ${isAppleIos
                ? isAppleIosDark
                  ? 'text-[#8E8E93]'
                  : 'text-[#6E6A63]'
                : isMountainGlass
                  ? isMgDark
                    ? 'text-[#9AB7B5]'
                    : 'text-[#294644]'
                  : isCardy
                    ? 'text-[#6E6A63]'
                    : ''
                }`}
            >
              Master Data · {totalAsset} Total Unit Aset
            </CardDescription>
          </div>
          {onDetailClick && (
            <button
              type="button"
              onClick={onDetailClick}
              className={`px-3 py-1 rounded-full text-xs font-semibold transition-colors cursor-pointer shrink-0 ${isAppleIos
                ? isAppleIosDark
                  ? 'bg-[#2C2C2E] hover:bg-[#3A3A3C] text-[#FFFFFF]'
                  : 'bg-[#EFEAE2] hover:bg-[#E4DED2] text-[#141414]'
                : isMountainGlass
                  ? isMgDark
                    ? 'bg-white/10 hover:bg-white/16 text-[#EEF6F5] border border-[#CEE8E5]/18'
                    : 'bg-white/36 hover:bg-white/52 text-[#0D2423] border border-white/54'
                  : isCardy
                    ? 'bg-[#E4DED2] hover:bg-[#DBD3C4] text-[#000000]'
                    : 'bg-muted hover:bg-accent text-foreground'
                }`}
            >
              Kelola &rsaquo;
            </button>
          )}
        </div>
      </CardHeader>

      <CardContent className="flex-1 pb-0">
        <ChartContainer
          config={activeConfig}
          className={`mx-auto aspect-square max-h-[240px] pb-0 [&_.recharts-pie-label-text]:text-[11px] [&_.recharts-pie-label-text]:font-semibold ${isMountainGlass
            ? isMgDark
              ? '[&_.recharts-pie-label-text]:fill-[#EEF6F5]'
              : '[&_.recharts-pie-label-text]:fill-[#0D2423]'
            : isCardy
              ? '[&_.recharts-pie-label-text]:fill-[#000000] dark:[&_.recharts-pie-label-text]:fill-[#F4F2EE]'
              : '[&_.recharts-pie-label-text]:fill-foreground'
            }`}
        >
          <PieChart>
            <ChartTooltip content={<ChartTooltipContent hideLabel nameKey="status" />} />
            <Pie
              data={chartData}
              dataKey="units"
              nameKey="status"
              innerRadius={useModernDonut ? 48 : 0}
              outerRadius={useModernDonut ? 82 : undefined}
              paddingAngle={useModernDonut ? 2 : 0}
              label
              strokeWidth={1.5}
            />
          </PieChart>
        </ChartContainer>
      </CardContent>

      <CardFooter className="flex-col gap-2 text-xs pt-2">
        <div
          className={`flex items-center gap-2 leading-none font-semibold tabular-nums ${isMountainGlass
            ? isMgDark
              ? 'text-[#EEF6F5]'
              : 'text-[#0D2423]'
            : isCardy
              ? 'text-[#000000]'
              : 'text-foreground font-medium'
            }`}
        >
          <span>{availabilityRate}% unit siap disewa hari ini</span>
          <TrendingUp
            className={`h-3.5 w-3.5 ${isMountainGlass
              ? isMgDark
                ? 'text-[#2DD4BF]'
                : 'text-[#1F7A72]'
              : isCardy
                ? 'text-[#F95C4B]'
                : 'text-[var(--sabana-growth)] dark:text-[#C7CBB8]'
              }`}
          />
        </div>
        <div
          className={`flex flex-wrap items-center justify-center gap-x-3 gap-y-1 leading-none tabular-nums ${isMountainGlass
            ? isMgDark
              ? 'text-[#9AB7B5]'
              : 'text-[#294644]'
            : isCardy
              ? 'text-[#6E6A63]'
              : 'text-muted-foreground'
            }`}
        >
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
