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
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200"
    >
      <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-100 relative">
        <button
          onClick={onClose}
          aria-label="Tutup dialog bantuan"
          className="absolute top-4 right-4 p-2 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center">
            <HelpCircle className="w-5 h-5" />
          </div>
          <div>
            <h2 id="support-modal-title" className="text-lg font-bold text-slate-900">
              Pusat Bantuan & Support
            </h2>
            <p className="text-xs text-slate-500">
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
            className="flex items-center justify-between p-3.5 rounded-xl border border-emerald-200 bg-emerald-50/50 hover:bg-emerald-50 text-slate-800 transition-colors group"
          >
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-emerald-600 text-white flex items-center justify-center">
                <MessageCircle className="w-5 h-5" />
              </div>
              <div>
                <div className="text-sm font-semibold text-slate-900">WhatsApp Helpdesk</div>
                <div className="text-xs text-emerald-700 font-medium">+62 812-3456-7890</div>
              </div>
            </div>
            <span className="text-xs font-semibold text-emerald-700 group-hover:translate-x-0.5 transition-transform">
              Chat &rarr;
            </span>
          </a>

          {/* Hotline Phone */}
          <div className="flex items-center gap-3 p-3.5 rounded-xl border border-slate-200 bg-slate-50/60">
            <div className="w-9 h-9 rounded-lg bg-slate-200 text-slate-700 flex items-center justify-center">
              <Phone className="w-4 h-4" />
            </div>
            <div>
              <div className="text-sm font-semibold text-slate-900">Hotline Operasional</div>
              <div className="text-xs text-slate-600">(021) 8872-9102</div>
            </div>
          </div>

          {/* Email Support */}
          <div className="flex items-center gap-3 p-3.5 rounded-xl border border-slate-200 bg-slate-50/60">
            <div className="w-9 h-9 rounded-lg bg-slate-200 text-slate-700 flex items-center justify-center">
              <Mail className="w-4 h-4" />
            </div>
            <div>
              <div className="text-sm font-semibold text-slate-900">Email IT & Support</div>
              <div className="text-xs text-slate-600">helpdesk@sabanaoutdoor.id</div>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 p-3 bg-amber-50 rounded-xl text-amber-900 text-xs border border-amber-200/70">
          <Clock className="w-4 h-4 text-amber-700 shrink-0" />
          <span>Jam Layanan Support: <strong>08.00 - 22.00 WIB</strong> setiap hari (termasuk weekend).</span>
        </div>

        <div className="mt-5 pt-4 border-t border-slate-100 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-sm font-medium transition-colors"
          >
            Mengerti & Tutup
          </button>
        </div>
      </div>
    </div>
  );
};
