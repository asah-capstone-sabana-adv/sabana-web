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
  AlertCircle,
  Copy,
  Check,
  Tent,
} from 'lucide-react';
import { formatRupiah } from '../../utils/rentalAuth';
import {
  calculateRentalDays,
  getDefaultRentalDates,
  type BookingDraft,
} from '../../utils/dashboardLogic';
import { validateOrderDraft } from '../../utils/orderValidation';
import { publicApi } from '../../api/public';
import { ordersApi } from '../../api/orders';
import {
  toCustomerOriginDTO,
  toPaymentMethodDTO,
} from '../../api/mappers';
import type { PaymentMethod } from '../../types/order';
import {
  type DetailedStockItem,
  type GuaranteeType,
  type OrderRecord,
  checkEquipmentAvailability,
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
  const [pickupDate, setPickupDate] = useState(
    () => getDefaultRentalDates().pickupDate
  );
  const [returnDate, setReturnDate] = useState(
    () => getDefaultRentalDates().returnDate
  );
  const [guaranteeType, setGuaranteeType] = useState<GuaranteeType | undefined>(
    undefined
  );
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod | ''>('');
  const [notes, setNotes] = useState('');

  // Generated Order Success Modal
  const [createdOrder, setCreatedOrder] = useState<OrderRecord | null>(null);
  const [copiedResi, setCopiedResi] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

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

  const handleSubmitBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cart.length === 0) {
      showInlineAlert('Keranjang sewa masih kosong. Pilih peralatan terlebih dahulu.');
      return;
    }

    const draft: BookingDraft = {
      customerName,
      customerPhone,
      customerOrigin,
      pickupDate,
      returnDate,
      paymentMethod: paymentMethod || undefined,
      guaranteeType,
      items: cart.map((c, index) => ({
        id: `catalog-${index}`,
        equipmentId: c.item.id,
        variant: c.variant,
        name: c.item.name,
        qty: c.qty,
        pricePerDay: c.item.rentalPricePerDay,
        availableStock: c.item.stockReady,
      })),
      notes,
    };

    const validation = validateOrderDraft(draft, stockItems);
    if (!validation.valid || !validation.data) {
      showInlineAlert(validation.errors[0] || 'Data booking belum lengkap.');
      return;
    }

    setIsSubmitting(true);
    setInlineAlert(null);
    try {
      const created = await publicApi.createOrder({
        customer_name: validation.data.customerName,
        customer_phone: validation.data.customerPhone,
        customer_origin: toCustomerOriginDTO(validation.data.customerOrigin),
        pickup_date: validation.data.pickupDate,
        return_date: validation.data.returnDate,
        payment_method: toPaymentMethodDTO(validation.data.paymentMethod),
        items: validation.data.items.map((item) => ({
          item_id: item.equipmentId,
          size: item.variant || 'ALL',
          quantity: item.qty,
        })),
        notes: validation.data.notes?.trim() || undefined,
      });

      const newOrder = await ordersApi.getOrderById(created.id);
      if (!newOrder) {
        throw new Error('Pesanan berhasil dibuat tetapi detail pesanan belum tersedia.');
      }

      onAddNewOrder(newOrder);
      setCreatedOrder(newOrder);
      setCart([]);
      setIsCheckoutOpen(false);
    } catch (error) {
      showInlineAlert(
        error instanceof Error ? error.message : 'Gagal membuat booking katalog.'
      );
    } finally {
      setIsSubmitting(false);
    }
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

  const categories = ['Semua', 'Tenda', 'Alat Tidur', 'Carrier & Tas', 'Sepatu & Pakaian', 'Masak & Makan', 'Penerangan', 'Shelter & Camp', 'Furnitur & Aksesori'];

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
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/35"
    >
      <div className="glass-modal rounded-[16px] max-w-5xl w-full h-[92vh] max-h-[850px] flex flex-col overflow-hidden">
        {/* Header Modal Katalog Pelanggan */}
        <header className="px-6 py-4 glass-hero text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-white/15 border border-white/20 flex items-center justify-center text-white">
              <Tent className="w-4 h-4" />
            </div>
            <div>
              <div className="font-display font-semibold text-[15px] tracking-tight">
                Sabana Adventure &bull; Katalog Pelanggan
              </div>
              <p className="text-xs text-white/80">
                Cek stok real-time, ajukan booking online, dan lacak status kode resi.
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            aria-label="Tutup Katalog"
            className="w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 border border-white/20 text-white flex items-center justify-center transition-colors cursor-pointer"
            title="Tutup Katalog"
          >
            <X className="w-4 h-4" />
          </button>
        </header>

        {/* Tab Switcher */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-6 py-3 border-b border-white/75 glass-chrome shrink-0">
          <div className="flex p-1 glass-segmented rounded-[8px] gap-1">
            <button
              onClick={() => setActiveTab('catalog')}
              className={`px-4 py-1.5 text-xs font-semibold rounded-full flex items-center gap-2 transition-colors cursor-pointer ${
                activeTab === 'catalog'
                  ? 'bg-white/95 text-[#143d33]'
                  : 'text-[#78756e] hover:text-[#171717]'
              }`}
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              <span>Katalog &amp; Booking Online</span>
            </button>

            <button
              onClick={() => setActiveTab('check-resi')}
              className={`px-4 py-1.5 text-xs font-semibold rounded-full flex items-center gap-2 transition-colors cursor-pointer ${
                activeTab === 'check-resi'
                  ? 'bg-white/95 text-[#143d33]'
                  : 'text-[#78756e] hover:text-[#171717]'
              }`}
            >
              <Search className="w-3.5 h-3.5" />
              <span>Cek Kode Resi</span>
            </button>
          </div>

          {activeTab === 'catalog' && (
            <button
              onClick={() => setIsCheckoutOpen(true)}
              className="px-4 py-1.5 rounded-[8px] bg-[#143d33] hover:bg-[#0f3129] text-white border border-white/20 text-xs font-semibold flex items-center gap-2 transition-colors cursor-pointer tabular-nums"
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              <span>Keranjang ({cart.reduce((a, b) => a + b.qty, 0)})</span>
            </button>
          )}
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 sabana-glass-bg space-y-4">
          {inlineAlert && (
            <div className="p-3 rounded-[14px] glass-crimson-tint text-[#b44646] text-xs font-medium flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{inlineAlert}</span>
            </div>
          )}

          {/* TAB 1: KATALOG ALAT */}
          {activeTab === 'catalog' && (
            <div className="space-y-5">
              <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
                <div className="relative w-full sm:w-72">
                  <Search className="w-3.5 h-3.5 text-[#a0a5ac] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={catalogSearch}
                    onChange={(e) => setCatalogSearch(e.target.value)}
                    placeholder="Cari tenda, carrier, kompor..."
                    className="w-full pl-9 pr-3.5 py-2 glass-input rounded-[8px] text-xs text-[#171717] placeholder-[#a0a5ac] focus:outline-none focus:border-[#143d33] focus:bg-white/95"
                  />
                </div>

                <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto pb-1 scrollbar-none">
                  {categories.map((cat) => (
                    <button
                      key={cat}
                      onClick={() => setSelectedCategory(cat)}
                      className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                        selectedCategory === cat
                          ? 'bg-[#143d33] text-white'
                          : 'glass-card text-[#525866] hover:bg-white/85'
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
                      className="glass-card rounded-[12px] p-4 flex flex-col justify-between hover:bg-white/80 transition-colors"
                    >
                      <div className="space-y-2.5">
                        <div className="aspect-4/3 w-full rounded-[12px] bg-white/60 overflow-hidden relative border border-white/80 flex items-center justify-center">
                          {item.imageUrl ? (
                            <img
                              src={item.imageUrl}
                              alt={item.name}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="text-[#a0a5ac] flex flex-col items-center">
                              <Tent className="w-7 h-7 text-[#143d33]/60" />
                              <span className="text-[10px] mt-1 font-medium">{item.category}</span>
                            </div>
                          )}

                          <div className="absolute top-2 right-2">
                            {item.stockReady > 0 ? (
                              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-[#e9f2ed]/90 text-[#143d33] border border-[#cde0d6] tabular-nums">
                                Ready: {item.stockReady}
                              </span>
                            ) : (
                              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-[#fdf2f2]/90 text-[#b44646] border border-[#f2cfcf]">
                                Habis
                              </span>
                            )}
                          </div>
                        </div>

                        <div>
                          <span className="text-[11px] font-medium text-[#143d33]">
                            {item.brand} &bull; {item.category}
                          </span>
                          <h3 className="text-[14px] font-semibold text-[#171717] leading-snug mt-0.5">
                            {item.name}
                          </h3>
                        </div>

                        <div className="text-[14px] font-semibold text-[#171717] tabular-nums">
                          {formatRupiah(item.rentalPricePerDay)}{' '}
                          <span className="text-[11px] font-normal text-[#78756e]">/ hari</span>
                        </div>

                        {/* Pilih Ukuran / Warna (Diagram Hal. 2: Pilih ukuran atau warna jika ada) */}
                        {item.variants && item.variants.length > 0 && (
                          <div className="space-y-1 pt-1">
                            <span className="text-[11px] font-medium text-[#737373] block">
                              Pilih ukuran / warna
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
                                    className={`px-2.5 py-1 rounded-full text-[10px] font-semibold border transition-colors cursor-pointer ${
                                      isPicked
                                        ? 'glass-emerald-tint text-[#143d33] border-[#143d33]'
                                        : 'bg-white/70 text-[#525866] border-white/85 hover:bg-white'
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

                      <div className="pt-3 mt-3 border-t border-[#143d33]/10 flex items-center justify-between">
                        {inCart ? (
                          <div className="flex items-center gap-2 glass-emerald-tint rounded-full p-1">
                            <button
                              onClick={() => handleUpdateCartQty(item.id, activeVariant, -1)}
                              aria-label={`Kurangi ${item.name}`}
                              className="w-6 h-6 rounded-full bg-white/85 border border-white text-[#171717] font-semibold hover:bg-white flex items-center justify-center text-xs cursor-pointer"
                            >
                              -
                            </button>
                            <span className="font-semibold text-xs tabular-nums w-5 text-center text-[#143d33]">
                              {inCart.qty}
                            </span>
                            <button
                              onClick={() => handleUpdateCartQty(item.id, activeVariant, 1)}
                              aria-label={`Tambah ${item.name}`}
                              className="w-6 h-6 rounded-[8px] bg-[#143d33] text-white font-semibold hover:bg-[#0f3129] flex items-center justify-center text-xs cursor-pointer"
                            >
                              +
                            </button>
                          </div>
                        ) : (
                          <button
                            onClick={() => handleAddToCart(item)}
                            disabled={!availability.available}
                            className="w-full py-2 px-3 rounded-[8px] bg-[#143d33] hover:bg-[#0f3129] disabled:bg-white/60 disabled:text-[#a0a5ac] text-white border border-white/20 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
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
              <div className="glass-panel p-5 rounded-[14px] space-y-3">
                <div className="flex items-center gap-2">
                  <Search className="w-4 h-4 text-[#143d33]" />
                  <h3 className="text-[14px] font-semibold text-[#171717]">
                    Lacak Status Booking
                  </h3>
                </div>
                <p className="text-xs text-[#78756e]">
                  Masukkan Kode Resi reservasi Anda (contoh: SB-RES-2041).
                </p>

                <div className="flex gap-2">
                  <input
                    type="text"
                    value={searchResiCode}
                    onChange={(e) => setSearchResiCode(e.target.value)}
                    placeholder="Contoh: SB-RES-2041"
                    className="flex-1 px-3.5 py-2.5 rounded-[8px] glass-input focus:bg-white/95 font-mono text-xs uppercase font-semibold text-[#171717] focus:outline-none focus:border-[#143d33]"
                  />
                  <button
                    onClick={() => handleSearchResi()}
                    className="px-5 py-2.5 bg-[#143d33] hover:bg-[#0f3129] text-white border border-white/20 rounded-full text-xs font-semibold transition-colors cursor-pointer"
                  >
                    Cek Resi
                  </button>
                </div>

                <div className="pt-1 flex items-center gap-2 flex-wrap">
                  <span className="text-[11px] text-[#78756e]">Contoh Resi:</span>
                  {allOrders.slice(0, 4).map((ord) => (
                    <button
                      key={ord.id}
                      onClick={() => {
                        setSearchResiCode(ord.receiptCode);
                        handleSearchResi(ord.receiptCode);
                      }}
                      className="px-3 py-1 rounded-[8px] glass-card hover:border-[#143d33] text-[#171717] text-[11px] font-mono font-semibold transition-colors cursor-pointer"
                    >
                      {ord.receiptCode}
                    </button>
                  ))}
                </div>
              </div>

              {resiNotFound && (
                <div className="p-4 rounded-[16px] glass-crimson-tint text-[#b44646] text-xs flex items-center gap-3">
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
                <div className="glass-panel rounded-[14px] p-6 space-y-5">
                  <div className="flex items-start justify-between border-b border-[#143d33]/10 pb-4">
                    <div>
                      <div className="text-[11px] font-medium text-[#143d33]">
                        Bukti reservasi sewa
                      </div>
                      <h4 className="text-lg font-semibold text-[#171717] font-mono mt-0.5 tabular-nums">
                        {searchedOrder.receiptCode}
                      </h4>
                      <p className="text-xs text-[#78756e]">
                        Sumber: {searchedOrder.source === 'katalog-online' ? 'Katalog Online' : searchedOrder.source === 'chat-ai' ? 'Chat AI' : 'Offline Walk-in'}
                      </p>
                    </div>

                    <div className="text-right">
                      <span
                        className={`inline-block px-3 py-1 rounded-full text-xs font-semibold border ${
                          searchedOrder.status === 'Diajukan'
                            ? 'glass-amber-tint text-[#b48a38]'
                            : searchedOrder.status === 'Disiapkan'
                            ? 'glass-emerald-tint text-[#3d8967]'
                            : searchedOrder.status === 'Diambil'
                            ? 'glass-emerald-tint text-[#143d33]'
                            : searchedOrder.status === 'Dikembalikan'
                            ? 'glass-card text-[#525866]'
                            : 'glass-crimson-tint text-[#b44646]'
                        }`}
                      >
                        {searchedOrder.status}
                      </span>
                      <div className="text-[11px] text-[#78756e] mt-1">
                        {searchedOrder.paymentRecorded ? 'Pembayaran Tercatat' : 'Bayar saat pengambilan'}
                      </div>
                    </div>
                  </div>

                  {/* Stepper Tracker */}
                  <div className="p-4 glass-card rounded-[14px] space-y-2">
                    <div className="text-xs font-semibold text-[#171717]">
                      Tahapan Status Pesanan
                    </div>
                    <div className="grid grid-cols-4 gap-1.5 text-center text-[10px] font-semibold">
                      {(['Diajukan', 'Disiapkan', 'Diambil', 'Dikembalikan'] as const).map((step, idx) => {
                        const isCurrent = searchedOrder.status === step;
                        const isPast =
                          (['Diajukan', 'Disiapkan', 'Diambil', 'Dikembalikan'] as const).indexOf(
                            searchedOrder.status as 'Diajukan' | 'Disiapkan' | 'Diambil' | 'Dikembalikan'
                          ) >= idx;

                        return (
                          <div
                            key={step}
                            className={`p-2 rounded-[10px] border transition-colors ${
                              isCurrent
                                ? 'bg-[#143d33] text-white border-white/25'
                                : isPast
                                ? 'glass-emerald-tint text-[#143d33]'
                                : 'bg-white/60 text-[#a0a5ac] border-white/80'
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
                      <div className="text-[#78756e] text-[11px]">Nama Pemesan</div>
                      <div className="font-semibold text-[#171717] text-sm">
                        {searchedOrder.customerName}
                      </div>
                      <div className="text-[#525866] font-mono tabular-nums">
                        {searchedOrder.customerPhone} &bull; {searchedOrder.customerOrigin || 'Yogyakarta'}
                      </div>
                    </div>

                    <div className="space-y-1 sm:text-right">
                      <div className="text-[#78756e] text-[11px]">Periode Sewa</div>
                      <div className="font-semibold text-[#143d33] tabular-nums">
                        {searchedOrder.pickupDate} s/d {searchedOrder.returnDate}
                      </div>
                      <div className="text-[#525866]">
                        Jaminan: <strong className="text-[#171717]">{searchedOrder.guaranteeType}</strong>
                      </div>
                    </div>
                  </div>

                  {/* Daftar Alat */}
                  <div className="space-y-2 pt-2 border-t border-[#143d33]/10">
                    <div className="text-xs font-semibold text-[#171717]">Daftar Alat Rental</div>
                    <div className="glass-card rounded-[12px] overflow-hidden">
                      <table className="w-full text-left text-xs border-collapse">
                        <thead className="bg-[#f6f6f3] border-b border-[#e5e5e0] text-[#737373] text-[11px] font-medium">
                          <tr>
                            <th className="py-2 px-3">Nama Alat</th>
                            <th className="py-2 px-3 text-center">Jumlah</th>
                            <th className="py-2 px-3 text-right">Tarif / Hari</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#143d33]/10">
                          {searchedOrder.items.map((it) => (
                            <tr key={it.id}>
                              <td className="py-2.5 px-3 font-medium text-[#171717]">
                                <div>{it.name}</div>
                                {it.variant && (
                                  <div className="text-[10px] text-[#143d33] font-semibold">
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
                  <div className="pt-3 border-t border-[#143d33]/10 flex items-center justify-between">
                    <div>
                      <div className="text-[11px] text-[#78756e]">Total Estimasi</div>
                      <div className="text-lg font-semibold text-[#143d33] tabular-nums">
                        {formatRupiah(searchedOrder.totalAmount)}
                      </div>
                    </div>

                    <button
                      onClick={() => handleCopyResi(searchedOrder.receiptCode)}
                      className="px-4 py-2 rounded-[8px] glass-card hover:bg-white/85 text-xs font-semibold text-[#171717] flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      {copiedResi ? <Check className="w-4 h-4 text-[#143d33]" /> : <Copy className="w-4 h-4 text-[#78756e]" />}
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
          className="fixed inset-0 z-60 flex items-center justify-center p-3 sm:p-5 bg-black/35"
        >
          <div className="glass-modal rounded-[16px] max-w-lg w-full p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-[#143d33]/10 pb-3.5">
              <div>
                <h3 className="font-display text-[15px] font-semibold text-[#171717]">
                  Konfirmasi Pengajuan Booking
                </h3>
                <p className="text-xs text-[#78756e]">
                  Lengkapi data pemesan untuk menerbitkan kode resi.
                </p>
              </div>
              <button
                onClick={() => setIsCheckoutOpen(false)}
                aria-label="Tutup form konfirmasi booking"
                className="w-8 h-8 rounded-full hover:bg-white/75 text-[#78756e] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3.5 glass-card rounded-[14px] text-xs space-y-1.5">
              <div className="font-semibold text-[#171717] flex items-center justify-between">
                <span>Item Terpilih ({cart.length} Jenis)</span>
                <span className="text-[#143d33] tabular-nums">{rentalDays} Hari</span>
              </div>
              <ul className="divide-y divide-[#143d33]/10 max-h-36 overflow-y-auto pr-1">
                {cart.map((c) => (
                  <li key={`${c.item.id}-${c.variant || 'default'}`} className="py-1.5 flex justify-between items-center text-[11px]">
                    <span className="font-medium text-[#525866]">
                      {c.qty}x {c.item.name}{c.variant ? ` (${c.variant})` : ''}
                    </span>
                    <span className="tabular-nums text-[#171717] font-semibold">
                      {formatRupiah(c.item.rentalPricePerDay * c.qty * rentalDays)}
                    </span>
                  </li>
                ))}
              </ul>
              <div className="pt-2 border-t border-[#143d33]/10 flex justify-between font-semibold text-xs">
                <span>Total Estimasi</span>
                <span className="text-[#143d33] tabular-nums">{formatRupiah(cartTotalAmount)}</span>
              </div>
            </div>

            <form onSubmit={handleSubmitBooking} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-[#171717] mb-1">
                  Nama Lengkap Pemesan <span className="text-[#b44646]">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Contoh: Rian Anggara"
                  className="w-full px-3.5 py-2 rounded-[10px] glass-input focus:bg-white/95 focus:outline-none focus:border-[#143d33] text-xs"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#171717] mb-1">
                    No. WhatsApp Aktif <span className="text-[#b44646]">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="0812-xxxx-xxxx"
                    className="w-full px-3.5 py-2 rounded-[10px] glass-input focus:bg-white/95 font-mono text-xs focus:outline-none focus:border-[#143d33]"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-[#171717] mb-1">
                    Asal Kota / Domisili <span className="text-[#b44646]">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={customerOrigin}
                    onChange={(e) => setCustomerOrigin(e.target.value)}
                    placeholder="Contoh: Sleman / Jogja"
                    className="w-full px-3.5 py-2 rounded-[10px] glass-input focus:bg-white/95 text-xs focus:outline-none focus:border-[#143d33]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#171717] mb-1">
                    Tanggal Ambil
                  </label>
                  <input
                    type="date"
                    required
                    value={pickupDate}
                    onChange={(e) => setPickupDate(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-[10px] glass-input focus:bg-white/95 text-xs tabular-nums focus:outline-none focus:border-[#143d33]"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-[#171717] mb-1">
                    Tanggal Kembali
                  </label>
                  <input
                    type="date"
                    required
                    value={returnDate}
                    onChange={(e) => setReturnDate(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-[10px] glass-input focus:bg-white/95 text-xs tabular-nums focus:outline-none focus:border-[#143d33]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#171717] mb-1">
                    Metode Pembayaran <span className="text-[#b44646]">*</span>
                  </label>
                  <select
                    required
                    value={paymentMethod}
                    onChange={(e) =>
                      setPaymentMethod(e.target.value as PaymentMethod | '')
                    }
                    className="w-full px-3.5 py-2 rounded-[10px] glass-input focus:bg-white/95 text-xs focus:outline-none focus:border-[#143d33]"
                  >
                    <option value="">Pilih metode...</option>
                    <option value="Tunai">Tunai</option>
                    <option value="Transfer">Transfer Bank</option>
                    <option value="QRIS">QRIS</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-[#171717] mb-1">
                    Jenis Jaminan Identitas
                  </label>
                  <select
                    value={guaranteeType || ''}
                    onChange={(e) =>
                      setGuaranteeType(
                        (e.target.value || undefined) as GuaranteeType | undefined
                      )
                    }
                    className="w-full px-3.5 py-2 rounded-[10px] glass-input focus:bg-white/95 text-xs focus:outline-none focus:border-[#143d33]"
                  >
                    <option value="">Dipilih saat serah terima...</option>
                    <option value="KTP">KTP Asli</option>
                    <option value="SIM">SIM A/C Asli</option>
                    <option value="KTM">Kartu Mahasiswa (KTM)</option>
                    <option value="Kartu Pelajar">Kartu Pelajar</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-[#171717] mb-1">
                  Catatan Tambahan (Opsional)
                </label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Permintaan khusus pasak, catatan ambil, dll."
                  className="w-full px-3.5 py-2 rounded-[10px] glass-input focus:bg-white/95 text-xs focus:outline-none focus:border-[#143d33]"
                />
              </div>

              <div className="p-3 glass-amber-tint rounded-[12px] text-[11px] text-[#7c5f22] leading-relaxed">
                <strong>Catatan:</strong> Pesanan akan berstatus <strong>Diajukan</strong> dan menerbitkan kode resi untuk diverifikasi staf toko.
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsCheckoutOpen(false)}
                  className="px-4 py-2 rounded-[8px] glass-card text-[#525866] font-semibold hover:bg-white/85 transition-colors cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-4 py-2 rounded-[8px] bg-[#143d33] hover:bg-[#0f3129] disabled:opacity-60 disabled:cursor-not-allowed text-white border border-white/20 font-semibold transition-colors flex items-center gap-1.5 cursor-pointer"
                >
                  <span>{isSubmitting ? 'Memproses...' : 'Ajukan Booking'}</span>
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
          className="fixed inset-0 z-70 flex items-center justify-center p-4 bg-black/35"
        >
          <div className="glass-modal rounded-[16px] max-w-md w-full p-6 text-center space-y-4">
            <div className="w-12 h-12 rounded-full glass-emerald-tint text-[#143d33] flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-6 h-6" />
            </div>

            <div>
              <span className="text-[11px] font-medium px-2.5 py-0.5 rounded-[6px] glass-amber-tint text-[#a16207]">
                Status: Diajukan
              </span>
              <h3 className="font-display text-base font-semibold text-[#171717] mt-2">
                Booking Katalog Dibuat
              </h3>
              <p className="text-xs text-[#78756e] mt-1">
                Pesanan telah dikirim ke admin Sabana Adventure untuk diverifikasi saat pengambilan.
              </p>
            </div>

            <div className="p-4 glass-emerald-tint rounded-[16px] space-y-1">
              <div className="text-[11px] font-medium text-[#143d33]">
                Kode resi reservasi
              </div>
              <div className="text-2xl font-semibold text-[#143d33] font-mono tracking-wider tabular-nums">
                {createdOrder.receiptCode}
              </div>
              <div className="text-[11px] text-[#525866]">
                Simpan kode ini untuk melacak status booking.
              </div>
            </div>

            <div className="flex gap-2">
              <button
                onClick={() => handleCopyResi(createdOrder.receiptCode)}
                className="flex-1 py-2.5 px-3 rounded-[8px] glass-card font-semibold text-xs text-[#171717] hover:bg-white/85 flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                {copiedResi ? <Check className="w-4 h-4 text-[#143d33]" /> : <Copy className="w-4 h-4 text-[#78756e]" />}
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
                className="flex-1 py-2.5 px-3 rounded-[8px] bg-[#143d33] hover:bg-[#0f3129] text-white border border-white/20 font-semibold text-xs transition-colors cursor-pointer"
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
