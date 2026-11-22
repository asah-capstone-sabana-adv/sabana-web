import React from 'react';

interface SabanaLogoProps {
  variant?: 'default' | 'compact' | 'light';
  layout?: 'horizontal' | 'stacked';
  showSubtitle?: boolean;
  className?: string;
  title?: React.ReactNode;
  subtitle?: React.ReactNode;
}

export const SabanaLogo: React.FC<SabanaLogoProps> = ({
  variant = 'default',
  layout = 'horizontal',
  showSubtitle = true,
  className = '',
  title,
  subtitle,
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
        src="/sabana-logo.svg"
        alt=""
        aria-hidden="true"
        className={`${isStacked ? 'w-11 h-11 rounded-[10px]' : 'w-9 h-9 rounded-[8px]'} shrink-0`}
      />

      <div className={`flex flex-col leading-tight min-w-0 ${isStacked ? 'items-center' : ''}`}>
        <span
          className={`${isStacked ? 'text-[18px]' : 'text-[15px] sm:text-[16px]'
            } leading-none truncate ${isLight ? 'text-white' : 'text-foreground'}`}
        >
          {title ?? (
            <span className="inline-flex items-baseline gap-1 sm:gap-1.5 uppercase truncate">
              <span className="font-sabana-brand font-normal">SABANA</span>
              <span
                className={`font-sabana-subtitle font-bold ${
                  isLight ? 'text-[#C7CBB8]' : 'text-[var(--sabana-growth)] dark:text-[#C7CBB8]'
                }`}
              >
                <span className="hidden xs:inline">ADVENTURE</span>
                <span className="xs:hidden">ADV</span>
              </span>
            </span>
          )}
        </span>
        {showSubtitle && (
          <span
            className={`text-[10px] sm:text-[11px] font-medium mt-0.5 truncate ${
              isLight ? 'text-white/75' : 'text-muted-foreground'
            }`}
          >
            {subtitle ?? 'Operasional Jombor'}
          </span>
        )}
      </div>
    </div>
  );
};
