import React, { useEffect, useState } from 'react';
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
  ChevronDown,
  ChevronUp,
  ArrowRight,
  Clock,
} from 'lucide-react';
import type { OutdoorEquipment } from '../../utils/inventoryLogic';
import { formatRupiah } from '../../utils/rentalAuth';
import { inventoryApi } from '../../api/inventory';
import type { StockConditionHistoryDTO } from '../../api/contracts';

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
  const [conditionHistory, setConditionHistory] = useState<StockConditionHistoryDTO[]>([]);
  const [isLoadingHistory, setIsLoadingHistory] = useState(false);

  useEffect(() => {
    if (!item || activeAccordion !== 'history') return;
    let active = true;
    setIsLoadingHistory(true);
    inventoryApi
      .getStockConditionHistory(item.id, 8)
      .then((rows) => {
        if (active) setConditionHistory(rows);
      })
      .catch(() => {
        if (active) setConditionHistory([]);
      })
      .finally(() => {
        if (active) setIsLoadingHistory(false);
      });
    return () => {
      active = false;
    };
  }, [item?.id, activeAccordion]);

  if (!item) {
    return (
      <aside className="w-full lg:w-80 xl:w-[340px] glass-panel rounded-[16px] p-5 flex flex-col items-center justify-center text-center shrink-0">
        <p className="text-xs font-medium text-[var(--sabana-muted)]">Pilih alat dari daftar untuk melihat detail</p>
      </aside>
    );
  }

  const totalUnits = Math.max(1, item.totalStock);
  const readyPct = Math.round((item.stockReady / totalUnits) * 100);
  const inUseCount = (item.stockPrepared || 0) + item.stockInUse;
  const inUsePct = Math.round((inUseCount / totalUnits) * 100);
  const maintenanceCount =
    item.stockDirty +
    (item.stockWashing || 0) +
    item.stockDamaged +
    (item.stockRepairing || 0);
  const maintenancePct = Math.max(0, 100 - readyPct - inUsePct);

  const handleSave = () => {
    onSaveChanges();
    setSaveToast(true);
    setTimeout(() => setSaveToast(false), 2500);
  };

  return (
    <aside className="w-full lg:w-80 xl:w-[340px] glass-panel rounded-[16px] p-5 pb-20 flex flex-col justify-between h-full overflow-y-auto relative shrink-0">
      {saveToast && (
        <div className="absolute top-4 left-1/2 -translate-x-1/2 bg-[var(--sabana-primary)] border border-[var(--sabana-border-strong)] shadow-[0_8px_20px_rgba(0,0,0,0.3)] text-[var(--sabana-on-primary)] text-xs px-3.5 py-1.5 rounded-[8px] z-50 flex items-center gap-1.5 whitespace-nowrap">
          <CheckCircle2 className="w-3.5 h-3.5 stroke-[1.5]" />
          <span>Perubahan stok tersimpan</span>
        </div>
      )}

      <div className="space-y-4">
        {/* Top Header of Detail Panel */}
        <div className="flex items-center justify-between pb-2.5 border-b border-[var(--sabana-border)]">
          <h2 className="font-display text-[15px] font-semibold text-[var(--sabana-ink)]">
            Detail Alat &amp; Kondisi
          </h2>
          <span className="text-[11px] font-medium px-2 py-0.5 rounded-[6px] bg-[var(--sabana-surface-muted)] border border-[var(--sabana-border)] text-[var(--sabana-ink-secondary)]">
            {item.category}
          </span>
        </div>

        {/* Selected Product Title & Stock Badge */}
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="text-[15px] font-semibold text-[var(--sabana-ink)] leading-snug">
              {item.name}
            </h3>
            <span className="text-xs text-[var(--sabana-muted)]">{item.brand} &bull; {item.category}</span>
            {item.variants && item.variants.length > 0 && (
              <div className="flex flex-wrap gap-1 mt-1.5">
                {item.variants.map((v) => (
                  <span
                    key={v}
                    className="text-[10px] font-medium px-2 py-0.5 rounded-[5px] bg-[var(--sabana-surface-muted)] border border-[var(--sabana-border)] text-[var(--sabana-ink-secondary)]"
                  >
                    {v}
                  </span>
                ))}
              </div>
            )}
          </div>
          <span className="sabana-tag shrink-0">
            <span className="w-1.5 h-1.5 rounded-full bg-[var(--sabana-growth)]" />
            <span>Ready: {item.stockReady}</span>
          </span>
        </div>

        {/* Studio Photo Banner */}
        <div className="w-full aspect-4/3 rounded-[10px] bg-[var(--sabana-surface-muted)] border border-[var(--sabana-border)] flex items-center justify-center relative overflow-hidden">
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
            <div className="flex flex-col items-center justify-center text-[var(--sabana-muted)]">
              <span className="text-xs font-medium">{item.name}</span>
            </div>
          )}
        </div>

        {/* Quick Stats Metrics Row */}
        <div className="grid grid-cols-3 gap-2 py-2.5 px-1 rounded-[10px] bg-[var(--sabana-surface-muted)] border border-[var(--sabana-border)] text-center tabular-nums">
          <div className="flex flex-col items-center">
            <div className="flex items-center gap-1 text-[var(--sabana-ink)] font-semibold text-xs">
              <Star className="w-3.5 h-3.5 text-[var(--sabana-amber)] fill-[var(--sabana-amber)]" />
              <span>{item.rating}</span>
            </div>
            <span className="text-[10px] text-[var(--sabana-muted)] mt-0.5">Rating</span>
          </div>

          <div className="flex flex-col items-center border-x border-[var(--sabana-border)]">
            <div className="flex items-center gap-1 text-[var(--sabana-ink)] font-semibold text-xs">
              <Eye className="w-3.5 h-3.5 stroke-[1.5] text-[var(--sabana-muted)]" />
              <span>{formatRupiah(item.rentalPricePerDay)}</span>
            </div>
            <span className="text-[10px] text-[var(--sabana-muted)] mt-0.5">Tarif/hari</span>
          </div>

          <div className="flex flex-col items-center">
            <div className="flex items-center gap-1 text-[var(--sabana-ink)] font-semibold text-xs">
              <ShoppingBag className="w-3.5 h-3.5 stroke-[1.5] text-[var(--sabana-growth)]" />
              <span>{item.totalRentedCount}</span>
            </div>
            <span className="text-[10px] text-[var(--sabana-muted)] mt-0.5">Total sewa</span>
          </div>
        </div>

        {/* Metrik Kondisi Barang (8 Kondisi) */}
        <div className="p-3.5 rounded-[10px] glass-card space-y-2.5">
          <div className="flex items-center justify-between text-xs font-semibold text-[var(--sabana-ink)]">
            <span>Stok per kondisi</span>
            <span className="text-[var(--sabana-growth)] font-mono text-[11px] tabular-nums">Total: {item.totalStock} unit</span>
          </div>

          {/* Stacked Bar */}
          <div className="h-2 w-full rounded-full bg-[var(--sabana-surface-muted)] overflow-hidden flex">
            {item.stockReady > 0 && (
              <div className="bg-[var(--sabana-growth)] h-full" style={{ width: `${readyPct}%` }} />
            )}
            {inUseCount > 0 && (
              <div className="bg-[var(--sabana-amber)] h-full" style={{ width: `${inUsePct}%` }} />
            )}
            {maintenanceCount > 0 && (
              <div className="bg-[var(--sabana-crimson)] h-full" style={{ width: `${maintenancePct}%` }} />
            )}
          </div>

          <div className="grid grid-cols-4 gap-1.5 text-center text-[10px] tabular-nums">
            <div className="p-1.5 rounded-[6px] glass-emerald-tint text-[var(--sabana-growth)] font-medium">
              Ready: {item.stockReady}
            </div>
            <div className="p-1.5 rounded-[6px] bg-[var(--sabana-surface-muted)] border border-[var(--sabana-border)] text-[var(--sabana-ink)] font-medium">
              Siap: {item.stockPrepared || 0}
            </div>
            <div className="p-1.5 rounded-[6px] bg-[var(--sabana-surface-muted)] border border-[var(--sabana-border)] text-[var(--sabana-growth)] font-medium">
              Ambil: {item.stockInUse}
            </div>
            <div className="p-1.5 rounded-[6px] glass-amber-tint text-[var(--sabana-amber)] font-medium">
              Kotor: {item.stockDirty}
            </div>
            <div className="p-1.5 rounded-[6px] bg-[var(--sabana-surface-muted)] border border-[var(--sabana-border)] text-[var(--sabana-ink-secondary)] font-medium">
              Cuci: {item.stockWashing || 0}
            </div>
            <div className="p-1.5 rounded-[6px] glass-crimson-tint text-[var(--sabana-crimson)] font-medium">
              Rusak: {item.stockDamaged}
            </div>
            <div className="p-1.5 rounded-[6px] glass-amber-tint text-[var(--sabana-amber)] font-medium">
              Servis: {item.stockRepairing || 0}
            </div>
            <div className="p-1.5 rounded-[6px] bg-[var(--sabana-surface-muted)] border border-[var(--sabana-border)] text-[var(--sabana-muted)] font-medium">
              Afkir: {item.stockDiscarded || 0}
            </div>
          </div>

          {/* Update Total Aset */}
          {onAdjustTotalAsset && (
            <div className="pt-2 border-t border-[var(--sabana-border)] flex items-center justify-between">
              <span className="text-[11px] font-medium text-[var(--sabana-ink-secondary)]">
                Ubah total aset (Ready)
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => onAdjustTotalAsset(-1)}
                  disabled={item.stockReady === 0}
                  aria-label="Kurangi Total Aset"
                  className="px-2.5 py-1 rounded-[6px] glass-card hover:bg-[var(--sabana-crimson-surface)] text-[var(--sabana-ink-secondary)] hover:text-[var(--sabana-crimson)] text-xs font-semibold disabled:opacity-40 cursor-pointer tabular-nums transition-colors"
                >
                  -1
                </button>
                <button
                  type="button"
                  onClick={() => onAdjustTotalAsset(1)}
                  aria-label="Tambah Total Aset"
                  className="px-2.5 py-1 rounded-[6px] glass-emerald-tint hover:bg-[var(--sabana-surface-accent)] text-[var(--sabana-growth)] text-xs font-semibold cursor-pointer tabular-nums transition-colors"
                >
                  +1
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Aksi Petugas Gudang */}
        <div className="space-y-2 pt-1">
          <div className="text-xs font-semibold text-[var(--sabana-ink)] flex items-center justify-between">
            <span>Pindah kondisi barang</span>
            <span className="text-[11px] text-[var(--sabana-muted)] font-normal">Alur gudang</span>
          </div>

          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => onUpdateCondition('markDirtyToWash')}
              disabled={item.stockReady === 0}
              className="px-2.5 py-1.5 rounded-[8px] text-[11px] font-medium glass-amber-tint hover:brightness-110 text-[var(--sabana-amber)] flex items-center justify-center gap-1 transition-all disabled:opacity-40 cursor-pointer"
            >
              <AlertTriangle className="w-3 h-3 stroke-[1.5]" />
              <span>Ready &rarr; Kotor</span>
            </button>

            <button
              type="button"
              onClick={() => onUpdateCondition('markDamagedToRepair')}
              disabled={item.stockReady === 0}
              className="px-2.5 py-1.5 rounded-[8px] text-[11px] font-medium glass-crimson-tint hover:brightness-110 text-[var(--sabana-crimson)] flex items-center justify-center gap-1 transition-all disabled:opacity-40 cursor-pointer"
            >
              <Wrench className="w-3 h-3 stroke-[1.5]" />
              <span>Tandai Rusak</span>
            </button>

            <button
              type="button"
              onClick={() => onUpdateCondition('kotorToCuci')}
              disabled={item.stockDirty === 0}
              className="px-2.5 py-1.5 rounded-[8px] text-[11px] font-medium bg-[var(--sabana-surface-muted)] hover:bg-[var(--sabana-amber-surface)] text-[var(--sabana-amber)] border border-[var(--sabana-border)] transition-colors disabled:opacity-40 cursor-pointer"
            >
              Kotor &rarr; Dicuci
            </button>

            <button
              type="button"
              onClick={() => onUpdateCondition('cuciToReady')}
              disabled={(item.stockWashing || 0) === 0}
              className="px-2.5 py-1.5 rounded-[8px] text-[11px] font-medium glass-emerald-tint hover:bg-[var(--sabana-surface-accent)] text-[var(--sabana-growth)] transition-colors disabled:opacity-40 cursor-pointer"
            >
              Dicuci &rarr; Ready
            </button>

            <button
              type="button"
              onClick={() => onUpdateCondition('rusakToPerbaiki')}
              disabled={item.stockDamaged === 0}
              className="px-2.5 py-1.5 rounded-[8px] text-[11px] font-medium bg-[var(--sabana-surface-muted)] hover:bg-[var(--sabana-crimson-surface)] text-[var(--sabana-crimson)] border border-[var(--sabana-border)] transition-colors disabled:opacity-40 cursor-pointer"
            >
              Rusak &rarr; Perbaiki
            </button>

            <button
              type="button"
              onClick={() => onUpdateCondition('perbaikiToReady')}
              disabled={(item.stockRepairing || 0) === 0}
              className="px-2.5 py-1.5 rounded-[8px] text-[11px] font-medium glass-emerald-tint hover:bg-[var(--sabana-surface-accent)] text-[var(--sabana-growth)] transition-colors disabled:opacity-40 cursor-pointer"
            >
              Perbaiki &rarr; Ready
            </button>

            <button
              type="button"
              onClick={() => onUpdateCondition('afkirKotor')}
              disabled={item.stockDirty === 0}
              className="px-2.5 py-1.5 rounded-[8px] text-[11px] font-medium bg-[var(--sabana-surface-muted)] hover:bg-[var(--sabana-crimson-surface)] border border-[var(--sabana-border)] text-[var(--sabana-ink-secondary)] hover:text-[var(--sabana-crimson)] transition-colors disabled:opacity-40 cursor-pointer"
            >
              Hapus Unit Kotor
            </button>

            <button
              type="button"
              onClick={() => onUpdateCondition('afkirRusak')}
              disabled={item.stockDamaged === 0}
              className="px-2.5 py-1.5 rounded-[8px] text-[11px] font-medium bg-[var(--sabana-surface-muted)] hover:bg-[var(--sabana-crimson-surface)] border border-[var(--sabana-border)] text-[var(--sabana-ink-secondary)] hover:text-[var(--sabana-crimson)] transition-colors disabled:opacity-40 cursor-pointer"
            >
              Hapus Unit Rusak
            </button>
          </div>
        </div>

        {/* Accordions */}
        <div className="space-y-2 pt-2 border-t border-[var(--sabana-border)] text-xs">
          <div className="glass-card rounded-[10px] overflow-hidden">
            <button
              onClick={() =>
                setActiveAccordion(activeAccordion === 'description' ? '' : 'description')
              }
              className="w-full p-2.5 bg-[var(--sabana-surface-muted)] flex items-center justify-between font-medium text-[var(--sabana-ink)] text-left cursor-pointer"
            >
              <span className="flex items-center gap-2">
                <FileText className="w-3.5 h-3.5 stroke-[1.5] text-[var(--sabana-muted)]" />
                <span>Deskripsi &amp; spesifikasi</span>
              </span>
              {activeAccordion === 'description' ? (
                <ChevronUp className="w-4 h-4 stroke-[1.5] text-[var(--sabana-muted)]" />
              ) : (
                <ChevronDown className="w-4 h-4 stroke-[1.5] text-[var(--sabana-muted)]" />
              )}
            </button>

            {activeAccordion === 'description' && (
              <div className="p-3 bg-[var(--sabana-surface)] space-y-2 text-[var(--sabana-ink-secondary)] text-[11px] leading-relaxed">
                <p>{item.description}</p>
                <div className="grid grid-cols-2 gap-1.5 pt-2 border-t border-[var(--sabana-border)] tabular-nums">
                  {item.specifications.capacity && (
                    <div>Kapasitas: <span className="text-[var(--sabana-ink)] font-medium">{item.specifications.capacity}</span></div>
                  )}
                  <div>Berat: <span className="text-[var(--sabana-ink)] font-medium">{item.specifications.weight}</span></div>
                  <div>Bahan: <span className="text-[var(--sabana-ink)] font-medium">{item.specifications.material}</span></div>
                  {item.specifications.waterproof && (
                    <div>Waterproof: <span className="text-[var(--sabana-ink)] font-medium">{item.specifications.waterproof}</span></div>
                  )}
                </div>
              </div>
            )}
          </div>

          <div className="glass-card rounded-[10px] overflow-hidden">
            <button
              onClick={() =>
                setActiveAccordion(activeAccordion === 'service' ? '' : 'service')
              }
              className="w-full p-2.5 bg-[var(--sabana-surface-muted)] flex items-center justify-between font-medium text-[var(--sabana-ink)] text-left cursor-pointer"
            >
              <span className="flex items-center gap-2">
                <Layers className="w-3.5 h-3.5 stroke-[1.5] text-[var(--sabana-muted)]" />
                <span>Jadwal perawatan &amp; booking</span>
              </span>
              {activeAccordion === 'service' ? (
                <ChevronUp className="w-4 h-4 stroke-[1.5] text-[var(--sabana-muted)]" />
              ) : (
                <ChevronDown className="w-4 h-4 stroke-[1.5] text-[var(--sabana-muted)]" />
              )}
            </button>

            {activeAccordion === 'service' && (
              <div className="p-3 bg-[var(--sabana-surface)] text-[11px] text-[var(--sabana-ink-secondary)] space-y-1.5 tabular-nums">
                <div className="flex justify-between">
                  <span>Unit siap sewa (Ready)</span>
                  <span className="font-medium text-[var(--sabana-growth)]">{item.stockReady} / {item.totalStock} unit</span>
                </div>
                <div className="flex justify-between">
                  <span>Sedang disewa / disiapkan</span>
                  <span className="font-medium text-[var(--sabana-ink)]">{inUseCount} unit</span>
                </div>
                <div className="flex justify-between">
                  <span>Perawatan (kotor/cuci/servis)</span>
                  <span className="font-semibold text-[var(--sabana-amber)]">{maintenanceCount} unit</span>
                </div>
              </div>
            )}
          </div>

          <div className="glass-card rounded-[10px] overflow-hidden">
            <button
              onClick={() =>
                setActiveAccordion(activeAccordion === 'history' ? '' : 'history')
              }
              className="w-full p-2.5 bg-[var(--sabana-surface-muted)] flex items-center justify-between font-medium text-[var(--sabana-ink)] text-left cursor-pointer"
            >
              <span className="flex items-center gap-2">
                <Clock className="w-3.5 h-3.5 stroke-[1.5] text-[var(--sabana-muted)]" />
                <span>Riwayat kondisi terbaru</span>
              </span>
              {activeAccordion === 'history' ? (
                <ChevronUp className="w-4 h-4 stroke-[1.5] text-[var(--sabana-muted)]" />
              ) : (
                <ChevronDown className="w-4 h-4 stroke-[1.5] text-[var(--sabana-muted)]" />
              )}
            </button>

            {activeAccordion === 'history' && (
              <div className="p-3 bg-[var(--sabana-surface)] text-[11px] text-[var(--sabana-ink-secondary)] space-y-2 tabular-nums">
                {isLoadingHistory ? (
                  <div className="text-[var(--sabana-muted)]">Memuat riwayat kondisi...</div>
                ) : conditionHistory.length === 0 ? (
                  <div className="text-[var(--sabana-muted)]">
                    Belum ada catatan perpindahan kondisi untuk alat ini.
                  </div>
                ) : (
                  conditionHistory.map((entry) => (
                    <div
                      key={entry.id}
                      className="flex items-center justify-between gap-2 pb-1.5 border-b border-[var(--sabana-border)] last:border-b-0 last:pb-0"
                    >
                      <div className="min-w-0">
                        <div className="font-medium text-[var(--sabana-ink)]">
                          {entry.from_condition} &rarr; {entry.to_condition} ({entry.quantity} unit)
                        </div>
                        {entry.note && (
                          <div className="text-[10px] text-[var(--sabana-muted)] truncate">
                            {entry.note}
                          </div>
                        )}
                      </div>
                      <span className="text-[10px] text-[var(--sabana-muted)] shrink-0">
                        {entry.created_at.slice(0, 10)}
                      </span>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Main Bottom Action Button */}
      <div className="pt-4 mt-4 border-t border-[var(--sabana-border)]">
        <button
          onClick={handleSave}
          className="w-full min-h-[40px] px-4 rounded-[8px] bg-[var(--sabana-primary)] hover:bg-[var(--sabana-primary-hover)] text-[var(--sabana-on-primary)] border border-transparent font-medium text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer"
        >
          <span>Simpan Perubahan Stok</span>
          <ArrowRight className="w-4 h-4 stroke-[1.5]" />
        </button>
      </div>
    </aside>
  );
};
