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

  const surfaceClass = isMountainGlass
    ? isDark
      ? 'bg-[#0F2426]/85 border-white/14 text-[#EEF6F5]'
      : 'bg-[#FFFFFF]/80 border-white/70 text-[#0D2423]'
    : isDark
      ? 'bg-[#1D211D] border-white/12 text-[#F4F2EE]'
      : 'bg-[#FFFFFF] border-black/8 text-[#141414] shadow-[0_6px_18px_rgba(20,20,20,0.05)]';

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
    <div className={`mt-2.5 rounded-[18px] border overflow-hidden ${surfaceClass}`}>
      <div className={`px-3.5 py-2.5 border-b flex items-center justify-between gap-2 ${dividerClass}`}>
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
                className="px-3.5 py-2.5 flex flex-col gap-0.5"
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
        <div className={`px-3.5 py-3 text-[11.5px] ${mutedClass}`}>
          Tidak ada baris rincian untuk ditampilkan.
        </div>
      )}

      {card.truncated && onNavigateTarget && (
        <button
          type="button"
          onClick={() => onNavigateTarget(meta.target)}
          className={`w-full px-3.5 py-2.5 border-t flex items-center justify-between text-[11.5px] font-semibold transition-colors cursor-pointer ${dividerClass} ${
            isMountainGlass
              ? isDark
                ? 'hover:bg-white/8 text-[#9FE6D8]'
                : 'hover:bg-white/50 text-[#0D2B2A]'
              : isDark
                ? 'hover:bg-white/6 text-[#F4F2EE]'
                : 'hover:bg-[#FAF8F5] text-[#141414]'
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
