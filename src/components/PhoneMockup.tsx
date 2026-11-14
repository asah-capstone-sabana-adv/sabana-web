import React, { useState } from 'react';
import {
  Search,
  Tent,
  Compass,
  Flame,
  Moon,
  Sparkles,
  CheckCircle2,
  Package,
  Layers,
  ArrowRight,
  ShieldCheck,
  Zap,
} from 'lucide-react';

export const PhoneMockup: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'catalog' | 'orders'>('catalog');

  return (
    <div className="relative flex flex-col items-center justify-center select-none py-4">
      {/* Realistic Smartphone Chassis */}
      <div className="relative z-10 w-[270px] sm:w-[290px] h-[540px] sm:h-[570px] bg-[#1c2320] rounded-[42px] p-2.5 shadow-[0_24px_80px_#16382725] border-[3px] border-[#333d38] flex flex-col">
        <div className="absolute -left-[5px] top-24 w-[3px] h-8 bg-[#333d38] rounded-l-sm" />
        <div className="absolute -left-[5px] top-36 w-[3px] h-10 bg-[#333d38] rounded-l-sm" />
        <div className="absolute -right-[5px] top-28 w-[3px] h-12 bg-[#333d38] rounded-r-sm" />

        {/* Screen Container */}
        <div className="relative w-full h-full sabana-glass-bg rounded-[34px] overflow-hidden flex flex-col border border-white/80">
          {/* Status Bar */}
          <div className="relative w-full bg-[#185c47]/95 backdrop-blur-md text-white pt-2 pb-2 px-5 flex items-center justify-between text-[11px] font-semibold">
            <span className="tabular-nums">09:41</span>
            <div className="absolute left-1/2 -translate-x-1/2 top-2 w-20 h-4 bg-black rounded-full" />
            <div className="flex items-center gap-1.5">
              <span className="text-[10px]">5G</span>
              <div className="w-4 h-2 rounded-[2px] border border-white flex items-center p-0.5">
                <div className="w-2.5 h-1 bg-white rounded-[1px]" />
              </div>
            </div>
          </div>

          {/* App Header */}
          <div className="glass-hero text-white px-4 pb-3 rounded-b-[16px] border-x-0 border-t-0">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <div className="w-6 h-6 rounded-full bg-white/15 border border-white/20 flex items-center justify-center">
                  <Tent className="w-3.5 h-3.5 text-white" />
                </div>
                <div>
                  <span className="text-xs font-bold tracking-tight">sabana.</span>
                  <span className="text-[10px] text-white/75 ml-1">Outdoor</span>
                </div>
              </div>
              <div className="bg-white/15 border border-white/20 px-2 py-0.5 rounded-full text-[9px] font-medium text-white">
                Sync Aktif
              </div>
            </div>

            <div className="mt-2.5 relative">
              <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-[#a0a5ac]" />
              <input
                type="text"
                readOnly
                placeholder="Cari tenda, carrier, matras..."
                className="w-full bg-white/90 backdrop-blur-md text-[#27272a] placeholder-[#a0a5ac] text-[10px] pl-8 pr-3 py-1.5 rounded-full border border-white/80 focus:outline-none"
              />
            </div>
          </div>

          {/* App Screen Content */}
          <div className="flex-1 overflow-y-auto px-3 py-2.5 space-y-2.5 text-[#27272a] scrollbar-none">
            <div>
              <div className="flex items-center justify-between text-[10px] font-semibold text-[#27272a] mb-1.5">
                <span>Katalog Alat</span>
                <span className="text-[#185c47] text-[9px] font-medium">Lihat semua &gt;</span>
              </div>
              <div className="grid grid-cols-4 gap-1.5 text-center">
                {[
                  { Icon: Tent, label: 'Tenda' },
                  { Icon: Compass, label: 'Carrier' },
                  { Icon: Flame, label: 'Cooking' },
                  { Icon: Moon, label: 'Sleeping' },
                ].map(({ Icon, label }) => (
                  <div key={label} className="flex flex-col items-center glass-card p-1.5 rounded-[12px]">
                    <div className="w-7 h-7 rounded-full glass-emerald-tint text-[#185c47] flex items-center justify-center">
                      <Icon className="w-3.5 h-3.5" />
                    </div>
                    <span className="text-[9px] font-medium text-[#525866] mt-1">{label}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* AI WhatsApp Chat Extraction Widget */}
            <div className="glass-emerald-tint text-[#27272a] rounded-[14px] p-2.5">
              <div className="flex items-center gap-1.5 mb-1">
                <span className="bg-[#185c47] text-white text-[9px] font-semibold px-2 py-0.5 rounded-full flex items-center gap-1">
                  <Sparkles className="w-2.5 h-2.5" /> AI WA EXTRACT
                </span>
                <span className="text-[9px] text-[#525866]">Pesanan Instan</span>
              </div>
              <p className="text-[10px] text-[#27272a] leading-tight">
                &ldquo;Halo Sabana, sewa Tenda Dome 4P + 2 Matras foil tgl 12-14 Nov an Rangga&rdquo;
              </p>
              <div className="mt-2 flex items-center justify-between pt-1.5 border-t border-[#cde0d6]">
                <span className="text-[9px] text-[#185c47] font-medium">Draf Order Siap</span>
                <span className="text-[9px] bg-[#185c47] text-white font-semibold px-2 py-0.5 rounded-full">
                  Review &gt;
                </span>
              </div>
            </div>

            {/* Real-time Inventory Status */}
            <div>
              <div className="flex items-center justify-between text-[10px] font-semibold text-[#27272a] mb-1">
                <span>Status Stok Real-Time</span>
                <span className="text-[#8a9099] text-[9px]">Gudang Utama</span>
              </div>

              <div className="space-y-1.5">
                <div className="glass-card p-2 rounded-[12px] flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-6 h-6 rounded-full glass-emerald-tint text-[#185c47] flex items-center justify-center">
                      <Tent className="w-3 h-3" />
                    </div>
                    <div>
                      <div className="text-[10px] font-semibold text-[#27272a]">Arpenaz 4.2 Dome</div>
                      <div className="text-[9px] text-[#8a9099]">Kapasitas 4 Orang</div>
                    </div>
                  </div>
                  <span className="text-[9px] font-semibold text-[#185c47] glass-emerald-tint px-2 py-0.5 rounded-full tabular-nums">
                    Ready: 12
                  </span>
                </div>

                <div className="glass-card p-2 rounded-[12px] flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-6 h-6 rounded-full glass-emerald-tint text-[#185c47] flex items-center justify-center">
                      <Compass className="w-3 h-3" />
                    </div>
                    <div>
                      <div className="text-[10px] font-semibold text-[#27272a]">Deuter Aircontact 60L</div>
                      <div className="text-[9px] text-[#8a9099]">Carrier Ergonomis</div>
                    </div>
                  </div>
                  <span className="text-[9px] font-semibold text-[#b48a38] glass-amber-tint px-2 py-0.5 rounded-full tabular-nums">
                    Disewa: 8
                  </span>
                </div>
              </div>
            </div>

            <div className="glass-card rounded-[12px] p-2 text-center text-[9px] text-[#8a9099] flex items-center justify-center gap-1.5">
              <ShieldCheck className="w-3 h-3 text-[#185c47]" />
              <span>Sistem Manajemen Rental Terintegrasi</span>
            </div>
          </div>

          {/* Phone Bottom Navigation Bar */}
          <div className="glass-chrome border-t border-white/75 px-4 py-2 flex items-center justify-between text-[#a0a5ac]">
            <div className="flex flex-col items-center text-[#185c47]">
              <Tent className="w-4 h-4" />
              <span className="text-[8px] font-bold mt-0.5">Beranda</span>
            </div>
            <div className="flex flex-col items-center">
              <Package className="w-4 h-4" />
              <span className="text-[8px] font-medium mt-0.5">Pesanan</span>
            </div>
            <div className="flex flex-col items-center">
              <Layers className="w-4 h-4" />
              <span className="text-[8px] font-medium mt-0.5">Stok</span>
            </div>
            <div className="flex flex-col items-center">
              <div className="w-4 h-4 rounded-full bg-white/80 border border-white" />
              <span className="text-[8px] font-medium mt-0.5">Profil</span>
            </div>
          </div>

          <div className="w-full glass-chrome pb-1.5 flex justify-center">
            <div className="w-24 h-1 bg-[#185c47]/20 rounded-full" />
          </div>
        </div>
      </div>
    </div>
  );
};
