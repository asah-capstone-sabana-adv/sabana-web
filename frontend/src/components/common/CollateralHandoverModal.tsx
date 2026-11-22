import React, { useEffect, useState } from 'react';
import { CheckCircle2, Shield, X } from 'lucide-react';
import type { GuaranteeType } from '../../types/order';
import { GUARANTEE_OPTIONS } from '../../utils/contractLabels';

export interface CollateralHandoverPayload {
  guaranteeType: GuaranteeType;
  note?: string;
}

interface CollateralHandoverModalProps {
  isOpen: boolean;
  orderCode?: string;
  customerName?: string;
  initialGuarantee?: GuaranteeType;
  onClose: () => void;
  onConfirm: (
    payload: CollateralHandoverPayload
  ) => boolean | Promise<boolean>;
}

export const CollateralHandoverModal: React.FC<
  CollateralHandoverModalProps
> = ({
  isOpen,
  orderCode,
  customerName,
  initialGuarantee,
  onClose,
  onConfirm,
}) => {
  const [guaranteeType, setGuaranteeType] = useState<GuaranteeType | ''>('');
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setGuaranteeType(initialGuarantee || '');
    setNote('');
    setError(null);
    setIsSubmitting(false);
  }, [isOpen, initialGuarantee]);

  if (!isOpen) return null;

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!guaranteeType) {
      setError('Pilih jenis jaminan fisik yang diterima sebelum melanjutkan.');
      return;
    }

    setIsSubmitting(true);
    setError(null);
    try {
      const success = await onConfirm({
        guaranteeType,
        note: note.trim() || undefined,
      });
      if (!success) {
        setError(
          'Serah terima belum tersimpan. Periksa koneksi lalu coba lagi.'
        );
      }
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : 'Gagal mencatat serah terima.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="collateral-handover-title"
      className="fixed inset-0 z-[75] flex items-center justify-center p-4 bg-black/65 backdrop-blur-sm"
    >
      <form
        onSubmit={handleSubmit}
        className="glass-modal rounded-[16px] w-full max-w-md p-6 space-y-4 max-h-[90vh] overflow-y-auto text-[var(--sabana-ink)]"
      >
        <div className="flex items-start justify-between gap-3 border-b border-[var(--sabana-border)] pb-3.5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-[10px] glass-emerald-tint text-[#1E3A2E] dark:text-[#C7CBB8] flex items-center justify-center shrink-0">
              <Shield className="w-5 h-5 stroke-[1.5]" />
            </div>
            <div>
              <h3
                id="collateral-handover-title"
                className="font-display text-[16px] font-semibold text-[var(--sabana-ink)]"
              >
                Serah Terima &amp; Jaminan
              </h3>
              <p className="text-[11px] text-[var(--sabana-muted)] mt-0.5">
                Jaminan wajib dipilih sebelum barang diserahkan
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            aria-label="Tutup serah terima"
            className="w-8 h-8 rounded-[8px] hover:bg-[var(--sabana-surface-muted)] text-[var(--sabana-muted)] hover:text-[var(--sabana-ink)] flex items-center justify-center disabled:opacity-50 cursor-pointer transition-colors"
          >
            <X className="w-4 h-4 stroke-[1.5]" />
          </button>
        </div>

        <div className="p-3 rounded-[10px] bg-[var(--sabana-surface-muted)] border border-[var(--sabana-border)] text-[12px] text-[var(--sabana-ink-secondary)] flex items-center justify-between gap-2">
          <div>
            Pelanggan:{' '}
            <strong className="text-[var(--sabana-ink)] font-semibold">
              {customerName?.trim() || '-'}
            </strong>
          </div>
          {orderCode && (
            <span className="sabana-tag">
              <span className="w-1.5 h-1.5 rounded-full bg-[var(--sabana-growth)]" />
              <span>{orderCode}</span>
            </span>
          )}
        </div>

        <div>
          <label
            htmlFor="collateral-type"
            className="block text-[11px] font-medium text-[var(--sabana-ink)] mb-1"
          >
            Jenis jaminan <span className="text-[var(--sabana-crimson)]">*</span>
          </label>
          <select
            id="collateral-type"
            value={guaranteeType}
            onChange={(event) =>
              setGuaranteeType(event.target.value as GuaranteeType | '')
            }
            className="w-full px-3 py-2 rounded-[8px] glass-input focus:outline-none focus:border-[var(--sabana-primary)] text-[12px] text-[var(--sabana-ink)]"
          >
            <option value="" className="bg-[var(--sabana-surface-elevated)] text-[var(--sabana-ink)]">Pilih jaminan fisik...</option>
            {GUARANTEE_OPTIONS.map((option) => (
              <option key={option.value} value={option.value} className="bg-[var(--sabana-surface-elevated)] text-[var(--sabana-ink)]">
                {option.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="collateral-note"
            className="block text-[11px] font-medium text-[var(--sabana-ink)] mb-1"
          >
            Catatan jaminan
          </label>
          <input
            id="collateral-note"
            type="text"
            value={note}
            onChange={(event) => setNote(event.target.value)}
            placeholder="Opsional, misal nomor identitas atau kondisi fisik..."
            className="w-full px-3 py-2 rounded-[8px] glass-input focus:outline-none focus:border-[var(--sabana-primary)] text-[12px] text-[var(--sabana-ink)]"
          />
        </div>

        <div className="p-3 rounded-[10px] glass-amber-tint text-[11px] text-[var(--sabana-amber)] leading-relaxed">
          Tanpa jaminan yang dicatat, status pesanan tidak dapat berpindah ke
          <strong> Diambil</strong>.
        </div>

        {error && (
          <div
            role="alert"
            className="p-2.5 rounded-[8px] glass-crimson-tint text-[var(--sabana-crimson)] text-[11px] font-medium"
          >
            {error}
          </div>
        )}

        <div className="flex justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="min-h-[38px] px-4 py-2 rounded-[8px] bg-[var(--sabana-surface-muted)] border border-[var(--sabana-border)] text-[var(--sabana-ink-secondary)] font-medium text-xs hover:text-[var(--sabana-ink)] disabled:opacity-50 cursor-pointer transition-colors"
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className="min-h-[38px] px-4 py-2 rounded-[8px] bg-[var(--sabana-primary)] hover:bg-[var(--sabana-primary-hover)] disabled:opacity-50 text-[var(--sabana-on-primary)] font-medium text-xs flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <CheckCircle2 className="w-4 h-4 stroke-[1.5]" />
            <span>{isSubmitting ? 'Menyimpan...' : 'Konfirmasi Serah Terima'}</span>
          </button>
        </div>
      </form>
    </div>
  );
};
