import React from 'react';
import {
  Search,
  Tent,
  Compass,
  Flame,
  Moon,
  Sparkles,
  Package,
  Layers,
  ShieldCheck,
} from 'lucide-react';

export const PhoneMockup: React.FC = () => {
  return (
    <div className="relative flex flex-col items-center justify-center select-none py-4">
      {/* Smartphone Chassis */}
      <div className="relative z-10 w-[270px] sm:w-[290px] h-[540px] sm:h-[570px] bg-[#121614] rounded-[44px] p-2.5 shadow-[0_24px_70px_rgba(24,92,71,0.25)] border-[3px] border-[#2a342e] flex flex-col">
        {/* Tombol Fisik Samping */}
        <div className="absolute -left-[5px] top-24 w-[3px] h-8 bg-[#2a342e] rounded-l-sm" />
        <div className="absolute -left-[5px] top-36 w-[3px] h-10 bg-[#2a342e] rounded-l-sm" />
        <div className="absolute -right-[5px] top-28 w-[3px] h-12 bg-[#2a342e] rounded-r-sm" />

        {/* Layar Smartphone (Clipped Bersih Tanpa Artefak Sudut) */}
        <div
          className="relative w-full h-full bg-[#f8fafc] rounded-[34px] overflow-hidden flex flex-col [transform:translateZ(0)] isolate"
          style={{ WebkitMaskImage: '-webkit-radial-gradient(white, black)' }}
        >
          {/* Header Hijau Terpadu (Status Bar + App Header Tanpa Celah) */}
          <div className="w-full bg-[#185c47] text-white">
            {/* Status Bar */}
            <div className="relative w-full pt-2.5 pb-1 px-5 flex items-center justify-between text-[11px] font-semibold">
              <span className="tabular-nums">09:41</span>
              {/* Dynamic Island */}
              <div className="absolute left-1/2 -translate-x-1/2 top-2 w-20 h-4 bg-black rounded-full" />
              <div className="flex items-center gap-1.5">
                <span className="text-[10px] font-medium">5G</span>
                <div className="w-4 h-2 rounded-[2px] border border-white flex items-center p-0.5">
                  <div className="w-2.5 h-1 bg-white rounded-[1px]" />
                </div>
              </div>
            </div>

            {/* App Brand Header */}
            <div className="px-4 pt-1 pb-3.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <div className="w-6 h-6 rounded-full bg-white/20 border border-white/25 flex items-center justify-center">
                    <Tent className="w-3.5 h-3.5 text-white" />
                  </div>
                  <div>
                    <span className="text-xs font-bold tracking-tight">sabana.</span>
                    <span className="text-[10px] text-white/80 ml-1">Outdoor</span>
                  </div>
                </div>
                <div className="bg-white/15 border border-white/25 px-2.5 py-0.5 rounded-full text-[9px] font-medium text-white">
                  Sync Aktif
                </div>
              </div>

              {/* Search Bar Input */}
              <div className="mt-2.5 relative">
                <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[#8a9099]" />
                <input
                  type="text"
                  readOnly
                  placeholder="Cari tenda, carrier, matras..."
                  className="w-full bg-white text-[#27272a] placeholder-[#8a9099] text-[10px] pl-8 pr-3 py-1.5 rounded-full border border-white/40 focus:outline-none shadow-xs"
                />
              </div>
            </div>
          </div>

          {/* Isi Konten Layar Ponsel */}
          <div className="flex-1 overflow-y-auto px-3 py-2.5 space-y-2.5 text-[#27272a] scrollbar-none">
            {/* Katalog Kategori Cepat */}
            <div>
              <div className="flex items-center justify-between text-[10px] font-semibold text-[#27272a] mb-1.5">
                <span>Katalog Alat</span>
                <span className="text-[#185c47] text-[9px] font-medium cursor-pointer">Lihat semua &gt;</span>
              </div>
              <div className="grid grid-cols-4 gap-1.5 text-center">
                {[
                  { Icon: Tent, label: 'Tenda' },
                  { Icon: Compass, label: 'Carrier' },
                  { Icon: Flame, label: 'Cooking' },
                  { Icon: Moon, label: 'Sleeping' },
                ].map(({ Icon, label }) => (
                  <div
                    key={label}
                    className="flex flex-col items-center bg-white border border-[#e9ebed] p-1.5 rounded-[12px] shadow-2xs"
                  >
                    <div className="w-7 h-7 rounded-full bg-[#e9f2ed] text-[#185c47] flex items-center justify-center">
                      <Icon className="w-3.5 h-3.5" />
                    </div>
                    <span className="text-[9px] font-medium text-[#525866] mt-1">{label}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Widget AI WhatsApp Chat Extraction */}
            <div className="bg-white border border-[#185c47]/20 rounded-[14px] p-2.5 shadow-2xs">
              <div className="flex items-center gap-1.5 mb-1">
                <span className="bg-[#185c47] text-white text-[9px] font-semibold px-2 py-0.5 rounded-full flex items-center gap-1">
                  <Sparkles className="w-2.5 h-2.5" /> AI WA EXTRACT
                </span>
                <span className="text-[9px] text-[#525866]">Pesanan Instan</span>
              </div>
              <p className="text-[10px] text-[#27272a] leading-tight">
                &ldquo;Halo Sabana, sewa Tenda Dome 4P + 2 Matras foil tgl 12-14 Nov an Rangga&rdquo;
              </p>
              <div className="mt-2 flex items-center justify-between pt-1.5 border-t border-[#e9ebed]">
                <span className="text-[9px] text-[#185c47] font-medium">Draf Order Siap</span>
                <span className="text-[9px] bg-[#185c47] text-white font-semibold px-2.5 py-0.5 rounded-full">
                  Review &gt;
                </span>
              </div>
            </div>

            {/* Status Stok Real-Time */}
            <div>
              <div className="flex items-center justify-between text-[10px] font-semibold text-[#27272a] mb-1">
                <span>Status Stok Real-Time</span>
                <span className="text-[#8a9099] text-[9px]">Gudang Utama</span>
              </div>

              <div className="space-y-1.5">
                <div className="bg-white border border-[#e9ebed] p-2 rounded-[12px] flex items-center justify-between shadow-2xs">
                  <div className="flex items-center gap-2">
                    <div className="w-6 h-6 rounded-full bg-[#e9f2ed] text-[#185c47] flex items-center justify-center">
                      <Tent className="w-3 h-3" />
                    </div>
                    <div>
                      <div className="text-[10px] font-semibold text-[#27272a]">Arpenaz 4.2 Dome</div>
                      <div className="text-[9px] text-[#525866]">Kapasitas 4 Orang</div>
                    </div>
                  </div>
                  <span className="text-[9px] font-semibold text-[#185c47] bg-[#e9f2ed] border border-[#185c47]/20 px-2 py-0.5 rounded-full tabular-nums">
                    Ready: 12
                  </span>
                </div>

                <div className="bg-white border border-[#e9ebed] p-2 rounded-[12px] flex items-center justify-between shadow-2xs">
                  <div className="flex items-center gap-2">
                    <div className="w-6 h-6 rounded-full bg-[#fef3c7] text-[#b48a38] flex items-center justify-center">
                      <Compass className="w-3 h-3" />
                    </div>
                    <div>
                      <div className="text-[10px] font-semibold text-[#27272a]">Deuter Aircontact 60L</div>
                      <div className="text-[9px] text-[#525866]">Carrier Ergonomis</div>
                    </div>
                  </div>
                  <span className="text-[9px] font-semibold text-[#b48a38] bg-[#fef3c7] border border-[#b48a38]/30 px-2 py-0.5 rounded-full tabular-nums">
                    Disewa: 8
                  </span>
                </div>
              </div>
            </div>

            <div className="bg-white/80 border border-[#e9ebed] rounded-[10px] p-1.5 text-center text-[9px] text-[#525866] flex items-center justify-center gap-1.5">
              <ShieldCheck className="w-3 h-3 text-[#185c47]" />
              <span>Sistem Manajemen Rental Terintegrasi</span>
            </div>
          </div>

          {/* Bottom Navigation Bar */}
          <div className="bg-white border-t border-[#e9ebed] px-4 py-2 flex items-center justify-between text-[#8a9099]">
            <div className="flex flex-col items-center text-[#185c47]">
              <Tent className="w-3.5 h-3.5" />
              <span className="text-[8px] font-bold mt-0.5">Beranda</span>
            </div>
            <div className="flex flex-col items-center">
              <Package className="w-3.5 h-3.5" />
              <span className="text-[8px] font-medium mt-0.5">Pesanan</span>
            </div>
            <div className="flex flex-col items-center">
              <Layers className="w-3.5 h-3.5" />
              <span className="text-[8px] font-medium mt-0.5">Stok</span>
            </div>
            <div className="flex flex-col items-center">
              <div className="w-3.5 h-3.5 rounded-full bg-[#e9ebed] border border-[#d8dcdb]" />
              <span className="text-[8px] font-medium mt-0.5">Profil</span>
            </div>
          </div>

          {/* Home Bar Indicator iPhone */}
          <div className="w-full bg-white pb-1.5 flex justify-center">
            <div className="w-20 h-1 bg-[#27272a]/25 rounded-full" />
          </div>
        </div>
      </div>
    </div>
  );
};
