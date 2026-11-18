import React, { useEffect, useState } from 'react';
import {
  Search,
  X,
  Plus,
  Calendar,
  ChevronLeft,
  ChevronRight,
  RotateCw,
} from 'lucide-react';
import type { OutdoorEquipment, InventoryFilterState } from '../../utils/inventoryLogic';
import { matchesQuickTab } from '../../utils/inventoryLogic';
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
  const itemsPerPage = 9;

  useEffect(() => {
    setCurrentPage(1);
  }, [filters]);

  const sourceForCounts = allItems || items;
  const totalPages = Math.ceil(items.length / itemsPerPage) || 1;
  const safePage = Math.min(currentPage, totalPages);
  const startIndex = (safePage - 1) * itemsPerPage;
  const displayedItems = items.slice(startIndex, startIndex + itemsPerPage);

  const quickTabLabels: Record<InventoryFilterState['quickTab'], string> = {
    all: 'Semua',
    ready: 'Tersedia',
    inUse: 'Disewa',
    maintenance: 'Perawatan',
  };

  const quickTabs = [
    { id: 'all', label: `Semua (${sourceForCounts.length})` },
    {
      id: 'ready',
      label: `Tersedia (${sourceForCounts.filter((i) => matchesQuickTab(i, 'ready')).length})`,
    },
    {
      id: 'inUse',
      label: `Disewa (${sourceForCounts.filter((i) => matchesQuickTab(i, 'inUse')).length})`,
    },
    {
      id: 'maintenance',
      label: `Perawatan (${sourceForCounts.filter((i) => matchesQuickTab(i, 'maintenance')).length})`,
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
    <section className="flex-1 min-w-0 flex flex-col justify-between glass-panel rounded-[16px] p-5 h-full overflow-y-auto">
      <div className="space-y-4">
        {/* Top Header of Inventory Column */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3.5 border-b border-[#e5e5e0]">
          <div>
            <h1 className="font-display text-[20px] font-semibold text-[#171717] tracking-[-0.02em]">
              Manajemen Stok Alat
            </h1>
            <p className="text-[12px] text-[#737373] mt-0.5">
              Pantau ketersediaan unit, kondisi perawatan, dan katalog inventaris toko
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="relative inline-flex items-center">
              <label
                htmlFor="inventory-date-input"
                className="flex items-center gap-2 min-h-[36px] px-3 py-1.5 rounded-[8px] glass-card text-xs font-medium text-[#171717] hover:bg-[#f6f6f3] cursor-pointer transition-colors"
              >
                <Calendar className="w-3.5 h-3.5 stroke-[1.5] text-[#737373]" />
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
              className="min-h-[36px] min-w-[36px] p-2 rounded-[8px] glass-card text-[#737373] hover:text-[#185c47] hover:bg-[#f6f6f3] transition-colors flex items-center justify-center cursor-pointer"
            >
              <RotateCw className={`w-3.5 h-3.5 stroke-[1.5] ${syncDone ? 'text-[#185c47]' : ''}`} />
            </button>
          </div>
        </div>

        {/* Quick Tabs & Action Row */}
        <div className="flex flex-col gap-2.5">
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="w-3.5 h-3.5 stroke-[1.5] absolute left-3 top-1/2 -translate-y-1/2 text-[#737373]" />
              <input
                type="text"
                value={filters.searchQuery}
                onChange={(e) =>
                  onUpdateFilters({ ...filters, searchQuery: e.target.value })
                }
                placeholder="Cari nama alat, kategori, atau merek..."
                className="w-full min-h-[38px] pl-9 pr-8 py-2 text-xs glass-input rounded-[8px] text-[#171717] placeholder-[#737373] focus:outline-none focus:border-[#185c47] transition-colors"
              />
              {filters.searchQuery && (
                <button
                  type="button"
                  onClick={() => onUpdateFilters({ ...filters, searchQuery: '' })}
                  aria-label="Hapus pencarian"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-[4px] text-[#737373] hover:text-[#171717] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5 stroke-[1.5]" />
                </button>
              )}
            </div>

            <button
              onClick={onOpenAddModal}
              className="px-3.5 min-h-[38px] rounded-[8px] bg-[#185c47] hover:bg-[#134938] text-white border border-[#134938] font-medium text-xs flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5 stroke-[1.75]" />
              <span>Tambah Item Baru</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1 p-1 glass-segmented rounded-[8px] w-fit">
            {quickTabs.map((tab) => {
              const isActive = filters.quickTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => onUpdateFilters({ ...filters, quickTab: tab.id })}
                  className={`px-3 py-1.5 text-xs font-medium rounded-[6px] transition-colors cursor-pointer whitespace-nowrap tabular-nums ${
                    isActive
                      ? 'bg-white text-[#185c47] shadow-[0_1px_2px_rgba(0,0,0,0.04)]'
                      : 'text-[#737373] hover:text-[#171717]'
                  }`}
                >
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          <p className="text-[11px] text-[#737373] px-0.5 tabular-nums">
            Menampilkan <span className="font-semibold text-[#525252]">{items.length}</span> alat
            {filters.quickTab !== 'all' && ` · Filter ${quickTabLabels[filters.quickTab]}`}
          </p>
        </div>

        {/* 3-Column Product Cards Grid Area */}
        {displayedItems.length === 0 ? (
          <div className="py-16 text-center text-[#737373] text-xs">
            Tidak ada peralatan yang sesuai dengan filter pencarian
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 pt-1">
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
      <div className="pt-4 mt-4 border-t border-[#e5e5e0] flex flex-col sm:flex-row items-center justify-between text-xs text-[#737373] gap-3">
        <span className="tabular-nums">
          Menampilkan {items.length === 0 ? 0 : startIndex + 1}–
          {Math.min(startIndex + itemsPerPage, items.length)} dari {items.length} produk
        </span>

        <div className="flex items-center gap-1.5">
          <button
            onClick={() => setCurrentPage(Math.max(safePage - 1, 1))}
            disabled={safePage === 1}
            aria-label="Halaman sebelumnya"
            className="p-1.5 rounded-[6px] glass-card text-[#525252] hover:bg-[#f6f6f3] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
          >
            <ChevronLeft className="w-3.5 h-3.5 stroke-[1.5]" />
          </button>

          {Array.from({ length: totalPages }).map((_, idx) => {
            const pageNum = idx + 1;
            const isCurrent = pageNum === safePage;
            return (
              <button
                key={pageNum}
                onClick={() => setCurrentPage(pageNum)}
                className={`w-7 h-7 rounded-[6px] text-xs font-medium tabular-nums transition-colors cursor-pointer ${
                  isCurrent
                    ? 'bg-[#185c47] text-white'
                    : 'text-[#525252] hover:bg-[#f6f6f3]'
                }`}
              >
                {pageNum}
              </button>
            );
          })}

          <button
            onClick={() => setCurrentPage(Math.min(safePage + 1, totalPages))}
            disabled={safePage === totalPages}
            aria-label="Halaman berikutnya"
            className="p-1.5 rounded-[6px] glass-card text-[#525252] hover:bg-[#f6f6f3] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
          >
            <ChevronRight className="w-3.5 h-3.5 stroke-[1.5]" />
          </button>
        </div>
      </div>
    </section>
  );
};
