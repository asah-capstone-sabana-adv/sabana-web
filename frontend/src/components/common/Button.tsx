import React from 'react';
import { Loader2 } from 'lucide-react';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'danger' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  isLoading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

export const Button: React.FC<ButtonProps> = ({
  children,
  variant = 'primary',
  size = 'md',
  isLoading = false,
  leftIcon,
  rightIcon,
  disabled,
  className = '',
  ...props
}) => {
  // Mobile touch target minimal 44px
  const sizeClasses = {
    sm: 'min-h-[40px] px-3.5 py-1.5 text-xs',
    md: 'min-h-[44px] px-5 py-2.5 text-sm',
    lg: 'min-h-[48px] px-6 py-3 text-base',
  };

  const variantClasses = {
    primary:
      'bg-[#185c47] hover:bg-[#134938] text-white border border-white/20 shadow-[0_6px_18px_rgba(24,92,71,0.3)] active:scale-[0.98]',
    secondary:
      'bg-[#e9f2ed] hover:bg-[#d8e8de] text-[#185c47] border border-[#185c47]/20 active:scale-[0.98]',
    outline:
      'bg-white hover:bg-[#f8fafc] text-[#27272a] border border-[#e9ebed] shadow-xs active:scale-[0.98]',
    danger:
      'bg-[#b44646] hover:bg-[#993b3b] text-white border border-white/20 shadow-[0_6px_18px_rgba(180,70,70,0.3)] active:scale-[0.98]',
    ghost:
      'bg-transparent hover:bg-black/5 text-[#525866] active:scale-[0.98]',
  };

  return (
    <button
      disabled={disabled || isLoading}
      className={`font-medium rounded-full inline-flex items-center justify-center gap-2 transition-all duration-150 cursor-pointer select-none disabled:opacity-60 disabled:cursor-not-allowed disabled:active:scale-100 ${sizeClasses[size]} ${variantClasses[variant]} ${className}`}
      {...props}
    >
      {isLoading ? (
        <>
          <Loader2 className="w-4 h-4 animate-spin shrink-0" />
          <span>Memproses...</span>
        </>
      ) : (
        <>
          {leftIcon && <span className="shrink-0">{leftIcon}</span>}
          <span>{children}</span>
          {rightIcon && <span className="shrink-0">{rightIcon}</span>}
        </>
      )}
    </button>
  );
};
