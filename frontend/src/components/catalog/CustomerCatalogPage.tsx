import React, { useState, useEffect } from 'react';
import { CustomerCatalogModal } from './CustomerCatalogModal';
import { inventoryApi } from '../../api/inventory';
import { ordersApi } from '../../api/orders';
import { syncDetailedStocksWithOrders } from '../../utils/inventoryLogic';
import type { DetailedStockItem, OrderRecord } from '../../utils/systemDiagramLogic';
import { Tent, Loader2 } from 'lucide-react';

interface CustomerCatalogPageProps {
  onNavigateToLogin: () => void;
}

export const CustomerCatalogPage: React.FC<CustomerCatalogPageProps> = ({
  onNavigateToLogin,
}) => {
  const [stockItems, setStockItems] = useState<DetailedStockItem[]>([]);
  const [allOrders, setAllOrders] = useState<OrderRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadData = async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const [stocks, orders] = await Promise.all([
        inventoryApi.getDetailedStocks(),
        ordersApi.getOrders(),
      ]);
      setStockItems(syncDetailedStocksWithOrders(stocks, orders));
      setAllOrders(orders);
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
    setAllOrders((prev) => [newOrder, ...prev]);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#faf9f6] flex flex-col items-center justify-center gap-3 text-[#171717] font-sans">
        <div className="w-12 h-12 rounded-2xl bg-[#143d33] text-white flex items-center justify-center shadow-md animate-pulse">
          <Tent className="w-6 h-6 stroke-[1.75]" />
        </div>
        <div className="flex items-center gap-2 text-sm text-[#78756e]">
          <Loader2 className="w-4 h-4 animate-spin text-[#143d33]" />
          <span>Memuat katalog perlengkapan Sabana Adventure...</span>
        </div>
      </div>
    );
  }

  if (errorMessage && stockItems.length === 0) {
    return (
      <div className="min-h-screen bg-[#faf9f6] flex flex-col items-center justify-center p-6 text-center text-[#171717] font-sans">
        <div className="w-12 h-12 rounded-2xl bg-[#fef2f2] border border-[#f2cfcf] text-[#b44646] flex items-center justify-center mb-4">
          <Tent className="w-6 h-6 stroke-[1.75]" />
        </div>
        <h2 className="text-lg font-semibold text-[#171717] mb-1">Katalog Sedang Tidak Tersedia</h2>
        <p className="text-sm text-[#78756e] max-w-md mb-6">{errorMessage}</p>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => void loadData()}
            className="px-4 py-2 rounded-full bg-[#143d33] text-white text-xs font-semibold hover:bg-[#0f3129] transition-colors cursor-pointer"
          >
            Coba Lagi
          </button>
          <button
            type="button"
            onClick={onNavigateToLogin}
            className="px-4 py-2 rounded-full bg-white border border-[#ece9e2] text-xs font-semibold hover:bg-[#f3f1ec] transition-colors cursor-pointer"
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
