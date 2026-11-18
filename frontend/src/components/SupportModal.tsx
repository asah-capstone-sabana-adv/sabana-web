import React from 'react';
import { X, MessageCircle, Phone, Mail, Clock, HelpCircle } from 'lucide-react';

interface SupportModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const SupportModal: React.FC<SupportModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="support-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/35"
    >
      <div className="glass-modal rounded-[16px] max-w-md w-full p-6 relative">
        <button
          onClick={onClose}
          aria-label="Tutup dialog bantuan"
          className="absolute top-4 right-4 p-2 text-[#737373] hover:text-[#171717] rounded-[8px] hover:bg-[#f6f6f3] transition-colors cursor-pointer"
        >
          <X className="w-4 h-4 stroke-[1.5]" />
        </button>

        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-[10px] glass-emerald-tint text-[#185c47] flex items-center justify-center">
            <HelpCircle className="w-5 h-5 stroke-[1.5]" />
          </div>
          <div>
            <h2 id="support-modal-title" className="font-display text-lg font-semibold text-[#171717]">
              Pusat Bantuan Operasional
            </h2>
            <p className="text-xs text-[#737373]">
              Dukungan teknis untuk operasional toko Sabana Adventure
            </p>
          </div>
        </div>

        <div className="space-y-2.5 my-5">
          {/* WhatsApp Direct */}
          <a
            href="https://wa.me/6281234567890"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-between p-3.5 rounded-[12px] glass-emerald-tint hover:bg-[#dfebe4] text-[#171717] transition-colors group"
          >
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-[8px] bg-[#185c47] text-white flex items-center justify-center">
                <MessageCircle className="w-4 h-4 stroke-[1.5]" />
              </div>
              <div>
                <div className="text-sm font-semibold text-[#171717]">WhatsApp Helpdesk</div>
                <div className="text-xs text-[#185c47] font-mono font-medium tabular-nums">+62 812-3456-7890</div>
              </div>
            </div>
            <span className="text-xs font-medium text-[#185c47] group-hover:translate-x-0.5 transition-transform">
              Hubungi &rarr;
            </span>
          </a>

          {/* Hotline Phone */}
          <div className="flex items-center gap-3 p-3.5 rounded-[12px] glass-card">
            <div className="w-9 h-9 rounded-[8px] bg-[#f6f6f3] border border-[#e5e5e0] text-[#525252] flex items-center justify-center">
              <Phone className="w-4 h-4 stroke-[1.5]" />
            </div>
            <div>
              <div className="text-sm font-semibold text-[#171717]">Hotline Operasional</div>
              <div className="text-xs text-[#525252] font-mono tabular-nums">(021) 8872-9102</div>
            </div>
          </div>

          {/* Email Support */}
          <div className="flex items-center gap-3 p-3.5 rounded-[12px] glass-card">
            <div className="w-9 h-9 rounded-[8px] bg-[#f6f6f3] border border-[#e5e5e0] text-[#525252] flex items-center justify-center">
              <Mail className="w-4 h-4 stroke-[1.5]" />
            </div>
            <div>
              <div className="text-sm font-semibold text-[#171717]">Email Teknis</div>
              <div className="text-xs text-[#525252]">helpdesk@sabanaoutdoor.id</div>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 p-3 glass-amber-tint rounded-[10px] text-[#a16207] text-xs">
          <Clock className="w-4 h-4 stroke-[1.5] text-[#a16207] shrink-0" />
          <span>Jam layanan: <strong>08.00 – 22.00 WIB</strong> setiap hari</span>
        </div>

        <div className="mt-5 pt-4 border-t border-[#e5e5e0] flex justify-end">
          <button
            onClick={onClose}
            className="min-h-[38px] px-4 py-2 bg-[#185c47] hover:bg-[#134938] text-white rounded-[8px] text-xs font-medium transition-colors cursor-pointer"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
};
