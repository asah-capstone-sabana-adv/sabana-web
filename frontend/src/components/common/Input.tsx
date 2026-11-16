import React from 'react';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  helperText?: string;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, helperText, leftIcon, rightIcon, className = '', id, ...props }, ref) => {
    const inputId = id || (label ? label.toLowerCase().replace(/\s+/g, '-') : undefined);

    return (
      <div className="w-full space-y-1.5">
        {label && (
          <label
            htmlFor={inputId}
            className="block text-[13px] font-medium text-[#27272a]"
          >
            {label}
            {props.required && <span className="text-[#b44646] ml-1">*</span>}
          </label>
        )}
        <div className="relative flex items-center">
          {leftIcon && (
            <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#525866]">
              {leftIcon}
            </div>
          )}
          <input
            id={inputId}
            ref={ref}
            className={`w-full min-h-[44px] text-[14px] px-3.5 py-2.5 rounded-[10px] bg-white border border-[#e9ebed] text-[#27272a] placeholder:text-[#8a9099] transition-all focus:outline-none focus:border-[#185c47] focus:ring-2 focus:ring-[#185c47]/15 disabled:bg-[#f8fafc] disabled:cursor-not-allowed ${
              leftIcon ? 'pl-10' : ''
            } ${rightIcon ? 'pr-11' : ''} ${
              error ? 'border-[#b44646] bg-[#fdf2f2]/60 focus:border-[#b44646] focus:ring-[#b44646]/15' : ''
            } ${className}`}
            {...props}
          />
          {rightIcon && (
            <div className="absolute inset-y-0 right-0 pr-3 flex items-center">
              {rightIcon}
            </div>
          )}
        </div>
        {error && (
          <p className="text-xs text-[#b44646] font-medium mt-1 pl-0.5">{error}</p>
        )}
        {helperText && !error && (
          <p className="text-xs text-[#525866] mt-1 pl-0.5">{helperText}</p>
        )}
      </div>
    );
  }
);

Input.displayName = 'Input';
