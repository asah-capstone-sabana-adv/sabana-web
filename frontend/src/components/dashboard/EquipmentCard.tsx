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

  const totalUnits = Math.max(1, item.totalStock);
  const readyPct = Math.round((item.stockReady / totalUnits) * 100);
  const inUseCount = (item.stockPrepared || 0) + item.stockInUse;
  const inUsePct = Math.round((inUseCount / totalUnits) * 100);
  const maintenanceCount =
    item.stockDirty +
    (item.stockWashing || 0) +
    item.stockDamaged +
    (item.stockRepairing || 0);
  const maintenancePct = Math.max(0, 100 - readyPct - inUsePct);

  const renderItemGraphic = () => {
    return (
      <div className="relative w-full aspect-4/3 rounded-[8px] bg-[var(--sabana-surface-muted)] border border-[var(--sabana-border)] overflow-hidden group">
        {item.imageUrl ? (
          <img
            src={item.imageUrl}
            alt={item.name}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
            loading="lazy"
            onError={(e) => {
              (e.target as HTMLImageElement).src = '/assets/products/tenda_catalog.jpg';
            }}
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center text-[var(--sabana-muted)]">
            <span className="text-xs font-medium">{item.name}</span>
          </div>
        )}
      </div>
    );
  };

  const getBadgeStyle = (badge?: string) => {
    switch (badge) {
      case 'Diskon':
        return 'glass-amber-tint text-[var(--sabana-amber)]';
      case 'Populer':
        return 'glass-emerald-tint text-[var(--sabana-growth)]';
      case 'Favorit':
        return 'bg-[var(--sabana-surface-muted)] text-[var(--sabana-ink)] border-[var(--sabana-border)]';
      default:
        return 'bg-[var(--sabana-surface-muted)] text-[var(--sabana-ink-secondary)] border-[var(--sabana-border)]';
    }
  };

  return (
    <div
      onClick={() => onSelect(item)}
      className={`relative glass-card rounded-[12px] p-3.5 transition-colors cursor-pointer flex flex-col justify-between ${
        isSelected
          ? 'ring-2 ring-[var(--sabana-primary-hover)] border-[var(--sabana-primary-hover)]/60 bg-[var(--sabana-surface-elevated)]'
          : 'hover:border-[var(--sabana-border-strong)]'
      }`}
    >
      {/* Top Header Row of the Card */}
      <div className="flex items-center justify-between mb-2.5 z-10">
        <div className="flex items-center gap-1.5 min-w-0">
          <span className="text-[11px] font-medium text-[var(--sabana-muted)] truncate">{item.brand}</span>
          {item.badge && (
            <span
              className={`text-[10px] font-medium px-2 py-0.5 rounded-[5px] border shrink-0 ${getBadgeStyle(
                item.badge
              )}`}
            >
              {item.badge}
            </span>
          )}
        </div>

        {/* Three Dots Menu Button */}
        <div className="relative">
          <button
            onClick={(e) => {
              e.stopPropagation();
              setMenuOpen(!menuOpen);
            }}
            title="Opsi Cepat"
            aria-label={`Opsi Cepat ${item.name}`}
            className="p-1 rounded-[6px] text-[var(--sabana-muted)] hover:text-[var(--sabana-ink)] hover:bg-[var(--sabana-surface-muted)] transition-colors cursor-pointer"
          >
            <MoreVertical className="w-4 h-4 stroke-[1.5]" />
          </button>

          {menuOpen && (
            <div
              onClick={(e) => e.stopPropagation()}
              className="absolute right-0 top-7 w-44 glass-modal rounded-[10px] py-1 z-30 text-xs text-[var(--sabana-ink)] space-y-0.5"
            >
              <button
                onClick={() => {
                  setMenuOpen(false);
                  onQuickAction?.('edit', item);
                }}
                className="w-full px-3 py-1.5 text-left hover:bg-[var(--sabana-surface-muted)] flex items-center gap-2 cursor-pointer transition-colors"
              >
                <Edit2 className="w-3.5 h-3.5 stroke-[1.5] text-[var(--sabana-muted)]" />
                <span>Edit spesifikasi</span>
              </button>
              <button
                onClick={() => {
                  setMenuOpen(false);
                  onQuickAction?.('maintenance', item);
                }}
                className="w-full px-3 py-1.5 text-left hover:bg-[var(--sabana-surface-muted)] flex items-center gap-2 text-[var(--sabana-amber)] cursor-pointer transition-colors"
              >
                <Wrench className="w-3.5 h-3.5 stroke-[1.5]" />
                <span>Tandai perawatan</span>
              </button>
              <button
                onClick={() => {
                  setMenuOpen(false);
                  onQuickAction?.('toggle-active', item);
                }}
                className="w-full px-3 py-1.5 text-left hover:bg-[var(--sabana-surface-muted)] flex items-center gap-2 text-[var(--sabana-ink-secondary)] cursor-pointer transition-colors"
              >
                <CheckCircle className="w-3.5 h-3.5 stroke-[1.5]" />
                <span>Status aset aktif</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Graphic Product Container */}
      <div className="mb-3">{renderItemGraphic()}</div>

      {/* Product Details Section */}
      <div className="space-y-2">
        <h3 className="text-[14px] font-semibold text-[var(--sabana-ink)] line-clamp-1 leading-snug">
          {item.name}
        </h3>

        {/* Stacked Condition Bar (Visual Moment) */}
        <div
          className="h-1.5 w-full rounded-full bg-[var(--sabana-surface-muted)] overflow-hidden flex"
          title={`Ready: ${item.stockReady} · Disewa: ${inUseCount} · Perawatan: ${maintenanceCount}`}
        >
          {item.stockReady > 0 && (
            <div className="bg-[var(--sabana-growth)] h-full" style={{ width: `${readyPct}%` }} />
          )}
          {inUseCount > 0 && (
            <div className="bg-[var(--sabana-amber)] h-full" style={{ width: `${inUsePct}%` }} />
          )}
          {maintenanceCount > 0 && (
            <div className="bg-[var(--sabana-crimson)] h-full" style={{ width: `${maintenancePct}%` }} />
          )}
        </div>

        <div className="flex items-center justify-between pt-1.5 border-t border-[var(--sabana-border)]">
          <div className="text-xs font-semibold text-[var(--sabana-ink)] tabular-nums">
            {formatRupiah(item.rentalPricePerDay)}
            <span className="text-[11px] font-normal text-[var(--sabana-muted)]">/hari</span>
          </div>

          <div className="text-right tabular-nums">
            {item.stockReady > 3 ? (
              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--sabana-growth)]">
                <span className="w-1.5 h-1.5 rounded-full bg-[var(--sabana-growth)]" />
                Ready ({item.stockReady})
              </span>
            ) : item.stockReady > 0 ? (
              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--sabana-amber)]">
                <span className="w-1.5 h-1.5 rounded-full bg-[var(--sabana-amber)]" />
                Terbatas ({item.stockReady})
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--sabana-crimson)]">
                <span className="w-1.5 h-1.5 rounded-full bg-[var(--sabana-crimson)]" />
                Habis (0)
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
