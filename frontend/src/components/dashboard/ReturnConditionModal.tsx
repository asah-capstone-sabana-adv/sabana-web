import React, { useState } from 'react';
import { X, RotateCw, CheckCircle2, AlertTriangle, Wrench, ShieldAlert } from 'lucide-react';
import {
  type OrderRecord,
  type ReturnConditionBreakdown,
} from '../../utils/systemDiagramLogic';

interface ReturnConditionModalProps {
  isOpen: boolean;
  onClose: () => void;
  order: OrderRecord;
  onConfirmReturn: (orderId: string, breakdown: ReturnConditionBreakdown[]) => void;
}

export const ReturnConditionModal: React.FC<ReturnConditionModalProps> = ({
  isOpen,
  onClose,
  order,
  onConfirmReturn,
}) => {
  if (!isOpen) return null;

  // Initialize breakdown state for all items in order
  const [breakdown, setBreakdown] = useState<ReturnConditionBreakdown[]>(() =>
    order.items.map((it) => ({
      equipmentId: it.equipmentId,
      orderItemId: it.orderItemId,
      name: it.name,
      totalQty: it.qty,
      goodQty: it.qty, // default all good
      dirtyQty: 0,
      damagedQty: 0,
    }))
  );

  const handleUpdateItemCondition = (
    equipmentId: string,
    field: 'goodQty' | 'dirtyQty' | 'damagedQty',
    val: number
  ) => {
    setBreakdown((prev) =>
      prev.map((item) => {
        if (item.equipmentId !== equipmentId) return item;
        const updated = { ...item, [field]: Math.max(0, val) };
        return updated;
      })
    );
  };

  // Validate that for every item: good + dirty + damaged === totalQty
  const invalidItems = breakdown.filter(
    (b) => b.goodQty + b.dirtyQty + b.damagedQty !== b.totalQty
  );

  const isValid = invalidItems.length === 0;

  const [validationError, setValidationError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValid) {
      setValidationError('Total rincian kondisi (Baik + Kotor + Rusak) harus sama dengan jumlah unit yang disewa.');
      return;
    }
    setValidationError(null);
    onConfirmReturn(order.id, breakdown);
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-60 flex items-center justify-center p-3 sm:p-5 bg-[#163827]/35 backdrop-blur-md"
    >
      <div className="glass-modal rounded-[24px] max-w-xl w-full p-6 space-y-4 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between border-b border-[#185c47]/10 pb-3.5">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full glass-emerald-tint text-[#185c47] flex items-center justify-center">
              <RotateCw className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-display text-[15px] font-bold text-[#27272a]">
                Pemeriksaan Kondisi Pengembalian
              </h3>
              <p className="text-xs text-[#8a9099]">
                Catat jumlah unit kondisi baik, kotor, dan rusak per item.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Tutup pemeriksaan pengembalian"
            className="w-8 h-8 rounded-full hover:bg-white/75 text-[#8a9099] flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Customer & Order Reference */}
        <div className="p-3 glass-card rounded-[12px] flex flex-wrap items-center justify-between gap-2 text-xs">
          <div>
            <span className="font-semibold text-[#27272a]">{order.customerName}</span>
            <span className="text-[#8a9099] font-mono text-[11px] ml-2 tabular-nums">({order.receiptCode})</span>
          </div>
          <div className="text-[#525866]">
            Jaminan: <strong className="text-[#27272a]">{order.guaranteeType}</strong>
          </div>
        </div>

        {validationError && (
          <div className="p-2.5 rounded-[12px] glass-crimson-tint text-[#b44646] text-xs font-medium">
            {validationError}
          </div>
        )}

        {/* Form Breakdown Condition per Item */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-3">
            {breakdown.map((item) => {
              const currentSum = item.goodQty + item.dirtyQty + item.damagedQty;
              const isMismatch = currentSum !== item.totalQty;

              return (
                <div
                  key={item.equipmentId}
                  className={`p-3.5 rounded-[14px] transition-all ${
                    isMismatch
                      ? 'glass-crimson-tint'
                      : 'glass-card'
                  }`}
                >
                  <div className="flex items-center justify-between mb-2.5">
                    <span className="font-semibold text-xs text-[#27272a]">{item.name}</span>
                    <span className="text-xs font-semibold text-[#8a9099] tabular-nums">
                      Total: {item.totalQty} Unit
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-2 text-xs">
                    <div className="p-2.5 rounded-[10px] glass-emerald-tint space-y-1">
                      <label className="text-[10px] font-semibold text-[#185c47] block">
                        Baik (Ready)
                      </label>
                      <input
                        type="number"
                        min="0"
                        max={item.totalQty}
                        value={item.goodQty}
                        onChange={(e) =>
                          handleUpdateItemCondition(item.equipmentId, 'goodQty', parseInt(e.target.value) || 0)
                        }
                        className="w-full px-2 py-1 bg-white/85 rounded-[8px] border border-[#cde0d6] text-center font-bold tabular-nums text-xs text-[#27272a] focus:outline-none focus:border-[#185c47]"
                      />
                    </div>

                    <div className="p-2.5 rounded-[10px] glass-amber-tint space-y-1">
                      <label className="text-[10px] font-semibold text-[#b48a38] block">
                        Kotor (Cuci)
                      </label>
                      <input
                        type="number"
                        min="0"
                        max={item.totalQty}
                        value={item.dirtyQty}
                        onChange={(e) =>
                          handleUpdateItemCondition(item.equipmentId, 'dirtyQty', parseInt(e.target.value) || 0)
                        }
                        className="w-full px-2 py-1 bg-white/85 rounded-[8px] border border-[#eadcb7] text-center font-bold tabular-nums text-xs text-[#27272a] focus:outline-none focus:border-[#b48a38]"
                      />
                    </div>

                    <div className="p-2.5 rounded-[10px] glass-crimson-tint space-y-1">
                      <label className="text-[10px] font-semibold text-[#b44646] block">
                        Rusak (Servis)
                      </label>
                      <input
                        type="number"
                        min="0"
                        max={item.totalQty}
                        value={item.damagedQty}
                        onChange={(e) =>
                          handleUpdateItemCondition(item.equipmentId, 'damagedQty', parseInt(e.target.value) || 0)
                        }
                        className="w-full px-2 py-1 bg-white/85 rounded-[8px] border border-[#f2cfcf] text-center font-bold tabular-nums text-xs text-[#27272a] focus:outline-none focus:border-[#b44646]"
                      />
                    </div>
                  </div>

                  {isMismatch && (
                    <div className="mt-2 text-[11px] text-[#b44646] font-semibold flex items-center gap-1 tabular-nums">
                      <AlertTriangle className="w-3.5 h-3.5" />
                      <span>
                        Jumlah rincian ({currentSum}) harus sama dengan total sewa ({item.totalQty}).
                      </span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="p-3 glass-card rounded-[12px] text-[11px] text-[#525866] leading-relaxed">
            <div className="font-semibold text-[#27272a] mb-0.5">Aturan Distribusi Stok</div>
            <p>
              Unit baik langsung kembali ke stok Ready. Unit kotor masuk antrean pencucian dan unit rusak masuk daftar perbaikan atau afkir.
            </p>
          </div>

          <div className="pt-2 flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-full glass-card text-[#525866] font-semibold text-xs hover:bg-white/85 transition-all cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={!isValid}
              className="px-4 py-2 rounded-full bg-[#185c47]/92 hover:bg-[#134938] disabled:opacity-50 text-white border border-white/20 shadow-[0_6px_18px_rgba(24,92,71,0.22)] font-semibold text-xs flex items-center gap-1.5 transition-all cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>Selesaikan Pengembalian</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
