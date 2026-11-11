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

  // Render realistic outdoor equipment studio photography with matching 4:3 aspect ratio
  const renderItemGraphic = () => {
    return (
      <div className="relative w-full aspect-4/3 rounded-xl bg-[#f8f9fa] border border-slate-100/80 flex items-center justify-center overflow-hidden group shadow-2xs">
        {item.imageUrl ? (
          <img
            src={item.imageUrl}
            alt={item.name}
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
            loading="lazy"
            onError={(e) => {
              // Graceful fallback to catalog image
              (e.target as HTMLImageElement).src = '/assets/products/tenda_catalog.jpg';
            }}
          />
        ) : (
          <div className="flex flex-col items-center justify-center text-slate-300">
            <span className="text-xs font-semibold">{item.name}</span>
          </div>
        )}
      </div>
    );
  };

  const getBadgeStyle = (badge?: string) => {
    switch (badge) {
      case 'Diskon':
        return 'bg-amber-100/80 text-amber-900 border-amber-200';
      case 'Populer':
        return 'bg-emerald-100/80 text-emerald-900 border-emerald-200';
      case 'Favorit':
        return 'bg-indigo-100/80 text-indigo-900 border-indigo-200';
      default:
        return 'bg-slate-100 text-slate-700 border-slate-200';
    }
  };

  return (
    <div
      onClick={() => onSelect(item)}
      className={`relative bg-white rounded-2xl border p-4 shadow-2xs hover:shadow-md transition-all duration-200 cursor-pointer flex flex-col justify-between ${
        isSelected
          ? 'ring-2 ring-emerald-600 border-emerald-500 shadow-emerald-950/5'
          : 'border-slate-200/80 hover:border-slate-300'
      }`}
    >
      {/* Top Header Row of the Card */}
      <div className="flex items-center justify-between mb-2 z-10">
        {item.badge ? (
          <span
            className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-md border ${getBadgeStyle(
              item.badge
            )}`}
          >
            {item.badge}
          </span>
        ) : (
          <span className="text-[10px] font-medium text-slate-400">{item.brand}</span>
        )}

        {/* Three Dots Menu Button */}
        <div className="relative">
          <button
            onClick={(e) => {
              e.stopPropagation();
              setMenuOpen(!menuOpen);
            }}
            title="Opsi Cepat"
            className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
          >
            <MoreVertical className="w-4 h-4" />
          </button>

          {menuOpen && (
            <div
              onClick={(e) => e.stopPropagation()}
              className="absolute right-0 top-7 w-44 bg-white rounded-xl shadow-xl border border-slate-200 py-1.5 z-30 text-xs text-slate-700 space-y-0.5"
            >
              <button
                onClick={() => {
                  setMenuOpen(false);
                  onQuickAction?.('edit', item);
                }}
                className="w-full px-3 py-1.5 text-left hover:bg-slate-50 flex items-center gap-2"
              >
                <Edit2 className="w-3.5 h-3.5 text-slate-400" />
                <span>Edit Spesifikasi</span>
              </button>
              <button
                onClick={() => {
                  setMenuOpen(false);
                  onQuickAction?.('maintenance', item);
                }}
                className="w-full px-3 py-1.5 text-left hover:bg-slate-50 flex items-center gap-2 text-amber-700"
              >
                <Wrench className="w-3.5 h-3.5" />
                <span>Tandai Perawatan</span>
              </button>
              <button
                onClick={() => {
                  setMenuOpen(false);
                  onQuickAction?.('toggle-active', item);
                }}
                className="w-full px-3 py-1.5 text-left hover:bg-slate-50 flex items-center gap-2 text-slate-500"
              >
                <CheckCircle className="w-3.5 h-3.5" />
                <span>Status Aset Aktif</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Graphic Product Mockup Container */}
      <div className="mb-3">{renderItemGraphic()}</div>

      {/* Product Details Section */}
      <div className="pt-1">
        <h3 className="text-sm font-bold text-slate-900 line-clamp-1 leading-snug">
          {item.name}
        </h3>

        <div className="flex items-center justify-between mt-2 pt-1 border-t border-slate-100">
          <div className="text-xs font-extrabold text-slate-800">
            {formatRupiah(item.rentalPricePerDay)}
            <span className="text-[10px] font-normal text-slate-400">/hari</span>
          </div>

          <div className="text-right">
            {item.stockReady > 3 ? (
              <span className="text-[11px] font-bold text-emerald-700">
                In Stock ({item.stockReady})
              </span>
            ) : item.stockReady > 0 ? (
              <span className="text-[11px] font-bold text-amber-700">
                Low Stock ({item.stockReady})
              </span>
            ) : (
              <span className="text-[11px] font-bold text-rose-700">
                Habis Disewa (0)
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
