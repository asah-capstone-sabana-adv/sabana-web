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
  allItems?: OutdoorEquipment[];
  selectedItem: OutdoorEquipment | null;
  onSelectItem: (item: OutdoorEquipment) => void;
  filters: InventoryFilterState;
  onUpdateFilters: (newFilters: InventoryFilterState) => void;
  onOpenAddModal: () => void;
  onQuickAction?: (action: string, item: OutdoorEquipment) => void;
  onSyncNotify?: () => void;
  selectedDate: string;
  onDateChange: (date: string) => void;
}

export const InventoryGrid: React.FC<InventoryGridProps> = ({
  items,
  allItems,
  selectedItem,
  onSelectItem,
  filters,
  onUpdateFilters,
  onOpenAddModal,
  onQuickAction,
  onSyncNotify,
  selectedDate,
  onDateChange,
}) => {
  const [currentPage, setCurrentPage] = useState(1);
  const [syncDone, setSyncDone] = useState(false);
  const itemsPerPage = 6;

  const sourceForCounts = allItems || items;
  const totalPages = Math.ceil(items.length / itemsPerPage) || 1;
  const startIndex = (currentPage - 1) * itemsPerPage;
  const displayedItems = items.slice(startIndex, startIndex + itemsPerPage);

  const quickTabs = [
    { id: 'all', label: `Semua (${sourceForCounts.length})` },
    {
      id: 'ready',
      label: `Tersedia (${sourceForCounts.filter((i) => i.stockReady > 0).length})`,
    },
    {
      id: 'inUse',
      label: `Disewa (${sourceForCounts.filter((i) => i.stockInUse > 0).length})`,
    },
    {
      id: 'maintenance',
      label: `Perawatan (${sourceForCounts.filter((i) => i.stockDirty + (i.stockWashing || 0) + i.stockDamaged + (i.stockRepairing || 0) > 0).length})`,
    },
  ] as const;

  const handleSync = () => {
    if (onSyncNotify) {
      onSyncNotify();
    } else {
      setSyncDone(true);
      setTimeout(() => setSyncDone(false), 2000);
    }
  };

  return (
    <section className="flex-1 min-w-0 flex flex-col justify-between glass-panel rounded-[22px] p-6 h-full overflow-y-auto">
      <div className="space-y-4">
        {/* Top Header of Inventory Column */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3.5 border-b border-[#185c47]/10">
          <div>
            <h1 className="font-display text-[22px] font-semibold text-[#27272a] tracking-[-0.02em]">
              Manajemen Stok Alat
            </h1>
            <p className="text-[12px] text-[#8a9099] mt-0.5">
              Pantau ketersediaan unit, kondisi perawatan, dan katalog inventaris toko.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="relative inline-flex items-center">
              <label
                htmlFor="inventory-date-input"
                className="flex items-center gap-2 px-3.5 py-1.5 rounded-full glass-card text-xs font-semibold text-[#27272a] hover:bg-white/85 cursor-pointer transition-all"
              >
                <Calendar className="w-3.5 h-3.5 text-[#8a9099]" />
                <span className="tabular-nums">{selectedDate}</span>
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

            <button
              onClick={handleSync}
              aria-label="Sinkronkan Stok"
              title="Sinkronkan Stok"
              className="p-2 rounded-full glass-card text-[#8a9099] hover:text-[#185c47] hover:bg-white/85 transition-all cursor-pointer"
            >
              <RotateCw className={`w-3.5 h-3.5 ${syncDone ? 'text-[#185c47]' : ''}`} />
            </button>
          </div>
        </div>

        {/* Quick Tabs & Action Row */}
        <div className="flex flex-col gap-2.5">
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="w-3.5 h-3.5 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#a0a5ac]" />
              <input
                type="text"
                value={filters.searchQuery}
                onChange={(e) =>
                  onUpdateFilters({ ...filters, searchQuery: e.target.value })
                }
                placeholder="Cari nama alat / merk..."
                className="w-full pl-9 pr-3.5 py-2 text-xs glass-input rounded-full text-[#27272a] placeholder-[#8a9099] focus:outline-none focus:border-[#185c47] focus:bg-white/95 transition-all"
              />
            </div>

            <button
              aria-label="Opsi Filter Tambahan"
              title="Opsi Filter Tambahan"
              className="p-2 rounded-full glass-card text-[#8a9099] hover:text-[#27272a] hover:bg-white/85 transition-all cursor-pointer shrink-0"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
            </button>

            <button
              onClick={onOpenAddModal}
              className="px-4 min-h-[38px] rounded-full bg-[#185c47]/92 hover:bg-[#134938] text-white border border-white/20 shadow-[0_6px_18px_rgba(24,92,71,0.2)] font-semibold text-xs flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5 stroke-[2.2]" />
              <span>Tambah Item Baru</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1 p-1 glass-segmented rounded-full w-fit">
            {quickTabs.map((tab) => {
              const isActive = filters.quickTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => onUpdateFilters({ ...filters, quickTab: tab.id })}
                  className={`px-3.5 py-1.5 text-xs font-semibold rounded-full transition-all cursor-pointer whitespace-nowrap ${
                    isActive
                      ? 'bg-white/95 text-[#185c47] shadow-[0_2px_10px_rgba(24,92,71,0.08)]'
                      : 'text-[#8a9099] hover:text-[#27272a]'
                  }`}
                >
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* 3-Column Product Cards Grid Area */}
        {displayedItems.length === 0 ? (
          <div className="py-16 text-center text-[#8a9099] text-xs">
            Tidak ada alat outdoor yang sesuai dengan filter pencarian.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5 pt-1">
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

      {/* Pagination Footer */}
      <div className="pt-4 mt-4 border-t border-[#185c47]/10 flex flex-col sm:flex-row items-center justify-between text-xs text-[#8a9099] gap-3">
        <span className="tabular-nums">
          Menampilkan {items.length === 0 ? 0 : startIndex + 1} -{' '}
          {Math.min(startIndex + itemsPerPage, items.length)} dari {items.length} produk
        </span>

        <div className="flex items-center gap-1.5">
          <button
            onClick={() => setCurrentPage((p) => Math.max(p - 1, 1))}
            disabled={currentPage === 1}
            aria-label="Halaman sebelumnya"
            className="p-1.5 rounded-full glass-card text-[#525866] hover:bg-white/85 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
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
                className={`w-7 h-7 rounded-full text-xs font-semibold tabular-nums transition-all cursor-pointer ${
                  isCurrent
                    ? 'bg-[#185c47]/92 text-white shadow-[0_4px_12px_rgba(24,92,71,0.2)]'
                    : 'text-[#525866] hover:bg-white/75'
                }`}
              >
                {pageNum}
              </button>
            );
          })}

          <button
            onClick={() => setCurrentPage((p) => Math.min(p + 1, totalPages))}
            disabled={currentPage === totalPages}
            aria-label="Halaman berikutnya"
            className="p-1.5 rounded-full glass-card text-[#525866] hover:bg-white/85 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </section>
  );
};
