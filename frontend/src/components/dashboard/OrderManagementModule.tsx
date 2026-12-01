import React, { useState, useMemo } from 'react';
import {
  Package,
  Search,
  X,
  AlertTriangle,
  CheckCircle2,
  RotateCw,
  ArrowRight,
  Store,
  MessageSquareText,
  ShoppingBag,
  ExternalLink,
} from 'lucide-react';
import { formatRupiah } from '../../utils/rentalAuth';
import {
  type DetailedStockItem,
  type OrderRecord,
  type OrderStatus,
  type ReturnConditionBreakdown,
} from '../../utils/systemDiagramLogic';
import { ordersApi } from '../../api/orders';
import { inventoryApi } from '../../api/inventory';
import { ReturnConditionModal } from './ReturnConditionModal';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import { Input } from '../ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../ui/select';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../ui/dialog';
import {
  CollateralHandoverModal,
  type CollateralHandoverPayload,
} from '../common/CollateralHandoverModal';
import { ORDER_SOURCE_LABELS } from '../../utils/contractLabels';

interface OrderManagementModuleProps {
  orders: OrderRecord[];
  onUpdateOrders: (updatedOrders: OrderRecord[]) => void;
  onUpdateStocks: (updatedStocks: DetailedStockItem[]) => void;
  onShowToast: (type: 'success' | 'error' | 'loading', msg: string) => void;
  onSwitchToModuleA: () => void;
  onOpenCustomerCatalog: () => void;
}

