export type StockAnimActionKey =
  | 'markDirtyToWash'
  | 'kotorToCuci'
  | 'cuciToReady'
  | 'markDamagedToRepair'
  | 'rusakToPerbaiki'
  | 'perbaikiToReady'
  | 'afkirKotor'
  | 'afkirRusak'
  | 'assetIncrement'
  | 'assetDecrement';

export type ConditionLedgerLabel =
  | 'Ready'
  | 'Siap'
  | 'Ambil'
  | 'Afkir'
  | 'Kotor'
  | 'Cuci'
  | 'Rusak'
  | 'Servis';

export type StockAnimTone = 'emerald' | 'sky' | 'amber' | 'rose';

export interface StockCountSnapshot {
  totalStock: number;
  stockReady: number;
  stockDirty: number;
  stockWashing: number;
  stockDamaged: number;
  stockRepairing: number;
  stockDiscarded: number;
}

export interface StockActionAnimSpec {
  key: StockAnimActionKey;
  title: string;
  tone: StockAnimTone;
  sourceBox: ConditionLedgerLabel | null;
  targetBox: ConditionLedgerLabel | null;
  pipelineFlow: { pipelineId: 'cleaning' | 'repair'; arrowIndex: 0 | 1 } | null;
}

export const STOCK_ANIM_DURATION_MS = 1350;
export const STOCK_ANIM_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export const STOCK_TONE_TOKENS: Record<
  StockAnimTone,
  {
    bar: string;
    cellTintLight: string;
    cellTintDark: string;
    deltaTextLight: string;
    deltaTextDark: string;
    arrowInk: string;
  }
> = {
  emerald: {
    bar: 'bg-[#0D9488]',
    cellTintLight: 'bg-[#0D9488]/10',
    cellTintDark: 'bg-[#2DD4BF]/14',
    deltaTextLight: 'text-[#0F766E]',
    deltaTextDark: 'text-[#5EEAD4]',
    arrowInk: 'text-[#0D9488]',
  },
  sky: {
    bar: 'bg-[#0284C7]',
    cellTintLight: 'bg-[#0284C7]/10',
    cellTintDark: 'bg-[#38BDF8]/14',
    deltaTextLight: 'text-[#0369A1]',
    deltaTextDark: 'text-[#7DD3FC]',
    arrowInk: 'text-[#0284C7]',
  },
  amber: {
    bar: 'bg-[#D97706]',
    cellTintLight: 'bg-[#D97706]/10',
    cellTintDark: 'bg-[#FBBF24]/14',
    deltaTextLight: 'text-[#B45309]',
    deltaTextDark: 'text-[#FCD34D]',
    arrowInk: 'text-[#D97706]',
  },
  rose: {
    bar: 'bg-[#DC2626]',
    cellTintLight: 'bg-[#DC2626]/10',
    cellTintDark: 'bg-[#F95C4B]/14',
    deltaTextLight: 'text-[#B91C1C]',
    deltaTextDark: 'text-[#FCA5A5]',
    arrowInk: 'text-[#DC2626]',
  },
};

