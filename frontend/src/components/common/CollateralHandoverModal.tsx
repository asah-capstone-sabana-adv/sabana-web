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
      className="fixed inset-0 z-[75] flex items-center justify-center p-4 bg-black/55 backdrop-blur-xs"
    >
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-[400px] rounded-[26px] bg-[#FCFBF9] dark:bg-[#131815] border border-black/[0.08] dark:border-white/12 shadow-[0_20px_48px_rgba(0,0,0,0.28)] p-5 space-y-4 max-h-[90vh] overflow-y-auto text-[#141414] dark:text-[#F4F2EC]"
      >
        <div className="flex items-start justify-between gap-3 pb-3 border-b border-black/[0.07] dark:border-white/[0.08]">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-[#ECE7DA] dark:bg-[#666533]/25 text-[#39423D] dark:text-[#E7E1CE] flex items-center justify-center shrink-0">
              <Shield className="w-4.5 h-4.5 stroke-[1.75]" />
            </div>
            <div>
              <h3
                id="collateral-handover-title"
                className="font-editorial text-[18px] font-medium leading-tight text-[#141414] dark:text-[#F4F2EC]"
              >
                Serah Terima &amp; Jaminan
              </h3>
              <p className="text-[11.5px] text-[#6E6A63] dark:text-[#8E9893] mt-0.5">
                Jaminan wajib dipilih sebelum alat diserahkan
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            aria-label="Tutup serah terima"
            className="w-8 h-8 rounded-full bg-black/[0.05] dark:bg-white/[0.08] hover:bg-black/[0.09] dark:hover:bg-white/[0.14] text-[#57534E] dark:text-[#B7BEB9] flex items-center justify-center disabled:opacity-50 cursor-pointer transition-colors shrink-0"
          >
            <X className="w-4 h-4 stroke-[1.8]" />
          </button>
        </div>

        <div className="p-3.5 rounded-[16px] bg-[#F5F4F0] dark:bg-[#1A211E] border border-black/[0.06] dark:border-white/[0.08] text-[12px] text-[#57534E] dark:text-[#A9B5AF] flex items-center justify-between gap-2">
          <div className="min-w-0 truncate">
            Pelanggan:{' '}
            <strong className="text-[#141414] dark:text-[#F4F2EC] font-semibold">
              {customerName?.trim() || '-'}
            </strong>
          </div>
          {orderCode && (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#ECE7DA] dark:bg-[#666533]/25 text-[#39423D] dark:text-[#E7E1CE] text-[11px] font-semibold font-mono tabular-nums shrink-0">
              <span className="w-1.5 h-1.5 rounded-full bg-[#666533] dark:bg-[#9BA02A]" />
              <span>{orderCode}</span>
            </span>
          )}
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="collateral-type"
            className="block text-[12px] font-medium text-[#141414] dark:text-[#F4F2EC]"
          >
            Jenis jaminan <span className="text-[#C22D2D]">*</span>
          </label>
          <select
            id="collateral-type"
            value={guaranteeType}
            onChange={(event) =>
              setGuaranteeType(event.target.value as GuaranteeType | '')
            }
            className="w-full h-10 px-3 rounded-[12px] bg-[#FFFFFF] dark:bg-[#1C2320] border border-black/[0.08] dark:border-white/10 focus:outline-none focus:border-[#666533] text-[12.5px] font-medium text-[#141414] dark:text-[#F4F2EC] cursor-pointer"
          >
            <option value="" className="bg-[#FFFFFF] dark:bg-[#1C2320]">Pilih jaminan fisik...</option>
            {GUARANTEE_OPTIONS.map((option) => (
              <option key={option.value} value={option.value} className="bg-[#FFFFFF] dark:bg-[#1C2320]">
                {option.label}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="collateral-note"
            className="block text-[12px] font-medium text-[#141414] dark:text-[#F4F2EC]"
          >
            Catatan jaminan
          </label>
          <input
            id="collateral-note"
            type="text"
            value={note}
            onChange={(event) => setNote(event.target.value)}
            placeholder="Opsional, misal kondisi fisik atau titipan lain..."
            className="w-full h-10 px-3 rounded-[12px] bg-[#FFFFFF] dark:bg-[#1C2320] border border-black/[0.08] dark:border-white/10 focus:outline-none focus:border-[#666533] text-[12.5px] text-[#141414] dark:text-[#F4F2EC] placeholder:text-[#8E9893]"
          />
        </div>

        <div className="p-3 rounded-[16px] bg-[#ECE7DA]/80 dark:bg-[#5A402D]/22 border border-[#5A402D]/18 dark:border-[#5A402D]/35 text-[11.5px] text-[#5A402D] dark:text-[#E7E1CE] leading-relaxed">
          Tanpa jaminan yang dicatat, status pesanan tidak dapat berpindah ke
          <strong> Diambil</strong>.
        </div>

        {error && (
          <div
            role="alert"
            className="p-3 rounded-[14px] bg-[#FEE2E2] dark:bg-[#DC2626]/20 border border-[#FECACA] dark:border-[#DC2626]/35 text-[#B91C1C] dark:text-[#FCA5A5] text-[12px] font-medium"
          >
            {error}
          </div>
        )}

        <div className="grid grid-cols-2 gap-2.5 pt-1">
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="apple-pressable min-h-[42px] px-4 rounded-full bg-black/[0.05] dark:bg-white/[0.08] hover:bg-black/[0.09] dark:hover:bg-white/[0.14] text-[#141414] dark:text-[#F4F2EC] font-semibold text-[12.5px] disabled:opacity-50 cursor-pointer transition-colors"
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className="apple-pressable min-h-[42px] px-4 rounded-full bg-[#2E1F14] hover:bg-[#3B281A] dark:bg-[#E7E1CE] dark:hover:bg-[#EFEBE0] text-[#F7F5EE] dark:text-[#2E1F14] font-semibold text-[12.5px] flex items-center justify-center gap-1.5 disabled:opacity-50 cursor-pointer transition-colors"
          >
            <CheckCircle2 className="w-4 h-4 stroke-[2]" />
            <span>{isSubmitting ? 'Menyimpan...' : 'Konfirmasi'}</span>
          </button>
        </div>
      </form>
    </div>
  );
};
