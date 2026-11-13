import React, { useState } from 'react';
import {
  Tent,
  Compass,
  Flame,
  Moon,
  Search,
  Package,
  Layers,
  User,
  Sparkles,
  CheckCircle2,
  ArrowRight,
  ChevronRight,
  Eye,
  EyeOff,
  Mail,
  Lock,
  LogOut,
  Monitor,
  ShoppingBag,
  Plus,
  Bot,
  Wrench,
  RotateCw,
  X,
  Mountain,
} from 'lucide-react';
import { type OrderRecord, type OrderStatus, type DetailedStockItem } from '../../utils/systemDiagramLogic';
import { type OutdoorEquipment } from '../../utils/inventoryLogic';
import { parseWhatsAppChatAI } from '../../utils/dashboardLogic';
import { formatRupiah } from '../../utils/rentalAuth';

interface MobileAppViewProps {
  orders: OrderRecord[];
  equipmentList: OutdoorEquipment[];
  detailedStocks?: DetailedStockItem[];
  onUpdateOrderStatus: (orderId: string, newStatus: OrderStatus) => void;
  onOpenReturnModal: (order: OrderRecord) => void;
  onOpenCustomerCatalog: () => void;
  onOpenAddModal?: () => void;
  onUpdateCondition?: (
    item: OutdoorEquipment,
    action:
      | 'markDirtyToWash'
      | 'markDamagedToRepair'
      | 'markCleanToReady'
      | 'kotorToCuci'
      | 'cuciToReady'
      | 'rusakToPerbaiki'
      | 'perbaikiToReady'
      | 'afkirKotor'
      | 'afkirRusak'
  ) => void;
  onCreateOrderFromAI?: (order: OrderRecord) => void;
  onSwitchToDesktop?: () => void;
  onReviewAIDraft?: () => void;
  onSwitchToLogin?: () => void;
  currentUser?: { email: string; name: string; role: string } | null;
  onLogin?: (user: { email: string; name: string; role: string }) => void;
  onLogout?: () => void;
}

