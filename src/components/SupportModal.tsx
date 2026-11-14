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
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#163827]/35 backdrop-blur-md"
    >
      <div className="glass-modal rounded-[24px] max-w-md w-full p-6 relative">
        <button
          onClick={onClose}
          aria-label="Tutup dialog bantuan"
          className="absolute top-4 right-4 p-2 text-[#8a9099] hover:text-[#27272a] rounded-full hover:bg-white/70 transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-full glass-emerald-tint text-[#185c47] flex items-center justify-center">
            <HelpCircle className="w-5 h-5" />
          </div>
          <div>
            <h2 id="support-modal-title" className="font-display text-lg font-semibold text-[#27272a]">
              Pusat Bantuan &amp; Support
            </h2>
            <p className="text-xs text-[#8a9099]">
              Tim support Sabana Adventure siap membantu operasional rental Anda.
            </p>
          </div>
        </div>

        <div className="space-y-3 my-5">
          {/* WhatsApp Direct */}
          <a
            href="https://wa.me/6281234567890"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-between p-3.5 rounded-[16px] glass-emerald-tint hover:bg-[#e9f2ed]/90 text-[#27272a] transition-colors group"
          >
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-full bg-[#185c47] text-white flex items-center justify-center">
                <MessageCircle className="w-4 h-4" />
              </div>
              <div>
                <div className="text-sm font-semibold text-[#27272a]">WhatsApp Helpdesk</div>
                <div className="text-xs text-[#185c47] font-medium tabular-nums">+62 812-3456-7890</div>
              </div>
            </div>
            <span className="text-xs font-semibold text-[#185c47] group-hover:translate-x-0.5 transition-transform">
              Chat &rarr;
            </span>
          </a>

          {/* Hotline Phone */}
          <div className="flex items-center gap-3 p-3.5 rounded-[16px] glass-card">
            <div className="w-9 h-9 rounded-full bg-white/80 border border-white text-[#525866] flex items-center justify-center">
              <Phone className="w-4 h-4" />
            </div>
            <div>
              <div className="text-sm font-semibold text-[#27272a]">Hotline Operasional</div>
              <div className="text-xs text-[#525866] tabular-nums">(021) 8872-9102</div>
            </div>
          </div>

          {/* Email Support */}
          <div className="flex items-center gap-3 p-3.5 rounded-[16px] glass-card">
            <div className="w-9 h-9 rounded-full bg-white/80 border border-white text-[#525866] flex items-center justify-center">
              <Mail className="w-4 h-4" />
            </div>
            <div>
              <div className="text-sm font-semibold text-[#27272a]">Email IT &amp; Support</div>
              <div className="text-xs text-[#525866]">helpdesk@sabanaoutdoor.id</div>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 p-3 glass-amber-tint rounded-[14px] text-[#7c5f22] text-xs">
          <Clock className="w-4 h-4 text-[#b48a38] shrink-0" />
          <span>Jam Layanan Support: <strong>08.00 - 22.00 WIB</strong> setiap hari (termasuk weekend).</span>
        </div>

        <div className="mt-5 pt-4 border-t border-white/70 flex justify-end">
          <button
            onClick={onClose}
            className="min-h-[40px] px-5 py-2 bg-[#185c47] hover:bg-[#134938] text-white rounded-full text-sm font-medium transition-colors cursor-pointer"
          >
            Mengerti &amp; Tutup
          </button>
        </div>
      </div>
    </div>
  );
};
