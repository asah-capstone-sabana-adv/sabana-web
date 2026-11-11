import React, { useState } from 'react';
import {
  Search,
  SlidersHorizontal,
  Plus,
  Calendar,
  ChevronLeft,
  ChevronRight,
  RotateCw,
} from 'lucide-react';
import type { OutdoorEquipment, InventoryFilterState } from '../../utils/inventoryLogic';
import { EquipmentCard } from './EquipmentCard';

interface InventoryGridProps {
  items: OutdoorEquipment[];
  selectedItem: OutdoorEquipment | null;
  onSelectItem: (item: OutdoorEquipment) => void;
  filters: InventoryFilterState;
  onUpdateFilters: (newFilters: InventoryFilterState) => void;
  onOpenAddModal: () => void;
  onQuickAction?: (action: string, item: OutdoorEquipment) => void;
  selectedDate: string;
  onDateChange: (date: string) => void;
}

export const InventoryGrid: React.FC<InventoryGridProps> = ({
  items,
  selectedItem,
  onSelectItem,
  filters,
  onUpdateFilters,
  onOpenAddModal,
  onQuickAction,
  selectedDate,
  onDateChange,
}) => {
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 4; // 2x2 grid matches the visual density of the reference image

  const totalPages = Math.ceil(items.length / itemsPerPage) || 1;
  const startIndex = (currentPage - 1) * itemsPerPage;
  const displayedItems = items.slice(startIndex, startIndex + itemsPerPage);

  const quickTabs = [
    { id: 'all', label: 'All', count: items.length },
    { id: 'ready', label: 'In stock', count: 85 },
    { id: 'inUse', label: 'Sedang Disewa', count: 25 },
    { id: 'maintenance', label: 'Perlu Perawatan', count: 10 },
  ] as const;

  return (
    <section className="flex-1 flex flex-col justify-between bg-white rounded-2xl border border-slate-200/80 p-5 shadow-2xs h-full overflow-y-auto">
      <div className="space-y-4">
        {/* Top Header of Inventory Column */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
          <div>
            <h1 className="text-xl font-extrabold text-slate-900 tracking-tight">
              Manajemen Stok Alat & Inventory Toko
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Pantau ketersediaan real-time, kondisi barang, dan pesanan masuk.
            </p>
          </div>

          <div className="flex items-center gap-2">
            {/* Date Picker Button (July 10, 2026 style from reference) */}
            <div className="relative inline-flex items-center">
              <label
                htmlFor="inventory-date-input"
                className="flex items-center gap-2 px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer shadow-2xs"
              >
                <Calendar className="w-3.5 h-3.5 text-slate-500" />
                <span>{selectedDate}</span>
                <input
                  id="inventory-date-input"
                  type="date"
                  className="sr-only"
                  onChange={(e) => {
                    if (e.target.value) {
                      const d = new Date(e.target.value);
                      onDateChange(
                        d.toLocaleDateString('id-ID', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                        })
                      );
                    }
                  }}
                />
              </label>
            </div>

            {/* Refresh Sync Button */}
            <button
              onClick={() => {
                alert('Sinkronisasi data stok lokal dengan server berhasil.');
              }}
              title="Sinkronkan Stok"
              className="p-2 rounded-xl border border-slate-200 text-slate-500 hover:text-slate-800 hover:bg-slate-50 transition-colors shadow-2xs"
            >
              <RotateCw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Quick Tabs & Action Row (Matches Reference: [All] [In stock] [Unavailable] + Search + Add Product) */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          {/* Quick Segmented Tabs */}
          <div className="inline-flex items-center gap-1.5 p-1 bg-slate-100 rounded-xl">
            {quickTabs.map((tab) => {
              const isActive = filters.quickTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => onUpdateFilters({ ...filters, quickTab: tab.id })}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                    isActive
                      ? 'bg-[#593d2b] text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/50'
                  }`}
                >
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* Search Bar & Action Buttons */}
          <div className="flex items-center gap-2">
            <div className="relative flex-1 sm:w-52">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={filters.searchQuery}
                onChange={(e) =>
                  onUpdateFilters({ ...filters, searchQuery: e.target.value })
                }
                placeholder="Cari nama alat / merk..."
                className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:bg-white"
              />
            </div>

            <button
              title="Opsi Filter Tambahan"
              className="p-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 shadow-2xs"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
            </button>

            {/* Primary Action Button (+ Add Product) */}
            <button
              onClick={onOpenAddModal}
              className="px-3.5 py-1.5 rounded-xl bg-emerald-800 hover:bg-emerald-900 active:scale-[0.98] text-white font-bold text-xs flex items-center gap-1.5 shadow-sm transition-all cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
              <span>Tambah Item Baru</span>
            </button>
          </div>
        </div>

        {/* 2-Column Product Cards Grid Area */}
        {displayedItems.length === 0 ? (
          <div className="py-16 text-center text-slate-400 text-xs">
            Tidak ada alat outdoor yang sesuai dengan filter pencarian.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
            {displayedItems.map((item) => (
              <EquipmentCard
                key={item.id}
                item={item}
                isSelected={selectedItem?.id === item.id}
                onSelect={onSelectItem}
                onQuickAction={onQuickAction}
              />
            ))}
          </div>
        )}
      </div>

      {/* Pagination Footer (Showing 1 - 4 of X Products with < 1 2 3 ... 8 >) */}
      <div className="pt-4 mt-4 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500 gap-3">
        <span>
          Showing {items.length === 0 ? 0 : startIndex + 1} -{' '}
          {Math.min(startIndex + itemsPerPage, items.length)} of {items.length} Products
        </span>

        <div className="flex items-center gap-1">
          <button
            onClick={() => setCurrentPage((p) => Math.max(p - 1, 1))}
            disabled={currentPage === 1}
            className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>

          {Array.from({ length: totalPages }).map((_, idx) => {
            const pageNum = idx + 1;
            const isCurrent = pageNum === currentPage;
            return (
              <button
                key={pageNum}
                onClick={() => setCurrentPage(pageNum)}
                className={`w-7 h-7 rounded-lg text-xs font-bold transition-colors ${
                  isCurrent
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                {pageNum}
              </button>
            );
          })}

          <button
            onClick={() => setCurrentPage((p) => Math.min(p + 1, totalPages))}
            disabled={currentPage === totalPages}
            className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </section>
  );
};
