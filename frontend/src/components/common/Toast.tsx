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
    success: 'bg-[#185c47] text-white border-white/20 shadow-[0_12px_28px_rgba(24,92,71,0.28)]',
    error: 'bg-[#b44646] text-white border-white/20 shadow-[0_12px_28px_rgba(180,70,70,0.28)]',
    info: 'bg-[#27272a] text-white border-white/20 shadow-[0_12px_28px_rgba(0,0,0,0.28)]',
  };

  const icons = {
    success: <CheckCircle2 className="w-4 h-4 text-[#e9f2ed] shrink-0" />,
    error: <AlertCircle className="w-4 h-4 text-[#fed7d7] shrink-0" />,
    info: <Info className="w-4 h-4 text-[#e9ebed] shrink-0" />,
  };

  return (
    <div className="fixed top-5 left-1/2 -translate-x-1/2 z-50 w-max max-w-[calc(100vw-2rem)] animate-in fade-in slide-in-from-top-3 duration-200">
      <div
        className={`flex items-center gap-2.5 px-4 py-3 rounded-full text-xs font-medium border backdrop-blur-xl ${bgStyles[type]}`}
      >
        {icons[type]}
        <span className="leading-tight">{message}</span>
        <button
          onClick={onClose}
          className="ml-1 p-0.5 rounded-full hover:bg-white/20 transition-colors cursor-pointer"
          aria-label="Tutup notifikasi"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};
