import React, { useState } from 'react';
import { ChevronDown, ChevronUp, RotateCcw } from 'lucide-react';
import type { InventoryFilterState, OutdoorEquipment } from '../../utils/inventoryLogic';
import { EQUIPMENT_CATEGORIES } from '../../types/inventory';
import { formatRupiah } from '../../utils/rentalAuth';

interface FilterPanelProps {
  items: OutdoorEquipment[];
  filters: InventoryFilterState;
  onUpdateFilters: (newFilters: InventoryFilterState) => void;
  onResetFilters: () => void;
}

export const FilterPanel: React.FC<FilterPanelProps> = ({
  items,
  filters,
  onUpdateFilters,
  onResetFilters,
}) => {
  const [collapsed, setCollapsed] = useState({
    supplier: false,
    category: false,
    condition: false,
    price: false,
    brand: false,
  });

  const toggleSection = (section: keyof typeof collapsed) => {
    setCollapsed((prev) => ({ ...prev, [section]: !prev[section] }));
  };

  const countUnitsByCategory = (cat: string) =>
    items.filter((i) => i.category === cat).reduce((acc, i) => acc + i.totalStock, 0);

  const countUnitsByBrand = (brand: string) =>
    items
      .filter((i) => {
        const lower = i.brand.toLowerCase();
        const target = brand.toLowerCase();
        if (target === 'arei') return lower.includes('arei') || lower.includes('rei');
        return lower.includes(target);
      })
      .reduce((acc, i) => acc + i.totalStock, 0);

  const categories = EQUIPMENT_CATEGORIES.map((name) => ({
    name,
    count: countUnitsByCategory(name),
  }));

  const conditions = [
    {
      name: 'Siap Sewa',
      count: items.reduce((acc, i) => acc + i.stockReady, 0),
      color: 'text-[var(--sabana-growth)]',
    },
    {
      name: 'Kotor / Perlu Cuci',
      count: items.reduce((acc, i) => acc + i.stockDirty + (i.stockWashing || 0), 0),
      color: 'text-[var(--sabana-amber)]',
    },
    {
      name: 'Sedang Diperbaiki',
      count: items.reduce((acc, i) => acc + i.stockDamaged + (i.stockRepairing || 0), 0),
      color: 'text-[var(--sabana-crimson)]',
    },
  ];

  const brands = [
    { name: 'Tendaki', count: countUnitsByBrand('Tendaki') },
    { name: 'Consina', count: countUnitsByBrand('Consina') },
    { name: 'Naturehike', count: countUnitsByBrand('Naturehike') },
    { name: 'Eiger', count: countUnitsByBrand('Eiger') },
    { name: 'Arei', count: countUnitsByBrand('Arei') },
    { name: 'Sabana Gear', count: countUnitsByBrand('Sabana') },
  ];

  const handleCategoryToggle = (categoryName: string) => {
    const nextCategories = filters.categories.includes(categoryName)
      ? filters.categories.filter((c) => c !== categoryName)
      : [...filters.categories, categoryName];
    onUpdateFilters({ ...filters, categories: nextCategories });
  };

  const handleConditionToggle = (conditionName: string) => {
    const nextConditions = filters.conditions.includes(conditionName)
      ? filters.conditions.filter((c) => c !== conditionName)
      : [...filters.conditions, conditionName];
    onUpdateFilters({ ...filters, conditions: nextConditions });
  };

  const handleBrandToggle = (brandName: string) => {
    const nextBrands = filters.brands.includes(brandName)
      ? filters.brands.filter((b) => b !== brandName)
      : [...filters.brands, brandName];
    onUpdateFilters({ ...filters, brands: nextBrands });
  };

  const handlePriceChange = (maxPrice: number) => {
    onUpdateFilters({ ...filters, priceRange: [0, maxPrice] });
  };

  const totalUnitsAll = items.reduce((acc, i) => acc + i.totalStock, 0);
  const totalReadyAll = items.reduce((acc, i) => acc + i.stockReady, 0);

  return (
    <aside className="w-full lg:w-64 xl:w-72 glass-panel rounded-[16px] p-5 flex flex-col gap-4 h-full overflow-y-auto shrink-0">
      {/* Header Panel Filter */}
      <div className="flex items-center justify-between pb-3 border-b border-[var(--sabana-border)]">
        <div>
          <h2 className="font-display text-[15px] font-semibold text-[var(--sabana-ink)]">
            Filter Peralatan
          </h2>
          <p className="text-[11px] text-[var(--sabana-muted)]">Sesuaikan kriteria stok alat</p>
        </div>
        <button
          onClick={onResetFilters}
          title="Reset Semua Filter"
          className="text-xs text-[var(--sabana-muted)] hover:text-[var(--sabana-growth)] flex items-center gap-1 font-medium transition-colors cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5 stroke-[1.5]" />
          <span>Reset</span>
        </button>
      </div>

      {/* 1. Ringkasan Status Gudang */}
      <div className="border-b border-[var(--sabana-border)] pb-4">
        <button
          onClick={() => toggleSection('supplier')}
          className="w-full flex items-center justify-between text-xs font-medium text-[var(--sabana-ink-secondary)] mb-2.5 cursor-pointer"
        >
          <span>Ringkasan gudang</span>
          {collapsed.supplier ? <ChevronDown className="w-3.5 h-3.5 stroke-[1.5] text-[var(--sabana-muted)]" /> : <ChevronUp className="w-3.5 h-3.5 stroke-[1.5] text-[var(--sabana-muted)]" />}
        </button>

        {!collapsed.supplier && (
          <div className="space-y-1.5 pt-0.5 text-xs text-[var(--sabana-ink-secondary)] tabular-nums">
            <div className="flex items-center justify-between py-1 px-2.5 rounded-[6px] bg-[var(--sabana-surface-muted)] border border-[var(--sabana-border)]">
              <span>Produk katalog</span>
              <span className="font-semibold text-[var(--sabana-ink)]">{items.length} item</span>
            </div>
            <div className="flex items-center justify-between py-1 px-2.5 rounded-[6px] bg-[var(--sabana-surface-muted)] border border-[var(--sabana-border)]">
              <span>Unit siap sewa</span>
              <span className="font-semibold text-[var(--sabana-growth)]">{totalReadyAll} / {totalUnitsAll}</span>
            </div>
          </div>
        )}
      </div>

      {/* 2. Filter Kategori */}
      <div className="border-b border-[var(--sabana-border)] pb-4">
        <button
          onClick={() => toggleSection('category')}
          className="w-full flex items-center justify-between text-xs font-medium text-[var(--sabana-ink-secondary)] mb-2.5 cursor-pointer"
        >
          <span>Kategori alat</span>
          {collapsed.category ? <ChevronDown className="w-3.5 h-3.5 stroke-[1.5] text-[var(--sabana-muted)]" /> : <ChevronUp className="w-3.5 h-3.5 stroke-[1.5] text-[var(--sabana-muted)]" />}
        </button>

        {!collapsed.category && (
          <div className="space-y-2 pt-0.5">
            {categories.map((cat) => {
              const isChecked = filters.categories.includes(cat.name);
              return (
                <label
                  key={cat.name}
                  className="flex items-center justify-between text-xs text-[var(--sabana-ink)] cursor-pointer select-none"
                >
                  <div className="flex items-center gap-2.5">
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={() => handleCategoryToggle(cat.name)}
                      className="w-4 h-4 rounded-[4px] border-[var(--sabana-border)] accent-[var(--sabana-primary)] cursor-pointer"
                    />
                    <span className={isChecked ? 'font-medium text-[var(--sabana-growth)]' : 'font-normal text-[var(--sabana-ink-secondary)]'}>
                      {cat.name}
                    </span>
                  </div>
                  <span className="text-[11px] text-[var(--sabana-muted)] tabular-nums">
                    {cat.count}
                  </span>
                </label>
              );
            })}
          </div>
        )}
      </div>

      {/* 3. Filter Kondisi Alat (Status Per Unit) */}
      <div className="border-b border-[var(--sabana-border)] pb-4">
        <button
          onClick={() => toggleSection('condition')}
          className="w-full flex items-center justify-between text-xs font-medium text-[var(--sabana-ink-secondary)] mb-2.5 cursor-pointer"
        >
          <span>Kondisi alat</span>
          {collapsed.condition ? <ChevronDown className="w-3.5 h-3.5 stroke-[1.5] text-[var(--sabana-muted)]" /> : <ChevronUp className="w-3.5 h-3.5 stroke-[1.5] text-[var(--sabana-muted)]" />}
        </button>

        {!collapsed.condition && (
          <div className="space-y-2 pt-0.5">
            {conditions.map((cond) => {
              const isChecked = filters.conditions.includes(cond.name);
              return (
                <label
                  key={cond.name}
                  className="flex items-center justify-between text-xs text-[var(--sabana-ink)] cursor-pointer select-none"
                >
                  <div className="flex items-center gap-2.5">
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={() => handleConditionToggle(cond.name)}
                      className="w-4 h-4 rounded-[4px] border-[var(--sabana-border)] accent-[var(--sabana-primary)] cursor-pointer"
                    />
                    <span className={`${cond.color} ${isChecked ? 'font-semibold' : 'font-medium'}`}>
                      {cond.name}
                    </span>
                  </div>
                  <span className="text-[11px] text-[var(--sabana-muted)] tabular-nums">
                    {cond.count}
                  </span>
                </label>
              );
            })}
          </div>
        )}
      </div>

      {/* 4. Filter Harga Sewa per Hari (Price Range) */}
      <div className="border-b border-[var(--sabana-border)] pb-4">
        <button
          onClick={() => toggleSection('price')}
          className="w-full flex items-center justify-between text-xs font-medium text-[var(--sabana-ink-secondary)] mb-2.5 cursor-pointer"
        >
          <span>Harga sewa / hari</span>
          {collapsed.price ? <ChevronDown className="w-3.5 h-3.5 stroke-[1.5] text-[var(--sabana-muted)]" /> : <ChevronUp className="w-3.5 h-3.5 stroke-[1.5] text-[var(--sabana-muted)]" />}
        </button>

        {!collapsed.price && (
          <div className="space-y-3 pt-0.5">
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="p-2.5 rounded-[8px] bg-[var(--sabana-surface-muted)] border border-[var(--sabana-border)]">
                <span className="text-[10px] text-[var(--sabana-muted)] block">Min</span>
                <span className="font-semibold text-[var(--sabana-ink)] tabular-nums">{formatRupiah(filters.priceRange[0])}</span>
              </div>
              <div className="p-2.5 rounded-[8px] bg-[var(--sabana-surface-muted)] border border-[var(--sabana-border)]">
                <span className="text-[10px] text-[var(--sabana-muted)] block">Maks</span>
                <span className="font-semibold text-[var(--sabana-ink)] tabular-nums">{formatRupiah(filters.priceRange[1])}</span>
              </div>
            </div>

            <input
              type="range"
              min={5000}
              max={100000}
              step={5000}
              value={filters.priceRange[1]}
              onChange={(e) => handlePriceChange(Number(e.target.value))}
              className="w-full accent-[var(--sabana-primary)] cursor-pointer"
            />
            <div className="flex justify-between text-[10px] text-[var(--sabana-muted)] tabular-nums">
              <span>Rp3.000</span>
              <span>Rp100.000+</span>
            </div>
          </div>
        )}
      </div>

      {/* 5. Filter Brand / Merk Outdoor */}
      <div>
        <button
          onClick={() => toggleSection('brand')}
          className="w-full flex items-center justify-between text-xs font-medium text-[var(--sabana-ink-secondary)] mb-2.5 cursor-pointer"
        >
          <span>Merek</span>
          {collapsed.brand ? <ChevronDown className="w-3.5 h-3.5 stroke-[1.5] text-[var(--sabana-muted)]" /> : <ChevronUp className="w-3.5 h-3.5 stroke-[1.5] text-[var(--sabana-muted)]" />}
        </button>

        {!collapsed.brand && (
          <div className="space-y-2 pt-0.5">
            {brands.map((b) => {
              const isChecked = filters.brands.includes(b.name);
              return (
                <label
                  key={b.name}
                  className="flex items-center justify-between text-xs text-[var(--sabana-ink)] cursor-pointer select-none"
                >
                  <div className="flex items-center gap-2.5">
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={() => handleBrandToggle(b.name)}
                      className="w-4 h-4 rounded-[4px] border-[var(--sabana-border)] accent-[var(--sabana-primary)] cursor-pointer"
                    />
                    <span className={isChecked ? 'font-medium text-[var(--sabana-growth)]' : 'font-normal text-[var(--sabana-ink-secondary)]'}>
                      {b.name}
                    </span>
                  </div>
                  <span className="text-[11px] text-[var(--sabana-muted)] tabular-nums">
                    {b.count}
                  </span>
                </label>
              );
            })}
          </div>
        )}
      </div>
    </aside>
  );
};
