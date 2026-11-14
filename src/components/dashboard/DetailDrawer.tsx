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
  onUpdateCondition: (
    action:
      | 'markDirtyToWash'
      | 'markDamagedToRepair'
      | 'markCleanToReady'
      | 'kotorToCuci'
      | 'cuciToReady'
      | 'rusakToPerbaiki'
      | 'perbaikiToReady'
      | 'afkirKotor'
      | 'afkirRusak'
  ) => void;
  onAdjustTotalAsset?: (delta: number) => void;
  onSaveChanges: () => void;
}

export const DetailDrawer: React.FC<DetailDrawerProps> = ({
  item,
  onUpdateCondition,
  onAdjustTotalAsset,
  onSaveChanges,
}) => {
  const [activeAccordion, setActiveAccordion] = useState<string>('description');
  const [saveToast, setSaveToast] = useState(false);

  if (!item) {
    return (
      <aside className="w-full lg:w-80 xl:w-[340px] glass-panel rounded-[22px] p-6 flex flex-col items-center justify-center text-center shrink-0">
        <p className="text-xs font-medium text-[#8a9099]">Pilih alat dari daftar untuk melihat detail</p>
      </aside>
    );
  }

  const handleSave = () => {
    onSaveChanges();
    setSaveToast(true);
    setTimeout(() => setSaveToast(false), 2500);
  };

  return (
    <aside className="w-full lg:w-80 xl:w-[340px] glass-panel rounded-[22px] p-6 pb-20 flex flex-col justify-between h-full overflow-y-auto relative shrink-0">
      {saveToast && (
        <div className="absolute top-4 left-1/2 -translate-x-1/2 bg-[#185c47]/92 backdrop-blur-xl border border-white/25 shadow-[0_8px_24px_rgba(24,92,71,0.28)] text-white text-xs px-4 py-1.5 rounded-full z-50 flex items-center gap-1.5 whitespace-nowrap">
          <CheckCircle2 className="w-3.5 h-3.5" />
          <span>Perubahan stok tersimpan</span>
        </div>
      )}

      <div className="space-y-4">
        {/* Top Header of Detail Panel */}
        <div className="flex items-center justify-between pb-2.5 border-b border-[#185c47]/10">
          <h2 className="font-display text-[16px] font-semibold text-[#27272a] tracking-[-0.015em]">
            Detail Alat &amp; Kondisi
          </h2>
          <button
            title="Perbesar Tampilan"
            aria-label="Perbesar Tampilan"
            className="p-1.5 rounded-full text-[#a0a5ac] hover:text-[#27272a] hover:bg-white/75 transition-colors cursor-pointer"
          >
            <Maximize2 className="w-4 h-4" />
          </button>
        </div>

        {/* Selected Product Title & Stock Badge */}
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="text-[15px] font-bold text-[#27272a] leading-snug">
              {item.name}
            </h3>
            <span className="text-xs text-[#8a9099]">{item.brand} &bull; {item.category}</span>
            {item.variants && item.variants.length > 0 && (
              <div className="flex flex-wrap gap-1 mt-1.5">
                {item.variants.map((v) => (
                  <span
                    key={v}
                    className="text-[10px] font-medium px-2.5 py-0.5 rounded-full bg-white/75 border border-white/85 text-[#525866]"
                  >
                    {v}
                  </span>
                ))}
              </div>
            )}
          </div>
          <span className="text-[11px] font-semibold text-[#185c47] glass-emerald-tint px-2.5 py-0.5 rounded-full shrink-0 tabular-nums">
            Ready ({item.stockReady})
          </span>
        </div>

        {/* Studio Photo Banner */}
        <div className="w-full aspect-4/3 rounded-[16px] bg-white/60 border border-white/85 flex items-center justify-center relative overflow-hidden">
          {item.imageUrl ? (
            <img
              src={item.imageUrl}
              alt={item.name}
              className="w-full h-full object-cover"
              loading="lazy"
              onError={(e) => {
                (e.target as HTMLImageElement).src = '/assets/products/tenda_catalog.jpg';
              }}
            />
          ) : (
            <div className="flex flex-col items-center justify-center text-[#a0a5ac]">
              <span className="text-xs font-semibold">{item.name}</span>
            </div>
          )}
        </div>

        {/* Quick Stats Metrics Row */}
        <div className="grid grid-cols-3 gap-2 py-2.5 px-1 rounded-[12px] glass-card text-center tabular-nums">
          <div className="flex flex-col items-center">
            <div className="flex items-center gap-1 text-[#27272a] font-semibold text-xs">
              <Star className="w-3.5 h-3.5 text-[#b48a38] fill-[#b48a38]" />
              <span>{item.rating}</span>
            </div>
            <span className="text-[10px] text-[#8a9099] mt-0.5">Rating</span>
          </div>

          <div className="flex flex-col items-center border-x border-[#185c47]/10">
            <div className="flex items-center gap-1 text-[#27272a] font-semibold text-xs">
              <Eye className="w-3.5 h-3.5 text-[#8a9099]" />
              <span>{formatRupiah(item.rentalPricePerDay)}</span>
            </div>
            <span className="text-[10px] text-[#8a9099] mt-0.5">Tarif/Hari</span>
          </div>

          <div className="flex flex-col items-center">
            <div className="flex items-center gap-1 text-[#27272a] font-semibold text-xs">
              <ShoppingBag className="w-3.5 h-3.5 text-[#185c47]" />
              <span>{item.totalRentedCount}</span>
            </div>
            <span className="text-[10px] text-[#8a9099] mt-0.5">Disewa</span>
          </div>
        </div>

        {/* Metrik Kondisi Barang (8 Kondisi per Diagram Hal. 3 & 5) */}
        <div className="p-3.5 rounded-[12px] glass-card space-y-2.5">
          <div className="flex items-center justify-between text-xs font-semibold text-[#27272a]">
            <span>Stok Per Kondisi</span>
            <span className="text-[#185c47] tabular-nums">Total Aset: {item.totalStock} Unit</span>
          </div>

          <div className="grid grid-cols-4 gap-1.5 text-center text-[10px] tabular-nums">
            <div className="p-1.5 rounded-[8px] glass-emerald-tint text-[#185c47] font-semibold">
              Ready: {item.stockReady}
            </div>
            <div className="p-1.5 rounded-[8px] bg-white/75 border border-white/85 text-[#27272a] font-semibold">
              Siap: {item.stockPrepared || 0}
            </div>
            <div className="p-1.5 rounded-[8px] bg-white/75 border border-white/85 text-[#3d8967] font-semibold">
              Ambil: {item.stockInUse}
            </div>
            <div className="p-1.5 rounded-[8px] glass-amber-tint text-[#b48a38] font-semibold">
              Kotor: {item.stockDirty}
            </div>
            <div className="p-1.5 rounded-[8px] bg-white/75 border border-white/85 text-[#525866] font-semibold">
              Cuci: {item.stockWashing || 0}
            </div>
            <div className="p-1.5 rounded-[8px] glass-crimson-tint text-[#b44646] font-semibold">
              Rusak: {item.stockDamaged}
            </div>
            <div className="p-1.5 rounded-[8px] glass-amber-tint text-[#b48a38] font-semibold">
              Servis: {item.stockRepairing || 0}
            </div>
            <div className="p-1.5 rounded-[8px] bg-white/65 border border-white/80 text-[#8a9099] font-semibold">
              Afkir: {item.stockDiscarded || 0}
            </div>
          </div>

          {/* Update Total Aset (Diagram Page 3 & 5: tambah atau kurangi total asset) */}
          {onAdjustTotalAsset && (
            <div className="pt-2 border-t border-[#185c47]/10 flex items-center justify-between">
              <span className="text-[11px] font-medium text-[#525866]">
                Update Total Aset (Stok Ready)
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => onAdjustTotalAsset(-1)}
                  disabled={item.stockReady === 0}
                  aria-label="Kurangi Total Aset"
                  className="px-2.5 py-1 rounded-full glass-card hover:bg-[#fdf2f2]/85 hover:text-[#b44646] text-xs font-bold disabled:opacity-40 cursor-pointer"
                >
                  -1
                </button>
                <button
                  type="button"
                  onClick={() => onAdjustTotalAsset(1)}
                  aria-label="Tambah Total Aset"
                  className="px-2.5 py-1 rounded-full glass-emerald-tint hover:bg-[#e9f2ed] text-[#185c47] text-xs font-bold cursor-pointer"
                >
                  +1
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Aksi Petugas Gudang (Alur Kondisi Per Diagram Hal. 5) */}
        <div className="space-y-2 pt-1">
          <div className="text-xs font-semibold text-[#27272a] flex items-center justify-between">
            <span>Pindah Kondisi Barang</span>
            <span className="text-[11px] text-[#8a9099] font-normal">Alur Gudang</span>
          </div>

          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => onUpdateCondition('markDirtyToWash')}
              disabled={item.stockReady === 0}
              className="px-2.5 py-1.5 rounded-full text-[11px] font-semibold glass-amber-tint hover:bg-[#faf6eb] text-[#b48a38] flex items-center justify-center gap-1 transition-all disabled:opacity-40 cursor-pointer"
            >
              <AlertTriangle className="w-3 h-3" />
              <span>Ready &rarr; Kotor</span>
            </button>

            <button
              type="button"
              onClick={() => onUpdateCondition('markDamagedToRepair')}
              disabled={item.stockReady + item.stockDirty === 0}
              className="px-2.5 py-1.5 rounded-full text-[11px] font-semibold glass-crimson-tint hover:bg-[#fdf2f2] text-[#b44646] flex items-center justify-center gap-1 transition-all disabled:opacity-40 cursor-pointer"
            >
              <Wrench className="w-3 h-3" />
              <span>Tandai Rusak</span>
            </button>

            <button
              type="button"
              onClick={() => onUpdateCondition('kotorToCuci')}
              disabled={item.stockDirty === 0}
              className="px-2.5 py-1.5 rounded-full text-[11px] font-semibold bg-white/75 hover:bg-[#faf6eb]/85 text-[#b48a38] border border-[#eadcb7]/80 transition-all disabled:opacity-40 cursor-pointer"
            >
              Kotor &rarr; Dicuci
            </button>

            <button
              type="button"
              onClick={() => onUpdateCondition('cuciToReady')}
              disabled={(item.stockWashing || 0) === 0}
              className="px-2.5 py-1.5 rounded-full text-[11px] font-semibold glass-emerald-tint hover:bg-[#e9f2ed] text-[#185c47] transition-all disabled:opacity-40 cursor-pointer"
            >
              Dicuci &rarr; Ready
            </button>

            <button
              type="button"
              onClick={() => onUpdateCondition('rusakToPerbaiki')}
              disabled={item.stockDamaged === 0}
              className="px-2.5 py-1.5 rounded-full text-[11px] font-semibold bg-white/75 hover:bg-[#fdf2f2]/85 text-[#b44646] border border-[#f2cfcf]/80 transition-all disabled:opacity-40 cursor-pointer"
            >
              Rusak &rarr; Perbaiki
            </button>

            <button
              type="button"
              onClick={() => onUpdateCondition('perbaikiToReady')}
              disabled={(item.stockRepairing || 0) === 0}
              className="px-2.5 py-1.5 rounded-full text-[11px] font-semibold glass-emerald-tint hover:bg-[#e9f2ed] text-[#185c47] transition-all disabled:opacity-40 cursor-pointer"
            >
              Perbaiki &rarr; Ready
            </button>

            <button
              type="button"
              onClick={() => onUpdateCondition('afkirKotor')}
              disabled={item.stockDirty === 0}
              className="px-2.5 py-1.5 rounded-full text-[11px] font-semibold glass-card hover:bg-[#fdf2f2]/85 text-[#525866] hover:text-[#b44646] transition-all disabled:opacity-40 cursor-pointer"
            >
              Afkir Kotor
            </button>

            <button
              type="button"
              onClick={() => onUpdateCondition('afkirRusak')}
              disabled={item.stockDamaged === 0}
              className="px-2.5 py-1.5 rounded-full text-[11px] font-semibold glass-card hover:bg-[#fdf2f2]/85 text-[#525866] hover:text-[#b44646] transition-all disabled:opacity-40 cursor-pointer"
            >
              Afkir Rusak
            </button>
          </div>
        </div>

        {/* Accordions */}
        <div className="space-y-2 pt-2 border-t border-[#185c47]/10 text-xs">
          <div className="glass-card rounded-[12px] overflow-hidden">
            <button
              onClick={() =>
                setActiveAccordion(activeAccordion === 'description' ? '' : 'description')
              }
              className="w-full p-2.5 bg-white/60 flex items-center justify-between font-semibold text-[#27272a] text-left cursor-pointer"
            >
              <span className="flex items-center gap-2">
                <FileText className="w-3.5 h-3.5 text-[#8a9099]" />
                <span>Deskripsi &amp; Spesifikasi</span>
              </span>
              {activeAccordion === 'description' ? (
                <ChevronUp className="w-4 h-4 text-[#8a9099]" />
              ) : (
                <ChevronDown className="w-4 h-4 text-[#8a9099]" />
              )}
            </button>

            {activeAccordion === 'description' && (
              <div className="p-3 bg-white/40 space-y-2 text-[#525866] text-[11px] leading-relaxed">
                <p>{item.description}</p>
                <div className="grid grid-cols-2 gap-1.5 pt-2 border-t border-[#185c47]/10 tabular-nums">
                  {item.specifications.capacity && (
                    <div>Kapasitas: <span className="text-[#27272a] font-semibold">{item.specifications.capacity}</span></div>
                  )}
                  <div>Berat: <span className="text-[#27272a] font-semibold">{item.specifications.weight}</span></div>
                  <div>Bahan: <span className="text-[#27272a] font-semibold">{item.specifications.material}</span></div>
                  {item.specifications.waterproof && (
                    <div>Waterproof: <span className="text-[#27272a] font-semibold">{item.specifications.waterproof}</span></div>
                  )}
                </div>
              </div>
            )}
          </div>

          <div className="glass-card rounded-[12px] overflow-hidden">
            <button
              onClick={() =>
                setActiveAccordion(activeAccordion === 'service' ? '' : 'service')
              }
              className="w-full p-2.5 bg-white/60 flex items-center justify-between font-semibold text-[#27272a] text-left cursor-pointer"
            >
              <span className="flex items-center gap-2">
                <Layers className="w-3.5 h-3.5 text-[#8a9099]" />
                <span>Jadwal Perawatan &amp; Booking</span>
              </span>
              {activeAccordion === 'service' ? (
                <ChevronUp className="w-4 h-4 text-[#8a9099]" />
              ) : (
                <ChevronDown className="w-4 h-4 text-[#8a9099]" />
              )}
            </button>

            {activeAccordion === 'service' && (
              <div className="p-3 bg-white/40 text-[11px] text-[#525866] space-y-1.5">
                <div className="flex justify-between">
                  <span>Pemeriksaan Terakhir</span>
                  <span className="font-semibold text-[#27272a] tabular-nums">08 Juli 2026</span>
                </div>
                <div className="flex justify-between">
                  <span>Petugas Gudang</span>
                  <span className="font-semibold text-[#27272a]">Fajar (Gudang A)</span>
                </div>
                <div className="flex justify-between text-[#185c47] font-medium">
                  <span>Booking Mendatang</span>
                  <span className="font-semibold tabular-nums">2 Pesanan</span>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Main Bottom Action Button */}
      <div className="pt-4 mt-4 border-t border-[#185c47]/10">
        <button
          onClick={handleSave}
          className="w-full min-h-[42px] px-4 rounded-full bg-[#185c47]/92 hover:bg-[#134938] text-white border border-white/20 shadow-[0_8px_20px_rgba(24,92,71,0.24)] font-semibold text-xs flex items-center justify-center gap-2 transition-all cursor-pointer"
        >
          <span>Simpan Perubahan Stok</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </aside>
  );
};
