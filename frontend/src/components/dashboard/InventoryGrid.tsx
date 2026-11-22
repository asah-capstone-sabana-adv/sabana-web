import React, { useEffect, useState } from 'react';
import {
  Search,
  X,
  Plus,
  Calendar,
  ChevronLeft,
  ChevronRight,
  RotateCw,
  LayoutGrid,
  Table2,
  MoreHorizontal,
  Eye,
  Wrench,
  Sparkles,
} from 'lucide-react';
import type { OutdoorEquipment, InventoryFilterState } from '../../utils/inventoryLogic';
import { matchesQuickTab } from '../../utils/inventoryLogic';
import { formatRupiah } from '../../utils/rentalAuth';
import { EquipmentCard } from './EquipmentCard';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Badge } from '../ui/badge';
import { Progress } from '../ui/progress';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../ui/table';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '../ui/dropdown-menu';
import { Tooltip, TooltipContent, TooltipTrigger } from '../ui/tooltip';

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
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');
  const itemsPerPage = viewMode === 'table' ? 10 : 9;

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
    <section className="flex-1 min-w-0 flex flex-col justify-between bg-card border border-border rounded-2xl p-5 h-full overflow-y-auto shadow-xs">
      <div className="space-y-4">
        {/* Top Header of Inventory Column */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3.5 border-b border-border">
          <div>
            <h1 className="font-display text-[20px] font-semibold text-foreground tracking-[-0.02em]">
              Manajemen Stok Alat
            </h1>
            <p className="text-[12px] text-muted-foreground mt-0.5">
              Pantau ketersediaan unit, kondisi perawatan, dan katalog inventaris toko
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="relative inline-flex items-center">
              <label
                htmlFor="inventory-date-input"
                className="flex items-center gap-2 min-h-[36px] px-3 py-1.5 rounded-lg border border-border bg-card text-xs font-medium text-foreground hover:bg-muted cursor-pointer transition-colors"
              >
                <Calendar className="w-3.5 h-3.5 stroke-[1.5] text-muted-foreground" />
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

            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  onClick={handleSync}
                  aria-label="Sinkronkan Stok"
                >
                  <RotateCw className={`size-4 ${syncDone ? 'text-[var(--sabana-growth)] dark:text-[#C7CBB8]' : ''}`} />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Sinkronkan Stok</TooltipContent>
            </Tooltip>
          </div>
        </div>

        {/* Quick Tabs & Action Row */}
        <div className="flex flex-col gap-2.5">
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="w-3.5 h-3.5 stroke-[1.5] absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
              <Input
                type="text"
                value={filters.searchQuery}
                onChange={(e) =>
                  onUpdateFilters({ ...filters, searchQuery: e.target.value })
                }
                placeholder="Cari nama alat, kategori, atau merek..."
                className="pl-9 pr-8 h-9 text-xs"
              />
              {filters.searchQuery && (
                <button
                  type="button"
                  onClick={() => onUpdateFilters({ ...filters, searchQuery: '' })}
                  aria-label="Hapus pencarian"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded text-muted-foreground hover:text-foreground cursor-pointer"
                >
                  <X className="w-3.5 h-3.5 stroke-[1.5]" />
                </button>
              )}
            </div>

            <Button type="button" onClick={onOpenAddModal} className="shrink-0">
              <Plus className="size-4" />
              <span>Tambah Item Baru</span>
            </Button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1 p-1 bg-muted rounded-lg border border-border w-fit">
              {quickTabs.map((tab) => {
                const isActive = filters.quickTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => onUpdateFilters({ ...filters, quickTab: tab.id })}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap tabular-nums ${
                      isActive
                        ? 'bg-card dark:bg-[var(--sabana-surface-accent)] text-primary dark:text-[#F5F6F2] shadow-xs'
                        : 'text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            {/* View Switcher: Grid / Tabel Produk */}
            <div className="inline-flex items-center gap-1 p-1 bg-muted rounded-lg border border-border">
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                  viewMode === 'grid'
                    ? 'bg-card dark:bg-[var(--sabana-surface-accent)] text-foreground shadow-xs'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                <LayoutGrid className="size-3.5" />
                <span>Grid</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('table')}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                  viewMode === 'table'
                    ? 'bg-card dark:bg-[var(--sabana-surface-accent)] text-foreground shadow-xs'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                <Table2 className="size-3.5" />
                <span>Tabel</span>
              </button>
            </div>
          </div>

          <p className="text-[11px] text-muted-foreground px-0.5 tabular-nums">
            Menampilkan <span className="font-semibold text-foreground">{items.length}</span> alat
            {filters.quickTab !== 'all' && ` · Filter ${quickTabLabels[filters.quickTab]}`}
          </p>
        </div>

        {/* Product Grid or Product Table Area */}
        {displayedItems.length === 0 ? (
          <div className="py-16 text-center text-muted-foreground text-xs">
            Tidak ada peralatan yang sesuai dengan filter pencarian
          </div>
        ) : viewMode === 'grid' ? (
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
        ) : (
          <div className="rounded-xl border border-border overflow-hidden">
            <Table>
              <TableHeader className="bg-muted/50">
                <TableRow>
                  <TableHead>Produk</TableHead>
                  <TableHead>Kategori</TableHead>
                  <TableHead className="text-right">Tarif/Hari</TableHead>
                  <TableHead className="text-center">Siap</TableHead>
                  <TableHead className="text-center">Disewa</TableHead>
                  <TableHead className="text-center">Kotor / Rusak</TableHead>
                  <TableHead className="w-[120px]">Ketersediaan</TableHead>
                  <TableHead className="text-right">Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {displayedItems.map((item) => {
                  const readyPct =
                    item.totalStock > 0
                      ? Math.round((item.stockReady / item.totalStock) * 100)
                      : 0;
                  const isRowSelected = selectedItem?.id === item.id;

                  return (
                    <TableRow
                      key={item.id}
                      data-state={isRowSelected ? 'selected' : undefined}
                      onClick={() => onSelectItem(item)}
                      className="cursor-pointer"
                    >
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <img
                            src={item.imageUrl}
                            alt={item.name}
                            className="size-9 rounded-lg object-cover border border-border shrink-0 bg-muted"
                          />
                          <div className="min-w-0">
                            <p className="font-medium text-foreground truncate max-w-[190px]">
                              {item.name}
                            </p>
                            <p className="text-[11px] text-muted-foreground">{item.brand}</p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="secondary">{item.category}</Badge>
                      </TableCell>
                      <TableCell className="text-right font-medium tabular-nums">
                        {formatRupiah(item.rentalPricePerDay)}
                      </TableCell>
                      <TableCell className="text-center tabular-nums">
                        <Badge variant={item.stockReady > 0 ? 'success' : 'destructive'}>
                          {item.stockReady}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-center tabular-nums text-muted-foreground">
                        {item.stockInUse}
                      </TableCell>
                      <TableCell className="text-center tabular-nums">
                        <span className="text-amber-600 dark:text-amber-400">{item.stockDirty}</span>
                        <span className="text-muted-foreground mx-1">/</span>
                        <span className="text-destructive">{item.stockDamaged}</span>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Progress value={readyPct} className="h-1.5 flex-1" />
                          <span className="text-[11px] tabular-nums text-muted-foreground w-8 text-right">
                            {readyPct}%
                          </span>
                        </div>
                      </TableCell>
                      <TableCell className="text-right" onClick={(e) => e.stopPropagation()}>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon-sm" aria-label={`Aksi ${item.name}`}>
                              <MoreHorizontal className="size-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuLabel>Kelola Alat</DropdownMenuLabel>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem onClick={() => onSelectItem(item)}>
                              <Eye className="size-4" />
                              <span>Lihat Detail</span>
                            </DropdownMenuItem>
                            {onQuickAction && (
                              <>
                                <DropdownMenuItem onClick={() => onQuickAction('wash', item)}>
                                  <Sparkles className="size-4" />
                                  <span>Tandai Cuci / Bersih</span>
                                </DropdownMenuItem>
                                <DropdownMenuItem onClick={() => onQuickAction('repair', item)}>
                                  <Wrench className="size-4" />
                                  <span>Kelola Perbaikan</span>
                                </DropdownMenuItem>
                              </>
                            )}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}
      </div>

      {/* Pagination Footer */}
      <div className="pt-4 mt-4 border-t border-border flex flex-col sm:flex-row items-center justify-between text-xs text-muted-foreground gap-3">
        <span className="tabular-nums">
          Menampilkan {items.length === 0 ? 0 : startIndex + 1}–
          {Math.min(startIndex + itemsPerPage, items.length)} dari {items.length} produk
        </span>

        <div className="flex items-center gap-1.5">
          <Button
            type="button"
            variant="outline"
            size="icon-sm"
            onClick={() => setCurrentPage(Math.max(safePage - 1, 1))}
            disabled={safePage === 1}
            aria-label="Halaman sebelumnya"
          >
            <ChevronLeft className="size-3.5" />
          </Button>

          {Array.from({ length: totalPages }).map((_, idx) => {
            const pageNum = idx + 1;
            const isCurrent = pageNum === safePage;
            return (
              <Button
                key={pageNum}
                type="button"
                variant={isCurrent ? 'default' : 'ghost'}
                size="icon-sm"
                onClick={() => setCurrentPage(pageNum)}
                className="tabular-nums text-xs"
              >
                {pageNum}
              </Button>
            );
          })}

          <Button
            type="button"
            variant="outline"
            size="icon-sm"
            onClick={() => setCurrentPage(Math.min(safePage + 1, totalPages))}
            disabled={safePage === totalPages}
            aria-label="Halaman berikutnya"
          >
            <ChevronRight className="size-3.5" />
          </Button>
        </div>
      </div>
    </section>
  );
};
