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
  const sizeClasses = {
    sm: 'min-h-[36px] px-3 py-1.5 text-xs',
    md: 'min-h-[42px] px-4 py-2 text-sm',
    lg: 'min-h-[46px] px-5 py-2.5 text-base',
  };

  const variantClasses = {
    primary:
      'bg-[#185c47] hover:bg-[#134938] text-white border border-[#134938] active:scale-[0.99]',
    secondary:
      'bg-[#edf4f0] hover:bg-[#dfebe4] text-[#185c47] border border-[#185c47]/20 active:scale-[0.99]',
    outline:
      'bg-white hover:bg-[#f6f6f3] text-[#171717] border border-[#e5e5e0] active:scale-[0.99]',
    danger:
      'bg-[#b91c1c] hover:bg-[#991b1b] text-white border border-[#991b1b] active:scale-[0.99]',
    ghost:
      'bg-transparent hover:bg-black/5 text-[#525252] active:scale-[0.99]',
  };

  return (
    <button
      disabled={disabled || isLoading}
      className={`font-medium rounded-[8px] inline-flex items-center justify-center gap-2 transition-[background-color,border-color,color,transform] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] cursor-pointer select-none focus:outline-none disabled:opacity-60 disabled:cursor-not-allowed disabled:active:scale-100 ${sizeClasses[size]} ${variantClasses[variant]} ${className}`}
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
