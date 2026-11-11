import React from 'react';
import { Tent, Mountain } from 'lucide-react';

interface SabanaLogoProps {
  variant?: 'default' | 'compact' | 'light';
  showSubtitle?: boolean;
  className?: string;
}

export const SabanaLogo: React.FC<SabanaLogoProps> = ({
  variant = 'default',
  showSubtitle = true,
  className = '',
}) => {
  const isLight = variant === 'light';

  return (
    <div className={`flex items-center gap-3 ${className}`}>
      {/* Brand Icon: Modern geometric outdoor motif (Mountain + Tent) */}
      <div className="relative flex items-center justify-center w-11 h-11 rounded-xl bg-gradient-to-br from-emerald-600 to-teal-800 text-white shadow-md shadow-emerald-900/10 border border-emerald-500/20 group">
        <Mountain className="w-5 h-5 text-emerald-200" />
        <div className="absolute -bottom-1 -right-1 w-5 h-5 rounded-md bg-emerald-500 text-emerald-950 flex items-center justify-center shadow-sm">
          <Tent className="w-3 h-3 text-white" />
        </div>
      </div>

      <div className="flex flex-col">
        <div className="flex items-center gap-1.5">
          <span className={`text-xl font-extrabold tracking-tight ${isLight ? 'text-white' : 'text-slate-900'}`}>
            Sabana
          </span>
          <span className="text-xl font-extrabold tracking-tight text-emerald-600">
            Adventure
          </span>
        </div>

        {showSubtitle && (
          <span className={`text-[10px] font-bold tracking-widest uppercase ${isLight ? 'text-emerald-200' : 'text-slate-400'}`}>
            Indonesia Rental Management
          </span>
        )}
      </div>
    </div>
  );
};
