import React from 'react';

type SkeletonTab = 'beranda' | 'pesanan' | 'stok' | 'profil' | string;

interface MobilePageSkeletonProps {
  tab: SkeletonTab;
  isDark: boolean;
}

type Tone = 'surface' | 'color';

/**
 * Skeleton halaman mobile bergaya Mira x Sabana.
 * Bentuknya meniru tata letak asli tiap tab (hero gradient, tile aksi, kartu daftar)
 * agar tidak terjadi lompatan layout saat data selesai dimuat.
 */
export const MobilePageSkeleton: React.FC<MobilePageSkeletonProps> = ({ tab, isDark }) => {
  const surfaceTone = isDark ? 'mira-skeleton mira-skeleton-dark' : 'mira-skeleton';
  const colorTone = 'mira-skeleton mira-skeleton-on-color';

  // Fungsi render biasa (bukan komponen bersarang) agar tidak di-remount tiap render.
  const Bone = ({ className = '', tone = 'surface' }: { className?: string; tone?: Tone }) => (
    <span aria-hidden="true" className={`block ${tone === 'color' ? colorTone : surfaceTone} ${className}`} />
  );

  const card = isDark
    ? 'mira-ambient-card border border-white/10'
    : 'mira-ambient-card border border-black/[0.07] shadow-[0_4px_18px_rgba(20,20,20,0.04)]';
  const tile = isDark
    ? 'bg-[#141917] border border-white/[0.08]'
    : 'bg-[#FFFFFF] border border-black/[0.06] shadow-[0_2px_8px_rgba(20,20,20,0.03)]';
  const heroTile = isDark
    ? 'bg-[#121E1B]/95 border border-white/12'
    : 'bg-[#FCFBF9] border border-white/75 shadow-[0_4px_12px_rgba(13,43,42,0.12)]';
  const heroSheet = isDark ? 'bg-[#0F1815] border border-white/10' : 'bg-[#FCFBF9]';
  const divider = isDark ? 'divide-white/[0.08]' : 'divide-black/[0.06]';
  const heroShadow = isDark
    ? 'border border-white/10 shadow-[0_14px_34px_rgba(0,0,0,0.45)]'
    : 'shadow-[0_14px_32px_rgba(19,91,84,0.22)]';

  // Hero ringkasan (Pesanan = emerald, Stok = terracotta)
  const renderSummaryHero = (gradient: string) => (
    <div className={`${gradient} rounded-[26px] p-4 space-y-3.5 ${heroShadow}`}>
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-2 pt-0.5">
          <Bone tone="color" className="h-2.5 w-24 rounded-full" />
          <Bone tone="color" className="h-5 w-40 rounded-full" />
          <Bone tone="color" className="h-2.5 w-28 rounded-full" />
        </div>
        <Bone tone="color" className="w-10 h-10 rounded-full shrink-0" />
      </div>
      <div className="grid grid-cols-3 gap-2">
        {[0, 1, 2].map((i) => (
          <div key={i} className={`rounded-[16px] py-2.5 px-2 flex flex-col items-center gap-1.5 ${heroTile}`}>
            <Bone className="w-4 h-4 rounded-full" />
            <Bone className="h-2.5 w-10 rounded-full" />
          </div>
        ))}
      </div>
      <div className={`rounded-[20px] p-3.5 space-y-3 ${heroSheet}`}>
        <div className={`grid grid-cols-3 divide-x ${divider}`}>
          {[0, 1, 2].map((i) => (
            <div key={i} className="flex flex-col items-center gap-1.5">
              <Bone className="h-5 w-8 rounded-full" />
              <Bone className="h-2.5 w-12 rounded-full" />
            </div>
          ))}
        </div>
        <Bone className="h-1.5 w-full rounded-full" />
      </div>
    </div>
  );

  const renderSearchRow = (pills: number[]) => (
    <>
      <div className="flex items-center gap-2">
        <div className={`flex-1 h-11 rounded-full px-4 flex items-center gap-2.5 ${tile}`}>
          <Bone className="w-4 h-4 rounded-full" />
          <Bone className="h-3 w-32 rounded-full" />
        </div>
        <div className={`w-11 h-11 rounded-full shrink-0 flex items-center justify-center ${tile}`}>
          <Bone className="w-4 h-4 rounded-full" />
        </div>
      </div>
      <div className="flex items-center gap-2 overflow-hidden">
        {pills.map((w, i) => (
          <span
            key={i}
            aria-hidden="true"
            className={`block h-9 rounded-full shrink-0 ${
              i === 0
                ? isDark
                  ? 'bg-[#F5F4F1]/85'
                  : 'bg-[#141414]/85'
                : `${tile}`
            }`}
            style={{ width: w }}
          />
        ))}
      </div>
    </>
  );

  if (tab === 'beranda') {
    return (
      <div className="pt-1.5 space-y-3.5" aria-busy="true" aria-label="Memuat data beranda">
        {/* Hero pendapatan olive-pine */}
        <div className={`sabana-hero-beranda rounded-[28px] p-4 space-y-3.5 ${heroShadow}`}>
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Bone tone="color" className="h-3 w-28 rounded-full" />
              <Bone tone="color" className="h-4 w-12 rounded-full" />
            </div>
            <div className="flex items-center gap-1.5">
              <Bone tone="color" className="h-8 w-[68px] rounded-full" />
              <Bone tone="color" className="w-8 h-8 rounded-full" />
            </div>
          </div>
          <div className="flex flex-col items-center gap-2 pt-0.5 pb-1">
            <Bone tone="color" className="h-9 w-40 rounded-full" />
            <Bone tone="color" className="h-2.5 w-48 rounded-full" />
          </div>
          <div className={`rounded-[20px] p-3.5 ${heroSheet}`}>
            <div className={`grid grid-cols-3 divide-x ${divider}`}>
              {[0, 1, 2].map((i) => (
                <div key={i} className="flex flex-col items-center gap-1.5">
                  <Bone className="h-2.5 w-12 rounded-full" />
                  <Bone className="h-4 w-14 rounded-full" />
                </div>
              ))}
            </div>
            <div className="mt-3.5 flex items-end gap-1.5 h-10">
              {[40, 62, 48, 75, 55, 88, 66].map((h, i) => (
                <span
                  key={i}
                  aria-hidden="true"
                  className={`block flex-1 rounded-[6px] ${surfaceTone}`}
                  style={{ height: `${h}%` }}
                />
              ))}
            </div>
          </div>
        </div>

        {/* 4 quick actions */}
        <div className="grid grid-cols-4 gap-2.5">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className={`rounded-[18px] py-3 px-1 flex flex-col items-center gap-2 ${tile}`}>
              <Bone className="w-4 h-4 rounded-full" />
              <Bone className="h-2.5 w-10 rounded-full" />
            </div>
          ))}
        </div>

        {/* Kartu rekomendasi editorial */}
        <div className={`rounded-[24px] p-4 space-y-3 ${card}`}>
          <div className="flex items-center justify-between">
            <Bone className="h-3 w-32 rounded-full" />
            <Bone className="h-3 w-12 rounded-full" />
          </div>
          <Bone className="h-5 w-4/5 rounded-full" />
          <Bone className="h-3 w-full rounded-full" />
          <Bone className="h-3 w-3/5 rounded-full" />
        </div>

        {/* Banner progres stok palet Sabana */}
        <div className="sabana-earth-solid-gradient rounded-[22px] px-4 py-3.5 flex items-center justify-between gap-3 shadow-[0_10px_24px_rgba(46,31,20,0.22)]">
          <div className="space-y-2 flex-1">
            <Bone tone="color" className="h-3.5 w-32 rounded-full" />
            <Bone tone="color" className="h-2.5 w-48 max-w-full rounded-full" />
          </div>
          <Bone tone="color" className="w-12 h-12 rounded-full shrink-0" />
        </div>
      </div>
    );
  }

  if (tab === 'profil') {
    return (
      <div className="space-y-4 pt-1" aria-busy="true" aria-label="Memuat halaman pengaturan">
        <div className={`sabana-hero-profil rounded-[26px] p-4 space-y-4 ${heroShadow}`}>
          <div className="flex items-center justify-between gap-2">
            <Bone tone="color" className="h-6 w-40 rounded-full" />
            <Bone tone="color" className="w-8 h-8 rounded-full" />
          </div>
          <div className="flex items-center gap-3.5">
            <Bone tone="color" className="w-14 h-14 rounded-full shrink-0" />
            <div className="space-y-2 flex-1">
              <Bone tone="color" className="h-5 w-40 rounded-full" />
              <Bone tone="color" className="h-3 w-28 rounded-full" />
            </div>
          </div>
        </div>

        <div className={`rounded-[26px] px-4 py-1 divide-y ${divider} ${card}`}>
          {(['chevron', 'segmented', 'switch', 'chevron', 'pill', 'none'] as const).map((control, idx) => (
            <div key={idx} className="flex items-center justify-between py-3 gap-3">
              <div className="flex items-center gap-3.5 flex-1 min-w-0">
                {control === 'none' ? (
                  <>
                    <span aria-hidden="true" className="block w-[18px] h-[18px] rounded-[6px] shrink-0 bg-[#E63C3A]/18" />
                    <span aria-hidden="true" className="block h-3.5 w-16 rounded-full bg-[#E63C3A]/18" />
                  </>
                ) : (
                  <>
                    <Bone className="w-[18px] h-[18px] rounded-[6px] shrink-0" />
                    <Bone className={`h-3.5 rounded-full ${idx % 2 === 0 ? 'w-24' : 'w-32'}`} />
                  </>
                )}
              </div>
              {control === 'chevron' && <Bone className="w-3 h-3 rounded-full shrink-0" />}
              {control === 'segmented' && <Bone className="w-[118px] h-8 rounded-full shrink-0" />}
              {control === 'switch' && <Bone className="w-11 h-6 rounded-full shrink-0" />}
              {control === 'pill' && <Bone className="w-16 h-7 rounded-full shrink-0" />}
            </div>
          ))}
        </div>

        <div className="pt-1 flex flex-col items-center gap-1.5">
          <Bone className="h-2.5 w-48 rounded-full" />
          <Bone className="h-2.5 w-32 rounded-full" />
        </div>
      </div>
    );
  }

  if (tab === 'stok') {
    return (
      <div className="space-y-3.5 pt-1" aria-busy="true" aria-label="Memuat data stok">
        {renderSummaryHero('sabana-hero-stok')}
        {renderSearchRow([72, 96, 84, 108])}
        {[0, 1, 2, 3].map((n) => (
          <div key={n} className={`rounded-[24px] p-3.5 space-y-3 ${card}`}>
            <div className="flex items-center gap-3">
              <Bone className="w-14 h-14 rounded-[16px] shrink-0" />
              <div className="flex-1 space-y-2 min-w-0">
                <Bone className="h-4 w-40 max-w-full rounded-full" />
                <Bone className="h-3 w-24 rounded-full" />
              </div>
            </div>
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <Bone className="h-6 w-16 rounded-full" />
                <Bone className="h-6 w-14 rounded-full" />
              </div>
              <Bone className="h-9 w-[88px] rounded-full" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  // Pesanan (default)
  return (
    <div className="space-y-3.5 pt-1" aria-busy="true" aria-label="Memuat data pesanan">
      {renderSummaryHero('sabana-hero-pesanan')}
      {renderSearchRow([72, 92, 96, 84])}
      {[0, 1, 2, 3].map((n) => (
        <div key={n} className={`rounded-[24px] p-4 space-y-3 ${card}`}>
          <div className="flex items-center justify-between gap-2">
            <Bone className="h-3 w-28 rounded-full" />
            <Bone className="h-6 w-20 rounded-full" />
          </div>
          <div className="space-y-2">
            <Bone className="h-4 w-44 max-w-full rounded-full" />
            <Bone className="h-3 w-36 rounded-full" />
          </div>
          <div className={`pt-3 border-t flex items-center justify-between ${isDark ? 'border-white/[0.08]' : 'border-black/[0.06]'}`}>
            <Bone className="h-5 w-24 rounded-full" />
            <Bone className="h-9 w-28 rounded-full" />
          </div>
        </div>
      ))}
    </div>
  );
};
