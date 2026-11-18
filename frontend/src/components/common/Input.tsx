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
            className="block text-[13px] font-medium text-[#171717]"
          >
            {label}
            {props.required && <span className="text-[#b91c1c] ml-1">*</span>}
          </label>
        )}
        <div className="relative flex items-center">
          {leftIcon && (
            <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#737373]">
              {leftIcon}
            </div>
          )}
          <input
            id={inputId}
            ref={ref}
            className={`w-full min-h-[42px] text-[14px] px-3.5 py-2 rounded-[8px] bg-white border border-[#e5e5e0] text-[#171717] placeholder:text-[#737373] transition-[border-color,background-color] duration-150 focus:outline-none focus:border-[#185c47] disabled:bg-[#f6f6f3] disabled:cursor-not-allowed ${
              leftIcon ? 'pl-10' : ''
            } ${rightIcon ? 'pr-11' : ''} ${
              error ? 'border-[#b91c1c] bg-[#fef2f2]/60 focus:border-[#b91c1c]' : ''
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
          <p className="text-xs text-[#b91c1c] font-medium mt-1 pl-0.5">{error}</p>
        )}
        {helperText && !error && (
          <p className="text-xs text-[#525252] mt-1 pl-0.5">{helperText}</p>
        )}
      </div>
    );
  }
);

Input.displayName = 'Input';
