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
    <div className="flex items-start gap-3.5">
      <div className="flex-shrink-0 w-10 h-10 rounded-[8px] bg-[#e9f2ed] text-[#185c47] flex items-center justify-center border border-[#cde0d6]">
        <Icon className="w-4 h-4 text-[#185c47]" />
      </div>

      <div className="flex flex-col pt-0.5">
        <div className="flex items-center gap-2">
          <h3 className="text-[14px] font-semibold text-[#27272a] leading-snug">
            {title}
          </h3>
          {badge && (
            <span className="text-[10px] font-semibold uppercase tracking-[1px] text-[#185c47] bg-[#e9f2ed] border border-[#cde0d6] px-1.5 py-0.5 rounded-[5px]">
              {badge}
            </span>
          )}
        </div>
        <p className="text-xs text-[#8a9099] leading-relaxed mt-0.5">
          {description}
        </p>
      </div>
    </div>
  );
};
