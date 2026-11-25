import React, { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
} from 'recharts';
import {
  ArrowUp,
  ChevronDown,
  Download,
  MoreVertical,
  Pencil,
  Percent,
  Plus,
  RotateCw,
  Search,
  Send,
  SlidersHorizontal,
  Trash2,
  Zap,
} from 'lucide-react';
import { type OrderRecord } from '../../utils/systemDiagramLogic';
import { type OutdoorEquipment } from '../../utils/inventoryLogic';
import { formatRupiah } from '../../utils/rentalAuth';

export interface SabanaCardyBentoProps {
  overview: {
    totalAsset: number;
    totalReady: number;
    totalPrepared: number;
    totalInUse: number;
    totalDirty: number;
    totalWashing: number;
    totalDamaged: number;
    totalRepairing: number;
    availabilityRate: number;
    activeOrderCount: number;
    totalActiveRevenue: number;
    recordedRevenue: number;
  };
  dailyRecap: {
    totalPreparedOrders: number;
    totalUnitsOut: number;
    terlambat: OrderRecord[];
    ambil: OrderRecord[];
  };
  orders: OrderRecord[];
  equipmentList: OutdoorEquipment[];
  trendEntries: [string, number][];
  staffName: string;
  staffRole?: string;
  compact?: boolean;
  onQuickOrder?: () => void;
  onOpenAddEquipment?: () => void;
  onOpenOrders?: (searchQuery?: string) => void;
  onOpenStock?: (searchQuery?: string) => void;
  onOpenProfile?: () => void;
  onOpenDailyRecap?: () => void;
}

const formatCompactRupiah = (value: number): string => {
  if (value >= 1_000_000) {
    return `Rp ${(value / 1_000_000).toFixed(2).replace('.', ',')} Jt`;
  }
  if (value >= 1_000) {
    return `Rp ${Math.round(value / 1_000)} rb`;
  }
  return formatRupiah(value);
};

