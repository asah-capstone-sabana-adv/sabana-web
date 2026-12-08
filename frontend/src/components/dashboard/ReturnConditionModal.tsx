import React, { useEffect, useState } from 'react';
import { X, RotateCw, CheckCircle2, AlertTriangle } from 'lucide-react';
import {
  type OrderRecord,
  type ReturnConditionBreakdown,
} from '../../utils/systemDiagramLogic';

interface ReturnConditionModalProps {
  isOpen: boolean;
  onClose: () => void;
  order: OrderRecord;
  onConfirmReturn: (
    orderId: string,
    breakdown: ReturnConditionBreakdown[]
  ) => Promise<boolean>;
}

const buildBreakdown = (order: OrderRecord): ReturnConditionBreakdown[] =>
  order.items.map((it) => ({
    equipmentId: it.equipmentId,
    orderItemId: it.orderItemId,
    name: it.name,
    totalQty: it.qty,
    goodQty: it.qty,
    dirtyQty: 0,
    damagedQty: 0,
  }));

const itemKey = (item: ReturnConditionBreakdown) =>
  String(item.orderItemId ?? item.equipmentId);

export const ReturnConditionModal: React.FC<ReturnConditionModalProps> = ({
  isOpen,
  onClose,
  order,
  onConfirmReturn,
}) => {
  const [breakdown, setBreakdown] = useState<ReturnConditionBreakdown[]>(() =>
    buildBreakdown(order)
  );
  const [validationError, setValidationError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setBreakdown(buildBreakdown(order));
    setValidationError(null);
    setSubmitError(null);
    setIsSubmitting(false);
  }, [isOpen, order.id]);

  if (!isOpen) return null;

  const handleUpdateItemCondition = (
    key: string,
    field: 'goodQty' | 'dirtyQty' | 'damagedQty',
    val: number
  ) => {
    setBreakdown((prev) =>
      prev.map((item) => {
        if (itemKey(item) !== key) return item;
        return { ...item, [field]: Math.max(0, val) };
      })
    );
  };

  const invalidItems = breakdown.filter(
    (b) => b.goodQty + b.dirtyQty + b.damagedQty !== b.totalQty
  );

  const isValid = invalidItems.length === 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValid) {
      setValidationError('Total rincian kondisi (Baik + Kotor + Rusak) harus sama dengan jumlah unit yang disewa.');
      return;
    }
    setValidationError(null);
    setSubmitError(null);
    setIsSubmitting(true);
    try {
      const saved = await onConfirmReturn(order.id, breakdown);
      if (saved) {
        onClose();
      } else {
        setSubmitError(
          'Pengembalian belum selesai. Periksa pesan error lalu ulangi tanpa menutup modal.'
        );
      }
    } catch (error) {
      setSubmitError(
        error instanceof Error ? error.message : 'Gagal menyimpan kondisi pengembalian.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-black/55 backdrop-blur-xs"
    >
      <div className="w-full max-w-[410px] rounded-[26px] bg-[#FCFBF9] dark:bg-[#131815] border border-black/[0.08] dark:border-white/12 shadow-[0_20px_48px_rgba(0,0,0,0.28)] p-5 space-y-4 max-h-[90vh] overflow-y-auto text-[#141414] dark:text-[#F4F2EC]">
        <div className="flex items-start justify-between gap-3 border-b border-black/[0.07] dark:border-white/[0.08] pb-3.5">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-[#ECE7DA] dark:bg-[#666533]/25 text-[#39423D] dark:text-[#E7E1CE] flex items-center justify-center shrink-0">
              <RotateCw className="w-4 h-4 stroke-[1.8]" />
            </div>
            <div>
              <h3 className="font-editorial text-[18px] font-medium leading-tight text-[#141414] dark:text-[#F4F2EC]">
                Inspeksi Pengembalian
              </h3>
              <p className="text-[11.5px] text-[#6E6A63] dark:text-[#8E9893] mt-0.5">
                Catat jumlah unit baik, kotor, dan rusak per item
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            disabled={isSubmitting}
            aria-label="Tutup pemeriksaan pengembalian"
            className="w-8 h-8 rounded-full bg-black/[0.05] dark:bg-white/[0.08] hover:bg-black/[0.09] dark:hover:bg-white/[0.14] text-[#57534E] dark:text-[#B7BEB9] flex items-center justify-center cursor-pointer disabled:opacity-50 transition-colors shrink-0"
          >
            <X className="w-4 h-4 stroke-[1.8]" />
          </button>
        </div>

        {/* Customer & Order Reference */}
        <div className="p-3.5 bg-[#F5F4F0] dark:bg-[#1A211E] border border-black/[0.06] dark:border-white/[0.08] rounded-[16px] flex flex-wrap items-center justify-between gap-2 text-[12px]">
          <div className="flex items-center gap-2 min-w-0">
            <span className="font-semibold text-[#141414] dark:text-[#F4F2EC] truncate">{order.customerName}</span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#ECE7DA] dark:bg-[#666533]/25 text-[#39423D] dark:text-[#E7E1CE] text-[11px] font-semibold font-mono tabular-nums shrink-0">
              <span className="w-1.5 h-1.5 rounded-full bg-[#666533] dark:bg-[#9BA02A]" />
              <span>{order.receiptCode}</span>
            </span>
          </div>
          <div className="text-[#57534E] dark:text-[#A9B5AF]">
            Jaminan: <strong className="text-[#141414] dark:text-[#F4F2EC] font-semibold">{order.guaranteeType || '-'}</strong>
          </div>
        </div>

        {(validationError || submitError) && (
          <div className="p-3 rounded-[14px] bg-[#FEE2E2] dark:bg-[#DC2626]/20 border border-[#FECACA] dark:border-[#DC2626]/35 text-[#B91C1C] dark:text-[#FCA5A5] text-[12px] font-medium">
            {validationError || submitError}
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
                  key={itemKey(item)}
                  className={`p-3.5 rounded-[18px] border transition-colors ${
                    isMismatch
                      ? 'bg-[#FEE2E2]/70 dark:bg-[#DC2626]/15 border-[#FECACA] dark:border-[#DC2626]/35'
                      : 'bg-[#F5F4F0] dark:bg-[#1A211E] border-black/[0.06] dark:border-white/[0.08]'
                  }`}
                >
                  <div className="flex items-center justify-between mb-2.5">
                    <span className="font-semibold text-[12.5px] text-[#141414] dark:text-[#F4F2EC]">{item.name}</span>
                    <span className="text-[11.5px] font-medium text-[#6E6A63] dark:text-[#8E9893] tabular-nums">
                      Total: {item.totalQty} unit
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-2 text-xs">
                    <div className="p-2.5 rounded-[12px] bg-[#666533]/12 dark:bg-[#666533]/22 border border-[#666533]/25 space-y-1">
                      <label className="text-[10.5px] font-semibold text-[#4A4923] dark:text-[#E7E1CE] block">
                        Baik (Ready)
                      </label>
                      <input
                        type="number"
                        min="0"
                        max={item.totalQty}
                        value={item.goodQty}
                        onChange={(e) =>
                          handleUpdateItemCondition(itemKey(item), 'goodQty', parseInt(e.target.value) || 0)
                        }
                        className="w-full h-8 px-2 bg-[#FFFFFF] dark:bg-[#131815] rounded-[8px] border border-[#666533]/30 text-center font-semibold tabular-nums text-[12.5px] text-[#141414] dark:text-[#F4F2EC] focus:outline-none focus:border-[#666533]"
                      />
                    </div>

                    <div className="p-2.5 rounded-[12px] bg-[#90A29E]/18 dark:bg-[#90A29E]/16 border border-[#90A29E]/35 space-y-1">
                      <label className="text-[10.5px] font-semibold text-[#39423D] dark:text-[#D5DFDC] block">
                        Kotor (Cuci)
                      </label>
                      <input
                        type="number"
                        min="0"
                        max={item.totalQty}
                        value={item.dirtyQty}
                        onChange={(e) =>
                          handleUpdateItemCondition(itemKey(item), 'dirtyQty', parseInt(e.target.value) || 0)
                        }
                        className="w-full h-8 px-2 bg-[#FFFFFF] dark:bg-[#131815] rounded-[8px] border border-[#90A29E]/45 text-center font-semibold tabular-nums text-[12.5px] text-[#141414] dark:text-[#F4F2EC] focus:outline-none focus:border-[#39423D]"
                      />
                    </div>

                    <div className="p-2.5 rounded-[12px] bg-[#5A402D]/12 dark:bg-[#5A402D]/24 border border-[#5A402D]/25 space-y-1">
                      <label className="text-[10.5px] font-semibold text-[#5A402D] dark:text-[#E7E1CE] block">
                        Rusak (Servis)
                      </label>
                      <input
                        type="number"
                        min="0"
                        max={item.totalQty}
                        value={item.damagedQty}
                        onChange={(e) =>
                          handleUpdateItemCondition(itemKey(item), 'damagedQty', parseInt(e.target.value) || 0)
                        }
                        className="w-full h-8 px-2 bg-[#FFFFFF] dark:bg-[#131815] rounded-[8px] border border-[#5A402D]/35 text-center font-semibold tabular-nums text-[12.5px] text-[#141414] dark:text-[#F4F2EC] focus:outline-none focus:border-[#5A402D]"
                      />
                    </div>
                  </div>

                  {isMismatch && (
                    <div className="mt-2 text-[11px] text-[#B91C1C] dark:text-[#FCA5A5] font-medium flex items-center gap-1 tabular-nums">
                      <AlertTriangle className="w-3.5 h-3.5 stroke-[1.8]" />
                      <span>
                        Jumlah rincian ({currentSum}) harus sama dengan total sewa ({item.totalQty})
                      </span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="p-3 bg-[#ECE7DA]/75 dark:bg-[#1A211E] border border-black/[0.06] dark:border-white/[0.08] rounded-[16px] text-[11.5px] text-[#57534E] dark:text-[#A9B5AF] leading-relaxed">
            <div className="font-semibold text-[#141414] dark:text-[#F4F2EC] mb-0.5">Aturan distribusi stok</div>
            <p>
              Unit baik langsung kembali ke stok Ready. Unit kotor masuk antrean pencucian dan unit rusak masuk daftar perbaikan.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2.5 pt-1">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="apple-pressable min-h-[42px] px-4 rounded-full bg-black/[0.05] dark:bg-white/[0.08] hover:bg-black/[0.09] dark:hover:bg-white/[0.14] text-[#141414] dark:text-[#F4F2EC] font-semibold text-[12.5px] transition-colors cursor-pointer disabled:opacity-50"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={!isValid || isSubmitting}
              className="apple-pressable min-h-[42px] px-4 rounded-full bg-[#2E1F14] hover:bg-[#3B281A] dark:bg-[#E7E1CE] dark:hover:bg-[#EFEBE0] disabled:opacity-50 text-[#F7F5EE] dark:text-[#2E1F14] font-semibold text-[12.5px] flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4 stroke-[2]" />
              <span>{isSubmitting ? 'Menyimpan...' : 'Selesaikan'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
