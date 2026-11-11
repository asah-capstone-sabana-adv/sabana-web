import React from 'react';
import type { LucideIcon } from 'lucide-react';

interface FeatureItemProps {
  icon: LucideIcon;
  title: string;
  description: string;
  badge?: string;
}

export const FeatureItem: React.FC<FeatureItemProps> = ({
  icon: Icon,
  title,
  description,
  badge,
}) => {
  return (
    <div className="flex items-start gap-4 group">
      {/* Icon Container with soft emerald styling matching the reference */}
      <div className="flex-shrink-0 w-11 h-11 rounded-xl bg-emerald-100/90 text-emerald-800 flex items-center justify-center border border-emerald-200/80 shadow-xs transition-transform duration-300 group-hover:scale-105 group-hover:bg-emerald-200/80">
        <Icon className="w-5 h-5 text-emerald-700" />
      </div>

      <div className="flex flex-col pt-0.5">
        <div className="flex items-center gap-2">
          <h3 className="text-base font-bold text-slate-800 leading-snug">
            {title}
          </h3>
          {badge && (
            <span className="text-[10px] font-semibold uppercase tracking-wider text-emerald-700 bg-emerald-100/80 border border-emerald-200 px-1.5 py-0.5 rounded">
              {badge}
            </span>
          )}
        </div>
        <p className="text-xs sm:text-sm text-slate-600 leading-relaxed mt-0.5">
          {description}
        </p>
      </div>
    </div>
  );
};