export const STOCK_ACTION_ANIM_SPECS: Record<StockAnimActionKey, StockActionAnimSpec> = {
  markDirtyToWash: {
    key: 'markDirtyToWash',
    title: 'Ditandai kotor',
    tone: 'amber',
    sourceBox: 'Ready',
    targetBox: 'Kotor',
    pipelineFlow: null,
  },
  kotorToCuci: {
    key: 'kotorToCuci',
    title: 'Mulai dicuci',
    tone: 'sky',
    sourceBox: 'Kotor',
    targetBox: 'Cuci',
    pipelineFlow: { pipelineId: 'cleaning', arrowIndex: 0 },
  },
  cuciToReady: {
    key: 'cuciToReady',
    title: 'Selesai dicuci',
    tone: 'emerald',
    sourceBox: 'Cuci',
    targetBox: 'Ready',
    pipelineFlow: { pipelineId: 'cleaning', arrowIndex: 1 },
  },
  markDamagedToRepair: {
    key: 'markDamagedToRepair',
    title: 'Ditandai rusak',
    tone: 'rose',
    sourceBox: 'Ready',
    targetBox: 'Rusak',
    pipelineFlow: null,
  },
  rusakToPerbaiki: {
    key: 'rusakToPerbaiki',
    title: 'Masuk servis',
    tone: 'amber',
    sourceBox: 'Rusak',
    targetBox: 'Servis',
    pipelineFlow: { pipelineId: 'repair', arrowIndex: 0 },
  },
  perbaikiToReady: {
    key: 'perbaikiToReady',
    title: 'Selesai diservis',
    tone: 'emerald',
    sourceBox: 'Servis',
    targetBox: 'Ready',
    pipelineFlow: { pipelineId: 'repair', arrowIndex: 1 },
  },
  afkirKotor: {
    key: 'afkirKotor',
    title: 'Unit kotor diafkir',
    tone: 'rose',
    sourceBox: 'Kotor',
    targetBox: 'Afkir',
    pipelineFlow: null,
  },
  afkirRusak: {
    key: 'afkirRusak',
    title: 'Unit rusak diafkir',
    tone: 'rose',
    sourceBox: 'Rusak',
    targetBox: 'Afkir',
    pipelineFlow: null,
  },
  assetIncrement: {
    key: 'assetIncrement',
    title: 'Stok gudang ditambah',
    tone: 'emerald',
    sourceBox: null,
    targetBox: 'Ready',
    pipelineFlow: null,
  },
  assetDecrement: {
    key: 'assetDecrement',
    title: 'Stok gudang dikurangi',
    tone: 'rose',
    sourceBox: 'Ready',
    targetBox: null,
    pipelineFlow: null,
  },
};

export function isStockAnimActionKey(value: string): value is StockAnimActionKey {
  return Object.prototype.hasOwnProperty.call(STOCK_ACTION_ANIM_SPECS, value);
}

export function getStockActionAnimSpec(action: StockAnimActionKey): StockActionAnimSpec {
  return STOCK_ACTION_ANIM_SPECS[action];
}

export function resolveStockAssetAnimAction(delta: number): 'assetIncrement' | 'assetDecrement' {
  return delta >= 0 ? 'assetIncrement' : 'assetDecrement';
}

export function formatStockTransitionTicket(
  action: StockAnimActionKey,
  before: StockCountSnapshot
): string {
  const dec = (n: number) => Math.max(0, n - 1);
  const inc = (n: number) => Math.max(0, n) + 1;

  switch (action) {
    case 'markDirtyToWash':
      return `Ready ${before.stockReady} → ${dec(before.stockReady)} · Kotor ${before.stockDirty} → ${inc(before.stockDirty)}`;
    case 'kotorToCuci':
      return `Kotor ${before.stockDirty} → ${dec(before.stockDirty)} · Cuci ${before.stockWashing} → ${inc(before.stockWashing)}`;
    case 'cuciToReady':
      return `Cuci ${before.stockWashing} → ${dec(before.stockWashing)} · Ready ${before.stockReady} → ${inc(before.stockReady)}`;
    case 'markDamagedToRepair':
      return `Ready ${before.stockReady} → ${dec(before.stockReady)} · Rusak ${before.stockDamaged} → ${inc(before.stockDamaged)}`;
    case 'rusakToPerbaiki':
      return `Rusak ${before.stockDamaged} → ${dec(before.stockDamaged)} · Servis ${before.stockRepairing} → ${inc(before.stockRepairing)}`;
    case 'perbaikiToReady':
      return `Servis ${before.stockRepairing} → ${dec(before.stockRepairing)} · Ready ${before.stockReady} → ${inc(before.stockReady)}`;
    case 'afkirKotor':
      return `Kotor ${before.stockDirty} → ${dec(before.stockDirty)} · Afkir ${before.stockDiscarded} → ${inc(before.stockDiscarded)}`;
    case 'afkirRusak':
      return `Rusak ${before.stockDamaged} → ${dec(before.stockDamaged)} · Afkir ${before.stockDiscarded} → ${inc(before.stockDiscarded)}`;
    case 'assetIncrement':
      return `Total ${before.totalStock} → ${inc(before.totalStock)} · Ready ${before.stockReady} → ${inc(before.stockReady)}`;
    case 'assetDecrement':
      return `Total ${before.totalStock} → ${dec(before.totalStock)} · Ready ${before.stockReady} → ${dec(before.stockReady)}`;
  }
}
