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
      <div className="relative z-10 w-[270px] sm:w-[290px] h-[540px] sm:h-[570px] bg-[#141715] rounded-[42px] p-2.5 shadow-[0_16px_40px_rgba(0,0,0,0.12)] border-[2px] border-[#2a312d] flex flex-col">
        {/* Tombol Fisik Samping */}
        <div className="absolute -left-[4px] top-24 w-[2px] h-8 bg-[#2a312d] rounded-l-sm" />
        <div className="absolute -left-[4px] top-36 w-[2px] h-10 bg-[#2a312d] rounded-l-sm" />
        <div className="absolute -right-[4px] top-28 w-[2px] h-12 bg-[#2a312d] rounded-r-sm" />

        {/* Layar Smartphone */}
        <div
          className="relative w-full h-full bg-[#f6f6f3] rounded-[32px] overflow-hidden flex flex-col [transform:translateZ(0)] isolate"
          style={{ WebkitMaskImage: '-webkit-radial-gradient(white, black)' }}
        >
          {/* Header Hijau Hutan Sabana */}
          <div className="w-full bg-[#185c47] text-white">
            {/* Status Bar */}
            <div className="relative w-full pt-2.5 pb-1 px-5 flex items-center justify-between text-[11px] font-medium">
              <span className="tabular-nums">09:41</span>
              <div className="absolute left-1/2 -translate-x-1/2 top-2 w-20 h-4 bg-black rounded-full" />
              <div className="flex items-center gap-1.5">
                <span className="text-[10px] font-medium">5G</span>
                <div className="w-4 h-2 rounded-[2px] border border-white flex items-center p-0.5">
                  <div className="w-2.5 h-1 bg-white rounded-[1px]" />
                </div>
              </div>
            </div>

            {/* App Brand Header */}
            <div className="px-4 pt-1 pb-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <div className="w-6 h-6 rounded-[6px] bg-white/15 border border-white/20 flex items-center justify-center">
                    <Tent className="w-3.5 h-3.5 stroke-[1.5] text-white" />
                  </div>
                  <div>
                    <span className="text-xs font-semibold tracking-tight">sabana.</span>
                    <span className="text-[10px] text-white/80 ml-1">Jombor</span>
                  </div>
                </div>
                <div className="bg-white/15 border border-white/20 px-2 py-0.5 rounded-[6px] text-[9px] font-medium text-white inline-flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#86efac]" />
                  <span>Sinkron</span>
                </div>
              </div>

              {/* Search Bar Input */}
              <div className="mt-2.5 relative">
                <Search className="w-3.5 h-3.5 stroke-[1.5] absolute left-2.5 top-1/2 -translate-y-1/2 text-[#737373]" />
                <input
                  type="text"
                  readOnly
                  placeholder="Cari tenda, carrier, matras..."
                  className="w-full bg-white text-[#171717] placeholder-[#737373] text-[10px] pl-7 pr-3 py-1.5 rounded-[8px] border border-white/40 focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Isi Konten Layar Ponsel */}
          <div className="flex-1 overflow-y-auto px-3 py-2.5 space-y-2.5 text-[#171717] scrollbar-none">
            {/* Katalog Kategori Cepat */}
            <div>
              <div className="flex items-center justify-between text-[10px] font-semibold text-[#171717] mb-1.5">
                <span>Kategori alat</span>
                <span className="text-[#185c47] text-[9px] font-medium">8 kategori</span>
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
                    className="flex flex-col items-center bg-white border border-[#e5e5e0] p-1.5 rounded-[8px]"
                  >
                    <div className="w-6 h-6 rounded-[6px] bg-[#edf4f0] text-[#185c47] flex items-center justify-center">
                      <Icon className="w-3.5 h-3.5 stroke-[1.5]" />
                    </div>
                    <span className="text-[9px] font-medium text-[#525252] mt-1">{label}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Widget WhatsApp Chat Extraction */}
            <div className="bg-white border border-[#e5e5e0] rounded-[10px] p-2.5">
              <div className="flex items-center justify-between mb-1">
                <span className="bg-[#edf4f0] text-[#185c47] border border-[#185c47]/15 text-[9px] font-medium px-2 py-0.5 rounded-[5px] flex items-center gap-1">
                  <MessageSquareText className="w-2.5 h-2.5 stroke-[1.5]" />
                  <span>Ekstraksi Chat WA</span>
                </span>
                <span className="font-mono text-[9px] text-[#737373] tabular-nums">#SB-2041</span>
              </div>
              <p className="text-[10px] text-[#171717] leading-snug">
                &ldquo;Sewa Tenda Dome 4P + 2 Matras foil tgl 12–14 Nov a.n. Rangga&rdquo;
              </p>
              <div className="mt-2 flex items-center justify-between pt-1.5 border-t border-[#e5e5e0]">
                <span className="text-[9px] text-[#525252] font-medium">Status: Diajukan</span>
                <span className="text-[9px] bg-[#185c47] text-white font-medium px-2 py-0.5 rounded-[5px]">
                  Periksa draf
                </span>
              </div>
            </div>

            {/* Status Stok Real-Time + Stacked Condition Bar */}
            <div>
              <div className="flex items-center justify-between text-[10px] font-semibold text-[#171717] mb-1">
                <span>Komposisi stok gudang</span>
                <span className="text-[#737373] text-[9px] tabular-nums">92 unit</span>
              </div>

              <div className="bg-white border border-[#e5e5e0] p-2.5 rounded-[10px] space-y-2">
                <div className="h-1.5 w-full rounded-full bg-[#f0f0ec] overflow-hidden flex">
                  <div className="bg-[#185c47] h-full" style={{ width: '68%' }} />
                  <div className="bg-[#a16207] h-full" style={{ width: '22%' }} />
                  <div className="bg-[#b91c1c] h-full" style={{ width: '10%' }} />
                </div>

                <div className="space-y-1.5 pt-0.5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#185c47]" />
                      <div>
                        <div className="text-[10px] font-medium text-[#171717]">Arpenaz 4.2 Dome</div>
                        <div className="text-[9px] text-[#737373]">Tenda &middot; 4 orang</div>
                      </div>
                    </div>
                    <span className="font-mono text-[9px] font-medium text-[#185c47] bg-[#edf4f0] border border-[#185c47]/15 px-1.5 py-0.5 rounded-[5px] tabular-nums">
                      Siap: 12
                    </span>
                  </div>

                  <div className="flex items-center justify-between pt-1 border-t border-[#f0f0ec]">
                    <div className="flex items-center gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#a16207]" />
                      <div>
                        <div className="text-[10px] font-medium text-[#171717]">Deuter Aircontact 60L</div>
                        <div className="text-[9px] text-[#737373]">Carrier &amp; Tas</div>
                      </div>
                    </div>
                    <span className="font-mono text-[9px] font-medium text-[#a16207] bg-[#faf5e8] border border-[#a16207]/20 px-1.5 py-0.5 rounded-[5px] tabular-nums">
                      Disewa: 8
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-white border border-[#e5e5e0] rounded-[8px] p-1.5 text-center text-[9px] text-[#525252] flex items-center justify-center gap-1.5">
              <ShieldCheck className="w-3 h-3 stroke-[1.5] text-[#185c47]" />
              <span>Inventaris Basecamp Jombor</span>
            </div>
          </div>

          {/* Bottom Navigation Bar */}
          <div className="bg-white border-t border-[#e5e5e0] px-4 py-2 flex items-center justify-between text-[#737373]">
            <div className="flex flex-col items-center text-[#185c47]">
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
              <div className="w-3.5 h-3.5 rounded-full bg-[#e5e5e0]" />
              <span className="text-[8px] font-medium mt-0.5">Profil</span>
            </div>
          </div>

          {/* Home Bar Indicator */}
          <div className="w-full bg-white pb-1.5 flex justify-center">
            <div className="w-20 h-1 bg-[#171717]/20 rounded-full" />
          </div>
        </div>
      </div>
    </div>
  );
};