export const MobileAppView: React.FC<MobileAppViewProps> = ({
  orders,
  equipmentList,
  onUpdateOrderStatus,
  onOpenReturnModal,
  onOpenCustomerCatalog,
  onOpenAddModal,
  onUpdateCondition,
  onCreateOrderFromAI,
  onSwitchToDesktop,
  onReviewAIDraft,
  onSwitchToLogin,
  currentUser,
  onLogin,
  onLogout,
}) => {
  const [activeTab, setActiveTab] = useState<'beranda' | 'pesanan' | 'stok' | 'profil'>('beranda');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [orderFilter, setOrderFilter] = useState<'Semua' | OrderStatus>('Semua');
  const [isAiExtractOpen, setIsAiExtractOpen] = useState(false);
  const [aiChatText, setAiChatText] = useState(
    'Halo Sabana, sewa Tenda Dome 4P + 2 Matras foil tgl 12-14 Nov an Rangga WA 0812-4455-6677'
  );

  // Mobile Profile Login State (when logged out)
  const [loginEmail, setLoginEmail] = useState(currentUser?.email || 'admin@sabanaoutdoor.id');
  const [loginPassword, setLoginPassword] = useState('sabana2026!');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [loginSuccessToast, setLoginSuccessToast] = useState(false);

  const handleMobileLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoggingIn(true);
    setTimeout(() => {
      setIsLoggingIn(false);
      if (onLogin) {
        onLogin({
          email: loginEmail,
          name: 'Budi Santoso',
          role: 'Admin Gudang',
        });
      }
      setLoginSuccessToast(true);
      setTimeout(() => setLoginSuccessToast(false), 3000);
    }, 500);
  };

  const filteredEquipment = equipmentList.filter((item) => {
    const matchSearch =
      item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.brand.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.category.toLowerCase().includes(searchQuery.toLowerCase());
    const matchCategory =
      !selectedCategory ||
      (selectedCategory === 'Tenda' && item.category.includes('Tenda')) ||
      (selectedCategory === 'Carrier' && item.category.includes('Carrier')) ||
      (selectedCategory === 'Cooking' && item.category.includes('Masak')) ||
      (selectedCategory === 'Sleeping' && item.category.includes('Sleeping')) ||
      (selectedCategory === 'Lighting' && item.category.includes('Lighting')) ||
      (selectedCategory === 'Aksesoris' && item.category.includes('Aksesoris'));
    return matchSearch && matchCategory;
  });

  const filteredOrders = orders.filter((o) => {
    const matchesStatus = orderFilter === 'Semua' || o.status === orderFilter;
    const matchesSearch =
      !searchQuery.trim() ||
      o.customerName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      o.receiptCode.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesStatus && matchesSearch;
  });

  const pendingCount = orders.filter((o) => o.status === 'Diajukan').length;

  return (
    <div className="w-full min-h-screen bg-[#f8fafc] flex flex-col text-[#27272a] font-sans text-[13px] leading-[1.5]">
      {/* ================================================================= */}
      {/* 1. COMPACT MINIMALIST TOP BAR (White surface + 1px #e9ebed border)*/}
      {/* ================================================================= */}
      <header className="sticky top-0 z-30 h-14 bg-white border-b border-[#e9ebed] px-4 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-[8px] bg-[#185c47] text-white flex items-center justify-center shrink-0">
            <Mountain className="w-4 h-4 stroke-[2.2]" />
          </div>
          <span className="text-[17px] font-bold tracking-[-0.5px] text-[#27272a] whitespace-nowrap">
            Sabana Adventure
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenCustomerCatalog}
            className="px-3 py-1.5 rounded-[7px] bg-[#e9f2ed] hover:brightness-95 text-[#185c47] text-xs font-semibold transition-all whitespace-nowrap cursor-pointer"
          >
            Katalog &amp; Resi
          </button>

          {onSwitchToDesktop && (
            <button
              type="button"
              onClick={onSwitchToDesktop}
              aria-label="Tampilan Desktop"
              className="w-9 h-9 rounded-[8px] border border-[#e9ebed] bg-white text-[#8a9099] hover:text-[#27272a] flex items-center justify-center transition-colors"
            >
              <Monitor className="w-4 h-4" />
            </button>
          )}
        </div>
      </header>

      {/* ================================================================= */}
      {/* 2. MAIN WORKSPACE CONTENT                                         */}
      {/* ================================================================= */}
      <main className="flex-1 pb-24 px-4 pt-3.5 space-y-4">
        {/* Clean Search Input */}
        <div className="relative">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#8a9099] pointer-events-none" />
          <input
            type="text"
            aria-label="Cari peralatan atau pesanan"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari tenda, carrier, atau kode resi..."
            className="w-full bg-white text-[#27272a] placeholder-[#8a9099] text-[13px] pl-9 pr-8 py-2.5 rounded-[8px] border border-[#e9ebed] focus:outline-none focus:border-[#185c47] transition-colors"
          />
          {searchQuery && (
            <button
              type="button"
              aria-label="Hapus pencarian"
              onClick={() => setSearchQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8a9099] hover:text-[#27272a] text-xs font-semibold"
            >
              ✕
            </button>
          )}
        </div>

        {/* =============================================================== */}
        {/* TAB 1: BERANDA                                                  */}
        {/* =============================================================== */}
        {activeTab === 'beranda' && (
          <div className="space-y-4">
            {/* Katalog Alat */}
            <section>
              <div className="flex items-center justify-between mb-2">
                <h2 className="text-[14px] font-semibold text-[#27272a]">Katalog Alat</h2>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCategory(null);
                    setActiveTab('stok');
                  }}
                  className="text-[#185c47] text-xs font-semibold flex items-center gap-0.5 cursor-pointer hover:underline"
                >
                  <span>Lihat semua</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="grid grid-cols-4 gap-2 text-center">
                {[
                  { key: 'Tenda', icon: Tent },
                  { key: 'Carrier', icon: Compass },
                  { key: 'Cooking', icon: Flame },
                  { key: 'Sleeping', icon: Moon },
                ].map(({ key, icon: Icon }) => {
                  const active = selectedCategory === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setSelectedCategory(active ? null : key)}
                      className={`flex flex-col items-center p-2.5 rounded-[11px] border transition-colors cursor-pointer min-h-[44px] ${
                        active
                          ? 'bg-[#e9f2ed] border-[#185c47] text-[#185c47]'
                          : 'bg-white border-[#e9ebed] text-[#27272a] hover:border-[#cfd4d9]'
                      }`}
                    >
                      <div
                        className={`w-9 h-9 rounded-[8px] flex items-center justify-center ${
                          active ? 'bg-white text-[#185c47]' : 'bg-[#f8fafc] text-[#185c47]'
                        }`}
                      >
                        <Icon className="w-4 h-4 stroke-[2]" />
                      </div>
                      <span className="text-[11px] font-medium mt-1.5">{key}</span>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* AI WA EXTRACT BANNER (Minimalist flat forest-tint surface) */}
            <section className="bg-white rounded-[11px] p-4 border border-[#e9ebed] space-y-2.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="bg-[#e9f2ed] text-[#185c47] text-[10px] font-semibold tracking-[0.5px] uppercase px-2 py-0.5 rounded-[6px] inline-flex items-center gap-1">
                    <Sparkles className="w-3 h-3" />
                    AI Ekstraksi Chat
                  </span>
                  <span className="text-[11px] text-[#8a9099]">Draf WhatsApp</span>
                </div>
              </div>

              <p className="text-[13px] text-[#27272a] leading-relaxed">
                &ldquo;Halo Sabana, sewa Tenda Dome 4P + 2 Matras foil tgl 12-14 Nov an Rangga&rdquo;
              </p>

              <div className="pt-2.5 border-t border-[#e9ebed] flex items-center justify-between">
                <span className="text-[11px] text-[#8a9099]">Draf siap dikonfirmasi ke Booking</span>
                <button
                  type="button"
                  onClick={() => {
                    if (onReviewAIDraft) {
                      onReviewAIDraft();
                    } else {
                      setIsAiExtractOpen(true);
                    }
                  }}
                  className="bg-[#185c47] hover:brightness-95 text-white font-semibold text-xs px-3 py-1.5 rounded-[7px] transition-all flex items-center gap-1 cursor-pointer"
                >
                  <span>Review</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </section>

            {/* Status Stok Real-Time */}
            <section>
              <div className="flex items-center justify-between mb-2">
                <h2 className="text-[14px] font-semibold text-[#27272a]">Status Stok Real-Time</h2>
                <span className="text-[#8a9099] text-[11px] font-medium">Gudang Utama</span>
              </div>

              <div className="bg-white rounded-[11px] border border-[#e9ebed] divide-y divide-[#e9ebed]">
                {filteredEquipment.slice(0, 4).map((item, idx) => {
                  const showInUse = idx === 1 && item.stockInUse > 0;
                  return (
                    <div key={item.id} className="p-3 flex items-center justify-between gap-2.5">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-9 h-9 rounded-[8px] bg-[#f8fafc] border border-[#e9ebed] text-[#185c47] flex items-center justify-center shrink-0">
                          {item.category.includes('Carrier') ? (
                            <Compass className="w-4 h-4 stroke-[1.8]" />
                          ) : item.category.includes('Masak') ? (
                            <Flame className="w-4 h-4 stroke-[1.8]" />
                          ) : item.category.includes('Sleeping') ? (
                            <Moon className="w-4 h-4 stroke-[1.8]" />
                          ) : (
                            <Tent className="w-4 h-4 stroke-[1.8]" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="text-[13px] font-semibold text-[#27272a] leading-tight truncate">
                            {item.name}
                          </div>
                          <div className="text-[11px] text-[#8a9099] mt-0.5 truncate tabular-nums">
                            {item.specifications?.capacity || item.brand} &middot; {formatRupiah(item.rentalPricePerDay)}/hr
                          </div>
                        </div>
                      </div>
                      <div className="shrink-0 tabular-nums">
                        {showInUse ? (
                          <span className="text-[11px] font-semibold text-[#b48a38] bg-[#faf6eb] px-2.5 py-1 rounded-[7px] inline-block">
                            Disewa: {item.stockInUse}
                          </span>
                        ) : (
                          <span className="text-[11px] font-semibold text-[#185c47] bg-[#e9f2ed] px-2.5 py-1 rounded-[7px] inline-block">
                            Ready: {item.stockReady}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Quick Action: Buka Katalog Pelanggan & Cek Resi */}
            <button
              type="button"
              onClick={onOpenCustomerCatalog}
              className="w-full bg-[#185c47] hover:brightness-95 text-white rounded-[11px] p-3.5 flex items-center justify-between transition-all cursor-pointer"
            >
              <div className="flex items-center gap-3 text-left">
                <div className="w-8 h-8 rounded-[8px] bg-white/15 flex items-center justify-center shrink-0">
                  <ShoppingBag className="w-4 h-4 text-white" />
                </div>
                <div>
                  <div className="text-[13px] font-semibold">Katalog Pelanggan &amp; Cek Resi</div>
                  <div className="text-[11px] text-white/80">Form booking online &amp; lacak status resi</div>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-white/80 shrink-0" />
            </button>
          </div>
        )}

        {/* =============================================================== */}
        {/* TAB 2: PESANAN                                                  */}
        {/* =============================================================== */}
        {activeTab === 'pesanan' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-[16px] font-bold text-[#27272a]">Manajemen Pesanan</h2>
                <p className="text-[11px] text-[#8a9099]">Alur status &amp; serah terima alat</p>
              </div>
              <button
                type="button"
                onClick={() => setIsAiExtractOpen(true)}
                className="px-3 py-1.5 rounded-[7px] bg-[#185c47] hover:brightness-95 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <Bot className="w-3.5 h-3.5" />
                <span>Ekstrak WA</span>
              </button>
            </div>

            {/* Status Filter Chips */}
            <div className="-mx-4 px-4 flex items-center gap-1.5 overflow-x-auto pb-1 text-xs font-medium scrollbar-none">
              {(['Semua', 'Diajukan', 'Booking', 'Disiapkan', 'Diambil', 'Dikembalikan'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setOrderFilter(st)}
                  className={`px-3 py-1.5 rounded-[7px] whitespace-nowrap transition-colors shrink-0 cursor-pointer ${
                    orderFilter === st
                      ? 'bg-[#185c47] text-white'
                      : 'bg-white text-[#8a9099] border border-[#e9ebed] hover:text-[#27272a]'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>

            {/* Orders List */}
            <div className="space-y-2.5">
              {filteredOrders.length === 0 ? (
                <div className="bg-white rounded-[11px] p-6 text-center border border-[#e9ebed] text-[#8a9099]">
                  <Package className="w-7 h-7 mx-auto mb-2 opacity-50" />
                  <p className="text-xs font-medium">Tidak ada pesanan pada status ini.</p>
                </div>
              ) : (
                filteredOrders.map((ord) => {
                  const statusStyles: Record<OrderStatus, string> = {
                    Diajukan: 'bg-[#faf6eb] text-[#b48a38]',
                    Booking: 'bg-[#e9f2ed] text-[#185c47]',
                    Disiapkan: 'bg-[#f4f5f6] text-[#27272a]',
                    Diambil: 'bg-[#e9f2ed] text-[#3d8967]',
                    Dikembalikan: 'bg-[#f4f5f6] text-[#87919b]',
                    Dibatalkan: 'bg-[#fdf2f2] text-[#b44646]',
                    Ditolak: 'bg-[#fdf2f2] text-[#b44646]',
                  };

                  return (
                    <div
                      key={ord.id}
                      className="bg-white rounded-[11px] p-3.5 border border-[#e9ebed] space-y-2.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <span className="text-[11px] font-mono font-semibold text-[#185c47] tabular-nums">
                            {ord.receiptCode}
                          </span>
                          <h4 className="text-[13px] font-semibold text-[#27272a] mt-0.5 truncate">
                            {ord.customerName}
                          </h4>
                        </div>
                        <span
                          className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-[6px] shrink-0 ${statusStyles[ord.status]}`}
                        >
                          {ord.status}
                        </span>
                      </div>

                      <div className="text-[11px] text-[#8a9099] space-y-1 pt-2 border-t border-[#e9ebed]">
                        <div className="flex items-center justify-between gap-2 tabular-nums">
                          <span>
                            {ord.pickupDate} &ndash; {ord.returnDate}
                          </span>
                          <span className="font-semibold text-[#27272a]">{formatRupiah(ord.totalAmount)}</span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span>Jaminan: {ord.guaranteeType}</span>
                          <span className="tabular-nums">{ord.customerPhone}</span>
                        </div>
                        <div className="text-[#27272a] font-medium pt-0.5">
                          {ord.items
                            .map((i) => `${i.name}${i.variant ? ` [${i.variant}]` : ''} (${i.qty}x)`)
                            .join(', ')}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 pt-1 flex-wrap">
                        {ord.status === 'Diajukan' && (
                          <>
                            <button
                              type="button"
                              onClick={() => onUpdateOrderStatus(ord.id, 'Booking')}
                              className="flex-1 bg-[#185c47] hover:brightness-95 text-white text-xs font-semibold py-2 rounded-[7px] transition-all cursor-pointer"
                            >
                              Terima Booking
                            </button>
                            <button
                              type="button"
                              onClick={() => onUpdateOrderStatus(ord.id, 'Ditolak')}
                              className="px-3 bg-white border border-[#e9ebed] hover:bg-[#fdf2f2] hover:text-[#b44646] text-[#8a9099] text-xs font-semibold py-2 rounded-[7px] transition-colors cursor-pointer"
                            >
                              Tolak
                            </button>
                            <button
                              type="button"
                              onClick={() => onUpdateOrderStatus(ord.id, 'Dibatalkan')}
                              className="px-3 bg-white border border-[#e9ebed] hover:bg-[#f8fafc] text-[#525866] text-xs font-semibold py-2 rounded-[7px] transition-colors cursor-pointer"
                            >
                              Batal
                            </button>
                          </>
                        )}

                        {ord.status === 'Booking' && (
                          <>
                            <button
                              type="button"
                              onClick={() => onUpdateOrderStatus(ord.id, 'Disiapkan')}
                              className="flex-1 bg-[#185c47] hover:brightness-95 text-white text-xs font-semibold py-2 rounded-[7px] transition-all cursor-pointer"
                            >
                              Siapkan Alat
                            </button>
                            <button
                              type="button"
                              onClick={() => onUpdateOrderStatus(ord.id, 'Dibatalkan')}
                              className="px-3 bg-white border border-[#e9ebed] hover:bg-[#fdf2f2] hover:text-[#b44646] text-[#8a9099] text-xs font-semibold py-2 rounded-[7px] transition-colors cursor-pointer"
                            >
                              Batalkan
                            </button>
                          </>
                        )}

                        {ord.status === 'Disiapkan' && (
                          <>
                            <button
                              type="button"
                              onClick={() => onUpdateOrderStatus(ord.id, 'Diambil')}
                              className="flex-1 bg-[#185c47] hover:brightness-95 text-white text-xs font-semibold py-2 rounded-[7px] transition-all cursor-pointer"
                            >
                              Serah Terima &amp; Catat Bayar
                            </button>
                            <button
                              type="button"
                              onClick={() => onUpdateOrderStatus(ord.id, 'Dibatalkan')}
                              className="px-3 bg-white border border-[#e9ebed] hover:bg-[#fdf2f2] hover:text-[#b44646] text-[#8a9099] text-xs font-semibold py-2 rounded-[7px] transition-colors cursor-pointer"
                            >
                              Batalkan
                            </button>
                          </>
                        )}

                        {ord.status === 'Diambil' && (
                          <button
                            type="button"
                            onClick={() => onOpenReturnModal(ord)}
                            className="flex-1 bg-[#faf6eb] border border-[#e8dcb9] text-[#b48a38] hover:brightness-95 text-xs font-semibold py-2 rounded-[7px] transition-all flex items-center justify-center gap-1 cursor-pointer"
                          >
                            <span>Inspeksi Pengembalian</span>
                            <ChevronRight className="w-3.5 h-3.5" />
                          </button>
                        )}

                        {ord.status === 'Dikembalikan' && (
                          <div className="w-full text-center text-[11px] font-medium text-[#87919b] py-1.5 bg-[#f8fafc] rounded-[7px]">
                            Transaksi selesai &amp; kondisi diperiksa
                          </div>
                        )}

                        {(ord.status === 'Dibatalkan' || ord.status === 'Ditolak') && (
                          <div className="w-full text-center text-[11px] font-medium text-[#b44646] py-1.5 bg-[#fdf2f2] rounded-[7px]">
                            Pesanan {ord.status}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}

        {/* =============================================================== */}
        {/* TAB 3: STOK                                                     */}
        {/* =============================================================== */}
        {activeTab === 'stok' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-[16px] font-bold text-[#27272a]">Manajemen Stok Alat</h2>
                <p className="text-[11px] text-[#8a9099]">Ketersediaan &amp; kondisi inventaris</p>
              </div>
              {onOpenAddModal && (
                <button
                  type="button"
                  onClick={onOpenAddModal}
                  className="px-3 py-1.5 rounded-[7px] bg-[#185c47] hover:brightness-95 text-white text-xs font-semibold flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Tambah Alat</span>
                </button>
              )}
            </div>

            {/* Category Pills */}
            <div className="-mx-4 px-4 flex items-center gap-1.5 overflow-x-auto pb-1 text-xs font-medium scrollbar-none">
              {([null, 'Tenda', 'Carrier', 'Cooking', 'Sleeping', 'Lighting', 'Aksesoris'] as const).map((cat) => (
                <button
                  key={cat || 'all'}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3 py-1.5 rounded-[7px] whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    selectedCategory === cat
                      ? 'bg-[#185c47] text-white'
                      : 'bg-white text-[#8a9099] border border-[#e9ebed]'
                  }`}
                >
                  {cat || 'Semua Kategori'}
                </button>
              ))}
            </div>

            {/* Equipment Cards */}
            <div className="space-y-2.5">
              {filteredEquipment.map((eq) => (
                <div
                  key={eq.id}
                  className="bg-white rounded-[11px] p-3.5 border border-[#e9ebed] space-y-3"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-14 h-14 rounded-[8px] overflow-hidden bg-[#f8fafc] border border-[#e9ebed] shrink-0">
                      <img
                        src={eq.imageUrl}
                        alt={eq.name}
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          (e.currentTarget as HTMLImageElement).src = '/assets/products/tenda_catalog.jpg';
                        }}
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] font-medium text-[#8a9099]">
                          {eq.brand} &middot; {eq.category}
                        </span>
                        <span className="text-xs font-bold text-[#27272a] tabular-nums">
                          {formatRupiah(eq.rentalPricePerDay)}
                          <span className="text-[10px] font-normal text-[#8a9099]">/hr</span>
                        </span>
                      </div>
                      <h4 className="text-[13px] font-semibold text-[#27272a] truncate mt-0.5">{eq.name}</h4>
                    </div>
                  </div>

                  {/* Stock Breakdown (8 Kondisi per Diagram Hal. 5) */}
                  <div className="grid grid-cols-4 gap-1.5 text-center text-[10px] tabular-nums">
                    <div className="bg-[#e9f2ed] text-[#185c47] p-1.5 rounded-[7px] font-semibold">
                      <div>Ready</div>
                      <div className="text-xs font-bold">{eq.stockReady}</div>
                    </div>
                    <div className="bg-[#f8fafc] border border-[#e9ebed] text-[#27272a] p-1.5 rounded-[7px] font-semibold">
                      <div>Siap/Sewa</div>
                      <div className="text-xs font-bold">{(eq.stockPrepared || 0) + eq.stockInUse}</div>
                    </div>
                    <div className="bg-[#faf6eb] text-[#b48a38] p-1.5 rounded-[7px] font-semibold">
                      <div>Kotor/Cuci</div>
                      <div className="text-xs font-bold">{eq.stockDirty + (eq.stockWashing || 0)}</div>
                    </div>
                    <div className="bg-[#fdf2f2] text-[#b44646] p-1.5 rounded-[7px] font-semibold">
                      <div>Rusak/Servis</div>
                      <div className="text-xs font-bold">{eq.stockDamaged + (eq.stockRepairing || 0)}</div>
                    </div>
                  </div>

                  {/* Warehouse Condition Actions */}
                  {onUpdateCondition && (
                    <div className="grid grid-cols-3 gap-1.5 text-[11px] font-medium">
                      <button
                        type="button"
                        onClick={() => onUpdateCondition(eq, eq.stockDirty > 0 ? 'kotorToCuci' : 'markDirtyToWash')}
                        disabled={eq.stockDirty === 0 && eq.stockReady === 0}
                        className="py-1.5 px-2 rounded-[7px] bg-white hover:bg-[#faf6eb] text-[#b48a38] border border-[#e9ebed] flex items-center justify-center gap-1 cursor-pointer transition-colors disabled:opacity-40"
                      >
                        <RotateCw className="w-3 h-3" />
                        <span>{eq.stockDirty > 0 ? 'Cuci' : 'Kotor'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onUpdateCondition(eq, eq.stockDamaged > 0 ? 'rusakToPerbaiki' : 'markDamagedToRepair')}
                        disabled={eq.stockDamaged === 0 && eq.stockReady + eq.stockDirty === 0}
                        className="py-1.5 px-2 rounded-[7px] bg-white hover:bg-[#fdf2f2] text-[#b44646] border border-[#e9ebed] flex items-center justify-center gap-1 cursor-pointer transition-colors disabled:opacity-40"
                      >
                        <Wrench className="w-3 h-3" />
                        <span>Servis</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateCondition(
                            eq,
                            (eq.stockWashing || 0) > 0
                              ? 'cuciToReady'
                              : (eq.stockRepairing || 0) > 0
                              ? 'perbaikiToReady'
                              : 'markCleanToReady'
                          )
                        }
                        disabled={
                          (eq.stockWashing || 0) + (eq.stockRepairing || 0) + eq.stockDirty + eq.stockDamaged === 0
                        }
                        className="py-1.5 px-2 rounded-[7px] bg-[#e9f2ed] hover:brightness-95 text-[#185c47] flex items-center justify-center gap-1 cursor-pointer transition-all disabled:opacity-40"
                      >
                        <CheckCircle2 className="w-3 h-3" />
                        <span>Siap Sewa</span>
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* =============================================================== */}
        {/* TAB 4: PROFIL & LOGIN                                           */}
        {/* =============================================================== */}
        {activeTab === 'profil' && (
          <div>
            {currentUser ? (
              <div className="space-y-3">
                <div className="bg-white rounded-[11px] p-4 border border-[#e9ebed]">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-full bg-[#e9f2ed] text-[#185c47] flex items-center justify-center font-bold shrink-0">
                      <User className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded-[6px] bg-[#e9f2ed] text-[#185c47]">
                        {currentUser.role}
                      </span>
                      <h3 className="text-[15px] font-bold text-[#27272a] mt-1 truncate">{currentUser.name}</h3>
                      <p className="text-xs text-[#8a9099] truncate">{currentUser.email}</p>
                    </div>
                  </div>
                  <div className="mt-3 pt-3 border-t border-[#e9ebed] flex items-center justify-between text-[11px] text-[#8a9099]">
                    <span>Outlet: Gudang Jombor Sleman</span>
                    <span className="font-semibold text-[#3d8967]">Aktif</span>
                  </div>
                </div>

                <div className="bg-white rounded-[11px] border border-[#e9ebed] divide-y divide-[#e9ebed] overflow-hidden text-xs">
                  {onSwitchToDesktop && (
                    <button
                      type="button"
                      onClick={onSwitchToDesktop}
                      className="w-full px-4 py-3 text-left flex items-center justify-between hover:bg-[#f8fafc] transition-colors cursor-pointer"
                    >
                      <div className="flex items-center gap-2.5 font-medium text-[#27272a]">
                        <Monitor className="w-4 h-4 text-[#185c47]" />
                        <span>Tampilan Desktop</span>
                      </div>
                      <ChevronRight className="w-4 h-4 text-[#8a9099]" />
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={onOpenCustomerCatalog}
                    className="w-full px-4 py-3 text-left flex items-center justify-between hover:bg-[#f8fafc] transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5 font-medium text-[#27272a]">
                      <ShoppingBag className="w-4 h-4 text-[#185c47]" />
                      <span>Katalog Pelanggan &amp; Lacak Resi</span>
                    </div>
                    <ChevronRight className="w-4 h-4 text-[#8a9099]" />
                  </button>

                  {onSwitchToLogin && (
                    <button
                      type="button"
                      onClick={onSwitchToLogin}
                      className="w-full px-4 py-3 text-left flex items-center justify-between hover:bg-[#f8fafc] transition-colors cursor-pointer"
                    >
                      <div className="flex items-center gap-2.5 font-medium text-[#27272a]">
                        <Lock className="w-4 h-4 text-[#185c47]" />
                        <span>Halaman Login Portal</span>
                      </div>
                      <ChevronRight className="w-4 h-4 text-[#8a9099]" />
                    </button>
                  )}

                  {onLogout && (
                    <button
                      type="button"
                      onClick={onLogout}
                      className="w-full px-4 py-3 text-left flex items-center justify-between hover:bg-[#fdf2f2] text-[#b44646] transition-colors cursor-pointer"
                    >
                      <div className="flex items-center gap-2.5 font-semibold">
                        <LogOut className="w-4 h-4" />
                        <span>Keluar dari Akun</span>
                      </div>
                      <ChevronRight className="w-4 h-4 opacity-60" />
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <div className="bg-white rounded-[11px] p-5 border border-[#e9ebed] space-y-4">
                <div>
                  <h3 className="text-[18px] font-bold text-[#27272a]">Masuk ke Sabana</h3>
                  <p className="text-xs text-[#8a9099] mt-1">
                    Kelola transaksi rental alat outdoor dengan cepat dan terstruktur.
                  </p>
                </div>

                {loginSuccessToast && (
                  <div className="bg-[#e9f2ed] text-[#185c47] text-xs font-semibold p-2.5 rounded-[8px] flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>Berhasil masuk ke akun admin.</span>
                  </div>
                )}

                <form onSubmit={handleMobileLogin} className="space-y-3">
                  <div>
                    <label htmlFor="mobile-email" className="block text-xs font-semibold text-[#27272a] mb-1">
                      Email
                    </label>
                    <div className="relative">
                      <Mail className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#8a9099]" />
                      <input
                        id="mobile-email"
                        type="email"
                        required
                        value={loginEmail}
                        onChange={(e) => setLoginEmail(e.target.value)}
                        placeholder="Masukkan email Anda"
                        className="w-full text-xs pl-9 pr-3 py-2.5 bg-[#f8fafc] border border-[#e9ebed] rounded-[8px] focus:bg-white focus:outline-none focus:border-[#185c47]"
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="mobile-password" className="block text-xs font-semibold text-[#27272a] mb-1">
                      Kata Sandi
                    </label>
                    <div className="relative">
                      <Lock className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#8a9099]" />
                      <input
                        id="mobile-password"
                        type={showPassword ? 'text' : 'password'}
                        required
                        value={loginPassword}
                        onChange={(e) => setLoginPassword(e.target.value)}
                        placeholder="Masukkan kata sandi"
                        className="w-full text-xs pl-9 pr-9 py-2.5 bg-[#f8fafc] border border-[#e9ebed] rounded-[8px] focus:bg-white focus:outline-none focus:border-[#185c47]"
                      />
                      <button
                        type="button"
                        aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8a9099] hover:text-[#27272a]"
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-xs">
                    <label className="flex items-center gap-2 cursor-pointer text-[#8a9099]">
                      <input
                        type="checkbox"
                        checked={rememberMe}
                        onChange={(e) => setRememberMe(e.target.checked)}
                        className="w-3.5 h-3.5 rounded-[4px] border-[#e9ebed] accent-[#185c47]"
                      />
                      <span>Ingat saya</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => onSwitchToLogin?.()}
                      className="font-semibold text-[#185c47] hover:underline cursor-pointer"
                    >
                      Lupa password?
                    </button>
                  </div>

                  <button
                    type="submit"
                    disabled={isLoggingIn}
                    className="w-full bg-[#185c47] hover:brightness-95 text-white text-xs font-semibold py-2.5 rounded-[7px] transition-all flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <span>{isLoggingIn ? 'Memproses...' : 'Masuk ke Sabana Admin'}</span>
                    {!isLoggingIn && <ArrowRight className="w-4 h-4" />}
                  </button>
                </form>
              </div>
            )}
          </div>
        )}
      </main>

      {/* ================================================================= */}
      {/* 3. FIXED BOTTOM NAVIGATION BAR (Minimalist #ffffff + #185c47)     */}
      {/* ================================================================= */}
      <nav
        aria-label="Navigasi Utama Mobile"
        className="fixed bottom-0 left-0 right-0 z-40 h-[60px] bg-white border-t border-[#e9ebed]"
      >
        <div className="grid grid-cols-4 h-full px-2 max-w-[480px] mx-auto">
          {[
            { id: 'beranda', label: 'Beranda', icon: Tent },
            { id: 'pesanan', label: 'Pesanan', icon: Package, badge: pendingCount },
            { id: 'stok', label: 'Stok', icon: Layers },
            { id: 'profil', label: 'Profil', icon: User },
          ].map(({ id, label, icon: Icon, badge }) => {
            const isActive = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id as typeof activeTab)}
                aria-current={isActive ? 'page' : undefined}
                className={`relative flex flex-col items-center justify-center transition-colors duration-75 cursor-pointer ${
                  isActive ? 'text-[#185c47] font-semibold' : 'text-[#8a9099] hover:text-[#27272a]'
                }`}
              >
                {isActive && <span className="absolute top-0 w-7 h-0.5 rounded-full bg-[#185c47]" />}
                <div className="relative">
                  <Icon className={`w-5 h-5 ${isActive ? 'stroke-[2.2]' : 'stroke-[1.7]'}`} />
                  {badge && badge > 0 ? (
                    <span className="absolute -top-1 -right-2 w-4 h-4 bg-[#b48a38] text-white text-[9px] font-bold rounded-full flex items-center justify-center tabular-nums">
                      {badge}
                    </span>
                  ) : null}
                </div>
                <span className="text-[10px] mt-1 tracking-[0.2px]">{label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* ================================================================= */}
      {/* 4. MOBILE AI WA EXTRACT MODAL                                     */}
      {/* ================================================================= */}
      {isAiExtractOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/35 backdrop-blur-[4px] p-0 sm:p-4"
        >
          <div className="bg-white w-full max-w-md rounded-t-[16px] sm:rounded-[16px] p-5 shadow-[0_24px_80px_#16382725] border border-[#e9ebed] space-y-3.5">
            <div className="flex items-center justify-between border-b border-[#e9ebed] pb-2.5">
              <div>
                <h3 className="text-[14px] font-semibold text-[#27272a]">Ekstraksi Chat WhatsApp AI</h3>
                <p className="text-[11px] text-[#8a9099]">Ubah chat menjadi draf pesanan Booking</p>
              </div>
              <button
                type="button"
                aria-label="Tutup Ekstraksi AI"
                onClick={() => setIsAiExtractOpen(false)}
                className="w-8 h-8 rounded-[8px] hover:bg-[#f8fafc] text-[#8a9099] flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label htmlFor="mobile-wa-chat" className="block text-xs font-semibold text-[#27272a] mb-1">
                Tempel Chat Pelanggan
              </label>
              <textarea
                id="mobile-wa-chat"
                rows={3}
                value={aiChatText}
                onChange={(e) => setAiChatText(e.target.value)}
                className="w-full text-xs p-3 rounded-[8px] border border-[#e9ebed] bg-[#f8fafc] focus:bg-white focus:outline-none focus:border-[#185c47]"
              />
            </div>

            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => setIsAiExtractOpen(false)}
                className="px-4 py-2 rounded-[7px] border border-[#e9ebed] text-xs font-semibold text-[#8a9099] hover:text-[#27272a]"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  const parsed = parseWhatsAppChatAI(aiChatText);
                  const newOrder: OrderRecord = {
                    id: `ord-ai-${Date.now()}`,
                    receiptCode: `SB-WA-${Math.floor(1000 + Math.random() * 9000)}`,
                    customerName: parsed.customerName || 'Pelanggan WA',
                    customerPhone: parsed.customerPhone || '0812-0000-0000',
                    customerOrigin: 'Chat WhatsApp',
                    pickupDate: parsed.pickupDate,
                    returnDate: parsed.returnDate,
                    guaranteeType: 'KTP',
                    items: parsed.items.map((it, i) => ({
                      id: `ai-it-${i}`,
                      equipmentId: 'eq-1',
                      name: it.name,
                      qty: it.qty,
                      pricePerDay: it.pricePerDay,
                    })),
                    status: 'Booking',
                    source: 'whatsapp-ai',
                    totalAmount: parsed.items.reduce((sum, it) => sum + it.qty * it.pricePerDay * 2, 0),
                    paymentRecorded: false,
                    notes: 'Hasil ekstraksi cepat AI WhatsApp (Mobile).',
                    createdAt: new Date().toISOString(),
                  };
                  onCreateOrderFromAI?.(newOrder);
                  setIsAiExtractOpen(false);
                  setActiveTab('pesanan');
                }}
                className="flex-1 py-2 rounded-[7px] bg-[#185c47] hover:brightness-95 text-white text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Ekstrak &amp; Simpan Booking</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
