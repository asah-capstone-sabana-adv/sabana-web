import React, { useState } from 'react';
import {
  MoreVertical,
  Edit2,
  Wrench,
  CheckCircle,
} from 'lucide-react';
import type { OutdoorEquipment } from '../../utils/inventoryLogic';
import { formatRupiah } from '../../utils/rentalAuth';

interface EquipmentCardProps {
  item: OutdoorEquipment;
  isSelected: boolean;
  onSelect: (item: OutdoorEquipment) => void;
  onQuickAction?: (action: string, item: OutdoorEquipment) => void;
}

export const EquipmentCard: React.FC<EquipmentCardProps> = ({
  item,
  isSelected,
  onSelect,
  onQuickAction,
}) => {
  const [menuOpen, setMenuOpen] = useState(false);

  const renderItemGraphic = () => {
    return (
      <div className="relative w-full aspect-4/3 rounded-[14px] bg-[#f4f4f0]/60 border border-white/80 overflow-hidden group">
        {item.imageUrl ? (
          <img
            src={item.imageUrl}
            alt={item.name}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
            loading="lazy"
            onError={(e) => {
              (e.target as HTMLImageElement).src = '/assets/products/tenda_catalog.jpg';
            }}
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center text-[#a0a5ac]">
            <span className="text-xs font-semibold">{item.name}</span>
          </div>
        )}
      </div>
    );
  };

  const getBadgeStyle = (badge?: string) => {
    switch (badge) {
      case 'Diskon':
        return 'bg-[#faf6eb]/85 text-[#b48a38] border-[#eadcb7]/80';
      case 'Populer':
        return 'bg-[#e9f2ed]/85 text-[#185c47] border-[#cde0d6]/80';
      case 'Favorit':
        return 'bg-white/75 text-[#27272a] border-white/85';
      default:
        return 'bg-white/70 text-[#8a9099] border-white/80';
    }
  };

  return (
    <div
      onClick={() => onSelect(item)}
      className={`relative glass-card rounded-[18px] p-3.5 transition-all cursor-pointer flex flex-col justify-between ${
        isSelected
          ? 'ring-2 ring-[#185c47] border-[#185c47]/50 bg-white/85'
          : 'hover:bg-white/80 hover:border-[#185c47]/20'
      }`}
    >
      {/* Top Header Row of the Card */}
      <div className="flex items-center justify-between mb-2.5 z-10">
        {item.badge ? (
          <span
            className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${getBadgeStyle(
              item.badge
            )}`}
          >
            {item.badge}
          </span>
        ) : (
          <span className="text-[11px] font-medium text-[#8a9099]">{item.brand}</span>
        )}

        {/* Three Dots Menu Button */}
        <div className="relative">
          <button
            onClick={(e) => {
              e.stopPropagation();
              setMenuOpen(!menuOpen);
            }}
            title="Opsi Cepat"
            aria-label={`Opsi Cepat ${item.name}`}
            className="p-1 rounded-full text-[#a0a5ac] hover:text-[#27272a] hover:bg-white/75 transition-colors cursor-pointer"
          >
            <MoreVertical className="w-4 h-4" />
          </button>

          {menuOpen && (
            <div
              onClick={(e) => e.stopPropagation()}
              className="absolute right-0 top-7 w-44 glass-modal rounded-[14px] py-1.5 z-30 text-xs text-[#27272a] space-y-0.5"
            >
              <button
                onClick={() => {
                  setMenuOpen(false);
                  onQuickAction?.('edit', item);
                }}
                className="w-full px-3 py-1.5 text-left hover:bg-white/70 flex items-center gap-2 cursor-pointer"
              >
                <Edit2 className="w-3.5 h-3.5 text-[#8a9099]" />
                <span>Edit Spesifikasi</span>
              </button>
              <button
                onClick={() => {
                  setMenuOpen(false);
                  onQuickAction?.('maintenance', item);
                }}
                className="w-full px-3 py-1.5 text-left hover:bg-white/70 flex items-center gap-2 text-[#b48a38] cursor-pointer"
              >
                <Wrench className="w-3.5 h-3.5" />
                <span>Tandai Perawatan</span>
              </button>
              <button
                onClick={() => {
                  setMenuOpen(false);
                  onQuickAction?.('toggle-active', item);
                }}
                className="w-full px-3 py-1.5 text-left hover:bg-white/70 flex items-center gap-2 text-[#525866] cursor-pointer"
              >
                <CheckCircle className="w-3.5 h-3.5" />
                <span>Status Aset Aktif</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Graphic Product Container */}
      <div className="mb-3">{renderItemGraphic()}</div>

      {/* Product Details Section */}
      <div className="pt-1">
        <h3 className="text-[14px] font-semibold text-[#27272a] line-clamp-1 leading-snug">
          {item.name}
        </h3>

        <div className="flex items-center justify-between mt-2 pt-2 border-t border-[#185c47]/10">
          <div className="text-xs font-bold text-[#27272a] tabular-nums">
            {formatRupiah(item.rentalPricePerDay)}
            <span className="text-[11px] font-normal text-[#8a9099]">/hari</span>
          </div>

          <div className="text-right tabular-nums">
            {item.stockReady > 3 ? (
              <span className="text-[11px] font-semibold text-[#3d8967]">
                Ready ({item.stockReady})
              </span>
            ) : item.stockReady > 0 ? (
              <span className="text-[11px] font-semibold text-[#b48a38]">
                Terbatas ({item.stockReady})
              </span>
            ) : (
              <span className="text-[11px] font-semibold text-[#b44646]">
                Habis (0)
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
