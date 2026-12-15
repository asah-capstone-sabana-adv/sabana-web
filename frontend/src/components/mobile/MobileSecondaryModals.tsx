import React from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { AlertTriangle, X } from 'lucide-react';
import { APPLE_SPRING_DEFAULT } from '../../utils/appleMotion';

export interface MobileDragSheetHandlers {
  y: ReturnType<typeof import('motion/react').useMotionValue<number>>;
  handlePointerDown: (e: React.PointerEvent<HTMLElement>) => void;
  handlePointerMove: (e: React.PointerEvent<HTMLElement>) => void;
  handlePointerUp: (e: React.PointerEvent<HTMLElement>) => void;
  handlePointerCancel: (e: React.PointerEvent<HTMLElement>) => void;
}

export interface PendingConfirmAction {
  title: string;
  description: string;
  confirmLabel: string;
  onConfirm: () => void;
}

interface MobileGuideSheetProps {
  isOpen: boolean;
  isDark: boolean;
  drag: MobileDragSheetHandlers;
  onClose: () => void;
}

const GUIDE_STEPS = [
  {
    step: '01',
    title: 'Catat Pesanan (Chat WA AI atau Walk-in)',
    desc: 'Ketuk Pesanan Baru (ikon + di tab Pesanan) atau tombol Catat di Beranda. Tempel chat WhatsApp agar AI menyusun draf otomatis, periksa kelengkapan (tanggal kembali, wilayah, metode bayar), lalu simpan. Tombol bintang membuka Asisten untuk tanya stok/harga. Jika layanan AI sedang sibuk, pakai tab Kasir Walk-in.',
  },
  {
    step: '02',
    title: 'Update Status & Catat Jaminan',
    desc: 'Di tab Pesanan, proses pesanan berurutan: Diajukan â†’ Disiapkan â†’ Diambil (catat jenis jaminan KTP/SIM/KTM tanpa foto) â†’ Dikembalikan (catat kondisi Kotor/Rusak/Ready). Pembatalan hanya berlaku sebelum alat diambil.',
  },
  {
    step: '03',
    title: 'Pantau Rekap Harian & Stok Alat',
    desc: 'Buka Rekap Harian untuk cek barang yang perlu disiapkan, sedang di luar, kembali hari ini, atau terlambat. Kelola tambah/ubah/perawatan alat di tab Stok atau Master Stok.',
  },
  {
    step: '04',
    title: 'Baca Prediksi 4 Minggu (Insight Bisnis)',
    desc: 'Ketuk kartu PREDIKSI 4 MINGGU di Beranda atau buka Insight Bisnis untuk melihat proyeksi unit sewa, estimasi pendapatan, rekap historis, dan ekspor laporan PDF/Excel.',
  },
] as const;

