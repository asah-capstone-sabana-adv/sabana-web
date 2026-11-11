import React, { useState } from 'react';
import { ChevronDown, ChevronUp, RotateCcw } from 'lucide-react';
import type { InventoryFilterState } from '../../utils/inventoryLogic';
import { formatRupiah } from '../../utils/rentalAuth';

interface FilterPanelProps {
  filters: InventoryFilterState;
  onUpdateFilters: (newFilters: InventoryFilterState) => void;
  onResetFilters: () => void;
}

export const FilterPanel: React.FC<FilterPanelProps> = ({
  filters,
  onUpdateFilters,
  onResetFilters,
}) => {
  // Accordion collapse state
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

  const categories = [
    { name: 'Tenda Domes', count: 32 },
    { name: 'Carrier & Tas', count: 28 },
    { name: 'Alat Masak & Kompor', count: 25 },
    { name: 'Sleeping Bag & Matras', count: 21 },
    { name: 'Penerangan / Lighting', count: 22 },
  ];

  const conditions = [
    { name: 'Ready Sewa', count: 85, color: 'text-emerald-700' },
    { name: 'Kotor / Perlu Cuci', count: 12, color: 'text-amber-700' },
    { name: 'Sedang Diperbaiki', count: 5, color: 'text-rose-700' },
  ];

  const brands = [
    { name: 'Consina', count: 32 },
    { name: 'Naturehike', count: 45 },
    { name: 'Deuter', count: 28 },
    { name: 'Eiger', count: 18 },
    { name: 'Arei', count: 24 },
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
    onUpdateFilters({ ...filters, priceRange: [10000, maxPrice] });
  };

  return (
    <aside className="w-full lg:w-64 xl:w-72 bg-white rounded-2xl border border-slate-200/80 p-5 flex flex-col gap-5 shadow-2xs h-full overflow-y-auto">
      {/* Header Panel Filter */}
      <div className="flex items-center justify-between pb-3 border-b border-slate-100">
        <div>
          <h2 className="text-sm font-bold text-slate-900 tracking-tight">
            Filter Peralatan & Stok
          </h2>
          <p className="text-[11px] text-slate-500">Sesuaikan kriteria pencarian alat</p>
        </div>
        <button
          onClick={onResetFilters}
          title="Reset Semua Filter"
          className="text-xs text-slate-400 hover:text-emerald-700 flex items-center gap-1 font-semibold transition-colors"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Reset</span>
        </button>
      </div>

      {/* 1. Supplier / Status Toko */}
      <div className="border-b border-slate-100 pb-4">
        <button
          onClick={() => toggleSection('supplier')}
          className="w-full flex items-center justify-between text-xs font-bold text-slate-800 uppercase tracking-wider mb-2"
        >
          <span>Tipe Inventaris</span>
          {collapsed.supplier ? <ChevronDown className="w-4 h-4 text-slate-400" /> : <ChevronUp className="w-4 h-4 text-slate-400" />}
        </button>

        {!collapsed.supplier && (
          <div className="space-y-2 pt-1 text-xs text-slate-600">
            <label className="flex items-center gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                defaultChecked
                className="w-4 h-4 rounded border-slate-300 text-emerald-700 focus:ring-emerald-600 accent-emerald-700 cursor-pointer"
              />
              <span className="font-medium text-slate-700">Aset Resmi Toko</span>
            </label>
            <label className="flex items-center gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                defaultChecked
                className="w-4 h-4 rounded border-slate-300 text-emerald-700 focus:ring-emerald-600 accent-emerald-700 cursor-pointer"
              />
              <span className="font-medium text-slate-700">Stok Terverifikasi</span>
            </label>
          </div>
        )}
      </div>

      {/* 2. Filter Kategori */}
      <div className="border-b border-slate-100 pb-4">
        <button
          onClick={() => toggleSection('category')}
          className="w-full flex items-center justify-between text-xs font-bold text-slate-800 uppercase tracking-wider mb-2"
        >
          <span>Kategori Alat</span>
          {collapsed.category ? <ChevronDown className="w-4 h-4 text-slate-400" /> : <ChevronUp className="w-4 h-4 text-slate-400" />}
        </button>

        {!collapsed.category && (
          <div className="space-y-2.5 pt-1">
            {categories.map((cat) => {
              const isChecked = filters.categories.includes(cat.name);
              return (
                <label
                  key={cat.name}
                  className="flex items-center justify-between text-xs text-slate-700 cursor-pointer hover:text-slate-900 select-none"
                >
                  <div className="flex items-center gap-2.5">
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={() => handleCategoryToggle(cat.name)}
                      className="w-4 h-4 rounded border-slate-300 text-emerald-700 focus:ring-emerald-600 accent-emerald-700 cursor-pointer"
                    />
                    <span className={isChecked ? 'font-bold text-slate-900' : 'font-normal'}>
                      {cat.name}
                    </span>
                  </div>
                  <span className="text-[11px] text-slate-400 font-mono">
                    {cat.count}
                  </span>
                </label>
              );
            })}
          </div>
        )}
      </div>

      {/* 3. Filter Kondisi Alat (Status Per Unit) */}
      <div className="border-b border-slate-100 pb-4">
        <button
          onClick={() => toggleSection('condition')}
          className="w-full flex items-center justify-between text-xs font-bold text-slate-800 uppercase tracking-wider mb-2"
        >
          <span>Kondisi Alat (Status)</span>
          {collapsed.condition ? <ChevronDown className="w-4 h-4 text-slate-400" /> : <ChevronUp className="w-4 h-4 text-slate-400" />}
        </button>

        {!collapsed.condition && (
          <div className="space-y-2.5 pt-1">
            {conditions.map((cond) => {
              const isChecked = filters.conditions.includes(cond.name);
              return (
                <label
                  key={cond.name}
                  className="flex items-center justify-between text-xs text-slate-700 cursor-pointer hover:text-slate-900 select-none"
                >
                  <div className="flex items-center gap-2.5">
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={() => handleConditionToggle(cond.name)}
                      className="w-4 h-4 rounded border-slate-300 text-emerald-700 focus:ring-emerald-600 accent-emerald-700 cursor-pointer"
                    />
                    <span className={`${cond.color} ${isChecked ? 'font-bold' : 'font-normal'}`}>
                      {cond.name}
                    </span>
                  </div>
                  <span className="text-[11px] text-slate-400 font-mono">
                    {cond.count}
                  </span>
                </label>
              );
            })}
          </div>
        )}
      </div>

      {/* 4. Filter Harga Sewa per Hari (Price Range) */}
      <div className="border-b border-slate-100 pb-4">
        <button
          onClick={() => toggleSection('price')}
          className="w-full flex items-center justify-between text-xs font-bold text-slate-800 uppercase tracking-wider mb-2"
        >
          <span>Harga Sewa / Hari</span>
          {collapsed.price ? <ChevronDown className="w-4 h-4 text-slate-400" /> : <ChevronUp className="w-4 h-4 text-slate-400" />}
        </button>

        {!collapsed.price && (
          <div className="space-y-3 pt-1">
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="p-2 rounded-lg bg-slate-50 border border-slate-200">
                <span className="text-[10px] text-slate-400 block">Min</span>
                <span className="font-bold text-slate-800">{formatRupiah(filters.priceRange[0])}</span>
              </div>
              <div className="p-2 rounded-lg bg-slate-50 border border-slate-200">
                <span className="text-[10px] text-slate-400 block">Maks</span>
                <span className="font-bold text-slate-800">{formatRupiah(filters.priceRange[1])}</span>
              </div>
            </div>

            <input
              type="range"
              min={20000}
              max={100000}
              step={5000}
              value={filters.priceRange[1]}
              onChange={(e) => handlePriceChange(Number(e.target.value))}
              className="w-full accent-emerald-700 cursor-pointer"
            />
            <div className="flex justify-between text-[10px] text-slate-400 font-mono">
              <span>Rp 10.000</span>
              <span>Rp 100.000+</span>
            </div>
          </div>
        )}
      </div>

      {/* 5. Filter Brand / Merk Outdoor */}
      <div>
        <button
          onClick={() => toggleSection('brand')}
          className="w-full flex items-center justify-between text-xs font-bold text-slate-800 uppercase tracking-wider mb-2"
        >
          <span>Merk / Brand</span>
          {collapsed.brand ? <ChevronDown className="w-4 h-4 text-slate-400" /> : <ChevronUp className="w-4 h-4 text-slate-400" />}
        </button>

        {!collapsed.brand && (
          <div className="space-y-2 pt-1">
            {brands.map((b) => {
              const isChecked = filters.brands.includes(b.name);
              return (
                <label
                  key={b.name}
                  className="flex items-center justify-between text-xs text-slate-700 cursor-pointer select-none"
                >
                  <div className="flex items-center gap-2.5">
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={() => handleBrandToggle(b.name)}
                      className="w-4 h-4 rounded border-slate-300 text-emerald-700 focus:ring-emerald-600 accent-emerald-700 cursor-pointer"
                    />
                    <span className={isChecked ? 'font-bold text-slate-900' : 'font-normal'}>
                      {b.name}
                    </span>
                  </div>
                  <span className="text-[11px] text-slate-400 font-mono">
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
