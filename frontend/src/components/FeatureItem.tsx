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
      <div className="shrink-0 w-9 h-9 rounded-[8px] bg-[#edf4f0] border border-[#185c47]/15 text-[#185c47] flex items-center justify-center">
        <Icon className="w-4 h-4 stroke-[1.5] text-[#185c47]" />
      </div>

      <div className="flex flex-col">
        <div className="flex items-center gap-2">
          <h3 className="text-[14px] font-semibold text-[#171717] leading-snug">
            {title}
          </h3>
          {badge && (
            <span className="text-[11px] font-medium text-[#185c47] bg-[#edf4f0] border border-[#185c47]/15 px-2 py-0.5 rounded-[6px]">
              {badge}
            </span>
          )}
        </div>
        <p className="text-xs text-[#525252] leading-relaxed mt-0.5">
          {description}
        </p>
      </div>
    </div>
  );
};