export const OrderManagementModule: React.FC<OrderManagementModuleProps> = ({
  orders,
  onUpdateOrders,
  onUpdateStocks,
  onShowToast,
  onSwitchToModuleA,
  onOpenCustomerCatalog,
}) => {
  const [statusFilter, setStatusFilter] = useState<'all' | OrderStatus>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [dateRangeFilter, setDateRangeFilter] = useState<'all' | 'today' | '7d' | '30d'>('all');
  const [sourceFilter, setSourceFilter] = useState<'all' | OrderRecord['source']>('all');
  const [cancelConfirmOrder, setCancelConfirmOrder] = useState<OrderRecord | null>(null);

  const [inspectingOrder, setInspectingOrder] = useState<OrderRecord | null>(null);
  const [handoverOrder, setHandoverOrder] = useState<OrderRecord | null>(null);

  const refreshStocks = async () => {
    const freshStocks = await inventoryApi.getDetailedStocks();
    onUpdateStocks(freshStocks);
  };

  const handleTransition = async (order: OrderRecord, targetStatus: OrderStatus) => {
    if (targetStatus === 'Dikembalikan') {
      setInspectingOrder(order);
      return;
    }

    if (targetStatus === 'Diambil') {
      setHandoverOrder(order);
      return;
    }

    try {
      const updated = await ordersApi.updateOrderStatus(order.id, {
        status: targetStatus,
      });
      onUpdateOrders(orders.map((entry) => (entry.id === updated.id ? updated : entry)));
      await refreshStocks();

      if (targetStatus === 'Batal') {
        onShowToast('success', `Pesanan ${order.receiptCode} dibatalkan`);
      } else if (targetStatus === 'Disiapkan') {
        onShowToast('success', `Pesanan ${order.receiptCode} ditandai sedang disiapkan`);
      }
    } catch (error) {
      onShowToast(
        'error',
        error instanceof Error ? error.message : 'Gagal mengubah status pesanan.'
      );
    }
  };

  const handleConfirmHandover = async (
    payload: CollateralHandoverPayload
  ): Promise<boolean> => {
    if (!handoverOrder) return false;

    try {
      const updated = await ordersApi.updateOrderStatus(handoverOrder.id, {
        status: 'Diambil',
        guaranteeType: payload.guaranteeType,
        note: payload.note,
      });
      onUpdateOrders(
        orders.map((entry) => (entry.id === updated.id ? updated : entry))
      );
      await refreshStocks();
      setHandoverOrder(null);
      onShowToast(
        'success',
        `Serah terima ${handoverOrder.receiptCode} selesai. Jaminan ${payload.guaranteeType} dicatat`
      );
      return true;
    } catch (error) {
      onShowToast(
        'error',
        error instanceof Error ? error.message : 'Gagal mencatat serah terima.'
      );
      return false;
    }
  };

  const handleConfirmReturnBreakdown = async (
    orderId: string,
    breakdown: ReturnConditionBreakdown[]
  ): Promise<boolean> => {
    const targetOrder = orders.find((order) => order.id === orderId);
    if (!targetOrder) return false;

    let statusRecorded = targetOrder.status === 'Dikembalikan';
    let latestOrder = targetOrder;

    try {
      if (!statusRecorded) {
        const returned = await ordersApi.updateOrderStatus(orderId, {
          status: 'Dikembalikan',
        });
        statusRecorded = true;
        latestOrder = returned;
        onUpdateOrders(
          orders.map((order) => (order.id === returned.id ? returned : order))
        );
      }

      await ordersApi.addConditionRecords(orderId, breakdown);
      await refreshStocks();
      onUpdateOrders(
        orders.map((order) =>
          order.id === orderId
            ? { ...latestOrder, returnConditions: breakdown }
            : order
        )
      );
      onShowToast(
        'success',
        `Pengembalian ${targetOrder.receiptCode} dicatat. Unit kotor/rusak masuk perawatan`
      );
      return true;
    } catch (error) {
      onShowToast(
        'error',
        statusRecorded
          ? `Status ${targetOrder.receiptCode} sudah Dikembalikan, tetapi rincian kondisi gagal disimpan. Ulangi penyimpanan kondisi.`
          : error instanceof Error
          ? error.message
          : 'Gagal memproses pengembalian barang.'
      );
      return false;
    }
  };

  const baseFilteredOrders = useMemo(() => {
    const now = new Date();
    const toLocalIso = (d: Date) =>
      `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const todayIso = toLocalIso(now);
    const d7 = new Date(now);
    d7.setDate(d7.getDate() - 7);
    const d7Iso = toLocalIso(d7);
    const d30 = new Date(now);
    d30.setDate(d30.getDate() - 30);
    const d30Iso = toLocalIso(d30);

    return orders.filter((o) => {
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchName = o.customerName.toLowerCase().includes(q);
        const matchResi = o.receiptCode.toLowerCase().includes(q);
        const matchPhone = o.customerPhone.toLowerCase().includes(q);
        if (!matchName && !matchResi && !matchPhone) return false;
      }
      if (sourceFilter !== 'all' && o.source !== sourceFilter) return false;
      if (dateRangeFilter === 'today') {
        const createdIso = o.createdAt ? o.createdAt.slice(0, 10) : '';
        if (o.pickupDate !== todayIso && o.returnDate !== todayIso && createdIso !== todayIso) {
          return false;
        }
      } else if (dateRangeFilter === '7d') {
        const refDate = o.pickupDate || (o.createdAt ? o.createdAt.slice(0, 10) : '');
        if (refDate && refDate < d7Iso) return false;
      } else if (dateRangeFilter === '30d') {
        const refDate = o.pickupDate || (o.createdAt ? o.createdAt.slice(0, 10) : '');
        if (refDate && refDate < d30Iso) return false;
      }
      return true;
    });
  }, [orders, searchQuery, sourceFilter, dateRangeFilter]);

  const filteredOrders = useMemo(
    () => baseFilteredOrders.filter((o) => statusFilter === 'all' || o.status === statusFilter),
    [baseFilteredOrders, statusFilter]
  );

  const diajukanCount = baseFilteredOrders.filter((order) => order.status === 'Diajukan').length;
  const disiapkanCount = baseFilteredOrders.filter((order) => order.status === 'Disiapkan').length;
  const diambilCount = baseFilteredOrders.filter((order) => order.status === 'Diambil').length;
  const dikembalikanCount = baseFilteredOrders.filter(
    (order) => order.status === 'Dikembalikan'
  ).length;
  const batalCount = baseFilteredOrders.filter((order) => order.status === 'Batal').length;

  const hasActiveFilter =
    statusFilter !== 'all' ||
    dateRangeFilter !== 'all' ||
    sourceFilter !== 'all' ||
    searchQuery.trim().length > 0;

  const handleResetFilters = () => {
    setStatusFilter('all');
    setDateRangeFilter('all');
    setSourceFilter('all');
    setSearchQuery('');
  };

  return (
    <div className="flex-1 flex flex-col lg:flex-row gap-4 overflow-hidden">
      {/* Kolom Tengah: List & Manajemen Status Pesanan */}
      <section className="flex-1 glass-panel rounded-[16px] p-5 overflow-y-auto flex flex-col justify-between">
        <div className="space-y-4">
          {/* Header Bar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3.5 border-b border-[var(--sabana-border)]">
            <div>
              <h1 className="font-display text-[20px] font-semibold text-[var(--sabana-ink)] tracking-[-0.02em]">
                Manajemen Pesanan &amp; Status Sewa
              </h1>
              <p className="text-[12px] text-[var(--sabana-muted)] mt-0.5">
                Kelola pesanan dari katalog online, chat AI, dan transaksi offline walk-in sesuai aturan stok
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={onOpenCustomerCatalog}
                className="px-3.5 min-h-[36px] rounded-[8px] bg-[var(--sabana-primary)] hover:bg-[var(--sabana-primary-hover)] text-[var(--sabana-on-primary)] border border-transparent text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <ShoppingBag className="w-3.5 h-3.5 stroke-[1.5]" />
                <span>Katalog Online</span>
              </button>
            </div>
          </div>

          {/* Search, Filter Controls & Status Tabs */}
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[260px]">
                <div className="relative flex-1 min-w-[210px] max-w-xs">
                  <Search className="w-3.5 h-3.5 stroke-[1.5] text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <Input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Cari resi, nama, atau nomor WA..."
                    aria-label="Cari pesanan"
                    className="h-9 pl-9 pr-8 text-xs"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      aria-label="Hapus pencarian pesanan"
                      className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded-[4px] text-muted-foreground hover:text-foreground cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5 stroke-[1.5]" />
                    </button>
                  )}
                </div>

                <Select
                  value={dateRangeFilter}
                  onValueChange={(val) => setDateRangeFilter(val as typeof dateRangeFilter)}
                >
                  <SelectTrigger aria-label="Filter rentang waktu pesanan" className="h-9 w-[150px] text-xs">
                    <SelectValue placeholder="Rentang Waktu" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Semua Waktu</SelectItem>
                    <SelectItem value="today">Hari Ini</SelectItem>
                    <SelectItem value="7d">7 Hari Terakhir</SelectItem>
                    <SelectItem value="30d">30 Hari Terakhir</SelectItem>
                  </SelectContent>
                </Select>

                <Select
                  value={sourceFilter}
                  onValueChange={(val) => setSourceFilter(val as typeof sourceFilter)}
                >
                  <SelectTrigger aria-label="Filter sumber pesanan" className="h-9 w-[155px] text-xs">
                    <SelectValue placeholder="Sumber Pesanan" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Semua Sumber</SelectItem>
                    <SelectItem value="katalog-online">Katalog Online</SelectItem>
                    <SelectItem value="chat-ai">Chat AI</SelectItem>
                    <SelectItem value="offline-walkin">Walk-in Kasir</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1 overflow-x-auto p-1 glass-segmented rounded-full text-xs scrollbar-none">
                {[
                  { id: 'all' as const, label: `Semua (${baseFilteredOrders.length})` },
                  { id: 'Diajukan' as const, label: `Diajukan (${diajukanCount})` },
                  { id: 'Disiapkan' as const, label: `Disiapkan (${disiapkanCount})` },
                  { id: 'Diambil' as const, label: `Diambil (${diambilCount})` },
                  { id: 'Dikembalikan' as const, label: `Dikembalikan (${dikembalikanCount})` },
                  { id: 'Batal' as const, label: `Batal (${batalCount})` },
                ].map((tab) => {
                  const isActive = statusFilter === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setStatusFilter(tab.id)}
                      className={`px-3.5 py-1.5 rounded-full font-medium whitespace-nowrap tabular-nums transition-colors cursor-pointer ${
                        isActive
                          ? 'bg-[#F95C4B] text-[#FFFFFF] shadow-xs'
                          : 'text-[var(--sabana-muted)] hover:text-[var(--sabana-ink)]'
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              {hasActiveFilter && (
                <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-muted/70 border border-border text-[11px] text-muted-foreground">
                  <span>
                    Menampilkan <strong className="text-foreground tabular-nums">{filteredOrders.length}</strong> pesanan
                  </span>
                  <button
                    type="button"
                    onClick={handleResetFilters}
                    className="font-semibold text-[#F95C4B] hover:underline cursor-pointer"
                  >
                    Reset
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* List Kartu Pesanan */}
          <div className="space-y-3">
            {filteredOrders.length === 0 ? (
              <div className="p-10 text-center rounded-[12px] border border-dashed border-[var(--sabana-border)] glass-card space-y-2">
                <Package className="w-6 h-6 stroke-[1.5] text-[var(--sabana-muted)] mx-auto" />
                <div className="text-xs font-semibold text-[var(--sabana-ink)]">Tidak ada pesanan ditemukan</div>
                <p className="text-[11px] text-[var(--sabana-muted)]">
                  Ganti filter status atau ajukan pesanan baru melalui katalog maupun ekstraksi chat
                </p>
              </div>
            ) : (
              filteredOrders.map((ord) => {
                const statusBadgeStyle =
                  ord.status === 'Diajukan'
                    ? 'glass-amber-tint text-[var(--sabana-amber)]'
                    : ord.status === 'Disiapkan'
                    ? 'glass-emerald-tint text-[var(--sabana-growth)]'
                    : ord.status === 'Diambil'
                    ? 'glass-emerald-tint text-[var(--sabana-growth)]'
                    : ord.status === 'Dikembalikan'
                    ? 'bg-[var(--sabana-surface-muted)] text-[var(--sabana-ink-secondary)] border-[var(--sabana-border)]'
                    : 'glass-crimson-tint text-[var(--sabana-crimson)]';

                const statusDotColor =
                  ord.status === 'Diajukan'
                    ? 'bg-[var(--sabana-amber)]'
                    : ord.status === 'Disiapkan'
                    ? 'bg-[var(--sabana-growth)]'
                    : ord.status === 'Diambil'
                    ? 'bg-[var(--sabana-growth)]'
                    : ord.status === 'Dikembalikan'
                    ? 'bg-[var(--sabana-muted)]'
                    : 'bg-[var(--sabana-crimson)]';

                return (
                  <div
                    key={ord.id}
                    className="p-4 rounded-[12px] glass-card hover:border-[var(--sabana-border-strong)] transition-colors space-y-3"
                  >
                    {/* Bar Atas Pesanan */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[var(--sabana-border)] pb-2.5">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="sabana-tag">
                          <span className={`w-1.5 h-1.5 rounded-full ${statusDotColor}`} />
                          <span>{ord.receiptCode}</span>
                        </span>

                        {/* Source Badge */}
                        <span className="text-[11px] font-medium px-2 py-0.5 rounded-[6px] bg-[var(--sabana-surface-muted)] text-[var(--sabana-ink-secondary)] border border-[var(--sabana-border)] flex items-center gap-1">
                          {ord.source === 'katalog-online' && <ShoppingBag className="w-3 h-3 stroke-[1.5] text-[var(--sabana-muted)]" />}
                          {ord.source === 'chat-ai' && <MessageSquareText className="w-3 h-3 stroke-[1.5] text-[var(--sabana-growth)]" />}
                          {ord.source === 'offline-walkin' && <Store className="w-3 h-3 stroke-[1.5] text-[var(--sabana-amber)]" />}
                          <span>{ORDER_SOURCE_LABELS[ord.source]}</span>
                        </span>

                        {/* Status Badge */}
                        <span
                          className={`text-[11px] font-medium px-2.5 py-0.5 rounded-[6px] border ${statusBadgeStyle}`}
                        >
                          {ord.status}
                        </span>

                        {ord.isOverdue && ord.status === 'Diambil' && (
                          <span className="text-[11px] font-medium px-2 py-0.5 rounded-[6px] glass-crimson-tint text-[var(--sabana-crimson)] flex items-center gap-1">
                            <AlertTriangle className="w-3 h-3 stroke-[1.5]" />
                            <span>Terlambat</span>
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-2 text-xs">
                        <span className="text-[11px] text-[var(--sabana-muted)]">Estimasi</span>
                        <div className="font-semibold text-[var(--sabana-ink)] tabular-nums text-[13px]">
                          {formatRupiah(ord.totalAmount)}
                        </div>
                        <Badge variant="secondary" className="text-[10px]">
                          {ord.paymentMethod || 'Tunai'}
                        </Badge>
                      </div>
                    </div>

                    {/* Customer Info & Dates */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                      <div>
                        <div className="text-[11px] font-medium text-[var(--sabana-muted)]">Pelanggan</div>
                        <div className="font-semibold text-[var(--sabana-ink)] mt-0.5">{ord.customerName}</div>
                        <div className="text-[var(--sabana-muted)] font-mono text-[11px] tabular-nums">
                          {ord.customerPhone}
                          {ord.customerOrigin ? ` · ${ord.customerOrigin}` : ''}
                        </div>
                      </div>

                      <div>
                        <div className="text-[11px] font-medium text-[var(--sabana-muted)]">
                          Periode sewa ({ord.rentalDays || 1} hari)
                        </div>
                        <div className="font-medium text-[var(--sabana-ink)] mt-0.5 tabular-nums">
                          {ord.pickupDate} s/d {ord.returnDate}
                        </div>
                        <div className="text-[var(--sabana-muted)] text-[11px]">
                          Jaminan: <strong className="text-[var(--sabana-ink)] font-medium">{ord.guaranteeType || '-'}</strong>
                          {ord.collateralStatus ? ` (${ord.collateralStatus === 'DITAHAN' ? 'Ditahan' : 'Kembali'})` : ''}
                        </div>
                      </div>

                      <div>
                        <div className="text-[11px] font-medium text-[var(--sabana-muted)]">Rincian alat</div>
                        <div className="text-[var(--sabana-ink-secondary)] text-[11px] font-medium line-clamp-2 mt-0.5">
                          {ord.items
                            .map((i) => `${i.qty}x ${i.name}${i.variant ? ` (${i.variant})` : ''}`)
                            .join(', ')}
                        </div>
                      </div>
                    </div>

                    {/* Breakdown report if already returned */}
                    {ord.returnConditions && ord.returnConditions.length > 0 && (
                      <div className="p-2.5 rounded-[8px] bg-[var(--sabana-surface-muted)] border border-[var(--sabana-border)] text-[11px] space-y-1">
                        <div className="font-semibold text-[var(--sabana-ink)]">Hasil pemeriksaan pengembalian</div>
                        <div className="flex flex-wrap gap-3 text-[var(--sabana-ink-secondary)] tabular-nums">
                          {ord.returnConditions.map((rc, idx) => (
                            <div key={idx} className="flex items-center gap-2">
                              <span>{rc.name}:</span>
                              <span className="text-[var(--sabana-growth)] font-medium">{rc.goodQty} Baik</span>
                              <span className="text-[var(--sabana-amber)] font-medium">{rc.dirtyQty} Kotor</span>
                              <span className="text-[var(--sabana-crimson)] font-medium">{rc.damagedQty} Rusak</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Status History Timeline */}
                    {ord.statusHistory && ord.statusHistory.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1.5 text-[10px] text-[var(--sabana-muted)] tabular-nums">
                        <span className="font-medium text-[var(--sabana-ink-secondary)]">Riwayat:</span>
                        {ord.statusHistory.map((hist, idx) => (
                          <span
                            key={`${hist.status}-${hist.changedAt}-${idx}`}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[6px] bg-[var(--sabana-surface-muted)] border border-[var(--sabana-border)]"
                          >
                            <span className="font-medium text-[var(--sabana-ink)]">{hist.status}</span>
                            <span>&middot;</span>
                            <span>{hist.changedAt.slice(0, 10)}</span>
                          </span>
                        ))}
                      </div>
                    )}

                    {/* Action Transition Buttons */}
                    <div className="pt-2.5 border-t border-[var(--sabana-border)] flex flex-wrap items-center justify-between gap-2">
                      <div className="text-[11px] text-[var(--sabana-muted)]">
                        {ord.status === 'Diajukan' && 'Pesanan baru diajukan. Stok belum terpotong sampai serah terima'}
                        {ord.status === 'Disiapkan' && 'Alat sedang disiapkan di rak pengambilan'}
                        {ord.status === 'Diambil' && 'Barang di tangan penyewa. Jaminan ditahan sampai kembali'}
                        {ord.status === 'Dikembalikan' && 'Seluruh alat telah dikembalikan dan jaminan diserahkan kembali'}
                        {ord.status === 'Batal' && 'Pesanan dibatalkan sebelum alat diambil'}
                      </div>

                      <div className="flex items-center gap-2">
                        {ord.status === 'Diajukan' && (
                          <>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => setCancelConfirmOrder(ord)}
                              className="text-muted-foreground hover:text-destructive hover:border-destructive/40 hover:bg-destructive/10"
                            >
                              Batalkan
                            </Button>
                            <Button
                              type="button"
                              variant="secondary"
                              size="sm"
                              onClick={() => handleTransition(ord, 'Disiapkan')}
                            >
                              Siapkan Barang
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              onClick={() => handleTransition(ord, 'Diambil')}
                            >
                              <CheckCircle2 className="size-3.5" />
                              <span>Serah Terima</span>
                            </Button>
                          </>
                        )}

                        {ord.status === 'Disiapkan' && (
                          <>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => setCancelConfirmOrder(ord)}
                              className="text-muted-foreground hover:text-destructive hover:border-destructive/40 hover:bg-destructive/10"
                            >
                              Batalkan
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              onClick={() => handleTransition(ord, 'Diambil')}
                            >
                              <CheckCircle2 className="size-3.5" />
                              <span>Serah Terima</span>
                            </Button>
                          </>
                        )}

                        {ord.status === 'Diambil' && (
                          <Button
                            type="button"
                            size="sm"
                            onClick={() => setInspectingOrder(ord)}
                          >
                            <RotateCw className="size-3.5" />
                            <span>Cek Pengembalian</span>
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        <div className="pt-3 mt-3 border-t border-[var(--sabana-border)] text-[11px] text-[var(--sabana-muted)] flex items-center justify-between">
          <span>Perpindahan status tervalidasi dengan aturan gudang</span>
          <span className="tabular-nums font-medium">{orders.length} transaksi</span>
        </div>
      </section>

      {/* Kolom Kanan: Alur Status & Akses Cepat */}
      <aside className="w-full lg:w-80 xl:w-[340px] glass-panel rounded-[16px] p-5 flex flex-col justify-between overflow-y-auto shrink-0">
        <div className="space-y-4">
          <div className="pb-2.5 border-b border-[var(--sabana-border)]">
            <h2 className="font-display text-[15px] font-semibold text-[var(--sabana-ink)]">
              Alur Status Pesanan
            </h2>
            <p className="text-[11px] text-[var(--sabana-muted)] mt-0.5">
              Panduan perpindahan stok &amp; status sewa
            </p>
          </div>

          <div className="p-3.5 glass-card rounded-[12px] space-y-2.5 text-xs">
            <div className="text-[11px] font-medium text-[var(--sabana-ink-secondary)]">
              Tahapan transaksi
            </div>

            <div className="space-y-2 text-[11px]">
              <div className="p-2.5 rounded-[8px] bg-[var(--sabana-surface-muted)] border border-[var(--sabana-border)]">
                <div className="font-semibold text-[var(--sabana-amber)]">1. Diajukan</div>
                <div className="text-[11px] text-[var(--sabana-muted)] mt-0.5">Pesanan baru tercatat. Stok gudang belum dipotong</div>
              </div>

              <div className="p-2.5 rounded-[8px] bg-[var(--sabana-surface-muted)] border border-[var(--sabana-border)]">
                <div className="font-semibold text-[var(--sabana-growth)]">2. Disiapkan</div>
                <div className="text-[11px] text-[var(--sabana-muted)] mt-0.5">Alat disiapkan staf sebelum jadwal pengambilan</div>
              </div>

              <div className="p-2.5 rounded-[8px] bg-[var(--sabana-surface-muted)] border border-[var(--sabana-border)]">
                <div className="font-semibold text-[var(--sabana-growth)]">3. Diambil</div>
                <div className="text-[11px] text-[var(--sabana-muted)] mt-0.5">Jaminan dicatat, stok masuk masa sewa</div>
              </div>

              <div className="p-2.5 rounded-[8px] bg-[var(--sabana-surface-muted)] border border-[var(--sabana-border)]">
                <div className="font-semibold text-[var(--sabana-ink)]">4. Dikembalikan</div>
                <div className="text-[11px] text-[var(--sabana-muted)] mt-0.5">Seluruh alat telah diserahkan kembali ke toko</div>
              </div>

              <div className="p-2.5 rounded-[8px] bg-[var(--sabana-surface-muted)] border border-[var(--sabana-border)]">
                <div className="font-semibold text-[var(--sabana-crimson)]">Batal</div>
                <div className="text-[11px] text-[var(--sabana-muted)] mt-0.5">Dapat dilakukan dari status Diajukan atau Disiapkan</div>
              </div>
            </div>
          </div>

          {/* Quick Shortcuts — Soft Mint Card */}
          <div className="p-4 rounded-[20px] bg-[#E6EFE8] text-[#111B14] border border-[#CFE0D4] text-xs space-y-2">
            <div className="font-semibold text-[#111B14]">
              Input pesanan baru
            </div>
            <p className="text-[11px] text-[#4B6353]">
              Pilih kanal pemrosesan sesuai kedatangan pelanggan
            </p>
            <div className="flex flex-col gap-2 pt-1">
              <button
                onClick={onSwitchToModuleA}
                className="w-full min-h-[38px] px-4 rounded-full bg-[#111B14] hover:bg-[#3D6F52] text-[#F4F6F3] border border-transparent font-medium text-xs flex items-center justify-between cursor-pointer transition-colors"
              >
                <span>Chat AI &amp; Offline Walk-in</span>
                <ArrowRight className="w-3.5 h-3.5 stroke-[1.5]" />
              </button>

              <button
                onClick={onOpenCustomerCatalog}
                className="w-full min-h-[38px] px-4 rounded-full bg-[#F4F6F3] hover:bg-white border border-[#CFE0D4] text-[#111B14] font-medium text-xs flex items-center justify-between cursor-pointer transition-colors"
              >
                <span>Katalog Online Publik</span>
                <ExternalLink className="w-3.5 h-3.5 stroke-[1.5]" />
              </button>
            </div>
          </div>
        </div>

        <div className="pt-3 mt-3 border-t border-[var(--sabana-border)] text-[11px] text-[var(--sabana-muted)]">
          Sabana Adventure &bull; Sinkronisasi stok real-time
        </div>
      </aside>

      {/* Return Condition Inspection Modal */}
      {inspectingOrder && (
        <ReturnConditionModal
          isOpen={!!inspectingOrder}
          onClose={() => setInspectingOrder(null)}
          order={inspectingOrder}
          onConfirmReturn={handleConfirmReturnBreakdown}
        />
      )}

      {/* Collateral Handover Modal */}
      {handoverOrder && (
        <CollateralHandoverModal
          isOpen
          orderCode={handoverOrder.receiptCode}
          customerName={handoverOrder.customerName}
          initialGuarantee={handoverOrder.guaranteeType}
          onClose={() => setHandoverOrder(null)}
          onConfirm={handleConfirmHandover}
        />
      )}

      {/* Cancel Order Confirmation Dialog */}
      <Dialog
        open={Boolean(cancelConfirmOrder)}
        onOpenChange={(open) => {
          if (!open) setCancelConfirmOrder(null);
        }}
      >
        <DialogContent className="sm:max-w-md bg-[var(--sabana-surface)] border-[var(--sabana-border)]">
          <DialogHeader>
            <DialogTitle className="font-display text-[17px]">Batalkan Pesanan?</DialogTitle>
            <DialogDescription className="text-xs">
              Pesanan{' '}
              <strong className="font-mono text-foreground">{cancelConfirmOrder?.receiptCode}</strong>{' '}
              atas nama <strong className="text-foreground">{cancelConfirmOrder?.customerName}</strong>{' '}
              akan ditandai sebagai <strong className="text-destructive">Batal</strong>. Tindakan ini tidak dapat dibatalkan.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-2">
            <Button type="button" variant="outline" size="sm" onClick={() => setCancelConfirmOrder(null)}>
              Tidak
            </Button>
            <Button
              type="button"
              variant="destructive"
              size="sm"
              onClick={() => {
                if (cancelConfirmOrder) {
                  const target = cancelConfirmOrder;
                  setCancelConfirmOrder(null);
                  void handleTransition(target, 'Batal');
                }
              }}
            >
              Ya, Batalkan
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};
