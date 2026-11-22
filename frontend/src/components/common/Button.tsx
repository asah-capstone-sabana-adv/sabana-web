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
      'bg-[var(--sabana-primary)] hover:bg-[var(--sabana-primary-hover)] text-[var(--sabana-on-primary)] border border-transparent active:scale-[0.99]',
    secondary:
      'bg-[var(--sabana-primary-light)] hover:bg-[var(--sabana-surface-accent)] text-[#1E3A2E] dark:text-[#C7CBB8] border border-[var(--sabana-border)] active:scale-[0.99]',
    outline:
      'bg-[var(--sabana-surface)] hover:bg-[var(--sabana-surface-muted)] text-[var(--sabana-ink)] border border-[var(--sabana-border)] active:scale-[0.99]',
    danger:
      'bg-[#b91c1c] hover:bg-[#991b1b] text-white border border-transparent active:scale-[0.99]',
    ghost:
      'bg-transparent hover:bg-[var(--sabana-surface-muted)] text-[var(--sabana-ink-secondary)] active:scale-[0.99]',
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
