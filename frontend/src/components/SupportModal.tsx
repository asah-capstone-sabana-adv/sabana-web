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
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-sm"
    >
      <div className="glass-modal rounded-[16px] max-w-md w-full p-6 relative text-[var(--sabana-ink)]">
        <button
          onClick={onClose}
          aria-label="Tutup dialog bantuan"
          className="absolute top-4 right-4 p-2 text-[var(--sabana-muted)] hover:text-[var(--sabana-ink)] rounded-[8px] hover:bg-[var(--sabana-surface-muted)] transition-colors cursor-pointer"
        >
          <X className="w-4 h-4 stroke-[1.5]" />
        </button>

        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-[10px] glass-emerald-tint text-[#1E3A2E] dark:text-[#C7CBB8] flex items-center justify-center">
            <HelpCircle className="w-5 h-5 stroke-[1.5]" />
          </div>
          <div>
            <h2 id="support-modal-title" className="font-display text-lg font-semibold text-[var(--sabana-ink)]">
              Pusat Bantuan Operasional
            </h2>
            <p className="text-xs text-[var(--sabana-muted)]">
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
            className="flex items-center justify-between p-3.5 rounded-[12px] glass-emerald-tint hover:bg-[var(--sabana-surface-accent)] text-[var(--sabana-ink)] transition-colors group"
          >
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-[8px] bg-[var(--sabana-primary)] text-[var(--sabana-on-primary)] flex items-center justify-center">
                <MessageCircle className="w-4 h-4 stroke-[1.5]" />
              </div>
              <div>
                <div className="text-sm font-semibold text-[var(--sabana-ink)]">WhatsApp Helpdesk</div>
                <div className="text-xs text-[#1E3A2E] dark:text-[#C7CBB8] font-mono font-medium tabular-nums">+62 812-3456-7890</div>
              </div>
            </div>
            <span className="text-xs font-medium text-[#1E3A2E] dark:text-[#C7CBB8] group-hover:translate-x-0.5 transition-transform">
              Hubungi &rarr;
            </span>
          </a>

          {/* Hotline Phone */}
          <div className="flex items-center gap-3 p-3.5 rounded-[12px] glass-card">
            <div className="w-9 h-9 rounded-[8px] bg-[var(--sabana-surface-muted)] border border-[var(--sabana-border)] text-[var(--sabana-ink-secondary)] flex items-center justify-center">
              <Phone className="w-4 h-4 stroke-[1.5]" />
            </div>
            <div>
              <div className="text-sm font-semibold text-[var(--sabana-ink)]">Hotline Operasional</div>
              <div className="text-xs text-[var(--sabana-ink-secondary)] font-mono tabular-nums">(021) 8872-9102</div>
            </div>
          </div>

          {/* Email Support */}
          <div className="flex items-center gap-3 p-3.5 rounded-[12px] glass-card">
            <div className="w-9 h-9 rounded-[8px] bg-[var(--sabana-surface-muted)] border border-[var(--sabana-border)] text-[var(--sabana-ink-secondary)] flex items-center justify-center">
              <Mail className="w-4 h-4 stroke-[1.5]" />
            </div>
            <div>
              <div className="text-sm font-semibold text-[var(--sabana-ink)]">Email Teknis</div>
              <div className="text-xs text-[var(--sabana-ink-secondary)]">helpdesk@sabanaoutdoor.id</div>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 p-3 glass-amber-tint rounded-[10px] text-[var(--sabana-amber)] text-xs">
          <Clock className="w-4 h-4 stroke-[1.5] shrink-0" />
          <span>Jam layanan: <strong>08.00 – 22.00 WIB</strong> setiap hari</span>
        </div>

        <div className="mt-5 pt-4 border-t border-[var(--sabana-border)] flex justify-end">
          <button
            onClick={onClose}
            className="min-h-[38px] px-4 py-2 bg-[var(--sabana-primary)] hover:bg-[var(--sabana-primary-hover)] text-[var(--sabana-on-primary)] rounded-[8px] text-xs font-medium transition-colors cursor-pointer"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
};
