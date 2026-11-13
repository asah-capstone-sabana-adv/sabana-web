import React, { useState } from 'react';
import {
  X,
  ShoppingBag,
  Search,
  CheckCircle2,
  Calendar,
  User,
  Phone,
  MapPin,
  Shield,
  ArrowRight,
  Package,
  Clock,
  Sparkles,
  AlertCircle,
  Copy,
  Check,
  Tent,
} from 'lucide-react';
import { formatRupiah } from '../../utils/rentalAuth';
import { calculateRentalDays } from '../../utils/dashboardLogic';
import {
  type DetailedStockItem,
  type OrderRecord,
  type OrderItem,
  checkEquipmentAvailability,
  createCustomerCatalogOrder,
} from '../../utils/systemDiagramLogic';

interface CustomerCatalogModalProps {
  isOpen: boolean;
  onClose: () => void;
  stockItems: DetailedStockItem[];
  allOrders: OrderRecord[];
  onAddNewOrder: (order: OrderRecord) => void;
}

export const CustomerCatalogModal: React.FC<CustomerCatalogModalProps> = ({
  isOpen,
  onClose,
  stockItems,
  allOrders,
  onAddNewOrder,
}) => {
  // Active Tab: 'catalog' (Pilih item & booking) vs 'check-resi' (Input kode resi)
  const [activeTab, setActiveTab] = useState<'catalog' | 'check-resi'>('catalog');

  // Search in catalog
  const [catalogSearch, setCatalogSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('Semua');

  // Cart state & per-item selected variant (Page 2: Pilih ukuran atau warna jika ada)
  const [cart, setCart] = useState<{ item: DetailedStockItem; variant?: string; qty: number }[]>([]);
  const [selectedVariants, setSelectedVariants] = useState<Record<string, string>>({});
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);

  // Form Booking Data (Diagram Page 2: nama, WhatsApp, asal, tanggal sewa, jaminan)
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerOrigin, setCustomerOrigin] = useState('');
  const [pickupDate, setPickupDate] = useState('2026-11-15');
  const [returnDate, setReturnDate] = useState('2026-11-17');
  const [guaranteeType, setGuaranteeType] = useState<'KTP' | 'SIM' | 'Kartu Mahasiswa' | 'Paspor'>('KTP');
  const [notes, setNotes] = useState('');

  // Generated Order Success Modal
  const [createdOrder, setCreatedOrder] = useState<OrderRecord | null>(null);
  const [copiedResi, setCopiedResi] = useState(false);

  // Check Resi Tab state
  const [searchResiCode, setSearchResiCode] = useState('');
  const [searchedOrder, setSearchedOrder] = useState<OrderRecord | null>(null);
  const [resiNotFound, setResiNotFound] = useState(false);

  // Inline non-blocking feedback banner (replaces window.alert)
  const [inlineAlert, setInlineAlert] = useState<string | null>(null);

  if (!isOpen) return null;

  const showInlineAlert = (msg: string) => {
    setInlineAlert(msg);
    setTimeout(() => setInlineAlert(null), 3500);
  };

  const rentalDays = calculateRentalDays(pickupDate, returnDate);

  const cartTotalAmount = cart.reduce(
    (acc, curr) => acc + curr.item.rentalPricePerDay * curr.qty * rentalDays,
    0
  );

  const getActiveVariant = (item: DetailedStockItem) => {
    if (!item.variants || item.variants.length === 0) return undefined;
    return selectedVariants[item.id] || item.variants[0];
  };

  const getTotalQtyInCartForItem = (itemId: string) =>
    cart.filter((c) => c.item.id === itemId).reduce((sum, c) => sum + c.qty, 0);

  const handleAddToCart = (item: DetailedStockItem) => {
    const variant = getActiveVariant(item);
    const totalCurrentQty = getTotalQtyInCartForItem(item.id);
    const availability = checkEquipmentAvailability(item, totalCurrentQty + 1);

    if (!availability.available) {
      showInlineAlert(`Stok tidak mencukupi: ${availability.message}`);
      return;
    }

    setInlineAlert(null);
    const existing = cart.find(
      (c) => c.item.id === item.id && (c.variant || '') === (variant || '')
    );
    if (existing) {
      setCart(
        cart.map((c) =>
          c.item.id === item.id && (c.variant || '') === (variant || '')
            ? { ...c, qty: c.qty + 1 }
            : c
        )
      );
    } else {
      setCart([...cart, { item, variant, qty: 1 }]);
    }
  };

  const handleUpdateCartQty = (id: string, variant: string | undefined, delta: number) => {
    const target = cart.find(
      (c) => c.item.id === id && (c.variant || '') === (variant || '')
    );
    if (!target) return;

    if (delta > 0) {
      const totalCurrentQty = getTotalQtyInCartForItem(id);
      const availability = checkEquipmentAvailability(target.item, totalCurrentQty + 1);
      if (!availability.available) {
        showInlineAlert(availability.message);
        return;
      }
    }

    setInlineAlert(null);
    const newQty = target.qty + delta;
    if (newQty <= 0) {
      setCart(
        cart.filter((c) => !(c.item.id === id && (c.variant || '') === (variant || '')))
      );
    } else {
      setCart(
        cart.map((c) =>
          c.item.id === id && (c.variant || '') === (variant || '')
            ? { ...c, qty: newQty }
            : c
        )
      );
    }
  };

  const handleSubmitBooking = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName.trim() || !customerPhone.trim() || !customerOrigin.trim()) {
      showInlineAlert('Lengkapi Nama, Nomor WhatsApp, dan Asal Kota.');
      return;
    }
    if (cart.length === 0) {
      showInlineAlert('Keranjang sewa masih kosong. Pilih peralatan terlebih dahulu.');
      return;
    }

    const orderItems: OrderItem[] = cart.map((c) => ({
      id: `oi-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      equipmentId: c.item.id,
      name: c.item.name,
      variant: c.variant,
      qty: c.qty,
      pricePerDay: c.item.rentalPricePerDay,
    }));

    const newOrder = createCustomerCatalogOrder({
      customerName: customerName.trim(),
      customerPhone: customerPhone.trim(),
      customerOrigin: customerOrigin.trim(),
      pickupDate,
      returnDate,
      guaranteeType,
      items: orderItems,
      notes: notes.trim(),
      totalAmount: cartTotalAmount,
    });

    onAddNewOrder(newOrder);
    setCreatedOrder(newOrder);
    setCart([]);
    setIsCheckoutOpen(false);
    setInlineAlert(null);
  };

  const handleSearchResi = (codeToSearch?: string) => {
    const code = (codeToSearch || searchResiCode).trim().toUpperCase();
    if (!code) return;

    const found = allOrders.find(
      (o) => o.receiptCode.toUpperCase() === code || o.id.toUpperCase() === code
    );

    if (found) {
      setSearchedOrder(found);
      setResiNotFound(false);
    } else {
      setSearchedOrder(null);
      setResiNotFound(true);
    }
  };

  const handleCopyResi = (code: string) => {
    navigator.clipboard.writeText(code);
    setCopiedResi(true);
    setTimeout(() => setCopiedResi(false), 2000);
  };

  const categories = ['Semua', 'Tenda Domes', 'Carrier & Tas', 'Alat Masak & Kompor', 'Sleeping Bag & Matras', 'Penerangan / Lighting', 'Aksesoris Pendakian'];

  const filteredItems = stockItems.filter((it) => {
    if (selectedCategory !== 'Semua' && it.category !== selectedCategory) return false;
    if (catalogSearch.trim()) {
      const q = catalogSearch.toLowerCase();
      return (
        it.name.toLowerCase().includes(q) ||
        it.category.toLowerCase().includes(q) ||
        it.brand.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-[#163827]/35 backdrop-blur-[4px]"
    >
      <div className="bg-white rounded-[16px] max-w-5xl w-full h-[92vh] max-h-[850px] shadow-[0_24px_80px_#16382725] border border-[#e9ebed] flex flex-col overflow-hidden">
        {/* Header Modal Katalog Pelanggan */}
        <header className="px-6 py-4 bg-[#185c47] text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-[8px] bg-white/10 flex items-center justify-center text-white">
              <Tent className="w-4 h-4" />
            </div>
            <div>
              <div className="font-bold text-[15px] tracking-tight">
                Sabana Adventure &bull; Katalog Pelanggan
              </div>
              <p className="text-xs text-white/80">
                Cek stok real-time, ajukan booking online, dan lacak status kode resi.
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="w-9 h-9 rounded-[7px] bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors cursor-pointer"
            title="Tutup Katalog"
          >
            <X className="w-4 h-4" />
          </button>
        </header>

        {/* Tab Switcher */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-6 pt-3 border-b border-[#e9ebed] bg-[#f8fafc] shrink-0">
          <div className="flex gap-2">
            <button
              onClick={() => setActiveTab('catalog')}
              className={`pb-3 px-4 text-xs font-semibold border-b-2 flex items-center gap-2 transition-colors cursor-pointer ${
                activeTab === 'catalog'
                  ? 'border-[#185c47] text-[#185c47] bg-white rounded-t-[8px]'
                  : 'border-transparent text-[#8a9099] hover:text-[#27272a]'
              }`}
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              <span>Katalog &amp; Booking Online</span>
            </button>

            <button
              onClick={() => setActiveTab('check-resi')}
              className={`pb-3 px-4 text-xs font-semibold border-b-2 flex items-center gap-2 transition-colors cursor-pointer ${
                activeTab === 'check-resi'
                  ? 'border-[#185c47] text-[#185c47] bg-white rounded-t-[8px]'
                  : 'border-transparent text-[#8a9099] hover:text-[#27272a]'
              }`}
            >
              <Search className="w-3.5 h-3.5" />
              <span>Cek Kode Resi</span>
            </button>
          </div>

          {activeTab === 'catalog' && (
            <button
              onClick={() => setIsCheckoutOpen(true)}
              className="mb-2 px-3.5 py-1.5 rounded-[7px] bg-[#185c47] hover:bg-[#134938] text-white text-xs font-semibold flex items-center gap-2 transition-colors cursor-pointer tabular-nums"
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              <span>Keranjang ({cart.reduce((a, b) => a + b.qty, 0)})</span>
            </button>
          )}
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 bg-[#f8fafc] space-y-4">
          {inlineAlert && (
            <div className="p-3 rounded-[8px] bg-[#fdf2f2] border border-[#f2cfcf] text-[#b44646] text-xs font-medium flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{inlineAlert}</span>
            </div>
          )}

          {/* TAB 1: KATALOG ALAT */}
          {activeTab === 'catalog' && (
            <div className="space-y-5">
              <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
                <div className="relative w-full sm:w-72">
                  <Search className="w-3.5 h-3.5 text-[#a0a5ac] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={catalogSearch}
                    onChange={(e) => setCatalogSearch(e.target.value)}
                    placeholder="Cari tenda, carrier, kompor..."
                    className="w-full pl-9 pr-3 py-2 bg-white rounded-[8px] border border-[#e9ebed] text-xs text-[#27272a] placeholder-[#a0a5ac] focus:outline-none focus:border-[#185c47]"
                  />
                </div>

                <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto pb-1 scrollbar-none">
                  {categories.map((cat) => (
                    <button
                      key={cat}
                      onClick={() => setSelectedCategory(cat)}
                      className={`px-3 py-1.5 rounded-[7px] text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                        selectedCategory === cat
                          ? 'bg-[#185c47] text-white'
                          : 'bg-white border border-[#e9ebed] text-[#525866] hover:bg-[#f8fafc]'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredItems.map((item) => {
                  const activeVariant = getActiveVariant(item);
                  const availability = checkEquipmentAvailability(item, 1);
                  const inCart = cart.find(
                    (c) => c.item.id === item.id && (c.variant || '') === (activeVariant || '')
                  );

                  return (
                    <div
                      key={item.id}
                      className="bg-white rounded-[11px] border border-[#e9ebed] p-4 flex flex-col justify-between hover:border-[#cdd4da] transition-colors"
                    >
                      <div className="space-y-2.5">
                        <div className="aspect-4/3 w-full rounded-[8px] bg-[#f8fafc] overflow-hidden relative border border-[#e9ebed] flex items-center justify-center">
                          {item.imageUrl ? (
                            <img
                              src={item.imageUrl}
                              alt={item.name}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="text-[#a0a5ac] flex flex-col items-center">
                              <Tent className="w-7 h-7 text-[#185c47]/60" />
                              <span className="text-[10px] mt-1 font-medium">{item.category}</span>
                            </div>
                          )}

                          <div className="absolute top-2 right-2">
                            {item.stockReady > 0 ? (
                              <span className="px-2 py-0.5 rounded-[6px] text-[10px] font-semibold bg-[#e9f2ed] text-[#185c47] border border-[#cde0d6] tabular-nums">
                                Ready: {item.stockReady}
                              </span>
                            ) : (
                              <span className="px-2 py-0.5 rounded-[6px] text-[10px] font-semibold bg-[#fdf2f2] text-[#b44646] border border-[#f2cfcf]">
                                Habis
                              </span>
                            )}
                          </div>
                        </div>

                        <div>
                          <span className="text-[10px] font-semibold text-[#185c47] uppercase tracking-[1px]">
                            {item.brand} &bull; {item.category}
                          </span>
                          <h3 className="text-[14px] font-semibold text-[#27272a] leading-snug mt-0.5">
                            {item.name}
                          </h3>
                        </div>

                        <div className="text-[14px] font-bold text-[#27272a] tabular-nums">
                          {formatRupiah(item.rentalPricePerDay)}{' '}
                          <span className="text-[11px] font-normal text-[#8a9099]">/ hari</span>
                        </div>

                        {/* Pilih Ukuran / Warna (Diagram Hal. 2: Pilih ukuran atau warna jika ada) */}
                        {item.variants && item.variants.length > 0 && (
                          <div className="space-y-1 pt-1">
                            <span className="text-[10px] font-semibold text-[#8a9099] uppercase tracking-[0.8px] block">
                              Pilih Ukuran / Warna
                            </span>
                            <div className="flex flex-wrap gap-1">
                              {item.variants.map((v) => {
                                const isPicked = activeVariant === v;
                                return (
                                  <button
                                    key={v}
                                    type="button"
                                    onClick={() =>
                                      setSelectedVariants((prev) => ({ ...prev, [item.id]: v }))
                                    }
                                    className={`px-2 py-1 rounded-[6px] text-[10px] font-semibold border transition-colors cursor-pointer ${
                                      isPicked
                                        ? 'bg-[#e9f2ed] text-[#185c47] border-[#185c47]'
                                        : 'bg-[#f8fafc] text-[#525866] border-[#e9ebed] hover:border-[#cdd4da]'
                                    }`}
                                  >
                                    {v}
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        )}
                      </div>

                      <div className="pt-3 mt-3 border-t border-[#e9ebed] flex items-center justify-between">
                        {inCart ? (
                          <div className="flex items-center gap-2 border border-[#cde0d6] bg-[#e9f2ed] rounded-[7px] p-1">
                            <button
                              onClick={() => handleUpdateCartQty(item.id, activeVariant, -1)}
                              aria-label={`Kurangi ${item.name}`}
                              className="w-6 h-6 rounded-[5px] bg-white border border-[#e9ebed] text-[#27272a] font-bold hover:bg-[#f8fafc] flex items-center justify-center text-xs cursor-pointer"
                            >
                              -
                            </button>
                            <span className="font-bold text-xs tabular-nums w-5 text-center text-[#185c47]">
                              {inCart.qty}
                            </span>
                            <button
                              onClick={() => handleUpdateCartQty(item.id, activeVariant, 1)}
                              aria-label={`Tambah ${item.name}`}
                              className="w-6 h-6 rounded-[5px] bg-[#185c47] text-white font-bold hover:bg-[#134938] flex items-center justify-center text-xs cursor-pointer"
                            >
                              +
                            </button>
                          </div>
                        ) : (
                          <button
                            onClick={() => handleAddToCart(item)}
                            disabled={!availability.available}
                            className="w-full py-2 px-3 rounded-[7px] bg-[#185c47] hover:bg-[#134938] disabled:bg-[#f4f5f6] disabled:text-[#a0a5ac] text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                          >
                            <ShoppingBag className="w-3.5 h-3.5" />
                            <span>{availability.available ? 'Pilih Alat' : 'Tidak Tersedia'}</span>
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 2: CEK KODE RESI */}
          {activeTab === 'check-resi' && (
            <div className="max-w-2xl mx-auto space-y-5">
              <div className="bg-white p-5 rounded-[11px] border border-[#e9ebed] space-y-3">
                <div className="flex items-center gap-2">
                  <Search className="w-4 h-4 text-[#185c47]" />
                  <h3 className="text-[14px] font-semibold text-[#27272a]">
                    Lacak Status Booking
                  </h3>
                </div>
                <p className="text-xs text-[#8a9099]">
                  Masukkan Kode Resi reservasi Anda (contoh format: SB-RES-XXXX).
                </p>

                <div className="flex gap-2">
                  <input
                    type="text"
                    value={searchResiCode}
                    onChange={(e) => setSearchResiCode(e.target.value)}
                    placeholder="Contoh: SB-RES-2041"
                    className="flex-1 px-3.5 py-2.5 rounded-[8px] border border-[#e9ebed] bg-[#f8fafc] focus:bg-white font-mono text-xs uppercase font-bold text-[#27272a] focus:outline-none focus:border-[#185c47]"
                  />
                  <button
                    onClick={() => handleSearchResi()}
                    className="px-5 py-2.5 bg-[#185c47] hover:bg-[#134938] text-white rounded-[7px] text-xs font-semibold transition-colors cursor-pointer"
                  >
                    Cek Resi
                  </button>
                </div>

                <div className="pt-1 flex items-center gap-2 flex-wrap">
                  <span className="text-[11px] text-[#8a9099]">Contoh Resi:</span>
                  {allOrders.slice(0, 4).map((ord) => (
                    <button
                      key={ord.id}
                      onClick={() => {
                        setSearchResiCode(ord.receiptCode);
                        handleSearchResi(ord.receiptCode);
                      }}
                      className="px-2.5 py-1 rounded-[6px] bg-[#f8fafc] border border-[#e9ebed] hover:border-[#185c47] text-[#27272a] text-[11px] font-mono font-semibold transition-colors cursor-pointer"
                    >
                      {ord.receiptCode}
                    </button>
                  ))}
                </div>
              </div>

              {resiNotFound && (
                <div className="p-4 rounded-[11px] bg-[#fdf2f2] border border-[#f2cfcf] text-[#b44646] text-xs flex items-center gap-3">
                  <AlertCircle className="w-5 h-5 shrink-0" />
                  <div>
                    <div className="font-semibold">Kode Resi Tidak Ditemukan</div>
                    <div className="text-[11px] mt-0.5">
                      Periksa kembali kode resi atau hubungi admin toko Sabana Adventure.
                    </div>
                  </div>
                </div>
              )}

              {searchedOrder && (
                <div className="bg-white rounded-[11px] border border-[#e9ebed] p-6 space-y-5">
                  <div className="flex items-start justify-between border-b border-[#e9ebed] pb-4">
                    <div>
                      <div className="text-[10px] uppercase font-semibold text-[#185c47] tracking-[1.5px]">
                        Bukti Reservasi Sewa
                      </div>
                      <h4 className="text-lg font-bold text-[#27272a] font-mono mt-0.5 tabular-nums">
                        {searchedOrder.receiptCode}
                      </h4>
                      <p className="text-xs text-[#8a9099]">
                        Sumber: {searchedOrder.source === 'katalog' ? 'Katalog Online' : searchedOrder.source === 'whatsapp-ai' ? 'Ekstraksi Chat WA' : 'Walk-in Kasir'}
                      </p>
                    </div>

                    <div className="text-right">
                      <span
                        className={`inline-block px-3 py-1 rounded-[6px] text-xs font-semibold border ${
                          searchedOrder.status === 'Diajukan'
                            ? 'bg-[#faf6eb] text-[#b48a38] border-[#eadcb7]'
                            : searchedOrder.status === 'Booking' || searchedOrder.status === 'Diambil'
                            ? 'bg-[#e9f2ed] text-[#185c47] border-[#cde0d6]'
                            : searchedOrder.status === 'Disiapkan'
                            ? 'bg-[#f4f5f6] text-[#27272a] border-[#d9dde2]'
                            : searchedOrder.status === 'Dikembalikan'
                            ? 'bg-[#f8fafc] text-[#87919b] border-[#e9ebed]'
                            : 'bg-[#fdf2f2] text-[#b44646] border-[#f2cfcf]'
                        }`}
                      >
                        {searchedOrder.status}
                      </span>
                      <div className="text-[11px] text-[#8a9099] mt-1">
                        {searchedOrder.paymentRecorded ? 'Pembayaran Tercatat' : 'Bayar saat pengambilan'}
                      </div>
                    </div>
                  </div>

                  {/* Stepper Tracker */}
                  <div className="p-4 bg-[#f8fafc] rounded-[8px] border border-[#e9ebed] space-y-2">
                    <div className="text-xs font-semibold text-[#27272a]">
                      Tahapan Status Pesanan
                    </div>
                    <div className="grid grid-cols-5 gap-1.5 text-center text-[10px] font-semibold">
                      {['Diajukan', 'Booking', 'Disiapkan', 'Diambil', 'Dikembalikan'].map((step, idx) => {
                        const isCurrent = searchedOrder.status === step;
                        const isPast =
                          ['Diajukan', 'Booking', 'Disiapkan', 'Diambil', 'Dikembalikan'].indexOf(
                            searchedOrder.status
                          ) >= idx;

                        return (
                          <div
                            key={step}
                            className={`p-2 rounded-[7px] border transition-colors ${
                              isCurrent
                                ? 'bg-[#185c47] text-white border-[#185c47]'
                                : isPast
                                ? 'bg-[#e9f2ed] text-[#185c47] border-[#cde0d6]'
                                : 'bg-white text-[#a0a5ac] border-[#e9ebed]'
                            }`}
                          >
                            <div className="text-[9px] opacity-75">Tahap {idx + 1}</div>
                            <div>{step}</div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Customer Info */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                    <div className="space-y-1">
                      <div className="text-[#8a9099] text-[11px]">Nama Pemesan</div>
                      <div className="font-semibold text-[#27272a] text-sm">
                        {searchedOrder.customerName}
                      </div>
                      <div className="text-[#525866] font-mono tabular-nums">
                        {searchedOrder.customerPhone} &bull; {searchedOrder.customerOrigin || 'Yogyakarta'}
                      </div>
                    </div>

                    <div className="space-y-1 sm:text-right">
                      <div className="text-[#8a9099] text-[11px]">Periode Sewa</div>
                      <div className="font-semibold text-[#185c47] tabular-nums">
                        {searchedOrder.pickupDate} s/d {searchedOrder.returnDate}
                      </div>
                      <div className="text-[#525866]">
                        Jaminan: <strong className="text-[#27272a]">{searchedOrder.guaranteeType}</strong>
                      </div>
                    </div>
                  </div>

                  {/* Daftar Alat */}
                  <div className="space-y-2 pt-2 border-t border-[#e9ebed]">
                    <div className="text-xs font-semibold text-[#27272a]">Daftar Alat Rental</div>
                    <div className="border border-[#e9ebed] rounded-[8px] overflow-hidden">
                      <table className="w-full text-left text-xs border-collapse">
                        <thead className="bg-[#fafbfc] border-b border-[#e9ebed] text-[#8a9099] uppercase text-[10px]">
                          <tr>
                            <th className="py-2 px-3">Nama Alat</th>
                            <th className="py-2 px-3 text-center">Jumlah</th>
                            <th className="py-2 px-3 text-right">Tarif / Hari</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#e9ebed]">
                          {searchedOrder.items.map((it) => (
                            <tr key={it.id}>
                              <td className="py-2.5 px-3 font-medium text-[#27272a]">
                                <div>{it.name}</div>
                                {it.variant && (
                                  <div className="text-[10px] text-[#185c47] font-semibold">
                                    Varian: {it.variant}
                                  </div>
                                )}
                              </td>
                              <td className="py-2.5 px-3 text-center font-semibold tabular-nums">
                                {it.qty} Unit
                              </td>
                              <td className="py-2.5 px-3 text-right tabular-nums text-[#525866]">
                                {formatRupiah(it.pricePerDay)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Total */}
                  <div className="pt-3 border-t border-[#e9ebed] flex items-center justify-between">
                    <div>
                      <div className="text-[11px] text-[#8a9099]">Total Estimasi</div>
                      <div className="text-lg font-bold text-[#185c47] tabular-nums">
                        {formatRupiah(searchedOrder.totalAmount)}
                      </div>
                    </div>

                    <button
                      onClick={() => handleCopyResi(searchedOrder.receiptCode)}
                      className="px-3.5 py-2 rounded-[7px] border border-[#e9ebed] hover:bg-[#f8fafc] text-xs font-semibold text-[#27272a] flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      {copiedResi ? <Check className="w-4 h-4 text-[#185c47]" /> : <Copy className="w-4 h-4 text-[#8a9099]" />}
                      <span>{copiedResi ? 'Kode Tersalin' : 'Salin Kode Resi'}</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* CHECKOUT MODAL */}
      {isCheckoutOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-60 flex items-center justify-center p-3 sm:p-5 bg-[#163827]/35 backdrop-blur-[4px]"
        >
          <div className="bg-white rounded-[16px] max-w-lg w-full p-6 shadow-[0_24px_80px_#16382725] border border-[#e9ebed] space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-[#e9ebed] pb-3.5">
              <div>
                <h3 className="text-[15px] font-bold text-[#27272a]">
                  Konfirmasi Pengajuan Booking
                </h3>
                <p className="text-xs text-[#8a9099]">
                  Lengkapi data pemesan untuk menerbitkan kode resi.
                </p>
              </div>
              <button
                onClick={() => setIsCheckoutOpen(false)}
                className="w-8 h-8 rounded-[7px] hover:bg-[#f8fafc] text-[#8a9099] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3 bg-[#f8fafc] rounded-[8px] border border-[#e9ebed] text-xs space-y-1.5">
              <div className="font-semibold text-[#27272a] flex items-center justify-between">
                <span>Item Terpilih ({cart.length} Jenis)</span>
                <span className="text-[#185c47] tabular-nums">{rentalDays} Hari</span>
              </div>
              <ul className="divide-y divide-[#e9ebed] max-h-36 overflow-y-auto pr-1">
                {cart.map((c) => (
                  <li key={`${c.item.id}-${c.variant || 'default'}`} className="py-1.5 flex justify-between items-center text-[11px]">
                    <span className="font-medium text-[#525866]">
                      {c.qty}x {c.item.name}{c.variant ? ` (${c.variant})` : ''}
                    </span>
                    <span className="tabular-nums text-[#27272a] font-semibold">
                      {formatRupiah(c.item.rentalPricePerDay * c.qty * rentalDays)}
                    </span>
                  </li>
                ))}
              </ul>
              <div className="pt-2 border-t border-[#e9ebed] flex justify-between font-bold text-xs">
                <span>Total Estimasi</span>
                <span className="text-[#185c47] tabular-nums">{formatRupiah(cartTotalAmount)}</span>
              </div>
            </div>

            <form onSubmit={handleSubmitBooking} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-[#27272a] mb-1">
                  Nama Lengkap Pemesan <span className="text-[#b44646]">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Contoh: Rian Anggara"
                  className="w-full px-3 py-2 rounded-[8px] border border-[#e9ebed] bg-[#f8fafc] focus:bg-white focus:outline-none focus:border-[#185c47] text-xs"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#27272a] mb-1">
                    No. WhatsApp Aktif <span className="text-[#b44646]">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="0812-xxxx-xxxx"
                    className="w-full px-3 py-2 rounded-[8px] border border-[#e9ebed] bg-[#f8fafc] focus:bg-white font-mono text-xs focus:outline-none focus:border-[#185c47]"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-[#27272a] mb-1">
                    Asal Kota / Domisili <span className="text-[#b44646]">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={customerOrigin}
                    onChange={(e) => setCustomerOrigin(e.target.value)}
                    placeholder="Contoh: Sleman / Jogja"
                    className="w-full px-3 py-2 rounded-[8px] border border-[#e9ebed] bg-[#f8fafc] focus:bg-white text-xs focus:outline-none focus:border-[#185c47]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#27272a] mb-1">
                    Tanggal Ambil
                  </label>
                  <input
                    type="date"
                    required
                    value={pickupDate}
                    onChange={(e) => setPickupDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-[8px] border border-[#e9ebed] bg-[#f8fafc] focus:bg-white text-xs tabular-nums focus:outline-none focus:border-[#185c47]"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-[#27272a] mb-1">
                    Tanggal Kembali
                  </label>
                  <input
                    type="date"
                    required
                    value={returnDate}
                    onChange={(e) => setReturnDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-[8px] border border-[#e9ebed] bg-[#f8fafc] focus:bg-white text-xs tabular-nums focus:outline-none focus:border-[#185c47]"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-[#27272a] mb-1">
                  Jenis Jaminan Identitas
                </label>
                <select
                  value={guaranteeType}
                  onChange={(e) => setGuaranteeType(e.target.value as any)}
                  className="w-full px-3 py-2 rounded-[8px] border border-[#e9ebed] bg-[#f8fafc] focus:bg-white text-xs focus:outline-none focus:border-[#185c47]"
                >
                  <option value="KTP">KTP Asli</option>
                  <option value="SIM">SIM A/C Asli</option>
                  <option value="Kartu Mahasiswa">Kartu Mahasiswa (KTM)</option>
                  <option value="Paspor">Paspor Asli</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-[#27272a] mb-1">
                  Catatan Tambahan (Opsional)
                </label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Permintaan khusus pasak, catatan ambil, dll."
                  className="w-full px-3 py-2 rounded-[8px] border border-[#e9ebed] bg-[#f8fafc] focus:bg-white text-xs focus:outline-none focus:border-[#185c47]"
                />
              </div>

              <div className="p-3 bg-[#faf6eb] rounded-[8px] border border-[#eadcb7] text-[11px] text-[#7c5f22] leading-relaxed">
                <strong>Catatan:</strong> Pengajuan akan berstatus <strong>Diajukan</strong> dan menghasilkan Kode Resi untuk diverifikasi admin Sabana.
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsCheckoutOpen(false)}
                  className="px-4 py-2 rounded-[7px] border border-[#e9ebed] text-[#525866] font-semibold hover:bg-[#f8fafc] transition-colors cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-[7px] bg-[#185c47] hover:bg-[#134938] text-white font-semibold transition-colors flex items-center gap-1.5 cursor-pointer"
                >
                  <span>Ajukan Booking</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* SUCCESS ORDER DIALOG */}
      {createdOrder && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-70 flex items-center justify-center p-4 bg-[#163827]/40 backdrop-blur-[4px]"
        >
          <div className="bg-white rounded-[16px] max-w-md w-full p-6 text-center space-y-4 shadow-[0_24px_80px_#16382725] border border-[#e9ebed]">
            <div className="w-12 h-12 rounded-full bg-[#e9f2ed] text-[#185c47] flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-6 h-6" />
            </div>

            <div>
              <span className="text-[10px] font-semibold px-2.5 py-0.5 rounded-[6px] bg-[#faf6eb] text-[#b48a38] border border-[#eadcb7] uppercase tracking-[1px]">
                Status: Diajukan
              </span>
              <h3 className="text-base font-bold text-[#27272a] mt-2">
                Pengajuan Booking Dibuat
              </h3>
              <p className="text-xs text-[#8a9099] mt-1">
                Pesanan telah dikirim ke admin Sabana Adventure untuk verifikasi.
              </p>
            </div>

            <div className="p-4 bg-[#e9f2ed] rounded-[11px] border border-[#cde0d6] space-y-1">
              <div className="text-[10px] uppercase font-semibold text-[#185c47] tracking-[1px]">
                Kode Resi Reservasi
              </div>
              <div className="text-2xl font-bold text-[#185c47] font-mono tracking-wider tabular-nums">
                {createdOrder.receiptCode}
              </div>
              <div className="text-[11px] text-[#525866]">
                Simpan kode ini untuk melacak status booking.
              </div>
            </div>

            <div className="flex gap-2">
              <button
                onClick={() => handleCopyResi(createdOrder.receiptCode)}
                className="flex-1 py-2.5 px-3 rounded-[7px] border border-[#e9ebed] font-semibold text-xs text-[#27272a] hover:bg-[#f8fafc] flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                {copiedResi ? <Check className="w-4 h-4 text-[#185c47]" /> : <Copy className="w-4 h-4 text-[#8a9099]" />}
                <span>{copiedResi ? 'Tersalin' : 'Salin Kode'}</span>
              </button>
              <button
                onClick={() => {
                  const resi = createdOrder.receiptCode;
                  setCreatedOrder(null);
                  setActiveTab('check-resi');
                  setSearchResiCode(resi);
                  handleSearchResi(resi);
                }}
                className="flex-1 py-2.5 px-3 rounded-[7px] bg-[#185c47] hover:bg-[#134938] text-white font-semibold text-xs transition-colors cursor-pointer"
              >
                Lacak Resi &rarr;
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
