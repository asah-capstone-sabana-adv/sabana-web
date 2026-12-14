import React from 'react';
import { AlertTriangle, ArrowRight, Clock, Layers, Package, Calendar, Info, Sunrise, Wrench } from 'lucide-react';
import type { AssistantDataCard as AssistantDataCardData, AssistantFunction } from '../../types/assistant';

interface AssistantDataCardProps {
  card: AssistantDataCardData;
  isMountainGlass?: boolean;
  isDark?: boolean;
  onNavigateTarget?: (target: 'pesanan' | 'stok' | 'rekap') => void;
}

const FUNCTION_META: Record<
  AssistantFunction,
  { label: string; navLabel: string; target: 'pesanan' | 'stok' | 'rekap' }
> = {
  cari_stok: {
    label: 'Stok Alat',
    navLabel: 'Lihat semua di Stok',
    target: 'stok',
  },
  info_alat: {
    label: 'Info & Tarif Alat',
    navLabel: 'Buka katalog Stok',
    target: 'stok',
  },
  rekap_harian: {
    label: 'Rekap Harian',
    navLabel: 'Lihat Rekap Lengkap',
    target: 'rekap',
  },
  cari_pesanan: {
    label: 'Pesanan & Jaminan',
    navLabel: 'Lihat semua di Pesanan',
    target: 'pesanan',
  },
  daftar_anomali: {
    label: 'Anomali',
    navLabel: 'Lihat semua di Pesanan',
    target: 'pesanan',
  },
  briefing: {
    label: 'Briefing Pagi',
    navLabel: 'Lihat Rekap Lengkap',
    target: 'rekap',
  },
  kondisi_stok: {
    label: 'Kondisi Stok',
    navLabel: 'Lihat semua di Stok',
    target: 'stok',
  },
};

const FALLBACK_META: (typeof FUNCTION_META)[AssistantFunction] = {
  label: 'Data Asisten',
  navLabel: 'Lihat detail',
  target: 'pesanan',
};

function renderFunctionIcon(fn: AssistantFunction) {
  switch (fn) {
    case 'cari_stok':
      return <Layers className="w-3.5 h-3.5" />;
    case 'info_alat':
      return <Info className="w-3.5 h-3.5" />;
    case 'rekap_harian':
      return <Calendar className="w-3.5 h-3.5" />;
    case 'cari_pesanan':
      return <Package className="w-3.5 h-3.5" />;
    case 'daftar_anomali':
      return <AlertTriangle className="w-3.5 h-3.5" />;
    case 'briefing':
      return <Sunrise className="w-3.5 h-3.5" />;
    case 'kondisi_stok':
      return <Wrench className="w-3.5 h-3.5" />;
    default:
      return <Info className="w-3.5 h-3.5" />;
  }
}

function formatWibTime(isoString: string): string {
  try {
    return new Intl.DateTimeFormat('id-ID', {
      timeZone: 'Asia/Jakarta',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(new Date(isoString));
  } catch {
    return '--:--';
  }
}

export const AssistantDataCard: React.FC<AssistantDataCardProps> = ({
  card,
  isMountainGlass = true,
  isDark = false,
  onNavigateTarget,
}) => {
  const meta = FUNCTION_META[card.function] ?? FALLBACK_META;

  const mutedClass = isMountainGlass
    ? isDark
      ? 'text-[#9EC5C1]'
      : 'text-[#3F5D5B]'
    : isDark
      ? 'text-[#A0ACA2]'
      : 'text-[#57534E]';

  const dividerClass = isMountainGlass
    ? isDark
      ? 'border-white/10'
      : 'border-[#0D2B2A]/10'
    : isDark
      ? 'border-white/10'
      : 'border-black/8';

  return (
    <div className={`mt-3 border-t ${dividerClass}`}>
      <div className="pt-2.5 pb-1 flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-bold tracking-tight">
          <span className="text-[#E63C3A] dark:text-[#F95C4B]">
            {renderFunctionIcon(card.function)}
          </span>
          <span>{meta.label}</span>
        </span>
        <span className={`inline-flex items-center gap-1 text-[10.5px] font-medium tabular-nums ${mutedClass}`}>
          <Clock className="w-3 h-3" />
          <span>{formatWibTime(card.as_of)} WIB</span>
        </span>
      </div>

      {card.rows.length > 0 ? (
        <div className={`divide-y ${dividerClass}`}>
          {card.rows.map((row, idx) => {
            const valueColor =
              row.tone === 'danger'
                ? 'text-[#D92D20] dark:text-[#FCA5A5]'
                : row.tone === 'warning'
                  ? 'text-[#B47B15] dark:text-[#FCD34D]'
                  : row.tone === 'success'
                    ? 'text-[#2D6A4F] dark:text-[#6EE7B7]'
                    : mutedClass;

            return (
              <div
                key={`${row.label}-${idx}`}
                className="py-2 flex flex-col gap-0.5"
              >
                <span className="text-[12px] font-semibold leading-snug">
                  {row.label}
                </span>
                <span className={`text-[11.5px] leading-snug tabular-nums ${valueColor}`}>
                  {row.value}
                </span>
              </div>
            );
          })}
        </div>
      ) : (
        <div className={`py-2 text-[11.5px] ${mutedClass}`}>
          Tidak ada baris rincian untuk ditampilkan.
        </div>
      )}

      {card.truncated && onNavigateTarget && (
        <button
          type="button"
          onClick={() => onNavigateTarget(meta.target)}
          className={`w-full mt-1 pt-2 border-t flex items-center justify-between text-[11.5px] font-semibold transition-opacity cursor-pointer hover:opacity-70 ${dividerClass} ${
            isMountainGlass
              ? isDark
                ? 'text-[#9FE6D8]'
                : 'text-[#0D2B2A]'
              : isDark
                ? 'text-[#F4F2EE]'
                : 'text-[#141414]'
          }`}
        >
          <span>
            {meta.navLabel} (+{card.total_rows - card.rows.length} lainnya)
          </span>
          <ArrowRight className="w-3.5 h-3.5 text-[#E63C3A]" />
        </button>
      )}
    </div>
  );
};
