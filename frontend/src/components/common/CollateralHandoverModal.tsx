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
      className="fixed inset-0 z-[75] flex items-center justify-center p-4 bg-black/35"
    >
      <form
        onSubmit={handleSubmit}
        className="glass-modal rounded-[16px] w-full max-w-md p-6 space-y-4 max-h-[90vh] overflow-y-auto"
      >
        <div className="flex items-start justify-between gap-3 border-b border-[#e5e5e0] pb-3.5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-[10px] glass-emerald-tint text-[#185c47] flex items-center justify-center shrink-0">
              <Shield className="w-5 h-5 stroke-[1.5]" />
            </div>
            <div>
              <h3
                id="collateral-handover-title"
                className="font-display text-[16px] font-semibold text-[#171717]"
              >
                Serah Terima &amp; Jaminan
              </h3>
              <p className="text-[11px] text-[#737373] mt-0.5">
                Jaminan wajib dipilih sebelum barang diserahkan
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            aria-label="Tutup serah terima"
            className="w-8 h-8 rounded-[8px] hover:bg-[#f6f6f3] text-[#737373] flex items-center justify-center disabled:opacity-50 cursor-pointer"
          >
            <X className="w-4 h-4 stroke-[1.5]" />
          </button>
        </div>

        <div className="p-3 rounded-[10px] bg-[#f6f6f3] border border-[#e5e5e0] text-[12px] text-[#525252] flex items-center justify-between gap-2">
          <div>
            Pelanggan:{' '}
            <strong className="text-[#171717] font-semibold">
              {customerName?.trim() || '-'}
            </strong>
          </div>
          {orderCode && (
            <span className="sabana-tag">
              <span className="w-1.5 h-1.5 rounded-full bg-[#185c47]" />
              <span>{orderCode}</span>
            </span>
          )}
        </div>

        <div>
          <label
            htmlFor="collateral-type"
            className="block text-[11px] font-medium text-[#171717] mb-1"
          >
            Jenis jaminan <span className="text-[#b91c1c]">*</span>
          </label>
          <select
            id="collateral-type"
            value={guaranteeType}
            onChange={(event) =>
              setGuaranteeType(event.target.value as GuaranteeType | '')
            }
            className="w-full px-3 py-2 rounded-[8px] glass-input focus:outline-none focus:border-[#185c47] text-[12px] text-[#171717]"
          >
            <option value="">Pilih jaminan fisik...</option>
            {GUARANTEE_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="collateral-note"
            className="block text-[11px] font-medium text-[#171717] mb-1"
          >
            Catatan jaminan
          </label>
          <input
            id="collateral-note"
            type="text"
            value={note}
            onChange={(event) => setNote(event.target.value)}
            placeholder="Opsional, misal nomor identitas atau kondisi fisik..."
            className="w-full px-3 py-2 rounded-[8px] glass-input focus:outline-none focus:border-[#185c47] text-[12px] text-[#171717]"
          />
        </div>

        <div className="p-3 rounded-[10px] glass-amber-tint text-[11px] text-[#a16207] leading-relaxed">
          Tanpa jaminan yang dicatat, status pesanan tidak dapat berpindah ke
          <strong> Diambil</strong>.
        </div>

        {error && (
          <div
            role="alert"
            className="p-2.5 rounded-[8px] glass-crimson-tint text-[#b91c1c] text-[11px] font-medium"
          >
            {error}
          </div>
        )}

        <div className="flex justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="min-h-[38px] px-4 py-2 rounded-[8px] glass-card text-[#525252] font-medium text-xs hover:bg-[#f6f6f3] disabled:opacity-50 cursor-pointer"
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className="min-h-[38px] px-4 py-2 rounded-[8px] bg-[#185c47] hover:bg-[#134938] disabled:opacity-50 text-white border border-[#134938] font-medium text-xs flex items-center gap-1.5 cursor-pointer"
          >
            <CheckCircle2 className="w-4 h-4 stroke-[1.5]" />
            <span>{isSubmitting ? 'Menyimpan...' : 'Konfirmasi Serah Terima'}</span>
          </button>
        </div>
      </form>
    </div>
  );
};
