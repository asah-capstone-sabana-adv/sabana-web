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
      className="fixed inset-0 z-60 flex items-center justify-center p-3 sm:p-5 bg-black/65 backdrop-blur-sm"
    >
      <div className="glass-modal rounded-[16px] max-w-xl w-full p-6 space-y-4 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between border-b border-[var(--sabana-border)] pb-3.5">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-[8px] glass-emerald-tint text-[var(--sabana-growth)] flex items-center justify-center">
              <RotateCw className="w-4 h-4 stroke-[1.5]" />
            </div>
            <div>
              <h3 className="font-display text-[15px] font-semibold text-[var(--sabana-ink)]">
                Pemeriksaan Kondisi Pengembalian
              </h3>
              <p className="text-xs text-[var(--sabana-muted)]">
                Catat jumlah unit kondisi baik, kotor, dan rusak per item
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            disabled={isSubmitting}
            aria-label="Tutup pemeriksaan pengembalian"
            className="w-8 h-8 rounded-[8px] hover:bg-[var(--sabana-surface-muted)] text-[var(--sabana-muted)] hover:text-[var(--sabana-ink)] flex items-center justify-center cursor-pointer disabled:opacity-50 transition-colors"
          >
            <X className="w-4 h-4 stroke-[1.5]" />
          </button>
        </div>

        {/* Customer & Order Reference */}
        <div className="p-3 bg-[var(--sabana-surface-muted)] border border-[var(--sabana-border)] rounded-[10px] flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-[var(--sabana-ink)]">{order.customerName}</span>
            <span className="sabana-tag">
              <span className="w-1.5 h-1.5 rounded-full bg-[var(--sabana-growth)]" />
              <span>{order.receiptCode}</span>
            </span>
          </div>
          <div className="text-[var(--sabana-ink-secondary)]">
            Jaminan: <strong className="text-[var(--sabana-ink)] font-medium">{order.guaranteeType || '-'}</strong>
          </div>
        </div>

        {(validationError || submitError) && (
          <div className="p-2.5 rounded-[8px] glass-crimson-tint text-[var(--sabana-crimson)] text-xs font-medium">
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
                  className={`p-3.5 rounded-[10px] transition-colors ${
                    isMismatch
                      ? 'glass-crimson-tint'
                      : 'glass-card'
                  }`}
                >
                  <div className="flex items-center justify-between mb-2.5">
                    <span className="font-semibold text-xs text-[var(--sabana-ink)]">{item.name}</span>
                    <span className="text-xs font-medium text-[var(--sabana-muted)] tabular-nums">
                      Total: {item.totalQty} unit
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-2 text-xs">
                    <div className="p-2.5 rounded-[8px] glass-emerald-tint space-y-1">
                      <label className="text-[10px] font-medium text-[var(--sabana-growth)] block">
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
                        className="w-full px-2 py-1 bg-[var(--sabana-surface-muted)] rounded-[6px] border border-[var(--sabana-border-strong)] text-center font-semibold tabular-nums text-xs text-[var(--sabana-ink)] focus:outline-none focus:border-[var(--sabana-growth)]"
                      />
                    </div>

                    <div className="p-2.5 rounded-[8px] glass-amber-tint space-y-1">
                      <label className="text-[10px] font-medium text-[var(--sabana-amber)] block">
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
                        className="w-full px-2 py-1 bg-[var(--sabana-surface-muted)] rounded-[6px] border border-[var(--sabana-amber)]/35 text-center font-semibold tabular-nums text-xs text-[var(--sabana-ink)] focus:outline-none focus:border-[var(--sabana-amber)]"
                      />
                    </div>

                    <div className="p-2.5 rounded-[8px] glass-crimson-tint space-y-1">
                      <label className="text-[10px] font-medium text-[var(--sabana-crimson)] block">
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
                        className="w-full px-2 py-1 bg-[var(--sabana-surface-muted)] rounded-[6px] border border-[var(--sabana-crimson)]/35 text-center font-semibold tabular-nums text-xs text-[var(--sabana-ink)] focus:outline-none focus:border-[var(--sabana-crimson)]"
                      />
                    </div>
                  </div>

                  {isMismatch && (
                    <div className="mt-2 text-[11px] text-[var(--sabana-crimson)] font-medium flex items-center gap-1 tabular-nums">
                      <AlertTriangle className="w-3.5 h-3.5 stroke-[1.5]" />
                      <span>
                        Jumlah rincian ({currentSum}) harus sama dengan total sewa ({item.totalQty})
                      </span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="p-3 bg-[var(--sabana-surface-muted)] border border-[var(--sabana-border)] rounded-[10px] text-[11px] text-[var(--sabana-ink-secondary)] leading-relaxed">
            <div className="font-semibold text-[var(--sabana-ink)] mb-0.5">Aturan distribusi stok</div>
            <p>
              Unit baik langsung kembali ke stok Ready. Unit kotor masuk antrean pencucian dan unit rusak masuk daftar perbaikan.
            </p>
          </div>

          <div className="pt-2 flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="min-h-[38px] px-4 py-2 rounded-[8px] glass-card text-[var(--sabana-ink-secondary)] font-medium text-xs hover:bg-[var(--sabana-surface-muted)] transition-colors cursor-pointer disabled:opacity-50"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={!isValid || isSubmitting}
              className="min-h-[38px] px-4 py-2 rounded-[8px] bg-[var(--sabana-primary)] hover:bg-[var(--sabana-primary-hover)] disabled:opacity-50 text-[var(--sabana-on-primary)] border border-transparent font-medium text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4 stroke-[1.5]" />
              <span>{isSubmitting ? 'Menyimpan...' : 'Selesaikan Pengembalian'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
