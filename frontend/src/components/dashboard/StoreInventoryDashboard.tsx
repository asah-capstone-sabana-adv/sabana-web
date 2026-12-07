import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import { AddItemModal } from './AddItemModal';
import { CustomerCatalogModal } from '../catalog/CustomerCatalogModal';
import { ReturnConditionModal } from './ReturnConditionModal';
import { MobileAppView } from '../mobile/MobileAppView';
import {
  CollateralHandoverModal,
  type CollateralHandoverPayload,
} from '../common/CollateralHandoverModal';
import {
  type DetailedStockItem,
  type OrderRecord,
  type OrderStatus,
  type ReturnConditionBreakdown,
  adjustTotalStockAsset,
  toOutdoorEquipmentList,
} from '../../utils/systemDiagramLogic';
import {
  type OutdoorEquipment,
  syncDetailedStocksWithOrders,
} from '../../utils/inventoryLogic';
import {
  toCreateOrderPayload,
  validateOrderDraft,
  type ValidatedBookingDraft,
} from '../../utils/orderValidation';
import { ordersApi } from '../../api/orders';
import { inventoryApi } from '../../api/inventory';

interface StoreInventoryDashboardProps {
  onSwitchToLogin?: () => void;
  currentUser?: { username?: string; email?: string; name: string; role: string } | null;
  onLogin?: (user: { username?: string; email?: string; name: string; role: string }) => void;
  onLogout?: () => void;
}

const SAMPLE_CHATS = [
  {
    label: 'Trip Gunung Prau (3 Orang)',
    text: `Halo admin Sabana Adventure, saya mau sewa alat outdoor atas nama Fajar Pratama (081298765432).
Rencana trip tanggal 12 November 2026 sampai 14 November 2026.
Barang yang mau disewa:
- 1x Tenda Borneo 4 Person
- 2x Carrier Deuter Aircontact 60L
- 2x Matras Foil Alumunium
Tolong siapkan pasak cadangan ya mas. Makasih.`,
  },
  {
    label: 'Family Camping (Paket Santai)',
    text: `Selamat siang kak Sabana, mau booking sewa camping an Rania Wijaya, WA 081388992211.
Ambil tgl 15 Nov, kembali 17 Nov.
Perlu:
- 1x Tenda Dome Arpenaz 4.2
- 1x Kompor Ultralight Windproof
- 1x Nesting Cooking Set DS-308
Jaminan KTP asli ya kak.`,
  },
  {
    label: 'Walk-in Dadakan (2 Hari)',
    text: `Pelanggan walk-in datang langsung ke kasir toko.
Nama: Dimas Setiawan (085712345678).
Sewa 1 Tenda Dome + 2 Sleeping Bag dacron untuk 2 hari. Jaminan SIM A.`,
  },
];

type PendingHandover =
  | {
      kind: 'order';
      order: OrderRecord;
    }
  | {
      kind: 'direct';
      draft: ValidatedBookingDraft;
      tab: 'ai-extract' | 'manual-walkin';
      createdOrderId?: string;
      resolve?: (success: boolean) => void;
    };

type UnifiedConditionAction =
  | 'markDirtyToWash'
  | 'markDamagedToRepair'
  | 'markCleanToReady'
  | 'kotorToCuci'
  | 'cuciToReady'
  | 'rusakToPerbaiki'
  | 'perbaikiToReady'
  | 'afkirKotor'
  | 'afkirRusak';

type StockConditionStage = 'READY' | 'KOTOR' | 'DICUCI' | 'RUSAK' | 'DIPERBAIKI';

const DIRECT_CONDITION_TRANSITIONS: Partial<
  Record<
    UnifiedConditionAction,
    { from: StockConditionStage; to: StockConditionStage | 'AFKIR' }
  >
> = {
  markDirtyToWash: { from: 'READY', to: 'KOTOR' },
  markDamagedToRepair: { from: 'READY', to: 'RUSAK' },
  kotorToCuci: { from: 'KOTOR', to: 'DICUCI' },
  cuciToReady: { from: 'DICUCI', to: 'READY' },
  rusakToPerbaiki: { from: 'RUSAK', to: 'DIPERBAIKI' },
  perbaikiToReady: { from: 'DIPERBAIKI', to: 'READY' },
  afkirKotor: { from: 'KOTOR', to: 'AFKIR' },
  afkirRusak: { from: 'RUSAK', to: 'AFKIR' },
};

