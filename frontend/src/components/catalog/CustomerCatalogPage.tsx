import React, { useState, useEffect } from 'react';
import { CustomerCatalogModal } from './CustomerCatalogModal';
import { inventoryApi } from '../../api/inventory';
import { ordersApi } from '../../api/orders';
import { syncDetailedStocksWithOrders } from '../../utils/inventoryLogic';
import type { DetailedStockItem, OrderRecord } from '../../utils/systemDiagramLogic';
import { Loader2 } from 'lucide-react';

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
      <div className="min-h-screen bg-[#faf9f6] dark:bg-[#121413] flex flex-col items-center justify-center gap-3 text-[#171717] dark:text-[#f3f1ec] font-sans">
        <img
          src="/sabana-logo.svg"
          alt="Sabana Adventure"
          className="w-12 h-12 rounded-[12px] shadow-sm animate-pulse"
        />
        <div className="flex items-center gap-2 text-sm text-[#78756e] dark:text-[#918e86]">
          <Loader2 className="w-4 h-4 animate-spin text-[#143d33] dark:text-[#4ead82]" />
          <span>Memuat katalog perlengkapan Sabana Adventure...</span>
        </div>
      </div>
    );
  }

  if (errorMessage && stockItems.length === 0) {
    return (
      <div className="min-h-screen bg-[#faf9f6] dark:bg-[#121413] flex flex-col items-center justify-center p-6 text-center text-[#171717] dark:text-[#f3f1ec] font-sans">
        <img
          src="/sabana-logo.svg"
          alt="Sabana Adventure"
          className="w-12 h-12 rounded-[12px] shadow-sm mb-4 opacity-80"
        />
        <h2 className="text-lg font-semibold text-[#171717] dark:text-[#f3f1ec] mb-1">Katalog Sedang Tidak Tersedia</h2>
        <p className="text-sm text-[#78756e] dark:text-[#918e86] max-w-md mb-6">{errorMessage}</p>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => void loadData()}
            className="px-4 py-2 rounded-full bg-[#143d33] dark:bg-[#2d7a58] text-white text-xs font-semibold hover:bg-[#0f3129] dark:hover:bg-[#246246] transition-colors cursor-pointer"
          >
            Coba Lagi
          </button>
          <button
            type="button"
            onClick={onNavigateToLogin}
            className="px-4 py-2 rounded-full bg-white dark:bg-[#191c1a] border border-[#ece9e2] dark:border-[#2a2f2c] text-[#171717] dark:text-[#f3f1ec] text-xs font-semibold hover:bg-[#f3f1ec] dark:hover:bg-[#222624] transition-colors cursor-pointer"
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
