import React from 'react';

interface SabanaLogoProps {
  variant?: 'default' | 'compact' | 'light';
  showSubtitle?: boolean;
  className?: string;
  title?: React.ReactNode;
}

export const SabanaLogo: React.FC<SabanaLogoProps> = ({
  variant = 'default',
  showSubtitle = true,
  className = '',
  title,
}) => {
  const isLight = variant === 'light';

  return (
    <div className={`flex items-center gap-2.5 ${className}`}>
      <img
        src="/sabana.svg"
        alt=""
        aria-hidden="true"
        className="w-9 h-9 rounded-[8px] shrink-0"
      />

      <div className="flex flex-col leading-tight">
        <span className={`text-[18px] font-bold tracking-[-0.5px] ${isLight ? 'text-white' : 'text-[#27272a]'}`}>
          {title ?? (
            <>
              sabana<span className="text-[#185c47]">.</span>
            </>
          )}
        </span>
        {showSubtitle && (
          <span className={`text-[10px] tracking-[1.4px] uppercase font-medium ${isLight ? 'text-white/75' : 'text-[#8a9099]'}`}>
            Sabana Adventure
          </span>
        )}
      </div>
    </div>
  );
};
