import React from 'react';

interface SabanaLogoProps {
  variant?: 'default' | 'compact' | 'light';
  layout?: 'horizontal' | 'stacked';
  showSubtitle?: boolean;
  className?: string;
  title?: React.ReactNode;
}

export const SabanaLogo: React.FC<SabanaLogoProps> = ({
  variant = 'default',
  layout = 'horizontal',
  showSubtitle = true,
  className = '',
  title,
}) => {
  const isLight = variant === 'light';
  const isStacked = layout === 'stacked';

  return (
    <div
      className={
        isStacked
          ? `flex flex-col items-center text-center gap-2.5 ${className}`
          : `flex items-center gap-2.5 ${className}`
      }
    >
      <img
        src="/sabana.svg"
        alt=""
        aria-hidden="true"
        className={`${isStacked ? 'w-11 h-11 rounded-[10px]' : 'w-9 h-9 rounded-[8px]'} shrink-0`}
      />

      <div className={`flex flex-col leading-tight ${isStacked ? 'items-center' : ''}`}>
        <span
          className={`${
            isStacked ? 'text-[20px]' : 'text-[18px]'
          } font-semibold tracking-[-0.02em] ${isLight ? 'text-white' : 'text-[#171717]'}`}
        >
          {title ?? (
            <>
              Sabana <span className="text-[#185c47]">Adventure</span>
            </>
          )}
        </span>
        {showSubtitle && (
          <span className={`text-[11px] font-medium mt-0.5 ${isLight ? 'text-white/75' : 'text-[#737373]'}`}>
            Operasional Jombor
          </span>
        )}
      </div>
    </div>
  );
};
