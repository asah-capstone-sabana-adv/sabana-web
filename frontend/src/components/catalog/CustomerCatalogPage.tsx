import React, { useState, useEffect } from 'react';
import { CustomerCatalogModal } from './CustomerCatalogModal';
import { publicApi } from '../../api/public';
import { toPublicDetailedStockItem } from '../../api/mappers';
import { resolveItemPresentation } from '../../data/catalogPresentation';
import type { DetailedStockItem, OrderRecord } from '../../utils/systemDiagramLogic';
import { Loader2 } from 'lucide-react';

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
      <div className="min-h-screen bg-[#3D6F52] flex flex-col items-center justify-center gap-3 text-[#F4F6F3] font-sans">
        <img
          src="/sabana-logo.svg"
          alt="Sabana Adventure"
          className="w-12 h-12 rounded-[14px] shadow-md animate-pulse"
        />
        <div className="flex items-center gap-2 text-sm text-[#F4F6F3]/85">
          <Loader2 className="w-4 h-4 animate-spin text-[#F4F6F3]" />
          <span>Memuat katalog perlengkapan Sabana Adventure...</span>
        </div>
      </div>
    );
  }

  if (errorMessage && stockItems.length === 0) {
    return (
      <div className="min-h-screen bg-[#3D6F52] flex flex-col items-center justify-center p-6 text-center text-[#F4F6F3] font-sans">
        <img
          src="/sabana-logo.svg"
          alt="Sabana Adventure"
          className="w-12 h-12 rounded-[14px] shadow-md mb-4 opacity-90"
        />
        <h2 className="font-display text-lg font-bold text-[#F4F6F3] mb-1">Katalog Sedang Tidak Tersedia</h2>
        <p className="text-sm text-[#F4F6F3]/80 max-w-md mb-6">{errorMessage}</p>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => void loadData()}
            className="px-5 py-2.5 rounded-full bg-[#111B14] hover:bg-[#1E2720] text-[#F4F6F3] text-xs font-semibold transition-colors cursor-pointer"
          >
            Coba Lagi
          </button>
          <button
            type="button"
            onClick={onNavigateToLogin}
            className="px-5 py-2.5 rounded-full bg-white/15 hover:bg-white/25 border border-white/20 text-[#F4F6F3] text-xs font-semibold transition-colors cursor-pointer"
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
