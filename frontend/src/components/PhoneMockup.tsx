import React from 'react';
import {
  Search,
  Tent,
  Compass,
  Flame,
  Moon,
  MessageSquareText,
  Package,
  Layers,
  ShieldCheck,
} from 'lucide-react';

export const PhoneMockup: React.FC = () => {
  return (
    <div className="relative flex flex-col items-center justify-center select-none py-4">
      {/* Smartphone Chassis */}
      <div className="relative z-10 w-[270px] sm:w-[290px] h-[540px] sm:h-[570px] bg-[#0B120E] rounded-[42px] p-2.5 shadow-[0_24px_60px_rgba(0,0,0,0.45)] border-[2px] border-[#3D4337]/70 flex flex-col">
        {/* Tombol Fisik Samping */}
        <div className="absolute -left-[4px] top-24 w-[2px] h-8 bg-[#3D4337] rounded-l-sm" />
        <div className="absolute -left-[4px] top-36 w-[2px] h-10 bg-[#3D4337] rounded-l-sm" />
        <div className="absolute -right-[4px] top-28 w-[2px] h-12 bg-[#3D4337] rounded-r-sm" />

        {/* Layar Smartphone */}
        <div
          className="relative w-full h-full bg-[var(--sabana-bg)] rounded-[32px] overflow-hidden flex flex-col [transform:translateZ(0)] isolate"
          style={{ WebkitMaskImage: '-webkit-radial-gradient(white, black)' }}
        >
          {/* Header Sabana Forest Obsidian */}
          <div className="w-full bg-[#0F1F17] text-[#F5F6F2] border-b border-[rgba(199,203,184,0.12)]">
            {/* Status Bar */}
            <div className="relative w-full pt-2.5 pb-1 px-5 flex items-center justify-between text-[11px] font-medium">
              <span className="tabular-nums">09:41</span>
              <div className="absolute left-1/2 -translate-x-1/2 top-2 w-20 h-4 bg-black rounded-full" />
              <div className="flex items-center gap-1.5">
                <span className="text-[10px] font-medium">5G</span>
                <div className="w-4 h-2 rounded-[2px] border border-[#F5F6F2] flex items-center p-0.5">
                  <div className="w-2.5 h-1 bg-[#F5F6F2] rounded-[1px]" />
                </div>
              </div>
            </div>

            {/* App Brand Header */}
            <div className="px-4 pt-1 pb-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <div className="w-6 h-6 rounded-[6px] bg-[#1E3A2E] border border-[#C7CBB8]/20 flex items-center justify-center">
                    <Tent className="w-3.5 h-3.5 stroke-[1.5] text-[#C7CBB8]" />
                  </div>
                  <div>
                    <span className="text-xs font-semibold tracking-tight text-[#F5F6F2]">sabana.</span>
                    <span className="text-[10px] text-[#C7CBB8]/80 ml-1">Jombor</span>
                  </div>
                </div>
                <div className="bg-[#1E3A2E] border border-[#C7CBB8]/20 px-2 py-0.5 rounded-[6px] text-[9px] font-medium text-[#C7CBB8] inline-flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#6B9E78]" />
                  <span>Sinkron</span>
                </div>
              </div>

              {/* Search Bar Input */}
              <div className="mt-2.5 relative">
                <Search className="w-3.5 h-3.5 stroke-[1.5] absolute left-2.5 top-1/2 -translate-y-1/2 text-[#94A092]" />
                <input
                  type="text"
                  readOnly
                  placeholder="Cari tenda, carrier, matras..."
                  className="w-full bg-[#16271F] text-[#F5F6F2] placeholder-[#94A092] text-[10px] pl-7 pr-3 py-1.5 rounded-[8px] border border-[#C7CBB8]/15 focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Isi Konten Layar Ponsel */}
          <div className="flex-1 overflow-y-auto px-3 py-2.5 space-y-2.5 text-[var(--sabana-ink)] scrollbar-none">
            {/* Katalog Kategori Cepat */}
            <div>
              <div className="flex items-center justify-between text-[10px] font-semibold text-[var(--sabana-ink)] mb-1.5">
                <span>Kategori alat</span>
                <span className="text-[var(--sabana-growth)] text-[9px] font-medium">8 kategori</span>
              </div>
              <div className="grid grid-cols-4 gap-1.5 text-center">
                {[
                  { Icon: Tent, label: 'Tenda' },
                  { Icon: Compass, label: 'Carrier' },
                  { Icon: Flame, label: 'Masak' },
                  { Icon: Moon, label: 'Tidur' },
                ].map(({ Icon, label }) => (
                  <div
                    key={label}
                    className="flex flex-col items-center bg-[var(--sabana-surface)] border border-[var(--sabana-border)] p-1.5 rounded-[8px]"
                  >
                    <div className="w-6 h-6 rounded-[6px] bg-[var(--sabana-surface-accent)] text-[var(--sabana-growth)] flex items-center justify-center">
                      <Icon className="w-3.5 h-3.5 stroke-[1.5]" />
                    </div>
                    <span className="text-[9px] font-medium text-[var(--sabana-ink-secondary)] mt-1">{label}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Widget WhatsApp Chat Extraction */}
            <div className="bg-[var(--sabana-surface)] border border-[var(--sabana-border)] rounded-[10px] p-2.5">
              <div className="flex items-center justify-between mb-1">
                <span className="glass-emerald-tint text-[var(--sabana-growth)] text-[9px] font-medium px-2 py-0.5 rounded-[5px] flex items-center gap-1">
                  <MessageSquareText className="w-2.5 h-2.5 stroke-[1.5]" />
                  <span>Ekstraksi Chat WA</span>
                </span>
                <span className="font-mono text-[9px] text-[var(--sabana-muted)] tabular-nums">#SB-2041</span>
              </div>
              <p className="text-[10px] text-[var(--sabana-ink)] leading-snug">
                &ldquo;Sewa Tenda Dome 4P + 2 Matras foil tgl 12–14 Nov a.n. Rangga&rdquo;
              </p>
              <div className="mt-2 flex items-center justify-between pt-1.5 border-t border-[var(--sabana-border)]">
                <span className="text-[9px] text-[var(--sabana-muted)] font-medium">Status: Diajukan</span>
                <span className="text-[9px] bg-[var(--sabana-primary)] text-[var(--sabana-on-primary)] font-medium px-2 py-0.5 rounded-[5px]">
                  Periksa draf
                </span>
              </div>
            </div>

            {/* Status Stok Real-Time + Stacked Condition Bar */}
            <div>
              <div className="flex items-center justify-between text-[10px] font-semibold text-[var(--sabana-ink)] mb-1">
                <span>Komposisi stok gudang</span>
                <span className="text-[var(--sabana-muted)] text-[9px] tabular-nums">92 unit</span>
              </div>

              <div className="bg-[var(--sabana-surface)] border border-[var(--sabana-border)] p-2.5 rounded-[10px] space-y-2">
                <div className="h-1.5 w-full rounded-full bg-[var(--sabana-surface-muted)] overflow-hidden flex">
                  <div className="bg-[var(--sabana-growth)] h-full" style={{ width: '68%' }} />
                  <div className="bg-[var(--sabana-amber)] h-full" style={{ width: '22%' }} />
                  <div className="bg-[var(--sabana-crimson)] h-full" style={{ width: '10%' }} />
                </div>

                <div className="space-y-1.5 pt-0.5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-[var(--sabana-growth)]" />
                      <div>
                        <div className="text-[10px] font-medium text-[var(--sabana-ink)]">Arpenaz 4.2 Dome</div>
                        <div className="text-[9px] text-[var(--sabana-muted)]">Tenda &middot; 4 orang</div>
                      </div>
                    </div>
                    <span className="font-mono text-[9px] font-medium text-[var(--sabana-growth)] glass-emerald-tint px-1.5 py-0.5 rounded-[5px] tabular-nums">
                      Siap: 12
                    </span>
                  </div>

                  <div className="flex items-center justify-between pt-1 border-t border-[var(--sabana-border)]">
                    <div className="flex items-center gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-[var(--sabana-amber)]" />
                      <div>
                        <div className="text-[10px] font-medium text-[var(--sabana-ink)]">Deuter Aircontact 60L</div>
                        <div className="text-[9px] text-[var(--sabana-muted)]">Carrier &amp; Tas</div>
                      </div>
                    </div>
                    <span className="font-mono text-[9px] font-medium text-[var(--sabana-amber)] glass-amber-tint px-1.5 py-0.5 rounded-[5px] tabular-nums">
                      Disewa: 8
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-[var(--sabana-surface)] border border-[var(--sabana-border)] rounded-[8px] p-1.5 text-center text-[9px] text-[var(--sabana-ink-secondary)] flex items-center justify-center gap-1.5">
              <ShieldCheck className="w-3 h-3 stroke-[1.5] text-[var(--sabana-growth)]" />
              <span>Inventaris Basecamp Jombor</span>
            </div>
          </div>

          {/* Bottom Navigation Bar */}
          <div className="bg-[var(--sabana-surface)] border-t border-[var(--sabana-border)] px-4 py-2 flex items-center justify-between text-[var(--sabana-muted)]">
            <div className="flex flex-col items-center text-[var(--sabana-growth)]">
              <Tent className="w-3.5 h-3.5 stroke-[1.75]" />
              <span className="text-[8px] font-semibold mt-0.5">Beranda</span>
            </div>
            <div className="flex flex-col items-center">
              <Package className="w-3.5 h-3.5 stroke-[1.5]" />
              <span className="text-[8px] font-medium mt-0.5">Pesanan</span>
            </div>
            <div className="flex flex-col items-center">
              <Layers className="w-3.5 h-3.5 stroke-[1.5]" />
              <span className="text-[8px] font-medium mt-0.5">Stok</span>
            </div>
            <div className="flex flex-col items-center">
              <div className="w-3.5 h-3.5 rounded-full bg-[var(--sabana-surface-muted)] border border-[var(--sabana-border)]" />
              <span className="text-[8px] font-medium mt-0.5">Profil</span>
            </div>
          </div>

          {/* Home Bar Indicator */}
          <div className="w-full bg-[var(--sabana-surface)] pb-1.5 flex justify-center">
            <div className="w-20 h-1 bg-[var(--sabana-ink-secondary)]/30 rounded-full" />
          </div>
        </div>
      </div>
    </div>
  );
};
