import React, { useState } from 'react';
import { ChevronDown, ChevronUp, RotateCcw } from 'lucide-react';
import type { InventoryFilterState, OutdoorEquipment } from '../../utils/inventoryLogic';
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

  const countUnitsByCategory = (cat: string) =>
    items.filter((i) => i.category === cat).reduce((acc, i) => acc + i.totalStock, 0);

  const countUnitsByBrand = (brand: string) =>
    items.filter((i) => i.brand === brand).reduce((acc, i) => acc + i.totalStock, 0);

  const categories = [
    { name: 'Tenda Domes', count: countUnitsByCategory('Tenda Domes') },
    { name: 'Carrier & Tas', count: countUnitsByCategory('Carrier & Tas') },
    { name: 'Alat Masak & Kompor', count: countUnitsByCategory('Alat Masak & Kompor') },
    { name: 'Sleeping Bag & Matras', count: countUnitsByCategory('Sleeping Bag & Matras') },
    { name: 'Penerangan / Lighting', count: countUnitsByCategory('Penerangan / Lighting') },
    { name: 'Aksesoris Pendakian', count: countUnitsByCategory('Aksesoris Pendakian') },
  ];

  const conditions = [
    {
      name: 'Ready Sewa',
      count: items.reduce((acc, i) => acc + i.stockReady, 0),
      color: 'text-[#185c47]',
    },
    {
      name: 'Kotor / Perlu Cuci',
      count: items.reduce((acc, i) => acc + i.stockDirty + (i.stockWashing || 0), 0),
      color: 'text-[#b48a38]',
    },
    {
      name: 'Sedang Diperbaiki',
      count: items.reduce((acc, i) => acc + i.stockDamaged + (i.stockRepairing || 0), 0),
      color: 'text-[#b44646]',
    },
  ];

  const brands = [
    { name: 'Consina', count: countUnitsByBrand('Consina') },
    { name: 'Naturehike', count: countUnitsByBrand('Naturehike') },
    { name: 'Deuter', count: countUnitsByBrand('Deuter') },
    { name: 'Eiger', count: countUnitsByBrand('Eiger') },
    { name: 'Arei', count: countUnitsByBrand('Arei') },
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
    <aside className="w-full lg:w-64 xl:w-72 bg-white rounded-[11px] border border-[#e9ebed] p-5 flex flex-col gap-4 h-full overflow-y-auto shrink-0">
      {/* Header Panel Filter */}
      <div className="flex items-center justify-between pb-3 border-b border-[#e9ebed]">
        <div>
          <h2 className="text-[14px] font-semibold text-[#27272a] tracking-tight">
            Filter Peralatan
          </h2>
          <p className="text-[11px] text-[#8a9099]">Sesuaikan kriteria stok alat</p>
        </div>
        <button
          onClick={onResetFilters}
          title="Reset Semua Filter"
          className="text-xs text-[#8a9099] hover:text-[#185c47] flex items-center gap-1 font-semibold transition-colors cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Reset</span>
        </button>
      </div>

      {/* 1. Supplier / Status Toko */}
      <div className="border-b border-[#e9ebed] pb-4">
        <button
          onClick={() => toggleSection('supplier')}
          className="w-full flex items-center justify-between text-[10px] font-semibold text-[#a0a5ac] uppercase tracking-[1.5px] mb-2.5 cursor-pointer"
        >
          <span>Tipe Inventaris</span>
          {collapsed.supplier ? <ChevronDown className="w-3.5 h-3.5 text-[#a0a5ac]" /> : <ChevronUp className="w-3.5 h-3.5 text-[#a0a5ac]" />}
        </button>

        {!collapsed.supplier && (
          <div className="space-y-2 pt-0.5 text-xs text-[#525866]">
            <label className="flex items-center gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                defaultChecked
                className="w-4 h-4 rounded border-[#d1d5db] text-[#185c47] accent-[#185c47] cursor-pointer"
              />
              <span className="font-medium text-[#27272a]">Aset Resmi Toko</span>
            </label>
            <label className="flex items-center gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                defaultChecked
                className="w-4 h-4 rounded border-[#d1d5db] text-[#185c47] accent-[#185c47] cursor-pointer"
              />
              <span className="font-medium text-[#27272a]">Stok Terverifikasi</span>
            </label>
          </div>
        )}
      </div>

      {/* 2. Filter Kategori */}
      <div className="border-b border-[#e9ebed] pb-4">
        <button
          onClick={() => toggleSection('category')}
          className="w-full flex items-center justify-between text-[10px] font-semibold text-[#a0a5ac] uppercase tracking-[1.5px] mb-2.5 cursor-pointer"
        >
          <span>Kategori Alat</span>
          {collapsed.category ? <ChevronDown className="w-3.5 h-3.5 text-[#a0a5ac]" /> : <ChevronUp className="w-3.5 h-3.5 text-[#a0a5ac]" />}
        </button>

        {!collapsed.category && (
          <div className="space-y-2 pt-0.5">
            {categories.map((cat) => {
              const isChecked = filters.categories.includes(cat.name);
              return (
                <label
                  key={cat.name}
                  className="flex items-center justify-between text-xs text-[#27272a] cursor-pointer select-none"
                >
                  <div className="flex items-center gap-2.5">
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={() => handleCategoryToggle(cat.name)}
                      className="w-4 h-4 rounded border-[#d1d5db] text-[#185c47] accent-[#185c47] cursor-pointer"
                    />
                    <span className={isChecked ? 'font-semibold text-[#185c47]' : 'font-normal text-[#525866]'}>
                      {cat.name}
                    </span>
                  </div>
                  <span className="text-[11px] text-[#a0a5ac] tabular-nums">
                    {cat.count}
                  </span>
                </label>
              );
            })}
          </div>
        )}
      </div>

      {/* 3. Filter Kondisi Alat (Status Per Unit) */}
      <div className="border-b border-[#e9ebed] pb-4">
        <button
          onClick={() => toggleSection('condition')}
          className="w-full flex items-center justify-between text-[10px] font-semibold text-[#a0a5ac] uppercase tracking-[1.5px] mb-2.5 cursor-pointer"
        >
          <span>Kondisi Alat</span>
          {collapsed.condition ? <ChevronDown className="w-3.5 h-3.5 text-[#a0a5ac]" /> : <ChevronUp className="w-3.5 h-3.5 text-[#a0a5ac]" />}
        </button>

        {!collapsed.condition && (
          <div className="space-y-2 pt-0.5">
            {conditions.map((cond) => {
              const isChecked = filters.conditions.includes(cond.name);
              return (
                <label
                  key={cond.name}
                  className="flex items-center justify-between text-xs text-[#27272a] cursor-pointer select-none"
                >
                  <div className="flex items-center gap-2.5">
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={() => handleConditionToggle(cond.name)}
                      className="w-4 h-4 rounded border-[#d1d5db] text-[#185c47] accent-[#185c47] cursor-pointer"
                    />
                    <span className={`${cond.color} ${isChecked ? 'font-semibold' : 'font-medium'}`}>
                      {cond.name}
                    </span>
                  </div>
                  <span className="text-[11px] text-[#a0a5ac] tabular-nums">
                    {cond.count}
                  </span>
                </label>
              );
            })}
          </div>
        )}
      </div>

      {/* 4. Filter Harga Sewa per Hari (Price Range) */}
      <div className="border-b border-[#e9ebed] pb-4">
        <button
          onClick={() => toggleSection('price')}
          className="w-full flex items-center justify-between text-[10px] font-semibold text-[#a0a5ac] uppercase tracking-[1.5px] mb-2.5 cursor-pointer"
        >
          <span>Harga Sewa / Hari</span>
          {collapsed.price ? <ChevronDown className="w-3.5 h-3.5 text-[#a0a5ac]" /> : <ChevronUp className="w-3.5 h-3.5 text-[#a0a5ac]" />}
        </button>

        {!collapsed.price && (
          <div className="space-y-3 pt-0.5">
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="p-2 rounded-[8px] bg-[#f8fafc] border border-[#e9ebed]">
                <span className="text-[10px] text-[#8a9099] block">Min</span>
                <span className="font-semibold text-[#27272a] tabular-nums">{formatRupiah(filters.priceRange[0])}</span>
              </div>
              <div className="p-2 rounded-[8px] bg-[#f8fafc] border border-[#e9ebed]">
                <span className="text-[10px] text-[#8a9099] block">Maks</span>
                <span className="font-semibold text-[#27272a] tabular-nums">{formatRupiah(filters.priceRange[1])}</span>
              </div>
            </div>

            <input
              type="range"
              min={20000}
              max={100000}
              step={5000}
              value={filters.priceRange[1]}
              onChange={(e) => handlePriceChange(Number(e.target.value))}
              className="w-full accent-[#185c47] cursor-pointer"
            />
            <div className="flex justify-between text-[10px] text-[#8a9099] tabular-nums">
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
          className="w-full flex items-center justify-between text-[10px] font-semibold text-[#a0a5ac] uppercase tracking-[1.5px] mb-2.5 cursor-pointer"
        >
          <span>Merk / Brand</span>
          {collapsed.brand ? <ChevronDown className="w-3.5 h-3.5 text-[#a0a5ac]" /> : <ChevronUp className="w-3.5 h-3.5 text-[#a0a5ac]" />}
        </button>

        {!collapsed.brand && (
          <div className="space-y-2 pt-0.5">
            {brands.map((b) => {
              const isChecked = filters.brands.includes(b.name);
              return (
                <label
                  key={b.name}
                  className="flex items-center justify-between text-xs text-[#27272a] cursor-pointer select-none"
                >
                  <div className="flex items-center gap-2.5">
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={() => handleBrandToggle(b.name)}
                      className="w-4 h-4 rounded border-[#d1d5db] text-[#185c47] accent-[#185c47] cursor-pointer"
                    />
                    <span className={isChecked ? 'font-semibold text-[#185c47]' : 'font-normal text-[#525866]'}>
                      {b.name}
                    </span>
                  </div>
                  <span className="text-[11px] text-[#a0a5ac] tabular-nums">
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
