import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  X,
  ShoppingBag,
  Search,
  CheckCircle2,
  Calendar,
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
  ChevronDown,
  Home,
  CheckCircle,
  MessageCircle,
  Users,
} from 'lucide-react';
import { formatRupiah } from '../../utils/rentalAuth';
import { HERO_SLIDES } from '../../utils/heroSlides';
import {
  calculateItemRentalCost,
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
const CATALOG_THEME_KEY = 'sabana_catalog_theme_v1';

function readCatalogIsDark(): boolean {
  try {
    return localStorage.getItem(CATALOG_THEME_KEY) === 'dark';
  } catch {
    return false;
  }
}

export const CustomerCatalogModal: React.FC<CustomerCatalogModalProps> = ({
  isOpen,
  onClose,
  stockItems,
  allOrders,
  onAddNewOrder,
}) => {
  const [isDark, setIsDark] = useState<boolean>(() => readCatalogIsDark());

  const toggleCatalogTheme = () => {
    setIsDark((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(CATALOG_THEME_KEY, next ? 'dark' : 'light');
      } catch {
        // Ignore storage quota errors
      }
      return next;
    });
  };

  useEffect(() => {
    if (!isOpen || typeof document === 'undefined') return;
    const root = document.documentElement;
    const prevTheme = root.dataset.theme;
    const prevStyle = root.dataset.style;

    root.dataset.theme = isDark ? 'dark' : 'light';
    root.dataset.style = isDark ? 'sabana-dark' : 'sabana-light';

    return () => {
      if (prevTheme !== undefined) {
        root.dataset.theme = prevTheme;
      } else {
        delete root.dataset.theme;
      }
      if (prevStyle !== undefined) {
        root.dataset.style = prevStyle;
      } else {
        delete root.dataset.style;
      }
    };
  }, [isOpen, isDark]);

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
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);
  const [scrollProgress, setScrollProgress] = useState(0);
  const catalogCategoryTabRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  const handleCatalogScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const el = e.currentTarget;
    const maxScroll = el.scrollHeight - el.clientHeight;
    if (maxScroll <= 0) {
      setScrollProgress(0);
      return;
    }
    setScrollProgress(Math.min(100, Math.max(0, Math.round((el.scrollTop / maxScroll) * 100))));
  };

  const CATALOG_CATEGORY_IDS = [
    'Semua',
    'Tenda',
    'Alat Tidur',
    'Carrier & Tas',
    'Masak & Makan',
    'Penerangan',
    'Sepatu & Pakaian',
    'Shelter & Camp',
    'Furnitur & Aksesori',
  ] as const;

  useEffect(() => {
    if (currentView !== 'catalog-full') return;
    const el = catalogCategoryTabRefs.current[selectedCategory];
    if (el && typeof el.scrollIntoView === 'function') {
      el.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    }
  }, [currentView, selectedCategory]);

  const catalogSwipeHandlers = useHorizontalSwipe({
    onSwipeNext: () => {
      if (currentView === 'product-detail') return;
      if (currentView === 'catalog-full') {
        const nextCat = stepOrderedTab(CATALOG_CATEGORY_IDS, selectedCategory, 'next');
        if (nextCat) setSelectedCategory(nextCat);
        return;
      }
      const next = stepOrderedTab(CATALOG_PRIMARY_VIEWS, currentView, 'next');
      if (next) navigateToView(next);
    },
    onSwipePrev: () => {
      if (currentView === 'product-detail') {
        navigateToView('catalog-full');
        return;
      }
      if (currentView === 'catalog-full') {
        const prevCat = stepOrderedTab(CATALOG_CATEGORY_IDS, selectedCategory, 'prev');
        if (prevCat) setSelectedCategory(prevCat);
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
    (acc, curr) =>
      acc +
      calculateItemRentalCost(
        {
          id: curr.item.id,
          name: curr.item.name,
          qty: curr.qty,
          pricePerDay: curr.item.rentalPricePerDay,
          price3Day: curr.item.price3Day,
          availableStock: curr.item.stockReady,
        },
        rentalDays
      ),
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
        price3Day: c.item.price3Day,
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
          subtotal: calculateItemRentalCost(item, rentalDays),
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
    const readyCount = stockItems.filter((it) => it.stockReady > 0).length;
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Selamat Datang di Katalog Sabana Adventure"
        className={`fixed inset-0 z-50 flex flex-col overflow-y-auto ${
          isDark
            ? 'sabana-light-scope sabana-dark-scope bg-[#09110F] text-[#F5F4F1]'
            : 'sabana-light-scope bg-[#EAEFF3] text-[#141414]'
        }`}
      >
        {/* Fixed Savannah Background (Admin UI Kit) */}
        <div aria-hidden="true" className="fixed inset-0 z-0 pointer-events-none">
          <div
            className="absolute inset-0 bg-cover bg-center bg-no-repeat"
            style={{ backgroundImage: "url('/assets/beranda-savana-bg.jpg')" }}
          />
          <div className="absolute inset-0 sabana-page-canvas" />
        </div>

        <div className="relative z-10 max-w-md w-full mx-auto flex-1 flex flex-col justify-between px-5 pt-[calc(1.25rem+env(safe-area-inset-top))] pb-[calc(1.5rem+env(safe-area-inset-bottom))]">
          {/* Top Brand + Skip */}
          <div className={`flex items-center justify-between gap-2 ${isDark ? '[&_span]:!text-[#F5F4F1]' : '[&_span]:!text-[#141414]'}`}>
            <SabanaLogo variant="default" showSubtitle={false} />
            <button
              type="button"
              onClick={dismissWelcome}
              className={`px-3 py-1 rounded-full border text-[12px] font-semibold cursor-pointer transition-colors shadow-2xs ${
                isDark
                  ? 'bg-[#141917] hover:bg-[#1C2320] border-white/15 text-[#F5F4F1]'
                  : 'bg-[#FFFFFF] hover:bg-[#FAF9F7] border-black/8 text-[#141414]'
              }`}
            >
              Lewati
            </button>
          </div>

          {/* Editorial Headline + Bento Showcase Mira Style */}
          <div className="my-auto py-4 space-y-4">
            <div className="space-y-1.5">
              <div className={`inline-flex items-center px-2.5 py-1 rounded-full sabana-pill-gradient text-[11px] font-semibold ${isDark ? 'text-[#DCE5E0]' : 'text-[#39423D]'}`}>
                Sabana Adventure &middot; Jombor
              </div>
              <h1 className={`font-display text-[32px] font-semibold leading-[1.06] tracking-[-0.03em] ${isDark ? 'text-[#F5F4F1]' : 'text-[#141414]'}`}>
                Alat untuk <span className={`font-editorial italic font-normal ${isDark ? 'text-[#4FD1C5]' : 'text-[#1F7A72]'}`}>Petualang</span> Sejati
              </h1>
              <p className={`text-[12.5px] leading-relaxed ${isDark ? 'text-[#B8C4BE]' : 'text-[#4A4945]'}`}>
                Perlengkapan outdoor terawat &amp; siap pakai untuk setiap pendakianmu.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 items-stretch">
              {/* Kiri: Emerald Alpine Gradient Card */}
              <div className="rounded-[24px] sabana-hero-profil sabana-pattern-peaks text-[#FFFFFF] p-4 flex flex-col justify-between gap-3 shadow-[0_14px_32px_rgba(46,31,20,0.22)]">
                <div>
                  <div className="font-editorial text-[24px] font-medium leading-tight text-[#FFFFFF]">
                    100% Terawat
                  </div>
                </div>
                <div className="space-y-1.5 text-[11px]">
                  <div className="rounded-full bg-[#141414]/85 border border-white/15 px-2.5 py-1.5 flex items-center gap-1.5 font-semibold text-[#FFFFFF]">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#FFFFFF] shrink-0" />
                    <span className="truncate">Waterproof Test</span>
                  </div>
                  <div className="rounded-full bg-white/14 border border-white/22 px-2.5 py-1.5 text-[#FFFFFF] font-medium truncate text-center">
                    Siap Pakai
                  </div>
                  <div className="rounded-full bg-white/14 border border-white/22 px-2.5 py-1.5 text-[#FFFFFF] font-medium truncate text-center">
                    Bersih &amp; Higienis
                  </div>
                </div>
              </div>

              {/* Kanan: 2 Stacked Mira Cards */}
              <div className="flex flex-col gap-3">
                <div className={`flex-1 rounded-[22px] sabana-ambient-card border p-3.5 flex flex-col justify-between shadow-[0_4px_16px_rgba(20,20,20,0.05)] ${isDark ? 'border-white/10' : 'border-black/[0.06]'}`}>
                  <span className={`w-8 h-8 rounded-[10px] border flex items-center justify-center ${isDark ? 'bg-white/10 border-white/15' : 'bg-[#F5F4F1] border-black/5'}`}>
                    <Tent className={`w-4 h-4 ${isDark ? 'text-[#F5F4F1]' : 'text-[#141414]'}`} />
                  </span>
                  <div className="mt-2">
                    <div className={`text-[12px] font-bold ${isDark ? 'text-[#F5F4F1]' : 'text-[#141414]'}`}>Tenda &amp; Carrier</div>
                    <div className="text-[11px] font-semibold text-[#A86B3C] tabular-nums">
                      {readyCount > 0 ? `${readyCount} Jenis Ready` : `${stockItems.length}+ Pilihan`}
                    </div>
                  </div>
                </div>

                <div className="flex-1 rounded-[22px] bg-[#A86B3C] text-[#FFFFFF] p-3.5 flex flex-col justify-between shadow-[0_10px_24px_rgba(168,107,60,0.22)]">
                  <div className="font-editorial text-[18px] font-medium leading-tight text-[#FFFFFF]">
                    Booking Cepat
                  </div>
                  <div className="text-[11px] font-medium text-white/85 mt-2">
                    Cek Stok Real-time
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Bottom Dots + Get Started CTA */}
          <div className="flex items-center justify-between gap-4 pt-2">
            <div className="flex items-center gap-1.5">
              <span className={`w-1.5 h-1.5 rounded-full ${isDark ? 'bg-white/25' : 'bg-black/20'}`} />
              <span className={`w-1.5 h-1.5 rounded-full ${isDark ? 'bg-white/25' : 'bg-black/20'}`} />
              <span className={`w-5 h-1.5 rounded-full ${isDark ? 'bg-[#F5F4F1]' : 'bg-[#141414]'}`} />
            </div>

            <button
              type="button"
              onClick={dismissWelcome}
              className={`flex-1 max-w-[230px] min-h-[50px] px-6 rounded-full font-display text-[14px] font-semibold inline-flex items-center justify-center gap-2 shadow-[0_10px_24px_rgba(20,20,20,0.22)] cursor-pointer transition-colors ${
                isDark
                  ? 'bg-[#F5F4F1] hover:bg-white text-[#09110F]'
                  : 'bg-[#141414] hover:bg-[#262626] text-[#FFFFFF]'
              }`}
            >
              <span>Mulai Jelajah</span>
              <ArrowRight className="w-4 h-4 text-[#FF6B68]" />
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
      className={`fixed inset-0 z-50 flex flex-col overflow-hidden sabana-page-beranda ${
        isDark
          ? 'sabana-light-scope sabana-dark-scope text-[#F5F4F1]'
          : 'sabana-light-scope text-[#141414]'
      }`}
    >
      {/* Full-screen Fixed Atmospheric Canvas (Sabana Beranda Warm Stone / Dark Forest) */}
      <div
        aria-hidden="true"
        className={`fixed inset-0 z-0 pointer-events-none sabana-page-beranda ${isDark ? 'sabana-dark-scope' : ''}`}
      />

      {/* ========================================================================= */}
      {/* 1. TRANSPARENT HEADER (Admin UI Kit â€” stand-by di atas area scroll)       */}
      {/* ========================================================================= */}
      <header className="bg-transparent border-b border-black/8 shrink-0 relative z-30 pt-[env(safe-area-inset-top)]">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-[60px] flex items-center justify-between gap-2">
          {currentView === 'product-detail' ? (
            <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 w-full">
              <div>
                <button
                  type="button"
                  onClick={() => setCurrentView('catalog-full')}
                  aria-label="Kembali ke katalog"
                  className="w-9 h-9 rounded-full bg-[#F6F4F1]/80 hover:bg-[#FFFFFF] backdrop-blur-md border border-white/65 text-[#141414] flex items-center justify-center transition-colors cursor-pointer shrink-0"
                >
                  <ArrowLeft className="w-4 h-4 stroke-[2]" />
                </button>
              </div>
              <h1 className="font-editorial text-[20px] font-medium tracking-[-0.01em] text-[#141414] truncate text-center">
                Detail Alat
              </h1>
              <div className="flex items-center justify-end gap-1.5 shrink-0">
                {selectedProduct && (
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
                      className="w-9 h-9 rounded-full bg-[#F6F4F1]/80 hover:bg-[#FFFFFF] backdrop-blur-md border border-white/65 text-[#141414] flex items-center justify-center transition-colors cursor-pointer"
                    >
                      <Share2 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => toggleWishlist(selectedProduct.id, e)}
                      aria-label="Tambahkan ke favorit"
                      className={`w-9 h-9 rounded-full flex items-center justify-center border backdrop-blur-md transition-colors cursor-pointer ${wishlist[selectedProduct.id]
                        ? 'bg-[#FCEAE9] border-[#E63C3A]/35 text-[#E63C3A]'
                        : 'bg-[#F6F4F1]/80 hover:bg-[#FFFFFF] border-white/65 text-[#141414]'
                        }`}
                    >
                      <Heart className={`w-4 h-4 ${wishlist[selectedProduct.id] ? 'fill-current' : ''}`} />
                    </button>
                  </>
                )}
              </div>
            </div>
          ) : currentView === 'catalog-full' || currentView === 'check-resi' ? (
            <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 w-full">
              <div>
                <button
                  type="button"
                  onClick={() => navigateToView('home')}
                  aria-label="Kembali ke beranda katalog"
                  className="w-9 h-9 rounded-full bg-[#F6F4F1]/80 hover:bg-[#FFFFFF] backdrop-blur-md border border-white/65 text-[#141414] flex items-center justify-center transition-colors cursor-pointer shrink-0"
                >
                  <Home className="w-4 h-4 stroke-[1.9]" />
                </button>
              </div>
              <h1 className="font-editorial text-[21px] font-medium tracking-[-0.01em] text-[#141414] truncate text-center">
                {currentView === 'catalog-full' ? 'Katalog Alat' : 'Cek Resi'}
              </h1>
              <div className="flex items-center justify-end gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={toggleCatalogTheme}
                  aria-label={isDark ? 'Aktifkan mode terang katalog' : 'Aktifkan mode gelap katalog'}
                  title={isDark ? 'Mode Terang' : 'Mode Gelap'}
                  className="w-9 h-9 rounded-full bg-[#F6F4F1]/80 hover:bg-[#FFFFFF] backdrop-blur-md border border-white/65 text-[#141414] flex items-center justify-center transition-colors cursor-pointer shrink-0"
                >
                  {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
                </button>
                <button
                  type="button"
                  onClick={() => setIsCheckoutOpen(true)}
                  aria-label="Buka keranjang booking"
                  className="relative h-9 px-3 rounded-full bg-[#141414] hover:bg-[#262626] text-[#FFFFFF] text-[12px] font-semibold flex items-center gap-1.5 transition-colors cursor-pointer tabular-nums shrink-0 shadow-xs"
                >
                  <ShoppingBag className="w-3.5 h-3.5" />
                  <span className="px-1.5 py-0.5 rounded-full bg-[#E63C3A] text-[#FFFFFF] text-[10.5px] font-bold leading-none">
                    {totalCartQty}
                  </span>
                </button>
              </div>
            </div>
          ) : (
            <>
              <div className={`flex items-center gap-2 min-w-0 overflow-hidden ${isDark ? '[&_span]:!text-[#F5F4F1]' : '[&_span]:!text-[#141414]'}`}>
                <SabanaLogo
                  variant="default"
                  showSubtitle={true}
                  subtitle="Basecamp Jombor, Sleman"
                  title={
                    <span className="inline-flex items-baseline gap-1 sm:gap-1.5 uppercase truncate">
                      <span className="font-sabana-brand font-normal">SABANA</span>
                      <span className={`font-sabana-subtitle font-bold ${isDark ? '!text-[#6EC294]' : '!text-[#3D6F52]'}`}>
                        ADVENTURE
                      </span>
                    </span>
                  }
                />
              </div>

              <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                <button
                  type="button"
                  onClick={toggleCatalogTheme}
                  aria-label={isDark ? 'Aktifkan mode terang katalog' : 'Aktifkan mode gelap katalog'}
                  title={isDark ? 'Mode Terang' : 'Mode Gelap'}
                  className="w-9 h-9 rounded-full bg-[#F6F4F1]/80 hover:bg-[#FFFFFF] backdrop-blur-md border border-white/65 text-[#141414] flex items-center justify-center transition-colors cursor-pointer shrink-0"
                >
                  {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
                </button>

                <button
                  type="button"
                  onClick={() => navigateToView('catalog-full')}
                  aria-label="Cari perlengkapan"
                  className="w-9 h-9 rounded-full bg-[#F6F4F1]/80 hover:bg-[#FFFFFF] backdrop-blur-md border border-white/65 text-[#141414] flex items-center justify-center transition-colors cursor-pointer shrink-0"
                >
                  <Search className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={() => setIsCheckoutOpen(true)}
                  aria-label="Buka keranjang booking"
                  className="relative h-9 px-3 sm:px-3.5 rounded-full bg-[#141414] hover:bg-[#262626] text-[#FFFFFF] text-[12px] font-semibold flex items-center gap-1.5 transition-colors cursor-pointer tabular-nums shrink-0 shadow-xs"
                >
                  <ShoppingBag className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Keranjang</span>
                  <span className="px-1.5 py-0.5 rounded-full bg-[#E63C3A] text-[#FFFFFF] text-[11px] font-bold leading-none">
                    {totalCartQty}
                  </span>
                </button>
              </div>
            </>
          )}
        </div>
      </header>

      {/* ========================================================================= */}
      {/* 2. MAIN SCROLLABLE STOREFRONT CONTENT (terisolasi di bawah header)        */}
      {/* ========================================================================= */}
      <div
        ref={scrollContainerRef}
        onScroll={handleCatalogScroll}
        {...catalogSwipeHandlers}
        style={{
          WebkitMaskImage: 'linear-gradient(to bottom, transparent 0px, black 10px, black 100%)',
          maskImage: 'linear-gradient(to bottom, transparent 0px, black 10px, black 100%)',
        }}
        className="relative z-10 flex-1 overflow-y-auto overflow-x-hidden pb-28 md:pb-24 bg-transparent scroll-smooth"
      >
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4 sm:py-6 space-y-6">
          {inlineAlert && (
            <div className="p-3.5 rounded-full bg-[#141414] text-[#FFFFFF] text-xs font-medium flex items-center gap-2 shadow-md">
              <AlertCircle className="w-4 h-4 text-[#FF6B68] shrink-0" />
              <span>{inlineAlert}</span>
            </div>
          )}

          {/* ===================================================================== */}
          {/* VIEW 1: BERANDA / HOME (Trailora Screen 2 Clean Editorial)             */}
          {/* ===================================================================== */}
          {currentView === 'home' && (
            <div className="space-y-6">
              {/* Hero Editorial + Date Picker Card (Orbix Desktop/Mobile + Frosted Glass) */}
              <CustomerHeroCarousel
                pickupDate={pickupDate}
                returnDate={returnDate}
                onPickupDateChange={setPickupDate}
                onReturnDateChange={setReturnDate}
                onExplore={() => {
                  setCurrentView('catalog-full');
                  showInlineAlert(`Jadwal sewa dipilih: ${rentalDays} hari sewa`);
                }}
                onCheckResi={() => setCurrentView('check-resi')}
              />

              {/* Sabana Trust & Payment Marquee */}
              <div className={`-mx-4 sm:mx-0 overflow-hidden sm:rounded-full sabana-ambient-card border-y sm:border py-2 ${isDark ? 'border-white/[0.08]' : 'border-black/[0.06]'}`}>
                <div className="orbix-marquee-track flex items-center gap-6 text-[11px] font-semibold text-[#141414] whitespace-nowrap">
                  {[0, 1].map((dup) => (
                    <div key={dup} className="flex items-center gap-6 pr-6">
                      <span>★ 4.9 Rating Pelanggan Jombor</span>
                      <span className="text-[#A86B3C]">•</span>
                      <span>Booking Tanpa DP</span>
                      <span className="text-[#A86B3C]">•</span>
                      <span>QRIS • Transfer • Tunai</span>
                      <span className="text-[#A86B3C]">•</span>
                      <span>Jaminan KTP / SIM / KTM / BPJS / NPWP</span>
                      <span className="text-[#A86B3C]">•</span>
                      <span>Buka Setiap Hari 08.00–21.00 WIB</span>
                      <span className="text-[#A86B3C]">•</span>
                      <span>Alat Bersih &amp; Siap Pakai</span>
                      <span className="text-[#A86B3C]">•</span>
                    </div>
                  ))}
                </div>
              </div>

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
                          className={`w-13 h-13 rounded-full flex items-center justify-center transition-colors border backdrop-blur-md shadow-[0_4px_12px_rgba(20,20,20,0.06)] ${isActive
                            ? 'bg-[#141414] border-[#141414] text-[#FFFFFF]'
                            : 'bg-[#F6F4F1]/85 border-white/75 text-[#141414] group-hover:bg-[#FFFFFF]'
                            }`}
                        >
                          <Icon className="w-5 h-5 stroke-[1.7]" />
                        </div>
                        <span
                          className={`text-[11px] whitespace-nowrap px-2.5 py-0.5 rounded-full transition-colors ${isActive
                            ? 'font-bold bg-[#141414] text-[#FFFFFF]'
                            : 'font-semibold bg-[#F6F4F1]/80 backdrop-blur-sm text-[#141414] border border-white/60'
                            }`}
                        >
                          {cat.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* Best Picks 2-Column Grid */}
              <section className="space-y-3.5">
                <div className={`flex items-center justify-between gap-2 px-4 py-2 rounded-full sabana-ambient-card border ${isDark ? 'border-white/[0.08] shadow-[0_4px_16px_rgba(0,0,0,0.35)]' : 'border-black/[0.06] shadow-[0_2px_10px_rgba(20,20,20,0.04)]'}`}>
                  <h2 className="font-editorial text-[17px] sm:text-[19px] font-medium text-[#141414]">
                    Pilihan Terbaik
                  </h2>
                  <button
                    type="button"
                    onClick={() => setCurrentView('catalog-full')}
                    className="text-xs font-semibold text-[#141414] hover:text-[#A86B3C] cursor-pointer flex items-center gap-0.5 transition-colors"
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
                        className={`sabana-ambient-card border rounded-[22px] p-2.5 flex flex-col justify-between gap-2.5 transition-all cursor-pointer group ${isDark ? 'border-white/[0.08] shadow-[0_4px_16px_rgba(0,0,0,0.35)] hover:border-white/20' : 'border-black/[0.06] shadow-[0_2px_10px_rgba(20,20,20,0.04)] hover:shadow-[0_8px_22px_rgba(20,20,20,0.08)]'}`}
                      >
                        <div className="space-y-2">
                          <div className="aspect-square w-full rounded-[16px] bg-[#F4F1EB] overflow-hidden relative flex items-center justify-center">
                            <img
                              src={item.imageUrl || '/assets/products/tenda_catalog.jpg'}
                              alt={item.name}
                              className="w-full h-full object-cover"
                              onError={(e) => {
                                (e.currentTarget as HTMLImageElement).src = '/assets/products/tenda_catalog.jpg';
                              }}
                            />
                            {item.stockReady > 0 && (
                              <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-[#141414] text-[#FFFFFF] text-[9.5px] font-semibold">
                                Ready {item.stockReady}
                              </span>
                            )}
                            <button
                              type="button"
                              onClick={(e) => toggleWishlist(item.id, e)}
                              aria-label="Wishlist"
                              className="absolute top-2 right-2 w-7 h-7 rounded-full bg-white/90 backdrop-blur-sm border border-black/8 text-[#57534E] hover:text-[#C22D2D] flex items-center justify-center transition-colors"
                            >
                              <Heart className={`w-3.5 h-3.5 ${isFav ? 'fill-rose-500 text-rose-500' : ''}`} />
                            </button>
                          </div>

                          <div className="px-0.5">
                            <div className="text-[10.5px] font-medium text-[#57534E] truncate">
                              {item.brand}
                              {item.specifications?.capacity ? ` · ${item.specifications.capacity}` : ` · ${item.category}`}
                            </div>
                            <h3 className="text-[13px] font-bold text-[#141414] leading-snug line-clamp-1 mt-0.5">
                              {item.name}
                            </h3>
                            <div className="flex items-center justify-between gap-1 mt-1">
                              <span className="text-[12.5px] font-bold text-[#141414] tabular-nums">
                                {formatRupiah(item.rentalPricePerDay)}
                                <span className="text-[10px] font-normal text-[#57534E]">/hr</span>
                              </span>
                              <span className="inline-flex items-center gap-0.5 text-[10.5px] font-semibold text-[#141414] tabular-nums">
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

              {/* Frosted Glass Cek Resi Banner */}
              <div
                onClick={() => navigateToView('check-resi')}
                className="rounded-[22px] bg-[#F6F4F1]/82 hover:bg-[#F6F4F1]/95 backdrop-blur-xl border border-white/70 p-4 flex items-center justify-between gap-3 cursor-pointer shadow-[0_8px_22px_rgba(20,20,20,0.06)] transition-all"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-full bg-[#FFFFFF] text-[#141414] flex items-center justify-center shrink-0 shadow-2xs">
                    <ReceiptText className="w-4 h-4 stroke-[2]" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[13.5px] font-bold text-[#141414] truncate">
                      Sudah Booking? Lacak Resi
                    </div>
                    <div className="text-[11.5px] text-[#57534E] truncate">
                      Pantau status persiapan &amp; pengambilan alatmu
                    </div>
                  </div>
                </div>
                <span className="w-9 h-9 rounded-full bg-[#141414] text-[#FFFFFF] flex items-center justify-center shrink-0">
                  <ChevronRight className="w-4 h-4" />
                </span>
              </div>

              {/* Curated Collections */}
              <section className="space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-[16px] sm:text-[17px] font-bold text-[#141414] px-4 py-2 rounded-full bg-[#F6F4F1]/82 backdrop-blur-xl border border-white/70 shadow-[0_4px_14px_rgba(20,20,20,0.06)]">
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
                      className="group cursor-pointer rounded-[24px] overflow-hidden relative bg-[#F6F4F1]/82 hover:bg-[#F6F4F1]/95 backdrop-blur-xl text-[#141414] border border-white/70 p-4.5 flex flex-col justify-between min-h-[142px] shadow-[0_10px_24px_rgba(20,20,20,0.06)] transition-all"
                    >
                      <div className="space-y-1.5 z-10">
                        <span className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#FCEAE9] text-[#E63C3A] border border-[#E63C3A]/20">
                          {col.tag}
                        </span>
                        <h3 className="font-display text-[16px] font-bold text-[#141414] leading-snug">
                          {col.title}
                        </h3>
                        <p className="text-[11.5px] text-[#57534E] leading-relaxed line-clamp-2">
                          {col.desc}
                        </p>
                      </div>

                      <div className="pt-3 flex items-center justify-between z-10">
                        <span className="px-3.5 py-1.5 rounded-full bg-[#141414] text-[#FFFFFF] text-[11px] font-semibold inline-flex items-center gap-1.5">
                          <span>Lihat Paket</span>
                          <ArrowRight className="w-3 h-3 text-[#FF6B68] group-hover:translate-x-0.5 transition-transform" />
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              {/* Kenapa Sewa di Sabana? (Figma Value Props - Frosted Glass) */}
              <section className="rounded-[24px] bg-[#F6F4F1]/85 backdrop-blur-xl border border-white/75 p-4.5 sm:p-5 space-y-3.5 shadow-[0_10px_24px_rgba(20,20,20,0.06)]">
                <div>
                  <h2 className="font-display text-[16px] sm:text-[18px] font-bold text-[#141414]">
                    Kenapa sewa di Sabana?
                  </h2>
                  <p className="text-[11.5px] text-[#57534E] mt-0.5">
                    Persiapkan alat camping dan outdoor untuk petualanganmu di Jombor.
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  {[
                    { title: 'Estimasi Biaya Otomatis', desc: 'Hitung tarif sewa paket 2H1M & 3H2M otomatis', icon: Calendar },
                    { title: 'Jaminan Mudah', desc: 'Cukup catat KTP / SIM / KTM / BPJS / NPWP', icon: Shield },
                    { title: 'Booking Tanpa DP', desc: 'Ajukan lewat web, pegawai konfirmasi & bayar saat ambil', icon: CheckCircle2 },
                    { title: 'Buka Setiap Hari', desc: '08.00–21.00 WIB • Alat bersih & terawat', icon: Clock },
                  ].map((item) => {
                    const Icon = item.icon;
                    return (
                      <div
                        key={item.title}
                        className="rounded-[18px] bg-white/75 border border-black/6 p-3 space-y-1.5"
                      >
                        <div className="w-7 h-7 rounded-full bg-[#141414] text-[#FFFFFF] flex items-center justify-center">
                          <Icon className="w-3.5 h-3.5" />
                        </div>
                        <div className="text-[12px] font-bold text-[#141414] leading-tight">
                          {item.title}
                        </div>
                        <div className="text-[10.5px] text-[#57534E] leading-snug">
                          {item.desc}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* Alternating Dark #010101 Architectural Section (Orbix Cadence): 3 Langkah + Sewa Timmu */}
              <motion.section
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                className="rounded-[28px] bg-[#010101]/92 backdrop-blur-xl border border-white/14 p-5 sm:p-7 text-[#FFFFFF] space-y-6 shadow-[0_18px_40px_rgba(0,0,0,0.28)]"
              >
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
                  <div>
                    <span className="font-dotmatrix text-[10px] font-bold tracking-[0.18em] uppercase text-[#ECFBA9]">
                      ALUR RESERVASI MUDAH
                    </span>
                    <h2 className="font-display text-[22px] sm:text-[28px] font-bold leading-tight tracking-[-0.02em] mt-1">
                      Sewa dalam <span className="font-serif-accent text-[#FF6B68] text-[26px] sm:text-[32px]">3 Langkah</span>
                    </h2>
                  </div>
                  <p className="text-[11.5px] text-white/65 max-w-xs">
                    Cepat, terpusat, dan transparan langsung dari HP Anda.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {[
                    {
                      step: '01',
                      title: 'Pilih Jadwal & Alat',
                      desc: 'Tentukan tanggal ambil & kembali, lalu pilih alat yang dibutuhkan di katalog.',
                    },
                    {
                      step: '02',
                      title: 'Ajukan Pesanan',
                      desc: 'Isi kontak & catatan, lalu kirim pengajuan tanpa DP untuk dikonfirmasi pegawai.',
                    },
                    {
                      step: '03',
                      title: 'Ambil di Toko',
                      desc: 'Bayar saat ambil lewat Tunai, QRIS, atau Transfer dengan mencatat jenis jaminan.',
                    },
                  ].map((s) => (
                    <div
                      key={s.step}
                      className="rounded-[20px] bg-white/[0.06] hover:bg-white/[0.1] border border-white/10 p-4 space-y-2 transition-all duration-300 hover:-translate-y-0.5"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-dotmatrix text-[20px] font-bold text-[#FF6B68] leading-none">
                          {s.step}
                        </span>
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-white/55">
                          Langkah {Number(s.step)}
                        </span>
                      </div>
                      <h3 className="font-display text-[15px] font-bold text-[#FFFFFF]">
                        {s.title}
                      </h3>
                      <p className="text-[11.5px] text-white/70 leading-relaxed">
                        {s.desc}
                      </p>
                    </div>
                  ))}
                </div>

                {/* Integrated Banner Sewa untuk Timmu */}
                <div className="pt-4 border-t border-white/10 flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="inline-flex items-center gap-2 text-[11px] font-medium text-[#ECFBA9]">
                      <Users className="w-3.5 h-3.5 text-white/75" />
                      <span>Pramuka, sekolah &amp; organisasi</span>
                    </div>
                    <h3 className="font-display text-[18px] sm:text-[20px] font-semibold">
                      Sewa untuk <span className="font-serif-accent text-[#ECFBA9] text-[22px]">Timmu</span>
                    </h3>
                    <p className="text-[12px] text-white/70 max-w-xl leading-relaxed">
                      Siapkan perlengkapan untuk kegiatan tim atau rombongan. Ajukan kebutuhan lewat web, lalu tunggu konfirmasi pegawai.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedCategory('Semua');
                      setCurrentView('catalog-full');
                      showInlineAlert('Pilih perlengkapan untuk pesanan rombongan atau hubungi WA kami.');
                    }}
                    className="orbix-specular orbix-pill-shadow h-10 px-5 rounded-full bg-[#FFFFFF] hover:bg-[#F4F1EB] text-[#010101] font-display text-[12px] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors active:scale-[0.98] cursor-pointer shrink-0"
                  >
                    <span>Ajukan Pesanan Rombongan</span>
                    <ArrowRight className="w-3.5 h-3.5 text-[#E63C3A]" />
                  </button>
                </div>
              </motion.section>

              {/* Mudah Bayar & Jaminan Strip */}
              <section className="rounded-[20px] bg-[#F6F4F1]/82 backdrop-blur-xl border border-white/70 px-4 py-3 text-center space-y-2 shadow-[0_6px_18px_rgba(20,20,20,0.05)]">
                <div className="text-[11px] font-medium text-[#57534E]">
                  Metode bayar &amp; jaminan
                </div>
                <div className="flex flex-wrap items-center justify-center gap-1.5 text-[11px] font-semibold text-[#141414]">
                  {['QRIS', 'Transfer', 'Tunai', 'KTP', 'SIM', 'KTM', 'BPJS / NPWP'].map((badge) => (
                    <span
                      key={badge}
                      className="px-2.5 py-1 rounded-full bg-white/80 border border-black/8"
                    >
                      {badge}
                    </span>
                  ))}
                </div>
              </section>

              {/* FAQ Accordion (Figma) */}
              <section className="rounded-[24px] bg-[#F6F4F1]/85 backdrop-blur-xl border border-white/75 p-4.5 sm:p-5 space-y-3 shadow-[0_10px_24px_rgba(20,20,20,0.06)]">
                <h2 className="font-display text-[16px] sm:text-[18px] font-bold text-[#141414]">
                  FAQ Seputar Sewa
                </h2>
                <div className="divide-y divide-black/8">
                  {[
                    {
                      q: 'Bagaimana hitungan hari sewa?',
                      a: 'Biaya sewa dihitung per 2 hari dihitung 1 hari sewa.',
                    },
                    {
                      q: 'Jaminan apa yang diterima?',
                      a: 'KTP, SIM, KTM, Kartu BPJS, atau NPWP. Aplikasi tidak menyimpan foto atau scan identitas.',
                    },
                    {
                      q: 'Kapan dan bagaimana cara membayar?',
                      a: 'Bayar saat ambil di toko lewat Tunai, QRIS, atau Transfer bank. Booking via web tanpa DP.',
                    },
                    {
                      q: 'Bagaimana jika terlambat, rusak, atau hilang?',
                      a: 'Pegawai akan mengecek kondisi alat saat pengembalian dan menyesuaikan ketentuan denda/perbaikan.',
                    },
                    {
                      q: 'Bisa sewa untuk rombongan atau organisasi?',
                      a: 'Bisa! Ajukan kebutuhan alat untuk pramuka, sekolah, atau organisasi lewat katalog atau WhatsApp.',
                    },
                  ].map((faq, idx) => {
                    const isOpenFaq = openFaqIndex === idx;
                    return (
                      <div key={faq.q} className="py-2.5 first:pt-0 last:pb-0">
                        <button
                          type="button"
                          onClick={() => setOpenFaqIndex(isOpenFaq ? null : idx)}
                          className="w-full flex items-center justify-between gap-3 text-left cursor-pointer py-1"
                        >
                          <span className="text-[12.5px] font-bold text-[#141414]">
                            {faq.q}
                          </span>
                          <ChevronDown
                            className={`w-4 h-4 text-[#57534E] shrink-0 transition-transform ${isOpenFaq ? 'rotate-180' : ''
                              }`}
                          />
                        </button>
                        {isOpenFaq && (
                          <p className="text-[11.5px] text-[#57534E] leading-relaxed pt-1 pr-4">
                            {faq.a}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* Masih Ragu? Tanya Kami + Info Toko (Figma Footer) */}
              <section className="rounded-[24px] bg-[#F6F4F1]/88 backdrop-blur-xl border border-white/75 p-5 space-y-4 shadow-[0_10px_24px_rgba(20,20,20,0.06)]">
                <div className="space-y-1">
                  <h2 className="font-display text-[17px] font-bold text-[#141414]">
                    Masih Ragu? Tanya Kami
                  </h2>
                  <p className="text-[12px] text-[#57534E]">
                    Butuh bantuan? Chat WhatsApp atau datang langsung ke toko.
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <a
                    href="https://wa.me/6287749121822"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 min-w-[160px] h-10 px-4 rounded-full bg-[#141414] hover:bg-[#262626] text-[#FFFFFF] text-[12px] font-semibold inline-flex items-center justify-center gap-2 transition-colors"
                  >
                    <MessageCircle className="w-4 h-4 text-[#25D366]" />
                    <span>Chat WhatsApp</span>
                  </a>
                  <button
                    type="button"
                    onClick={onClose}
                    className="h-10 px-4 rounded-full bg-white/80 hover:bg-white border border-black/12 text-[#141414] text-[12px] font-semibold inline-flex items-center justify-center cursor-pointer transition-colors"
                  >
                    Masuk Pegawai
                  </button>
                </div>

                <div className="pt-3 border-t border-black/8 space-y-1 text-[11px] text-[#57534E]">
                  <div className="font-semibold text-[#141414]">Sabana Adventure Jombor</div>
                  <div>Jl. Ringroad Utara No.163, Mlati, Sleman, Yogyakarta</div>
                  <div>Buka tiap hari 08.00–21.00 WIB &bull; WA 087749121822</div>
                  <div>IG &amp; TikTok: @sabanaadventurejombor</div>
                </div>
              </section>
            </div>
          )}

          {/* ===================================================================== */}
          {/* VIEW 2: DETAIL PRODUK (Frosted-Glass UI Kit)                          */}
          {/* ===================================================================== */}
          {currentView === 'product-detail' && selectedProduct && (
            <div className="max-w-3xl mx-auto space-y-4 pb-24">
              <div className="grid grid-cols-1 md:grid-cols-12 gap-4 sm:gap-6 items-start">
                {/* Left: Frosted-Glass Product Showcase */}
                <div className="md:col-span-6">
                  <div className="rounded-[26px] bg-[#F6F4F1]/82 backdrop-blur-xl border border-white/75 p-2 shadow-[0_12px_28px_rgba(20,20,20,0.08)]">
                    <div className="aspect-square sm:aspect-[4/3] rounded-[20px] bg-[#F4F1EB] overflow-hidden relative flex items-center justify-center">
                      <img
                        src={selectedProduct.imageUrl || '/assets/products/tenda_catalog.jpg'}
                        alt={selectedProduct.name}
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          (e.currentTarget as HTMLImageElement).src = '/assets/products/tenda_catalog.jpg';
                        }}
                      />
                      {selectedProduct.stockReady > 0 ? (
                        <div className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-[#141414]/90 backdrop-blur-sm text-[#FFFFFF] text-[10.5px] font-semibold tabular-nums">
                          Ready {selectedProduct.stockReady} unit
                        </div>
                      ) : (
                        <div className="absolute top-3 left-3 px-3 py-1 rounded-full bg-[#C22D2D] text-[#FFFFFF] text-[11px] font-semibold">
                          Stok Habis
                        </div>
                      )}
                      <span className="pointer-events-none absolute bottom-3 right-3 font-trailora-script text-[16px] leading-tight text-white/90 drop-shadow-md -rotate-6 text-right">
                        Siap Temani <br /> Trip Kamu
                      </span>
                    </div>
                  </div>
                </div>

                {/* Right: Frosted-Glass Info, Rating, Price, Variants, Qty & Specs */}
                <div className="md:col-span-6 rounded-[26px] bg-[#F6F4F1]/88 backdrop-blur-xl border border-white/75 p-4.5 sm:p-5 space-y-4 shadow-[0_10px_28px_rgba(20,20,20,0.07)]">
                  <div>
                    <div className="flex items-center justify-between gap-2 text-[12px] text-[#57534E]">
                      <span className="font-medium truncate">
                        {selectedProduct.brand} &middot; {selectedProduct.category}
                      </span>
                      <span className="inline-flex items-center gap-1 font-semibold text-[#141414] shrink-0">
                        <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                        <span>4.9</span>
                        <span className="text-[#57534E] font-normal">(120)</span>
                      </span>
                    </div>

                    <h1 className="font-display text-[22px] sm:text-[26px] font-bold text-[#141414] leading-tight tracking-[-0.02em] mt-1">
                      {selectedProduct.name}
                    </h1>

                    <div className="flex flex-wrap items-center justify-between gap-2 mt-2.5 tabular-nums">
                      <div className="flex items-baseline gap-1.5">
                        <span className="font-display text-[22px] font-bold text-[#141414]">
                          {formatRupiah(selectedProduct.rentalPricePerDay)}
                        </span>
                        <span className="text-[12px] text-[#57534E]">/hari</span>
                      </div>
                      <span className="px-2.5 py-1 rounded-full bg-[#FCEAE9] text-[#E63C3A] border border-[#E63C3A]/20 text-[11px] font-bold">
                        Estimasi {rentalDays} hr: {formatRupiah(selectedProduct.rentalPricePerDay * detailSelectedQty * rentalDays)}
                      </span>
                    </div>
                  </div>

                  {/* Varian */}
                  {selectedProduct.variants && selectedProduct.variants.length > 0 && (
                    <div className="space-y-1.5">
                      <div className="text-[12px] font-semibold text-[#141414]">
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
                              className={`px-3.5 py-1.5 rounded-full text-[12px] font-semibold border transition-all cursor-pointer ${isPicked
                                ? 'bg-[#141414] text-[#FFFFFF] border-[#141414]'
                                : 'bg-white/85 text-[#141414] border-black/10 hover:bg-white'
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
                  <div className="flex items-center justify-between py-2.5 border-y border-black/8">
                    <span className="text-[12.5px] font-semibold text-[#141414]">Jumlah Sewa</span>
                    <div className="flex items-center gap-2 bg-white/80 border border-black/10 rounded-full p-1">
                      <button
                        type="button"
                        aria-label="Kurangi jumlah"
                        onClick={() => setDetailSelectedQty((q) => Math.max(1, q - 1))}
                        className="w-7 h-7 rounded-full bg-[#F6F4F1] hover:bg-[#E4DED2] text-[#141414] flex items-center justify-center cursor-pointer transition-colors"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="font-bold text-xs tabular-nums w-6 text-center text-[#141414]">
                        {detailSelectedQty}
                      </span>
                      <button
                        type="button"
                        aria-label="Tambah jumlah"
                        onClick={() => setDetailSelectedQty((q) => q + 1)}
                        className="w-7 h-7 rounded-full bg-[#141414] hover:bg-[#262626] text-[#FFFFFF] flex items-center justify-center cursor-pointer transition-colors"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Deskripsi & Spesifikasi */}
                  <div className="space-y-2.5">
                    <p className="text-[12.5px] text-[#44403C] leading-relaxed">
                      {selectedProduct.description ||
                        'Perlengkapan sewa resmi Sabana Adventure. Setiap unit dicuci bersih serta dicek kelengkapan jahitan, pasak, dan framenya sebelum siap disewa.'}
                    </p>
                    {selectedProduct.specifications && (
                      <div className="flex flex-wrap gap-1.5">
                        {selectedProduct.specifications.capacity && (
                          <span className="px-2.5 py-1 rounded-full bg-white/85 border border-black/8 text-[11px] text-[#57534E]">
                            Kapasitas <strong className="text-[#141414]">{selectedProduct.specifications.capacity}</strong>
                          </span>
                        )}
                        {selectedProduct.specifications.weight && (
                          <span className="px-2.5 py-1 rounded-full bg-white/85 border border-black/8 text-[11px] text-[#57534E]">
                            Berat <strong className="text-[#141414]">{selectedProduct.specifications.weight}</strong>
                          </span>
                        )}
                        {selectedProduct.specifications.material && (
                          <span className="px-2.5 py-1 rounded-full bg-white/85 border border-black/8 text-[11px] text-[#57534E]">
                            Material <strong className="text-[#141414]">{selectedProduct.specifications.material}</strong>
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Strip 4 Ikon Jaminan */}
                  <div className="grid grid-cols-4 gap-2 pt-2.5 border-t border-black/8 text-center">
                    <div className="flex flex-col items-center gap-1">
                      <span className="w-8 h-8 rounded-full bg-white/85 border border-black/8 text-[#141414] flex items-center justify-center">
                        <Shield className="w-4 h-4" />
                      </span>
                      <span className="text-[10px] font-semibold text-[#44403C] leading-tight">Bersih &amp; Higienis</span>
                    </div>
                    <div className="flex flex-col items-center gap-1">
                      <span className="w-8 h-8 rounded-full bg-white/85 border border-black/8 text-[#141414] flex items-center justify-center">
                        <Tent className="w-4 h-4" />
                      </span>
                      <span className="text-[10px] font-semibold text-[#44403C] leading-tight">Waterproof Test</span>
                    </div>
                    <div className="flex flex-col items-center gap-1">
                      <span className="w-8 h-8 rounded-full bg-white/85 border border-black/8 text-[#141414] flex items-center justify-center">
                        <Clock className="w-4 h-4" />
                      </span>
                      <span className="text-[10px] font-semibold text-[#44403C] leading-tight">Siap Pakai</span>
                    </div>
                    <div className="flex flex-col items-center gap-1">
                      <span className="w-8 h-8 rounded-full bg-white/85 border border-black/8 text-[#141414] flex items-center justify-center">
                        <CheckCircle className="w-4 h-4" />
                      </span>
                      <span className="text-[10px] font-semibold text-[#44403C] leading-tight">Jaminan Unit</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Sticky Bottom Dual CTA Bar (Frosted Glass + Coral Red Primary) */}
              <div className="fixed bottom-0 inset-x-0 z-40 bg-[#F6F4F1]/90 backdrop-blur-xl border-t border-black/8 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
                <div className="max-w-3xl mx-auto flex items-center gap-2.5">
                  <button
                    type="button"
                    disabled={selectedProduct.stockReady <= 0}
                    onClick={() => {
                      handleAddToCart(selectedProduct, detailSelectedQty);
                      showInlineAlert(`Ditambahkan: ${detailSelectedQty}x ${selectedProduct.name}`);
                    }}
                    className="flex-1 min-h-[48px] px-4 rounded-full bg-white/80 hover:bg-white border border-[#141414]/25 text-[#141414] disabled:opacity-45 text-[13px] font-semibold inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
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
                    className="flex-1 min-h-[48px] px-4 rounded-full bg-[#E63C3A] hover:bg-[#D43331] text-[#FFFFFF] disabled:opacity-45 text-[13px] font-semibold inline-flex items-center justify-center gap-2 cursor-pointer transition-colors shadow-[0_6px_16px_rgba(230,60,58,0.28)]"
                  >
                    <span>Booking Sekarang</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ===================================================================== */}
          {/* VIEW 3: KATALOG FULL / CATEGORIES (Layout selaras Pesanan/Stok Admin) */}
          {/* ===================================================================== */}
          {currentView === 'catalog-full' && (
            <div className="space-y-4">
              {/* Search Bar + Filter & Sort (selaras layout Pesanan/Stok Admin) */}
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <div className="relative flex-1">
                    <Search className="w-4 h-4 text-[#57534E] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      aria-label="Cari perlengkapan outdoor"
                      value={catalogSearch}
                      onChange={(e) => setCatalogSearch(e.target.value)}
                      placeholder="Cari tenda, carrier, merek..."
                      className="w-full min-h-[44px] pl-10 pr-10 py-2 bg-[#F6F4F1]/85 backdrop-blur-md border border-white/70 focus:bg-white/95 focus:border-[#141414] rounded-full text-[13px] text-[#141414] placeholder-[#57534E] focus:outline-none transition-colors shadow-[0_4px_12px_rgba(20,20,20,0.04)]"
                    />
                    {catalogSearch && (
                      <button
                        type="button"
                        onClick={() => setCatalogSearch('')}
                        aria-label="Hapus pencarian katalog"
                        className="absolute right-3 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full flex items-center justify-center text-[#57534E] hover:text-[#141414] text-xs cursor-pointer"
                      >
                        âœ•
                      </button>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => setIsFilterModalOpen(true)}
                    aria-label="Buka filter katalog"
                    className="h-[44px] w-[44px] sm:w-auto sm:px-4 rounded-full bg-[#F6F4F1]/85 hover:bg-white/95 backdrop-blur-md border border-white/70 text-xs font-semibold text-[#141414] flex items-center justify-center gap-1.5 transition-colors cursor-pointer shrink-0 shadow-[0_4px_12px_rgba(20,20,20,0.04)]"
                  >
                    <SlidersHorizontal className="w-4 h-4 text-[#141414]" />
                    <span className="hidden sm:inline">Filter</span>
                  </button>
                </div>

                {/* Single-Row Horizontal Category Pills */}
                <div className="relative -mx-4">
                  <div className="px-4 pr-8 pb-0.5 flex items-center gap-2 overflow-x-auto scrollbar-none touch-pan-x text-[12px] font-medium">
                    {categories.map((cat) => {
                      const isActive = selectedCategory === cat.id;
                      return (
                        <button
                          key={cat.id}
                          ref={(el) => {
                            catalogCategoryTabRefs.current[cat.id] = el;
                          }}
                          type="button"
                          onClick={() => setSelectedCategory(cat.id)}
                          className={`shrink-0 min-h-[36px] px-3.5 py-1.5 rounded-full whitespace-nowrap transition-colors cursor-pointer ${isActive
                            ? 'bg-[#141414] text-[#FFFFFF] font-semibold shadow-xs'
                            : 'bg-[#F6F4F1]/80 hover:bg-white/95 backdrop-blur-md text-[#141414] border border-white/65'
                            }`}
                        >
                          {cat.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Product Grid 2-Column */}
              {sortedItems.length === 0 ? (
                <div className="bg-[#F6F4F1]/82 backdrop-blur-xl border border-white/70 rounded-[24px] p-8 text-center space-y-3 shadow-[0_8px_22px_rgba(20,20,20,0.06)]">
                  <Search className="w-7 h-7 mx-auto text-[#57534E]" />
                  <p className="text-[13px] font-medium text-[#141414]">
                    Tidak ada perlengkapan yang cocok dengan filter Anda.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setCatalogSearch('');
                      setSelectedCategory('Semua');
                    }}
                    className="min-h-[38px] px-5 py-1.5 rounded-full bg-[#141414] text-[#FFFFFF] text-xs font-semibold cursor-pointer transition-colors"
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
                        className="bg-[#F6F4F1]/82 hover:bg-[#F6F4F1]/95 backdrop-blur-xl text-[#141414] border border-white/70 rounded-[22px] p-2.5 flex flex-col justify-between gap-2.5 shadow-[0_8px_22px_rgba(20,20,20,0.06)] transition-all cursor-pointer group"
                      >
                        <div className="space-y-2">
                          <div className="aspect-square w-full rounded-[16px] bg-[#F4F1EB] overflow-hidden relative flex items-center justify-center">
                            <img
                              src={item.imageUrl || '/assets/products/tenda_catalog.jpg'}
                              alt={item.name}
                              className="w-full h-full object-cover"
                              onError={(e) => {
                                (e.currentTarget as HTMLImageElement).src = '/assets/products/tenda_catalog.jpg';
                              }}
                            />
                            {item.stockReady > 0 && (
                              <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-[#141414] text-[#FFFFFF] text-[9.5px] font-semibold">
                                Ready {item.stockReady}
                              </span>
                            )}
                            <button
                              type="button"
                              onClick={(e) => toggleWishlist(item.id, e)}
                              aria-label="Wishlist"
                              className="absolute top-2 right-2 w-7 h-7 rounded-full bg-white/90 backdrop-blur-sm border border-black/8 text-[#57534E] hover:text-[#C22D2D] flex items-center justify-center transition-colors"
                            >
                              <Heart className={`w-3.5 h-3.5 ${isFav ? 'fill-rose-500 text-rose-500' : ''}`} />
                            </button>
                          </div>

                          <div className="px-0.5">
                            <div className="text-[10.5px] font-medium text-[#57534E] truncate">
                              {item.brand} &bull; {item.category}
                            </div>
                            <h3 className="text-[13px] font-bold text-[#141414] leading-snug line-clamp-1 mt-0.5">
                              {item.name}
                            </h3>
                            <div className="flex items-center justify-between gap-1 mt-1">
                              <span className="text-[12.5px] font-bold text-[#141414] tabular-nums">
                                {formatRupiah(item.rentalPricePerDay)}
                                <span className="text-[10px] font-normal text-[#57534E]">/hr</span>
                              </span>
                              <span className="inline-flex items-center gap-0.5 text-[10.5px] font-semibold text-[#141414] tabular-nums">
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
                <h1 className="font-display text-[24px] sm:text-[28px] font-bold text-[#141414] leading-tight tracking-[-0.02em]">
                  Lacak Resi
                </h1>
                <p className="text-[12.5px] text-[#57534E]">
                  Masukkan kode resi reservasi Anda untuk memantau status sewa.
                </p>
              </div>

              <div className="bg-[#F6F4F1]/82 backdrop-blur-xl text-[#141414] border border-white/70 p-5 rounded-[24px] space-y-3 shadow-[0_8px_24px_rgba(20,20,20,0.06)]">
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={searchResiCode}
                    onChange={(e) => setSearchResiCode(e.target.value)}
                    placeholder="Contoh: SB-RES-2041"
                    className="flex-1 px-4 py-2.5 rounded-full bg-white/75 border border-black/10 focus:bg-white focus:border-[#141414] font-mono text-xs uppercase font-semibold text-[#141414] placeholder-[#57534E] focus:outline-none transition-colors"
                  />
                  <button
                    onClick={() => handleSearchResi()}
                    className="px-5 py-2.5 bg-[#E63C3A] hover:bg-[#D43331] text-[#FFFFFF] rounded-full text-xs font-semibold transition-colors cursor-pointer shrink-0 shadow-[0_4px_12px_rgba(230,60,58,0.24)]"
                  >
                    Cek Resi
                  </button>
                </div>

                {allOrders.length > 0 && (
                  <div className="pt-1 flex items-center gap-2 flex-wrap">
                    <span className="text-[11px] font-medium text-[#57534E]">Resi Tersimpan:</span>
                    {allOrders.slice(0, 4).map((ord) => (
                      <button
                        key={ord.id}
                        onClick={() => {
                          setSearchResiCode(ord.receiptCode);
                          handleSearchResi(ord.receiptCode);
                        }}
                        className="px-3 py-1 rounded-full bg-white/75 border border-black/10 hover:bg-white text-[#141414] text-[11px] font-mono font-semibold transition-colors cursor-pointer"
                      >
                        {ord.receiptCode}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {resiNotFound && (
                <div className="p-4 rounded-[20px] bg-[#FEE2E2]/90 backdrop-blur-md border border-[#FECACA] text-[#B91C1C] text-xs flex items-center gap-3 shadow-sm">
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
                <div className="bg-[#F6F4F1]/82 backdrop-blur-xl text-[#141414] border border-white/70 rounded-[24px] p-5 sm:p-6 space-y-5 shadow-[0_8px_24px_rgba(20,20,20,0.06)]">
                  <div className="flex items-start justify-between border-b border-black/8 pb-4">
                    <div>
                      <div className="text-[11px] font-semibold text-[#E63C3A]">
                        Bukti reservasi sewa
                      </div>
                      <h4 className="text-lg font-bold text-[#141414] font-mono mt-0.5 tabular-nums">
                        {searchedOrder.receiptCode}
                      </h4>
                      <p className="text-xs text-[#57534E]">
                        Sumber: {searchedOrder.source === 'katalog-online' ? 'Katalog Online' : searchedOrder.source === 'chat-ai' ? 'Chat AI' : 'Offline Walk-in'}
                      </p>
                    </div>

                    <div className="text-right">
                      <span
                        className={`inline-block px-3 py-1 rounded-full text-xs font-semibold ${searchedOrder.status === 'Diajukan'
                          ? 'bg-[#FEF3C7] text-[#92400E]'
                          : searchedOrder.status === 'Disiapkan'
                            ? 'bg-[#F4F1EB] text-[#E63C3A]'
                            : searchedOrder.status === 'Diambil'
                              ? 'bg-[#3D6F52] text-[#FAF8F5]'
                              : searchedOrder.status === 'Dikembalikan'
                                ? 'bg-[#141414]/10 text-[#141414]'
                                : 'bg-[#FEE2E2] text-[#B91C1C]'
                          }`}
                      >
                        {searchedOrder.status}
                      </span>
                      <div className="text-[11px] text-[#57534E] mt-1">
                        {searchedOrder.paymentRecorded ? 'Pembayaran Tercatat' : 'Bayar saat pengambilan'}
                      </div>
                    </div>
                  </div>

                  {/* Stepper Tracker */}
                  <div className="p-4 bg-[#F4F1EB] border border-black/10 rounded-[16px] space-y-2">
                    <div className="text-xs font-bold text-[#141414]">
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
                            className={`p-2 rounded-[12px] border transition-colors ${isCurrent
                              ? 'bg-[#141414] text-[#FAF8F5] border-transparent'
                              : isPast
                                ? 'bg-[#3D6F52] text-[#FAF8F5] border-transparent'
                                : 'bg-[#FAF8F5] text-[#57534E] border-black/10'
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
                      <div className="text-[#57534E] text-[11px]">Nama Pemesan</div>
                      <div className="font-bold text-[#141414] text-sm">
                        {searchedOrder.customerName}
                      </div>
                      <div className="text-[#57534E] font-mono tabular-nums">
                        {searchedOrder.customerPhone} &bull; {searchedOrder.customerOrigin || 'Yogyakarta'}
                      </div>
                    </div>

                    <div className="space-y-1 sm:text-right">
                      <div className="text-[#57534E] text-[11px]">Periode Sewa</div>
                      <div className="font-bold text-[#E63C3A] tabular-nums">
                        {searchedOrder.pickupDate} s/d {searchedOrder.returnDate}
                      </div>
                      <div className="text-[#57534E]">
                        Jaminan: <strong className="text-[#141414]">{searchedOrder.guaranteeType || 'Saat ambil'}</strong>
                      </div>
                    </div>
                  </div>

                  {/* Daftar Alat */}
                  <div className="space-y-2 pt-2 border-t border-black/8">
                    <div className="text-xs font-bold text-[#141414]">Daftar Alat Rental</div>
                    <div className="border border-black/10 rounded-[14px] overflow-hidden">
                      <table className="w-full text-left text-xs border-collapse">
                        <thead className="bg-[#F4F1EB] border-b border-black/10 text-[#57534E] text-[11px] font-semibold">
                          <tr>
                            <th className="py-2 px-3">Nama Alat</th>
                            <th className="py-2 px-3 text-center">Jumlah</th>
                            <th className="py-2 px-3 text-right">Tarif / Hari</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-black/10 bg-[#FAF8F5]">
                          {searchedOrder.items.map((it) => (
                            <tr key={it.id}>
                              <td className="py-2.5 px-3 font-medium text-[#141414]">
                                <div>{it.name}</div>
                                {it.variant && (
                                  <div className="text-[10px] text-[#E63C3A] font-semibold">
                                    Varian: {it.variant}
                                  </div>
                                )}
                              </td>
                              <td className="py-2.5 px-3 text-center font-semibold tabular-nums text-[#141414]">
                                {it.qty} Unit
                              </td>
                              <td className="py-2.5 px-3 text-right tabular-nums text-[#57534E]">
                                {formatRupiah(it.pricePerDay)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Total */}
                  <div className="pt-3 border-t border-black/8 flex items-center justify-between">
                    <div>
                      <div className="text-[11px] text-[#57534E]">Total Estimasi</div>
                      <div className="font-display text-lg font-bold text-[#141414] tabular-nums">
                        {formatRupiah(searchedOrder.totalAmount)}
                      </div>
                    </div>

                    <button
                      onClick={() => handleCopyResi(searchedOrder.receiptCode)}
                      className="px-4 py-2 rounded-full bg-[#141414] hover:bg-[#1E2720] text-xs font-semibold text-[#FAF8F5] flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      {copiedResi ? <Check className="w-4 h-4 text-[#D6D4CE]" /> : <Copy className="w-4 h-4 text-[#FAF8F5]/80" />}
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
      {/* 3. FLOATING CART SIGNATURE PILL (âœ“ | Lihat Keranjang | â€ºâ€ºâ€º)               */}
      {/* ========================================================================= */}
      {totalCartQty > 0 && currentView !== 'product-detail' && (
        <div className="fixed bottom-[calc(4.75rem+env(safe-area-inset-bottom))] left-1/2 -translate-x-1/2 w-[calc(100%-2rem)] max-w-md z-40 pointer-events-auto">
          <button
            type="button"
            onClick={() => setIsCheckoutOpen(true)}
            className="w-full min-h-[56px] p-1.5 rounded-full bg-[#141414] hover:bg-[#262626] text-[#FAF8F5] flex items-center justify-between gap-3 shadow-[0_10px_24px_-8px_rgba(0,0,0,0.35)] cursor-pointer transition-colors"
          >
            <span className="w-11 h-11 rounded-full bg-[#E63C3A] text-[#FFFFFF] flex items-center justify-center shrink-0">
              <Check className="w-5 h-5 stroke-[2.2]" />
            </span>
            <div className="text-center min-w-0">
              <div className="font-display text-[13px] font-semibold leading-tight truncate">
                Lihat Keranjang ({totalCartQty})
              </div>
              <div className="text-[11px] text-[#D6D4CE] tabular-nums leading-tight mt-0.5">
                {formatRupiah(cartTotalAmount)} &middot; {rentalDays} hr
              </div>
            </div>
            <span className="pr-4 flex items-center -space-x-1.5 text-[#FAF8F5]/80 shrink-0">
              <ChevronRight className="w-4 h-4 opacity-45" />
              <ChevronRight className="w-4 h-4 opacity-75" />
              <ChevronRight className="w-4 h-4" />
            </span>
          </button>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 4. FLOATING BLACK PILL BOTTOM NAV + BOTTOM BLUR SCRIM (Admin UI Kit)      */}
      {/* ========================================================================= */}
      {currentView !== 'product-detail' && (
        <>
          <div className="fixed bottom-[max(0.5rem,calc(env(safe-area-inset-bottom)-0.35rem))] md:bottom-6 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-1.5rem)] max-w-[440px] md:max-w-[490px] flex items-center gap-2.5">
            <nav
              aria-label="Navigasi Katalog Pelanggan"
              className="flex-1 h-[58px] rounded-full p-1.5 flex items-center justify-between gap-1 sabana-liquid-nav"
            >
              {(
                [
                  { id: 'home' as const, label: 'Beranda', icon: Home },
                  { id: 'catalog-full' as const, label: 'Katalog', icon: LayoutGrid },
                  { id: 'check-resi' as const, label: 'Cek Resi', icon: ReceiptText },
                ] as const
              ).map(({ id, label, icon: Icon }) => {
                const isActive = currentView === id;
                const activeTextColor = isDark ? 'text-[#2E1F14]' : 'text-[#FFFFFF]';
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setCurrentView(id)}
                    className={`relative z-10 flex items-center justify-center gap-1.5 h-[46px] rounded-full transition-colors cursor-pointer ${isActive
                      ? `px-4 font-bold ${activeTextColor}`
                      : isDark
                        ? 'text-[#E7E1CE]/72 hover:text-[#FFFFFF] px-3.5 font-medium flex-1'
                        : 'text-[#2E1F14]/72 hover:text-[#2E1F14] px-3.5 font-medium flex-1'
                      }`}
                  >
                    {isActive && (
                      <span
                        aria-hidden="true"
                        className="absolute inset-0 rounded-full sabana-liquid-pill"
                      />
                    )}
                    <Icon className={`relative z-10 w-[18px] h-[18px] shrink-0 ${isActive ? 'stroke-[2.2]' : 'stroke-[1.75]'}`} />
                    {isActive && (
                      <span className="relative z-10 text-[12px] whitespace-nowrap">{label}</span>
                    )}
                  </button>
                );
              })}
              <span
                aria-hidden="true"
                className={`hidden sm:inline-flex items-center justify-center h-8 px-2.5 mr-1 rounded-full text-[10.5px] font-dotmatrix font-bold tabular-nums shrink-0 ${
                  isDark ? 'bg-white/10 text-[#ECFBA9]' : 'bg-[#2E1F14]/8 text-[#2E1F14]'
                }`}
              >
                {scrollProgress}%
              </span>
            </nav>

            <button
              type="button"
              onClick={() => setIsCheckoutOpen(true)}
              aria-label="Buka keranjang booking"
              className={`relative w-[58px] h-[58px] rounded-full sabana-liquid-nav flex items-center justify-center shrink-0 transition-all active:scale-95 cursor-pointer ${
                isDark ? 'text-[#E7E1CE] hover:text-[#FFFFFF]' : 'text-[#2E1F14] hover:text-[#000000]'
              }`}
            >
              <ShoppingBag className="w-5 h-5 stroke-[1.9]" />
              {totalCartQty > 0 && (
                <span className={`cardy-dark-preserve-badge absolute -top-0.5 -right-0.5 min-w-[20px] h-5 px-1.5 rounded-full bg-[#E63C3A] text-[#FFFFFF] text-[10.5px] font-bold flex items-center justify-center tabular-nums leading-none border-2 ${
                  isDark ? 'border-[#18201D]' : 'border-[#F5F3EE]'
                }`}>
                  {totalCartQty}
                </span>
              )}
            </button>
          </div>
        </>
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
                      className={`px-3 py-1.5 rounded-[8px] text-[11px] font-medium border text-left truncate transition-colors cursor-pointer ${selectedCategory === cat.id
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
                  className="min-h-[40px] px-5 py-2 rounded-full bg-[#141414] hover:bg-[#262626] text-[#FFFFFF] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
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
                    <div className="min-w-0">
                      <label className="block text-[11px] font-medium text-[var(--sabana-ink-secondary)] mb-1">
                        Tgl Ambil
                      </label>
                      <input
                        type="date"
                        required
                        value={pickupDate}
                        onChange={(e) => setPickupDate(e.target.value)}
                        className="w-full min-w-0 max-w-full px-2.5 py-2 rounded-[10px] bg-[var(--sabana-surface-muted)] border border-[var(--sabana-border-strong)] text-[var(--sabana-ink)] text-xs tabular-nums focus:outline-none focus:border-[var(--sabana-primary-hover)] transition-colors"
                      />
                    </div>

                    <div className="min-w-0">
                      <label className="block text-[11px] font-medium text-[var(--sabana-ink-secondary)] mb-1">
                        Tgl Kembali
                      </label>
                      <input
                        type="date"
                        required
                        value={returnDate}
                        onChange={(e) => setReturnDate(e.target.value)}
                        className="w-full min-w-0 max-w-full px-2.5 py-2 rounded-[10px] bg-[var(--sabana-surface-muted)] border border-[var(--sabana-border-strong)] text-[var(--sabana-ink)] text-xs tabular-nums focus:outline-none focus:border-[var(--sabana-primary-hover)] transition-colors"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div className="min-w-0">
                      <label className="block text-[11px] font-medium text-[var(--sabana-ink-secondary)] mb-1">
                        Pembayaran <span className="text-[var(--sabana-crimson)]">*</span>
                      </label>
                      <select
                        required
                        value={paymentMethod}
                        onChange={(e) =>
                          setPaymentMethod(e.target.value as PaymentMethod | '')
                        }
                        className="w-full min-w-0 max-w-full px-2.5 py-2 rounded-[10px] bg-[var(--sabana-surface-muted)] border border-[var(--sabana-border-strong)] text-[var(--sabana-ink)] text-xs focus:outline-none focus:border-[var(--sabana-primary-hover)] transition-colors"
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
  pickupDate: string;
  returnDate: string;
  onPickupDateChange: (val: string) => void;
  onReturnDateChange: (val: string) => void;
  onExplore: () => void;
  onCheckResi: () => void;
}

const CustomerHeroCarousel: React.FC<CustomerHeroCarouselProps> = ({
  pickupDate,
  returnDate,
  onPickupDateChange,
  onReturnDateChange,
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
  const headlineWords = current.headline.split(' ');
  const headlineLead = headlineWords.slice(0, -1).join(' ');
  const headlineAccent = headlineWords[headlineWords.length - 1] || '';

  return (
    <section className="sabana-hero-beranda rounded-[28px] p-5 sm:p-7 md:p-8 text-[#FFFFFF]">
      <div className="grid grid-cols-1 md:grid-cols-12 gap-5 md:gap-8 items-center">
        {/* Left: Editorial Copy + Trust Pill */}
        <div className="md:col-span-7 space-y-3">
          <div className="flex items-center justify-between md:justify-start gap-3">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 border border-white/20 text-[11px] font-medium text-white/90">
              <span className="w-1.5 h-1.5 rounded-full bg-[#9BA02A]" />
              {current.eyebrow}
            </span>
            <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/15 border border-white/20 text-[11px] font-medium text-white/85">
              <MapPin className="w-3 h-3 text-white/75" />
              <span>Basecamp Jombor, Sleman</span>
            </span>
          </div>

          <motion.div
            key={current.id}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            className="space-y-2 text-[#FFFFFF]"
          >
            <h1 className="font-display text-[26px] sm:text-[34px] md:text-[42px] font-bold leading-[1.06] tracking-[-0.025em]">
              {headlineLead}{' '}
              <span className="font-editorial italic font-medium text-[30px] sm:text-[38px] md:text-[48px] text-[#E7E1CE]">
                {headlineAccent}
              </span>
            </h1>
            <p className="text-[12.5px] sm:text-[14px] text-white/85 leading-relaxed max-w-lg">
              {current.subline}
            </p>
          </motion.div>

          {/* Dot pagination indicator */}
          <div className="flex items-center gap-1.5 pt-1" role="tablist" aria-label="Slide Hero Katalog">
            {HERO_SLIDES.map((slide, idx) => (
              <button
                key={slide.id}
                type="button"
                aria-label={`Tampilkan slide ${idx + 1}: ${slide.eyebrow}`}
                aria-selected={idx === slideIndex}
                onClick={() => setSlideIndex(idx)}
                className={`h-1.5 rounded-full transition-[width,background-color] cursor-pointer ${idx === slideIndex
                  ? 'w-5 bg-[#E7E1CE]'
                  : 'w-1.5 bg-white/35 hover:bg-white/65'
                  }`}
              />
            ))}
          </div>
        </div>

        {/* Right: Interactive Date Picker + Primary Pill CTAs */}
        <div className="md:col-span-5 rounded-[22px] bg-black/22 backdrop-blur-md border border-white/18 p-3.5 sm:p-4 space-y-3">
          <div className="grid grid-cols-2 gap-2">
            <label className="block space-y-1 min-w-0">
              <span className="block text-[9.5px] font-bold tracking-wider uppercase text-white/80 px-1">
                Tanggal Ambil
              </span>
              <input
                type="date"
                value={pickupDate}
                onChange={(e) => onPickupDateChange(e.target.value)}
                className="w-full min-w-0 max-w-full h-9 px-2.5 rounded-[12px] bg-white/92 text-[#141414] text-[11.5px] font-semibold focus:outline-none"
              />
            </label>
            <label className="block space-y-1 min-w-0">
              <span className="block text-[9.5px] font-bold tracking-wider uppercase text-white/80 px-1">
                Tanggal Kembali
              </span>
              <input
                type="date"
                value={returnDate}
                min={pickupDate}
                onChange={(e) => onReturnDateChange(e.target.value)}
                className="w-full min-w-0 max-w-full h-9 px-2.5 rounded-[12px] bg-white/92 text-[#141414] text-[11.5px] font-semibold focus:outline-none"
              />
            </label>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onExplore}
              className="apple-pressable flex-1 h-10 px-4 rounded-full bg-[#F5F4F1] text-[#09110F] hover:bg-[#FFFFFF] font-display text-[12.5px] font-bold inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer shadow-[0_6px_16px_rgba(0,0,0,0.22)]"
            >
              <span>Lihat Katalog</span>
              <ArrowRight className="w-3.5 h-3.5 text-[#A86B3C]" />
            </button>
            <button
              type="button"
              onClick={onCheckResi}
              className="apple-pressable h-10 px-3.5 rounded-full bg-white/16 hover:bg-white/24 text-[#FFFFFF] border border-white/22 text-[12px] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer shrink-0"
            >
              <ReceiptText className="w-3.5 h-3.5" />
              <span>Cek Resi</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};
