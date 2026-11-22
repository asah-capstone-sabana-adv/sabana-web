import React, { useEffect, useRef, useState } from 'react';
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
  Heart,
  Share2,
  ArrowLeft,
  SlidersHorizontal,
  Star,
  Sparkles,
  ChevronRight,
  Home,
  CheckCircle,
} from 'lucide-react';
import { formatRupiah } from '../../utils/rentalAuth';
import { HERO_SLIDES } from '../../utils/heroSlides';
import {
  calculateRentalDays,
  getDefaultRentalDates,
  type BookingDraft,
} from '../../utils/dashboardLogic';
import { validateOrderDraft } from '../../utils/orderValidation';
import { publicApi } from '../../api/public';
import {
  toCustomerOriginDTO,
  toOrderStatus,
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
import {
  stepOrderedTab,
  useHorizontalSwipe,
} from '../../utils/swipeNavigation';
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

export type CatalogViewMode = 'home' | 'catalog-full' | 'product-detail' | 'check-resi';

export const CustomerCatalogModal: React.FC<CustomerCatalogModalProps> = ({
  isOpen,
  onClose,
  stockItems,
  allOrders,
  onAddNewOrder,
}) => {
  // Navigation View Mode: 'home' (Havenly screen 1), 'catalog-full' (Havenly screen 3), 'product-detail' (Havenly screen 2), 'check-resi'
  const [currentView, setCurrentView] = useState<CatalogViewMode>('home');
  const [selectedProduct, setSelectedProduct] = useState<DetailedStockItem | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);

  const navigateToView = (view: CatalogViewMode) => {
    setCurrentView(view);
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const CATALOG_PRIMARY_VIEWS = ['home', 'catalog-full', 'check-resi'] as const;

  // Wishlist state (per item ID)
  const [wishlist, setWishlist] = useState<Record<string, boolean>>({});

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

  // Search in catalog & Sorting in Catalog Full
  const [catalogSearch, setCatalogSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('Semua');
  const [sortBy, setSortBy] = useState<'popular' | 'price-asc' | 'price-desc' | 'stock'>('popular');
  const [isFilterModalOpen, setIsFilterModalOpen] = useState(false);

  // Cart state & per-item selected variant
  const [cart, setCart] = useState<{ item: DetailedStockItem; variant?: string; qty: number }[]>([]);
  const [selectedVariants, setSelectedVariants] = useState<Record<string, string>>({});
  const [detailSelectedQty, setDetailSelectedQty] = useState(1);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);

  // Form Booking Data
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

  // Inline non-blocking feedback banner
  const [inlineAlert, setInlineAlert] = useState<string | null>(null);

  const catalogSwipeHandlers = useHorizontalSwipe({
    onSwipeNext: () => {
      if (currentView === 'product-detail') return;
      const next = stepOrderedTab(CATALOG_PRIMARY_VIEWS, currentView, 'next');
      if (next) navigateToView(next);
    },
    onSwipePrev: () => {
      if (currentView === 'product-detail') {
        navigateToView('catalog-full');
        return;
      }
      const prev = stepOrderedTab(CATALOG_PRIMARY_VIEWS, currentView, 'prev');
      if (prev) {
        navigateToView(prev);
      } else {
        onClose();
      }
    },
    enabled: !isCheckoutOpen && !isFilterModalOpen && !createdOrder,
  });

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isCheckoutOpen && !isFilterModalOpen && !createdOrder) {
        if (currentView === 'product-detail') {
          navigateToView('catalog-full');
        } else if (currentView !== 'home') {
          navigateToView('home');
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isCheckoutOpen, isFilterModalOpen, createdOrder, currentView, onClose]);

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

  const handleAddToCart = (item: DetailedStockItem, qtyToAdd = 1) => {
    const variant = getActiveVariant(item);
    const totalCurrentQty = getTotalQtyInCartForItem(item.id);
    const availability = checkEquipmentAvailability(item, totalCurrentQty + qtyToAdd);

    if (!availability.available) {
      showInlineAlert(`Stok tidak mencukupi: ${availability.message}`);
      return;
    }

    setInlineAlert(null);
    const existing = cart.find(
      (c) => c.item.id === item.id && (c.variant || '') === (variant || '')
    );

    if (existing) {
      setCart((prev) =>
        prev.map((c) =>
          c.item.id === item.id && (c.variant || '') === (variant || '')
            ? { ...c, qty: c.qty + qtyToAdd }
            : c
        )
      );
    } else {
      setCart((prev) => [...prev, { item, variant, qty: qtyToAdd }]);
    }
  };

  const handleUpdateCartQty = (itemId: string, variant: string | undefined, delta: number) => {
    setCart((prev) => {
      const match = prev.find(
        (c) => c.item.id === itemId && (c.variant || '') === (variant || '')
      );
      if (!match) return prev;

      const nextQty = match.qty + delta;
      if (nextQty <= 0) {
        return prev.filter(
          (c) => !(c.item.id === itemId && (c.variant || '') === (variant || ''))
        );
      }

      const otherVariantsTotalQty = prev
        .filter((c) => c.item.id === itemId && (c.variant || '') !== (variant || ''))
        .reduce((sum, c) => sum + c.qty, 0);

      const availability = checkEquipmentAvailability(match.item, otherVariantsTotalQty + nextQty);
      if (!availability.available) {
        showInlineAlert(`Batas stok tercapai: ${availability.message}`);
        return prev;
      }

      return prev.map((c) =>
        c.item.id === itemId && (c.variant || '') === (variant || '')
          ? { ...c, qty: nextQty }
          : c
      );
    });
  };

  const toggleWishlist = (itemId: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    setWishlist((prev) => ({
      ...prev,
      [itemId]: !prev[itemId],
    }));
  };

  const openProductDetail = (item: DetailedStockItem) => {
    setSelectedProduct(item);
    setDetailSelectedQty(1);
    setCurrentView('product-detail');
  };

  const handleSubmitBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cart.length === 0) {
      showInlineAlert('Keranjang masih kosong. Pilih perlengkapan terlebih dahulu.');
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

      const nowIso = new Date().toISOString();
      const newOrder: OrderRecord = {
        id: created.id,
        receiptCode: created.id,
        customerName: validation.data.customerName,
        customerPhone: validation.data.customerPhone,
        customerOrigin: validation.data.customerOrigin,
        pickupDate: validation.data.pickupDate,
        returnDate: validation.data.returnDate,
        rentalDays,
        paymentMethod: validation.data.paymentMethod,
        guaranteeType: validation.data.guaranteeType,
        notes: validation.data.notes?.trim() || undefined,
        items: validation.data.items.map((item, idx) => ({
          id: `${created.id}-${idx + 1}`,
          equipmentId: item.equipmentId,
          name: item.name,
          variant: item.variant,
          size: item.variant || 'ALL',
          qty: item.qty,
          pricePerDay: item.pricePerDay,
          subtotal: item.pricePerDay * item.qty * rentalDays,
        })),
        totalAmount: cartTotalAmount,
        status: toOrderStatus(created.status) || 'Diajukan',
        source: 'katalog-online',
        paymentRecorded: false,
        createdAt: nowIso,
        updatedAt: nowIso,
      };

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

  // Curated hiking collections
  const curatedCollections = [
    {
      id: 'prau-merbabu',
      title: 'Paket Naik Prau & Merbabu',
      desc: 'Tenda dome windproof, sleeping bag polar tebal, dan matras empuk.',
      tag: 'Paling Diminati',
      category: 'Tenda',
      bgImg: '/assets/products/tenda_catalog.jpg',
    },
    {
      id: 'ultralight-gear',
      title: 'Ultralight Summit Pack',
      desc: 'Carrier ergonomis 50-60L, kompor ultralight, nesting ringkas.',
      tag: 'Ringan & Praktis',
      category: 'Carrier & Tas',
      bgImg: '/assets/products/tenda_catalog.jpg',
    },
  ];

  // Filtering & Sorting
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

  const sortedItems = [...filteredItems].sort((a, b) => {
    if (sortBy === 'price-asc') return a.rentalPricePerDay - b.rentalPricePerDay;
    if (sortBy === 'price-desc') return b.rentalPricePerDay - a.rentalPricePerDay;
    if (sortBy === 'stock') return b.stockReady - a.stockReady;
    return 0; // default order / popular
  });

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Halaman Katalog Pelanggan Sabana Adventure"
      className="fixed inset-0 z-50 bg-[var(--sabana-bg)] flex flex-col overflow-hidden text-[var(--sabana-ink)]"
    >
      {/* ========================================================================= */}
      {/* 1. TOP HEADER (Apple Vibrancy Style with Theme Toggle & Back in Detail)   */}
      {/* ========================================================================= */}
      <header className="bg-[var(--sabana-surface)]/85 backdrop-blur-xl border-b border-[var(--sabana-border)] shrink-0 sticky top-0 z-20 pt-[env(safe-area-inset-top)]">
        <div className="max-w-5xl mx-auto px-3 sm:px-6 h-[58px] sm:h-[60px] flex items-center justify-between gap-2">
          {currentView === 'product-detail' ? (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setCurrentView('catalog-full')}
                aria-label="Kembali ke katalog"
                className="w-9 h-9 rounded-full bg-[var(--sabana-control-muted)] hover:bg-[var(--sabana-surface-accent)] border border-[var(--sabana-border)] text-[var(--sabana-ink)] flex items-center justify-center transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
              <span className="font-semibold text-sm truncate max-w-[180px] sm:max-w-xs">
                {selectedProduct?.name || 'Detail Produk'}
              </span>
            </div>
          ) : (
            <div className="flex items-center gap-2 min-w-0 overflow-hidden">
              <SabanaLogo variant="default" showSubtitle={true} subtitle="Basecamp Jombor, Sleman" />
            </div>
          )}

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {currentView === 'product-detail' && selectedProduct && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    if (navigator.share) {
                      void navigator.share({
                        title: selectedProduct.name,
                        text: `Sewa ${selectedProduct.name} di Sabana Adventure: ${formatRupiah(selectedProduct.rentalPricePerDay)}/hari`,
                        url: window.location.href,
                      });
                    } else {
                      navigator.clipboard.writeText(window.location.href);
                      showInlineAlert('Tautan produk berhasil disalin!');
                    }
                  }}
                  aria-label="Bagikan produk"
                  className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-[var(--sabana-control-muted)] hover:bg-[var(--sabana-surface-accent)] border border-[var(--sabana-border)] text-[var(--sabana-ink)] flex items-center justify-center transition-colors cursor-pointer"
                >
                  <Share2 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={(e) => toggleWishlist(selectedProduct.id, e)}
                  aria-label="Tambahkan ke favorit"
                  className={`w-8 h-8 sm:w-9 sm:h-9 rounded-full flex items-center justify-center border transition-colors cursor-pointer ${
                    wishlist[selectedProduct.id]
                      ? 'bg-[var(--sabana-crimson-surface)] border-[var(--sabana-crimson)]/30 text-[var(--sabana-crimson)]'
                      : 'bg-[var(--sabana-control-muted)] hover:bg-[var(--sabana-surface-accent)] border-[var(--sabana-border)] text-[var(--sabana-muted)] hover:text-[var(--sabana-ink)]'
                  }`}
                >
                  <Heart className={`w-4 h-4 ${wishlist[selectedProduct.id] ? 'fill-current' : ''}`} />
                </button>
              </>
            )}

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={isDark ? 'Beralih ke mode terang' : 'Beralih ke mode gelap'}
              title={isDark ? 'Beralih ke mode terang' : 'Beralih ke mode gelap'}
              className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-[var(--sabana-control-muted)] hover:bg-[var(--sabana-surface-accent)] border border-[var(--sabana-border)] text-[var(--sabana-ink)] flex items-center justify-center transition-colors cursor-pointer shrink-0"
            >
              {isDark ? <Sun className="w-4 h-4 text-[var(--sabana-amber)]" /> : <Moon className="w-4 h-4 text-[var(--sabana-muted)]" />}
            </button>

            <button
              type="button"
              onClick={() => setIsCheckoutOpen(true)}
              aria-label="Buka keranjang booking"
              className="relative h-8 sm:h-9 px-2.5 sm:px-3.5 rounded-full bg-[var(--sabana-primary)] hover:bg-[var(--sabana-primary-hover)] text-[var(--sabana-on-primary)] text-[12px] font-semibold flex items-center gap-1.5 transition-colors cursor-pointer tabular-nums shrink-0"
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Keranjang</span>
              <span className="px-1.5 py-0.5 rounded-full bg-white/95 dark:bg-[#080D0A]/75 text-[#1E3A2E] dark:text-[#C7CBB8] text-[11px] font-semibold leading-none">
                {totalCartQty}
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* ========================================================================= */}
      {/* 2. MAIN SCROLLABLE STOREFRONT CONTENT                                     */}
      {/* ========================================================================= */}
      <div
        ref={scrollContainerRef}
        {...catalogSwipeHandlers}
        className="flex-1 overflow-y-auto pb-24 md:pb-12"
      >
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-4 sm:py-6 space-y-6">
          {inlineAlert && (
            <div className="p-3.5 rounded-[12px] glass-crimson-tint text-[var(--sabana-crimson)] text-xs font-medium flex items-center gap-2 shadow-xs">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{inlineAlert}</span>
            </div>
          )}

          {/* ===================================================================== */}
          {/* VIEW 1: BERANDA / HOME (Havenly Screen 1)                              */}
          {/* ===================================================================== */}
          {currentView === 'home' && (
            <div className="space-y-7">
              {/* Search Bar Minimalist 1 Baris */}
              <div
                onClick={() => setCurrentView('catalog-full')}
                className="relative cursor-pointer group"
              >
                <Search className="w-4 h-4 text-[var(--sabana-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none group-hover:text-[var(--sabana-ink)] transition-colors" />
                <div className="w-full h-10 pl-9 pr-3.5 bg-[var(--sabana-surface)] border border-[var(--sabana-border)] group-hover:border-[var(--sabana-border-strong)] rounded-full text-[12px] text-[var(--sabana-muted)] flex items-center justify-between gap-2 transition-colors shadow-xs">
                  <span className="truncate whitespace-nowrap">Cari tenda, carrier, kompor...</span>
                  <SlidersHorizontal className="w-3.5 h-3.5 text-[var(--sabana-muted)] shrink-0" />
                </div>
              </div>

              {/* Hero Editorial Card Havenly Style (Auto-Slide 3 Tema Sabana) */}
              <CustomerHeroCarousel
                onExplore={() => setCurrentView('catalog-full')}
                onCheckResi={() => setCurrentView('check-resi')}
              />

              {/* Shop by Category Havenly Section */}
              <section className="space-y-3.5">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-[17px] font-semibold text-[var(--sabana-ink)]">
                    Shop by Category
                  </h2>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedCategory('Semua');
                      setCurrentView('catalog-full');
                    }}
                    className="text-xs font-semibold text-[var(--sabana-growth)] dark:text-[#C7CBB8] hover:underline cursor-pointer flex items-center gap-1"
                  >
                    <span>View all</span>
                    <ChevronRight className="w-3 h-3" />
                  </button>
                </div>

                <div className="grid grid-cols-4 sm:grid-cols-8 gap-2.5">
                  {categories.slice(1).map((cat) => {
                    const Icon = cat.icon;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => {
                          setSelectedCategory(cat.id);
                          setCurrentView('catalog-full');
                        }}
                        className="flex flex-col items-center gap-2 p-3 rounded-[16px] bg-[var(--sabana-surface)] border border-[var(--sabana-border)] hover:border-[var(--sabana-border-strong)] transition-all cursor-pointer group shadow-2xs"
                      >
                        <div className="w-11 h-11 rounded-full bg-[var(--sabana-surface-accent)] text-[var(--sabana-growth)] dark:text-[#C7CBB8] group-hover:bg-[var(--sabana-primary)] group-hover:text-[var(--sabana-on-primary)] flex items-center justify-center transition-colors">
                          <Icon className="w-5 h-5 stroke-[1.6]" />
                        </div>
                        <span className="text-[11px] font-medium text-[var(--sabana-ink)] text-center leading-tight truncate w-full">
                          {cat.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* Curated Collections Havenly Section */}
              <section className="space-y-3.5">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-[17px] font-semibold text-[var(--sabana-ink)]">
                    Curated Collections
                  </h2>
                  <button
                    type="button"
                    onClick={() => setCurrentView('catalog-full')}
                    className="text-xs font-semibold text-[var(--sabana-growth)] dark:text-[#C7CBB8] hover:underline cursor-pointer flex items-center gap-1"
                  >
                    <span>View all</span>
                    <ChevronRight className="w-3 h-3" />
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {curatedCollections.map((col) => (
                    <div
                      key={col.id}
                      onClick={() => {
                        setSelectedCategory(col.category);
                        setCurrentView('catalog-full');
                      }}
                      className="group cursor-pointer rounded-[20px] overflow-hidden relative bg-[var(--sabana-surface)] border border-[var(--sabana-border)] p-5 flex flex-col justify-between min-h-[170px] shadow-xs hover:border-[var(--sabana-border-strong)] transition-all"
                    >
                      <div className="space-y-1.5 z-10 max-w-[70%]">
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold glass-emerald-tint text-[var(--sabana-growth)] dark:text-[#C7CBB8]">
                          {col.tag}
                        </span>
                        <h3 className="font-display text-[16px] font-bold text-[var(--sabana-ink)] group-hover:text-[var(--sabana-growth)] dark:group-hover:text-[#C7CBB8] transition-colors">
                          {col.title}
                        </h3>
                        <p className="text-[12px] text-[var(--sabana-muted)] leading-relaxed line-clamp-2">
                          {col.desc}
                        </p>
                      </div>

                      <div className="pt-4 flex items-center justify-between z-10">
                        <span className="text-xs font-semibold text-[var(--sabana-growth)] dark:text-[#C7CBB8] inline-flex items-center gap-1">
                          <span>Lihat Paket</span>
                          <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                        </span>
                      </div>

                      <div className="absolute right-0 bottom-0 top-0 w-2/5 opacity-85 pointer-events-none overflow-hidden rounded-r-[20px]">
                        <img
                          src={col.bgImg}
                          alt={col.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        />
                        <div className="absolute inset-0 bg-gradient-to-r from-[var(--sabana-surface)] via-[var(--sabana-surface)]/55 to-transparent" />
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              {/* New Arrivals / Top Equipment Havenly Grid */}
              <section className="space-y-3.5">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="font-display text-[17px] font-semibold text-[var(--sabana-ink)]">
                      Peralatan Terpopuler
                    </h2>
                    <p className="text-xs text-[var(--sabana-muted)]">
                      Alat favorit pendaki dengan stok siap sewa
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setCurrentView('catalog-full')}
                    className="text-xs font-semibold text-[var(--sabana-growth)] dark:text-[#C7CBB8] hover:underline cursor-pointer flex items-center gap-1"
                  >
                    <span>View all</span>
                    <ChevronRight className="w-3 h-3" />
                  </button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
                  {stockItems.slice(0, 4).map((item) => {
                    const isFav = !!wishlist[item.id];
                    return (
                      <div
                        key={item.id}
                        onClick={() => openProductDetail(item)}
                        className="bg-[var(--sabana-surface)] border border-[var(--sabana-border)] rounded-[18px] p-3 flex flex-col justify-between gap-3 shadow-xs hover:border-[var(--sabana-border-strong)] transition-all cursor-pointer group"
                      >
                        <div className="space-y-2">
                          <div className="aspect-[4/3] w-full rounded-[14px] bg-[var(--sabana-surface-muted)] overflow-hidden relative border border-[var(--sabana-border-subtle)] flex items-center justify-center">
                            <img
                              src={item.imageUrl || '/assets/products/tenda_catalog.jpg'}
                              alt={item.name}
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                              onError={(e) => {
                                (e.currentTarget as HTMLImageElement).src = '/assets/products/tenda_catalog.jpg';
                              }}
                            />
                            <button
                              type="button"
                              onClick={(e) => toggleWishlist(item.id, e)}
                              aria-label="Wishlist"
                              className="absolute top-2 right-2 w-7 h-7 rounded-full bg-[var(--sabana-surface)]/85 backdrop-blur-sm border border-[var(--sabana-border)] text-[var(--sabana-muted)] hover:text-[var(--sabana-crimson)] flex items-center justify-center transition-colors shadow-xs"
                            >
                              <Heart className={`w-3.5 h-3.5 ${isFav ? 'fill-rose-500 text-rose-500' : ''}`} />
                            </button>
                          </div>

                          <div>
                            <div className="text-[11px] font-medium text-[var(--sabana-muted)] truncate">
                              {item.brand} &bull; {item.category}
                            </div>
                            <h3 className="text-[13px] font-semibold text-[var(--sabana-ink)] leading-snug line-clamp-2 mt-0.5">
                              {item.name}
                            </h3>
                          </div>
                        </div>

                        <div className="pt-2 border-t border-[var(--sabana-border-subtle)] flex items-center justify-between">
                          <div>
                            <div className="text-[13px] font-bold text-[var(--sabana-ink)] tabular-nums">
                              {formatRupiah(item.rentalPricePerDay)}
                            </div>
                            <div className="text-[10px] text-[var(--sabana-muted)]">per hari</div>
                          </div>
                          <span className="w-7 h-7 rounded-full bg-[var(--sabana-surface-accent)] text-[var(--sabana-growth)] dark:text-[#C7CBB8] group-hover:bg-[var(--sabana-primary)] group-hover:text-[var(--sabana-on-primary)] flex items-center justify-center transition-colors">
                            <Plus className="w-3.5 h-3.5" />
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            </div>
          )}

          {/* ===================================================================== */}
          {/* VIEW 2: DETAIL PRODUK (Compact Editorial Layout)                       */}
          {/* ===================================================================== */}
          {currentView === 'product-detail' && selectedProduct && (
            <div className="max-w-3xl mx-auto">
              <div className="grid grid-cols-1 md:grid-cols-12 gap-4 sm:gap-6 items-start">
                {/* Foto Produk Compact */}
                <div className="md:col-span-5">
                  <div className="h-[215px] sm:h-[280px] md:h-[330px] w-full rounded-[20px] bg-[var(--sabana-surface-muted)] overflow-hidden relative border border-[var(--sabana-border)] shadow-xs flex items-center justify-center">
                    <img
                      src={selectedProduct.imageUrl || '/assets/products/tenda_catalog.jpg'}
                      alt={selectedProduct.name}
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        (e.currentTarget as HTMLImageElement).src = '/assets/products/tenda_catalog.jpg';
                      }}
                    />
                    <div className="absolute top-2.5 left-2.5">
                      {selectedProduct.stockReady > 0 ? (
                        <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-[var(--sabana-surface)]/90 backdrop-blur-md text-[var(--sabana-growth)] dark:text-[#C7CBB8] border border-[var(--sabana-border)] shadow-xs">
                          Ready {selectedProduct.stockReady} Unit
                        </span>
                      ) : (
                        <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold glass-crimson-tint text-[var(--sabana-crimson)]">
                          Habis
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Info, Varian, Strip Fitur, Quantity & CTA */}
                <div className="md:col-span-7 space-y-3.5">
                  {/* Title & Price 1 Baris */}
                  <div>
                    <div className="flex items-baseline justify-between gap-3">
                      <h1 className="font-display text-[20px] sm:text-[23px] font-bold text-[var(--sabana-ink)] leading-snug">
                        {selectedProduct.name}
                      </h1>
                      <div className="text-right shrink-0">
                        <span className="text-[18px] sm:text-[20px] font-bold text-[var(--sabana-ink)] tabular-nums">
                          {formatRupiah(selectedProduct.rentalPricePerDay)}
                        </span>
                        <span className="text-[11px] text-[var(--sabana-muted)] ml-0.5">/hr</span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 mt-1 text-[11px] text-[var(--sabana-muted)]">
                      <span className="inline-flex items-center text-[var(--sabana-amber)] font-semibold">
                        <Star className="w-3.5 h-3.5 fill-current mr-1" />
                        <span className="text-[var(--sabana-ink)]">4.9</span>
                      </span>
                      <span>&middot;</span>
                      <span>{selectedProduct.brand}</span>
                      <span>&middot;</span>
                      <span>{selectedProduct.category}</span>
                    </div>
                  </div>

                  {/* Deskripsi Ringkas + Spec Pills */}
                  <div className="space-y-2">
                    <p className="text-xs text-[var(--sabana-ink-secondary)] leading-relaxed line-clamp-3">
                      {selectedProduct.description ||
                        'Perlengkapan sewa resmi Sabana Adventure. Setiap unit dicuci bersih serta dicek kelengkapan jahitan, pasak, dan framenya sebelum siap disewa.'}
                    </p>
                    {selectedProduct.specifications && (
                      <div className="flex flex-wrap gap-1.5">
                        {selectedProduct.specifications.capacity && (
                          <span className="px-2 py-0.5 rounded-[6px] bg-[var(--sabana-surface-muted)] border border-[var(--sabana-border)] text-[10px] text-[var(--sabana-muted)]">
                            Kapasitas <strong className="text-[var(--sabana-ink)]">{selectedProduct.specifications.capacity}</strong>
                          </span>
                        )}
                        {selectedProduct.specifications.weight && (
                          <span className="px-2 py-0.5 rounded-[6px] bg-[var(--sabana-surface-muted)] border border-[var(--sabana-border)] text-[10px] text-[var(--sabana-muted)]">
                            Berat <strong className="text-[var(--sabana-ink)]">{selectedProduct.specifications.weight}</strong>
                          </span>
                        )}
                        {selectedProduct.specifications.material && (
                          <span className="px-2 py-0.5 rounded-[6px] bg-[var(--sabana-surface-muted)] border border-[var(--sabana-border)] text-[10px] text-[var(--sabana-muted)]">
                            Material <strong className="text-[var(--sabana-ink)]">{selectedProduct.specifications.material}</strong>
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Varian Warna / Ukuran jika ada */}
                  {selectedProduct.variants && selectedProduct.variants.length > 0 && (
                    <div className="space-y-1.5">
                      <div className="text-[11px] font-semibold text-[var(--sabana-ink)]">
                        Pilih Varian
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {selectedProduct.variants.map((v) => {
                          const activeVar = getActiveVariant(selectedProduct);
                          const isPicked = activeVar === v;
                          return (
                            <button
                              key={v}
                              type="button"
                              onClick={() =>
                                setSelectedVariants((prev) => ({ ...prev, [selectedProduct.id]: v }))
                              }
                              className={`px-3 py-1 rounded-full text-[11px] font-semibold border transition-all cursor-pointer ${
                                isPicked
                                  ? 'bg-[var(--sabana-primary)] text-[var(--sabana-on-primary)] border-transparent shadow-xs'
                                  : 'bg-[var(--sabana-surface)] text-[var(--sabana-ink-secondary)] border-[var(--sabana-border)] hover:bg-[var(--sabana-surface-muted)]'
                              }`}
                            >
                              {v}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Strip 4 Ikon Jaminan Horizontal Compact */}
                  <div className="grid grid-cols-4 gap-1.5 py-2.5 border-y border-[var(--sabana-border)] text-center">
                    <div className="flex flex-col items-center gap-1">
                      <Shield className="w-4 h-4 text-[var(--sabana-growth)] dark:text-[#C7CBB8]" />
                      <span className="text-[10px] leading-tight text-[var(--sabana-ink-secondary)]">Bersih &amp; Higienis</span>
                    </div>
                    <div className="flex flex-col items-center gap-1">
                      <Tent className="w-4 h-4 text-[var(--sabana-growth)] dark:text-[#C7CBB8]" />
                      <span className="text-[10px] leading-tight text-[var(--sabana-ink-secondary)]">Waterproof Test</span>
                    </div>
                    <div className="flex flex-col items-center gap-1">
                      <Clock className="w-4 h-4 text-[var(--sabana-growth)] dark:text-[#C7CBB8]" />
                      <span className="text-[10px] leading-tight text-[var(--sabana-ink-secondary)]">Siap Pakai</span>
                    </div>
                    <div className="flex flex-col items-center gap-1">
                      <CheckCircle className="w-4 h-4 text-[var(--sabana-growth)] dark:text-[#C7CBB8]" />
                      <span className="text-[10px] leading-tight text-[var(--sabana-ink-secondary)]">Jaminan Unit</span>
                    </div>
                  </div>

                  {/* Quantity Row + Full-Width Pill CTA */}
                  <div className="space-y-3 pt-0.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-[var(--sabana-ink)]">Jumlah Sewa</span>
                      <div className="flex items-center gap-1.5 bg-[var(--sabana-surface)] border border-[var(--sabana-border)] rounded-full p-0.5 shadow-xs">
                        <button
                          type="button"
                          aria-label="Kurangi jumlah"
                          onClick={() => setDetailSelectedQty((q) => Math.max(1, q - 1))}
                          className="w-7 h-7 rounded-full hover:bg-[var(--sabana-surface-muted)] text-[var(--sabana-ink)] flex items-center justify-center cursor-pointer transition-colors"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="font-semibold text-xs tabular-nums w-7 text-center text-[var(--sabana-ink)]">
                          {detailSelectedQty}
                        </span>
                        <button
                          type="button"
                          aria-label="Tambah jumlah"
                          onClick={() => setDetailSelectedQty((q) => q + 1)}
                          className="w-7 h-7 rounded-full hover:bg-[var(--sabana-surface-muted)] text-[var(--sabana-ink)] flex items-center justify-center cursor-pointer transition-colors"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        handleAddToCart(selectedProduct, detailSelectedQty);
                        showInlineAlert(`Ditambahkan: ${detailSelectedQty}x ${selectedProduct.name}`);
                      }}
                      disabled={selectedProduct.stockReady <= 0}
                      className="w-full min-h-[46px] px-6 py-2.5 rounded-full bg-[var(--sabana-primary)] hover:bg-[var(--sabana-primary-hover)] disabled:bg-[var(--sabana-surface-muted)] disabled:text-[var(--sabana-muted)] text-[var(--sabana-on-primary)] text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 transition-all cursor-pointer shadow-sm"
                    >
                      <ShoppingBag className="w-4 h-4" />
                      <span>
                        Tambah ke Keranjang &bull; {formatRupiah(selectedProduct.rentalPricePerDay * detailSelectedQty)}
                      </span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ===================================================================== */}
          {/* VIEW 3: KATALOG FULL / CATEGORIES (Havenly Screen 3)                   */}
          {/* ===================================================================== */}
          {currentView === 'catalog-full' && (
            <div className="space-y-5">
              {/* Top Search & Filter Bar */}
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-[var(--sabana-muted)] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    aria-label="Cari perlengkapan outdoor"
                    value={catalogSearch}
                    onChange={(e) => setCatalogSearch(e.target.value)}
                    placeholder="Search in categories..."
                    className="w-full min-h-[44px] pl-10 pr-10 py-2 bg-[var(--sabana-surface)] border border-[var(--sabana-border)] focus:border-[var(--sabana-primary-hover)] rounded-full text-[13px] text-[var(--sabana-ink)] placeholder-[var(--sabana-muted)] focus:outline-none transition-colors shadow-2xs"
                  />
                  {catalogSearch && (
                    <button
                      type="button"
                      onClick={() => setCatalogSearch('')}
                      aria-label="Hapus pencarian katalog"
                      className="absolute right-3 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full flex items-center justify-center text-[var(--sabana-muted)] hover:text-[var(--sabana-ink)] text-xs cursor-pointer"
                    >
                      ✕
                    </button>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => setIsFilterModalOpen(true)}
                  className="h-[44px] px-4 rounded-full bg-[var(--sabana-surface)] border border-[var(--sabana-border)] hover:border-[var(--sabana-border-strong)] text-xs font-semibold text-[var(--sabana-ink)] flex items-center gap-1.5 transition-colors cursor-pointer shadow-2xs"
                >
                  <SlidersHorizontal className="w-3.5 h-3.5 text-[var(--sabana-growth)] dark:text-[#C7CBB8]" />
                  <span className="hidden sm:inline">Filter</span>
                </button>
              </div>

              {/* Horizontal Category Pills Havenly Style */}
              <div className="-mx-4 px-4 flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
                {categories.map((cat) => {
                  const isActive = selectedCategory === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setSelectedCategory(cat.id)}
                      className={`h-9 px-4 rounded-full text-xs font-semibold whitespace-nowrap border transition-all cursor-pointer shrink-0 ${
                        isActive
                          ? 'bg-[var(--sabana-primary)] text-[var(--sabana-on-primary)] border-transparent shadow-xs'
                          : 'bg-[var(--sabana-surface)] text-[var(--sabana-ink-secondary)] border-[var(--sabana-border)] hover:bg-[var(--sabana-surface-muted)]'
                      }`}
                    >
                      {cat.label}
                    </button>
                  );
                })}
              </div>

              {/* Sub-header: Count & Sort */}
              <div className="flex items-center justify-between gap-2 pt-1 border-t border-[var(--sabana-border)]">
                <span className="text-xs font-medium text-[var(--sabana-muted)] tabular-nums">
                  {sortedItems.length} items
                </span>

                <div className="flex items-center gap-1.5 text-xs text-[var(--sabana-muted)]">
                  <span>Sort by:</span>
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as any)}
                    className="bg-transparent font-semibold text-[var(--sabana-ink)] focus:outline-none cursor-pointer"
                  >
                    <option value="popular" className="bg-[var(--sabana-surface-elevated)] text-[var(--sabana-ink)]">Popular</option>
                    <option value="price-asc" className="bg-[var(--sabana-surface-elevated)] text-[var(--sabana-ink)]">Harga: Termurah</option>
                    <option value="price-desc" className="bg-[var(--sabana-surface-elevated)] text-[var(--sabana-ink)]">Harga: Tertinggi</option>
                    <option value="stock" className="bg-[var(--sabana-surface-elevated)] text-[var(--sabana-ink)]">Stok Terbanyak</option>
                  </select>
                </div>
              </div>

              {/* Product Grid 2-Column Havenly Style */}
              {sortedItems.length === 0 ? (
                <div className="bg-[var(--sabana-surface)] border border-[var(--sabana-border)] rounded-[20px] p-8 text-center space-y-2.5 shadow-xs">
                  <Search className="w-7 h-7 mx-auto text-[var(--sabana-muted)] opacity-60" />
                  <p className="text-[13px] font-medium text-[var(--sabana-ink-secondary)]">
                    Tidak ada perlengkapan yang cocok dengan filter Anda.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setCatalogSearch('');
                      setSelectedCategory('Semua');
                    }}
                    className="min-h-[36px] px-4 py-1.5 rounded-full bg-[var(--sabana-control-muted)] hover:bg-[var(--sabana-surface-accent)] text-[var(--sabana-ink)] text-xs font-semibold cursor-pointer transition-colors"
                  >
                    Reset Filter
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
                  {sortedItems.map((item) => {
                    const isFav = !!wishlist[item.id];
                    return (
                      <div
                        key={item.id}
                        onClick={() => openProductDetail(item)}
                        className="bg-[var(--sabana-surface)] border border-[var(--sabana-border)] rounded-[18px] p-3 flex flex-col justify-between gap-3 shadow-xs hover:border-[var(--sabana-border-strong)] transition-all cursor-pointer group"
                      >
                        <div className="space-y-2">
                          <div className="aspect-[4/3] w-full rounded-[14px] bg-[var(--sabana-surface-muted)] overflow-hidden relative border border-[var(--sabana-border-subtle)] flex items-center justify-center">
                            <img
                              src={item.imageUrl || '/assets/products/tenda_catalog.jpg'}
                              alt={item.name}
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                              onError={(e) => {
                                (e.currentTarget as HTMLImageElement).src = '/assets/products/tenda_catalog.jpg';
                              }}
                            />
                            <button
                              type="button"
                              onClick={(e) => toggleWishlist(item.id, e)}
                              aria-label="Wishlist"
                              className="absolute top-2 right-2 w-7 h-7 rounded-full bg-[var(--sabana-surface)]/85 backdrop-blur-sm border border-[var(--sabana-border)] text-[var(--sabana-muted)] hover:text-[var(--sabana-crimson)] flex items-center justify-center transition-colors shadow-xs"
                            >
                              <Heart className={`w-3.5 h-3.5 ${isFav ? 'fill-rose-500 text-rose-500' : ''}`} />
                            </button>
                          </div>

                          <div>
                            <div className="text-[11px] font-medium text-[var(--sabana-muted)] truncate">
                              {item.brand} &bull; {item.category}
                            </div>
                            <h3 className="text-[13px] font-semibold text-[var(--sabana-ink)] leading-snug line-clamp-2 mt-0.5">
                              {item.name}
                            </h3>
                          </div>
                        </div>

                        <div className="pt-2 border-t border-[var(--sabana-border-subtle)] flex items-center justify-between">
                          <div>
                            <div className="text-[13px] font-bold text-[var(--sabana-ink)] tabular-nums">
                              {formatRupiah(item.rentalPricePerDay)}
                            </div>
                            <div className="text-[10px] text-[var(--sabana-muted)]">per hari</div>
                          </div>
                          <span className="w-7 h-7 rounded-full bg-[var(--sabana-surface-accent)] text-[var(--sabana-growth)] dark:text-[#C7CBB8] group-hover:bg-[var(--sabana-primary)] group-hover:text-[var(--sabana-on-primary)] flex items-center justify-center transition-colors">
                            <Plus className="w-3.5 h-3.5" />
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* ===================================================================== */}
          {/* VIEW 4: CEK RESI / STATUS BOOKING                                     */}
          {/* ===================================================================== */}
          {currentView === 'check-resi' && (
            <div className="max-w-2xl mx-auto space-y-5">
              <div className="bg-[var(--sabana-surface)] border border-[var(--sabana-border)] p-5 rounded-[16px] space-y-3 shadow-xs">
                <div className="flex items-center gap-2">
                  <Search className="w-4 h-4 text-[var(--sabana-growth)] dark:text-[#C7CBB8]" />
                  <h3 className="text-[14px] font-semibold text-[var(--sabana-ink)]">
                    Lacak Status Booking
                  </h3>
                </div>
                <p className="text-xs text-[var(--sabana-muted)]">
                  Masukkan Kode Resi reservasi Anda (contoh: SB-RES-2041).
                </p>

                <div className="flex gap-2">
                  <input
                    type="text"
                    value={searchResiCode}
                    onChange={(e) => setSearchResiCode(e.target.value)}
                    placeholder="Contoh: SB-RES-2041"
                    className="flex-1 px-3.5 py-2.5 rounded-[10px] bg-[var(--sabana-surface-muted)] border border-[var(--sabana-border-strong)] focus:border-[var(--sabana-primary-hover)] font-mono text-xs uppercase font-semibold text-[var(--sabana-ink)] placeholder-[var(--sabana-muted)] focus:outline-none transition-colors"
                  />
                  <button
                    onClick={() => handleSearchResi()}
                    className="px-5 py-2.5 bg-[var(--sabana-primary)] hover:bg-[var(--sabana-primary-hover)] text-[var(--sabana-on-primary)] rounded-full text-xs font-semibold transition-colors cursor-pointer"
                  >
                    Cek Resi
                  </button>
                </div>

                {allOrders.length > 0 && (
                  <div className="pt-1 flex items-center gap-2 flex-wrap">
                    <span className="text-[11px] text-[var(--sabana-muted)]">Resi Tersimpan:</span>
                    {allOrders.slice(0, 4).map((ord) => (
                      <button
                        key={ord.id}
                        onClick={() => {
                          setSearchResiCode(ord.receiptCode);
                          handleSearchResi(ord.receiptCode);
                        }}
                        className="px-3 py-1 rounded-[8px] bg-[var(--sabana-control-muted)] border border-[var(--sabana-border)] hover:border-[var(--sabana-border-strong)] text-[var(--sabana-ink)] text-[11px] font-mono font-semibold transition-colors cursor-pointer"
                      >
                        {ord.receiptCode}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {resiNotFound && (
                <div className="p-4 rounded-[16px] glass-crimson-tint text-[var(--sabana-crimson)] text-xs flex items-center gap-3">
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
                <div className="bg-[var(--sabana-surface)] border border-[var(--sabana-border)] rounded-[16px] p-6 space-y-5 shadow-xs">
                  <div className="flex items-start justify-between border-b border-[var(--sabana-border)] pb-4">
                    <div>
                      <div className="text-[11px] font-medium text-[var(--sabana-growth)] dark:text-[#C7CBB8]">
                        Bukti reservasi sewa
                      </div>
                      <h4 className="text-lg font-semibold text-[var(--sabana-ink)] font-mono mt-0.5 tabular-nums">
                        {searchedOrder.receiptCode}
                      </h4>
                      <p className="text-xs text-[var(--sabana-muted)]">
                        Sumber: {searchedOrder.source === 'katalog-online' ? 'Katalog Online' : searchedOrder.source === 'chat-ai' ? 'Chat AI' : 'Offline Walk-in'}
                      </p>
                    </div>

                    <div className="text-right">
                      <span
                        className={`inline-block px-3 py-1 rounded-full text-xs font-semibold border ${
                          searchedOrder.status === 'Diajukan'
                            ? 'glass-amber-tint text-[var(--sabana-amber)]'
                            : searchedOrder.status === 'Disiapkan'
                            ? 'glass-emerald-tint text-[var(--sabana-growth)] dark:text-[#C7CBB8]'
                            : searchedOrder.status === 'Diambil'
                            ? 'bg-[var(--sabana-primary)] text-[var(--sabana-on-primary)] border-transparent'
                            : searchedOrder.status === 'Dikembalikan'
                            ? 'bg-[var(--sabana-control-muted)] text-[var(--sabana-ink-secondary)] border-[var(--sabana-border)]'
                            : 'glass-crimson-tint text-[var(--sabana-crimson)]'
                        }`}
                      >
                        {searchedOrder.status}
                      </span>
                      <div className="text-[11px] text-[var(--sabana-muted)] mt-1">
                        {searchedOrder.paymentRecorded ? 'Pembayaran Tercatat' : 'Bayar saat pengambilan'}
                      </div>
                    </div>
                  </div>

                  {/* Stepper Tracker */}
                  <div className="p-4 bg-[var(--sabana-surface-muted)] border border-[var(--sabana-border)] rounded-[14px] space-y-2">
                    <div className="text-xs font-semibold text-[var(--sabana-ink)]">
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
                                ? 'bg-[var(--sabana-primary)] text-[var(--sabana-on-primary)] border-transparent'
                                : isPast
                                ? 'glass-emerald-tint text-[var(--sabana-growth)] dark:text-[#C7CBB8]'
                                : 'bg-[var(--sabana-surface)] text-[var(--sabana-muted)] border-[var(--sabana-border)]'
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
                      <div className="text-[var(--sabana-muted)] text-[11px]">Nama Pemesan</div>
                      <div className="font-semibold text-[var(--sabana-ink)] text-sm">
                        {searchedOrder.customerName}
                      </div>
                      <div className="text-[var(--sabana-ink-secondary)] font-mono tabular-nums">
                        {searchedOrder.customerPhone} &bull; {searchedOrder.customerOrigin || 'Yogyakarta'}
                      </div>
                    </div>

                    <div className="space-y-1 sm:text-right">
                      <div className="text-[var(--sabana-muted)] text-[11px]">Periode Sewa</div>
                      <div className="font-semibold text-[var(--sabana-growth)] dark:text-[#C7CBB8] tabular-nums">
                        {searchedOrder.pickupDate} s/d {searchedOrder.returnDate}
                      </div>
                      <div className="text-[var(--sabana-ink-secondary)]">
                        Jaminan: <strong className="text-[var(--sabana-ink)]">{searchedOrder.guaranteeType}</strong>
                      </div>
                    </div>
                  </div>

                  {/* Daftar Alat */}
                  <div className="space-y-2 pt-2 border-t border-[var(--sabana-border)]">
                    <div className="text-xs font-semibold text-[var(--sabana-ink)]">Daftar Alat Rental</div>
                    <div className="border border-[var(--sabana-border)] rounded-[12px] overflow-hidden">
                      <table className="w-full text-left text-xs border-collapse">
                        <thead className="bg-[var(--sabana-surface-muted)] border-b border-[var(--sabana-border)] text-[var(--sabana-muted)] text-[11px] font-medium">
                          <tr>
                            <th className="py-2 px-3">Nama Alat</th>
                            <th className="py-2 px-3 text-center">Jumlah</th>
                            <th className="py-2 px-3 text-right">Tarif / Hari</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[var(--sabana-border)] bg-[var(--sabana-surface)]">
                          {searchedOrder.items.map((it) => (
                            <tr key={it.id}>
                              <td className="py-2.5 px-3 font-medium text-[var(--sabana-ink)]">
                                <div>{it.name}</div>
                                {it.variant && (
                                  <div className="text-[10px] text-[var(--sabana-growth)] dark:text-[#C7CBB8] font-semibold">
                                    Varian: {it.variant}
                                  </div>
                                )}
                              </td>
                              <td className="py-2.5 px-3 text-center font-semibold tabular-nums text-[var(--sabana-ink)]">
                                {it.qty} Unit
                              </td>
                              <td className="py-2.5 px-3 text-right tabular-nums text-[var(--sabana-ink-secondary)]">
                                {formatRupiah(it.pricePerDay)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Total */}
                  <div className="pt-3 border-t border-[var(--sabana-border)] flex items-center justify-between">
                    <div>
                      <div className="text-[11px] text-[var(--sabana-muted)]">Total Estimasi</div>
                      <div className="text-lg font-semibold text-[var(--sabana-ink)] tabular-nums">
                        {formatRupiah(searchedOrder.totalAmount)}
                      </div>
                    </div>

                    <button
                      onClick={() => handleCopyResi(searchedOrder.receiptCode)}
                      className="px-4 py-2 rounded-[8px] bg-[var(--sabana-control-muted)] hover:bg-[var(--sabana-surface-accent)] border border-[var(--sabana-border)] text-xs font-semibold text-[var(--sabana-ink)] flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      {copiedResi ? <Check className="w-4 h-4 text-[var(--sabana-growth)]" /> : <Copy className="w-4 h-4 text-[var(--sabana-muted)]" />}
                      <span>{copiedResi ? 'Kode Tersalin' : 'Salin Kode Resi'}</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 3. FLOATING CART SUMMARY (Desktop & Mobile)                                */}
      {/* ========================================================================= */}
      {totalCartQty > 0 && currentView !== 'product-detail' && (
        <div className="bg-[var(--sabana-surface)]/90 backdrop-blur-xl border-t border-[var(--sabana-border)] px-4 py-2.5 shrink-0">
          <div className="max-w-5xl mx-auto flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="text-[11px] text-[var(--sabana-muted)] tabular-nums">
                {totalCartQty} item dipilih &middot; Estimasi {rentalDays} hari
              </div>
              <div className="font-display text-[15px] font-semibold text-[var(--sabana-ink)] tabular-nums truncate">
                {formatRupiah(cartTotalAmount)}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setIsCheckoutOpen(true)}
              className="min-h-[40px] px-5 py-2 rounded-full bg-[var(--sabana-primary)] hover:bg-[var(--sabana-primary-hover)] text-[var(--sabana-on-primary)] text-[12px] font-semibold inline-flex items-center gap-1.5 shrink-0 transition-colors cursor-pointer"
            >
              <span>Checkout Booking</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 4. HAVENLY BOTTOM NAVIGATION BAR                                          */}
      {/* ========================================================================= */}
      <nav
        aria-label="Navigasi Katalog Pelanggan"
        className="bg-[var(--sabana-surface)]/85 backdrop-blur-xl border-t border-[var(--sabana-border)] px-4 pt-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))] flex items-center justify-around shrink-0 z-20"
      >
        <button
          type="button"
          onClick={() => setCurrentView('home')}
          className={`flex flex-col items-center gap-0.5 py-1 px-3 rounded-[10px] text-[11px] cursor-pointer transition-colors ${
            currentView === 'home'
              ? 'text-[var(--sabana-growth)] dark:text-[#C7CBB8] font-semibold'
              : 'text-[var(--sabana-muted)] hover:text-[var(--sabana-ink)]'
          }`}
        >
          <Home className="w-5 h-5 stroke-[1.8]" />
          <span>Home</span>
        </button>

        <button
          type="button"
          onClick={() => setCurrentView('catalog-full')}
          className={`flex flex-col items-center gap-0.5 py-1 px-3 rounded-[10px] text-[11px] cursor-pointer transition-colors ${
            currentView === 'catalog-full'
              ? 'text-[var(--sabana-growth)] dark:text-[#C7CBB8] font-semibold'
              : 'text-[var(--sabana-muted)] hover:text-[var(--sabana-ink)]'
          }`}
        >
          <LayoutGrid className="w-5 h-5 stroke-[1.8]" />
          <span>Categories</span>
        </button>

        <button
          type="button"
          onClick={() => setCurrentView('check-resi')}
          className={`flex flex-col items-center gap-0.5 py-1 px-3 rounded-[10px] text-[11px] cursor-pointer transition-colors ${
            currentView === 'check-resi'
              ? 'text-[var(--sabana-growth)] dark:text-[#C7CBB8] font-semibold'
              : 'text-[var(--sabana-muted)] hover:text-[var(--sabana-ink)]'
          }`}
        >
          <ReceiptText className="w-5 h-5 stroke-[1.8]" />
          <span>Cek Resi</span>
        </button>

        <button
          type="button"
          onClick={() => setIsCheckoutOpen(true)}
          className="relative flex flex-col items-center gap-0.5 py-1 px-3 rounded-[10px] text-[11px] text-[var(--sabana-muted)] hover:text-[var(--sabana-ink)] cursor-pointer transition-colors"
        >
          <div className="relative">
            <ShoppingBag className="w-5 h-5 stroke-[1.8]" />
            {totalCartQty > 0 && (
              <span className="absolute -top-1 -right-2 min-w-[16px] h-4 px-1 rounded-full bg-[var(--sabana-primary)] text-[var(--sabana-on-primary)] text-[11px] font-semibold flex items-center justify-center tabular-nums leading-none">
                {totalCartQty}
              </span>
            )}
          </div>
          <span>Cart</span>
        </button>
      </nav>

      {/* ========================================================================= */}
      {/* 5. FILTER MODAL                                                           */}
      {/* ========================================================================= */}
      {isFilterModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-black/65 backdrop-blur-sm"
        >
          <div className="bg-[var(--sabana-surface-elevated)] border border-[var(--sabana-border-strong)] text-[var(--sabana-ink)] rounded-[20px] max-w-sm w-full p-5 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[var(--sabana-border)] pb-3">
              <h3 className="font-display font-semibold text-sm">Filter Perlengkapan</h3>
              <button
                onClick={() => setIsFilterModalOpen(false)}
                className="w-7 h-7 rounded-full bg-[var(--sabana-control-muted)] hover:bg-[var(--sabana-surface-accent)] text-[var(--sabana-muted)] hover:text-[var(--sabana-ink)] flex items-center justify-center cursor-pointer transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-[var(--sabana-ink-secondary)] mb-1">Kategori</label>
                <div className="grid grid-cols-2 gap-1.5">
                  {categories.map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setSelectedCategory(cat.id)}
                      className={`px-3 py-1.5 rounded-[8px] text-[11px] font-medium border text-left truncate transition-colors cursor-pointer ${
                        selectedCategory === cat.id
                          ? 'bg-[var(--sabana-primary)] text-[var(--sabana-on-primary)] border-transparent'
                          : 'bg-[var(--sabana-surface-muted)] text-[var(--sabana-ink-secondary)] border-[var(--sabana-border)] hover:text-[var(--sabana-ink)]'
                      }`}
                    >
                      {cat.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block font-semibold text-[var(--sabana-ink-secondary)] mb-1">Urutan (Sorting)</label>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as any)}
                  className="w-full px-3 py-2 rounded-[8px] bg-[var(--sabana-surface-muted)] border border-[var(--sabana-border-strong)] text-[var(--sabana-ink)] text-xs focus:outline-none focus:border-[var(--sabana-primary-hover)]"
                >
                  <option value="popular" className="bg-[var(--sabana-surface-elevated)] text-[var(--sabana-ink)]">Paling Populer</option>
                  <option value="price-asc" className="bg-[var(--sabana-surface-elevated)] text-[var(--sabana-ink)]">Harga Sewa: Termurah</option>
                  <option value="price-desc" className="bg-[var(--sabana-surface-elevated)] text-[var(--sabana-ink)]">Harga Sewa: Tertinggi</option>
                  <option value="stock" className="bg-[var(--sabana-surface-elevated)] text-[var(--sabana-ink)]">Stok Ready Terbanyak</option>
                </select>
              </div>
            </div>

            <div className="pt-2 flex gap-2">
              <button
                type="button"
                onClick={() => {
                  setSelectedCategory('Semua');
                  setSortBy('popular');
                  setIsFilterModalOpen(false);
                }}
                className="flex-1 py-2 rounded-[10px] bg-[var(--sabana-control-muted)] hover:bg-[var(--sabana-surface-accent)] border border-[var(--sabana-border)] text-[var(--sabana-ink-secondary)] text-xs font-semibold cursor-pointer transition-colors"
              >
                Reset
              </button>
              <button
                type="button"
                onClick={() => setIsFilterModalOpen(false)}
                className="flex-1 py-2 rounded-[10px] bg-[var(--sabana-primary)] hover:bg-[var(--sabana-primary-hover)] text-[var(--sabana-on-primary)] text-xs font-semibold cursor-pointer transition-colors"
              >
                Terapkan
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 6. CHECKOUT MODAL                                                         */}
      {/* ========================================================================= */}
      {isCheckoutOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-60 flex items-center justify-center p-3 sm:p-5 bg-black/65 backdrop-blur-sm"
        >
          <div className="bg-[var(--sabana-surface-elevated)] border border-[var(--sabana-border-strong)] text-[var(--sabana-ink)] rounded-[20px] max-w-lg w-full p-6 space-y-4 max-h-[90vh] overflow-y-auto shadow-2xl">
            <div className="flex items-center justify-between border-b border-[var(--sabana-border)] pb-3.5">
              <div>
                <h3 className="font-display text-[16px] font-semibold text-[var(--sabana-ink)]">
                  Konfirmasi Pengajuan Booking
                </h3>
                <p className="text-xs text-[var(--sabana-muted)]">
                  Lengkapi data pemesan untuk menerbitkan kode resi.
                </p>
              </div>
              <button
                onClick={() => setIsCheckoutOpen(false)}
                aria-label="Tutup form konfirmasi booking"
                className="w-8 h-8 rounded-full bg-[var(--sabana-control-muted)] hover:bg-[var(--sabana-surface-accent)] text-[var(--sabana-muted)] hover:text-[var(--sabana-ink)] flex items-center justify-center cursor-pointer transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 bg-[var(--sabana-surface-muted)] border border-[var(--sabana-border)] rounded-[14px] text-xs space-y-2">
              <div className="font-semibold text-[var(--sabana-ink)] flex items-center justify-between">
                <span>Item Terpilih ({cart.length} Jenis)</span>
                <span className="text-[var(--sabana-growth)] dark:text-[#C7CBB8] tabular-nums">{rentalDays} Hari</span>
              </div>
              <ul className="divide-y divide-[var(--sabana-border)] max-h-36 overflow-y-auto pr-1">
                {cart.map((c) => (
                  <li key={`${c.item.id}-${c.variant || 'default'}`} className="py-2 flex justify-between items-center text-[11px]">
                    <span className="font-medium text-[var(--sabana-ink-secondary)]">
                      {c.qty}x {c.item.name}{c.variant ? ` (${c.variant})` : ''}
                    </span>
                    <span className="tabular-nums text-[var(--sabana-ink)] font-semibold">
                      {formatRupiah(c.item.rentalPricePerDay * c.qty * rentalDays)}
                    </span>
                  </li>
                ))}
              </ul>
              <div className="pt-2.5 border-t border-[var(--sabana-border)] flex justify-between font-semibold text-xs">
                <span className="text-[var(--sabana-ink)]">Total Estimasi</span>
                <span className="text-[var(--sabana-growth)] dark:text-[#C7CBB8] tabular-nums text-sm font-bold">
                  {formatRupiah(cartTotalAmount)}
                </span>
              </div>
            </div>

            <form onSubmit={handleSubmitBooking} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-semibold text-[var(--sabana-ink-secondary)] mb-1.5">
                  Nama Lengkap Pemesan <span className="text-[var(--sabana-crimson)]">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Contoh: Rian Anggara"
                  className="w-full px-3.5 py-2.5 rounded-[10px] bg-[var(--sabana-surface-muted)] border border-[var(--sabana-border-strong)] text-[var(--sabana-ink)] placeholder-[var(--sabana-muted)] text-xs transition-colors focus:outline-none focus:border-[var(--sabana-primary-hover)]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[var(--sabana-ink-secondary)] mb-1.5">
                    No. WhatsApp Aktif <span className="text-[var(--sabana-crimson)]">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="0812-xxxx-xxxx"
                    className="w-full px-3.5 py-2.5 rounded-[10px] bg-[var(--sabana-surface-muted)] border border-[var(--sabana-border-strong)] text-[var(--sabana-ink)] placeholder-[var(--sabana-muted)] font-mono text-xs focus:outline-none focus:border-[var(--sabana-primary-hover)] transition-colors"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-[var(--sabana-ink-secondary)] mb-1.5">
                    Asal Kota / Domisili <span className="text-[var(--sabana-crimson)]">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={customerOrigin}
                    onChange={(e) => setCustomerOrigin(e.target.value)}
                    placeholder="Contoh: Sleman / Jogja"
                    className="w-full px-3.5 py-2.5 rounded-[10px] bg-[var(--sabana-surface-muted)] border border-[var(--sabana-border-strong)] text-[var(--sabana-ink)] placeholder-[var(--sabana-muted)] text-xs focus:outline-none focus:border-[var(--sabana-primary-hover)] transition-colors"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[var(--sabana-ink-secondary)] mb-1.5">
                    Tanggal Ambil
                  </label>
                  <input
                    type="date"
                    required
                    value={pickupDate}
                    onChange={(e) => setPickupDate(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-[10px] bg-[var(--sabana-surface-muted)] border border-[var(--sabana-border-strong)] text-[var(--sabana-ink)] text-xs tabular-nums focus:outline-none focus:border-[var(--sabana-primary-hover)] transition-colors"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-[var(--sabana-ink-secondary)] mb-1.5">
                    Tanggal Kembali
                  </label>
                  <input
                    type="date"
                    required
                    value={returnDate}
                    onChange={(e) => setReturnDate(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-[10px] bg-[var(--sabana-surface-muted)] border border-[var(--sabana-border-strong)] text-[var(--sabana-ink)] text-xs tabular-nums focus:outline-none focus:border-[var(--sabana-primary-hover)] transition-colors"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[var(--sabana-ink-secondary)] mb-1.5">
                    Metode Pembayaran <span className="text-[var(--sabana-crimson)]">*</span>
                  </label>
                  <select
                    required
                    value={paymentMethod}
                    onChange={(e) =>
                      setPaymentMethod(e.target.value as PaymentMethod | '')
                    }
                    className="w-full px-3.5 py-2.5 rounded-[10px] bg-[var(--sabana-surface-muted)] border border-[var(--sabana-border-strong)] text-[var(--sabana-ink)] text-xs focus:outline-none focus:border-[var(--sabana-primary-hover)] transition-colors"
                  >
                    <option value="" className="bg-[var(--sabana-surface-elevated)] text-[var(--sabana-ink)]">Pilih metode...</option>
                    <option value="Tunai" className="bg-[var(--sabana-surface-elevated)] text-[var(--sabana-ink)]">Tunai</option>
                    <option value="Transfer" className="bg-[var(--sabana-surface-elevated)] text-[var(--sabana-ink)]">Transfer Bank</option>
                    <option value="QRIS" className="bg-[var(--sabana-surface-elevated)] text-[var(--sabana-ink)]">QRIS</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-[var(--sabana-ink-secondary)] mb-1.5">
                    Jenis Jaminan Identitas
                  </label>
                  <select
                    value={guaranteeType || ''}
                    onChange={(e) =>
                      setGuaranteeType(
                        (e.target.value || undefined) as GuaranteeType | undefined
                      )
                    }
                    className="w-full px-3.5 py-2.5 rounded-[10px] bg-[var(--sabana-surface-muted)] border border-[var(--sabana-border-strong)] text-[var(--sabana-ink)] text-xs focus:outline-none focus:border-[var(--sabana-primary-hover)] transition-colors"
                  >
                    <option value="" className="bg-[var(--sabana-surface-elevated)] text-[var(--sabana-ink)]">Dipilih saat serah terima...</option>
                    <option value="KTP" className="bg-[var(--sabana-surface-elevated)] text-[var(--sabana-ink)]">KTP Asli</option>
                    <option value="SIM" className="bg-[var(--sabana-surface-elevated)] text-[var(--sabana-ink)]">SIM A/C Asli</option>
                    <option value="KTM" className="bg-[var(--sabana-surface-elevated)] text-[var(--sabana-ink)]">Kartu Mahasiswa (KTM)</option>
                    <option value="Kartu Pelajar" className="bg-[var(--sabana-surface-elevated)] text-[var(--sabana-ink)]">Kartu Pelajar</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-[var(--sabana-ink-secondary)] mb-1.5">
                  Catatan Tambahan (Opsional)
                </label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Permintaan khusus pasak, catatan ambil, dll."
                  className="w-full px-3.5 py-2.5 rounded-[10px] bg-[var(--sabana-surface-muted)] border border-[var(--sabana-border-strong)] text-[var(--sabana-ink)] placeholder-[var(--sabana-muted)] text-xs focus:outline-none focus:border-[var(--sabana-primary-hover)] transition-colors"
                />
              </div>

              <div className="p-3 glass-amber-tint rounded-[12px] text-[11px] text-[var(--sabana-amber)] leading-relaxed">
                <strong>Catatan:</strong> Pesanan akan berstatus <strong>Diajukan</strong> dan menerbitkan kode resi untuk diverifikasi staf toko saat pengambilan.
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsCheckoutOpen(false)}
                  className="px-4 py-2.5 rounded-[10px] bg-[var(--sabana-control-muted)] hover:bg-[var(--sabana-surface-accent)] border border-[var(--sabana-border)] text-[var(--sabana-ink-secondary)] font-semibold transition-colors cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2.5 rounded-[10px] bg-[var(--sabana-primary)] hover:bg-[var(--sabana-primary-hover)] disabled:opacity-60 disabled:cursor-not-allowed text-[var(--sabana-on-primary)] font-semibold transition-colors flex items-center gap-1.5 cursor-pointer shadow-sm"
                >
                  <span>{isSubmitting ? 'Memproses...' : 'Ajukan Booking'}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 7. ORDER SUCCESS DIALOG                                                   */}
      {/* ========================================================================= */}
      {createdOrder && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-70 flex items-center justify-center p-4 bg-black/65 backdrop-blur-sm"
        >
          <div className="bg-[var(--sabana-surface-elevated)] border border-[var(--sabana-border-strong)] text-[var(--sabana-ink)] rounded-[20px] max-w-md w-full p-6 text-center space-y-4 shadow-2xl">
            <div className="w-12 h-12 rounded-full glass-emerald-tint text-[var(--sabana-growth)] flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-6 h-6" />
            </div>

            <div>
              <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-[6px] glass-amber-tint text-[var(--sabana-amber)]">
                Status: Diajukan
              </span>
              <h3 className="font-display text-base font-semibold text-[var(--sabana-ink)] mt-2">
                Booking Katalog Dibuat
              </h3>
              <p className="text-xs text-[var(--sabana-muted)] mt-1">
                Pesanan telah dikirim ke admin Sabana Adventure untuk diverifikasi saat pengambilan.
              </p>
            </div>

            <div className="p-4 glass-emerald-tint rounded-[16px] space-y-1">
              <div className="text-[11px] font-medium text-[var(--sabana-growth)] dark:text-[#C7CBB8]">
                Kode resi reservasi
              </div>
              <div className="text-2xl font-semibold text-[var(--sabana-ink)] font-mono tracking-wider tabular-nums">
                {createdOrder.receiptCode}
              </div>
              <div className="text-[11px] text-[var(--sabana-ink-secondary)]">
                Simpan kode ini untuk melacak status booking.
              </div>
            </div>

            <div className="flex gap-2">
              <button
                onClick={() => handleCopyResi(createdOrder.receiptCode)}
                className="flex-1 py-2.5 px-3 rounded-[10px] bg-[var(--sabana-control-muted)] hover:bg-[var(--sabana-surface-accent)] border border-[var(--sabana-border)] font-semibold text-xs text-[var(--sabana-ink)] flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                {copiedResi ? <Check className="w-4 h-4 text-[var(--sabana-growth)]" /> : <Copy className="w-4 h-4 text-[var(--sabana-muted)]" />}
                <span>{copiedResi ? 'Tersalin' : 'Salin Kode'}</span>
              </button>
              <button
                onClick={() => {
                  const resi = createdOrder.receiptCode;
                  setCreatedOrder(null);
                  setCurrentView('check-resi');
                  setSearchResiCode(resi);
                  handleSearchResi(resi);
                }}
                className="flex-1 py-2.5 px-3 rounded-[10px] bg-[var(--sabana-primary)] hover:bg-[var(--sabana-primary-hover)] text-[var(--sabana-on-primary)] font-semibold text-xs transition-colors cursor-pointer shadow-sm"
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

interface CustomerHeroCarouselProps {
  onExplore: () => void;
  onCheckResi: () => void;
}

const CustomerHeroCarousel: React.FC<CustomerHeroCarouselProps> = ({
  onExplore,
  onCheckResi,
}) => {
  const [slideIndex, setSlideIndex] = useState(0);

  useEffect(() => {
    if (
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }
    const timer = window.setInterval(() => {
      setSlideIndex((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 4500);
    return () => window.clearInterval(timer);
  }, []);

  const current = HERO_SLIDES[slideIndex];

  return (
    <section className="relative rounded-[22px] overflow-hidden min-h-[185px] sm:min-h-[205px] flex flex-col justify-end p-5 sm:p-6 border border-[var(--sabana-border)] shadow-sm group bg-[#080D0A]">
      {HERO_SLIDES.map((slide, idx) => (
        <img
          key={slide.id}
          src={slide.src}
          alt={slide.alt}
          aria-hidden={idx !== slideIndex}
          className={`absolute inset-0 w-full h-full object-cover object-center transition-opacity duration-700 group-hover:scale-105 ${
            idx === slideIndex ? 'opacity-100' : 'opacity-0'
          }`}
        />
      ))}
      <div className="absolute inset-0 bg-gradient-to-r from-[#080D0A]/92 via-[#080D0A]/62 to-[#080D0A]/25" />

      <div className="relative z-10 space-y-2 max-w-sm sm:max-w-md text-[#F5F6F2]">
        <span className="inline-block text-[10px] font-semibold tracking-wider uppercase text-[#C7CBB8]">
          {current.eyebrow}
        </span>
        <h1 className="font-display text-[18px] sm:text-[22px] font-bold leading-tight tracking-tight drop-shadow-xs">
          {current.headline}
        </h1>
        <p className="text-[11px] sm:text-[12px] text-[#C7CBB8] leading-normal line-clamp-2">
          {current.subline}
        </p>
        <div className="pt-1 flex items-center gap-2">
          <button
            type="button"
            onClick={onExplore}
            className="h-8 px-4 rounded-full bg-[#C7CBB8] text-[#080D0A] hover:bg-[#F5F6F2] text-[11px] font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs"
          >
            <span>Explore Collection</span>
            <ArrowRight className="w-3 h-3" />
          </button>
          <button
            type="button"
            onClick={onCheckResi}
            className="h-8 px-3 rounded-full bg-black/45 hover:bg-black/65 text-[#F5F6F2] border border-white/20 text-[11px] font-medium inline-flex items-center gap-1 transition-colors cursor-pointer backdrop-blur-xs"
          >
            <ReceiptText className="w-3 h-3" />
            <span>Cek Resi</span>
          </button>
        </div>
      </div>

      {/* Dot pagination indicator */}
      <div className="absolute bottom-3.5 right-4 flex items-center gap-1.5 z-10" role="tablist" aria-label="Slide Hero Katalog">
        {HERO_SLIDES.map((slide, idx) => (
          <button
            key={slide.id}
            type="button"
            aria-label={`Tampilkan slide ${idx + 1}: ${slide.eyebrow}`}
            aria-selected={idx === slideIndex}
            onClick={() => setSlideIndex(idx)}
            className={`h-1.5 rounded-full transition-all cursor-pointer ${
              idx === slideIndex
                ? 'w-4 bg-[#C7CBB8] shadow-xs'
                : 'w-1.5 bg-white/40 hover:bg-white/70'
            }`}
          />
        ))}
      </div>
    </section>
  );
};
