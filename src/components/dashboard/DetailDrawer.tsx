import React, { useState } from 'react';
import {
  Maximize2,
  Star,
  Eye,
  ShoppingBag,
  FileText,
  Layers,
  Wrench,
  AlertTriangle,
  CheckCircle2,
  Sparkles,
  ChevronDown,
  ChevronUp,
  ArrowRight,
  RefreshCw,
} from 'lucide-react';
import type { OutdoorEquipment } from '../../utils/inventoryLogic';
import { formatRupiah } from '../../utils/rentalAuth';

interface DetailDrawerProps {
  item: OutdoorEquipment | null;
  onUpdateCondition: (action: 'markDirtyToWash' | 'markDamagedToRepair' | 'markCleanToReady') => void;
  onSaveChanges: () => void;
}

export const DetailDrawer: React.FC<DetailDrawerProps> = ({
  item,
  onUpdateCondition,
  onSaveChanges,
}) => {
  const [activeAccordion, setActiveAccordion] = useState<string>('description');
  const [saveToast, setSaveToast] = useState(false);

  if (!item) {
    return (
      <aside className="w-full lg:w-80 xl:w-96 bg-white rounded-2xl border border-slate-200/80 p-6 flex flex-col items-center justify-center text-center shadow-2xs">
        <p className="text-sm font-semibold text-slate-400">Pilih alat dari daftar untuk melihat detail</p>
      </aside>
    );
  }

  const handleSave = () => {
    onSaveChanges();
    setSaveToast(true);
    setTimeout(() => setSaveToast(false), 2500);
  };

  return (
    <aside className="w-full lg:w-80 xl:w-96 bg-white rounded-2xl border border-slate-200/80 p-5 flex flex-col justify-between shadow-2xs h-full overflow-y-auto relative">
      {saveToast && (
        <div className="absolute top-4 left-1/2 -translate-x-1/2 bg-emerald-900 text-white text-xs px-3.5 py-1.5 rounded-xl shadow-lg z-50 flex items-center gap-1.5 animate-in fade-in">
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
          <span>Perubahan stok berhasil disimpan!</span>
        </div>
      )}

      <div className="space-y-4">
        {/* Top Header of Detail Panel */}
        <div className="flex items-center justify-between pb-2 border-b border-slate-100">
          <h2 className="text-sm font-bold text-slate-900">
            Detail Alat & Status Sewa
          </h2>
          <button
            title="Perbesar Tampilan"
            className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
          >
            <Maximize2 className="w-4 h-4" />
          </button>
        </div>

        {/* Selected Product Title & Stock Pill */}
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="text-base font-extrabold text-slate-900 leading-snug">
              {item.name}
            </h3>
            <span className="text-xs text-slate-400 font-medium">{item.brand} &bull; {item.category}</span>
          </div>
          <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200 shrink-0">
            In Stock ({item.stockReady})
          </span>
        </div>

        {/* Large Equipment Studio Photo Banner (Matches 4:3 Catalog Aspect Ratio) */}
        <div className="w-full aspect-4/3 rounded-2xl bg-[#f8f9fa] border border-slate-200/80 flex items-center justify-center relative overflow-hidden shadow-inner">
          {item.imageUrl ? (
            <img
              src={item.imageUrl}
              alt={item.name}
              className="w-full h-full object-cover transition-transform duration-300 hover:scale-105"
              loading="lazy"
              onError={(e) => {
                (e.target as HTMLImageElement).src = '/assets/products/tenda_catalog.jpg';
              }}
            />
          ) : (
            <div className="flex flex-col items-center justify-center text-slate-400">
              <span className="text-sm font-semibold">{item.name}</span>
            </div>
          )}
        </div>

        {/* Quick Stats Metrics Row (Exact Match to Reference image: Rating, Views, Sold) */}
        <div className="grid grid-cols-3 gap-2 py-2 px-1 rounded-xl bg-slate-50 border border-slate-100 text-center">
          <div className="flex flex-col items-center">
            <div className="flex items-center gap-1 text-slate-800 font-bold text-xs">
              <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
              <span>{item.rating}</span>
            </div>
            <span className="text-[10px] text-slate-400 font-medium">Rating Alat</span>
          </div>

          <div className="flex flex-col items-center border-x border-slate-200">
            <div className="flex items-center gap-1 text-slate-800 font-bold text-xs">
              <Eye className="w-3.5 h-3.5 text-blue-500" />
              <span>1.2K</span>
            </div>
            <span className="text-[10px] text-slate-400 font-medium">Dilihat</span>
          </div>

          <div className="flex flex-col items-center">
            <div className="flex items-center gap-1 text-slate-800 font-bold text-xs">
              <ShoppingBag className="w-3.5 h-3.5 text-emerald-600" />
              <span>{item.totalRentedCount}</span>
            </div>
            <span className="text-[10px] text-slate-400 font-medium">Disewa</span>
          </div>
        </div>

        {/* Sub-fitur 11.3: Metrik Kondisi Barang */}
        <div className="p-3.5 rounded-xl bg-emerald-50/50 border border-emerald-200/70 space-y-2">
          <div className="flex items-center justify-between text-xs font-bold text-slate-800">
            <span>Metrik Kondisi Barang (Sub-fitur 11.3)</span>
            <span className="text-emerald-800 font-mono">Total: {item.totalStock} Unit</span>
          </div>

          <div className="grid grid-cols-4 gap-1 text-center text-[10px]">
            <div className="p-1.5 rounded-lg bg-emerald-100/80 border border-emerald-200 text-emerald-900 font-bold">
              Ready: {item.stockReady}
            </div>
            <div className="p-1.5 rounded-lg bg-blue-100/80 border border-blue-200 text-blue-900 font-bold">
              Disewa: {item.stockInUse}
            </div>
            <div className="p-1.5 rounded-lg bg-amber-100/80 border border-amber-200 text-amber-900 font-bold">
              Kotor: {item.stockDirty}
            </div>
            <div className="p-1.5 rounded-lg bg-rose-100/80 border border-rose-200 text-rose-900 font-bold">
              Rusak: {item.stockDamaged}
            </div>
          </div>
        </div>

        {/* Section Update Kondisi Barang (Aksi Pegawai) */}
        <div className="space-y-2 pt-1">
          <div className="text-xs font-bold text-slate-800 flex items-center justify-between">
            <span>Aksi Petugas Gudang / Pegawai</span>
            <span className="text-[10px] text-slate-400 font-normal">Perpindahan Status</span>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => onUpdateCondition('markDirtyToWash')}
              disabled={item.stockReady === 0}
              className="px-2.5 py-2 rounded-xl text-xs font-bold bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 flex items-center justify-center gap-1.5 transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>Tandai Kotor &rarr; Cuci</span>
            </button>

            <button
              onClick={() => onUpdateCondition('markDamagedToRepair')}
              disabled={item.stockReady + item.stockDirty === 0}
              className="px-2.5 py-2 rounded-xl text-xs font-bold bg-rose-50 hover:bg-rose-100 text-rose-800 border border-rose-200 flex items-center justify-center gap-1.5 transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              <Wrench className="w-3.5 h-3.5" />
              <span>Tandai Rusak &rarr; Servis</span>
            </button>
          </div>

          {(item.stockDirty > 0 || item.stockDamaged > 0) && (
            <button
              onClick={() => onUpdateCondition('markCleanToReady')}
              className="w-full py-1.5 rounded-xl text-xs font-bold bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Selesai Cuci/Servis &rarr; Kembalikan ke Ready</span>
            </button>
          )}
        </div>

        {/* Accordions: Deskripsi, Spesifikasi & Catatan */}
        <div className="space-y-2 pt-1 border-t border-slate-100 text-xs">
          {/* 1. Deskripsi */}
          <div className="border border-slate-200/80 rounded-xl overflow-hidden">
            <button
              onClick={() =>
                setActiveAccordion(activeAccordion === 'description' ? '' : 'description')
              }
              className="w-full p-2.5 bg-slate-50 flex items-center justify-between font-bold text-slate-800 text-left"
            >
              <span className="flex items-center gap-2">
                <FileText className="w-3.5 h-3.5 text-slate-500" />
                <span>Deskripsi & Spesifikasi Singkat</span>
              </span>
              {activeAccordion === 'description' ? (
                <ChevronUp className="w-4 h-4 text-slate-400" />
              ) : (
                <ChevronDown className="w-4 h-4 text-slate-400" />
              )}
            </button>

            {activeAccordion === 'description' && (
              <div className="p-3 bg-white space-y-2 text-slate-600 text-[11px] leading-relaxed">
                <p>{item.description}</p>
                <div className="grid grid-cols-2 gap-1.5 pt-2 border-t border-slate-100 font-mono">
                  {item.specifications.capacity && (
                    <div>Kapasitas: <span className="text-slate-800 font-semibold">{item.specifications.capacity}</span></div>
                  )}
                  <div>Berat: <span className="text-slate-800 font-semibold">{item.specifications.weight}</span></div>
                  <div>Bahan: <span className="text-slate-800 font-semibold">{item.specifications.material}</span></div>
                  {item.specifications.waterproof && (
                    <div>Waterproof: <span className="text-slate-800 font-semibold">{item.specifications.waterproof}</span></div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* 2. Riwayat Servis / Cuci */}
          <div className="border border-slate-200/80 rounded-xl overflow-hidden">
            <button
              onClick={() =>
                setActiveAccordion(activeAccordion === 'service' ? '' : 'service')
              }
              className="w-full p-2.5 bg-slate-50 flex items-center justify-between font-bold text-slate-800 text-left"
            >
              <span className="flex items-center gap-2">
                <Layers className="w-3.5 h-3.5 text-slate-500" />
                <span>Jadwal Perawatan & Booking</span>
              </span>
              {activeAccordion === 'service' ? (
                <ChevronUp className="w-4 h-4 text-slate-400" />
              ) : (
                <ChevronDown className="w-4 h-4 text-slate-400" />
              )}
            </button>

            {activeAccordion === 'service' && (
              <div className="p-3 bg-white text-[11px] text-slate-600 space-y-1.5">
                <div className="flex justify-between">
                  <span>Pemeriksaan Terakhir:</span>
                  <span className="font-semibold text-slate-800">08 Juli 2026</span>
                </div>
                <div className="flex justify-between">
                  <span>Petugas Penanggung Jawab:</span>
                  <span className="font-semibold text-slate-800">Fajar (Gudang A)</span>
                </div>
                <div className="flex justify-between text-emerald-700 font-medium">
                  <span>Booking Masuk Mendatang:</span>
                  <span className="font-bold">2 Pesanan</span>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Main Bottom Action Button (Save Changes - exact match to reference design!) */}
      <div className="pt-4 border-t border-slate-100">
        <button
          onClick={handleSave}
          className="w-full py-3 px-4 rounded-xl bg-[#593d2b] hover:bg-[#462f21] active:scale-[0.99] text-white font-bold text-sm flex items-center justify-center gap-2 shadow-sm transition-all cursor-pointer"
        >
          <span>Simpan Perubahan Stok</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </aside>
  );
};
