import React, { useState } from 'react';
import { X, Plus, PackagePlus } from 'lucide-react';
import type { OutdoorEquipment } from '../../utils/inventoryLogic';
import type { DetailedStockItem } from '../../utils/systemDiagramLogic';
import { EQUIPMENT_CATEGORIES } from '../../types/inventory';

interface AddItemModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAdd: (item: DetailedStockItem) => void;
}

export const AddItemModal: React.FC<AddItemModalProps> = ({ isOpen, onClose, onAdd }) => {
  const [name, setName] = useState('');
  const [category, setCategory] = useState<OutdoorEquipment['category']>('Tenda');
  const [brand, setBrand] = useState<OutdoorEquipment['brand']>('Naturehike');
  const [price, setPrice] = useState(45000);
  const [stock, setStock] = useState(5);
  const [variantsInput, setVariantsInput] = useState('');
  const [badge, setBadge] = useState<OutdoorEquipment['badge']>('Siap');
  const [desc, setDesc] = useState('');

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    const parsedVariants = variantsInput
      .split(',')
      .map((v) => v.trim())
      .filter(Boolean);

    const newItem: DetailedStockItem = {
      id: `eq-${Date.now()}`,
      name: name.trim(),
      category,
      brand,
      rentalPricePerDay: Number(price),
      totalStock: Number(stock),
      stockReady: Number(stock),
      stockPrepared: 0,
      stockInUse: 0,
      stockDirty: 0,
      stockWashing: 0,
      stockDamaged: 0,
      stockRepairing: 0,
      stockDiscarded: 0,
      variants: parsedVariants.length > 0 ? parsedVariants : undefined,
      badge,
      imageUrl: '/assets/products/tenda_catalog.jpg',
      rating: 4.8,
      totalRentedCount: 0,
      specifications: {
        weight: '2.5 kg',
        material: 'Oxford Nylon Waterproof',
      },
      description: desc || 'Peralatan rental outdoor standar Sabana Adventure dengan garansi kebersihan.',
    };

    onAdd(newItem);
    setName('');
    setVariantsInput('');
    setDesc('');
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-item-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/35"
    >
      <div className="glass-modal rounded-[16px] max-w-lg w-full p-6 relative max-h-[90vh] overflow-y-auto">
        <button
          onClick={onClose}
          aria-label="Tutup form tambah item"
          className="absolute top-4 right-4 p-2 text-[#737373] hover:text-[#171717] rounded-[8px] hover:bg-[#f6f6f3] transition-colors cursor-pointer"
        >
          <X className="w-4 h-4 stroke-[1.5]" />
        </button>

        <div className="flex items-center gap-3 mb-5">
          <div className="w-10 h-10 rounded-[10px] glass-emerald-tint text-[#185c47] flex items-center justify-center">
            <PackagePlus className="w-5 h-5 stroke-[1.5]" />
          </div>
          <div>
            <h2 id="add-item-modal-title" className="font-display text-[16px] font-semibold text-[#171717]">
              Tambah Item Alat Outdoor
            </h2>
            <p className="text-xs text-[#737373]">
              Daftarkan jenis item, varian, dan stok awal ke master gudang
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="add-item-name" className="block text-xs font-medium text-[#171717] mb-1">
              Nama alat / peralatan
            </label>
            <input
              id="add-item-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Contoh: Tenda Great Outdoor Java 4 Pro"
              className="w-full text-xs px-3.5 py-2 rounded-[8px] glass-input focus:outline-none focus:border-[#185c47]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="add-item-category" className="block text-xs font-medium text-[#171717] mb-1">
                Kategori
              </label>
              <select
                id="add-item-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as OutdoorEquipment['category'])}
                className="w-full text-xs px-3.5 py-2 rounded-[8px] glass-input focus:outline-none focus:border-[#185c47]"
              >
                {EQUIPMENT_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="add-item-brand" className="block text-xs font-medium text-[#171717] mb-1">
                Merek
              </label>
              <select
                id="add-item-brand"
                value={brand}
                onChange={(e) => setBrand(e.target.value as OutdoorEquipment['brand'])}
                className="w-full text-xs px-3.5 py-2 rounded-[8px] glass-input focus:outline-none focus:border-[#185c47]"
              >
                <option value="Naturehike">Naturehike</option>
                <option value="Consina">Consina</option>
                <option value="Deuter">Deuter</option>
                <option value="Eiger">Eiger</option>
                <option value="Arei">Arei</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="add-item-variants" className="block text-xs font-medium text-[#171717] mb-1">
              Varian ukuran / warna (opsional, pisahkan dengan koma)
            </label>
            <input
              id="add-item-variants"
              type="text"
              value={variantsInput}
              onChange={(e) => setVariantsInput(e.target.value)}
              placeholder="Contoh: Hijau Army - 4P, Oranye - 4P"
              className="w-full text-xs px-3.5 py-2 rounded-[8px] glass-input focus:outline-none focus:border-[#185c47]"
            />
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label htmlFor="add-item-price" className="block text-xs font-medium text-[#171717] mb-1">
                Tarif (Rp/hari)
              </label>
              <input
                id="add-item-price"
                type="number"
                min={5000}
                step={5000}
                value={price}
                onChange={(e) => setPrice(Number(e.target.value))}
                className="w-full text-xs px-3.5 py-2 rounded-[8px] glass-input focus:outline-none focus:border-[#185c47] tabular-nums"
              />
            </div>

            <div>
              <label htmlFor="add-item-stock" className="block text-xs font-medium text-[#171717] mb-1">
                Jumlah stok
              </label>
              <input
                id="add-item-stock"
                type="number"
                min={1}
                value={stock}
                onChange={(e) => setStock(Number(e.target.value))}
                className="w-full text-xs px-3.5 py-2 rounded-[8px] glass-input focus:outline-none focus:border-[#185c47] tabular-nums"
              />
            </div>

            <div>
              <label htmlFor="add-item-badge" className="block text-xs font-medium text-[#171717] mb-1">
                Label item
              </label>
              <select
                id="add-item-badge"
                value={badge}
                onChange={(e) => setBadge(e.target.value as OutdoorEquipment['badge'])}
                className="w-full text-xs px-3.5 py-2 rounded-[8px] glass-input focus:outline-none focus:border-[#185c47]"
              >
                <option value="Siap">Siap</option>
                <option value="Populer">Populer</option>
                <option value="Diskon">Diskon</option>
                <option value="Favorit">Favorit</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="add-item-desc" className="block text-xs font-medium text-[#171717] mb-1">
              Deskripsi singkat
            </label>
            <textarea
              id="add-item-desc"
              rows={2}
              value={desc}
              onChange={(e) => setDesc(e.target.value)}
              placeholder="Kapasitas, kelengkapan frame, pasak, dan kondisi..."
              className="w-full text-xs px-3.5 py-2 rounded-[8px] glass-input focus:outline-none focus:border-[#185c47]"
            />
          </div>

          <div className="pt-3 flex justify-end gap-2 border-t border-[#e5e5e0]">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[38px] px-4 py-2 text-xs font-medium text-[#525252] glass-card hover:bg-[#f6f6f3] rounded-[8px] cursor-pointer transition-colors"
            >
              Batal
            </button>
            <button
              type="submit"
              className="min-h-[38px] px-4 py-2 bg-[#185c47] hover:bg-[#134938] text-white border border-[#134938] text-xs font-medium rounded-[8px] flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <Plus className="w-4 h-4 stroke-[1.75]" />
              <span>Tambah ke Stok</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