export const StoreInventoryDashboard: React.FC<StoreInventoryDashboardProps> = ({
  onSwitchToLogin,
  currentUser,
  onLogin,
  onLogout,
}) => {
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isCustomerCatalogOpen, setIsCustomerCatalogOpen] = useState(false);
  const [mobileInspectingOrder, setMobileInspectingOrder] = useState<OrderRecord | null>(null);
  const [pendingHandover, setPendingHandover] = useState<PendingHandover | null>(null);

  const [allOrders, setAllOrders] = useState<OrderRecord[]>([]);
  const [detailedStocks, setDetailedStocks] = useState<DetailedStockItem[]>([]);
  const [isLoadingData, setIsLoadingData] = useState(true);
  const [dataError, setDataError] = useState<string | null>(null);

  const [toast, setToast] = useState<{
    type: 'success' | 'error' | 'loading';
    message: string;
  } | null>(null);

  const isConditionUpdatingRef = useRef(false);

  const showToast = (type: 'success' | 'error' | 'loading', message: string, duration = 3500) => {
    setToast({ type, message });
    if (type !== 'loading') {
      setTimeout(() => setToast(null), duration);
    }
  };

  async function refreshDashboardData(options?: { silent?: boolean }) {
    if (!options?.silent) {
      setIsLoadingData(true);
    }
    try {
      const [orders, stocks] = await Promise.all([
        ordersApi.getOrders(),
        inventoryApi.getDetailedStocks(),
      ]);
      setAllOrders(orders);
      setDetailedStocks(syncDetailedStocksWithOrders(stocks, orders));
      setDataError(null);
    } catch (error) {
      setDataError(
        error instanceof Error ? error.message : 'Gagal memuat data dashboard.'
      );
    } finally {
      if (!options?.silent) {
        setIsLoadingData(false);
      }
    }
  }

  useEffect(() => {
    void refreshDashboardData();
  }, []);

  const activeDetailedStocks = useMemo(
    () => detailedStocks.filter((stock) => stock.isActive !== false),
    [detailedStocks]
  );

  const equipmentList = useMemo(
    () => toOutdoorEquipmentList(activeDetailedStocks),
    [activeDetailedStocks]
  );

  const applyUnifiedConditionUpdate = async (
    targetId: string,
    action: UnifiedConditionAction
  ): Promise<boolean> => {
    if (isConditionUpdatingRef.current) return false;
    const current = detailedStocks.find((s) => s.id === targetId);
    if (!current) return false;

    if (action === 'afkirKotor' && current.stockDirty <= 0) {
      showToast('error', `Stok Kotor ${current.name} kosong.`);
      return false;
    }
    if (action === 'afkirRusak' && current.stockDamaged <= 0) {
      showToast('error', `Stok Rusak ${current.name} kosong.`);
      return false;
    }
    if (
      (action === 'markDirtyToWash' || action === 'markDamagedToRepair') &&
      current.stockReady <= 0
    ) {
      showToast('error', `Stok Ready ${current.name} kosong.`);
      return false;
    }

    const transition = DIRECT_CONDITION_TRANSITIONS[action];
    if (transition) {
      isConditionUpdatingRef.current = true;
      try {
        await inventoryApi.transitionCondition(
          targetId,
          transition.from,
          transition.to,
          1
        );
        await refreshDashboardData({ silent: true });
        showToast(
          'success',
          transition.to === 'AFKIR'
            ? `1 unit ${current.name} dihapus dari total stok.`
            : `Status kondisi ${current.name} diperbarui & tersinkron ke seluruh modul.`
        );
        return true;
      } catch (error) {
        showToast(
          'error',
          error instanceof Error ? error.message : 'Gagal memindahkan kondisi stok.'
        );
        return false;
      } finally {
        isConditionUpdatingRef.current = false;
      }
    }

    if (action === 'markCleanToReady') {
      const steps: Array<[StockConditionStage, StockConditionStage]> =
        current.stockWashing > 0
          ? [['DICUCI', 'READY']]
          : current.stockRepairing > 0
            ? [['DIPERBAIKI', 'READY']]
            : current.stockDirty > 0
              ? [
                  ['KOTOR', 'DICUCI'],
                  ['DICUCI', 'READY'],
                ]
              : current.stockDamaged > 0
                ? [
                    ['RUSAK', 'DIPERBAIKI'],
                    ['DIPERBAIKI', 'READY'],
                  ]
                : [];

      if (steps.length === 0) {
        showToast('error', `Tidak ada unit perawatan pada ${current.name}.`);
        return false;
      }

      isConditionUpdatingRef.current = true;
      try {
        for (const [from, to] of steps) {
          await inventoryApi.transitionCondition(targetId, from, to, 1);
        }
        await refreshDashboardData({ silent: true });
        showToast('success', `Unit ${current.name} dipindahkan kembali ke Ready.`);
        return true;
      } catch (error) {
        showToast(
          'error',
          error instanceof Error ? error.message : 'Gagal memindahkan kondisi stok.'
        );
        return false;
      } finally {
        isConditionUpdatingRef.current = false;
      }
    }
    return false;
  };

  const handleMobileUpdateCondition = (
    item: OutdoorEquipment,
    action: UnifiedConditionAction
  ): Promise<boolean> => {
    return applyUnifiedConditionUpdate(item.id, action);
  };

  const handleAdjustTotalAsset = async (
    targetId: string,
    delta: number
  ): Promise<boolean> => {
    if (isConditionUpdatingRef.current) return false;
    const target = detailedStocks.find((s) => s.id === targetId);
    if (!target) return false;
    const res = adjustTotalStockAsset(target, delta);
    if (!res.success) {
      showToast('error', res.error || 'Gagal memperbarui total aset.');
      return false;
    }
    isConditionUpdatingRef.current = true;
    try {
      await inventoryApi.updateItem(targetId, {
        total_stock: res.item.totalStock,
      });
      await refreshDashboardData({ silent: true });
      showToast(
        'success',
        `Total aset ${res.item.name} diperbarui menjadi ${res.item.totalStock} unit.`
      );
      return true;
    } catch (error) {
      showToast(
        'error',
        error instanceof Error ? error.message : 'Gagal memperbarui total aset.'
      );
      return false;
    } finally {
      isConditionUpdatingRef.current = false;
    }
  };

  const handleAddNewItem = async (newItem: DetailedStockItem) => {
    try {
      const created = await inventoryApi.createItem({
        name: newItem.name,
        category: newItem.category,
        capacity: newItem.specifications?.capacity,
        total_stock: newItem.totalStock,
        price_per_day: newItem.rentalPricePerDay,
        price_3day: newItem.price3Day,
      });
      await refreshDashboardData({ silent: true });
      showToast(
        'success',
        `Item "${created.name}" didaftarkan ke master stok, Katalog, & Walk-in.`
      );
    } catch (error) {
      showToast(
        'error',
        error instanceof Error ? error.message : 'Gagal menambah item baru.'
      );
    }
  };

  const showValidationErrors = (errors: string[]) => {
    showToast(
      'error',
      errors.length > 0
        ? errors.slice(0, 2).join(' ')
        : 'Data pesanan belum lengkap.'
    );
  };

  const closeHandoverModal = () => {
    if (pendingHandover?.kind === 'direct') {
      pendingHandover.resolve?.(false);
    }
    setPendingHandover(null);
  };

  const handleConfirmHandover = async (
    payload: CollateralHandoverPayload
  ): Promise<boolean> => {
    const pending = pendingHandover;
    if (!pending) return false;

    if (pending.kind === 'order') {
      try {
        const updated = await ordersApi.updateOrderStatus(pending.order.id, {
          status: 'Diambil',
          guaranteeType: payload.guaranteeType,
          note: payload.note,
        });
        setAllOrders((prev) =>
          prev.map((order) => (order.id === updated.id ? updated : order))
        );
        await refreshDashboardData({ silent: true });
        setPendingHandover(null);
        showToast(
          'success',
          `Serah terima ${pending.order.receiptCode} selesai. Jaminan ${payload.guaranteeType} dicatat.`
        );
        return true;
      } catch (error) {
        showToast(
          'error',
          error instanceof Error ? error.message : 'Gagal mencatat serah terima.'
        );
        return false;
      }
    }

    let orderId = pending.createdOrderId;

    try {
      if (!orderId) {
        const orderPayload = toCreateOrderPayload(pending.draft, {
          source: pending.tab === 'ai-extract' ? 'chat-ai' : 'offline-walkin',
          fallbackNotes: 'Transaksi langsung via kasir mobile.',
        });
        const created = await ordersApi.createOrder(orderPayload);
        orderId = created.id;
        setPendingHandover({ ...pending, createdOrderId: orderId });
      }

      try {
        await ordersApi.updateOrderStatus(orderId, {
          status: 'Diambil',
          guaranteeType: payload.guaranteeType,
          note: payload.note,
        });
      } catch (error) {
        await refreshDashboardData({ silent: true });
        showToast(
          'error',
          `Booking ${orderId} tersimpan, tetapi serah terima gagal: ${
            error instanceof Error ? error.message : 'jaminan belum dicatat.'
          } Ulangi konfirmasi jaminan.`
        );
        return false;
      }

      await refreshDashboardData({ silent: true });
      setPendingHandover(null);
      pending.resolve?.(true);
      showToast(
        'success',
        `Transaksi Walk-in ${orderId} atas nama ${pending.draft.customerName} berhasil (Booking ➔ Diambil).`
      );
      return true;
    } catch (error) {
      await refreshDashboardData({ silent: true });
      showToast(
        'error',
        error instanceof Error ? error.message : 'Gagal memproses transaksi Walk-in.'
      );
      return false;
    }
  };

  const handleMobileUpdateOrderStatus = async (
    orderId: string,
    targetStatus: OrderStatus
  ) => {
    const order = allOrders.find((o) => o.id === orderId);
    if (!order) return;

    if (targetStatus === 'Dikembalikan') {
      setMobileInspectingOrder(order);
      return;
    }

    if (targetStatus === 'Diambil') {
      setPendingHandover({ kind: 'order', order });
      return;
    }

    try {
      const updated = await ordersApi.updateOrderStatus(orderId, {
        status: targetStatus,
      });
      setAllOrders((prev) =>
        prev.map((item) => (item.id === updated.id ? updated : item))
      );
      await refreshDashboardData({ silent: true });
      setAllOrders((prev) =>
        prev.some((item) => item.id === updated.id) ? prev : [updated, ...prev]
      );
      showToast(
        'success',
        `Status pesanan ${order.receiptCode} diperbarui menjadi ${targetStatus}.`
      );
    } catch (error) {
      showToast(
        'error',
        error instanceof Error ? error.message : 'Gagal mengubah status pesanan.'
      );
    }
  };

  const handleMobileConfirmReturnBreakdown = async (
    orderId: string,
    breakdown: ReturnConditionBreakdown[]
  ): Promise<boolean> => {
    const targetOrder = allOrders.find((o) => o.id === orderId);
    if (!targetOrder) return false;

    let statusRecorded = targetOrder.status === 'Dikembalikan';

    try {
      if (!statusRecorded) {
        const returned = await ordersApi.updateOrderStatus(orderId, {
          status: 'Dikembalikan',
        });
        statusRecorded = true;
        setAllOrders((prev) =>
          prev.map((order) => (order.id === returned.id ? returned : order))
        );
      }

      await ordersApi.addConditionRecords(orderId, breakdown);
      await refreshDashboardData({ silent: true });
      setAllOrders((prev) =>
        prev.map((order) =>
          order.id === orderId ? { ...order, returnConditions: breakdown } : order
        )
      );
      showToast(
        'success',
        `Pengembalian ${targetOrder.receiptCode} selesai. Stok diperbarui`
      );
      return true;
    } catch (error) {
      await refreshDashboardData({ silent: true });
      showToast(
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

  const handleMobileConfirmDirectWalkIn = (
    draft: ValidatedBookingDraft,
    tab: 'ai-extract' | 'manual-walkin' = 'manual-walkin'
  ): Promise<boolean> => {
    const validation = validateOrderDraft(draft, detailedStocks);
    if (!validation.valid || !validation.data) {
      showValidationErrors(validation.errors);
      return Promise.resolve(false);
    }

    return new Promise<boolean>((resolve) => {
      setPendingHandover({
        kind: 'direct',
        draft: validation.data as ValidatedBookingDraft,
        tab,
        resolve,
      });
    });
  };

  return (
    <>
      {dataError && !isLoadingData && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-[90] flex items-center gap-3 rounded-full glass-crimson-tint px-4 py-2.5 text-xs font-medium text-[var(--sabana-crimson)] shadow-lg dark:shadow-none">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span className="max-w-[70vw] truncate">{dataError}</span>
          <button
            type="button"
            onClick={() => void refreshDashboardData()}
            className="underline font-semibold cursor-pointer"
          >
            Coba lagi
          </button>
        </div>
      )}

      <div className="min-h-screen w-full sabana-glass-bg">
        <MobileAppView
          orders={allOrders}
          equipmentList={equipmentList}
          detailedStocks={activeDetailedStocks}
          isLoading={isLoadingData}
          sampleChats={SAMPLE_CHATS}
          toast={toast}
          onShowToast={showToast}
          onUpdateOrderStatus={handleMobileUpdateOrderStatus}
          onOpenReturnModal={(ord) => setMobileInspectingOrder(ord)}
          onOpenCustomerCatalog={() => setIsCustomerCatalogOpen(true)}
          onOpenAddModal={() => setIsAddModalOpen(true)}
          onUpdateCondition={handleMobileUpdateCondition}
          onAdjustTotalAsset={handleAdjustTotalAsset}
          onCreateOrderFromAI={(newOrder) => {
            setAllOrders((prev) => [newOrder, ...prev]);
            showToast(
              'success',
              `Pesanan #${newOrder.receiptCode} atas nama ${newOrder.customerName} disimpan sebagai Diajukan`
            );
          }}
          onConfirmDirectWalkIn={handleMobileConfirmDirectWalkIn}
          onSwitchToLogin={onSwitchToLogin}
          currentUser={currentUser}
          onLogin={onLogin}
          onLogout={onLogout}
        />
      </div>

      <AddItemModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onAdd={handleAddNewItem}
      />

      <CustomerCatalogModal
        isOpen={isCustomerCatalogOpen}
        onClose={() => setIsCustomerCatalogOpen(false)}
        stockItems={activeDetailedStocks}
        allOrders={allOrders}
        onAddNewOrder={(newOrder) => {
          setAllOrders((prev) => [newOrder, ...prev]);
          void refreshDashboardData({ silent: true });
          showToast(
            'success',
            `Pesanan #${newOrder.receiptCode} berhasil dibuat dan masuk ke Manajemen Pesanan`
          );
        }}
      />

      {mobileInspectingOrder && (
        <ReturnConditionModal
          isOpen={Boolean(mobileInspectingOrder)}
          onClose={() => setMobileInspectingOrder(null)}
          order={mobileInspectingOrder}
          onConfirmReturn={handleMobileConfirmReturnBreakdown}
        />
      )}

      {pendingHandover && (
        <CollateralHandoverModal
          isOpen
          orderCode={
            pendingHandover.kind === 'direct'
              ? pendingHandover.createdOrderId
              : pendingHandover.order.receiptCode
          }
          customerName={
            pendingHandover.kind === 'direct'
              ? pendingHandover.draft.customerName
              : pendingHandover.order.customerName
          }
          initialGuarantee={
            pendingHandover.kind === 'direct'
              ? pendingHandover.draft.guaranteeType
              : pendingHandover.order.guaranteeType
          }
          onClose={closeHandoverModal}
          onConfirm={handleConfirmHandover}
        />
      )}
    </>
  );
};
