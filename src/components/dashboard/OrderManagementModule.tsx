import React, { useState } from 'react';
import {
  Package,
  Search,
  Filter,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  RotateCw,
  Clock,
  ArrowRight,
  User,
  Phone,
  Calendar,
  Shield,
  Zap,
  Bot,
  ShoppingBag,
  ExternalLink,
} from 'lucide-react';
import { formatRupiah } from '../../utils/rentalAuth';
import {
  type OrderRecord,
  type OrderStatus,
  type DetailedStockItem,
  type ReturnConditionBreakdown,
  executeOrderTransition,
} from '../../utils/systemDiagramLogic';
import { ReturnConditionModal } from './ReturnConditionModal';

interface OrderManagementModuleProps {
  orders: OrderRecord[];
  stockItems: DetailedStockItem[];
  onUpdateOrders: (updatedOrders: OrderRecord[]) => void;
  onUpdateStocks: (updatedStocks: DetailedStockItem[]) => void;
  onShowToast: (type: 'success' | 'error' | 'loading', msg: string) => void;
  onSwitchToModuleA: () => void;
  onOpenCustomerCatalog: () => void;
}

export const OrderManagementModule: React.FC<OrderManagementModuleProps> = ({
  orders,
  stockItems,
  onUpdateOrders,
  onUpdateStocks,
  onShowToast,
  onSwitchToModuleA,
  onOpenCustomerCatalog,
}) => {
  // Status Filter Tab
  const [statusFilter, setStatusFilter] = useState<'all' | OrderStatus>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Selected order for return inspection modal
  const [inspectingOrder, setInspectingOrder] = useState<OrderRecord | null>(null);

  // Status transition execution
  const handleTransition = (order: OrderRecord, targetStatus: OrderStatus) => {
    if (targetStatus === 'Dikembalikan') {
      // Open inspection modal for recording condition breakdown
      setInspectingOrder(order);
      return;
    }

    const result = executeOrderTransition(order, targetStatus, stockItems);
    if (!result.success) {
      onShowToast('error', result.error || 'Gagal mengubah status pesanan.');
      return;
    }

    onUpdateOrders(
      orders.map((o) => (o.id === result.order.id ? result.order : o))
    );
    onUpdateStocks(result.stockItems);

    if (targetStatus === 'Booking') {
      onShowToast('success', `Pesanan ${order.receiptCode} diterima sebagai Booking (Stok belum berubah).`);
    } else if (targetStatus === 'Disiapkan') {
      onShowToast('success', `Alat untuk ${order.receiptCode} disiapkan. Stok Ready ➔ Disiapkan.`);
    } else if (targetStatus === 'Diambil') {
      onShowToast('success', `Serah terima ${order.receiptCode} selesai. Stok Disiapkan ➔ Diambil & Pembayaran dicatat.`);
    } else if (targetStatus === 'Dibatalkan') {
      onShowToast('success', `Pesanan ${order.receiptCode} dibatalkan. Stok dipulihkan.`);
    } else if (targetStatus === 'Ditolak') {
      onShowToast('success', `Pengajuan ${order.receiptCode} ditolak.`);
    }
  };

  const handleConfirmReturnBreakdown = (
    orderId: string,
    breakdown: ReturnConditionBreakdown[]
  ) => {
    const targetOrder = orders.find((o) => o.id === orderId);
    if (!targetOrder) return;

    const result = executeOrderTransition(
      targetOrder,
      'Dikembalikan',
      stockItems,
      breakdown
    );

    if (!result.success) {
      onShowToast('error', result.error || 'Gagal memproses pengembalian barang.');
      return;
    }

    onUpdateOrders(
      orders.map((o) => (o.id === result.order.id ? result.order : o))
    );
    onUpdateStocks(result.stockItems);
    onShowToast('success', `Pengembalian ${targetOrder.receiptCode} selesai! Stok masuk ke Ready, Kotor, dan Rusak.`);
  };

  const filteredOrders = orders.filter((o) => {
    if (statusFilter !== 'all' && o.status !== statusFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchName = o.customerName.toLowerCase().includes(q);
      const matchResi = o.receiptCode.toLowerCase().includes(q);
      const matchPhone = o.customerPhone.toLowerCase().includes(q);
      return matchName || matchResi || matchPhone;
    }
    return true;
  });

  // Metric counts
  const diajukanCount = orders.filter((o) => o.status === 'Diajukan').length;
  const bookingCount = orders.filter((o) => o.status === 'Booking').length;
  const disiapkanCount = orders.filter((o) => o.status === 'Disiapkan').length;
  const diambilCount = orders.filter((o) => o.status === 'Diambil').length;
  const dikembalikanCount = orders.filter((o) => o.status === 'Dikembalikan').length;

  return (
    <div className="flex-1 flex flex-col lg:flex-row gap-[18px] overflow-hidden">
      {/* Kolom Tengah: List & Manajemen Status Pesanan */}
      <section className="flex-1 bg-white rounded-[11px] border border-[#e9ebed] p-5 overflow-y-auto flex flex-col justify-between">
        <div className="space-y-4">
          {/* Header Bar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3.5 border-b border-[#e9ebed]">
            <div>
              <h1 className="text-[18px] font-bold text-[#27272a] tracking-tight">
                Manajemen Pesanan &amp; Status Sewa
              </h1>
              <p className="text-[12px] text-[#8a9099] mt-0.5">
                Kelola pesanan dari katalog pelanggan, ekstraksi chat WhatsApp, dan transaksi walk-in sesuai aturan stok.
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={onOpenCustomerCatalog}
                className="px-3.5 py-2 rounded-[7px] bg-[#185c47] hover:bg-[#134938] text-white text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <ShoppingBag className="w-3.5 h-3.5" />
                <span>Katalog Pelanggan</span>
              </button>
            </div>
          </div>

          {/* Search & Status Tabs Filter */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative w-full sm:w-72">
              <Search className="w-3.5 h-3.5 text-[#a0a5ac] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari nama, no. WA, atau kode resi..."
                className="w-full pl-9 pr-3 py-2 bg-[#f8fafc] rounded-[8px] border border-[#e9ebed] text-xs text-[#27272a] placeholder-[#a0a5ac] focus:outline-none focus:border-[#185c47] focus:bg-white transition-colors"
              />
            </div>

            <div className="flex items-center gap-1 overflow-x-auto w-full sm:w-auto p-1 bg-[#f8fafc] border border-[#e9ebed] rounded-[8px] text-xs scrollbar-none">
              {[
                { id: 'all' as const, label: `Semua (${orders.length})` },
                { id: 'Diajukan' as const, label: `Diajukan (${diajukanCount})` },
                { id: 'Booking' as const, label: `Booking (${bookingCount})` },
                { id: 'Disiapkan' as const, label: `Disiapkan (${disiapkanCount})` },
                { id: 'Diambil' as const, label: `Diambil (${diambilCount})` },
                { id: 'Dikembalikan' as const, label: `Selesai (${dikembalikanCount})` },
              ].map((tab) => {
                const isActive = statusFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setStatusFilter(tab.id)}
                    className={`px-2.5 py-1.5 rounded-[6px] font-semibold whitespace-nowrap tabular-nums transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-white text-[#185c47] border border-[#e9ebed] shadow-[0_1px_4px_#0000000b]'
                        : 'text-[#8a9099] hover:text-[#27272a]'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* List Kartu Pesanan */}
          <div className="space-y-3">
            {filteredOrders.length === 0 ? (
              <div className="p-10 text-center rounded-[11px] border border-dashed border-[#e9ebed] bg-[#f8fafc] space-y-2">
                <Package className="w-7 h-7 text-[#a0a5ac] mx-auto" />
                <div className="text-xs font-semibold text-[#27272a]">Tidak ada pesanan ditemukan</div>
                <p className="text-[11px] text-[#8a9099]">
                  Ganti filter status atau ajukan pesanan baru melalui katalog maupun ekstraksi chat.
                </p>
              </div>
            ) : (
              filteredOrders.map((ord) => {
                const statusBadgeStyle =
                  ord.status === 'Diajukan'
                    ? 'bg-[#faf6eb] text-[#b48a38] border-[#eadcb7]'
                    : ord.status === 'Booking'
                    ? 'bg-[#e9f2ed] text-[#185c47] border-[#cde0d6]'
                    : ord.status === 'Disiapkan'
                    ? 'bg-[#f4f5f6] text-[#27272a] border-[#d9dde2]'
                    : ord.status === 'Diambil'
                    ? 'bg-[#e9f2ed] text-[#185c47] border-[#b8d4c5]'
                    : ord.status === 'Dikembalikan'
                    ? 'bg-[#f8fafc] text-[#87919b] border-[#e9ebed]'
                    : 'bg-[#fdf2f2] text-[#b44646] border-[#f2cfcf]';

                return (
                  <div
                    key={ord.id}
                    className="p-4 rounded-[11px] border border-[#e9ebed] bg-white hover:border-[#cdd4da] transition-colors space-y-3"
                  >
                    {/* Bar Atas Pesanan */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#e9ebed] pb-2.5">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono font-bold text-[#185c47] text-[13px] tabular-nums">
                          {ord.receiptCode}
                        </span>

                        {/* Source Badge */}
                        <span className="text-[11px] font-medium px-2 py-0.5 rounded-[6px] bg-[#f8fafc] text-[#525866] border border-[#e9ebed] flex items-center gap-1">
                          {ord.source === 'katalog' && <ShoppingBag className="w-3 h-3 text-[#8a9099]" />}
                          {ord.source === 'whatsapp-ai' && <Bot className="w-3 h-3 text-[#185c47]" />}
                          {ord.source === 'walk-in' && <Zap className="w-3 h-3 text-[#b48a38]" />}
                          <span>
                            {ord.source === 'katalog'
                              ? 'Katalog Online'
                              : ord.source === 'whatsapp-ai'
                              ? 'Ekstraksi Chat WA'
                              : 'Walk-in Kasir'}
                          </span>
                        </span>

                        {/* Status Badge */}
                        <span
                          className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-[6px] border ${statusBadgeStyle}`}
                        >
                          {ord.status}
                        </span>
                      </div>

                      <div className="flex items-center gap-2.5 text-xs">
                        <div className="font-bold text-[#27272a] tabular-nums text-[13px]">
                          {formatRupiah(ord.totalAmount)}
                        </div>
                        <span
                          className={`text-[10px] font-semibold px-2 py-0.5 rounded-[6px] border ${
                            ord.paymentRecorded
                              ? 'bg-[#e9f2ed] text-[#185c47] border-[#cde0d6]'
                              : 'bg-[#f8fafc] text-[#8a9099] border-[#e9ebed]'
                          }`}
                        >
                          {ord.paymentRecorded ? 'Lunas Dicatat' : 'Belum Bayar'}
                        </span>
                      </div>
                    </div>

                    {/* Customer Info & Dates */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                      <div>
                        <div className="text-[10px] uppercase tracking-[1px] font-semibold text-[#a0a5ac]">Pelanggan</div>
                        <div className="font-semibold text-[#27272a] mt-0.5">{ord.customerName}</div>
                        <div className="text-[#8a9099] font-mono text-[11px] tabular-nums">{ord.customerPhone}</div>
                      </div>

                      <div>
                        <div className="text-[10px] uppercase tracking-[1px] font-semibold text-[#a0a5ac]">Periode Sewa</div>
                        <div className="font-medium text-[#27272a] mt-0.5 tabular-nums">
                          {ord.pickupDate} s/d {ord.returnDate}
                        </div>
                        <div className="text-[#8a9099] text-[11px]">
                          Jaminan: <strong className="text-[#27272a] font-semibold">{ord.guaranteeType}</strong>
                        </div>
                      </div>

                      <div>
                        <div className="text-[10px] uppercase tracking-[1px] font-semibold text-[#a0a5ac]">Rincian Alat</div>
                        <div className="text-[#525866] text-[11px] font-medium line-clamp-2 mt-0.5">
                          {ord.items
                            .map((i) => `${i.qty}x ${i.name}${i.variant ? ` (${i.variant})` : ''}`)
                            .join(', ')}
                        </div>
                      </div>
                    </div>

                    {/* Breakdown report if already returned */}
                    {ord.returnConditions && ord.returnConditions.length > 0 && (
                      <div className="p-2.5 rounded-[8px] bg-[#f8fafc] border border-[#e9ebed] text-[11px] space-y-1">
                        <div className="font-semibold text-[#27272a]">Hasil Pemeriksaan Pengembalian</div>
                        <div className="flex flex-wrap gap-3 text-[#525866] tabular-nums">
                          {ord.returnConditions.map((rc, idx) => (
                            <div key={idx} className="flex items-center gap-2">
                              <span>{rc.name}:</span>
                              <span className="text-[#3d8967] font-semibold">{rc.goodQty} Baik</span>
                              <span className="text-[#b48a38] font-semibold">{rc.dirtyQty} Kotor</span>
                              <span className="text-[#b44646] font-semibold">{rc.damagedQty} Rusak</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Action Transition Buttons */}
                    <div className="pt-2.5 border-t border-[#e9ebed] flex flex-wrap items-center justify-between gap-2">
                      <div className="text-[11px] text-[#8a9099]">
                        {ord.status === 'Diajukan' && 'Menunggu konfirmasi pegawai toko. Stok belum berubah.'}
                        {ord.status === 'Booking' && 'Terkonfirmasi. Stok alat belum terpotong.'}
                        {ord.status === 'Disiapkan' && 'Barang disisihkan di gudang (Ready ke Disiapkan).'}
                        {ord.status === 'Diambil' && 'Barang dibawa pelanggan dan pembayaran tercatat.'}
                        {ord.status === 'Dikembalikan' && 'Selesai. Unit dikelompokkan ke Ready, Kotor, atau Rusak.'}
                      </div>

                      <div className="flex items-center gap-2">
                        {ord.status === 'Diajukan' && (
                          <>
                            <button
                              onClick={() => handleTransition(ord, 'Ditolak')}
                              className="px-3 py-1.5 rounded-[7px] border border-[#f2cfcf] text-[#b44646] hover:bg-[#fdf2f2] text-xs font-semibold transition-colors cursor-pointer"
                            >
                              Tolak
                            </button>
                            <button
                              onClick={() => handleTransition(ord, 'Booking')}
                              className="px-3.5 py-1.5 rounded-[7px] bg-[#185c47] hover:bg-[#134938] text-white text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>Terima ke Booking</span>
                            </button>
                          </>
                        )}

                        {ord.status === 'Booking' && (
                          <>
                            <button
                              onClick={() => handleTransition(ord, 'Dibatalkan')}
                              className="px-3 py-1.5 rounded-[7px] border border-[#e9ebed] text-[#525866] hover:bg-[#f8fafc] text-xs font-semibold transition-colors cursor-pointer"
                            >
                              Batalkan
                            </button>
                            <button
                              onClick={() => handleTransition(ord, 'Disiapkan')}
                              className="px-3.5 py-1.5 rounded-[7px] bg-[#185c47] hover:bg-[#134938] text-white text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                            >
                              <Package className="w-3.5 h-3.5" />
                              <span>Siapkan Barang</span>
                            </button>
                          </>
                        )}

                        {ord.status === 'Disiapkan' && (
                          <>
                            <button
                              onClick={() => handleTransition(ord, 'Dibatalkan')}
                              className="px-3 py-1.5 rounded-[7px] border border-[#e9ebed] text-[#525866] hover:bg-[#f8fafc] text-xs font-semibold transition-colors cursor-pointer"
                            >
                              Batalkan
                            </button>
                            <button
                              onClick={() => handleTransition(ord, 'Diambil')}
                              className="px-3.5 py-1.5 rounded-[7px] bg-[#185c47] hover:bg-[#134938] text-white text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>Serah Terima &amp; Bayar</span>
                            </button>
                          </>
                        )}

                        {ord.status === 'Diambil' && (
                          <button
                            onClick={() => setInspectingOrder(ord)}
                            className="px-3.5 py-1.5 rounded-[7px] bg-[#185c47] hover:bg-[#134938] text-white text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                          >
                            <RotateCw className="w-3.5 h-3.5" />
                            <span>Cek Pengembalian</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        <div className="pt-3 mt-3 border-t border-[#e9ebed] text-[11px] text-[#8a9099] flex items-center justify-between">
          <span>Perpindahan status tervalidasi dengan aturan gudang</span>
          <span className="tabular-nums font-medium">{orders.length} Transaksi</span>
        </div>
      </section>

      {/* Kolom Kanan: Alur Status & Akses Cepat */}
      <aside className="w-full lg:w-80 xl:w-[340px] bg-white rounded-[11px] border border-[#e9ebed] p-5 flex flex-col justify-between overflow-y-auto shrink-0">
        <div className="space-y-4">
          <div className="pb-2.5 border-b border-[#e9ebed]">
            <h2 className="text-[14px] font-semibold text-[#27272a]">
              Alur Status Pesanan
            </h2>
            <p className="text-[11px] text-[#8a9099] mt-0.5">
              Panduan perpindahan stok &amp; status sewa
            </p>
          </div>

          <div className="p-3.5 bg-[#f8fafc] rounded-[11px] border border-[#e9ebed] space-y-2.5 text-xs">
            <div className="text-[10px] uppercase tracking-[1.5px] font-semibold text-[#8a9099]">
              Tahapan Transaksi
            </div>

            <div className="space-y-2 text-[11px]">
              <div className="p-2.5 rounded-[8px] bg-white border border-[#e9ebed]">
                <div className="font-semibold text-[#b48a38]">1. Diajukan</div>
                <div className="text-[11px] text-[#8a9099] mt-0.5">Menunggu konfirmasi pegawai. Stok tetap utuh.</div>
              </div>

              <div className="p-2.5 rounded-[8px] bg-white border border-[#e9ebed]">
                <div className="font-semibold text-[#185c47]">2. Booking</div>
                <div className="text-[11px] text-[#8a9099] mt-0.5">Pesanan tercatat. Stok gudang belum dipotong.</div>
              </div>

              <div className="p-2.5 rounded-[8px] bg-white border border-[#e9ebed]">
                <div className="font-semibold text-[#27272a]">3. Disiapkan</div>
                <div className="text-[11px] text-[#8a9099] mt-0.5">Packing di gudang. Stok berpindah Ready ke Disiapkan.</div>
              </div>

              <div className="p-2.5 rounded-[8px] bg-white border border-[#e9ebed]">
                <div className="font-semibold text-[#3d8967]">4. Diambil</div>
                <div className="text-[11px] text-[#8a9099] mt-0.5">Pembayaran dicatat, jaminan ditahan. Stok di tangan penyewa.</div>
              </div>

              <div className="p-2.5 rounded-[8px] bg-white border border-[#e9ebed]">
                <div className="font-semibold text-[#87919b]">5. Dikembalikan</div>
                <div className="text-[11px] text-[#8a9099] mt-0.5">Pemeriksaan akhir menuju Ready, Kotor, atau Rusak.</div>
              </div>
            </div>
          </div>

          {/* Quick Shortcuts */}
          <div className="p-3.5 rounded-[11px] bg-[#e9f2ed] border border-[#cde0d6] text-xs space-y-2">
            <div className="font-semibold text-[#185c47]">
              Input Pesanan Baru
            </div>
            <p className="text-[11px] text-[#27272a]/80">
              Pilih kanal pemrosesan sesuai kedatangan pelanggan:
            </p>
            <div className="flex flex-col gap-2 pt-1">
              <button
                onClick={onSwitchToModuleA}
                className="w-full py-2 px-3 rounded-[7px] bg-[#185c47] hover:bg-[#134938] text-white font-semibold text-xs flex items-center justify-between cursor-pointer transition-colors"
              >
                <span>Ekstraksi Chat WA &amp; Walk-in</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>

              <button
                onClick={onOpenCustomerCatalog}
                className="w-full py-2 px-3 rounded-[7px] bg-white hover:bg-[#f8fafc] border border-[#cde0d6] text-[#185c47] font-semibold text-xs flex items-center justify-between cursor-pointer transition-colors"
              >
                <span>Portal Katalog Pelanggan</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>

        <div className="pt-3 mt-3 border-t border-[#e9ebed] text-[10px] text-[#a0a5ac]">
          Sabana Adventure &bull; Sinkronisasi Stok Real-time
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
    </div>
  );
};
