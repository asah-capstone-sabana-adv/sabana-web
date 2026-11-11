import React, { useState } from 'react';
import { X, Plus, PackagePlus } from 'lucide-react';
import type { OutdoorEquipment } from '../../utils/inventoryLogic';

interface AddItemModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAdd: (item: OutdoorEquipment) => void;
}

export const AddItemModal: React.FC<AddItemModalProps> = ({ isOpen, onClose, onAdd }) => {
  const [name, setName] = useState('');
  const [category, setCategory] = useState<OutdoorEquipment['category']>('Tenda Domes');
  const [brand, setBrand] = useState<OutdoorEquipment['brand']>('Naturehike');
  const [price, setPrice] = useState(45000);
  const [stock, setStock] = useState(5);
  const [badge, setBadge] = useState<OutdoorEquipment['badge']>('Ready');
  const [desc, setDesc] = useState('');

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    const newItem: OutdoorEquipment = {
      id: `eq-${Date.now()}`,
      name: name.trim(),
      category,
      brand,
      rentalPricePerDay: Number(price),
      totalStock: Number(stock),
      stockReady: Number(stock),
      stockInUse: 0,
      stockDirty: 0,
      stockDamaged: 0,
      badge,
      imageUrl: '',
      rating: 4.8,
      totalRentedCount: 0,
      specifications: {
        weight: '2.5 kg',
        material: 'Oxford Nylon Waterproof',
      },
      description: desc || 'Peralatan rental outdoor standar Sabana Adventure dengan garansi kebersihan.',
    };

    onAdd(newItem);
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-item-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in"
    >
      <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-100 relative">
        <button
          onClick={onClose}
          aria-label="Tutup form tambah item"
          className="absolute top-4 right-4 p-2 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-3 mb-5">
          <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center">
            <PackagePlus className="w-5 h-5" />
          </div>
          <div>
            <h2 id="add-item-modal-title" className="text-lg font-bold text-slate-900">
              Tambah Item Alat Outdoor Baru
            </h2>
            <p className="text-xs text-slate-500">
              Daftarkan peralatan ke dalam database inventaris toko Sabana.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Nama Alat / Peralatan
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Contoh: Tenda Great Outdoor Java 4 Pro"
              className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Kategori
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as any)}
                className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-600"
              >
                <option value="Tenda Domes">Tenda Domes</option>
                <option value="Carrier & Tas">Carrier & Tas</option>
                <option value="Alat Masak & Kompor">Alat Masak & Kompor</option>
                <option value="Sleeping Bag & Matras">Sleeping Bag & Matras</option>
                <option value="Penerangan / Lighting">Penerangan / Lighting</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Brand / Merk
              </label>
              <select
                value={brand}
                onChange={(e) => setBrand(e.target.value as any)}
                className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-600"
              >
                <option value="Naturehike">Naturehike</option>
                <option value="Consina">Consina</option>
                <option value="Deuter">Deuter</option>
                <option value="Eiger">Eiger</option>
                <option value="Arei">Arei</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Tarif Sewa (Rp/Hari)
              </label>
              <input
                type="number"
                min={5000}
                step={5000}
                value={price}
                onChange={(e) => setPrice(Number(e.target.value))}
                className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Jumlah Stok Total
              </label>
              <input
                type="number"
                min={1}
                value={stock}
                onChange={(e) => setStock(Number(e.target.value))}
                className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Badge Promo
              </label>
              <select
                value={badge}
                onChange={(e) => setBadge(e.target.value as any)}
                className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-600"
              >
                <option value="Ready">Ready</option>
                <option value="Populer">Populer</option>
                <option value="Diskon">Diskon</option>
                <option value="Favorit">Favorit</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Deskripsi Singkat
            </label>
            <textarea
              rows={2}
              value={desc}
              onChange={(e) => setDesc(e.target.value)}
              placeholder="Kapasitas, kelengkapan frame, pasak, dan kondisi..."
              className="w-full text-xs px-3.5 py-2 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
          </div>

          <div className="pt-3 flex justify-end gap-2 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 shadow-sm"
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
