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
      {/* Ambient background glow */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-72 h-96 bg-emerald-300/30 rounded-full blur-3xl pointer-events-none" />

      {/* Realistic Smartphone Chassis */}
      <div className="relative z-10 w-[270px] sm:w-[290px] h-[540px] sm:h-[570px] bg-slate-950 rounded-[42px] p-2.5 shadow-2xl shadow-emerald-950/30 border-[3px] border-slate-700/80 ring-1 ring-slate-900/50 flex flex-col">
        {/* Outer frame buttons simulation */}
        <div className="absolute -left-[5px] top-24 w-[3px] h-8 bg-slate-700 rounded-l-sm" />
        <div className="absolute -left-[5px] top-36 w-[3px] h-10 bg-slate-700 rounded-l-sm" />
        <div className="absolute -right-[5px] top-28 w-[3px] h-12 bg-slate-700 rounded-r-sm" />

        {/* Screen Bezel & Container */}
        <div className="relative w-full h-full bg-slate-50 rounded-[34px] overflow-hidden flex flex-col border border-slate-200">
          
          {/* Dynamic Island / Notch & Status Bar */}
          <div className="relative w-full bg-emerald-800 text-white pt-2 pb-2 px-5 flex items-center justify-between text-[11px] font-semibold">
            <span>09:41</span>
            {/* Dynamic Island */}
            <div className="absolute left-1/2 -translate-x-1/2 top-2 w-20 h-4 bg-black rounded-full flex items-center justify-end px-2">
              <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            </div>
            <div className="flex items-center gap-1.5">
              <span className="text-[10px]">5G</span>
              <div className="w-4 h-2 rounded-xs border border-white flex items-center p-0.5">
                <div className="w-2.5 h-1 bg-white rounded-xs" />
              </div>
            </div>
          </div>

          {/* App Header */}
          <div className="bg-emerald-800 text-white px-4 pb-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <div className="w-6 h-6 rounded-md bg-emerald-600 flex items-center justify-center">
                  <Tent className="w-3.5 h-3.5 text-white" />
                </div>
                <div>
                  <span className="text-xs font-bold tracking-tight">Sabana</span>
                  <span className="text-xs font-bold text-emerald-300 ml-1">Outdoor</span>
                </div>
              </div>
              <div className="flex items-center gap-1 bg-emerald-700/80 px-2 py-0.5 rounded-full text-[9px] font-medium text-emerald-100">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                <span>Admin Sync</span>
              </div>
            </div>

            {/* In-app Search Bar */}
            <div className="mt-2.5 relative">
              <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                readOnly
                placeholder="Cari tenda, carrier, matras..."
                className="w-full bg-white text-slate-800 placeholder-slate-400 text-[10px] pl-8 pr-3 py-1.5 rounded-lg border-0 shadow-inner focus:outline-none"
              />
            </div>
          </div>

          {/* App Screen Content (Scrollable Simulation) */}
          <div className="flex-1 overflow-y-auto px-3 py-2.5 space-y-2.5 text-slate-800 scrollbar-none">
            
            {/* Quick Categories Bar */}
            <div>
              <div className="flex items-center justify-between text-[10px] font-semibold text-slate-700 mb-1.5">
                <span>Katalog Alat</span>
                <span className="text-emerald-700 text-[9px] font-medium cursor-pointer">Lihat semua &gt;</span>
              </div>
              <div className="grid grid-cols-4 gap-1.5 text-center">
                <div className="flex flex-col items-center bg-white p-1.5 rounded-lg border border-slate-100 shadow-2xs">
                  <div className="w-7 h-7 rounded-md bg-emerald-50 text-emerald-700 flex items-center justify-center">
                    <Tent className="w-3.5 h-3.5" />
                  </div>
                  <span className="text-[9px] font-medium mt-1">Tenda</span>
                </div>
                <div className="flex flex-col items-center bg-white p-1.5 rounded-lg border border-slate-100 shadow-2xs">
                  <div className="w-7 h-7 rounded-md bg-teal-50 text-teal-700 flex items-center justify-center">
                    <Compass className="w-3.5 h-3.5" />
                  </div>
                  <span className="text-[9px] font-medium mt-1">Carrier</span>
                </div>
                <div className="flex flex-col items-center bg-white p-1.5 rounded-lg border border-slate-100 shadow-2xs">
                  <div className="w-7 h-7 rounded-md bg-amber-50 text-amber-700 flex items-center justify-center">
                    <Flame className="w-3.5 h-3.5" />
                  </div>
                  <span className="text-[9px] font-medium mt-1">Cooking</span>
                </div>
                <div className="flex flex-col items-center bg-white p-1.5 rounded-lg border border-slate-100 shadow-2xs">
                  <div className="w-7 h-7 rounded-md bg-indigo-50 text-indigo-700 flex items-center justify-center">
                    <Moon className="w-3.5 h-3.5" />
                  </div>
                  <span className="text-[9px] font-medium mt-1">Sleeping</span>
                </div>
              </div>
            </div>

            {/* AI WhatsApp Chat Extraction Banner widget */}
            <div className="bg-gradient-to-r from-emerald-900 to-teal-900 text-white rounded-xl p-2.5 shadow-sm border border-emerald-700/40 relative overflow-hidden">
              <div className="flex items-center gap-1.5 mb-1">
                <span className="bg-emerald-500 text-slate-950 text-[9px] font-bold px-1.5 py-0.5 rounded flex items-center gap-1">
                  <Sparkles className="w-2.5 h-2.5" /> AI WA EXTRACT
                </span>
                <span className="text-[9px] text-emerald-200">Pesanan Instan</span>
              </div>
              <p className="text-[10px] text-slate-200 leading-tight">
                &ldquo;Halo Sabana, sewa Tenda Dome 4P + 2 Matras foil tgl 12-14 Nov an Rangga&rdquo;
              </p>
              <div className="mt-2 flex items-center justify-between pt-1 border-t border-emerald-700/60">
                <span className="text-[9px] text-emerald-300 font-medium">Draf Order Siap Diproses</span>
                <span className="text-[9px] bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold px-2 py-0.5 rounded text-center">
                  Review &gt;
                </span>
              </div>
            </div>

            {/* Real-time Inventory Status */}
            <div>
              <div className="flex items-center justify-between text-[10px] font-semibold text-slate-700 mb-1">
                <span>Status Stok Real-Time</span>
                <span className="text-emerald-700 text-[9px]">Gudang Utama</span>
              </div>

              <div className="space-y-1.5">
                {/* Item 1 */}
                <div className="bg-white p-2 rounded-lg border border-slate-100 shadow-2xs flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-6 h-6 rounded bg-emerald-50 text-emerald-700 flex items-center justify-center">
                      <Tent className="w-3 h-3" />
                    </div>
                    <div>
                      <div className="text-[10px] font-semibold text-slate-800">Arpenaz 4.2 Dome</div>
                      <div className="text-[9px] text-slate-500">Kapasitas 4 Orang</div>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="text-[9px] font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded">
                      Ready: 12
                    </span>
                  </div>
                </div>

                {/* Item 2 */}
                <div className="bg-white p-2 rounded-lg border border-slate-100 shadow-2xs flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-6 h-6 rounded bg-teal-50 text-teal-700 flex items-center justify-center">
                      <Compass className="w-3 h-3" />
                    </div>
                    <div>
                      <div className="text-[10px] font-semibold text-slate-800">Deuter Aircontact 60L</div>
                      <div className="text-[9px] text-slate-500">Carrier Ergonomis</div>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="text-[9px] font-bold text-amber-700 bg-amber-50 px-1.5 py-0.5 rounded">
                      Disewa: 8
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Bottom mini status badge */}
            <div className="bg-slate-100/80 rounded-lg p-2 text-center text-[9px] text-slate-600 flex items-center justify-center gap-1.5">
              <ShieldCheck className="w-3 h-3 text-emerald-600" />
              <span>Sistem Manajemen Rental Terintegrasi</span>
            </div>
          </div>

          {/* Phone Bottom Navigation Bar */}
          <div className="bg-white border-t border-slate-200/80 px-4 py-2 flex items-center justify-between text-slate-400">
            <div className="flex flex-col items-center text-emerald-700">
              <Tent className="w-4 h-4" />
              <span className="text-[8px] font-bold mt-0.5">Beranda</span>
            </div>
            <div className="flex flex-col items-center hover:text-slate-700">
              <Package className="w-4 h-4" />
              <span className="text-[8px] font-medium mt-0.5">Pesanan</span>
            </div>
            <div className="flex flex-col items-center hover:text-slate-700">
              <Layers className="w-4 h-4" />
              <span className="text-[8px] font-medium mt-0.5">Stok</span>
            </div>
            <div className="flex flex-col items-center hover:text-slate-700">
              <div className="w-4 h-4 rounded-full bg-slate-200" />
              <span className="text-[8px] font-medium mt-0.5">Profil</span>
            </div>
          </div>

          {/* Home indicator bar */}
          <div className="w-full bg-white pb-1.5 flex justify-center">
            <div className="w-24 h-1 bg-slate-300 rounded-full" />
          </div>
        </div>
      </div>

      {/* 3D Cylindrical Green Podium / Pedestal at the bottom */}
      <div className="relative -mt-10 z-0 flex flex-col items-center pointer-events-none">
        {/* Top elliptical surface of the podium */}
        <div className="w-64 sm:w-72 h-16 rounded-[100%] bg-gradient-to-b from-emerald-500 to-emerald-600 border border-emerald-400/80 shadow-lg shadow-emerald-950/20 relative">
          <div className="absolute inset-1 rounded-[100%] bg-gradient-to-tr from-emerald-600 via-emerald-500 to-emerald-400/90" />
          {/* Subtle phone contact shadow on podium surface */}
          <div className="absolute left-1/2 -translate-x-1/2 top-1/2 -translate-y-1/2 w-48 h-6 bg-emerald-950/40 rounded-full blur-xs" />
        </div>
        {/* Podium cylinder body */}
        <div className="-mt-8 w-64 sm:w-72 h-9 rounded-b-[40px] bg-gradient-to-b from-emerald-600 via-emerald-700 to-emerald-800 shadow-md border-x border-b border-emerald-700" />
        {/* Ground ambient drop shadow */}
        <div className="-mt-3 w-72 sm:w-80 h-7 bg-emerald-950/20 rounded-[100%] blur-md" />
      </div>
    </div>
  );
};