export const SabanaCardyBento: React.FC<SabanaCardyBentoProps> = ({
  overview,
  dailyRecap,
  orders,
  equipmentList,
  trendEntries,
  staffName,
  staffRole = 'Staff Gudang',
  compact = false,
  onQuickOrder,
  onOpenAddEquipment,
  onOpenOrders,
  onOpenStock,
  onOpenProfile,
  onOpenDailyRecap,
}) => {
  const [salesPeriod, setSalesPeriod] = useState<'Harian' | 'Mingguan'>('Harian');
  const [selectedPinIdx, setSelectedPinIdx] = useState<number | null>(null);
  const [quickDealIndex, setQuickDealIndex] = useState(0);
  const [quickSearch, setQuickSearch] = useState('');

  const staffInitials = useMemo(() => {
    const parts = staffName.trim().split(/\s+/).filter(Boolean);
    return parts.slice(0, 2).map((p) => p[0]?.toUpperCase() || '').join('') || 'SA';
  }, [staffName]);

  const lollipopData = useMemo(() => {
    if (trendEntries.length > 0) {
      const maxVal = Math.max(1, ...trendEntries.map(([, v]) => v));
      return trendEntries.slice(-6).map(([dateKey, value], idx) => ({
        label: dateKey.length >= 10 ? dateKey.slice(5, 10) : dateKey,
        value,
        heightPct: Math.max(22, Math.round((value / maxVal) * 100)),
        idx,
      }));
    }
    const fallback = [
      { label: 'Sen', value: 450000 },
      { label: 'Sel', value: 780000 },
      { label: 'Rab', value: 620000 },
      { label: 'Kam', value: 910000 },
      { label: 'Jum', value: 1240000 },
      { label: 'Sab', value: 1050000 },
    ];
    const maxVal = Math.max(...fallback.map((d) => d.value));
    return fallback.map((d, idx) => ({
      ...d,
      heightPct: Math.round((d.value / maxVal) * 100),
      idx,
    }));
  }, [trendEntries]);

  const activePinIdx =
    selectedPinIdx !== null && selectedPinIdx < lollipopData.length
      ? selectedPinIdx
      : Math.max(0, Math.floor(lollipopData.length / 2));

  const pendingOrders = useMemo(
    () => orders.filter((o) => o.status === 'Diajukan' || o.status === 'Disiapkan'),
    [orders]
  );

  const quickDealOrders = useMemo(() => {
    if (pendingOrders.length === 0) return [];
    const start = quickDealIndex % pendingOrders.length;
    const rotated = [...pendingOrders.slice(start), ...pendingOrders.slice(0, start)];
    return rotated.slice(0, 2);
  }, [pendingOrders, quickDealIndex]);

  const sparklineData = useMemo(() => {
    if (lollipopData.length >= 2) {
      return lollipopData.map((d) => ({ name: d.label, val: d.value }));
    }
    return [
      { name: 'H-3', val: Math.max(100000, overview.recordedRevenue * 0.6) },
      { name: 'H-2', val: Math.max(150000, overview.recordedRevenue * 0.8) },
      { name: 'H-1', val: Math.max(120000, overview.recordedRevenue * 0.72) },
      { name: 'Hari ini', val: Math.max(200000, overview.totalActiveRevenue) },
    ];
  }, [lollipopData, overview.recordedRevenue, overview.totalActiveRevenue]);

  const recentCustomers = useMemo(() => {
    const seen = new Set<string>();
    const list: { name: string; initials: string; receipt: string; amount: number }[] = [];
    for (const o of orders) {
      if (!seen.has(o.customerName)) {
        seen.add(o.customerName);
        const initials = o.customerName
          .trim()
          .split(/\s+/)
          .slice(0, 2)
          .map((w) => w[0]?.toUpperCase() || '')
          .join('') || 'PL';
        list.push({
          name: o.customerName,
          initials,
          receipt: o.receiptCode,
          amount: o.totalAmount,
        });
      }
      if (list.length >= 5) break;
    }
    return list;
  }, [orders]);

  const dotMatrixDays = useMemo(() => {
    const counts = Array.from({ length: 12 }, (_, idx) => {
      const orderHit = orders[idx];
      return {
        active: Boolean(orderHit && orderHit.status !== 'Batal'),
        label: orderHit ? orderHit.receiptCode : `Slot ${idx + 1}`,
      };
    });
    return counts;
  }, [orders]);

  const maintenanceCount =
    overview.totalDirty + overview.totalWashing + overview.totalDamaged + overview.totalRepairing;
  const pendingRevenue = Math.max(0, overview.totalActiveRevenue - overview.recordedRevenue);
  const netProfitRatio =
    overview.totalActiveRevenue > 0
      ? Math.min(100, Math.round((overview.recordedRevenue / overview.totalActiveRevenue) * 100))
      : overview.availabilityRate;

  const waveHeightsIncome = [28, 64, 42, 86, 54, 94, 36, 72, 48, 88, 60, 32];
  const waveHeightsCare = [34, 58, 42, 76, 48, 64, 30, 80, 44, 62, 38, 26];

  const handleQuickSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = quickSearch.trim();
    if (!q) return;
    if (q.toUpperCase().startsWith('ORD')) {
      onOpenOrders?.(q);
    } else {
      onOpenStock?.(q);
    }
  };

  return (
    <div className="space-y-3.5 text-[#000000]">
      {/* ROW 1: Profil Orbit + Tren Penyewaan Lollipop + Pesanan Cepat + Tim Basecamp */}
      <div className={`grid gap-3.5 ${compact ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-2 xl:grid-cols-12'}`}>
        {/* 1. Profil Gudang (Orbit Ring) */}
        <div className={`rounded-[24px] bg-[#FFFFFF] border border-black/6 p-5 flex flex-col justify-between shadow-[0_6px_24px_rgba(0,0,0,0.035)] ${compact ? '' : 'xl:col-span-3'}`}>
          <div className="flex items-center justify-between">
            <h3 className="font-display text-[15px] font-bold tracking-[-0.02em]">Profil Gudang</h3>
            <button
              type="button"
              onClick={onOpenProfile}
              aria-label="Buka pengaturan profil"
              className="w-7 h-7 rounded-full hover:bg-[#F6F4F1] flex items-center justify-center text-[#8C877E] cursor-pointer"
            >
              <MoreVertical className="w-4 h-4" />
            </button>
          </div>

          <div className="relative w-[164px] h-[164px] mx-auto my-2 flex items-center justify-center">
            <div className="absolute inset-0 rounded-full border border-black/[0.07]" />
            <div className="absolute inset-7 rounded-full border border-black/[0.07]" />
            <div className="w-14 h-14 rounded-full bg-[#E4DED2] text-[#000000] font-display text-[18px] font-extrabold flex items-center justify-center z-10 shadow-sm">
              {staffInitials}
            </div>
            <button
              type="button"
              onClick={onQuickOrder}
              title="AI Ekstraksi Pesanan"
              aria-label="AI Ekstraksi Pesanan"
              className="absolute top-2.5 left-1/2 -translate-x-1/2 w-8 h-8 rounded-full bg-[#000000] hover:bg-[#F95C4B] text-[#FFFFFF] flex items-center justify-center shadow-md transition-colors cursor-pointer"
            >
              <Zap className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onOpenOrders?.()}
              title="Kelola Pesanan"
              aria-label="Kelola Pesanan"
              className="absolute right-1 top-[56%] w-8 h-8 rounded-full bg-[#000000] hover:bg-[#F95C4B] text-[#FFFFFF] flex items-center justify-center shadow-md transition-colors cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={onOpenProfile}
              title="Edit Profil"
              aria-label="Edit Profil"
              className="absolute left-2 bottom-4 w-8 h-8 rounded-full bg-[#000000] hover:bg-[#F95C4B] text-[#FFFFFF] flex items-center justify-center shadow-md transition-colors cursor-pointer"
            >
              <Pencil className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* 2. Tren Penyewaan (Interactive Lollipop Pin Chart) */}
        <div className={`rounded-[24px] bg-[#FFFFFF] border border-black/6 p-5 flex flex-col justify-between shadow-[0_6px_24px_rgba(0,0,0,0.035)] ${compact ? '' : 'xl:col-span-4'}`}>
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-display text-[15px] font-bold tracking-[-0.02em]">Tren Penyewaan</h3>
            <button
              type="button"
              onClick={() => setSalesPeriod((prev) => (prev === 'Harian' ? 'Mingguan' : 'Harian'))}
              className="px-3 py-1 rounded-full bg-[#F6F4F1] hover:bg-[#E4DED2] text-[11px] font-semibold text-[#333333] inline-flex items-center gap-1 cursor-pointer transition-colors"
            >
              <span>{salesPeriod}</span>
              <ChevronDown className="w-3 h-3" />
            </button>
          </div>

          <div className="h-[155px] pt-8 px-2 flex items-end justify-between gap-2">
            {lollipopData.map((item) => {
              const isSelected = item.idx === activePinIdx;
              return (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => setSelectedPinIdx(item.idx)}
                  className="flex-1 h-full flex flex-col items-center justify-end gap-2 group cursor-pointer"
                >
                  <div
                    className={`w-[2px] relative transition-all ${
                      isSelected ? 'bg-[#F95C4B]' : 'bg-[#111111]/85 group-hover:bg-[#F95C4B]'
                    }`}
                    style={{ height: `${item.heightPct}%` }}
                  >
                    {isSelected && (
                      <span className="absolute -top-7 left-1/2 -translate-x-1/2 px-2.5 py-0.5 rounded-full bg-[#F95C4B] text-[#FFFFFF] text-[10px] font-bold whitespace-nowrap shadow-md tabular-nums">
                        {formatCompactRupiah(item.value)}
                      </span>
                    )}
                    <span
                      className={`absolute -top-1 left-1/2 -translate-x-1/2 rounded-full transition-all ${
                        isSelected ? 'w-2.5 h-2.5 bg-[#F95C4B]' : 'w-2 h-2 bg-[#000000]'
                      }`}
                    />
                  </div>
                  <span
                    className={`text-[10.5px] tabular-nums ${
                      isSelected ? 'font-bold text-[#000000]' : 'font-medium text-[#6E6A63]'
                    }`}
                  >
                    {item.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* 3. Pesanan Cepat (Quick Deal) */}
        <div className={`rounded-[24px] bg-[#FFFFFF] border border-black/6 p-5 flex flex-col justify-between shadow-[0_6px_24px_rgba(0,0,0,0.035)] ${compact ? '' : 'xl:col-span-3'}`}>
          <div className="flex items-center justify-between">
            <h3 className="font-display text-[15px] font-bold tracking-[-0.02em]">Pesanan Cepat</h3>
            <span className="px-2 py-0.5 rounded-full bg-[#F6F4F1] text-[10.5px] font-bold text-[#6E6A63] tabular-nums">
              {pendingOrders.length} antre
            </span>
          </div>

          <div className="space-y-2 my-3">
            {quickDealOrders.length === 0 ? (
              <div className="px-3.5 py-3 rounded-full border border-black/8 text-[11.5px] text-[#6E6A63] text-center">
                Semua pesanan sudah diproses
              </div>
            ) : (
              quickDealOrders.map((ord) => (
                <div
                  key={ord.id}
                  className="flex items-center gap-2.5 px-3 py-2 rounded-full border border-black/8 bg-[#FFFFFF]"
                >
                  <span className="w-7 h-7 rounded-full bg-[#000000] text-[#FFFFFF] text-[10px] font-bold flex items-center justify-center shrink-0">
                    {ord.customerName.slice(0, 2).toUpperCase()}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="text-[11.5px] font-bold text-[#000000] truncate">
                      {ord.customerName}
                    </div>
                    <div className="text-[10.5px] text-[#6E6A63] tabular-nums truncate">
                      {formatCompactRupiah(ord.totalAmount)} &middot; {ord.status}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setQuickDealIndex((prev) => prev + 1)}
              className="py-2 rounded-full bg-[#F6F4F1] hover:bg-[#E4DED2] text-[#6E6A63] text-[11.5px] font-semibold cursor-pointer transition-colors"
            >
              Lewati
            </button>
            <button
              type="button"
              onClick={() => onOpenOrders?.(quickDealOrders[0]?.receiptCode)}
              className="py-2 rounded-full bg-[#F95C4B] hover:bg-[#E8503F] text-[#FFFFFF] text-[11.5px] font-bold shadow-[0_6px_14px_rgba(249,92,75,0.28)] cursor-pointer transition-colors"
            >
              Proses
            </button>
          </div>
        </div>

        {/* 4. Tim Basecamp + Quick Search */}
        <div className={`flex flex-col gap-3 ${compact ? '' : 'xl:col-span-2'}`}>
          <div className="flex-1 rounded-[24px] bg-[#FFFFFF] border border-black/6 p-4 flex flex-col justify-between shadow-[0_6px_24px_rgba(0,0,0,0.035)]">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-[14px] font-bold tracking-[-0.02em]">Basecamp</h3>
              <button
                type="button"
                onClick={onOpenProfile}
                aria-label="Detail basecamp"
                className="text-[#8C877E] hover:text-[#000000] cursor-pointer"
              >
                <MoreVertical className="w-4 h-4" />
              </button>
            </div>
            <div className="flex items-center gap-2 px-2.5 py-1.5 rounded-full border border-black/8 my-2">
              <span className="w-5 h-5 rounded-full bg-[#E4DED2] text-[9.5px] font-bold flex items-center justify-center shrink-0">
                {staffInitials}
              </span>
              <span className="text-[11px] font-bold truncate">{staffName}</span>
            </div>
            <div className="text-[10px] font-semibold text-[#6E6A63] tracking-wide uppercase mb-2.5 truncate">
              {staffRole} &middot; Jombor
            </div>
            <button
              type="button"
              onClick={onQuickOrder}
              className="w-full py-2 rounded-full bg-[#F95C4B] hover:bg-[#E8503F] text-[#FFFFFF] text-[11.5px] font-bold cursor-pointer transition-colors"
            >
              + Tambah Order
            </button>
          </div>

          <form
            onSubmit={handleQuickSearchSubmit}
            className="rounded-full bg-[#FFFFFF] border border-black/6 px-3.5 py-2.5 flex items-center gap-2 shadow-[0_4px_16px_rgba(0,0,0,0.035)]"
          >
            <Search className="w-3.5 h-3.5 text-[#8C877E] shrink-0" />
            <input
              type="text"
              value={quickSearch}
              onChange={(e) => setQuickSearch(e.target.value)}
              placeholder="Cari alat / resi..."
              aria-label="Cari cepat alat atau resi"
              className="w-full bg-transparent text-[11.5px] text-[#000000] placeholder-[#8C877E] focus:outline-none"
            />
            <SlidersHorizontal className="w-3.5 h-3.5 text-[#8C877E] shrink-0" />
          </form>
        </div>
      </div>

      {/* ROW 2: Performa Gudang + 2 Action Bento Tiles + Pemasukan & Perawatan Waveforms */}
      <div className={`grid gap-3.5 ${compact ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-2 xl:grid-cols-12'}`}>
        {/* 5. Performa Gudang */}
        <div className={`rounded-[24px] bg-[#FFFFFF] border border-black/6 p-5 flex flex-col justify-between shadow-[0_6px_24px_rgba(0,0,0,0.035)] ${compact ? '' : 'xl:col-span-5'}`}>
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-display text-[15px] font-bold tracking-[-0.02em]">Performa Gudang</h3>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => onOpenStock?.()}
                aria-label="Kelola stok"
                className="w-8 h-8 rounded-full bg-[#F95C4B] hover:bg-[#E8503F] text-[#FFFFFF] flex items-center justify-center cursor-pointer transition-colors"
              >
                <Pencil className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={onOpenDailyRecap}
                aria-label="Buka rekap harian"
                className="w-8 h-8 rounded-full bg-[#000000] hover:bg-[#1E1E1E] text-[#FFFFFF] flex items-center justify-center cursor-pointer transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="my-4">
            <div className="flex items-baseline justify-between gap-2">
              <div>
                <span className="text-[11px] text-[#8C877E]">Omzet: </span>
                <span className="font-display text-[22px] font-extrabold tracking-[-0.03em] tabular-nums">
                  {formatCompactRupiah(overview.totalActiveRevenue)}
                </span>
              </div>
              <span className="text-[12px] font-bold text-[#F95C4B] tabular-nums">
                {overview.availabilityRate}% Siap
              </span>
            </div>

            <div className="grid grid-cols-4 gap-1 mt-3">
              <span className="h-2.5 rounded-full bg-[#F95C4B]" />
              <span className="h-2.5 rounded-full bg-[#FB8E82]" />
              <span className="h-2.5 rounded-full bg-[#FBC4BD]" />
              <span className="h-2.5 rounded-full bg-[#F0ECE6]" />
            </div>
          </div>

          <div className="flex items-center justify-between text-[11.5px] tabular-nums">
            <span className="font-bold flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[#000000]" />
              Gudang Jombor
            </span>
            <span className="text-[#8C877E]">
              Total Aset: <strong className="text-[#000000]">{overview.totalAsset} unit</strong>
            </span>
          </div>
        </div>

        {/* 6. Stacked Coral + Black Action Tiles */}
        <div className={`grid grid-cols-2 gap-3 ${compact ? '' : 'xl:col-span-2 xl:grid-cols-1'}`}>
          <button
            type="button"
            onClick={onOpenAddEquipment || (() => onOpenStock?.())}
            className="rounded-[22px] bg-[#F95C4B] hover:bg-[#E8503F] text-[#FFFFFF] p-4 flex flex-col items-center justify-center gap-1.5 shadow-[0_10px_24px_rgba(249,92,75,0.26)] cursor-pointer transition-colors min-h-[86px]"
          >
            <Plus className="w-5 h-5 stroke-[2.2]" />
            <span className="text-[11.5px] font-bold">Tambah Alat Baru</span>
          </button>
          <button
            type="button"
            onClick={onOpenDailyRecap || (() => onOpenOrders?.())}
            className="rounded-[22px] bg-[#000000] hover:bg-[#1E1E1E] text-[#FFFFFF] p-4 flex flex-col items-center justify-center gap-1.5 cursor-pointer transition-colors min-h-[86px]"
          >
            <Download className="w-4 h-4 stroke-[2.2]" />
            <span className="text-[11.5px] font-bold">Rekap Harian</span>
          </button>
        </div>

        {/* 7 & 8. Pemasukan & Perawatan Waveforms */}
        <div className={`grid grid-cols-2 gap-3.5 ${compact ? '' : 'xl:col-span-5'}`}>
          <div className="rounded-[24px] bg-[#FFFFFF] border border-black/6 p-4 flex flex-col justify-between shadow-[0_6px_24px_rgba(0,0,0,0.035)]">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-[14px] font-bold tracking-[-0.02em]">Pemasukan</h3>
              <span className="w-7 h-7 rounded-full bg-[#F6F4F1] text-[#F95C4B] flex items-center justify-center">
                <Percent className="w-3.5 h-3.5" />
              </span>
            </div>
            <div className="h-[68px] flex items-center justify-between gap-[3px] my-2">
              {waveHeightsIncome.map((h, i) => (
                <span
                  key={i}
                  style={{ height: `${h}%` }}
                  className="flex-1 rounded-full bg-[#F95C4B]"
                />
              ))}
            </div>
            <div className="rounded-full border border-black/8 py-2 px-3 text-center font-display text-[13.5px] font-extrabold tabular-nums">
              &#9650; {formatCompactRupiah(overview.recordedRevenue)}
            </div>
          </div>

          <div className="rounded-[24px] bg-[#FFFFFF] border border-black/6 p-4 flex flex-col justify-between shadow-[0_6px_24px_rgba(0,0,0,0.035)]">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-[14px] font-bold tracking-[-0.02em]">Perawatan</h3>
              <span className="w-7 h-7 rounded-full bg-[#F6F4F1] text-[#F95C4B] flex items-center justify-center">
                <Percent className="w-3.5 h-3.5" />
              </span>
            </div>
            <div className="h-[68px] flex items-center justify-between gap-[3px] my-2">
              {waveHeightsCare.map((h, i) => (
                <span
                  key={i}
                  style={{ height: `${h}%` }}
                  className="flex-1 rounded-full bg-[#D8D4CD]"
                />
              ))}
            </div>
            <div className="rounded-full border border-black/8 py-2 px-3 text-center font-display text-[13.5px] font-extrabold tabular-nums">
              &#9660; {maintenanceCount} Unit
            </div>
          </div>
        </div>
      </div>

      {/* ROW 3: Kas Aktif Sparkline + Transaksi Sewa Dot Matrix + Statistik Laba */}
      <div className={`grid gap-3.5 ${compact ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-2 xl:grid-cols-12'}`}>
        {/* 9. Kas Aktif (Recharts Area Sparkline) */}
        <div className={`rounded-[24px] bg-[#FFFFFF] border border-black/6 p-5 flex flex-col justify-between shadow-[0_6px_24px_rgba(0,0,0,0.035)] ${compact ? '' : 'xl:col-span-3'}`}>
          <div className="flex items-center justify-between">
            <h3 className="font-display text-[15px] font-bold tracking-[-0.02em]">Kas Aktif</h3>
            <span className="w-7 h-7 rounded-full bg-[#F6F4F1] text-[#6E6A63] flex items-center justify-center">
              <RotateCw className="w-3.5 h-3.5" />
            </span>
          </div>

          <div className="my-2">
            <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#000000] text-[#FFFFFF] text-[10px] font-bold mb-1">
              {overview.activeOrderCount} Order Aktif
            </span>
            <div className="h-[72px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={sparklineData} margin={{ top: 6, right: 4, bottom: 0, left: 4 }}>
                  <defs>
                    <linearGradient id="cardyCoralFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#F95C4B" stopOpacity={0.28} />
                      <stop offset="95%" stopColor="#F95C4B" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <RechartsTooltip
                    contentStyle={{
                      backgroundColor: '#000000',
                      border: 'none',
                      borderRadius: '999px',
                      padding: '4px 10px',
                      color: '#FFFFFF',
                      fontSize: '11px',
                    }}
                    formatter={(val) => [
                      formatCompactRupiah(Number(Array.isArray(val) ? val[0] : (val ?? 0))),
                      'Omzet',
                    ]}
                  />
                  <Area
                    type="monotone"
                    dataKey="val"
                    stroke="#F95C4B"
                    strokeWidth={2}
                    fill="url(#cardyCoralFill)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="rounded-full border border-black/8 py-2 px-4 text-center font-display text-[15px] font-extrabold tabular-nums">
            {formatCompactRupiah(overview.totalActiveRevenue)}
          </div>
        </div>

        {/* 10. Transaksi Sewa (Avatar Strip + Dot Matrix) */}
        <div className={`rounded-[24px] bg-[#FFFFFF] border border-black/6 p-5 flex flex-col justify-between shadow-[0_6px_24px_rgba(0,0,0,0.035)] ${compact ? '' : 'xl:col-span-4'}`}>
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-display text-[15px] font-bold tracking-[-0.02em]">Transaksi Sewa</h3>
            <button
              type="button"
              onClick={() => onOpenOrders?.()}
              className="px-3 py-1 rounded-full bg-[#F6F4F1] hover:bg-[#E4DED2] text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer transition-colors"
            >
              <span className="text-[#F95C4B] font-bold">+{orders.length}</span>
              <span>Penyewa</span>
            </button>
          </div>

          <div className="flex items-center gap-2 my-3 overflow-x-auto scrollbar-none">
            {recentCustomers.map((c, idx) => (
              <button
                key={c.receipt}
                type="button"
                onClick={() => onOpenOrders?.(c.receipt)}
                title={`${c.name} (${c.receipt})`}
                className={`w-8 h-8 rounded-full text-[10.5px] font-extrabold flex items-center justify-center shrink-0 cursor-pointer transition-transform hover:scale-105 ${
                  idx === 0 ? 'bg-[#000000] text-[#FFFFFF]' : 'bg-[#E4DED2] text-[#000000]'
                }`}
              >
                {c.initials}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-2 items-center">
            <div className="col-span-2 rounded-full bg-[#F6F4F1] px-2.5 py-1.5 text-center tabular-nums">
              <div className="text-[10.5px] font-extrabold text-[#000000]">
                {dailyRecap.totalPreparedOrders} Siap
              </div>
              <div className="text-[9px] text-[#8C877E]">{dailyRecap.totalUnitsOut} keluar</div>
            </div>
            {dotMatrixDays.map((dot, idx) => (
              <span
                key={idx}
                title={dot.label}
                className={`w-6 h-6 rounded-full mx-auto ${
                  dot.active ? 'bg-[#F95C4B]' : 'bg-[#F0ECE6]'
                }`}
              />
            ))}
          </div>
        </div>

        {/* 11. Statistik Laba */}
        <div className={`rounded-[24px] bg-[#FFFFFF] border border-black/6 p-5 flex flex-col justify-between shadow-[0_6px_24px_rgba(0,0,0,0.035)] ${compact ? '' : 'xl:col-span-5'}`}>
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-display text-[15px] font-bold tracking-[-0.02em]">Statistik Laba</h3>
            <div className="inline-flex items-center rounded-full bg-[#F6F4F1] p-0.5 text-[10.5px] font-bold tabular-nums">
              <span className="px-2.5 py-1 rounded-full bg-[#F95C4B] text-[#FFFFFF]">Target</span>
              <span className="px-2.5 text-[#000000]">{netProfitRatio}%</span>
            </div>
          </div>

          <div className="h-5 rounded-[6px] bg-[#F6F4F1] my-4 overflow-hidden flex">
            <div
              className="h-full"
              style={{
                width: `${Math.max(18, Math.min(75, netProfitRatio))}%`,
                marginLeft: '15%',
                backgroundColor: 'rgba(249, 92, 75, 0.25)',
                backgroundImage:
                  'linear-gradient(45deg, #F95C4B 25%, transparent 25%), linear-gradient(-45deg, #F95C4B 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #F95C4B 75%), linear-gradient(-45deg, transparent 75%, #F95C4B 75%)',
                backgroundSize: '8px 8px',
                backgroundPosition: '0 0, 0 4px, 4px -4px, -4px 0',
              }}
            />
          </div>

          <div className="grid grid-cols-3 gap-2 text-[11px] tabular-nums mb-3">
            <div>
              <div className="text-[#8C877E]">Lunas</div>
              <div className="font-extrabold text-[12.5px] text-[#000000]">
                {formatCompactRupiah(overview.recordedRevenue)}
              </div>
            </div>
            <div>
              <div className="text-[#8C877E]">Berjalan</div>
              <div className="font-extrabold text-[12.5px] text-[#000000]">
                {formatCompactRupiah(pendingRevenue)}
              </div>
            </div>
            <div>
              <div className="text-[#8C877E]">Produk</div>
              <div className="font-extrabold text-[12.5px] text-[#000000]">
                {equipmentList.length} jenis
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between pt-3 border-t border-black/6">
            <div className="flex items-center gap-2.5">
              <span className="w-8 h-8 rounded-full bg-[#000000] text-[#FFFFFF] flex items-center justify-center">
                <ArrowUp className="w-4 h-4" />
              </span>
              <span className="text-[12px] text-[#6E6A63] tabular-nums">
                Total Aktif:{' '}
                <strong className="text-[14px] font-extrabold text-[#000000]">
                  {formatCompactRupiah(overview.totalActiveRevenue)}
                </strong>
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-7 h-7 rounded-full bg-[#E4DED2] text-[#000000] text-[10px] font-extrabold flex items-center justify-center">
                {staffInitials}
              </span>
              <div className="text-right">
                <div className="text-[11px] font-bold leading-tight">{staffName}</div>
                <div className="text-[9.5px] text-[#8C877E]">Gudang Jombor</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
