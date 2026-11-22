import React, { useEffect } from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';

export type ToastType = 'success' | 'error' | 'info';

export interface ToastProps {
  message: string | null;
  type?: ToastType;
  onClose: () => void;
  duration?: number;
}

export const Toast: React.FC<ToastProps> = ({
  message,
  type = 'success',
  onClose,
  duration = 3500,
}) => {
  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => {
      onClose();
    }, duration);
    return () => clearTimeout(timer);
  }, [message, duration, onClose]);

  if (!message) return null;

  const bgStyles = {
    success: 'bg-[var(--sabana-primary)] text-[var(--sabana-on-primary)] border-[var(--sabana-primary-hover)]/40',
    error: 'bg-[#B91C1C] text-[#F5F6F2] border-[#E57373]/40',
    info: 'bg-[var(--sabana-surface-elevated)] text-[var(--sabana-ink)] border-[var(--sabana-border-strong)]',
  };

  const icons = {
    success: <CheckCircle2 className="w-4 h-4 text-[#C7CBB8] shrink-0" />,
    error: <AlertCircle className="w-4 h-4 text-[#fecaca] shrink-0" />,
    info: <Info className="w-4 h-4 text-[var(--sabana-ink-secondary)] shrink-0" />,
  };

  return (
    <div className="fixed top-5 left-1/2 -translate-x-1/2 z-50 w-max max-w-[calc(100vw-2rem)]">
      <div
        className={`flex items-center gap-2.5 px-4 py-2.5 rounded-[12px] text-xs font-medium border backdrop-blur-xl shadow-[0_12px_32px_rgba(0,0,0,0.32)] ${bgStyles[type]}`}
      >
        {icons[type]}
        <span className="leading-tight">{message}</span>
        <button
          onClick={onClose}
          className="ml-1 p-0.5 rounded-[6px] hover:bg-white/15 transition-colors cursor-pointer"
          aria-label="Tutup notifikasi"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};
