import React, { useState } from 'react';
import { X, Plus, PackagePlus } from 'lucide-react';
import type { OutdoorEquipment } from '../../utils/inventoryLogic';
import type { DetailedStockItem } from '../../utils/systemDiagramLogic';

interface AddItemModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAdd: (item: DetailedStockItem) => void;
}

export const AddItemModal: React.FC<AddItemModalProps> = ({ isOpen, onClose, onAdd }) => {
  const [name, setName] = useState('');
  const [category, setCategory] = useState<OutdoorEquipment['category']>('Tenda Domes');
  const [brand, setBrand] = useState<OutdoorEquipment['brand']>('Naturehike');
  const [price, setPrice] = useState(45000);
  const [stock, setStock] = useState(5);
  const [variantsInput, setVariantsInput] = useState('');
  const [badge, setBadge] = useState<OutdoorEquipment['badge']>('Ready');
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
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#163827]/35 backdrop-blur-[4px]"
    >
      <div className="bg-white rounded-[16px] max-w-lg w-full p-6 shadow-[0_24px_80px_#16382725] border border-[#e9ebed] relative max-h-[90vh] overflow-y-auto">
        <button
          onClick={onClose}
          aria-label="Tutup form tambah item"
          className="absolute top-4 right-4 p-2 text-[#8a9099] hover:text-[#27272a] rounded-[7px] hover:bg-[#f8fafc] transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-3 mb-5">
          <div className="w-10 h-10 rounded-[8px] bg-[#e9f2ed] text-[#185c47] flex items-center justify-center">
            <PackagePlus className="w-5 h-5" />
          </div>
          <div>
            <h2 id="add-item-modal-title" className="text-[16px] font-bold text-[#27272a]">
              Tambah Item Alat Outdoor
            </h2>
            <p className="text-xs text-[#8a9099]">
              Daftarkan jenis item, warna/ukuran, dan stok awal ke master gudang.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="add-item-name" className="block text-xs font-semibold text-[#27272a] mb-1">
              Nama Alat / Peralatan
            </label>
            <input
              id="add-item-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Contoh: Tenda Great Outdoor Java 4 Pro"
              className="w-full text-xs px-3.5 py-2.5 rounded-[8px] border border-[#e9ebed] bg-[#f8fafc] focus:bg-white focus:outline-none focus:border-[#185c47]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="add-item-category" className="block text-xs font-semibold text-[#27272a] mb-1">
                Kategori
              </label>
              <select
                id="add-item-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as OutdoorEquipment['category'])}
                className="w-full text-xs px-3.5 py-2.5 rounded-[8px] border border-[#e9ebed] bg-[#f8fafc] focus:bg-white focus:outline-none focus:border-[#185c47]"
              >
                <option value="Tenda Domes">Tenda Domes</option>
                <option value="Carrier & Tas">Carrier &amp; Tas</option>
                <option value="Alat Masak & Kompor">Alat Masak &amp; Kompor</option>
                <option value="Sleeping Bag & Matras">Sleeping Bag &amp; Matras</option>
                <option value="Penerangan / Lighting">Penerangan / Lighting</option>
                <option value="Aksesoris Pendakian">Aksesoris Pendakian</option>
              </select>
            </div>

            <div>
              <label htmlFor="add-item-brand" className="block text-xs font-semibold text-[#27272a] mb-1">
                Brand / Merk
              </label>
              <select
                id="add-item-brand"
                value={brand}
                onChange={(e) => setBrand(e.target.value as OutdoorEquipment['brand'])}
                className="w-full text-xs px-3.5 py-2.5 rounded-[8px] border border-[#e9ebed] bg-[#f8fafc] focus:bg-white focus:outline-none focus:border-[#185c47]"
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
            <label htmlFor="add-item-variants" className="block text-xs font-semibold text-[#27272a] mb-1">
              Varian Ukuran / Warna (Opsional, pisahkan dengan koma)
            </label>
            <input
              id="add-item-variants"
              type="text"
              value={variantsInput}
              onChange={(e) => setVariantsInput(e.target.value)}
              placeholder="Contoh: Hijau Army - 4P, Oranye - 4P (atau M, L, XL)"
              className="w-full text-xs px-3.5 py-2.5 rounded-[8px] border border-[#e9ebed] bg-[#f8fafc] focus:bg-white focus:outline-none focus:border-[#185c47]"
            />
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label htmlFor="add-item-price" className="block text-xs font-semibold text-[#27272a] mb-1">
                Tarif (Rp/Hari)
              </label>
              <input
                id="add-item-price"
                type="number"
                min={5000}
                step={5000}
                value={price}
                onChange={(e) => setPrice(Number(e.target.value))}
                className="w-full text-xs px-3.5 py-2.5 rounded-[8px] border border-[#e9ebed] bg-[#f8fafc] focus:bg-white focus:outline-none focus:border-[#185c47] tabular-nums"
              />
            </div>

            <div>
              <label htmlFor="add-item-stock" className="block text-xs font-semibold text-[#27272a] mb-1">
                Jumlah Stok
              </label>
              <input
                id="add-item-stock"
                type="number"
                min={1}
                value={stock}
                onChange={(e) => setStock(Number(e.target.value))}
                className="w-full text-xs px-3.5 py-2.5 rounded-[8px] border border-[#e9ebed] bg-[#f8fafc] focus:bg-white focus:outline-none focus:border-[#185c47] tabular-nums"
              />
            </div>

            <div>
              <label htmlFor="add-item-badge" className="block text-xs font-semibold text-[#27272a] mb-1">
                Label Item
              </label>
              <select
                id="add-item-badge"
                value={badge}
                onChange={(e) => setBadge(e.target.value as OutdoorEquipment['badge'])}
                className="w-full text-xs px-3.5 py-2.5 rounded-[8px] border border-[#e9ebed] bg-[#f8fafc] focus:bg-white focus:outline-none focus:border-[#185c47]"
              >
                <option value="Ready">Ready</option>
                <option value="Populer">Populer</option>
                <option value="Diskon">Diskon</option>
                <option value="Favorit">Favorit</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="add-item-desc" className="block text-xs font-semibold text-[#27272a] mb-1">
              Deskripsi Singkat
            </label>
            <textarea
              id="add-item-desc"
              rows={2}
              value={desc}
              onChange={(e) => setDesc(e.target.value)}
              placeholder="Kapasitas, kelengkapan frame, pasak, dan kondisi..."
              className="w-full text-xs px-3.5 py-2 rounded-[8px] border border-[#e9ebed] bg-[#f8fafc] focus:bg-white focus:outline-none focus:border-[#185c47]"
            />
          </div>

          <div className="pt-3 flex justify-end gap-2 border-t border-[#e9ebed]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-[#525866] border border-[#e9ebed] hover:bg-[#f8fafc] rounded-[7px] cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-[#185c47] hover:bg-[#134938] text-white text-xs font-semibold rounded-[7px] flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Tambah ke Stok</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