export const MobileGuideSheet: React.FC<MobileGuideSheetProps> = ({
  isOpen,
  isDark,
  drag,
  onClose,
}) => (
  <AnimatePresence>
    {isOpen && (
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-label="Panduan Pegawai Sabana Adventure"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.2 }}
        onClick={onClose}
        className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 backdrop-blur-xs"
      >
        <motion.div
          initial={{ y: '100%' }}
          animate={{ y: 0 }}
          exit={{ y: '100%' }}
          transition={APPLE_SPRING_DEFAULT}
          style={{ y: drag.y }}
          onClick={(e) => e.stopPropagation()}
          className={`w-full max-w-[430px] max-h-[85vh] overflow-y-auto rounded-t-[28px] border-t px-5 pt-2.5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] space-y-4 shadow-[0_-16px_40px_rgba(0,0,0,0.22)] sabana-ambient-card ${
            isDark
              ? 'border-white/12 text-[#F5F7F6]'
              : 'border-black/[0.08] text-[#141414]'
          }`}
        >
          <div
            style={{ touchAction: 'none' }}
            onPointerDown={drag.handlePointerDown}
            onPointerMove={drag.handlePointerMove}
            onPointerUp={drag.handlePointerUp}
            onPointerCancel={drag.handlePointerCancel}
            className="space-y-3 cursor-grab active:cursor-grabbing"
          >
            <div className="flex justify-center py-1">
              <span className={`w-10 h-1 rounded-full ${isDark ? 'bg-white/20' : 'bg-black/15'}`} />
            </div>

            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="font-editorial text-[20px] font-medium tracking-[-0.01em]">
                  Panduan Cepat Pegawai
                </h3>
                <p className={`text-[11.5px] mt-0.5 ${isDark ? 'text-[#8E9893]' : 'text-[#57534E]'}`}>
                  Alur operasional harian Sabana Adventure Jombor
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Tutup panduan pegawai"
                className={`w-8 h-8 rounded-full flex items-center justify-center cursor-pointer transition-colors shrink-0 ${
                  isDark
                    ? 'bg-white/10 hover:bg-white/16 text-[#F5F7F6]'
                    : 'bg-[#EFECE6] hover:bg-[#E4DFD5] text-[#141414]'
                }`}
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="space-y-2.5">
            {GUIDE_STEPS.map((item) => (
              <div
                key={item.step}
                className={`rounded-[18px] p-3.5 border flex items-start gap-3 ${
                  isDark
                    ? 'bg-white/[0.04] border-white/10'
                    : 'bg-[#F5F4F1]/85 border-black/[0.06]'
                }`}
              >
                <span
                  className={`w-7 h-7 rounded-full text-[11px] font-bold tabular-nums flex items-center justify-center shrink-0 mt-0.5 sabana-pill-gradient border ${
                    isDark
                      ? 'text-[#F5F7F6] border-white/10'
                      : 'text-[#141414] border-black/[0.06]'
                  }`}
                >
                  {item.step}
                </span>
                <div className="min-w-0 space-y-1">
                  <div className="text-[13px] font-bold leading-snug">{item.title}</div>
                  <p className={`text-[11.5px] leading-relaxed ${isDark ? 'text-[#8E9893]' : 'text-[#57534E]'}`}>
                    {item.desc}
                  </p>
                </div>
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={onClose}
            className={`apple-pressable w-full min-h-[44px] rounded-full text-[13px] font-bold cursor-pointer transition-colors ${
              isDark
                ? 'bg-[#E7E1CE] hover:bg-[#EFEBE0] text-[#2E1F14]'
                : 'bg-[#2E1F14] hover:bg-[#3B281A] text-[#F7F5EE]'
            }`}
          >
            Mengerti
          </button>
        </motion.div>
      </motion.div>
    )}
  </AnimatePresence>
);

interface MobileConfirmModalProps {
  action: PendingConfirmAction | null;
  isDark: boolean;
  onCancel: () => void;
}

export const MobileConfirmModal: React.FC<MobileConfirmModalProps> = ({
  action,
  isDark,
  onCancel,
}) => {
  const prefersReducedMotion = useReducedMotion();

  return (
    <AnimatePresence>
      {action && (
        <motion.div
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="confirm-action-title"
          aria-describedby="confirm-action-desc"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          onClick={onCancel}
          className="fixed inset-0 z-[60] flex items-center justify-center p-5 bg-black/60 backdrop-blur-xs"
        >
          <motion.div
            initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.94 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96 }}
            transition={APPLE_SPRING_DEFAULT}
            onClick={(e) => e.stopPropagation()}
            className={`w-full max-w-[360px] rounded-[26px] border p-5 space-y-4 shadow-[0_20px_48px_rgba(0,0,0,0.32)] ${
              isDark
                ? 'bg-[#1A1D1A] border-white/12 text-[#F4F2EE]'
                : 'bg-[#FFFFFF] border-black/10 text-[#141414]'
            }`}
          >
            <div className="flex items-start gap-3">
              <span className="w-10 h-10 rounded-full bg-[#E63C3A]/14 text-[#E63C3A] flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </span>
              <div className="min-w-0 space-y-1">
                <h3
                  id="confirm-action-title"
                  className="font-display text-[16px] font-extrabold tracking-[-0.015em] leading-snug"
                >
                  {action.title}
                </h3>
                <p
                  id="confirm-action-desc"
                  className={`text-[12.5px] leading-relaxed ${
                    isDark ? 'text-[#B2ADA3]' : 'text-[#57534E]'
                  }`}
                >
                  {action.description}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                onClick={onCancel}
                className={`min-h-[42px] px-4 rounded-full text-[13px] font-semibold cursor-pointer transition-colors ${
                  isDark
                    ? 'bg-white/10 hover:bg-white/16 text-[#F4F2EE]'
                    : 'bg-[#E4DED2] hover:bg-[#DBD3C4] text-[#141414]'
                }`}
              >
                Tidak
              </button>
              <button
                type="button"
                onClick={() => {
                  const confirmFn = action.onConfirm;
                  onCancel();
                  confirmFn();
                }}
                className="apple-pressable min-h-[42px] px-4 rounded-full bg-[#E63C3A] hover:bg-[#D12E2C] text-[#FFFFFF] text-[13px] font-bold cursor-pointer transition-colors"
              >
                {action.confirmLabel}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
