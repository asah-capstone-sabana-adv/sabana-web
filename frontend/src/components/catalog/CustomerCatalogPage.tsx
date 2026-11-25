import React, { useState, useEffect } from 'react';
import { CustomerCatalogModal } from './CustomerCatalogModal';
import { publicApi } from '../../api/public';
import { toPublicDetailedStockItem } from '../../api/mappers';
import { resolveItemPresentation } from '../../data/catalogPresentation';
import type { DetailedStockItem, OrderRecord } from '../../utils/systemDiagramLogic';
import { Skeleton } from '../ui/skeleton';

const RECENT_PUBLIC_ORDERS_KEY = 'sabana_public_recent_orders_v1';

function readRecentPublicOrders(): OrderRecord[] {
  try {
    const raw = localStorage.getItem(RECENT_PUBLIC_ORDERS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as OrderRecord[]) : [];
  } catch {
    return [];
  }
}

function saveRecentPublicOrders(orders: OrderRecord[]): void {
  try {
    localStorage.setItem(RECENT_PUBLIC_ORDERS_KEY, JSON.stringify(orders.slice(0, 20)));
  } catch {
    // Ignore storage quota errors in private browsing modes
  }
}

interface CustomerCatalogPageProps {
  onNavigateToLogin: () => void;
}

export const CustomerCatalogPage: React.FC<CustomerCatalogPageProps> = ({
  onNavigateToLogin,
}) => {
  const [stockItems, setStockItems] = useState<DetailedStockItem[]>([]);
  const [allOrders, setAllOrders] = useState<OrderRecord[]>(() => readRecentPublicOrders());
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadData = async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const publicItems = await publicApi.getItems();
      const mapped = publicItems.map((item) =>
        toPublicDetailedStockItem(item, resolveItemPresentation(item))
      );
      setStockItems(mapped);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Gagal memuat katalog alat outdoor.';
      setErrorMessage(msg);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, []);

  const handleAddNewOrder = (newOrder: OrderRecord) => {
    setAllOrders((prev) => {
      const next = [newOrder, ...prev.filter((o) => o.id !== newOrder.id)];
      saveRecentPublicOrders(next);
      return next;
    });
  };

  if (isLoading) {
    return (
      <div
        aria-busy="true"
        aria-label="Memuat katalog perlengkapan Sabana Adventure"
        className="min-h-screen bg-[#FFFFFF] flex flex-col text-[#111B14] font-sans"
      >
        <header className="bg-white/95 border-b border-[#E4EAE5] h-[60px] px-4 sm:px-6 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Skeleton className="w-9 h-9 rounded-[12px] bg-[#E6EFE8]" />
            <div className="space-y-1.5">
              <Skeleton className="h-3.5 w-28 rounded-full bg-[#DCE5DE]" />
              <Skeleton className="h-2.5 w-20 rounded-full bg-[#E6EFE8]" />
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Skeleton className="w-9 h-9 rounded-full bg-[#F1F4F0]" />
            <Skeleton className="w-9 h-9 rounded-full bg-[#F1F4F0]" />
          </div>
        </header>

        <div className="max-w-5xl w-full mx-auto px-4 sm:px-6 py-5 space-y-6">
          <Skeleton className="h-[185px] sm:h-[210px] w-full rounded-[24px] bg-[#1E3A2B]/85" />

          <div className="flex items-center gap-4 overflow-hidden pb-1">
            {[1, 2, 3, 4, 5].map((n) => (
              <div key={n} className="flex flex-col items-center gap-2 shrink-0">
                <Skeleton className={`w-12 h-12 rounded-full ${n === 1 ? 'bg-[#1E3A2B]' : 'bg-[#F1F4F0]'}`} />
                <Skeleton className="h-2.5 w-10 rounded-full bg-[#E4EAE5]" />
              </div>
            ))}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
            {[1, 2, 3, 4].map((n) => (
              <div
                key={n}
                className="bg-[#FFFFFF] border border-[#E4EAE5] rounded-[20px] p-3 space-y-3"
              >
                <Skeleton className="aspect-[4/3] w-full rounded-[16px] bg-[#F1F4F0]" />
                <div className="space-y-1.5">
                  <Skeleton className="h-3.5 w-3/4 rounded-full bg-[#E4EAE5]" />
                  <Skeleton className="h-3 w-1/2 rounded-full bg-[#F1F4F0]" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (errorMessage && stockItems.length === 0) {
    return (
      <div className="min-h-screen bg-[#FFFFFF] flex flex-col items-center justify-center p-6 text-center text-[#111B14] font-sans">
        <img
          src="/sabana-logo.svg"
          alt="Sabana Adventure"
          className="w-12 h-12 rounded-[14px] shadow-md mb-4 opacity-90"
        />
        <h2 className="font-display text-lg font-bold text-[#111B14] mb-1">Katalog Sedang Tidak Tersedia</h2>
        <p className="text-sm text-[#586B5E] max-w-md mb-6">{errorMessage}</p>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => void loadData()}
            className="px-5 py-2.5 rounded-full bg-[#1E3A2B] hover:bg-[#2B4F3B] text-[#FFFFFF] text-xs font-semibold transition-colors cursor-pointer"
          >
            Coba Lagi
          </button>
          <button
            type="button"
            onClick={onNavigateToLogin}
            className="px-5 py-2.5 rounded-full bg-[#F1F4F0] hover:bg-[#E6EFE8] border border-[#D2DFD6] text-[#111B14] text-xs font-semibold transition-colors cursor-pointer"
          >
            Masuk Pegawai
          </button>
        </div>
      </div>
    );
  }

  return (
    <CustomerCatalogModal
      isOpen={true}
      onClose={onNavigateToLogin}
      stockItems={stockItems}
      allOrders={allOrders}
      onAddNewOrder={handleAddNewOrder}
    />
  );
};
