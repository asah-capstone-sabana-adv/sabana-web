import React, { useState } from 'react';
import {
  LogOut,
  Tent,
  Package,
  Layers,
  Sparkles,
  TrendingUp,
  CheckCircle2,
  Clock,
  AlertTriangle,
  RefreshCw,
  Send,
  MessageSquare,
  User,
  ArrowLeft,
} from 'lucide-react';
import { SabanaLogo } from './SabanaLogo';
import { extractRentalOrderFromChat, formatRupiah } from '../utils/rentalAuth';

interface DashboardPreviewProps {
  user: { email: string; name: string; role: string };
  onLogout: () => void;
}

export const DashboardPreview: React.FC<DashboardPreviewProps> = ({ user, onLogout }) => {
  const [activeTab, setActiveTab] = useState<'orders' | 'ai-wa' | 'inventory'>('orders');
  const [sampleChat, setSampleChat] = useState(
    'Halo admin Sabana Adventure, saya mau sewa Tenda Arpenaz 4.2 dan 2 Sleeping Bag dacron untuk trip tgl 12 Nov sampai 15 Nov atas nama Rangga Wijaya (081298765432)'
  );
  const [extractedDraft, setExtractedDraft] = useState(() => extractRentalOrderFromChat(sampleChat));
  const [isExtracting, setIsExtracting] = useState(false);

  const handleRunAiExtract = () => {
    setIsExtracting(true);
    setTimeout(() => {
      setExtractedDraft(extractRentalOrderFromChat(sampleChat));
      setIsExtracting(false);
    }, 600);
  };

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col">
      {/* Top Admin Navbar */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <SabanaLogo variant="default" showSubtitle={false} />
            <div className="hidden sm:flex items-center gap-2 pl-4 border-l border-slate-200">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span className="text-xs font-semibold text-slate-600">Gudang Utama Aktif</span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="text-right hidden sm:block">
              <div className="text-xs font-bold text-slate-800">{user.name}</div>
              <div className="text-[11px] text-emerald-700 font-medium">{user.role}</div>
            </div>

            <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center font-bold text-sm">
              <User className="w-4 h-4" />
            </div>

            <button
              onClick={onLogout}
              className="ml-2 flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Keluar</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 flex-1 space-y-6">
        {/* Welcome Banner */}
        <div className="bg-gradient-to-r from-emerald-800 via-emerald-700 to-teal-800 rounded-2xl p-6 text-white shadow-md flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-900/50 text-emerald-200 text-xs font-medium mb-2">
              <Sparkles className="w-3.5 h-3.5 text-emerald-300" />
              <span>Selamat Datang di Sabana Admin System</span>
            </div>
            <h1 className="text-2xl font-black tracking-tight">
              Dashboard Operasional Rental Outdoor
            </h1>
            <p className="text-sm text-emerald-100/90 mt-1 max-w-2xl">
              Memantau alur pesanan, stok inventaris, dan konversi chat WhatsApp pelanggan secara otomatis.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={onLogout}
              className="px-4 py-2 bg-white text-emerald-900 hover:bg-emerald-50 rounded-xl text-xs font-bold transition-colors flex items-center gap-1.5 shadow-sm"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Kembali ke Form Login</span>
            </button>
          </div>
        </div>

        {/* 4 Summary Stats Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
            <div className="flex items-center justify-between text-slate-500 text-xs font-medium mb-1">
              <span>Pesanan Masuk</span>
              <div className="w-7 h-7 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center">
                <Package className="w-4 h-4" />
              </div>
            </div>
            <div className="text-2xl font-extrabold text-slate-900">18</div>
            <div className="text-[11px] text-emerald-700 font-semibold mt-1">
              +4 pesanan via AI WA baru
            </div>
          </div>

          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
            <div className="flex items-center justify-between text-slate-500 text-xs font-medium mb-1">
              <span>Alat Sedang Disewa</span>
              <div className="w-7 h-7 rounded-lg bg-teal-50 text-teal-700 flex items-center justify-center">
                <Tent className="w-4 h-4" />
              </div>
            </div>
            <div className="text-2xl font-extrabold text-slate-900">42 <span className="text-sm font-normal text-slate-500">item</span></div>
            <div className="text-[11px] text-teal-700 font-semibold mt-1">
              8 pengembalian hari ini
            </div>
          </div>

          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
            <div className="flex items-center justify-between text-slate-500 text-xs font-medium mb-1">
              <span>Status Stok Ready</span>
              <div className="w-7 h-7 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center">
                <Layers className="w-4 h-4" />
              </div>
            </div>
            <div className="text-2xl font-extrabold text-slate-900">86%</div>
            <div className="text-[11px] text-slate-500 mt-1">
              Ready: 64 &bull; Kotor/Cuci: 12 &bull; Rusak: 2
            </div>
          </div>

          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
            <div className="flex items-center justify-between text-slate-500 text-xs font-medium mb-1">
              <span>Rekap Omset Harian</span>
              <div className="w-7 h-7 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center">
                <TrendingUp className="w-4 h-4" />
              </div>
            </div>
            <div className="text-2xl font-extrabold text-slate-900">Rp 2.850.000</div>
            <div className="text-[11px] text-emerald-700 font-semibold mt-1">
              +14% dibanding kemarin
            </div>
          </div>
        </div>

        {/* Feature Demonstration Tabs */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          {/* Tab Navigation */}
          <div className="flex border-b border-slate-200 bg-slate-50 px-4 pt-2 gap-2 overflow-x-auto">
            <button
              onClick={() => setActiveTab('orders')}
              className={`px-4 py-2.5 text-xs font-bold rounded-t-xl transition-all border-b-2 flex items-center gap-2 ${
                activeTab === 'orders'
                  ? 'border-emerald-700 text-emerald-900 bg-white'
                  : 'border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              <Package className="w-4 h-4" />
              <span>Kelola Alur Pesanan</span>
            </button>
            <button
              onClick={() => setActiveTab('ai-wa')}
              className={`px-4 py-2.5 text-xs font-bold rounded-t-xl transition-all border-b-2 flex items-center gap-2 ${
                activeTab === 'ai-wa'
                  ? 'border-emerald-700 text-emerald-900 bg-white'
                  : 'border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              <Sparkles className="w-4 h-4 text-emerald-600" />
              <span>Ekstraksi Chat WA AI</span>
            </button>
            <button
              onClick={() => setActiveTab('inventory')}
              className={`px-4 py-2.5 text-xs font-bold rounded-t-xl transition-all border-b-2 flex items-center gap-2 ${
                activeTab === 'inventory'
                  ? 'border-emerald-700 text-emerald-900 bg-white'
                  : 'border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              <Layers className="w-4 h-4" />
              <span>Kontrol Stok Real-time</span>
            </button>
          </div>

          <div className="p-6">
            {/* Tab 1: Alur Pesanan */}
            {activeTab === 'orders' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-base font-bold text-slate-900">Alur Status Pesanan Rental</h2>
                    <p className="text-xs text-slate-500">Pantau pesanan masuk, booking, disiapkan, hingga pengembalian.</p>
                  </div>
                  <div className="text-xs text-slate-500">Menampilkan 4 pesanan aktif</div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200 text-slate-500 uppercase tracking-wider font-semibold">
                        <th className="py-2.5 px-3">No. Order</th>
                        <th className="py-2.5 px-3">Pelanggan</th>
                        <th className="py-2.5 px-3">Item Rental</th>
                        <th className="py-2.5 px-3">Periode</th>
                        <th className="py-2.5 px-3">Status Alur</th>
                        <th className="py-2.5 px-3 text-right">Total</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      <tr>
                        <td className="py-3 px-3 font-mono font-bold text-emerald-800">#SB-2041</td>
                        <td className="py-3 px-3">
                          <div className="font-semibold text-slate-800">Rizky Ramadhan</div>
                          <div className="text-slate-400 text-[10px]">0812-9811-2233</div>
                        </td>
                        <td className="py-3 px-3 text-slate-700">Tenda Dome 4P, 2 Sleeping Bag</td>
                        <td className="py-3 px-3 text-slate-600">12 - 15 Nov (3 hari)</td>
                        <td className="py-3 px-3">
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-800">
                            Pesanan Masuk
                          </span>
                        </td>
                        <td className="py-3 px-3 text-right font-bold text-slate-900">Rp 375.000</td>
                      </tr>
                      <tr>
                        <td className="py-3 px-3 font-mono font-bold text-emerald-800">#SB-2040</td>
                        <td className="py-3 px-3">
                          <div className="font-semibold text-slate-800">Anisa Nurul</div>
                          <div className="text-slate-400 text-[10px]">0813-8822-1100</div>
                        </td>
                        <td className="py-3 px-3 text-slate-700">Carrier Deuter 60L, Matras Foil, Kompor Windproof</td>
                        <td className="py-3 px-3 text-slate-600">11 - 14 Nov (3 hari)</td>
                        <td className="py-3 px-3">
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-100 text-blue-800">
                            Disiapkan di Gudang
                          </span>
                        </td>
                        <td className="py-3 px-3 text-right font-bold text-slate-900">Rp 290.000</td>
                      </tr>
                      <tr>
                        <td className="py-3 px-3 font-mono font-bold text-emerald-800">#SB-2039</td>
                        <td className="py-3 px-3">
                          <div className="font-semibold text-slate-800">Dimas Pratama</div>
                          <div className="text-slate-400 text-[10px]">0857-1234-5678</div>
                        </td>
                        <td className="py-3 px-3 text-slate-700">Tenda Arpenaz Family 4.2 + Lampu Tenda LED</td>
                        <td className="py-3 px-3 text-slate-600">10 - 13 Nov (3 hari)</td>
                        <td className="py-3 px-3">
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800">
                            Sedang Disewa
                          </span>
                        </td>
                        <td className="py-3 px-3 text-right font-bold text-slate-900">Rp 450.000</td>
                      </tr>
                      <tr>
                        <td className="py-3 px-3 font-mono font-bold text-emerald-800">#SB-2038</td>
                        <td className="py-3 px-3">
                          <div className="font-semibold text-slate-800">Fajar Nugroho</div>
                          <div className="text-slate-400 text-[10px]">0819-2233-4455</div>
                        </td>
                        <td className="py-3 px-3 text-slate-700">Cooking Set DS-308, Nesting Kotak</td>
                        <td className="py-3 px-3 text-slate-600">08 - 11 Nov (Hari ini kembali)</td>
                        <td className="py-3 px-3">
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-purple-100 text-purple-800">
                            Menunggu Pengembalian
                          </span>
                        </td>
                        <td className="py-3 px-3 text-right font-bold text-slate-900">Rp 120.000</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Tab 2: WhatsApp Chat AI Extractor */}
            {activeTab === 'ai-wa' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-base font-bold text-slate-900 flex items-center gap-1.5">
                      <Sparkles className="w-4 h-4 text-emerald-600" />
                      Ekstraksi Chat WhatsApp AI
                    </h2>
                    <p className="text-xs text-slate-500">
                      Ubah pesan WhatsApp pelanggan jadi draf pesanan instan tanpa perlu ketik manual satu per satu.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-700">
                      Pesan WhatsApp Pelanggan:
                    </label>
                    <textarea
                      rows={5}
                      value={sampleChat}
                      onChange={(e) => setSampleChat(e.target.value)}
                      className="w-full text-xs p-3 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-600 text-slate-800"
                    />
                    <button
                      onClick={handleRunAiExtract}
                      disabled={isExtracting}
                      className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold flex items-center gap-2 transition-colors cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>{isExtracting ? 'Mengekstraksi Pesan...' : 'Jalankan Ekstraksi AI'}</span>
                    </button>
                  </div>

                  {extractedDraft && (
                    <div className="bg-emerald-50/60 border border-emerald-200 rounded-xl p-4 text-xs space-y-3">
                      <div className="flex items-center justify-between border-b border-emerald-200/80 pb-2">
                        <span className="font-bold text-emerald-950">Draf Pesanan Terdeteksi</span>
                        <span className="text-[10px] bg-emerald-600 text-white px-2 py-0.5 rounded font-semibold">
                          Otomatis
                        </span>
                      </div>
                      <div className="grid grid-cols-2 gap-2 text-slate-700">
                        <div>
                          <div className="text-slate-400 text-[10px]">Nama Pelanggan</div>
                          <div className="font-bold text-slate-900">{extractedDraft.customerName}</div>
                        </div>
                        <div>
                          <div className="text-slate-400 text-[10px]">Nomor WhatsApp</div>
                          <div className="font-semibold">{extractedDraft.phone}</div>
                        </div>
                        <div>
                          <div className="text-slate-400 text-[10px]">Durasi Rental</div>
                          <div className="font-semibold">{extractedDraft.durationDays} Hari ({extractedDraft.startDate} - {extractedDraft.endDate})</div>
                        </div>
                        <div>
                          <div className="text-slate-400 text-[10px]">Estimasi Total</div>
                          <div className="font-bold text-emerald-800">{formatRupiah(extractedDraft.totalEstimated)}</div>
                        </div>
                      </div>

                      <div className="pt-2 border-t border-emerald-200/80">
                        <div className="text-slate-500 font-semibold mb-1">Rincian Item:</div>
                        <ul className="space-y-1">
                          {extractedDraft.items.map((it, idx) => (
                            <li key={idx} className="flex justify-between text-slate-700">
                              <span>{it.qty}x {it.name}</span>
                              <span className="font-medium">{formatRupiah(it.unitPrice * it.qty * extractedDraft.durationDays)}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Tab 3: Inventory Stock Real-time */}
            {activeTab === 'inventory' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-base font-bold text-slate-900">Kontrol Stok Real-time</h2>
                    <p className="text-xs text-slate-500">Pantau status alat: Ready, Kotor, Dicuci, hingga Rusak secara akurat.</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {/* Stock item 1 */}
                  <div className="border border-slate-200 rounded-xl p-3.5 bg-slate-50/50">
                    <div className="flex justify-between items-start mb-2">
                      <div>
                        <div className="font-bold text-xs text-slate-900">Tenda Dome Arpenaz 4.2</div>
                        <div className="text-[10px] text-slate-500">Tenda Keluarga / 4 Orang</div>
                      </div>
                      <span className="text-xs font-bold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded">
                        Total: 20
                      </span>
                    </div>
                    <div className="grid grid-cols-4 gap-1 text-center text-[10px] pt-2 border-t border-slate-200">
                      <div className="bg-emerald-50 text-emerald-800 p-1 rounded font-bold">Ready: 12</div>
                      <div className="bg-amber-50 text-amber-800 p-1 rounded font-bold">Kotor: 3</div>
                      <div className="bg-blue-50 text-blue-800 p-1 rounded font-bold">Cuci: 4</div>
                      <div className="bg-rose-50 text-rose-800 p-1 rounded font-bold">Rusak: 1</div>
                    </div>
                  </div>

                  {/* Stock item 2 */}
                  <div className="border border-slate-200 rounded-xl p-3.5 bg-slate-50/50">
                    <div className="flex justify-between items-start mb-2">
                      <div>
                        <div className="font-bold text-xs text-slate-900">Carrier Deuter Aircontact 60L</div>
                        <div className="text-[10px] text-slate-500">Tas Gunung Ekspedisi</div>
                      </div>
                      <span className="text-xs font-bold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded">
                        Total: 15
                      </span>
                    </div>
                    <div className="grid grid-cols-4 gap-1 text-center text-[10px] pt-2 border-t border-slate-200">
                      <div className="bg-emerald-50 text-emerald-800 p-1 rounded font-bold">Ready: 9</div>
                      <div className="bg-amber-50 text-amber-800 p-1 rounded font-bold">Kotor: 2</div>
                      <div className="bg-blue-50 text-blue-800 p-1 rounded font-bold">Cuci: 4</div>
                      <div className="bg-rose-50 text-rose-800 p-1 rounded font-bold">Rusak: 0</div>
                    </div>
                  </div>

                  {/* Stock item 3 */}
                  <div className="border border-slate-200 rounded-xl p-3.5 bg-slate-50/50">
                    <div className="flex justify-between items-start mb-2">
                      <div>
                        <div className="font-bold text-xs text-slate-900">Kompor Portable + Windproof</div>
                        <div className="text-[10px] text-slate-500">Cooking Equipment</div>
                      </div>
                      <span className="text-xs font-bold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded">
                        Total: 25
                      </span>
                    </div>
                    <div className="grid grid-cols-4 gap-1 text-center text-[10px] pt-2 border-t border-slate-200">
                      <div className="bg-emerald-50 text-emerald-800 p-1 rounded font-bold">Ready: 18</div>
                      <div className="bg-amber-50 text-amber-800 p-1 rounded font-bold">Kotor: 4</div>
                      <div className="bg-blue-50 text-blue-800 p-1 rounded font-bold">Cuci: 2</div>
                      <div className="bg-rose-50 text-rose-800 p-1 rounded font-bold">Rusak: 1</div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
};
