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
      <aside className="w-full lg:w-80 xl:w-[340px] bg-white rounded-[11px] border border-[#e9ebed] p-6 flex flex-col items-center justify-center text-center shrink-0">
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
    <aside className="w-full lg:w-80 xl:w-[340px] bg-white rounded-[11px] border border-[#e9ebed] p-5 flex flex-col justify-between h-full overflow-y-auto relative shrink-0">
      {saveToast && (
        <div className="absolute top-4 left-1/2 -translate-x-1/2 bg-[#185c47] text-white text-xs px-3.5 py-1.5 rounded-[7px] shadow-[0_8px_24px_#16382725] z-50 flex items-center gap-1.5 whitespace-nowrap">
          <CheckCircle2 className="w-3.5 h-3.5" />
          <span>Perubahan stok tersimpan</span>
        </div>
      )}

      <div className="space-y-4">
        {/* Top Header of Detail Panel */}
        <div className="flex items-center justify-between pb-2.5 border-b border-[#e9ebed]">
          <h2 className="text-[14px] font-semibold text-[#27272a]">
            Detail Alat &amp; Kondisi
          </h2>
          <button
            title="Perbesar Tampilan"
            aria-label="Perbesar Tampilan"
            className="p-1 rounded-[6px] text-[#a0a5ac] hover:text-[#27272a] hover:bg-[#f8fafc] transition-colors cursor-pointer"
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
                    className="text-[10px] font-medium px-2 py-0.5 rounded-[6px] bg-[#f8fafc] border border-[#e9ebed] text-[#525866]"
                  >
                    {v}
                  </span>
                ))}
              </div>
            )}
          </div>
          <span className="text-[11px] font-semibold text-[#185c47] bg-[#e9f2ed] px-2.5 py-0.5 rounded-[6px] border border-[#cde0d6] shrink-0 tabular-nums">
            Ready ({item.stockReady})
          </span>
        </div>

        {/* Studio Photo Banner */}
        <div className="w-full aspect-4/3 rounded-[8px] bg-[#f8fafc] border border-[#e9ebed] flex items-center justify-center relative overflow-hidden">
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
        <div className="grid grid-cols-3 gap-2 py-2.5 px-1 rounded-[8px] bg-[#f8fafc] border border-[#e9ebed] text-center tabular-nums">
          <div className="flex flex-col items-center">
            <div className="flex items-center gap-1 text-[#27272a] font-semibold text-xs">
              <Star className="w-3.5 h-3.5 text-[#b48a38] fill-[#b48a38]" />
              <span>{item.rating}</span>
            </div>
            <span className="text-[10px] text-[#8a9099] mt-0.5">Rating</span>
          </div>

          <div className="flex flex-col items-center border-x border-[#e9ebed]">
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
        <div className="p-3.5 rounded-[8px] bg-[#f8fafc] border border-[#e9ebed] space-y-2.5">
          <div className="flex items-center justify-between text-xs font-semibold text-[#27272a]">
            <span>Stok Per Kondisi</span>
            <span className="text-[#185c47] tabular-nums">Total Aset: {item.totalStock} Unit</span>
          </div>

          <div className="grid grid-cols-4 gap-1.5 text-center text-[10px] tabular-nums">
            <div className="p-1.5 rounded-[6px] bg-[#e9f2ed] border border-[#cde0d6] text-[#185c47] font-semibold">
              Ready: {item.stockReady}
            </div>
            <div className="p-1.5 rounded-[6px] bg-white border border-[#e9ebed] text-[#27272a] font-semibold">
              Siap: {item.stockPrepared || 0}
            </div>
            <div className="p-1.5 rounded-[6px] bg-white border border-[#e9ebed] text-[#3d8967] font-semibold">
              Ambil: {item.stockInUse}
            </div>
            <div className="p-1.5 rounded-[6px] bg-[#faf6eb] border border-[#eadcb7] text-[#b48a38] font-semibold">
              Kotor: {item.stockDirty}
            </div>
            <div className="p-1.5 rounded-[6px] bg-white border border-[#e9ebed] text-[#525866] font-semibold">
              Cuci: {item.stockWashing || 0}
            </div>
            <div className="p-1.5 rounded-[6px] bg-[#fdf2f2] border border-[#f2cfcf] text-[#b44646] font-semibold">
              Rusak: {item.stockDamaged}
            </div>
            <div className="p-1.5 rounded-[6px] bg-[#faf6eb] border border-[#eadcb7] text-[#b48a38] font-semibold">
              Servis: {item.stockRepairing || 0}
            </div>
            <div className="p-1.5 rounded-[6px] bg-[#f4f5f6] border border-[#e9ebed] text-[#8a9099] font-semibold">
              Afkir: {item.stockDiscarded || 0}
            </div>
          </div>

          {/* Update Total Aset (Diagram Page 3 & 5: tambah atau kurangi total asset) */}
          {onAdjustTotalAsset && (
            <div className="pt-2 border-t border-[#e9ebed] flex items-center justify-between">
              <span className="text-[11px] font-medium text-[#525866]">
                Update Total Aset (Stok Ready)
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => onAdjustTotalAsset(-1)}
                  disabled={item.stockReady === 0}
                  aria-label="Kurangi Total Aset"
                  className="px-2 py-1 rounded-[6px] border border-[#e9ebed] bg-white hover:bg-[#fdf2f2] hover:text-[#b44646] text-xs font-bold disabled:opacity-40 cursor-pointer"
                >
                  -1
                </button>
                <button
                  type="button"
                  onClick={() => onAdjustTotalAsset(1)}
                  aria-label="Tambah Total Aset"
                  className="px-2 py-1 rounded-[6px] border border-[#cde0d6] bg-[#e9f2ed] hover:brightness-95 text-[#185c47] text-xs font-bold cursor-pointer"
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
              className="px-2 py-1.5 rounded-[7px] text-[11px] font-semibold bg-[#faf6eb] hover:bg-[#f5edd8] text-[#b48a38] border border-[#eadcb7] flex items-center justify-center gap-1 transition-colors disabled:opacity-40 cursor-pointer"
            >
              <AlertTriangle className="w-3 h-3" />
              <span>Ready &rarr; Kotor</span>
            </button>

            <button
              type="button"
              onClick={() => onUpdateCondition('markDamagedToRepair')}
              disabled={item.stockReady + item.stockDirty === 0}
              className="px-2 py-1.5 rounded-[7px] text-[11px] font-semibold bg-[#fdf2f2] hover:bg-[#fae3e3] text-[#b44646] border border-[#f2cfcf] flex items-center justify-center gap-1 transition-colors disabled:opacity-40 cursor-pointer"
            >
              <Wrench className="w-3 h-3" />
              <span>Tandai Rusak</span>
            </button>

            <button
              type="button"
              onClick={() => onUpdateCondition('kotorToCuci')}
              disabled={item.stockDirty === 0}
              className="px-2 py-1.5 rounded-[7px] text-[11px] font-semibold bg-white hover:bg-[#faf6eb] text-[#b48a38] border border-[#eadcb7] transition-colors disabled:opacity-40 cursor-pointer"
            >
              Kotor &rarr; Dicuci
            </button>

            <button
              type="button"
              onClick={() => onUpdateCondition('cuciToReady')}
              disabled={(item.stockWashing || 0) === 0}
              className="px-2 py-1.5 rounded-[7px] text-[11px] font-semibold bg-[#e9f2ed] hover:bg-[#dcebe3] text-[#185c47] border border-[#cde0d6] transition-colors disabled:opacity-40 cursor-pointer"
            >
              Dicuci &rarr; Ready
            </button>

            <button
              type="button"
              onClick={() => onUpdateCondition('rusakToPerbaiki')}
              disabled={item.stockDamaged === 0}
              className="px-2 py-1.5 rounded-[7px] text-[11px] font-semibold bg-white hover:bg-[#fdf2f2] text-[#b44646] border border-[#f2cfcf] transition-colors disabled:opacity-40 cursor-pointer"
            >
              Rusak &rarr; Perbaiki
            </button>

            <button
              type="button"
              onClick={() => onUpdateCondition('perbaikiToReady')}
              disabled={(item.stockRepairing || 0) === 0}
              className="px-2 py-1.5 rounded-[7px] text-[11px] font-semibold bg-[#e9f2ed] hover:bg-[#dcebe3] text-[#185c47] border border-[#cde0d6] transition-colors disabled:opacity-40 cursor-pointer"
            >
              Perbaiki &rarr; Ready
            </button>

            <button
              type="button"
              onClick={() => onUpdateCondition('afkirKotor')}
              disabled={item.stockDirty === 0}
              className="px-2 py-1.5 rounded-[7px] text-[11px] font-semibold bg-[#f8fafc] hover:bg-[#fdf2f2] text-[#525866] hover:text-[#b44646] border border-[#e9ebed] transition-colors disabled:opacity-40 cursor-pointer"
            >
              Afkir Kotor
            </button>

            <button
              type="button"
              onClick={() => onUpdateCondition('afkirRusak')}
              disabled={item.stockDamaged === 0}
              className="px-2 py-1.5 rounded-[7px] text-[11px] font-semibold bg-[#f8fafc] hover:bg-[#fdf2f2] text-[#525866] hover:text-[#b44646] border border-[#e9ebed] transition-colors disabled:opacity-40 cursor-pointer"
            >
              Afkir Rusak
            </button>
          </div>
        </div>

        {/* Accordions */}
        <div className="space-y-2 pt-2 border-t border-[#e9ebed] text-xs">
          <div className="border border-[#e9ebed] rounded-[8px] overflow-hidden">
            <button
              onClick={() =>
                setActiveAccordion(activeAccordion === 'description' ? '' : 'description')
              }
              className="w-full p-2.5 bg-[#f8fafc] flex items-center justify-between font-semibold text-[#27272a] text-left cursor-pointer"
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
              <div className="p-3 bg-white space-y-2 text-[#525866] text-[11px] leading-relaxed">
                <p>{item.description}</p>
                <div className="grid grid-cols-2 gap-1.5 pt-2 border-t border-[#e9ebed] tabular-nums">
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

          <div className="border border-[#e9ebed] rounded-[8px] overflow-hidden">
            <button
              onClick={() =>
                setActiveAccordion(activeAccordion === 'service' ? '' : 'service')
              }
              className="w-full p-2.5 bg-[#f8fafc] flex items-center justify-between font-semibold text-[#27272a] text-left cursor-pointer"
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
              <div className="p-3 bg-white text-[11px] text-[#525866] space-y-1.5">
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
      <div className="pt-4 mt-4 border-t border-[#e9ebed]">
        <button
          onClick={handleSave}
          className="w-full py-2.5 px-4 rounded-[7px] bg-[#185c47] hover:bg-[#134938] text-white font-semibold text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer"
        >
          <span>Simpan Perubahan Stok</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </aside>
  );
};
