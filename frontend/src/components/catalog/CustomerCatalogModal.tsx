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

const CATALOG_WELCOME_KEY = 'sabana_catalog_welcome_seen_v1';

export const CustomerCatalogModal: React.FC<CustomerCatalogModalProps> = ({
  isOpen,
  onClose,
  stockItems,
  allOrders,
  onAddNewOrder,
}) => {
  // Navigation View Mode: Trailora Clean Editorial ('home', 'catalog-full', 'product-detail', 'check-resi')
  const [showWelcome, setShowWelcome] = useState<boolean>(() => {
    try {
      return sessionStorage.getItem(CATALOG_WELCOME_KEY) !== '1';
    } catch {
      return false;
    }
  });
  const [currentView, setCurrentView] = useState<CatalogViewMode>('home');
  const [selectedProduct, setSelectedProduct] = useState<DetailedStockItem | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);

  const dismissWelcome = () => {
    try {
      sessionStorage.setItem(CATALOG_WELCOME_KEY, '1');
    } catch {
      // ignore storage errors
    }
    setShowWelcome(false);
  };

  const navigateToView = (view: CatalogViewMode) => {
    setCurrentView(view);
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const CATALOG_PRIMARY_VIEWS = ['home', 'catalog-full', 'check-resi'] as const;

  // Wishlist state (per item ID)
  const [wishlist, setWishlist] = useState<Record<string, boolean>>({});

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

  if (showWelcome) {
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Selamat Datang di Katalog Sabana Adventure"
        className="fixed inset-0 z-50 bg-[#FFFFFF] text-[#111B14] flex flex-col overflow-y-auto"
      >
        <div className="max-w-md w-full mx-auto flex-1 flex flex-col justify-between px-5 pt-[calc(1.25rem+env(safe-area-inset-top))] pb-[calc(1.5rem+env(safe-area-inset-bottom))]">
          {/* Top Brand + Skip */}
          <div className="flex items-center justify-between gap-2 [&_span]:!text-[#111B14]">
            <SabanaLogo variant="default" showSubtitle={false} />
            <button
              type="button"
              onClick={dismissWelcome}
              className="text-[13px] font-medium text-[#586B5E] hover:text-[#111B14] px-2 py-1 cursor-pointer transition-colors"
            >
              Lewati
            </button>
          </div>

          {/* Asymmetrical Editorial Hero (Trailora Screen 1) */}
          <div className="grid grid-cols-12 gap-3 items-center my-auto py-5 relative">
            <div className="col-span-6 space-y-3 z-10">
              <div className="text-[10px] font-semibold tracking-[0.24em] uppercase text-[#586B5E]">
                JELAJAHI
              </div>
              <h1 className="font-trailora-display text-[35px] font-extrabold leading-[0.98] text-[#111B14]">
                Alat <br />
                untuk <br />
                <span className="text-[#2D4F39]">Petualang</span> <br />
                Sejati
              </h1>
              <p className="text-[12px] text-[#586B5E] leading-relaxed pt-1">
                Perlengkapan outdoor terawat untuk setiap pendakianmu.
              </p>
              <div className="pt-3 font-trailora-script text-[22px] leading-none text-[#2D4F39] -rotate-6 inline-block">
                Siap Temani <br /> Pendakianmu
              </div>
            </div>

            <div className="col-span-6 relative">
              <div className="absolute -inset-2 bg-[#EBF1EC] rounded-[36px] -z-0" />
              <div className="relative z-10 space-y-2.5">
                <div className="aspect-[3/4] rounded-[24px] overflow-hidden bg-[#E6EFE8] border border-[#DCE5DE] shadow-sm">
                  <img
                    src="/assets/catalog/trailora_welcome_man.jpg"
                    alt="Pendaki Sabana Adventure"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="aspect-[4/4.2] rounded-[22px] overflow-hidden bg-[#F1F4F0] border border-[#DCE5DE] shadow-sm -translate-x-2">
                  <img
                    src="/assets/catalog/trailora_welcome_woman.jpg"
                    alt="Perlengkapan Camping Sabana"
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Bottom Dots + Get Started CTA */}
          <div className="flex items-center justify-between gap-4 pt-2">
            <div className="flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-[#DCE5DE]" />
              <span className="w-1.5 h-1.5 rounded-full bg-[#DCE5DE]" />
              <span className="w-5 h-1.5 rounded-full bg-[#1E3A2B]" />
            </div>

            <button
              type="button"
              onClick={dismissWelcome}
              className="flex-1 max-w-[230px] min-h-[50px] px-6 rounded-full bg-[#1E3A2B] hover:bg-[#2B4F3B] text-[#FFFFFF] font-trailora-display text-[14px] font-semibold inline-flex items-center justify-center gap-2 shadow-md cursor-pointer transition-colors"
            >
              <span>Mulai Jelajah</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Halaman Katalog Pelanggan Sabana Adventure"
      className="fixed inset-0 z-50 bg-[#FFFFFF] flex flex-col overflow-hidden text-[#111B14]"
    >
      {/* ========================================================================= */}
      {/* 1. TOP HEADER (Trailora Clean White Editorial Header)                     */}
      {/* ========================================================================= */}
      <header className="bg-white/92 backdrop-blur-xl border-b border-[#E4EAE5] shrink-0 sticky top-0 z-20 pt-[env(safe-area-inset-top)]">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-[60px] flex items-center justify-between gap-2">
          {currentView === 'product-detail' ? (
            <div className="flex items-center gap-2.5 min-w-0">
              <button
                type="button"
                onClick={() => setCurrentView('catalog-full')}
                aria-label="Kembali ke katalog"
                className="w-10 h-10 rounded-full bg-[#F1F4F0] hover:bg-[#E6EFE8] border border-[#DCE5DE] text-[#111B14] flex items-center justify-center transition-colors cursor-pointer shrink-0"
              >
                <ArrowLeft className="w-4 h-4 stroke-[2]" />
              </button>
              <span className="font-display font-semibold text-sm text-[#111B14] truncate max-w-[180px] sm:max-w-xs">
                {selectedProduct?.category || 'Detail Produk'}
              </span>
            </div>
          ) : (
            <div className="flex items-center gap-2 min-w-0 overflow-hidden [&_span]:!text-[#111B14]">
              <SabanaLogo variant="default" showSubtitle={true} subtitle="Basecamp Jombor, Sleman" />
            </div>
          )}

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {currentView === 'product-detail' && selectedProduct ? (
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
                  className="w-9 h-9 rounded-full bg-[#F1F4F0] hover:bg-[#E6EFE8] border border-[#DCE5DE] text-[#111B14] flex items-center justify-center transition-colors cursor-pointer"
                >
                  <Share2 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={(e) => toggleWishlist(selectedProduct.id, e)}
                  aria-label="Tambahkan ke favorit"
                  className={`w-9 h-9 rounded-full flex items-center justify-center border transition-colors cursor-pointer ${
                    wishlist[selectedProduct.id]
                      ? 'bg-[#FEE2E2] border-[#FECACA] text-[#C22D2D]'
                      : 'bg-[#F1F4F0] hover:bg-[#E6EFE8] border-[#DCE5DE] text-[#111B14]'
                  }`}
                >
                  <Heart className={`w-4 h-4 ${wishlist[selectedProduct.id] ? 'fill-current' : ''}`} />
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => navigateToView('catalog-full')}
                aria-label="Cari perlengkapan"
                className="w-9 h-9 rounded-full bg-[#F1F4F0] hover:bg-[#E6EFE8] text-[#111B14] flex items-center justify-center transition-colors cursor-pointer shrink-0"
              >
                <Search className="w-4 h-4" />
              </button>
            )}

            <button
              type="button"
              onClick={() => setIsCheckoutOpen(true)}
              aria-label="Buka keranjang booking"
              className="relative h-9 px-3 sm:px-3.5 rounded-full bg-[#1E3A2B] hover:bg-[#2B4F3B] text-[#FFFFFF] text-[12px] font-semibold flex items-center gap-1.5 transition-colors cursor-pointer tabular-nums shrink-0 shadow-xs"
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Keranjang</span>
              <span className="px-1.5 py-0.5 rounded-full bg-[#E6EFE8] text-[#1E3A2B] text-[11px] font-bold leading-none">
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
        className="flex-1 overflow-y-auto pb-28 md:pb-24 bg-[#FFFFFF]"
      >
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-4 sm:py-6 space-y-6">
          {inlineAlert && (
            <div className="p-3.5 rounded-full bg-[#1E3A2B] text-[#FFFFFF] text-xs font-medium flex items-center gap-2 shadow-md">
              <AlertCircle className="w-4 h-4 text-[#A8F0C6] shrink-0" />
              <span>{inlineAlert}</span>
            </div>
          )}

          {/* ===================================================================== */}
          {/* VIEW 1: BERANDA / HOME (Trailora Screen 2 Clean Editorial)             */}
          {/* ===================================================================== */}
          {currentView === 'home' && (
            <div className="space-y-6">
              {/* Hero Editorial Card */}
              <CustomerHeroCarousel
                onExplore={() => setCurrentView('catalog-full')}
                onCheckResi={() => setCurrentView('check-resi')}
              />

              {/* Circular Category Strip (Trailora Style) */}
              <section className="space-y-3">
                <div className="-mx-4 px-4 flex items-start gap-4 overflow-x-auto scrollbar-none pb-1">
                  {categories.map((cat) => {
                    const Icon = cat.icon;
                    const isActive = selectedCategory === cat.id;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => {
                          setSelectedCategory(cat.id);
                          if (cat.id !== 'Semua') {
                            setCurrentView('catalog-full');
                          }
                        }}
                        className="flex flex-col items-center gap-1.5 shrink-0 cursor-pointer group"
                      >
                        <div
                          className={`w-13 h-13 rounded-full flex items-center justify-center transition-all border ${
                            isActive
                              ? 'bg-[#1E3A2B] border-[#1E3A2B] text-[#FFFFFF] shadow-sm'
                              : 'bg-[#F1F4F0] border-[#E4EAE5] text-[#111B14] group-hover:bg-[#E6EFE8]'
                          }`}
                        >
                          <Icon className="w-5 h-5 stroke-[1.7]" />
                        </div>
                        <span
                          className={`text-[11px] whitespace-nowrap pb-1 border-b-2 transition-colors ${
                            isActive
                              ? 'font-bold text-[#1E3A2B] border-[#1E3A2B]'
                              : 'font-medium text-[#586B5E] border-transparent'
                          }`}
                        >
                          {cat.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* Best Picks 2-Column Grid (Trailora Screen 2) */}
              <section className="space-y-3.5">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-[18px] font-bold text-[#111B14]">
                    Pilihan Terbaik
                  </h2>
                  <button
                    type="button"
                    onClick={() => setCurrentView('catalog-full')}
                    className="text-xs font-semibold text-[#1E3A2B] hover:underline cursor-pointer flex items-center gap-0.5"
                  >
                    <span>Lihat Semua</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
                  {stockItems.slice(0, 4).map((item) => {
                    const isFav = !!wishlist[item.id];
                    return (
                      <div
                        key={item.id}
                        onClick={() => openProductDetail(item)}
                        className="bg-[#FFFFFF] border border-[#E4EAE5] rounded-[20px] p-2.5 flex flex-col justify-between gap-2.5 hover:border-[#B5C9BC] hover:shadow-sm transition-all cursor-pointer group"
                      >
                        <div className="space-y-2">
                          <div className="aspect-square w-full rounded-[16px] bg-[#F1F4F0] overflow-hidden relative flex items-center justify-center">
                            <img
                              src={item.imageUrl || '/assets/products/tenda_catalog.jpg'}
                              alt={item.name}
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                              onError={(e) => {
                                (e.currentTarget as HTMLImageElement).src = '/assets/products/tenda_catalog.jpg';
                              }}
                            />
                            {item.stockReady > 0 && (
                              <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-[#1E3A2B] text-[#FFFFFF] text-[9.5px] font-semibold">
                                Ready {item.stockReady}
                              </span>
                            )}
                            <button
                              type="button"
                              onClick={(e) => toggleWishlist(item.id, e)}
                              aria-label="Wishlist"
                              className="absolute top-2 right-2 w-7 h-7 rounded-full bg-white/90 backdrop-blur-sm border border-[#E4EAE5] text-[#586B5E] hover:text-[#C22D2D] flex items-center justify-center transition-colors"
                            >
                              <Heart className={`w-3.5 h-3.5 ${isFav ? 'fill-rose-500 text-rose-500' : ''}`} />
                            </button>
                          </div>

                          <div className="px-0.5">
                            <div className="text-[10.5px] font-medium text-[#586B5E] truncate">
                              {item.brand}
                              {item.specifications?.capacity ? ` · ${item.specifications.capacity}` : ` · ${item.category}`}
                            </div>
                            <h3 className="text-[13px] font-bold text-[#111B14] leading-snug line-clamp-1 mt-0.5">
                              {item.name}
                            </h3>
                            <div className="flex items-center justify-between gap-1 mt-1">
                              <span className="text-[12.5px] font-bold text-[#111B14] tabular-nums">
                                {formatRupiah(item.rentalPricePerDay)}
                                <span className="text-[10px] font-normal text-[#586B5E]">/hr</span>
                              </span>
                              <span className="inline-flex items-center gap-0.5 text-[10.5px] font-semibold text-[#111B14] tabular-nums">
                                <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                                <span>4.9</span>
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* Soft Mint Promo / Cek Resi Banner (Trailora Screen 2 Bottom Card) */}
              <div
                onClick={() => navigateToView('check-resi')}
                className="rounded-[22px] bg-[#E6EFE8] border border-[#CFE0D4] p-4 flex items-center justify-between gap-3 cursor-pointer hover:bg-[#DCE9DF] transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-full bg-[#FFFFFF] text-[#1E3A2B] flex items-center justify-center shrink-0 shadow-2xs">
                    <ReceiptText className="w-4 h-4 stroke-[2]" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[13.5px] font-bold text-[#111B14] truncate">
                      Sudah Booking? Lacak Resi
                    </div>
                    <div className="text-[11.5px] text-[#4B6353] truncate">
                      Pantau status persiapan &amp; pengambilan alatmu
                    </div>
                  </div>
                </div>
                <span className="w-9 h-9 rounded-full bg-[#1E3A2B] text-[#FFFFFF] flex items-center justify-center shrink-0">
                  <ChevronRight className="w-4 h-4" />
                </span>
              </div>

              {/* Curated Collections */}
              <section className="space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-[17px] font-bold text-[#111B14]">
                    Paket Pendakian
                  </h2>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {curatedCollections.map((col) => (
                    <div
                      key={col.id}
                      onClick={() => {
                        setSelectedCategory(col.category);
                        setCurrentView('catalog-full');
                      }}
                      className="group cursor-pointer rounded-[22px] overflow-hidden relative bg-[#F1F4F0] text-[#111B14] border border-[#DCE5DE] p-4.5 flex flex-col justify-between min-h-[150px] transition-all"
                    >
                      <div className="space-y-1.5 z-10 max-w-[66%]">
                        <span className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-[#E6EFE8] text-[#1E3A2B] border border-[#CFE0D4]">
                          {col.tag}
                        </span>
                        <h3 className="font-display text-[16px] font-bold text-[#111B14] leading-snug">
                          {col.title}
                        </h3>
                        <p className="text-[11.5px] text-[#586B5E] leading-relaxed line-clamp-2">
                          {col.desc}
                        </p>
                      </div>

                      <div className="pt-3 flex items-center justify-between z-10">
                        <span className="px-3.5 py-1.5 rounded-full bg-[#1E3A2B] text-[#FFFFFF] text-[11px] font-semibold inline-flex items-center gap-1.5">
                          <span>Lihat Paket</span>
                          <ArrowRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
                        </span>
                      </div>

                      <div className="absolute right-0 bottom-0 top-0 w-2/5 opacity-90 pointer-events-none overflow-hidden rounded-r-[22px]">
                        <img
                          src={col.bgImg}
                          alt={col.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        />
                        <div className="absolute inset-0 bg-gradient-to-r from-[#F1F4F0] via-[#F1F4F0]/50 to-transparent" />
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          )}

          {/* ===================================================================== */}
          {/* VIEW 2: DETAIL PRODUK (Trailora Screen 3 Clean Editorial)              */}
          {/* ===================================================================== */}
          {currentView === 'product-detail' && selectedProduct && (
            <div className="max-w-3xl mx-auto space-y-5 pb-20">
              <div className="grid grid-cols-1 md:grid-cols-12 gap-5 sm:gap-7 items-start">
                {/* Left: Clean Full Product Showcase */}
                <div className="md:col-span-6">
                  <div className="aspect-square sm:aspect-[4/3] rounded-[24px] bg-[#F1F4F0] overflow-hidden relative border border-[#E4EAE5] flex items-center justify-center">
                    <img
                      src={selectedProduct.imageUrl || '/assets/products/tenda_catalog.jpg'}
                      alt={selectedProduct.name}
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        (e.currentTarget as HTMLImageElement).src = '/assets/products/tenda_catalog.jpg';
                      }}
                    />
                    <span className="pointer-events-none absolute bottom-3 right-3 font-trailora-script text-[17px] leading-tight text-white/90 drop-shadow-md -rotate-6 text-right">
                      Siap Temani <br /> Trip Kamu
                    </span>
                    {selectedProduct.stockReady <= 0 && (
                      <div className="absolute top-3 left-3 px-3 py-1 rounded-full bg-[#C22D2D] text-[#FFFFFF] text-[11px] font-semibold">
                        Stok Habis
                      </div>
                    )}
                  </div>
                </div>

                {/* Right: Info, Rating, Price, Variants, Qty & Description */}
                <div className="md:col-span-6 space-y-4">
                  <div>
                    <div className="flex items-center justify-between gap-2 text-[12px] text-[#586B5E]">
                      <span className="font-medium truncate">
                        {selectedProduct.brand} &middot; {selectedProduct.category}
                      </span>
                      <span className="inline-flex items-center gap-1 font-semibold text-[#111B14] shrink-0">
                        <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                        <span>4.9</span>
                        <span className="text-[#586B5E] font-normal">(120)</span>
                      </span>
                    </div>

                    <h1 className="font-display text-[24px] sm:text-[28px] font-bold text-[#111B14] leading-tight tracking-[-0.02em] mt-1">
                      {selectedProduct.name}
                    </h1>

                    <div className="flex items-center gap-2.5 mt-2 tabular-nums">
                      <span className="font-display text-[22px] font-bold text-[#111B14]">
                        {formatRupiah(selectedProduct.rentalPricePerDay)}
                      </span>
                      <span className="text-[12px] text-[#586B5E]">/hari</span>
                      {selectedProduct.stockReady > 0 && (
                        <span className="px-2.5 py-0.5 rounded-full bg-[#E6EFE8] text-[#1E3A2B] border border-[#CFE0D4] text-[11px] font-semibold">
                          Ready {selectedProduct.stockReady} unit
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Varian */}
                  {selectedProduct.variants && selectedProduct.variants.length > 0 && (
                    <div className="space-y-1.5">
                      <div className="text-[12px] font-semibold text-[#111B14]">
                        Pilih Varian
                      </div>
                      <div className="flex flex-wrap gap-2">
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
                              className={`px-3.5 py-1.5 rounded-full text-[12px] font-semibold border transition-all cursor-pointer ${
                                isPicked
                                  ? 'bg-[#1E3A2B] text-[#FFFFFF] border-[#1E3A2B]'
                                  : 'bg-[#FFFFFF] text-[#111B14] border-[#DCE5DE] hover:bg-[#F1F4F0]'
                              }`}
                            >
                              {v}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Jumlah Sewa */}
                  <div className="flex items-center justify-between py-2 border-y border-[#E4EAE5]">
                    <span className="text-[12.5px] font-semibold text-[#111B14]">Jumlah Sewa</span>
                    <div className="flex items-center gap-2 bg-[#F1F4F0] border border-[#DCE5DE] rounded-full p-1">
                      <button
                        type="button"
                        aria-label="Kurangi jumlah"
                        onClick={() => setDetailSelectedQty((q) => Math.max(1, q - 1))}
                        className="w-7 h-7 rounded-full bg-[#FFFFFF] hover:bg-[#E6EFE8] text-[#111B14] flex items-center justify-center cursor-pointer transition-colors"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="font-bold text-xs tabular-nums w-6 text-center text-[#111B14]">
                        {detailSelectedQty}
                      </span>
                      <button
                        type="button"
                        aria-label="Tambah jumlah"
                        onClick={() => setDetailSelectedQty((q) => q + 1)}
                        className="w-7 h-7 rounded-full bg-[#1E3A2B] hover:bg-[#2B4F3B] text-[#FFFFFF] flex items-center justify-center cursor-pointer transition-colors"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Deskripsi & Spesifikasi */}
                  <div className="space-y-2">
                    <p className="text-[12.5px] text-[#4B6353] leading-relaxed">
                      {selectedProduct.description ||
                        'Perlengkapan sewa resmi Sabana Adventure. Setiap unit dicuci bersih serta dicek kelengkapan jahitan, pasak, dan framenya sebelum siap disewa.'}
                    </p>
                    {selectedProduct.specifications && (
                      <div className="flex flex-wrap gap-1.5">
                        {selectedProduct.specifications.capacity && (
                          <span className="px-2.5 py-1 rounded-full bg-[#F1F4F0] border border-[#DCE5DE] text-[11px] text-[#4B6353]">
                            Kapasitas <strong className="text-[#111B14]">{selectedProduct.specifications.capacity}</strong>
                          </span>
                        )}
                        {selectedProduct.specifications.weight && (
                          <span className="px-2.5 py-1 rounded-full bg-[#F1F4F0] border border-[#DCE5DE] text-[11px] text-[#4B6353]">
                            Berat <strong className="text-[#111B14]">{selectedProduct.specifications.weight}</strong>
                          </span>
                        )}
                        {selectedProduct.specifications.material && (
                          <span className="px-2.5 py-1 rounded-full bg-[#F1F4F0] border border-[#DCE5DE] text-[11px] text-[#4B6353]">
                            Material <strong className="text-[#111B14]">{selectedProduct.specifications.material}</strong>
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Strip 4 Ikon Jaminan */}
                  <div className="grid grid-cols-4 gap-2 pt-2 text-center">
                    <div className="flex flex-col items-center gap-1">
                      <span className="w-8 h-8 rounded-full bg-[#E6EFE8] text-[#1E3A2B] flex items-center justify-center">
                        <Shield className="w-4 h-4" />
                      </span>
                      <span className="text-[10px] font-medium text-[#586B5E] leading-tight">Bersih &amp; Higienis</span>
                    </div>
                    <div className="flex flex-col items-center gap-1">
                      <span className="w-8 h-8 rounded-full bg-[#E6EFE8] text-[#1E3A2B] flex items-center justify-center">
                        <Tent className="w-4 h-4" />
                      </span>
                      <span className="text-[10px] font-medium text-[#586B5E] leading-tight">Waterproof Test</span>
                    </div>
                    <div className="flex flex-col items-center gap-1">
                      <span className="w-8 h-8 rounded-full bg-[#E6EFE8] text-[#1E3A2B] flex items-center justify-center">
                        <Clock className="w-4 h-4" />
                      </span>
                      <span className="text-[10px] font-medium text-[#586B5E] leading-tight">Siap Pakai</span>
                    </div>
                    <div className="flex flex-col items-center gap-1">
                      <span className="w-8 h-8 rounded-full bg-[#E6EFE8] text-[#1E3A2B] flex items-center justify-center">
                        <CheckCircle className="w-4 h-4" />
                      </span>
                      <span className="text-[10px] font-medium text-[#586B5E] leading-tight">Jaminan Unit</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Sticky Bottom Dual CTA Bar (Trailora Screen 3) */}
              <div className="fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-xl border-t border-[#E4EAE5] px-4 py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
                <div className="max-w-3xl mx-auto flex items-center gap-2.5">
                  <button
                    type="button"
                    disabled={selectedProduct.stockReady <= 0}
                    onClick={() => {
                      handleAddToCart(selectedProduct, detailSelectedQty);
                      showInlineAlert(`Ditambahkan: ${detailSelectedQty}x ${selectedProduct.name}`);
                    }}
                    className="flex-1 min-h-[48px] px-4 rounded-full bg-[#FFFFFF] hover:bg-[#F1F4F0] border border-[#1E3A2B] text-[#1E3A2B] disabled:opacity-45 text-[13px] font-semibold inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
                  >
                    <ShoppingBag className="w-4 h-4" />
                    <span>+ Keranjang</span>
                  </button>
                  <button
                    type="button"
                    disabled={selectedProduct.stockReady <= 0}
                    onClick={() => {
                      handleAddToCart(selectedProduct, detailSelectedQty);
                      setIsCheckoutOpen(true);
                    }}
                    className="flex-1 min-h-[48px] px-4 rounded-full bg-[#1E3A2B] hover:bg-[#2B4F3B] text-[#FFFFFF] disabled:opacity-45 text-[13px] font-semibold inline-flex items-center justify-center gap-2 cursor-pointer transition-colors shadow-sm"
                  >
                    <span>Booking Sekarang</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ===================================================================== */}
          {/* VIEW 3: KATALOG FULL / CATEGORIES (Trailora Clean White)              */}
          {/* ===================================================================== */}
          {currentView === 'catalog-full' && (
            <div className="space-y-5">
              {/* Top Title + Search & Filter Bar */}
              <div className="space-y-3">
                <div className="flex items-end justify-between gap-2">
                  <div>
                    <h1 className="font-display text-[24px] sm:text-[28px] font-bold text-[#111B14] leading-tight tracking-[-0.02em]">
                      Katalog Alat
                    </h1>
                    <p className="text-[12px] text-[#586B5E] tabular-nums">
                      {sortedItems.length} perlengkapan siap sewa
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 text-xs text-[#111B14]">
                    <select
                      value={sortBy}
                      onChange={(e) => setSortBy(e.target.value as any)}
                      className="bg-[#F1F4F0] border border-[#DCE5DE] rounded-full px-3 py-1.5 font-semibold text-[#111B14] focus:outline-none cursor-pointer"
                    >
                      <option value="popular">Populer</option>
                      <option value="price-asc">Harga: Termurah</option>
                      <option value="price-desc">Harga: Tertinggi</option>
                      <option value="stock">Stok Terbanyak</option>
                    </select>
                  </div>
                </div>

                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <Search className="w-4 h-4 text-[#586B5E] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      aria-label="Cari perlengkapan outdoor"
                      value={catalogSearch}
                      onChange={(e) => setCatalogSearch(e.target.value)}
                      placeholder="Cari tenda, carrier, merek..."
                      className="w-full min-h-[44px] pl-10 pr-10 py-2 bg-[#F1F4F0] border border-[#DCE5DE] focus:bg-[#FFFFFF] focus:border-[#1E3A2B] rounded-full text-[13px] text-[#111B14] placeholder-[#586B5E] focus:outline-none transition-colors"
                    />
                    {catalogSearch && (
                      <button
                        type="button"
                        onClick={() => setCatalogSearch('')}
                        aria-label="Hapus pencarian katalog"
                        className="absolute right-3 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full flex items-center justify-center text-[#586B5E] hover:text-[#111B14] text-xs cursor-pointer"
                      >
                        ✕
                      </button>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => setIsFilterModalOpen(true)}
                    className="h-[44px] px-4 rounded-full bg-[#F1F4F0] hover:bg-[#E6EFE8] border border-[#DCE5DE] text-xs font-semibold text-[#111B14] flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5 text-[#1E3A2B]" />
                    <span className="hidden sm:inline">Filter</span>
                  </button>
                </div>
              </div>

              {/* Horizontal Category Pills */}
              <div className="-mx-4 px-4 flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
                {categories.map((cat) => {
                  const isActive = selectedCategory === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setSelectedCategory(cat.id)}
                      className={`h-9 px-4 rounded-full text-xs font-semibold whitespace-nowrap transition-all cursor-pointer shrink-0 ${
                        isActive
                          ? 'bg-[#1E3A2B] text-[#FFFFFF] shadow-xs'
                          : 'bg-[#F1F4F0] hover:bg-[#E6EFE8] text-[#4B6353] border border-[#DCE5DE]'
                      }`}
                    >
                      {cat.label}
                    </button>
                  );
                })}
              </div>

              {/* Product Grid 2-Column */}
              {sortedItems.length === 0 ? (
                <div className="bg-[#F1F4F0] border border-[#DCE5DE] rounded-[24px] p-8 text-center space-y-3">
                  <Search className="w-7 h-7 mx-auto text-[#586B5E]" />
                  <p className="text-[13px] font-medium text-[#111B14]">
                    Tidak ada perlengkapan yang cocok dengan filter Anda.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setCatalogSearch('');
                      setSelectedCategory('Semua');
                    }}
                    className="min-h-[38px] px-5 py-1.5 rounded-full bg-[#1E3A2B] text-[#FFFFFF] text-xs font-semibold cursor-pointer transition-colors"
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
                        className="bg-[#FFFFFF] text-[#111B14] border border-[#E4EAE5] rounded-[20px] p-2.5 flex flex-col justify-between gap-2.5 hover:border-[#B5C9BC] hover:shadow-sm transition-all cursor-pointer group"
                      >
                        <div className="space-y-2">
                          <div className="aspect-square w-full rounded-[16px] bg-[#F1F4F0] overflow-hidden relative flex items-center justify-center">
                            <img
                              src={item.imageUrl || '/assets/products/tenda_catalog.jpg'}
                              alt={item.name}
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                              onError={(e) => {
                                (e.currentTarget as HTMLImageElement).src = '/assets/products/tenda_catalog.jpg';
                              }}
                            />
                            {item.stockReady > 0 && (
                              <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-[#1E3A2B] text-[#FFFFFF] text-[9.5px] font-semibold">
                                Ready {item.stockReady}
                              </span>
                            )}
                            <button
                              type="button"
                              onClick={(e) => toggleWishlist(item.id, e)}
                              aria-label="Wishlist"
                              className="absolute top-2 right-2 w-7 h-7 rounded-full bg-white/90 backdrop-blur-sm border border-[#E4EAE5] text-[#586B5E] hover:text-[#C22D2D] flex items-center justify-center transition-colors"
                            >
                              <Heart className={`w-3.5 h-3.5 ${isFav ? 'fill-rose-500 text-rose-500' : ''}`} />
                            </button>
                          </div>

                          <div className="px-0.5">
                            <div className="text-[10.5px] font-medium text-[#586B5E] truncate">
                              {item.brand} &bull; {item.category}
                            </div>
                            <h3 className="text-[13px] font-bold text-[#111B14] leading-snug line-clamp-1 mt-0.5">
                              {item.name}
                            </h3>
                            <div className="flex items-center justify-between gap-1 mt-1">
                              <span className="text-[12.5px] font-bold text-[#111B14] tabular-nums">
                                {formatRupiah(item.rentalPricePerDay)}
                                <span className="text-[10px] font-normal text-[#586B5E]">/hr</span>
                              </span>
                              <span className="inline-flex items-center gap-0.5 text-[10.5px] font-semibold text-[#111B14] tabular-nums">
                                <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                                <span>4.9</span>
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* ===================================================================== */}
          {/* VIEW 4: CEK RESI / STATUS BOOKING (Bright Spotlight on Green Canvas)  */}
          {/* ===================================================================== */}
          {currentView === 'check-resi' && (
            <div className="max-w-2xl mx-auto space-y-5">
              <div className="space-y-1">
                <h1 className="font-display text-[24px] sm:text-[28px] font-bold text-[#111B14] leading-tight tracking-[-0.02em]">
                  Lacak Resi
                </h1>
                <p className="text-[12.5px] text-[#586B5E]">
                  Masukkan kode resi reservasi Anda untuk memantau status sewa.
                </p>
              </div>

              <div className="bg-[#F4F6F3] text-[#111B14] border border-[#D2DFD6] p-5 rounded-[24px] space-y-3 shadow-md">
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={searchResiCode}
                    onChange={(e) => setSearchResiCode(e.target.value)}
                    placeholder="Contoh: SB-RES-2041"
                    className="flex-1 px-4 py-2.5 rounded-full bg-[#E6EFE8] border border-[#CFE0D4] focus:border-[#3D6F52] font-mono text-xs uppercase font-semibold text-[#111B14] placeholder-[#586B5E] focus:outline-none transition-colors"
                  />
                  <button
                    onClick={() => handleSearchResi()}
                    className="px-5 py-2.5 bg-[#111B14] hover:bg-[#1E2720] text-[#F4F6F3] rounded-full text-xs font-semibold transition-colors cursor-pointer shrink-0"
                  >
                    Cek Resi
                  </button>
                </div>

                {allOrders.length > 0 && (
                  <div className="pt-1 flex items-center gap-2 flex-wrap">
                    <span className="text-[11px] font-medium text-[#586B5E]">Resi Tersimpan:</span>
                    {allOrders.slice(0, 4).map((ord) => (
                      <button
                        key={ord.id}
                        onClick={() => {
                          setSearchResiCode(ord.receiptCode);
                          handleSearchResi(ord.receiptCode);
                        }}
                        className="px-3 py-1 rounded-full bg-[#E6EFE8] border border-[#CFE0D4] hover:bg-[#D2E3D7] text-[#111B14] text-[11px] font-mono font-semibold transition-colors cursor-pointer"
                      >
                        {ord.receiptCode}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {resiNotFound && (
                <div className="p-4 rounded-[20px] bg-[#FEE2E2] border border-[#FECACA] text-[#B91C1C] text-xs flex items-center gap-3 shadow-sm">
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
                <div className="bg-[#F4F6F3] text-[#111B14] border border-[#D2DFD6] rounded-[24px] p-5 sm:p-6 space-y-5 shadow-md">
                  <div className="flex items-start justify-between border-b border-[#D2DFD6] pb-4">
                    <div>
                      <div className="text-[11px] font-semibold text-[#2F5941]">
                        Bukti reservasi sewa
                      </div>
                      <h4 className="text-lg font-bold text-[#111B14] font-mono mt-0.5 tabular-nums">
                        {searchedOrder.receiptCode}
                      </h4>
                      <p className="text-xs text-[#586B5E]">
                        Sumber: {searchedOrder.source === 'katalog-online' ? 'Katalog Online' : searchedOrder.source === 'chat-ai' ? 'Chat AI' : 'Offline Walk-in'}
                      </p>
                    </div>

                    <div className="text-right">
                      <span
                        className={`inline-block px-3 py-1 rounded-full text-xs font-semibold ${
                          searchedOrder.status === 'Diajukan'
                            ? 'bg-[#FEF3C7] text-[#92400E]'
                            : searchedOrder.status === 'Disiapkan'
                            ? 'bg-[#E6EFE8] text-[#2F5941]'
                            : searchedOrder.status === 'Diambil'
                            ? 'bg-[#3D6F52] text-[#F4F6F3]'
                            : searchedOrder.status === 'Dikembalikan'
                            ? 'bg-[#111B14]/10 text-[#111B14]'
                            : 'bg-[#FEE2E2] text-[#B91C1C]'
                        }`}
                      >
                        {searchedOrder.status}
                      </span>
                      <div className="text-[11px] text-[#586B5E] mt-1">
                        {searchedOrder.paymentRecorded ? 'Pembayaran Tercatat' : 'Bayar saat pengambilan'}
                      </div>
                    </div>
                  </div>

                  {/* Stepper Tracker */}
                  <div className="p-4 bg-[#E6EFE8] border border-[#CFE0D4] rounded-[16px] space-y-2">
                    <div className="text-xs font-bold text-[#111B14]">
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
                            className={`p-2 rounded-[12px] border transition-colors ${
                              isCurrent
                                ? 'bg-[#111B14] text-[#F4F6F3] border-transparent'
                                : isPast
                                ? 'bg-[#3D6F52] text-[#F4F6F3] border-transparent'
                                : 'bg-[#F4F6F3] text-[#586B5E] border-[#CFE0D4]'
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
                      <div className="text-[#586B5E] text-[11px]">Nama Pemesan</div>
                      <div className="font-bold text-[#111B14] text-sm">
                        {searchedOrder.customerName}
                      </div>
                      <div className="text-[#4B6353] font-mono tabular-nums">
                        {searchedOrder.customerPhone} &bull; {searchedOrder.customerOrigin || 'Yogyakarta'}
                      </div>
                    </div>

                    <div className="space-y-1 sm:text-right">
                      <div className="text-[#586B5E] text-[11px]">Periode Sewa</div>
                      <div className="font-bold text-[#2F5941] tabular-nums">
                        {searchedOrder.pickupDate} s/d {searchedOrder.returnDate}
                      </div>
                      <div className="text-[#4B6353]">
                        Jaminan: <strong className="text-[#111B14]">{searchedOrder.guaranteeType || 'Saat ambil'}</strong>
                      </div>
                    </div>
                  </div>

                  {/* Daftar Alat */}
                  <div className="space-y-2 pt-2 border-t border-[#D2DFD6]">
                    <div className="text-xs font-bold text-[#111B14]">Daftar Alat Rental</div>
                    <div className="border border-[#CFE0D4] rounded-[14px] overflow-hidden">
                      <table className="w-full text-left text-xs border-collapse">
                        <thead className="bg-[#E6EFE8] border-b border-[#CFE0D4] text-[#4B6353] text-[11px] font-semibold">
                          <tr>
                            <th className="py-2 px-3">Nama Alat</th>
                            <th className="py-2 px-3 text-center">Jumlah</th>
                            <th className="py-2 px-3 text-right">Tarif / Hari</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#CFE0D4] bg-[#F4F6F3]">
                          {searchedOrder.items.map((it) => (
                            <tr key={it.id}>
                              <td className="py-2.5 px-3 font-medium text-[#111B14]">
                                <div>{it.name}</div>
                                {it.variant && (
                                  <div className="text-[10px] text-[#2F5941] font-semibold">
                                    Varian: {it.variant}
                                  </div>
                                )}
                              </td>
                              <td className="py-2.5 px-3 text-center font-semibold tabular-nums text-[#111B14]">
                                {it.qty} Unit
                              </td>
                              <td className="py-2.5 px-3 text-right tabular-nums text-[#4B6353]">
                                {formatRupiah(it.pricePerDay)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Total */}
                  <div className="pt-3 border-t border-[#D2DFD6] flex items-center justify-between">
                    <div>
                      <div className="text-[11px] text-[#586B5E]">Total Estimasi</div>
                      <div className="font-display text-lg font-bold text-[#111B14] tabular-nums">
                        {formatRupiah(searchedOrder.totalAmount)}
                      </div>
                    </div>

                    <button
                      onClick={() => handleCopyResi(searchedOrder.receiptCode)}
                      className="px-4 py-2 rounded-full bg-[#111B14] hover:bg-[#1E2720] text-xs font-semibold text-[#F4F6F3] flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      {copiedResi ? <Check className="w-4 h-4 text-[#A8CBB3]" /> : <Copy className="w-4 h-4 text-[#F4F6F3]/80" />}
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
      {/* 3. FLOATING CART SIGNATURE PILL (✓ | Lihat Keranjang | ›››)               */}
      {/* ========================================================================= */}
      {totalCartQty > 0 && currentView !== 'product-detail' && (
        <div className="fixed bottom-[calc(5.25rem+env(safe-area-inset-bottom))] left-1/2 -translate-x-1/2 w-[calc(100%-2rem)] max-w-md z-30 pointer-events-auto">
          <button
            type="button"
            onClick={() => setIsCheckoutOpen(true)}
            className="w-full min-h-[56px] p-1.5 rounded-full bg-[#111B14] hover:bg-[#19261D] text-[#F4F6F3] flex items-center justify-between gap-3 shadow-[0_18px_36px_-10px_rgba(0,0,0,0.6)] cursor-pointer transition-all"
          >
            <span className="w-11 h-11 rounded-full bg-[#3D6F52] text-[#F4F6F3] flex items-center justify-center shrink-0">
              <Check className="w-5 h-5 stroke-[2.2]" />
            </span>
            <div className="text-center min-w-0">
              <div className="font-display text-[13px] font-semibold leading-tight truncate">
                Lihat Keranjang ({totalCartQty})
              </div>
              <div className="text-[11px] text-[#A8CBB3] tabular-nums leading-tight mt-0.5">
                {formatRupiah(cartTotalAmount)} &middot; {rentalDays} hr
              </div>
            </div>
            <span className="pr-4 flex items-center -space-x-1.5 text-[#F4F6F3]/80 shrink-0">
              <ChevronRight className="w-4 h-4 opacity-45" />
              <ChevronRight className="w-4 h-4 opacity-75" />
              <ChevronRight className="w-4 h-4" />
            </span>
          </button>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 4. FLOATING GLASS BOTTOM NAVIGATION BAR (Light Editorial)                 */}
      {/* ========================================================================= */}
      {currentView !== 'product-detail' && (
        <div className="fixed bottom-0 inset-x-0 z-20 pointer-events-none flex justify-center px-4 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
          <nav
            aria-label="Navigasi Katalog Pelanggan"
            className="pointer-events-auto w-full max-w-md rounded-full bg-white/90 backdrop-blur-2xl border border-[#DCE5DE] px-3 py-1.5 flex items-center justify-around shadow-[0_12px_32px_-10px_rgba(17,27,20,0.16)]"
          >
            <button
              type="button"
              onClick={() => setCurrentView('home')}
              className={`flex flex-col items-center gap-0.5 py-1 px-3 rounded-full text-[11px] cursor-pointer transition-colors ${
                currentView === 'home'
                  ? 'text-[#1E3A2B] font-bold'
                  : 'text-[#586B5E] hover:text-[#111B14]'
              }`}
            >
              <Home className={`w-5 h-5 ${currentView === 'home' ? 'stroke-[2.5]' : 'stroke-[1.7]'}`} />
              <span>Beranda</span>
            </button>

            <button
              type="button"
              onClick={() => setCurrentView('catalog-full')}
              className={`flex flex-col items-center gap-0.5 py-1 px-3 rounded-full text-[11px] cursor-pointer transition-colors ${
                currentView === 'catalog-full'
                  ? 'text-[#1E3A2B] font-bold'
                  : 'text-[#586B5E] hover:text-[#111B14]'
              }`}
            >
              <LayoutGrid
                className={`w-5 h-5 ${
                  currentView === 'catalog-full' ? 'stroke-[2.5]' : 'stroke-[1.7]'
                }`}
              />
              <span>Katalog</span>
            </button>

            <button
              type="button"
              onClick={() => setCurrentView('check-resi')}
              className={`flex flex-col items-center gap-0.5 py-1 px-3 rounded-full text-[11px] cursor-pointer transition-colors ${
                currentView === 'check-resi'
                  ? 'text-[#1E3A2B] font-bold'
                  : 'text-[#586B5E] hover:text-[#111B14]'
              }`}
            >
              <ReceiptText className={`w-5 h-5 ${currentView === 'check-resi' ? 'stroke-[2.5]' : 'stroke-[1.7]'}`} />
              <span>Cek Resi</span>
            </button>

            <button
              type="button"
              onClick={() => setIsCheckoutOpen(true)}
              className="relative flex flex-col items-center gap-0.5 py-1 px-3 rounded-full text-[11px] text-[#586B5E] hover:text-[#111B14] cursor-pointer transition-colors"
            >
              <div className="relative">
                <ShoppingBag className="w-5 h-5 stroke-[1.7]" />
                {totalCartQty > 0 && (
                  <span className="absolute -top-1 -right-2 min-w-[16px] h-4 px-1 rounded-full bg-[#1E3A2B] text-[#FFFFFF] text-[10px] font-bold flex items-center justify-center tabular-nums leading-none">
                    {totalCartQty}
                  </span>
                )}
              </div>
              <span>Keranjang</span>
            </button>
          </nav>
        </div>
      )}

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
      {/* 6. CHECKOUT MODAL (Minimalist & Compact)                                  */}
      {/* ========================================================================= */}
      {isCheckoutOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-60 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/65 backdrop-blur-sm"
        >
          <div className="bg-[var(--sabana-surface-elevated)] border border-[var(--sabana-border-strong)] text-[var(--sabana-ink)] rounded-t-[22px] sm:rounded-[20px] max-w-md w-full p-4 sm:p-5 pb-[calc(1rem+env(safe-area-inset-bottom))] sm:pb-5 space-y-3 max-h-[92vh] overflow-y-auto shadow-2xl">
            <div className="flex items-center justify-between border-b border-[var(--sabana-border)] pb-2.5">
              <h3 className="font-display text-[15px] font-semibold text-[var(--sabana-ink)]">
                Ajukan Booking
              </h3>
              <button
                type="button"
                onClick={() => setIsCheckoutOpen(false)}
                aria-label="Tutup form booking"
                className="w-7 h-7 rounded-full bg-[var(--sabana-control-muted)] hover:bg-[var(--sabana-surface-accent)] text-[var(--sabana-muted)] hover:text-[var(--sabana-ink)] flex items-center justify-center cursor-pointer transition-colors"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            {cart.length === 0 ? (
              <div className="py-8 text-center space-y-3">
                <div className="w-14 h-14 rounded-full bg-[var(--sabana-surface-muted)] border border-[var(--sabana-border)] flex items-center justify-center mx-auto text-[var(--sabana-muted)]">
                  <ShoppingBag className="w-6 h-6" />
                </div>
                <div className="space-y-1">
                  <div className="font-display text-sm font-semibold text-[var(--sabana-ink)]">
                    Keranjang Masih Kosong
                  </div>
                  <p className="text-xs text-[var(--sabana-muted)] max-w-xs mx-auto">
                    Pilih tenda, carrier, atau perlengkapan outdoor terlebih dahulu untuk mengajukan booking.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setIsCheckoutOpen(false);
                    navigateToView('catalog-full');
                  }}
                  className="min-h-[40px] px-5 py-2 rounded-full bg-[#1E3A2B] hover:bg-[#2B4F3B] text-[#FFFFFF] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  <span>Jelajahi Katalog</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <>
            {/* Ringkasan Item Super Compact */}
            <div className="px-3 py-2.5 bg-[var(--sabana-surface-muted)] border border-[var(--sabana-border)] rounded-[12px] text-xs space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[var(--sabana-ink-secondary)] font-medium truncate">
                  {cart.length} item &middot; {rentalDays} hari
                </span>
                <span className="text-[var(--sabana-growth)] dark:text-[#C7CBB8] tabular-nums font-bold text-[13px] shrink-0">
                  {formatRupiah(cartTotalAmount)}
                </span>
              </div>
              <div className="text-[11px] text-[var(--sabana-muted)] truncate">
                {cart.map((c) => `${c.qty}x ${c.item.name}`).join(', ')}
              </div>
            </div>

            <form onSubmit={handleSubmitBooking} className="space-y-2.5 text-xs">
              <div>
                <label className="block text-[11px] font-medium text-[var(--sabana-ink-secondary)] mb-1">
                  Nama Pemesan <span className="text-[var(--sabana-crimson)]">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Nama lengkap"
                  className="w-full px-3 py-2 rounded-[10px] bg-[var(--sabana-surface-muted)] border border-[var(--sabana-border-strong)] text-[var(--sabana-ink)] placeholder-[var(--sabana-muted)] text-xs transition-colors focus:outline-none focus:border-[var(--sabana-primary-hover)]"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-medium text-[var(--sabana-ink-secondary)] mb-1">
                    No. WhatsApp <span className="text-[var(--sabana-crimson)]">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="0812..."
                    className="w-full px-3 py-2 rounded-[10px] bg-[var(--sabana-surface-muted)] border border-[var(--sabana-border-strong)] text-[var(--sabana-ink)] placeholder-[var(--sabana-muted)] font-mono text-xs focus:outline-none focus:border-[var(--sabana-primary-hover)] transition-colors"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-[var(--sabana-ink-secondary)] mb-1">
                    Asal Kota <span className="text-[var(--sabana-crimson)]">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={customerOrigin}
                    onChange={(e) => setCustomerOrigin(e.target.value)}
                    placeholder="Sleman / Jogja"
                    className="w-full px-3 py-2 rounded-[10px] bg-[var(--sabana-surface-muted)] border border-[var(--sabana-border-strong)] text-[var(--sabana-ink)] placeholder-[var(--sabana-muted)] text-xs focus:outline-none focus:border-[var(--sabana-primary-hover)] transition-colors"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-medium text-[var(--sabana-ink-secondary)] mb-1">
                    Tgl Ambil
                  </label>
                  <input
                    type="date"
                    required
                    value={pickupDate}
                    onChange={(e) => setPickupDate(e.target.value)}
                    className="w-full px-2.5 py-2 rounded-[10px] bg-[var(--sabana-surface-muted)] border border-[var(--sabana-border-strong)] text-[var(--sabana-ink)] text-xs tabular-nums focus:outline-none focus:border-[var(--sabana-primary-hover)] transition-colors"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-[var(--sabana-ink-secondary)] mb-1">
                    Tgl Kembali
                  </label>
                  <input
                    type="date"
                    required
                    value={returnDate}
                    onChange={(e) => setReturnDate(e.target.value)}
                    className="w-full px-2.5 py-2 rounded-[10px] bg-[var(--sabana-surface-muted)] border border-[var(--sabana-border-strong)] text-[var(--sabana-ink)] text-xs tabular-nums focus:outline-none focus:border-[var(--sabana-primary-hover)] transition-colors"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-medium text-[var(--sabana-ink-secondary)] mb-1">
                    Pembayaran <span className="text-[var(--sabana-crimson)]">*</span>
                  </label>
                  <select
                    required
                    value={paymentMethod}
                    onChange={(e) =>
                      setPaymentMethod(e.target.value as PaymentMethod | '')
                    }
                    className="w-full px-2.5 py-2 rounded-[10px] bg-[var(--sabana-surface-muted)] border border-[var(--sabana-border-strong)] text-[var(--sabana-ink)] text-xs focus:outline-none focus:border-[var(--sabana-primary-hover)] transition-colors"
                  >
                    <option value="" className="bg-[var(--sabana-surface-elevated)] text-[var(--sabana-ink)]">Pilih...</option>
                    <option value="Tunai" className="bg-[var(--sabana-surface-elevated)] text-[var(--sabana-ink)]">Tunai</option>
                    <option value="Transfer" className="bg-[var(--sabana-surface-elevated)] text-[var(--sabana-ink)]">Transfer</option>
                    <option value="QRIS" className="bg-[var(--sabana-surface-elevated)] text-[var(--sabana-ink)]">QRIS</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-[var(--sabana-ink-secondary)] mb-1">
                    Jaminan
                  </label>
                  <select
                    value={guaranteeType || ''}
                    onChange={(e) =>
                      setGuaranteeType(
                        (e.target.value || undefined) as GuaranteeType | undefined
                      )
                    }
                    className="w-full px-2.5 py-2 rounded-[10px] bg-[var(--sabana-surface-muted)] border border-[var(--sabana-border-strong)] text-[var(--sabana-ink)] text-xs focus:outline-none focus:border-[var(--sabana-primary-hover)] transition-colors"
                  >
                    <option value="" className="bg-[var(--sabana-surface-elevated)] text-[var(--sabana-ink)]">Saat ambil...</option>
                    <option value="KTP" className="bg-[var(--sabana-surface-elevated)] text-[var(--sabana-ink)]">KTP</option>
                    <option value="SIM" className="bg-[var(--sabana-surface-elevated)] text-[var(--sabana-ink)]">SIM</option>
                    <option value="KTM" className="bg-[var(--sabana-surface-elevated)] text-[var(--sabana-ink)]">KTM</option>
                    <option value="Kartu Pelajar" className="bg-[var(--sabana-surface-elevated)] text-[var(--sabana-ink)]">Kartu Pelajar</option>
                  </select>
                </div>
              </div>

              <div>
                <input
                  type="text"
                  aria-label="Catatan tambahan opsional"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Catatan tambahan (opsional)..."
                  className="w-full px-3 py-2 rounded-[10px] bg-[var(--sabana-surface-muted)] border border-[var(--sabana-border)] text-[var(--sabana-ink)] placeholder-[var(--sabana-muted)] text-xs focus:outline-none focus:border-[var(--sabana-primary-hover)] transition-colors"
                />
              </div>

              <div className="pt-1 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsCheckoutOpen(false)}
                  className="px-4 py-2.5 rounded-full bg-[var(--sabana-control-muted)] hover:bg-[var(--sabana-surface-accent)] border border-[var(--sabana-border)] text-[var(--sabana-ink-secondary)] font-semibold transition-colors cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="flex-1 py-2.5 px-5 rounded-full bg-[var(--sabana-primary)] hover:bg-[var(--sabana-primary-hover)] disabled:opacity-60 disabled:cursor-not-allowed text-[var(--sabana-on-primary)] font-semibold transition-colors flex items-center justify-center gap-1.5 cursor-pointer shadow-sm"
                >
                  <span>{isSubmitting ? 'Memproses...' : `Ajukan • ${formatRupiah(cartTotalAmount)}`}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </form>
              </>
            )}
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
    <section className="relative rounded-[24px] overflow-hidden min-h-[190px] sm:min-h-[215px] flex flex-col justify-center p-5 sm:p-6 border border-[#1E3A2B]/20 shadow-sm group bg-[#1E3A2B]">
      {HERO_SLIDES.map((slide, idx) => {
        const imgSrc = idx === 0 ? '/assets/catalog/trailora_hero_pack.jpg' : slide.src;
        return (
          <img
            key={slide.id}
            src={imgSrc}
            alt={slide.alt}
            aria-hidden={idx !== slideIndex}
            className={`absolute inset-0 w-full h-full object-cover object-center transition-opacity duration-700 group-hover:scale-105 ${
              idx === slideIndex ? 'opacity-100' : 'opacity-0'
            }`}
          />
        );
      })}
      <div className="absolute inset-0 bg-gradient-to-r from-[#13261C]/92 via-[#13261C]/62 to-transparent" />

      <span className="pointer-events-none absolute top-4 right-4 font-trailora-script text-[18px] leading-tight text-[#F4F6F3]/90 -rotate-6 text-right z-10 drop-shadow-xs">
        Siap <br /> Berpetualang
      </span>

      <div className="relative z-10 space-y-2 max-w-[230px] sm:max-w-sm text-[#FFFFFF]">
        <span className="inline-block text-[10.5px] font-medium tracking-wide text-[#CFE0D4]">
          {current.eyebrow}
        </span>
        <h1 className="font-trailora-display text-[22px] sm:text-[26px] font-bold leading-[1.06] drop-shadow-xs">
          {current.headline}
        </h1>
        <p className="text-[11px] sm:text-[12px] text-[#DCE5DE] leading-normal line-clamp-2">
          {current.subline}
        </p>
        <div className="pt-1.5 flex items-center gap-2">
          <button
            type="button"
            onClick={onExplore}
            className="h-9 px-4 rounded-full bg-[#FFFFFF] text-[#111B14] hover:bg-[#E6EFE8] font-trailora-display text-[11.5px] font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs"
          >
            <span>Sewa Sekarang</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onCheckResi}
            className="h-9 px-3 rounded-full bg-black/35 hover:bg-black/55 text-[#FFFFFF] border border-white/20 text-[11px] font-medium inline-flex items-center gap-1 transition-colors cursor-pointer backdrop-blur-xs"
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
