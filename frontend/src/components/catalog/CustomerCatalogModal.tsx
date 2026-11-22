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
  Plus,
  Minus,
  Moon,
  Compass,
  Flame,
  Sun,
  LayoutGrid,
  ReceiptText,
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
import { SabanaLogo } from '../SabanaLogo';
import {
  applyThemePreference,
  getSystemPrefersDark,
  readThemePreference,
  resolveTheme,
  saveThemePreference,
} from '../../utils/theme';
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

  // Theme state: dark / light sync with system and storage
  const [isDark, setIsDark] = useState(
    () => resolveTheme(readThemePreference(), getSystemPrefersDark()) === 'dark'
  );

  const toggleTheme = () => {
    const next = isDark ? 'light' : 'dark';
    saveThemePreference(next);
    applyThemePreference(next);
    setIsDark(next === 'dark');
  };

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

  const categories = [
    { id: 'Semua', label: 'Semua', icon: LayoutGrid },
    { id: 'Tenda', label: 'Tenda', icon: Tent },
    { id: 'Alat Tidur', label: 'Tidur', icon: Moon },
    { id: 'Carrier & Tas', label: 'Carrier', icon: Compass },
    { id: 'Masak & Makan', label: 'Masak', icon: Flame },
    { id: 'Penerangan', label: 'Lampu', icon: Sun },
    { id: 'Sepatu & Pakaian', label: 'Pakaian', icon: Shield },
    { id: 'Shelter & Camp', label: 'Shelter', icon: Tent },
    { id: 'Furnitur & Aksesori', label: 'Aksesori', icon: Package },
  ] as const;

  const totalCartQty = cart.reduce((a, b) => a + b.qty, 0);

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
      aria-label="Halaman Katalog Pelanggan Sabana Adventure"
      className="fixed inset-0 z-50 bg-[#faf9f6] dark:bg-[#121413] flex flex-col overflow-hidden text-[#171717] dark:text-[#f3f1ec]"
    >
      {/* Top Storefront Header */}
      <header className="bg-white dark:bg-[#191c1a] border-b border-[#ece9e2] dark:border-[#2a2f2c] shrink-0">
        <div className="max-w-5xl mx-auto px-3 sm:px-6 h-[58px] sm:h-[60px] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0 overflow-hidden">
            <SabanaLogo variant="default" showSubtitle={true} subtitle="Basecamp Jombor, Sleman" />
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={isDark ? 'Beralih ke mode terang' : 'Beralih ke mode gelap'}
              title={isDark ? 'Beralih ke mode terang' : 'Beralih ke mode gelap'}
              className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-[#f3f1ec] dark:bg-[#222624] hover:bg-[#e9e6df] dark:hover:bg-[#2a2f2c] text-[#171717] dark:text-[#f3f1ec] flex items-center justify-center transition-colors cursor-pointer shrink-0"
            >
              {isDark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-[#78756e] dark:text-[#918e86]" />}
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('check-resi')}
              aria-label="Cek status resi booking"
              title="Cek Resi"
              className={`hidden sm:flex h-9 px-3 rounded-full text-[12px] font-semibold items-center gap-1.5 border transition-colors cursor-pointer shrink-0 ${
                activeTab === 'check-resi'
                  ? 'bg-[#143d33] dark:bg-[#2d7a58] text-white border-[#143d33] dark:border-[#2d7a58]'
                  : 'bg-[#faf9f6] dark:bg-[#222624] text-[#143d33] dark:text-[#4ead82] border-[#ece9e2] dark:border-[#2a2f2c] hover:bg-[#f3f1ec] dark:hover:bg-[#2a2f2c]'
              }`}
            >
              <ReceiptText className="w-3.5 h-3.5" />
              <span>Cek Resi</span>
            </button>

            <button
              type="button"
              onClick={() => setIsCheckoutOpen(true)}
              aria-label="Buka keranjang booking"
              className="relative h-8 sm:h-9 px-2.5 sm:px-3.5 rounded-full bg-[#143d33] dark:bg-[#2d7a58] hover:bg-[#0f3129] dark:hover:bg-[#246246] text-white text-[12px] font-semibold flex items-center gap-1.5 transition-colors cursor-pointer tabular-nums shrink-0"
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Keranjang</span>
              <span className="px-1.5 py-0.5 rounded-full bg-white dark:bg-[#121413] text-[#143d33] dark:text-[#4ead82] text-[11px] font-semibold leading-none">
                {totalCartQty}
              </span>
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup Katalog"
              title="Tutup Katalog"
              className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-[#f3f1ec] dark:bg-[#222624] hover:bg-[#e9e6df] dark:hover:bg-[#2a2f2c] text-[#171717] dark:text-[#f3f1ec] flex items-center justify-center transition-colors cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Scrollable Storefront Content */}
      <div className="flex-1 overflow-y-auto pb-24 md:pb-10">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-4 sm:py-6 space-y-5">
          {inlineAlert && (
            <div className="p-3 rounded-[12px] bg-[#fef2f2] border border-[#f2cfcf] text-[#b44646] text-[12px] font-medium flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{inlineAlert}</span>
            </div>
          )}

          {/* TAB 1: KATALOG ALAT */}
          {activeTab === 'catalog' && (
            <div className="space-y-6">
              {/* Editorial Hero Banner */}
              <section className="bg-[#f3f1ec] dark:bg-[#191c1a] border border-[#ece9e2] dark:border-[#2a2f2c] rounded-[20px] p-5 sm:p-7 grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
                <div className="md:col-span-7 space-y-3">
                  <span className="inline-block px-3 py-1 rounded-full bg-white dark:bg-[#222624] border border-[#ece9e2] dark:border-[#2e3430] text-[11px] font-semibold text-[#143d33] dark:text-[#4ead82]">
                    Katalog Sewa Alat Outdoor
                  </span>
                  <h1 className="font-display text-[22px] sm:text-[26px] font-semibold text-[#171717] dark:text-[#f3f1ec] leading-[1.2]">
                    Perlengkapan Mendaki Terawat di Jombor
                  </h1>
                  <p className="text-[13px] text-[#525252] dark:text-[#c5c2ba] leading-[1.5]">
                    Cek stok tersedia saat ini, pilih ukuran atau warna, dan ajukan booking online sebelum datang ke basecamp.
                  </p>
                  <div className="flex flex-wrap items-center gap-2.5 pt-1">
                    <a
                      href="#katalog-grid"
                      className="min-h-[38px] px-4 py-2 rounded-full bg-[#143d33] dark:bg-[#2d7a58] hover:bg-[#0f3129] dark:hover:bg-[#246246] text-white text-[12px] font-semibold inline-flex items-center gap-1.5 transition-colors"
                    >
                      <span>Lihat Perlengkapan</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </a>
                    <button
                      type="button"
                      onClick={() => setActiveTab('check-resi')}
                      className="min-h-[38px] px-4 py-2 rounded-full bg-white dark:bg-[#222624] hover:bg-[#faf9f6] dark:hover:bg-[#2a2f2c] border border-[#ece9e2] dark:border-[#2a2f2c] text-[#171717] dark:text-[#f3f1ec] text-[12px] font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <ReceiptText className="w-3.5 h-3.5 text-[#143d33] dark:text-[#4ead82]" />
                      <span>Cek Kode Resi</span>
                    </button>
                  </div>
                </div>

                <div className="md:col-span-5">
                  <div className="aspect-[16/10] w-full rounded-[14px] overflow-hidden border border-[#ece9e2] dark:border-[#2a2f2c] bg-white dark:bg-[#121413]">
                    <img
                      src="/assets/products/tenda_catalog.jpg"
                      alt="Perlengkapan camping Sabana Adventure"
                      className="w-full h-full object-cover"
                    />
                  </div>
                </div>
              </section>

              {/* Search Bar */}
              <div className="relative">
                <Search className="w-4 h-4 text-[#78756e] dark:text-[#918e86] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  aria-label="Cari perlengkapan outdoor"
                  value={catalogSearch}
                  onChange={(e) => setCatalogSearch(e.target.value)}
                  placeholder="Cari tenda, carrier, sleeping bag, kompor..."
                  className="w-full min-h-[44px] pl-10 pr-10 py-2 bg-white dark:bg-[#191c1a] border border-[#ece9e2] dark:border-[#2a2f2c] focus:border-[#143d33]/40 dark:focus:border-[#4ead82]/50 rounded-full text-[13px] text-[#171717] dark:text-[#f3f1ec] placeholder-[#78756e] dark:placeholder-[#918e86] focus:outline-none transition-colors"
                />
                {catalogSearch && (
                  <button
                    type="button"
                    onClick={() => setCatalogSearch('')}
                    aria-label="Hapus pencarian katalog"
                    className="absolute right-3 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full flex items-center justify-center text-[#78756e] dark:text-[#918e86] hover:text-[#171717] dark:hover:text-[#f3f1ec] text-xs cursor-pointer"
                  >
                    ✕
                  </button>
                )}
              </div>

              {/* Circular Icon Category Strip */}
              <div className="-mx-4 px-4 flex items-start gap-3 overflow-x-auto pb-1 scrollbar-none">
                {categories.map((cat) => {
                  const Icon = cat.icon;
                  const isActive = selectedCategory === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setSelectedCategory(cat.id)}
                      className="flex flex-col items-center gap-1.5 shrink-0 w-[64px] cursor-pointer group"
                    >
                      <div
                        className={`w-12 h-12 rounded-full flex items-center justify-center border transition-colors ${
                          isActive
                            ? 'bg-[#143d33] dark:bg-[#2d7a58] text-white border-[#143d33] dark:border-[#2d7a58]'
                            : 'bg-[#f3f1ec] dark:bg-[#222624] text-[#143d33] dark:text-[#4ead82] border-[#ece9e2] dark:border-[#2a2f2c] group-hover:bg-[#e9e6df] dark:group-hover:bg-[#2a2f2c]'
                        }`}
                      >
                        <Icon className="w-5 h-5 stroke-[1.6]" />
                      </div>
                      <span
                        className={`text-[11px] text-center leading-tight truncate w-full ${
                          isActive
                            ? 'font-semibold text-[#143d33] dark:text-[#4ead82]'
                            : 'font-medium text-[#525252] dark:text-[#c5c2ba]'
                        }`}
                      >
                        {cat.label}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Product Grid Header */}
              <div id="katalog-grid" className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-display text-[17px] font-semibold text-[#171717] dark:text-[#f3f1ec]">
                    {selectedCategory === 'Semua' ? 'Perlengkapan Tersedia' : selectedCategory}
                  </h2>
                  <span className="text-[12px] font-medium text-[#78756e] dark:text-[#918e86] tabular-nums">
                    {filteredItems.length} alat
                  </span>
                </div>

                {filteredItems.length === 0 ? (
                  <div className="bg-white dark:bg-[#191c1a] border border-[#ece9e2] dark:border-[#2a2f2c] rounded-[16px] p-8 text-center space-y-2.5">
                    <Search className="w-7 h-7 mx-auto text-[#78756e] dark:text-[#918e86] opacity-60" />
                    <p className="text-[13px] font-medium text-[#525252] dark:text-[#c5c2ba]">
                      Tidak ada perlengkapan yang cocok dengan pencarian Anda.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setCatalogSearch('');
                        setSelectedCategory('Semua');
                      }}
                      className="min-h-[36px] px-4 py-1.5 rounded-full bg-[#f3f1ec] dark:bg-[#222624] hover:bg-[#e9e6df] dark:hover:bg-[#2a2f2c] text-[#143d33] dark:text-[#4ead82] text-[12px] font-semibold cursor-pointer"
                    >
                      Reset Filter
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
                    {filteredItems.map((item) => {
                      const activeVariant = getActiveVariant(item);
                      const availability = checkEquipmentAvailability(item, 1);
                      const inCart = cart.find(
                        (c) => c.item.id === item.id && (c.variant || '') === (activeVariant || '')
                      );

                      return (
                        <div
                          key={item.id}
                          className="bg-white dark:bg-[#191c1a] border border-[#ece9e2] dark:border-[#2a2f2c] rounded-[16px] p-3 flex flex-col justify-between gap-3 shadow-xs"
                        >
                          <div className="space-y-2">
                            <div className="aspect-[4/3] w-full rounded-[12px] bg-[#f3f1ec] dark:bg-[#222624] overflow-hidden relative border border-[#ece9e2] dark:border-[#2a2f2c] flex items-center justify-center">
                              {item.imageUrl ? (
                                <img
                                  src={item.imageUrl}
                                  alt={item.name}
                                  className="w-full h-full object-cover"
                                  onError={(e) => {
                                    (e.currentTarget as HTMLImageElement).src = '/assets/products/tenda_catalog.jpg';
                                  }}
                                />
                              ) : (
                                <div className="text-[#78756e] dark:text-[#918e86] flex flex-col items-center">
                                  <Tent className="w-7 h-7 text-[#143d33]/60 dark:text-[#4ead82]/60" />
                                  <span className="text-[11px] mt-1 font-medium">{item.category}</span>
                                </div>
                              )}

                              <div className="absolute top-2 right-2">
                                {item.stockReady > 0 ? (
                                  <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-white/95 dark:bg-[#191c1a]/95 text-[#143d33] dark:text-[#4ead82] border border-[#cde0d6] dark:border-[#2e4d3e] tabular-nums">
                                    Ready {item.stockReady}
                                  </span>
                                ) : (
                                  <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#fef2f2] dark:bg-rose-950/40 text-[#b44646] dark:text-rose-400 border border-[#f2cfcf] dark:border-rose-900/40">
                                    Habis
                                  </span>
                                )}
                              </div>
                            </div>

                            <div>
                              <div className="text-[11px] font-medium text-[#78756e] dark:text-[#918e86] truncate">
                                {item.brand} &bull; {item.category}
                              </div>
                              <h3 className="text-[13px] font-semibold text-[#171717] dark:text-[#f3f1ec] leading-snug line-clamp-2 mt-0.5">
                                {item.name}
                              </h3>
                            </div>

                            {/* Pilih Ukuran / Warna */}
                            {item.variants && item.variants.length > 0 && (
                              <div className="flex flex-wrap gap-1 pt-0.5">
                                {item.variants.map((v) => {
                                  const isPicked = activeVariant === v;
                                  return (
                                    <button
                                      key={v}
                                      type="button"
                                      onClick={() =>
                                        setSelectedVariants((prev) => ({ ...prev, [item.id]: v }))
                                      }
                                      className={`px-2 py-0.5 rounded-[8px] text-[11px] font-medium border transition-colors cursor-pointer ${
                                        isPicked
                                          ? 'bg-[#e9f2ed] dark:bg-[#2d7a58]/25 text-[#143d33] dark:text-[#4ead82] border-[#143d33]/40 dark:border-[#4ead82]/40 font-semibold'
                                          : 'bg-[#faf9f6] dark:bg-[#222624] text-[#525252] dark:text-[#c5c2ba] border-[#ece9e2] dark:border-[#2a2f2c] hover:bg-[#f3f1ec] dark:hover:bg-[#2a2f2c]'
                                      }`}
                                    >
                                      {v}
                                    </button>
                                  );
                                })}
                              </div>
                            )}
                          </div>

                          <div className="pt-2 border-t border-[#f0eee8] dark:border-[#2a2f2c] flex items-center justify-between gap-2">
                            <div className="min-w-0">
                              <div className="text-[13px] font-semibold text-[#171717] dark:text-[#f3f1ec] tabular-nums truncate">
                                {formatRupiah(item.rentalPricePerDay)}
                              </div>
                              <div className="text-[11px] text-[#78756e] dark:text-[#918e86] leading-none">per hari</div>
                            </div>

                            {inCart ? (
                              <div className="flex items-center gap-1 bg-[#e9f2ed] dark:bg-[#222624] border border-[#cde0d6] dark:border-[#2e3430] rounded-full p-0.5 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => handleUpdateCartQty(item.id, activeVariant, -1)}
                                  aria-label={`Kurangi ${item.name}`}
                                  className="w-7 h-7 rounded-full bg-white dark:bg-[#191c1a] text-[#171717] dark:text-[#f3f1ec] hover:bg-[#faf9f6] dark:hover:bg-[#2a2f2c] flex items-center justify-center cursor-pointer"
                                >
                                  <Minus className="w-3 h-3" />
                                </button>
                                <span className="font-semibold text-[12px] tabular-nums w-5 text-center text-[#143d33] dark:text-[#4ead82]">
                                  {inCart.qty}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => handleUpdateCartQty(item.id, activeVariant, 1)}
                                  aria-label={`Tambah ${item.name}`}
                                  className="w-7 h-7 rounded-full bg-[#143d33] dark:bg-[#2d7a58] text-white hover:bg-[#0f3129] dark:hover:bg-[#246246] flex items-center justify-center cursor-pointer"
                                >
                                  <Plus className="w-3 h-3" />
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => handleAddToCart(item)}
                                disabled={!availability.available}
                                aria-label={`Tambah ${item.name} ke keranjang`}
                                className="w-8 h-8 rounded-full bg-[#143d33] dark:bg-[#2d7a58] hover:bg-[#0f3129] dark:hover:bg-[#246246] disabled:bg-[#f3f1ec] dark:disabled:bg-[#222624] disabled:text-[#a0a5ac] dark:disabled:text-[#666] text-white flex items-center justify-center shrink-0 transition-colors cursor-pointer"
                              >
                                <Plus className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 2: CEK KODE RESI */}
          {activeTab === 'check-resi' && (
            <div className="max-w-2xl mx-auto space-y-5">
              <div className="bg-white dark:bg-[#191c1a] border border-[#ece9e2] dark:border-[#2a2f2c] p-5 rounded-[16px] space-y-3 shadow-xs">
                <div className="flex items-center gap-2">
                  <Search className="w-4 h-4 text-[#143d33] dark:text-[#4ead82]" />
                  <h3 className="text-[14px] font-semibold text-[#171717] dark:text-[#f3f1ec]">
                    Lacak Status Booking
                  </h3>
                </div>
                <p className="text-xs text-[#78756e] dark:text-[#918e86]">
                  Masukkan Kode Resi reservasi Anda (contoh: SB-RES-2041).
                </p>

                <div className="flex gap-2">
                  <input
                    type="text"
                    value={searchResiCode}
                    onChange={(e) => setSearchResiCode(e.target.value)}
                    placeholder="Contoh: SB-RES-2041"
                    className="flex-1 px-3.5 py-2.5 rounded-[10px] bg-white dark:bg-[#121413] border border-[#ece9e2] dark:border-[#2a2f2c] focus:border-[#143d33] dark:focus:border-[#4ead82] font-mono text-xs uppercase font-semibold text-[#171717] dark:text-[#f3f1ec] placeholder-[#78756e] dark:placeholder-[#666] focus:outline-none"
                  />
                  <button
                    onClick={() => handleSearchResi()}
                    className="px-5 py-2.5 bg-[#143d33] dark:bg-[#2d7a58] hover:bg-[#0f3129] dark:hover:bg-[#246246] text-white rounded-full text-xs font-semibold transition-colors cursor-pointer"
                  >
                    Cek Resi
                  </button>
                </div>

                <div className="pt-1 flex items-center gap-2 flex-wrap">
                  <span className="text-[11px] text-[#78756e] dark:text-[#918e86]">Contoh Resi:</span>
                  {allOrders.slice(0, 4).map((ord) => (
                    <button
                      key={ord.id}
                      onClick={() => {
                        setSearchResiCode(ord.receiptCode);
                        handleSearchResi(ord.receiptCode);
                      }}
                      className="px-3 py-1 rounded-[8px] bg-[#f3f1ec] dark:bg-[#222624] border border-[#ece9e2] dark:border-[#2a2f2c] hover:border-[#143d33] dark:hover:border-[#4ead82] text-[#171717] dark:text-[#f3f1ec] text-[11px] font-mono font-semibold transition-colors cursor-pointer"
                    >
                      {ord.receiptCode}
                    </button>
                  ))}
                </div>
              </div>

              {resiNotFound && (
                <div className="p-4 rounded-[16px] bg-[#fef2f2] dark:bg-rose-950/30 border border-[#f2cfcf] dark:border-rose-900/40 text-[#b44646] dark:text-rose-300 text-xs flex items-center gap-3">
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
                <div className="bg-white dark:bg-[#191c1a] border border-[#ece9e2] dark:border-[#2a2f2c] rounded-[16px] p-6 space-y-5 shadow-xs">
                  <div className="flex items-start justify-between border-b border-[#ece9e2] dark:border-[#2a2f2c] pb-4">
                    <div>
                      <div className="text-[11px] font-medium text-[#143d33] dark:text-[#4ead82]">
                        Bukti reservasi sewa
                      </div>
                      <h4 className="text-lg font-semibold text-[#171717] dark:text-[#f3f1ec] font-mono mt-0.5 tabular-nums">
                        {searchedOrder.receiptCode}
                      </h4>
                      <p className="text-xs text-[#78756e] dark:text-[#918e86]">
                        Sumber: {searchedOrder.source === 'katalog-online' ? 'Katalog Online' : searchedOrder.source === 'chat-ai' ? 'Chat AI' : 'Offline Walk-in'}
                      </p>
                    </div>

                    <div className="text-right">
                      <span
                        className={`inline-block px-3 py-1 rounded-full text-xs font-semibold border ${
                          searchedOrder.status === 'Diajukan'
                            ? 'bg-[#faf5e8] dark:bg-amber-950/40 text-[#a16207] dark:text-amber-300 border-[#f5e6c8] dark:border-amber-900/40'
                            : searchedOrder.status === 'Disiapkan'
                            ? 'bg-[#e9f2ed] dark:bg-[#2d7a58]/20 text-[#2d7a58] dark:text-[#4ead82] border-[#cde0d6] dark:border-[#2e4d3e]'
                            : searchedOrder.status === 'Diambil'
                            ? 'bg-[#143d33] dark:bg-[#2d7a58] text-white border-transparent'
                            : searchedOrder.status === 'Dikembalikan'
                            ? 'bg-[#f3f1ec] dark:bg-[#222624] text-[#525252] dark:text-[#c5c2ba] border-[#ece9e2] dark:border-[#2a2f2c]'
                            : 'bg-[#fef2f2] dark:bg-rose-950/40 text-[#b44646] dark:text-rose-300 border-[#f2cfcf] dark:border-rose-900/40'
                        }`}
                      >
                        {searchedOrder.status}
                      </span>
                      <div className="text-[11px] text-[#78756e] dark:text-[#918e86] mt-1">
                        {searchedOrder.paymentRecorded ? 'Pembayaran Tercatat' : 'Bayar saat pengambilan'}
                      </div>
                    </div>
                  </div>

                  {/* Stepper Tracker */}
                  <div className="p-4 bg-[#faf9f6] dark:bg-[#222624] border border-[#ece9e2] dark:border-[#2a2f2c] rounded-[14px] space-y-2">
                    <div className="text-xs font-semibold text-[#171717] dark:text-[#f3f1ec]">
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
                                ? 'bg-[#143d33] dark:bg-[#2d7a58] text-white border-transparent'
                                : isPast
                                ? 'bg-[#e9f2ed] dark:bg-[#2d7a58]/20 text-[#143d33] dark:text-[#4ead82] border-[#cde0d6] dark:border-[#2e4d3e]'
                                : 'bg-white dark:bg-[#191c1a] text-[#a0a5ac] dark:text-[#666] border-[#ece9e2] dark:border-[#2a2f2c]'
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
                      <div className="text-[#78756e] dark:text-[#918e86] text-[11px]">Nama Pemesan</div>
                      <div className="font-semibold text-[#171717] dark:text-[#f3f1ec] text-sm">
                        {searchedOrder.customerName}
                      </div>
                      <div className="text-[#525252] dark:text-[#c5c2ba] font-mono tabular-nums">
                        {searchedOrder.customerPhone} &bull; {searchedOrder.customerOrigin || 'Yogyakarta'}
                      </div>
                    </div>

                    <div className="space-y-1 sm:text-right">
                      <div className="text-[#78756e] dark:text-[#918e86] text-[11px]">Periode Sewa</div>
                      <div className="font-semibold text-[#143d33] dark:text-[#4ead82] tabular-nums">
                        {searchedOrder.pickupDate} s/d {searchedOrder.returnDate}
                      </div>
                      <div className="text-[#525252] dark:text-[#c5c2ba]">
                        Jaminan: <strong className="text-[#171717] dark:text-[#f3f1ec]">{searchedOrder.guaranteeType}</strong>
                      </div>
                    </div>
                  </div>

                  {/* Daftar Alat */}
                  <div className="space-y-2 pt-2 border-t border-[#ece9e2] dark:border-[#2a2f2c]">
                    <div className="text-xs font-semibold text-[#171717] dark:text-[#f3f1ec]">Daftar Alat Rental</div>
                    <div className="border border-[#ece9e2] dark:border-[#2a2f2c] rounded-[12px] overflow-hidden">
                      <table className="w-full text-left text-xs border-collapse">
                        <thead className="bg-[#f6f6f3] dark:bg-[#222624] border-b border-[#ece9e2] dark:border-[#2a2f2c] text-[#737373] dark:text-[#918e86] text-[11px] font-medium">
                          <tr>
                            <th className="py-2 px-3">Nama Alat</th>
                            <th className="py-2 px-3 text-center">Jumlah</th>
                            <th className="py-2 px-3 text-right">Tarif / Hari</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#ece9e2] dark:divide-[#2a2f2c] bg-white dark:bg-[#191c1a]">
                          {searchedOrder.items.map((it) => (
                            <tr key={it.id}>
                              <td className="py-2.5 px-3 font-medium text-[#171717] dark:text-[#f3f1ec]">
                                <div>{it.name}</div>
                                {it.variant && (
                                  <div className="text-[10px] text-[#143d33] dark:text-[#4ead82] font-semibold">
                                    Varian: {it.variant}
                                  </div>
                                )}
                              </td>
                              <td className="py-2.5 px-3 text-center font-semibold tabular-nums text-[#171717] dark:text-[#f3f1ec]">
                                {it.qty} Unit
                              </td>
                              <td className="py-2.5 px-3 text-right tabular-nums text-[#525252] dark:text-[#c5c2ba]">
                                {formatRupiah(it.pricePerDay)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Total */}
                  <div className="pt-3 border-t border-[#ece9e2] dark:border-[#2a2f2c] flex items-center justify-between">
                    <div>
                      <div className="text-[11px] text-[#78756e] dark:text-[#918e86]">Total Estimasi</div>
                      <div className="text-lg font-semibold text-[#143d33] dark:text-[#4ead82] tabular-nums">
                        {formatRupiah(searchedOrder.totalAmount)}
                      </div>
                    </div>

                    <button
                      onClick={() => handleCopyResi(searchedOrder.receiptCode)}
                      className="px-4 py-2 rounded-[8px] bg-[#f3f1ec] dark:bg-[#222624] hover:bg-[#e9e6df] dark:hover:bg-[#2a2f2c] border border-[#ece9e2] dark:border-[#2a2f2c] text-xs font-semibold text-[#171717] dark:text-[#f3f1ec] flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      {copiedResi ? <Check className="w-4 h-4 text-[#143d33] dark:text-[#4ead82]" /> : <Copy className="w-4 h-4 text-[#78756e] dark:text-[#918e86]" />}
                      <span>{copiedResi ? 'Kode Tersalin' : 'Salin Kode Resi'}</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Floating Cart Summary Bar (Desktop & Mobile) */}
      {activeTab === 'catalog' && totalCartQty > 0 && (
        <div className="bg-white dark:bg-[#191c1a] border-t border-[#ece9e2] dark:border-[#2a2f2c] px-4 py-2.5 shrink-0">
          <div className="max-w-5xl mx-auto flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="text-[11px] text-[#78756e] dark:text-[#918e86] tabular-nums">
                {totalCartQty} item dipilih &middot; Estimasi {rentalDays} hari
              </div>
              <div className="font-display text-[15px] font-semibold text-[#143d33] dark:text-[#4ead82] tabular-nums truncate">
                {formatRupiah(cartTotalAmount)}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setIsCheckoutOpen(true)}
              className="min-h-[40px] px-5 py-2 rounded-full bg-[#143d33] dark:bg-[#2d7a58] hover:bg-[#0f3129] dark:hover:bg-[#246246] text-white text-[12px] font-semibold inline-flex items-center gap-1.5 shrink-0 transition-colors cursor-pointer"
            >
              <span>Checkout</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Navigasi Katalog Pelanggan"
        className="md:hidden bg-white dark:bg-[#191c1a] border-t border-[#ece9e2] dark:border-[#2a2f2c] px-4 py-1.5 flex items-center justify-around shrink-0"
      >
        <button
          type="button"
          onClick={() => setActiveTab('catalog')}
          className={`flex flex-col items-center gap-0.5 py-1 px-3 rounded-[10px] text-[11px] cursor-pointer ${
            activeTab === 'catalog' ? 'text-[#143d33] dark:text-[#4ead82] font-semibold' : 'text-[#78756e] dark:text-[#918e86]'
          }`}
        >
          <LayoutGrid className="w-5 h-5 stroke-[1.6]" />
          <span>Katalog</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('check-resi')}
          className={`flex flex-col items-center gap-0.5 py-1 px-3 rounded-[10px] text-[11px] cursor-pointer ${
            activeTab === 'check-resi' ? 'text-[#143d33] dark:text-[#4ead82] font-semibold' : 'text-[#78756e] dark:text-[#918e86]'
          }`}
        >
          <ReceiptText className="w-5 h-5 stroke-[1.6]" />
          <span>Cek Resi</span>
        </button>

        <button
          type="button"
          onClick={() => setIsCheckoutOpen(true)}
          className="relative flex flex-col items-center gap-0.5 py-1 px-3 rounded-[10px] text-[11px] text-[#78756e] dark:text-[#918e86] hover:text-[#143d33] dark:hover:text-[#4ead82] cursor-pointer"
        >
          <div className="relative">
            <ShoppingBag className="w-5 h-5 stroke-[1.6]" />
            {totalCartQty > 0 && (
              <span className="absolute -top-1 -right-2 min-w-[16px] h-4 px-1 rounded-full bg-[#143d33] dark:bg-[#2d7a58] text-white text-[11px] font-semibold flex items-center justify-center tabular-nums leading-none">
                {totalCartQty}
              </span>
            )}
          </div>
          <span>Keranjang</span>
        </button>
      </nav>

      {/* CHECKOUT MODAL */}
      {isCheckoutOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-60 flex items-center justify-center p-3 sm:p-5 bg-black/60 backdrop-blur-xs"
        >
          <div className="bg-white dark:bg-[#1a1d1b] border border-[#ece9e2] dark:border-[#2e3430] text-[#171717] dark:text-[#f3f1ec] rounded-[20px] max-w-lg w-full p-6 space-y-4 max-h-[90vh] overflow-y-auto shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#ece9e2] dark:border-[#2a2f2c] pb-3.5">
              <div>
                <h3 className="font-display text-[16px] font-semibold text-[#171717] dark:text-[#f3f1ec]">
                  Konfirmasi Pengajuan Booking
                </h3>
                <p className="text-xs text-[#78756e] dark:text-[#918e86]">
                  Lengkapi data pemesan untuk menerbitkan kode resi.
                </p>
              </div>
              <button
                onClick={() => setIsCheckoutOpen(false)}
                aria-label="Tutup form konfirmasi booking"
                className="w-8 h-8 rounded-full bg-[#f3f1ec] dark:bg-[#222624] hover:bg-[#e9e6df] dark:hover:bg-[#2a2f2c] text-[#78756e] dark:text-[#918e86] hover:text-[#171717] dark:hover:text-[#f3f1ec] flex items-center justify-center cursor-pointer transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 bg-[#faf9f6] dark:bg-[#222624] border border-[#ece9e2] dark:border-[#2a2f2c] rounded-[14px] text-xs space-y-2">
              <div className="font-semibold text-[#171717] dark:text-[#f3f1ec] flex items-center justify-between">
                <span>Item Terpilih ({cart.length} Jenis)</span>
                <span className="text-[#143d33] dark:text-[#4ead82] tabular-nums">{rentalDays} Hari</span>
              </div>
              <ul className="divide-y divide-[#ece9e2] dark:divide-[#2a2f2c] max-h-36 overflow-y-auto pr-1">
                {cart.map((c) => (
                  <li key={`${c.item.id}-${c.variant || 'default'}`} className="py-2 flex justify-between items-center text-[11px]">
                    <span className="font-medium text-[#525252] dark:text-[#c5c2ba]">
                      {c.qty}x {c.item.name}{c.variant ? ` (${c.variant})` : ''}
                    </span>
                    <span className="tabular-nums text-[#171717] dark:text-[#f3f1ec] font-semibold">
                      {formatRupiah(c.item.rentalPricePerDay * c.qty * rentalDays)}
                    </span>
                  </li>
                ))}
              </ul>
              <div className="pt-2.5 border-t border-[#ece9e2] dark:border-[#2a2f2c] flex justify-between font-semibold text-xs">
                <span className="text-[#171717] dark:text-[#f3f1ec]">Total Estimasi</span>
                <span className="text-[#143d33] dark:text-[#4ead82] tabular-nums text-sm font-bold">
                  {formatRupiah(cartTotalAmount)}
                </span>
              </div>
            </div>

            <form onSubmit={handleSubmitBooking} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-semibold text-[#171717] dark:text-[#f3f1ec] mb-1.5">
                  Nama Lengkap Pemesan <span className="text-[#b44646] dark:text-rose-400">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Contoh: Rian Anggara"
                  className="w-full px-3.5 py-2.5 rounded-[10px] bg-white dark:bg-[#121413] border border-[#ece9e2] dark:border-[#2e3430] text-[#171717] dark:text-[#f3f1ec] placeholder-[#78756e] dark:placeholder-[#666] focus:outline-none focus:border-[#143d33] dark:focus:border-[#4ead82] text-xs transition-colors"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#171717] dark:text-[#f3f1ec] mb-1.5">
                    No. WhatsApp Aktif <span className="text-[#b44646] dark:text-rose-400">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="0812-xxxx-xxxx"
                    className="w-full px-3.5 py-2.5 rounded-[10px] bg-white dark:bg-[#121413] border border-[#ece9e2] dark:border-[#2e3430] text-[#171717] dark:text-[#f3f1ec] placeholder-[#78756e] dark:placeholder-[#666] font-mono text-xs focus:outline-none focus:border-[#143d33] dark:focus:border-[#4ead82] transition-colors"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-[#171717] dark:text-[#f3f1ec] mb-1.5">
                    Asal Kota / Domisili <span className="text-[#b44646] dark:text-rose-400">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={customerOrigin}
                    onChange={(e) => setCustomerOrigin(e.target.value)}
                    placeholder="Contoh: Sleman / Jogja"
                    className="w-full px-3.5 py-2.5 rounded-[10px] bg-white dark:bg-[#121413] border border-[#ece9e2] dark:border-[#2e3430] text-[#171717] dark:text-[#f3f1ec] placeholder-[#78756e] dark:placeholder-[#666] text-xs focus:outline-none focus:border-[#143d33] dark:focus:border-[#4ead82] transition-colors"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#171717] dark:text-[#f3f1ec] mb-1.5">
                    Tanggal Ambil
                  </label>
                  <input
                    type="date"
                    required
                    value={pickupDate}
                    onChange={(e) => setPickupDate(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-[10px] bg-white dark:bg-[#121413] border border-[#ece9e2] dark:border-[#2e3430] text-[#171717] dark:text-[#f3f1ec] text-xs tabular-nums focus:outline-none focus:border-[#143d33] dark:focus:border-[#4ead82] transition-colors"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-[#171717] dark:text-[#f3f1ec] mb-1.5">
                    Tanggal Kembali
                  </label>
                  <input
                    type="date"
                    required
                    value={returnDate}
                    onChange={(e) => setReturnDate(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-[10px] bg-white dark:bg-[#121413] border border-[#ece9e2] dark:border-[#2e3430] text-[#171717] dark:text-[#f3f1ec] text-xs tabular-nums focus:outline-none focus:border-[#143d33] dark:focus:border-[#4ead82] transition-colors"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#171717] dark:text-[#f3f1ec] mb-1.5">
                    Metode Pembayaran <span className="text-[#b44646] dark:text-rose-400">*</span>
                  </label>
                  <select
                    required
                    value={paymentMethod}
                    onChange={(e) =>
                      setPaymentMethod(e.target.value as PaymentMethod | '')
                    }
                    className="w-full px-3.5 py-2.5 rounded-[10px] bg-white dark:bg-[#121413] border border-[#ece9e2] dark:border-[#2e3430] text-[#171717] dark:text-[#f3f1ec] text-xs focus:outline-none focus:border-[#143d33] dark:focus:border-[#4ead82] transition-colors"
                  >
                    <option value="">Pilih metode...</option>
                    <option value="Tunai">Tunai</option>
                    <option value="Transfer">Transfer Bank</option>
                    <option value="QRIS">QRIS</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-[#171717] dark:text-[#f3f1ec] mb-1.5">
                    Jenis Jaminan Identitas
                  </label>
                  <select
                    value={guaranteeType || ''}
                    onChange={(e) =>
                      setGuaranteeType(
                        (e.target.value || undefined) as GuaranteeType | undefined
                      )
                    }
                    className="w-full px-3.5 py-2.5 rounded-[10px] bg-white dark:bg-[#121413] border border-[#ece9e2] dark:border-[#2e3430] text-[#171717] dark:text-[#f3f1ec] text-xs focus:outline-none focus:border-[#143d33] dark:focus:border-[#4ead82] transition-colors"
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
                <label className="block font-semibold text-[#171717] dark:text-[#f3f1ec] mb-1.5">
                  Catatan Tambahan (Opsional)
                </label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Permintaan khusus pasak, catatan ambil, dll."
                  className="w-full px-3.5 py-2.5 rounded-[10px] bg-white dark:bg-[#121413] border border-[#ece9e2] dark:border-[#2e3430] text-[#171717] dark:text-[#f3f1ec] placeholder-[#78756e] dark:placeholder-[#666] text-xs focus:outline-none focus:border-[#143d33] dark:focus:border-[#4ead82] transition-colors"
                />
              </div>

              <div className="p-3 bg-[#faf5e8] dark:bg-amber-950/30 border border-[#f5e6c8] dark:border-amber-900/40 rounded-[12px] text-[11px] text-[#7c5f22] dark:text-amber-300 leading-relaxed">
                <strong>Catatan:</strong> Pesanan akan berstatus <strong>Diajukan</strong> dan menerbitkan kode resi untuk diverifikasi staf toko saat pengambilan.
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsCheckoutOpen(false)}
                  className="px-4 py-2.5 rounded-[10px] bg-[#f3f1ec] dark:bg-[#222624] hover:bg-[#e9e6df] dark:hover:bg-[#2a2f2c] border border-[#ece9e2] dark:border-[#2a2f2c] text-[#525252] dark:text-[#c5c2ba] font-semibold transition-colors cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2.5 rounded-[10px] bg-[#143d33] dark:bg-[#2d7a58] hover:bg-[#0f3129] dark:hover:bg-[#246246] disabled:opacity-60 disabled:cursor-not-allowed text-white font-semibold transition-colors flex items-center gap-1.5 cursor-pointer shadow-sm"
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
          className="fixed inset-0 z-70 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs"
        >
          <div className="bg-white dark:bg-[#1a1d1b] border border-[#ece9e2] dark:border-[#2e3430] text-[#171717] dark:text-[#f3f1ec] rounded-[20px] max-w-md w-full p-6 text-center space-y-4 shadow-2xl">
            <div className="w-12 h-12 rounded-full bg-[#e9f2ed] dark:bg-[#2d7a58]/20 text-[#143d33] dark:text-[#4ead82] border border-[#cde0d6] dark:border-[#2e4d3e] flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-6 h-6" />
            </div>

            <div>
              <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-[6px] bg-[#faf5e8] dark:bg-amber-950/40 text-[#a16207] dark:text-amber-300 border border-[#f5e6c8] dark:border-amber-900/40">
                Status: Diajukan
              </span>
              <h3 className="font-display text-base font-semibold text-[#171717] dark:text-[#f3f1ec] mt-2">
                Booking Katalog Dibuat
              </h3>
              <p className="text-xs text-[#78756e] dark:text-[#918e86] mt-1">
                Pesanan telah dikirim ke admin Sabana Adventure untuk diverifikasi saat pengambilan.
              </p>
            </div>

            <div className="p-4 bg-[#e9f2ed] dark:bg-[#2d7a58]/20 border border-[#cde0d6] dark:border-[#2e4d3e] rounded-[16px] space-y-1">
              <div className="text-[11px] font-medium text-[#143d33] dark:text-[#4ead82]">
                Kode resi reservasi
              </div>
              <div className="text-2xl font-semibold text-[#143d33] dark:text-[#4ead82] font-mono tracking-wider tabular-nums">
                {createdOrder.receiptCode}
              </div>
              <div className="text-[11px] text-[#525252] dark:text-[#c5c2ba]">
                Simpan kode ini untuk melacak status booking.
              </div>
            </div>

            <div className="flex gap-2">
              <button
                onClick={() => handleCopyResi(createdOrder.receiptCode)}
                className="flex-1 py-2.5 px-3 rounded-[10px] bg-[#f3f1ec] dark:bg-[#222624] hover:bg-[#e9e6df] dark:hover:bg-[#2a2f2c] border border-[#ece9e2] dark:border-[#2a2f2c] font-semibold text-xs text-[#171717] dark:text-[#f3f1ec] flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                {copiedResi ? <Check className="w-4 h-4 text-[#143d33] dark:text-[#4ead82]" /> : <Copy className="w-4 h-4 text-[#78756e] dark:text-[#918e86]" />}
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
                className="flex-1 py-2.5 px-3 rounded-[10px] bg-[#143d33] dark:bg-[#2d7a58] hover:bg-[#0f3129] dark:hover:bg-[#246246] text-white font-semibold text-xs transition-colors cursor-pointer shadow-sm"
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
